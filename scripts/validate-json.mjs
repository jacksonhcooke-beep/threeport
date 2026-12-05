/**
 * Scaffold check for threeport.
 * Parses every JSON document and checks schemas/threeport.config.schema.json
 * against the threeport.config.json contract in BRIEF.md.
 * No dependencies. Exit 0 on success.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
let failed = false;

function fail(message) {
  failed = true;
  console.error(`fail  ${message}`);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const path = join(dir, name);
    const stat = statSync(path, { throwIfNoEntry: false });
    if (!stat) continue;
    if (stat.isDirectory()) walk(path, out);
    else if (name.endsWith(".json")) out.push(path);
  }
  return out;
}

function validate(schema, value, path) {
  const errors = [];
  if (schema.type === "object") {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      errors.push(`${path} should be an object`);
      return errors;
    }
    const props = schema.properties ?? {};
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) errors.push(`${path}.${key} is required`);
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(props, key)) errors.push(`${path}.${key} is not allowed`);
      }
    }
    for (const [key, sub] of Object.entries(props)) {
      if (Object.hasOwn(value, key)) errors.push(...validate(sub, value[key], `${path}.${key}`));
    }
    return errors;
  }

  if (schema.type === "string") {
    if (typeof value !== "string") {
      errors.push(`${path} should be a string`);
      return errors;
    }
    if (schema.minLength != null && value.length < schema.minLength) {
      errors.push(`${path} is shorter than ${schema.minLength}`);
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      errors.push(`${path} does not match ${schema.pattern}`);
    }
    return errors;
  }

  if (schema.type === "integer") {
    if (typeof value !== "number" || !Number.isInteger(value)) {
      errors.push(`${path} should be an integer`);
      return errors;
    }
    if (schema.minimum != null && value < schema.minimum) {
      errors.push(`${path} is below ${schema.minimum}`);
    }
    return errors;
  }

  if (schema.type === "number") {
    if (typeof value !== "number" || Number.isNaN(value)) {
      errors.push(`${path} should be a number`);
      return errors;
    }
    if (schema.exclusiveMinimum != null && !(value > schema.exclusiveMinimum)) {
      errors.push(`${path} must be > ${schema.exclusiveMinimum}`);
    }
    return errors;
  }

  errors.push(`${path} uses unsupported schema type ${schema.type}`);
  return errors;
}

function expectValid(schema, value, label) {
  const errors = validate(schema, value, "$");
  if (errors.length > 0) fail(`${label} should be valid: ${errors.join("; ")}`);
  else console.log(`pass  ${label}`);
}

function expectInvalid(schema, value, label) {
  const errors = validate(schema, value, "$");
  if (errors.length === 0) fail(`${label} should be invalid`);
  else console.log(`pass  ${label}`);
}

const jsonFiles = walk(root);
if (jsonFiles.length === 0) fail("no JSON files found");

const docs = new Map();
for (const file of jsonFiles) {
  const rel = relative(root, file);
  try {
    docs.set(rel, JSON.parse(readFileSync(file, "utf8")));
    console.log(`json  ${rel}`);
  } catch (error) {
    fail(`${rel} is not valid JSON: ${error.message}`);
  }
}

const schemaRel = join("schemas", "threeport.config.schema.json");
const schema = docs.get(schemaRel);
if (!schema) {
  fail(`missing ${schemaRel}`);
} else {
  if (typeof schema.$schema !== "string" || !schema.$schema.includes("json-schema.org")) {
    fail("schema $schema must reference json-schema.org");
  }
  if (schema.type !== "object" || schema.additionalProperties !== false) {
    fail("schema must be a closed object");
  }
  const expectedProps = [
    "name",
    "entry",
    "assetsDir",
    "resolution",
    "fixedTimestepMs",
    "xbox",
  ];
  for (const key of expectedProps) {
    if (!schema.properties?.[key]) fail(`schema is missing properties.${key}`);
  }
  for (const key of schema.required ?? []) {
    if (!schema.properties?.[key]) fail(`schema required key ${key} has no property`);
  }
  for (const key of ["name", "entry", "assetsDir", "resolution", "fixedTimestepMs"]) {
    if (!(schema.required ?? []).includes(key)) fail(`schema should require ${key}`);
  }
  if ((schema.required ?? []).includes("xbox")) {
    fail("xbox is optional for PC-only projects");
  }
}

const rootPkg = docs.get("package.json");
if (!rootPkg) fail("missing package.json");
else {
  if (rootPkg.name !== "threeport") fail(`root package name is ${rootPkg.name}`);
  if (rootPkg.private !== true) fail("root package must be private");
  const workspaces = rootPkg.workspaces ?? [];
  for (const member of ["cli", "sdk"]) {
    if (!workspaces.includes(member)) fail(`root workspaces missing ${member}`);
  }
  if (!String(rootPkg.engines?.node ?? "").includes("22")) {
    fail("root engines.node must require Node 22+");
  }
  if (rootPkg.scripts?.validate !== "node scripts/validate-json.mjs") {
    fail("root validate script drifted");
  }
}

const cliPkg = docs.get(join("cli", "package.json"));
const sdkPkg = docs.get(join("sdk", "package.json"));
if (!cliPkg || cliPkg.name !== "@threeport/cli") fail("cli package must be named @threeport/cli");
if (!sdkPkg || sdkPkg.name !== "@threeport/sdk") fail("sdk package must be named @threeport/sdk");
for (const [label, pkg] of [
  ["cli", cliPkg],
  ["sdk", sdkPkg],
]) {
  if (!pkg) continue;
  if (pkg.dependencies || pkg.devDependencies) {
    fail(`${label} must not add dependencies in the scaffold`);
  }
}

if (schema && !failed) {
  const sample = {
    name: "cube-game",
    entry: "src/main.ts",
    assetsDir: "assets",
    resolution: { width: 1920, height: 1080 },
    fixedTimestepMs: 16.666667,
    xbox: {
      titleId: "00000000",
      msaAppId: "00000000-0000-0000-0000-000000000000",
      publisherDisplayName: "Studio Name",
    },
  };
  expectValid(schema, sample, "brief sample threeport.config.json");
  const { xbox, ...pcOnly } = sample;
  expectValid(schema, pcOnly, "PC config without xbox");
  expectInvalid(schema, {}, "empty config");
  expectInvalid(schema, { ...sample, dom: true }, "unknown property");
  expectInvalid(schema, { ...sample, fixedTimestepMs: 0 }, "non-positive timestep");
  expectInvalid(
    schema,
    { ...sample, resolution: { width: 1.5, height: 1080 } },
    "non-integer resolution",
  );
  expectInvalid(
    schema,
    { ...sample, xbox: { ...sample.xbox, titleId: "ZZ" } },
    "bad titleId",
  );
  expectInvalid(
    schema,
    {
      ...sample,
      xbox: { titleId: "00000000", msaAppId: sample.xbox.msaAppId },
    },
    "incomplete xbox block",
  );
}

if (failed) {
  console.error("validate: failed");
  process.exit(1);
}

console.log("validate: ok");

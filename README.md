# threeport

Headless CLI toolchain and native C++20 runtime that compiles Three.js games into standalone Windows PC GDK and Xbox Series X|S binaries.

This project was renamed from xport. The CLI binary, packages, and config files all use the name threeport (`threeport.config.json`, `schemas/threeport.config.schema.json`).

The specification is [`BRIEF.md`](BRIEF.md). Milestone status is [`PLAN.md`](PLAN.md). Agent constraints are [`AGENTS.md`](AGENTS.md) (`CLAUDE.md` is a symlink to it).

## Status

Scaffold only. Milestones 0–6 have not been started, and their Exit Gate blocks in `PLAN.md` are empty. Native compilation is not implemented.

What is here:

- Workspace root `package.json` with `cli` and `sdk` members
- JSON Schema for `threeport.config.json`
- CI that validates JSON and that schema on Linux (no Windows GDK)

`sdk/src/platform.ts`, `fixtures/cube-game/`, and the `threeport` binary are Milestone 0 and Milestone 1 work.

## Prerequisites

| Tool | Required for |
| --- | --- |
| Git | Cloning and committing |
| Node.js 22+ | Workspace scripts, CLI, and CI |
| CMake 3.28+ and Ninja | Native runtime configure (Milestone 2+) |
| Python 3 | Host utilities called out by the brief |
| Visual Studio C++ Build Tools (`cl.exe`, MSBuild) | Windows PC GDK builds |
| Microsoft PC GDK (`GameDK` environment variable) | `--target pc` |
| Xbox GDKX and a Series X dev kit | Milestone 6 (`--target xbox`) |

The scaffold check below needs only Git and Node.js 22+. The Windows environment audit in `BRIEF.md` section 8 is a separate step and has not been run.

On Windows, enable symlink support (Git `core.symlinks=true`, and Developer Mode or an elevated checkout) so `CLAUDE.md` resolves to `AGENTS.md`. If a checkout writes `CLAUDE.md` as a plain file containing the text `AGENTS.md`, replace it with a copy of `AGENTS.md`.

## Check the scaffold

```bash
npm install
npm run validate
```

`npm run lint` runs the same check. It parses every JSON file, checks the config schema, accepts the sample `threeport.config.json` from the brief, and rejects invalid configs.

## Layout

Locked target tree: `BRIEF.md` section 4. Packages:

| Path | Package name | Role |
| --- | --- | --- |
| `/` | `threeport` | Private workspace root. Binary name of the CLI is `threeport`. |
| `cli/` | `@threeport/cli` | CLI (Milestone 1). No dependencies until that milestone. |
| `sdk/` | `@threeport/sdk` | Shared `Platform` contract (Milestone 0). |

Ignored build output: `build/`, `dist/`, `artifacts/`, and `.env`.

## Commands

The CLI is specified and not built yet. When later milestones land, the contract is:

```bash
threeport check <dir> --json
threeport build <dir> --target pc|xbox --json
threeport run <dir> --target pc|electron --replay tests/smoke.json --json
threeport diff <dirA> <dirB> --threshold 0.97 --json
threeport deploy <dir> --target xbox --launch --json
threeport logs --target xbox --json
```

`--json` prints one JSON object on stdout. See `BRIEF.md` section 5.

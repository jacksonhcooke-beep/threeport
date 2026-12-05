> **Note:** This project was renamed from xport to threeport. The name xport was already taken on npm and PyPI.

# threeport — Three.js Native Console CLI & Runtime

**Project brief and technical specification**

Headless CLI toolchain and native C++20 runtime compiling Three.js games to Windows PC GDK and Xbox Series X|S binaries.

For the coding agent: read this entire brief before creating files or writing code. The bootstrap task is in [Section 8](#8-immediate-bootstrap-instructions). Do not skip ahead, do not introduce unapproved dependencies, and never mark a milestone complete until its Exit Gate passes with exit code 0.

## 1. Mission & Product Vision

threeport is a headless, CLI-first toolchain and native C++ runtime that compiles and packages Three.js games into standalone, certifiable console binaries—starting with Windows PC GDK and Xbox Series X|S—while preserving a fast Three.js and Electron PC development loop.

### Operating Model

Not an agent harness: threeport is a deterministic CLI developer tool (like cargo or vite) invoked from the terminal by coding agents operating inside Claude Code, Codex, or Antigravity.

Zero GUI, zero interactive prompts: every workflow—compatibility linting, native compilation, asset packing, deterministic replay, visual parity diffing, console deployment, and log streaming—is exposed as a non-interactive CLI subcommand with machine-readable `--json` output and clear exit codes.

**Phase A (Primary Scope):** Ship a production-grade native Three.js runtime and CLI targeting Windows PC GDK (for fast local agent iteration) and Xbox Series X|S via GDKX (verified on a retail Series X converted to a dev kit).

**Phase B (Future Expansion):** Keep platform-specific code strictly isolated behind a 3-file C Hardware Abstraction Layer (HAL) and enforce a DOM-free Three.js game contract so future targets (`--target switch`, `--target ps5`)—either via NDA HAL implementations or automated agentic transpilation—reuse the exact same CLI interface and visual diff verification loop.

## 2. Hard Constraints & Non-Negotiables

Every file and commit in this repository must obey these six rules:

1. **No UWP, no D3D11, no WinRT WebView, no Chromium/Electron in native builds.** Target Win32 + Microsoft PC GDK (x64) and Xbox GDKX (`Gaming.Xbox.Scarlett.x64`) using DirectX 12 exclusively.
2. **Strict W^X security compliance (no JIT).** Console certification forbids allocating memory that is both writable and executable (`PAGE_EXECUTE_READWRITE`). Never enable JIT compilation in any JS engine or dependency.
3. **Zero DOM dependency.** Native games render 100% of graphics and UI inside the WebGL2 canvas. `threeport check` must statically reject DOM APIs, `eval()`, dynamic `Function()`, and unsupported browser globals.
4. **Strict 3-file HAL isolation.** Platform-specific `#ifdef _WIN32`, `#ifdef _GAMING_XBOX`, Win32, or GDK headers are strictly forbidden outside `runtime/src/hal/`. Everything in `js_host/`, `webgl/`, `assets/`, and `replay/` must remain OS-agnostic C++20.
5. **Context-window-friendly CLI output.** Every threeport subcommand must support `--json`, return a single valid JSON object on stdout, and parse raw CMake, MSBuild, DXC, and makepkg output into concise structured error objects—never dump thousands of lines of raw compiler logs in `--json` mode.
6. **Live GDK documentation.** When querying GDK or GDKX APIs, prefer the connected Microsoft Xbox Docs MCP server (`https://docs.xbox.com/mcp`) over memorized legacy UWP or Xbox One APIs.

## 3. Locked Architecture & Tech Stack

Do not swap these core technologies without explicit user approval.

| Layer | Locked choice | Purpose & rationale |
| --- | --- | --- |
| CLI (`threeport`) | TypeScript (Node 22+, esbuild, commander, TS Compiler API) | Shares AST and TypeScript tooling with Three.js games; fast compilation and static analysis. |
| Native runtime | C++20 + CMake 3.28+ + Ninja / MSBuild | Native toolchain required by Microsoft PC GDK and Xbox GDKX. |
| JS execution | QuickJS-ng (pure interpreter, no JIT) | W^X-compliant, modern ES spec support, small C11 footprint, trivial C++ embedding. Abstract behind `js_host` so Static Hermes can be evaluated later if CPU-bound. |
| Graphics bridge | ANGLE (OpenGL ES 3.0 / WebGL2 to D3D12) | Runs existing Three.js `WebGLRenderer` games and GLSL shaders natively on D3D12 with zero game-side shader rewrites. |
| Input & audio | Microsoft GameInput + miniaudio (WASAPI / XAudio2) | Unified native API surface across Windows PC GDK and Xbox Series X\|S. |
| Assets & imaging | Flat XPAK archive + stb_image + stb_image_write | Replaces browser `fetch()` and `Image` with local binary reads and supports PNG framebuffer dumps. |
| Visual diffing | pixelmatch / SSIM (in `cli/`) | Computes structural similarity and writes highlighted diff PNGs for agent visual inspection. |

## 4. Target Repository Structure

```text
threeport/
├── AGENTS.md                         # Operational guardrails for coding agents
├── CLAUDE.md                         # Symlink or mirror pointing to AGENTS.md
├── BRIEF.md                          # This specification document
├── PLAN.md                           # Milestone checklist + exit gate log
├── README.md                         # Human quickstart & prerequisites
├── .gitignore                        # Ignore build/, dist/, artifacts/, .env
├── .github/workflows/ci.yml          # Windows runner: CLI tests, lint, check
├── package.json                      # Workspace root scripts
├── schemas/
│   └── threeport.config.schema.json  # JSON Schema for game project configs
├── sdk/
│   ├── package.json
│   └── src/platform.ts               # Shared Platform contract (Electron + GDK)
├── cli/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                  # CLI entrypoint (threeport)
│       ├── types.ts                  # Standard JSON envelope & error schemas
│       ├── commands/
│       │   ├── check.ts              # AST compatibility linter
│       │   ├── build.ts              # esbuild + XPAK + CMake/MSBuild + makepkg
│       │   ├── run.ts                # Launch native/electron with --replay
│       │   ├── diff.ts               # SSIM + visual diff PNG generator
│       │   ├── deploy.ts             # xbconnect + xbapp install/launch (Xbox)
│       │   └── logs.ts               # Console log stream & xbcp pull (Xbox)
│       └── utils/
│           ├── msbuild-parser.ts     # Parse MSBuild/CMake/DXC errors to JSON
│           └── pak-builder.ts        # Deterministic XPAK binary archive builder
├── runtime/
│   ├── CMakeLists.txt                # Presets: pc-gdk-x64, xbox-scarlett-x64
│   ├── CMakePresets.json
│   ├── include/hal/
│   │   ├── hal_graphics.h            # Window, swapchain, ANGLE/EGL, readback
│   │   ├── hal_audio_input.h         # GameInput polling, audio device output
│   │   └── hal_platform.h            # Saves, achievements, sign-in, PLM hooks
│   ├── src/
│   │   ├── main.cpp                  # CLI flags (--replay, --out, --headless)
│   │   ├── assets/                   # XPAK reader + stb_image decoder
│   │   ├── js_host/                  # QuickJS-ng, timers, rAF, fetch, Audio
│   │   ├── webgl/                    # WebGL2RenderingContext to ANGLE/GLES3
│   │   ├── replay/                   # Fixed dt, virtual gamepad, PNG capture
│   │   └── hal/
│   │       ├── pc/                   # Windows PC GDK implementations
│   │       └── xbox/                 # Xbox Series X|S GDKX (Milestone 6)
│   └── third_party/                  # quickjs-ng, angle, stb, miniaudio
├── tests/
│   └── smoke.json                    # Deterministic replay script
└── fixtures/
    └── cube-game/                    # Reference Three.js game + Electron runner
        ├── threeport.config.json
        ├── src/main.ts
        └── electron/                 # Minimal Electron runner with replay
```

## 5. CLI Specification (`threeport`)

### Standard JSON Output Envelope

Every subcommand accepts `--json`. In `--json` mode, stdout must contain only a single valid JSON object matching this envelope. Diagnostic logs may be written to stderr only when `--verbose` is set.

```json
{
  "ok": true,
  "command": "build",
  "durationMs": 4120,
  "data": {},
  "errors": [
    {
      "stage": "compile",
      "file": "runtime/src/webgl/gl_context.cpp",
      "line": 142,
      "col": 18,
      "rule": "C2065",
      "message": "'GL_MAX_SAMPLES': undeclared identifier"
    }
  ]
}
```

### Project Configuration (`threeport.config.json`)

```json
{
  "name": "cube-game",
  "entry": "src/main.ts",
  "assetsDir": "assets",
  "resolution": { "width": 1920, "height": 1080 },
  "fixedTimestepMs": 16.666667,
  "xbox": {
    "titleId": "00000000",
    "msaAppId": "00000000-0000-0000-0000-000000000000",
    "publisherDisplayName": "Studio Name"
  }
}
```

The JSON Schema for this document is `schemas/threeport.config.schema.json`.

### Subcommands

#### `threeport check <dir>`

**Flags:** `--json`

**Behavior:** AST-scans TypeScript/JS sources. Fails on forbidden DOM APIs (`document.*`, `window.localStorage`, `XMLHttpRequest`, `eval`, `Function`), missing `threeport.config.json`, or unbundled external URLs.

#### `threeport build <dir>`

**Flags:** `--target pc|xbox`, `--config Debug|Release`, `--out <dir>`, `--json`

**Behavior:** Bundles the game via esbuild into a single script, packs `assetsDir` + bundle into `game.pak`, builds the native runtime via CMake/MSBuild, and on `xbox` invokes makepkg to emit an `.msixvc` package.

#### `threeport run <dir>`

**Flags:** `--target pc|electron`, `--replay <script.json>`, `--out <dir>`, `--headless`, `--json`

**Behavior:** Launches the built runtime (or Electron baseline) with deterministic replay, captures keyframe PNGs and `metrics.json` (`avgMs`, `p99Ms`, `drawCalls`, `glErrors`), and returns structured results.

#### `threeport diff <dirA> <dirB>`

**Flags:** `--threshold <0..1>` (default `0.97`), `--out <diffDir>`, `--json`

**Behavior:** Compares matching `frame_NNN.png` files between baseline and native outputs. Computes SSIM per frame, writes highlighted diff PNGs for failing frames, and exits non-zero if any frame falls below threshold.

#### `threeport deploy <dir>`

**Flags:** `--target xbox`, `--ip <addr>`, `--launch`, `--json`

**Behavior:** Wraps GDKX `xbconnect` and `xbapp install` / launch to deploy the `.msixvc` package to a retail Series X dev kit on LAN.

#### `threeport logs`

**Flags:** `--target xbox`, `--ip <addr>`, `--tail <N>`, `--pull-dir <remote>`, `--out <local>`, `--json`

**Behavior:** Streams Xbox debug output and pulls crash dumps or replay frame captures from the dev kit via `xbcp`.

## 6. Runtime Contracts & Binary Formats

### A. Game-Facing Platform Contract (`sdk/platform.ts`)

Games import `Platform` instead of calling Steamworks, `localStorage`, or browser APIs directly. In Electron, a thin adapter implements this via preload or Steamworks; in the native runtime, `js_host` injects `globalThis.Platform` backed by `hal_platform`.

```ts
export interface PlatformAPI {
  readonly target: "electron" | "pc-gdk" | "xbox";
  getUserId(): Promise<string>;
  save(slot: string, data: Uint8Array): Promise<void>;
  load(slot: string): Promise<Uint8Array | null>;
  unlockAchievement(id: string): Promise<void>;
  onSuspend(cb: () => void): () => void;
  onResume(cb: () => void): () => void;
  onControllerDisconnect(cb: (index: number) => void): () => void;
}
```

### B. Minimal Browser Shims Required by Three.js (`runtime/src/js_host/`)

**Core runtime:** `console.log` / `warn` / `error`, `performance.now()`, `setTimeout` / `clearTimeout`, and `requestAnimationFrame` / `cancelAnimationFrame`.

**Assets:** `fetch(path)` resolving relative paths against `game.pak` with `ok`, `status`, `arrayBuffer()`, `text()`, and `json()`; `Image` and `createImageBitmap` decoding PNG/JPEG/WebP bytes via stb_image into RGBA `Uint8Array`.

**Canvas stub:** `HTMLCanvasElement` exposing `width`, `height`, `clientWidth`, `clientHeight`, `style`, no-op `addEventListener`, and `getContext("webgl2", opts)`.

**Gamepad & audio:** `navigator.getGamepads()` (standard W3C layout populated from `hal_audio_input` or replay script) and minimal Web Audio (`AudioContext`, `decodeAudioData`, `createBufferSource`, `createGain`, `destination`) backed by miniaudio.

**WebGL2 bindings (`runtime/src/webgl/`):** Bind the GLES 3.0 / WebGL2 surface used by Three.js `WebGLRenderer` (context attributes, shaders, programs, buffers, VAOs, textures, samplers, framebuffers, renderbuffers, uniform/vertex attrib calls, draw/instanced draw calls, state toggles, `getParameter`, `getExtension`). Use zero-copy QuickJS `JS_GetArrayBuffer` / `JS_GetTypedArrayBuffer` pointers when passing vertex and texture data to GL.

### C. XPAK Asset Archive Format (Little-Endian)

```text
[0..3]   Magic: "XPAK" (4 bytes)
[4..7]   Version: uint32 (1)
[8..11]  EntryCount: uint32
[TOC]    Repeated EntryCount times:
           uint32 pathLen
           uint8[pathLen] utf8Path (forward slashes, e.g. "textures/crate.png")
           uint64 dataOffset
           uint64 dataSize
[DATA]   Concatenated raw file payloads aligned to 16 bytes
```

### D. Deterministic Replay Script (`tests/smoke.json`)

```json
{
  "seed": 1337,
  "dtMs": 16.666667,
  "totalFrames": 180,
  "captureFrames": [0, 30, 60, 90, 120, 179],
  "inputs": [
    { "frame": 0,  "axes": [0, 0, 0, 0],     "buttons": [] },
    { "frame": 30, "axes": [1.0, 0, 0, 0],   "buttons": [0] },
    { "frame": 90, "axes": [-0.5, 0.5, 0, 0], "buttons": [] }
  ]
}
```

When `--replay` is passed, `performance.now()` and `requestAnimationFrame` timestamps advance strictly by `dtMs` per tick, `navigator.getGamepads()` returns scripted input state, and the runtime writes `frame_NNN.png` at every index in `captureFrames` plus `metrics.json` upon reaching `totalFrames`, then exits with code 0.

## 7. Phased Milestone Roadmap & Exit Gates

Execute milestones strictly in order. Do not begin Milestone N+1 until Milestone N's Exit Gate passes with exit code 0 and its output is recorded in `PLAN.md`.

### Milestone 0: Reference Fixture & Electron Golden Baseline

**Build:** `sdk/platform.ts`, `fixtures/cube-game/` (Three.js scene with textured PBR rotating cube, directional + ambient light, gamepad-controlled movement, one triggered WAV sound effect, fixed-timestep loop, zero DOM UI), Electron replay runner, and `tests/smoke.json`.

**Exit Gate:** Running the Electron replay runner against `smoke.json` writes all 6 PNGs (`frame_000.png` through `frame_179.png`) and `metrics.json` to `artifacts/electron/` with zero console errors and exit code 0.

### Milestone 1: CLI Skeleton & Static Checker (`threeport check`)

**Build:** `cli/` package compiled to `threeport`, `schemas/threeport.config.schema.json`, standard `--json` output envelope, and `threeport check` built on the TypeScript Compiler API.

**Exit Gate:** `threeport check fixtures/cube-game --json` exits 0. Automated unit tests verify that files containing `document.createElement("div")` or `eval("1")` exit non-zero with valid JSON identifying the exact file and line.

### Milestone 2: Native PC GDK Host + QuickJS-ng + XPAK (`threeport build --target pc`)

**Build:** `runtime/` CMake project compiling cleanly against Windows PC GDK (x64), XPAK builder/reader, stb_image decoding, QuickJS-ng host (`console`, rAF, timers, `fetch`, `Image`), and `threeport build --target pc --json` with structured MSBuild/CMake error parsing.

**Exit Gate:** `threeport build fixtures/cube-game --target pc --json` exits 0 and emits `dist/pc/cube-game.exe` + `game.pak`. A smoke JS payload decodes the fixture PNG from `game.pak`, logs exact pixel dimensions, ticks 60 rAF frames, and exits 0.

### Milestone 3: WebGL2 Graphics Bridge (ANGLE on D3D12)

**Build:** `hal_graphics_pc.cpp` initializing a Win32 window and ANGLE EGL surface on the D3D12 backend, stub `HTMLCanvasElement`, and `runtime/src/webgl/` bindings for Three.js `WebGLRenderer`.

**Exit Gate:** `fixtures/cube-game` builds via `threeport build --target pc`, launches natively, renders the lit textured cube for 120 frames with `glGetError() == 0`, zero JS exceptions, and average frame time under 16.6 ms.

### Milestone 4: Native Input, Audio & Platform HAL

**Build:** `hal_audio_input_pc.cpp` (Microsoft GameInput to `navigator.getGamepads()`, miniaudio to minimal Web Audio API) and `hal_platform_pc.cpp` (local file persistence for `Platform.save` / `load`, stubbed achievements and lifecycle hooks).

**Exit Gate:** Automated C++/JS integration test verifies synthetic GameInput state is readable in JS, the WAV asset decodes and plays via `AudioContext` without errors, and `Platform.save()` / `load()` persists binary data across process restarts.

### Milestone 5: Deterministic Replay & Visual Parity (`threeport run`, `threeport diff`)

**Build:** `runtime/src/replay/` (`--replay`, `--out`, `--headless` offscreen framebuffer readback via `glReadPixels` + stb_image_write), `threeport run`, and `threeport diff`.

**Exit Gate:** Running `threeport run fixtures/cube-game --target pc --replay tests/smoke.json --out artifacts/native --json` followed by `threeport diff artifacts/electron artifacts/native --threshold 0.97 --json` exits 0 with SSIM of 0.97 or higher across all 6 keyframes.

### Milestone 6: Xbox Series X Target (`--target xbox`, deploy, logs)

**Prerequisite:** Human confirms ID@Xbox onboarding is complete, GDKX is installed, and `XBOX_DEVKIT_IP` is configured in `.env`.

**Build:** `xbox-scarlett-x64` CMake preset, `hal_graphics_xbox.cpp` (D3D12.x), `hal_platform_xbox.cpp` (Xbox Live sign-in, Connected Storage, PLM suspend/resume, controller disconnect), makepkg `.msixvc` packaging in `threeport build --target xbox`, `threeport deploy`, and `threeport logs`.

**Exit Gate:** `threeport build --target xbox && threeport deploy --target xbox --launch` runs `fixtures/cube-game` on the retail Series X at 60 FPS, responds to controller input, survives a suspend/resume cycle, and passes `threeport diff` on captured frames pulled via `threeport logs`.

## 8. Immediate Bootstrap Instructions

Perform these five steps in order during the initial repository setup session:

1. **Environment audit.** Run a read-only check for git, node (22+), cmake (3.28+), ninja, python, Visual Studio C++ Build Tools (`cl.exe` / `msbuild`), and the Microsoft PC GDK installation (`GameDK` environment variable). Report any missing host prerequisites immediately in a concise table—do not fail silently.
2. **Initialize repository.** Run `git init` (if not already initialized) and scaffold the baseline files: save this brief as `BRIEF.md`; generate `AGENTS.md` containing the hard constraints, build/test commands, and HAL isolation rules, and mirror/symlink `CLAUDE.md` to it; generate `PLAN.md` tracking Milestones 0–6 with empty Exit Gate status blocks; and create `README.md`, `.gitignore`, root `package.json` workspaces, `schemas/threeport.config.schema.json`, and `.github/workflows/ci.yml`.
3. **First commit.** Stage and commit the repository scaffold as `chore: initialize threeport repository scaffold and project brief`.
4. **Execute Milestone 0.** Build `sdk/platform.ts` and `fixtures/cube-game/` (including the Electron golden baseline runner and `tests/smoke.json`), run its Exit Gate, verify all 6 PNGs and `metrics.json` are generated cleanly, update `PLAN.md` with the exact output, and commit as `feat(fixture): add Milestone 0 Three.js reference game and Electron baseline`.
5. **Pause for review.** Stop after Milestone 0 passes and report the environment audit results, repository status, and Exit Gate output before beginning Milestone 1.

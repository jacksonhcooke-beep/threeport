# AGENTS.md — threeport

Operational guardrails for coding agents. Read `BRIEF.md` before creating files or writing code. `CLAUDE.md` is a symlink to this file.

threeport was renamed from xport. Use **threeport** for the CLI binary, package names, and config files (`threeport.config.json`, `schemas/threeport.config.schema.json`). The asset archive magic remains `XPAK`, as specified in the brief.

threeport is a deterministic CLI developer tool, invoked from the terminal. It is not an agent harness. Every workflow is a non-interactive subcommand with machine-readable `--json` output and a clear exit code. Zero GUI. Zero interactive prompts.

Do not introduce dependencies the brief does not approve. Do not swap locked technologies without explicit user approval. Never mark a milestone complete until its Exit Gate passes with exit code 0 and the output is recorded in `PLAN.md`. Do not begin Milestone N+1 until Milestone N's Exit Gate has passed.

The repository scaffold does not include Milestone 0. The next milestone is Milestone 0 in `PLAN.md`.

## Hard constraints

Every file and commit must obey these six rules:

1. **No UWP, no D3D11, no WinRT WebView, no Chromium/Electron in native builds.** Target Win32 + Microsoft PC GDK (x64) and Xbox GDKX (`Gaming.Xbox.Scarlett.x64`) using DirectX 12 exclusively.
2. **Strict W^X (no JIT).** Console certification forbids memory that is both writable and executable (`PAGE_EXECUTE_READWRITE`). Never enable JIT in any JS engine or dependency. The locked engine is QuickJS-ng, a pure interpreter, abstracted behind `js_host`.
3. **Zero DOM dependency.** Native games render graphics and UI inside the WebGL2 canvas. `threeport check` must statically reject DOM APIs (`document.*`, `window.localStorage`, `XMLHttpRequest`), `eval()`, dynamic `Function()`, and unsupported browser globals.
4. **Strict 3-file HAL isolation.** See below.
5. **Context-window-friendly CLI output.** Every subcommand supports `--json`. In that mode, stdout is one JSON object and raw CMake, MSBuild, DXC, and makepkg logs are parsed into structured errors. Never dump compiler logs on stdout in `--json` mode. Diagnostics go to stderr only when `--verbose` is set.
6. **Live GDK documentation.** When querying GDK or GDKX APIs, prefer the Microsoft Xbox Docs MCP server at `https://docs.xbox.com/mcp` over memorized legacy UWP or Xbox One APIs.

## HAL isolation rules

Platform-specific code lives only in `runtime/src/hal/`.

The HAL surface is exactly these three headers:

- `runtime/include/hal/hal_graphics.h` — window, swapchain, ANGLE/EGL, readback
- `runtime/include/hal/hal_audio_input.h` — GameInput polling, audio device output
- `runtime/include/hal/hal_platform.h` — saves, achievements, sign-in, PLM hooks

Forbidden outside `runtime/src/hal/`:

- `#ifdef _WIN32` and `#ifdef _GAMING_XBOX`
- Win32, GDK, GDKX, and other OS headers or APIs
- Any other platform `#ifdef` that selects an operating system or console

These trees stay OS-agnostic C++20:

- `runtime/src/js_host/`
- `runtime/src/webgl/`
- `runtime/src/assets/`
- `runtime/src/replay/`

Implementations:

- Windows PC GDK: `runtime/src/hal/pc/`
- Xbox Series X|S GDKX: `runtime/src/hal/xbox/` (Milestone 6 only, after the human prerequisite in `PLAN.md`)

`js_host` injects `globalThis.Platform` from `hal_platform`. Games import the shared contract in `sdk/platform.ts` instead of calling Steamworks, `localStorage`, or browser APIs directly.

## Approved stack

Do not add packages, engines, or native libraries beyond this list.

| Layer | Allowed |
| --- | --- |
| CLI | TypeScript, Node.js 22+, esbuild, commander, TypeScript Compiler API, pixelmatch / SSIM |
| Native | C++20, CMake 3.28+, Ninja or MSBuild |
| JS | QuickJS-ng (interpreter only; no JIT) |
| Graphics | ANGLE translating OpenGL ES 3.0 / WebGL2 to D3D12 |
| Input & audio | Microsoft GameInput, miniaudio (WASAPI / XAudio2) |
| Assets | Flat XPAK archive, stb_image, stb_image_write |

Electron is allowed only as the PC development baseline runner under `fixtures/cube-game/electron/`. It is forbidden inside native builds.

## JSON envelope

`--json` stdout matches this shape (one object, no extra text):

```json
{
  "ok": true,
  "command": "build",
  "durationMs": 0,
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

## Build and test commands

### Scaffold (this repository today)

Requires Node.js 22 or newer. Does not require the Windows GDK.

```bash
npm run validate
npm run lint
```

`lint` runs the same check. The script parses every JSON document, checks `schemas/threeport.config.schema.json` against the `threeport.config.json` contract in `BRIEF.md`, and accepts the brief's sample config while rejecting invalid ones. CI runs this job on `ubuntu-latest`.

### CLI contract (not implemented yet)

These are the locked commands from `BRIEF.md`. Do not claim they pass until the milestone that owns them is implemented and its Exit Gate is recorded.

```bash
threeport check <dir> --json
threeport build <dir> --target pc --config Debug|Release --out <dir> --json
threeport build <dir> --target xbox --json
threeport run <dir> --target pc --replay tests/smoke.json --out artifacts/native --headless --json
threeport run <dir> --target electron --replay tests/smoke.json --out artifacts/electron --json
threeport diff <dirA> <dirB> --threshold 0.97 --out <diffDir> --json
threeport deploy <dir> --target xbox --ip <addr> --launch --json
threeport logs --target xbox --ip <addr> --tail <N> --pull-dir <remote> --out <local> --json
```

Native `pc` and `xbox` targets need a Windows host with the Microsoft GDK. Milestone 6 also needs `XBOX_DEVKIT_IP` in `.env` and a human confirmation that ID@Xbox onboarding and GDKX are in place.

## Milestone order

Track status only in `PLAN.md`. Exit Gate fields stay empty until that gate is actually run.

| Milestone | Exit Gate (summary) |
| --- | --- |
| 0 | Electron replay writes 6 PNGs and `metrics.json` to `artifacts/electron/`, exit 0 |
| 1 | `threeport check fixtures/cube-game --json` exits 0; DOM and `eval` fixtures fail with file and line |
| 2 | `threeport build fixtures/cube-game --target pc --json` emits `dist/pc/cube-game.exe` and `game.pak` |
| 3 | Native cube renders 120 frames, `glGetError() == 0`, average frame under 16.6 ms |
| 4 | GameInput, WAV playback, and `Platform.save` / `load` pass the integration test |
| 5 | Native replay vs Electron baseline reaches SSIM >= 0.97 on all 6 keyframes |
| 6 | Retail Series X runs the fixture at 60 FPS, including suspend/resume and `threeport diff` |

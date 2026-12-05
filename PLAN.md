# PLAN.md — threeport milestones

Execute milestones strictly in order. Do not begin Milestone N+1 until Milestone N's Exit Gate passes with exit code 0 and its output is recorded in the status block below.

Never mark a milestone complete until its Exit Gate passes with exit code 0.

Status blocks below are empty on purpose. Fill `status`, `command`, `exit_code`, `recorded`, and `output` only after the gate is run. `status` is `passed` or `failed`.

Full build scopes are in `BRIEF.md` section 7.

## Milestone 0: Reference Fixture & Electron Golden Baseline

**Build:** `sdk/platform.ts`, `fixtures/cube-game/` (textured PBR rotating cube, lights, gamepad movement, one WAV, fixed timestep, zero DOM UI), Electron replay runner, and `tests/smoke.json`.

**Exit Gate:** Running the Electron replay runner against `smoke.json` writes all 6 PNGs (`frame_000.png` through `frame_179.png`) and `metrics.json` to `artifacts/electron/` with zero console errors and exit code 0.

### Exit Gate status

```text
status:
command:
exit_code:
recorded:
output:
```

## Milestone 1: CLI Skeleton & Static Checker (`threeport check`)

**Build:** `cli/` package compiled to `threeport`, `schemas/threeport.config.schema.json`, standard `--json` envelope, and `threeport check` on the TypeScript Compiler API.

**Exit Gate:** `threeport check fixtures/cube-game --json` exits 0. Automated unit tests verify that files containing `document.createElement("div")` or `eval("1")` exit non-zero with valid JSON identifying the exact file and line.

### Exit Gate status

```text
status:
command:
exit_code:
recorded:
output:
```

## Milestone 2: Native PC GDK Host + QuickJS-ng + XPAK (`threeport build --target pc`)

**Build:** `runtime/` CMake project against Windows PC GDK (x64), XPAK builder/reader, stb_image, QuickJS-ng host, and `threeport build --target pc --json` with structured MSBuild/CMake errors.

**Exit Gate:** `threeport build fixtures/cube-game --target pc --json` exits 0 and emits `dist/pc/cube-game.exe` + `game.pak`. A smoke JS payload decodes the fixture PNG from `game.pak`, logs exact pixel dimensions, ticks 60 rAF frames, and exits 0.

### Exit Gate status

```text
status:
command:
exit_code:
recorded:
output:
```

## Milestone 3: WebGL2 Graphics Bridge (ANGLE on D3D12)

**Build:** `hal_graphics_pc.cpp` (Win32 window, ANGLE EGL on D3D12), stub `HTMLCanvasElement`, and `runtime/src/webgl/` bindings for Three.js `WebGLRenderer`.

**Exit Gate:** `fixtures/cube-game` builds via `threeport build --target pc`, launches natively, renders the lit textured cube for 120 frames with `glGetError() == 0`, zero JS exceptions, and average frame time under 16.6 ms.

### Exit Gate status

```text
status:
command:
exit_code:
recorded:
output:
```

## Milestone 4: Native Input, Audio & Platform HAL

**Build:** `hal_audio_input_pc.cpp` (GameInput to `navigator.getGamepads()`, miniaudio to Web Audio) and `hal_platform_pc.cpp` (file persistence for `Platform.save` / `load`, stubbed achievements and lifecycle hooks).

**Exit Gate:** Automated C++/JS integration test verifies synthetic GameInput state is readable in JS, the WAV asset decodes and plays via `AudioContext` without errors, and `Platform.save()` / `load()` persists binary data across process restarts.

### Exit Gate status

```text
status:
command:
exit_code:
recorded:
output:
```

## Milestone 5: Deterministic Replay & Visual Parity (`threeport run`, `threeport diff`)

**Build:** `runtime/src/replay/` (`--replay`, `--out`, `--headless` readback via `glReadPixels` + stb_image_write), `threeport run`, and `threeport diff`.

**Exit Gate:** `threeport run fixtures/cube-game --target pc --replay tests/smoke.json --out artifacts/native --json` followed by `threeport diff artifacts/electron artifacts/native --threshold 0.97 --json` exits 0 with SSIM of 0.97 or higher across all 6 keyframes.

### Exit Gate status

```text
status:
command:
exit_code:
recorded:
output:
```

## Milestone 6: Xbox Series X Target (`--target xbox`, deploy, logs)

**Prerequisite:** Human confirms ID@Xbox onboarding is complete, GDKX is installed, and `XBOX_DEVKIT_IP` is configured in `.env`.

**Build:** `xbox-scarlett-x64` CMake preset, `hal_graphics_xbox.cpp`, `hal_platform_xbox.cpp`, makepkg `.msixvc` in `threeport build --target xbox`, `threeport deploy`, and `threeport logs`.

**Exit Gate:** `threeport build --target xbox && threeport deploy --target xbox --launch` runs `fixtures/cube-game` on the retail Series X at 60 FPS, responds to controller input, survives a suspend/resume cycle, and passes `threeport diff` on captured frames pulled via `threeport logs`.

### Exit Gate status

```text
status:
command:
exit_code:
recorded:
output:
```

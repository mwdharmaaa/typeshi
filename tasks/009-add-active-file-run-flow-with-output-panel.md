---
id: "009"
title: "Add active file run flow with output panel"
type: "feature"
status: "done"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Feature] Add active file run flow with output panel

## Description
Run the active editor file without leaving Typeshi. A dedicated runner streams stdout and stderr into a clean, resizable Output panel inside the editor workspace, separate from the interactive terminal. Supported extensions resolve to local runtimes: `.ts`/`.mts`/`.cts`/`.js`/`.mjs`/`.cjs` through the bundled Node runtime, `.go` through `go run`, `.py` through `python3`, and `.sh` through `bash`. Unsupported files fail clearly instead of guessing.

## Acceptance Criteria
- [x] Shared run protocol types define started, output, exit, and error events plus the stop command
- [x] Runner spec resolves commands for node, go, python3, and bash and rejects unsupported extensions with a clear message
- [x] Loopback WebSocket runner validates same-origin, jails paths inside the active workspace, spawns in the workspace root, strips ANSI codes, caps output at 256 KB, and kills the process tree on stop, disconnect, or app shutdown
- [x] Server unit and integration tests cover runner resolution, stdout and stderr streaming, exit codes, stop, unsupported files, missing files, and path traversal without mocking the runner
- [x] Run button and Ctrl/Cmd+Enter in the editor save pending edits before starting a run
- [x] Output panel shows command, live status, elapsed time, exit code, stdout/stderr styling, empty states, clear action, stop action, and close action
- [x] Output panel opens automatically on run, persists layout state, and resizes through a draggable separator
- [x] Electron Playwright e2e covers run success, live running state, stop, failure output, keyboard run, layout persistence, and unsupported file error with reviewed screenshots
- [x] README, preview catalogue, and sealed task-009 verification package are updated with 100/100 evidence
- [x] Containerized typecheck, unit tests, build, and Electron e2e pass in Docker within the 50% free-capacity budget

## Context / Notes
- Target files: `shared/run.ts`, `server/run/*`, `server/app-server.ts`, `src/run/*`, `src/studio/CodeView.tsx`, `src/studio/CodeEditor.tsx`, `src/app/App.tsx`, `src/app/use-layout.ts`, `e2e/electron.spec.ts`, `tests/run-*.test.ts`
- Dependencies: None added; uses Node built-ins (`node:child_process`, `node:string_decoder`), existing `ws`, React 19, and Tailwind v4
- Verification: `./test.sh` passed typecheck, 100 unit tests, build, and both Playwright Electron specs; sealed package `tests/verifications/tasks/task-009-add-active-file-run-flow-with-output-panel/audit-001` verified at 100/100 with 8 screenshots, and the portable auditor reports 6 verified packages with 0 issues.

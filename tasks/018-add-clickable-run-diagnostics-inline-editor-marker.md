---
id: "018"
title: "Add clickable run diagnostics, inline editor markers, and TypeScript typecheck"
type: "feature"
status: "done"
created_at: "2026-12-22"
updated_at: "2026-12-22"
---

# [Feature] Add clickable run diagnostics, inline editor markers, and TypeScript typecheck

## Description
Make run failures actionable by linking runtime and compiler locations in the Output panel, surfacing diagnostics inline in the editor, and typechecking TypeScript files before execution.

## Acceptance Criteria
- [x] Shared parser maps Node, TypeScript, Python, Go, and Bash locations to workspace-relative paths
- [x] Output panel renders clickable file:line locations that open and reveal the target line in the editor
- [x] Editor shows inline diagnostic markers and a clickable diagnostics strip for the active file
- [x] TypeScript files run tsc --noEmit before node and stop on type errors, with the compiler bundled as a runtime dependency
- [x] Unit tests cover parser, state, and typecheck runner behavior
- [x] Electron e2e covers clickable location navigation and TypeScript typecheck failure
- [x] README documents the diagnostics and typecheck behavior

## Context / Notes
- Target files: shared/run-location.ts, server/run/socket.ts, server/run/typecheck.ts, src/run/*, src/studio/CodeEditor.tsx, src/studio/CodeView.tsx, src/app/App.tsx
- Dependencies: typescript moved to runtime dependencies
- Verification: two consecutive ./test.sh passes (153 unit tests and 4 Electron e2e specs), workspace root parser coverage for Node, tsc, Python, Go, and Bash locations

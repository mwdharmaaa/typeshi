---
id: "005"
title: "Allow mistakes in practice mode with blinking red error caret"
type: "feature"
status: "done"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Feature] Allow mistakes in practice mode with blinking red error caret

## Description
Practice mode currently rejects wrong keystrokes so the cursor cannot move past a typo. Allow wrong characters and wrong Enter presses to be entered at the cursor and advance progress like any other keystroke, while preserving error tracking. Wrong typed characters stay visible in the danger red color and the active text cursor immediately after the latest mistake blinks red instead of turning solid or white. Backspace can still rewind and correct typed characters.

## Acceptance Criteria
- [x] Wrong characters and wrong Enter presses advance the cursor, are stored in the typed prefix, and increment the error counters
- [x] Wrong typed characters render in danger red while correct typed characters keep syntax highlighting
- [x] Active cursor blinks red after a mistake instead of showing the old solid 190ms red flash
- [x] Backspace rewinds the typed prefix, removes the wrong character at that position, and keeps historical error/accuracy accounting valid
- [x] Unit tests, typecheck, and Playwright Electron check pass inside Docker with zero failures
- [x] README typing rules and feature list document the new mistake-tolerant behavior

## Context / Notes
- Target files: src/studio/typing/typing-engine.ts, src/studio/typing/typing-stats.ts, src/studio/typing/use-typing-session.ts, src/studio/typing/TypingSurface.tsx, src/studio/typing/PracticePane.tsx, src/styles/code.css, tests/typing-engine.test.ts, tests/typing-stats.test.ts, README.md
- Dependencies: None
- 2026-12-19: RED phase ran against the old blocked-typing engine in a network-isolated Docker container and produced 10 failing assertions across tests/typing-engine.test.ts and tests/typing-stats.test.ts; GREEN phase passed all 14 targeted assertions.
- 2026-12-19: Full ./test.sh pipeline passed inside resource-capped Docker containers: typecheck clean, 77 unit tests passed, and the Playwright Electron desktop flow passed 1/1. The e2e flow asserts wrong-character acceptance, danger red wrong-character text, data-error state, computed caret color rgb(249, 112, 102), animationName caret-blink, and progress after the mistake.
- 2026-12-19: Sealed verification package tests/verifications/tasks/task-005-allow-mistakes-in-practice-mode-with-blinking-red-caret/audit-001 verified at 100/100 with 2 reviewed screenshots, VERIFICATION.md, VERIFICATION.pdf, and updated global evidence; portable auditor reports ok true, 3 verified packages, 0 issues.

---
id: "005"
title: "Allow mistakes in practice mode with blinking red error caret"
type: "feature"
status: "in-progress"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Feature] Allow mistakes in practice mode with blinking red error caret

## Description
Practice mode currently rejects wrong keystrokes so the cursor cannot move past a typo. Allow wrong characters and wrong Enter presses to be entered at the cursor and advance progress like any other keystroke, while preserving error tracking. Wrong typed characters stay visible in the danger red color and the active text cursor immediately after the latest mistake blinks red instead of turning solid or white. Backspace can still rewind and correct typed characters.

## Acceptance Criteria
- [ ] Wrong characters and wrong Enter presses advance the cursor, are stored in the typed prefix, and increment the error counters
- [ ] Wrong typed characters render in danger red while correct typed characters keep syntax highlighting
- [ ] Active cursor blinks red after a mistake instead of showing the old solid 190ms red flash
- [ ] Backspace rewinds the typed prefix, removes the wrong character at that position, and keeps historical error/accuracy accounting valid
- [ ] Unit tests, typecheck, and Playwright Electron check pass inside Docker with zero failures
- [ ] README typing rules and feature list document the new mistake-tolerant behavior

## Context / Notes
- Target files: src/studio/typing/typing-engine.ts, src/studio/typing/typing-stats.ts, src/studio/typing/use-typing-session.ts, src/studio/typing/TypingSurface.tsx, src/studio/typing/PracticePane.tsx, src/styles/code.css, tests/typing-engine.test.ts, tests/typing-stats.test.ts, README.md
- Dependencies: None

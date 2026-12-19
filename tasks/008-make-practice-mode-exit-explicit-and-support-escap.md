---
id: "008"
title: "Make practice mode exit explicit and support Escape"
type: "fix"
status: "in-progress"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Fix] Make practice mode exit explicit and support Escape

## Description
Practice mode currently exits only through a small unlabeled back-arrow icon. Make the exit affordance explicit with a labeled Exit practice button in the typing header and add an Escape shortcut that closes an active practice session and restores the workspace editor without interfering with settings dialogs or modified-key shortcuts.

## Acceptance Criteria
- [ ] TypingHeader shows a labeled Exit practice button with clear icon/title and calls the existing exit handler
- [ ] Pressing Escape while practice is active and no settings dialog is open exits practice and restores the workspace editor
- [ ] Escape does not close practice while the Agent settings dialog is open and does not break existing modified-key shortcuts
- [ ] Playwright Electron flow verifies exiting with the labeled button and with Escape, then re-entering practice
- [ ] Unit tests, typecheck, and Playwright Electron flow pass inside Docker with zero failures
- [ ] README and verification evidence package updated at 100/100
- [ ] Fresh Debian package staged at ~/.local/opt/typeshi and running desktop app relaunched so the current stuck practice session is cleared

## Context / Notes
- Target files: src/studio/typing/TypingHeader.tsx, src/app/App.tsx, e2e/electron.spec.ts, README.md
- Dependencies: None

---
id: "008"
title: "Make practice mode exit explicit and support Escape"
type: "fix"
status: "done"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Fix] Make practice mode exit explicit and support Escape

## Description
Practice mode currently exits only through a small unlabeled back-arrow icon. Make the exit affordance explicit with a labeled Exit practice button in the typing header and add an Escape shortcut that closes an active practice session and restores the workspace editor without interfering with settings dialogs or modified-key shortcuts.

## Acceptance Criteria
- [x] TypingHeader shows a labeled Exit practice button with clear icon/title and calls the existing exit handler
- [x] Pressing Escape while practice is active and no settings dialog is open exits practice and restores the workspace editor
- [x] Escape does not close practice while the Agent settings dialog is open and does not break existing modified-key shortcuts
- [x] Playwright Electron flow verifies exiting with the labeled button and with Escape, then re-entering practice
- [x] Unit tests, typecheck, and Playwright Electron flow pass inside Docker with zero failures
- [x] README and verification evidence package updated at 100/100
- [x] Fresh Debian package staged at ~/.local/opt/typeshi and running desktop app relaunched so the current stuck practice session is cleared

## Context / Notes
- Target files: src/studio/typing/TypingHeader.tsx, src/app/App.tsx, e2e/electron.spec.ts, README.md
- Dependencies: None
- 2026-12-19: Replaced the icon-only practice back control with a labeled Exit practice button (back-arrow icon plus Esc tooltip) and centralized exitPractice cleanup. Added a window Escape handler that exits active practice only when settingsOpen is false, while AgentSettings keeps its own Escape close behavior.
- 2026-12-19: Full ./test.sh passed inside resource-capped Docker containers with typecheck, complete unit tests, and 1/1 Playwright Electron flow. E2E verified clicking Exit practice closes the typing surface and restores Practice, Escape inside the open settings dialog only closes the dialog while practice stays active, Escape in practice closes it, and practice can be re-entered.
- 2026-12-19: Sealed verification package tests/verifications/tasks/task-008-make-practice-mode-exit-explicit-and-support-escape/audit-001 verified at 100/100 with 2 reviewed screenshots, VERIFICATION.md, VERIFICATION.pdf, and updated global evidence; portable auditor reports ok true, 5 verified packages, 0 issues.
- 2026-12-19: make package rebuilt output/deb/typeshi_1.0.0_amd64.deb (101734372 bytes, sha256 797c42d1fbe80ed933539deb127b74923846dcf53adbc7bcefe2937515af81fb). Fresh bundle staged at ~/.local/opt/typeshi and relaunched as systemd user unit typeshi-desktop.service (PID 1187417), serving assets/index-BEgWsL_U.js and assets/index-B2SBNlND.css on port 42863 with the Exit practice marker, clearing the previous stuck practice session.

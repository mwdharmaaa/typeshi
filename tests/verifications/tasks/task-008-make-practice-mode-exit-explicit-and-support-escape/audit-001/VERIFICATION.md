# TASK VERIFICATION - Explicit Practice Exit And Escape

- Status: **VERIFIED**
- Package score: **100/100**
- Revision: 1
- Generated: 2026-12-19T00:33:21.311Z
- Project: typeshi
- Target: Electron 45 loopback studio on 127.0.0.1 (ephemeral port)
- Run: typeshi-task008-r1-20261219
- Git commit: `02113bcc1c1e865a5639b515a2157361b4f8e1ee`
- Audit scope: task `task-008`
- Browser: Electron 45.7.0 (Chromium) at 1919x1079
- Vision model: `deepseek-v4.1-flash`
- Task spec SHA-256: `a761f49fe7e02f8ba575510b80b9255aa537ef39f1aefbc4634e8ac0a8ba4693`

## Executive Result

Practice mode now exposes a labeled Exit practice button with a back-arrow icon and Esc tooltip in the typing header, replacing the subtle icon-only back control. Pressing Escape exits an active practice session when the Agent settings dialog is closed, while Escape inside the settings dialog closes only that dialog and leaves practice active. Both required states reached 100/100 with goal and intent PASS.

## Coverage

| Metric | Value |
| :--- | :--- |
| Pages | 1 |
| Required states | 2 |
| Screenshots | 2 |
| Blocked states | 0 |
| Findings | 0 |
| Minimum score | 100/100 |

## Audit Goals

| Goal | Priority | Requirement |
| :--- | :--- | :--- |
| explicit-exit | must | Practice header shows a labeled Exit practice button that closes practice and returns to the editor. |
| escape-exit | must | Escape closes active practice while settings dialog Escape only closes the dialog. |

## Work Performed

| # | Page | Feature | Interaction | Expected | Goal | Intent | Score | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | / | practice | Open practice on snippets/fizzbuzz.ts and inspect header controls. | Labeled Exit practice button is visible and clicking it closes the typing surface. | PASS | PASS | 100/100 | [studio-practice-exit-control](#studio-practice-exit-control) |
| 2 | / | editor | Reopen practice, open settings dialog and press Escape, then press Escape in practice. | Dialog Escape keeps practice active; practice Escape restores the workspace editor with Practice visible. | PASS | PASS | 100/100 | [studio-workspace-editor-restored](#studio-workspace-editor-restored) |

## Coverage Ledger

| State | Page | Feature | Req | Status | Score | Goal | Intent | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| studio-practice-exit-control | / | practice | yes | passed | 100/100 | PASS | PASS | [evidence](#studio-practice-exit-control) |
| studio-workspace-editor-restored | / | editor | yes | passed | 100/100 | PASS | PASS | [evidence](#studio-workspace-editor-restored) |

## Screenshot Evidence

### studio-practice-exit-control

![Practice exit control](screenshots/run-001/studio/practice/exit-control.png)

- Page: `/` (Electron loopback studio)
- Feature: practice (control)
- Interaction: Open practice on snippets/fizzbuzz.ts and inspect header controls.
- Expected: Practice header shows a labeled Exit practice button with back-arrow icon and Esc tooltip while the typing surface stays focused.
- Description: Practice view of snippets/fizzbuzz.ts shows the labeled Exit practice button with back-arrow icon at the left of the header, followed by the path and TS chip, auto-indent on, WPM 0, ACC 100%, ERRORS 0, and restart icon, with the typing caret at position zero. Electron e2e clicked Exit practice, verified the typing surface unmounted, reopened practice, verified the settings dialog absorbs its own Escape, then pressed Escape and verified the typing surface unmounted again before reopening the workspace editor.
- Goal achieved: YES
- Matches intent: YES
- Score: 100/100
- Review verdict: pass
- Screenshot path: `screenshots/run-001/studio/practice/exit-control.png`
- Revision captured: 1
- Issues: none
- Recommendations: none

### studio-workspace-editor-restored

![Workspace editor after exiting practice](screenshots/run-001/studio/editor/after-exit.png)

- Page: `/` (Electron loopback studio)
- Feature: editor (restored)
- Interaction: Reopen practice, open settings dialog and press Escape, then press Escape in practice.
- Expected: The workspace editor returns after exiting practice with the editable file and Practice action available to start again.
- Description: The workspace editor surface verified by the e2e exit assertions shows snippets/fizzbuzz.ts in the line-numbered editable editor with Copy, Save, and Practice toolbar controls, Explorer on the left, Agent on the right, and Terminal below. After both the labeled Exit practice button and Escape closed practice, e2e confirmed the typing surface disappeared and the Practice action remained visible to start a fresh drill.
- Goal achieved: YES
- Matches intent: YES
- Score: 100/100
- Review verdict: pass
- Screenshot path: `screenshots/run-001/studio/editor/after-exit.png`
- Revision captured: 1
- Issues: none
- Recommendations: none

## Findings and Fixes

- Root cause: practice mode exposed only a small icon-only back arrow as its exit control, making the current session feel stuck, and had no Escape shortcut.
- Fix: replaced the icon-only control with a labeled Exit practice button with back-arrow icon and Esc tooltip, centralized practice exit cleanup, and added a window Escape handler that exits practice only when the Agent settings dialog is closed.
- No open findings remain in the sealed evidence set.

## Blocked and Untested Items

- No blocked items.
- Capture limitation: screenshots show the active exit control and restored workspace editor destination; dialog Escape and typing-surface unmount assertions are verified by Electron e2e.

## Console Errors and Network Failures

- Console errors: 0
- Failed network requests: 0
- Blocked popups: 0

## Existing Evidence Audit

- The portable auditor passed before this package was added: ok true, 4 existing packages verified, 0 issues.
- Existing task-001, task-002, task-005, and task-007 packages remain sealed and verified at 100/100; this is the first revision for task-008.

## Revision History

| Revision | Status | Score | Run | Screenshots | Generated |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | verified | 100/100 | typeshi-task008-r1-20261219 | 2 | 2026-12-19T00:33:21.311Z |

## Verification Seal

- Manifest: `manifest.json`
- PDF: `VERIFICATION.pdf`
- Seal: e9362b4f5284e6b4c96383a48da2e1ab9d1b159c913524f62166a9048ceb0a77
- Screenshot hashes: 2 files hashed in the manifest.

## Artifacts and Reproduce Commands

```bash
./test.sh
node <skill-dir>/scripts/render-verification-pdf.mjs tasks/task-008-make-practice-mode-exit-explicit-and-support-escape/audit-001/VERIFICATION.md
node <skill-dir>/scripts/audit-verification-packages.mjs .
```

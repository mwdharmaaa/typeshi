---
id: "007"
title: "Add editable code editor and large resizable AI reference pane"
type: "feature"
status: "done"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Feature] Add editable code editor and large resizable AI reference pane

## Description
Shift Typeshi from practice-first copying toward a content-friendly AI reference workflow. Agent code cards expose line numbers and a Reference action that pins the snippet into a large tabbed, syntax-highlighted, line-numbered reference pane beside the main editor. The reference pane is resizable and can maximize over the center workspace while preserving editor state. The main file view becomes a freely editable code editor with line numbers, dirty tracking, Save button and Ctrl+S persistence, while Practice remains an optional drill action.

## Acceptance Criteria
- [x] Reference state supports open/add, update existing tab, select, close active/non-active/last tab, pane close, width clamping, and maximize toggle with unit tests
- [x] Agent code cards show line numbers and a Reference button that opens the snippet in the reference pane
- [x] Reference pane shows file tabs, line numbers, syntax highlighting, copy, close, resize handle, and maximize/restore toggle over the editor area without unmounting the editor
- [x] Main editor is editable with line numbers, dirty indicator, Save button, Ctrl+S, Copy, and optional Practice using current editor content
- [x] Unit tests, typecheck, and Playwright Electron flow pass inside Docker with zero failures
- [x] README and verification evidence package document the editor and reference workflow at 100/100
- [x] Fresh Debian package is staged at ~/.local/opt/typeshi and the running desktop app serves the updated bundle

## Context / Notes
- Target files: src/reference/*, src/studio/CodeEditor.tsx, src/studio/CodeView.tsx, src/studio/StudioPane.tsx, src/agent/AgentPanel.tsx, src/agent/AgentReply.tsx, src/app/App.tsx, src/components/icons.tsx, src/styles/tokens.css, tests/reference-state.test.ts, e2e/electron.spec.ts, README.md
- Dependencies: None
- 2026-12-19: RED phase ran tests/reference-state.test.ts inside a network-isolated Docker container against missing reference-state module; GREEN phase passed all 8 reference-state tests. Full ./test.sh passed inside resource-capped Docker containers with typecheck, complete unit suite, and 1/1 Playwright Electron flow.
- 2026-12-19: Electron flow verified editable line-numbered CodeEditor, Modified chip, Save button persistence and Ctrl+S shortcut persistence to snippets/fizzbuzz.ts, Reference action from the agent code card, pinned src/use-debounce.ts tab with line numbers, reference resizer drag increasing width by more than 40px, maximize width increasing by more than 250px with editor hidden but mounted, and saved editor value preserved after restoring split view.
- 2026-12-19: Sealed verification package tests/verifications/tasks/task-007-add-editable-code-editor-and-large-resizable-ai-reference-pane/audit-001 verified at 100/100 with 4 reviewed screenshots, VERIFICATION.md, VERIFICATION.pdf, and updated global evidence; portable auditor reports ok true, 4 verified packages, 0 issues.
- 2026-12-19: make package rebuilt output/deb/typeshi_1.0.0_amd64.deb (101721488 bytes, sha256 1b5908ad0f234f16564b369459a959e0e44f4fd6c7a0f63c336df04aa29ef302). Fresh bundle staged at ~/.local/opt/typeshi and launched as user systemd unit typeshi-desktop.service; running process serves assets/index-BrgPvBl2.js and assets/index-B2SBNlND.css on port 42863, with installed JS markers for Code editor, Resize reference, Maximize reference, and Restore split view plus .code-editor-input and .resizer-v CSS rules.

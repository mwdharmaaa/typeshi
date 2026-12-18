---
id: "007"
title: "Add editable code editor and large resizable AI reference pane"
type: "feature"
status: "in-progress"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Feature] Add editable code editor and large resizable AI reference pane

## Description
Shift Typeshi from practice-first copying toward a content-friendly AI reference workflow. Agent code cards expose line numbers and a Reference action that pins the snippet into a large tabbed, syntax-highlighted, line-numbered reference pane beside the main editor. The reference pane is resizable and can maximize over the center workspace while preserving editor state. The main file view becomes a freely editable code editor with line numbers, dirty tracking, Save button and Ctrl+S persistence, while Practice remains an optional drill action.

## Acceptance Criteria
- [ ] Reference state supports open/add, update existing tab, select, close active/non-active/last tab, pane close, width clamping, and maximize toggle with unit tests
- [ ] Agent code cards show line numbers and a Reference button that opens the snippet in the reference pane
- [ ] Reference pane shows file tabs, line numbers, syntax highlighting, copy, close, resize handle, and maximize/restore toggle over the editor area without unmounting the editor
- [ ] Main editor is editable with line numbers, dirty indicator, Save button, Ctrl+S, Copy, and optional Practice using current editor content
- [ ] Unit tests, typecheck, and Playwright Electron flow pass inside Docker with zero failures
- [ ] README and verification evidence package document the editor and reference workflow at 100/100
- [ ] Fresh Debian package is staged at ~/.local/opt/typeshi and the running desktop app serves the updated bundle

## Context / Notes
- Target files: src/reference/*, src/studio/CodeEditor.tsx, src/studio/CodeView.tsx, src/studio/StudioPane.tsx, src/agent/AgentPanel.tsx, src/agent/AgentReply.tsx, src/app/App.tsx, src/components/icons.tsx, src/styles/tokens.css, tests/reference-state.test.ts, e2e/electron.spec.ts, README.md
- Dependencies: None

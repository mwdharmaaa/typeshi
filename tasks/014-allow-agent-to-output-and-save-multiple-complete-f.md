---
id: "014"
title: "Allow agent to output and save multiple complete files"
type: "fix"
status: "in-progress"
created_at: "2026-12-21"
updated_at: "2026-12-21"
---

# [Fix] Allow agent to output and save multiple complete files

## Description
When the user asks the agent for separate files, such as an HTML page and its stylesheet, the agent must return each requested file as its own complete fenced code block instead of forcing a single file or inlining another file's code. The reply UI must let the user save every returned file at once into the workspace.

## Acceptance Criteria
- [ ] Agent system prompt allows one fenced block per requested file, requires complete file content per block, and forbids inlining separate CSS or JS files into HTML
- [ ] Reply parser tests cover multiple fenced blocks with distinct paths and complete contents
- [ ] Demo snippet returns two complete files for HTML and CSS separate-file prompts, with HTML linking the CSS file and no inline style block
- [ ] Agent reply renders every code card and shows a Save all files action when a reply contains two or more code blocks
- [ ] Save all files writes every returned file to the workspace sequentially, refreshes the tree, and reports the saved file count
- [ ] Electron Playwright e2e sends a separate HTML and CSS prompt, saves both files, verifies both exist on disk with correct contents, and captures fresh reviewed screenshots
- [ ] README and agent empty-state copy document multi-file replies and Save all files
- [ ] Containerized typecheck, unit tests, build, and Electron e2e pass in Docker within the 50% free-capacity budget
- [ ] Sealed task-014 verification package, index, and global verification report are updated with 100/100 evidence, then the desktop app is rebuilt and reinstalled locally

## Context / Notes
- Target files: `server/agent/agent-prompt.ts`, `server/agent/demo-snippets.ts`, `src/agent/AgentReply.tsx`, `src/agent/AgentPanel.tsx`, `src/app/App.tsx`, `e2e/agent-flow.spec.ts`, `tests/fences.test.ts`, `tests/demo-snippets.test.ts`, `tests/agent-workspace-context.test.ts`, `README.md`
- Dependencies: None added; uses Node built-ins, existing loopback server, React 19, and Tailwind v4
- Verification: `./test.sh`, portable package auditor, fresh Electron screenshots for task-014, then `make package` and local reinstall

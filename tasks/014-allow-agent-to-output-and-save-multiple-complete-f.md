---
id: "014"
title: "Allow agent to output and save multiple complete files"
type: "fix"
status: "done"
created_at: "2026-12-21"
updated_at: "2026-12-21"
---

# [Fix] Allow agent to output and save multiple complete files

## Description
When the user asks the agent for separate files, such as an HTML page and its stylesheet, the agent must return each requested file as its own complete fenced code block instead of forcing a single file or inlining another file's code. The reply UI must let the user save every returned file at once into the workspace.

## Acceptance Criteria
- [x] Agent system prompt allows one fenced block per requested file, requires complete file content per block, and forbids inlining separate CSS or JS files into HTML
- [x] Reply parser tests cover multiple fenced blocks with distinct paths and complete contents
- [x] Demo snippet returns two complete files for HTML and CSS separate-file prompts, with HTML linking the CSS file and no inline style block
- [x] Agent reply renders every code card and shows a Save all files action when a reply contains two or more code blocks
- [x] Save all files writes every returned file to the workspace sequentially, refreshes the tree, and reports the saved file count
- [x] Electron Playwright e2e sends a separate HTML and CSS prompt, saves both files, verifies both exist on disk with correct contents, and captures fresh reviewed screenshots
- [x] README and agent empty-state copy document multi-file replies and Save all files
- [x] Containerized typecheck, unit tests, build, and Electron e2e pass in Docker within the 50% free-capacity budget
- [x] Sealed task-014 verification package, index, and global verification report are updated with 100/100 evidence, then the desktop app is rebuilt and reinstalled locally

## Context / Notes
- Target files: `server/agent/agent-prompt.ts`, `server/agent/demo-snippets.ts`, `src/agent/AgentReply.tsx`, `src/agent/AgentPanel.tsx`, `src/app/App.tsx`, `e2e/agent-flow.spec.ts`, `tests/fences.test.ts`, `tests/demo-snippets.test.ts`, `tests/agent-workspace-context.test.ts`, `README.md`
- Dependencies: None added; uses Node built-ins, existing loopback server, React 19, and Tailwind v4
- Verification: `./test.sh`, portable package auditor, fresh Electron screenshots for task-014, then `make package` and local reinstall
- 2026-12-21: Containerized `./test.sh` passed typecheck, unit tests, build, and all 4 Playwright Electron specs against the real loopback server and demo stream, including multi-file reply, Save all 2 files writing `snippets/profile.html` and `snippets/profile.css` to disk, and opening both saved files.
- 2026-12-21: Sealed task-014 package at `tests/verifications/tasks/task-014-allow-agent-to-output-and-save-multiple-complete-f/audit-001` scored 100/100 with 3 reviewed screenshots; portable auditor reports 11 verified packages and 0 issues.
- 2026-12-21: `make package` built `output/deb/typeshi_1.0.0_amd64.deb` (sha256 `1e336107713c7674ac2409063f27cb67fd378235bfb0a6cb1c6b1f87e8daf1c4`), extracted into `~/.local/opt/typeshi` without the bundled chrome-sandbox, and relaunched via `~/.local/bin/typeshi`; installed bundle contains the multi-file system prompt, demo snippet, and Save all files UI.

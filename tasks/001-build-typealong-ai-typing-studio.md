---
id: "001"
title: "Build Typealong AI typing studio"
type: "feature"
status: "done"
created_at: "2026-12-15"
updated_at: "2026-12-15"
---

# [Feature] Build Typealong AI typing studio

## Description
Typealong is a local typing studio for developers. The user asks an AI agent for code, receives it, and retypes it character by character until the file is reproduced. Left panel: workspace explorer. Center: viewer plus typing surface. Right: AI agent. Bottom: real terminal. Every panel opens and closes at any time.

## Acceptance Criteria
- [x] Collapsible explorer, agent panel, and terminal with persisted layout
- [x] Workspace API with path jail, file tree, read, write, create, delete
- [x] Agent chat with streaming, provider config, and offline demo fallback
- [x] Code fences parsed into cards with practice and save actions
- [x] Typing engine blocks wrong keys, tracks errors, WPM, accuracy, auto-indent
- [x] Completing a session writes the exact file to the workspace
- [x] Real PTY terminal over WebSocket with resize support
- [x] Unit tests for typing engine, tokenizer, path jail, fence parsing
- [x] Playwright e2e with screenshots of every panel state
- [x] Docker trifecta plus deploy and redeploy scripts
- [x] README with setup, provider configuration, and screenshots

## Verification
- `./test.sh`: 36/36 unit tests pass in a network disabled container, Playwright flow passes in a disposable container on port 8790, including PTY output and layout persistence.
- `./deploy.sh`: image healthy on http://127.0.0.1:8787 as user `node`, limits 4 CPUs / 3.5 GB, all capabilities dropped.
- Preview set captured at 1920x1080 in `docs/preview/screenshots/`.


## Context / Notes
- Stack: Vite 8, React 19, TypeScript 7, Tailwind 4, xterm 6, node-pty, ws
- Server: Node 22 native TypeScript execution, no build step for backend
- Agent: OpenAI-compatible streaming endpoint, demo mode without API key
- Target root: repository root. Workspace content lives in `workspace/`.

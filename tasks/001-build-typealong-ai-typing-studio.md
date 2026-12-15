---
id: "001"
title: "Build Typealong AI typing studio"
type: "feature"
status: "in-progress"
created_at: "2026-12-15"
updated_at: "2026-12-15"
---

# [Feature] Build Typealong AI typing studio

## Description
Typealong is a local typing studio for developers. The user asks an AI agent for code, receives it, and retypes it character by character until the file is reproduced. Left panel: workspace explorer. Center: viewer plus typing surface. Right: AI agent. Bottom: real terminal. Every panel opens and closes at any time.

## Acceptance Criteria
- [ ] Collapsible explorer, agent panel, and terminal with persisted layout
- [ ] Workspace API with path jail, file tree, read, write, create, delete
- [ ] Agent chat with streaming, provider config, and offline demo fallback
- [ ] Code fences parsed into cards with practice and save actions
- [ ] Typing engine blocks wrong keys, tracks errors, WPM, accuracy, auto-indent
- [ ] Completing a session writes the exact file to the workspace
- [ ] Real PTY terminal over WebSocket with resize support
- [ ] Unit tests for typing engine, tokenizer, path jail, fence parsing
- [ ] Playwright e2e with screenshots of every panel state
- [ ] Docker trifecta plus deploy and redeploy scripts
- [ ] README with setup, provider configuration, and screenshots

## Context / Notes
- Stack: Vite 8, React 19, TypeScript 7, Tailwind 4, xterm 6, node-pty, ws
- Server: Node 22 native TypeScript execution, no build step for backend
- Agent: OpenAI-compatible streaming endpoint, demo mode without API key
- Target root: repository root. Workspace content lives in `workspace/`.

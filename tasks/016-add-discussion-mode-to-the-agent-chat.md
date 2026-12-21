---
id: "016"
title: "Add discussion mode to the agent chat"
type: "feature"
status: "done"
created_at: "2026-12-21"
updated_at: "2026-12-21"
---

# [Feature] Add discussion mode to the agent chat

## Description
Add a Code and Discuss chat mode switch to the Agent panel so the user can hold a plain conversational discussion with the agent about the workspace without replies turning into file cards. Discuss mode uses a discussion-specific system prompt with workspace context for live providers, returns plain prose demo replies, keeps attachments, edits, retries, and regeneration bound to the mode of each user message, and persists the selected composer mode locally.

## Acceptance Criteria
- [x] Shared contracts add an agent chat mode type (`code` or `discuss`) and optional `chatMode` on AgentRequest
- [x] Server routes parse `chatMode`, default invalid or missing values to code, inject workspace context into both prompts, and pass the selected mode to live and demo streams
- [x] Discussion system prompt instructs concise conversational prose grounded in workspace context, no file blocks unless explicitly asked for a snippet, no emojis, no em dashes, no bullet lists
- [x] Demo mode returns plain prose discussion replies with no fenced code blocks for discussion requests
- [x] Frontend `streamAgent` sends `chatMode`, and `useAgentChat` stores chatMode plus per-message mode, persists the selected mode, and uses the message mode for edit, retry, and regenerate
- [x] Agent composer renders an accessible Code and Discuss segmented toggle with disabled busy states, mode-aware placeholder and hint, and stays disabled for mode changes while streaming
- [x] Agent panel empty state and suggestions switch copy for discuss mode, and discussion user messages show a Discuss chip
- [x] Unit and loopback provider integration tests cover the discuss prompt, demo discussion replies, request chatMode forwarding, and message-route JSON payload
- [x] Electron Playwright e2e switches to Discuss, sends a prompt, verifies the request payload, confirms the plain prose reply adds no code cards and shows the Discuss chip, captures fresh reviewed screenshots, and checks discuss empty state
- [x] README documents Code and Discuss modes, workspace-aware discussion, and mode persistence
- [x] Containerized typecheck, unit tests, build, and Electron e2e pass in Docker within the 50% free-capacity budget
- [x] Sealed task-016 verification package, index, and global verification report are updated with 100/100 evidence, then the desktop app is rebuilt and reinstalled locally

## Context / Notes
- Target files: `shared/types.ts`, `server/agent/agent-prompt.ts`, `server/agent/demo-snippets.ts`, `server/agent/agent-routes.ts`, `src/api/agent-stream.ts`, `src/agent/use-agent-chat.ts`, `src/agent/composer/AgentComposer.tsx`, `src/agent/composer/ChatModeToggle.tsx`, `src/agent/AgentPanel.tsx`, `src/agent/message/UserPromptMessage.tsx`, `tests/agent-chat-mode.test.ts`, `tests/demo-snippets.test.ts`, `e2e/agent-flow.spec.ts`, `README.md`
- Dependencies: None added; uses Node built-ins, existing loopback server, React 19, and Tailwind v4
- Verification: `./test.sh`, portable package auditor, fresh Electron screenshots for task-016, then `make package` and local reinstall
- 2026-12-21: Containerized `./test.sh` passed typecheck, unit tests, build, and all 4 Playwright Electron specs; `tests/agent-chat-mode.test.ts` verifies the discussion prompt, workspace context, demo prose replies, `streamAgent` chatMode payload, live route forwarding, invalid mode fallback to code, and demo stream prose; `e2e/agent-flow.spec.ts` switches to Discuss, sends a prompt, asserts chatMode discuss on the wire, confirms the plain prose reply adds no code cards, edits and resends in Discuss mode, checks Clear empty state, reloads for persisted mode, and switches back to Code.
- 2026-12-21: Sealed task-016 package at `tests/verifications/tasks/task-016-add-discussion-mode-to-the-agent-chat/audit-001` scored 100/100 with 2 reviewed screenshots; portable auditor reports 13 verified packages and 0 issues.
- 2026-12-21: `make package` built `output/deb/typeshi_1.0.0_amd64.deb` (sha256 `cd673b8a308eaa95c594c6b32297465ac32ed7e8295454aa2cde34c0b031d769`), extracted into `~/.local/opt/typeshi` without the bundled chrome-sandbox, and relaunched via `~/.local/bin/typeshi`; installed bundle contains the Code and Discuss toggle, conversation hint, and discussion system prompt.

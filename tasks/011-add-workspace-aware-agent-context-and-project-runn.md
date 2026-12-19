---
id: "011"
title: "Add workspace-aware agent context and project runner"
type: "feature"
status: "done"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Feature] Add workspace-aware agent context and project runner

## Description
Address three editor gaps from live use. First, remove the empty idle Output panel and its placeholder so the Output slot only appears when a run actually exists and disappears when cleared or after reload with no active run. Second, fix live provider requests timing out with `Could not reach provider: fetch failed` on hosts with broken IPv6 by preferring IPv4 DNS results and surfacing the underlying network cause, and give the agent real workspace context so it can read the active file, files named in the prompt, and the workspace listing before answering. Third, add project-level running like a real code editor: detect project runners from `typeshi.json`, `package.json` scripts, `go.mod`, `main.py`/`app.py`, root `index.html`, and `Cargo.toml`, expose a styled Run options menu, stream project commands through the existing runner Output panel, and preview root HTML projects in the floating Preview window.

## Acceptance Criteria
- [x] Idle Output panel placeholder is removed; Output slot and resizer render only for non-idle runs and hide after Clear or reload with no persisted run
- [x] Shared AgentRequest carries activePath and server builds bounded workspace context with active file content, prompt-referenced files, and workspace file listing while skipping binaries, ignored directories, symlinks, and oversized files
- [x] Agent system prompt includes workspace context and instructs reusing existing filenames, classes, IDs, and markup; providers accept the composed system prompt
- [x] Provider networking sets IPv4-first DNS resolution and includes the underlying fetch cause code in error messages
- [x] Server tests cover workspace context building, agent route injection with a loopback OpenAI-compatible stub, preview path jailing, DNS order, and provider fetch error description without mock theater
- [x] Project plan detection supports typeshi.json, package.json scripts and main, go.mod, main.py/app.py, root index.html preview, and Cargo.toml with clear precedence; GET `/api/project/plan` returns the active workspace plan
- [x] Project run WebSocket mode detects and spawns the project command in the workspace root, rejects preview plans and missing runners clearly, and streams output through the existing Output panel with Stop and exit handling
- [x] Editor toolbar exposes a styled Run options menu listing the active file action and detected project run or preview action with disabled guidance when none is detected
- [x] Agent panel shows the active file context indicator and sends activePath with each prompt; frontend updates activePath when switching files
- [x] Electron e2e verifies idle Output removal, Run options menu, multi-file project command run, project preview plan behavior where applicable, and agent context indicator with fresh reviewed screenshots
- [x] README, preview catalogue, and sealed task-011 verification package are updated with 100/100 evidence
- [x] Containerized typecheck, unit tests, build, and Electron e2e pass in Docker within the 50% free-capacity budget

## Context / Notes
- Target files: `shared/types.ts`, `shared/run.ts`, `server/run/project-*.ts`, `server/run/socket.ts`, `server/agent/workspace-context.ts`, `server/agent/agent-prompt.ts`, `server/agent/agent-routes.ts`, `server/agent/providers/*`, `src/run/*`, `src/studio/CodeView.tsx`, `src/agent/AgentPanel.tsx`, `src/agent/use-agent-chat.ts`, `src/api/*`, `src/app/App.tsx`, `e2e/*`
- Dependencies: None added; uses Node built-ins, existing loopback server, React 19, and Tailwind v4
- Verification: `./test.sh` passed typecheck, 121 unit tests, build, and all three Playwright Electron specs; sealed package `tests/verifications/tasks/task-011-add-workspace-aware-agent-context-and-project-runn/audit-001` verified at 100/100 with 3 screenshots, and the portable auditor reports 8 verified packages with 0 issues.

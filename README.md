# Typealong

AI writes the code. You type it back.

Typealong is a local typing studio for developers. The agent on the right writes a file, the editor in the center shows it, and your job is to reproduce it character by character. A wrong key does not move the cursor. Every session reports errors, accuracy, and WPM, then writes the finished file back to the workspace.

![Typealong studio](docs/preview/screenshots/01-landing.jpg)

## What is in the box

- Workspace explorer with file tree, inline file creation, two step delete, and refresh.
- Code viewer with tokenized highlighting and a Practice action.
- Typing surface that blocks wrong characters, supports backspace, blocks paste, follows indentation on Enter, and tracks errors, accuracy, progress, and WPM.
- Agent panel that streams replies, parses fenced code into cards, and offers Practice, Save file, and Copy per card.
- Real bash terminal over a WebSocket backed PTY, with resize, clear, and restart.
- Collapsible explorer, agent, and terminal. Layout and terminal height persist in local storage.
- Offline demo agent so the app works without an API key.

## Quick start

```bash
./deploy.sh
```

Open <http://127.0.0.1:8787>. The first build installs dependencies and compiles the native PTY module inside the image.

| Script | Purpose |
| --- | --- |
| `./deploy.sh` | Build the image, start the container, wait for health |
| `./redeploy.sh` | Stop the stack and run a clean deploy |
| `./test.sh` | Typecheck, unit tests, then Playwright end to end with screenshots |

Container limits are computed from the host at deploy time and never exceed 50 percent of its CPUs or memory. The server binds `127.0.0.1` on the host, runs as the unprivileged `node` user, and mounts only `workspace/`.

## Agent configuration

Without credentials the agent runs in demo mode with built in snippets. To connect an OpenAI compatible provider, copy `.env.example` to `.env` and fill in:

```dotenv
AGENT_API_KEY=your-key
AGENT_MODEL=your-model
AGENT_BASE_URL=https://api.openai.com/v1
```

`AGENT_MODEL` is required whenever a key is present, so the app never guesses a model name. The base URL can point at a local server such as Ollama or vLLM as long as it exposes `POST /chat/completions` with streaming. Keys stay on the server and never reach the browser bundle. Restart with `./redeploy.sh` after editing `.env`.

## Typing rules

The target file is fixed. Each keystroke is compared with the next character before the cursor moves, so a typo is counted and rejected instead of entering the text. Backspace rewinds inside the already typed prefix. Paste, drop, and multiline input are blocked.

Auto-indent is enabled by default. When you press Enter at the end of a line, Typealong consumes the target line break, any trailing whitespace, and the indentation of the next line as assisted characters. Assisted characters count as reproduced content but not as typed keystrokes, which keeps WPM honest. Toggle it off in the practice header if you want to type every space.

Completing a session writes the exact source to `workspace/<path>` through the API, so the file you practiced is the file on disk.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd+B` | Toggle explorer |
| `Ctrl/Cmd+Shift+A` | Toggle agent |
| `Ctrl/Cmd+\`` | Toggle terminal |
| `Enter` | Send agent prompt |
| `Shift+Enter` | New line in agent prompt |

The three panel toggles live in the top bar as well, so every panel can open or close at any moment.

## Development without Docker

```bash
npm ci --ignore-scripts
npm rebuild node-pty
npm run dev
```

The server serves the Vite middleware in development and the compiled `dist/` bundle in production. TypeScript runs directly on Node 22 with type stripping, so the backend has no build step.

Useful commands:

```bash
npm run typecheck
npm test
npm run build
npm start
```

## Project layout

```
server/          HTTP API, agent streaming, workspace jail, PTY socket
shared/          DTOs, tokenizer, code fence parser
src/app/         shell, layout persistence, workspace state
src/studio/      code viewer, tabs, typing engine and surface
src/explorer/    file tree and explorer panel
src/agent/       chat state, reply rendering, composer
src/terminal/    xterm session over WebSocket
tests/           unit tests for the engine, tokenizer, fences, paths
e2e/             Playwright flow and screenshot fixtures
workspace/       mounted workspace, the only writable tree
```

## Tests and previews

`./test.sh` runs the typecheck and unit tests in an isolated container with networking disabled, builds the production image, starts a disposable instance with a temporary workspace, and drives the full flow with Playwright: open a file, practice it, save it, ask the agent, save the reply, toggle every panel, and reload to confirm the layout persisted.

Screenshots are written to `docs/preview/screenshots/` and catalogued in [docs/preview/allpages.md](docs/preview/allpages.md). The Playwright test fails on any browser console error.

## Security notes

- The server defaults to `127.0.0.1` and container publishing is bound to loopback only.
- Every workspace path is resolved through a jail that rejects traversal, absolute paths, and null bytes.
- API requests and terminal WebSocket upgrades require a same origin request.
- Containers run as a non-root user with dropped capabilities and `no-new-privileges`.
- No host credential directories are mounted into the image or runtime.

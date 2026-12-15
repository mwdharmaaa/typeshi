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
- Dark monochrome studio theme with a native xterm palette and tokenized code colors.
- Agent settings dialog that connects any hosted or local model, with browser stored credentials.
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

Without credentials the agent runs in demo mode with built in snippets. Open Agent settings with the gear in the top bar, the gear in the agent panel, or `Ctrl/Cmd+,` to connect a model:

- Presets for OpenAI, Anthropic, Google Gemini, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Ollama, and any custom OpenAI-compatible endpoint.
- Free form model id, so any model the provider serves works, including models newer than the preset suggestions.
- Editable base URL for proxies, gateways, and local servers.
- API key field with a show toggle. Ollama and custom local servers can run without a key.

Three streaming protocols are implemented server side: OpenAI Chat Completions, Anthropic Messages, and Gemini streamGenerateContent. The provider preset picks the protocol.

Saved credentials live in browser local storage and travel only to the local Typealong server in the body of each agent request. The server never writes the key to disk, never logs it, and never bundles it into client code. Clearing the saved key returns to demo mode or to the server fallback below.

For headless or server managed setups, `.env` remains supported as a fallback when the browser has no saved credentials:

```dotenv
AGENT_PROVIDER=openai
AGENT_API_KEY=your-key
AGENT_MODEL=your-model
AGENT_BASE_URL=https://api.openai.com/v1
```

`AGENT_PROVIDER` accepts `openai`, `anthropic`, or `gemini`. `AGENT_MODEL` is required whenever a key is present, so the app never guesses a model name. Restart with `./redeploy.sh` after editing `.env`.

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
| `Ctrl/Cmd+,` | Open agent settings |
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
server/          HTTP API, agent providers, workspace jail, PTY socket
shared/          DTOs, tokenizer, code fence parser
src/app/         shell, layout persistence, workspace state
src/studio/      code viewer, tabs, typing engine and surface
src/explorer/    file tree and explorer panel
src/agent/       chat state, settings dialog, reply rendering, composer
src/terminal/    xterm session over WebSocket
tests/           unit tests for the engine, tokenizer, fences, paths
e2e/             Playwright flow and screenshot fixtures
workspace/       mounted workspace, the only writable tree
```

## Tests and previews

`./test.sh` runs the typecheck and unit tests in an isolated container with networking disabled, builds the production image, starts a disposable instance with a temporary workspace, and drives the full flow with Playwright: open a file, practice it, save it, ask the agent, save the reply, toggle every panel, reload to confirm the layout persisted, save agent credentials, reload to confirm they persist, and clear them back to demo mode.

Screenshots are written to `docs/preview/screenshots/` and catalogued in [docs/preview/allpages.md](docs/preview/allpages.md). The Playwright test fails on any browser console error.

## Security notes

- The server defaults to `127.0.0.1` and container publishing is bound to loopback only.
- Browser saved agent keys stay in local storage and are sent per request to the local server. Use a scoped key with a spending limit, and clear it from Agent settings when you are done on a shared machine.
- Every workspace path is resolved through a jail that rejects traversal, absolute paths, and null bytes.
- API requests and terminal WebSocket upgrades require a same origin request.
- Containers run as a non-root user with dropped capabilities and `no-new-privileges`.
- No host credential directories are mounted into the image or runtime.

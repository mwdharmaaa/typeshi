# Typeshi

AI writes the code. Reference it, edit it, or type it back.

Typeshi is a standalone Electron desktop app for Linux that packages the typing studio as a native frameless window. The bundled loopback backend streams code from an AI agent, lets you pin replies into a large side-by-side reference pane, and keeps the workspace editor freely editable so you can copy, modify, and save code on your own terms. Practice mode remains an optional drill that reproduces each file character by character while Typeshi tracks errors, accuracy, progress, and WPM.

![Typeshi studio](docs/preview/screenshots/01-landing.jpg)

## What is in the box

- Frameless Electron 45 window with a custom title bar, drag region, and native window controls for minimize, maximize or restore, and close.
- Workspace switcher and reveal-folder action in the title bar. The workspace root is mutable at runtime, so the HTTP API and new terminal sessions follow the selected folder without restarting the desktop app.
- Persistent workspace and port state stored in `userData/state.json`. The first launch picks an OS-assigned port, later launches reuse it, and a busy port falls back to an ephemeral one.
- Bundled starter workspace copied into `~/Documents/Typeshi` on first launch, with the bundled `workspace/` tree as the seed.
- Workspace explorer with file tree, inline file creation, two-step delete, and refresh.
- Editable code editor with line numbers, live line and byte metadata, modified indicator, Copy, Save, Ctrl/Cmd+S, and an optional Practice drill.
- Active-file runner with a Run button and Ctrl/Cmd+Enter that saves pending edits, typechecks `.ts`/`.mts`/`.cts` files with the bundled TypeScript compiler (`tsc --noEmit`) before running them through the bundled Node runtime, resolves `.js` through Node, `.go` through `go run`, `.py` through `python3`, and `.sh` through `bash`, streams stdout and stderr into a resizable Output panel with command chip, live status, elapsed time, exit code, Stop, Clear, and Close controls, and renders `.html`/`.htm` files in a floating browser-like Preview window with a close control instead of spawning a shell command. Compiler and runtime locations such as `file.ts(1,7)` or `File "main.py", line 4` render as clickable links that open the file and reveal the line, while the active file shows matching inline gutter markers, a highlighted line, and a clickable diagnostics strip. The Output slot only renders while a run exists, and Clear or a reload with no run leaves no empty idle panel behind.
- Project runner behind the Run options menu that detects `typeshi.json`, `package.json` scripts or `main`, `go.mod`, `main.py` or `app.py`, root `index.html` preview, and `Cargo.toml`, then streams the project command in the Output panel or opens root HTML projects in the floating Preview window.
- Resizable AI reference pane with file tabs, line numbers, tokenized syntax highlighting, Copy, close controls, and a maximize toggle that expands over the editor area without unmounting editor state.
- Typing surface that allows mistakes with red wrong characters and a blinking red error caret, supports backspace, blocks paste, follows indentation on Enter, tracks errors, accuracy, progress, and WPM, and exits through a labeled Exit practice button or the Esc shortcut.
- Agent panel that streams replies, parses fenced code into line-numbered cards, offers Save file, Reference, Practice, and Copy actions plus a Save all files action when a reply returns multiple files, shows the active file context indicator, attaches local images or text/code files through the picker, drag and drop, or pasted images, edits already sent prompts inline with attachments preserved, retries failed replies, and regenerates the latest reply. Live prompts receive bounded workspace context with the active file, files named in the prompt, and the workspace listing, and provider requests prefer IPv4 DNS resolution so hosts with broken IPv6 do not fail with an opaque `fetch failed` error. When a prompt asks for separate files such as HTML and CSS, the agent system prompt requires one fenced block per requested file containing that file's complete content, with HTML linking the stylesheet and no inline styles or duplicated code, keeps every HTML link href or script src aligned with the emitted file path, and Save all files writes every returned file into the workspace in one action. When a workspace HTML file links a local stylesheet that is missing, such as `logn.css`, the preview server rewrites that link in the served preview HTML to an existing sibling stylesheet such as `style.css` (preferring the same-stem name, `style.css`, `styles.css`, `main.css`, or a unique CSS sibling) without modifying the file on disk, so running the CSS file still opens a fully styled preview while existing, external, and ambiguous links stay untouched. A Code and Discuss mode toggle in the composer switches the agent between file-card generation and workspace-aware discussion: Discuss mode uses a discussion-specific system prompt for live providers, streams plain prose demo replies, keeps attachments and each message mode through edit, retry, and regenerate, shows a Discuss chip on discussion prompts, switches the empty state and suggestions to discussion prompts, and persists the selected composer mode in local storage.
- Real interactive terminal over a WebSocket-backed PTY rooted at the active workspace, with resize, clear, and restart.
- Collapsible explorer, agent, and terminal panels. Panel layout, terminal height, and Output height persist in local storage, while an empty idle Output panel is never rendered.
- Agent settings dialog with presets for DeepSeek, OpenCode Go, OpenAI, Anthropic, Google Gemini, OpenRouter, Groq, Mistral, xAI, Together, Ollama, and any custom OpenAI-compatible endpoint.
- DeepSeek selected by default with clickable `deepseek-flash` and `deepseek-v4-pro` model chips at `https://api.deepseek.com`.
- OpenCode Go preset at `https://opencode.ai/zen/go/v1` with the verified `deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214) model suggestion and the mandatory `x-opencode-session` request header.
- Offline demo agent so the studio works without an API key.

## Desktop architecture

```text
Electron main process (dist-electron/main.cjs)
  |- frameless BrowserWindow + preload bridge (dist-electron/preload.cjs)
  |- loopback HTTP/WebSocket studio server (127.0.0.1, ephemeral or persisted port)
  |- safeStorage credential vault + state.json under Electron userData
  `- IPC handlers for window controls, workspace switching, reveal, and vault

Renderer (Vite build in dist/)
  |- React 19 studio UI, Tailwind CSS v4, xterm.js
  |- desktop bridge detected at window.typeshi
  `- browser fallback for `npm run dev` without Electron
```

Key implementation files:

- `server/app-server.ts` builds the loopback studio server and accepts a workspace getter.
- `server/preview/preview-routes.ts` serves workspace HTML, CSS, JavaScript, fonts, and media for the local Preview panel with MIME types, workspace jailing, no-store caching, and frame isolation headers.
- `server/terminal/socket.ts` spawns each PTY in the current workspace directory and sets `TERM_PROGRAM=typeshi`.
- `electron/main.ts` owns the app lifecycle, single-instance lock, CLI arguments, server startup and port fallback, window policy, and graceful shutdown.
- `electron/lib/ipc.ts` validates the sender window for every IPC call and exposes window, workspace, and credential channels.
- `electron/lib/credentials-store.ts` writes versioned vault files atomically with mode `0600`.
- `electron/preload.ts` exposes the typed `window.typeshi` context bridge with `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`.
- `src/app/use-desktop-shell.ts` wires desktop window and workspace actions into the React shell.
- `src/agent/use-agent-credentials.ts` loads, saves, and clears credentials through the desktop bridge, falling back to local storage only in browser mode.

## Install and run

Build, test, package into a `.deb`, and install system-wide:

```bash
./install.sh
```

Other entry points:

| Command | Purpose |
| --- | --- |
| `./install.sh` | Run containerized tests, build the `.deb`, purge any old package, install with apt |
| `./install.sh --package-only` | Build the `.deb` through Docker BuildKit without installing |
| `./install.sh --skip-tests` | Build and install without rerunning tests |
| `./runapp.sh` | Launch the packaged build, installed `typeshi` command, or built source tree |
| `./test.sh` | Typecheck, unit tests, and Playwright Electron e2e inside capped Docker containers |
| `make package` | Build `output/deb/typeshi_1.0.0_amd64.deb` via BuildKit local export |
| `make test` | Alias for `./test.sh` |
| `make icons` | Regenerate the monochrome PNG and ICO icons with Pillow |

The Debian package installs the executable at `/usr/lib/typeshi/typeshi`, symlinks `/usr/bin/typeshi`, installs the desktop entry and hicolor icons, and hardens `chrome-sandbox` permissions in `postinst`.

### CLI flags

```text
typeshi [workspace] [options]

  -w, --workspace <dir>   Open a specific workspace folder
  -p, --port <port>       Studio server port (0 picks an ephemeral port)
  -v, --version           Print the version
  -h, --help              Show help
```

A positional directory is also accepted, for example `typeshi ~/my-project`. In source mode use `./runapp.sh --from-source ~/my-project` or `npm start -- ~/my-project`.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `AGENT_PROVIDER` | `openai`, `anthropic`, or `gemini` fallback when no vault credentials are saved |
| `AGENT_API_KEY` | Server-side fallback API key |
| `AGENT_MODEL` | Model id required whenever `AGENT_API_KEY` is set |
| `AGENT_BASE_URL` | Override provider base URL |
| `TYPESHI_USER_DATA_DIR` | Override Electron `userData` directory, useful for isolated tests |
| `TYPESHI_DISABLE_SANDBOX=1` | Add `--no-sandbox` and `--disable-dev-shm-usage` for CI containers without a setuid sandbox |
| `TYPESHI_DISABLE_GPU=1` | Disable GPU acceleration for headless test environments |

## Agent credentials and security

In the desktop app, credentials never touch browser local storage. The Agent settings dialog saves through the preload bridge into `userData/agent-credentials.json`:

- When Electron `safeStorage` encryption is available, the normalized credentials are encrypted and stored as base64 ciphertext.
- When OS encryption is unavailable, the same validated credentials are stored as plaintext JSON with a `encrypted: false` marker in a mode `0600` file.
- Writes use a temporary file plus rename in a mode `0700` directory.
- Corrupt, unsupported, incomplete, or undecryptable vault files fail loudly instead of silently falling back.
- Saved keys travel only to the loopback studio server in the body of each agent request. They are never logged or bundled into renderer code.

Window and IPC hardening:

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`, and no Node globals in the renderer.
- Every `ipcMain.handle` call rejects senders that are not the main window web contents.
- New windows are denied and navigation away from the loopback studio origin is blocked.
- The studio server listens on `127.0.0.1` only, requiring same-origin requests for the API, preview route, and terminal and run WebSockets.
- Workspace file paths are jailed inside the active workspace root; traversal, absolute paths, and null bytes are rejected.
- Preview documents load inside an iframe sandbox with `allow-scripts` only, so local HTML can run scripts without gaining same-origin access to the studio, while preview responses send `frame-ancestors 'self'`, `X-Frame-Options: SAMEORIGIN`, and `cache-control: no-store`.
- The Chrome Content Security Policy restricts scripts, objects, base URIs, and form actions.

Browser development mode (`npm run dev`) keeps the original local storage key `typeshi:agent:v1` because no Electron bridge is present.

## Editor and reference workflow

The workspace editor is unrestricted. Open any file, edit it directly with line numbers, copy it, paste or rearrange content freely, then save with the Save button or Ctrl/Cmd+S. Modified files show a Modified chip until they are written back through the workspace API. The Practice button remains available as an optional drill using the current editor content.

Agent code cards show line numbers and a Reference action. Reference pins the snippet into a dedicated pane beside the editor, with file tabs for multiple pinned replies, syntax highlighting, line numbers, Copy, and close controls. Drag the vertical divider to resize the pane, or use the maximize toggle to expand the reference over the center workspace while keeping the editor mounted and its unsaved draft intact.

## Running the active file

Press Run in the editor toolbar or Ctrl/Cmd+Enter while the editor is focused. Unsaved editor content is written to disk first so the output always matches the draft on screen. Typeshi resolves the runtime from the active file extension and spawns it in the active workspace root: `.ts`, `.mts`, `.cts`, `.js`, `.mjs`, and `.cjs` use the bundled Node runtime through `ELECTRON_RUN_AS_NODE`, `.go` uses `go run`, `.py` uses `python3`, and `.sh` uses `bash`. `.html` and `.htm` files open the floating local Preview window instead of spawning a process. `.css` files resolve the HTML page that links them and open that page in the floating Preview window: the server prefers an exact `<link href>` match across relative paths, query strings, hashes, and workspace-absolute paths, then falls back to a sibling or workspace `index.html`, and reports `No HTML preview found for <path>` when no HTML page exists. Other unsupported extensions such as `.tsx` fail inside the Output panel with a clear message instead of guessing a command.

The Output panel opens under the editor, separate from the interactive terminal, only while a run is active or has output to show. It shows the command, a live running status with elapsed time, and stdout in light text with stderr in danger red after ANSI escape codes are stripped. When the process exits it reports `exit 0`, the failing exit code, `stopped`, or `failed`, plus the final duration. Stop sends SIGTERM to the process group and escalates to SIGKILL after 400 ms. Runs are capped at 256 KB of output, the WebSocket runner requires same-origin upgrades and workspace-jailed paths, and closing the socket or switching workspaces kills the process tree. Drag the Output separator to resize the panel; its height persists across reloads and is reused by the next run. There is no empty idle Output placeholder: Clear removes a finished error or output panel, empties the log of a running one, and a reload with no run keeps the slot hidden. Hide collapses the panel until the next Run.

HTML files use the same Run action to open a floating browser-like Preview window over the studio. The window sits above a dimmed backdrop with a rounded border, drop shadow, and a window-style header showing the active path chip, a `local` status, Reload preview, and a Close preview X button. It covers nearly the full app viewport while the editor stays intact behind it. Closing with the X button or Esc restores the editor, and running the HTML again after edits saves the draft and reopens the window with the updated page. Relative `<link>`, `<script>`, image, and font URLs resolve against `/preview/<active-file-path>` on the loopback studio server, so a page in `snippets/` can load sibling CSS and JavaScript files from the workspace without a separate dev server. Reload preview reloads the current file from disk. The iframe is sandboxed with `allow-scripts` only, so scripts can update the page but cannot access the parent studio document. Running a `.css` file directly opens the HTML page that links it in the same floating Preview window, so editing a stylesheet and pressing Run shows the styled page without switching files.

## Running a project

The chevron button next to Run opens the Run options menu. It repeats the Active file action and lists the detected Project runner for the active workspace root, or explains what to add when none is detected. Detection runs fresh from the server whenever the workspace tree changes and follows this precedence:

1. `typeshi.json` with a custom command, either `{"run": "npm run dev"}` or `{"run": {"command": "go run .", "label": "api"}}`, executed through `bash -lc` in the workspace root.
2. `package.json` scripts in `dev`, `start`, `serve`, `preview` order, followed by the first script if none of those exist, run with `npm run <script>`. When there are no scripts, a string `main` file is run with the bundled Node runtime.
3. `go.mod` with `go run .`.
4. `main.py`, then `app.py`, with `python3`.
5. `index.html` or `index.htm`: a root entry wins, otherwise the shallowest nested index entry such as `snippets/index.html` opens in the floating Preview window instead of spawning a command.
6. `Cargo.toml` with `cargo run`.

Project commands stream into the same Output panel as active file runs with the same 256 KB cap, ANSI stripping, Stop process-group termination, and idle-panel removal. Running a project executes the saved workspace from its root, so multi-file scripts that import sibling modules work without running each file separately.

## Agent workspace awareness

Each live agent prompt sends the active editor file path with the conversation. The server builds bounded workspace context before contacting the provider: it lists workspace files, marks the active file, includes the active file content, prioritizes files named in the prompt, fills remaining slots with other text files up to 6 files, 8000 characters per file, and 12000 characters total, and skips ignored directories, symlinks, binaries, and oversized files. The composed system prompt tells the agent to reuse existing filenames, classes, IDs, and markup, so asking for a stylesheet for an existing `index.html` gives the model the real markup to target. The Agent panel footer shows the current context path, such as `Context: index.html`.

### Agent attachments and prompt editing

The Agent composer accepts up to four attachments per prompt: PNG, JPEG, WebP, or GIF images up to 4 MB each, and text or code files up to 256 KB each. Use the paperclip picker, drag files onto the composer, or paste an image into the textarea. Pending attachments appear as removable chips with an image thumbnail or file icon, filename, and size, and the prompt can be sent with attachments alone. Server validation checks counts, sanitized names, image MIME types, base64 data, decoded byte limits, and image magic bytes, returning clear 400 or 413 errors for bad input. Agent JSON requests allow up to 8 MB so a valid image payload fits. Attachments stay in renderer memory for the session and are never written to local storage.

Text and code attachments are appended to the provider system context under an `ATTACHED FILE` header, while images are added to the latest user message as provider-native multimodal parts: `image_url` data URLs for OpenAI-compatible APIs, base64 image sources for Anthropic, and `inline_data` parts for Gemini. Sent user messages keep their attachment chips and expose an inline Edit action that loads the prompt, preserves attachments, drops later replies, and resends from that point. Failed assistant replies show Retry, and the latest successful reply shows Regenerate.

Provider networking prefers IPv4 DNS results before connecting, which avoids `Could not reach provider: fetch failed` timeouts on machines with broken IPv6 routes, and network errors include the underlying cause code such as `ETIMEDOUT` for faster diagnosis.

## Typing rules

Practice mode is an optional drill; the main editor itself never locks or matches against a target. In practice, the target file is fixed. Each keystroke is compared with the next target character and entered at the cursor, so a typo advances progress instead of being rejected. Wrong typed characters stay visible in danger red, and the active caret blinks red after a mistake while correct typing returns it to white. Backspace rewinds inside the typed prefix so mistakes can be corrected, while historical errors remain counted for accuracy. Paste, drop, and multiline input are blocked. Leave practice with the labeled Exit practice button in the header or press Esc while the agent settings dialog is closed.

Auto-indent is enabled by default. Pressing Enter at the end of a line consumes the target line break, trailing whitespace, and the next line's indentation as assisted characters. Assisted characters count as reproduced content but not as typed keystrokes, keeping WPM honest. Toggle it off in the practice header to type every space.

Completing a session writes the exact source back to the active workspace file through the API.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd+B` | Toggle explorer |
| `Ctrl/Cmd+Shift+A` | Toggle agent |
| Ctrl/Cmd+Backtick | Toggle terminal |
| `Ctrl/Cmd+S` | Save the active editor file |
| `Ctrl/Cmd+Enter` | Run the active file from the editor |
| `Esc` | Exit the active practice session |
| `Ctrl/Cmd+,` | Open agent settings |
| `Enter` | Send agent prompt |
| `Shift+Enter` | New line in agent prompt |

## Containerized testing

`./test.sh` enforces the local 50 percent free-capacity resource budget before starting containers:

1. Removes stale containers whose names start with `typeshi-`.
2. Builds the cached `node:22-bookworm-slim` runtime base with Electron and Xvfb libraries, then installs frozen dependencies with `npm ci --ignore-scripts` and the explicit Electron binary install.
3. Runs `npm run typecheck` and `npm test` in a network-disabled container as the host user.
4. Rebuilds `node-pty` against the Electron 45 ABI in the test stage.
5. Runs Playwright `_electron.launch` under `xvfb-run` at 1920x1080 with `--no-sandbox`.

The Electron e2e flow covers:

- Launching through the preload bridge and verifying desktop window controls and workspace switcher.
- Opening `snippets/fizzbuzz.ts`, verifying the labeled Exit practice button and Escape shortcut exit practice while the settings dialog absorbs its own Escape, then re-entering and practicing to completion and saving the file.
- Streaming an offline demo agent reply, pinning it into the resizable reference pane, resizing and maximizing the pane, editing and saving `snippets/fizzbuzz.ts` with both the Save button and Ctrl+S while checking the reference line numbers, then saving the agent file and toggling every panel.
- Reloading to confirm layout persistence and workspace restore.
- Saving DeepSeek `deepseek-v4-pro` credentials into the vault, checking no secret reaches local storage, checking mode `0600` and encryption-if-available, reloading, and clearing back to demo mode.
- Running the active file flow: Run options shows the no-project guidance and closes on Escape; Run opens the Output panel with command, exit 0, stdout, and red stderr; Clear hides the Output panel and resizer completely; a long task shows running status with Stop and live output, resizes Output, then stops; Hide collapses the panel; dirty editor content saves through Ctrl+Enter before running; a failing Python script reports exit 3 with stripped ANSI stderr; `unsupported.tsx` reports `No runner configured for .tsx files`; reload keeps the idle Output hidden, and a fresh Run reuses the persisted resized height.
- Local HTML preview flow: Run on `snippets/preview-demo.html` opens a floating browser-like Preview dialog over a dimmed backdrop with the path chip, local status, Reload preview, Close preview X button, white iframe canvas, computed card styles from sibling CSS, and script-updated text from sibling JavaScript while sandbox isolation blocks parent document access; clicking Close preview returns to the editor; editing the HTML and pressing Ctrl+Enter saves it and reopens the floating preview with the new line; editing the file on disk and clicking Reload preview refreshes the iframe; Escape closes the floating preview and leaves no idle Output panel; running `snippets/preview-demo.css` directly opens the linked `snippets/preview-demo.html` in the floating Preview window with the CSS applied.
- Project runner flow: a package.json project with `index.js` importing `helper.js` shows `Run project npm run start` in the Run options menu, streams the two-file output with `exit 0` in the Output panel, hides Output completely after Clear, and shows the Agent context indicator moving from `Context: index.js` to `Context: helper.js` when switching files.
- Agent attachments, editing, and regeneration flow: attaching a PNG image and a text spec through the composer input shows removable chips with metadata, sending includes both validated attachments in the `/api/agent` request payload, the sent user bubble keeps its attachment chips and Edit action, editing the prompt resends only the edited user message with both attachments preserved, and Regenerate streams a fresh reply with the same attachments.
- Running `echo typeshi-ok` in the real terminal.
- Switching to a second workspace through the native dialog IPC path, verifying the explorer, `state.json`, and the new PTY working directory, plus the reveal-folder path.
- Maximizing and closing the window, then confirming the loopback server shut down.

Screenshots are written to `docs/preview/screenshots/` and catalogued in [docs/preview/allpages.md](docs/preview/allpages.md). The flow fails on any browser console or page error.

## Packaging pipeline

`Dockerfile` is a multi-stage BuildKit pipeline:

- `runtime`: the cached `node:22-bookworm-slim` base that installs the compiler toolchain, Electron and Xvfb runtime libraries, `dpkg`, and `fakeroot` once so source changes reuse the layer.
- `deps`: installs frozen dependencies with `npm ci --ignore-scripts`, then explicitly runs `node node_modules/electron/install.js` and builds `node-pty`.
- `build`: copies only source inputs and runs `npm run build` (typecheck, Vite renderer build, esbuild main and preload bundles).
- `test`: rebuilds `node-pty` for Electron and runs the Playwright suite under Xvfb.
- `package`: copies packaging scripts, rebuilds `node-pty`, runs `@electron/packager` with pruning and without asar for native module reliability, then builds the Debian package with `electron-installer-debian`.
- `export`: a `scratch` stage that outputs `output/deb/typeshi_1.0.0_amd64.deb` through `docker build --output type=local`.

## Project layout

```text
assets/logo/          Monochrome >_ application icons (PNG sizes and ICO)
electron/             Electron main, preload, and lib helpers
electron/lib/         Launch args, app state, workspace seeding, vault, IPC
packaging/            Debian postinst and postrm scripts
scripts/              Electron bundler, icon generator, Debian packagers, resource budget
server/               HTTP API, agent providers, workspace jail, PTY socket
server/agent/         Agent routes, workspace context, prompt, and providers
server/preview/       Workspace preview asset route for local HTML files
server/run/           Runner spec, project plan and HTML entry detection, output sanitizer, and run WebSocket
shared/               DTOs, credential validation, desktop bridge contract
src/                  React renderer (app shell, studio, explorer, agent, terminal)
src/agent/composer/   Attachment chips, picker hook, and Agent composer
src/agent/message/    Editable user prompt bubble with attachment display
src/run/              Run state, hook, Run options menu, Output panel, and floating Preview overlay
tests/                Node unit tests for engine, server, and desktop modules
e2e/                  Playwright Electron spec and workspace fixture
workspace/            Starter workspace copied on first launch
docs/preview/         Captured screenshots and allpages catalogue
```

## Development without Docker

```bash
npm ci --ignore-scripts
node node_modules/electron/install.js
npm rebuild node-pty
npm run build
npm start
```

Useful commands:

```bash
npm run typecheck
npm test
npm run build:renderer
npm run build:electron
npm run dev
```

`npm run dev` serves the browser studio without Electron. `npm run dev:desktop` builds everything and launches Electron from source.

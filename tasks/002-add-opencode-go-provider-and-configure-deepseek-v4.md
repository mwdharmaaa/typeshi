---
id: "002"
title: "Add OpenCode Go provider and configure DeepSeek V4.1 Flash 1214"
type: "feature"
status: "done"
created_at: "2026-12-17"
updated_at: "2026-12-17"
---

# [Feature] Add OpenCode Go provider and configure DeepSeek V4.1 Flash 1214

## Description
Add first-class OpenCode Go provider support to Typeshi with the verified `deepseek-v4.1-flash` model at `https://opencode.ai/zen/go/v1`, send the mandatory `x-opencode-session` header on OpenCode gateway requests, rebuild the Debian package, and store the active OpenCode Go key in the encrypted desktop vault so the model works immediately.

## Acceptance Criteria
- [x] Add OpenCode Go preset with base URL `https://opencode.ai/zen/go/v1` and verified `deepseek-v4.1-flash` model suggestion
- [x] Send mandatory `x-opencode-session` header on OpenCode gateway chat completion requests
- [x] Cover preset resolution and header behavior with unit tests and Electron e2e assertions
- [x] Run containerized typecheck, unit tests, and Playwright Electron e2e
- [x] Rebuild the Debian package, stage the updated desktop app for immediate launch, configure the encrypted vault with OpenCode Go credentials, and verify a live streaming reply
- [x] Update documentation and verification evidence

## Context / Notes
- Root cause: the existing Typeshi vault stored an OpenCode Go key against `https://api.deepseek.com`, which returned 401 invalid API key, and OpenCode Go chat completions require `x-opencode-session`.
- Verified live OpenCode Go models endpoint returns `deepseek-v4.1-flash` named `DeepSeek V4.1 Flash 1214`.
- Container test result: typecheck passed, 75 unit tests passed, Playwright Electron e2e passed under Xvfb.
- Debian package rebuilt at `output/deb/typeshi_1.0.0_amd64.deb`.
- Updated app staged at `~/.local/opt/typeshi` with wrapper `~/.local/bin/typeshi` and user desktop entry `~/.local/share/applications/typeshi.desktop`; wrapper reuses the installed root-owned `/usr/lib/typeshi/chrome-sandbox` through `CHROME_DEVEL_SANDBOX`.
- The system-wide apt copy still points at the previous build because reinstall needs interactive sudo. Run `./install.sh --skip-tests` when sudo access is available to refresh it.
- Encrypted vault `~/.config/Typeshi/agent-credentials.json` now stores provider `openai`, base URL `https://opencode.ai/zen/go/v1`, model `deepseek-v4.1-flash`, and the active OpenCode Go key with mode `0600` under `gnome_libsecret`.
- Live proof: Typeshi provider code streamed a valid code fence reply, and the running desktop app displayed `LIVE deepseek-v4.1-flash` with a code card reply and no provider error.
- Verification package: `tests/verifications/tasks/task-002-add-opencode-go-provider-and-configure-deepseek-v4/audit-001` (revision 1, 100/100, 2 screenshots).

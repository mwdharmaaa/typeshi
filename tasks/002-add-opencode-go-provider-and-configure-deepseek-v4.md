---
id: "002"
title: "Add OpenCode Go provider and configure DeepSeek V4.1 Flash 1214"
type: "feature"
status: "in-progress"
created_at: "2026-12-17"
updated_at: "2026-12-17"
---

# [Feature] Add OpenCode Go provider and configure DeepSeek V4.1 Flash 1214

## Description
Add first-class OpenCode Go provider support to Typeshi with the verified `deepseek-v4.1-flash` model at `https://opencode.ai/zen/go/v1`, send the mandatory `x-opencode-session` header on OpenCode gateway requests, rebuild and reinstall the Debian package, and store the active OpenCode Go key in the encrypted desktop vault so the model works immediately.

## Acceptance Criteria
- [ ] Add OpenCode Go preset with base URL `https://opencode.ai/zen/go/v1` and verified `deepseek-v4.1-flash` model suggestion
- [ ] Send mandatory `x-opencode-session` header on OpenCode gateway chat completion requests
- [ ] Cover preset resolution and header behavior with unit tests and Electron e2e assertions
- [ ] Run containerized typecheck, unit tests, and Playwright Electron e2e
- [ ] Rebuild and reinstall the Debian package, configure the encrypted vault with OpenCode Go credentials, and verify a live streaming reply
- [ ] Update documentation and verification evidence

## Context / Notes
- Root cause: the existing Typeshi vault stored an OpenCode Go key against `https://api.deepseek.com`, which returned 401 invalid API key.
- Verified live OpenCode Go models endpoint returns `deepseek-v4.1-flash` named `DeepSeek V4.1 Flash 1214`.
- OpenCode Go chat completions reject requests without `x-opencode-session` using `MissingSessionID`.
- Target files: src/agent/agent-presets.ts, src/agent/model-catalog.ts, server/agent/providers/openai.ts, tests/agent-presets.test.ts, tests/agent-providers.test.ts, e2e/electron.spec.ts, README.md

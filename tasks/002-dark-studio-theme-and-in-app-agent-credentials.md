---
id: "002"
title: "Dark studio theme and in-app agent credentials"
type: "feature"
status: "done"
created_at: "2026-12-15"
updated_at: "2026-12-15"
---

# [Feature] Dark studio theme and in-app agent credentials

## Description
Dark studio theme and in-app agent credentials

## Acceptance Criteria
- [x] Dark monochrome theme across every panel, code view, terminal, and toast
- [x] Agent settings dialog with provider presets, base URL, model, and API key
- [x] Credentials stored in the browser and sent per request, never logged server side
- [x] Three streaming protocols: OpenAI-compatible, Anthropic, Gemini
- [x] Effective agent status reflects saved credentials and survives reload
- [x] Unit tests for credential validation and provider stream parsing
- [x] Playwright flow covers settings save, reload persistence, and demo reset
- [x] README and env template updated for the new configuration path

## Context / Notes
- Target files: src/styles/tokens.css, src/agent, server/agent
- Dependencies: none added

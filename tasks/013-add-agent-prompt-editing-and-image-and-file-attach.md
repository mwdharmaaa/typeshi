---
id: "013"
title: "Add agent prompt editing and image and file attachments"
type: "feature"
status: "done"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Feature] Add agent prompt editing and image and file attachments

## Description
Expand the Agent chat beyond basic send and clear so it feels like a real coding assistant composer. Users should be able to attach local images and text or code files to a prompt, see removable attachment chips with image thumbnails or file icons, send them to live OpenAI-compatible, Anthropic, or Gemini providers, edit an already sent prompt and resend it with its attachments preserved, regenerate the latest assistant reply, and retry failed responses. Attachments must be validated, bounded, and formatted correctly per provider while staying local to memory only.

## Acceptance Criteria
- [x] Shared attachment contracts define image and text attachment shapes, max count, byte caps, supported image MIME types, and text/code attachment classifiers; AgentRequest accepts optional attachments
- [x] Server sanitizes attachments with strict validation for count, names, image MIME, base64, decoded size, image magic bytes, and text byte size, returning clear 400/413 errors
- [x] Agent route reads larger JSON bodies for attachments, injects text attachment content into the workspace context, notes attached image names, and passes validated attachments to live providers
- [x] OpenAI-compatible, Anthropic, and Gemini providers format the latest user message as multimodal content parts with image data, preserving plain string messages when no images are attached
- [x] Loopback provider integration tests verify text attachment content in the system prompt and image data URL in the provider request alongside sanitization and provider-builder unit tests
- [x] Frontend attachment helper reads supported images as base64 and text/code files as headers and metadata, with unit tests for base64 conversion
- [x] Agent composer supports file picker, drag and drop, pasted images, removable attachment chips with thumbnails or file icons, max four files, size checks, error feedback, and send with empty text when attachments exist
- [x] Sent user messages display their attachment chips and an inline Edit action that loads the prompt and attachments, saves and resends through the edited message, truncates later replies, and preserves attachments
- [x] Assistant messages offer Retry on errors and Regenerate on the latest successful reply; both stream a fresh response with busy and stop handling intact
- [x] Agent composer and user message UI are decomposed into atomic components under src/agent with accessible labels and styled hover, focus, drag, and disabled states
- [x] Electron Playwright e2e verifies attaching an image and text file, sending with attachment chips, editing the sent prompt with attachments preserved, regenerating a reply, and fresh reviewed screenshots
- [x] README, preview catalogue, and sealed task-013 verification package plus global verification are updated with 100/100 evidence
- [x] Containerized typecheck, unit tests, build, and Electron e2e pass in Docker within the 50% free-capacity budget

## Context / Notes
- Target files: `shared/attachments.ts`, `shared/types.ts`, `server/http/json.ts`, `server/agent/agent-attachments.ts`, `server/agent/agent-routes.ts`, `server/agent/providers/*`, `src/agent/*`, `src/components/icons.tsx`, `e2e/agent-flow.spec.ts`, `tests/agent-attachments.test.ts`
- Dependencies: None added; uses Node built-ins, existing loopback server, React 19, and Tailwind v4
- Verification: `./test.sh` passed typecheck, 135 unit tests, build, and all four Playwright Electron specs; sealed package `tests/verifications/tasks/task-013-add-agent-prompt-editing-and-image-and-file-attach/audit-001` verified at 100/100 with 3 screenshots, and the portable auditor reports 10 verified packages with 0 issues.

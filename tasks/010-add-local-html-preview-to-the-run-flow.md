---
id: "010"
title: "Add local HTML preview to the run flow"
type: "feature"
status: "done"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Feature] Add local HTML preview to the run flow

## Description
Running an `.html` or `.htm` file from the editor should render it locally inside Typeshi instead of failing with an unsupported runner error. The loopback studio server serves workspace files under `/preview/<relative-path>` with proper MIME types, workspace path jailing, and frame isolation headers so relative CSS, JavaScript, and images load beside the HTML. The editor area shows an embedded sandboxed Preview panel with path chip, local status, Reload, and Hide actions, sharing the resizable persisted Output slot.

## Acceptance Criteria
- [x] Shared run contract exposes HTML preview path detection and a deterministic preview URL builder
- [x] Loopback server serves workspace preview assets with correct MIME types, no-store caching, frame-ancestors self, workspace jail, method limits, and dynamic workspace root support
- [x] Server integration tests cover HTML, CSS, JS, binary assets, missing files, path traversal, directory paths, disallowed methods, and runtime workspace switching
- [x] Run on `.html` or `.htm` saves pending edits, opens the Preview panel, and renders the local file in a sandboxed iframe without allowing parent document access
- [x] Preview panel provides path chip, local status, Reload preview, Hide preview, persisted layout visibility and height, and resets on workspace switch
- [x] Electron Playwright e2e verifies default HTML preview with relative CSS and JS, edited rerun through Ctrl+Enter, disk reload through Reload preview, sandbox isolation, and console cleanliness with reviewed screenshots
- [x] README, preview catalogue, and sealed task-010 verification package are updated with 100/100 evidence
- [x] Containerized typecheck, unit tests, build, and Electron e2e pass in Docker within the 50% free-capacity budget

## Context / Notes
- Target files: `shared/run.ts`, `server/preview/*`, `server/api.ts`, `server/app-server.ts`, `src/run/*`, `src/app/App.tsx`, `e2e/run-flow.spec.ts`, `tests/preview-*.test.ts`
- Dependencies: None added; uses Node built-ins, existing loopback server, React 19, and Tailwind v4
- Verification: `./test.sh` passed typecheck, 106 unit tests, build, and both Playwright Electron specs; sealed package `tests/verifications/tasks/task-010-add-local-html-preview-to-the-run-flow/audit-001` verified at 100/100 with 3 screenshots, and the portable auditor reports 7 verified packages with 0 issues.

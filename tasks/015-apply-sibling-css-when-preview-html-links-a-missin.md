---
id: "015"
title: "Apply sibling CSS when preview HTML links a missing stylesheet"
type: "fix"
status: "done"
created_at: "2026-12-21"
updated_at: "2026-12-21"
---

# [Fix] Apply sibling CSS when preview HTML links a missing stylesheet

## Description
When a workspace HTML file links a local stylesheet that does not exist, such as `logn.css`, while a sibling stylesheet such as `style.css` exists in the same folder, the Preview window serves the HTML unstyled even though the workspace has CSS. The preview server must rewrite missing local stylesheet links in the served preview HTML to an unambiguous sibling stylesheet without mutating the workspace file, and the agent prompt must require emitted HTML link href values to match the emitted CSS block path.

## Acceptance Criteria
- [x] Preview HTML responses rewrite missing local stylesheet links to an existing sibling stylesheet, preferring same-stem, style.css, styles.css, or main.css names, then a unique CSS sibling
- [x] Existing local stylesheet links, external stylesheet links, and ambiguous multiple-CSS folders without a preferred name stay untouched in the served preview HTML
- [x] Preview rewrite works for root-absolute local hrefs by converting them to relative paths when the target exists
- [x] Workspace HTML files on disk are never modified by the preview rewrite
- [x] Agent system prompt requires HTML link href and script src values to match the emitted target file path relative to the HTML file
- [x] Unit and integration tests cover missing-link sibling fallback, untouched links, ambiguous CSS folders, root-absolute existing hrefs, and the prompt rule
- [x] Electron Playwright e2e runs a CSS file in a folder whose HTML links missing logn.css, confirms the linked preview applies style.css computed styles, and captures fresh reviewed screenshots
- [x] README documents preview sibling CSS fallback and multi-file link consistency
- [x] Containerized typecheck, unit tests, build, and Electron e2e pass in Docker within the 50% free-capacity budget
- [x] Sealed task-015 verification package, index, and global verification report are updated with 100/100 evidence, then the desktop app is rebuilt and reinstalled locally

## Context / Notes
- Target files: `server/preview/preview-routes.ts`, `server/preview/style-links.ts`, `server/agent/agent-prompt.ts`, `tests/preview-routes.test.ts`, `tests/agent-workspace-context.test.ts`, `e2e/run-flow.spec.ts`, `README.md`
- Dependencies: None added; uses Node built-ins, existing loopback server, React 19, and Tailwind v4
- Verification: `./test.sh`, portable package auditor, fresh Electron screenshots for task-015, then `make package` and local reinstall
- 2026-12-21: Containerized `./test.sh` passed typecheck, unit tests, build, and all 4 Playwright Electron specs; `e2e/run-flow.spec.ts` runs `test/style.css` beside `test/page.html` linking missing `logn.css`, verifies the preview applies `style.css` computed styles (white 16px-radius 32px-padding card, gray page background), and confirms the workspace HTML stays unchanged.
- 2026-12-21: Sealed task-015 package at `tests/verifications/tasks/task-015-apply-sibling-css-when-preview-html-links-a-missin/audit-001` scored 100/100 with 2 reviewed screenshots; portable auditor reports 12 verified packages and 0 issues.
- 2026-12-21: `make package` built `output/deb/typeshi_1.0.0_amd64.deb` (sha256 `e045057ce1d28395117481e68bea9134538440a04ea205687b972ad42af59681`), extracted into `~/.local/opt/typeshi` without the bundled chrome-sandbox, and relaunched via `~/.local/bin/typeshi`; installed bundle contains the preview stylesheet rewrite and the HTML link path prompt rule.

---
id: "015"
title: "Apply sibling CSS when preview HTML links a missing stylesheet"
type: "fix"
status: "in-progress"
created_at: "2026-12-21"
updated_at: "2026-12-21"
---

# [Fix] Apply sibling CSS when preview HTML links a missing stylesheet

## Description
When a workspace HTML file links a local stylesheet that does not exist, such as `logn.css`, while a sibling stylesheet such as `style.css` exists in the same folder, the Preview window serves the HTML unstyled even though the workspace has CSS. The preview server must rewrite missing local stylesheet links in the served preview HTML to an unambiguous sibling stylesheet without mutating the workspace file, and the agent prompt must require emitted HTML link href values to match the emitted CSS block path.

## Acceptance Criteria
- [ ] Preview HTML responses rewrite missing local stylesheet links to an existing sibling stylesheet, preferring same-stem, style.css, styles.css, or main.css names, then a unique CSS sibling
- [ ] Existing local stylesheet links, external stylesheet links, and ambiguous multiple-CSS folders without a preferred name stay untouched in the served preview HTML
- [ ] Preview rewrite works for root-absolute local hrefs by converting them to relative paths when the target exists
- [ ] Workspace HTML files on disk are never modified by the preview rewrite
- [ ] Agent system prompt requires HTML link href and script src values to match the emitted target file path relative to the HTML file
- [ ] Unit and integration tests cover missing-link sibling fallback, untouched links, ambiguous CSS folders, root-absolute existing hrefs, and the prompt rule
- [ ] Electron Playwright e2e runs a CSS file in a folder whose HTML links missing logn.css, confirms the linked preview applies style.css computed styles, and captures fresh reviewed screenshots
- [ ] README documents preview sibling CSS fallback and multi-file link consistency
- [ ] Containerized typecheck, unit tests, build, and Electron e2e pass in Docker within the 50% free-capacity budget
- [ ] Sealed task-015 verification package, index, and global verification report are updated with 100/100 evidence, then the desktop app is rebuilt and reinstalled locally

## Context / Notes
- Target files: `server/preview/preview-routes.ts`, `server/preview/style-links.ts`, `server/agent/agent-prompt.ts`, `tests/preview-routes.test.ts`, `tests/agent-workspace-context.test.ts`, `e2e/run-flow.spec.ts`, `README.md`
- Dependencies: None added; uses Node built-ins, existing loopback server, React 19, and Tailwind v4
- Verification: `./test.sh`, portable package auditor, fresh Electron screenshots for task-015, then `make package` and local reinstall

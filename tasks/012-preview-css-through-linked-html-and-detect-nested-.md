---
id: "012"
title: "Preview CSS through linked HTML and detect nested HTML project entry"
type: "fix"
status: "done"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Fix] Preview CSS through linked HTML and detect nested HTML project entry

## Description
Running a `.css` file currently fails with `No runner configured for .css files`, and project detection only looks for a root `index.html`, so workspaces whose HTML lives in a subfolder such as `snippets/index.html` get no project preview plan. Running CSS should open the floating Preview window on the HTML page that links that stylesheet, with sensible sibling fallback, and HTML project detection should find the shallowest nested `index.html`/`index.htm` when no root entry exists.

## Acceptance Criteria
- [x] Shared run protocol adds a server-directed preview event carrying the HTML path to preview
- [x] HTML project entry detection prefers root `index.html`/`index.htm`, then the shallowest nested index entry in the workspace tree
- [x] Running a `.css` file resolves the linking HTML page by relative href, query or hash stripping, and workspace absolute href, with same-directory or sibling index fallback, and fails clearly when no HTML page exists
- [x] Run socket sends a preview event for CSS targets and opens no child process; frontend useRun handles preview events by opening the floating Preview overlay with no idle Output panel
- [x] Server unit and integration tests cover nested project entry detection, linked CSS resolution across folders, query strings, fallback siblings, missing HTML errors, and socket preview events
- [x] Electron Playwright e2e runs `preview-demo.css` and verifies the floating Preview opens the linked page with applied styles and fresh reviewed screenshot
- [x] README, preview catalogue, and sealed task-012 verification package plus global verification are updated with 100/100 evidence
- [x] Containerized typecheck, unit tests, build, and Electron e2e pass in Docker within the 50% free-capacity budget

## Context / Notes
- Target files: `shared/run.ts`, `server/run/html-projects.ts`, `server/run/project-plan.ts`, `server/run/socket.ts`, `src/run/use-run.ts`, `e2e/run-flow.spec.ts`, `tests/project-*.test.ts`
- Dependencies: None added; uses Node built-ins, existing loopback server, React 19, and Tailwind v4
- Verification: `./test.sh` passed typecheck, 128 unit tests, build, and all three Playwright Electron specs; sealed package `tests/verifications/tasks/task-012-preview-css-through-linked-html-and-detect-nested-/audit-001` verified at 100/100 with 2 screenshots, and the portable auditor reports 9 verified packages with 0 issues.

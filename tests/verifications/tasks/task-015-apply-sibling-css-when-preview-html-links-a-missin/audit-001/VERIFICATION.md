# TASK VERIFICATION - Preview Sibling CSS Fallback For Missing Stylesheet Links

- Status: **VERIFIED**
- Package score: **100/100**
- Revision: 1
- Generated: 2026-12-21T06:55:58.000Z
- Project: typeshi
- Target: Electron 45 loopback studio on 127.0.0.1 (ephemeral port)
- Run: typeshi-task015-r1-20261221
- Git commit: `70ce3077cf5902cf88e61791d73e672422cbebd7`
- Audit scope: task `task-015`
- Browser: Electron 45.7.0 (Chromium) at 1919x1079
- Vision model: `deepseek-v4.1-flash`
- Task spec SHA-256: `66c0689dc533c7a3000f369b4a4851da63185ba5c360bd55b98fe7815c55c736`

## Executive Result

When a workspace HTML file links a local stylesheet that does not exist, such as `logn.css`, while an unambiguous sibling stylesheet such as `style.css` exists, the preview server now rewrites that link in the served preview HTML to the existing sibling without touching the file on disk. Existing local links, external links, and ambiguous multi-CSS folders remain untouched, and root-absolute local links to existing files are converted to relative preview paths. The agent system prompt also requires HTML link href and script src values to match the emitted target file path relative to the HTML file. Running `test/style.css` now opens the linked `test/page.html` preview with the sibling CSS computed styles applied instead of unstyled HTML. Both required states reached 100/100 with goal and intent PASS.

## Coverage

| Metric | Value |
| :--- | :--- |
| Pages | 1 |
| Required states | 2 |
| Screenshots | 2 |
| Blocked states | 0 |
| Findings | 0 |
| Minimum score | 100/100 |

## Audit Goals

| Goal | Priority | Requirement |
| :--- | :--- | :--- |
| preview-link-fallback | must | Preview HTML rewrites missing local stylesheet links to an existing sibling CSS file with preferred names or a unique CSS sibling, leaves existing, external, and ambiguous links untouched, and never mutates disk files. |
| agent-link-consistency | must | Agent system prompt requires HTML link href and script src values to match the emitted target file path relative to the HTML file. |
| preview-verified-css | must | Running style.css when linked HTML points to missing logn.css opens the preview with sibling CSS computed styles applied. |

## Work Performed

| # | Page | Feature | Interaction | Expected | Goal | Intent | Score | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | / | preview | Open `test/style.css`, whose sibling `test/page.html` links the missing `logn.css` file. | CSS chip, Run action, complete login stylesheet, and Agent footer Context path are visible with no idle Output panel. | PASS | PASS | 100/100 | [studio-preview-missing-css-source](#studio-preview-missing-css-source) |
| 2 | / | preview | Click Run on `test/style.css`. | Linked `test/page.html` opens in the Preview window with the sibling `style.css` applied: white rounded card, gray page background, and dark Sign in button. | PASS | PASS | 100/100 | [studio-preview-missing-css-styled](#studio-preview-missing-css-styled) |

## Coverage Ledger

| State | Page | Feature | Req | Status | Score | Goal | Intent | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| studio-preview-missing-css-source | / | preview | yes | passed | 100/100 | PASS | PASS | [evidence](#studio-preview-missing-css-source) |
| studio-preview-missing-css-styled | / | preview | yes | passed | 100/100 | PASS | PASS | [evidence](#studio-preview-missing-css-styled) |

## Screenshot Evidence

### studio-preview-missing-css-source

![CSS file ready to run beside a sibling HTML that links a missing stylesheet](screenshots/run-001/studio/preview/missing-css-source.png)

- Page: `/` (Electron loopback studio)
- Feature: preview (source)
- Interaction: Open `test/style.css` from the explorer before clicking Run.
- Expected: The editor shows `test/style.css` with the CSS chip, Run action, complete login card stylesheet, and Agent footer Context path while no idle Output panel is rendered.
- Description: The explorer lists the `test` folder with `page.html` and the selected `style.css` beside the original snippets and README.md, with 13 files in the workspace. The editor tab strip shows `style.css` active with the CSS chip, 70 lines, 1.0 KB, Copy, Save, Run, Run options, and Practice. The stylesheet renders from the universal reset through the body, `.login-card`, heading, and paragraph rules, and the Agent footer reads Context: test/style.css. No Output panel or idle placeholder is mounted.
- Goal achieved: YES
- Matches intent: YES
- Score: 100/100
- Review verdict: pass
- Screenshot path: `screenshots/run-001/studio/preview/missing-css-source.png`
- Revision captured: 1
- Issues: none
- Recommendations: none

### studio-preview-missing-css-styled

![Running style.css opens the linked HTML preview with sibling styles applied](screenshots/run-001/studio/preview/missing-css-styled.png)

- Page: `/` (Electron loopback studio)
- Feature: preview (sibling-css-fallback)
- Interaction: Click Run while `test/style.css` is the active file.
- Expected: The linked `test/page.html`, whose own link points to missing `logn.css`, opens in the floating Preview window with the sibling `style.css` applied instead of unstyled HTML.
- Description: The floating browser-like Preview dialog covers the viewport over a dimmed backdrop with header chip `test/page.html`, eye icon, Preview label, local status, Reload preview, and Close preview controls. Its white iframe renders the Sign in heading and Welcome back subtitle inside a centered white rounded login card with 32px padding, subtle shadow, and 16px radius over the light gray page background, with a bordered email input and a solid dark Sign in button. Electron e2e read the computed styles of `.login-card` (rgb(255, 255, 255) background, 16px radius, 32px padding) and body (rgb(243, 244, 246) background), confirming the sibling stylesheet was served and applied, and asserted the workspace HTML file stayed unchanged on disk.
- Goal achieved: YES
- Matches intent: YES
- Score: 100/100
- Review verdict: pass
- Screenshot path: `screenshots/run-001/studio/preview/missing-css-styled.png`
- Revision captured: 1
- Issues: none
- Recommendations: none

## Findings and Fixes

- User feedback root cause: the workspace HTML file linked `logn.css`, which did not exist, while the real stylesheet was the sibling `style.css`. The preview server served the HTML verbatim, so the browser request for `logn.css` returned 404 and the Preview window rendered unstyled HTML even though running the CSS file opened that page. The agent prompt also allowed emitted HTML links to drift from the emitted CSS file path.
- Fix: `server/preview/style-links.ts` parses link tags in served preview HTML, detects local stylesheet links whose target does not exist, and rewrites them to an existing sibling CSS file using the same-stem name, `style.css`, `styles.css`, `main.css`, or a unique CSS sibling. Existing local links and external links stay untouched, ambiguous multi-CSS folders without a preferred name stay untouched, root-absolute local hrefs that exist are converted to relative preview paths, and the workspace HTML file is never modified. `server/preview/preview-routes.ts` applies the rewrite only to served HTML responses and updates content length. `server/agent/agent-prompt.ts` now requires HTML link href and script src values to match the emitted target file path relative to the HTML file.
- Integration tests cover missing-link sibling fallback, untouched existing, external, and ambiguous links, root-absolute existing href conversion, workspace disk immutability, and the prompt rule. Electron e2e runs `test/style.css` beside `test/page.html` linking missing `logn.css`, verifies the rewritten preview applies `style.css` computed styles, and asserts zero console errors.
- No screenshot defects were found during revision 1 review; both states passed at 100/100 on first capture.

## Blocked and Untested Items

- No blocked items.
- Live third-party model compliance with the link path prompt rule depends on the provider; the prompt content is asserted by unit tests and the preview fallback is verified directly through the loopback server and Electron e2e.
- Preview link rewriting covers local `<link rel="stylesheet">` tags; missing script tags and stylesheet imports inside CSS are not rewritten.

## Console Errors and Network Failures

- Console errors: 0
- Failed network requests: 0
- Blocked popups: 0

## Existing Evidence Audit

- The portable auditor passed before this package was added: ok true, 11 existing packages verified, 0 issues.
- Existing task-001, task-002, task-005, task-007, task-008, task-009, task-010, task-011, task-012, task-013, and task-014 packages remain sealed and verified at 100/100; this is the first revision for task-015.

## Revision History

| Revision | Status | Score | Run | Screenshots | Generated |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | verified | 100/100 | typeshi-task015-r1-20261221 | 2 | 2026-12-21T06:55:58.000Z |

## Verification Seal

- Manifest: `manifest.json`
- PDF: `VERIFICATION.pdf`
- Seal: 0106aae86d02ca37393b878536e8ad036918cf5db0877a7f508372cdeb919faf
- Screenshot hashes: 2 files hashed in the manifest.

## Artifacts and Reproduce Commands

```bash
./test.sh
node <skill-dir>/scripts/render-verification-pdf.mjs tasks/task-015-apply-sibling-css-when-preview-html-links-a-missin/audit-001/VERIFICATION.md
node <skill-dir>/scripts/audit-verification-packages.mjs .
```

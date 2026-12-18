---
id: "006"
title: "Rebuild and stage updated Typeshi desktop app with mistake-tolerant practice"
type: "chore"
status: "in-progress"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Chore] Rebuild and stage updated Typeshi desktop app with mistake-tolerant practice

## Description
The running desktop app at ~/.local/opt/typeshi still serves the Dec 17 packaged bundle, which blocks wrong keystrokes and contains the old data-error animation none override. Rebuild the Debian package from the current mistake-tolerant devv source inside Docker, stage it into ~/.local/opt/typeshi, restart the running app, and verify the installed bundle and process use the updated behavior.

## Acceptance Criteria
- [ ] Docker BuildKit export builds a fresh output/deb/typeshi_1.0.0_amd64.deb from current devv
- [ ] Extracted package is staged at ~/.local/opt/typeshi while preserving wrapper ~/.local/bin/typeshi and user desktop entry
- [ ] Running desktop app is restarted and its process/bundle serves the new mistake-tolerant practice assets
- [ ] Installed bundle contains is-error styling and blinking data-error caret CSS with no old animation none override

## Context / Notes
- Target files: output/deb/typeshi_1.0.0_amd64.deb (ignored build artifact), ~/.local/opt/typeshi
- Dependencies: Docker BuildKit, dpkg-deb

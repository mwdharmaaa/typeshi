---
id: "006"
title: "Rebuild and stage updated Typeshi desktop app with mistake-tolerant practice"
type: "chore"
status: "done"
created_at: "2026-12-19"
updated_at: "2026-12-19"
---

# [Chore] Rebuild and stage updated Typeshi desktop app with mistake-tolerant practice

## Description
The running desktop app at ~/.local/opt/typeshi still serves the Dec 17 packaged bundle, which blocks wrong keystrokes and contains the old data-error animation none override. Rebuild the Debian package from the current mistake-tolerant devv source inside Docker, stage it into ~/.local/opt/typeshi, restart the running app, and verify the installed bundle and process use the updated behavior.

## Acceptance Criteria
- [x] Docker BuildKit export builds a fresh output/deb/typeshi_1.0.0_amd64.deb from current devv
- [x] Extracted package is staged at ~/.local/opt/typeshi while preserving wrapper ~/.local/bin/typeshi and user desktop entry
- [x] Running desktop app is restarted and its process/bundle serves the new mistake-tolerant practice assets
- [x] Installed bundle contains is-error styling and blinking data-error caret CSS with no old animation none override

## Context / Notes
- Target files: output/deb/typeshi_1.0.0_amd64.deb (ignored build artifact), ~/.local/opt/typeshi
- Dependencies: Docker BuildKit, dpkg-deb
- 2026-12-19: make package rebuilt output/deb/typeshi_1.0.0_amd64.deb (101739136 bytes, sha256 79435292883f8d606a8b42a6827fcc28a09e7512dad23104bb94bc1c13a58566) from current devv inside Docker BuildKit.
- 2026-12-19: Old running app (Dec 17 bundle with the blocking typing engine) was stopped, the new deb extracted into ~/.local/opt/typeshi with chrome-sandbox removed in favor of the root-owned /usr/lib/typeshi/chrome-sandbox, and the updated app was relaunched via ~/.local/bin/typeshi.
- 2026-12-19: Verified running PID 1173713 from ~/.local/opt/typeshi and loopback port 42863 serves assets/index-B0o3KWzi.js and assets/index-CaYWXoqn.css. Installed CSS contains .typing-char.is-error{color:var(--color-danger);background:#f970661f;border-radius:2px} and .typing-surface[data-error=true] .typing-caret:before{background:var(--color-danger);width:3px} with no animation none override, and installed JS contains is-error.

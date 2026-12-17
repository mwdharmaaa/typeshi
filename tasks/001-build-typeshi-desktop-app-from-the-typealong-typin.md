---
id: "001"
title: "Build Typeshi desktop app from the Typealong typing studio"
type: "feature"
status: "done"
created_at: "2026-12-16"
updated_at: "2026-12-17"
---

# [Feature] Build Typeshi desktop app from the Typealong typing studio

## Description
Package the Typealong typing studio as Typeshi, a standalone Electron desktop app for Linux with a custom frameless title bar, loopback studio backend, persistent workspace switching, secure credential storage, verified Docker build and test pipeline, and a Debian package following the Commanda and CamFX desktop app conventions.

## Acceptance Criteria
- [x] Repository initialized on devv with Agenticway workspace skills, research subagent, and task-helper shim
- [x] Studio renderer, shared code, and unit tests imported and branded as Typeshi
- [x] Reusable loopback server bundled into Electron main with persistent port, workspace seeding, and folder switching
- [x] Secure desktop preload bridge for window controls, workspace management, and credential vault with safeStorage fallback
- [x] Custom title bar controls, workspace switcher, and clickable DeepSeek model choices work in the desktop window
- [x] Electron 45 packaging pipeline with Dockerfile, Makefile, install.sh, runapp.sh, test.sh, and icons
- [x] Unit tests and Playwright Electron e2e pass inside capped Docker containers
- [x] Debian package builds via BuildKit artifact export and validates without host build steps
- [x] Preview screenshots reviewed, README and docs/preview catalogue updated

## Context / Notes
- Source studio: /home/user/space/web/typealong at commit fb5805d.
- Live registry targets: electron 45.7.0, @electron/packager 20.3.1, @electron/rebuild 4.2.1, esbuild 0.28.2, node-pty 1.1.0.
- Desktop conventions: Electron frameless window, .sh orchestrators, Docker BuildKit artifact export, .deb output under output/deb.
- Target files: electron/, server/app-server.ts, src/components/TopBar.tsx, shared/desktop.ts, Dockerfile, Makefile, install.sh, runapp.sh, test.sh, e2e/studio.spec.ts, README.md
- Verification package: tests/verifications/tasks/task-001-build-typeshi-desktop-app-from-the-typealong-typin/audit-001 (revision 1, 100/100, 11 screenshots)
- Container test result: typecheck passed, 73 unit tests passed, Playwright Electron e2e passed under Xvfb
- Debian package: output/deb/typeshi_1.0.0_amd64.deb built via Docker BuildKit export and validated with dpkg-deb

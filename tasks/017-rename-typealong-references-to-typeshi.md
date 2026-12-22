---
id: "017"
title: "Rename Typealong references to Typeshi"
type: "docs"
status: "done"
created_at: "2026-12-22"
updated_at: "2026-12-22"
---

# [Docs] Rename Typealong references to Typeshi

## Description
Rename Typealong references to Typeshi

## Acceptance Criteria
- [x] README no longer references the legacy Typealong name
- [x] Local repository folder renamed to typeshi and active session moved
- [x] Repeated scans show no stale Typealong references outside sealed historical evidence
- [x] Typecheck, unit tests, and build pass after the rename
- [x] Running app shows the typeshi workspace name

## Context / Notes
- Target files: README.md, local repository directory name
- Dependencies: None
- Verification: two consecutive ./test.sh passes after rebasing onto origin/devv (144 unit tests and 4 Electron e2e specs), workspaceInfo confirms typeshi basename, stale-name scan clean outside task and verification history

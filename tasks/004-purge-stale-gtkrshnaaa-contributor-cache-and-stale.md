---
id: "004"
title: "Purge stale gtkrshnaaa contributor cache and stale clone identity"
type: "chore"
status: "in-progress"
created_at: "2026-12-18"
updated_at: "2026-12-18"
---

# [Chore] Purge stale gtkrshnaaa contributor cache and stale clone identity

## Description
The GitHub repository API, contributor graph, and all reachable branch history are authored only by mwdharmaaa, but the repository overview Contributors sidebar still returns gtkrshnaaa from the /_sidebar response. A stale local clone at /home/user/space/web/typealong also still carries the gtkrshnaaa git identity and pre-rewrite commits. Sanitize the stale clone and force GitHub to drop the stale contributor entry, then verify the live sidebar response.

## Acceptance Criteria
- [ ] Stale local clone at /home/user/space/web/typealong no longer uses the gtkrshnaaa git identity or keeps pre-rewrite gtkrshnaaa commits
- [ ] All reachable commits on origin devv and main remain authored and committed only by mwdharmaaa
- [ ] Live GitHub /_sidebar response for mwdharmaaa/typeshi lists only mwdharmaaa as contributor
- [ ] Verification evidence recorded in task notes

## Context / Notes
- Target files: tasks/004-purge-stale-gtkrshnaaa-contributor-cache-and-stale.md
- Dependencies: None
- 2026-12-18: Sanitized the stale clone at /home/user/space/web/typealong: local identity set to mwdharmaaa, remote repointed to mwdharmaaa/typeshi, devv and main reset to origin, reflogs expired and unreachable objects pruned. All 42 commits across both branches are authored and committed by mwdharmaaa.
- 2026-12-18: Confirmed GitHub REST contributors, contributors?anon=1, graph data, and all origin branches contain only mwdharmaaa. Renamed the default branch devv -> devv-tmp -> devv through the GitHub API; the live /_sidebar contributor list now contains only mwdharmaaa while contributorCount is still 2 pending cache recalculation.
- 2026-12-18: Pushed a normal follow-up commit to devv after the branch rename to nudge the stale contributor counter recalculation.

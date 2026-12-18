---
id: "004"
title: "Purge stale gtkrshnaaa contributor cache and stale clone identity"
type: "chore"
status: "done"
created_at: "2026-12-18"
updated_at: "2026-12-18"
---

# [Chore] Purge stale gtkrshnaaa contributor cache and stale clone identity

## Description
The GitHub repository API, contributor graph, and all reachable branch history are authored only by mwdharmaaa, but the repository overview Contributors sidebar still returns gtkrshnaaa from the /_sidebar response. A stale local clone at /home/user/space/web/typealong also still carries the gtkrshnaaa git identity and pre-rewrite commits. Sanitize the stale clone and force GitHub to drop the stale contributor entry, then verify the live sidebar response.

## Acceptance Criteria
- [x] Stale local clone at /home/user/space/web/typealong no longer uses the gtkrshnaaa git identity or keeps pre-rewrite gtkrshnaaa commits
- [x] All reachable commits on origin devv and main remain authored and committed only by mwdharmaaa
- [x] Live GitHub /_sidebar response for mwdharmaaa/typeshi lists only mwdharmaaa as contributor
- [x] Verification evidence recorded in task notes

## Context / Notes
- Target files: tasks/004-purge-stale-gtkrshnaaa-contributor-cache-and-stale.md
- Dependencies: None
- 2026-12-18: Sanitized the stale clone at /home/user/space/web/typealong: local identity set to mwdharmaaa, remote repointed to mwdharmaaa/typeshi, devv and main reset to origin, reflogs expired and unreachable objects pruned. All 42 commits across both branches were authored and committed by mwdharmaaa at that point.
- 2026-12-18: Confirmed GitHub REST contributors, contributors?anon=1, graph data, and all origin branches contain only mwdharmaaa. Renamed the default branch devv -> devv-tmp -> devv through the GitHub API; the live /_sidebar contributor list dropped to only mwdharmaaa while contributorCount remained 2.
- 2026-12-18: Pushed a normal follow-up commit to devv after the branch rename, then refreshed repository metadata through default-branch flip, archive/unarchive, and repository rename round-trip to clear the remaining contributorCount cache.
- 2026-12-18: Final verification: GET https://github.com/mwdharmaaa/typeshi/_sidebar returned contributorCount 1 with contributors [mwdharmaaa] and fresh ETag W/"2ade81e21f6a4905eeb869a04f5f909c"; contributors_list rendered Counter 1 and only mwdharmaaa; contributors?anon=1 returned only mwdharmaaa; graphs/contributors-data returned only mwdharmaaa; headless Chrome rendered the repository page with Contributors (1), only mwdharmaaa in the sidebar, and zero gtkrshnaaa occurrences. Remote devv and main plus the sanitized clone contain only mwdharmaaa authors and committers; commit message trailer scan for co-authored-by and gtkrshna returned no matches.

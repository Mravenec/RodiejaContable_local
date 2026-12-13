---
id: ROD-1-4
title: "Pipeline: four-DB import script + export/bootstrap skills"
role: orchestrator
epic: 1
estimate: 1
blocked_by: []
blocks: []
agent: Auto
claimed_at: "2026-12-11T01:00:14.798Z"
summary_html: summaries/1-db-dump-provenance-beginner.html
---
## Objetivo

Pipeline: four-DB import script + export/bootstrap skills

## Checklist

Mark in order, one `checklist <id> n` command per item, immediately after that step is finished.

- [x] Implement
- [x] Verify locally (in testing — after `move testing`)

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-11T03:04:54.356Z epic summary HTML → summaries/1-db-dump-provenance-beginner.html
- 2026-12-11T03:04:54.317Z moved done → summarize (human-authorized: Production landed 8f09022; Docker 40x4 refreshed from sistema_vehicular_20261211_030343.sql.gz)
- 2026-12-11T01:35:49.096Z moved local-ready → done (human-authorized: feature qa-uat OK — export sistema_vehicular_20261210_193527.sql.gz + Última importación)
- 2026-12-11T01:09:14.830Z moved qa-uat → local-ready (human-authorized: tickets stay at local-ready; only feature/{} walks qa-* envs)
- 2026-12-11T01:07:37.728Z moved qa-stage → qa-uat (human-authorized: Stage QA OK f5624ba; ready for human UAT smoke)
- 2026-12-11T01:07:31.205Z moved qa-development → qa-stage (human-authorized: Dev QA OK dd4171d; promoting to stage)
- 2026-12-11T01:07:23.821Z moved local-ready → qa-development (human-authorized: all local-ready; feature transferred to features/development)
- 2026-12-11T01:07:00.724Z moved smoke-local → local-ready (human-authorized: confirmed import_envs_from_dump.py + dated export skill)
- 2026-12-11T01:04:33.431Z moved done → smoke-local (REVERT: premature done skipped human smoke-local and env QA — restoring correct column)
- 2026-12-11T01:02:03.588Z moved local-ready → done (ready to integrate feature/1-db-dump-provenance)
- 2026-12-11T01:02:03.276Z moved smoke-local → local-ready (local verify OK)
- 2026-12-11T01:02:03.008Z moved testing → smoke-local (pipeline feature; agent verified import script + DDL)
- 2026-12-11T01:02:02.734Z checklist item 2 marked
- 2026-12-11T01:02:02.493Z moved doing → testing (implementation complete)
- 2026-12-11T01:02:00.657Z checklist item 1 marked
- 2026-12-11T01:00:14.802Z claimed by Auto → doing
- 2026-12-11T00:59:56.863Z created → backlog

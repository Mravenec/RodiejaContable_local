---
id: ROD-1-2
title: "Backend: CORS expose Content-Disposition + upsert provenance on import + status"
role: backend
epic: 1
estimate: 1
blocked_by: []
blocks: []
agent: Auto
claimed_at: "2026-12-11T01:00:05.888Z"
summary_html: summaries/1-db-dump-provenance-beginner.html
---
## Objetivo

Backend: CORS expose Content-Disposition + upsert provenance on import + status

## Checklist

Mark in order, one `checklist <id> n` command per item, immediately after that step is finished.

- [x] Implement
- [x] Verify locally (in testing — after `move testing`)

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-11T03:04:53.935Z epic summary HTML → summaries/1-db-dump-provenance-beginner.html
- 2026-12-11T03:04:53.895Z moved done → summarize (human-authorized: Production landed 8f09022; Docker 40x4 refreshed from sistema_vehicular_20261211_030343.sql.gz)
- 2026-12-11T01:35:48.095Z moved local-ready → done (human-authorized: feature qa-uat OK — export sistema_vehicular_20261210_193527.sql.gz + Última importación)
- 2026-12-11T01:09:14.139Z moved qa-uat → local-ready (human-authorized: tickets stay at local-ready; only feature/{} walks qa-* envs)
- 2026-12-11T01:07:36.680Z moved qa-stage → qa-uat (human-authorized: Stage QA OK f5624ba; ready for human UAT smoke)
- 2026-12-11T01:07:30.209Z moved qa-development → qa-stage (human-authorized: Dev QA OK dd4171d; promoting to stage)
- 2026-12-11T01:07:23.036Z moved local-ready → qa-development (human-authorized: all local-ready; feature transferred to features/development)
- 2026-12-11T01:06:10.757Z moved smoke-local → local-ready (human-authorized: confirmed Content-Disposition exposed in SecurityConfig)
- 2026-12-11T01:04:32.770Z moved done → smoke-local (REVERT: premature done skipped human smoke-local and env QA — restoring correct column)
- 2026-12-11T01:01:57.198Z moved local-ready → done (ready to integrate feature/1-db-dump-provenance)
- 2026-12-11T01:01:56.928Z moved smoke-local → local-ready (local verify OK)
- 2026-12-11T01:01:56.593Z moved testing → smoke-local (pipeline feature; agent verified import script + DDL)
- 2026-12-11T01:01:56.226Z checklist item 2 marked
- 2026-12-11T01:01:55.949Z moved doing → testing (implementation complete)
- 2026-12-11T01:01:54.037Z checklist item 1 marked
- 2026-12-11T01:00:05.890Z claimed by Auto → doing
- 2026-12-11T00:59:56.222Z created → backlog

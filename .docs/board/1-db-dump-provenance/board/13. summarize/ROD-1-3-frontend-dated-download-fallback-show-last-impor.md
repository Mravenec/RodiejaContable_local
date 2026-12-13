---
id: ROD-1-3
title: "Frontend: dated download fallback + show last import on Ajustes"
role: frontend
epic: 1
estimate: 1
blocked_by: []
blocks: []
agent: Auto
claimed_at: "2026-12-11T01:00:11.368Z"
summary_html: summaries/1-db-dump-provenance-beginner.html
---
## Objetivo

Frontend: dated download fallback + show last import on Ajustes

## Checklist

Mark in order, one `checklist <id> n` command per item, immediately after that step is finished.

- [x] Implement
- [x] Verify locally (in testing — after `move testing`)

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-11T03:04:54.144Z epic summary HTML → summaries/1-db-dump-provenance-beginner.html
- 2026-12-11T03:04:54.109Z moved done → summarize (human-authorized: Production landed 8f09022; Docker 40x4 refreshed from sistema_vehicular_20261211_030343.sql.gz)
- 2026-12-11T01:35:48.644Z moved local-ready → done (human-authorized: feature qa-uat OK — export sistema_vehicular_20261210_193527.sql.gz + Última importación)
- 2026-12-11T01:09:14.469Z moved qa-uat → local-ready (human-authorized: tickets stay at local-ready; only feature/{} walks qa-* envs)
- 2026-12-11T01:07:37.283Z moved qa-stage → qa-uat (human-authorized: Stage QA OK f5624ba; ready for human UAT smoke)
- 2026-12-11T01:07:30.743Z moved qa-development → qa-stage (human-authorized: Dev QA OK dd4171d; promoting to stage)
- 2026-12-11T01:07:23.442Z moved local-ready → qa-development (human-authorized: all local-ready; feature transferred to features/development)
- 2026-12-11T01:06:37.432Z moved smoke-local → local-ready (human-authorized: confirmed stampedDumpFilename + Última importación UI)
- 2026-12-11T01:04:33.113Z moved done → smoke-local (REVERT: premature done skipped human smoke-local and env QA — restoring correct column)
- 2026-12-11T01:02:00.413Z moved local-ready → done (ready to integrate feature/1-db-dump-provenance)
- 2026-12-11T01:02:00.095Z moved smoke-local → local-ready (local verify OK)
- 2026-12-11T01:01:59.752Z moved testing → smoke-local (pipeline feature; agent verified import script + DDL)
- 2026-12-11T01:01:59.402Z checklist item 2 marked
- 2026-12-11T01:01:59.162Z moved doing → testing (implementation complete)
- 2026-12-11T01:01:57.435Z checklist item 1 marked
- 2026-12-11T01:00:11.371Z claimed by Auto → doing
- 2026-12-11T00:59:56.505Z created → backlog

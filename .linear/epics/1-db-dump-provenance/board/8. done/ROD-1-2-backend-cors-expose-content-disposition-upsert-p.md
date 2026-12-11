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

- 2026-12-11T01:01:57.198Z moved local-ready → done (ready to integrate feature/1-db-dump-provenance)
- 2026-12-11T01:01:56.928Z moved smoke-local → local-ready (local verify OK)
- 2026-12-11T01:01:56.593Z moved testing → smoke-local (pipeline feature; agent verified import script + DDL)
- 2026-12-11T01:01:56.226Z checklist item 2 marked
- 2026-12-11T01:01:55.949Z moved doing → testing (implementation complete)
- 2026-12-11T01:01:54.037Z checklist item 1 marked
- 2026-12-11T01:00:05.890Z claimed by Auto → doing
- 2026-12-11T00:59:56.222Z created → backlog

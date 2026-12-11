---
id: ROD-2-1
title: "Config: rodieja.db.export-prefix per environment (protected properties)"
role: database
epic: 2
estimate: 1
blocked_by: []
blocks: []
agent: Auto
claimed_at: "2026-12-11T03:41:42.710Z"
summary_html: summaries/2-env-export-prefix-beginner.html
---
## Objetivo

Config: rodieja.db.export-prefix per environment (protected properties)

## Checklist

Mark in order, one `checklist <id> n` command per item, immediately after that step is finished.

- [x] Implement
- [x] Verify locally (in testing — after `move testing`)

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-11T04:37:01.140Z epic summary HTML → summaries/2-env-export-prefix-beginner.html
- 2026-12-11T04:37:01.107Z moved done → summarize (human-authorized: epic closing)
- 2026-12-11T04:36:59.790Z moved local-ready → done (human-authorized: feature UAT OK + Prod smoke OK — restore board after wipe)
- 2026-12-11T03:50:09.472Z moved smoke-local → local-ready (human-authorized: confirmed Ajustes copy shows LOCAL_sistema_vehicular_yyyyMMdd_HHmmss.sql.gz)
- 2026-12-11T03:43:23.284Z moved testing → smoke-local (AI testing passed; awaiting human smoke-local)
- 2026-12-11T03:42:10.409Z checklist item 2 marked
- 2026-12-11T03:42:10.013Z moved doing → testing (config export-prefix on ticket worktree)
- 2026-12-11T03:41:59.246Z checklist item 1 marked
- 2026-12-11T03:41:42.715Z claimed by Auto → doing
- 2026-12-11T03:40:07.309Z moved smoke-local → backlog (repair: rewind to ticket worktrees (skipped claim/worktree-add))
- 2026-12-11T03:37:33.059Z moved testing → smoke-local (await human Local smoke)
- 2026-12-11T03:37:32.803Z moved doing → testing (code on feature/2-env-export-prefix)
- 2026-12-11T03:37:32.436Z moved backlog → doing (implement env export prefix)
- 2026-12-11T03:36:56.083Z created → backlog

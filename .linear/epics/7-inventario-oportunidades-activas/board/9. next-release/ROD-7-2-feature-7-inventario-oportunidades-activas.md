---
id: ROD-7-2
title: feature/7-inventario-oportunidades-activas
role: orchestrator
epic: 7
estimate: 1
blocked_by: []
blocks: []
agent: null
claimed_at: null
---
## Objetivo

feature/7-inventario-oportunidades-activas

## Checklist

Board auto-syncs these on `move` for feature cards (catch-up to destination column). Spec: feature-card-env-checklist.

- [x] Feature card formed (at/after integrate → local-ready)
- [x] Local feature smoke OK (leave smoke-local → qa-development)
- [x] Development QA OK (leave qa-development → qa-stage)
- [x] Stage QA OK (leave qa-stage → qa-uat)
- [x] UAT smoke OK (leave qa-uat after human approve)
- [x] Ship-vs-batch done (next-release hold or ship-alone → production)
- [ ] Batch release UAT OK (or skipped — ship-alone)
- [ ] Production land OK (leave production → completed)
- [ ] Landed / summarize ready (enter summarize)

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-13T03:34:28.538Z checklist synced to column next-release (items 1–6)
- 2026-12-13T03:12:35.469Z checklist synced to column next-release (items 1–6)
- 2026-12-13T03:11:02.923Z checklist synced to column next-release (items 1–5)
- 2026-12-13T03:11:02.920Z moved qa-uat → next-release (human-authorized: hold for batch — park feature/7 in next-release (other person / cut_next_release later))
- 2026-12-13T03:03:01.292Z checklist synced to column qa-uat (items 1–4)
- 2026-12-13T02:58:07.827Z moved qa-stage → qa-uat (features/UAT c5e0cf4 + UAT JAR rebuilt on 8086; awaiting human UAT smoke)
- 2026-12-13T02:58:07.407Z moved qa-development → qa-stage (features/stage merge 0e558f2 green; Audatex filter present)
- 2026-12-13T02:58:06.994Z moved smoke-local → qa-development (human-authorized: Local feature smoke OK on _epic — user approved Local inventario smoke and si to promote Dev/Stage/UAT)
- 2026-12-13T02:48:04.310Z moved testing → smoke-local (orchestrator feature card to human smoke)
- 2026-12-13T02:48:03.499Z moved doing → testing (orchestrator feature card to human smoke)
- 2026-12-13T02:48:03.124Z moved backlog → doing (orchestrator feature card to human smoke)
- 2026-12-13T02:46:40.106Z created → backlog

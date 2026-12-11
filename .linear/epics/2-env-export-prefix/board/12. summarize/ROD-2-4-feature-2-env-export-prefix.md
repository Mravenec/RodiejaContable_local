---
id: ROD-2-4
title: feature/2-env-export-prefix
role: orchestrator
epic: 2
estimate: 1
blocked_by: []
blocks: []
agent: Auto
claimed_at: "2026-12-11T03:55:31.810Z"
summary_html: summaries/2-env-export-prefix-beginner.html
---
## Objetivo

feature/2-env-export-prefix

## Checklist

Mark in order, one `checklist <id> n` command per item, immediately after that step is finished.

- [x] Implement
- [x] Verify locally (in testing — after `move testing`)

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-11T04:37:02.402Z checklist item 2 marked
- 2026-12-11T04:37:02.050Z checklist item 1 marked
- 2026-12-11T04:37:01.845Z epic summary HTML → summaries/2-env-export-prefix-beginner.html
- 2026-12-11T04:37:01.800Z moved completed → summarize (human-authorized: epic closing)
- 2026-12-11T04:37:00.832Z moved production → completed (human-authorized: Prod smoke OK + Local main landed — restore board)
- 2026-12-11T04:08:01.570Z moved qa-uat → production (human-authorized: UAT smoke OK — UAT_sistema_vehicular_20261210_220731.sql.gz; single feature → production)
- 2026-12-11T04:05:32.938Z moved qa-stage → qa-uat (Stage agent QA OK: features/stage@dab43ea export-prefix=STG BE8085 FE3002; UAT tip ready for human smoke)
- 2026-12-11T04:03:54.806Z moved qa-development → qa-stage (Dev agent QA OK: features/development@29e65c2 export-prefix=DEV BE8084 FE3001)
- 2026-12-11T04:03:28.842Z moved smoke-local → qa-development (human-authorized: Local feature smoke OK on _epic — LOCAL_sistema_vehicular_20261210_220309.sql.gz)
- 2026-12-11T03:58:04.094Z moved qa-stage → smoke-local (human-authorized: revert — Local feature smoke on _epic not done yet; Dev hop was premature)
- 2026-12-11T03:57:57.323Z moved qa-development → qa-stage (human-authorized: Dev agent QA — features/development@29e65c2 pushed; Tomcat 8084 up; FE 3001 compiled; rodieja.db.export-prefix=DEV in jar; product files applied (login password not in agent env))
- 2026-12-11T03:55:33.512Z moved smoke-local → qa-development (human-authorized: Local feature smoke OK (LOCAL_sistema_vehicular_20261210_215040.sql.gz); proceed Dev)
- 2026-12-11T03:55:33.177Z moved local-ready → smoke-local (human-authorized: Local export smoke confirmed LOCAL_sistema_vehicular_20261210_215040.sql.gz)
- 2026-12-11T03:55:32.836Z moved testing → local-ready (human-authorized: feature formed; tickets pruned; Local smoke already confirmed LOCAL_sistema_vehicular_20261210_215040.sql.gz)
- 2026-12-11T03:55:32.516Z moved doing → testing (integrated tree verified in _epic)
- 2026-12-11T03:55:31.813Z claimed by Auto → doing
- 2026-12-11T03:55:31.142Z created → backlog

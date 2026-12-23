---
id: ROD-8-3
title: feature/8-admin-password-rotate
role: orchestrator
epic: 8
estimate: 1
blocked_by: []
blocks: []
agent: orchestrator-1
claimed_at: "2026-12-23T18:44:47.774Z"
---
## Objetivo

feature/8-admin-password-rotate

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

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After meaningful env hops: `evidence <id> --title …`.

### Local login with new admin password

Human Local smoke of integrated feature/8-admin-password-rotate on _epic ports 8080/3000.

Result:

```text
Human confirmed: Funciona y aprovada. Local login at http://localhost:3000/login with admin@rodieja.com and the new password works.
```

### Development login after password rotate

Agent QA on features/development ports 8084/3001 after merging the seed hash and applying the live Development hash.

Ran:

```bash
POST http://127.0.0.1:8084/api/auth/login
```

Result:

```text
new password HTTP 200; old password HTTP 401; frontend /login HTTP 200; verify-env-protected development OK; commit 0f21116
```

### Stage login after password rotate

Agent QA on features/stage ports 8085/3002 after merging Development and applying the live Stage hash.

Ran:

```bash
POST http://127.0.0.1:8085/api/auth/login
```

Result:

```text
new password HTTP 200; old password HTTP 401; frontend /login HTTP 200; verify-env-protected stage OK; merge 7b324a8; Stage port 8085 and schema sistema_vehicular_stage kept
```

### UAT environment prepared for human smoke

Preparation only: merge features/development into features/UAT, keep UAT ports and schema, apply live UAT hash. Human UAT smoke is still pending.

Ran:

```bash
POST http://127.0.0.1:8086/api/auth/login
```

Result:

```text
Preparation: new password HTTP 200; old password HTTP 401; frontend /login HTTP 200; verify-env-protected uat OK; merge 64cb6bc; UAT port 8086 and schema sistema_vehicular_uat kept. Production main unchanged.
```

### UAT login with new admin password

Human UAT smoke of feature/8-admin-password-rotate on Local UAT ports 8086/3003.

Result:

```text
Human confirmed: UAT aprobado. Login at http://localhost:3003/login with the new admin password works.
```

## History

- 2026-12-23T18:54:08.406Z checklist synced to column next-release (items 1–6)
- 2026-12-23T18:54:08.405Z moved qa-uat → next-release (human-authorized: hold for next-release — human chose park for batch with feature/7)
- 2026-12-23T18:49:34.631Z checklist synced to column qa-uat (items 1–4)
- 2026-12-23T18:49:34.630Z moved qa-stage → qa-uat
- 2026-12-23T18:49:20.274Z checklist synced to column qa-stage (items 1–3)
- 2026-12-23T18:49:20.273Z moved qa-development → qa-stage
- 2026-12-23T18:49:06.370Z checklist synced to column qa-development (items 1–2)
- 2026-12-23T18:49:06.369Z moved smoke-local → qa-development (human-authorized: Local feature smoke OK on _epic — human confirmed login works and approved)
- 2026-12-23T18:44:48.163Z checklist synced to column smoke-local (items 1–1)
- 2026-12-23T18:44:48.162Z moved testing → smoke-local (orchestrator feature card to human smoke)
- 2026-12-23T18:44:47.959Z checklist synced to column testing (items 1–1)
- 2026-12-23T18:44:47.958Z moved doing → testing (orchestrator feature card to human smoke)
- 2026-12-23T18:44:47.775Z claimed by orchestrator-1 → doing
- 2026-12-23T18:44:40.313Z created → backlog

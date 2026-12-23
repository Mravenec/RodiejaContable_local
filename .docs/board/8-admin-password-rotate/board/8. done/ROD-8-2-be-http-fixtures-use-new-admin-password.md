---
id: ROD-8-2
title: BE · .http fixtures use new admin password
role: backend
epic: 8
estimate: 1
blocked_by:
  - ROD-8-1
blocks: []
agent: backend-agent-1
claimed_at: "2026-12-23T18:43:42.720Z"
---
## Objetivo

BE · .http fixtures use new admin password

## Checklist

Mark in order, one `checklist <id> n` command per item, immediately after that step is finished.

- [x] Implement
- [x] Verify locally (in testing — after `move testing`)

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

### .http login fixture

Path: `1.Backend/RodiejaContable/src/test/java/com/rodiejacontable/rodiejacontable/http/23.audatex_sync.http`

```http
### ========================================
### MÓDULO: AUDATEX — Sync incremental (GATE_HTTP)
### Login dev: admin@rodieja.com / !123Admin!
### ========================================

### 0. Login (obtener token)
# @name login
POST http://localhost:8080/api/auth/login
Content-Type: application/json

{
  "email": "admin@rodieja.com",
  "password": "!123Admin!"
}
```

### HTTP login 2xx with new password

Ran:

```bash
POST http://127.0.0.1:8080/api/auth/login
```

Result:

```text
status_ok True
email admin@rodieja.com
rol ADMIN
```

## History

- 2026-12-23T18:51:57.701Z moved local-ready → done (human-authorized: feature qa-uat OK — park product ticket done)
- 2026-12-23T18:43:55.488Z moved testing → local-ready (AI testing passed; ticket parked local-ready for integrate)
- 2026-12-23T18:43:54.941Z checklist item 2 marked
- 2026-12-23T18:43:54.422Z moved doing → testing
- 2026-12-23T18:43:54.072Z checklist item 1 marked
- 2026-12-23T18:43:42.721Z claimed by backend-agent-1 → doing
- 2026-12-23T18:42:47.031Z created → backlog

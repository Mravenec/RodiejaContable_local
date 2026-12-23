---
id: ROD-8-1
title: DB · seed and Local hash for admin password
role: database
epic: 8
estimate: 1
blocked_by: []
blocks: []
agent: database-agent-1
claimed_at: "2026-12-23T18:42:51.101Z"
---
## Objetivo

DB · seed and Local hash for admin password

## Checklist

Mark in order, one `checklist <id> n` command per item, immediately after that step is finished.

- [x] Implement
- [x] Verify locally (in testing — after `move testing`)

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

### SQL admin seed hash

Path: `0.BaseDeDatos/DB/02_UsersAuth.sql`

```sql
-- 3. Insertar un usuario administrador por defecto
-- La contraseña es '!123Admin!' encriptada con BCrypt (Costo 10)
INSERT INTO users (email, password_hash, rol_id, is_active) 
VALUES (
    'admin@rodieja.com', 
    '$2a$10$tT.BfYe46lj7OrYjOJyKHOdvGGmUmgrGdzT1Ih5wydCiLdKGiPKAO', -- BCrypt hash para '!123Admin!'
    (SELECT id FROM roles WHERE nombre = 'ADMIN'),
    TRUE
);
```

Ran:

```bash
CALL spUpdateUserPassword on sistema_vehicular only
```

Result:

```text
hash_prefix $2a$10$tT.BfYe46lj7OrYjOJyKHO
new_password_matches True
old_password_matches False
```

### Local login after hash update

Ran:

```bash
POST http://127.0.0.1:8080/api/auth/login
```

Result:

```text
new_login_email admin@rodieja.com
new_login_rol ADMIN
old_login_body Credenciales incorrectas o cuenta deshabilitada
```

## History

- 2026-12-23T18:51:57.507Z moved local-ready → done (human-authorized: feature qa-uat OK — park product ticket done)
- 2026-12-23T18:43:37.266Z moved testing → local-ready (AI testing passed; ticket parked local-ready for integrate)
- 2026-12-23T18:43:13.229Z checklist item 2 marked
- 2026-12-23T18:43:08.587Z moved doing → testing
- 2026-12-23T18:43:08.138Z checklist item 1 marked
- 2026-12-23T18:42:51.101Z claimed by database-agent-1 → doing
- 2026-12-23T18:42:46.855Z created → backlog

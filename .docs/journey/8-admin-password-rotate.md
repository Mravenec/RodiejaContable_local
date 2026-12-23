# Epic 8 — admin-password-rotate

**Status:** In progress · Board: `.linear/epics/8-admin-password-rotate/`

## Title

Rotate default admin password for admin@rodieja.com

## Why

The Local default ADMIN login still uses the old seed password. The human asked to set a new password and record it on the feature branch so later rebuilds and HTTP fixtures stay aligned.

## What we will do

- [x] Clarify acceptance criteria
- [x] Split into **board issues** under `.linear` (those are the only tickets)
- [ ] Implement via multi-agent board (`doing` only)
- [ ] Move tickets to `testing`, then verify (harness flags)
- [ ] Park tickets in `local-ready` until every product issue is ready
- [ ] Integrate `feature/8-admin-password-rotate` and wait for human Local smoke
- [ ] Do **not** hop to Development / Stage / UAT until that smoke is approved
- [ ] After UAT (later): park in `next-release` as the human requested

## Acceptance

- Given Local `sistema_vehicular` and seed `0.BaseDeDatos/DB/02_UsersAuth.sql`
- When ADMIN logs in as `admin@rodieja.com` with the new password
- Expect login 200; the old password fails; seed SQL, `comandosDelProyecto.txt`, and `.http` fixtures record the new password
- Other Docker schemas (`sistema_vehicular_development|stage|uat`) stay unchanged until Local feature smoke is approved

## Agent notes (constraints / edge cases)

- New password is human-specified. Store only the BCrypt hash in SQL.
- Apply the hash only to Local DB `sistema_vehicular` during this epic's Local work.
- No schema change. No jOOQ regen.
- Human Local smoke happens once on `_epic` after integrate, ports 8080/3000.
- Do not merge Local `main`. Do not touch Production.

## Layers touched

| Layer | Touched? | Notes |
|---|---|---|
| `0.database` | yes | Seed hash in `02_UsersAuth.sql`; live Local hash via `spUpdateUserPassword` |
| `1.backend` | yes | `.http` login fixtures |
| `2.frontend` | no | Login UI unchanged |
| `3.diagrams` | no | No schema/API shape change |

## Board issues (= tickets)

```bash
node .linear/scripts/board.mjs issue create 8 --title "DB · seed and Local hash for admin password" --role database
node .linear/scripts/board.mjs issue create 8 --title "BE · .http fixtures use new admin password" --role backend --blocked-by ROD-8-1
```

## How to verify

```bash
node .linear/scripts/board.mjs progress --epic 8
```

## Outcome

(Filled when epic reaches 100%.)

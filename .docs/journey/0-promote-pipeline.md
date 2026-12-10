# Rodieja · de Local a Producción

| Field | Value |
|---|---|
| Id | 0 |
| Slug | promote-pipeline |
| Status | In progress (Local) |

## Why

Adapt the private.board harness on `feature/0.newharness` so promote work is visible Local → Development → Stage → UAT → Production, without dropping existing Rodieja product rules (BD → JOOQ → HTTP) or environment-protected configs.

## Acceptance

- [x] `.linear` board with promote columns including qa-development / qa-stage / qa-uat / production
- [x] `_linear` removed; rules/skills of producto conserved; process rules point at `.linear`
- [ ] Development / Stage / UAT / Production hops completed with board observation (not auto on first pass)
- [ ] App code equal across Local main, features/{development,stage,UAT}, production main (credentials differ)

## Verify

Open `http://127.0.0.1:47382`, epic `0-promote-pipeline`. Walk tickets ROD-0-1 … ROD-0-5 with the human; UAT smoke is human-guided one instruction at a time.

# Harness adapters (this board)

Board engine is **neutral**. Flag policy for this host (if any) is a local `harness/*.mjs` plus `config.yaml` — not diagram or layer docs.

| File | Role |
|---|---|
| `neutral.mjs` | Base gates: implement in doing, verify in testing, park in done, summarize only when the whole epic is in done |
| `mariadb-spring-jooq-react.mjs` | Host **flag** adapter (`tests_ok` / `http_ok` / `build_ok`) — stack narrative stays in host `AGENTS.md` / `.ai/` |

```yaml
harness: mariadb-spring-jooq-react
```

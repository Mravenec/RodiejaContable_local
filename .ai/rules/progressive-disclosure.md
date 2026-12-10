---
description: Progressive disclosure — one job per screen, depth on click; do not dump the whole product on one dashboard
alwaysApply: true
---

# Progressive disclosure (mandatory for product UI)

Canonical skill: `.ai/skills/progressive-disclosure/SKILL.md`  
Spec: `.ai/specs/progressive-disclosure.md`

React pages on this harness use **progressive disclosure**: few actions per screen, complexity after a click.

## Do

- One job per screen. One primary button. Secondary actions in “More” or a next-level page.
- Public / disconnected hub: Health or status, connect or login, short destinations only.
- After session (wallet and/or JWT): show destinations for **that** role only.
- Drill-down: list → one record → one mutation.
- Plain-English empty/error states. Compact copy. At most three actions above the fold.
- Keep `services/` → `hooks/` → `pages/`. Pages call hooks (state + actions such as `save`, `approve`, `pay`); only hooks call services; only services do HTTP or build wallet transactions. Pages may import types and pure helpers from `services/`. The layer audit (`fe-page-http`, `fe-direct-http`) refuses finish otherwise. JWT Bearer interceptor unchanged.
- Same checklist item: Mermaid in `3.diagrams/2.frontend/` if routes change. Living HTML **evidence** includes a compact HTML preview of the small screen.

## Do not

- One dashboard with every domain
- Merge screens to save nav
- User-facing labels: `console`, `semaphore`, JOOQ, PDA dumps, raw JSON

Product hosts apply this per epic (one route family at a time). Day-zero Health-only shell already has one job: show Health.

Rule map: `.ai/rules/tool-adapters-harmony.md`

# Skill — progressive disclosure (few actions per screen)

Use when adding or changing React pages, nav, or product shells on this harness.

## Goal

Each screen does **one job**. Users go deeper by clicking. The first view is never the whole product.

## Procedure

1. Name the job of this screen in one sentence.
2. One primary action. Hide the rest until the next route or “More.”
3. If the user is disconnected: hub only (status, connect/login). If connected: role destinations only.
4. Lists do not host every form. Child page: one record, then one mutation.
5. Empty/error: English, no stack jargon.
6. Implement `pages/` (and routes) after `services/` and `hooks/`. Do not invert layers: pages call hooks (state + actions), only hooks call services, only services do HTTP or build wallet transactions. The layer audit refuses `worktree-finish` when a page calls a service that does I/O.
7. Update Mermaid if the tree changed. Record **evidence**: compact HTML preview + path to the page.

For each page, write in the ticket / evidence:

- Job  
- Primary action  
- Next click  
- What stays hidden  

## Do not

- Kitchen-sink dashboards
- Invert FE layers or drop JWT/CORS to simplify chrome

Spec: `.ai/specs/progressive-disclosure.md` · rule: `.ai/rules/progressive-disclosure.md`

# Skill — tool adapters harmony

Use when editing agent process docs under `.ai/`, `.cursor/`, `.claude/`, `AGENTS.md`, or `CLAUDE.md`.

## Goal

Keep every tool adapter describing the **same** process. Files do **not** auto-update each other.

## Procedure

1. Identify what changed (board flow, epic %, gates, handoff, language, layers, worktrees, …).
2. Write or update the **canonical** text under `.ai/rules/` and/or `.ai/skills/` (and `.ai/specs/` when the change encodes a gate like JWT).
3. Update Cursor mirrors under `.cursor/rules/` (`.mdc`).
4. Update Claude mirrors under `.claude/skills/` (short pointer stubs are OK if they point at the new `.ai` path and mention the new behavior in one line when important).
5. Align entry docs: `AGENTS.md` and `CLAUDE.md` if the change is part of the shared board/process summary.
6. If the human only pointed at `.claude` or `.cursor`, still do steps 2–5 — do not leave `.ai` stale.
7. If the change touches board UI/API or land/worktree process, also publish to `CascadeProjects/linear` and `zeroday/HarnessMariaDB-SpringBootJOOQ-ReactJS` (`.ai/rules/harness-publish-map.md`).
8. If the change adds or tightens a stack rule (DTOs, layers, hooks), extend `.ai/scripts/layer-audit.mjs` so it is checked in code, run it on `main`, and create a migration ticket for any old violations in the same change (`.ai/specs/jooq-pojos-no-dto.md`).

## Do not

- Change only one surface for a process rule and stop.
- Add a stack rule in prose only while old code still breaks it.
- Invent conflicting flows between Cursor and Claude.
- Put the only copy of a process rule exclusively in `.claude` or `.cursor`.
- Fix land/UI/worktree hygiene in a product repo without updating the neutral harness + board engine.

Details: `.ai/rules/tool-adapters-harmony.md` · `.ai/rules/harness-publish-map.md`

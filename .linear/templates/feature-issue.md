---
id: "{{ID}}"
title: "{{TITLE}}"
role: "{{ROLE}}"
epic: {{EPIC}}
estimate: 1
blocked_by: []
blocks: []
agent: null
claimed_at: null
---

## Objetivo

{{OBJECTIVE}}

## Checklist

Board auto-syncs these on `move` for feature cards (catch-up to destination column). Spec: feature-card-env-checklist.

- [ ] Feature card formed (at/after integrate → local-ready)
- [ ] Local feature smoke OK (leave smoke-local → qa-development)
- [ ] Development QA OK (leave qa-development → qa-stage)
- [ ] Stage QA OK (leave qa-stage → qa-uat)
- [ ] UAT smoke OK (leave qa-uat after human approve)
- [ ] Ship-vs-batch done (next-release hold or ship-alone → production)
- [ ] Batch release UAT OK (or skipped — ship-alone)
- [ ] Production land OK (leave production → completed)
- [ ] Landed / summarize ready (enter summarize)

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After meaningful env hops: `evidence <id> --title …`.

## History

- {{CREATED_AT}} created → backlog

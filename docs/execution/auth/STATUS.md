# Auth: status

Last updated: 2026-12-04

## Now

- Stage 1 (Align): approved on 2026-12-04. Recorded in the module spec, glossary, project overview and DEC-002 to DEC-009.
- Stage 2 (Pages): approved on 2026-12-04, in `docs/modules/auth/figma.md`.
- Stage 3 (Database): done on 2026-12-04.
  - 11 tables with models, and a seeder for the built-in roles and permissions. Design: `docs/modules/auth/db.md`.
  - `construction_auth_test` was migrated up, down and up, then seeded. `construction_auth` was created, migrated and seeded.
  - Reviewed in the `db-architect` role and then in the `qa-reviewer` role. All findings are fixed and both re-reviews are clean.
  - Tests: [TEST-CASES.md](TEST-CASES.md).
- No APIs or screens yet.

## Next actions

- Stage 4 (Contract), when the product owner asks for it: shared constants, Joi schemas and messages, and the API contract.
- Stage 5 (Tickets): mark which tickets could run in parallel. Until the product owner decides otherwise, `auth` is built one ticket at a time.

## Blockers

- None

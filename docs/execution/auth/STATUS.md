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
- Stage 4 (Contract): approved on 2026-12-04. Constants, schemas and messages are in `shared/` and tested. The API contract is in the [module spec](../../modules/auth/README.md#interfaces).
- Stage 5 (Tickets): approved on 2026-12-04. 16 tickets, on the [board](README.md).
- No APIs or screens yet.

## Next actions

- AUTH-001, when the product owner says to start stage 6.
- AUTH-004 needs an address from the product owner for one real test email.

## Blockers

- None

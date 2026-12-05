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
- Stage 6, started on 2026-12-04: AUTH-001 (shared screen parts) and AUTH-002 (log in and log out), AUTH-003 (stay logged in), AUTH-004 (sign up with an email code) and AUTH-005 (verify the email) are done and tested.

## Next actions

- AUTH-006 (change email), AUTH-007 (reset password) and AUTH-008 (permissions), together as in AUTH-DEC-001. Started on 2026-12-05. Their shared parts are committed first: routes, endpoint lists, store thunks, empty pages and controllers, and the `APP_URL` setting.

## Blockers

- None

# Auth: status

Last updated: 2026-12-05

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
- Stage 6, started on 2026-12-04: AUTH-001 to AUTH-008 are done and tested. AUTH-006, 007 and 008 were built at the same time in their own folders (AUTH-DEC-001), then merged and tested together on 2026-12-05. AUTH-009 (profile with a photo) and AUTH-010 (organization with a logo) are done, built alone on 2026-12-05.

## Next actions

- AUTH-011 (organization is ready, with the suspended screen of DEC-013), then 012, 013, 014, 015 and 016, one at a time (AUTH-DEC-001, change after AUTH-009) (AUTH-DEC-001, change of 2026-12-05).
- Open for the product owner: how a member of a suspended organization chooses another one. DEC-013 says the user chooses, but an organization switcher is out of scope, and without invitations a user has at most one organization in this module.

## Blockers

- None

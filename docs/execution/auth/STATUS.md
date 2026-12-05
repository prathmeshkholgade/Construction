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
- Stage 6, started on 2026-12-04: AUTH-001 to AUTH-008 are done and tested. AUTH-006, 007 and 008 were built at the same time in their own folders (AUTH-DEC-001), then merged and tested together on 2026-12-05. AUTH-009 (profile with a photo), AUTH-010 (organization with a logo) AUTH-011 (organization is ready, with the suspended screen) AUTH-012 (list and select projects), AUTH-013 (create a project), AUTH-014 (open the dashboard of a project), AUTH-015 (delete old codes, reset links and sessions) and AUTH-016 (the whole journey in a real browser) are done. All 16 tickets are done, built alone on 2026-12-05.

- SETUP step 6a, 2026-12-05: ready to merge. `npm run check` passes (shared 508, backend 445, frontend 266 tests) and Playwright passes (74). The developer chose to go to step 6 without the stage 9 reviews, so SETUP.md step 5 stays unticked. A test-only fix: the cleanup of committed test users deleted by `id IN (...)`, which MySQL ran as a full table scan on the test database. That scan locked the new rows of other test files and made them deadlock now and then. It now deletes one row at a time by primary key.

## Next actions

- Merge into `testing` from the main checkout, when the lead asks (SETUP step 6b).
- Stage 9 (reviews), skipped for now: `qa-reviewer`, `/code-review`, `/db-design-review` (only if migrations changed), `/security-review`. Then tick SETUP.md step 5.
- When hosting is chosen: schedule `npm run cleanup -w backend` once a day (`docs/ARCHITECTURE.md`, "Scheduled jobs").
- At stage 9: add `uploads/` at the root to `.gitignore` (backend Jest run from the root writes there) and look at the Vite chunk-size warning.

## Future work (after this module)

- An organization switcher, when invitations exist: a member of a suspended organization chooses another organization (DEC-013). Until then the suspended screen offers "Log out" only.

## Blockers

- None

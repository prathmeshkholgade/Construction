# Project: status

Last updated: 2026-12-07

## Now

- Started on 2026-12-05 in `construction-project` on `feature/project`, from `testing` with auth merged. The first run covered stages 1 to 3; the product owner then asked to continue with the module (2026-12-05).
- Stage 1 (Align): approved on 2026-12-05, with its assumptions. Change at approval: the primary contact's project role in the Add Organization form is optional. Recorded in the [module README](../../modules/project/README.md), [GLOSSARY.md](../../../GLOSSARY.md) and DEC-014 to DEC-016.
- Stage 2 (Pages): approved on 2026-12-05 with all 12 design answers. 5 frames, 10 screens and 13 states without a frame, in [figma.md](../../modules/project/figma.md).
- Stage 3 (Database): design approved on 2026-12-05 with three changes (composite primary-contact key, unique partner name per organization, `last_gate_number` NOT NULL default 0). Six migrations, five models, the permissions seeder (`partners.manage`, `milestones.manage`), tests and [TEST-CASES.md](TEST-CASES.md) done. Migrated up, down, up and seeded on `construction_project_test`; migrated and seeded on `construction_project`.
- Found while testing: MySQL fills a missing NOT NULL ENUM with its first value, so `milestones.status` "required" is enforced by the shared Joi schema (db.md).
- Stage 3 approved by the product owner on 2026-12-05.
- Stage 4 (Contract): approved on 2026-12-05 with three changes (today in India time from one shared constant; the existing partner's id in the duplicate-name error; at most 50 available partners, by name then code). Contract ([README, Interfaces](../../modules/project/README.md#interfaces)). Shared schemas and messages for Edit Project, partners, members and milestones, with tests (660 shared tests pass); new error code `PROJECT_PARTNER_INACTIVE`.

## Next actions

- Stage 6 (Backend): PROJ-001, PROJ-002, PROJ-009, PROJ-003, PROJ-004, PROJ-005, PROJ-006, PROJ-007 and PROJ-008 (every API ticket) done on 2026-12-05.
- API tickets one at a time: done.
- Stage 7 (Frontend): PROJ-010 and PROJ-011 done on 2026-12-07.
- Page tickets one at a time: PROJ-012 next, after the Badge tone question.
- Stage 8 (Review) of the API, 2026-12-07: qa-reviewer, /code-review and a security review done, every real finding fixed with tests (commits a46303a, 5e6b251 and the rate-limit commit). /db-design-review skipped: no migration, seeder or model changed since stage 3. The /security-review skill could not start (the repo has no `origin/HEAD`), so the same checks were run by a review agent on `f2a4129..HEAD`. To repeat once the pages are built.


## Blockers

- None. `feature/app-layout` is in `testing` and was merged into `feature/project` on 2026-12-07 (f521d59).

## Dependencies

- **Shared app layout (`feature/app-layout`)**, product owner, 2026-12-05: the sidebar and top bar move into `components/layout/` in a separate shared change merged into `testing`, because project-structure needs them too. This module does not move or copy them. Before any frontend work: `git merge origin/testing` and use those components. If the frontend stage starts before `feature/app-layout` is in `testing`, stop and tell the product owner.

## Notes

- For project-structure (corrected by the product owner, 2026-12-07): each module keeps its own router file and neither edits the other's. project-structure mounts its own router at `/projects/:projectId/structure`, above `/projects` in `backend/src/routes/index.js`, with `authenticate` and the same shared `limitRequestsPerUser` from `backend/src/middlewares/rateLimiter.js`, so both modules share one counter per user. The project router uses that limiter after `authenticate`.

- `PERMISSIONS` in `shared/src/constants/auth.constants.js`: this module's two entries are one block at the end, under one comment, because project-structure adds its own there too (product owner, 2026-12-05).
- Decision numbers (product owner, 2026-12-05): this module uses DEC-014 and up; project-structure starts at DEC-030. A conflict in `docs/execution/README.md` when both merge into `testing` is resolved by keeping both rows.
- The machine has 8 GB of RAM: one stage and one ticket at a time, no parallel sub-agents, no task worktrees, Playwright with 1 worker.

# Project Structure: status

Last updated: 2026-12-05

## Now

- Stage 1 (Align) approved on 2026-12-05: `docs/modules/project-structure/README.md`, glossary terms, DEC-030 to DEC-035.
- Stage 2 (Pages) approved on 2026-12-05, with all 12 design answers: `docs/modules/project-structure/figma.md`.
- Stage 3 (Database): design approved on 2026-12-05, then built: 3 migrations (`project_structures`, `structure_items`, `structure_item_specifications`), 3 models, the `project_structure.manage` seeder, `docs/modules/project-structure/db.md`, `docs/database/SCHEMA.md`, DEC-036 to DEC-038. Migrated up, down, up and seeded on `construction_pstr_test`; migrated and seeded on `construction_pstr`. Reviewed by `/db-design-review` and the qa-reviewer. Approved on 2026-12-07.
- Stage 4 (Contract) written on 2026-12-07: `git merge origin/testing` (nothing new). Shared schemas, messages and number helpers with their tests; the endpoint table and objects in the README, "Interfaces". Approved on 2026-12-07, with one change: the Generate field is labelled "Item type" with the shared `itemType` messages.

## Next actions

- API tickets PSTR-001 to PSTR-008 done (2026-12-07). Page tickets PSTR-009 to PSTR-017 wait for `feature/app-layout` in `testing`; then merge `origin/testing`, add the shared project rate limiter (see "Waiting for testing"), and build the pages one at a time.

## Waiting for testing

- **Shared project rate limiter** (product owner, 2026-12-07): the structure router must run `authenticate`, then the shared project limiter that the project module moves into `backend/src/middlewares/rateLimiter.js` (300 requests per minute per user, one counter shared with `/projects`). It is not in `testing` yet. After `git merge origin/testing`: add the limiter right after `authenticate` in `projectStructure.routes.js` (TODO there), and replace the `test.todo` in `getStructure.routes.test.js` with a test that the limit applies to these routes and shares the counter with `/projects`.

## Blockers

- **Intermittent test failures (2026-12-07), cause not found.** In 2 of about 14 full runs, 1 to 4 tests that write `structure_items` failed, each time in a different place: the stage 3 constraints test, PSTR-003, PSTR-006 and a fixture insert, whose error had an empty message. Every one passes alone and in the 12 other runs. Suspected but not proven: a deadlock between test files running at the same time, all inserting at the end of the same `structure_items` indexes (the constraints test runs at REPEATABLE READ). The fixture now prints the MySQL error code if an insert fails again. Product owner (2026-12-07): the stage 3 database test now runs at READ COMMITTED; if a failure logs 1213 or 1205, add the auth retry pattern to the test-data writes and record it in gotchas.md; any other code, stop and ask. After that, one more failure in the check right after merging `testing` (2026-12-07): `specifications.routes.test.js`, in the fixture `addSpecifications` (bulkCreate), again with an empty message and no code, because only the item insert logged it. Now every fixture write (structure, item, specifications) logs the error name, MySQL code, errno and message. The rerun and the full `npm run check` passed. Waiting for a failure that shows a code.

## Dependencies on other modules

- The project module (`feature/project`, not in `testing` yet) owns `projects` and the `/projects` router. This module only adds a foreign key to `projects.id`, and mounts its own router at `/api/projects/:projectId/structure`. Its terms (Partner, Project partner, Assigned person, Milestone, Execution stage) are not redefined here.
- Decision numbers DEC-014 to DEC-029 belong to the project module; this module uses DEC-030 onward.
- `feature/app-layout` (sidebar, top bar, Dialog, EmptyState, Badge, CountPill, Avatar, SearchInput, DataTableCard) is in `testing` (d9cf340) and merged into this branch (2026-12-07). This module does not build those parts.

## Merge notes (when `feature/project` reaches `testing`)

Both modules append to the same shared lines. Keep both sides; the combined values are:

- `shared/src/constants/auth.constants.js`: both permission blocks, one after the other, at the end of `PERMISSIONS`.
- `shared/src/index.js`: both modules' appended export lines. Our exported names (`structureParamsSchema`, `structureItemParamsSchema`, `projectStructureMessages`, …) do not clash with the project module's (`projectParamsSchema`, …).
- `backend/src/routes/index.js` (stage 5): our line `apiRoutes.use('/projects/:projectId/structure', projectStructureRoutes)` sits just above the `/projects` line, and `feature/project` changed the `/projects` import and line next to it, so git reports a conflict there. Resolve it by keeping both modules' imports and both lines, with the structure line first (it must stay above `/projects`; product owner, 2026-12-07).
- `backend/src/models/index.js`: both import groups and both model blocks (`Project` first; `ProjectStructure` references it).
- `backend/src/models/__tests__/constraints.test.js`: the permissions count becomes 4 (auth) + the project module's + 1 (this module); today 4 + 2 + 1 = 7. The Project Manager list gets both modules' permissions.
- `backend/src/middlewares/__tests__/authorize.test.js`: `GRANTS` gets both modules' permissions.
- `backend/src/modules/auth/__tests__/login.routes.test.js`: the Project Manager's sorted permission list gets both modules' permissions.
- `backend/src/models/__tests__/schema.test.js`: the `GENERATED` map keeps both modules' entries; the `k.ordinal_position = 1` filter line is identical on both sides.
- The project module's "composite keys pair the right columns" test lists its composite keys by name; add `fk_structure_items_parent` to it after the merge if it asserts the full list.
- `docs/database/SCHEMA.md`, `GLOSSARY.md`, `docs/DECISIONS.md`: keep both modules' sections (DEC-014 to DEC-029 are theirs, DEC-030 onward ours).
- Migration timestamps: ours (20261205120000 to 20261205120200) run after theirs (20261205100000 to 20261205110000), so `fk_project_structures_projects` finds `projects`.

# Project Structure: status

Last updated: 2026-12-07

## Now

- Stage 1 (Align) approved on 2026-12-05: `docs/modules/project-structure/README.md`, glossary terms, DEC-030 to DEC-035.
- Stage 2 (Pages) approved on 2026-12-05, with all 12 design answers: `docs/modules/project-structure/figma.md`.
- Stage 3 (Database): design approved on 2026-12-05, then built: 3 migrations (`project_structures`, `structure_items`, `structure_item_specifications`), 3 models, the `project_structure.manage` seeder, `docs/modules/project-structure/db.md`, `docs/database/SCHEMA.md`, DEC-036 to DEC-038. Migrated up, down, up and seeded on `construction_pstr_test`; migrated and seeded on `construction_pstr`. Reviewed by `/db-design-review` and the qa-reviewer. Approved on 2026-12-07.
- Stage 4 (Contract) written on 2026-12-07: `git merge origin/testing` (nothing new). Shared schemas, messages and number helpers with their tests; the endpoint table and objects in the README, "Interfaces". Approved on 2026-12-07, with one change: the Generate field is labelled "Item type" with the shared `itemType` messages.

## Next actions

- API tickets PSTR-001 to PSTR-008 done (2026-12-07). `feature/app-layout` merged from `testing` (2026-12-07). Page tickets one at a time: PSTR-009 to PSTR-017 done (2026-12-07). The tooltips were checked against Figma and fixed (2026-12-07).
- `origin/testing` merged (c72d565, with `feature/project`) on 2026-12-07; every item that waited for it is done (below). Full check after the merge: shared 828, backend 824, frontend 566, lint, format, build, Playwright 103 (1 worker), all passed. Migrations and seeders of the project module applied to `construction_pstr` and `construction_pstr_test`.
- The number-format list (2019:37077) is an accepted difference: the browser's own list (product owner, 2026-12-07; figma.md).
- Next: the module is ready for review and for merging into `testing` when the product owner asks. Not merged here.

## Done after merging testing (2026-12-07)

- **Shared rate limiter:** `projectStructure.routes.js` runs `authenticate`, then the shared `limitRequestsPerUser` (300 requests a minute per user, one counter with `/projects`). The router is mounted above `/projects`, so it needs its own use of the same middleware instance. The TODO is gone; the `test.todo` is now a real test (PSTR-TC-205), which failed with 200 before the limiter was added.

## Blockers

- **Intermittent test failures (2026-12-07), cause not found.** In 2 of about 14 full runs, 1 to 4 tests that write `structure_items` failed, each time in a different place: the stage 3 constraints test, PSTR-003, PSTR-006 and a fixture insert, whose error had an empty message. Every one passes alone and in the 12 other runs. Suspected but not proven: a deadlock between test files running at the same time, all inserting at the end of the same `structure_items` indexes (the constraints test runs at REPEATABLE READ). The fixture now prints the MySQL error code if an insert fails again. Product owner (2026-12-07): the stage 3 database test now runs at READ COMMITTED; if a failure logs 1213 or 1205, add the auth retry pattern to the test-data writes and record it in gotchas.md; any other code, stop and ask. After that, one more failure in the check right after merging `testing` (2026-12-07): `specifications.routes.test.js`, in the fixture `addSpecifications` (bulkCreate), again with an empty message and no code, because only the item insert logged it. Now every fixture write (structure, item, specifications) logs the error name, MySQL code, errno and message. The rerun and the full `npm run check` passed. Waiting for a failure that shows a code. Again on 2026-12-07 (PSTR-009 check): 2 tests in one run, `generate.routes.test.js` (fixture `addItem`) and `getStructure.routes.test.js` (fixture `addSpecifications`). The fixture logged the code, but I lost it because I printed only the last 40 lines of the output. The next 4 full backend runs passed (565 passed, 1 todo). From now on the full check output is saved to a file, so the next failure keeps its code. PSTR-009 changes no backend code.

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

## Done after `feature/project` reached testing (2026-12-07)

- **Sidebar:** "Project Structure" is marked on `/structure/edit` (the project module's `AppSidebar.jsx`). Now asserted in the e2e journey (PSTR-TC-208).
- **Form looks:** Add Level and Edit Level use the shared `dialog` look. Screenshot-checked against 2019:36559, 2019:37570, 2019:36626, 2019:37751 and 2019:37505 (PSTR-TC-206; figma.md). The check found `SpecificationRows` 10 px taller than Figma; fixed in that module component, which also brings the Add Specification dialog's rows to Figma (PSTR-TC-207). Left, not changed here: the shared look's 13 px text against Figma's 12 px placeholders, and the shared `Dialog`'s description line height (11 px on Add Specification).
- **Row menu:** the project module's `RowMenu.jsx` fix (`focus({ preventScroll: true })`) is merged. PSTR-TC-203 (⋯ menu at 1280x720) passed again in the full e2e run.

## Expected merge conflicts (frontend, from PSTR-009)

Resolved in the merge of `testing` on 2026-12-07 by keeping both sides (and the merge notes above). In `AppRoutes.jsx` both placeholders went: the project module's pages took the index route and ours the structure routes, so the `ComingSoon` import is no longer used there. Kept for a later merge with another module: each change only adds lines; keep both sides when another module adds lines at the same place.

- `frontend/src/app/store.js`: one import and one reducer line (`projectStructure`), after `health`.
- `frontend/src/constants/apiEndpoints.js`: the `projectStructure` block, last in `API_ENDPOINTS`.
- `frontend/src/constants/routePaths.js`: `projectStructureEdit` after `projectStructure`, and `projectStructureEditPath` at the end of the file.
- `frontend/src/styles/tokens.css`: a "Project structure" block at the end of `@theme` (`--color-level-ink` and `--text-tree-*`, `--text-chip`, `--text-level`, `--text-level-tag`, `--text-tool`, `--text-root-tag`, `--text-add`, `--text-field-caps`, `--text-preview`, `--text-tooltip`). Checked against `origin/feature/project` on 2026-12-07: its `tokens.css` adds nothing beyond `testing`, so no token was reused and no name clashes.
- `frontend/src/components/form/formLooks.js`: two new looks, `structureGenerate` and `structureRow`, after `project`, and one import (product owner, 2026-12-07). The project module adds its `app` look at the same place: keep all of them.
- `frontend/src/components/form/FormSelect.jsx`: passes `aside` to the label row like `FormInput` (product owner, 2026-12-07); test in `components/form/__tests__/structureLooks.test.jsx`.
- `frontend/src/routes/AppRoutes.jsx` (PSTR-010): two imports, the "Project Structure" placeholder element replaced by `StructurePage`, and the `projectStructureEdit` route added. The project module replaces the index placeholder next to it: keep both.
- `frontend/src/test/server.js` (PSTR-010): a default handler for GET `/projects/:id/structure` (a draft without items), so tests that open the structure page through the app need no handler of their own.
- `frontend/src/styles/tokens.css` (PSTR-010): `--text-page-title`, `--text-back-title`, `--text-back`, `--text-hero-title`, `--text-hero-tag` at the end of the same block. Checked against `origin/feature/project` on 2026-12-07: it adds no tokens (it writes `text-[24px]`, `text-[18px]` inline), so nothing to reuse and no clash.

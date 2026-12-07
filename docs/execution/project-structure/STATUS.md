# Project Structure: status

Last updated: 2026-12-05

## Now

- Stage 1 (Align) approved on 2026-12-05: `docs/modules/project-structure/README.md`, glossary terms, DEC-030 to DEC-035.
- Stage 2 (Pages) approved on 2026-12-05, with all 12 design answers: `docs/modules/project-structure/figma.md`.
- Stage 3 (Database): design approved on 2026-12-05, then built: 3 migrations (`project_structures`, `structure_items`, `structure_item_specifications`), 3 models, the `project_structure.manage` seeder, `docs/modules/project-structure/db.md`, `docs/database/SCHEMA.md`, DEC-036 to DEC-038. Migrated up, down, up and seeded on `construction_pstr_test`; migrated and seeded on `construction_pstr`. Reviewed by `/db-design-review` and the qa-reviewer. Approved on 2026-12-07.
- Stage 4 (Contract) written on 2026-12-07: `git merge origin/testing` (nothing new). Shared schemas, messages and number helpers with their tests; the endpoint table and objects in the README, "Interfaces". Waiting for the product owner's approval.

## Next actions

- After approval: tickets (`/to-tickets`), then the backend one ticket at a time.

## Blockers

- None

## Dependencies on other modules

- The project module (`feature/project`, not in `testing` yet) owns `projects` and the `/projects` router. This module only adds a foreign key to `projects.id`, and mounts its own router at `/api/projects/:projectId/structure`. Its terms (Partner, Project partner, Assigned person, Milestone, Execution stage) are not redefined here.
- Decision numbers DEC-014 to DEC-029 belong to the project module; this module uses DEC-030 onward.
- `feature/app-layout` (sidebar, top bar, Dialog, EmptyState, Badge, CountPill, Avatar, SearchInput, DataTableCard) is merged from `testing` before the frontend stage. This module does not build those parts.

## Merge notes (when `feature/project` reaches `testing`)

Both modules append to the same shared lines. Keep both sides; the combined values are:

- `shared/src/constants/auth.constants.js`: both permission blocks, one after the other, at the end of `PERMISSIONS`.
- `shared/src/index.js`: both modules' appended export lines. Our exported names (`structureParamsSchema`, `structureItemParamsSchema`, `projectStructureMessages`, …) do not clash with the project module's (`projectParamsSchema`, …).
- `backend/src/routes/index.js` (stage 5): our line sits just above `/projects`; keep it there.
- `backend/src/models/index.js`: both import groups and both model blocks (`Project` first; `ProjectStructure` references it).
- `backend/src/models/__tests__/constraints.test.js`: the permissions count becomes 4 (auth) + the project module's + 1 (this module); today 4 + 2 + 1 = 7. The Project Manager list gets both modules' permissions.
- `backend/src/middlewares/__tests__/authorize.test.js`: `GRANTS` gets both modules' permissions.
- `backend/src/modules/auth/__tests__/login.routes.test.js`: the Project Manager's sorted permission list gets both modules' permissions.
- `backend/src/models/__tests__/schema.test.js`: the `GENERATED` map keeps both modules' entries; the `k.ordinal_position = 1` filter line is identical on both sides.
- The project module's "composite keys pair the right columns" test lists its composite keys by name; add `fk_structure_items_parent` to it after the merge if it asserts the full list.
- `docs/database/SCHEMA.md`, `GLOSSARY.md`, `docs/DECISIONS.md`: keep both modules' sections (DEC-014 to DEC-029 are theirs, DEC-030 onward ours).
- Migration timestamps: ours (20261205120000 to 20261205120200) run after theirs (20261205100000 to 20261205110000), so `fk_project_structures_projects` finds `projects`.

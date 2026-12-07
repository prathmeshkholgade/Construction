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
- Stage 7 (Frontend): PROJ-010 to PROJ-018: every page ticket done on 2026-12-07.
- Page tickets one at a time: Page tickets done. Open: the FormDate and FormCheckbox differences of Add Milestone (figma.md).
- Stage 8 (Review) of the API, 2026-12-07: qa-reviewer, /code-review and a security review done, every real finding fixed with tests (commits a46303a, 5e6b251 and the rate-limit commit). /db-design-review skipped: no migration, seeder or model changed since stage 3. The /security-review skill could not start (the repo has no `origin/HEAD`), so the same checks were run by a review agent on `f2a4129..HEAD`. To repeat once the pages are built.


## Blockers

- None. `feature/app-layout` is in `testing` and was merged into `feature/project` on 2026-12-07 (f521d59).

## Expected merge conflicts

Shared files this module changed, additively (product owner, 2026-12-07). project-structure adds lines to several of them, so a merge into `testing` may conflict there: keep both sides.

| File | This module's change |
| ---- | -------------------- |
| `frontend/src/routes/AppRoutes.jsx` | The project page on the `ProjectRoute` index route (replaces the placeholder app-layout left for this module); later the module's child routes |
| `frontend/src/app/store.js` | `project: projectReducer` |
| `frontend/src/constants/apiEndpoints.js` | `projects.partners`, `projects.milestones` (and the module's later endpoints) |
| `frontend/src/constants/routePaths.js` | `editProject`, `newPartner`, `partner`, `editPartner`, `editProjectPath`, `organizationPath`, `newPartnerPath` |
| `frontend/src/test/server.js` | Default empty partner and milestone lists |
| `frontend/src/components/ui/Badge.jsx` and its test | Status tones `success` and `danger` |
| `frontend/src/components/form/formLooks.js`, `components/form/__tests__/fields.test.jsx` | The form looks `app` (40 px fields, red required star: Edit Project, Add and Edit Organization) and `dialog` (44 px fields on the page color: Add Milestone and the module's dialogs) |
| `frontend/src/components/form/FormPhone.jsx` | Optional prop `optional`, passed to the label |
| `frontend/src/components/layout/AppSidebar.jsx`, `components/layout/__tests__/AppSidebar.test.jsx`, the comment in `AppLayout.test.jsx` | One rule for both modules: Project Structure is marked on `/structure` and below; Project on `/projects/:id` and below except `/structure` and `/dashboard`; Dashboard unchanged |
| `frontend/src/components/layout/__tests__/AppLayout.test.jsx`, `e2e/tests/appLayout.spec.js` | The project page's heading is the project's name, not "Project" |
| `frontend/src/components/ui/RowMenu.jsx` and its test | The first menu item is focused with `focus({ preventScroll: true })` (product owner, 2026-12-07). Kept as a harmless improvement: it was not the cause of the menu closing in the e2e tests. The real cause was the test clicking before the scroll into view had settled, whose late scroll event closed the menu; fixed in the tests by `openRowMenu` (`e2e/fixtures/project.js`) |
| `frontend/src/components/form/FormDate.jsx`, `components/form/__tests__/fields.test.jsx` | Opt-in `iconAtEnd` (icon at the right) and `emptyText` (grey text such as "DD MMM YYYY" while empty), for Add and Edit Milestone. Without them the field is unchanged |
| `frontend/src/components/form/FormCheckbox.jsx`, `components/form/__tests__/fields.test.jsx` | Opt-in `isSmallAtTop` (13 px box at the top of a label of several lines), for Critical Path Gate. Without it the checkbox is unchanged |
| `backend/src/middlewares/rateLimiter.js` | `limitRequestsPerUser` and `REQUESTS_PER_USER_PER_MINUTE` (stage 8) |
| `shared/src/constants/auth.constants.js` | `partnersManage`, `milestonesManage` in `PERMISSIONS` |
| `shared/src/index.js`, `shared/src/limits.js`, `shared/src/errors/codes.js` | Exports of the module's schemas, messages and constants; partner and milestone limits; `PROJECT_PARTNER_INACTIVE` (stage 4) |
| `shared/src/constants/project.constants.js`, `shared/src/messages/project.messages.js`, `shared/src/schemas/project.schema.js`, `shared/src/schemas/fields.js` and their tests, `shared/src/__tests__/constants.test.js` | Execution stages and the Edit Project fields (stage 4) |
| `backend/src/routes/index.js` | The project router (moved out of auth by PROJ-001) |
| `backend/src/models/index.js`, `backend/src/models/project.model.js`, `backend/src/models/__tests__/schema.test.js`, `constraints.test.js` | The module's five models and the project's new columns (stage 3) |
| `backend/src/modules/auth/` | The project API files moved to `modules/project/` (PROJ-001); `login.routes.test.js` |
| `backend/src/test/factories.js`, `backend/src/test/committedUsers.js` | Partner, contact, project partner, assigned person and milestone factories |
| `backend/src/utils/ExpressError.js`, `responseHandler.js`, `publicIds.js`; `backend/src/middlewares/__tests__/authorize.test.js` | `details` in the error body; partner and gate codes; the new permissions |
| `GLOSSARY.md`, `docs/DECISIONS.md`, `docs/execution/README.md` | The module's terms, DEC-014 and up, its board rows |

## Dependencies

- **Shared app layout (`feature/app-layout`)**, product owner, 2026-12-05: the sidebar and top bar move into `components/layout/` in a separate shared change merged into `testing`, because project-structure needs them too. This module does not move or copy them. Before any frontend work: `git merge origin/testing` and use those components. If the frontend stage starts before `feature/app-layout` is in `testing`, stop and tell the product owner.

## Notes

- For project-structure (corrected by the product owner, 2026-12-07): each module keeps its own router file and neither edits the other's. project-structure mounts its own router at `/projects/:projectId/structure`, above `/projects` in `backend/src/routes/index.js`, with `authenticate` and the same shared `limitRequestsPerUser` from `backend/src/middlewares/rateLimiter.js`, so both modules share one counter per user. The project router uses that limiter after `authenticate`.

- `PERMISSIONS` in `shared/src/constants/auth.constants.js`: this module's two entries are one block at the end, under one comment, because project-structure adds its own there too (product owner, 2026-12-05).
- Decision numbers (product owner, 2026-12-05): this module uses DEC-014 and up; project-structure starts at DEC-030. A conflict in `docs/execution/README.md` when both merge into `testing` is resolved by keeping both rows.
- The machine has 8 GB of RAM: one stage and one ticket at a time, no parallel sub-agents, no task worktrees, Playwright with 1 worker.

# Planning & Scheduling test cases

Every test written for this module, how it was tested and the latest result. Update it in the same commit as the tests. One row per test case; link the ticket it proves.

Database tests run against `construction_planning_test`, each test in a transaction that is rolled back.

| ID | Ticket | What is tested | Type | How it was tested (steps / input) | Expected result | Test file | Result (date) |
| -- | ------ | -------------- | ---- | --------------------------------- | --------------- | --------- | ------------- |
| PLAN-TC-001 | Stage 3 | Migrations up, down, up | manual | `db:migrate` on `construction_planning_test`; `db:migrate:undo` 7 times, each guarded to undo only a `20261207100…` migration; read-only check of `information_schema`; `db:migrate` again | Down leaves 0 planning tables and 0 of the 3 D1 indexes; up recreates all | – | pass (2026-12-07) |
| PLAN-TC-002 | Stage 3 | Seeder seed, undo, seed | manual | `db:seed --seed 20261207110000-planning-permissions.cjs`, `db:seed:undo` of it, seed again | 2 permissions, 6 grants; undo removes them all | – | pass (2026-12-07) |
| PLAN-TC-003 | Stage 3 | Models match the database: columns, indexes (D1 ones included), FK delete rules, the 8 planning composite keys, collations | integration | Schema test compares every model with `information_schema` | No difference | `backend/src/models/__tests__/schema.test.js` | pass (2026-12-07) |
| PLAN-TC-004 | Stage 3 | A new plan has used no code; a project has at most one plan; a project with a plan cannot be deleted | integration | Insert plans, a second plan, delete the project | `last_activity_number` 0; duplicate refused; delete refused (RESTRICT) | `backend/src/models/__tests__/planning.constraints.test.js` | pass (2026-12-07) |
| PLAN-TC-005 | Stage 3 | Activities: need a plan; codes unique per project and free in another; code number 0 and position 0 refused; positions not unique (swap in one statement); an activity with sub-activities cannot be deleted | integration | Inserts and updates on `activities` | FK, unique key and `chk_activities_code_number` / `chk_activities_position` errors as named; swap succeeds | same | pass (2026-12-07) |
| PLAN-TC-006 | Stage 3 | Sub-activities: project taken from the activity; codes unique per project; code number 0 and position 0 refused; a new one is Not planned | integration | Inserts with another project's activity, duplicate code, 0 values | Composite FK / unique / `chk_sub_activities_code_number` / `chk_sub_activities_position` refuse; default `not_planned` | same | pass (2026-12-07) |
| PLAN-TC-007 | Stage 3 | Dates: Monday to Saturday and same-day accepted; start without finish, finish without start, finish before start, Sunday start, Sunday finish refused | integration | 2026-10 dates around Sunday 2026-10-18 | `chk_sub_activities_dates` / `chk_sub_activities_working_days` | same | pass (2026-12-07) |
| PLAN-TC-008 | Stage 3 | Approval status: dates without organization stay Not planned; Pending without dates or organization, Approved without dates, Not planned with both refused; Approved and Rejected with both accepted | integration | Inserts with each combination | `chk_sub_activities_not_planned` | same | pass (2026-12-07) |
| PLAN-TC-009 | Stage 3 | Organization, person and cost: same project accepted; another project's partner refused; a person of another project partner refused; a person without an organization refused; cost 0 and -1 refused; 9,999,999,999,999.99 accepted; an assigned person in use and the last editor cannot be deleted | integration | Inserts and deletes | Composite FKs (D1), `chk_sub_activities_person`, `chk_sub_activities_estimated_cost`, RESTRICT | same | pass (2026-12-07) |
| PLAN-TC-010 | Stage 3 | Locations: items of every level accepted; another project's item, wrong structure or level, the same item twice refused; positions 1–20 accepted, 0 and 21 refused, each once; a linked structure item cannot be deleted (DEC-043); locations deleted with their sub-activity | integration | Inserts on `activity_locations`, delete of the item and of the sub-activity | Composite FKs, unique keys, `chk_activity_locations_position`, RESTRICT, CASCADE | same | pass (2026-12-07) |
| PLAN-TC-011 | Stage 3 | Dependencies: lead and lag within ±365 accepted; default FS lag 0; self-link refused; lag 366 and -366 refused; same pair twice refused; position 21 refused; another project's predecessor refused; a sub-activity with dependencies is deleted only after them, on both sides | integration | Inserts on `activity_dependencies`, deletes | `chk_activity_dependencies_not_self`, `…_lag_days`, `…_position`, unique key, composite FK, RESTRICT | same | pass (2026-12-07) |
| PLAN-TC-012 | Stage 3 | Approvals: approval without a note accepted; rejection without a reason refused; history deleted with its sub-activity; the decider cannot be deleted | integration | Inserts on `sub_activity_approvals`, deletes | `chk_sub_activity_approvals_reason`, CASCADE, RESTRICT | same | pass (2026-12-07) |
| PLAN-TC-013 | Stage 3 | A sub-activity loads its activity, organization, person, locations, dependencies and history through the model associations | integration | `SubActivity.findByPk` with every include | Every association returns the linked rows | same | pass (2026-12-07) |
| PLAN-TC-014 | Stage 3 | `planning.manage` and `planning.approve` are granted to exactly Super Administrator, Administrator and Project Manager | integration | Query `role_permissions` | Those three roles, not Member | same | pass (2026-12-07) |
| PLAN-TC-015 | Stage 3 | Built-in roles get exactly their permissions, planning ones included; a Project Manager's login lists them | integration | Existing auth tests with updated grant lists | Sorted lists include `planning.approve`, `planning.manage` | `backend/src/models/__tests__/constraints.test.js`, `backend/src/middlewares/__tests__/authorize.test.js`, `backend/src/modules/auth/__tests__/login.routes.test.js` | pass (2026-12-07) |
| PLAN-TC-016 | Stage 3 | Shared constants: ENUM slugs and labels of approval statuses, decisions, dependency types; decisions are statuses; limits match the columns and README; the two permissions | unit | Jest on `planning.constants.js` | Slugs in ENUM order, limits as in db.md | `shared/src/__tests__/planning.constants.test.js` | pass (2026-12-07) |
| PLAN-TC-017 | Stage 3 | The dev-only second-approver script refuses outside development | manual | `NODE_ENV=test MAIL_DRIVER=file node src/scripts/createSecondApprover.js` | "Refused: …", exit 1, no database touched | `backend/src/scripts/createSecondApprover.js` | pass (2026-12-07) |
| PLAN-TC-018 | Stage 4 | Codes `ACT-001`…`ACT-1234` and outline numbers "3." / "3.2" | unit | `formatActivityCode`, `formatOutlineNumber` | As listed | `shared/src/__tests__/planningDates.test.js` | pass (2026-12-07) |
| PLAN-TC-019 | Stage 4 | Working days: Monday–Saturday yes, Sunday and non-dates no; counts across Sundays, months, a year end and 29 February; a finish before the start gives null | unit | `isWorkingDay`, `countWorkingDays` with the week of 12 October 2026 | E.g. Mon–Mon 7, October 2026 27 | same | pass (2026-12-07) |
| PLAN-TC-020 | Stage 4 | Adding working days forward and back over a Sunday and a year end | unit | `addWorkingDays` | Saturday + 1 = Monday, Monday − 1 = Saturday | same | pass (2026-12-07) |
| PLAN-TC-021 | Stage 4 | Dependency conflicts (C1): FS, SS, FF, SF with lag 0, a lag and a lead, on both sides of the limit; FS over a Sunday; no dates means no conflict; unknown type throws | unit | `hasDependencyConflict` | As in the table of the test | same | pass (2026-12-07) |
| PLAN-TC-022 | Stage 4 | Params: ids accepted as text, anything else refused | unit | `planParamsSchema`, `activityParamsSchema`, `subActivityParamsSchema` | `commonMessages.id.invalid` | `shared/src/schemas/__tests__/planning.schema.test.js` | pass (2026-12-07) |
| PLAN-TC-023 | Stage 4 | Add Activity: blocks with and without sub-activities, trimmed; missing or empty list; 200 / 201 activities; 2,000 / 2,001 sub-activities over all blocks; required and 150/151-character names with the row's path; sub-activities not a list; unknown fields | unit | `createActivitiesSchema` | `activities.invalid`, `activities.max`, `subActivities.max`, `activityName.*`, `subActivityName.*` on `activities.<n>…` | same | pass (2026-12-07) |
| PLAN-TC-024 | Stage 4 | Add Sub-Activity, rename and move: required list, 2,000 / 2,001, names; positions 1 and 2,000 accepted, 0, −1, 1.5, text, empty and 2,001 refused | unit | `createSubActivitiesSchema`, `renameActivitySchema`, `movePlanItemSchema` | `subActivities.required`, `subActivities.max`, `position.invalid` | same | pass (2026-12-07) |
| PLAN-TC-025 | Stage 4 | Sub Activity form: full plan; only a name (all else null); empty fields become null; name required; same-day dates; invalid dates; Sunday on each date; one date without the other (message on the missing one); finish before start; a wrong date gets only its own message | unit | `updateSubActivitySchema` | `plannedStart.*`, `plannedFinish.*` under the right field | same | pass (2026-12-07) |
| PLAN-TC-026 | Stage 4 | Sub Activity form: organization and person ids; a person without an organization; estimated cost 0, negative, 3 decimals, too large, text; the largest cost and a cost as text accepted; server fields refused | unit | `updateSubActivitySchema` | `responsiblePartnerId.invalid`, `assignedPersonId.*`, `estimatedCost.*`, `unknownField` | same | pass (2026-12-07) |
| PLAN-TC-027 | Stage 4 | Predecessors: left out means unchanged; defaults FS and 0; the four types with lead and lag; wrong id, type, lag ±366 and 1.5; the same predecessor twice (later row); 20 / 21; not a list | unit | `updateSubActivitySchema.predecessors` | `predecessorId.*`, `dependencyType.invalid`, `lagDays.invalid`, `predecessors.*` | same | pass (2026-12-07) |
| PLAN-TC-028 | Stage 4 | Locations: 0 to 20 ids in order, 21 refused; missing or not a list; a wrong id and a repeated id at their place | unit | `subActivityLocationsSchema` | `structureItemIds.*` | same | pass (2026-12-07) |
| PLAN-TC-029 | Stage 4 | Approve and reject: note optional, trimmed, null when empty, 1,000 / 1,001, not text; reason required, 1,000 limit; `lastEditedAt` required ISO text, normalized | unit | `approveSubActivitySchema`, `rejectSubActivitySchema` | `note.*`, `reason.*`, `lastEditedAt.invalid` | same | pass (2026-12-07) |
| PLAN-TC-030 | Stage 4 | API messages with values: the loop names its codes; the linked-item count in singular and plural with a thousands separator | unit | `planningMessages.predecessors.cycle`, `structureItemLinked` | Exact text | same | pass (2026-12-07) |

Types:
- **unit**: Jest, one function or schema (`shared/`, backend services, frontend components).
- **integration**: Jest + supertest against the API and the `_test` database.
- **e2e**: Playwright against the running app.
- **manual**: checked by hand (for example Figma screenshot comparison); say what was compared.

## Validation parity

For every form field rule: the same invalid input, the message from `shared/`, and the three places it was checked.

| Field | Invalid input | Shared message key | Schema test (shared) | API test (`error.fields`) | UI test (on screen) |
| ----- | ------------- | ------------------ | -------------------- | ------------------------- | ------------------- |
| Activity name (Add Activity, Rename) | empty, 151 characters | `activityName.required`, `.max` | PLAN-TC-023, 024 | to do (backend ticket) | to do (screen ticket) |
| Sub-activity name (Add Activity, Add Sub-Activity, form) | empty, 151 characters | `subActivityName.required`, `.max` | PLAN-TC-023, 024, 025 | to do | to do |
| Planned start / finish | Sunday, one without the other, finish before start | `plannedStart.*`, `plannedFinish.*` | PLAN-TC-025 | to do | to do |
| Responsible organization / Assigned To | person without organization | `assignedPersonId.withoutOrganization` | PLAN-TC-026 | to do | to do |
| Estimated cost | 0, 10.555, too large | `estimatedCost.*` | PLAN-TC-026 | to do | to do |
| Predecessors (build stage 2) | same twice, lag 366 | `predecessorId.duplicate`, `lagDays.invalid` | PLAN-TC-027 | to do | to do |
| Locations | 21 items | `structureItemIds.max` | PLAN-TC-028 | to do | to do |
| Approve note | 1,001 characters | `note.max` | PLAN-TC-029 | to do | to do |
| Rejection reason | empty, 1,001 characters | `reason.required`, `.max` | PLAN-TC-029 | to do | to do |

## Not tested

- The second-approver script's create path (development database): it runs only when the product owner asks, so it was not run. Only its refusal was checked.
- Concurrency (plan lock, retry after deadlock): no service exists yet; tested with the backend tickets.
- The API answers of the contract (404, 403, 409, field 422s from the service) and the Excel import rules: written and tested with the backend tickets (import in build stage 3).

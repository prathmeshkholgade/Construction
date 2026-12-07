# Planning & Scheduling: status

Last updated: 2026-12-07

## Now

- Stage 1 (Align) done on 2026-12-07: 20 questions in 5 rounds, all as recommended except question 5 (no self-approval). Spec `docs/modules/planning/README.md` with assumptions A1 to A6; glossary section "Planning"; DEC-040 to DEC-045. DEC-039 records the build-stage sub-agent rule.
- Stage 2 (Pages) done on 2026-12-07: `docs/modules/planning/figma.md`, all 20 frames of `2019:38220` (7 pages, not 8), shared and own parts, screens and states without a frame, 14 design questions with recommended answers.
- Stage 3 (Database) done on 2026-12-07. The product owner approved A1–A6, design questions 1–14 (as recommended), D1 (option 1: add the three indexes) and D2–D5, and kept DEC-042. Written:
  - 7 migrations `backend/src/migrations/20261207100000` to `20261207100600`, seeder `20261207110000-planning-permissions`, 6 models registered in `models/index.js`, shared `planning.constants.js` and the two permissions in `auth.constants.js`;
  - tests: `backend/src/models/__tests__/planning.constraints.test.js` (every CHECK and composite key), the schema test's composite list, `shared/src/__tests__/planning.constants.test.js`;
  - migrated up, down (all 7 undone one by one, 0 planning tables and 0 D1 indexes left), up again on `construction_planning_test`; seeder seed, undo, seed.
  - `docs/database/SCHEMA.md` updated.

- Stage 4 (Contract) written on 2026-12-07, **waiting for the product owner's approval**:
  - `shared/src/schemas/planning.schema.js` (params, Add Activity, Add Sub-Activity, rename, move, the Sub Activity form with predecessors, locations, approve, reject), `shared/src/messages/planning.messages.js` (field messages and the 409 / API messages), `shared/src/planningDates.js` (codes, outline numbers, working days, dependency conflicts);
  - tests `shared/src/schemas/__tests__/planning.schema.test.js` and `shared/src/__tests__/planningDates.test.js` (PLAN-TC-018 to 030);
  - the API contract in `docs/modules/planning/README.md`, "Interfaces": router `/api/projects/:projectId/plan`, 13 endpoints for build stage 1, predecessors on the same PUT for stage 2, the import outline for stage 3, the Project Structure delete answer (DEC-043), the objects, and contract assumptions C1 to C8.

- Stage 4 approved on 2026-12-07 (C1 to C8). C1 clarified by the product owner and recorded as DEC-046 (amends DEC-041): lag in working days; a predecessor's save is never refused and its broken successors are only flagged; a sub-activity's own save that breaks its predecessors is refused. Shared helpers `dependencyLimit`, `formatPlanDate` and the `breaksPredecessor` messages added with tests (PLAN-TC-031 to 034). C8: `exceljs` is proposed first when build stage 3 starts (PLAN-Q-002).
- Stage 5 (Tickets) written on 2026-12-07, **waiting for the product owner's approval**: PLAN-001 to PLAN-028 in `tickets/`, the board with blocking edges, the order and the sub-agent pairs (DEC-039); questions PLAN-Q-001 (Gantt library or hand-built) and PLAN-Q-002 (exceljs), asked when their build stage starts; assumption C9 (which own saves check dependencies) to approve with the tickets.

## Next actions

- Product owner: approve the tickets and C9.
- After approval: build stage 1 starts with PLAN-001 and PLAN-010 in this session, then the pairs on the board.

## Dev-only second approver (product owner, 2026-12-07)

DEC-042 forbids the last editor from approving a sub-activity, and auth has no invitations yet, so manual testing needs a second user. `backend/src/scripts/createSecondApprover.js`:

- Run it **only when the product owner asks**: `npm run dev:second-approver -w backend` (add `-- --organization <id>` when there is more than one organization). It is never run by tests, seeders or the server.
- Refuses unless `NODE_ENV=development` and `DB_NAME` does not end in `_test` (checked 2026-12-07 with test settings: refused, exit 1).
- Creates or resets a synthetic user `second-approver.org<id>@example.test` ("Second Approver", verified, profile complete, active) with a new random password, and makes it a member of the organization with the built-in role Project Manager (which has `planning.approve`).
- **The password is never printed.** It is written to `backend/secrets/dev-second-approver.txt` (git-ignored by `secrets/`). Running it again sets a new password in that file.

## Expected merge conflicts

When `testing` (or another module) changes these, merge by hand and keep both sides:

- **D1 indexes on other modules' tables** (migration `20261207100200-add-planning-targets-to-project-tables`): `uq_project_partners_id_project_id`, `uq_assigned_people_id_project_partner_id`, `uq_project_structures_id_project_id`. The matching index lines were added to `projectPartner.model.js`, `assignedPerson.model.js` and `projectStructure.model.js` (Project and Project Structure modules' files).
- **Project Structure delete check** (DEC-043, PLAN-009): Project Structure's item delete must count `activity_locations` links in the branch and answer 409 before the RESTRICT key fires. This edits the Project Structure service; the message is `planningMessages.structureItemLinked`.
- `backend/src/models/__tests__/schema.test.js`: 8 planning lines in the composite key list.
- `backend/src/models/index.js`: the appended "Planning & Scheduling module" block.
- `shared/src/index.js` (the planning block: constants, messages, `planningDates.js`, schema exports) and `shared/src/constants/auth.constants.js` (`planningManage`, `planningApprove` in `PERMISSIONS`).
- `backend/package.json`: script `dev:second-approver`.
- Planned: `backend/src/routes/index.js` (PLAN-001's router line), and by PLAN-010 the frontend route paths, routes, store, API endpoints and the app layout's sidebar (the "Planning & Scheduling" entry becomes a link).
- `docs/database/SCHEMA.md`, `docs/DECISIONS.md` (DEC-039 to DEC-046, and the "Amended by DEC-046" line on DEC-041), `GLOSSARY.md` ("Planning" section).

## Build order (product owner, 2026-12-07)

1. Core: activities, sub-activities, dates, status, responsible organizations, people, locations, approve and reject, list view.
2. Dependencies and the Gantt view.
3. Excel import.

Any new library (Excel reading, Gantt) needs the product owner's approval first.

## Working limits (product owner, 2026-12-07)

- 8 GB RAM laptop. Stages 1 to 5 run in this session only, one step at a time. Jest `maxWorkers` 2, Playwright 1 worker. If `npm run check` is killed (exit 137), run its steps one at a time.
- **Build stages (changed 2026-12-07, DEC-039):** at most 2 sub-agents at once, each in its own task worktree `.claude/worktrees/<TICKET-ID>-<slug>` on `agent/planning/<TICKET-ID>-<slug>`:
  - one `developer` for backend tickets; only it runs backend tests (they share `construction_planning_test`);
  - one `ui-implementer` for screen tickets; frontend Jest (MSW, no database) and screenshot checks against the dev servers only, never backend tests or Playwright.
  - Two tickets together only if they edit different files. `shared/`, migrations, `routes/index.js`, `models/index.js` and other shared files are done in this session first.
  - Playwright only when no sub-agent is working, 1 worker.
  - Merge each finished task into `feature/planning`, run its tests, remove the task worktree.
  - After an exit 137, or random test failures with MySQL 1213/1205: back to one ticket at a time, and tell the product owner.
- Never edit the project or project-structure tables. If something must change there, stop and ask.

## Blockers

- None

## Observations

- 2026-12-07: one `npm run check` run had a MySQL 1213 deadlock in a Project Structure test fixture (`getStructure.routes.test.js`, inserting specifications). `npm run check` runs Jest without `--maxWorkers`, so many workers shared `construction_planning_test`. Rerun with `--maxWorkers=2` (the working limit): all 888 backend tests passed. No sub-agent was running. From now on the backend tests run with `--maxWorkers=2`; if a 1213 or 1205 shows up there too, the product owner is told.

## Dependencies on other modules

- Project (in `testing`, on this branch): `projects`, `project_partners` (Responsible Organization), `assigned_people` (people).
- Project Structure (in `testing`, on this branch): `project_structures`, `structure_items` (locations).

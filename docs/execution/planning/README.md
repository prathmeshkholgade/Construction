# Planning & Scheduling: execution board

Prefix `PLAN`. Branch `feature/planning`. Spec: [docs/modules/planning/README.md](../../modules/planning/README.md). Module docs: [docs/modules/planning/](../../modules/planning/). Rules: [issue-tracker.md](../../agents/issue-tracker.md).

## Tickets

Written on 2026-12-07 (stage 5), **waiting for the product owner's approval**. Three build stages, in the product owner's order: core (PLAN-001 to PLAN-018), dependencies and Gantt (PLAN-019 to PLAN-023), Excel import (PLAN-024 to PLAN-028). Each API ticket is complete on its own (shared validation, permissions, organization scoping, tests); each screen ticket builds on its API ticket, as Project Structure did.

| ID  | Title | Status | Blocked by |
| --- | ----- | ------ | ---------- |
| [PLAN-001](tickets/PLAN-001-load-project-plan.md) | Load a project's plan | ready-for-agent | None (can start immediately) |
| [PLAN-002](tickets/PLAN-002-add-activities.md) | Add activities with their sub-activities in one step | ready-for-agent | PLAN-001 |
| [PLAN-003](tickets/PLAN-003-add-sub-activities.md) | Add sub-activities to an activity | ready-for-agent | PLAN-002 |
| [PLAN-004](tickets/PLAN-004-rename-and-reorder.md) | Rename and reorder activities and sub-activities | ready-for-agent | PLAN-002 |
| [PLAN-005](tickets/PLAN-005-delete-activities-and-sub-activities.md) | Delete activities and sub-activities | ready-for-agent | PLAN-002 |
| [PLAN-006](tickets/PLAN-006-plan-sub-activity.md) | Plan a sub-activity: dates, organization, person and cost | ready-for-agent | PLAN-002 |
| [PLAN-007](tickets/PLAN-007-assign-locations.md) | Assign locations to a sub-activity | ready-for-agent | PLAN-006 |
| [PLAN-008](tickets/PLAN-008-approve-and-reject.md) | Approve and reject a sub-activity, keeping the history | ready-for-agent | PLAN-006 |
| [PLAN-009](tickets/PLAN-009-refuse-deleting-linked-structure-item.md) | Refuse deleting a structure item linked to sub-activities | ready-for-agent | PLAN-007 |
| [PLAN-010](tickets/PLAN-010-build-planning-screen-parts.md) | Build the planning screen parts and the page's route | ready-for-agent | PLAN-001 |
| [PLAN-011](tickets/PLAN-011-planning-page.md) | Show the planning page: empty state, panel and table | ready-for-agent | PLAN-001, PLAN-010 |
| [PLAN-012](tickets/PLAN-012-add-activity-dialogs.md) | Add activities and sub-activities in the dialogs | ready-for-agent | PLAN-002, PLAN-003, PLAN-011 |
| [PLAN-013](tickets/PLAN-013-rename-reorder-delete-in-panel.md) | Rename, reorder and delete in the activities panel | ready-for-agent | PLAN-004, PLAN-005, PLAN-011 |
| [PLAN-014](tickets/PLAN-014-sub-activity-form.md) | Plan a sub-activity in the Sub Activity form | ready-for-agent | PLAN-006, PLAN-011 |
| [PLAN-015](tickets/PLAN-015-assign-location-dialog.md) | Assign locations in the Assign Project Location dialog | ready-for-agent | PLAN-007, PLAN-011 |
| [PLAN-016](tickets/PLAN-016-activity-drawer.md) | Show the activity details drawer | ready-for-agent | PLAN-011, PLAN-015 |
| [PLAN-017](tickets/PLAN-017-review-approve-reject-dialogs.md) | Review, approve and reject a sub-activity in the dialogs | ready-for-agent | PLAN-008, PLAN-011 |
| [PLAN-018](tickets/PLAN-018-test-core-planning-journey.md) | Test the core planning journey in a browser | ready-for-agent | PLAN-009, PLAN-012 to PLAN-017 |
| [PLAN-019](tickets/PLAN-019-save-predecessors.md) | Save a sub-activity's predecessors, refusing loops and breaks | ready-for-agent | PLAN-006 |
| [PLAN-020](tickets/PLAN-020-predecessors-in-form-and-conflicts.md) | Choose predecessors in the form and flag conflicts | ready-for-agent | PLAN-019, PLAN-014, PLAN-016 |
| [PLAN-021](tickets/PLAN-021-test-dependencies-journey.md) | Test the dependencies journey in a browser | ready-for-agent | PLAN-020 |
| [PLAN-022](tickets/PLAN-022-read-only-gantt.md) | Show the plan on a read-only Gantt | blocked | PLAN-019, PLAN-016, PLAN-Q-001 |
| [PLAN-023](tickets/PLAN-023-test-gantt.md) | Test the Gantt in a browser | blocked | PLAN-021, PLAN-022 |
| [PLAN-024](tickets/PLAN-024-add-excel-library.md) | Add the approved Excel library and the import template | blocked | PLAN-007, PLAN-019, PLAN-Q-002 |
| [PLAN-025](tickets/PLAN-025-check-import-file.md) | Check an uploaded schedule file row by row | blocked | PLAN-024 |
| [PLAN-026](tickets/PLAN-026-import-schedule-all-or-nothing.md) | Import a checked schedule all or nothing | blocked | PLAN-025 |
| [PLAN-027](tickets/PLAN-027-import-wizard.md) | Import a schedule in the Import wizard | blocked | PLAN-025, PLAN-026, PLAN-011 |
| [PLAN-028](tickets/PLAN-028-test-import-journey.md) | Test the import journey in a browser | blocked | PLAN-027 |

### Order and pairs (DEC-039)

- **This session first, no sub-agent:** PLAN-001 (route index line), then PLAN-010 (route paths, routes, sidebar link, store, API endpoints). PLAN-024 later (dependency and `shared/`).
- Then at most **two sub-agents at once**, one `developer` (backend tickets, the only one running backend tests) and one `ui-implementer` (screen tickets: frontend Jest with MSW and screenshot checks only). Each pair edits different files:
  1. PLAN-002 with PLAN-011
  2. PLAN-003 alone (no screen ticket is unblocked yet)
  3. PLAN-006 with PLAN-012
  4. PLAN-008 with PLAN-014
  5. PLAN-004 with PLAN-017
  6. PLAN-005 alone
  7. PLAN-007 with PLAN-013
  8. PLAN-009 with PLAN-015, then PLAN-016 alone
  9. PLAN-018 (Playwright) only when no sub-agent works

  A screen ticket starts only when every ticket it is blocked by is merged into `feature/planning`; the backend order above (002, 003, 006, 008, 004, 005, 007, 009) is chosen so a screen ticket is ready for most backend tickets.
- Build stage 2: PLAN-019 with nothing on screens until it is merged; then PLAN-020; PLAN-022 after PLAN-Q-001 is answered; PLAN-021 and PLAN-023 (Playwright) alone.
- Build stage 3: PLAN-024 in this session after PLAN-Q-002; then PLAN-025, PLAN-026 one after the other, PLAN-027 beside PLAN-026; PLAN-028 alone.
- After an exit 137 or random MySQL 1213/1205 failures: back to one ticket at a time, and the product owner is told.

## Open questions

| ID  | Question | Blocks |
| --- | -------- | ------ |
| C9 | Which own saves check dependencies (DEC-046): recommended, only saves that change the dates or the predecessors ([README, C9](../../modules/planning/README.md#contract-assumptions-approved-2026-12-07)) | PLAN-019 |
| [PLAN-Q-001](questions/PLAN-Q-001-gantt-library-or-hand-built.md) | Gantt: a library or hand-built? To ask when build stage 2 starts | PLAN-022 |
| [PLAN-Q-002](questions/PLAN-Q-002-approve-exceljs-for-import.md) | Approve `exceljs` for the Excel import? To ask when build stage 3 starts | PLAN-024 to PLAN-027 |
| –   | Answered: D1 (2026-12-07, yes, [db.md](../../modules/planning/db.md#d1-three-indexes-on-other-modules-tables)); C1–C8 (2026-12-07, approved with clarifications, DEC-046) | – |

## Decisions

Project-wide decisions of this module are in [DECISIONS.md](../../DECISIONS.md).

| ID  | Decision |
| --- | -------- |
| DEC-039 | Build stages run at most two sub-agents at a time (one backend, one screens) |
| DEC-040 | Working days are Monday to Saturday, with no holidays yet |
| DEC-041 | Dependencies are stored and flagged, never enforced (amended by DEC-046) |
| DEC-042 | Sub-activities are approved one at a time, never by their last editor |
| DEC-043 | A structure item linked to a sub-activity cannot be deleted |
| DEC-044 | Planning stores approval status and estimated cost, not progress |
| DEC-045 | Two levels, and a permanent `ACT-` code for every activity |
| DEC-046 | A sub-activity's own save may not break its predecessors; a predecessor's save is never refused |

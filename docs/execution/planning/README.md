# Planning & Scheduling: execution board

Prefix `PLAN`. Branch `feature/planning`. Spec: [docs/modules/planning/README.md](../../modules/planning/README.md). Module docs: [docs/modules/planning/](../../modules/planning/). Rules: [issue-tracker.md](../../agents/issue-tracker.md).

## Tickets

Written in stage 5, after the database (stage 3) and the contract (stage 4) are approved.

| ID  | Title | Status | Blocked by |
| --- | ----- | ------ | ---------- |

## Open questions

| ID  | Question | Blocks |
| --- | -------- | ------ |
| C1–C8 | Contract assumptions of stage 4 ([README, "Contract assumptions"](../../modules/planning/README.md#contract-assumptions-to-approve-with-stage-4)) | Stage 5 tickets |
| –   | D1 (three unique indexes on `project_partners`, `assigned_people`, `project_structures`) answered 2026-12-07: yes ([db.md](../../modules/planning/db.md#d1-three-indexes-on-other-modules-tables)) | – |

## Decisions

Project-wide decisions of this module are in [DECISIONS.md](../../DECISIONS.md).

| ID  | Decision |
| --- | -------- |
| DEC-039 | Build stages run at most two sub-agents at a time (one backend, one screens) |
| DEC-040 | Working days are Monday to Saturday, with no holidays yet |
| DEC-041 | Dependencies are stored and flagged, never enforced |
| DEC-042 | Sub-activities are approved one at a time, never by their last editor |
| DEC-043 | A structure item linked to a sub-activity cannot be deleted |
| DEC-044 | Planning stores approval status and estimated cost, not progress |
| DEC-045 | Two levels, and a permanent `ACT-` code for every activity |

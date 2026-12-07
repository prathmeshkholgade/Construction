# PLAN-002: Add activities with their sub-activities in one step

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-001
- **Cites:** README "Codes and numbers", "Names and order", "Interfaces" (POST `/activities`); db.md "Locks and transactions"; DEC-045
- **Figma:** none (API; the dialog is PLAN-012)

## What to build

A user with `planning.manage` adds one or more activities, each with zero or more sub-activity names, in one request. They are created together, last in the plan and in the order sent, every activity and sub-activity with the next code from the project's one counter, and every sub-activity Not planned. The project's first activity also creates its plan row. This ticket adds the plan lock and the code counter every later write uses.

## Acceptance criteria

- [ ] 201 `{ activities }` with the new Activities and their SubActivities; codes continue from the counter and are never given again, even after a delete
- [ ] Two first requests at once both succeed: one creates the plan row, the other retries and uses it
- [ ] Validation: `createActivitiesSchema` messages in `error.fields` (empty list `activities.invalid`, 201 blocks `activities.max`, more than 2,000 sub-activities `subActivities.max`, names `activityName.*` and `subActivityName.*` on the row's path)
- [ ] Errors: 409 `tooManyActivities` when the project would pass 200 activities, `tooManySubActivities` when it would pass 2,000 sub-activities; nothing is created
- [ ] Each sub-activity's creator and last editor is the user; `lastEditedAt` is set
- [ ] Permissions: Administrator and Project Manager may; Member gets 403
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Adding sub-activities to an existing activity (PLAN-003).

## Verification


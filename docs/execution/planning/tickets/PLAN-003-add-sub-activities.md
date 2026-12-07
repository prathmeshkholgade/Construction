# PLAN-003: Add sub-activities to an activity

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-002
- **Cites:** README "Codes and numbers", "Names and order", "Interfaces" (POST `/activities/:activityId/sub-activities`)
- **Figma:** none (API; the dialog is PLAN-012)

## What to build

A user with `planning.manage` adds one or more sub-activity names under an existing activity. They are created Not planned, last in that activity, in the order sent, each with the next code.

## Acceptance criteria

- [ ] 201 `{ subActivities }`, last in the activity, with new codes from the shared counter
- [ ] Validation: `createSubActivitiesSchema` messages (`subActivities.required`, `subActivities.max`, `subActivityName.*` on `subActivities.<n>.name`)
- [ ] Errors: 409 `tooManySubActivities` past 2,000 in the project; an activity of another project or organization is 404
- [ ] Permissions: Member gets 403
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Moving a sub-activity to another activity (never possible, A2).

## Verification


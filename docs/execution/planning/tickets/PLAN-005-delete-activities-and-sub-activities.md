# PLAN-005: Delete activities and sub-activities

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-002
- **Cites:** README "Delete", "Interfaces" (both DELETE); db.md "activity_dependencies" (why RESTRICT); DEC-042, DEC-045
- **Figma:** none (API; the confirmation is PLAN-013)

## What to build

A user with `planning.manage` deletes a sub-activity that is not Approved, or an activity none of whose sub-activities is Approved. A deleted sub-activity takes its locations, its dependencies on both sides and its approval history with it; a deleted activity takes all its sub-activities. Codes are never given again.

## Acceptance criteria

- [ ] DELETE sub-activity answers 200 `null`; its locations, history and dependencies (as predecessor and as successor) are gone; siblings keep their order
- [ ] DELETE activity answers 200 `{ removedSubActivities }`
- [ ] Errors: 409 `approvedCannotBeDeleted` for an Approved sub-activity; 409 `activityHasApproved` for an activity with an Approved one (Approved rows made by a test fixture until PLAN-008)
- [ ] The next new item gets a new code, not a deleted one
- [ ] Errors: unknown ids 404; Permissions: Member 403
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- The confirmation dialog (PLAN-013).

## Verification


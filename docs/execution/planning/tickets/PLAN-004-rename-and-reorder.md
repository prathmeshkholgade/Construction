# PLAN-004: Rename and reorder activities and sub-activities

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-002
- **Cites:** README "Names and order", "Interfaces" (PUT `/activities/:activityId`, both PATCH `…/position`); db.md "Main queries" (reorder); DEC-036; A2
- **Figma:** none (API; the panel is PLAN-013)

## What to build

A user with `planning.manage` renames an activity, moves an activity to another place in the plan, and moves a sub-activity to another place inside its own activity. Moves answer the new order, so a screen that was out of date shows the real order. Renaming a sub-activity is part of the Sub Activity form (PLAN-006).

## Acceptance criteria

- [ ] PUT rename answers 200 Activity; codes do not change
- [ ] PATCH activity position answers `{ activityIds }`; PATCH sub-activity position answers `{ activityId, subActivityIds }`; the same place again is a 200 without change
- [ ] Positions are rewritten for the sibling group in one statement under the plan lock; outline numbers follow the new order on the next load
- [ ] Validation: `activityName.*`; `position.invalid`; a place past the last is 422 `positionOutOfRange` on `position`
- [ ] Errors: unknown activity or sub-activity 404; Permissions: Member 403
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Moving a sub-activity to another activity (A2).

## Verification


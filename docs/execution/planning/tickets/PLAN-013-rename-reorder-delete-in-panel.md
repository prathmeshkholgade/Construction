# PLAN-013: Rename, reorder and delete in the activities panel

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-004, PLAN-005, PLAN-011
- **Cites:** figma.md (screens without a frame: menus, Rename, Delete); README "Names and order", "Delete"; A2
- **Figma:** none for the menus and dialogs (built from the frames' tokens); drag handles in 2019:38550

## What to build

From the ⋮ menus a planner renames an activity, moves activities and sub-activities up and down or by dragging, and deletes them after a confirmation that says what goes with them. Delete is not offered for an Approved sub-activity or for an activity that has one.

## Acceptance criteria

- [ ] Activity menu: Rename, Add Sub-Activity, Move up, Move down, Delete; sub-activity menu: Edit, Assign location, Review, Move up, Move down, Delete (items without their ticket yet stay hidden)
- [ ] Drag and Move up/down send the new place; the panel shows the order the API answers
- [ ] Rename dialog validates with `activityName.*`, same text as the API
- [ ] Delete confirmations: "Delete '<name>'?" and "Its N sub-activities are deleted too."; a 409 shows in the alert
- [ ] Keyboard: menus and Move up/down work without a mouse
- [ ] Hidden without `planning.manage`
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Moving a sub-activity to another activity (A2).

## Verification


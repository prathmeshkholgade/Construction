# PROJ-017: Manage milestones on the project page

- **Status:** blocked
- **Module:** project
- **Blocked by:** PROJ-009, PROJ-011
- **Cites:** figma.md "Add Milestone", design answers 4 to 7; README "Milestones"
- **Figma:** Add Milestone 2019:35491

## What to build

A user with `milestones.manage` adds and edits milestones in a dialog and deletes one after confirming. The table shows the countdown to each planned date and marks critical path gates.

## Acceptance criteria

The Add Milestone dialog matches its Figma frame and starts empty at Upcoming; Edit shows the gate code under the title
The actual date is asked for only when the status is Completed
Delete asks "Delete <name> (GATE-01)?"
Countdown shows "in N days", "today" or "N days ago" (danger color), none for Completed; the diamond only on critical path gates
Every validation message is the shared one, on screen under its field
- [ ] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Nothing beyond the other tickets of this module

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

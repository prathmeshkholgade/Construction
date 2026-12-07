# PLAN-011: Show the planning page: empty state, panel and table

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-001, PLAN-010
- **Cites:** figma.md (pages with a frame, states without a frame, design questions 2 to 7); README "The plan", "Execution status and progress"
- **Figma:** 2019:38448, 2019:38550, 2019:38809, 2019:39008, 2019:39369, 2019:39733

## What to build

A user opens Planning & Scheduling for a project. Without activities they see the empty state; otherwise the activities panel (search, expand, paging in the browser) and, for the selected activity, the table of its sub-activities with location, planned start and finish, progress 0%, approval status and actions, plus the Assigned To column. Buttons for actions the user may not do are hidden; the dialogs behind them come with later tickets.

## Acceptance criteria

- [ ] Empty state matches 2019:38448; "Create Activity" and "Import Schedule" only with `planning.manage`
- [ ] The panel shows the real activity count (design question 3), searches names, and shows "No activities match '<text>'." with "Clear search"
- [ ] An activity without sub-activities shows "This activity has no sub-activities yet." (question 4)
- [ ] The table shows Not planned as "—", dates as `DD Mon YYYY`, locations as the first path plus "+N" (question 6), Assigned To, progress 0% and "Not Started" read-only; the name column stays fixed when the table scrolls (question 7)
- [ ] Pending rows show ✓ ✕ only with `planning.approve` and not to the last editor; Approved and Rejected rows show ✎ 👁 ⋮; a Member sees only 👁
- [ ] Loading spinner, "Load failed" with "Try again", and the not-found page for a 404
- [ ] Screenshots match each frame at 1440 px; works at 1366x768 and 375x812 (panel above the table)
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- The dialogs (PLAN-012 to PLAN-017), the drawer (PLAN-016), the Gantt (PLAN-022).

## Verification


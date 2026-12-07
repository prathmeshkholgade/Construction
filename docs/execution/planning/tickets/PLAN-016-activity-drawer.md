# PLAN-016: Show the activity details drawer

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-011, PLAN-015
- **Cites:** figma.md (Drawer, no locations / with locations); README "Codes and numbers"; DEC-045
- **Figma:** 2019:41360, 2019:41438

## What to build

Clicking an activity or sub-activity in the panel (and later a Gantt bar) opens a drawer with its code and outline number, name, dates and assigned locations, with "Assign" for planners.

## Acceptance criteria

- [ ] Header "ACT-003 · 1.3" (code and outline number, not WBS); an activity shows its computed dates and cost
- [ ] Locations listed with their path, the real count, or the empty state "No Assigned Locations"; "One sub-activity covers all N locations."
- [ ] "Assign" opens PLAN-015's dialog, only with `planning.manage`
- [ ] Dates outside the project's dates show the warning
- [ ] Escape and the close button close it; focus returns to the row
- [ ] Screenshots match; works at 1366x768 and 375x812
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Conflict lines in the drawer (PLAN-020).

## Verification


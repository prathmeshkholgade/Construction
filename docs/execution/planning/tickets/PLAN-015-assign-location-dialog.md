# PLAN-015: Assign locations in the Assign Project Location dialog

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-007, PLAN-011
- **Cites:** figma.md (Assign Project Location, design question 11); README "Locations"
- **Figma:** 2019:41179 (same as 2019:41538)

## What to build

From "Assign" a planner sees the project's published structure as a tree with checkboxes, searches it, ticks items at any level (a ticked parent covers its children), sees the selected items as chips and saves up to 20. Before the structure is published, "Assign" explains why it is not available.

## Acceptance criteria

- [ ] Matches 2019:41179 with the figma.md changes (item type and "Whole item" chips; "2 of 5 items selected"; "One sub-activity, linked to every selected location.")
- [ ] Select All, Clear Selection, Expand All, search; a partly ticked parent shows "–"; "Entire project" ticks all level 1 items
- [ ] More than 20 shows `structureItemIds.max`; the API's `notInStructure` and `structureNotPublished` show in the alert
- [ ] Without a published structure: "Publish the project structure to assign locations."
- [ ] The table's Location cell shows the saved locations after a success
- [ ] Hidden without `planning.manage`
- [ ] Screenshots match; works at 1366x768 and 375x812
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- The drawer's "Assign" button (PLAN-016 reuses this dialog).

## Verification


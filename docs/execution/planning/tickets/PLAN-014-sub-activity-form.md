# PLAN-014: Plan a sub-activity in the Sub Activity form

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-006, PLAN-011
- **Cites:** figma.md (Sub Activity form, design questions 2, 8, 9); README "Working days and dates", "Responsible organization and assigned person", "Estimated cost", "Approval"; README "Interfaces" ("Where the form's lists come from", "Rules shared by the API and the forms")
- **Figma:** 2019:40795 (with the hidden Assignment section shown)

## What to build

From ✎ or Edit a planner opens the Sub Activity form, titled with the sub-activity's name, and sets its name, planned start and finish (with the working-days chip), responsible organization and assigned person from the project's active partners and their members, and an optional estimated cost. Status "Not Started" and progress 0% are read-only. Saving an Approved sub-activity first asks for confirmation, because it goes back for approval.

## Acceptance criteria

- [ ] Matches 2019:40795 plus the Name field, the Assignment section and Estimated cost; dates shown `DD Mon YYYY`
- [ ] The chip counts working days Monday to Saturday (`countWorkingDays`); dates outside the project's dates show the warning
- [ ] Organizations from the project's active partners; people from the chosen partner's active members; changing the organization clears a person not of it; an inactive linked one shows "Inactive"
- [ ] Validation: every `updateSubActivitySchema` message under its field with the API's text, including the Sunday, missing date and finish-before-start cases; API `notActive` errors under their fields
- [ ] An Approved sub-activity: "This sub-activity is approved. Saving the change sends it back for approval." before saving
- [ ] Submit disabled while saving; the row shows the new status after a success
- [ ] Screenshots match; works at 1366x768 and 375x812
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Predecessors (PLAN-020); the field is not shown in build stage 1.

## Verification


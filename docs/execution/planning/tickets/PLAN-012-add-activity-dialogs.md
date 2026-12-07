# PLAN-012: Add activities and sub-activities in the dialogs

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-002, PLAN-003, PLAN-011
- **Cites:** figma.md (Add Activity, Add Sub-Activity); README "Names and order"; README "Interfaces" (POST `/activities`, `…/sub-activities`)
- **Figma:** 2019:40487, 2019:40583, 2019:41089

## What to build

From "Create Activity" a planner fills one or more activity blocks, each with optional sub-activity rows, reorders and removes blocks, and adds them all with one click. From an activity's "Add Sub-Activity" they add one or more sub-activity names under it. The new items appear at the end with their codes.

## Acceptance criteria

- [ ] Add Activity matches 2019:40487 and 2019:40583 (subtitle as in figma.md); blocks can be added, reordered with ⋮⋮ and removed (not the only one)
- [ ] Add Sub-Activity matches 2019:41089 with the activity name read-only and rows numbered after the existing ones
- [ ] Validation: an empty or too long name shows the shared message under its row, the same text as the API (parity rows in TEST-CASES)
- [ ] A 409 (`tooManyActivities`, `tooManySubActivities`) shows in the dialog's alert; at 200 activities or 2,000 sub-activities the add buttons are disabled with the reason
- [ ] Submit disabled while saving; the panel shows the new items after a success
- [ ] Hidden without `planning.manage`
- [ ] Screenshots match; works at 1366x768 and 375x812
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Rename, reorder and delete (PLAN-013).

## Verification


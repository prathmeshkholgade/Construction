# PSTR-012: Add, change and remove specifications

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-004, PSTR-010
- **Cites:** figma.md "Add Specification"; design answer 7
- **Figma:** 2019:37635, 2019:37685

## What to build

"Add specification" opens the item's specifications as rows; the user adds, changes and removes rows and saves the whole list at once.

## Acceptance criteria

- [x] Rows numbered 1, 2, 3; "1 row" / "2 rows"; title "Add Specification" or "Specifications"
- [x] Validation: each row shows its shared message, including a duplicate name on the later row
- [x] Chips in the tree update after saving
- [x] Matches the Figma frames at 1366x768 and 375x812
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Nothing beyond the other tickets

## Verification

- `components/project-structure/SpecificationDialog.jsx` on the shared `Dialog` with `SpecificationRows`; opened by ⋯ > Add specification on both pages through `useStructureActions`. Opens with the item's saved list; Save (disabled until a change) sends the whole list with `saveSpecifications`; the tree's chips come from the answer.
- Row errors from the form and the API go under their fields (`specifications.<n>.name` / `.value`); others in the dialog's alert.
- Screenshot check against 2019:37685 (2026-12-07): 363 px high against 366; the 3 px are the shared `Dialog`'s description line height (16 px, Figma 22 px here and 18 px in Add Level), not changed here. The body uses Figma's 8 px above and below the rows. Figma's "Add" button reads "Save" (figma.md).

Test cases: PSTR-TC-169 to PSTR-TC-173.

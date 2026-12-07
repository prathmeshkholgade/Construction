# PSTR-011: Add and edit items in the dialogs

- **Status:** done (2026-12-07); Figma screenshots checked after merging `testing` (2026-12-07, PSTR-TC-206)
- **Module:** project-structure
- **Blocked by:** PSTR-002, PSTR-003, PSTR-010
- **Cites:** figma.md "Add Level", "Edit Level"; design answers 1, 2
- **Figma:** 2019:36559, 2019:37570, 2019:36626, 2019:37751, 2019:37505

## What to build

"Add Level" opens a dialog with item type, name, code and optional specification rows; "Edit" opens it filled in. The new item appears last under its parent; an edit updates the row.

## Acceptance criteria

- [x] Validation: each field shows the shared message under it, the same as the API (parity test for `code.taken`)
- [x] "+ Add Level" and "Save Changes" disabled until the form can be sent; spinner while saving
- [x] 409 answers show their message in an alert at the top
- [x] Matches the Figma frames at 1366x768 and 375x812: checked at 1440 and 375 (the dialog is 460 px at any width from 492 px up, so 1366 shows the same dialog); differences in figma.md (PSTR-TC-206)
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- The specification dialog (PSTR-012)

## Verification

- `components/project-structure/ItemDialog.jsx` on the shared `Dialog`: Item type (full width), Name and Code (two columns from 640 px), each with its "0 / 60" counter as the field's `aside`; on Add the `SpecificationRows`. Title "Add Level" for level 1, "Add Level 2" / "Add Level 3" below; "Edit Level" with "Update the details of this item." The confirm button stays disabled until the three fields have text, and on Edit until something changed (design answer 2).
- `useStructureActions` opens the dialogs from the tree's buttons and ⋯ menus on both pages; `useStructure.open` opens the parent so the new item shows.
- API field errors go under their fields with `applyServerErrors`; other errors (409 `tooDeep`, `tooManyItems`) in the dialog's alert.
- Form look: `onboarding` for now; switch to the project module's `dialog` look and take the screenshots when `feature/project` reaches `testing` (STATUS).

Test cases: PSTR-TC-162 to PSTR-TC-168.

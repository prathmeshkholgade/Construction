# PSTR-011: Add and edit items in the dialogs

- **Status:** blocked
- **Module:** project-structure
- **Blocked by:** PSTR-002, PSTR-003, PSTR-010
- **Cites:** figma.md "Add Level", "Edit Level"; design answers 1, 2
- **Figma:** 2019:36559, 2019:37570, 2019:36626, 2019:37751, 2019:37505

## What to build

"Add Level" opens a dialog with item type, name, code and optional specification rows; "Edit" opens it filled in. The new item appears last under its parent; an edit updates the row.

## Acceptance criteria

- [ ] Validation: each field shows the shared message under it, the same as the API (parity test for `code.taken`)
- [ ] "+ Add Level" and "Save Changes" disabled until the form can be sent; spinner while saving
- [ ] 409 answers show their message in an alert at the top
- [ ] Matches the Figma frames at 1366x768 and 375x812
- [ ] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- The specification dialog (PSTR-012)

## Verification

<Filled when done.>

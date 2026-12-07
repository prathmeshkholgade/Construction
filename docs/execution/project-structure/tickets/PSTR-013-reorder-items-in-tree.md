# PSTR-013: Reorder items by drag and by Move up and Move down

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-005, PSTR-010
- **Cites:** README "Reorder"; figma.md "States"
- **Figma:** tree rows (drag handle) and the ⋯ menus

## What to build

An item can be dragged among its siblings, or moved with "Move up" and "Move down" in its ⋯ menu; the row stays in its new place while saving and goes back with an alert if it fails.

## Acceptance criteria

- [x] Drag only among siblings; Move up and Move down work with the keyboard
- [x] On failure the order returns to the API's order and an alert says why
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Nothing beyond the other tickets

## Verification

- `useStructureActions` gives both pages `onMove` (drag, from `StructureTree`) and handles Move up / Move down from the ⋯ menu with the item's place among its siblings. The `moveItem` thunk (PSTR-009) moves the row at once and puts the siblings back in the order before the move if saving fails.
- `moveAlert`: "The item could not be moved." with the API's message, above the tree, until the next move, Dismiss or leaving the page.
- Drag is on for managers on both pages, never while searching or across parents; checked in Chromium (PSTR-TC-178).

Test cases: PSTR-TC-174 to PSTR-TC-178.

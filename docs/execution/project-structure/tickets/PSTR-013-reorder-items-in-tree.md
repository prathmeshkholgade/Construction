# PSTR-013: Reorder items by drag and by Move up and Move down

- **Status:** blocked
- **Module:** project-structure
- **Blocked by:** PSTR-005, PSTR-010
- **Cites:** README "Reorder"; figma.md "States"
- **Figma:** tree rows (drag handle) and the ⋯ menus

## What to build

An item can be dragged among its siblings, or moved with "Move up" and "Move down" in its ⋯ menu; the row stays in its new place while saving and goes back with an alert if it fails.

## Acceptance criteria

- [ ] Drag only among siblings; Move up and Move down work with the keyboard
- [ ] On failure the order returns to the API's order and an alert says why
- [ ] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Nothing beyond the other tickets

## Verification

<Filled when done.>

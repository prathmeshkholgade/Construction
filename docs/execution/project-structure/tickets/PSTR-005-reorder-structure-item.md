# PSTR-005: Move an item among its siblings

- **Status:** ready-for-agent
- **Module:** project-structure
- **Blocked by:** PSTR-002
- **Cites:** README "Reorder"; db.md rule 2
- **Figma:** none (API; drag and the menu are PSTR-013)

## What to build

A user with `project_structure.manage` moves an item to another place among its siblings, for drag, "Move up" and "Move down". The answer gives the siblings' new order.

## Acceptance criteria

- [ ] 200 with `{ parentId, itemIds }` in the new order; positions rewritten in one statement; WBS IDs unchanged
- [ ] Moving to the place it already has is a 200 without change
- [ ] Validation: `position` invalid returns `position.invalid`; a position past the last sibling returns 422 on `position` with `positionOutOfRange`
- [ ] Errors: unknown item 404; Permissions: Member 403
- [ ] Works for level 1 siblings (no parent) and deeper levels
- [ ] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Moving to another parent

## Verification

<Filled when done.>

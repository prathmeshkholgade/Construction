# PSTR-005: Move an item among its siblings

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-002
- **Cites:** README "Reorder"; db.md rule 2
- **Figma:** none (API; drag and the menu are PSTR-013)

## What to build

A user with `project_structure.manage` moves an item to another place among its siblings, for drag, "Move up" and "Move down". The answer gives the siblings' new order.

## Acceptance criteria

- [x] 200 with `{ parentId, itemIds }` in the new order; positions rewritten in one statement; WBS IDs unchanged
- [x] Moving to the place it already has is a 200 without change
- [x] Validation: `position` invalid returns `position.invalid`; a position past the last sibling returns 422 on `position` with `positionOutOfRange`
- [x] Errors: unknown item 404; Permissions: Member 403
- [x] Works for level 1 siblings (no parent) and deeper levels
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Moving to another parent

## Verification

`backend/src/modules/project-structure/__tests__/moveItem.routes.test.js`: 7 tests pass. Positions rewritten 1..n in one UPDATE ... CASE under the structure lock.

Test cases: PSTR-TC-113 to PSTR-TC-119.

# PSTR-006: Delete an item and everything below it

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-002
- **Cites:** README "Delete"; db.md rule 4; DEC-034, DEC-036
- **Figma:** none (API; the confirmation is PSTR-014)

## What to build

A user with `project_structure.manage` deletes an item; the item, every item below it and their specifications are removed in one transaction. The answer counts what was removed per level and item type.

## Acceptance criteria

- [x] 200 with `{ total, byLevel: [{ level, itemType, count }] }`
- [x] A 3-level branch is removed deepest first; specifications go with their items; siblings keep their order
- [x] Deleted sequence numbers are not given again to the next new item
- [x] Errors: unknown item 404; Permissions: Member 403
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Refusing a delete because of links from later modules (none exist yet)

## Verification

`backend/src/modules/project-structure/__tests__/deleteItem.routes.test.js`: 7 tests pass. One DELETE with ORDER BY level DESC (db.md rule 4). The removed counts are sorted by level, then item type A to Z (added to the README contract).

Test cases: PSTR-TC-091 to PSTR-TC-097.

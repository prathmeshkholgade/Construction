# PSTR-004: Save an item's specifications as one list

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-002
- **Cites:** README "Specifications"; db.md "Specifications"; DEC-038
- **Figma:** none (API; the dialog is PSTR-012)

## What to build

A user with `project_structure.manage` saves the whole list of an item's specifications at once: added, changed, reordered and removed rows together. An empty list removes them all.

## Acceptance criteria

- [x] 200 with the Item and its list in the order sent; the old rows are replaced
- [x] Validation: more than 20 rows, empty or too long name or value, and a duplicate name (ignoring case and accents) return their shared messages on the right row
- [x] Errors: a duplicate that reaches the database returns 422 on `specifications.<n>.name` with `specificationName.taken`
- [x] Errors: unknown item 404; Permissions: Member 403
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Specifications sent with a new item (PSTR-002)

## Verification

`backend/src/modules/project-structure/__tests__/specifications.routes.test.js`: 8 tests pass. Delete then insert under the structure lock; a UNIQUE key hit becomes a field error on the repeating row.

Test cases: PSTR-TC-105 to PSTR-TC-112.

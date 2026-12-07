# PSTR-003: Edit an item's type, name and code

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-002
- **Cites:** README "Structure items"; db.md "Edit and publish"
- **Figma:** none (API; the dialog is PSTR-011)

## What to build

A user with `project_structure.manage` changes an item's item type, name and code. Its WBS ID, level, place and children do not change.

## Acceptance criteria

- [x] 200 with the updated Item; `wbsId` and `sequenceNumber` unchanged
- [x] Validation: each field of `updateStructureItemSchema` returns its shared message; an unknown field such as `parentId` is refused
- [x] Errors: a code a sibling already uses returns 422 on `code` with `code.taken`; keeping its own code (also in other case) is accepted
- [x] Errors: an item of another structure or an unknown id returns 404
- [x] Permissions: a Member gets 403
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Moving to another parent (not offered)

## Verification

`backend/src/modules/project-structure/__tests__/updateItem.routes.test.js`: 9 tests pass.

Test cases: PSTR-TC-098 to PSTR-TC-104.

# PSTR-002: Add one item to the structure

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-001
- **Cites:** README "Structure items", "WBS ID"; db.md "Add one item"; DEC-031, DEC-032
- **Figma:** none (API; the dialog is PSTR-011)

## What to build

A user with `project_structure.manage` adds an item under the project root or under an item of level 1 or 2, with item type, name, code and optional specifications. The first item creates the structure as a draft. The item gets the next sequence number (never reused) and goes last among its siblings. This ticket adds the structure lock and the counters every later write uses.

## Acceptance criteria

- [x] 201 with the new Item; level and WBS ID come from the parent; the first item creates the draft structure
- [x] Sequence numbers continue after a delete of the last sibling (counter kept), shown as 01..99 then 100
- [x] Validation: every field of `createStructureItemSchema` returns its shared message (itemType, name, code, parentId, specifications)
- [x] Errors: a parent of level 3 returns 409 `CONFLICT` with `tooDeep`; the 2,001st item returns 409 with `tooManyItems`; an unknown or other-structure `parentId` returns 404
- [x] Errors: a code a sibling already uses (ignoring case and accents) returns 422 on `code` with `code.taken`; the same code under another parent is accepted
- [x] Permissions: a Member gets 403; another organization's project gets 404
- [x] Two requests adding the first item at once both succeed (retry on the structure's unique key)
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Generate (PSTR-007)

## Verification

`backend/src/modules/project-structure/__tests__/createItem.routes.test.js`: 18 tests pass. Adds the structure lock (`withStructureLock`), the counters and the mapping of the unique keys to field errors, used by the later tickets.

Test cases: PSTR-TC-063 to PSTR-TC-077.

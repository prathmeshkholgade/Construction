# PSTR-008: Publish the structure

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-002
- **Cites:** README "The structure"; db.md "Edit and publish"; DEC-035
- **Figma:** none (API; the confirmation is PSTR-016)

## What to build

A user with `project_structure.manage` publishes the draft structure; who and when are recorded and everyone with `projects.view` can see it. Publishing again changes nothing.

## Acceptance criteria

- [x] 200 with the Structure, `status` published and `publishedAt` set; a Member now sees the items
- [x] Already published: 200 with the current structure, `publishedAt` unchanged
- [x] Errors: no items (or no structure) returns 409 `CONFLICT` with `publishEmpty`
- [x] Permissions: Member 403; another organization's project 404
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Unpublishing (out of scope)

## Verification

`backend/src/modules/project-structure/__tests__/publish.routes.test.js`: 5 tests pass.

Test cases: PSTR-TC-120 to PSTR-TC-124.

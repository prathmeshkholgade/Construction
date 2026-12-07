# PSTR-001: Load a project's structure

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** None (can start immediately)
- **Cites:** README "Interfaces", "WBS ID"; db.md rule 3; DEC-012
- **Figma:** none (API)

## What to build

Anyone in the organization with `projects.view` can load a project's structure in one request: the project's name and code, the structure's WBS ID and status, the counts, and every item with its WBS ID and specifications, in tree order. A draft shows its items only to users who can manage the structure. This ticket also creates the module's router, mounted at `/api/projects/:projectId/structure` above the `/projects` line, and the test helpers later tickets reuse.

## Acceptance criteria

- [x] GET returns the Structure object of the contract; items come parents first, siblings in order, with `wbsId` such as `WBS-PRJ-001.01.03`
- [x] A project without a structure yet returns a draft with no items, `levelCount` 0
- [x] A draft with items returns `items: []` to a Member and the full list to a Project Manager
- [x] Permissions: a user without `projects.view` gets 403; a project of another organization or an unknown id gets 404
- [x] Validation: a non-numeric `projectId` gets 422 with `commonMessages.id.invalid`
- [x] Whole tree in two queries (items, specifications), checked by a test with 3 levels
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Every write (PSTR-002 onward)

## Verification

`backend/src/modules/project-structure/__tests__/getStructure.routes.test.js`: 8 tests pass. Router mounted at `/api/projects/:projectId/structure` above `/projects` in `backend/src/routes/index.js`. Committed test fixtures in `backend/src/test/projectStructure.js`.

Test cases: PSTR-TC-055 to PSTR-TC-062.

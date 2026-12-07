# PROJ-003: List a project's partners and show one

- **Status:** done (2026-12-05)
- **Module:** project
- **Blocked by:** PROJ-001
- **Cites:** README "Partners", "Interfaces" (Partner row, Partner detail); db.md "Queries"
- **Figma:** none (API only)

## What to build

Anyone who can view the project gets its partners in the order they were added, each with its code, type, role here, status here, primary contact and active headcount. Opening one partner of the project returns its details, its primary contact with the project role here, and every member on this project.

## Acceptance criteria

- [x] GET `/projects/:projectId/partners` returns Partner rows in the order added; `meta` has `total` and `activeCount`
- [x] `activeMemberCount` counts active assigned people only, from one grouped query (no query per row)
- [x] GET `/projects/:projectId/partners/:partnerId` returns the Partner detail; members are the primary contact first, then by full name
- [x] A partner of the organization that is not on this project is a 404
- [x] Permissions: anyone with `projects.view` may read; a user without it gets 403 `FORBIDDEN`
- [x] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [x] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Adding, editing and status changes (PROJ-004 to PROJ-008)

## Verification

Built on 2026-12-05. Tests: PROJ-TC-061 to PROJ-TC-069.

Tests: `backend/src/modules/project/__tests__/partners.routes.test.js` (9 tests, pass). `npm run check` passes.

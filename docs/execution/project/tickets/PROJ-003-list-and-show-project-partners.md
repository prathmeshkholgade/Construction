# PROJ-003: List a project's partners and show one

- **Status:** ready-for-agent
- **Module:** project
- **Blocked by:** PROJ-001
- **Cites:** README "Partners", "Interfaces" (Partner row, Partner detail); db.md "Queries"
- **Figma:** none (API only)

## What to build

Anyone who can view the project gets its partners in the order they were added, each with its code, type, role here, status here, primary contact and active headcount. Opening one partner of the project returns its details, its primary contact with the project role here, and every member on this project.

## Acceptance criteria

GET `/projects/:projectId/partners` returns Partner rows in the order added; `meta` has `total` and `activeCount`
`activeMemberCount` counts active assigned people only, from one grouped query (no query per row)
GET `/projects/:projectId/partners/:partnerId` returns the Partner detail; members are the primary contact first, then by full name
A partner of the organization that is not on this project is a 404
- [ ] Permissions: anyone with `projects.view` may read; a user without it gets 403 `FORBIDDEN`
- [ ] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [ ] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Adding, editing and status changes (PROJ-004 to PROJ-008)

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

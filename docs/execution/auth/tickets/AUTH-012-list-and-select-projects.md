# AUTH-012: List and select projects

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-003, AUTH-008
- **Cites:** module spec "Projects", module spec "Endpoints", figma.md answer 3
- **Figma:** Select project 2027:79712 and 2019:121236 (one page)

## What to build

After login the user sees the projects of their organization, newest first, with the number of active ones, and opens one. With no projects yet, the page invites them to create the first.

## Acceptance criteria

- [ ] Only projects of the active organization are listed, newest first, 20 per page
- [ ] Codes are PRJ-001, PRJ-999 and PRJ-1000; the value is exact, and dates do not shift with the time zone
- [ ] "N Active Projects" counts every project that is not Completed or Cancelled, on all pages together
- [ ] Each card has the fields and badge of Figma; the "⋮" button is hidden
- [ ] Opening a card goes to the dashboard address of that project
- [ ] Permissions: all four roles can list; "Create Project" is shown only with projects.create; a user of another organization never sees these projects
- [ ] Validation: a page or page size that is not allowed (API only) show the same shared message in the schema, the API response and on screen
- [ ] Empty, loading, "Could not load" with "Try again", and paging
- [ ] E2E: log in, see the projects of the own organization only, and open one
- [ ] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- Search, filters, editing and deleting projects
- The dashboard itself (AUTH-014)

## Verification

Filled when done.

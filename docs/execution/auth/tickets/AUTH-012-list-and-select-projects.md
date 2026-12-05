# AUTH-012: List and select projects

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-003, AUTH-008
- **Cites:** module spec "Projects", module spec "Endpoints", figma.md answer 3
- **Figma:** Select project 2027:79712 and 2019:121236 (one page)

## What to build

After login the user sees the projects of their organization, newest first, with the number of active ones, and opens one. With no projects yet, the page invites them to create the first.

## Acceptance criteria

- [x] Only projects of the active organization are listed, newest first, 20 per page
- [x] Codes are PRJ-001, PRJ-999 and PRJ-1000; the value is exact, and dates do not shift with the time zone
- [x] "N Active Projects" counts every project that is not Completed or Cancelled, on all pages together
- [x] Each card has the fields and badge of Figma; the "⋮" button is hidden
- [x] Opening a card goes to the dashboard address of that project
- [x] Permissions: all four roles can list; "Create Project" is shown only with projects.create; a user of another organization never sees these projects
- [x] Validation: a page or page size that is not allowed (API only) show the same shared message in the schema, the API response and on screen
- [x] Empty, loading, "Could not load" with "Try again", and paging
- [x] E2E: log in, see the projects of the own organization only, and open one
- [x] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- Search, filters, editing and deleting projects
- The dashboard itself (AUTH-014)

## Verification

Built on 2026-12-05, alone in the module folder. Tests: AUTH-TC-179 to 195.

- API: GET `/projects` (`authenticate`, `authorize('projects.view')`, `validate({ query: listProjectsQuerySchema })`) in `project.routes.js`, mounted at `/projects`. Service `project.service.js` (`presentProject`, `listProjects`), repository `project.repository.js`. The organization comes from `req.auth.organizationId` only.
- Newest first is `ORDER BY code_number DESC` on the unique index; `activeCount` is a second count of the statuses outside `CLOSED_PROJECT_STATUSES`, so it covers all pages. Codes come from `formatProjectCode` (`utils/publicIds.js`): at least three digits.
- `value` is the DECIMAL text of MySQL and the dates are DATEONLY text, so neither changes on the way.
- Frontend: `pages/auth/SelectProject/` (page and `ProjectCard`) at `/projects`, through the `listProjects` thunk. The page number is in the address (`?page=2`) and sent to the API as it is, so a value that is not allowed shows the API's shared message; "Try again" then opens page 1. Loading, empty ("No projects yet", with "Create Project" only with the permission), "Could not load" with "Try again", and Previous/Next.
- "Open Project" goes to `/projects/:id/dashboard`, a placeholder until AUTH-014. Three icons were downloaded from the frame (`plus`, `location-small`, `arrow-right-small`); the "⋮" icon was not, because the button is hidden (answer 3).
- `Button` has a new `compact` size (36 px high) for "Create Project".
- Frontend tests: the shared MSW server answers GET `/projects` with an empty list by default, because many tests end on this page.

Differences from Figma (recorded in `figma.md`): no "⋮"; colours for On Hold, Completed and Cancelled, which Figma does not show; the singular "1 Active Project"; the empty state and paging, which have no frame.

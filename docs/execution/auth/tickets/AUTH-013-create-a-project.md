# AUTH-013: Create a project

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-012
- **Cites:** module spec "Projects", db.md "How the rules work" 3, DEC-010, figma.md answer 5
- **Figma:** Create project 2019:121120

## What to build

A user with permission creates a project. It gets the next code of the organization and appears first in the list.

## Acceptance criteria

- [x] The project is saved with the next code, status Planning, 0% and INR
- [x] Ten projects created at the same moment in one organization get ten different codes without a gap; another organization starts at PRJ-001
- [x] The creator and the organization come from the logged-in user; both are refused in the request
- [x] Permissions: Super Administrator, Administrator and Project Manager can create; a Member gets 403 FORBIDDEN, and opening the form by its address shows the same message
- [x] The highest value, two decimals and the same start and completion day are accepted
- [x] Validation: every rule of every field, including completion before start shows the same shared message in the schema, the API response and on screen
- [x] The description counter shows "0 / 500 characters"; "Back" goes to the list
- [x] A double click creates one project
- [x] E2E: create the first project from the empty list
- [x] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- Editing, deleting and project teams
- Other currencies

## Verification

Built on 2026-12-05, alone in the module folder. Tests: AUTH-TC-196 to 212.

- API: POST `/projects` (`authenticate`, `authorize('projects.create')`, `validate({ body: createProjectSchema })`) in `project.routes.js`. The shared schema refuses `organizationId`, `createdByUserId`, `codeNumber`, `status` and `currency` as unknown fields; the service takes the organization and the creator from the token (DEC-010).
- Next code (db.md, "Project code"): in one READ COMMITTED transaction the organization row is locked, the highest `code_number` is read and the project is inserted with the next one. A duplicate code repeats the transaction (`inTransaction` with `retryDuplicates`). Ten requests at once gave PRJ-001 to PRJ-010 in three runs in a row.
- Status Planning, 0% and INR come from the table defaults; the row is read back, so the answer has the stored value and dates. An empty description is stored as null.
- Frontend: `pages/auth/CreateProject/` at `/projects/new`, with the "project" form look and the date, money and text area fields of AUTH-001. All icons already existed. The look now names its chevron (`chevron-down-large`, as in the frame); other looks keep theirs.
- Saving opens the dashboard of the new project (module spec, journey 1); the list then shows it first. "Back" goes to the list (answer 5). "Create" is disabled while sending, so a double click sends one request.
- A user without `projects.create` who opens the address sees the shared `FORBIDDEN` message and "Back" instead of the form; the API refuses them too.

Differences from Figma (recorded in `figma.md`): the counter counts the real text; the type has a "Select a type" placeholder; the description can be made taller.

# AUTH-013: Create a project

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-012
- **Cites:** module spec "Projects", db.md "How the rules work" 3, DEC-010, figma.md answer 5
- **Figma:** Create project 2019:121120

## What to build

A user with permission creates a project. It gets the next code of the organization and appears first in the list.

## Acceptance criteria

- [ ] The project is saved with the next code, status Planning, 0% and INR
- [ ] Ten projects created at the same moment in one organization get ten different codes without a gap; another organization starts at PRJ-001
- [ ] The creator and the organization come from the logged-in user; both are refused in the request
- [ ] Permissions: Super Administrator, Administrator and Project Manager can create; a Member gets 403 FORBIDDEN, and opening the form by its address shows the same message
- [ ] The highest value, two decimals and the same start and completion day are accepted
- [ ] Validation: every rule of every field, including completion before start shows the same shared message in the schema, the API response and on screen
- [ ] The description counter shows "0 / 500 characters"; "Back" goes to the list
- [ ] A double click creates one project
- [ ] E2E: create the first project from the empty list
- [ ] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- Editing, deleting and project teams
- Other currencies

## Verification

Filled when done.

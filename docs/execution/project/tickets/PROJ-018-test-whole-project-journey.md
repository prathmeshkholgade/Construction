# PROJ-018: Test the whole project journey in a browser

- **Status:** blocked
- **Module:** project
- **Blocked by:** PROJ-011 to PROJ-017
- **Cites:** README "Acceptance criteria"; .claude/rules/validation.md "Parity checks"
- **Figma:** all frames of figma.md

## What to build

A Playwright journey proves the module end to end: open a project, edit it, add a new organization, choose an existing one, add and edit a member, deactivate the organization, and add, edit and delete a milestone. Each form also shows one shared validation message on screen.

## Acceptance criteria

The journey passes against the running app and the seeded test database, with 1 worker
Each form submits invalid input and shows the shared message on screen (parity)
A Member sees the project but none of the change buttons
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Nothing beyond the other tickets of this module

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

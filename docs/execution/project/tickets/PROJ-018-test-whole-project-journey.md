# PROJ-018: Test the whole project journey in a browser

- **Status:** done (2026-12-07)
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
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Nothing beyond the other tickets of this module

## Verification

Built on 2026-12-07. Tests: PROJ-TC-267 to PROJ-TC-269.

Playwright journey `e2e/tests/project/journey.spec.js`, 2 tests, 1 worker, against the running app and the seeded test database. Uses `addOwner`, `addFigmaOrganization` and `openRowMenu` from `e2e/fixtures/project.js`.

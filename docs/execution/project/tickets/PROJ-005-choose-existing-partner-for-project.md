# PROJ-005: Choose an existing partner for a project

- **Status:** done (2026-12-05)
- **Module:** project
- **Blocked by:** PROJ-003
- **Cites:** README "Partners", "Interfaces" (available list, stage 4 change 3); db.md rule 4
- **Figma:** none (API only)

## What to build

A user with `partners.manage` searches the organization's partners that are not on this project and adds one with a partner role. Its current primary contact is assigned too, with an optional project role. The list returns at most 50 matches and says how many there are in total.

## Acceptance criteria

- [x] GET `/projects/:projectId/partners/available?search=` returns at most 50 partners not on this project whose name contains the search, by name then code; `meta.total` counts every match
- [x] `%` and `_` in the search are taken literally
- [x] POST `/projects/:projectId/partners` adds the partner as active with its role and assigns its primary contact; 201 with the Partner detail
- [x] A partner of another organization, or one that does not exist, is a 422 on `partnerId` with `partnerMessages.partnerId.invalid`
- [x] A partner already on this project (also when two requests race) is a 422 on `partnerId` with `partnerMessages.partnerId.alreadyOnProject`
- [x] A partner inactive on another project starts active here
- [x] Permissions: Super Administrator, Administrator and Project Manager may list and add (`partners.manage`); a user without it gets 403 `FORBIDDEN`
- [x] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [x] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- The choose dialog (PROJ-013)

## Verification

Built on 2026-12-05. Tests: PROJ-TC-083 to PROJ-TC-095.

Tests: `backend/src/modules/project/__tests__/choosePartner.routes.test.js` (18 tests, pass). `npm run check` passes.

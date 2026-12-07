# PROJ-001: Move the project API into the project module

- **Status:** done (2026-12-05)
- **Module:** project
- **Blocked by:** None (can start immediately)
- **Cites:** Product owner instruction of 2026-12-05 (stage 5 approval, change 1 and 2), README "Interfaces"
- **Figma:** none

## What to build

The existing project routes (list, create, show) move from the auth module into the project module with no change in behaviour, and the one project router is mounted at `/projects`. The module also gets the common pieces every later API ticket needs: partner and gate code formatting, the optional `details` key in error answers, and one mapping from duplicate-key errors to field errors.

## Acceptance criteria

- [x] The routes, controller, service, repository and their tests for `/projects` live in the project module; the auth module no longer has them
- [x] Exactly one router is mounted at `/projects`; no second `/projects` router exists, and no project-structure route is added to it
- [x] Every existing test, including the moved project tests, passes unchanged in what it asserts
- [x] Partner codes format as `PTR-001` (`PTR-1000` past 999) and gate codes as `GATE-01` (`GATE-100` past 99), with unit tests
- [x] An error can carry `details` (used by PROJ-004 and PROJ-006); answers without it are byte-for-byte as before
- [x] Duplicates on `uq_partners_organization_id_name`, `uq_partner_contacts_partner_id_email`, `uq_project_partners_project_id_partner_id` and `uq_assigned_people_project_partner_id_partner_contact_id` map to the field errors in the contract, with unit tests
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- New endpoints and new Project fields (PROJ-002 and later)
- The project-structure router (mounted by that module at `/projects/:projectId/structure`)

## Verification

Built on 2026-12-05. Tests: PROJ-TC-032 to PROJ-TC-038.

- The project routes, controller, service, repository and their route test moved from the auth module to `backend/src/modules/project/` as pure renames (git shows 100% similarity, no line changed). The route index imports the one `/projects` router from the project module.
- `formatPartnerCode` and `formatGateCode` sit next to `formatProjectCode` in the public id helpers.
- `ExpressError` and `sendError` take an optional `details`; an error without it has no `details` key, so every existing answer is unchanged.
- `modules/project/duplicates.js` maps the four unique keys to the contract's field errors, with a per-endpoint field rename and optional details. Tested with real duplicates from the test database.
- Backend: 494 tests pass (480 before, 14 new). `npm run check` passes.

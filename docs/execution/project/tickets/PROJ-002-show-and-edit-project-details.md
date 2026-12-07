# PROJ-002: Show and edit a project's details

- **Status:** done (2026-12-05)
- **Module:** project
- **Blocked by:** PROJ-001
- **Cites:** README "Project", "Interfaces"; DEC-016; db.md `projects`
- **Figma:** none (API only)

## What to build

Opening a project returns its client, project manager and execution stage with the existing fields. A user with `projects.edit` saves Edit Project: name, type, location, value, dates, description, client, project manager, execution stage and status, with the same rules as when creating.

## Acceptance criteria

- [x] GET `/projects/:id` and the project list return `clientName`, `projectManagerName` and `executionStage`; the gate counter is not returned
- [x] PUT `/projects/:id` saves every editable field and returns the Project; Completed and Cancelled projects can still be edited
- [x] Code, currency, progress, gate counter, organization and creator cannot be changed (unknown field)
- [x] Saving does not change `last_gate_number`
- [x] Permissions: Super Administrator, Administrator and Project Manager may edit (`projects.edit`); a Member may read but gets 403 on PUT; a user without it gets 403 `FORBIDDEN`
- [x] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [x] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- The Edit Project page (PROJ-012)

## Verification

Built on 2026-12-05. Tests: PROJ-TC-039 to PROJ-TC-048.

- PUT `/projects/:id`: `authorize(projects.edit)`, `validate({ params: idParamsSchema, body: updateProjectSchema })`. The repository updates with an explicit field list, so only Edit Project's fields can be written (never the gate counter, code, currency, progress or creator).
- The Project object adds `clientName`, `projectManagerName` and `executionStage`; the two moved tests that compare the whole object expect them now.
- New test helper `backend/src/test/projectApi.js` (committed users, roles, tokens) for this module's API tests.
- `npm run check` passes.

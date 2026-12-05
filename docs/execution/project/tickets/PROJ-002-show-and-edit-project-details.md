# PROJ-002: Show and edit a project's details

- **Status:** ready-for-agent
- **Module:** project
- **Blocked by:** PROJ-001
- **Cites:** README "Project", "Interfaces"; DEC-016; db.md `projects`
- **Figma:** none (API only)

## What to build

Opening a project returns its client, project manager and execution stage with the existing fields. A user with `projects.edit` saves Edit Project: name, type, location, value, dates, description, client, project manager, execution stage and status, with the same rules as when creating.

## Acceptance criteria

GET `/projects/:id` and the project list return `clientName`, `projectManagerName` and `executionStage`; the gate counter is not returned
PUT `/projects/:id` saves every editable field and returns the Project; Completed and Cancelled projects can still be edited
Code, currency, progress, gate counter, organization and creator cannot be changed (unknown field)
Saving does not change `last_gate_number`
- [ ] Permissions: Super Administrator, Administrator and Project Manager may edit (`projects.edit`); a Member may read but gets 403 on PUT; a user without it gets 403 `FORBIDDEN`
- [ ] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [ ] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- The Edit Project page (PROJ-012)

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

# PROJ-012: Edit a project

- **Status:** done (2026-12-07)
- **Module:** project
- **Blocked by:** PROJ-002, PROJ-011
- **Cites:** figma.md "Edit Project"; README "Project"
- **Figma:** none: built from the Add Organization layout

## What to build

A user with `projects.edit` opens Edit Project from the project detail, changes the fields and saves; the detail page shows the change. "Back" returns without saving.

## Acceptance criteria

The form shows the current values in two parts, with the code read-only in the title and the description counter
Every validation message is the shared one, on screen under its field, also when it comes from the API
Save is disabled while sending; a double click saves once
A user without `projects.edit` who opens the address sees no access
- [x] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Nothing beyond the other tickets of this module

## Verification

Built on 2026-12-07. Tests: PROJ-TC-173 to PROJ-TC-184.

Page `frontend/src/pages/project/EditProject/` on the child route `editProject` of `ProjectRoute`, with `updateProject` in `services/projectService.js` and `slices/projectSlice.js`. New module parts `components/project/BackTitle.jsx` (title with back arrow, Figma 2057:46034) and `FormActionBar.jsx` (bottom bar, Figma 2057:46196), asset `assets/project/back-chevron.svg`. No Figma frame: built from the Add Organization layout with `NumberedFormCard` and the form look `app` added to `components/form/formLooks.js` (Add Organization field style: 40 px fields, red required star; product owner 2026-12-07). The field grid sets `text-sm` because FormDate shows its date in the inherited size. Screenshots at 1440 and 375 checked by eye. 10 RTL tests, 3 Playwright tests (the e2e project helpers moved to `e2e/fixtures/project.js`). API parity for updateProjectSchema is in the PROJ-002 backend tests.

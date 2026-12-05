# PROJ-012: Edit a project

- **Status:** blocked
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
- [ ] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Nothing beyond the other tickets of this module

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

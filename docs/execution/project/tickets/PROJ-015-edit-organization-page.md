# PROJ-015: Edit an organization

- **Status:** blocked
- **Module:** project
- **Blocked by:** PROJ-006, PROJ-014
- **Cites:** figma.md "Edit Organization"; README "Partners"
- **Figma:** none: the Add Organization frame, filled in

## What to build

A user with `partners.manage` opens Edit Organization, changes the organization, its role on this project and its primary contact, or chooses another of its contacts as primary, and saves.

## Acceptance criteria

The form shows the current values; choosing another primary contact loads that contact's details
A name already used offers "Choose the existing organization" as in PROJ-013
Every validation message is the shared one, on screen under its field
- [ ] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Nothing beyond the other tickets of this module

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

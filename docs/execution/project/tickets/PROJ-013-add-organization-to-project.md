# PROJ-013: Add an organization to a project

- **Status:** blocked
- **Module:** project
- **Blocked by:** PROJ-004, PROJ-005, PROJ-011
- **Cites:** figma.md "Add Organization", "Choose an organization", name-already-used state; README "Interfaces"
- **Figma:** Add Organization 2019:35280; choose dialog without a frame

## What to build

"+ Add Organization" opens a dialog to choose one of the organization's partners with a role, or to go to the Add Organization page and enter a new one with its primary contact. When the name is already used, the form offers to choose the existing organization instead.

## Acceptance criteria

The choose dialog searches, lists at most 50 and shows "Showing first 50, refine your search" when there are more; with none left it offers "Add a new organization"
Choosing saves the partner with its role and the optional project role, and the detail page shows it
The Add Organization page matches its Figma frame, plus the optional project role row
A name already used shows the shared message under the name and "Choose the existing organization", which opens the dialog with that partner selected, or says it is already on this project
Every validation message is the shared one, on screen under its field
- [ ] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Nothing beyond the other tickets of this module

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

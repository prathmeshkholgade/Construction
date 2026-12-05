# PROJ-011: Show the project detail page

- **Status:** blocked
- **Module:** project
- **Blocked by:** PROJ-002, PROJ-003, PROJ-009, PROJ-010
- **Cites:** figma.md (frames, states, design answers 5 to 12); README "Project"
- **Figma:** Project detail, empty 2019:34387 and filled 2019:34598

## What to build

Selecting a project shows its detail page: header with name, code, status and "Edit Project", project information tiles, the Organizations table and the Milestone table, each with its empty state. Buttons a user may not use are hidden.

## Acceptance criteria

The page matches both Figma frames with the agreed differences
Loading, could-not-load with "Try again", project not found and no access each show their state
"Edit Project", "+ Add Organization" and "+ Add Milestone" are hidden without their permission
Clicking an organization row (not "⋮") opens Organization Detail
Empty values show "—"
- [ ] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- The dialogs and forms (PROJ-012 to PROJ-017)

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

# PROJ-014: Show an organization on a project

- **Status:** blocked
- **Module:** project
- **Blocked by:** PROJ-003, PROJ-007, PROJ-011
- **Cites:** figma.md "Organization Detail", design answer 8; README "Partners"
- **Figma:** Organization Detail 2019:35008

## What to build

Opening an organization on a project shows its information, primary contact and the people assigned on this project. A user with `partners.manage` deactivates it on this project, or activates it again, after confirming.

## Acceptance criteria

The page matches its Figma frame with the agreed differences ("No access", `ID #PTR-001`, primary marked by a star)
Deactivate and Activate ask for confirmation, say it applies to this project only, and switch the badge and button
An inactive organization shows the "Inactive" badge; "Organization not found" shows "Back to project"
Buttons are hidden without `partners.manage`
- [ ] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Member dialogs (PROJ-016)

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

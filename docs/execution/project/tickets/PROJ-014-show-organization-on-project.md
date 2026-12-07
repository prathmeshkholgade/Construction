# PROJ-014: Show an organization on a project

- **Status:** done (2026-12-07)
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
- [x] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Member dialogs (PROJ-016)

## Verification

Built on 2026-12-07. Tests: PROJ-TC-212 to PROJ-TC-226.

Page `frontend/src/pages/project/OrganizationDetail/` (header, Organization Information, Project Members) on the route `partner`, reusing `BackTitle`, `KeyValueCard`, `DataTableCard`, `Avatar`, `Badge`; status dialog `components/project/PartnerStatusDialog.jsx` shared with the project page row menu; load states in `PartnerLoadStatus.jsx`; thunks `loadPartner`, `setPartnerStatus`. New icons in `assets/project/` (edit, deactivate, primary star, platform access). Compared with Figma 2019:35008 at 1440 side by side: header, information card and members table line up; the role dot shows only on the primary contact as in Figma. Kept differences: the members table has no Actions column until PROJ-016, the members header padding comes from the shared DataTableCard, the right-hand Email is the primary contact's (Figma sample shows the company email), 'No access' instead of 'Member', no 'USR-001' line, no '⋯' button. 13 RTL tests, 2 Playwright tests.

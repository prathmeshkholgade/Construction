# PROJ-013: Add an organization to a project

- **Status:** done (2026-12-07)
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
- [x] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Nothing beyond the other tickets of this module

## Verification

Built on 2026-12-07. Tests: PROJ-TC-186 to PROJ-TC-207.

Choose dialog `frontend/src/components/project/ChooseOrganizationDialog.jsx` with the field `PartnerPicker.jsx` (built on FormController), opened from both add buttons of the project page. Page `frontend/src/pages/project/AddOrganization/` on the route `newPartner`, form look `app`, reusing `BackTitle`, `FormActionBar`, `NumberedFormCard`, `InfoCallout`, `FormPhone`; thunks `loadAvailablePartners`, `addPartnerToProject`, `createPartner` (the module's thunks keep `error.details`, so `existingPartnerId` reaches the page without changing `toApiError`). New icons in `assets/project/` (mail, city, at-sign, mobile, briefcase; the others reuse exact matches). Compared with Figma 2019:35280 at 1440 side by side: cards, fields, callout and bar line up. The phone labels read "Optional" (new `optional` prop of `FormPhone`) and the sidebar marks "Project" on the module's pages (`AppSidebar` rule), both approved 2026-12-07; empty selects keep their grey placeholder (figma.md, "Differences from Figma"). 17 RTL tests, 5 Playwright tests.

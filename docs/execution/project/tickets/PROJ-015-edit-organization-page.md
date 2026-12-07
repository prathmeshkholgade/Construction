# PROJ-015: Edit an organization

- **Status:** done (2026-12-07)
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
- [x] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Nothing beyond the other tickets of this module

## Verification

Built on 2026-12-07. Tests: PROJ-TC-227 to PROJ-TC-238.

Page `frontend/src/pages/project/EditOrganization/` on the route `editPartner`, form look `app`. Part 01 and Part 02 now come from `components/project/OrganizationFormParts.jsx`, and the name-taken link and dialog from `components/project/useExistingOrganization.jsx`, both shared with Add Organization (its tests and screenshots unchanged). Thunk `updatePartner`. The Primary Contact choice lists the partner's people on this project (and the current primary): the Partner detail has their phones, so switching never blanks a phone. 8 RTL tests, 4 Playwright tests.

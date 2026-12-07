# PROJ-016: Add and edit members

- **Status:** done (2026-12-07)
- **Module:** project
- **Blocked by:** PROJ-008, PROJ-014
- **Cites:** figma.md "Add Member", "Edit Member"; README "Partner contacts and assigned people"
- **Figma:** none: built from the Add Milestone dialog

## What to build

On Organization Detail, a user with `partners.manage` adds a member, from the partner's contacts or as a new contact, with a project role; edits a member; and deactivates or activates one after confirming.

## Acceptance criteria

Add Member offers "Existing contact" and "New contact"; with no contact left, only "New contact"
Add Member is hidden while the organization is inactive on this project
Edit Member says the contact details change on every project of the organization
Every validation message is the shared one, on screen under its field
- [x] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Nothing beyond the other tickets of this module

## Verification

Built on 2026-12-07. Tests: PROJ-TC-239 to PROJ-TC-253.

Dialogs `frontend/src/components/project/MemberDialogs.jsx` (Add Member, Edit Member, member status), form look `dialog`; Add Member sends only the chosen part (shouldUnregister). Project Members table: the Figma 'Add Member' button (icon node 26008 in `assets/project/add-member.svg`), hidden while the organization is inactive here, and the row menu (Edit, Deactivate or Activate). Thunks `loadAvailableContacts`, `addMember`, `updateMember`, `setMemberStatus`. Shared change: `RowMenu.jsx` focuses with preventScroll (approved 2026-12-07). The e2e row menu failure at 1280 was in the test: Playwright scrolled the button into view and clicked in the same frame, so the scroll event closed the menu; `openRowMenu` in `e2e/fixtures/project.js` lets the scroll settle first. Organization Detail screenshots refreshed (button and Actions column). 11 RTL tests, 4 Playwright tests.

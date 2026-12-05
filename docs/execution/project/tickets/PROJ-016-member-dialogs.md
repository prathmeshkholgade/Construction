# PROJ-016: Add and edit members

- **Status:** blocked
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
- [ ] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Nothing beyond the other tickets of this module

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

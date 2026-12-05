# PROJ-008: Add, edit, deactivate and activate members

- **Status:** ready-for-agent
- **Module:** project
- **Blocked by:** PROJ-003
- **Cites:** README "Partner contacts and assigned people", "Interfaces"; db.md rule 4
- **Figma:** none (API only)

## What to build

A user with `partners.manage` adds people to a partner on a project: one of its contacts not yet assigned here, or a new contact, each with a required project role. Members can be edited (contact details change on every project of the partner) and deactivated or activated. Nobody new can be added while the partner is inactive on the project.

## Acceptance criteria

GET `.../partners/:partnerId/contacts/available` lists the partner's contacts not assigned on this project, by full name
POST `.../partners/:partnerId/members` with `contactId` or `contact` and `projectRole` returns 201 with the Member
A contact of another partner is a 422 on `contactId` (`invalid`); one already assigned is a 422 on `contactId` (`alreadyAssigned`), also when two requests race
A new contact whose email the partner already has is a 422 on `contact.email` (`emailTaken`)
Adding while the partner is inactive here is a 409 `PROJECT_PARTNER_INACTIVE` with `partnerMessages.inactiveOnProject`
PUT `.../members/:memberId` saves the contact details and project role; the details change on every project of the partner
PATCH `.../members/:memberId/status` sets active or inactive; editing and status changes still work while the partner is inactive
A member of another project partner is a 404
- [ ] Permissions: Super Administrator, Administrator and Project Manager may do all of this (`partners.manage`); a user without it gets 403 `FORBIDDEN`
- [ ] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [ ] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- The member dialogs (PROJ-016)

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

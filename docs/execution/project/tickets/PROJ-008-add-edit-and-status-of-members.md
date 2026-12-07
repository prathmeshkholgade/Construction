# PROJ-008: Add, edit, deactivate and activate members

- **Status:** done (2026-12-05)
- **Module:** project
- **Blocked by:** PROJ-003
- **Cites:** README "Partner contacts and assigned people", "Interfaces"; db.md rule 4
- **Figma:** none (API only)

## What to build

A user with `partners.manage` adds people to a partner on a project: one of its contacts not yet assigned here, or a new contact, each with a required project role. Members can be edited (contact details change on every project of the partner) and deactivated or activated. Nobody new can be added while the partner is inactive on the project.

## Acceptance criteria

- [x] GET `.../partners/:partnerId/contacts/available` lists the partner's contacts not assigned on this project, by full name
- [x] POST `.../partners/:partnerId/members` with `contactId` or `contact` and `projectRole` returns 201 with the Member
- [x] A contact of another partner is a 422 on `contactId` (`invalid`); one already assigned is a 422 on `contactId` (`alreadyAssigned`), also when two requests race
- [x] A new contact whose email the partner already has is a 422 on `contact.email` (`emailTaken`)
- [x] Adding while the partner is inactive here is a 409 `PROJECT_PARTNER_INACTIVE` with `partnerMessages.inactiveOnProject`
- [x] PUT `.../members/:memberId` saves the contact details and project role; the details change on every project of the partner
- [x] PATCH `.../members/:memberId/status` sets active or inactive; editing and status changes still work while the partner is inactive
- [x] A member of another project partner is a 404
- [x] Permissions: Super Administrator, Administrator and Project Manager may do all of this (`partners.manage`); a user without it gets 403 `FORBIDDEN`
- [x] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [x] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- The member dialogs (PROJ-016)

## Verification

Built on 2026-12-05. Tests: PROJ-TC-115 to PROJ-TC-133.

Tests: `backend/src/modules/project/__tests__/members.routes.test.js` (29 tests, pass). `npm run check` passes.

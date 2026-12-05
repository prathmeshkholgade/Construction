# PROJ-006: Edit a partner and switch its primary contact

- **Status:** ready-for-agent
- **Module:** project
- **Blocked by:** PROJ-003
- **Cites:** README "Partners", "Partner contacts"; db.md rule 2
- **Figma:** none (API only)

## What to build

A user with `partners.manage` edits a partner from one of its projects: its details change on every project, its role changes on this project, and the primary contact can be switched to another of its contacts, whose details are saved too. Switching the primary contact changes no assignment.

## Acceptance criteria

PUT `/projects/:projectId/partners/:partnerId` saves the partner, the partner role here, the primary contact choice and that contact's details; 200 with the Partner detail
The change shows on every project of the partner; the partner role of other projects is unchanged
A primary contact that is not a contact of this partner is a 422 on `primaryContactId`; the primary contact is never set to empty
A name used by another partner is a 422 on `name` with `error.details.existingPartnerId`; an email used by another contact of the partner is a 422 on `primaryContact.email`
- [ ] Permissions: Super Administrator, Administrator and Project Manager may edit (`partners.manage`); a user without it gets 403 `FORBIDDEN`
- [ ] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [ ] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- The Edit Organization page (PROJ-015)

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

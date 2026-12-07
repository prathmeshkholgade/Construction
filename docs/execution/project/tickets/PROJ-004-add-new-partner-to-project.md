# PROJ-004: Add a new partner to a project

- **Status:** done (2026-12-05)
- **Module:** project
- **Blocked by:** PROJ-003
- **Cites:** README "Partners", "Interfaces" (name already used); db.md rules 1, 2 and 4
- **Figma:** none (API only)

## What to build

A user with `partners.manage` adds a firm that is not yet a partner: the partner, its primary contact, its place on this project with a partner role, and the primary contact's assignment with an optional project role are saved together, or nothing is. The partner gets the organization's next `PTR` code.

## Acceptance criteria

- [x] POST `/projects/:projectId/partners/new` returns 201 with the Partner detail; the partner is active on this project and its primary contact is an active member
- [x] Any failure saves nothing (no partner without its primary contact, no contact without its partner)
- [x] Ten requests at the same moment in one organization get ten different codes without a gap; another organization starts at `PTR-001`
- [x] A name already used in the organization (ignoring case and accents) is a 422 on `name` with `partnerMessages.name.taken` and `error.details.existingPartnerId`
- [x] The organization and creator come from the token, never from the body
- [x] Permissions: Super Administrator, Administrator and Project Manager may add (`partners.manage`); a user without it gets 403 `FORBIDDEN`
- [x] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [x] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Choosing an existing partner (PROJ-005)
- The Add Organization page (PROJ-013)

## Verification

Built on 2026-12-05. Tests: PROJ-TC-070 to PROJ-TC-082.

Tests: `backend/src/modules/project/__tests__/createPartner.routes.test.js` (32 tests, pass). `npm run check` passes.

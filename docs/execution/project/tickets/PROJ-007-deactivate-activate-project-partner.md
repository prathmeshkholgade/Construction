# PROJ-007: Deactivate and activate a partner on a project

- **Status:** ready-for-agent
- **Module:** project
- **Blocked by:** PROJ-003
- **Cites:** README "Partners" (Deactivate), "Interfaces"
- **Figma:** none (API only)

## What to build

A user with `partners.manage` makes a partner inactive on one project, and active again. Other projects of the same partner are not affected, and its members keep their own status.

## Acceptance criteria

PATCH `/projects/:projectId/partners/:partnerId/status` sets active or inactive and returns the Partner row
The same partner on another project keeps its status; members keep theirs
Sending the current status again is a 200 without change
- [ ] Permissions: Super Administrator, Administrator and Project Manager may change it (`partners.manage`); a user without it gets 403 `FORBIDDEN`
- [ ] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [ ] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- The Organization Detail buttons (PROJ-014)

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

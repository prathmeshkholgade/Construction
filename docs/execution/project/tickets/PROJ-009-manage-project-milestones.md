# PROJ-009: Add, edit, list and delete milestones

- **Status:** ready-for-agent
- **Module:** project
- **Blocked by:** PROJ-001 (may run right after PROJ-001)
- **Cites:** README "Milestones", "Interfaces"; DEC-015; db.md rules 1 and 5
- **Figma:** none (API only)

## What to build

Anyone who can view the project gets its milestones by planned date, then gate code. A user with `milestones.manage` adds a milestone, which gets the project's next gate code, edits it, and deletes it. A deleted gate's code is never given again.

## Acceptance criteria

GET `/projects/:projectId/milestones` lists by planned date, then gate code; `meta.total`
POST returns 201 with the next gate code under a lock on the project row; ten at once get ten codes without a gap
After deleting the highest gate, the next milestone gets a new number, not the deleted one
Adding a milestone does not change the project's `updated_at`
PUT saves every field but never the gate code; DELETE returns 200 `null`
Actual date: required when Completed, empty otherwise, not after today in India time (`todayIn()`)
- [ ] Permissions: anyone with `projects.view` may read; Super Administrator, Administrator and Project Manager may change (`milestones.manage`); a user without it gets 403 `FORBIDDEN`
- [ ] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [ ] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- The milestone dialogs (PROJ-017)

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

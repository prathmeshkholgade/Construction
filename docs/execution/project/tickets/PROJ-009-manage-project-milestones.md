# PROJ-009: Add, edit, list and delete milestones

- **Status:** done (2026-12-05)
- **Module:** project
- **Blocked by:** PROJ-001 (may run right after PROJ-001)
- **Cites:** README "Milestones", "Interfaces"; DEC-015; db.md rules 1 and 5
- **Figma:** none (API only)

## What to build

Anyone who can view the project gets its milestones by planned date, then gate code. A user with `milestones.manage` adds a milestone, which gets the project's next gate code, edits it, and deletes it. A deleted gate's code is never given again.

## Acceptance criteria

- [x] GET `/projects/:projectId/milestones` lists by planned date, then gate code; `meta.total`
- [x] POST returns 201 with the next gate code under a lock on the project row; ten at once get ten codes without a gap
- [x] After deleting the highest gate, the next milestone gets a new number, not the deleted one
- [x] Adding a milestone does not change the project's `updated_at`
- [x] PUT saves every field but never the gate code; DELETE returns 200 `null`
- [x] Actual date: required when Completed, empty otherwise, not after today in India time (`todayIn()`)
- [x] Permissions: anyone with `projects.view` may read; Super Administrator, Administrator and Project Manager may change (`milestones.manage`); a user without it gets 403 `FORBIDDEN`
- [x] Organization scoping: a project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`
- [x] Validation parity: every rule of the shared schema used here returns the same shared message in `error.fields` (supertest), listed in TEST-CASES.md
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- The milestone dialogs (PROJ-017)

## Verification

Built on 2026-12-05. Tests: PROJ-TC-049 to PROJ-TC-060.

- Routes in `milestone.routes.js`, mounted by the project router at `/:projectId/milestones` (`mergeParams`). Reading needs `projects.view`, changes `milestones.manage`.
- Add: one transaction locks the project row (by id and organization), sets `last_gate_number` + 1 with `silent: true` (no `updated_at` change), and inserts the milestone. A refused insert rolls the counter back.
- Edit writes an explicit field list (never the gate number). Delete is a hard delete (DEC-015).
- The committed-test cleanup now deletes the module's rows (assigned people, project partners, milestones, then partners after clearing the primary pointer) before projects.
- `npm run check` passes.

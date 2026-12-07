# Project: execution board

Prefix `PROJ`. Branch `feature/project`. Spec: [module README](../../modules/project/README.md) (no separate spec yet). Module docs: [docs/modules/project/](../../modules/project/). Rules: [issue-tracker.md](../../agents/issue-tracker.md).

## Tickets

Approved by the product owner on 2026-12-05. API tickets first (each complete on its own: shared validation, permissions, organization scoping, tests), one at a time, in the order 001, 002, 009, 003, 004, 005, 006, 007, 008. Page tickets follow, one at a time, from PROJ-010 (`feature/app-layout` is in `testing` and merged here since 2026-12-07).

| ID  | Title | Status | Blocked by |
| --- | ----- | ------ | ---------- |
| [PROJ-001](tickets/PROJ-001-move-project-api-into-module.md) | Move the project API into the project module | done (2026-12-05) | None (can start immediately) |
| [PROJ-002](tickets/PROJ-002-show-and-edit-project-details.md) | Show and edit a project's details | done (2026-12-05) | PROJ-001 |
| [PROJ-003](tickets/PROJ-003-list-and-show-project-partners.md) | List a project's partners and show one | done (2026-12-05) | PROJ-001 |
| [PROJ-004](tickets/PROJ-004-add-new-partner-to-project.md) | Add a new partner to a project | done (2026-12-05) | PROJ-003 |
| [PROJ-005](tickets/PROJ-005-choose-existing-partner-for-project.md) | Choose an existing partner for a project | done (2026-12-05) | PROJ-003 |
| [PROJ-006](tickets/PROJ-006-edit-partner-and-primary-contact.md) | Edit a partner and switch its primary contact | done (2026-12-05) | PROJ-003 |
| [PROJ-007](tickets/PROJ-007-deactivate-activate-project-partner.md) | Deactivate and activate a partner on a project | done (2026-12-05) | PROJ-003 |
| [PROJ-008](tickets/PROJ-008-add-edit-and-status-of-members.md) | Add, edit, deactivate and activate members | done (2026-12-05) | PROJ-003 |
| [PROJ-009](tickets/PROJ-009-manage-project-milestones.md) | Add, edit, list and delete milestones | done (2026-12-05) | PROJ-001 |
| [PROJ-010](tickets/PROJ-010-build-module-only-screen-parts.md) | Build the screen parts used only by this module | done (2026-12-07) | PROJ-001, app-layout in `testing` (merged 2026-12-07) |
| [PROJ-011](tickets/PROJ-011-show-project-detail-page.md) | Show the project detail page | done (2026-12-07) | PROJ-002, PROJ-003, PROJ-009, PROJ-010 |
| [PROJ-012](tickets/PROJ-012-edit-project-page.md) | Edit a project | done (2026-12-07) | PROJ-002, PROJ-011 |
| [PROJ-013](tickets/PROJ-013-add-organization-to-project.md) | Add an organization to a project | done (2026-12-07) | PROJ-004, PROJ-005, PROJ-011 |
| [PROJ-014](tickets/PROJ-014-show-organization-on-project.md) | Show an organization on a project | done (2026-12-07) | PROJ-003, PROJ-007, PROJ-011 |
| [PROJ-015](tickets/PROJ-015-edit-organization-page.md) | Edit an organization | done (2026-12-07) | PROJ-006, PROJ-014 |
| [PROJ-016](tickets/PROJ-016-member-dialogs.md) | Add and edit members | done (2026-12-07) | PROJ-008, PROJ-014 |
| [PROJ-017](tickets/PROJ-017-milestone-dialogs.md) | Manage milestones on the project page | done (2026-12-07) | PROJ-009, PROJ-011 |
| [PROJ-018](tickets/PROJ-018-test-whole-project-journey.md) | Test the whole project journey in a browser | done (2026-12-07) | PROJ-011 to PROJ-017 |

## Open questions

| ID  | Question | Blocks |
| --- | -------- | ------ |

## Decisions

Stage 1 decisions that affect other modules are DEC-014 to DEC-016 in [DECISIONS.md](../../DECISIONS.md). The answers to the stage 1 questions are in the [module README](../../modules/project/README.md#open-questions-and-assumptions).

| ID  | Decision |
| --- | -------- |

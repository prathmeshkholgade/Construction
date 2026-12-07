# Project Structure: execution board

Prefix `PSTR`. Branch `feature/project-structure`. Module docs: [docs/modules/project-structure/](../../modules/project-structure/). Rules: [issue-tracker.md](../../agents/issue-tracker.md).

Built one stage and one ticket at a time in this folder, with no parallel sub-agents and no task worktrees (product owner, 2026-12-05: two module sessions share an 8 GB laptop).

## Tickets

Written on 2026-12-07, waiting for the product owner's approval. API tickets first (each complete on its own: shared validation, permissions, organization scoping, tests), one at a time, in the order 001, 002, 003, 004, 005, 006, 007, 008. Page tickets wait for `feature/app-layout` in `testing`.

| ID  | Title | Status | Blocked by |
| --- | ----- | ------ | ---------- |
| [PSTR-001](tickets/PSTR-001-load-project-structure.md) | Load a project's structure | done (2026-12-07) | None (can start immediately) |
| [PSTR-002](tickets/PSTR-002-add-structure-item.md) | Add one item to the structure | done (2026-12-07) | PSTR-001 |
| [PSTR-003](tickets/PSTR-003-edit-structure-item.md) | Edit an item's type, name and code | done (2026-12-07) | PSTR-002 |
| [PSTR-004](tickets/PSTR-004-save-item-specifications.md) | Save an item's specifications as one list | done (2026-12-07) | PSTR-002 |
| [PSTR-005](tickets/PSTR-005-reorder-structure-item.md) | Move an item among its siblings | done (2026-12-07) | PSTR-002 |
| [PSTR-006](tickets/PSTR-006-delete-structure-branch.md) | Delete an item and everything below it | done (2026-12-07) | PSTR-002 |
| [PSTR-007](tickets/PSTR-007-generate-structure-items.md) | Generate many items at once | done (2026-12-07) | PSTR-002 |
| [PSTR-008](tickets/PSTR-008-publish-structure.md) | Publish the structure | done (2026-12-07) | PSTR-002 |
| [PSTR-009](tickets/PSTR-009-build-module-screen-parts.md) | Build the screen parts used only by this module | done (2026-12-07) | PSTR-001, `feature/app-layout` in `testing` |
| [PSTR-010](tickets/PSTR-010-structure-page.md) | Show the structure page: empty, editor and published | done (2026-12-07) | PSTR-001, PSTR-009 |
| [PSTR-011](tickets/PSTR-011-add-and-edit-level-dialogs.md) | Add and edit items in the dialogs | done (2026-12-07), screenshots pending | PSTR-002, PSTR-003, PSTR-010 |
| [PSTR-012](tickets/PSTR-012-specification-dialog.md) | Add, change and remove specifications | done (2026-12-07) | PSTR-004, PSTR-010 |
| [PSTR-013](tickets/PSTR-013-reorder-items-in-tree.md) | Reorder items by drag and by Move up and Move down | done (2026-12-07) | PSTR-005, PSTR-010 |
| [PSTR-014](tickets/PSTR-014-delete-item-confirmation.md) | Delete an item after a confirmation | done (2026-12-07) | PSTR-006, PSTR-010 |
| [PSTR-015](tickets/PSTR-015-generate-dialog.md) | Generate items in the Generate dialog | done (2026-12-07) | PSTR-007, PSTR-010 |
| [PSTR-016](tickets/PSTR-016-publish-structure-page.md) | Publish the structure from the editor | done (2026-12-07) | PSTR-008, PSTR-010 |
| [PSTR-017](tickets/PSTR-017-test-whole-structure-journey.md) | Test the whole structure journey in a browser | done (2026-12-07) | PSTR-011 to PSTR-016 |

## Open questions

| ID  | Question | Blocks |
| --- | -------- | ------ |

## Decisions

Decisions that affect other modules are in [DECISIONS.md](../../DECISIONS.md): DEC-030 to DEC-038.

| ID  | Decision |
| --- | -------- |

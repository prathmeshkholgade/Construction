# Project: status

Last updated: 2026-12-05

## Now

- Started on 2026-12-05 in `construction-project` on `feature/project`, from `testing` with auth merged. This run covers stages 1 to 3 only.
- Stage 1 (Align): approved on 2026-12-05, with its assumptions. Change at approval: the primary contact's project role in the Add Organization form is optional. Recorded in the [module README](../../modules/project/README.md), [GLOSSARY.md](../../../GLOSSARY.md) and DEC-014 to DEC-016.
- Stage 2 (Pages): approved on 2026-12-05 with all 12 design answers. 5 frames, 10 screens and 13 states without a frame, in [figma.md](../../modules/project/figma.md).
- Stage 3 (Database): design proposed on 2026-12-05 in [db.md](../../modules/project/db.md), waiting for approval. No migration written yet.

## Next actions

- After approval of the design: migrations, models and the permissions seeder; db.md and SCHEMA.md; `/db-design-review project` and a `qa-reviewer` review; migrate `construction_project_test` up, down, up and seed, then `construction_project`; tests, TEST-CASES.md, `npm run check`; commit and push.

## Blockers

- None now.

## Dependencies

- **Shared app layout (`feature/app-layout`)**, product owner, 2026-12-05: the sidebar and top bar move into `components/layout/` in a separate shared change merged into `testing`, because project-structure needs them too. This module does not move or copy them. Before any frontend work: `git merge origin/testing` and use those components. If the frontend stage starts before `feature/app-layout` is in `testing`, stop and tell the product owner.

## Notes

- Decision numbers (product owner, 2026-12-05): this module uses DEC-014 and up; project-structure starts at DEC-030. A conflict in `docs/execution/README.md` when both merge into `testing` is resolved by keeping both rows.
- The machine has 8 GB of RAM: one stage and one ticket at a time, no parallel sub-agents, no task worktrees, Playwright with 1 worker.

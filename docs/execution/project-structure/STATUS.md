# Project Structure: status

Last updated: 2026-12-05

## Now

- Stage 1 (Align) written: the spec in `docs/modules/project-structure/README.md`, glossary terms, DEC-030 to DEC-035. Waiting for the product owner's approval.

## Next actions

- Stage 2 (Pages): fill `docs/modules/project-structure/figma.md`.
- Stage 3 (Database): `/db-design project-structure` with the db-architect agent, then stop for approval.

## Blockers

- None

## Dependencies on other modules

- The project module (`feature/project`, not in `testing` yet) owns `projects`. This module only adds a foreign key to `projects.id`. Its terms (Partner, Project partner, Assigned person, Milestone, Execution stage) are not redefined here.
- Decision numbers DEC-014 to DEC-029 belong to the project module; this module uses DEC-030 onward.
- `feature/app-layout` (sidebar and header in `components/layout/`) is merged from `testing` before the frontend stage.

# Project Structure: status

Last updated: 2026-12-05

## Now

- Stage 1 (Align) approved on 2026-12-05: `docs/modules/project-structure/README.md`, glossary terms, DEC-030 to DEC-035.
- Stage 2 (Pages) written: `docs/modules/project-structure/figma.md`, with the shared parts marked, our own components, screens and states without a frame, and 11 design questions with recommended answers. The router rule is in the README, "Interfaces". Waiting for the product owner's approval.

## Next actions

- Stage 3 (Database): `/db-design project-structure` with the db-architect agent, then stop for approval before writing migrations.

## Blockers

- None

## Dependencies on other modules

- The project module (`feature/project`, not in `testing` yet) owns `projects` and the `/projects` router. This module only adds a foreign key to `projects.id`, and mounts its own router at `/api/projects/:projectId/structure`. Its terms (Partner, Project partner, Assigned person, Milestone, Execution stage) are not redefined here.
- Decision numbers DEC-014 to DEC-029 belong to the project module; this module uses DEC-030 onward.
- `feature/app-layout` (sidebar, top bar, Dialog, EmptyState, Badge, CountPill, Avatar, SearchInput, DataTableCard) is merged from `testing` before the frontend stage. This module does not build those parts.

# PROJ-011: Show the project detail page

- **Status:** done (2026-12-07)
- **Module:** project
- **Blocked by:** PROJ-002, PROJ-003, PROJ-009, PROJ-010
- **Cites:** figma.md (frames, states, design answers 5 to 12); README "Project"
- **Figma:** Project detail, empty 2019:34387 and filled 2019:34598

## What to build

Selecting a project shows its detail page: header with name, code, status and "Edit Project", project information tiles, the Organizations table and the Milestone table, each with its empty state. Buttons a user may not use are hidden.

## Acceptance criteria

The page matches both Figma frames with the agreed differences
Loading, could-not-load with "Try again", project not found and no access each show their state
"Edit Project", "+ Add Organization" and "+ Add Milestone" are hidden without their permission
Clicking an organization row (not "⋮") opens Organization Detail
Empty values show "—"
- [x] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- The dialogs and forms (PROJ-012 to PROJ-017)

## Verification

Built on 2026-12-07. Tests: PROJ-TC-156 to PROJ-TC-171.

Page `frontend/src/pages/project/ProjectDetail/` (header, Project Information, Organizations and Milestone tables) on the `ProjectRoute` index route, with `services/projectService.js` and `slices/projectSlice.js`. Reuses `DataTableCard`, `EmptyState`, `Badge`, `CountPill`, `Avatar`, `RowMenu` and the PROJ-010 parts. Compared with Figma 2019:34598 at 1440 px side by side: header, tiles, tables and footer line up; screenshots also at 1366x768 and 375x812 (tables scroll inside their card). 13 RTL tests, the AppLayout test updated, 2 Playwright visual tests.

Integration lines outside the module's folders: the index route in `routes/AppRoutes.jsx` (the placeholder app-layout left for this module), `project` in `app/store.js`, two endpoints in `constants/apiEndpoints.js`, the module's paths in `constants/routePaths.js`, default empty partner and milestone handlers in `test/server.js`, and the "Project" heading checks in the app-layout tests (unit and e2e), which now expect the project's name.

Differences: no "⋮" in the Milestone table until PROJ-017 gives it Edit and Delete; header cell paddings come from `DataTableCard`; the add buttons do nothing until PROJ-013 and PROJ-017; Completed and Delayed milestone badges use the new `Badge` tones `success` and `danger` (product owner, 2026-12-07: additive change to `Badge`, tested in `Badge.test.jsx`).

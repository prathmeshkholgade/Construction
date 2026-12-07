# PLAN-024: Add the approved Excel library and the import template

- **Status:** blocked (PLAN-Q-002)
- **Module:** planning
- **Blocked by:** PLAN-007, PLAN-019, PLAN-Q-002
- **Cites:** README "Excel import"; C8; PLAN-Q-002; `docs/DEPENDENCIES.md`
- **Figma:** none (the template is a file)

## What to build

After the product owner approves the library (`exceljs` proposed first), it is added to the backend with its reason, and a planner downloads our `.xlsx` template: one row per sub-activity, with the columns of the README, a header row, an example row and short instructions. This ticket also writes the import's row rules and messages in `shared/`, so the check and the import (PLAN-025, PLAN-026) use one source. **Done by the module session itself** (dependency and `shared/` changes).

## Acceptance criteria

- [ ] The library is in `package.json` with its reason in `docs/DEPENDENCIES.md`, after the approval recorded in PLAN-Q-002
- [ ] GET `/api/projects/:projectId/plan/import/template` answers the `.xlsx` with the README's columns; `planning.manage` only, Member 403
- [ ] Row rules and messages in `shared/` with tests: names, dates (working days, both or neither, order), partner code `PTR-001`, person's email, WBS IDs, predecessors as row references with type and lag; every rule has a message naming the column
- [ ] The README "Interfaces" import part is completed with the shapes, and the board's question PLAN-Q-002 is answered
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Checking and importing a file (PLAN-025, PLAN-026).

## Verification


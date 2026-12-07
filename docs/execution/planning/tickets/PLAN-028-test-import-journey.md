# PLAN-028: Test the import journey in a browser

- **Status:** blocked (PLAN-Q-002)
- **Module:** planning
- **Blocked by:** PLAN-027
- **Cites:** README "Excel import"
- **Figma:** the frames of PLAN-027

## What to build

Playwright tests: download the template, upload a file with errors and see them per row, fix it, import, and see the new activities in the plan.

## Acceptance criteria

- [ ] A file with errors shows them and imports nothing
- [ ] A valid file imports all rows; the plan shows them with codes
- [ ] Runs with 1 worker while no sub-agent works
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- None.

## Verification


# PLAN-023: Test the Gantt in a browser

- **Status:** blocked (PLAN-Q-001)
- **Module:** planning
- **Blocked by:** PLAN-021, PLAN-022
- **Cites:** README "Gantt"; figma.md (Gantt)
- **Figma:** 2019:40104

## What to build

Playwright tests and a screenshot comparison for the Gantt: bars, roll-ups, links, a conflict in red, Sundays shaded, and a bar click opening the drawer.

## Acceptance criteria

- [ ] A seeded plan shows the expected bars, links and one red conflict
- [ ] A bar click opens the drawer of that sub-activity
- [ ] Screenshot compared with 2019:40104 at 1440 px
- [ ] Runs with 1 worker while no sub-agent works
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Import (PLAN-028).

## Verification


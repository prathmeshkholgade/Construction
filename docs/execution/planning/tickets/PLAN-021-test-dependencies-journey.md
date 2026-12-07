# PLAN-021: Test the dependencies journey in a browser

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-020
- **Cites:** README "Dependencies"; DEC-046; C9
- **Figma:** the frames of PLAN-020

## What to build

Playwright tests for dependencies: a planner adds predecessors, a save that breaks a predecessor is refused with the shared message on screen, a predecessor moved later is accepted and its successor is flagged, and a loop is refused and named.

## Acceptance criteria

- [ ] Own save breaking a predecessor: the message under the date matches the API's text
- [ ] Predecessor moved later: saved; the successor shows the conflict in the table and the drawer; its dates did not move
- [ ] A loop is refused with the codes named
- [ ] Runs with 1 worker while no sub-agent works
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- The Gantt (PLAN-023).

## Verification


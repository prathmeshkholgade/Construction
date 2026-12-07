# PLAN-018: Test the core planning journey in a browser

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-009, PLAN-012, PLAN-013, PLAN-014, PLAN-015, PLAN-016, PLAN-017
- **Cites:** README "User workflows" 1 to 9; `.claude/rules/testing.md`; DEC-039 (Playwright only when no sub-agent works, 1 worker)
- **Figma:** the frames of PLAN-011 to PLAN-017

## What to build

Playwright tests that walk the core journey with two users on the seeded test database: create activities with sub-activities, plan one, assign locations, approve it as the second user, edit it back to Pending, reject it with a reason, and delete what may be deleted. One test per form checks that an invalid input shows the shared message on screen.

## Acceptance criteria

- [ ] The journey passes end to end with two users (planner and approver)
- [ ] The planner cannot approve their own change (buttons hidden, the info line shown)
- [ ] Parity: activity name, a Sunday date, finish before start, cost, rejection reason show the same shared text on screen as the API returns
- [ ] Project Structure refuses deleting a linked item with the shared message (PLAN-009)
- [ ] Runs with 1 worker while no sub-agent works
- [ ] Test cases and the parity table in `TEST-CASES.md` filled

## Out of scope

- Dependencies, Gantt (PLAN-023) and import (PLAN-028).

## Verification


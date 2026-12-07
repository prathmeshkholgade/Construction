# PLAN-020: Choose predecessors in the form and flag conflicts

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-019, PLAN-014, PLAN-016
- **Cites:** figma.md (Sub Activity form, `PredecessorPicker`, "Gantt, dependency conflict"); README "Dependencies"; C1, C9; DEC-046
- **Figma:** 2019:40795 (predecessor chip 2019:40866, hidden in Figma)

## What to build

In the Sub Activity form a planner adds predecessors with "+ Add Predecessor": a sub-activity of the plan, a type and a lag, shown as chips like "1.2 Foundation Footing Concrete Pour (SS)". When the form's dates would break a predecessor, the shared message shows under the date before saving, the same as the API's. Sub-activities in conflict because a predecessor moved are flagged in the table, the form and the drawer.

## Acceptance criteria

- [ ] The picker offers the plan's other sub-activities by outline number and name, type FS/SS/FF/SF (FS by default) and lag (0 by default); at most 20; the same one twice is refused with `predecessorId.duplicate`
- [ ] The form checks its own dates with `dependencyLimit` and shows `breaksPredecessor` under the date, same text as the API; API 422s (`cycle`, `self`, `notInPlan`, `breaksPredecessor`) show under their fields
- [ ] A successor in conflict shows a warning in the table row, "Conflict with ACT-002 (FS)" in the form and the drawer; computed with `hasDependencyConflict`
- [ ] Saving a predecessor that breaks its successors succeeds; the successors' flags appear after the save
- [ ] Screenshots match; works at 1366x768 and 375x812
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- The Gantt (PLAN-022).

## Verification


# PLAN-019: Save a sub-activity's predecessors, refusing loops and breaks

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-006
- **Cites:** README "Dependencies", "Interfaces" (build stage 2); C1, C9; DEC-041, DEC-046; db.md "activity_dependencies"
- **Figma:** none (API; the picker is PLAN-020)

## What to build

A planner saves a sub-activity's predecessors with the Sub Activity form: each with a type (FS, SS, FF, SF) and a lag in working days. A loop anywhere in the plan is refused and named by codes. A sub-activity's own save is refused when its own dates break one of its predecessors; a predecessor's save is never refused because of its successors, which are then only shown as conflicts.

## Acceptance criteria

- [ ] PUT `/sub-activities/:subActivityId` with `predecessors` stores the whole list in order (0 to 20); left out, the list does not change; a changed list is a change to a planned field (back to Pending, new last editor)
- [ ] 422 `predecessors.<n>.predecessorId`: `self`, `notInPlan`; 422 `predecessors`: `cycle(codes)` naming the loop, checked on the whole plan under the plan lock
- [ ] DEC-046: when the save changes the dates or the predecessors and the result breaks a predecessor, 422 on `plannedStart` or `plannedFinish` with `breaksPredecessor(code, typeLabel, date)` from `dependencyLimit` and `formatPlanDate`, the first broken predecessor in list order per date; nothing is saved
- [ ] C9: a save that changes neither dates nor predecessors (name, organization, person, cost) of a sub-activity in conflict is accepted
- [ ] A predecessor's save that moves it later is accepted; its successor keeps its dates and status and is reported in conflict by the shared `hasDependencyConflict`
- [ ] Lag counts working days, Monday to Saturday (a test across a Sunday)
- [ ] Locations, approve and reject never check dependencies; a conflicting Pending sub-activity can be approved
- [ ] Deleting a sub-activity removes its dependencies on both sides (PLAN-005 still passes)
- [ ] PLAN-006's 422 for `predecessors` is removed
- [ ] Permissions: Member gets 403
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Moving successors automatically, critical path, baselines (DEC-041).

## Verification


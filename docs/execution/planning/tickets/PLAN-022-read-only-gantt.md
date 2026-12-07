# PLAN-022: Show the plan on a read-only Gantt

- **Status:** blocked (PLAN-Q-001)
- **Module:** planning
- **Blocked by:** PLAN-019, PLAN-016, PLAN-Q-001
- **Cites:** figma.md (Gantt, design questions 13 and 14); README "Gantt"; A6; DEC-040, DEC-046
- **Figma:** 2019:40104

## What to build

The Gantt toggle shows the plan on a day timeline: a bar per planned sub-activity, an activity bar spanning its sub-activities, links per dependency type, conflicts in red and Sundays shaded. It is read-only; clicking a bar opens the drawer.

## Acceptance criteria

- [ ] `?view=gantt` shows the Gantt with the toggle on Gantt; the panel pills are approval pills (A5)
- [ ] Bars from planned start to planned finish; Not planned sub-activities have no bar; activity bars span their sub-activities
- [ ] Links as right-angle lines per type, grey; a conflicting link and its successor's bar in red (`hasDependencyConflict`)
- [ ] Day scale only, Sundays shaded, labels "(10 Oct – 18 Oct)"; no drag tags
- [ ] A bar click opens the drawer; works with 2,000 sub-activities without freezing the page
- [ ] Screenshots match 2019:40104; scrolls sideways at 375x812 with the panel collapsed
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Dragging bars or drawing links (read-only).

## Verification


# PLAN-Q-001: Gantt: a library or hand-built?

- **Status:** open (to ask when build stage 2 starts)
- **Blocks:** PLAN-022
- **Asked by:** planning module session, 2026-12-07

## Context

The Gantt is read-only (no dragging, no drawing links), has a day scale only (A6), shades Sundays only (DEC-040), draws links per dependency type in grey and conflicts in red (design question 14), and shows up to 2,000 sub-activities. A new library needs the product owner's approval (README "Build order").

## Options

1. Hand-built (recommended, to confirm when stage 2 starts): a timeline drawn from the shared helpers (`countWorkingDays`, `dependencyLimit`, `hasDependencyConflict`), only showing the rows on screen. No new dependency, and nothing the read-only Gantt does not need; the cost is more code to write and test.
2. A Gantt library: less drawing code, but most bring editing, drag and their own styling that the read-only, Figma-matched chart must switch off or override. Candidates are compared (licence, size, upkeep, React support) and proposed before stage 2, with the product owner's approval.

## Answer


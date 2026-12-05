# PROJ-010: Build the screen parts used only by this module

- **Status:** blocked
- **Module:** project
- **Blocked by:** `feature/app-layout` merged into `testing` (external, see STATUS)
- **Cites:** figma.md "Shared components seen on these pages"; stage 5 approval change 4
- **Figma:** Project detail filled 2019:34598, Add Organization 2019:35280, Organization Detail 2019:35008

## What to build

The parts of these pages that no other module uses are built once, for example the numbered form card ("PART 01"), the info tile and key-value row, and the milestone countdown and critical path marker. General parts (dialog, empty state, badges, count pill, initials avatar, search input, data table card with row menu) come from `feature/app-layout`, and `components/ui` (Button, ConfirmDialog, Alert, LoadFailed, Spinner) is reused first.

## Acceptance criteria

Before building, `git merge origin/testing` brings in `feature/app-layout`; no general part is copied or rebuilt here
Each module-only part matches its Figma layer with tokens from `styles/tokens.css`, and has React Testing Library tests
No part is built that `feature/app-layout` or `components/ui` already provides
- [ ] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [ ] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Pages (PROJ-011 and later)

## Verification

<Filled when done: test files and counts, screenshots, the commit.>

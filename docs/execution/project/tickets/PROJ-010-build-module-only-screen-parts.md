# PROJ-010: Build the screen parts used only by this module

- **Status:** done (2026-12-07)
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
- [x] UI: matches the Figma frame (or, without one, the figma.md description and the module tokens), and works at 1366x768 and 375x812 with no sideways scroll
- [x] Tests listed in `docs/execution/project/TEST-CASES.md`; `npm run check` passes

## Out of scope

- Pages (PROJ-011 and later)

## Verification

Built on 2026-12-07. Tests: PROJ-TC-146 to PROJ-TC-155.

Module-only parts in `frontend/src/components/project/`: `NumberedFormCard` (Add Organization 2057:46039 and 2057:46133), `InfoCallout` (2057:46146), `InfoTile`, `InfoTileGrid` and `InfoText` (Project Information 2019:34679), `KeyValueCard`, `KeyValueColumn` and `KeyValueRow` (Organization Information 2057:46418), `MilestoneCountdown` and `MilestoneName` with the critical path marker (milestone row 2019:34885). Assets downloaded from Figma into `frontend/src/assets/project/` (pin, calendar, diamond, the two part icons, info). Nothing rebuilt from `components/ui` or `components/layout`. 31 RTL tests in `frontend/src/components/project/__tests__/projectParts.test.jsx`.

Tokens: no new token, so `styles/tokens.css` (shared) is unchanged; sizes Figma has no token for (18/24.75 card title, 13/21.13 text, 16/20 value) are written as Tailwind values. The description box uses `bg-control` (#f8f9ff) for Figma's #f9fbff. The countdown says "in 1 day" and "1 day ago" in the singular.

Screenshot check: these parts have no route of their own; they are compared with Figma inside the pages that use them (PROJ-011, PROJ-013, PROJ-014), at 1440 px, 1366x768 and 375x812.

# PSTR-010: Show the structure page: empty, editor and published

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-001, PSTR-009
- **Cites:** figma.md "Pages", "Screens without a Figma frame", "States"
- **Figma:** empty state, editor and published structure frames

## What to build

Opening Project Structure shows the empty state, the editor of a draft or the published structure, depending on the structure and the user's permission. The published page has search, "Expand All" and "Collapse All", the counts, and is read-only for users who cannot manage.

## Acceptance criteria

- [x] Empty state with "Create Project Structure" for managers, without it (and the "not published yet" line) for others
- [x] Editor for a draft with items; published page after publishing; loading, load failed and not-found states
- [x] Search shows matches with their ancestors, highlighted; "No items match" with "Clear search"
- [x] Matches the Figma frames at 1366x768 and 375x812
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- The dialogs (PSTR-011 onward)

## Verification

- Pages: `pages/project-structure/StructurePage` (`/projects/:projectId/structure`) and `StructureEditorPage` (`/projects/:projectId/structure/edit`), both inside `ProjectRoute` with `useOpenProject`. New module parts: `StructureEmptyState` (product owner, 2026-12-07: the module's own, the shared `EmptyState` has no badge or footnote), `PublishedStructureCard`, `StructurePageTitle`, `useStructure` (load, open rows, search). Shared parts used: `SearchInput`, `CountPill`, `Button`, `Spinner`, `ProjectLoadProblem`/`LoadFailed`.
- Leaving the editor (‹, Back, Save as draft): the Dashboard while the structure is a draft, the structure page once published (product owner, 2026-12-07).
- Level 1 rows start open (Figma shows the first branch open); Expand All and Collapse All change that.
- "Publish Structure" was shown disabled until PSTR-016 (it works since then); row and root buttons open their dialogs from PSTR-011 on.
- Screenshot check (2026-12-07): every page at 1440 px against its frame, and at 375, 768, 1024 and 1366 px; see figma.md "Built in PSTR-010".

Test cases: PSTR-TC-150 to PSTR-TC-161.

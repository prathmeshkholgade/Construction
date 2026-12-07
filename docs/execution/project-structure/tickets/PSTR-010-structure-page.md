# PSTR-010: Show the structure page: empty, editor and published

- **Status:** blocked
- **Module:** project-structure
- **Blocked by:** PSTR-001, PSTR-009
- **Cites:** figma.md "Pages", "Screens without a Figma frame", "States"
- **Figma:** empty state, editor and published structure frames

## What to build

Opening Project Structure shows the empty state, the editor of a draft or the published structure, depending on the structure and the user's permission. The published page has search, "Expand All" and "Collapse All", the counts, and is read-only for users who cannot manage.

## Acceptance criteria

- [ ] Empty state with "Create Project Structure" for managers, without it (and the "not published yet" line) for others
- [ ] Editor for a draft with items; published page after publishing; loading, load failed and not-found states
- [ ] Search shows matches with their ancestors, highlighted; "No items match" with "Clear search"
- [ ] Matches the Figma frames at 1366x768 and 375x812
- [ ] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- The dialogs (PSTR-011 onward)

## Verification

<Filled when done.>

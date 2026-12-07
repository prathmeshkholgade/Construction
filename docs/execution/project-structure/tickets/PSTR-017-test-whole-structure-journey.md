# PSTR-017: Test the whole structure journey in a browser

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-011 to PSTR-016
- **Cites:** README "Acceptance criteria"
- **Figma:** all frames of the section

## What to build

Playwright tests the journey: create a structure, add, generate, edit, add specifications, reorder, delete, publish, and see it as a Member; plus one validation-parity check per form.

## Acceptance criteria

- [x] The happy path passes with 1 worker
- [x] Each form shows the shared message for invalid input, equal to the API's
- [x] A Member sees no buttons and no draft
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Nothing beyond the other tickets

## Verification

- `e2e/tests/projectStructure/structure.spec.js` against the API and `construction_pstr_test`, 1 worker: the journey (empty state > editor > Add Level > Generate > Edit > specification > Move up, saved after a reload > Delete > Publish > "Structure published." > reload), with `checkLook` baselines of the empty state, the editor and the published page at the six sizes (Figma frame heights 786, 840, 892).
- Parity on screen with the shared messages, the API's ones included: `publishEmpty`, `code.taken` under Code, `specificationValue.required`, `quantity.invalid`, `codesTaken(['T-01'])`.
- A Member: the published tree without ⋯ menus, Add Level or drag hint; the editor sends them back; a draft with items shows only the empty state without the button.
- The ⋯ menu at 1280x720 on a tree taller than the window opens and stays open for the first, a middle and the last row (coordination note on `RowMenu.jsx`, 2026-12-07): not affected here.
- `e2e/fixtures/projectStructure.js`: projects, members and structure rows; removes the structures before the shared user cleanup (the key to projects is RESTRICT).
- Found by the journey and fixed: "Structure published." came back after a reload (the history entry kept its state). The page now keeps the message only while open.

Test cases: PSTR-TC-198 to PSTR-TC-203.

# PSTR-009: Build the screen parts used only by this module

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-001, `feature/app-layout` in `testing`
- **Cites:** figma.md "Shared parts and our own"
- **Figma:** the tree rows, root card, menus, Generate level card and specification rows of section 2019:35587

## What to build

The module's own parts, built from the shared layout and components of `feature/app-layout`: the structure tree, a tree row, the project root card, the item ⋯ menu, a Generate level card and the specification rows. Also the module's service functions, Redux slice and routes. Each part has its own tests.

## Acceptance criteria

- [x] Each part matches its Figma frame, from 375 px to the frame width
- [x] Rows show the name, level label, code chip, specification chips and counts; the type icon depends on the level; the item type is the icon's tooltip
- [x] The ⋯ menu offers the entries of the README table and hides Move up on the first and Move down on the last sibling
- [x] Keyboard: every button and menu entry is reachable and works with the keyboard
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- The pages (PSTR-010 onward)

## Verification

- Parts in `frontend/src/components/project-structure/`: `StructureTree`, `StructureRootCard`, `StructureTreeRow`, `StructureItemMenu` (on the shared `RowMenu`), `GenerateLevelCard` (with `HelpTip`), `SpecificationRows`; helpers `structureTree.js`, `useIsNarrow.js`.
- Data: `services/projectStructureService.js` (one function per endpoint), `slices/projectStructureSlice.js` (load, add, edit, specifications, move with roll-back, delete, generate, publish). Route paths `projectStructureEdit` added; the routes themselves come with the pages.
- Screenshot check against Figma 2019:36237, 2019:35588, 2019:36973, 2019:37685 (2026-12-07): rows within 1 px, text styles equal; differences listed in figma.md, "Built in PSTR-009". No horizontal scroll at 375, 768, 1024, 1280 px.
- Shared files, additive only: `store.js`, `apiEndpoints.js`, `routePaths.js`, `tokens.css`, `formLooks.js` (two looks), `FormSelect.jsx` (`aside`); listed in STATUS, "Expected merge conflicts".
- Fixed while testing: the quantity field had native `min`/`max`, which blocked sending the form and would show the browser's message instead of the shared one; removed.

Test cases: PSTR-TC-125 to PSTR-TC-149.

# PSTR-009: Build the screen parts used only by this module

- **Status:** blocked
- **Module:** project-structure
- **Blocked by:** PSTR-001, `feature/app-layout` in `testing`
- **Cites:** figma.md "Shared parts and our own"
- **Figma:** the tree rows, root card, menus, Generate level card and specification rows of section 2019:35587

## What to build

The module's own parts, built from the shared layout and components of `feature/app-layout`: the structure tree, a tree row, the project root card, the item ⋯ menu, a Generate level card and the specification rows. Also the module's service functions, Redux slice and routes. Each part has its own tests.

## Acceptance criteria

- [ ] Each part matches its Figma frame, from 375 px to the frame width
- [ ] Rows show the name, level label, code chip, specification chips and counts; the type icon depends on the level; the item type is the icon's tooltip
- [ ] The ⋯ menu offers the entries of the README table and hides Move up on the first and Move down on the last sibling
- [ ] Keyboard: every button and menu entry is reachable and works with the keyboard
- [ ] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- The pages (PSTR-010 onward)

## Verification

<Filled when done.>

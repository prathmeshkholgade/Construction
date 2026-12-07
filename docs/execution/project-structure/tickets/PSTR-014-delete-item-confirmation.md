# PSTR-014: Delete an item after a confirmation

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-006, PSTR-010
- **Cites:** README "Delete"
- **Figma:** 2019:37816 (shared `Dialog`, tone "danger")

## What to build

"Delete" asks for confirmation, naming the item and counting what is removed ("1 Tower · 3 Floors · 8 Units"); confirming removes the branch from the tree.

## Acceptance criteria

- [x] The counts come from the loaded tree, per item type and level
- [x] After deleting, the tree and the counts update
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Nothing beyond the other tickets

## Verification

- `DeleteItemDialog` on the shared `Dialog` (tone "danger", small): "Delete item?", "You are about to delete 'Name'.", a red box naming the items directly below and counting the items below those, and "IMPACT:" with one `CountPill` per item type from the loaded tree, the item itself first in red. Without children: "This item has no items below it."
- "Delete" in the ⋯ menu opens it through `useStructureActions`; confirming calls `deleteItem`, which removes the branch and updates the counts. A failed delete keeps the item and shows the API's message in the dialog.
- Screenshot-checked against 2019:37816 at 1440x1024: 440x260 against Figma's 440x262 (the 12 px text has a 16 px line height token, Figma 16.5). Also checked at 375x812.

Test cases: PSTR-TC-179 to PSTR-TC-184.

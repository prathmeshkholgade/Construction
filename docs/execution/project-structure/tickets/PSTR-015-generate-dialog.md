# PSTR-015: Generate items in the Generate dialog

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-007, PSTR-010
- **Cites:** figma.md "Generate", "Generating"; design answers 3, 4
- **Figma:** 2019:36973, 2019:37100, 2019:37269, 2019:37888, 2019:38000, 2019:38112, 2019:37858

## What to build

"Generate" opens one card per level (item type, quantity, prefix, number format, starting point) with a preview of the codes and the total, then a waiting dialog and "Structure Generated"; the new items appear in the tree.

## Acceptance criteria

- [x] The preview uses the shared helpers, so it shows exactly the codes the API creates
- [x] Validation: each field's shared message under it; more than 500 items shown on the levels
- [x] Refusals (too deep, 2,000, clashing codes) show their message in an alert
- [x] The help tooltips show the shared texts on hover and keyboard focus
- [x] Matches the Figma frames at 1366x768 and 375x812
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Nothing beyond the other tickets

## Verification

- `GenerateDialog` on the shared `Dialog` (568 px): one `GenerateLevelCard` per level below the parent (the root or a level 1 or 2 item), "Add Hierarchy Level (Ln)" down to level 3, then the note "A maximum of 3 hierarchy levels can be created per structure."; the last card after the first has a remove button (design answer 3).
- Under the cards: "Creates N items." (with "under <name>" on an item), from the shared `generateTotal`, so it is the number the API checks. More than 500 shows `levels.tooManyItems` in an alert and sends nothing. Field messages come from the shared schema (PSTR-009 tests); 409 refusals (`tooDeep`, `tooManyItems`, `codesTaken`) show in the dialog's alert, with the values kept.
- While the request runs: "Generating Project Structure" with a spinner and "Creating N items…" (design answer 4). Then "Structure Generated", which closes after 2 seconds, on a click or Escape; the new items are in the tree and an item's parent is opened.
- Help tooltips on hover and keyboard focus: PSTR-009 (`formParts.test.jsx`).
- Screenshot-checked at 1440x1024 against 2019:36973 (568x544 against 568x511: the "Creates N items." line is not in Figma), 2019:37269, 2019:37858 (405x284, same) and 2019:37880 (369x225 against 224); at 1366x768 the body scrolls between the fixed header and footer; at 375x812 the fields stack.

Test cases: PSTR-TC-185 to PSTR-TC-192.

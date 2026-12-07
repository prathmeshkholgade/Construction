# PSTR-015: Generate items in the Generate dialog

- **Status:** blocked
- **Module:** project-structure
- **Blocked by:** PSTR-007, PSTR-010
- **Cites:** figma.md "Generate", "Generating"; design answers 3, 4
- **Figma:** 2019:36973, 2019:37100, 2019:37269, 2019:37888, 2019:38000, 2019:38112, 2019:37858

## What to build

"Generate" opens one card per level (item type, quantity, prefix, number format, starting point) with a preview of the codes and the total, then a waiting dialog and "Structure Generated"; the new items appear in the tree.

## Acceptance criteria

- [ ] The preview uses the shared helpers, so it shows exactly the codes the API creates
- [ ] Validation: each field's shared message under it; more than 500 items shown on the levels
- [ ] Refusals (too deep, 2,000, clashing codes) show their message in an alert
- [ ] The help tooltips show the shared texts on hover and keyboard focus
- [ ] Matches the Figma frames at 1366x768 and 375x812
- [ ] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Nothing beyond the other tickets

## Verification

<Filled when done.>

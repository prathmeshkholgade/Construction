# PSTR-007: Generate many items at once

- **Status:** ready-for-agent
- **Module:** project-structure
- **Blocked by:** PSTR-002
- **Cites:** README "Generate"; db.md "Generate"; DEC-033
- **Figma:** none (API; the dialog is PSTR-015)

## What to build

A user with `project_structure.manage` generates up to three levels below the root or below an item, with item type, quantity per parent, prefix, number format and starting point per level. All items are created in one transaction, or none.

## Acceptance criteria

- [ ] 201 with the Structure; names and codes match `generatedItem` (e.g. "Floor 01", "FL-01"); 4, 3, 5 creates 76 items with the right parents, sequence numbers and order
- [ ] Generate after existing items adds after them and continues the counter
- [ ] Validation: every rule of `generateStructureSchema` returns its shared message; more than 500 items returns 422 on `levels`
- [ ] Errors: levels below level 3 return 409 `tooDeep`; passing 2,000 items returns 409 `tooManyItems`; a clashing code returns 409 with `codesTaken` naming the codes; nothing is created in each case
- [ ] New ids are read back, not computed (test with a multi-row insert)
- [ ] Permissions: Member 403; unknown parent 404
- [ ] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- A progress percentage (one request; spinner only)

## Verification

<Filled when done.>

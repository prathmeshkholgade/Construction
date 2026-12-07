# PSTR-004: Save an item's specifications as one list

- **Status:** ready-for-agent
- **Module:** project-structure
- **Blocked by:** PSTR-002
- **Cites:** README "Specifications"; db.md "Specifications"; DEC-038
- **Figma:** none (API; the dialog is PSTR-012)

## What to build

A user with `project_structure.manage` saves the whole list of an item's specifications at once: added, changed, reordered and removed rows together. An empty list removes them all.

## Acceptance criteria

- [ ] 200 with the Item and its list in the order sent; the old rows are replaced
- [ ] Validation: more than 20 rows, empty or too long name or value, and a duplicate name (ignoring case and accents) return their shared messages on the right row
- [ ] Errors: a duplicate that reaches the database returns 422 on `specifications.<n>.name` with `specificationName.taken`
- [ ] Errors: unknown item 404; Permissions: Member 403
- [ ] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Specifications sent with a new item (PSTR-002)

## Verification

<Filled when done.>

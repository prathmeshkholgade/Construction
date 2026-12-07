# PSTR-006: Delete an item and everything below it

- **Status:** ready-for-agent
- **Module:** project-structure
- **Blocked by:** PSTR-002
- **Cites:** README "Delete"; db.md rule 4; DEC-034, DEC-036
- **Figma:** none (API; the confirmation is PSTR-014)

## What to build

A user with `project_structure.manage` deletes an item; the item, every item below it and their specifications are removed in one transaction. The answer counts what was removed per level and item type.

## Acceptance criteria

- [ ] 200 with `{ total, byLevel: [{ level, itemType, count }] }`
- [ ] A 3-level branch is removed deepest first; specifications go with their items; siblings keep their order
- [ ] Deleted sequence numbers are not given again to the next new item
- [ ] Errors: unknown item 404; Permissions: Member 403
- [ ] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Refusing a delete because of links from later modules (none exist yet)

## Verification

<Filled when done.>

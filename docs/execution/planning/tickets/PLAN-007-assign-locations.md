# PLAN-007: Assign locations to a sub-activity

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-006
- **Cites:** README "Locations", "Interfaces" (PUT `…/locations`); db.md "activity_locations", "Locks and transactions" (structure locked before links); DEC-043
- **Figma:** none (API; the dialog is PLAN-015)

## What to build

A user with `planning.manage` saves the whole list of structure items where a sub-activity takes place, from the project's published structure, at any level, up to 20. A changed list is a change to a planned field (back to Pending, new last editor); the same list again changes nothing.

## Acceptance criteria

- [ ] 200 SubActivity with `locations` in the order sent, each with `wbsId`, `name`, `itemType`, `level` and `path`; an empty list removes them all
- [ ] The structure is read with a shared lock before any link is written (no deadlock with Project Structure's delete)
- [ ] Errors: 409 `structureNotPublished` while the structure is a draft or missing; 422 `structureItemIds.<n>` `notInStructure` for an item of another project or unknown
- [ ] Validation: `structureItemIds.*` (21 items, repeated item, not a list)
- [ ] An Approved sub-activity with a changed list becomes Pending
- [ ] Permissions: Member gets 403
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Project Structure refusing to delete a linked item (PLAN-009).

## Verification


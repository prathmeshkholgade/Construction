# PLAN-009: Refuse deleting a structure item linked to sub-activities

- **Status:** ready-for-agent
- **Module:** planning (edits the Project Structure module's delete)
- **Blocked by:** PLAN-007
- **Cites:** README "Locations", "Interfaces" (Project Structure's delete); db.md "Main queries" (delete check); DEC-043; STATUS "Expected merge conflicts"
- **Figma:** none (Project Structure's existing delete confirmation shows the message)

## What to build

When someone deletes a structure item in Project Structure, and that item or an item below it is a location of any sub-activity, the delete is refused with a clear message that counts the sub-activities. Nothing is deleted. Without links the delete works as before.

## Acceptance criteria

- [ ] DELETE `/api/projects/:projectId/structure/items/:itemId` answers 409 `CONFLICT` with `planningMessages.structureItemLinked(count)`, counting distinct sub-activities linked to the branch
- [ ] The count runs under the structure lock, before any delete; nothing is removed
- [ ] Without links the existing Project Structure delete tests still pass unchanged
- [ ] Project Structure's delete confirmation shows the message in its alert (existing behaviour for 409)
- [ ] The change is additive and listed under "Expected merge conflicts" in STATUS
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Any other change to Project Structure.

## Verification


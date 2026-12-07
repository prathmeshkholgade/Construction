# PLAN-026: Import a checked schedule all or nothing

- **Status:** blocked (PLAN-Q-002)
- **Module:** planning
- **Blocked by:** PLAN-025
- **Cites:** README "Excel import"; db.md "Locks and transactions"
- **Figma:** none (API; the wizard is PLAN-027)

## What to build

The planner sends the same file again to import it. It is checked again inside one transaction under the plan lock and imported only if every row is valid: activities and sub-activities are added after the existing ones with new codes, Pending when they have dates and an organization, with the importing user as last editor.

## Acceptance criteria

- [ ] POST `…/import` answers 201 `{ activityCount, subActivityCount }`; any error answers 422 with the same row errors as the check and saves nothing
- [ ] Imported items go after the existing ones; codes continue from the counter; locations and predecessors are stored
- [ ] Two imports at once do not interleave (plan lock)
- [ ] Permissions: Member 403
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Updating existing activities from a file (not in scope).

## Verification


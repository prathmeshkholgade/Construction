# PLAN-006: Plan a sub-activity: dates, organization, person and cost

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-002
- **Cites:** README "Working days and dates", "Responsible organization and assigned person", "Estimated cost", "Approval", "Interfaces" (PUT `/sub-activities/:subActivityId`, GET `/sub-activities/:subActivityId`); C4, C5, C7; DEC-040, DEC-042, DEC-044
- **Figma:** none (API; the form is PLAN-014)

## What to build

A user with `planning.manage` saves a sub-activity's name, planned start and finish, responsible organization, assigned person and estimated cost. It becomes Pending once it has both dates and an organization, and Not planned without them. A change to a planned field of an Approved or Rejected sub-activity sends it back to Pending, and the user becomes its last editor; a save without any change changes nothing. Anyone with `projects.view` reads one sub-activity with its approval history.

## Acceptance criteria

- [ ] 200 SubActivity; status Not planned ⇔ no dates or no organization, otherwise Pending; Approved or Rejected with a changed planned field becomes Pending
- [ ] `lastEditedBy` and `lastEditedAt` change only when a planned field changes; an identical save is a 200 without change
- [ ] Validation: every `updateSubActivitySchema` message in `error.fields`, including a Sunday, one date without the other, finish before start, a person without an organization, cost rules
- [ ] 422 `responsiblePartnerId.notActive` for a partner not on this project or inactive when newly chosen; 422 `assignedPersonId.notActive` for a person not of that partner or inactive when newly chosen; an already linked organization or person that became inactive is kept (C7)
- [ ] `responsiblePartnerId` is the partner's id and is stored as the project partner (C5); changing the organization with a person of another one is refused by Joi or the service, never stored
- [ ] GET `/sub-activities/:subActivityId` answers the SubActivity detail with `approvals` newest first
- [ ] Until PLAN-019, a body with `predecessors` is answered 422 on `predecessors` with `predecessors.invalid`, so a list is never silently dropped (the stage 1 form does not send it)
- [ ] Permissions: Member gets 403 on PUT, may GET
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Locations (PLAN-007), approval (PLAN-008), predecessors (PLAN-019).

## Verification


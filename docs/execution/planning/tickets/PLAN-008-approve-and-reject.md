# PLAN-008: Approve and reject a sub-activity, keeping the history

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-006
- **Cites:** README "Approval", "Interfaces" (POST `…/approve`, `…/reject`); C2, C6; DEC-042
- **Figma:** none (API; the dialogs are PLAN-017)

## What to build

A user with `planning.approve` approves a Pending sub-activity with an optional note, or rejects it with a required reason. Nobody may decide on a sub-activity whose plan they last changed, and nobody may decide on a plan that changed after they opened it. Every decision is kept in the history with who, when and the note or reason.

## Acceptance criteria

- [ ] Approve answers 200 SubActivity detail, Approved, with a new history row (note stored as null when empty); Reject answers Rejected with the reason
- [ ] Errors, in this order: 409 `selfApproval` for the last editor; 409 `notPending` for any other status; 409 `planChanged` when `lastEditedAt` differs from the stored one
- [ ] Approve and reject do not change the last editor or `lastEditedAt`
- [ ] Validation: `reason.required`, `reason.max`, `note.max`, `note.invalid`, `lastEditedAt.invalid`
- [ ] Permissions: Super Administrator, Administrator and Project Manager may; Member gets 403
- [ ] Test cases listed in `TEST-CASES.md`, using a second user as approver

## Out of scope

- Bulk approval (out of scope of the module).

## Verification


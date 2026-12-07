# PLAN-017: Review, approve and reject a sub-activity in the dialogs

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-008, PLAN-011
- **Cites:** figma.md (Review, Approve, Reject, Self-approval; design question 10); README "Approval"; C2, C6; A3, A4
- **Figma:** 2019:40935, 2019:38221, 2019:38247

## What to build

From 👁 or the row name anyone with `projects.view` opens the review dialog: the sub-activity's summary, its locations and its approval history. An approver who did not last change the plan approves it with an optional note or rejects it with a reason; the last editor sees why they cannot. ✓ and ✕ in the table open the same Approve and Reject dialogs.

## Acceptance criteria

- [ ] Review matches 2019:40935 with the figma.md changes ("Planned Finish", "Last changed by", working days, history below the locations, the rejection reason on top for Rejected)
- [ ] Approve (2019:38221) with the optional note and Reject (2019:38247) with the required reason; both send the `lastEditedAt` that was shown
- [ ] The last editor sees "You last changed this plan, so another approver must review it." instead of the buttons
- [ ] Validation: `reason.required`, `reason.max`, `note.max` under the fields with the API's text
- [ ] 409 `notPending`, `selfApproval`, `planChanged` show in the alert; after `planChanged` the dialog reloads the sub-activity
- [ ] The row's status and history update after a success
- [ ] Buttons only with `planning.approve`; Member sees the review only
- [ ] Screenshots match; works at 1366x768 and 375x812
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Bulk approval.

## Verification


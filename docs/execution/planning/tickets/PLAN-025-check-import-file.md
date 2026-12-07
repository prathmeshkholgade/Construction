# PLAN-025: Check an uploaded schedule file row by row

- **Status:** blocked (PLAN-Q-002)
- **Module:** planning
- **Blocked by:** PLAN-024
- **Cites:** README "Excel import"; C8; DEC-046 (rows are own saves); figma.md (Import)
- **Figma:** none (API; the wizard is PLAN-027)

## What to build

A planner uploads a filled template; the server reads it and answers every error with its row, column and message, or a preview of what would be imported. Nothing is saved. A row whose dates break its predecessors is an error (DEC-046).

## Acceptance criteria

- [ ] POST `…/import/check` with a multipart `.xlsx` of at most 25 MB answers errors `[{ row, column, message }]` or a preview (activity and sub-activity counts, first rows)
- [ ] Partners, people and locations are matched in this project only; inactive or unknown ones are errors; locations need a published structure
- [ ] Rows that would pass 200 activities or 2,000 sub-activities, loops and own-save breaks are errors
- [ ] Not an `.xlsx`, too large or unreadable: the shared upload messages
- [ ] Nothing is written to the database
- [ ] Permissions: Member 403
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Saving (PLAN-026).

## Verification


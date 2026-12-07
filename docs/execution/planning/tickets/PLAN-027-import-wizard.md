# PLAN-027: Import a schedule in the Import wizard

- **Status:** blocked (PLAN-Q-002)
- **Module:** planning
- **Blocked by:** PLAN-025, PLAN-026, PLAN-011
- **Cites:** figma.md (Import, upload and file chosen; screens without a frame: check results, done; design question 12)
- **Figma:** 2019:38272, 2019:38352

## What to build

From "Import Schedule" a planner downloads the template, uploads the filled file, sees its errors per row or a preview, and imports it. Three steps: Upload, Check, Done.

## Acceptance criteria

- [ ] Upload matches 2019:38272 and 2019:38352 with the figma.md changes ("STEP 1 OF 3", "Ready to check", replace and remove the file)
- [ ] Check shows the error table (row, column, message) or the preview; "Import" only without errors
- [ ] Done: "N activities and M sub-activities imported."; the plan reloads
- [ ] Upload errors show the shared messages
- [ ] Hidden without `planning.manage`
- [ ] Screenshots match; works at 1366x768 and 375x812
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- Column mapping of other files, MS Project or Primavera.

## Verification


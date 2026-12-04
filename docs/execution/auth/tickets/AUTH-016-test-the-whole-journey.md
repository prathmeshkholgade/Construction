# AUTH-016: Test the whole journey in a real browser

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-001, AUTH-002, AUTH-003, AUTH-004, AUTH-005, AUTH-006, AUTH-007, AUTH-008, AUTH-009, AUTH-010, AUTH-011, AUTH-012, AUTH-013, AUTH-014, AUTH-015
- **Cites:** module spec "User workflows", module spec "Acceptance criteria"
- **Figma:** all pages in figma.md

## What to build

One set of browser tests proves that the pieces work together: a new user goes from sign up to the dashboard, can leave at every step and resume there, and a returning user goes straight to their projects.

## Acceptance criteria

- [ ] Sign up, verify, profile, organization, ready, project, dashboard, in one test
- [ ] Leaving at each step and logging in again resumes at that step; opening a later step by its address leads back to it
- [ ] A returning user logs in, selects a project and reaches the dashboard
- [ ] Two organizations: no page, address or request of one shows anything of the other
- [ ] Blocking a user and changing a role work on the next request, seen in the browser
- [ ] Every form shows the shared message for at least one wrong value per field, and the table in TEST-CASES.md is complete
- [ ] Every page is compared with Figma, and works at 1366x768 and 375x812 and with the keyboard only
- [ ] Every acceptance criterion of the module spec is ticked, with the test that proves it
- [ ] All suites pass twice in a row

## Out of scope

- The reviews of stage 9

## Verification

Filled when done.

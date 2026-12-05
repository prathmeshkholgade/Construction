# AUTH-016: Test the whole journey in a real browser

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-001, AUTH-002, AUTH-003, AUTH-004, AUTH-005, AUTH-006, AUTH-007, AUTH-008, AUTH-009, AUTH-010, AUTH-011, AUTH-012, AUTH-013, AUTH-014, AUTH-015
- **Cites:** module spec "User workflows", module spec "Acceptance criteria"
- **Figma:** all pages in figma.md

## What to build

One set of browser tests proves that the pieces work together: a new user goes from sign up to the dashboard, can leave at every step and resume there, and a returning user goes straight to their projects.

## Acceptance criteria

- [x] Sign up, verify, profile, organization, ready, project, dashboard, in one test
- [x] Leaving at each step and logging in again resumes at that step; opening a later step by its address leads back to it
- [x] A returning user logs in, selects a project and reaches the dashboard
- [x] Two organizations: no page, address or request of one shows anything of the other
- [x] Blocking a user and changing a role work on the next request, seen in the browser
- [x] Every form shows the shared message for at least one wrong value per field, and the table in TEST-CASES.md is complete
- [x] Every page is compared with Figma, and works at 1366x768 and 375x812 and with the keyboard only
- [x] Every acceptance criterion of the module spec is ticked, with the test that proves it
- [x] All suites pass twice in a row

## Out of scope

- The reviews of stage 9

## Verification

Built on 2026-12-05, alone in the module folder. Tests: AUTH-TC-238 to 243 in `e2e/tests/auth/journey.spec.js`.

- One test goes from sign up to the dashboard. At each step it leaves (closing the browser before the profile, the "X" after it, the sidebar on the dashboard), logs in again, lands on the open step, and checks that later addresses lead back to it. It ends as a returning user who opens the project from the list.
- Two organizations: every API answer to the browser and to the token of one is checked for the other's name, ID, email, project and location.
- Blocking and a role change are made in the database while the page is open; the next request shows the result.
- Every page has stored screenshots at the six sizes (1440, 1366x768, 1280x720, 1024, 768, 375x812); the suspended screen got its own here. Keyboard only: login, create project and log out (AUTH-TC-243), besides the keyboard tests of earlier tickets (AUTH-TC-049, 093, 155, 158, 222, 228).
- The "Field coverage" table in TEST-CASES.md lists, per form, the fields whose shared message is shown on screen; the only fields without one are lists that offer valid values only.
- The module spec's acceptance criteria are ticked, each with its tests.
- All suites passed twice in a row on 2026-12-05 (`npm run check`, then all Playwright, twice): shared 508, backend 445, frontend 266, Playwright 74 with one worker, each time.

# AUTH-005: Verify the email with a code

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-004
- **Cites:** module spec "Email verification", module spec "Endpoints", db.md "How the rules work" 8
- **Figma:** Verify email 2019:120515

## What to build

The user types or pastes the six digits and continues to the profile step. A wrong, expired or used-up code says so. A new code can be requested after a countdown.

## Acceptance criteria

- [ ] The right code verifies the email and returns the session with the next step
- [ ] A wrong code, an expired code (at exactly 10 minutes) and a code with 5 wrong attempts each give 422 on code with their own shared message
- [ ] The right code is refused after 5 wrong attempts; parallel guesses cannot pass the limit
- [ ] Only the newest code works, and only for the current email
- [ ] Resend is refused before 60 seconds and after 5 codes in an hour: 429 with Retry-After and the matching message
- [ ] Verify and resend for a verified user give 409 EMAIL_ALREADY_VERIFIED, and the page moves on to the next step
- [ ] Validation: an empty code, 5 digits and letters show the same shared message in the schema, the API response and on screen
- [ ] Six boxes: typing moves on, backspace moves back, pasting six digits fills all; a screen reader hears one named field
- [ ] The countdown comes from the server, so it is still right after a reload
- [ ] Leaving and logging in again returns to this page; "X" logs out after a confirmation
- [ ] E2E: sign up and verify; a wrong code
- [ ] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- The "Change" link (AUTH-006)

## Verification

Filled when done.

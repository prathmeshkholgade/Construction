# AUTH-005: Verify the email with a code

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-004
- **Cites:** module spec "Email verification", module spec "Endpoints", db.md "How the rules work" 8
- **Figma:** Verify email 2019:120515

## What to build

The user types or pastes the six digits and continues to the profile step. A wrong, expired or used-up code says so. A new code can be requested after a countdown.

## Acceptance criteria

- [x] The right code verifies the email and returns the session with the next step
- [x] A wrong code, an expired code (at exactly 10 minutes) and a code with 5 wrong attempts each give 422 on code with their own shared message
- [x] The right code is refused after 5 wrong attempts; parallel guesses cannot pass the limit
- [x] Only the newest code works, and only for the current email
- [x] Resend is refused before 60 seconds and after 5 codes in an hour: 429 with Retry-After and the matching message
- [x] Verify and resend for a verified user give 409 EMAIL_ALREADY_VERIFIED, and the page moves on to the next step
- [x] Validation: an empty code, 5 digits and letters show the same shared message in the schema, the API response and on screen
- [x] Six boxes: typing moves on, backspace moves back, pasting six digits fills all; a screen reader hears one named field
- [x] The countdown comes from the server, so it is still right after a reload
- [x] Leaving and logging in again returns to this page; "X" logs out after a confirmation
- [x] E2E: sign up and verify; a wrong code
- [x] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- The "Change" link (AUTH-006)

## Verification

Built on 2026-12-04. Tests: AUTH-TC-073 to 083.

- The fifth wrong attempt already answers "Too many wrong attempts", because the code is used up at that moment.
- A user without any code, or whose newest code is for another address, gets the "expired" message: it tells them what to do.
- The new access token ends when the one used for the request does, so it cannot outlive the session.
- The six boxes are a picture behind one real input. Typing, backspace, pasting, filling from the phone's messages and screen readers work as in any other field. Spaces and dashes in a pasted code are removed. A click in the middle continues at the end.
- After a refused code the field is emptied and keeps the focus.
- If the email was verified in another tab, the page gets the session again and moves on.
- Figma: positions, fonts and colors of 14 elements were measured at 1440x780 and compared with the frame. The page does not scroll at any of the six sizes.
- The "Change" link is not shown until AUTH-006 builds its page.
- Browser tests: with four at once, the first ones sometimes failed, because a sign up took up to 7 seconds. The API alone needs about 0.1 seconds for its first one, so the laptop was too busy. Now two run at once and wait up to 10 seconds. After that the whole suite passed three times in a row.

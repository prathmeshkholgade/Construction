# AUTH-006: Change the email before verifying it

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-005
- **Cites:** module spec "Email verification", db.md "How the rules work" 8, 9, figma.md "Screens without a Figma frame"
- **Figma:** none, based on Verify email 2019:120515

## What to build

Someone who made a typing mistake at sign up corrects the address from the verify email page and gets a code there. The old code and links sent to the old address stop working.

## Acceptance criteria

- [x] The new address is saved, a code is sent to it, and the verify page shows it
- [x] The old code no longer works, and open reset links are closed
- [x] An address held by an account that was never verified is taken over, and that account stops working completely
- [x] An address of a verified or blocked account gives 422 on email, and nothing changes
- [x] Entering the same address again changes nothing and sends a code, as resend does
- [x] The limits on codes count per user and per address, and a refusal changes nothing
- [x] Verifying and changing the email at the same moment never leaves an unproven address verified
- [x] A verified user gets 409 EMAIL_ALREADY_VERIFIED
- [x] Validation: an empty, invalid or taken email show the same shared message in the schema, the API response and on screen
- [x] Cancel returns to the verify page without a change
- [x] E2E: change the email and verify with the new code
- [x] UI: has no Figma frame, uses the parts and tokens of the frame it is based on, and works at 1366x768 and 375x812

## Out of scope

- Changing an email that is already verified

## Verification

Built on 2026-12-05. Tests: AUTH-TC-084 to 093.

- The service is in `email.service.js` and its two new queries in `email.repository.js`. It locks the user first, then the holder of the new address, as sign up does.
- The same address again (also in other capitals) is treated as resend: same limits, a new code, nothing else changes, and the reset links stay open.
- The code limits are checked with the user's id and the new address before anything is deleted or changed. A refusal changes nothing, also not the account that holds the address.
- The update repeats the rule (`WHERE id AND email_verified_at IS NULL AND status = 'active'`). If it finds no row, everything is rolled back and the answer is 409 `EMAIL_ALREADY_VERIFIED`. A test proves it by verifying the user after the lock.
- Only reset links that are still open (not used, not expired) are marked as used.
- Two users who change to the same new address at the same moment: one gets 200, the other 429, because the repeat finds the first one, which has just had a code for the address.
- The page starts with the current address in the field, so a typing mistake can be corrected in place.
- After "Send code" the verify page opens with "We have sent you a new code" (router state) and a new countdown. Cancel goes back without a request. Both replace the history entry, so "Back" does not return to the form.
- The "Change" link on verify email is placed as in Figma (checked with the Figma screenshot of 2019:120515). The verify email screenshots were updated for it.
- The page was checked at the six sizes, with 780 as the height (the frame it is based on). It does not scroll at any of them.
- All tests passed the first time; the race tests passed four runs in a row.

| ID | What | Type | How | Expected | File | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AUTH-TC-084 | AUTH-006: change the email | integration | New address in capitals with spaces; old access token ending in 100 s | 200 Session with the new address and `resendInSeconds` 60; one code for the new address, emailed; it verifies; the token ends with the old one | `backend/src/modules/auth/__tests__/changeEmail.routes.test.js` | pass (2026-12-05) |
| AUTH-TC-085 | AUTH-006: old code and reset links | integration | Change, then the old code; an open and a used reset link | The old code is refused, the open link is used, the used one is not changed | same | pass (2026-12-05) |
| AUTH-TC-086 | AUTH-006: same address again | integration | The current address in capitals; again after 30 s | A new code that verifies and nothing else changes; 429 `waitForCode` | same | pass (2026-12-05) |
| AUTH-TC-087 | AUTH-006: address of another account | integration | Verified holder; blocked holder; never verified holder with code, link and session; holder verified while the change waits; two users to the same address at once | 422 `email.taken` and nothing changes; the old account is deleted and its token, session, link and code stop working; one 200 and one 429 | same | pass (2026-12-05) |
| AUTH-TC-088 | AUTH-006: limits on codes | integration | 5 codes of the new address in an hour; a code of the user 10 s ago; the holder had a code 10 s ago; 5 codes of the user to other addresses | 429 with the right message and `Retry-After`; nothing changes and nobody is replaced | same | pass (2026-12-05) |
| AUTH-TC-089 | AUTH-006: verify and change at the same moment | integration | Both wait for a lock on the user, in both orders; the user verified after the lock | Never verified with the new address; verify first gives 409 to the change; change first makes the old code fail; the rule in the update rolls back with 409 | same | pass (2026-12-05) |
| AUTH-TC-090 | AUTH-006: refusals and wrong input | integration | Verified user; no login; blocked while waiting; a failing insert; missing, empty, invalid, 255-character email, unknown key | 409, 401, 401, 500 with nothing saved or sent; 422 with the shared messages | same | pass (2026-12-05) |
| AUTH-TC-091 | AUTH-006: change email page and "Change" link | component | Send a new address; Cancel; empty and invalid email; taken; too many codes; no connection; verified in another tab; "X"; "Change" on verify email | Verify page with the new address and "code sent"; no request on Cancel or a wrong input; the shared message under the field; the API's message in an alert; next step | `frontend/src/pages/auth/ChangeEmail/__tests__/ChangeEmail.test.jsx`, `frontend/src/pages/auth/VerifyEmail/__tests__/VerifyEmail.test.jsx` | pass (2026-12-05) |
| AUTH-TC-092 | AUTH-006: change, verify, and same messages in the form and the API | e2e | Change and verify with the emailed code, then log in with both addresses; Cancel; empty, invalid and taken email on the page and with PATCH | Profile step; the old address no longer logs in; nothing changes on Cancel; the same text in both | `e2e/tests/auth/changeEmail.spec.js` | pass (2026-12-05) |
| AUTH-TC-093 | AUTH-006: look of the change email page | e2e | The six sizes, with 1440x780; verify email again with the "Change" link | No sideways or vertical scroll, and same as the stored screenshots | same, `e2e/tests/auth/verifyEmail.spec.js` | pass (2026-12-05) |

Not tested: real SMTP (emails are written to files in tests), and other browsers than Chromium.

## Differences from Figma

- The page has no frame. It uses the layout, heading, text, field, button and "X" of verify email. "Cancel" is an outline button below "Send code".

## Requests for the module session

- Copy the rows above into `TEST-CASES.md` and update the board and STATUS.
- `figma.md`: in the Verify email row, "comes with AUTH-006" can become "built (AUTH-006)".

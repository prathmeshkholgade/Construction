# AUTH-007: Reset a forgotten password

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-003, AUTH-004
- **Cites:** module spec "Password reset", module spec "Rate limits", db.md "How the rules work" 13, 14, figma.md "Screens without a Figma frame"
- **Figma:** none, based on Log in 2019:120234 and Verify email 2019:120515

## What to build

A user who forgot the password asks for a link by email, sets a new password and logs in with it. Every device is logged out. Nobody can find out through this page whether an account exists.

## Acceptance criteria

- [x] The reply is the same for a known, unknown, blocked and unverified address, and does not wait for the email to be sent
- [x] The link uses APP_URL, is valid for 30 minutes (refused at exactly 30) and works once; only a hash of its token is stored
- [x] A second request within 60 seconds sends no second email and gives the same reply
- [x] An unverified user can reset the password, and the email stays unverified
- [x] A reset ends every session, closes all other open links, and the old password no longer works
- [x] Using the same link twice at the same moment succeeds once
- [x] An unknown, used or expired link gives 400 RESET_LINK_INVALID, and the page offers a new one
- [x] The 21st request for a link from an IP address in an hour, and the 21st check or reset in 15 minutes, give 429 with Retry-After
- [x] The token is never in API addresses or logs, and is removed from the address bar once the page has read it
- [x] Validation: email, password and confirm password show the same shared message in the schema, the API response and on screen
- [x] All five screens work: ask, sent with resend after 60 seconds, new password, invalid link, success
- [x] E2E: the whole flow, and an expired link
- [x] UI: has no Figma frame, uses the parts and tokens of the frame it is based on, and works at 1366x768 and 375x812

## Out of scope

- Changing the password while logged in (no Figma screen)

## Verification

Built on 2026-12-05. Tests: AUTH-TC-094 to 108.

- Asking for a link follows db.md rule 14: the user is read with `FOR UPDATE`, a blocked or unknown user stops there, and a link younger than 60 seconds stops it too. The email is handed to `sendInBackground` after the commit. Every case answers 200 `null`, with no `Retry-After`.
- Using a link reads it by hash, locks the user, then reads the link again with `FOR UPDATE`. So two uses at the same moment succeed once, and a block that comes first wins. The new hash is made before the transaction, so bcrypt does not hold the locks.
- A reset sets `used_at` on every open link of the user (this one too) and ends every session with `endAllSessions`. It does not touch `email_verified_at` and returns no cookie.
- Checking a link only reads; it does not use the link.
- A token in a wrong form is a 422 on `token` (shared schema), not a 400. The page treats both as "Link Not Valid". Such requests are not counted by the limit, because validation runs first.
- The email has only the link, the validity and a fixed text: nothing that a person typed.
- The token is only in POST bodies. The page reads it from the address once and moves it to the history state (`navigate(pathname, { replace: true, state: { token } })`), so the address bar shows `/reset-password` and a reload still works. In development React runs effects twice; a ref makes sure the link is checked once.
- The "sent" screen counts down 60 seconds on the page, because the API answers the same while it sends nothing. A resend within the minute is answered and ignored by the API anyway.
- Not as expected: in Playwright, `page.goto` to the same address as the current one keeps the history state, so the token came back. The look test opens a wrong-form link instead.
- Frontend tests were written right after the pages, not before them. The backend tests were red first (16 of 32 failed against the stubs).
- Rate limits are counted per API process. The whole browser suite uses 8 of the 20 checks and resets per 15 minutes; later tests should keep within that.
- Not tested: the time of the reply. An unknown address answers without the insert, so it can be a few milliseconds faster. Logs: pino-http does not log bodies and the logger already hides `*.token`; no test reads the logs.
- Checks on 2026-12-05: `npm test -w shared` 508 passed, `npm test -w backend -- --maxWorkers=2` 235 passed, `npm test -w frontend` 136 passed, `npx eslint .` clean, `prettier --check` on the changed folders clean, `npm run build` passed, the whole Playwright suite 35 passed.

| ID | What | Type | How | Expected | File | Result |
| -- | ---- | ---- | --- | -------- | ---- | ------ |
| AUTH-TC-094 | AUTH-007: ask for a link | integration | A known address in capitals with spaces | 200 `null`; one email with `APP_URL/reset-password?token=`, no name in it; only the hash stored; valid 30 minutes | `backend/src/modules/auth/__tests__/passwordReset.routes.test.js` | pass (2026-12-05) |
| AUTH-TC-095 | AUTH-007: the same reply for every address | integration | A known, a blocked, an unverified and an unknown address | The same status, body and headers; an email only for the known and the unverified one | same | pass (2026-12-05) |
| AUTH-TC-096 | AUTH-007: the reply does not wait for the email | integration | A mail server that never answers | 200 at once; the email is handed over after the link was committed | same | pass (2026-12-05) |
| AUTH-TC-097 | AUTH-007: one email a minute | integration | A second request 1 ms before and at 60 s; three requests at once | Same reply and no second link before 60 s, a second one at 60 s; one link and one email for three at once | same | pass (2026-12-05) |
| AUTH-TC-098 | AUTH-007: limit on asking | integration | 20 requests from one IP address, a wrong one, then the 21st | The 21st gets 429 with `Retry-After` of about an hour; the 422 is not counted | same | pass (2026-12-05) |
| AUTH-TC-099 | AUTH-007: wrong input when asking | integration | Empty, missing and wrong email; an extra field | 422 with the shared messages | same | pass (2026-12-05) |
| AUTH-TC-100 | AUTH-007: check a link | integration | An open link twice; unknown, used, expired, of a blocked user; 1 ms before and at exactly 30 minutes; a token in a wrong form | 200 and the link stays open; 400 `RESET_LINK_INVALID`; works, then refused (also the reset); 422 on `token` with the link message | same | pass (2026-12-05) |
| AUTH-TC-101 | AUTH-007: reset | integration | A user with two sessions and an older open link; an unverified user | New password works, the old one fails; every session ends; every link is used, the link works once; the unverified user can reset and stays unverified | same | pass (2026-12-05) |
| AUTH-TC-102 | AUTH-007: links that must not work | integration | The same link twice at once; unknown, used, expired, blocked; blocked while the reset waits for the lock | Once 200 and once 400; 400 and the password is unchanged | same | pass (2026-12-05) |
| AUTH-TC-103 | AUTH-007: limit on links, and wrong input when resetting | integration | 10 checks and 10 resets, a wrong one, then a reset and a check; empty, short, no number, too long, not matching, bad token, extra field | 429 with `Retry-After` of about 15 minutes; 422 with the shared messages, and the link stays open | same | pass (2026-12-05) |
| AUTH-TC-104 | AUTH-007: forgot password page | component | Right email; empty and wrong email; field error of the API; too many requests; no connection; resend after 60 s; refused resend; "Change"; logged in | "Check Your Email" with the address; the shared message at the field; message above the form; countdown 1:00 to "Resend Link"; the form again with the email | `frontend/src/pages/auth/ForgotPassword/__tests__/ForgotPassword.test.jsx` | pass (2026-12-05) |
| AUTH-TC-105 | AUTH-007: reset password page | component | Link in the address; five wrong password pairs; field error of the API; too many requests; refused, wrong form or missing token; link refused at the reset; no connection | Token leaves the address, success page and the session of this browser is gone; the shared messages at the fields; "Link Not Valid" with "Request a New Link"; "Try Again" works | `frontend/src/pages/auth/ResetPassword/__tests__/ResetPassword.test.jsx` | pass (2026-12-05) |
| AUTH-TC-106 | AUTH-007: the whole reset | e2e | Ask, open the link from the email, reload, set a new password, sign in with the old and the new one | The token leaves the address bar and the form stays after a reload; success page; the old password fails, the new one works | `e2e/tests/auth/resetPassword.spec.js` | pass (2026-12-05) |
| AUTH-TC-107 | AUTH-007: expired link, and the same messages in the forms and the API | e2e | A link whose `expires_at` is set to now; two wrong emails and four wrong password pairs, on screen and posted to the API | "Link Not Valid", and "Request a New Link" opens the form; the same text in both | same | pass (2026-12-05) |
| AUTH-TC-108 | AUTH-007: look of the five screens | e2e | Ask, sent, new password, link not valid, success at the six sizes, with 1440x780 | No scrolling, and same as the stored screenshot | same | pass (2026-12-05) |

### Screens without Figma

- All five use the split `AuthLayout` with one brand text, the Log in heading and text styles, `FormInput`, `FormPassword`, `Button` (large), `Alert` and tokens only.
- Ask: "Forgot Password?", work email, "Send Reset Link", "Back to Sign In".
- Sent: "Check Your Email", the same text for every address, the address in a panel like the "Sent to" panel of Verify email (labelled "Email", because nothing may say that it was sent), with a "Change" button, and "Resend Link" after a countdown, like ResendCode.
- New password: "Set a New Password", new password and confirm password, "Reset Password".
- Link not valid: the `RESET_LINK_INVALID` message and "Request a New Link".
- Success: "Password Changed", a short text and "Sign In".
- Screenshots of all five at the six sizes were looked at: nothing overlaps, nothing scrolls.

### Requests for the module session

- Copy the rows above into `docs/execution/auth/TEST-CASES.md`, and add "Forgot and reset password" to its parity table (schema tests in `shared/src/schemas/__tests__/`, AUTH-TC-099, 103, 104, 105, 107).
- Module README, Interfaces: add the password reset to "Built so far".
- figma.md: mark the five reset screens as built.
- Board and STATUS: AUTH-007 done.

# AUTH-003: Stay logged in, and end sessions safely

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-002
- **Cites:** module spec "Sessions", module spec "Endpoints", db.md "How the rules work" 7, 13, figma.md "States without a Figma frame"
- **Figma:** none (states only)

## What to build

A reload or a new tab keeps the user logged in until the session ends: 30 days with "Remember this device", otherwise when the browser closes and at most 24 hours. A refresh token that is used again later ends its session. The user can be logged out on every device at once.

## Acceptance criteria

- [x] Refresh replaces the token and returns the session object; the end date of the session never moves
- [x] With "Remember this device" the cookie lasts 30 days; without it the cookie has no end date and the server refuses it after 24 hours
- [x] A session is refused at exactly its end time, and accepted just before it
- [x] A replaced token used within 10 seconds gives a new access token and no cookie; used later, it ends the session and gives 401
- [x] Two refreshes at the same moment both succeed and leave one usable token
- [x] An access token never outlives its session
- [x] Refresh of a blocked user gives 401; a refused refresh clears the cookie
- [x] Log out from all devices ends every session of the user and of nobody else; a login with the old password that is still running fails
- [x] App start shows a checking state, then the right page; nobody sees a flash of the login page
- [x] An expired access token is refreshed once and the request is repeated; several at once cause one refresh
- [x] When the session has ended, the login page shows "Your session has ended. Please log in again"
- [x] Pages for logged-in users send others to login and back to the same page afterwards; addresses outside the app are ignored
- [x] JWT_REFRESH_EXPIRES_IN and the signed refresh token are gone from code, settings and docs (done in AUTH-002)
- [x] E2E: reload keeps the login, and an ended session leads to login with the message

## Out of scope

- A button for "Log out from all devices" (no Figma screen has one)
- A list of devices

## Verification

Done on 2026-12-04. Tests: AUTH-TC-057 to 063.

- A refused refresh cookie gives the new code `SESSION_ENDED` (401) with the approved message. A request without a cookie stays `UNAUTHORIZED`. Otherwise the page could not tell a new visitor from someone whose session ended.
- "A login with the old password that is still running fails" is proved by AUTH-TC-041 and the lock on the user's row. Log out from all devices does not change the password, so a login that finishes after it is a new, valid session.
- Without a connection, or with a server error, the user is not logged out. At app start the page offers "Try again".
- The browser writes the 401 of a visitor's first request to its console. This is normal.
- During the work, 3 of about 40 runs of the backend tests had one or two tests that took longer than 5 seconds. They were in three files, and one test was slow twice. While MySQL was watched for 14 runs it showed no long lock waits or slow queries, but none of those runs failed, so the cause is not proved. The limit per test is now 15 seconds.

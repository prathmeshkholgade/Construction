# AUTH-003: Stay logged in, and end sessions safely

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-002
- **Cites:** module spec "Sessions", module spec "Endpoints", db.md "How the rules work" 7, 13, figma.md "States without a Figma frame"
- **Figma:** none (states only)

## What to build

A reload or a new tab keeps the user logged in until the session ends: 30 days with "Remember this device", otherwise when the browser closes and at most 24 hours. A refresh token that is used again later ends its session. The user can be logged out on every device at once.

## Acceptance criteria

- [ ] Refresh replaces the token and returns the session object; the end date of the session never moves
- [ ] With "Remember this device" the cookie lasts 30 days; without it the cookie has no end date and the server refuses it after 24 hours
- [ ] A session is refused at exactly its end time, and accepted just before it
- [ ] A replaced token used within 10 seconds gives a new access token and no cookie; used later, it ends the session and gives 401
- [ ] Two refreshes at the same moment both succeed and leave one usable token
- [ ] An access token never outlives its session
- [ ] Refresh of a blocked user gives 401; a refused refresh clears the cookie
- [ ] Log out from all devices ends every session of the user and of nobody else; a login with the old password that is still running fails
- [ ] App start shows a checking state, then the right page; nobody sees a flash of the login page
- [ ] An expired access token is refreshed once and the request is repeated; several at once cause one refresh
- [ ] When the session has ended, the login page shows "Your session has ended. Please log in again"
- [ ] Pages for logged-in users send others to login and back to the same page afterwards; addresses outside the app are ignored
- [x] JWT_REFRESH_EXPIRES_IN and the signed refresh token are gone from code, settings and docs (done in AUTH-002)
- [ ] E2E: reload keeps the login, and an ended session leads to login with the message

## Out of scope

- A button for "Log out from all devices" (no Figma screen has one)
- A list of devices

## Verification

Filled when done.

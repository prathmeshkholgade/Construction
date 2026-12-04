# AUTH-007: Reset a forgotten password

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-003, AUTH-004
- **Cites:** module spec "Password reset", module spec "Rate limits", db.md "How the rules work" 13, 14, figma.md "Screens without a Figma frame"
- **Figma:** none, based on Log in 2019:120234 and Verify email 2019:120515

## What to build

A user who forgot the password asks for a link by email, sets a new password and logs in with it. Every device is logged out. Nobody can find out through this page whether an account exists.

## Acceptance criteria

- [ ] The reply is the same for a known, unknown, blocked and unverified address, and does not wait for the email to be sent
- [ ] The link uses APP_URL, is valid for 30 minutes (refused at exactly 30) and works once; only a hash of its token is stored
- [ ] A second request within 60 seconds sends no second email and gives the same reply
- [ ] An unverified user can reset the password, and the email stays unverified
- [ ] A reset ends every session, closes all other open links, and the old password no longer works
- [ ] Using the same link twice at the same moment succeeds once
- [ ] An unknown, used or expired link gives 400 RESET_LINK_INVALID, and the page offers a new one
- [ ] The 21st request for a link from an IP address in an hour, and the 21st check or reset in 15 minutes, give 429 with Retry-After
- [ ] The token is never in API addresses or logs, and is removed from the address bar once the page has read it
- [ ] Validation: email, password and confirm password show the same shared message in the schema, the API response and on screen
- [ ] All five screens work: ask, sent with resend after 60 seconds, new password, invalid link, success
- [ ] E2E: the whole flow, and an expired link
- [ ] UI: has no Figma frame, uses the parts and tokens of the frame it is based on, and works at 1366x768 and 375x812

## Out of scope

- Changing the password while logged in (no Figma screen)

## Verification

Filled when done.

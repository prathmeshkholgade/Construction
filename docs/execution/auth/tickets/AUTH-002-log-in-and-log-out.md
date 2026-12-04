# AUTH-002: Log in and log out

- **Status:** in-progress
- **Module:** auth
- **Blocked by:** AUTH-001
- **Cites:** module spec "Endpoints", module spec "Session object", module spec "Rate limits", db.md "How the rules work" 7, 10, DEC-002, DEC-012
- **Figma:** Log in 2019:120234

## What to build

A person with an account logs in with email and password, and reaches the first unfinished onboarding step or the project list. Logging out ends the session on the server too. Wrong passwords, blocked accounts and too many attempts give a clear message.

## Acceptance criteria

- [x] Login returns the session object and sets the refresh cookie: httpOnly, only for auth paths, secure in production
- [x] The access token carries the user and the active organization, without roles; the organization is the one used last, and suspended ones are skipped
- [x] nextStep is tested for each case: email not verified, no profile, no organization, finished
- [x] An unknown email and a wrong password give the same 401 INVALID_CREDENTIALS, and both run a password comparison, so the response time does not tell them apart
- [x] A blocked user gets 403 ACCOUNT_BLOCKED with the right password, and INVALID_CREDENTIALS with a wrong one
- [x] A login whose password was changed, or whose user was blocked, while it was running is refused
- [x] The 11th failed login for an email and IP address, and the 101st for an IP address, within 15 minutes gives 429 with Retry-After; successful logins do not count
- [x] Permissions: each request with a token reads the user again, and a blocked or deleted user gets 401 at once
- [x] Logout ends the session, clears the cookie, and also succeeds when the session had already ended
- [x] Passwords and tokens never appear in logs; refresh tokens are stored only as a hash
- [ ] Validation: an empty or invalid email and an empty password show the same shared message in the schema, the API response and on screen
- [ ] The Google and Apple buttons show "This sign-in option is not available yet"
- [ ] E2E: log in, wrong password, log out
- [ ] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- Staying logged in after a reload, and how long sessions last (AUTH-003)
- Forgot password (AUTH-007)
- The onboarding pages and the project list; a placeholder is shown until their tickets

## Verification

The API is done (2026-12-04), built before AUTH-001 because it needs no screen: AUTH-TC-038 to 045. The login page, its tests and the browser test follow after AUTH-001.

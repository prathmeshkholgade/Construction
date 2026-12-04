# AUTH-004: Sign up and get a verification code by email

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-002
- **Cites:** module spec "Account and names", module spec "Email verification", module spec "Rate limits", db.md "How the rules work" 8, 9, DEC-005
- **Figma:** Sign up 2019:120356

## What to build

A new person creates an account and gets a six-digit code by email. They are logged in with a limited session and land on the verify email page. Someone who signs up with an address that was never verified replaces that old account.

## Acceptance criteria

- [ ] Sign up creates the user, the code and the session together, or nothing at all
- [ ] The full name is split: "Asha Devi Rao" becomes "Asha Devi" and "Rao"; "Asha" leaves the last name empty
- [ ] The code is valid for 10 minutes and stored only as an HMAC with VERIFICATION_CODE_SECRET; the API does not start without this setting
- [ ] The email is sent after the data is saved. If sending fails, the account stays, the failure is logged without the code, and the user can resend
- [ ] An account that was never verified is replaced: its password, codes, sessions, reset links and access tokens stop working
- [ ] A verified or blocked account is never replaced: 422 on email with "An account with this email already exists"
- [ ] The session object has resendInSeconds while the email is not verified, also after log in
- [ ] The limits on codes also count for the address: signing up again within 60 seconds, or after 5 codes in an hour, gives 429 and changes nothing
- [ ] Two sign ups with the same address at the same moment leave one account
- [ ] The 21st sign up from an IP address within an hour gives 429 with Retry-After
- [ ] Validation: every rule of every sign up field shows the same shared message in the schema, the API response and on screen
- [ ] Automated tests never send real email; they use a fake and read the code from it
- [ ] Manual: one real email is sent with the SMTP settings to an address the product owner gives, and arrives
- [ ] E2E: sign up, and an address that is taken
- [ ] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- Entering the code and resend (AUTH-005)
- Changing the email (AUTH-006)
- Working Google and Apple sign-in

## Note

The product owner still has to name the address for the one real email. Everything else can be built without it.

## Verification

Filled when done.

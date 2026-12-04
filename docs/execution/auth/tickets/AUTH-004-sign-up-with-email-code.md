# AUTH-004: Sign up and get a verification code by email

- **Status:** ready-for-human
- **Module:** auth
- **Blocked by:** AUTH-002
- **Cites:** module spec "Account and names", module spec "Email verification", module spec "Rate limits", db.md "How the rules work" 8, 9, DEC-005
- **Figma:** Sign up 2019:120356

## What to build

A new person creates an account and gets a six-digit code by email. They are logged in with a limited session and land on the verify email page. Someone who signs up with an address that was never verified replaces that old account.

## Acceptance criteria

- [x] Sign up creates the user, the code and the session together, or nothing at all
- [x] The full name is split: "Asha Devi Rao" becomes "Asha Devi" and "Rao"; "Asha" leaves the last name empty
- [x] The code is valid for 10 minutes and stored only as an HMAC with VERIFICATION_CODE_SECRET; the API does not start without this setting
- [x] The email is sent after the data is saved. If sending fails, the account stays, the failure is logged without the code, and the user can resend
- [x] An account that was never verified is replaced: its password, codes, sessions, reset links and access tokens stop working
- [x] A verified or blocked account is never replaced: 422 on email with "An account with this email already exists"
- [x] The session object has resendInSeconds while the email is not verified, also after log in
- [x] The limits on codes also count for the address: signing up again within 60 seconds, or after 5 codes in an hour, gives 429 and changes nothing
- [x] Two sign ups with the same address at the same moment leave one account
- [x] The 21st sign up from an IP address within an hour gives 429 with Retry-After
- [x] Validation: every rule of every sign up field shows the same shared message in the schema, the API response and on screen
- [x] Automated tests never send real email; they use a fake and read the code from it
- [ ] Manual: one real email is sent with the SMTP settings to an address the product owner gives, and arrives
- [x] E2E: sign up, and an address that is taken
- [x] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- Entering the code and resend (AUTH-005)
- Changing the email (AUTH-006)
- Working Google and Apple sign-in

## Note

Built and tested. Only the product owner can see whether the one real email arrived in the inbox (not in spam). Then the ticket is done.

## Verification

Built on 2026-12-04. Tests: AUTH-TC-064 to 072.

- Real email: on 2026-12-04 the SMTP server accepted one email with a code, sent by the same code that the API uses. The code in it belongs to no account.
- With `NODE_ENV=test` the API refuses to start with real email settings. Tests write emails to a folder and read the code from there.
- The email has nothing that the person typed, such as the name. Otherwise anyone could sign up with a stranger's address and send them a text of their choice in our name.
- Figma: positions of 12 elements were measured at 1440x830 and are within 0.5 px, except the width of the "Sign In" text.
- The page scrolls at 1280x720 and 375x812, because the form is higher than the window. At the other four sizes it does not.
- Two sign ups with the same address at the same moment: one gets the account, the other a 429, because a code was just sent.

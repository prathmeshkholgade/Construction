# AUTH-006: Change the email before verifying it

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-005
- **Cites:** module spec "Email verification", db.md "How the rules work" 8, 9, figma.md "Screens without a Figma frame"
- **Figma:** none, based on Verify email 2019:120515

## What to build

Someone who made a typing mistake at sign up corrects the address from the verify email page and gets a code there. The old code and links sent to the old address stop working.

## Acceptance criteria

- [ ] The new address is saved, a code is sent to it, and the verify page shows it
- [ ] The old code no longer works, and open reset links are closed
- [ ] An address held by an account that was never verified is taken over, and that account stops working completely
- [ ] An address of a verified or blocked account gives 422 on email, and nothing changes
- [ ] Entering the same address again changes nothing and sends a code, as resend does
- [ ] The limits on codes count per user and per address, and a refusal changes nothing
- [ ] Verifying and changing the email at the same moment never leaves an unproven address verified
- [ ] A verified user gets 409 EMAIL_ALREADY_VERIFIED
- [ ] Validation: an empty, invalid or taken email show the same shared message in the schema, the API response and on screen
- [ ] Cancel returns to the verify page without a change
- [ ] E2E: change the email and verify with the new code
- [ ] UI: has no Figma frame, uses the parts and tokens of the frame it is based on, and works at 1366x768 and 375x812

## Out of scope

- Changing an email that is already verified

## Verification

Filled when done.

# AUTH-015: Delete old codes, reset links and sessions

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** None (can start immediately)
- **Cites:** module spec "Data", db.md "How the rules work" 13, DEC-008
- **Figma:** none

## What to build

A script that runs once a day deletes verification codes, reset links and sessions 30 days after they expired or were revoked. It never touches a session that still works.

## Acceptance criteria

- [ ] Deletes codes, links and sessions that expired or were revoked more than 30 days ago; the tokens of a session go with it
- [ ] Keeps everything at exactly 30 days and younger, whichever of expiry and revocation came first
- [ ] Never deletes an active session, however old, nor its replaced tokens
- [ ] Works in batches, and a second run at the same moment does no harm
- [ ] Logs only the numbers of deleted rows, and ends with an error code when it fails
- [ ] Tests use the test database only; the script is never run on construction_auth without asking
- [ ] The docs say how to run it, and that hosting has to schedule it

## Out of scope

- The schedule itself (hosting is not decided)
- Deleting users, organizations or projects

## Verification

Filled when done.

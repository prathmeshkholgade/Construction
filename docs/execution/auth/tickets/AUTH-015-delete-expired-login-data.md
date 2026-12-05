# AUTH-015: Delete old codes, reset links and sessions

- **Status:** done
- **Module:** auth
- **Blocked by:** None (can start immediately)
- **Cites:** module spec "Data", db.md "How the rules work" 13, DEC-008
- **Figma:** none

## What to build

A script that runs once a day deletes verification codes, reset links and sessions 30 days after they expired or were revoked. It never touches a session that still works.

## Acceptance criteria

- [x] Deletes codes, links and sessions that expired or were revoked more than 30 days ago; the tokens of a session go with it
- [x] Keeps everything at exactly 30 days and younger, whichever of expiry and revocation came first
- [x] Never deletes an active session, however old, nor its replaced tokens
- [x] Works in batches, and a second run at the same moment does no harm
- [x] Logs only the numbers of deleted rows, and ends with an error code when it fails
- [x] Tests use the test database only; the script is never run on construction_auth without asking
- [x] The docs say how to run it, and that hosting has to schedule it

## Out of scope

- The schedule itself (hosting is not decided)
- Deleting users, organizations or projects

## Verification

Built on 2026-12-05, alone in the module folder. Tests: AUTH-TC-230 to 237.

- `cleanup.repository.js` finds and deletes the old rows; `cleanup.service.js` (`deleteExpiredLoginData`, `runCleanup`) works table by table in batches of 500. Each batch is its own READ COMMITTED transaction through `inTransaction` (deadlocks are retried): it reads the ids, then deletes by id with the time condition repeated, so a row another run already deleted counts 0 and a second run at the same time does no harm.
- The 30 days count from the earlier of expiry and revocation (`expires_at < cutoff OR ended_at/used_at < cutoff`, db.md 13); a row exactly at the cutoff is kept. A session's refresh tokens go with it through the foreign key (ON DELETE CASCADE); an active session and its replaced tokens are never deleted.
- `backend/src/scripts/cleanupLoginData.js`, run with `npm run cleanup -w backend`: connects with the database of `NODE_ENV`, logs only the numbers deleted per table, and ends with exit code 1 when it fails (logged with the usual redaction of SQL values).
- The tests use times in 2001 so they never count or delete rows of other test files, and run only on `construction_auth_test`. The script was not run on `construction_auth`.
- Docs: `docs/ARCHITECTURE.md` "Scheduled jobs" (how to run it, that hosting must schedule it, and the warning about shared databases), the command in `CLAUDE.md`, and `backend/src/scripts/` in `.claude/rules/backend.md`. No index was added on the time columns (db.md: only if it turns out to be slow).
- Also: with every frontend test file running at once, two tests that wait for the next page (verify email, profile) failed twice in a row after 1 s, and passed alone. `frontend/src/test/setup.js` now lets `findBy` and `waitFor` wait 5 s; two full runs and `npm run check` then passed.

# Auth test cases

Every test written for this module, how it was tested and the latest result. One row per group of cases. Tickets are written in Stage 5, so these rows belong to Stage 3 (Database).

`S` is `backend/src/models/__tests__/schema.test.js` and `C` is `backend/src/models/__tests__/constraints.test.js`. Both run against `construction_auth_test` on MySQL 8.0.45, which `npm test -w backend` migrates and seeds first. Every case in `C` runs in a transaction that is rolled back.

| ID | What is tested | Type | How it was tested (steps / input) | Expected result | Test file | Result (date) |
| -- | -------------- | ---- | --------------------------------- | --------------- | --------- | ------------- |
| AUTH-TC-001 | One model per table | integration | Table list of the database | Same as the models | S | pass (2026-12-04) |
| AUTH-TC-002 | Columns of all 11 tables | integration | Type, length, ENUM values, null, default and primary key, read from the database | Same as the model | S | pass (2026-12-04) |
| AUTH-TC-003 | Indexes | integration | Name, columns, order and uniqueness | Same as the models | S | pass (2026-12-04) |
| AUTH-TC-004 | Foreign keys | integration | Target, ON DELETE and ON UPDATE | Same as both sides of each association | S | pass (2026-12-04) |
| AUTH-TC-005 | Character sets | integration | Collation of every text column | utf8mb4, and ascii only where db.md says so | S | pass (2026-12-04) |
| AUTH-TC-006 | User email | integration | Same email in capitals; 254 and 255 characters | Refused as duplicate; accepted; refused | C | pass (2026-12-04) |
| AUTH-TC-007 | User defaults and status | integration | Only an email and a first name; status `deleted` | Active, unverified, no password; refused | C | pass (2026-12-04) |
| AUTH-TC-008 | Phone and profile checks | integration | Country without number and the reverse; complete profile without a last name or phone | Refused by `chk_users_phone` and `chk_users_profile` | C | pass (2026-12-04) |
| AUTH-TC-009 | Replacing an account that was never verified | integration | Account with a session, refresh token, reset link and code; delete it, then create one with the same email | Session, token and link are gone; the code has no user; the new account has a new id and no codes | C | pass (2026-12-04) |
| AUTH-TC-010 | The delete statement in db.md skips verified and blocked accounts | integration | The same delete | No row deleted, the session is still there | C | pass (2026-12-04) |
| AUTH-TC-011 | Exact expiry | integration | Expiry at .123 s, compared at .122 and .123, through the model and through raw SQL with `bind` | Valid, then expired | C | pass (2026-12-04) |
| AUTH-TC-012 | Token hashes and code attempts | integration | The same hash twice; a sixth failed attempt | Refused | C | pass (2026-12-04) |
| AUTH-TC-013 | Deleting the active organization of a session | integration | Delete an organization without records | The session stays, without an organization | C | pass (2026-12-04) |
| AUTH-TC-014 | Role names | integration | `member` as a second built-in role; the same custom name in two organizations and twice in one | Refused; accepted; refused | C | pass (2026-12-04) |
| AUTH-TC-015 | Memberships | integration | A second role in the same organization; a custom role of another organization with each possible scope; their own custom role | Refused; refused; accepted | C | pass (2026-12-04) |
| AUTH-TC-016 | Deleting roles and permissions | integration | A role with and without a member; a permission that a role has | Refused, then deleted with its permission list; refused | C | pass (2026-12-04) |
| AUTH-TC-017 | Project defaults and value | integration | Highest value 9999999999999.99 | Planning, 0%, INR, exact value | C | pass (2026-12-04) |
| AUTH-TC-018 | Project checks | integration | Value 0 and -1, completion before start, progress 101; then 0.01, same day, 100 | Refused; accepted | C | pass (2026-12-04) |
| AUTH-TC-019 | Project code number | integration | The same number in two organizations, and twice in one | Accepted; refused | C | pass (2026-12-04) |
| AUTH-TC-020 | Project creator | integration | NULL, a user that does not exist, deleting the creator | Refused; the user can be deleted once the project is gone | C | pass (2026-12-04) |
| AUTH-TC-021 | Business records block a delete | integration | Delete an owner, a user with a membership, and an organization with a member, project or custom role | Refused | C | pass (2026-12-04) |
| AUTH-TC-022 | Associations | integration | Load a membership, a user and a project with everything linked to them | The right rows under each alias | C | pass (2026-12-04) |
| AUTH-TC-023 | Seeded roles and permissions | integration | Read the built-in roles | Exactly the table in db.md; Super Administrator has every permission | C | pass (2026-12-04) |
| AUTH-TC-024 | The schema tests notice drift | manual | Changed a length, an index name and a delete rule in the Project model, one run each side | The matching test failed each time; the model was restored | - | pass (2026-12-04) |
| AUTH-TC-025 | Cleanup conditions in db.md | manual | Seven sessions in a transaction that was rolled back: active, old but active, and expired or ended 2 to 31 days ago | Only those expired or ended more than 30 days ago were deleted, with their tokens | - | pass (2026-12-04) |
| AUTH-TC-026 | Backend tests without database settings | manual | `npm test -w backend` with an empty `DB_USER` | Stops at once with a message that names `backend/.env` | - | pass (2026-12-04) |
| AUTH-TC-027 | Migrations up, down and up, then the seeder | manual | On `construction_auth_test`: undo the seeder, undo all 11 migrations one at a time (`npm run db:migrate:undo`), migrate, seed, seed again | After down no table is left; after up the schema is identical (`SHOW CREATE TABLE` of every table); 4 roles, 7 permissions and 17 links; the second seed adds nothing | - | pass (2026-12-04) |
| AUTH-TC-028 | The isolation level rule in db.md | manual | Four sign ups with different emails at the same moment, in transactions that were rolled back | Default level: 3 of 4 deadlock. READ COMMITTED: all succeed | - | pass (2026-12-04) |
| AUTH-TC-029 | Email on sign up, login, change email and forgot password | unit | Spaces and capitals, 254 and 255 characters, empty, no domain, letters outside ASCII, a line break | Cleaned, or the exact shared message | `shared/src/schemas/__tests__/auth.schema.test.js` | pass (2026-12-04) |
| AUTH-TC-030 | Phone on sign up and profile | unit | `(555) 019-2834`, 3, 4, 14 and 15 digits, letters, `+91`, unknown country | Digits only, or the exact message | same | pass (2026-12-04) |
| AUTH-TC-031 | New password and its confirmation | unit | 7 and 8 characters, no letter, no number, 72 and 73 bytes, multi-byte letters, different confirmation | Kept unchanged, or the exact message | same | pass (2026-12-04) |
| AUTH-TC-032 | Sign up, login, code, reset link and profile | unit | Every rule, boundary values, an empty form, keys a client may not send | Parsed value, or the exact message on the field | same | pass (2026-12-04) |
| AUTH-TC-033 | Create organization | unit | Every rule, boundary values, `javascript:` and `ftp:` websites, `ownerId` and `status` in the body | Parsed value, or the exact message | `shared/src/schemas/__tests__/organization.schema.test.js` | pass (2026-12-04) |
| AUTH-TC-034 | Create and list projects | unit | Every rule, 0, 0.01, 1.005 and the highest value, 30 February, completion before start, `createdByUserId` in the body | Parsed value, or the exact message | `shared/src/schemas/__tests__/project.schema.test.js` | pass (2026-12-04) |
| AUTH-TC-035 | Image check, country list and fixed lists | unit | 5 MB and one byte more, SVG, GIF; every country | Accepted or the exact message; unique codes and valid dial codes | `shared/src/__tests__/` | pass (2026-12-04) |
| AUTH-TC-036 | Same result in the API and in the browser | unit | Every shared test runs with both builds of Joi | Same values and messages | `shared/jest.config.cjs` | pass (2026-12-04) |
| AUTH-TC-037 | Lists and lengths in `shared/` match the database | integration | The models take them from `shared/`, and AUTH-TC-002 compares the models with MySQL | Same | S | pass (2026-12-04) |
| AUTH-TC-038 | AUTH-002: log in | integration | Every onboarding state, several organizations, a suspended one, capitals in the email | The session object of the contract; the organization used last; no roles in the token | `backend/src/modules/auth/__tests__/login.routes.test.js` | pass (2026-12-04) |
| AUTH-TC-039 | AUTH-002: session and cookie | integration | With and without "Remember this device" | 30 days with an end date, or 24 hours without one; httpOnly, strict, only for `/api/auth`; only a hash is stored | same | pass (2026-12-04) |
| AUTH-TC-040 | AUTH-002: refused logins | integration | Wrong password, unknown email, no password, blocked user | The same 401 and one bcrypt comparison each; `ACCOUNT_BLOCKED` only with the right password | same | pass (2026-12-04) |
| AUTH-TC-041 | AUTH-002: change during a login | integration | The password or status changes while the password is compared | Refused, and no session | same | pass (2026-12-04) |
| AUTH-TC-042 | AUTH-002: log out | integration | Once, twice, no cookie, unknown token, a cookie read as JSON | 200, cookie cleared, only this session ended | same | pass (2026-12-04) |
| AUTH-TC-043 | AUTH-002: login limits | integration | 10 and 11 failures for an account, 100 and 101 for an address, right passwords and empty forms in between | 429 with `Retry-After` only after the limit; other addresses still work | `backend/src/modules/auth/__tests__/loginLimits.routes.test.js` | pass (2026-12-04) |
| AUTH-TC-044 | AUTH-002: access token on each request | integration | Missing, malformed, expired, unsigned and wrongly signed tokens; a user blocked or deleted in between | 401 at once; no password hash in `req.auth.user` | `backend/src/middlewares/__tests__/middlewares.test.js` | pass (2026-12-04) |
| AUTH-TC-045 | AUTH-002: logs, and repeat after a deadlock | unit | A log line with secrets and a failed query; a transaction that fails with a deadlock 2 and 3 times | Nothing secret is written; at most 3 attempts | `backend/src/utils/__tests__/utils.test.js` | pass (2026-12-04) |
| AUTH-TC-046 | AUTH-001: fields | component | Password show/hide, phone code and number, date, amount typed and pasted, text area counter, checkbox; with the mouse and the keyboard | The form gets plain values; the screen shows `01 Oct 2026` and `25,00,00,000.50` | `frontend/src/components/form/__tests__/fields.test.jsx` | pass (2026-12-04) |
| AUTH-TC-047 | AUTH-001: errors and marks of fields | component | Errors on one and both phone fields; required and optional fields in the three looks | Errors are linked to the right input; marks as in Figma | same | pass (2026-12-04) |
| AUTH-TC-048 | AUTH-001: buttons and alerts | component | Normal, loading and link buttons; three alert tones | A loading button cannot be used; alerts are read out | `frontend/src/components/ui/__tests__/ui.test.jsx` | pass (2026-12-04) |
| AUTH-TC-049 | AUTH-001: split layout, top bar and progress bar | component | "X" with the keyboard, photo, steps 3 and 4 | Logs out once; the right steps are done and current | `frontend/src/components/layout/__tests__/layout.test.jsx` | pass (2026-12-04) |
| AUTH-TC-050 | AUTH-001: date and amount texts | unit | Normal, empty, wrong and very large values | Exact text, no rounding | `frontend/src/utils/__tests__/format.test.js` | pass (2026-12-04) |
| AUTH-TC-051 | AUTH-002: login page | component | Right values, empty form, wrong email, field error from the API, 401, 403, 429, no connection and a second try | Session only in memory, shared messages, button disabled while sending | `frontend/src/pages/auth/Login/__tests__/Login.test.jsx` | pass (2026-12-04) |
| AUTH-TC-052 | AUTH-002: where a visitor and a user are led | component | Each page as a visitor; the login page with each next step | Login page; the page of the step, or the projects | `frontend/src/routes/__tests__/ProtectedRoute.test.jsx` | pass (2026-12-04) |
| AUTH-TC-053 | AUTH-002: log out from the top bar | component | Confirm, cancel, no connection | Logged out only after the API answered | `frontend/src/components/layout/__tests__/SignedInLayout.test.jsx` | pass (2026-12-04) |
| AUTH-TC-054 | AUTH-002: log in and log out | e2e | Log in, Escape in the dialog, log out; wrong password, unknown email, blocked user | httpOnly cookie is set and removed; the right messages | `e2e/tests/auth/login.spec.js` | pass (2026-12-04) |
| AUTH-TC-055 | AUTH-002: same messages in the form and the API | e2e | Empty form; wrong email | Text on screen and in `error.fields` are the shared messages | same | pass (2026-12-04) |
| AUTH-TC-056 | AUTH-002: look of the login page | e2e | 1440x780, 1366x768, 1280x720, 1024x768, 768x1024, 375x812 | No scroll, and same as the stored screenshot (Windows, Chromium) | same | pass (2026-12-04) |
| AUTH-TC-057 | AUTH-003: refresh | integration | Remembered and not; 1 ms before the end and at the end; blocked, logged out, no, unknown and JSON cookie | New token, fixed end; refused with the cookie cleared | `backend/src/modules/auth/__tests__/refresh.routes.test.js` | pass (2026-12-04) |
| AUTH-TC-058 | AUTH-003: a token used twice | integration | 10 s after its replacement, and 1 ms later; three refreshes at once | Access token without a cookie; session ended, also for the newest token; one usable token | same | pass (2026-12-04) |
| AUTH-TC-059 | AUTH-003: access token and active organization | integration | 90 s before the end of the session; other, suspended and lost organization | Never outlives the session; the organization stays, or is chosen again when lost | same | pass (2026-12-04) |
| AUTH-TC-060 | AUTH-003: log out from all devices | integration | Two sessions of one user and one of another; a wrong token | Only this user's open sessions end; 401 | same | pass (2026-12-04) |
| AUTH-TC-061 | AUTH-003: app start | component | Valid, no and ended session; no connection, then a second try | Page, login page, login page with the message, "Try again"; one request; login page never flashes | `frontend/src/app/__tests__/App.test.jsx` | pass (2026-12-04) |
| AUTH-TC-062 | AUTH-003: expired access token, and the way back | component | Several 401 at once and late; ended session, no connection, log out or another user during the refresh; addresses outside the app | One refresh, requests repeated only for the same user; back to the page they came for | `frontend/src/services/__tests__/setupInterceptors.test.js`, `frontend/src/routes/__tests__/ProtectedRoute.test.jsx` | pass (2026-12-04) |
| AUTH-TC-063 | AUTH-003: staying logged in | e2e | Reload, two new tabs at once, cookie with and without "Remember this device", session ended in the database | Still logged in; 30 days or no end date; login page with the message | `e2e/tests/auth/session.spec.js` | pass (2026-12-04) |
| AUTH-TC-064 | AUTH-004: sign up | integration | A full form with capitals and spaces; one-word name; a failure while saving the session | User, code (HMAC, 10 minutes), session and one email; nothing is saved when a part fails | `backend/src/modules/auth/__tests__/signUp.routes.test.js` | pass (2026-12-04) |
| AUTH-TC-065 | AUTH-004: an address in use | integration | Verified, blocked, never verified, and verified while the sign up waits | 422 on `email`; only the never verified account is replaced, and its password, tokens, links and codes stop working | same | pass (2026-12-04) |
| AUTH-TC-066 | AUTH-004: sign ups at the same moment | integration | Three at once, for a new and a used address | One account, one code, one email; the others get 429 | same | pass (2026-12-04) |
| AUTH-TC-067 | AUTH-004: limits | integration | Again at once, after 50 and 60 s; 5 codes in an hour; a code from 60 minutes ago; 20 and 21 sign ups from an address | 429 with the right message and `Retry-After`, and nothing changes | same | pass (2026-12-04) |
| AUTH-TC-068 | AUTH-004: `resendInSeconds` and wrong forms | integration | Log in 20 s after the code, then verified; 13 wrong forms | About 40, then no key; the shared messages | same | pass (2026-12-04) |
| AUTH-TC-069 | AUTH-004: emails and their settings | unit | A failed email; code and hash; SMTP settings missing, in tests and in production | The log has no code or address; tests cannot send, production cannot only write files | `backend/src/utils/__tests__/mailer.test.js`, `backend/src/config/__tests__/config.test.js` | pass (2026-12-04) |
| AUTH-TC-070 | AUTH-004: sign up page | component | Right values, empty form, corrected password, address taken, too many codes, Google | Next page, or the shared message at the right place | `frontend/src/pages/auth/SignUp/__tests__/SignUp.test.jsx` | pass (2026-12-04) |
| AUTH-TC-071 | AUTH-004: sign up, and same messages in the form and the API | e2e | Sign up and reload; taken address; four wrong forms | Verify email page and an email; the same text in both | `e2e/tests/auth/signUp.spec.js` | pass (2026-12-04) |
| AUTH-TC-072 | AUTH-004: look of the sign up page | e2e | The same six sizes, with 1440x830 | No sideways scroll, and same as the stored screenshot | same | pass (2026-12-04) |
| AUTH-TC-073 | AUTH-005: verify | integration | The right code; a token that ends in 100 s | Verified, session with the next step, no cookie; the new token ends with the old one | `backend/src/modules/auth/__tests__/verifyEmail.routes.test.js` | pass (2026-12-04) |
| AUTH-TC-074 | AUTH-005: time and attempts | integration | 1 ms before and at exactly 10 minutes; 5 wrong attempts, then the right code; the right one after 4; 8 guesses at once | Works, then "expired"; 4 times "wrong", then "too many"; never more than 5 counted | same | pass (2026-12-04) |
| AUTH-TC-075 | AUTH-005: which code works | integration | An older code; a code for another address; no code | Only the newest, for the current address | same | pass (2026-12-04) |
| AUTH-TC-076 | AUTH-005: wrong input | integration | Missing, empty, 5 digits, letters | The shared messages; not counted as an attempt | same | pass (2026-12-04) |
| AUTH-TC-077 | AUTH-005: resend | integration | After 59 and 60 s; 5 codes in an hour; two clicks at once | New code by email, the old one stops; 429 with the message and `Retry-After`; one code | same | pass (2026-12-04) |
| AUTH-TC-078 | AUTH-005: who may verify and resend | integration | Verified; no token; blocked or deleted while the request waits | 409 `EMAIL_ALREADY_VERIFIED`; 401 | same | pass (2026-12-04) |
| AUTH-TC-079 | AUTH-005: verify email page | component | Right, wrong, expired and used-up code; empty, 5 digits, letters; no connection; verified in another tab; "X" | Next step, or the shared message at the field; the code stays without a connection; question before logging out | `frontend/src/pages/auth/VerifyEmail/__tests__/VerifyEmail.test.jsx` | pass (2026-12-04) |
| AUTH-TC-080 | AUTH-005: resend and countdown | component | 65 seconds left; resend; refused resend | 1:05 down to "Resend Code"; message and a new countdown; the message of the API | same | pass (2026-12-04) |
| AUTH-TC-081 | AUTH-005: six boxes | component | Typing, backspace, pasting with spaces and dashes, a click in the middle | The boxes fill and empty in order | same | pass (2026-12-04) |
| AUTH-TC-082 | AUTH-005: verify, and same messages in the form and the API | e2e | Sign up and verify; a wrong code, then a new one; reload, log out and log in during the countdown; three wrong inputs | Profile step, also after a reload; the countdown goes on; the same text in both | `e2e/tests/auth/verifyEmail.spec.js` | pass (2026-12-04) |
| AUTH-TC-083 | AUTH-005: look of the verify email page | e2e | The same six sizes, with 1440x780 | No scrolling, and same as the stored screenshot | same | pass (2026-12-04) |

## Validation parity

| Form | Schema | API | Screen |
| ---- | ------ | --- | ------ |
| Log in | `shared/src/schemas/__tests__/` | AUTH-TC-055 | AUTH-TC-051, 055 |
| Sign up | `shared/src/schemas/__tests__/` | AUTH-TC-068, 071 | AUTH-TC-070, 071 |
| Verify email | `shared/src/schemas/__tests__/` | AUTH-TC-076, 082 | AUTH-TC-079, 082 |

Other forms are added with their tickets.

## Not tested

- Rules that live in the service and do not exist yet: transactions and locks, the code and session limits, refusing expired items, and setting the project creator from the logged-in user.
- Replacing an account through sign up and "change email". AUTH-TC-009 and 010 prove the tables and the statement, not the service, so the backend ticket must test the service too.
- The cleanup script. It is built in the last backend ticket.
- Other MySQL versions than 8.0.45.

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

## Validation parity

None yet: the auth schemas and messages are written in Stage 4.

## Not tested

- Rules that live in the service and do not exist yet: transactions and locks, the code and session limits, refusing expired items, and setting the project creator from the logged-in user.
- Replacing an account through sign up and "change email". AUTH-TC-009 and 010 prove the tables and the statement, not the service, so the backend ticket must test the service too.
- The cleanup script. It is built in the last backend ticket.
- ENUM values and lengths against `shared/`. The constants are written in Stage 4, with a test.
- Other MySQL versions than 8.0.45.

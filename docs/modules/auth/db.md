# Auth: database

**Status: approved by the product owner on 2026-12-04 and migrated.** Migrations: `backend/src/migrations/`. Models: `backend/src/models/`. Seeder: `backend/src/seeders/`.

Produced by `/db-design`, reviewed by `/db-design-review`. Global view: [SCHEMA.md](../../database/SCHEMA.md). Business rules: [README.md](README.md).

Contents: [ERD](#erd) | [Candidates](#candidate-tables) | [Conventions](#conventions) | [Tables](#tables) | [Foreign keys](#foreign-keys) | [How the rules work](#how-the-rules-work) | [Permissions](#permissions-and-roles-for-the-seeder) | [Fixed lists](#fixed-lists-and-shared-constants) | [Personal data](#personal-data-and-retention) | [Answers and assumptions](#approved-answers-and-assumptions)

## ERD

```mermaid
erDiagram
  users ||--o{ sessions : "logs in with"
  sessions ||--|{ refresh_tokens : "is continued by"
  users |o--o{ email_verification_codes : receives
  users ||--o{ password_resets : requests
  users ||--o{ organizations : owns
  users ||--o{ organization_members : "belongs through"
  organizations ||--o{ organization_members : has
  organizations |o--o{ sessions : "is active in"
  organizations |o--o{ roles : "defines custom"
  roles ||--o{ organization_members : "is held in"
  roles ||--o{ role_permissions : grants
  permissions ||--o{ role_permissions : "is granted by"
  organizations ||--o{ projects : runs
  users ||--o{ projects : creates

  users {
    INT id PK
    VARCHAR email UK
    CHAR password_hash "nullable"
    ENUM status
    DATETIME email_verified_at "nullable"
    DATETIME profile_completed_at "nullable"
  }
  sessions {
    INT id PK
    INT user_id FK
    INT organization_id FK "nullable"
    BOOLEAN remember_device
    DATETIME expires_at
    DATETIME ended_at "nullable"
  }
  refresh_tokens {
    BIGINT id PK
    INT session_id FK
    CHAR token_hash UK
    DATETIME replaced_at "nullable"
  }
  email_verification_codes {
    INT id PK
    INT user_id FK "nullable"
    VARCHAR email
    CHAR code_hash
    TINYINT failed_attempts
    DATETIME expires_at
  }
  password_resets {
    INT id PK
    INT user_id FK
    CHAR token_hash UK
    DATETIME expires_at
    DATETIME used_at "nullable"
  }
  organizations {
    INT id PK
    INT owner_id FK
    VARCHAR name
    ENUM status
  }
  organization_members {
    INT id PK
    INT user_id FK "UK with organization_id"
    INT organization_id FK
    INT role_id FK
    INT role_scope_id FK
    DATETIME last_used_at "nullable"
  }
  roles {
    INT id PK
    INT organization_id FK "nullable"
    INT scope_id "generated, UK with name"
    VARCHAR name
  }
  permissions {
    INT id PK
    VARCHAR name UK
  }
  role_permissions {
    INT role_id PK, FK
    INT permission_id PK, FK
  }
  projects {
    INT id PK
    INT organization_id FK
    INT created_by_user_id FK
    INT code_number "UK with organization_id"
    VARCHAR name
    ENUM status
    DECIMAL value
  }
```

## Candidate tables

| Candidate | Result | Reason |
| --------- | ------ | ------ |
| `users` | Kept | Holds the profile too: name, photo, job title and department belong to the user, one value each |
| `user_identities` | **Rejected for now** | Google and Apple are dummy buttons, so nothing would write to it. It is added when sign-in is built. `users.password_hash` may be null, so users without a password fit later without changing `users` |
| `organizations` | Kept | |
| `organization_members` | Kept | One role per membership, and the place for "used last" |
| `roles`, `permissions`, `role_permissions` | Kept | Permission names could be plain text in `role_permissions`, but then a typing mistake would be stored silently. The foreign key refuses it |
| `refresh_tokens` | Kept, split in two: **`sessions`** and `refresh_tokens` | The user, the fixed end, "remember this device" and the active organization belong to the login, not to each token. In one table they would be copied to a new row at every refresh. A single row with only the current and previous hash is smaller, but breaks the 10-second rule when several tabs refresh in a row: a token from before the previous one would end the session |
| `email_verification_codes` | Kept | Each code has its own attempts. Old rows are needed for the hourly limit |
| `password_resets` | Kept, not merged with the codes | Different secret (long token or 6 digits), different lookup (by hash or by user), and no attempts |
| `projects` | Kept | Create and list only |
| Onboarding progress table | Rejected | Derived, see [onboarding progress](#1-onboarding-progress) |
| Files table | Rejected | One photo per user and one logo per organization: a column each |
| Lookup tables for types, departments, countries | Rejected | DEC-006 |

## Conventions

These apply to every table, so the table sections do not repeat them.

- InnoDB, `utf8mb4` / `utf8mb4_unicode_ci`, as in `backend/src/config/database.cjs`. Columns marked **ascii** use `CHARACTER SET ascii`: `ascii_general_ci` for emails, `ascii_bin` for hashes, file names, phone digits and country codes.
- `id` is `AUTO_INCREMENT`, and every foreign key has the type of the key it points to.
- `created_at` and `updated_at` are `NOT NULL` without a default, in UTC, set by Sequelize. The four short-lived tables (`sessions`, `refresh_tokens`, `email_verification_codes`, `password_resets`) have no `updated_at`: their changes have their own column. `permissions` and `role_permissions` are seeded lists without timestamps.
- "Server" in the Joi column means the value never comes from a client, so no schema accepts it.
- Optional text: an empty form value is stored as `NULL`, never as `''`.
- Migrations repeat the lengths and lists as literal values, because an old migration must not change when `shared/` does. The models take both from `shared/`, and tests compare the models with the migrated database, so `shared/` and the database cannot drift apart unnoticed.

### Time precision

`DATETIME` stores whole seconds, and the fraction is lost when the row is saved. A limit could then be wrong by up to a second, and tests at the exact limit would fail at random.

- **`DATETIME(3)`** (milliseconds) for every time a rule compares: all time columns of the four short-lived tables, and `organization_members.last_used_at`. The models must say `DataTypes.DATE(3)`, also for `created_at`, otherwise Sequelize still cuts the fraction off.
- **`DATETIME`** for the rest. No rule compares those.
- Times are compared with one `now` from the API, passed as a parameter. `NOW()` is not used: it has whole seconds, and a test cannot control it.
- Pass a Date only through a model `where`, the `where` of an include, or `bind` (`$now`) in raw SQL. **Never through `replacements` (`:now`) or a `$session.expires_at$` key:** Sequelize then uses the local time zone of the server or drops the milliseconds, so an expired item could be accepted for hours.
- "The newest row" is the highest `id`, never the latest `created_at`.

## Tables

### users

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| email | VARCHAR(254), ascii | no | none | UNIQUE | string, trim, lowercase, email (`tlds: { allow: false }`, `allowUnicode: false`), max 254, required. The same rule on every form with an email: sign up, login, forgot password, change email | Other letters must never reach a query: MySQL answers with an error, not with "not found". The database also ignores case. ascii, because `utf8mb4_unicode_ci` treats `josé@` and `jose@` as the same address |
| password_hash | CHAR(60), ascii | yes | NULL | | Server. Form field `password`: string, min 8, a letter and a number, at most 72 bytes, required | bcrypt output is always 60 characters. Null only for later Google or Apple users. A null never matches at login |
| first_name | VARCHAR(100) | no | none | | string, trim, min 1, max 100, required. Sign up has `fullName` instead: max 100 | A one-word name of 100 characters still fits |
| last_name | VARCHAR(100) | yes | NULL | CHECK below | string, trim, min 1, max 100, required on the profile form | Null after a one-word sign up |
| display_name | VARCHAR(100) | yes | NULL | | string, trim, max 100, optional | Without it the user is shown as "First Last" |
| phone_country | CHAR(2), ascii | yes | NULL | CHECK below | string, one of the shared `COUNTRIES` codes, required at sign up and on the profile form | ISO 3166 code such as `IN`, not `+91` |
| phone_number | VARCHAR(14), ascii | yes | NULL | CHECK below | string, digits only, 4 to 14, required at sign up and on the profile form | Without the dial code. Null only for later Google or Apple users |
| job_title | VARCHAR(100) | yes | NULL | | string, trim, max 100, optional | Grants nothing |
| department | ENUM, see [fixed lists](#fixed-lists-and-shared-constants) | yes | NULL | | valid(`DEPARTMENTS`), optional | |
| photo_file | VARCHAR(41), ascii | yes | NULL | | Server. The upload is checked for type and size | Generated file name, see [images](#2-profile-photo-and-logo) |
| status | ENUM('active','blocked') | no | 'active' | | Server | No screen changes it yet |
| email_verified_at | DATETIME | yes | NULL | | Server | Null: never verified, so the session is limited. Set once and never cleared |
| profile_completed_at | DATETIME | yes | NULL | CHECK below | Server | Set when the profile form is saved the first time |
| created_at, updated_at | DATETIME | no | none | | Server | |

Checks:

- `chk_users_phone`: `(phone_country IS NULL) = (phone_number IS NULL)`. Both or neither.
- `chk_users_profile`: `profile_completed_at IS NULL OR (last_name IS NOT NULL AND phone_number IS NOT NULL)`. A complete profile has its required fields.

Indexes:

- `uq_users_email` (`email`): log in, sign up, forgot password.

### sessions

One row per login (or sign up) on one browser.

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| user_id | INT UNSIGNED | no | none | FK users | Server | |
| organization_id | INT UNSIGNED | yes | NULL | FK organizations | Server | The active organization. Null until the user has one |
| remember_device | TINYINT(1) | no | 0 | | boolean, default false (login form) | Decides at each refresh whether the cookie gets an end date or is dropped when the browser closes |
| expires_at | DATETIME(3) | no | none | | Server | Login plus 30 days, or plus 24 hours. Never updated |
| ended_at | DATETIME(3) | yes | NULL | | Server | Log out, log out everywhere, password reset, or reuse of an old token |
| created_at | DATETIME(3) | no | none | | Server | Time of login |

Indexes:

- `idx_sessions_user_id` (`user_id`): end all sessions of a user; foreign key.
- `idx_sessions_organization_id` (`organization_id`): foreign key only.

### refresh_tokens

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | BIGINT UNSIGNED | no | auto | PK | Server | One row per refresh, so the fastest growing table |
| session_id | INT UNSIGNED | no | none | FK sessions | Server | |
| token_hash | CHAR(64), ascii | no | none | UNIQUE | Server (read from the cookie) | SHA-256 in hex, from the existing `hashToken` |
| replaced_at | DATETIME(3) | yes | NULL | | Server | Null: the current token of its session |
| created_at | DATETIME(3) | no | none | | Server | |

Indexes:

- `uq_refresh_tokens_token_hash` (`token_hash`): find the token at refresh and log out.
- `idx_refresh_tokens_session_id` (`session_id`): delete a session with its tokens; foreign key.

### email_verification_codes

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | The highest id is the newest code |
| user_id | INT UNSIGNED | yes | NULL | FK users | Server | Becomes null when the unverified account is replaced |
| email | VARCHAR(254), ascii | no | none | | Same rule as `users.email` | The address it was sent to. Keeps the limits working after a replacement |
| code_hash | CHAR(64), ascii | no | none | | Server. Form field `code`: string, exactly 6 digits, required | HMAC-SHA-256 in hex over the email and the code, with a server secret |
| failed_attempts | TINYINT UNSIGNED | no | 0 | CHECK below | Server | |
| expires_at | DATETIME(3) | no | none | | Server | Created plus 10 minutes |
| created_at | DATETIME(3) | no | none | | Server | Cooldown and hourly limit |

Check: `chk_email_verification_codes_failed_attempts`: `failed_attempts <= 5`.

There is no `used_at`. Once a code is accepted, `users.email_verified_at` is set and no more codes are accepted for that user.

Indexes:

- `idx_email_verification_codes_user_id` (`user_id`): newest code of a user (InnoDB adds `id` to the index, so `ORDER BY id DESC LIMIT 1` needs no sort); limits per user; foreign key.
- `idx_email_verification_codes_email` (`email`): limits per address.

### password_resets

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| user_id | INT UNSIGNED | no | none | FK users | Server | |
| token_hash | CHAR(64), ascii | no | none | UNIQUE | Server. Field `token`: string, fixed format, required | SHA-256 in hex of a random 32-byte token. A plain hash is enough, because that token cannot be guessed |
| expires_at | DATETIME(3) | no | none | | Server | Created plus 30 minutes |
| used_at | DATETIME(3) | yes | NULL | | Server | Read and set with the row locked, so a link works once |
| created_at | DATETIME(3) | no | none | | Server | "Resend after 60 seconds" |

Indexes:

- `uq_password_resets_token_hash` (`token_hash`): open a link.
- `idx_password_resets_user_id` (`user_id`): newest link of a user; close the other links after a reset; foreign key.

### organizations

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | The public ID is made from it, see [organization ID](#3-organization-id-and-project-code) |
| owner_id | INT UNSIGNED | no | none | FK users | Server | The creator. One column, so exactly one owner |
| name | VARCHAR(150) | no | none | | string, trim, min 1, max 150, required | Not unique |
| type | ENUM, see [fixed lists](#fixed-lists-and-shared-constants) | no | none | | valid(`ORGANIZATION_TYPES`), required | |
| business_email | VARCHAR(254), ascii | no | none | | Same rule as `users.email` | Not unique |
| contact_phone_country | CHAR(2), ascii | no | none | | Same rule as `users.phone_country`, required | |
| contact_phone_number | VARCHAR(14), ascii | no | none | | Same rule as `users.phone_number`, required | Not unique |
| country | CHAR(2), ascii | no | none | | string, one of the shared `COUNTRIES` codes, required | Separate from the phone's country |
| state | VARCHAR(100) | no | none | | string, trim, min 1, max 100, required | Free text |
| city | VARCHAR(100) | no | none | | string, trim, min 1, max 100, required | Free text |
| street_address | VARCHAR(255) | no | none | | string, trim, min 1, max 255, required | |
| website | VARCHAR(255) | yes | NULL | | string, trim, uri (http or https only), max 255, optional | |
| logo_file | VARCHAR(41), ascii | yes | NULL | | Server. The upload is checked for type and size | Generated file name |
| status | ENUM('active','suspended') | no | 'active' | | Server | No screen changes it yet |
| created_at, updated_at | DATETIME | no | none | | Server | |

Indexes:

- `idx_organizations_owner_id` (`owner_id`): foreign key only.

### organization_members

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| user_id | INT UNSIGNED | no | none | FK users, UNIQUE with organization_id | Server | |
| organization_id | INT UNSIGNED | no | none | FK organizations, CHECK below | Server | |
| role_id | INT UNSIGNED | no | none | FK roles, together with role_scope_id | Server | Not null, so exactly one role |
| role_scope_id | INT UNSIGNED | no | none | Same FK, CHECK below | Server | Copy of the role's `scope_id`, see [custom roles](#5-a-member-cannot-hold-another-organizations-role) |
| last_used_at | DATETIME(3) | yes | NULL | | Server | Set when this organization becomes the active one. Null: never opened |
| created_at, updated_at | DATETIME | no | none | | Server | |

Check: `chk_organization_members_role_scope`: `role_scope_id IN (0, organization_id)`.

Indexes:

- `uq_organization_members_user_id_organization_id` (`user_id`, `organization_id`): the permission check on every request; the memberships of a user at login; foreign key on `user_id`.
- `idx_organization_members_organization_id` (`organization_id`): the members of an organization, for "at least one Super Administrator"; foreign key.
- `idx_organization_members_role_id_role_scope_id` (`role_id`, `role_scope_id`): foreign key only.

### roles

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| organization_id | INT UNSIGNED | yes | NULL | FK organizations | Server | Null: built-in role |
| scope_id | INT UNSIGNED, `GENERATED ALWAYS AS (IFNULL(organization_id, 0)) STORED` | no | generated | UNIQUE with name, UNIQUE with id | Server | 0 for built-in roles. MySQL fills it. The Sequelize model leaves it out |
| name | VARCHAR(50) | no | none | UNIQUE with scope_id | None yet: no form edits roles | Shown as it is stored |
| created_at, updated_at | DATETIME | no | none | | Server | |

Indexes:

- `uq_roles_scope_id_name` (`scope_id`, `name`): unique names.
- `uq_roles_id_scope_id` (`id`, `scope_id`): target of the foreign key from `organization_members`.
- `idx_roles_organization_id` (`organization_id`): find the built-in roles (`organization_id IS NULL`); foreign key.

### permissions

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| name | VARCHAR(50) | no | none | UNIQUE | None: seeded | `<resource>.<action>`, such as `projects.create` |

Indexes:

- `uq_permissions_name` (`name`): no duplicates; the seeders of later modules find permissions by name.

### role_permissions

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| role_id | INT UNSIGNED | no | none | PK part 1, FK roles | None: seeded | |
| permission_id | INT UNSIGNED | no | none | PK part 2, FK permissions | None: seeded | |

Indexes:

- Primary key (`role_id`, `permission_id`): the permissions of a role, on every request; no duplicates; foreign key on `role_id`.
- `idx_role_permissions_permission_id` (`permission_id`): foreign key only.

### projects

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | Always looked up together with `organization_id` |
| organization_id | INT UNSIGNED | no | none | FK organizations, UNIQUE with code_number | Server | From the access token, never from the body |
| created_by_user_id | INT UNSIGNED | no | none | FK users | Server | The logged-in user who created it. Never from the body, and never changed |
| code_number | INT UNSIGNED | no | none | UNIQUE with organization_id | Server | 1, 2, 3 per organization, shown as `PRJ-001` |
| name | VARCHAR(150) | no | none | | string, trim, min 1, max 150, required | Not unique |
| type | ENUM, see [fixed lists](#fixed-lists-and-shared-constants) | no | none | | valid(`PROJECT_TYPES`), required | |
| location | VARCHAR(255) | no | none | | string, trim, min 1, max 255, required | Free text |
| value | DECIMAL(15,2) | no | none | CHECK below | number, more than 0, at most 2 decimals, max 9999999999999.99, required | Sequelize returns it as text, which keeps it exact |
| currency | ENUM('INR') | no | 'INR' | | Server | DEC-006 |
| start_date | DATE | no | none | CHECK below | ISO date without a time, required | A calendar day, so no time zone |
| expected_completion_date | DATE | no | none | CHECK below | ISO date without a time, not before the start date, required | The same day is allowed |
| description | VARCHAR(500) | yes | NULL | | string, trim, max 500, optional | |
| status | ENUM, see [fixed lists](#fixed-lists-and-shared-constants) | no | 'planning' | | Server | No screen changes it yet |
| progress_percent | TINYINT UNSIGNED | no | 0 | CHECK below | Server | Whole percents |
| created_at, updated_at | DATETIME | no | none | | Server | |

Checks:

- `chk_projects_value`: `value > 0`
- `chk_projects_dates`: `expected_completion_date >= start_date`
- `chk_projects_progress`: `progress_percent <= 100`

Indexes:

- `uq_projects_organization_id_code_number` (`organization_id`, `code_number`): unique codes; the next code; the project list, newest first (`ORDER BY code_number DESC`), in pages of 20; the count of active projects; foreign key.

- `idx_projects_created_by_user_id` (`created_by_user_id`): the projects a user created; foreign key.

There is no index on `status`, because the active count reads only one organization's projects.

## Foreign keys

Ids never change, so **`ON UPDATE` is `RESTRICT` for all of them**. Both actions are always written out in the migration and the model, because Sequelize has defaults of its own.

| Foreign key | From | To | On delete | Reason |
| ----------- | ---- | -- | --------- | ------ |
| `fk_sessions_users` | sessions.user_id | users | CASCADE | Replacing an unverified account must end its sessions. Not business records |
| `fk_sessions_organizations` | sessions.organization_id | organizations | SET NULL | A session is not a business record and must not block anything. The user stays logged in, without an active organization |
| `fk_refresh_tokens_sessions` | refresh_tokens.session_id | sessions | CASCADE | A token means nothing without its session. Purging a session removes both |
| `fk_email_verification_codes_users` | email_verification_codes.user_id | users | SET NULL | The row must survive a replaced account, or signing up again would reset the hourly limit |
| `fk_password_resets_users` | password_resets.user_id | users | CASCADE | A link means nothing without its user |
| `fk_organizations_users` | organizations.owner_id | users | RESTRICT | DEC-008: a user with business records cannot be deleted |
| `fk_organization_members_users` | organization_members.user_id | users | RESTRICT | DEC-008 |
| `fk_organization_members_organizations` | organization_members.organization_id | organizations | RESTRICT | DEC-008. The CHECK on this column requires it too |
| `fk_organization_members_roles` | organization_members (role_id, role_scope_id) | roles (id, scope_id) | RESTRICT | A role that someone holds cannot disappear |
| `fk_roles_organizations` | roles.organization_id | organizations | RESTRICT | MySQL refuses CASCADE and SET NULL on the base column of a stored generated column (`scope_id`). SET NULL would also turn a custom role into a built-in one |
| `fk_role_permissions_roles` | role_permissions.role_id | roles | CASCADE | The list is part of the role |
| `fk_role_permissions_permissions` | role_permissions.permission_id | permissions | RESTRICT | Removing a permission must be a deliberate step, not a silent loss of rights |
| `fk_projects_organizations` | projects.organization_id | organizations | RESTRICT | DEC-008 |
| `fk_projects_users` | projects.created_by_user_id | users | RESTRICT | DEC-008: a project is a business record. A creator who leaves is blocked or loses the membership, and the project keeps their name |

**CHECK and foreign keys.** MySQL refuses a CHECK on a column whose foreign key has a CASCADE or SET NULL action. Only `organization_members.organization_id` and `role_scope_id` are in both, and both use RESTRICT. No other CHECK uses a foreign key column.

**Creation order:** `users`, `organizations`, `roles`, `permissions`, `role_permissions`, `organization_members`, `sessions`, `refresh_tokens`, `email_verification_codes`, `password_resets`, `projects`. No foreign keys go in a circle.

## How the rules work

These rules hold for every transaction below:

- **READ COMMITTED.** Every transaction sets this isolation level. In MySQL's default level (REPEATABLE READ), a `FOR UPDATE` that finds no row locks the gap where it would be, so two sign ups with different emails, or the first projects of two organizations, can deadlock. A plain `SELECT` can also return old data there, even after waiting for a lock.
- **Lock first, then decide.** Lock the row that everyone involved shares (the user or the organization) with `FOR UPDATE`, then read the values that decide something. What was read before the lock can be out of date.
- **Retry.** A deadlock, or a duplicate key on `users.email` or the project code, repeats the whole transaction, at most 3 times in total. It does not say why it happened, so the repeat starts again from the first step. Emails are sent only after the commit.
- **Some refusals must be saved.** A wrong code and a reused token change a row and then return an error. The transaction commits first and the error is thrown after it. Throwing inside would undo the change.

### 1. Onboarding progress

There is no progress column. The first match decides:

| Step | Condition |
| ---- | --------- |
| Verify email | `users.email_verified_at` is null |
| Profile | `users.profile_completed_at` is null |
| Create organization | No row in `organization_members` for the user |
| Select project | Otherwise |

`profile_completed_at` is needed because sign up already collects the name and phone. Checking only the required fields would skip the profile step for almost everyone.

### 2. Profile photo and logo

- The database stores only the generated file name: a UUID (36 characters) and `.jpg`, `.png` or `.webp`, so at most 41 characters. The file is in `UPLOAD_DIR`, as `backend/src/middlewares/upload.js` already does.
- The folder, a URL, the original name and the size are not stored. Moving to other storage later does not change the rows.
- Order when an image is replaced: write the new file, save the row, then delete the old file. If saving fails, the new file is deleted. A crash in between can leave an unused file, but never a row without its file.

### 3. Organization ID and project code

**Organization ID:** `ORG-000124` is `organizations.id` with at least 6 digits (`ORG-1000000` after 999,999). There is no column for it.

- It has no race and no duplicates, because `AUTO_INCREMENT` gives every insert its own number.
- MySQL does not allow a generated column based on an `AUTO_INCREMENT` column, so one function in the API formats it.
- A failed insert can leave a gap in the numbers.
- It can be guessed, like any number in this format. It is only shown, and never gives access to anything.

**Project code:** `code_number` is stored, and the API formats it with at least 3 digits: `PRJ-001`, `PRJ-999`, `PRJ-1000`. Stored as text, `PRJ-1000` would sort before `PRJ-999`.

```sql
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
START TRANSACTION;
SELECT id FROM organizations WHERE id = :org FOR UPDATE;  -- others creating a project here wait
SELECT code_number FROM projects WHERE organization_id = :org
  ORDER BY code_number DESC LIMIT 1;                      -- no row: last is 0
INSERT INTO projects (organization_id, code_number, ...) VALUES (:org, :last + 1, ...);
COMMIT;
```

The unique index is the safety net. No counter column is needed, because projects cannot be deleted. If that ever changes, deleting the newest project would free its code, so the projects module must then add a counter.

### 4. Unique role names

A UNIQUE index treats every NULL as different, so (`organization_id`, `name`) would accept "Member" twice as a built-in role. `scope_id` turns NULL into 0, and `AUTO_INCREMENT` never gives an organization the id 0. With (`scope_id`, `name`):

- "Member" exists once as a built-in role. Seeding it twice fails instead of creating a second one.
- Two organizations can each have a custom "Site Engineer", but neither can have it twice.
- Names that differ only in upper and lower case count as the same.

A custom role can still have the name of a built-in role. Whether to allow that is decided when custom roles are built. Code finds a built-in role with `organization_id IS NULL` and its name, never with the name alone.

### 5. A member cannot hold another organization's role

Two constraints on `organization_members` work together:

1. The foreign key (`role_id`, `role_scope_id`) to `roles` (`id`, `scope_id`) forces `role_scope_id` to be the real scope of that role.
2. The CHECK `role_scope_id IN (0, organization_id)` accepts only a built-in role or a role of the same organization.

Example: role 12 belongs to organization 7. For a member of organization 9, scope 7 fails the CHECK, and scope 9 or 0 fails the foreign key.

`scope_id` is a STORED column, because a foreign key cannot point to a virtual one. It costs one small column on the membership, filled in one place in the repository. Without it, a forgotten check in later code could give a member another organization's permissions.

### 6. One owner, and at least one Super Administrator

| Rule | Enforced by |
| ---- | ----------- |
| Exactly one owner | The database: `organizations.owner_id` is one NOT NULL column |
| The owner has a membership | The service: it creates the organization and its Super Administrator membership in one transaction. The database cannot require both, because each row would need the other to exist first |
| Exactly one role per membership | The database: `role_id` is NOT NULL, and a user and organization can be paired only once |
| At least one Super Administrator | The service. No MySQL constraint can count rows, and a trigger would hide the rule |

In this module nothing can break the last rule: no endpoint changes a role or removes a member. The module that adds one must use a single transaction: lock the `organizations` row, check that another Super Administrator remains, then make the change. The lock stops two administrators from removing each other at the same moment.

### 7. Sessions and refresh tokens

| Action | What happens |
| ------ | ------------ |
| Log in or sign up | Insert one `sessions` row and its first `refresh_tokens` row. `expires_at` is fixed now. At login, the same transaction first reads the user again with `FOR UPDATE` and refuses if the password hash changed since it was checked, or the user is blocked |
| Refresh | Read the token and its session by `token_hash` with `FOR UPDATE`, then follow the table below |
| Log out | Set `ended_at` on that session |
| Log out everywhere, password reset | Lock the user's row, then set `ended_at` on every open session of the user with one `UPDATE`. The lock makes a login with the old password that is still running fail |
| Switch organization (later) | Update `sessions.organization_id` and that membership's `last_used_at` |

At refresh, the first match decides:

| Situation | Result |
| --------- | ------ |
| Unknown token, session ended or expired, or user blocked | 401 |
| `replaced_at` is null | Set it, insert a new token, and send a new cookie and access token |
| Replaced at most 10 seconds ago | Send a new access token only. No new token and no cookie |
| Replaced longer ago | Reuse: set `ended_at`, commit, then 401 |

- **Two tabs at once:** the lock makes the second one wait. It then finds a token that was replaced a moment ago, and gets an access token. Both tabs share the cookie set by the first reply, so the second must not replace it.
- **Fixed end:** a refresh never changes `sessions.expires_at`. The new token's own end date uses the same value.
- **Remember this device:** with it, the cookie gets `expires_at` as its end date. Without it, the cookie has no end date, so the browser drops it when it closes, and the server refuses it after 24 hours.
- **Active organization:** it is on the session, so it survives every refresh, and two browsers can work in different organizations. If it is null at refresh and the user has a membership, it is chosen as at login. This covers the first organization, which is created after the session began.
- **Limited session before verification:** there is no flag. Every request already reads the user, and a null `email_verified_at` allows only verify, resend, change email and log out.

### 8. Verification codes

**Sending a code** (sign up, resend, change email), in one transaction that has locked the user's row:

1. Refuse if the locked user is already verified or blocked. The check made before the lock can be out of date.
2. Read the codes of the last 60 minutes by `user_id` and by `email`, with one query each.
3. Refuse if the newest one of either is less than 60 seconds old, or if either has 5 codes.
4. Insert the new code, commit, then send the email.

Both checks are needed. Counting only per user, signing up again would start at zero. Counting only per address, "change email" could send to a new address every second.

**Checking a code:**

1. Lock the user's row, then read their newest code: `WHERE user_id = :user ORDER BY id DESC LIMIT 1 FOR UPDATE`. Older codes are never read, so only the newest works.
2. Refuse if its `email` is not the user's current one, if it has expired, or if `failed_attempts` is 5.
3. Wrong code: add 1 to `failed_attempts`, commit, then return the error. The lock stops parallel guesses from passing the limit.
4. Right code: set `users.email_verified_at`.

The HMAC secret is a new environment variable, separate from the JWT secrets.

### 9. Replacing an unverified account

This happens when someone signs up with, or changes their email to, an address that another account holds. The other account is replaced only if **it was never verified** (`email_verified_at` is null) and is not blocked. In every other case the form shows an error on the email field, and nothing changes.

The old row is **deleted**, in one transaction. Updating it would keep its id, and an access token that the first person already has would then work on the new person's account for up to 15 minutes.

1. Read the user who holds the address with `FOR UPDATE`. A verified or blocked account gives the field error. If it is the user who asked to change their email, nothing is deleted or changed, and a new code is sent as with "resend".
2. Check the code limits for the address. If they refuse, nothing changes.
3. Delete the old user with the rule repeated in the statement: `DELETE FROM users WHERE id = :id AND email_verified_at IS NULL AND status = 'active'`. If no row was deleted, roll back and give the field error.
4. Sign up: insert the new user, code and session.
5. Change email, also when nobody holds the new address: change the user who asked with `UPDATE users SET email = ... WHERE id = :id AND email_verified_at IS NULL AND status = 'active'`, mark their open reset links as used, and insert the new code. If no user was updated, roll back.

Step 5 repeats the rule because "verify" and "change email" can be sent at the same moment. Without it, an account could end up verified with an address that nobody proved, and it could then never be replaced. The reset links are closed because they were sent to the old address, which may belong to someone else.

After step 3 nothing of the old account works:

| Item | Why it stops |
| ---- | ------------ |
| Password | It was on the deleted row |
| Sessions and refresh tokens | Deleted with the user (CASCADE) |
| Reset links | Deleted with the user (CASCADE) |
| Access token already issued | Every request reads the user, and ids are not reused |
| Verification codes | Kept with a null `user_id`. They still count for the hourly limit, but a code is only looked up by user, so they can never verify anyone |

An unverified user cannot have a membership, an organization or a project. If one ever did, the RESTRICT foreign keys would refuse the delete.

Two requests for the same address at the same moment can end in a duplicate key for one of them. The repeat then finds the other account and answers from there.

### 10. Organization opened at login

```sql
SELECT m.organization_id
FROM organization_members m
JOIN organizations o ON o.id = m.organization_id AND o.status = 'active'
WHERE m.user_id = :user
ORDER BY m.last_used_at DESC, m.id DESC   -- never opened (NULL) comes last
LIMIT 1;
```

The result goes into the new session, and `last_used_at` is set. It is on the membership, because a column on `users` could point to an organization the user does not belong to, and would make `users` and `organizations` depend on each other. Old sessions cannot answer it, because they are purged.

Suspended organizations are skipped, see [answer 7](#approved-answers-and-assumptions).

### 11. Phone and country

- A phone is stored as an ISO country and the digits after the dial code, for example `IN` and `9876543210`.
- The dial code is not stored. `+1` is shared by the United States, Canada and others, so it cannot tell which country to show in the select. The country gives the dial code, through the shared list.
- The full number is `+`, the dial code and the digits. International numbers have at most 15 digits and a dial code has at least one, so 14 is enough.
- Country columns are `CHAR(2)`, not an ENUM of about 250 values. The shared list decides which codes are accepted.

### 12. Permission check on each request

The access token gives the user and the organization. One query answers the rest, using only primary and unique keys: `users.id`, `organization_members` (`user_id`, `organization_id`), `organizations.id`, `role_permissions` (`role_id`, `permission_id`) and `permissions.id`.

### 13. Expiry and cleanup

**Expired means refused at once.** Every check compares the stored time with the current time, so it never depends on the cleanup script. At exactly `expires_at` the item has expired.

| Item | Refused when |
| ---- | ------------ |
| Session and its refresh tokens | `expires_at <= $now` or `ended_at` is set |
| Access token | Its own expiry has passed. It is issued for 15 minutes, but never past the session's `expires_at` |
| Verification code | `expires_at <= $now`, or a newer code exists |
| Reset link | `expires_at <= $now` or `used_at` is set |

**Cleanup** is a script that runs once a day. The 30 days count from when the item expired or was revoked, whichever came first, and never from `created_at`. `$cutoff` is now minus 30 days.

```sql
DELETE FROM sessions WHERE expires_at < $cutoff OR ended_at < $cutoff;       -- its tokens go too
DELETE FROM password_resets WHERE expires_at < $cutoff OR used_at < $cutoff;
DELETE FROM email_verification_codes WHERE expires_at < $cutoff;
```

- An active "Remember this device" session has an `expires_at` in the future and no `ended_at`, so it is never deleted. Neither are its replaced refresh tokens, which are needed to notice reuse.
- A code has no revoked time. A newer code or a successful verification makes it useless, and it expires within 10 minutes anyway.
- Each delete runs in its own READ COMMITTED transaction. In the default level it would lock every row and gap it scans, and nobody could log in until it ends.
- If many rows are waiting, the script reads their ids first and deletes by id in batches, with the time condition repeated.
- There is no index on these times. One is added only if the script turns out to be slow.

### 14. Reset links

**Asking for a link**, in one transaction:

1. Read the user by email with `FOR UPDATE`. Nobody found, or a blocked user: stop, with the same reply as always.
2. Stop, with the same reply, if their newest link is less than 60 seconds old.
3. Insert the link, commit, then send the email to the address read in step 1.

The lock means that "change email" either comes first, and the old address finds nobody, or comes later and closes the new link.

**Using a link**, in one transaction:

1. Find the link by `token_hash`, lock its user, then read the link again with `FOR UPDATE`.
2. Refuse if it is gone, used or expired, or if the user is blocked.
3. Save the new password hash, set `used_at` on all open links of the user, and end all their sessions.

## Permissions and roles for the seeder

Only what the approved role table names. Later modules add their own permissions in their own seeder, and say which built-in roles get them (DEC-004).

| Permission | Allows | Super Administrator | Administrator | Project Manager | Member |
| ---------- | ------ | :-: | :-: | :-: | :-: |
| `projects.view` | See all projects of the organization | yes | yes | yes | yes |
| `projects.create` | Create a project | yes | yes | yes | no |
| `projects.edit` | Edit a project | yes | yes | yes | no |
| `members.view` | See who belongs to the organization | yes | yes | yes | no |
| `members.manage` | Add, change and remove members who are not Super Administrators | yes | yes | no | no |
| `super_administrators.manage` | Give or take away the Super Administrator role, and change or remove who holds it | yes | no | no | no |
| `organization.transfer_ownership` | Make another user the owner | yes | no | no | no |

- 4 roles, 7 permissions, 17 `role_permissions` rows (7 + 5 + 4 + 1).
- Only `projects.view` and `projects.create` are checked by a route in this module. The other five are seeded because the approved role table names them. Without the last two, the first two roles would be identical.
- Super Administrator gets a row for every permission, with no special case in code. A test checks that none is missing.
- Any user with a membership can see their own organization's name and ID. That needs no permission.
- The seeder is needed in every environment, including production and tests, because an organization cannot be created without its role. It contains no test users.
- On a test database, undo the seeder before undoing the migrations of `roles` or `permissions`. Sequelize remembers that it ran, so it would otherwise be skipped the next time and `roles` would stay empty.

## Fixed lists and shared constants

ENUM columns store **slugs**, not labels. A label can then change without a migration, and the API sends exactly what the database stores. `shared/` holds each slug with its label. Adding a value needs a migration and a release (DEC-006).

Files: `shared/src/constants/` (`auth`, `organization` and `project` constants, and `countries.js`).

| Constant | Column | Slugs, in order | Labels |
| -------- | ------ | --------------- | ------ |
| `ORGANIZATION_TYPES` | organizations.type | `company`, `partnership`, `sole_proprietorship`, `government_body`, `non_profit`, `other` | Company, Partnership, Sole Proprietorship, Government Body, Non-Profit, Other |
| `DEPARTMENTS` | users.department | `operations`, `management`, `engineering`, `planning`, `procurement`, `finance`, `quality_safety`, `human_resources`, `administration`, `other` | Operations, Management, Engineering, Planning, Procurement, Finance, Quality & Safety, Human Resources, Administration, Other |
| `PROJECT_TYPES` | projects.type | `residential`, `commercial`, `industrial`, `infrastructure`, `mixed_use`, `other` | Residential, Commercial, Industrial, Infrastructure, Mixed Use, Other |
| `PROJECT_STATUSES` | projects.status | `planning`, `in_progress`, `on_hold`, `completed`, `cancelled` | Planning, In Progress, On Hold, Completed, Cancelled |
| `USER_STATUSES` | users.status | `active`, `blocked` | Active, Blocked |
| `ORGANIZATION_STATUSES` | organizations.status | `active`, `suspended` | Active, Suspended |
| `CURRENCIES` | projects.currency | `INR` (the ISO code, not a slug) | INR |

Not ENUM columns:

| Constant | Column | Stored value |
| -------- | ------ | ------------ |
| `COUNTRIES` | users.phone_country, organizations.contact_phone_country, organizations.country | ISO 3166 code, default `IN`. The list adds the name and dial code |
| `BUILT_IN_ROLES` | roles.name | The label, such as `Super Administrator`, because custom role names will be free text in the same column |
| `PERMISSIONS` | permissions.name | The seven names above |

Active projects are those with a status other than `completed` and `cancelled`.

Lengths and the highest project value are in `LIMITS` (`shared/src/limits.js`).

## Personal data and retention

| Data | Why it is stored | Kept |
| ---- | ---------------- | ---- |
| users: email | Login and messages | As long as the account exists. An account that was never verified is deleted when someone signs up with its email or changes theirs to it |
| users: first_name, last_name, display_name, photo_file | Showing who someone is | As long as the account exists. A replaced photo file is deleted at once |
| users: phone_country, phone_number | Required contact detail | As long as the account exists |
| users: job_title, department | Profile | As long as the account exists |
| users: password_hash | Login | Until the password changes. Never logged or sent |
| organizations: business_email, contact phone, address | Contact details, which can be a person's own in a small business | As long as the organization exists |
| email_verification_codes: email, code_hash | Verification and its limits | Deleted 30 days after it expired |
| password_resets: user_id, token_hash | Reset | Deleted 30 days after it was used or expired |
| sessions, refresh_tokens: user_id, times, token_hash | Staying logged in, and reuse detection | Deleted 30 days after the session ended or expired. Deleting a session deletes its tokens |

IP address and browser are not stored. Erasing someone's data on request needs a separate, agreed process (DEC-008).

## Approved answers and assumptions

Answers from the product owner, 2026-12-04. There are no open questions about the schema.

| # | Question | Answer |
| - | -------- | ------ |
| 1 | Text lengths that the spec does not give | Organization and project name 150. Display name, job title, state and city 100. Street address, location and website 255. Role name 50. Phone 4 to 14 digits after the dial code |
| 2 | Project progress | Stored as a whole number from 0 to 100 |
| 3 | Project value 0 | Not allowed |
| 4 | Code limits (60 seconds, 5 per hour) | Per user and per address, also across "sign up again" and "change email". The code from sign up counts too |
| 5 | Email addresses with letters outside plain English | Not accepted |
| 6 | Who created a project | Stored in `projects.created_by_user_id`, set by the server from the logged-in user. Audit Trail can still record the full history later |
| 7 | Members of a suspended organization | They can log in, but every request for that organization is refused with a clear message. Login opens the last used active organization, if there is one. They are never sent to "create organization" |
| 8 | "Change email" to an address that another account has | That account is replaced only if it was never verified, see [replacing an unverified account](#9-replacing-an-unverified-account). A verified account is never replaced |
| 9 | Removing old codes, links and sessions | A daily script (AUTH-015, `npm run cleanup -w backend`), see [expiry and cleanup](#13-expiry-and-cleanup) |

### Assumptions

- A session that starts at sign up has no "Remember this device", so it lasts at most 24 hours.
- "At most 5 per hour" means in the last 60 minutes, not per clock hour.
- A blocked account is never replaced, even if it is unverified.
- After a password reset, and after a change of email, the user's open reset links are marked as used.
- "Resend after 60 seconds" for reset links is also enforced by the server, with the same reply as always.
- The project list is ordered newest first.
- The contact number of an organization has a country code, like the phone of a user.
- Until the admin screens exist, blocking a user and suspending an organization is done directly in the database.

### Columns left out on purpose

| Column | Reason |
| ------ | ------ |
| `organizations.public_id` | Made from `id` |
| `organizations.last_project_number` | The row lock and the unique index are enough |
| `users.last_organization_id` | `organization_members.last_used_at` |
| `users.full_name`, dial code columns | Made from other columns |
| `users.last_login_at`, failed login count | No approved use. The account is never locked |
| IP address, browser | DEC-003 |
| `deleted_at` | DEC-008: no soft delete |
| Cloud region, verified badge | Not stored, by the spec |

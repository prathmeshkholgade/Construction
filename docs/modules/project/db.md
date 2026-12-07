# Project: database

**Status: approved by the product owner on 2026-12-05 (stage 3), with three changes, see [approval](#approval).** Migrations: `backend/src/migrations/20261205100000-*` to `20261205100500-*`; seeder `20261205110000-project-permissions.cjs`.

Produced by `/db-design`, to be reviewed by `/db-design-review`. Global view: [SCHEMA.md](../../database/SCHEMA.md). Business rules (final): [README.md](README.md). Screens: [figma.md](figma.md). Conventions this design copies: [auth/db.md](../auth/db.md).

Contents: [ERD](#erd) | [Candidates](#candidate-tables) | [Conventions](#conventions) | [Tables](#tables) | [Foreign keys](#foreign-keys) | [How the rules work](#how-the-rules-work) | [Queries](#queries-and-the-indexes-they-use) | [Permissions](#permissions-for-the-seeder) | [Fixed lists](#fixed-lists-and-shared-constants) | [Personal data](#personal-data-and-retention) | [MySQL checks](#mysql-80-restrictions-this-design-relies-on) | [Assumptions](#assumptions) | [Approval](#approval)

## ERD

```mermaid
erDiagram
  organizations ||--o{ projects : runs
  users ||--o{ projects : creates
  organizations ||--o{ partners : "keeps"
  users ||--o{ partners : creates
  partners ||--|{ partner_contacts : employs
  partners |o--|| partner_contacts : "has primary"
  projects ||--o{ project_partners : "works with"
  partners ||--o{ project_partners : "works on"
  project_partners ||--o{ assigned_people : staffs
  partner_contacts ||--o{ assigned_people : "is assigned as"
  projects ||--o{ milestones : "is gated by"

  organizations {
    INT id PK
  }
  users {
    INT id PK
  }
  projects {
    INT id PK
    INT organization_id FK "UK with id"
    INT code_number "UK with organization_id"
    VARCHAR client_name "new, nullable"
    VARCHAR project_manager_name "new, nullable"
    ENUM execution_stage "new"
    INT last_gate_number "new, counter"
  }
  partners {
    INT id PK
    INT organization_id FK "UK with id"
    INT code_number "UK with organization_id"
    INT created_by_user_id FK
    INT primary_contact_id FK "nullable only inside the creating transaction"
    VARCHAR name
    ENUM type
    VARCHAR email
  }
  partner_contacts {
    INT id PK
    INT partner_id FK "UK with id, UK with email"
    VARCHAR full_name
    VARCHAR email
  }
  project_partners {
    INT id PK
    INT organization_id "FK part, to projects and partners"
    INT project_id FK "UK with partner_id"
    INT partner_id FK
    ENUM partner_role
    ENUM status
  }
  assigned_people {
    INT id PK
    INT project_partner_id FK "UK with partner_contact_id"
    INT partner_id "FK part, to project_partners and partner_contacts"
    INT partner_contact_id FK
    VARCHAR project_role "nullable"
    ENUM status
  }
  milestones {
    INT id PK
    INT project_id FK "UK with gate_number"
    INT gate_number
    VARCHAR name
    DATE planned_date
    ENUM status
    DATE actual_date "nullable"
    BOOLEAN critical_path_gate
  }
```

## Candidate tables

| Candidate | Result | Reason |
| --------- | ------ | ------ |
| New columns on `projects` | Kept | Client, project manager and execution stage are one value per project (DEC-016). Added by a new migration; the auth migration is not edited |
| `partners` | Kept | One row per firm per organization, reused by several projects (DEC-014) |
| `partner_contacts` | Kept | People at a partner, with no login |
| `project_partners` | Kept | A partner on one project: partner role and status belong here, not to the partner |
| **`assigned_people`** | Kept | GLOSSARY term "assigned person". Rejected names: `project_partner_members` (GLOSSARY says avoid "member" for these people, and SCHEMA.md plans `project_members` for users); `project_assignments` (GLOSSARY avoids "assignment" for a partner, and Task Management will have its own assignments); `project_partner_contacts` (index names such as `uq_project_partner_contacts_project_partner_id_partner_contact_id` pass MySQL's 64-character limit, and it reads like a contact list, not work on a project) |
| `milestones` | Kept | DEC-015 |
| `project_counters` (one row per project for gate numbers) | Rejected | A column on `projects` does the same with the row the transaction already locks |
| `partners.status`, `partner_contacts.status` | Rejected | Only the project partner and the assigned person are deactivated (README). A partner or contact has no state of its own |
| Lookup tables for stages, types, roles, statuses | Rejected | DEC-006 |
| Separate "primary contact" table | Rejected | One pointer column on `partners` does it, see [exactly one primary contact](#2-exactly-one-primary-contact) |

## Conventions

As in [auth/db.md, Conventions](../auth/db.md#conventions): InnoDB, `utf8mb4_unicode_ci`, **ascii** columns (`ascii_general_ci` for emails, `ascii_bin` for phone digits and country codes), `INT UNSIGNED AUTO_INCREMENT` ids, `created_at`/`updated_at` `DATETIME NOT NULL` set by Sequelize, empty optional text stored as `NULL`, "Server" in the Joi column, migrations repeat lengths and lists as literals while models read `shared/`, slugs in ENUMs (DEC-011), codes stored as numbers and formatted by the API, phones as ISO country plus digits ([auth 11](../auth/db.md#11-phone-and-country)), every locking transaction at READ COMMITTED with up to 3 tries.

Specific to this module:

- **No time column is compared by a rule**, so every time column is plain `DATETIME`. The two calendar days (`planned_date`, `actual_date`) are `DATE`, like `projects.start_date`.
- **Organization:** tables that need it for a guard carry `organization_id` (`partners`, `project_partners`). The others reach their organization through their parent: `partner_contacts` through `partners`, `assigned_people` through `project_partners`, `milestones` through `projects`. Every service first loads the parent by its id **and** `organization_id`, and then works below it (DEC-002, DEC-012).
- **Same-organization and same-partner guards** use composite foreign keys, as auth does for role scope (DEC-017). Each target is an explicit UNIQUE key with exactly the referenced columns (see [MySQL checks](#mysql-80-restrictions-this-design-relies-on)).
- **Nothing is deleted except milestones** (DEC-008, DEC-015). Every foreign key is `ON DELETE RESTRICT ON UPDATE RESTRICT`.

## Tables

### projects (changed: new migration)

Only the new columns and index. The rest is in [auth/db.md](../auth/db.md#projects).

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| client_name | VARCHAR(150) | yes | NULL | | string, trim, max 150, optional (`optionalLine`) | UI "Project Owner" (DEC-016). `_name` because it is text, not a link |
| project_manager_name | VARCHAR(100) | yes | NULL | | string, trim, max 100, optional | Text only (DEC-016). A later `project_manager_user_id` will not clash |
| execution_stage | ENUM, see [fixed lists](#fixed-lists-and-shared-constants) | no | 'planning' | | valid(`PROJECT_EXECUTION_STAGES`), required on Edit Project | The default fills existing rows and new projects (Create Project does not send it) |
| last_gate_number | INT UNSIGNED | no | 0 | | Server | Highest gate number ever given in this project, see [gate codes](#1-partner-codes-and-gate-codes). Never sent by a client, never in an Edit Project update |

Changes to existing columns: none in the schema. `projects.status` was "Server" in auth; Edit Project now accepts it: valid(`PROJECT_STATUSES`), required.

New index:

- `uq_projects_id_organization_id` (`id`, `organization_id`): target of `fk_project_partners_projects` only. Unique because `id` is.

### partners

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| organization_id | INT UNSIGNED | no | none | FK organizations; UNIQUE with code_number; UNIQUE with name; UNIQUE with id | Server | From the access token |
| code_number | INT UNSIGNED | no | none | UNIQUE with organization_id | Server | 1, 2, 3 per organization, shown as `PTR-001` |
| created_by_user_id | INT UNSIGNED | no | none | FK users | Server | DEC-010 pattern, answered at [approval](#approval). Never changed |
| primary_contact_id | INT UNSIGNED | yes | NULL | FK (primary_contact_id, id) to partner_contacts (id, partner_id) | Server; Edit Organization sends `primaryContactId`: integer, must be a contact of this partner | NULL only between the inserts of the creating transaction, see [primary contact](#2-exactly-one-primary-contact) |
| name | VARCHAR(150) | no | none | UNIQUE with organization_id | string, trim, min 1, max 150, required | Unique inside the organization, ignoring case and accents (`utf8mb4_unicode_ci`: "Café Builders" equals "Cafe Builders"). A duplicate is a 422 on `name` with the shared message "An organization with this name already exists", and the form offers the existing one |
| type | ENUM, see [fixed lists](#fixed-lists-and-shared-constants) | no | none | | valid(`PARTNER_TYPES`), required | Partner type; shown as "CONTRACT TYPE" |
| email | VARCHAR(254), ascii | no | none | | Same rule as `users.email` (`emailField`) | Company email. Not unique |
| phone_country | CHAR(2), ascii | yes | NULL | CHECK below | valid(`COUNTRIES` codes); required when a number is given | |
| phone_number | VARCHAR(14), ascii | yes | NULL | CHECK below | digits only, 4 to 14, optional | |
| city | VARCHAR(100) | no | none | | string, trim, min 1, max 100, required | Free text |
| country | CHAR(2), ascii | no | none | | valid(`COUNTRIES` codes), required | The form preselects `IN`. No database default, like `organizations.country`: a missing value is an error, not India |
| registered_address | VARCHAR(255) | yes | NULL | | string, trim, max 255, optional | |
| created_at, updated_at | DATETIME | no | none | | Server | |

Check: `chk_partners_phone`: `(phone_country IS NULL) = (phone_number IS NULL)`.

Indexes:

- `uq_partners_organization_id_code_number` (`organization_id`, `code_number`): unique codes; next code; foreign key on `organization_id`.
- `uq_partners_organization_id_name` (`organization_id`, `name`): unique names; the picker's partners of one organization in name order; "name already used" check.
- `uq_partners_id_organization_id` (`id`, `organization_id`): target of `fk_project_partners_partners` only.
- `idx_partners_primary_contact_id_id` (`primary_contact_id`, `id`): foreign key `fk_partners_partner_contacts` only (MySQL needs the child columns first, in order).
- `idx_partners_created_by_user_id` (`created_by_user_id`): foreign key only.


### partner_contacts

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| partner_id | INT UNSIGNED | no | none | FK partners; UNIQUE with email; UNIQUE with id | Server (from the URL, checked against the organization) | |
| full_name | VARCHAR(100) | no | none | | string, trim, min 1, max 100, required | One field in the form |
| email | VARCHAR(254), ascii | no | none | UNIQUE with partner_id | `emailField` | Unique within its partner only. ascii_general_ci ignores case |
| phone_country | CHAR(2), ascii | yes | NULL | CHECK below | As `partners.phone_country` | "Direct phone" |
| phone_number | VARCHAR(14), ascii | yes | NULL | CHECK below | As `partners.phone_number` | |
| designation | VARCHAR(100) | yes | NULL | | string, trim, max 100, optional | The spec's word for a contact. Grants nothing |
| created_at, updated_at | DATETIME | no | none | | Server | |

Check: `chk_partner_contacts_phone`: `(phone_country IS NULL) = (phone_number IS NULL)`.

Indexes:

- `uq_partner_contacts_partner_id_email` (`partner_id`, `email`): unique email per partner; "email already used at this partner" check; foreign key on `partner_id`.
- `uq_partner_contacts_id_partner_id` (`id`, `partner_id`): target of `fk_partners_partner_contacts` and `fk_assigned_people_partner_contacts`. The add-member picker reads the contacts of one partner through `uq_partner_contacts_partner_id_email`.

### project_partners

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK; UNIQUE with partner_id | Server | |
| organization_id | INT UNSIGNED | no | none | Part of both foreign keys | Server | Copy of the project's and the partner's organization; the foreign keys force both to be equal |
| project_id | INT UNSIGNED | no | none | FK projects (with organization_id); UNIQUE with partner_id | Server (URL) | |
| partner_id | INT UNSIGNED | no | none | FK partners (with organization_id) | Picker: integer id, required; new partner: Server | |
| partner_role | ENUM, see [fixed lists](#fixed-lists-and-shared-constants) | no | none | | valid(`PARTNER_ROLES`), required | UI "Organization role". Not `role`, which means a set of permissions |
| status | ENUM('active','inactive') | no | 'active' | | Server (Deactivate and Activate actions) | A partner chosen again for another project starts active there |
| created_at, updated_at | DATETIME | no | none | | Server | |

Indexes:

- `uq_project_partners_project_id_partner_id` (`project_id`, `partner_id`): a partner at most once per project; Organization Detail by `/projects/:projectId/organizations/:partnerId`; the picker's "not on this project".
- `idx_project_partners_project_id_organization_id` (`project_id`, `organization_id`): foreign key `fk_project_partners_projects`; the project detail list, in the order added (InnoDB appends `id`, so `ORDER BY id` needs no sort).
- `idx_project_partners_partner_id_organization_id` (`partner_id`, `organization_id`): foreign key `fk_project_partners_partners`.
- `uq_project_partners_id_partner_id` (`id`, `partner_id`): target of `fk_assigned_people_project_partners` only.

No separate foreign key from `organization_id` to `organizations`: both composite keys already end at a row whose `organization_id` has that foreign key.

### assigned_people

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| project_partner_id | INT UNSIGNED | no | none | FK project_partners (with partner_id); UNIQUE with partner_contact_id | Server (from the URL's project and partner) | |
| partner_id | INT UNSIGNED | no | none | Part of both foreign keys | Server | Copy of the project partner's partner; the foreign keys force the contact to be of the same partner |
| partner_contact_id | INT UNSIGNED | no | none | FK (partner_contact_id, partner_id) to partner_contacts (id, partner_id) | Add Member "existing contact": integer id, required; otherwise Server | |
| project_role | VARCHAR(100) | yes | NULL | | Add Member and Edit Member: string, trim, min 1, max 100, required. Add Organization and the picker (primary contact): same, optional | Shown "—" when null |
| status | ENUM('active','inactive') | no | 'active' | | Server (Deactivate and Activate actions) | |
| created_at, updated_at | DATETIME | no | none | | Server | |

Indexes:

- `uq_assigned_people_project_partner_id_partner_contact_id` (`project_partner_id`, `partner_contact_id`): a contact at most once per project partner; the people of a project partner; the active headcount; the add-member picker's "not assigned here".
- `idx_assigned_people_project_partner_id_partner_id` (`project_partner_id`, `partner_id`): foreign key `fk_assigned_people_project_partners` only.
- `idx_assigned_people_partner_contact_id_partner_id` (`partner_contact_id`, `partner_id`): foreign key `fk_assigned_people_partner_contacts`; the projects of a contact (later).

### milestones

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| project_id | INT UNSIGNED | no | none | FK projects; UNIQUE with gate_number | Server (URL) | |
| gate_number | INT UNSIGNED | no | none | UNIQUE with project_id | Server | Shown `GATE-01` (two digits at least, `GATE-100` after 99). Never changed, never reused |
| name | VARCHAR(150) | no | none | | string, trim, min 1, max 150, required | |
| description | VARCHAR(500) | yes | NULL | | string, trim, max 500, optional | |
| planned_date | DATE | no | none | | ISO date without a time, required | UI "Planned Start". No limit against the project's dates |
| status | ENUM, see [fixed lists](#fixed-lists-and-shared-constants) | no | none | CHECK below | valid(`MILESTONE_STATUSES`), required | The form starts at Upcoming. No declared default, but MySQL fills a missing NOT NULL ENUM with its first value (Upcoming) even in strict mode, so the required rule is enforced by Joi |
| actual_date | DATE | yes | NULL | CHECK below | ISO date; required when status is `completed`, forbidden (must be empty) otherwise; not after today | "Not after today" is Joi and API only |
| critical_path_gate | TINYINT(1) | no | 0 | | boolean, default false | Only stored (DEC-015) |
| created_at, updated_at | DATETIME | no | none | | Server | |

Check: `chk_milestones_actual_date`: `(status = 'completed') = (actual_date IS NOT NULL)`. Neither side can be NULL (`status` is NOT NULL, `IS NOT NULL` is never NULL), so the check is never "unknown" (MySQL passes an unknown CHECK).

Indexes:

- `uq_milestones_project_id_gate_number` (`project_id`, `gate_number`): unique gate codes; foreign key.
- `idx_milestones_project_id_planned_date_gate_number` (`project_id`, `planned_date`, `gate_number`): the milestone list in its order, without a sort.

## Foreign keys

Every foreign key: **`ON UPDATE RESTRICT`** (ids never change), and written out in both migration and model.

| Foreign key | From | To | On delete | Reason |
| ----------- | ---- | -- | --------- | ------ |
| `fk_partners_organizations` | partners.organization_id | organizations.id | RESTRICT | DEC-008 |
| `fk_partners_users` | partners.created_by_user_id | users.id | RESTRICT | DEC-008, DEC-010 |
| `fk_partners_partner_contacts` | partners (primary_contact_id, id) | partner_contacts (id, partner_id) | RESTRICT | The primary contact must be a contact **of this partner**. Contacts are never deleted |
| `fk_partner_contacts_partners` | partner_contacts.partner_id | partners.id | RESTRICT | Nothing disappears by cascade (README, Deleting) |
| `fk_project_partners_projects` | project_partners (project_id, organization_id) | projects (id, organization_id) | RESTRICT | Same-organization guard, and DEC-008 |
| `fk_project_partners_partners` | project_partners (partner_id, organization_id) | partners (id, organization_id) | RESTRICT | Same-organization guard: a project and a partner of different organizations cannot be linked |
| `fk_assigned_people_project_partners` | assigned_people (project_partner_id, partner_id) | project_partners (id, partner_id) | RESTRICT | Forces `partner_id` to be the project partner's partner |
| `fk_assigned_people_partner_contacts` | assigned_people (partner_contact_id, partner_id) | partner_contacts (id, partner_id) | RESTRICT | With the key above: the contact belongs to the project partner's partner |
| `fk_milestones_projects` | milestones.project_id | projects.id | RESTRICT | A project is never deleted; a milestone is deleted on its own |

**CHECK and foreign keys:** no CHECK in this module uses a foreign key column, and every action is RESTRICT, so MySQL's ban on CHECK columns with CASCADE or SET NULL does not apply.

**Creation order:** (1) alter `projects`; (2) `partners`, without `fk_partners_partner_contacts`; (3) `partner_contacts`, then add `fk_partners_partner_contacts` in the same migration; (4) `project_partners`; (5) `assigned_people`; (6) `milestones`; then the seeder. `partners` and `partner_contacts` point at each other, which is the only cycle, and it is why `primary_contact_id` is nullable. The `down` of step 3 drops `fk_partners_partner_contacts` before the table. The Sequelize association `Partner.belongsTo(PartnerContact, { as: 'primaryContact' })` is for includes only; the composite key exists only in the migration (as for the role scope in auth).

## How the rules work

The auth rules hold: READ COMMITTED, lock first and then decide, retry the whole transaction (at most 3 times) after a deadlock or a duplicate key on a code.

### 1. Partner codes and gate codes

**Partner code:** `partners.code_number`, formatted by the API with at least 3 digits (`PTR-001`, `PTR-1000`). Counted like project codes, because partners are never deleted:

```sql
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
START TRANSACTION;
SELECT id FROM organizations WHERE id = :org FOR UPDATE;        -- partner creations here wait
SELECT code_number FROM partners WHERE organization_id = :org
  ORDER BY code_number DESC LIMIT 1;                            -- none: last is 0
INSERT INTO partners (organization_id, code_number, primary_contact_id, ...) VALUES (:org, :last + 1, NULL, ...);
-- then the contact, the primary pointer, the project partner and the assignment: see 2 and 4
COMMIT;
```

The same organization row is locked by Create Project, so a project and a partner created at the same moment in one organization wait for each other. That is a few milliseconds and keeps one lock order for both.

**Gate code:** `milestones.gate_number`, formatted with at least 2 digits. `MAX(gate_number) + 1` would reuse the number of a deleted highest milestone, so the project keeps a counter:

```sql
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
START TRANSACTION;
SELECT last_gate_number FROM projects
  WHERE id = :project AND organization_id = :org FOR UPDATE;     -- no row: 404
UPDATE projects SET last_gate_number = :last + 1 WHERE id = :project;
INSERT INTO milestones (project_id, gate_number, ...) VALUES (:project, :last + 1, ...);
COMMIT;
```

- A failed insert rolls back the counter too, so no gap comes from errors. A deleted milestone leaves its number unused for ever.
- The counter update must not change `projects.updated_at` (raw SQL, or Sequelize `increment` with `silent: true`), so `updated_at` still means "details edited".
- Edit Project never writes `last_gate_number`: Joi does not accept it and the service updates only the listed fields.
- `uq_milestones_project_id_gate_number` is the safety net.

### 2. Exactly one primary contact

`partners.primary_contact_id` points to the primary contact, and `fk_partners_partner_contacts` (`primary_contact_id`, `id`) → `partner_contacts` (`id`, `partner_id`) forces it to be a contact of the same partner.

| Rule | Enforced by |
| ---- | ----------- |
| At most one primary per partner | The database: one column |
| The primary is a contact of that partner | The database: composite foreign key |
| Switching the primary never leaves zero or two | The database: one `UPDATE partners SET primary_contact_id = :c WHERE id = :p AND organization_id = :org`, which is atomic |
| At least one primary | The service: the only moment it is NULL is inside the creating transaction. MySQL has no deferred constraints, so with the cycle a NOT NULL column could never be filled |
| Never set back to NULL | The service and the contract: the database would accept `primary_contact_id = NULL` after creation, so the stage 4 Joi rule for a new primary is `integer().required()` without `allow(null)`, and services write the column only when creating the partner and when switching |

Insert order when a partner is created: `partners` (primary NULL) → `partner_contacts` → `UPDATE partners SET primary_contact_id`. A composite foreign key with a NULL column is not checked (InnoDB treats it as satisfied), which is what allows the first insert. Tests: a pointer to another partner's contact is refused by the database, and the service never commits a partner without its primary contact (the database test checks the creating sequence; the service test is added with the partner API).

Rejected: an `is_primary` flag on `partner_contacts` with a UNIQUE index on a generated column `IF(is_primary, partner_id, NULL)`. It also gives "at most one", without a cycle, but switching takes two updates (clear, then set), so a bug in any later code could leave zero primaries; with the pointer only the creating code can. Answered at [approval](#approval).

### 3. Same organization, same partner

Two chains of composite keys, as in [auth 5](../auth/db.md#5-a-member-cannot-hold-another-organizations-role):

- `project_partners.organization_id` must equal the project's organization (`fk_project_partners_projects`) **and** the partner's (`fk_project_partners_partners`). Example: project 5 of organization 1 and partner 9 of organization 2: organization_id 1 fails the second key, 2 fails the first.
- `assigned_people.partner_id` must equal the project partner's partner (`fk_assigned_people_project_partners`) **and** the contact's partner (`fk_assigned_people_partner_contacts`). A contact of another partner, and so of any other organization, is refused.
- `partners.primary_contact_id` must be a contact of the same partner (rule 2).

The service fills the copy columns from the parent rows it loaded with the organization filter, never from the request body. Without the guards, a forgotten check would mix organizations' data, which DEC-002 forbids.

### 4. Adding partners and people

| Action | Transaction |
| ------ | ----------- |
| New partner on a project | Lock the organization; next partner code; insert partner, contact, set primary; insert project partner (`active`); insert the primary's assignment (`active`, optional project role). All or nothing |
| Choose an existing partner | Load the project by id and organization; lock the organization row and refuse it if it was suspended meanwhile; lock the partner row (`FOR UPDATE`, by id and organization) and read its `primary_contact_id`; insert the project partner and the primary's assignment. A duplicate on `uq_project_partners_project_id_partner_id` is a field error "already on this project" |
| Add Member | Lock the project partner row (by project, partner and organization) and refuse if it is `inactive` (README: nobody new while inactive; the database cannot express it). Existing contact: insert the assignment; a duplicate on the unique key is a field error. New contact: insert the contact (a duplicate email at this partner is a field error), then the assignment |
| Deactivate or activate | One `UPDATE ... SET status` by id with the organization (or parent) filter. Assigned people keep their status |
| Switch primary | Rule 2. Assignments do not change |
| Edit Organization | Lock the organization row (refused if suspended meanwhile), then the partner row; check the name like Add Organization; update the partner, the chosen contact and the project partner. Add and Edit Member lock the partner row before the project partner row, so every partner write locks organization → partner → project partner and none waits in the other order (stage 8 review, 2026-12-07) |

### 5. Actual date

| Rule | Where |
| ---- | ----- |
| Set when status is Completed, empty otherwise | `chk_milestones_actual_date` and Joi |
| Not after today | Joi and the API only: a CHECK cannot use `CURDATE()` (not deterministic). "Today" is the date in India (`APP_TIME_ZONE`, stage 4 approval) |
| Before or after the planned date | Both allowed, no check |

## Queries and the indexes they use

Every query is scoped to the organization: directly (`organization_id = :org`) or through a parent loaded that way.

| Query | Shape | Index |
| ----- | ----- | ----- |
| Project detail: partners | `project_partners pp WHERE pp.project_id = :p AND pp.organization_id = :org ORDER BY pp.id`, JOIN `partners` by PK, LEFT JOIN `partner_contacts` on `primary_contact_id` (PK), active headcount `COUNT(*) ... WHERE project_partner_id = pp.id AND status = 'active'` | `idx_project_partners_project_id_organization_id`; PKs; `uq_assigned_people_project_partner_id_partner_contact_id` |
| Organization Detail | One project partner by (`project_id`, `partner_id`) and organization; partner and primary contact by PK; its assigned people JOIN contacts, primary first, then `full_name`, then `id` | `uq_project_partners_project_id_partner_id`; `uq_assigned_people_...` |
| Picker: partners not on this project | `partners pa WHERE pa.organization_id = :org AND pa.name LIKE :q AND NOT EXISTS (SELECT 1 FROM project_partners pp WHERE pp.project_id = :p AND pp.partner_id = pa.id) ORDER BY pa.name, pa.code_number LIMIT 50`, plus a COUNT of the same filter for `meta.total` | `uq_partners_organization_id_name`: one organization, already in name order (names are unique, so no second sort key). `LIKE '%text%'` is checked row by row inside that range; an organization has hundreds of partners. `%` and `_` in the search are escaped. `uq_project_partners_project_id_partner_id` for NOT EXISTS |
| Add-member picker | `partner_contacts c WHERE c.partner_id = :partner AND NOT EXISTS (SELECT 1 FROM assigned_people a WHERE a.project_partner_id = :pp AND a.partner_contact_id = c.id) ORDER BY c.full_name` (the project partner was loaded with the organization first) | `uq_partner_contacts_partner_id_email`; `uq_assigned_people_...` |
| Milestones | `milestones WHERE project_id = :p ORDER BY planned_date, gate_number` (project loaded with the organization first) | `idx_milestones_project_id_planned_date_gate_number` |
| Next partner code | [Rule 1](#1-partner-codes-and-gate-codes) | `uq_partners_organization_id_code_number` |
| Next gate number | [Rule 1](#1-partner-codes-and-gate-codes) | `projects` PK |

The active headcount is one `GROUP BY project_partner_id` query (or the correlated COUNT above) for the whole table, never a Sequelize `include` of `assignedPeople` per row, which would load every person.

## Permissions for the seeder

A new seeder (`<timestamp>-project-permissions.cjs`), needed in every environment. It finds roles by `organization_id IS NULL` and name, never the name alone.

| Permission | Allows | Super Administrator | Administrator | Project Manager | Member |
| ---------- | ------ | :-: | :-: | :-: | :-: |
| `partners.manage` | Add, choose, edit, deactivate and activate partners, contacts and assigned people | yes | yes | yes | no |
| `milestones.manage` | Add, edit and delete milestones | yes | yes | yes | no |

- 2 `permissions` rows, 6 `role_permissions` rows. Reading uses `projects.view` and Edit Project `projects.edit` (auth).
- `PERMISSIONS` in `shared/src/constants/auth.constants.js` gets `partnersManage` and `milestonesManage`.
- `down` deletes every grant of the 2 permissions first (the 6 built-in rows, and any custom-role grants added later, because the permission itself goes) (`fk_role_permissions_permissions` is RESTRICT), then the 2 permissions. On a test database, undo this seeder before the auth seeder.

## Fixed lists and shared constants

Slugs stored, labels in `shared/` (DEC-006, DEC-011). Names chosen not to clash with `ORGANIZATION_TYPES` or `PROJECT_STATUSES`.

| Constant (file) | Column | Slugs, in order | Labels |
| --------------- | ------ | --------------- | ------ |
| `PROJECT_EXECUTION_STAGES` (`project.constants.js`) | projects.execution_stage | `planning`, `design_approvals`, `site_mobilisation`, `substructure_works`, `superstructure_works`, `mep_finishing_works`, `testing_commissioning`, `handover` | Planning, Design & Approvals, Site Mobilisation, Substructure Works, Superstructure Works, MEP & Finishing Works, Testing & Commissioning, Handover |
| `PARTNER_TYPES` (new `partner.constants.js`) | partners.type | `contractor`, `subcontractor`, `consultant`, `supplier`, `other` | Contractor, Subcontractor, Consultant, Supplier, Other |
| `PARTNER_ROLES` (`partner.constants.js`) | project_partners.partner_role | `main_contractor`, `subcontractor`, `architect`, `structural_consultant`, `mep_consultant`, `project_management_consultant`, `quantity_surveyor`, `supplier`, `other` | Main Contractor, Subcontractor, Architect, Structural Consultant, MEP Consultant, Project Management Consultant, Quantity Surveyor, Supplier, Other |
| `PROJECT_PARTNER_STATUSES` (`partner.constants.js`) | project_partners.status | `active`, `inactive` | Active, Inactive |
| `ASSIGNED_PERSON_STATUSES` (`partner.constants.js`) | assigned_people.status | `active`, `inactive` | Active, Inactive |
| `MILESTONE_STATUSES` (new `milestone.constants.js`) | milestones.status | `upcoming`, `in_progress`, `completed`, `delayed` | Upcoming, In Progress, Completed, Delayed |

Two status constants with the same values, because each list could grow on its own. `COUNTRIES` is reused for the partner and contact phone countries and `partners.country`.

New `LIMITS` keys (`shared/src/limits.js`): `project.clientName: 150`, `project.projectManagerName: 100`, `partner: { name: 150, city: 100, registeredAddress: 255 }`, `partnerContact: { fullName: 100, designation: 100 }`, `assignedPerson: { projectRole: 100 }`, `milestone: { name: 150, description: 500 }`. Emails and phones use the existing `LIMITS.email` and `LIMITS.phone`.

## Personal data and retention

| Data | Why it is stored | Kept |
| ---- | ---------------- | ---- |
| partner_contacts: full_name, email, phone, designation | Who to contact at a partner | As long as the contact exists, which is for ever: contacts are never deleted |
| partners: email, phone, registered_address | Company contact details; can be a person's own for a one-person firm | As long as the partner exists (for ever) |
| assigned_people: project_role, status | Who works on which project | For ever |
| projects: project_manager_name, client_name | Shown on the project; the client can be a private person | As long as the project exists (DEC-008) |
| partners.created_by_user_id | Who added the partner (DEC-010 pattern) | For ever |

Erasing a person's data on request needs the separate process of DEC-008. Because these rows are never deleted, erasure overwrites them in place: `full_name`, phone and `designation` cleared or replaced, and `email` set to `erased-<id>@invalid`, which stays unique within the partner. Milestones hold no personal data.

## MySQL 8.0 restrictions this design relies on

Checked against the MySQL 8.0 reference manual (FOREIGN KEY constraints, CHECK constraints, generated columns).

| Restriction | Effect here |
| ----------- | ----------- |
| The child needs an index whose **first** columns are the foreign key columns, in order | Explicit `idx_` indexes for every composite key (`idx_partners_primary_contact_id_id`, `idx_project_partners_project_id_organization_id`, ...), named, so MySQL does not add unnamed ones |
| The parent needs an index whose first columns are the referenced columns. InnoDB accepts non-unique or partial keys, but that is non-standard and is refused by default from MySQL 8.4 (`restrict_fk_on_non_standard_key`) | Every target is a UNIQUE key on exactly the referenced columns: `uq_projects_id_organization_id`, `uq_partners_id_organization_id`, `uq_partner_contacts_id_partner_id`, `uq_project_partners_id_partner_id` |
| A composite foreign key with any NULL column is not checked | Allows inserting a partner with `primary_contact_id` NULL before its contact exists |
| No deferred constraints in InnoDB | Why `primary_contact_id` cannot be NOT NULL |
| CHECK is refused on columns used by a foreign key with CASCADE or SET NULL; CHECK cannot use non-deterministic functions (`CURDATE()`), subqueries or AUTO_INCREMENT columns; a CHECK that evaluates to NULL passes | No CHECK touches a foreign key column; "not after today" stays in the API; the CHECKs are written so they are never NULL |
| A foreign key cannot reference a VIRTUAL generated column; CASCADE or SET NULL is refused on the base column of a STORED one; a UNIQUE index may be on a VIRTUAL column | Only matters for the rejected `is_primary` design. No generated column is used |
| UNIQUE treats every NULL as different | No UNIQUE key here includes a nullable column, so nothing slips through |
| Integer types of a foreign key and its target must match in size and sign | Every id and copy column is INT UNSIGNED |
| Identifiers at most 64 characters | The longest name, `uq_assigned_people_project_partner_id_partner_contact_id`, has 56 |
| ADD COLUMN NOT NULL with a DEFAULT fills existing rows | `execution_stage` = `planning` and `last_gate_number` = 0 for existing projects |
| The partner search escapes `\`, `%` and `_` with a backslash, MySQL's default `LIKE` escape character | The server must not run with `sql_mode` `NO_BACKSLASH_ESCAPES`; with it, the search would over-match (never inject: values are bound). Found at the stage 8 security review, 2026-12-07 |

## Assumptions

1. Lengths the spec does not give: partner name 150, email 254 ascii, city 100, registered address 255, contact full name 100, designation 100, project role 100, milestone name 150, milestone description 500, phones as auth (ISO country, 4 to 14 digits).
2. Column names: `client_name`, `project_manager_name`, `partners.type`, `project_partners.partner_role`, `milestones.critical_path_gate`, `partners.registered_address`.
3. `partners.country` has no database default; the form preselects India.
4. `milestones.status` has no declared default; the dialog starts at Upcoming. MySQL still stores the first value (Upcoming) when an INSERT leaves the column out, so "required" is enforced by the shared Joi schema, not by the database (found while testing, 2026-12-05).
5. The project detail lists partners in the order they were added (`project_partners.id`), whatever their status, so a deactivated row does not jump. Organization Detail lists the primary contact first, then by full name.
6. The picker lists partners by name and searches the name only (not the code).
7. A partner phone needs both country and number, like auth.
8. "Today" for the actual date is decided with the API contract (stage 4).

### Columns left out on purpose

| Column | Reason |
| ------ | ------ |
| `organizations.last_partner_number` | Row lock and unique index are enough; partners are never deleted |
| `partner_contacts.organization_id`, `assigned_people.organization_id`, `milestones.organization_id` | Reached through the parent, which is loaded with the organization; the composite keys already guard the links |
| `partner_contacts.is_primary` | `partners.primary_contact_id` |
| `deactivated_at`, `deactivated_by_user_id` | No screen shows them; Audit Trail later |
| `created_by_user_id` on contacts, project partners, assigned people, milestones | See open question 3 |
| `partner_contacts.user_id` | Logins for contacts are later work (DEC-014) |
| Milestone WBS code, phase, baseline | Out of scope (README) |
| `deleted_at` | DEC-008; milestones are hard deleted (DEC-015) |
| Formatted codes (`PTR-001`, `GATE-01`) | Formatted by the API from the numbers |

## Approval

Approved by the product owner on 2026-12-05, with the five recommended answers: the table is `assigned_people`; the primary contact is the pointer `partners.primary_contact_id`; `partners.created_by_user_id` is stored; the gate counter is `projects.last_gate_number`; partners are listed on the project in the order added.

Changes at approval:

1. **Primary contact pointer made safe.** It stays nullable, because of the cycle. Partner, contact and pointer are created in one transaction, and the service never leaves a partner without a primary. The pointer is the composite key (`primary_contact_id`, `id`) → `partner_contacts` (`id`, `partner_id`), with the unique target `uq_partner_contacts_id_partner_id`. Tests prove that a pointer to another partner's contact is refused, and that a partner is never saved without its primary contact. The same target serves `fk_assigned_people_partner_contacts`, whose columns were turned around to (`partner_contact_id`, `partner_id`), so `partner_contacts` has one composite target instead of two.
2. **Partner names are unique within an organization:** `uq_partners_organization_id_name`. The API answers a duplicate with a shared message ("An organization with this name already exists"), and the add form suggests the existing partner. This changes the stage 1 rule "Name and email do not have to be unique": the email still does not.
3. **`projects.last_gate_number`** is NOT NULL with default 0, so existing projects work (as proposed).

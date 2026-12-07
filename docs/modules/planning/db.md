# Planning & Scheduling: Database

Produced by `/db-design planning`, reviewed by `/db-design-review planning` (report at the end). Global view: `docs/database/SCHEMA.md` (updated after approval). Rules: `.claude/rules/database.md`, DEC-011, DEC-017.

**Status: approved by the product owner on 2026-12-07, with [D1](#d1-three-indexes-on-other-modules-tables) option 1 and D2 to D5. Migrated:** 7 migrations (`backend/src/migrations/20261207100000` to `20261207100600`), 6 models, seeder `20261207110000-planning-permissions`; tested up, down, up on `construction_planning_test`. Whole schema: [SCHEMA.md](../../database/SCHEMA.md).

## ERD

```mermaid
erDiagram
  projects ||--o| project_plans : "is planned by"
  project_plans ||--o{ activities : groups
  activities ||--o{ sub_activities : "is split into"
  project_partners |o--o{ sub_activities : "is responsible for"
  assigned_people |o--o{ sub_activities : "carries out"
  sub_activities ||--o{ activity_locations : "takes place at"
  structure_items ||--o{ activity_locations : "is the place of"
  project_structures ||--o{ activity_locations : "scopes"
  sub_activities ||--o{ activity_dependencies : "is successor in"
  sub_activities ||--o{ activity_dependencies : "is predecessor in"
  sub_activities ||--o{ sub_activity_approvals : "is decided by"
  users ||--o{ sub_activity_approvals : decides
  users ||--o{ activities : creates
  users ||--o{ sub_activities : "creates / last edits"
```

## Design in short

- **Six tables**, all owned by this module: `project_plans`, `activities`, `sub_activities`, `activity_locations`, `activity_dependencies`, `sub_activity_approvals`. No column of another module's table changes.
- **Scope column `project_id` everywhere.** Every child row repeats its project, and composite foreign keys to UNIQUE (`id`, `project_id`) targets force the copy to be right (DEC-017). A sub-activity cannot sit under another project's activity, and a dependency or location cannot join two projects.
- **The organization is reached through `projects`**, as `milestones` and the structure tables do: the service loads the project by id **and** `req.auth.organizationId` first (DEC-002, DEC-012).
- **`project_plans`** is one row per project: the counter of activity codes and the row every write locks (as `project_structures`, DEC-037). `projects` gets no column.
- **Two tables for the two levels**, because only sub-activities have dates, an organization, locations, dependencies and approval: every column of `sub_activities` is meaningful, with no "only on level 2" CHECKs.
- **The approval rules the database can see are CHECKs:** Not planned exactly when the dates or the organization are missing; dates both set or both empty; finish on or after start; both on Monday to Saturday; a person only with an organization; a rejection always with a reason.
- **Whole-list saves with positions 1 to 20** for locations and predecessors (as specifications, DEC-038), so the database itself refuses a 21st.

## Tables

Types follow DEC-011: ENUMs hold slugs; dates are `DATE`; times are `DATETIME` (UTC); nothing here is compared with an expiry, so no `DATETIME(3)`. Engine InnoDB, `utf8mb4` / `utf8mb4_unicode_ci` (as every existing table; names compare ignoring case and accents). Every table has `created_at` and `updated_at` (`DATETIME`, not null).

### project_plans

One per project. Created with the project's first activity, in the same transaction.

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | – | |
| project_id | INT UNSIGNED | no | | UNIQUE, FK → `projects.id` RESTRICT/RESTRICT | params `projectId` | One plan per project |
| last_activity_number | INT UNSIGNED | no | 0 | | – | Highest code number ever given in this project, to an activity or a sub-activity. Never lowered (DEC-045) |
| created_at, updated_at | DATETIME | no | | | – | |

Indexes:

- `uq_project_plans_project_id` (`project_id`): one plan per project; the plan of a project (every request starts here); the row each write locks; foreign key; **target of `fk_activities_project_plans`** (a UNIQUE key on exactly the referenced column).

### activities

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | – | |
| project_id | INT UNSIGNED | no | | FK → `project_plans.project_id` RESTRICT/RESTRICT | – | Scope |
| code_number | INT UNSIGNED | no | | CHECK ≥ 1; UNIQUE with `project_id` | – | Shown as `ACT-001` |
| name | VARCHAR(150) | no | | | `string().trim().min(1).max(150)` | Not unique (A1) |
| position | INT UNSIGNED | no | | CHECK ≥ 1 | – (move: `integer().min(1)`) | Order in the plan; gaps allowed |
| created_by_user_id | INT UNSIGNED | no | | FK → `users.id` RESTRICT/RESTRICT | – | Set by the server (DEC-010 reasoning: cannot be filled in later) |
| created_at, updated_at | DATETIME | no | | | – | |

Indexes:

- `uq_activities_project_id_code_number` (`project_id`, `code_number`): unique codes; foreign key on `project_id`; the whole plan's activities.
- `uq_activities_id_project_id` (`id`, `project_id`): target of `fk_sub_activities_activities` only. Unique because `id` is.
- `idx_activities_project_id_position` (`project_id`, `position`): the activities in order; reorder. Not unique, so a reorder can rewrite several positions in one statement (DEC-036).
- `idx_activities_created_by_user_id`: foreign key.

### sub_activities

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | – | |
| activity_id | INT UNSIGNED | no | | FK (`activity_id`, `project_id`) → `activities` (`id`, `project_id`) RESTRICT/RESTRICT | – | Never changes (no move to another activity, A2) |
| project_id | INT UNSIGNED | no | | part of the FKs above and below | – | Scope, forced by the key to the activity |
| code_number | INT UNSIGNED | no | | CHECK ≥ 1; UNIQUE with `project_id` | – | Same counter as activities |
| name | VARCHAR(150) | no | | | `string().trim().min(1).max(150)` | |
| position | INT UNSIGNED | no | | CHECK ≥ 1 | – | Order inside its activity |
| planned_start | DATE | yes | NULL | `chk_sub_activities_dates`, `chk_sub_activities_working_days` | `date()`, working day | |
| planned_finish | DATE | yes | NULL | as above | `date().min(ref('plannedStart'))`, working day | |
| project_partner_id | INT UNSIGNED | yes | NULL | FK (`project_partner_id`, `project_id`) → `project_partners` (`id`, `project_id`) RESTRICT/RESTRICT ([D1](#d1-three-indexes-on-other-modules-tables)) | `integer().positive()` | Responsible organization |
| assigned_person_id | INT UNSIGNED | yes | NULL | FK (`assigned_person_id`, `project_partner_id`) → `assigned_people` (`id`, `project_partner_id`) RESTRICT/RESTRICT ([D1](#d1-three-indexes-on-other-modules-tables)); `chk_sub_activities_person` | `integer().positive().allow(null)` | Must be of the responsible organization |
| estimated_cost | DECIMAL(15,2) | yes | NULL | CHECK > 0 | `number().positive().precision(2).max(9999999999999.99).allow(null)` | INR; exception to DECIMAL(12,2) as project value (DEC-006, DEC-044) |
| approval_status | ENUM('not_planned','pending','approved','rejected') | no | 'not_planned' | `chk_sub_activities_not_planned` | `valid(...)` in `shared/` (labels there) | DEC-042 |
| last_edited_by_user_id | INT UNSIGNED | no | | FK → `users.id` RESTRICT/RESTRICT | – | The last editor: may not approve or reject (DEC-042) |
| last_edited_at | DATETIME | no | | | – | When the plan last changed ("Last changed by … on …") |
| created_by_user_id | INT UNSIGNED | no | | FK → `users.id` RESTRICT/RESTRICT | – | |
| created_at, updated_at | DATETIME | no | | | – | `updated_at` also moves on approve and reject; `last_edited_at` does not |

Checks:

- `chk_sub_activities_dates`: `(planned_start IS NULL) = (planned_finish IS NULL) AND (planned_finish IS NULL OR planned_finish >= planned_start)`.
- `chk_sub_activities_working_days`: `(planned_start IS NULL OR DAYOFWEEK(planned_start) <> 1) AND (planned_finish IS NULL OR DAYOFWEEK(planned_finish) <> 1)` (1 = Sunday; DEC-040).
- `chk_sub_activities_person`: `assigned_person_id IS NULL OR project_partner_id IS NOT NULL`.
- `chk_sub_activities_estimated_cost`: `estimated_cost IS NULL OR estimated_cost > 0`.
- `chk_sub_activities_not_planned`: `(approval_status = 'not_planned') = (planned_start IS NULL OR project_partner_id IS NULL)`. Both sides are never NULL, so the check is never "unknown" (which MySQL would pass), as `chk_milestones_actual_date`.
- `chk_sub_activities_code_number`: `code_number >= 1`; `chk_sub_activities_position`: `position >= 1`.

Indexes:

- `uq_sub_activities_project_id_code_number` (`project_id`, `code_number`): unique codes; the whole plan's sub-activities.
- `uq_sub_activities_id_project_id` (`id`, `project_id`): target of the keys from `activity_locations` and `activity_dependencies`. Unique because `id` is.
- `idx_sub_activities_activity_id_project_id_position` (`activity_id`, `project_id`, `position`): foreign key to the activity; the sub-activities of one activity in order; reorder; "has an Approved sub-activity" before deleting an activity.
- `idx_sub_activities_project_partner_id_project_id`: foreign key.
- `idx_sub_activities_assigned_person_id_project_partner_id`: foreign key.
- `idx_sub_activities_created_by_user_id`, `idx_sub_activities_last_edited_by_user_id`: foreign keys.

### activity_locations

A sub-activity at one structure item. Saved as a whole list (0 to 20).

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | – | |
| sub_activity_id | INT UNSIGNED | no | | FK (`sub_activity_id`, `project_id`) → `sub_activities` (`id`, `project_id`) **CASCADE**/RESTRICT | – | Deleted with its sub-activity |
| project_id | INT UNSIGNED | no | | part of two FKs | – | Scope |
| structure_id | INT UNSIGNED | no | | FK (`structure_id`, `project_id`) → `project_structures` (`id`, `project_id`) RESTRICT/RESTRICT ([D1](#d1-three-indexes-on-other-modules-tables)) | – | The project's structure. Named `structure_id`, not `project_structure_id`, to keep the index name below within 64 characters |
| structure_item_id | INT UNSIGNED | no | | FK (`structure_item_id`, `structure_id`, `item_level`) → `structure_items` (`id`, `project_structure_id`, `level`) RESTRICT/RESTRICT | `array().items(integer().positive()).unique().max(20)` | **RESTRICT:** a linked item cannot be deleted (DEC-043). Uses the existing `uq_structure_items_id_project_structure_id_level` |
| item_level | TINYINT UNSIGNED | no | | part of the FK above | – | Copy of the item's level (1 to 3), needed because the only UNIQUE target on `structure_items` includes `level`. An item never changes level (no move, DEC-032) |
| position | TINYINT UNSIGNED | no | | CHECK 1 to 20; UNIQUE with `sub_activity_id` | – | Order as saved; the database refuses a 21st |
| created_at, updated_at | DATETIME | no | | | – | |

Indexes:

- `uq_activity_locations_sub_activity_id_structure_item_id`: an item at most once per sub-activity; the locations of a sub-activity.
- `uq_activity_locations_sub_activity_id_position`: at most 20, with `chk_activity_locations_position` (`position BETWEEN 1 AND 20`).
- `idx_activity_locations_sub_activity_id_project_id`: foreign key to the sub-activity.
- `idx_activity_locations_structure_item_id_structure_id_item_level` (61 characters): foreign key to the item; **Project Structure's delete check** "how many sub-activities link to these items".
- `idx_activity_locations_structure_id_project_id`: foreign key to the structure.

### activity_dependencies

A predecessor and a successor in the same project. Saved as the successor's whole list (0 to 20). Build stage 2, but designed and migrated now so stage 2 needs no new migration.

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | – | |
| project_id | INT UNSIGNED | no | | part of both FKs | – | Scope: both ends in this project |
| successor_id | INT UNSIGNED | no | | FK (`successor_id`, `project_id`) → `sub_activities` (`id`, `project_id`) RESTRICT/RESTRICT | params | |
| predecessor_id | INT UNSIGNED | no | | FK (`predecessor_id`, `project_id`) → `sub_activities` (`id`, `project_id`) RESTRICT/RESTRICT | `integer().positive()`, not the successor, unique in the list | |
| type | ENUM('fs','ss','ff','sf') | no | 'fs' | | `valid('fs','ss','ff','sf')` | Labels FS/SS/FF/SF in `shared/` |
| lag_days | SMALLINT (signed) | no | 0 | CHECK -365 to 365 | `integer().min(-365).max(365)` | Working days; negative is a lead (DEC-041) |
| position | TINYINT UNSIGNED | no | | CHECK 1 to 20; UNIQUE with `successor_id` | – | The database refuses a 21st predecessor |
| created_at, updated_at | DATETIME | no | | | – | |

Checks: `chk_activity_dependencies_not_self` (`predecessor_id <> successor_id`), `chk_activity_dependencies_lag_days` (`lag_days BETWEEN -365 AND 365`), `chk_activity_dependencies_position` (`position BETWEEN 1 AND 20`).

Indexes:

- `uq_activity_dependencies_successor_id_predecessor_id`: one dependency per pair; the predecessors of a sub-activity.
- `uq_activity_dependencies_successor_id_position`: at most 20.
- `idx_activity_dependencies_successor_id_project_id`, `idx_activity_dependencies_predecessor_id_project_id`: foreign keys; the second also finds the successors of a sub-activity (delete, conflict flags).

**Why RESTRICT, not CASCADE:** MySQL refuses `ON DELETE CASCADE` on a column used in a CHECK, and both ends are in `chk_activity_dependencies_not_self`. The service deletes a sub-activity's dependencies on both sides first, in the same transaction (as DEC-036 does for branches). The check is kept, because a self-link would make the cycle check loop.

Cycles cannot be a database rule. The service checks them under the plan lock, on the whole plan (at most 2,000 sub-activities and 40,000 dependencies), before saving a list.

### sub_activity_approvals

The approval history: one row per approve or reject. Rows are never changed.

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | – | Order of the history |
| sub_activity_id | INT UNSIGNED | no | | FK → `sub_activities.id` **CASCADE**/RESTRICT | params | Deleted with its sub-activity |
| decision | ENUM('approved','rejected') | no | | `chk_sub_activity_approvals_reason` | – (from the route) | |
| note | VARCHAR(1000) | yes | NULL | | approve: `string().trim().max(1000).allow('', null)` (empty stored as NULL); reject: `string().trim().min(1).max(1000).required()` | The note or the rejection reason (A3) |
| decided_by_user_id | INT UNSIGNED | no | | FK → `users.id` RESTRICT/RESTRICT | – | Never the sub-activity's last editor (service, DEC-042) |
| created_at, updated_at | DATETIME | no | | | – | `created_at` is when the decision was made |

Check: `chk_sub_activity_approvals_reason`: `decision <> 'rejected' OR note IS NOT NULL`.

Indexes:

- `idx_sub_activity_approvals_sub_activity_id` (`sub_activity_id`): foreign key; the history of a sub-activity, newest first (`ORDER BY id DESC`, InnoDB appends the PK).
- `idx_sub_activity_approvals_decided_by_user_id`: foreign key.

No project scope column: the history is only reached through its sub-activity, which the service loads by id and project first. Nothing else points at an approval.

## D1: Three indexes on other modules' tables

**Decided 2026-12-07: option 1.** The product owner approved the three indexes, added by migration `20261207100200-add-planning-targets-to-project-tables` (its `down` drops them). They are listed under "Expected merge conflicts" in `docs/execution/planning/STATUS.md`.

To force in the database that a sub-activity's responsible organization, person and structure are of the **same project** (DEC-017), the composite keys above need a UNIQUE target on exactly the referenced columns. These targets do not exist yet:

| Table (module) | New index | Serves |
| -------------- | --------- | ------ |
| `project_partners` (Project) | `uq_project_partners_id_project_id` (`id`, `project_id`) | `fk_sub_activities_project_partners` |
| `assigned_people` (Project) | `uq_assigned_people_id_project_partner_id` (`id`, `project_partner_id`) | `fk_sub_activities_assigned_people` |
| `project_structures` (Project Structure) | `uq_project_structures_id_project_id` (`id`, `project_id`) | `fk_activity_locations_project_structures` |

- What changes: three indexes only, added by this module's migrations (their own `down` drops them). **No column, no data, no existing key or index changes.** Each is unique because `id` is, so it can never refuse a row. The tables are small; MySQL 8 builds such an index in place. Their models and services need no change.
- What it costs: three more indexes on another module's tables, owned by this module; they cannot be dropped while Planning's keys use them.
- **Option 1 (recommended): add the three indexes.** The database refuses another project's organization, person or structure, as DEC-017 does for every other scope in the project.
- **Option 2: no change to their tables.** The three keys become single-column keys (`project_partner_id` → `project_partners.id`, `assigned_person_id` → `assigned_people.id`, and no key from `structure_id`). The service checks the project of each under the plan lock, with tests for each case. DEC-017 rejected this for the project module ("one missed check leaks data across organizations").

The rest of the design is the same either way.

## How the rules work

| Rule | Where it is enforced | Notes |
| ---- | -------------------- | ----- |
| Same project for every child, organization, person, structure | Composite FKs (D1 for three of them) | The service also loads every id by project, to answer 404 / 422 with a message |
| Codes `ACT-nnn` unique per project, never reused | `last_activity_number` under the plan lock; `uq_activities_project_id_code_number`, `uq_sub_activities_project_id_code_number` as safety nets | An activity and a sub-activity could share a number only through a bug in the counter: no cross-table key exists. Tested |
| At most 200 activities, 2,000 sub-activities | Service, under the plan lock | As Project Structure's 2,000 (DEC-033) |
| At most 20 locations, 20 predecessors | `position` 1 to 20, unique per owner | Joi `max(20)` for the message |
| Not planned ⇔ no dates or no organization | `chk_sub_activities_not_planned` | The service sets Pending; the database refuses a mismatch |
| Dates on Monday to Saturday, finish ≥ start | `chk_sub_activities_working_days`, `chk_sub_activities_dates` | Shared helper for the message |
| Person only of the responsible organization | `chk_sub_activities_person`; `fk_sub_activities_assigned_people` (D1) | Changing the organization clears a person of another one (service) |
| Organization and person active when chosen | Service: reads them `FOR SHARE` under the plan lock | Later deactivation keeps the link (README) |
| Only Pending can be approved or rejected; not by the last editor | Service, under the plan lock | 409 with a message; history row and status change in one transaction |
| A change to a planned field of an Approved/Rejected sub-activity makes it Pending | Service | Same transaction as the change |
| Approved cannot be deleted; an activity with an Approved sub-activity cannot be deleted | Service, under the plan lock | |
| Locations only from a published structure | Service: reads `project_structures` `FOR SHARE` | |
| A linked structure item cannot be deleted | `fk_activity_locations_structure_items` RESTRICT; Project Structure's delete counts the links first (DEC-043) | |
| No self-link, lag range | CHECKs | |
| No cycle | Service, on the whole plan, under the plan lock | The error names the cycle by codes |

### Locks and transactions

The auth rules hold (DEC-011): READ COMMITTED, lock first and then decide, retry the whole transaction after a deadlock, at most 3 tries.

1. Every write to a plan first locks its `project_plans` row (`SELECT … FOR UPDATE`). The first activity of a project inserts the row; two first activities at once collide on `uq_project_plans_project_id`, and the loser retries (as `project_structures`).
2. Then, when needed, it reads other modules' rows with `FOR SHARE`: the project partner and assigned person being chosen, and the project structure when locations are saved. **The structure is locked before any `activity_locations` row is written.**
3. This module never locks `projects` and never waits on a Project or Project Structure lock while holding a lock those modules wait for:
   - Project's deactivate takes `project_partners` / `assigned_people` `FOR UPDATE` and never touches Planning tables.
   - Project Structure's delete takes `project_structures` `FOR UPDATE`, then counts and checks `activity_locations` (the RESTRICT check reads them with a shared lock). Planning takes the structure's shared lock **before** inserting links, so it waits for a running delete instead of holding a link row the delete needs. No cycle is possible.

## Main queries

| Query | Shape | Index |
| ----- | ----- | ----- |
| Load the whole plan | Plan by `project_id`; activities `WHERE project_id = ?`; sub-activities `WHERE project_id = ?`, joined to partners, people (and contacts), their locations (with structure items for names and WBS IDs), dependencies and the latest approval; ordered in the API | `uq_project_plans_project_id`; `uq_activities_project_id_code_number`; `uq_sub_activities_project_id_code_number`; `uq_activity_locations_sub_activity_id_structure_item_id`; `uq_activity_dependencies_successor_id_predecessor_id`; `idx_sub_activity_approvals_sub_activity_id`. At most 2,000 sub-activities, so ordering in memory is cheap |
| Next code | Plan row `FOR UPDATE`, `last_activity_number + n` | PK |
| Reorder | Rewrite the positions of one sibling group in one statement | `idx_activities_project_id_position`, `idx_sub_activities_activity_id_project_id_position` |
| Approval history | `WHERE sub_activity_id = ? ORDER BY id DESC` | `idx_sub_activity_approvals_sub_activity_id` |
| Successors of a sub-activity (delete, conflicts) | `WHERE predecessor_id = ?` | `idx_activity_dependencies_predecessor_id_project_id` |
| Project Structure delete check | `COUNT(DISTINCT sub_activity_id) … WHERE structure_item_id IN (branch)` | `idx_activity_locations_structure_item_id_structure_id_item_level` |

## Personal data and retention

- `created_by_user_id`, `last_edited_by_user_id`, `decided_by_user_id`: who planned and who decided, kept as long as the record. Users with these rows cannot be deleted (DEC-008).
- `sub_activity_approvals.note`: free text that may name people. Kept with the sub-activity; deleted with it.
- Names of activities and sub-activities are work descriptions, not personal data. Partners and people are only referenced; their data stays in the Project module.

## Migrations, models and seeder (written 2026-12-07)

In this order, `.cjs` files with a working `down`:

1. `create-project-plans`
2. `create-activities`
3. (D1, option 1) `add-planning-targets-to-project-tables`: the three unique indexes, `down` drops them
4. `create-sub-activities`
5. `create-activity-locations`
6. `create-activity-dependencies`
7. `create-sub-activity-approvals`
8. Seeder: `planning.manage` and `planning.approve`, each granted to Super Administrator, Administrator and Project Manager (2 + 6 rows), synthetic data only.

Models: `ProjectPlan`, `Activity`, `SubActivity`, `ActivityLocation`, `ActivityDependency`, `SubActivityApproval`, with `underscored: true` and the same aliases as the keys. Registered in `backend/src/models/index.js` as one appended block. Tested up, down, up on `construction_planning_test`, plus a constraints test for every CHECK and composite key.

## Names considered

| Name | Kept or rejected | Why |
| ---- | ---------------- | --- |
| `schedule_activities` (SCHEMA.md's planned name) | Rejected | The glossary uses Activity and Sub-activity; one self-referencing table would need "only on level 2" CHECKs for every planned column |
| One `activities` table with a `level` | Rejected | Codes would be unique in one key, but dependencies, locations and approvals could point at a group; guarding that needs generated constant columns. Two tables keep every column meaningful |
| `projects.last_activity_number` | Rejected | `projects` belongs to the Project module; a plan row also gives a lock that does not block the project module (DEC-037) |
| `activity_locations` | Kept | Glossary term "activity location". `sub_activity_locations` is longer and pushes index names past 64 |
| `activity_dependencies` | Kept | Glossary "dependency"; `dependencies` alone is too generic for later modules |
| `sub_activity_approvals` | Kept | Approvals belong to sub-activities only; "history" in the name is redundant |
| An import table (staging rows) | Rejected | Import is stateless: "check" parses and returns errors or a preview; "import" sends the file again and checks it again in the same transaction. Nothing half-imported is stored |

## Assumptions and open questions

- D1 above: option 1, approved 2026-12-07. D2 to D5 below: approved 2026-12-07.
- D2. `activities` and `sub_activities` store `created_by_user_id` although no screen shows it, because it cannot be filled in later (DEC-010 reasoning). Reversible: dropping a column later is a migration.
- D3. The approval history stores the decision, who, when and the note, not a copy of the dates or organization approved. "What was approved" is the current plan while the status is Approved; any change makes it Pending.
- D4. `chk_sub_activities_working_days` puts DEC-040 into the database. Holidays or another working week later need a migration that drops it.
- D5. Dependencies are migrated with the core tables, although they are used in build stage 2, so stage 2 needs no migration.

## Review (`/db-design-review planning`, 2026-12-07)

Reviewed: this file against `.claude/rules/database.md`, the README, GLOSSARY.md, DEC-006, DEC-008, DEC-011, DEC-017, DEC-034 to DEC-045, and the existing migrations of `projects`, `project_partners`, `assigned_people`, `project_structures`, `structure_items`, `milestones`. No migrations or models exist yet, so the "migrations" and "model matches migration" checks wait for the build after approval.

### Blocker

None open. Three problems were caught while the design was written and are already resolved in it:

1. **CASCADE on dependencies would be refused by MySQL**, because both columns are in `chk_activity_dependencies_not_self` and MySQL refuses a referential action on a column used in a CHECK. The keys are RESTRICT, and the service deletes both sides first.
2. **Possible deadlock between saving locations and deleting a structure item**, if links were inserted before the structure is locked: a concurrent Project Structure delete (holding the structure, waiting on the new link row) and the save (holding the link row, waiting on the structure) would wait on each other. The structure's shared lock comes before any link is written ([Locks](#locks-and-transactions)).
3. **An index name of 72 characters** (`…_structure_item_id_project_structure_id_item_level`), over MySQL's 64. The column is named `structure_id`; the longest name is 61.

To prove after migrating (not checkable on paper): `DAYOFWEEK()` is accepted in a CHECK (it is deterministic, so MySQL 8.0.16+ should allow it), and every CHECK and composite key refuses a bad row (constraints test).

### Should fix

None open.

### Consider

1. **Codes across two tables.** No key stops an activity and a sub-activity from sharing a code number; only the counter does. Accepted: one counter, under one lock, with a test; a shared code table would add a join to every write.
2. **Three indexes leading with `sub_activity_id` on `activity_locations`** (two UNIQUE, one FK). Each has its own job (pair uniqueness, the 20 limit, the scope key). Accepted.
3. **`chk_sub_activities_not_planned` and later modules.** If Progress Management ever needs a sub-activity without an organization to be Pending, this check changes. Today's rule matches the README.
4. **Whole-plan load size.** 2,000 sub-activities with locations, people and the latest decision is a few hundred KB of JSON. Same order as Project Structure's 2,000 items (DEC-033). Accepted.

### Parity table (for stage 4)

| Field | DB type/length | Joi rule (to write in `shared/`) | Match? |
| ----- | -------------- | -------------------------------- | :-: |
| activity name, sub-activity name | VARCHAR(150) NOT NULL | `string().trim().min(1).max(150).required()` | yes |
| plannedStart, plannedFinish | DATE, both or neither, finish ≥ start, not Sunday | `date()`, together, `min(ref)`, working-day custom rule | yes |
| projectPartnerId | INT UNSIGNED NULL | `integer().positive().allow(null)` | yes |
| assignedPersonId | INT UNSIGNED NULL, needs partner | `integer().positive().allow(null)`, `when('projectPartnerId', null → forbidden)` | yes |
| estimatedCost | DECIMAL(15,2) NULL, > 0 | `number().positive().precision(2).max(9999999999999.99).allow(null)` | yes |
| approvalStatus | ENUM 4 slugs | `valid(...APPROVAL_STATUSES)` (read-only in API) | yes |
| locations | ≤ 20, unique items | `array().items(integer().positive()).unique().max(20)` | yes |
| predecessors[].type | ENUM('fs','ss','ff','sf') | `valid('fs','ss','ff','sf')` | yes |
| predecessors[].lagDays | SMALLINT, -365 to 365 | `integer().min(-365).max(365)` | yes |
| predecessors | ≤ 20, unique, not self | `array().max(20).unique('predecessorId')`, not the successor | yes |
| approval note | VARCHAR(1000) NULL | `string().trim().max(1000).allow('', null)` | yes |
| rejection reason | VARCHAR(1000) NOT NULL when rejected | `string().trim().min(1).max(1000).required()` | yes |

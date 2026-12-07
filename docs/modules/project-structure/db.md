# Project Structure: database

**Status: design approved by the product owner on 2026-12-05 (stage 3); migrated; the built stage waits for approval.** Migrations: `backend/src/migrations/20261205120000-*` to `20261205120200-*`; seeder `20261205130000-project-structure-permissions.cjs`; models `projectStructure.model.js`, `structureItem.model.js`, `structureItemSpecification.model.js`; database tests `backend/src/models/__tests__/projectStructure.constraints.test.js`. Decisions: DEC-036 to DEC-038.

Produced by `/db-design`, reviewed by `/db-design-review` and the qa-reviewer. Global view: [SCHEMA.md](../../database/SCHEMA.md). Business rules (approved): [README.md](README.md). Screens: [figma.md](figma.md). Conventions this design copies: [auth/db.md](../auth/db.md) and the project module's `docs/modules/project/db.md` on `origin/feature/project` (DEC-017).

Contents: [ERD](#erd) | [Candidates](#candidate-tables) | [Conventions](#conventions) | [Tables](#tables) | [Foreign keys](#foreign-keys) | [How the rules work](#how-the-rules-work) | [Queries](#queries-and-the-indexes-they-use) | [Permissions](#permissions-for-the-seeder) | [Fixed lists](#fixed-lists-and-shared-constants) | [Personal data](#personal-data-and-retention) | [MySQL checks](#mysql-80-restrictions-this-design-relies-on) | [Assumptions](#assumptions)

## ERD

`projects` and `users` belong to other modules and are not changed. Only `projects.id` and `users.id` are referenced.

```mermaid
erDiagram
  projects ||--o| project_structures : "is broken down by"
  users |o--o{ project_structures : publishes
  project_structures ||--o{ structure_items : contains
  structure_items |o--o{ structure_items : "is parent of"
  structure_items ||--o{ structure_item_specifications : "is described by"

  projects {
    INT id PK "owned by the project module"
  }
  users {
    INT id PK "owned by auth"
  }
  project_structures {
    INT id PK
    INT project_id FK "UK"
    ENUM status "draft, published"
    INT published_by_user_id FK "nullable"
    DATETIME published_at "nullable"
    INT last_child_number "counter for level 1"
  }
  structure_items {
    INT id PK "UK with project_structure_id and level"
    INT project_structure_id FK
    INT parent_id FK "nullable: level 1; composite FK to self"
    INT scope_id "generated: IFNULL(parent_id, 0)"
    TINYINT level "1 to 3"
    TINYINT parent_level "generated: level - 1"
    INT sequence_number "UK with project_structure_id, scope_id"
    INT position "order among siblings"
    VARCHAR item_type
    VARCHAR name
    VARCHAR code "UK with project_structure_id, scope_id"
    INT last_child_number "counter for children"
  }
  structure_item_specifications {
    INT id PK
    INT structure_item_id FK "UK with position, UK with name"
    TINYINT position "1 to 20"
    VARCHAR name
    VARCHAR value
  }
```

## Candidate tables

| Candidate | Result | Reason |
| --------- | ------ | ------ |
| `project_structures` | Kept | One row per project: draft or published, who published and when, and the "last number used" for level 1 (DEC-031, DEC-032, DEC-035). GLOSSARY term "project structure" |
| `structure_items` | Kept | The tree (DEC-031). GLOSSARY term "structure item". Replaces `project_locations`, the placeholder name in SCHEMA.md's planned diagram (GLOSSARY says avoid "location") |
| `structure_item_specifications` | Kept | GLOSSARY term "specification". Its own table, because a specification has two values, an order, and limits the database can guard (20 per item, unique name per item). Longest index name with this table is 59 characters, see [MySQL checks](#mysql-80-restrictions-this-design-relies-on) |
| Columns on `projects` (status, counter) | Rejected | `projects` belongs to the project module and is not changed here (README, Data; DEC-031) |
| A hidden level 0 "root" item per structure, so `parent_id` is never NULL | Rejected | It would make `UNIQUE (parent_id, code)` work without a generated column, but the root is "not an item" (README): every count, the 2,000 limit, the delete rules and later modules' links would have to skip it. The structure row already plays the root's part (its counter) |
| `structure_levels` (a level type per depth) | Rejected | DEC-031: items of different types share a level |
| Specifications as a JSON column on `structure_items` | Rejected | The database could not guard "unique name per item, ignoring case" or the 20 limit, and Joi limits would be the only check |
| A stored WBS ID text column | Rejected | DEC-032: computed when shown. The unique sequence number among siblings already makes it unique |
| `item_count` on `project_structures` | Rejected | Denormalized count to keep in step. `COUNT(*)` over at most 2,000 index entries, under the structure lock, is enough |
| `organization_id` on any of the three tables | Rejected | Reached through `projects`, which the service loads by id **and** organization first (DEC-002, DEC-012), as `milestones` does in the project module. A composite key to `projects (id, organization_id)` would need `uq_projects_id_organization_id`, which exists only on `feature/project` and is that module's index |
| `created_by_user_id` on items and specifications | Rejected | No screen shows it; Audit Trail later. Only publishing records who (README) |
| `deleted_at` | Rejected | Hard delete (DEC-034) |

## Conventions

As in [auth/db.md, Conventions](../auth/db.md#conventions): InnoDB, `utf8mb4` / `utf8mb4_unicode_ci`, `INT UNSIGNED AUTO_INCREMENT` ids, foreign keys of the same type as their target, `created_at` / `updated_at` `DATETIME NOT NULL` set by Sequelize, "Server" in the Joi column, migrations repeat lengths and lists as literals while models read `shared/`, ENUMs store slugs (DEC-011), numbered codes stored as numbers and formatted by the API, every locking transaction at READ COMMITTED with at most 3 tries in total (DEC-011).

Specific to this module:

- **No time is compared by a rule**, so `published_at` and the timestamps are plain `DATETIME`. `published_at` is set from the one `now` of the request, passed as a parameter (never `NOW()`, never through `replacements`).
- **Case and accents.** Uniqueness that ignores case comes from the column collation `utf8mb4_unicode_ci`. That collation also ignores accents ("Área" = "Area", "É-01" = "E-01") and trailing spaces (PAD SPACE). Joi trims, so trailing spaces never reach the database. Accent-insensitivity is stricter than the spec's "ignoring case"; see [assumption 5](#assumptions).
- **Generated columns** (`scope_id`, `parent_level`) are `STORED`, as `roles.scope_id` in auth. MySQL fills them; the Sequelize models leave them out, and no INSERT or UPDATE may name them.
- **Composite keys guard the tree** (DEC-017 pattern): a child points at (`id`, `project_structure_id`, `level`) of its parent, so the parent is in the same structure and exactly one level up. The composite key exists only in the migration. The model's `belongsTo(StructureItem, { as: 'parent', foreignKey: 'parentId', onDelete: 'RESTRICT', onUpdate: 'RESTRICT' })` is for includes; its rules match `fk_structure_items_parent`, whose first column (`parent_id`) is what `schema.test.js` compares.
- **Counters and positions are written silently** (raw SQL or Sequelize `increment` / `update` with `silent: true`), so `updated_at` still means "type, name or code edited" ([assumption 3](#assumptions)).

## Tables

### project_structures

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| project_id | INT UNSIGNED | no | none | FK projects; UNIQUE | Server (URL `:projectId`, loaded with the organization first) | At most one structure per project |
| status | ENUM('draft','published') | no | 'draft' | CHECK below | Server (Publish action) | `PROJECT_STRUCTURE_STATUSES`. Never goes back to `draft` |
| published_at | DATETIME | yes | NULL | CHECK below | Server | Set once, when published |
| published_by_user_id | INT UNSIGNED | yes | NULL | FK users; CHECK below | Server (`req.auth.user`) | Who published. Never from the body, never changed |
| last_child_number | INT UNSIGNED | no | 0 | | Server | Highest sequence number ever given to a level 1 item. Never decreases |
| created_at, updated_at | DATETIME | no | none | | Server | Created with the project's first item |

Check `chk_project_structures_published`:

```sql
(status = 'published') = (published_at IS NOT NULL)
AND (published_at IS NULL) = (published_by_user_id IS NULL)
```

`status` is NOT NULL and `IS [NOT] NULL` is never NULL, so the check is never unknown.

Indexes:

- `uq_project_structures_project_id` (`project_id`): one structure per project; the structure of a project (every request starts here); the row each write locks; foreign key.
- `idx_project_structures_published_by_user_id` (`published_by_user_id`): foreign key only.

### structure_items

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK; UNIQUE with project_structure_id and level | Server | |
| project_structure_id | INT UNSIGNED | no | none | FK project_structures; part of the self foreign key | Server (from the project) | |
| parent_id | INT UNSIGNED | yes | NULL | Composite FK to self; CHECK below | Add Level: integer id or none (root), checked against the structure. Otherwise Server | NULL for level 1. Never changed (no move to another parent) |
| scope_id | INT UNSIGNED, `GENERATED ALWAYS AS (IFNULL(parent_id, 0)) STORED` | no | generated | Part of two UNIQUE keys and one index | Server | The sibling group: the parent's id, or 0 for level 1. `AUTO_INCREMENT` never gives 0, so it cannot clash with an item id |
| level | TINYINT UNSIGNED | no | none | CHECK below; part of the self foreign key target | Server (parent's level + 1, or 1) | Depth 1 to 3 (DEC-031) |
| parent_level | TINYINT UNSIGNED, `GENERATED ALWAYS AS (level - 1) STORED` | no | generated | Part of the self foreign key | Server | 0 for level 1 (the key is not checked then, because `parent_id` is NULL) |
| sequence_number | INT UNSIGNED | no | none | UNIQUE with project_structure_id, scope_id; CHECK below | Server | WBS part (`.03`), shown with at least two digits. Never changed, never reused (DEC-032) |
| position | INT UNSIGNED | no | none | CHECK below; index, **not** unique | Server (reorder request: stage 4) | Order among siblings, 1 = first. Gaps allowed after a delete |
| item_type | VARCHAR(60) | no | none | | string, trim, min 1, max 60, required | "Floor". Not unique |
| name | VARCHAR(60) | no | none | | string, trim, min 1, max 60, required | "Floor 01". Not unique |
| code | VARCHAR(60) | no | none | UNIQUE with project_structure_id, scope_id | string, trim, min 1, max 60, required | "FL-01". Unique among siblings, ignoring case (and accents). A duplicate is a 422 on `code` with the shared message |
| last_child_number | INT UNSIGNED | no | 0 | | Server | Highest sequence number ever given to a child of this item. Stays 0 on level 3 |
| created_at, updated_at | DATETIME | no | none | | Server | |

Checks (none can be unknown: `level`, `sequence_number` and `position` are NOT NULL, `IS NULL` is never NULL):

- `chk_structure_items_level`: `level BETWEEN 1 AND 3`
- `chk_structure_items_root`: `(parent_id IS NULL) = (level = 1)`
- `chk_structure_items_sequence_number`: `sequence_number >= 1`
- `chk_structure_items_position`: `position >= 1`

Indexes:

- `uq_structure_items_project_structure_id_scope_id_code` (`project_structure_id`, `scope_id`, `code`): [point 1](#1-code-unique-among-siblings-ignoring-case-also-at-level-1); Generate's clash check; foreign key `fk_structure_items_project_structures` (its first column).
- `uq_structure_items_project_structure_id_scope_id_sequence_number` (`project_structure_id`, `scope_id`, `sequence_number`): no two siblings share a number, so no two items share a WBS ID; safety net of the counters. **64 characters, the longest name in this design (MySQL's limit is 64).**
- `idx_structure_items_project_structure_id_scope_id_position` (`project_structure_id`, `scope_id`, `position`): [point 2 and 3](#2-order-among-siblings): the whole tree in one query, already in sibling order; the siblings of one parent for a reorder; `MAX(position)` for a new item; `COUNT(*)` of a structure.
- `uq_structure_items_id_project_structure_id_level` (`id`, `project_structure_id`, `level`): target of the self foreign key only. Unique because `id` is.
- `idx_structure_items_parent_id_project_structure_id_parent_level` (`parent_id`, `project_structure_id`, `parent_level`): the self foreign key (MySQL needs the child columns first, in order); the children of an item (delete).

DDL sketch (for review only; the migration writes it with `queryInterface` and raw SQL for the generated columns):

```sql
CREATE TABLE structure_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  project_structure_id INT UNSIGNED NOT NULL,
  parent_id INT UNSIGNED NULL,
  scope_id INT UNSIGNED GENERATED ALWAYS AS (IFNULL(parent_id, 0)) STORED NOT NULL,
  level TINYINT UNSIGNED NOT NULL,
  parent_level TINYINT UNSIGNED GENERATED ALWAYS AS (level - 1) STORED NOT NULL,
  sequence_number INT UNSIGNED NOT NULL,
  position INT UNSIGNED NOT NULL,
  item_type VARCHAR(60) NOT NULL,
  name VARCHAR(60) NOT NULL,
  code VARCHAR(60) NOT NULL,
  last_child_number INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  UNIQUE KEY uq_structure_items_project_structure_id_scope_id_code (project_structure_id, scope_id, code),
  UNIQUE KEY uq_structure_items_project_structure_id_scope_id_sequence_number (project_structure_id, scope_id, sequence_number),
  KEY idx_structure_items_project_structure_id_scope_id_position (project_structure_id, scope_id, position),
  UNIQUE KEY uq_structure_items_id_project_structure_id_level (id, project_structure_id, level),
  KEY idx_structure_items_parent_id_project_structure_id_parent_level (parent_id, project_structure_id, parent_level),
  CONSTRAINT chk_structure_items_level CHECK (level BETWEEN 1 AND 3),
  CONSTRAINT chk_structure_items_root CHECK ((parent_id IS NULL) = (level = 1)),
  CONSTRAINT chk_structure_items_sequence_number CHECK (sequence_number >= 1),
  CONSTRAINT chk_structure_items_position CHECK (position >= 1),
  CONSTRAINT fk_structure_items_project_structures FOREIGN KEY (project_structure_id)
    REFERENCES project_structures (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_structure_items_parent FOREIGN KEY (parent_id, project_structure_id, parent_level)
    REFERENCES structure_items (id, project_structure_id, level) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### structure_item_specifications

| Column | Type | Null | Default | Constraint | Joi rule (shared) | Notes |
| ------ | ---- | ---- | ------- | ---------- | ----------------- | ----- |
| id | INT UNSIGNED | no | auto | PK | Server | |
| structure_item_id | INT UNSIGNED | no | none | FK structure_items (CASCADE); UNIQUE with position; UNIQUE with name | Server (URL item id, checked against the structure) | |
| position | TINYINT UNSIGNED | no | none | UNIQUE with structure_item_id; CHECK below | Server (the index in the saved list + 1) | Order of the chips and rows |
| name | VARCHAR(60) | no | none | UNIQUE with structure_item_id | string, trim, min 1, max 60, required; the list: array, max 20, unique by name ignoring case | "Total Area" |
| value | VARCHAR(100) | no | none | | string, trim, min 1, max 100, required | "10,000 sq.ft." Free text |
| created_at, updated_at | DATETIME | no | none | | Server | The list is replaced as a whole, so both mean "list last saved" |

Check `chk_structure_item_specifications_position`: `position BETWEEN 1 AND 20` (never unknown: NOT NULL).

Indexes:

- `uq_structure_item_specifications_structure_item_id_position` (`structure_item_id`, `position`): with the check, **the database itself refuses a 21st specification** (only positions 1 to 20 exist, each once); the specifications of an item, in order; the whole tree's specifications; foreign key.
- `uq_structure_item_specifications_structure_item_id_name` (`structure_item_id`, `name`): unique name per item, ignoring case and accents.

## Foreign keys

Every foreign key: **`ON UPDATE RESTRICT`** (ids never change; and MySQL refuses `ON UPDATE CASCADE` on a stored generated column or its base column anyway), written out in both migration and model.

| Foreign key | From | To | On delete | Reason |
| ----------- | ---- | -- | --------- | ------ |
| `fk_project_structures_projects` | project_structures.project_id | projects.id | RESTRICT | DEC-008: projects are never deleted; a structure is a business record of the project |
| `fk_project_structures_users` | project_structures.published_by_user_id | users.id | RESTRICT | DEC-008, DEC-010 pattern: a user with business records cannot be deleted, and SET NULL would break `chk_project_structures_published` (and is refused on a CHECK column) |
| `fk_structure_items_project_structures` | structure_items.project_structure_id | project_structures.id | RESTRICT | A structure is never deleted (its counter must survive, DEC-032) |
| `fk_structure_items_parent` | structure_items (parent_id, project_structure_id, parent_level) | structure_items (id, project_structure_id, level) | RESTRICT | Same structure and exactly one level down. CASCADE is **not possible**: see [point 4](#4-delete-a-branch) |
| `fk_structure_item_specifications_structure_items` | structure_item_specifications.structure_item_id | structure_items.id | **CASCADE** | A specification is part of its item, like `role_permissions` in auth. Legal: no CHECK and no generated column uses `structure_item_id` |

`fk_structure_items_parent` is named after its meaning (`fk_<table>_<ref>` would be `fk_structure_items_structure_items`, which does not say which end is the parent).

**CHECK and foreign keys:** MySQL forbids a CHECK on a column used in a foreign key **referential action** and vice versa. `chk_structure_items_root` uses `parent_id`, and `chk_project_structures_published` uses `published_by_user_id`; both foreign keys are RESTRICT, which auth already relies on for `organization_members` (migrated and tested). The only CASCADE key (`structure_item_id`) is in no CHECK.

**Creation order:** `project_structures`, `structure_items` (the self key in the same CREATE TABLE, or added right after with its index), `structure_item_specifications`, then the seeder. No cycle between tables. `down` drops them in reverse order.

**Later modules** that link to structure items (tasks, progress, drawings) use `ON DELETE RESTRICT` (DEC-034). The [delete](#4-delete-a-branch) then fails with `ER_ROW_IS_REFERENCED_2` and the whole transaction rolls back; the service maps it to a 409 at that time.

## How the rules work

The auth rules hold: READ COMMITTED, lock first and then decide, retry the whole transaction (at most 3 tries in total) after a deadlock, or after a duplicate on `uq_project_structures_project_id` (two first items at once). A duplicate `code` is a user error and is not retried.

**One lock per project structure.** Every write to the tree (add, edit, generate, specifications, reorder, delete, publish) starts the same way, so all of them for one project run one after the other, with one lock order and no deadlock between them:

```sql
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
START TRANSACTION;
SELECT id, code_number FROM projects WHERE id = :p AND organization_id = :org;  -- no row: 404 (no lock: projects are never deleted)
SELECT id, status, last_child_number FROM project_structures
  WHERE project_id = :p FOR UPDATE;                                             -- the lock
-- Add Level with no structure yet: INSERT INTO project_structures (project_id, ...) VALUES (:p, ...);
--   a duplicate key here means another request created it: retry the whole transaction
...
COMMIT;
```

This module never locks the `projects` row. Only the INSERT that creates the structure (the first item) checks `fk_project_structures_projects`, which takes a shared lock on that row and so may wait briefly if the project module holds it (Create Project, gate numbers). Nothing in the project module waits on a structure lock, so no deadlock is possible. Under READ COMMITTED a `FOR UPDATE` that finds no row takes no gap lock, which is why the first-item race ends in a duplicate key and a retry, not a deadlock.

### 1. Code unique among siblings, ignoring case, also at level 1

`UNIQUE (parent_id, code)` does not work: a UNIQUE index treats every NULL as different, so two level 1 items "T-A" would both be accepted. The scope must never be NULL:

- `scope_id = IFNULL(parent_id, 0)` (STORED generated column), and the key `uq_structure_items_project_structure_id_scope_id_code` (`project_structure_id`, `scope_id`, `code`).
- Level 1 items of structure 7: (7, 0, code). Children of item 42: (7, 42, code). `AUTO_INCREMENT` never gives id 0, so a parent id never equals the level 1 scope. `project_structure_id` keeps the level 1 items of different projects apart.
- Case comes from `utf8mb4_unicode_ci`: "fl-01" clashes with "FL-01", and so does "FL-01" with "Fl-01". It also ignores accents.
- FL-01 under Tower A (scope 42) and under Tower B (scope 43) are different keys, as the spec requires.
- Considered: a VIRTUAL column or a functional key part `((IFNULL(parent_id, 0)))`. Both can carry a UNIQUE index, but the STORED column is the auth precedent (`roles.scope_id`) and can be read and ordered by. Either way `parent_id` must not have CASCADE or SET NULL, which [point 4](#4-delete-a-branch) chooses anyway.

The service checks Generate's codes against existing siblings before inserting, so the error can name the code ([Generate](#generate)); the key is the safety net and the only check for Add and Edit, mapped to the shared field message on `code`.

### 2. Order among siblings

- `position` INT UNSIGNED, 1 = first. A new item gets `MAX(position) + 1` of its siblings (last). Ties cannot happen through the service; if they ever did, `id` breaks them (InnoDB appends the primary key to every secondary index).
- Index `idx_structure_items_project_structure_id_scope_id_position`, **not unique**: a reorder rewrites several positions, and InnoDB checks a UNIQUE key row by row inside a statement, so swapping two positions would collide halfway. Non-unique avoids temporary values.
- Gaps after a delete are left as they are: the order stays right and no other row is written.
- Reorder (drag, Move up, Move down) in one transaction:

```sql
-- after the structure lock
SELECT id, position FROM structure_items
  WHERE project_structure_id = :s AND scope_id = :scope
  ORDER BY position, id;                        -- the item must be in this list, or 404
-- the service moves the item in this list in memory, then writes 1..n in one statement:
UPDATE structure_items
  SET position = CASE id WHEN :id1 THEN 1 WHEN :id2 THEN 2 ... END
  WHERE project_structure_id = :s AND scope_id = :scope;
COMMIT;
```

Move up or down on the first or last sibling is refused by the service (the menu does not offer it). The request sends the target place among the siblings (`position`, 1 = first; README, "Interfaces"). A reorder never touches `sequence_number`, so WBS IDs do not change.

### 3. Loading the whole tree, and search

One request, two queries (the structure lock is not taken for reading):

```sql
SELECT id, parent_id, level, sequence_number, position, item_type, name, code
  FROM structure_items
  WHERE project_structure_id = :s
  ORDER BY scope_id, position, id;
-- index idx_structure_items_project_structure_id_scope_id_position: one range, already
-- in this order (id is the appended primary key), so no filesort. At most 2,000 rows.

SELECT sp.structure_item_id, sp.position, sp.name, sp.value
  FROM structure_items si
  JOIN structure_item_specifications sp ON sp.structure_item_id = si.id
  WHERE si.project_structure_id = :s
  ORDER BY sp.structure_item_id, sp.position;
-- same items index, then uq_structure_item_specifications_structure_item_id_position per item.
```

The API builds the WBS IDs (`WBS-PRJ-001.01.03`) and the per-type counts from these rows. The tree query could also JOIN the specifications in one statement; two statements avoid repeating each item up to 20 times.

**Search runs in the browser** (DEC-033): there is no search query and no index for it. If a server-side search is needed later:

- `LIKE '%tower%'` cannot use a B-tree index (the leading `%` has no prefix to seek). Inside one structure it would still be cheap: the range of `project_structure_id` is at most 2,000 rows, checked one by one.
- A prefix search (`code LIKE 'FL%'`) could use a new index (`project_structure_id`, `code`).
- Search across projects, or "contains" on large data, needs a FULLTEXT index (with the `ngram` parser for short codes such as "FL-01") or a search engine. Neither is proposed now.

### 4. Delete a branch

**Decision: `fk_structure_items_parent` is RESTRICT, and the service deletes the branch, deepest level first, in one transaction. Specifications go by `ON DELETE CASCADE` on their own key.**

Why not CASCADE on `parent_id`:

1. **MySQL refuses it.** `parent_id` is the base column of the STORED generated column `scope_id` (point 1): "A foreign key constraint on the base column of a stored generated column cannot use CASCADE, SET NULL, or SET DEFAULT". It is also used in `chk_structure_items_root`, and MySQL forbids referential actions on columns used in a CHECK. Making it legal would mean giving up the level 1 uniqueness or the depth check.
2. **The service needs the branch anyway**: the confirmation counts per item type and level ("1 Tower · 3 Floors · 8 Units"), and the response returns what was removed.
3. **Later links stay visible.** When a later module links to items with RESTRICT, an explicit delete fails on the row that is linked, with a clear error, instead of inside a cascade.

Why CASCADE on specifications: they are part of the item (like `role_permissions` of a role), no CHECK or generated column uses `structure_item_id`, and no service can forget them.

```sql
-- after the structure lock
SELECT id, level, item_type FROM structure_items
  WHERE project_structure_id = :s
    AND (id = :item
         OR parent_id = :item
         OR parent_id IN (SELECT id FROM structure_items WHERE parent_id = :item));
-- no row with id = :item: 404. At most 3 levels, so two steps down cover the branch.
DELETE FROM structure_items
  WHERE project_structure_id = :s AND id IN (:ids)
  ORDER BY level DESC;                         -- level 3 rows first, then 2, then 1
COMMIT;
```

InnoDB checks foreign keys **row by row, immediately**, not at the end of the statement. Deleting a parent before its child would fail on RESTRICT, so `ORDER BY level DESC` (allowed on a single-table DELETE) removes children first. If the migration test shows otherwise, the fallback is three DELETE statements, one per level, deepest first, in the same transaction.

Counters are not touched, so deleted numbers are never given again (DEC-032). Positions of the remaining siblings keep their gap. The structure row stays even when every item is deleted, so its level 1 counter survives too.

### 5. What the database enforces, and what the service does

| Rule | Database | Service |
| ---- | -------- | ------- |
| Level is 1 to 3 | `chk_structure_items_level` | Refuses Add Level and Generate below level 3 with a clear message before the insert |
| Level 1 exactly when there is no parent | `chk_structure_items_root` | Sets `level` from the parent |
| Child is exactly one level below its parent, in the same structure | `fk_structure_items_parent` (`parent_level` = `level - 1` must match the parent's `level`; `project_structure_id` must match). It also makes an item its own parent, or a cycle, impossible: the level would have to grow and shrink at once | Loads the parent by id **and** structure (404 otherwise) |
| No move to another parent | `ON UPDATE RESTRICT` blocks changing a parent's `id`/`level` while it has children; nothing stops an `UPDATE ... SET parent_id` to another valid parent | No endpoint writes `parent_id` after insert |
| Code unique among siblings, ignoring case | `uq_..._scope_id_code` | Generate pre-checks to name the code |
| Sequence number unique among siblings (so WBS ID unique) | `uq_..._scope_id_sequence_number`, `chk_structure_items_sequence_number` | |
| Sequence number never reused | Not expressible (it needs the history). The unique key only catches two live siblings with one number | Takes `last_child_number + 1` of the parent (or the structure) under the structure lock and writes the counter back in the same transaction; never lowers it |
| At most 20 specifications, unique names | `chk_..._position` (1 to 20) + `uq_..._structure_item_id_position`; `uq_..._structure_item_id_name` | Joi (array max 20, unique ignoring case) for the message |
| Quantity per level 1 to 100 | No (not stored) | Joi |
| At most 500 items per Generate | No (not stored) | Computes the total before inserting |
| At most 2,000 items per project | No: a CHECK cannot count rows, and triggers were rejected (DEC-017 alternatives) | `COUNT(*)` under the structure lock, so two requests cannot both pass |
| Published once, with who and when | `chk_project_structures_published` | `UPDATE ... WHERE status = 'draft'`; never back to draft |

### Add one item

```sql
-- after the structure lock (row :s)
SELECT COUNT(*) FROM structure_items WHERE project_structure_id = :s;     -- 2,000 already: refuse
-- under an item: SELECT id, level, last_child_number FROM structure_items
--                  WHERE id = :parent AND project_structure_id = :s;     -- none: 404; level 3: refuse
SELECT COALESCE(MAX(position), 0) FROM structure_items
  WHERE project_structure_id = :s AND scope_id = :scope;
UPDATE structure_items SET last_child_number = :n WHERE id = :parent;    -- or project_structures for level 1; silent
INSERT INTO structure_items (project_structure_id, parent_id, level, sequence_number, position,
                             item_type, name, code, last_child_number, created_at, updated_at)
  VALUES (:s, :parent, :level, :n, :maxpos + 1, ...);                     -- duplicate code: 422 on code
INSERT INTO structure_item_specifications ...;                            -- optional rows from the dialog
COMMIT;
```

`:n` is the counter + 1. A failed insert rolls the counter back too.

### Generate

1. Structure lock; load the starting item by id and structure (or the root); refuse if it is level 3, or if the levels asked go below level 3.
2. Total = q1 + q1·q2 + q1·q2·q3 (only the levels asked). More than 500, or `COUNT(*)` + total more than 2,000: refuse, nothing written.
3. Clash check, one query: `SELECT code FROM structure_items WHERE project_structure_id = :s AND scope_id = :start AND code IN (:newCodes)`. Any row: refuse, naming the code. Only the first generated level has existing siblings; deeper levels sit under new parents.
4. Insert level by level, one multi-row INSERT per level (at most 3 statements, at most 500 rows):
   - first level: `sequence_number` = start counter + 1 … + q1, `position` = existing max + 1 …, and the start counter (item or structure) is raised by q1;
   - each new item is inserted with `last_child_number` = the next level's quantity (0 on the last level), so no UPDATE of new parents is needed; its children get `sequence_number` and `position` 1 … q.
5. **Ids of the new rows are read back** by `SELECT id, scope_id, sequence_number FROM structure_items WHERE project_structure_id = :s AND scope_id IN (:parents) AND sequence_number BETWEEN ...`, never computed as `LAST_INSERT_ID() + i`: with `innodb_autoinc_lock_mode = 2` (the 8.0 default) a multi-row insert is not guaranteed consecutive ids. Sequelize `bulkCreate` on MySQL computes them that way, so the repository must not trust its returned ids.
6. `uq_..._scope_id_code` and `uq_..._scope_id_sequence_number` are the safety net; any error rolls back everything (all or nothing, DEC-033).

### Specifications

Saved as a whole list: after the structure lock, load the item by id and structure, `DELETE FROM structure_item_specifications WHERE structure_item_id = :item`, then one INSERT of the new rows with positions 1 … n. Delete then insert means no row ever has to swap a name or a position with another, which a UNIQUE key would refuse halfway. A duplicate name that Joi let through (accents, see [assumption 5](#assumptions)) is a 422 on that row's `name` field.

### Edit and publish

- Edit: structure lock, `UPDATE structure_items SET item_type, name, code WHERE id = :item AND project_structure_id = :s`. Duplicate code: 422 on `code`.
- Publish: structure lock, `UPDATE project_structures SET status = 'published', published_at = :now, published_by_user_id = :user WHERE id = :s AND status = 'draft'`. Zero rows changed means it was already published: the API answers 200 with the current structure and changes nothing (product owner, 2026-12-07). Before the update, the service counts the items under the lock: with none, Publish is refused (approved answer 1).

## Queries and the indexes they use

Every query is scoped: the project by `id` and `organization_id`, then the structure by `project_id`, then items by `project_structure_id`.

| Query | Index |
| ----- | ----- |
| The project (id + organization) | `projects` PK |
| The structure of a project; the lock | `uq_project_structures_project_id` |
| Whole tree, in sibling order | `idx_structure_items_project_structure_id_scope_id_position` |
| Specifications of the whole tree | same, then `uq_structure_item_specifications_structure_item_id_position` |
| One item by id inside the structure | PK (then `project_structure_id` compared) |
| Children and grandchildren of an item (delete) | `idx_structure_items_parent_id_project_structure_id_parent_level` |
| Siblings for reorder; `MAX(position)` | `idx_structure_items_project_structure_id_scope_id_position` |
| Items in a structure (`COUNT(*)`, 2,000 limit) | any index starting with `project_structure_id` |
| Generate's code clash | `uq_structure_items_project_structure_id_scope_id_code` |
| Generate's read-back of new ids | `uq_structure_items_project_structure_id_scope_id_sequence_number` |

## Permissions for the seeder

A new seeder (`<timestamp>-project-structure-permissions.cjs`), needed in every environment. It finds built-in roles by `organization_id IS NULL` and name, never by name alone.

| Permission | Allows | Super Administrator | Administrator | Project Manager | Member |
| ---------- | ------ | :-: | :-: | :-: | :-: |
| `project_structure.manage` | See a draft; add, edit, generate, specifications, reorder, delete, publish | yes | yes | yes | no |

- **1 `permissions` row, 3 `role_permissions` rows.** Viewing a published structure uses `projects.view` (auth).
- `PERMISSIONS` in `shared/src/constants/auth.constants.js` gets `projectStructureManage: 'project_structure.manage'` in a separate block (README).
- `down` deletes every grant of the permission first (the 3 built-in rows and any custom-role grants added later; `fk_role_permissions_permissions` is RESTRICT), then the permission. On a test database, undo this seeder before the auth seeder.

## Fixed lists and shared constants

Slugs stored, labels in `shared/` (DEC-006, DEC-011).

| Constant (file) | Column | Slugs, in order | Labels |
| --------------- | ------ | --------------- | ------ |
| `PROJECT_STRUCTURE_STATUSES` (new `shared/src/constants/projectStructure.constants.js`) | project_structures.status | `draft`, `published` | Draft, Published |

Not stored, but fixed lists of the same file: `STRUCTURE_NUMBER_FORMATS` (`two_digit` "01, 02, 03…", `letters` "A, B, C…") for the Generate request, and `STRUCTURE_MAX_LEVEL = 3`. The level labels ("ROOT CONTAINER" …) are UI text, not stored.

Notes for the Joi schemas (stage 4):

- The "names differ within one item" rule on the specifications list must ignore case and accents like the UNIQUE key does: compare with `localeCompare(other, undefined, { sensitivity: 'base' })` after trimming, so the 422 comes from Joi on the right row and not from the database.
- Ids in params (`projectId`, `itemId`) use the shared `idSchema`, like the other modules.

Limits are in the same file, not in `shared/src/limits.js`, so the module merges without touching a file other modules change: `PROJECT_STRUCTURE_LIMITS = { item: { itemType: 60, name: 60, code: 60 }, generate: { itemType: 54, prefix: 54, maxQuantity: 100, maxStartNumber: 9999, maxItems: 500 }, maxItemsPerProject: 2000, specification: { name: 60, value: 100, perItem: 20 } }`. The models read the lengths from it; the migrations repeat them as literals.

## Personal data and retention

| Data | Why it is stored | Kept |
| ---- | ---------------- | ---- |
| project_structures.published_by_user_id | Who published (README, DEC-035) | For ever: the structure is never deleted (projects are never deleted, DEC-008). RESTRICT, so that user cannot be deleted (DEC-008) |
| item names, codes, specifications | Free text describing places and parts of a building. Not meant for personal data, but a user could type an owner's name ("Unit 4B – R. Sharma") | Until the item is deleted (hard delete, DEC-034) |

No other personal data. Erasure on request follows the separate process of DEC-008.

## MySQL 8.0 restrictions this design relies on

Checked against the MySQL 8.0 Reference Manual (FOREIGN KEY Constraints, CHECK Constraints, Secondary Indexes and Generated Columns, Foreign Key differences from standard SQL) on 2026-12-05; rows marked "memory" could not be fetched and are from knowledge. **Each row is to verify in the migration test** (up, down, up on `construction_pstr_test`, plus database tests that try the forbidden rows).

| Restriction | Effect here | Verify |
| ----------- | ----------- | ------ |
| "A foreign key constraint on the base column of a stored generated column cannot use CASCADE, SET NULL, or SET DEFAULT as ON UPDATE or ON DELETE referential actions" | `parent_id` (base of `scope_id`) and `level` (base of `parent_level`) are in RESTRICT keys only | Migration runs; a test that CASCADE is refused is not needed |
| "A foreign key constraint on a stored generated column cannot use CASCADE, SET NULL, or SET DEFAULT as ON UPDATE … nor SET NULL or SET DEFAULT as ON DELETE" | `parent_level` is a child column of `fk_structure_items_parent`, with RESTRICT | Migration runs |
| "A foreign key constraint cannot reference a virtual generated column" | No key references a generated column; the target `uq_..._id_project_structure_id_level` uses plain columns | Migration runs |
| "Foreign key referential actions (ON UPDATE, ON DELETE) are prohibited on columns used in CHECK constraints", and the reverse | CHECKs on `parent_id` and `published_by_user_id` sit with RESTRICT keys (as auth's `organization_members`) | Migration runs |
| A CHECK passes when it is TRUE **or UNKNOWN** | Every CHECK uses NOT NULL columns or `IS NULL`, so it is never unknown | Tests: level 0, level 4, level 1 with a parent, level 2 without one, published without a date or user, position 21 are refused |
| CHECK may use generated and plain columns, not AUTO_INCREMENT columns, subqueries or non-deterministic functions | No CHECK uses `id`, a subquery or `NOW()` | Migration runs |
| Generated column expressions must be deterministic and may not use an AUTO_INCREMENT column; explicit values other than DEFAULT are refused on INSERT/UPDATE (memory) | `IFNULL(parent_id, 0)` and `level - 1`; models omit both columns | Test: insert through the model works, and an INSERT naming `scope_id` fails |
| Child needs an index whose first columns are the foreign key columns, in order; MySQL would otherwise create an unnamed one | `idx_structure_items_parent_id_project_structure_id_parent_level`; `uq_..._scope_id_code` serves `project_structure_id`; `uq_project_structures_project_id`; `idx_project_structures_published_by_user_id`; `uq_..._structure_item_id_position` | `SHOW CREATE TABLE`: no extra index |
| Parent needs an index whose first columns are the referenced columns; InnoDB accepts a non-unique one, but that is non-standard and refused by default from 8.4 (`restrict_fk_on_non_standard_key`) | The self key targets the explicit UNIQUE `uq_structure_items_id_project_structure_id_level` on exactly its columns | Migration runs |
| Composite foreign keys follow MATCH SIMPLE: a row with any NULL column in the key is not checked | Level 1 rows (`parent_id` NULL) pass the self key; `chk_structure_items_root` covers them | Tests: wrong parent level, parent of another structure are refused |
| "Foreign key constraints … are checked row-by-row … immediately; the check is not deferred" | Branch delete orders rows `level DESC` | Test: deleting a 3-level branch in one statement works; without the ORDER BY it fails |
| "Cascading operations may not be nested more than 15 levels deep" | Only one cascade level (items to specifications) | None |
| UNIQUE treats every NULL as different | Why `scope_id` exists; no UNIQUE key here has a nullable column | Test: two level 1 items "T-A" and "t-a" in one structure are refused; the same code in another structure or under another parent is accepted |
| Secondary indexes (also UNIQUE) are allowed on generated columns | `scope_id` is in two UNIQUE keys and one index | Migration runs |
| `innodb_autoinc_lock_mode = 2` (8.0 default) does not promise consecutive ids for one multi-row INSERT (memory) | Generate reads new ids back by (`scope_id`, `sequence_number`) | Repository test |
| Identifiers at most 64 characters | Longest: `uq_structure_items_project_structure_id_scope_id_sequence_number`, **64** exactly. Next: `idx_structure_items_parent_id_project_structure_id_parent_level` 63, `uq_structure_item_specifications_structure_item_id_position` 59, `idx_structure_items_project_structure_id_scope_id_position` 58 (counted with a script). If a margin is wanted, the column `sequence_number` cannot be shortened (GLOSSARY), so the index name would need an approved abbreviation | Migration runs |
| `utf8mb4_unicode_ci` compares ignoring case and accents, PAD SPACE | Code and specification-name uniqueness | Test: "FL-01" vs "fl-01" refused |
| Strict mode (`STRICT_TRANS_TABLES`, the 8.0 default) refuses a too-long value instead of cutting it | A generated name or code over 60 characters fails the whole Generate; Joi prevents it (approved answer 2: item type and prefix at most 54) | Covered by Joi tests |

## Assumptions

Labeled assumptions (not asked as business questions; the product owner can overturn any at approval):

1. **Publishing an empty structure is refused** (product owner, 2026-12-05). A structure with zero items exists only after every item was deleted; the service counts the items under the lock and refuses Publish with "Add at least one item before publishing."
2. **Generate lengths** (product owner, 2026-12-05). Generated name = "<item type> <number>" and code = "<prefix>-<number>". The number can have up to 5 characters (start 9999 + 100 → 10099; letters stay shorter), so Generate's item type and prefix need a max of 54 (60 − 1 − 5) for the result to fit 60, or the service refuses a too-long result. Approved: max 54 for Generate's item type and prefix (`PROJECT_STRUCTURE_LIMITS.generate` in `shared/`).
3. Counters (`last_child_number`) and `position` are written silently, so `updated_at` changes only on Edit. A reorder does not count as an edit.
4. The structure row is never deleted, even when every item is deleted, so level 1 numbers are never reused.
5. Uniqueness of codes and specification names ignores **accents** as well as case (approved by the product owner, 2026-12-05) ("É-01" = "E-01"), because of the project collation. A code-only accent-sensitive collation (`utf8mb4_0900_as_ci`) is possible if the product owner wants "É-01" and "E-01" as different codes; then Joi's case-insensitive check and the database agree exactly.
6. Item codes are free text (no pattern): Figma shows "T-A", "FL-01", "U-101".
7. Specifications are replaced as a whole list (delete + insert), so their ids change on each save. No later module links to a specification.
8. Positions can have gaps after deletes; only the order matters.
9. The tree is read without a lock; a read during a write sees the state before or after it (READ COMMITTED).
10. Lengths: item type, name, code 60 (DEC-030); specification name 60, value 100 (README). Sequence numbers and positions `INT UNSIGNED`; specification position `TINYINT UNSIGNED`.
11. Column names: `last_child_number` on both tables (same meaning: last sequence number given to a child; for the structure, its level 1 items), `scope_id` (as `roles.scope_id`), `parent_level`, `published_by_user_id`.

### Columns left out on purpose

| Column | Reason |
| ------ | ------ |
| `wbs_id` text | DEC-032: computed |
| `organization_id` copies | Reached through `projects`; see [candidates](#candidate-tables) |
| `item_count` | `COUNT(*)` under the lock |
| `deleted_at` | DEC-034: hard delete |
| `created_by_user_id`, `updated_by_user_id` on items | No screen; Audit Trail later |
| `unpublished_at`, `baseline_locked_at` | Out of scope (README) |

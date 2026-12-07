# Project Structure test cases

Every test written for this module, how it was tested and the latest result. Update it in the same commit as the tests. One row per test case; link the ticket it proves.

| ID | Ticket | What is tested | Type | How it was tested (steps / input) | Expected result | Test file | Result (date) |
| -- | ------ | -------------- | ---- | --------------------------------- | --------------- | --------- | ------------- |
| PSTR-TC-001 | Stage 3 | A new structure is a draft with counter 0 | integration | Create a structure for a new project | status draft, no publisher, last_child_number 0 | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-002 | Stage 3 | One structure per project | integration | Create a second structure for the same project | Unique key error | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-003 | Stage 3 | Publishing with date and user is accepted | integration | status published, published_at, published_by_user_id | Saved | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-004 | Stage 3 | Inconsistent publish fields are refused | integration | published without date and user; published without user; draft with a date; draft with a user | `chk_project_structures_published` | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-005 | Stage 3 | A project with a structure cannot be deleted | integration | Delete the project | Foreign key error (RESTRICT) | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-006 | Stage 3 | The publisher cannot be deleted | integration | Delete the user who published | Foreign key error (RESTRICT) | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-007 | Stage 3 | MySQL fills scope_id and parent_level | integration | Level 1 and level 2 items | Level 1: scope 0, parent_level 0. Level 2: scope = parent id, parent_level 1 | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-008 | Stage 3 | A value for a generated column is refused | integration | INSERT naming scope_id | `ER_NON_DEFAULT_VALUE_FOR_GENERATED_COLUMN` | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-009 | Stage 3 | A fourth level is refused | integration | Item under a level 3 item | `chk_structure_items_level` | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-010 | Stage 3 | Level 0 is refused | integration | Item with level 0 | ER_DATA_OUT_OF_RANGE: parent_level (level - 1) cannot be computed, so the row is refused before chk_structure_items_level | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-011 | Stage 3 | Level 1 with a parent is refused | integration | Level 1 item under Tower A | Error | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-012 | Stage 3 | Level 2 without a parent is refused | integration | Level 2 item, no parent | `chk_structure_items_root` | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-013 | Stage 3 | A child is exactly one level below its parent | integration | Level 3 item directly under a level 1 item | Foreign key error | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-014 | Stage 3 | A parent from another structure is refused | integration | Parent from another project's structure | Foreign key error | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-015 | Stage 3 | A parent that does not exist is refused | integration | parent_id 4294967295 | Foreign key error | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-016 | Stage 3 | Sequence number and position start at 1 | integration | sequence_number 0; position 0 | `chk_structure_items_sequence_number`; `chk_structure_items_position` | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-017 | Stage 3 | Level 1 codes are unique ignoring case, accents and trailing spaces | integration | "T-A" then "T-A", "t-a", "T-Á", "T-A " | Unique key error each time | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-018 | Stage 3 | The same code under another parent or structure is accepted | integration | FL-01 under Tower A and Tower B; T-A in another structure | Saved | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-019 | Stage 3 | Siblings cannot share a sequence number | integration | Two level 1 items with number 7 | Unique key error | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-020 | Stage 3 | Different parents may reuse a sequence number | integration | Number 1 under Tower A and under Tower B | Saved | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-021 | Stage 3 | Positions are not unique, so siblings swap in one statement | integration | UPDATE ... CASE swapping positions 1 and 2; load in tree order | Swapped order returned | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-022 | Stage 3 | A parent with children cannot be deleted alone | integration | Delete Tower A only | Foreign key error | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-023 | Stage 3 | Branch delete, deepest level first, removes items and specifications | integration | DELETE ... ORDER BY level DESC on Tower A, Floor, Unit (Unit has a specification) | Branch and its specification gone; other item kept | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-024 | Stage 3 | Branch delete in the wrong order is refused | integration | Same DELETE with ORDER BY level ASC | `ER_ROW_IS_REFERENCED_2` | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-025 | Stage 3 | A structure with items cannot be deleted | integration | Delete the structure row | Foreign key error | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-026 | Stage 3 | Specification positions 1 to 20 only | integration | Positions 20, 0, 21 | 20 saved; 0 and 21 refused by `chk_structure_item_specifications_position` | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-027 | Stage 3 | Specification positions are unique per item | integration | Two rows at position 1 | Unique key error | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-028 | Stage 3 | Specification names are unique per item ignoring case and accents | integration | "Total Area" then "Total Area", "total area", "Totál Area" | Unique key error each time | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-029 | Stage 3 | The same specification name on another item is accepted | integration | "Total Area" on two items | Saved | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-030 | Stage 3 | An item loads its parent, children, specifications and structure | integration | findByPk with includes | All four associations load | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-031 | Stage 3 | The parent key pairs the right columns | integration | information_schema for `fk_structure_items_parent` | (parent_id, project_structure_id, parent_level) to (id, project_structure_id, level) | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-032 | Stage 3 | The seeder grants project_structure.manage to three built-in roles | integration | Query role_permissions | Administrator, Project Manager, Super Administrator | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-033 | Stage 3 | Models match the migrated tables (columns, indexes, keys) | integration | Existing schema tests, with the two generated columns excluded and composite keys compared by their first column | Pass | `backend/src/models/__tests__/schema.test.js` | pass (2026-12-05) |
| PSTR-TC-034 | Stage 3 | Built-in roles get exactly their permissions, including project_structure.manage | integration | Existing authorize and seeded-roles tests, updated grant lists | SA, Admin, PM have it; Member does not | `backend/src/middlewares/__tests__/authorize.test.js`, `backend/src/models/__tests__/constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-035 | Stage 3 | Migrations up, down, up and seed | manual | On construction_pstr_test: db:migrate; db:migrate:undo three times; db:migrate; db:seed:all; seeder undo and seed again; SHOW CREATE TABLE | All succeed; tables as in db.md, no unnamed indexes; 1 permission, 3 grants | sequelize-cli output | pass (2026-12-05) |
| PSTR-TC-036 | Stage 3 | Generated columns keep their definition | integration | information_schema.columns for scope_id and parent_level | Both STORED GENERATED; scope_id int unsigned = ifnull(parent_id,0); parent_level tinyint unsigned = level - 1 | `backend/src/models/__tests__/projectStructure.constraints.test.js` | pass (2026-12-05) |
| PSTR-TC-037 | Stage 3 | A Project Manager's session lists project_structure.manage | integration | Existing auth login test, permission list updated | Sorted list includes project_structure.manage | `backend/src/modules/auth/__tests__/login.routes.test.js` | pass (2026-12-05) |
| PSTR-TC-038 | Stage 4 | Params accept ids only | unit | projectId, itemId as "7", "x" | Converted to numbers; "x" gets `commonMessages.id.invalid` | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-039 | Stage 4 | Add item: valid body | unit | parentId, itemType, name, code | Accepted; `specifications` defaults to []; inner spaces collapsed | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-040 | Stage 4 | Add item: parent | unit | null, missing, 0, -1, 1.5, "abc", too large | null and missing mean level 1; the rest get `parentId.invalid` | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-041 | Stage 4 | Item type, name, code: required and max 60 | unit | 60 and 61 characters; missing, null, "", spaces, a number | 60 accepted; 61 gets `.max`; the rest get `.required` | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-042 | Stage 4 | Unknown fields refused | unit | `level` on add, `parentId` on edit | `commonMessages.unknownField` | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-043 | Stage 4 | Specifications: list | unit | [], missing, not a list, 20 and 21 rows | [] accepted; missing and not a list get `specifications.invalid`; 21 gets `specifications.max` | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-044 | Stage 4 | Specifications: name and value bounds | unit | 60/100 and 61/101 characters; empty | Max accepted; over gets `.max` on `specifications.0.name` / `.value`; empty gets `.required` | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-045 | Stage 4 | Specification names unique ignoring case and accents | unit | Area/Area, Area/area, Area/ AREA , Área/Area; Area/Areas | Duplicate gets `specificationName.taken` on the later row only; different names accepted | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-046 | Stage 4 | Reorder position | unit | 1, "3", 2000; missing, 0, -1, 1.5, "up", 2001 | Valid accepted; the rest get `position.invalid` | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-047 | Stage 4 | Generate: levels | unit | 1 to 3 levels; missing, [], text, 4 levels | Accepted; missing/empty/text get `levels.invalid`; 4 gets `levels.max` | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-048 | Stage 4 | Generate: at most 500 items, quantity per parent | unit | 5, 10, 8 (455) and 5, 10, 9 (505) | 455 accepted; 505 gets `levels.tooManyItems` on `levels` | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-049 | Stage 4 | Generate: item type and prefix max 54 | unit | 54 and 55 characters; missing, "", spaces | 54 accepted; 55 gets `.max`; empty gets `.required`, on `levels.0.<field>` | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-050 | Stage 4 | Generate: quantity, number format, starting point | unit | quantity 0/101/2.5; format "roman"; number start -1/10000/1.5/"A"; letter start "AB"/"1"/"É"/1; " b " | Each gets its message on `levels.0.<field>`; " b " becomes "B" | `shared/src/schemas/__tests__/projectStructure.schema.test.js` | pass (2026-12-07) |
| PSTR-TC-051 | Stage 4 | Sequence numbers and WBS IDs | unit | 1, 9, 99, 100, 1234; WBS-PRJ-001.01.03 | At least two digits, growing past 99; one number per level | `shared/src/__tests__/projectStructureNumbers.test.js` | pass (2026-12-07) |
| PSTR-TC-052 | Stage 4 | Generated numbers and letters | unit | two_digit from 0, 1, 98, 9999; letters from A, Y, Z; 27 → AA, 703 → AAA | "00", "01", "100", "10098"; "A", "AA", "DU" | `shared/src/__tests__/projectStructureNumbers.test.js` | pass (2026-12-07) |
| PSTR-TC-053 | Stage 4 | Generated name and code fit in 60 | unit | Item type and prefix of 54, start 9999, 100th item | Both exactly 60 characters | `shared/src/__tests__/projectStructureNumbers.test.js` | pass (2026-12-07) |
| PSTR-TC-054 | Stage 4 | Generate total counts per parent | unit | 4; 4, 3, 5 | 4; 76 | `shared/src/__tests__/projectStructureNumbers.test.js` | pass (2026-12-07) |
| PSTR-TC-055 | PSTR-001 | A project without a structure | integration | GET as Super Administrator, project code 7 | 200 empty draft: PRJ-007, WBS-PRJ-007, 0 items, levelCount 0 | `backend/src/modules/project-structure/__tests__/getStructure.routes.test.js` | pass (2026-12-07) |
| PSTR-TC-056 | PSTR-001 | Whole tree in tree order | integration | 3-level tree, 5 items, specifications on one unit | Parents first, siblings in order; WBS-PRJ-001.01.01.01; specifications in their order; levelCount 3 | `backend/src/modules/project-structure/__tests__/getStructure.routes.test.js` | pass (2026-12-07) |
| PSTR-TC-057 | PSTR-001 | Sibling order is the stored position | integration | Two level 1 items, positions swapped against their numbers | Order by position; WBS IDs keep the sequence numbers (.09, .05) | `backend/src/modules/project-structure/__tests__/getStructure.routes.test.js` | pass (2026-12-07) |
| PSTR-TC-058 | PSTR-001 | A draft is hidden from users who cannot manage | integration | Same draft as Project Manager and as Member | Manager sees 5 items; Member gets the draft with items [] | `backend/src/modules/project-structure/__tests__/getStructure.routes.test.js` | pass (2026-12-07) |
| PSTR-TC-059 | PSTR-001 | A published structure is shown to a Member | integration | Published tree, GET as Member | status published, publishedAt set, 5 items | `backend/src/modules/project-structure/__tests__/getStructure.routes.test.js` | pass (2026-12-07) |
| PSTR-TC-060 | PSTR-001 | Another organization's project | integration | Other organization's project id; unknown id | 404 NOT_FOUND | `backend/src/modules/project-structure/__tests__/getStructure.routes.test.js` | pass (2026-12-07) |
| PSTR-TC-061 | PSTR-001 | Project id not a number | integration | GET /projects/abc/structure | 422 on projectId with commonMessages.id.invalid | `backend/src/modules/project-structure/__tests__/getStructure.routes.test.js` | pass (2026-12-07) |
| PSTR-TC-062 | PSTR-001 | No token | integration | Bad bearer token | 401 UNAUTHORIZED | `backend/src/modules/project-structure/__tests__/getStructure.routes.test.js` | pass (2026-12-07) |

Types:
- **unit**: Jest, one function or schema (`shared/`, backend services, frontend components).
- **integration**: Jest + supertest against the API and the `_test` database.
- **e2e**: Playwright against the running app.
- **manual**: checked by hand (for example Figma screenshot comparison); say what was compared.

## Validation parity

For every form field rule: the same invalid input, the message from `shared/`, and the three places it was checked.

| Field | Invalid input | Shared message key | Schema test (shared) | API test (`error.fields`) | UI test (on screen) |
| ----- | ------------- | ------------------ | -------------------- | ------------------------- | ------------------- |

No schemas yet: they are written in stage 4.

## Not tested

- PSTR-001: 403 for a user without `projects.view`: every built-in role has it, and custom roles are not built yet.
- PSTR-001: The whole tree is read in two queries (items, specifications): checked by reading the repository, not counted by a test.
- No API, service or UI yet (stages 4 to 8). The rules the service keeps (never reuse a number, 500 per Generate, 2,000 per project, no empty publish, the lock order) are tested with the service.
- Generate reading new ids back after a multi-row insert (DEC-033 risk) is tested with the repository.

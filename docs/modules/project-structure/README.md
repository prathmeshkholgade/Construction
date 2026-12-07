# Project Structure (the project's breakdown, or WBS)

Status: scope (stage 1) answered by the product owner on 2026-12-05 (questions 1 to 14, all as recommended, with two changes to 3 and 11). Spec approved by the product owner on 2026-12-05. Decisions that affect other modules: [DECISIONS.md](../../DECISIONS.md) DEC-030 to DEC-035. Terms: [GLOSSARY.md](../../../GLOSSARY.md). Screens: [figma.md](figma.md). Tables: [db.md](db.md) (stage 3).

## Purpose and users

Lets an organization break a project down into the places and parts it is built in, such as Tower > Floor > Unit, as a tree of up to three levels. Later modules (tasks, progress, drawings, inspections) will point at these items.

Users: anyone in the organization with `projects.view` sees a published structure. Super Administrators, Administrators and Project Managers build and change it.

## Scope

### In scope

- Empty state "Build your project structure", with "Create Project Structure"
- The structure editor (Create Project Structure): the project root, the tree, "Add Level" at each level, "Generate", "Save as draft", "Publish Structure"
- The published structure page: search, "Expand All", "Collapse All", the number of levels and items, and the ⋯ menu of each item
- Add, edit and delete one structure item
- Generate: create many items at once from an item type, a prefix, a number format, a starting point and a quantity per level
- Specifications of an item: add, edit and remove name and value pairs
- Reorder an item among its siblings: drag, and "Move up" and "Move down" in the ⋯ menu
- The new permission `project_structure.manage`

### Out of scope

- The item detail screen (Assigned Activities, "View In Gantt Chart") and the "View Activity" menu entry: they show activities of Planning & Scheduling, which does not exist yet
- A status or progress on items. Progress belongs to the activities of later modules
- Moving an item to another parent
- Baseline locking, unpublishing, and the "synchronized with downstream Drawing Sheets and RFIs" claim
- "Documentation / Guide" and "How to create a structure": there is no content behind them
- The pencil on the project root card: the project's name is changed in the project module
- The project switcher, search, help, notifications and user menu in the header, and the sidebar: app shell (`feature/app-layout`)
- Keyboard shortcuts such as ⌘F: optional, not required

## User workflows

1. **Start:** open Project Structure > no items yet > empty state > "Create Project Structure" > the editor with only the project root.
2. **Add one item:** "Add Level 1" under the root, or "Add Level N" on an item > dialog (item type, name, code, optional specifications) > the item appears under its parent, last among its siblings.
3. **Generate:** "Generate" on the root or on an item > one block per level (item type, quantity, prefix, number format, starting point, with a preview) > "Generate Structure" > a waiting dialog > "Structure Generated" > the new items in the tree.
4. **Edit an item:** pencil or ⋯ > Edit > change the item type, name or code > save.
5. **Specifications:** ⋯ > Add specification > the item's specifications as rows: add, change or remove rows > save the whole list.
6. **Reorder:** drag an item among its siblings, or ⋯ > Move up or Move down.
7. **Delete:** ⋯ > Delete > the confirmation shows what is removed ("1 Tower · 3 Floors · 8 Units") > the item and everything below it are removed.
8. **Save as draft:** leaves the editor. The structure stays a draft, and every change is already saved.
9. **Publish:** "Publish Structure" > the structure is published > the published structure page. Editing goes on there through the ⋯ menus.

## Business rules

### The structure

- Each project has at most one **project structure**. It is created with the project's first item and is a **draft** until someone publishes it.
- Every add, edit, generate, reorder and delete is saved at once. "Save as draft" saves nothing extra; it only leaves the editor.
- **Publish** needs at least one item. It happens once, records who published and when, and cannot be undone. A published structure can still be changed in every way below (DEC-035).
- Users without `project_structure.manage` see only a published structure. Before it is published they see the empty state without the create button.
- The project root card shows the project's name and the structure's WBS ID. It is not an item and cannot be edited or deleted here.
- Everything is read and changed only inside the active organization. A project of another organization is a 404 (DEC-002, DEC-012).
- A project has at most **2,000 items**. The whole tree is loaded in one request; search, "Expand All" and "Collapse All" work in the browser.

### Structure items

- A **structure item** has an **item type** (a singular word such as "Floor", Figma's "Level Name"), a **name** (the title in the tree, such as "Floor 01") and an **item code** (the chip, such as "FL-01", Figma's "Level prefix"). All three are required, at most 60 characters each (DEC-030).
- The **level** of an item is its depth: an item under the root is level 1, its children level 2, theirs level 3. **There are at most 3 levels.** The server refuses an item below level 3 (DEC-031).
- Items of different types can sit at the same level, for example Tower A and Clubhouse at level 1.
- An item code is unique among its siblings, ignoring case and accents ("É-01" counts as "E-01"). The same code can appear under different parents (FL-01 under Tower A and under Tower B). Names do not have to be unique.
- A new item is placed last among its siblings.
- The labels "ROOT CONTAINER", "SUB-CONTAINER" and "TERMINAL NODES" in Figma describe levels 1, 2 and 3. They are not stored.
- Counts in the tree ("3 Floors · 8 Units", "2 Levels") count the items below by item type and level. "3 Levels · 9 Nodes Total" is the number of levels used and the number of items.

### WBS ID

- The structure's **WBS ID** is `WBS-` and the project code: `WBS-PRJ-001`. Figma's `WBS-IN-BHO-082` cannot be built, because a project has no country or city code.
- An item's WBS ID adds one number per level: `WBS-PRJ-001.01.03`.
- Each item has its own **sequence number** among its siblings, given when it is created: one more than the parent's "last number used" (for level 1 items, the structure's). The counter is kept, so a number is **never reused** after a delete (DEC-032).
- A sequence number is shown with at least two digits and grows when needed: 01 to 99, then 100, 101 and so on.
- Renaming, changing the code or reordering never changes a WBS ID. Moving to another parent does not exist.
- The WBS ID is unique within the project. It is computed when shown, not stored as text.

### Generate

- "Generate" on the root creates up to levels 1, 2 and 3. "Generate" on an item creates only the levels below it, down to level 3 (so nothing on a level 3 item).
- Each level block has: item type (at most 54 characters), quantity (1 to 100), prefix (at most 54 characters), number format and starting point. 54 leaves room for a space or dash and a number of up to 5 characters, so every generated name and code fits in 60.
- **The quantity is per parent.** Figma's example of 4, 3 and 5 creates 4 + 12 + 60 = 76 items.
- **One Generate creates at most 500 items**, and the project's total stays within 2,000. A larger request is refused before anything is created (DEC-033).
- Number formats: "01, 02, 03…" (at least two digits, then 100 and up) and "A, B, C…" (A to Z, then AA, AB and so on). The starting point is a whole number from 0 to 9999 for numbers, or one letter A to Z for letters.
- Each new item gets: item type = the level's item type; name = "<item type> <number>" ("Floor 01"); code = "<prefix>-<number>" ("FL-01"). The preview shows the codes.
- Generate may run again on a structure that has items. It only adds; it never changes or removes items.
- The new items go last among their siblings, in number order, and get the next sequence numbers.
- **All or nothing:** everything is created in one transaction. If a new code clashes with a sibling's code, nothing is created and the error names the code.
- While the request runs, the dialog shows a waiting state. Figma's "65%" is replaced by a spinner without a percentage, because the request is a single step. Then "Structure Generated".

### Specifications

- A **specification** is a free name and value pair of one item, such as "Total Area: 10,000 sq.ft." or "Type: 2BHK Residential".
- Name: required, at most 60 characters, unique within the item, ignoring case and accents. Value: required, free text, at most 100 characters.
- At most 20 specifications per item.
- The Add Specification dialog shows the item's existing specifications and saves the whole list at once: added, changed and removed rows together.
- The Add Level dialog can include specifications for the new item.
- In the tree, a row shows the values of its specifications as chips, in the order saved.

### Reorder

- An item can be moved only among its siblings: by dragging it, or with "Move up" and "Move down" in its ⋯ menu. "Move up" is not offered on the first sibling, nor "Move down" on the last.
- Moving to another parent is not possible.

### Delete

- Deleting an item removes it, every item below it and all their specifications, in one transaction, after a confirmation. It is a hard delete (DEC-034).
- The confirmation names the item and counts what is removed per item type and level ("1 Tower · 3 Floors · 8 Units").
- Nothing blocks a delete today. When a later module links to items (tasks, progress, drawings), its link must refuse the delete (`ON DELETE RESTRICT`), and this rule is revisited.
- Deleting works the same before and after publishing. Sequence numbers of deleted items are not given again.

### The ⋯ menu

| Item | Offers |
| ---- | ------ |
| Level 1 and 2 | Add specification, Add Level, Edit, Move up, Move down, Delete |
| Level 3 | Add specification, Edit, Move up, Move down, Delete |

Figma's level 3 menu has only "Add specification" and "Delete"; Edit and the moves are added because every item can be edited and reordered. "View Activity" is not shown (out of scope).

### Roles and permissions

| Permission | Allows | Super Administrator | Administrator | Project Manager | Member |
| ---------- | ------ | :-: | :-: | :-: | :-: |
| `projects.view` (auth) | See a published structure | yes | yes | yes | yes |
| `project_structure.manage` (new) | See a draft; add, edit, generate, specifications, reorder, delete, publish | yes | yes | yes | no |

- Buttons for actions the user may not do are hidden. The API checks every request again.
- The seeder of this module adds the one new permission and grants it to Super Administrator, Administrator and Project Manager: 1 permission and 3 `role_permissions` rows.
- The constant is added to `PERMISSIONS` in `shared/src/constants/auth.constants.js` as a separate block, so it merges cleanly with the project module's block.

## Data

Approved and migrated in stage 3 (2026-12-05). Columns, keys, delete behaviour and indexes: [db.md](db.md). Decisions: DEC-036 to DEC-038.

- A **project structure**: one per project, with its status (draft or published), who published it and when, and the "last number used" for level 1 items.
- **Structure items**: the tree (`parent_id`), with item type, name, code, sequence number, position among siblings and the "last number used" for their children.
- **Specifications**: name and value pairs of one item, in order.

- Data owner: this module. It only points at `projects.id`; the `projects` table belongs to the project module and is not changed here.
- Personal data: none, apart from who published the structure (a user id).

## Interfaces

**Contract written in stage 4 (2026-12-07), waiting for the product owner's approval.** Schemas, messages, limits and the number helpers are in `shared/` and tested there: `schemas/projectStructure.schema.js`, `messages/projectStructure.messages.js`, `projectStructureNumbers.js`, `constants/projectStructure.constants.js`.

Fixed in stage 2 (product owner, 2026-12-05):

- **Own router.** Every endpoint of this module lives in `backend/src/modules/project-structure/` (routes, controller, service, repository, tests). Its router (`Router({ mergeParams: true })`) is mounted at **`/api/projects/:projectId/structure`** with one added line in `backend/src/routes/index.js`, placed just above the `/projects` line. Above it, because the `/projects` router runs `authenticate` for every path before it passes a request on, so mounting below it would read the user twice.
- **`/projects` belongs to the project module.** This module never edits the project module's router or files, and adds no route to it.
- Every route uses `authenticate`, then `authorize(<permission>)`. The service first loads the project by `:projectId` **and** `req.auth.organizationId`; a project of another organization, or one that does not exist, is a 404 `NOT_FOUND` (DEC-002, DEC-012). An item id that is not in this project's structure is a 404 too. Missing permission is a 403 `FORBIDDEN` ([auth contract](../auth/README.md#authorization-contract-for-every-module)). Success and error bodies are those of `.claude/rules/backend.md` and `.claude/rules/validation.md`.
- Screen parts: the app layout and the general parts come from `feature/app-layout` through `testing`; this module builds only its own tree and form parts ([figma.md](figma.md#shared-parts-and-our-own)).

### Endpoints

All paths start with `/api/projects/:projectId/structure` (params `structureParamsSchema`; with an item, `structureItemParamsSchema`). Bodies are JSON. Every write runs in one transaction under the structure lock ([db.md, "How the rules work"](db.md#how-the-rules-work)).

| Method and path | Permission | Body (shared schema) | Success | Errors besides 401, 403, 404 and 422 |
| --- | --- | --- | --- | --- |
| GET `/` | `projects.view` | none | 200 Structure. A draft is returned with `items: []` to a user without `project_structure.manage`. A project without a structure yet: a draft with no items | |
| POST `/items` | `project_structure.manage` | `createStructureItemSchema` (`parentId` or null for level 1, `itemType`, `name`, `code`, optional `specifications`) | 201 Item, last among its siblings. The first item also creates the structure (a draft) | 409 `tooDeep` (parent is level 3), `tooManyItems` (2,000 reached). 422 on `code`: `code.taken`. 404 for an unknown `parentId` |
| PUT `/items/:itemId` | `project_structure.manage` | `updateStructureItemSchema` (`itemType`, `name`, `code`) | 200 Item. The WBS ID does not change | 422 on `code`: `code.taken` |
| PUT `/items/:itemId/specifications` | `project_structure.manage` | `structureSpecificationsSchema` (`specifications`: the whole list, 0 to 20) | 200 Item with the saved list, in the order sent | 422 on `specifications.<n>.name`: `specificationName.taken` (safety net for the UNIQUE key) |
| PATCH `/items/:itemId/position` | `project_structure.manage` | `moveStructureItemSchema` (`position`: the place among its siblings after the move, 1 = first) | 200 Sibling order: `{ parentId, itemIds }`, every sibling's id in the new order. The same position again is a 200 without change | 422 on `position`: `positionOutOfRange` (more than the number of siblings) |
| DELETE `/items/:itemId` | `project_structure.manage` | none | 200 Removed: `{ total, byLevel: [{ level, itemType, count }] }`, the item and everything below it, sorted by level and then item type A to Z | |
| POST `/generate` | `project_structure.manage` | `generateStructureSchema` (`parentId` or null, `levels`: 1 to 3 blocks of `itemType`, `quantity`, `prefix`, `numberFormat`, `startAt`) | 201 Structure, with the new items. Nothing is created on any error | 409 `tooDeep` (the levels asked go below level 3), `tooManyItems` (the project would pass 2,000), `codesTaken(codes)` (a new code clashes with a sibling's; the codes are named). 422 on `levels`: `levels.tooManyItems` (more than 500, checked by Joi). 404 for an unknown `parentId` |
| POST `/publish` | `project_structure.manage` | none | 200 Structure, published, with `publishedAt`. **Already published: 200 with the current structure, nothing changes** (product owner, 2026-12-07, as the project module's status changes) | 409 `publishEmpty` (no items) |

The 409 answers use the existing code `CONFLICT` with the module's message from `projectStructureMessages` as `error.message` (no new error code, so `shared/src/errors/codes.js` is not changed). The frontend shows that message in an `Alert` at the top of the dialog. The 422 answers put the shared message under the field path shown, so the form shows it under that field.

```json
{ "success": false, "error": { "code": "CONFLICT", "message": "These codes are already used at this place: FL-01, FL-02" } }
```

- **Unique keys become field errors:** `uq_structure_items_project_structure_id_scope_id_code` → `code` (add, edit), `uq_structure_item_specifications_structure_item_id_name` → `specifications.<n>.name`. The service checks first; the key is the safety net for two requests at once. In Generate the clash check names the codes (409), and the key is the safety net.
- **Specification names** are compared like the database: case and accents do not count ("Área" = "area"). Joi refuses the duplicate on the later row, so the API and the form show the same message.
- **Generate numbers** come from `generatedItem` and `generatedNumber` in `shared/`, used by both the API and the dialog's preview, so the preview shows exactly the codes that are created. `generateTotal` counts the items (quantity per parent) for the 500 check and the preview.
- **Reorder:** drag sends the drop place; "Move up" sends the item's place - 1, "Move down" its place + 1. If another user changed the siblings meanwhile, the answer's `itemIds` is the order to show.
- **Delete:** the confirmation's counts ("1 Tower · 3 Floors · 8 Units") come from the tree already loaded in the browser; the answer returns the counts of what was really removed.
- **One name for the item type:** the field is labelled "Item type" everywhere, also in Generate (Figma: "Level Name"), with the shared `itemType` messages. Generate's limit is 54, so its "too long" message is `itemType.generateMax` (product owner, 2026-12-07).

### Objects

Codes and WBS IDs are formatted by the API with the shared helpers (`formatWbsId`, `formatSequenceNumber`). Empty optional values are `null`.

**Structure:** `projectId`, `projectName`, `projectCode` (`PRJ-001`), `wbsId` (`WBS-PRJ-001`), `status` (`draft` or `published`), `publishedAt` (ISO date-time or null), `itemCount`, `levelCount` (the deepest level used, 0 without items), `items`: every Item, parents before their children and siblings in their order, so the browser builds the tree in one pass.

**Item:** `id`, `parentId` (null on level 1), `level` (1 to 3), `sequenceNumber`, `wbsId` (`WBS-PRJ-001.01.03`), `itemType`, `name`, `code`, `specifications`: `[{ name, value }]` in their order. The stored `position` is not returned: the order of `items` is the order among siblings.

Who published is stored but not returned, because no screen shows it.

## UI/design references

Figma file `j2uIqUaCMYu3hH2MWpWn0l`, section `2019:35587`. Page registry, shared and own components, screens and states without a frame, and design questions: [figma.md](figma.md).

## Dependencies

- Auth (in `testing`): users, organizations, memberships, permissions, `projects` and the permission check.
- Project module (`feature/project`, being built): owns `projects` from now on. This module only references `projects.id` and uses its terms. Its code reaches this branch only through `testing`.
- App layout (`feature/app-layout`): the sidebar and header, merged from `testing` before the frontend stage.
- Planning & Scheduling, Task Management, Progress Management (later): will link to structure items and bring the item detail screen.

## Acceptance criteria

- [ ] A user with `project_structure.manage` can build a structure of up to three levels with Add Level, and the server refuses a fourth level.
- [ ] Generate creates exactly the items asked (quantity per parent), with the right names, codes and sequence numbers, in one transaction; more than 500 items, more than 2,000 in the project or a clashing code creates nothing.
- [ ] Codes are unique among siblings, ignoring case; the same code under another parent is accepted.
- [ ] WBS IDs never change on rename or reorder, and a deleted item's number is never given again.
- [ ] Specifications can be added, changed and removed as one list, with the limits above.
- [ ] Items can be reordered among their siblings by drag and by "Move up" and "Move down".
- [ ] Deleting an item removes it, its children and their specifications, after a confirmation with the right counts.
- [ ] A draft is visible only to users with `project_structure.manage`; after publishing, everyone with `projects.view` sees it.
- [ ] Users without a permission do not see its buttons and get 403 `FORBIDDEN` from the API.
- [ ] No user can read or change the structure of a project of another organization (404).
- [ ] Every validation message is the same in the API response, the form and on screen.

## Tests and verification

Listed in `docs/execution/project-structure/TEST-CASES.md`.

## Open questions and assumptions

Answers of the product owner, 2026-12-05 (stage 1, questions 1 to 14): all as recommended, with two changes:

- Question 3: the per-level number has at least two digits and grows when needed (01 to 99, then 100), because a parent can have more than 99 children. Each item stores its own sequence number, each parent a "last number used", and the structure one for level 1, so numbers are never reused after a delete.
- Question 11: besides drag, "Move up" and "Move down" are in the ⋯ menu, so reordering works with the keyboard and is easy to test.

Settled from Figma without a question:

- The frame named "Add Level 4" (`2019:37570`) is titled "Add Level 2" on screen. The maximum of 3 levels stands.
- Two number formats only: "01, 02, 03…" and "A, B, C…".
- "Save as draft" and "Publish Structure" are visible in the editor, so draft and published are in scope.
- The item detail screen shows activities, not item progress; its KPI cards and progress bars are hidden in Figma.

Design changes this spec makes (detailed in [figma.md](figma.md), stage 2):

- The Add and Edit Level dialogs get a third field: item type, name and code instead of "Level Name" and "Level prefix".
- The generating dialog shows a spinner instead of a percentage.
- The published footer says "Hierarchy is published." without the sync claim.
- The level 3 ⋯ menu gets Edit, Move up and Move down; every menu gets Move up and Move down.

# Planning & Scheduling (activities, sub-activities, dependencies, Gantt)

Status: scope (stage 1) answered by the product owner on 2026-12-07 (20 questions in 5 rounds, all as recommended except question 5: no self-approval). The assumptions A1 to A6 at the end were approved with the database on 2026-12-07. Decisions that affect other modules: [DECISIONS.md](../../DECISIONS.md) DEC-039 to DEC-046. Terms: [GLOSSARY.md](../../../GLOSSARY.md). Screens: [figma.md](figma.md). Tables: [db.md](db.md) (stage 3).

## Purpose and users

Lets an organization plan the work of one project: activities broken into sub-activities, each with planned dates, a responsible partner, an optional assigned person and the structure items where it happens. A planner sends each sub-activity for approval; another user approves or rejects it. The plan is shown as a list and as a Gantt chart with dependencies, and can be imported from Excel.

Users: anyone in the organization with `projects.view` sees the whole plan. Super Administrators, Administrators and Project Managers plan, approve and reject, but nobody approves their own changes.

## Build order (product owner, 2026-12-07)

1. **Core:** activities, sub-activities, dates, approval status, responsible organizations, assigned people, locations, approve and reject, the list view, the drawer.
2. **Dependencies and the Gantt view.**
3. **Excel import.**

A new library (Excel reading, Gantt) needs the product owner's approval before it is added.

## Scope

### In scope

- Empty state "No activities planned yet", with "Create Activity"
- List view: the activities panel (search, expand, paging in the browser) and the sub-activity table of the selected activity, with Location, Planned Start, Planned Finish, Progress, Status and Actions
- Add Activity (one or many activities, each with sub-activity names) and Add Sub-Activity (one or many names under an activity)
- Rename, reorder and delete activities and sub-activities
- The Sub Activity form: planned start and finish, responsible organization, assigned person, estimated cost, predecessors; working-day duration chip; read-only status "Not Started" and progress 0%
- Assign Project Location: link a sub-activity to structure items of a published project structure
- Review dialog (sub-activity summary with Approve and Reject), Approve and Reject dialogs, the approval history
- Activity details drawer (code, outline number, dates, assigned locations)
- Dependencies between sub-activities: FS, SS, FF, SF with a lag, and conflict flags (stage 2 of the build)
- Gantt view: read-only bars, roll-ups of activities, dependency links, conflicts, Sundays shaded (stage 2 of the build)
- Excel import with our own template: download, upload, check, preview, import (stage 3 of the build)
- The new permissions `planning.manage` and `planning.approve`
- A small additive change to Project Structure's delete: refuse to delete a structure item linked to a sub-activity, with a clear message (DEC-043)

### Out of scope

- Execution status (In Progress, Completed…) and progress: Progress Management. Planning shows "Not Started" and 0% read-only (DEC-044)
- Holidays and per-project working weeks: a project calendar is later work (DEC-040)
- Dragging bars or drawing links on the Gantt (read-only Gantt, product owner 2026-12-07)
- Automatic rescheduling of successors, critical path calculation and baselines (DEC-041)
- Bulk approval of a whole activity
- Importing milestones (they belong to the Project module, DEC-015), column mapping of any Excel file, MS Project or Primavera files
- The Gantt/List toggle's other modules, the header search, project switcher, notifications and user menu: app shell
- "Shared activity logic applied. Progress syncs across all 3 zones": progress is Progress Management's

## User workflows

1. **Start:** open Planning & Scheduling > no activities > empty state > "Create Activity".
2. **Add activities:** "Create Activity" > Add Activity dialog > one block per activity (name), each with optional sub-activity names > "Add" > all are created in one step, as Not planned sub-activities.
3. **Add sub-activities:** select an activity > "Add Sub-Activity" > one or many names > "Add".
4. **Plan a sub-activity:** a row's ⋮ or pencil > Sub Activity form > planned start and finish, responsible organization, optional person, optional estimated cost, predecessors > "Save Changes". Once dates and the organization are set, it is **Pending**.
5. **Assign locations:** "Assign" in the Location column or in the drawer > Assign Project Location > tick structure items > "Save Location".
6. **Approve:** a Pending row's ✓, or the review dialog's "Approve" > Approve dialog with an optional note > "Confirm Approval" > **Approved**.
7. **Reject:** a Pending row's ✕, or "Reject" > Reject dialog with a required reason > **Rejected**. The planner edits it, which returns it to Pending.
8. **Change an approved sub-activity:** edit any planned field > save > it returns to **Pending** after a warning.
9. **Delete:** ⋮ > Delete > confirm. Not offered for an Approved sub-activity or for an activity with an Approved sub-activity.
10. **Gantt:** "Gantt" toggle > the plan on a timeline > click a bar to open the drawer.
11. **Import:** "Import Schedule" > download the template > upload the filled file > check (errors per row) > preview > import, all or nothing.

## Business rules

### The plan

- A project has one plan, made of **activities**, each with zero or more **sub-activities**. There are only these two levels (DEC-045).
- An **activity** is a named group. It holds only its name and its place in the list. Its dates are the earliest start and latest finish of its sub-activities, its cost the sum of their estimated costs. These are computed when shown, not stored.
- A **sub-activity** holds the plan: name, planned start, planned finish, responsible organization, assigned person, estimated cost, locations and predecessors, and its approval status.
- Everything is read and changed only inside the active organization. A project, activity or sub-activity of another organization is a 404 (DEC-002, DEC-012).
- A project has at most **200 activities** and **2,000 sub-activities**. The whole plan is loaded in one request; search, paging, expand and collapse work in the browser.

### Codes and numbers

- Every activity and sub-activity gets an **activity code** when created: `ACT-001`, `ACT-002`… per project, at least three digits, from one counter for both levels. A code is never given again after a delete (as gate codes, DEC-015; DEC-045).
- The **outline number** ("1.", "1.3") is the position in the current order. It changes when items are reordered or deleted and is not stored.
- The drawer shows the code and the outline number; Figma's "WBS 01.03" is replaced by the outline number, because WBS IDs belong to Project Structure.

### Names and order

- Activity and sub-activity names: required, trimmed, at most 150 characters (assumption A1). Names do not have to be unique.
- A new activity goes last in the plan; a new sub-activity goes last in its activity.
- Activities can be reordered among activities, and sub-activities among the sub-activities of the same activity, with the drag handle and with "Move up" and "Move down" (assumption A2). A sub-activity cannot move to another activity.

### Working days and dates

- **Working days** are Monday to Saturday. Sunday is off. There are no holidays in this module (DEC-040).
- Planned start and planned finish are dates (no time). Both must be working days. The finish must be on or after the start ("Finish date must be on or after start date.").
- **Duration** is the number of working days from start to finish, both included. Figma's chip "14 Working Days" shows this number.
- Dates have no limit against the project's start and expected completion; dates outside them show a warning in the form and the drawer.
- The Gantt shades Sundays only.

### Responsible organization and assigned person

- The **responsible organization** is one project partner of this project (Figma: "Responsible Organization"). The **assigned person** is at most one assigned person of that project partner (Figma: "Assigned To"). Figma hides this section; it is in scope (product owner).
- Both must be active when chosen. If either is deactivated later in the Project module, the link stays and shows an "Inactive" badge.
- Changing the organization clears the person if the person is not of the new organization.

### Estimated cost

- Optional, in INR, more than 0, at most 9,999,999,999,999.99 (DECIMAL(15,2), as project value, DEC-006). Not in the Figma form; the review dialog shows it.
- An activity shows the sum of its sub-activities' costs.

### Approval

- A sub-activity's **approval status** is one of (DEC-042):
  - **Not planned** (shown "—"): it has no planned dates or no responsible organization yet. It cannot be approved.
  - **Pending**: dates and organization are set. It becomes Pending by itself when they are saved.
  - **Approved**, with who and when.
  - **Rejected**, with who, when and the reason.
- Only a Pending sub-activity can be approved or rejected, one at a time.
- **No self-approval:** the user who last changed the sub-activity's plan (created it, or last saved a change to its planned fields, locations or predecessors) cannot approve or reject it. The buttons are hidden for that user, and the API refuses with a clear message.
- **Planned fields** are: name, planned start, planned finish, responsible organization, assigned person, estimated cost, locations and predecessors. Saving a change to any of them on an Approved or Rejected sub-activity returns it to Pending (after a warning on Approved). Saving without a change changes nothing.
- The approve note ("Executive Authorization Note") is optional, at most 1,000 characters. The rejection reason is required, at most 1,000 characters (assumption A3).
- Every approve and reject is kept as an **approval history** row: decision, who, when, note or reason. The history is shown in the review dialog (assumption A4: below the summary, no Figma).
- An activity's status pill is computed: "Approved" when every sub-activity is Approved, otherwise the count of Pending, Rejected and Not planned (assumption A5; Figma shows "Not Started", which is execution status).

### Execution status and progress

- Planning stores no execution status and no progress. The form, table and Gantt show "Not Started" and 0% read-only, until Progress Management supplies them (DEC-044).

### Locations

- A sub-activity can be linked to one or more **structure items** of the project (Figma: "Location"). The link is an **activity location**.
- Any level can be linked. Ticking a floor means the whole floor: only the floor is stored, not its units. The sub-activity is never copied per location.
- Locations can be assigned only when the project structure is **published**. Before that, "Assign" shows why it is not available.
- At most 20 locations per sub-activity. A location is not needed for approval.
- Changing the locations is a change to a planned field (see Approval).
- A structure item linked to a sub-activity cannot be deleted in Project Structure: the delete is refused with "This item is linked to N sub-activities" (DEC-043). The Assign dialog shows the item's location as "Tower A → Floor 01".

### Dependencies (build stage 2)

- A **dependency** links a **predecessor** sub-activity to a **successor** sub-activity of the same project, with a **type** and a **lag** (DEC-041):
  - FS (finish to start), SS (start to start), FF (finish to finish), SF (start to finish).
  - Lag: whole working days (Monday to Saturday, like the dates), from -365 to 365; negative is a lead.
- Not to itself, at most one dependency per pair, no cycles. The server refuses a cycle and names it.
- At most 20 predecessors per sub-activity. Predecessors are part of the successor's planned fields.
- **The earliest date** a predecessor allows (contract C1): FS: the successor starts on or after the working day after the predecessor's finish, plus the lag; SS: starts on or after the predecessor's start, plus the lag; FF: finishes on or after the predecessor's finish, plus the lag; SF: finishes on or after the working day before the predecessor's start, plus the lag. A sub-activity without dates has no limit and sets none.
- **A sub-activity's own save may not break its predecessors (DEC-046):** saving dates or predecessors that break one of its predecessors is refused, with the message under the date to fix: "ACT-002 (FS) needs this to start on or after 15 Oct 2026".
- **A predecessor's save is never refused because of its successors (DEC-046):** when a predecessor moves so that a successor no longer fits, the save is accepted, the successor is **not moved**, and the successor is shown as a **conflict**: a red link and bar on the Gantt, and a warning in the list, the form and the drawer ("Conflict with ACT-002 (FS)"). The planner fixes it by saving the successor with new dates.
- Deleting a sub-activity deletes its dependencies on both sides.

### Gantt (build stage 2)

- Read-only. A bar per sub-activity from planned start to planned finish, and an activity bar spanning its sub-activities. Not planned sub-activities have no bar.
- Links are drawn per dependency type; conflicts in red. Clicking a bar opens the drawer.
- Days, with Sundays shaded. Scrolls in time (assumption A6: day scale only).

### Excel import (build stage 3)

- Our own `.xlsx` template, one row per sub-activity: activity name, sub-activity name, planned start, planned finish, responsible organization code (`PTR-001`), assigned person's email, location WBS IDs (comma separated), predecessors (row references with type and lag).
- Steps: upload (`.xlsx`, at most 25 MB as Figma) > check (every error with its row and column; nothing saved) > preview > import. Import is **all or nothing**: one transaction, refused if any row has an error or the plan would pass the limits.
- Imported activities and sub-activities are added after the existing ones. Each sub-activity is Pending if it has dates and an organization, otherwise Not planned. The importing user is its last editor.
- Milestones are not imported. Figma's steps 2 to 5 are not designed; they are designed in stage 2 of this module (figma.md).

### Delete

- A Not planned, Pending or Rejected sub-activity can be deleted after a confirmation. Its locations, dependencies and history are deleted with it (hard delete).
- An Approved sub-activity cannot be deleted. Edit it (back to Pending) first.
- An activity can be deleted only if none of its sub-activities is Approved. Its sub-activities are deleted with it.

### Roles and permissions

| Permission | Allows | Super Administrator | Administrator | Project Manager | Member |
| ---------- | ------ | :-: | :-: | :-: | :-: |
| `projects.view` (auth) | See the whole plan: list, Gantt, drawer, review dialog and history | yes | yes | yes | yes |
| `planning.manage` (new) | Add, rename, reorder, plan, assign locations, set predecessors, delete, import | yes | yes | yes | no |
| `planning.approve` (new) | Approve and reject Pending sub-activities that the user did not last change | yes | yes | yes | no |

- Buttons for actions the user may not do are hidden. The API checks every request again.
- The seeder of this module adds the two permissions and grants each to Super Administrator, Administrator and Project Manager: 2 permissions and 6 `role_permissions` rows.

## Data

Designed in stage 3, approved and migrated on 2026-12-07: [db.md](db.md).

- `project_plans`: one per project, the code counter and the write lock
- `activities`: the groups, in order
- `sub_activities`: the plan, with approval status and last editor
- `activity_locations`: a sub-activity at a structure item
- `activity_dependencies`: predecessor, successor, type and lag
- `sub_activity_approvals`: the approval history

- Data owner: this module. It only points at `projects`, `project_partners`, `assigned_people`, `project_structures`, `structure_items` and `users`. Their tables are not changed.
- Personal data: who created, changed, approved and rejected (user ids), and the free-text notes and reasons. Kept as long as the record exists.

## Interfaces

**Contract written in stage 4 and approved by the product owner on 2026-12-07** (C1 to C8, with the clarifications recorded in C1, C8 and DEC-046; C9 waits for approval with stage 5). Schemas, messages and helpers are in `shared/` and tested there: `schemas/planning.schema.js`, `messages/planning.messages.js`, `planningDates.js`, `constants/planning.constants.js`. Contract assumptions are at the end of this section.

- **Own router.** Every endpoint lives in `backend/src/modules/planning/` (routes, controller, service, repository, tests). Its router (`Router({ mergeParams: true })`) is mounted at **`/api/projects/:projectId/plan`** with one added line in `backend/src/routes/index.js`, above the `/projects` line, as Project Structure's (the `/projects` router runs `authenticate` for every path before it passes a request on).
- Every route uses `authenticate`, then `authorize(<permission>)`. The service first loads the project by `:projectId` **and** `req.auth.organizationId`; a project of another organization, or one that does not exist, is a 404 `NOT_FOUND` (DEC-002, DEC-012). An activity or sub-activity that is not in this project's plan is a 404 too. Missing permission is a 403 `FORBIDDEN`. Success and error bodies are those of `.claude/rules/backend.md` and `.claude/rules/validation.md`.
- Every write runs in one transaction under the plan lock, READ COMMITTED, retried after a deadlock ([db.md, "Locks and transactions"](db.md#locks-and-transactions)).
- 409 answers use the existing code `CONFLICT` with the module's message from `planningMessages` as `error.message`; no new error code. The frontend shows it in an `Alert` at the top of the dialog. 422 answers put the shared message under the field path shown, so the form shows it under that field.

### Endpoints

All paths start with `/api/projects/:projectId/plan`. Params: `planParamsSchema`; with an activity `activityParamsSchema`; with a sub-activity `subActivityParamsSchema`. Bodies are JSON.

**Build stage 1 (core):**

| Method and path | Permission | Body (shared schema) | Success | Errors besides 401, 403, 404 and 422 |
| --- | --- | --- | --- | --- |
| GET `/` | `projects.view` | none | 200 Plan. A project without a plan yet: a Plan with `activities: []` | |
| POST `/activities` | `planning.manage` | `createActivitiesSchema` (`activities`: 1 to 200 blocks of `name` and `subActivities`: `[{ name }]`; at most 2,000 sub-activities in all) | 201 `{ activities }`: the new Activities with their sub-activities, last in the plan, in the order sent, with new codes. The first activity also creates the plan row | 409 `tooManyActivities` (the project would pass 200), `tooManySubActivities` (would pass 2,000) |
| PUT `/activities/:activityId` | `planning.manage` | `renameActivitySchema` (`name`) | 200 Activity | |
| PATCH `/activities/:activityId/position` | `planning.manage` | `movePlanItemSchema` (`position`: the place among the activities after the move, 1 = first) | 200 `{ activityIds }`: every activity's id in the new order. The same place again is a 200 without change | 422 on `position`: `positionOutOfRange` |
| DELETE `/activities/:activityId` | `planning.manage` | none | 200 `{ removedSubActivities }`: how many sub-activities were deleted with it | 409 `activityHasApproved` |
| POST `/activities/:activityId/sub-activities` | `planning.manage` | `createSubActivitiesSchema` (`subActivities`: 1 to 2,000 of `{ name }`) | 201 `{ subActivities }`: the new SubActivities, Not planned, last in the activity, with new codes | 409 `tooManySubActivities` |
| GET `/sub-activities/:subActivityId` | `projects.view` | none | 200 SubActivity detail (with the approval history) | |
| PUT `/sub-activities/:subActivityId` | `planning.manage` | `updateSubActivitySchema` (`name`, `plannedStart`, `plannedFinish`, `responsiblePartnerId`, `assignedPersonId`, `estimatedCost`; from build stage 2 also `predecessors`) | 200 SubActivity. Pending when it has both dates and an organization, else Not planned. A change to a planned field of an Approved or Rejected one makes it Pending; the user becomes its last editor. **Saving without any change is a 200 without change** (status, last editor and `lastEditedAt` stay) | 422 on `responsiblePartnerId`: `notActive` (not a partner of this project, or inactive on it, when newly chosen); on `assignedPersonId`: `notActive` (not a member of that partner on this project, or inactive, when newly chosen). Build stage 2: see `predecessors` below |
| PUT `/sub-activities/:subActivityId/locations` | `planning.manage` | `subActivityLocationsSchema` (`structureItemIds`: the whole list, 0 to 20, in order) | 200 SubActivity. A change of the list is a change to a planned field (as above); the same list again changes nothing | 409 `structureNotPublished`. 422 on `structureItemIds.<n>`: `notInStructure` |
| PATCH `/sub-activities/:subActivityId/position` | `planning.manage` | `movePlanItemSchema` (`position` among the sub-activities of its activity) | 200 `{ activityId, subActivityIds }` in the new order | 422 on `position`: `positionOutOfRange` |
| DELETE `/sub-activities/:subActivityId` | `planning.manage` | none | 200 `null`. Its locations, dependencies (both sides) and history are deleted with it | 409 `approvedCannotBeDeleted` |
| POST `/sub-activities/:subActivityId/approve` | `planning.approve` | `approveSubActivitySchema` (`lastEditedAt` as seen, optional `note`) | 200 SubActivity detail, Approved, with the new history row | 409 `notPending`, `selfApproval` (the user is the last editor), `planChanged` (`lastEditedAt` is not the stored one) |
| POST `/sub-activities/:subActivityId/reject` | `planning.approve` | `rejectSubActivitySchema` (`lastEditedAt` as seen, `reason`) | 200 SubActivity detail, Rejected, with the new history row | 409 `notPending`, `selfApproval`, `planChanged` |

Checks are made in this order, so one request gets one answer: project (404), sub-activity (404), self-approval, Pending, `planChanged`.

**Build stage 2 (dependencies and Gantt):** no new endpoint. The Sub Activity form sends `predecessors` with PUT `/sub-activities/:subActivityId`: the whole list in order (0 to 20 of `{ predecessorId, type, lagDays }`, `type` FS by default, `lagDays` 0 by default). Left out, the predecessors do not change. A change of the list is a change to a planned field. Errors: 422 on `predecessors.<n>.predecessorId`: `self` (the sub-activity itself) or `notInPlan` (not a sub-activity of this project's plan); on `predecessors`: `cycle(codes)`, the loop named by codes, checked on the whole plan under the plan lock; on `plannedStart` / `plannedFinish`: `breaksPredecessor(code, typeLabel, date)` when the saved dates break one of its predecessors (DEC-046, C9), the date formatted with `formatPlanDate`, the first broken predecessor in list order per date. Saving a predecessor is never refused because of its successors. Conflicts are computed, not stored: the API and the browser use the shared `dependencyLimit` and `hasDependencyConflict`.

**Build stage 3 (Excel import), outline only:** `GET /import/template` (the `.xlsx` template), `POST /import/check` (multipart `file`, `.xlsx`, at most 25 MB: answers the errors per row and column, or a preview; saves nothing), `POST /import` (the same file again, checked again, imported all or nothing). All need `planning.manage`. The row rules, their messages and the answer shapes are written with build stage 3, after the product owner approves the Excel library.

**Project Structure's delete (DEC-043, a later PLAN ticket):** DELETE `/api/projects/:projectId/structure/items/:itemId` counts the sub-activities linked to the item or an item below it, under the structure lock, before deleting. If there are any: 409 `CONFLICT` with `planningMessages.structureItemLinked(count)`, for example "This item or an item below it is linked to 3 sub-activities. Remove it from their locations first". The RESTRICT key stays as the safety net.

### Objects

Empty optional values are `null`. Dates are `YYYY-MM-DD`; times are ISO date-times (UTC). Codes come from the shared `formatActivityCode`. Money is text with two decimals (`"1250000.50"`), as the project value, so it stays exact.

**Plan:** `projectId`, `projectCode`, `projectName`, `projectStartDate`, `projectExpectedCompletionDate` (for the "outside the project's dates" warning), `structurePublished` (true when locations can be assigned), `activities`: every Activity in plan order.

**Activity:** `id`, `code` (`ACT-001`), `name`, `subActivities`: its SubActivities in order. Outline numbers, dates, cost and the status pill are computed in the browser from this order and the sub-activities (`formatOutlineNumber`, `countWorkingDays`; README "Approval", A5).

**SubActivity:** `id`, `activityId`, `code`, `name`, `plannedStart`, `plannedFinish`, `responsibleOrganization` (`{ partnerId, code, name, status }` or null; `status` on this project, for the "Inactive" badge), `assignedPerson` (`{ id, fullName, status }` or null), `estimatedCost` (text or null), `approvalStatus` (`not_planned`, `pending`, `approved`, `rejected`), `lastEditedBy` (`{ id, name }`), `lastEditedAt`, `latestDecision` (`{ decision, note, decidedBy: { id, name }, decidedAt }` or null: the reason of a Rejected one is shown without another request), `locations` (`[{ structureItemId, wbsId, name, itemType, level, path }]` in the order saved; `path` the names from level 1 down to the item, shown "Tower A → Floor 01"), `predecessors` (`[{ predecessorId, type, lagDays }]` in order; `[]` until build stage 2).

**SubActivity detail:** the SubActivity plus `approvals`: every decision, newest first, as `latestDecision`.

### Where the form's lists come from

No new endpoint: the Sub Activity form and the Assign dialog read other modules' existing endpoints (all need `projects.view`, which every planning user has):

- Responsible organization: GET `/api/projects/:projectId/partners` (Partner rows; only `active` ones are offered). `responsiblePartnerId` is the row's `partnerId`.
- Assigned To: GET `/api/projects/:projectId/partners/:partnerId` (Partner detail, `members`; only `active` ones are offered). `assignedPersonId` is the Member's `id`.
- Locations: GET `/api/projects/:projectId/structure` (the published tree). `structureItemIds` are Item ids.

### Rules shared by the API and the forms

- **Working days:** `isWorkingDay` and `countWorkingDays` in `shared/`; the Joi date rule uses the same helper, so the API and the form refuse a Sunday with the same message.
- **Both dates or neither**, the finish not before the start: each message goes under the date to fix (`plannedStart.required`, `plannedFinish.required`, `plannedFinish.beforeStart`), from the same schema in the API and the form.
- **A person needs an organization:** `assignedPersonId.withoutOrganization`. Changing the organization in the form clears the person if it is not of the new one.
- **Self-approval:** the review dialog hides Approve and Reject when `lastEditedBy.id` is the logged-in user, and shows `selfApproval` as information instead. The API checks again.
- **Approved edit warning:** before saving a change to an Approved sub-activity, the form asks for confirmation (figma.md, "Change an approved sub-activity"). The API does not ask.
- **Unique keys as field errors:** `uq_activity_locations_sub_activity_id_structure_item_id` → `structureItemIds.<n>` (Joi refuses repeats first), `uq_activity_dependencies_successor_id_predecessor_id` → `predecessors.<n>.predecessorId` (Joi first). The code keys are never hit by input: codes come from the counter under the plan lock.

### Contract assumptions (approved 2026-12-07)

The product owner approved C1 to C8 on 2026-12-07, with two clarifications to C1 (DEC-046) and one to C8. C9 follows from the clarifications and waits for approval with stage 5.

- C1. **Dependency rules** (shared `dependencyLimit` and `hasDependencyConflict`, build stage 2), the successor may always be later: FS: successor start ≥ the working day after the predecessor's finish + lag; SS: successor start ≥ predecessor start + lag; FF: successor finish ≥ predecessor finish + lag; SF: successor finish ≥ the working day before the predecessor's start + lag. A sub-activity without dates has no conflict. Clarified by the product owner:
  1. The lag counts working days (Monday to Saturday), like the dates.
  2. A predecessor's save that puts a successor in conflict is accepted; the successor is not moved and is shown as a conflict (red on the Gantt, flagged in the list). Only a sub-activity's own save is refused when its own dates break its predecessors (DEC-046).
- C2. **Stale approvals are refused:** approve and reject send the `lastEditedAt` the approver saw; if the plan changed since, 409 `planChanged`. Without it, an approver could approve a plan someone changed after they opened it.
- C3. **Writes answer only what changed** (the new or changed objects, or the new order), not the whole plan, as Project Structure. After a 409 the browser loads the plan again.
- C4. **The Sub Activity form sends every planned field each time** (PUT); an empty field clears it. `predecessors` is the exception: left out means unchanged, so build stage 1 needs no predecessor field.
- C5. **The responsible organization is named by the partner's id**, as everywhere in the Project module's API; the service turns it into the project partner.
- C6. **The plan carries only the latest decision per sub-activity;** the whole history is loaded when the review dialog opens (GET `/sub-activities/:subActivityId`).
- C7. **An organization or person that became inactive stays** on a sub-activity that already has it (README); `notActive` is answered only when one is newly chosen.
- C8. **Import is outlined only;** its rules and messages are written with build stage 3. When build stage 3 starts, `exceljs` is proposed first as the Excel library (product owner, 2026-12-07); it is added only after approval.
- C9. **Which own saves are checked (DEC-046), to approve with stage 5.** Recommended:
  - The check runs on the Sub Activity form's save (and on each imported row, build stage 3) when that save **changes the planned dates or the predecessors**, and the result breaks one of its predecessors.
  - A save that changes neither (for example the name or the cost of a sub-activity already in conflict because its predecessor moved) is accepted, and the sub-activity stays flagged, so unrelated fixes are never blocked.
  - Locations, approve and reject never check dependencies. A conflicting Pending sub-activity can be approved; the review dialog shows the conflict.

## UI/design references

Figma file `j2uIqUaCMYu3hH2MWpWn0l`, section `2019:38220`. Page registry, shared parts and design questions: [figma.md](figma.md).

## Dependencies

- Auth (in `testing`): users, organizations, permissions, the permission check.
- Project (in `testing`): `projects`, `project_partners` (responsible organization), `assigned_people` (assigned person), partner codes.
- Project Structure (in `testing`): `project_structures` (published or not), `structure_items` and their WBS IDs. One additive code change to its delete (DEC-043).
- App layout (in `testing`): sidebar, header and shared UI parts.
- Progress Management (later): execution status and progress of sub-activities.

## Acceptance criteria

- [ ] A user with `planning.manage` can add activities with sub-activity names in one step, add sub-activities, rename, reorder and delete them within the rules above.
- [ ] Codes `ACT-001`… are unique per project and never reused; outline numbers follow the current order.
- [ ] Planned dates must be working days (Monday to Saturday) with the finish on or after the start; the duration counts working days.
- [ ] The responsible organization is a project partner of this project and the person one of its assigned people, both active when chosen.
- [ ] A sub-activity becomes Pending once it has dates and an organization; only Pending ones can be approved or rejected; a rejection needs a reason; every decision is kept in the history.
- [ ] Nobody can approve or reject a sub-activity whose plan they last changed.
- [ ] Changing a planned field of an Approved or Rejected sub-activity returns it to Pending; an Approved one cannot be deleted.
- [ ] Locations can be assigned only from a published structure, at any level, up to 20; a linked structure item cannot be deleted in Project Structure.
- [ ] Dependencies of the four types with a lag in working days are saved and cycles are refused. A sub-activity's own save that breaks its predecessors is refused; a predecessor's save is accepted and the successors it breaks are flagged as conflicts without moving any date.
- [ ] The Gantt shows bars, activity roll-ups, links and conflicts, read-only.
- [ ] An Excel file in our template is checked row by row and imported all or nothing.
- [ ] Users without a permission do not see its buttons and get 403 `FORBIDDEN`; another organization's data is a 404.
- [ ] Every validation message is the same in the API response, the form and on screen.

## Tests and verification

Listed in `docs/execution/planning/TEST-CASES.md`.

## Open questions and assumptions

Answers of the product owner, 2026-12-07 (stage 1):

1. Two levels; activities roll up from sub-activities.
2. Working days Monday to Saturday, no holidays yet.
3. Dependency types FS, SS, FF, SF with a lag of -365 to 365 working days; no cycles.
4. Broken dependencies are saved and flagged; nothing moves automatically. Clarified on 2026-12-07 (DEC-046): a sub-activity's own save that breaks its predecessors is refused.
5. `planning.manage` and `planning.approve` for Super Administrator, Administrator and Project Manager; **nobody approves their own sub-activity** (changed from the recommendation).
6. Editing an Approved sub-activity returns it to Pending.
7. A Rejected one is edited and resubmitted; every decision is kept.
8. Approval status here; execution status and progress in Progress Management.
9. Estimated cost: optional field in the Sub Activity form.
10. Read-only Gantt.
11. Excel import with our fixed template, all or nothing.
12. Locations: store the ticked items, any level, only from a published structure.
13. Responsible organization required (to be Pending), person optional, both active when chosen.
14. A linked structure item cannot be deleted; Project Structure's delete gets a clear 409.
15. Permanent `ACT-` codes plus outline numbers.
16. Delete unless Approved.
17. Dates on working days, no limit against the project's dates.
18. Not planned becomes Pending by itself; no bulk approval.
19. At most 200 activities, 2,000 sub-activities, 20 locations and 20 predecessors; the whole plan in one request.
20. Everyone with `projects.view` sees everything; "self" is the last editor of the plan.

Assumptions (reversible, to approve with stage 3):

- A1. Names at most 150 characters, not unique.
- A2. Reorder by drag handle and "Move up"/"Move down"; a sub-activity never moves to another activity.
- A3. Approve note optional and rejection reason required, each at most 1,000 characters.
- A4. The approval history is listed in the review dialog, below the summary (no Figma).
- A5. An activity's pill is computed from its sub-activities' approval statuses.
- A6. The Gantt has a day scale only.

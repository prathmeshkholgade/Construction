# Planning & Scheduling (activities, sub-activities, dependencies, Gantt)

Status: scope (stage 1) answered by the product owner on 2026-12-07 (20 questions in 5 rounds, all as recommended except question 5: no self-approval). The assumptions A1 to A6 at the end were approved with the database on 2026-12-07. Decisions that affect other modules: [DECISIONS.md](../../DECISIONS.md) DEC-039 to DEC-045. Terms: [GLOSSARY.md](../../../GLOSSARY.md). Screens: [figma.md](figma.md). Tables: [db.md](db.md) (stage 3).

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
  - Lag: whole working days, from -365 to 365; negative is a lead.
- Not to itself, at most one dependency per pair, no cycles. The server refuses a cycle and names it.
- At most 20 predecessors per sub-activity. Predecessors are part of the successor's planned fields.
- **Conflicts are flagged, not enforced:** dates are always what the user saved. A dependency whose dates do not hold is shown as a conflict (red link on the Gantt, a warning in the list, form and drawer). Nothing moves automatically.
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

Written in stage 4.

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
- [ ] Dependencies of the four types with a lag are saved, cycles are refused, and broken dependencies are flagged without moving any date.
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
4. Broken dependencies are saved and flagged; nothing moves automatically.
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

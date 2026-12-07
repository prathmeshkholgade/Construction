# Planning & Scheduling: Figma pages

Figma file `j2uIqUaCMYu3hH2MWpWn0l` (read-only), section `2019:38220` "Planning & Scheduling". Used by `/figma-to-module`. Status per frame: `todo`, `in-progress`, `matches-figma`, `needs-design-answer`, `accepted-difference`, or `out of scope`.

The section has **20 frames**, all read on 2026-12-07: 7 page frames of 1440 px (the brief said 8; the section holds 7), 9 dialogs of 568 px (all layers named "Add"; two are the same Assign Project Location frame), the Approve and Reject dialogs of 448 px, and 2 drawers of 320 px. No tablet or mobile frames. Business rules: [README.md](README.md).

**Hidden layers that matter:** "Section 3: Assignment" (Assigned To, Responsible Organization "Apex Infrastructure Ltd. (Primary Contractor)") in the Sub Activity form `2019:40877` and the review dialog `2019:41007`; the "ASSIGNED TO" table column in `2019:39008`, `2019:39369`, `2019:39733`; the predecessor chip "01.02.01 Foundation Footing Concrete Pour (SS)" `2019:40866`; "Field 4: Optional Technical Code / Division Tag" (`WBS-IN-BHO-082.01.__`) in five dialogs; "Status & Progress Summary Card" and "Quick Action in Drawer" in both drawers. The Assignment section and the predecessor chip **are built** (in scope); the others are not.

## Shared parts and our own

The app layout and general parts are in `testing` (from `feature/app-layout`, Project and Project Structure). They are reused, not rebuilt.

| Part | Where it comes from | Used on |
| ---- | ------------------- | ------- |
| App layout: sidebar, top bar | `components/layout/` | Every page |
| `Dialog`, `DialogFrame` | `components/ui` | Every dialog |
| `ConfirmDialog` | `components/ui` | Delete confirmations, the "edit an approved sub-activity" warning |
| `Badge` | `components/ui` | Approval status pills, "Sub-Activity", "Inactive", step label in Import |
| `CountPill` | `components/ui` | "ACTIVITIES 4", "3 Sub-Activities", "14 Working Days" |
| `SearchInput` | `components/ui` | Activities panel search, Assign Project Location search |
| `DataTableCard` | `components/ui` | Sub-activity table (Showing 1–7 of 24, Rows per page, Prev/Next) |
| `RowMenu` | `components/ui` | ⋮ on activities and sub-activities |
| `EmptyState` | `components/ui` | "No activities planned yet", "No Sub-Activity Yet", "Activity Detail", "No Assigned Locations" (if its layout fits; otherwise our own) |
| `Button`, `Alert`, `LoadFailed`, `Spinner` | `components/ui` | Everywhere |
| Form fields | `components/form` (`FormInput`, `FormSelect`, `FormTextarea`, `FormDate`, `FormMoney`) | Every form |

Our own components, in `components/planning/`:

| Component | What it is |
| --------- | ---------- |
| `PlanViewToggle` | The Gantt / List switch |
| `ActivitiesPanel` | Left panel: title and count, search, the activity tree with sub-activities, paging, "Create Activity" |
| `ActivityTreeRow` | One activity or sub-activity in the panel: caret, outline number, name, status pill, drag handle, ⋮ |
| `SubActivityTable` | Right panel table: name, location, planned start, planned finish, progress, status, actions (✓ ✕ ⋮ or ✎ 👁 ⋮) |
| `ActivityBlocks` | The blocks of Add Activity and Add Sub-Activity: numbered activity names with sub-activity rows, drag handles, remove buttons |
| `SubActivityForm` | Sub Activity dialog: dates, working-day chip, predecessors, assignment, estimated cost, read-only status and progress |
| `PredecessorPicker` | "+ Add Predecessor": sub-activity, type (FS/SS/FF/SF), lag; chips like "01.02.01 … (SS)" |
| `LocationPicker` | Assign Project Location: structure tree with checkboxes, search, Select All, Clear Selection, Expand All, selected chips |
| `SubActivityReview` | Review dialog: summary card, linked locations, approval history, Reject and Approve |
| `ActivityDrawer` | Right drawer: code, outline number, name, dates, assigned locations, "Assign" |
| `GanttChart` | Timeline (build stage 2): day header, Sunday shading, bars, activity roll-up bars, links, conflicts. Library or hand-built: decided before stage 2 of the build, with the product owner |
| `ImportWizard` | Import Project Schedule steps (build stage 3) |

## Pages with a Figma frame

Route of the page: `/projects/:projectId/planning` (`?view=gantt` or `list`).

| Page | Figma frame | Route | Shared parts | Status | Notes |
| ---- | ----------- | ----- | ------------ | ------ | ----- |
| Empty state | [2019:38448](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-38448) | page | Layout, `EmptyState`, `Button` | todo | "No activities planned yet". "Import Schedule" and "Create Activity" only with `planning.manage`. The Gantt/List toggle is shown but does nothing while empty |
| List, nothing selected | [2019:38550](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-38550) | page | `ActivitiesPanel`, `EmptyState` | todo | "ACTIVITIES 4" while 7 are listed: the pill shows the real number of activities (design question 3). Hidden layers (indented children, a Unit 101 location card) not built |
| List, activity without sub-activities | [2019:38809](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-38809) | page | `EmptyState`, `Button` | todo | "No Sub-Activity Yet", "This leaf location currently has no Sub Activities." becomes "This activity has no sub-activities yet." (design question 4). "+ Add Sub-Activity" and "+ Create Sub Activity" open the same dialog |
| List, sub-activities not planned | [2019:39008](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-39008) | page | `SubActivityTable`, `DataTableCard` | todo | Dates "-", progress 0%, status "—" (Not planned), "Assign" in Location. The hidden "ASSIGNED TO" column is **shown** (responsible organization, then person) |
| List, locations assigned | [2019:39369](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-39369) | page | As above | todo | "Tower A (Full Building)": the first location's path, "(Full Building)" becomes the item type in grey, and "+2" when there are more (design question 6) |
| List, pending and approved | [2019:39733](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-39733) | page | As above, `Badge` | todo | Pending: ✓ (approve) ✕ (reject) ⋮; Approved: ✎ 👁 ⋮. ✓ and ✕ only with `planning.approve` and not for the last editor. Rejected (no frame): red badge, ✎ 👁 ⋮. The frame scrolls the table sideways and hides the name column: the table must keep the name visible (design question 7) |
| Gantt | [2019:40104](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-40104) | page, `?view=gantt` | `ActivitiesPanel`, `GanttChart` | todo | Build stage 2. The frame shows "List" selected although it is the Gantt: the toggle shows Gantt selected. Shades Sundays only (DEC-040), not Saturday and Sunday. Orange "Drag" tags on bars are not built (read-only). Bar labels "(oct 10–oct 18)" become "(10 Oct – 18 Oct)". Panel pills "Not Started" and "-" become the approval pills (README A5) |
| Add Activity, one | [2019:40487](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-40487) | Dialog | `Dialog`, `ActivityBlocks` | todo | Subtitle "Create Bulk or Single activity in one time" becomes "Add one or more activities, with their sub-activities." |
| Add Activity, three | [2019:40583](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-40583) | Dialog | As above | todo | ⋮⋮ reorders blocks inside the dialog; 🗑 removes a block (not the first when it is the only one). "+ Add Sub-Activity to Activity N" adds the rows of the next frame inside the block |
| Add Sub-Activity | [2019:41089](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-41089) | Dialog | As above | todo | The activity name is read-only. Rows "Sub-activity 1.1, 1.2…" continue after the existing ones (1.4 if three exist). Subtitle becomes "Add one or more sub-activities to this activity." |
| Sub Activity form | [2019:40795](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-40795) | Dialog | `SubActivityForm`, `PredecessorPicker` | todo | Adds a **Name** field at the top (design question 8), the **Assignment** section (hidden in Figma) and **Estimated cost** (DEC-044). "14 Working Days" counts Monday–Saturday (DEC-040). Status "Not Started" and progress 0% read-only. Predecessors: build stage 2; until then the field is not shown. Dates shown as `DD Mon YYYY` like the rest of the app (design question 9) |
| Review (sub-activity) | [2019:40935](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-40935) | Dialog, from 👁 or the row name | `SubActivityReview` | todo | Pill shows the approval status, not "Not Started". "Duration 14 Days" becomes "14 Working Days". "Planned End" becomes "Planned Finish". "Created By" becomes "Last changed by" (the last editor). The "Active" chips on locations are not built (structure items have no status). Subtitle "Cross-module references & project baselines" becomes "Where this sub-activity takes place." Approval history below the locations (README A4). Reject and Approve only when Pending, with `planning.approve`, and not for the last editor |
| Approve | [2019:38221](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-38221) | Dialog | `Dialog`, `FormTextarea` | todo | Text becomes "Approve this sub-activity's plan?" (design question 10). "Executive Authorization Note" optional, 1,000 characters |
| Reject | [2019:38247](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-38247) | Dialog | `Dialog`, `FormTextarea` | todo | "Reject this sub-activity's plan?" "Rejection Reason *" required, 1,000 characters |
| Assign Project Location | [2019:41179](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-41179) (same as [2019:41538](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-41538)) | Dialog | `LocationPicker`, `SearchInput` | todo | Ticking an item stores only that item (README). A parent's checkbox shows "–" when some children are ticked. "Building Zone" and "Entire Floor Scope" chips become the item type and "Whole item"; "Staging", "Unselected" and "Available" are not shown; "2 of 5 levels selected" becomes "2 of 5 items selected"; "All 4 Units Included" is shown on a ticked parent (design question 11). The root row "Entire project" equals Select All (all level 1 items). "Shared activity mode: no duplicate tasks generated" becomes "One sub-activity, linked to every selected location." At most 20 |
| Drawer, no locations | [2019:41360](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-41360) | Drawer, from a Gantt bar or a panel row | `ActivityDrawer`, `EmptyState` | todo | "ACT-003 · WBS 01.03" becomes "ACT-003 · 1.3" (DEC-045). "Assign" only with `planning.manage` |
| Drawer, with locations | [2019:41438](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-41438) | Drawer | As above | todo | "ASSIGNED LOCATIONS (0)" shows the real count. "Active" chips not built. "Shared activity logic applied. Progress syncs across all 3 zones." becomes "One sub-activity covers all 3 locations." |
| Import, upload | [2019:38272](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-38272) | Dialog | `ImportWizard` | todo | Build stage 3. "STEP 1 OF 5" becomes "STEP 1 OF 3" (design question 12). "#PRJ-704 · Planning Phase" is the project code and execution stage. "Pre-formatted template with WBS," is cut off: "Our template, with one row per sub-activity." |
| Import, file chosen | [2019:38352](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-38352) | Dialog | As above | todo | "Ready to Map" becomes "Ready to check"; "14 Worksheets · 482 candidate activity rows" becomes the rows found in the template's sheet. The ↻ replaces the file, 🗑 removes it |

## Screens without a Figma frame

No Figma, build our own from the tokens, type and components of the frames above.

| Screen | Route or place | Based on | Content |
| ------ | -------------- | -------- | ------- |
| Activity ⋮ menu | Activities panel | `RowMenu` | Rename, Add Sub-Activity, Move up, Move down, Delete (Delete hidden when a sub-activity is Approved) |
| Sub-activity ⋮ menu | Panel and table | `RowMenu` | Edit, Assign location, Review, Move up, Move down, Delete (Delete hidden when Approved) |
| Rename activity | Dialog | Add Sub-Activity's name field | One "Activity name" field, "Save Changes" |
| Delete activity / sub-activity | Dialog | `ConfirmDialog` (danger) | "Delete 'Project Planning'?" and "Its 3 sub-activities are deleted too." |
| Change an approved sub-activity | Dialog before saving | `ConfirmDialog` | "This sub-activity is approved. Saving the change sends it back for approval." |
| Self-approval | Review dialog | `Alert` (info) | "You last changed this plan, so another approver must review it." instead of the buttons |
| Locations unavailable | "Assign" | Tooltip and `Alert` | "Publish the project structure to assign locations." |
| Import, check results | Import step 2 | `ImportWizard`, `DataTableCard` | Errors: row, column, message; or a preview: number of activities and sub-activities, first rows. "Import" only without errors |
| Import, done | Import step 3 | `ImportWizard` | "N activities and M sub-activities imported." |
| Gantt, dependency conflict | Gantt, drawer, table | `Badge` (danger) | Red link; "Conflict with ACT-002 (FS)" in the drawer and form |

## States without a Figma frame

| State | Where | What it shows |
| ----- | ----- | ------------- |
| Loading | Page | `Spinner` while the plan loads |
| Load failed | Page | `LoadFailed` with "Try again" |
| Project not found or of another organization | Page | The app's not-found page (API 404) |
| No search results | Activities panel | "No activities match '<text>'." and "Clear search" |
| Read-only user | Everywhere | No "Create Activity", "Import Schedule", ⋮ menus, ✓ ✕ ✎, drag handles or "Assign"; 👁 stays |
| Rejected sub-activity | Table, panel, review | Red "Rejected" badge; the reason at the top of the review dialog |
| Inactive organization or person | Table, review, form | Name with an "Inactive" badge |
| Dates outside the project | Form, drawer | Warning "Outside the project's dates (01 Oct 2026 – 31 Mar 2027)." |
| Limits reached | Add dialogs, Import | 200 activities / 2,000 sub-activities: the add buttons disabled with the reason; the API message in an `Alert` |
| Form errors | Every dialog form | The shared message under the field; other API errors in an `Alert` at the top |
| Save in progress | Every dialog | Submit disabled, with `Spinner` |
| Narrow screens (375 px and up) | Page | The activities panel above the table; the table scrolls sideways with the name column fixed; the Gantt scrolls sideways with the panel collapsed |

## Design questions

Each has a recommended answer, applied in the tables above unless the product owner says otherwise.

1. **Seven page frames, not eight.** The section holds 7 page frames, 9 dialogs, 2 confirmations and 2 drawers. Recommended: register these 20; tell me if a frame lives elsewhere.
2. **The Assignment section (Responsible Organization, Assigned To) and the "ASSIGNED TO" column are hidden in Figma.** Recommended: show them (stage 1 scope), styled like the form's other fields and columns.
3. **"ACTIVITIES 4" next to 7 activities; "Showing 1–7 of 24" under 3 rows.** Recommended: always the real counts.
4. **"This leaf location currently has no Sub Activities."** Recommended: "This activity has no sub-activities yet. You can create one directly."
5. **The panel's ↕ and filter icons have no defined action.** Recommended: ↕ is "Expand all / Collapse all"; filter opens a menu by approval status (All, Not planned, Pending, Approved, Rejected).
6. **Location cell "Tower A (Full Building)".** Recommended: the first location as "Tower A" plus its item type in grey, and "+N" for more locations, with all of them in a tooltip.
7. **The table scrolls sideways and hides the name column in 2019:39733.** Recommended: the name column stays fixed on the left.
8. **The Sub Activity form has no name field, and its title is the fixed word "Sub Activity".** Recommended: title = the sub-activity's name, and a Name field at the top so it can be renamed.
9. **Date format: the form shows "10/15/2026", the table "01 Oct 2026".** Recommended: the shared date field of the project module, with `DD Mon YYYY` shown everywhere.
10. **Approve dialog copy is ungrammatical ("Once this will approve this activity will linked to the project location").** Recommended: "Approve this sub-activity's plan? Its dates, organization and locations become the approved plan."
11. **Assign Project Location chips ("Building Zone", "Staging", "Unselected", "Available").** Recommended: show the item type and "Whole item" only; drop the others, because no field holds them.
12. **Import says "STEP 1 OF 5", with only step 1 designed.** Recommended: three steps: Upload, Check (errors or preview), Done. Their screens follow the upload dialog's style.
13. **Gantt shading of Saturday and Sunday.** Recommended: shade Sundays only, as the working week is Monday to Saturday (DEC-040).
14. **Gantt "Drag" tags and the orange curved links.** Recommended: no "Drag" tags (read-only); links drawn as right-angle lines per dependency type, grey, and red for a conflict.

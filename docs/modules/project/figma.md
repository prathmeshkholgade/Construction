# Project: Figma pages

Figma file `j2uIqUaCMYu3hH2MWpWn0l` (read-only), section `2019:34386`. Used by `/figma-to-module`. Status: `todo` | `in-progress` | `matches-figma` | `needs-design-answer`.

Every page frame is a 1440 px desktop frame; the milestone dialog is 460 px wide. There are no tablet or mobile frames. Business rules: [README.md](README.md).

## Pages with a Figma frame

| Page | Figma frame | Route | Status | Notes |
| ---- | ----------- | ----- | ------ | ----- |
| Project detail, empty | [2019:34387](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-34387) | `/projects/:projectId` | matches-figma | Same page as the row below, with no partners and no milestones: both empty states with their add buttons. Execution stage "Planning" |
| Project detail, filled | [2019:34598](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-34598) | `/projects/:projectId` | matches-figma | Header (name, code, status badge, "<type> construction project", "Edit Project"), Project Information (8 tiles and description), Organizations table, Milestone table with footer count. Sidebar entry "Project" is the selected one |
| Add Organization | [2019:35280](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-35280) | `/projects/:projectId/organizations/new` | matches-figma | Part 01 Organization Information, Part 02 Primary Contact Details, "Back" and "Add Organization". Frame is named "Project detail" in Figma. "Save as draft" is a hidden layer: not built |
| Organization Detail | [2019:35008](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-35008) | `/projects/:projectId/organizations/:partnerId` | matches-figma | Header (name, status, "<type> · <partner role>", "Edit Organization", "Deactivate"), Organization Information (two columns), Project Members table. The "Add Member" button is fully transparent in Figma: built visible, see the dialog below. Frame is named "Project detail" in Figma |
| Add Milestone | [2019:35491](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-35491) | Dialog over project detail | in-progress | Name, description, planned date ("Planned Start"), status, actual date, "Critical Path Gate", Cancel, "Add Milestone". The WBS code field is a hidden layer: not built. Frame is named "Add" in Figma |

## Screens without a Figma frame

No Figma, build our own: made in code from the tokens, type and components of the frames above.

| Screen | Route or place | Based on | Content |
| ------ | -------------- | -------- | ------- |
| Edit Project | `/projects/:projectId/edit` | Add Organization (page, two numbered cards, bottom bar) | Part 01 Project Information: name, type, location, value, start date, expected completion, description with counter. Part 02 Client and Progress: Project Owner (client), Project Manager, Execution Stage, Status. Code shown read-only in the title. "Back" and "Save Changes" |
| Choose an organization | Dialog over project detail, from "+ Add Organization" (both the header button and the empty state) | Add Milestone dialog | Search box, list of the organization's partners not on this project (initials, name, partner type, `PTR-001`), Organization Role, Project Role of the primary contact (optional), Cancel and "Add Organization". A line "Not in the list? Add a new organization" goes to the Add Organization page |
| Edit Organization | `/projects/:projectId/organizations/:partnerId/edit` | Add Organization | The same form, filled in. Part 02 also lets the user choose another of the partner's contacts as primary: the people assigned on this project (and the current primary), whose phones the page has. Title "Edit Organization", button "Save Changes". Built (PROJ-015) |
| Add Member | Dialog over Organization Detail | Add Milestone dialog | Choice "Existing contact" (select of the partner's contacts not assigned here) or "New contact" (full name, email, direct phone, designation), then Project Role (required). Cancel and "Add Member" |
| Edit Member | Dialog over Organization Detail | Add Member | Contact details (they change on every project of the partner) and Project Role. Cancel and "Save Changes" |
| Edit Milestone | Dialog over project detail | Add Milestone | Same fields, filled in. Title "Edit Milestone", gate code shown under the title, button "Save Changes" |
| Delete milestone | Confirmation dialog | `ConfirmDialog` (auth) | "Delete <name> (GATE-01)?", Cancel and Delete |
| Deactivate or activate an organization on this project | Confirmation dialog | `ConfirmDialog` | Says it applies to this project only. Cancel and Deactivate (or Activate) |
| Deactivate or activate a member | Confirmation dialog | `ConfirmDialog` | Cancel and Deactivate (or Activate) |
| Row menus ("⋮") | Organizations, Milestone and Project Members tables | Our own small menu | Organizations: View Details, Deactivate or Activate. Milestone: Edit, Delete. Project Members: Edit, Deactivate or Activate. Hidden entries are left out; with none left, the "⋮" is hidden |

## States without a Figma frame

No Figma, build our own.

| State | Where |
| ----- | ----- |
| Loading placeholder | Project detail, Organization Detail, Edit Project, Edit Organization, the choose dialog |
| Could not load, with "Try again" (`LoadFailed`) | The same pages and the choose dialog |
| "Project not found" or "No access", with "Back to projects" | Every page of this module, as on the dashboard |
| "Organization not found", with "Back to project" | Organization Detail, Edit Organization |
| Field error under the field; form error above the form; submit button disabled with a spinner | Every form and dialog |
| "Inactive" badge and greyed row | Organizations table, Project Members table, Organization Detail header |
| "Activate" in place of "Deactivate" | Organization Detail header, row menus |
| No partner left to choose, with "Add a new organization" | Choose an organization |
| Name already used: the shared message under Organization Name, with a link "Choose the existing organization" that opens the choose dialog with that partner selected (or says it is already on this project) | Add Organization, Edit Organization |
| No contact left to choose: only "New contact" is offered | Add Member |
| "—" for an empty value | Project Owner, Project Manager, description, phone, designation, project role, actual date |
| "No access" pill in "Platform Access" | Project Members table (DEC-014) |
| Planned date countdown: "in N days", "today", "N days ago" | Milestone table |
| Buttons and menu entries hidden without permission | "Edit Project" (`projects.edit`); add, edit, deactivate and activate of partners and members (`partners.manage`); add, edit and delete of milestones (`milestones.manage`) |

## Shared components seen on these pages

- **Project layout (not built here):** the sidebar and top bar of the auth dashboard (`frontend/src/pages/auth/Dashboard/Sidebar.jsx`, `DashboardHeader.jsx`) are moved into `components/layout/` once, by the separate shared change `feature/app-layout`, which is merged into `testing` because project-structure needs them too (product owner, 2026-12-05). This module takes them with `git merge origin/testing` and does not move or copy them. The "Project" sidebar entry must link to the project detail; if `feature/app-layout` does not do that, this module adds only the link.
- Page title with a back arrow (Add Organization, Organization Detail)
- Section card with an icon, title, subtitle and right-hand buttons; numbered form card ("PART 01")
- Info tile (label and value) and key-value row
- Data table card: tinted header row, rows, "⋮" button, footer line
- Badges: status with a dot (project, partner, member, milestone), type tag (partner type), code tag (`PRJ-001`), count pill ("4 members")
- Initials avatar (square for a partner, round for a person)
- Empty state: icon tile, title, text, outline button
- Dialog with header, close button, body and footer buttons (Add Milestone); `ConfirmDialog` from auth
- Form fields from `components/form/`: input with icon, select, date, phone, text area, money, checkbox. A search input is new

## Differences from Figma (agreed in stage 1)

- Partner codes read `ID #PTR-001`, not `ID #GC-8841`.
- "Platform Access" shows "No access" instead of "Member". The "USR-001" line under a person's name is hidden.
- The phase after the gate code ("· SUBSTRUCTURE") is hidden: only `GATE-01` is shown.
- Hidden: "FIELD SYNC VALIDATED", "VERIFIED CONTRACTS", "Schedule Baseline: v2.4 (Approved)", and the "⋯" buttons next to "Edit Project" and "Edit Organization".
- The status badge next to the project code shows the project status label; In Progress reads "Active" (auth).
- The Add Organization form has one more field: the primary contact's Project Role, optional.
- Phone fields use auth's country and number field instead of one text box.
- The header project switcher, search, help, notifications and user menu work as on the dashboard (auth); this module adds nothing to them.
- Add Organization (PROJ-013): the extra row Project Role (optional) under Designation. Empty selects show their placeholder in grey (`FormSelect`), Figma in the text color: kept (product owner, 2026-12-07).
- Organization Detail (PROJ-014): the "Email" under Primary Contact is the primary contact's email (Figma's sample repeats the company email). The Project Members header and cells use the shared `DataTableCard` paddings (16 px, Figma 24 px). The "Actions" column and the "Add Member" button (transparent in Figma, built visible) came with PROJ-016.
- Add Milestone (PROJ-017): the Actual Date shows only while the status is Completed (PROJ-017 acceptance criteria), Figma shows it always. Open, waiting for an answer: the date fields use the shared `FormDate`, with the calendar icon on the left and the browser's empty "dd-mm-yyyy", where Figma has the icon on the right and "DD MMM YYYY" (design answer 4); the Critical Path Gate box is 16 px and centred on its two lines (`FormCheckbox`), Figma 13 px at the top. The description box can be resized (`FormTextarea`).

## Design questions

Each has a recommended answer. To be approved with this stage.

1. **Routes:** project detail at `/projects/:projectId`; partner pages under `/projects/:projectId/organizations/:partnerId`, using the partner's id (a partner is on a project at most once). Milestones and members use dialogs, so they have no route.
2. **Choose an organization:** a dialog, not a page, because it has few fields. The Figma Add Organization page stays the "new organization" path.
3. **Primary contact's Project Role** (no Figma): a new full-width row under Direct Phone Number and Designation in Part 02, marked "Optional".
4. **Add Milestone starts empty:** the planned date shows "DD MMM YYYY" like the actual date, and Figma's sample description becomes the placeholder text (grey). Status starts at Upcoming, Critical Path Gate unticked.
5. **Countdown style:** Figma styles row 1 ("in ~58 days", blue) differently from rows 2 to 4 (bold). Use row 1's style for every row, without the "~". A planned date in the past reads "N days ago" in the danger color, unless the milestone is Completed, which shows no countdown.
6. **Milestone icon:** Figma shows the same diamond on every row and never an unticked gate. Show the diamond only on critical path gates; other rows keep the empty space so names line up.
7. **Status colors without a frame:** milestone In Progress uses the project In Progress colors, Completed the success colors, Delayed the danger colors. Inactive (partner, member) uses grey (`hint` on `panel`).
8. **Organization Detail values:** the subtitle is "<partner type> · <partner role>". "Address" is the registered address (if any), then "City, Country". "Primary contact" is "<name> (<project role on this project>)", without the brackets when there is no project role. "Assigned Personnel" is "<N> Allocated Members", counting active people.
9. **Organizations table values:** the line under the name is "<partner role> · ID #PTR-001". "Allocated headcount" counts active assigned people. "Contact person" and "Official email" are the primary contact's.
10. **No pagination:** both tables show every row, and the footer reads "Showing N of N milestone checkpoints". A project is not expected to have more than about 100 partners or milestones; pagination can be added later.
11. **Small screens:** the layout follows the dashboard. The 4-column info tiles become 2 columns below 1024 px and 1 below 640 px. Tables keep their columns and scroll sideways inside their card below 1024 px, so the page itself never scrolls sideways. The two-column forms and Organization Information become one column below 768 px. Dialogs take the full width, minus 16 px, below 500 px.
12. **Clicking a partner row** (anywhere but "⋮") opens Organization Detail, as "View Details" does.

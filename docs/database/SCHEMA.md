# Database Schema (global view)

Maintained by `/db-design`. Table details live in each `docs/modules/<module>/db.md`. Rules: `.claude/rules/database.md`.

| Section | Status |
| ------- | ------ |
| [Whole project](#whole-project-planned) | **Planned.** No tables yet, except those of auth and the project module. Assumptions, to confirm when each module is designed |
| [Auth and onboarding tables](#auth-and-onboarding-tables) | **Approved and migrated** (2026-12-04) |
| [Project module tables](#project-module-tables) | **Approved and migrated** (2026-12-05) on `feature/project` |
| [Project structure tables](#project-structure-tables) | **Approved and migrated** (2026-12-05) |

## Whole project (planned)

Only the auth, onboarding and project module tables are designed. **Every other entity is an assumption** based on the module names in [PROJECT.md](../PROJECT.md). Its name, links and cardinality may change when its module is designed.

How to read the diagram:

- It shows the main entities of each module. The other auth tables (sessions, codes, permissions) are in the next section.
- Planned entities reach their organization through `projects`, unless they link to `organizations` directly.
- For planned entities, links to `users` are in the table below it, to keep the diagram readable.

```mermaid
erDiagram
  users ||--o{ organization_members : "belongs through"
  organizations ||--o{ organization_members : has
  roles ||--o{ organization_members : "is held in"
  users ||--o{ organizations : owns
  organizations |o--o{ roles : "defines custom"
  organizations ||--o{ projects : runs
  users ||--o{ projects : creates

  organizations ||--o{ organization_invitations : sends
  organizations ||--o| organization_settings : configures
  organizations ||--o{ audit_logs : records

  organizations ||--o{ partners : keeps
  partners ||--|{ partner_contacts : employs
  projects ||--o{ project_partners : "works with"
  partners ||--o{ project_partners : "works on"
  project_partners ||--o{ assigned_people : staffs
  partner_contacts ||--o{ assigned_people : "is assigned as"
  projects ||--o{ milestones : "is gated by"
  projects ||--o| project_structures : "is broken down by"
  project_structures ||--o{ structure_items : contains
  structure_items |o--o{ structure_items : contains
  projects ||--o{ schedule_activities : plans
  schedule_activities |o--o{ schedule_activities : contains

  projects ||--o{ drawings : has
  drawings ||--o{ drawing_revisions : has
  projects ||--o{ documents : has
  documents ||--o{ document_versions : has

  projects ||--o{ tasks : has
  schedule_activities |o--o{ tasks : "is split into"
  schedule_activities ||--o{ progress_entries : "is measured by"
  projects ||--o{ inspections : has
  structure_items |o--o{ inspections : "is checked by"
  projects ||--o{ non_conformances : has
  inspections |o--o{ non_conformances : raises
  projects ||--o{ daily_site_reports : has
  projects ||--o{ safety_incidents : has

  projects ||--o{ camps : has
  camps ||--o{ camp_rooms : has
  camp_rooms ||--o{ camp_allocations : has
  camps ||--o{ meal_services : serves

  organizations ||--o{ suppliers : "buys from"
  suppliers ||--o{ purchase_orders : receives
  projects ||--o{ purchase_orders : places
  purchase_orders ||--o{ purchase_order_items : has
  organizations ||--o{ materials : lists
  materials ||--o{ purchase_order_items : "is ordered in"
  organizations ||--o{ warehouses : has
  warehouses ||--o{ stock_movements : records
  materials ||--o{ stock_movements : "is moved in"
  projects |o--o{ stock_movements : uses
  projects ||--o{ cost_entries : has
  purchase_orders |o--o{ cost_entries : causes

  projects ||--o{ conversations : has
  conversations ||--o{ messages : has
  projects ||--o{ rfis : has
  drawings |o--o{ rfis : "is questioned in"
  rfis ||--o{ rfi_responses : has
  projects ||--o{ handover_items : has
```

### Entities and links per module

"Migrated" entities are described in [auth/db.md](../modules/auth/db.md) and [project/db.md](../modules/project/db.md). "Assumption" means: confirm it when that module is designed.

| Module | Main entities | Links to organization or project | Links to users | Status |
| ------ | ------------- | -------------------------------- | -------------- | ------ |
| Auth | See the [table index](#table-index) | | | Migrated |
| Dashboard | None of its own: it reads other modules | | | Assumption |
| Project | `projects` | Organization | Created by | Migrated, created by auth; project module added client, project manager, execution stage and the gate counter |
| Project | `partners`, `partner_contacts` | Organization | Created by (partner) | Migrated. Partners are firms without logins, separate from organizations (DEC-014) |
| Project | `project_partners`, `assigned_people` | Project (same organization, forced by composite keys) | None: contacts have no login | Migrated |
| Project | `milestones` | Project | None | Migrated (DEC-015) |
| Project Structure | `project_structures`, `structure_items`, `structure_item_specifications` | Project | Published by | Migrated, see [below](#project-structure-tables) |
| Planning & Scheduling | `schedule_activities` | Project | Responsible person | Assumption |
| Drawings & Plans | `drawings`, `drawing_revisions` | Project | Uploaded by, approved by | Assumption |
| Documents | `documents`, `document_versions` | Project | Uploaded by | Assumption |
| Task Management | `tasks` | Project | Assigned to, created by | Assumption |
| Progress Management | `progress_entries` | Project, through `schedule_activities` | Recorded by | Assumption |
| Inspection & Quality | `inspections` | Project | Inspector | Assumption |
| Violation & NCR | `non_conformances` | Project | Raised by, assigned to | Assumption. Violations and NCRs may need separate tables |
| Daily Site Reports | `daily_site_reports` | Project | Written by | Assumption |
| Safety Management | `safety_incidents` | Project | Reported by | Assumption |
| Camp Management | `camps`, `camp_rooms`, `camp_allocations` | Project | Not known: residents may be workers without a login | Assumption |
| Catering Management | `meal_services` | Project, through `camps` | None | Assumption |
| Procurement | `suppliers` | Organization | None | Assumption |
| Procurement | `purchase_orders`, `purchase_order_items` | Project | Requested by, approved by | Assumption |
| Warehouse | `warehouses` | Organization | Manager | Assumption. May belong to a project instead |
| Inventory | `materials`, `stock_movements` | Organization; a movement may also have a project | Recorded by | Assumption |
| Cost Management | `cost_entries` | Project | Recorded by | Assumption |
| Communication | `conversations`, `messages` | Project | Participants, sender | Assumption |
| RFI | `rfis`, `rfi_responses` | Project | Raised by, answered by | Assumption |
| Handover & Closure | `handover_items` | Project | Accepted by | Assumption |
| Organizations & Users | `organizations`, `organization_members` | Organization | Owner, member | Migrated, created by auth |
| Organizations & Users | `organization_invitations` | Organization | Invited by | Assumption |
| Roles & Permissions | `roles`, `permissions`, `role_permissions` | Organization, for custom roles only | None | Migrated, created by auth |
| Audit Trail | `audit_logs` | Organization, and a project where there is one | Who did it | Assumption |
| Settings | `organization_settings` | Organization | None | Assumption. May become columns of `organizations` |

## Auth and onboarding tables

Columns, indexes and delete behaviour: [docs/modules/auth/db.md](../modules/auth/db.md).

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
```

## Project module tables

Columns, indexes, composite keys and delete behaviour: [docs/modules/project/db.md](../modules/project/db.md). Every key is RESTRICT on delete and update; only milestones can be deleted.

```mermaid
erDiagram
  organizations ||--o{ projects : runs
  users ||--o{ projects : creates
  organizations ||--o{ partners : keeps
  users ||--o{ partners : creates
  partners ||--|{ partner_contacts : employs
  partners |o--|| partner_contacts : "has primary"
  projects ||--o{ project_partners : "works with"
  partners ||--o{ project_partners : "works on"
  project_partners ||--o{ assigned_people : staffs
  partner_contacts ||--o{ assigned_people : "is assigned as"
  projects ||--o{ milestones : "is gated by"
```

Composite keys that keep data inside one organization and one partner:

- `project_partners` (`project_id`, `organization_id`) → `projects` (`id`, `organization_id`), and (`partner_id`, `organization_id`) → `partners` (`id`, `organization_id`)
- `assigned_people` (`project_partner_id`, `partner_id`) → `project_partners` (`id`, `partner_id`), and (`partner_contact_id`, `partner_id`) → `partner_contacts` (`id`, `partner_id`)
- `partners` (`primary_contact_id`, `id`) → `partner_contacts` (`id`, `partner_id`)

## Table index


| Table | Module | Purpose |
| ----- | ------ | ------- |
| `users` | auth | A person with a login, and their profile |
| `sessions` | auth | One login on one browser, with its fixed end and active organization |
| `refresh_tokens` | auth | Every refresh token of a session, as a hash |
| `email_verification_codes` | auth | Emailed six-digit codes, as a hash |
| `password_resets` | auth | Emailed reset links, as a hash |
| `organizations` | auth | A business that runs projects, and its owner |
| `organization_members` | auth | A user's membership in an organization, with one role |
| `roles` | auth | Built-in roles, and custom roles later |
| `permissions` | auth | Names of the rights that routes check |
| `role_permissions` | auth | Which role has which permission |
| `projects` | project (created by auth) | A construction project of an organization: who created it, its client, project manager, execution stage and gate counter |
| `partners` | project | A firm an organization works with, with its primary contact |
| `partner_contacts` | project | A person at a partner, without a login |
| `project_partners` | project | A partner on one project, with its partner role and status |
| `assigned_people` | project | A partner contact on one project, with a project role and status |
| `milestones` | project | A gate of a project, with planned and actual dates |
| `project_structures` | project-structure | One per project: draft or published, who published, and the counter for level 1 items |
| `structure_items` | project-structure | The project's breakdown as a tree of up to three levels |
| `structure_item_specifications` | project-structure | Free name and value pairs of one structure item |

## Project structure tables

Columns, indexes and delete behaviour: [docs/modules/project-structure/db.md](../modules/project-structure/db.md). Only `projects.id` is referenced; `projects` belongs to the project module.

```mermaid
erDiagram
  projects ||--o| project_structures : "is broken down by"
  users |o--o{ project_structures : publishes
  project_structures ||--o{ structure_items : contains
  structure_items |o--o{ structure_items : "is parent of"
  structure_items ||--o{ structure_item_specifications : "is described by"
```

- Later modules that link to structure items (tasks, progress, inspections, drawings) use `ON DELETE RESTRICT`, so deleting a linked item is refused (DEC-034).

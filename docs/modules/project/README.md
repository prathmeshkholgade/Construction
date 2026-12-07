# Project (project detail, partners and milestones)

Status: scope (stage 1) approved by the product owner on 2026-12-05, including its assumptions. Decisions that affect other modules: [DECISIONS.md](../../DECISIONS.md) DEC-014 to DEC-016. Terms: [GLOSSARY.md](../../../GLOSSARY.md). Screens: [figma.md](figma.md). Tables: [db.md](db.md) (stage 3).

## Purpose and users

Shows one project and lets the organization keep it up to date. It covers the project's own details, the partners (contractors, consultants and other firms) that work on it with their people, and its milestones.

Users: anyone in the organization with `projects.view` reads everything. Super Administrators, Administrators and Project Managers also change it.

## Scope

### In scope

- Project detail page: project information, partners table, milestones table, each with an empty state
- Edit Project (no Figma)
- Partners: choose an existing partner or add a new one for this project, partner detail, edit partner, deactivate and activate a partner on this project
- Partner contacts: the primary contact from the Add Organization form, adding people to a partner on this project with a project role (the "Add Member" dialog, no Figma), editing them, deactivating and activating them
- Milestones: add, edit, delete
- The new permissions `partners.manage` and `milestones.manage`
- Taking over the `projects` table from auth: new columns through new migrations only

### Out of scope

- Logins for partner contacts and inviting them. "Platform access" shows "No access" until then (DEC-014)
- "Save as draft" (hidden in Figma)
- Deleting or archiving projects, partners, project partners or contacts (DEC-008)
- Schedule baselines ("Schedule Baseline v2.4"), the WBS code field (hidden in Figma) and critical path calculation: Planning & Scheduling
- Delay notifications for critical path gates: there is no notification system yet
- Project progress: Progress Management
- The milestone phase label ("· SUBSTRUCTURE"): no field holds it, so it is not shown
- The "FIELD SYNC VALIDATED" and "VERIFIED CONTRACTS" badges, and the "⋯" buttons next to "Edit Project" and "Edit Organization": no data or actions behind them
- The project switcher, search, help, notifications and user menu in the header, and the sidebar: app shell, not this module

## User workflows

1. **View a project:** select a project > project detail. Without partners or milestones, each section shows its empty state with an add button.
2. **Edit a project:** "Edit Project" > edit form > save > project detail.
3. **Add a partner to the project:** "+ Add Organization" > either choose an existing partner of the organization, or fill in the Add Organization form (partner details and primary contact) > the partner is on the project, and its primary contact is assigned to it.
4. **Partner detail:** a row's "⋮" or name > Organization Detail: partner information, primary contact, and the people assigned to this project.
5. **Edit a partner:** "Edit Organization" > the same form, filled in > save. The change shows on every project of that partner.
6. **Deactivate or activate a partner on this project:** "Deactivate" > confirm > the partner shows "Inactive" here. The same button then reads "Activate".
7. **Add a person to a partner on this project:** "Add Member" > choose one of the partner's contacts or enter a new one > project role > save.
8. **Deactivate or activate an assigned person:** row "⋮" > Deactivate or Activate > confirm.
9. **Add, edit or delete a milestone:** "+ Add Milestone" or the row's "⋮" > the milestone dialog > save. Delete asks for confirmation.

## Business rules

### Project

- Everything is read and changed only inside the active organization. A project, partner, contact or milestone of another organization is a 404 (DEC-002, DEC-012).
- **Edit Project** changes: name, type, location, value, start date, expected completion, description, client, project manager, execution stage and status. The rules for the auth fields stay as they are (expected completion not before the start date, value more than 0, INR only).
- The code, currency, progress and creator never change.
- Completed and Cancelled projects can still be edited.
- **Client** (UI: "Project Owner"): the person or business the project is built for. Free text, at most 150 characters, optional (DEC-016).
- **Project manager:** free text, at most 100 characters, optional. Not linked to a user or contact for now (DEC-016).
- **Execution stage:** the construction phase the project is in, separate from its status. Every project has one, and new and existing projects start at Planning.
- The badge next to the code shows the status label, with In Progress shown as "Active" (auth decision). The line under the name is "<type label> construction project".

### Partners

- A **partner** is a firm the organization works with, such as a contractor or consultant. It is kept once per organization and can work on several projects (DEC-014). It is not an auth organization: it has no members, logins or data of its own.
- Partner fields: name (required), partner type (required), company email (required), company phone (optional, country and number as in auth), city (required), country (required, default India), registered address (optional).
- A partner name is unique within the organization, ignoring case and accents (stage 3 approval, 2026-12-05). A duplicate name is refused with the shared message "An organization with this name already exists", and the form offers to choose the existing partner instead. The email does not have to be unique.
- Each partner gets a code per organization, `PTR-001`, counted like project codes, shown as "ID #PTR-001".
- **Project partner:** a partner on one project, with a **partner role** (UI: "Organization role", required) and a status, active or inactive. A partner is on a project at most once.
- The "CONTRACT TYPE" column shows the partner type. There is no separate contract type.
- **Choosing an existing partner** lists the organization's partners that are not on this project yet. The partner role is chosen for this project. The partner's details are not changed by this step.
- **Adding a new partner** creates the partner, its primary contact, the project partner and the primary contact's assignment in one step: all or nothing.
- **Editing a partner** changes its details everywhere. The partner role and status belong to the project partner and are edited per project.
- **Deactivate:** the project partner becomes inactive on this project only. It stays in the table with an "Inactive" badge, and nobody new can be assigned to it until it is activated again. Its assigned people keep their own status. Other projects are not affected.
- The partners table counts active project partners in its subtitle ("3 assigned partner entities and prime trade firms").

### Partner contacts and assigned people

- A **partner contact** is a person at a partner: full name (required), email (required), direct phone (optional), designation (optional). Contacts have no login and are not users (DEC-014).
- A contact's email is unique within its partner, not across partners.
- Each partner has exactly one **primary contact**, given in the Add Organization form. Editing the partner can change the primary contact's details or choose another of its contacts as primary.
- An **assigned person** is a contact working on one project partner, with a **project role** (free text, at most 100 characters, such as "Site Engineer") and a status, active or inactive. A contact is assigned to a project partner at most once.
- When a partner is added to a project, its primary contact is assigned automatically. The Add Organization form has an extra field (no Figma) for that contact's project role, and it is **optional** there. An assigned person without a project role shows "—".
- "Add Member" and editing an assigned person require the project role.
- "Add Member" either picks a contact of that partner who is not yet assigned here, or creates a new contact for the partner, and then sets the project role.
- "Allocated headcount" and "Assigned personnel" count the active assigned people.
- The Organization Detail table shows the assigned people of this project. The primary contact is marked with a star. "Platform access" shows "No access", and the "USR-001" line is not shown.

### Milestones

- A **milestone** is a contractual gate of one project: name (required), description (optional), planned date (required, UI label "Planned Start"), status (required), actual date, critical path gate (yes or no, default no).
- **Gate code:** `GATE-01`, `GATE-02` and so on per project (two digits at least, then `GATE-100`). Given by the server, never edited, never reused after a delete.
- **Status:** Upcoming, In Progress, Completed or Delayed. The user sets it; nothing changes it automatically.
- **Actual date:** required when the status is Completed, and empty for every other status. It cannot be after today. It may be before or after the planned date.
- The planned date has no limit against the project's dates.
- "in ~58 days" is computed from the planned date when shown. It is not stored.
- A **critical path gate** is only a stored flag for now. No notifications are sent.
- Milestones are listed by planned date, then gate code. They are the only records in this module a user can delete: a hard delete after confirmation (DEC-015).

### Roles and permissions

| Permission | Allows | Super Administrator | Administrator | Project Manager | Member |
| ---------- | ------ | :-: | :-: | :-: | :-: |
| `projects.view` (auth) | See project detail, partners, contacts, assigned people and milestones | yes | yes | yes | yes |
| `projects.edit` (auth) | Edit Project | yes | yes | yes | no |
| `partners.manage` (new) | Add, choose, edit, deactivate and activate partners, contacts and assigned people | yes | yes | yes | no |
| `milestones.manage` (new) | Add, edit and delete milestones | yes | yes | yes | no |

- Buttons for actions the user may not do are hidden. The API checks every request again.
- The seeder of this module adds the two new permissions and grants each to Super Administrator, Administrator and Project Manager: 2 permissions and 6 `role_permissions` rows.

### Fixed lists

Defined once in `shared/`, stored as slugs (DEC-006, DEC-011). Adding a value needs a migration and a release.

| List | Values |
| ---- | ------ |
| Execution stage | Planning, Design & Approvals, Site Mobilisation, Substructure Works, Superstructure Works, MEP & Finishing Works, Testing & Commissioning, Handover |
| Partner type | Contractor, Subcontractor, Consultant, Supplier, Other |
| Partner role | Main Contractor, Subcontractor, Architect, Structural Consultant, MEP Consultant, Project Management Consultant, Quantity Surveyor, Supplier, Other |
| Milestone status | Upcoming, In Progress, Completed, Delayed |
| Partner and assignment status | Active, Inactive |

Project type, project status and the country list are auth's.

### Deleting

- Projects cannot be deleted, and no archive exists (DEC-008). Nothing in this module adds either.
- Partners, project partners, contacts and assigned people are never deleted; they are deactivated.
- Milestones can be deleted (DEC-015).
- The database refuses to delete a project, partner or contact that still has rows pointing to it, so nothing disappears by cascade.

## Data

Entities approved in stage 3. Columns, keys and delete behaviour: [db.md](db.md).

- `projects` (from auth): new columns for client, project manager and execution stage
- `partners`: the organization's partner firms
- `partner_contacts`: people at a partner; the primary is `partners.primary_contact_id`
- `project_partners`: a partner on a project, with partner role and status
- `assigned_people`: a contact assigned to a project partner, with project role and status
- `milestones`: a project's gates

- Data owner: this module, including `projects` from now on.
- Personal data: contact names, emails, phone numbers and designations, the project manager's name and the client name (it can be a private person). Kept as long as the record exists, because nothing here is deleted. A request to erase personal data needs the separate process of DEC-008.

## Interfaces

**Contract approved by the product owner on 2026-12-05 (stage 4), with three changes: today in India time, the existing partner's id with a duplicate name, and at most 50 available partners.** Schemas, messages and limits are in `shared/` and tested there: `project.schema.js`, `partner.schema.js`, `milestone.schema.js` and their messages.

Every route uses `authenticate`, then `authorize(<permission>)`, and every query filters by `req.auth.organizationId` (DEC-012). The project, partner, contact or milestone of another organization, or one that does not exist, is a 404 `NOT_FOUND`. Missing permission is a 403 `FORBIDDEN` ([auth contract](../auth/README.md#authorization-contract-for-every-module)). Success and error bodies are those of `.claude/rules/backend.md` and `.claude/rules/validation.md`.

### Endpoints

All paths start with `/api`. Bodies are JSON. `:partnerId` is the partner's id: a partner is on a project at most once, so it names the project partner too (frontend routes use the same id). `:memberId` is the assigned person's id.

| Method and path | Permission | Body or query (shared schema) | Success | Errors besides 401, 403, 404 and 422 |
| --- | --- | --- | --- | --- |
| GET `/projects/:id` | `projects.view` | Params `idParamsSchema` (auth) | 200 Project, now with the new fields | |
| PUT `/projects/:id` | `projects.edit` | `updateProjectSchema` | 200 Project | |
| GET `/projects/:projectId/partners` | `projects.view` | Params `projectParamsSchema` | 200 list of Partner row, in the order added. `meta`: `{ total, activeCount }` | |
| GET `/projects/:projectId/partners/available` | `partners.manage` | Query `availablePartnersQuerySchema` (`search`) | 200 list of at most 50 Available partners: the organization's partners not on this project whose name contains the search, by name then code. `meta`: `{ total }`, all matches. When `total` is more than the list, the picker shows `partnerMessages.moreResults` ("Showing first 50, refine your search") | |
| POST `/projects/:projectId/partners` | `partners.manage` | `addPartnerToProjectSchema` | 201 Partner detail | 422 on `partnerId`: `invalid` (not a partner of the organization) or `alreadyOnProject` |
| POST `/projects/:projectId/partners/new` | `partners.manage` | `createPartnerSchema` | 201 Partner detail. Partner, primary contact, project partner and assignment in one transaction | 422 on `name`: `taken`, with `error.details.existingPartnerId` |
| GET `/projects/:projectId/partners/:partnerId` | `projects.view` | Params `projectPartnerParamsSchema` | 200 Partner detail | |
| PUT `/projects/:projectId/partners/:partnerId` | `partners.manage` | `updatePartnerSchema` | 200 Partner detail | 422 on `name`: `taken`, with `error.details.existingPartnerId`; on `primaryContactId`: `invalid` (not a contact of this partner); on `primaryContact.email`: `emailTaken` |
| PATCH `/projects/:projectId/partners/:partnerId/status` | `partners.manage` | `projectPartnerStatusSchema` | 200 Partner row. The same status again is a 200 without change | |
| GET `/projects/:projectId/partners/:partnerId/contacts/available` | `partners.manage` | none | 200 list of Contact: the partner's contacts not assigned on this project, by full name | |
| POST `/projects/:projectId/partners/:partnerId/members` | `partners.manage` | `addMemberSchema` | 201 Member | 409 `PROJECT_PARTNER_INACTIVE`. 422 on `contactId`: `invalid` or `alreadyAssigned`; on `contact.email`: `emailTaken` |
| PUT `/projects/:projectId/partners/:partnerId/members/:memberId` | `partners.manage` | `updateMemberSchema` | 200 Member. The contact's details change on every project of the partner | 422 on `contact.email`: `emailTaken` |
| PATCH `/projects/:projectId/partners/:partnerId/members/:memberId/status` | `partners.manage` | `memberStatusSchema` | 200 Member | |
| GET `/projects/:projectId/milestones` | `projects.view` | Params `projectParamsSchema` | 200 list of Milestone, by planned date then gate code. `meta`: `{ total }` | |
| POST `/projects/:projectId/milestones` | `milestones.manage` | `milestoneSchema` | 201 Milestone, with the next gate code | |
| PUT `/projects/:projectId/milestones/:milestoneId` | `milestones.manage` | `milestoneSchema`, params `milestoneParamsSchema` | 200 Milestone. The gate code does not change | |
| DELETE `/projects/:projectId/milestones/:milestoneId` | `milestones.manage` | Params `milestoneParamsSchema` | 200 `null` | |

The 422 messages named above are `partnerMessages` and `partnerContactMessages` keys. Each is returned in `error.fields` under the field path shown, so the form shows it under that field.

- **Unique keys become field errors:** `uq_partners_organization_id_name` → `name`, `uq_partner_contacts_partner_id_email` → the contact's `email`, `uq_project_partners_project_id_partner_id` → `partnerId`, `uq_assigned_people_project_partner_id_partner_contact_id` → `contactId`. The services check the name, the partner on the project and the assigned contact first, under a row lock, and keep the key as the safety net for two requests at once. A contact email is checked only by its key: the 422 is the same.
- **Name already used:** the 422 also carries the existing partner's id (it is the same organization's data, so nothing leaks):

  ```json
  {
    "success": false,
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Please check the highlighted fields and try again",
      "fields": { "name": ["An organization with this name already exists"] },
      "details": { "existingPartnerId": 12 }
    }
  }
  ```

  The form shows `taken` under the name and the link "Choose the existing organization", which opens the choose dialog with that partner selected, or says it is already on this project. `details` is a new optional key of the error body: `ExpressError` and `sendError` pass it through (additive; no other answer changes).
- **Inactive project partner:** only Add Member is refused (409, message `partnerMessages.inactiveOnProject`). Editing, deactivating and activating its members still work.
- **Choose an organization** also assigns the partner's current primary contact, with the optional `projectRole`.
- **Edit Organization** sends the partner, its role on this project, the chosen primary contact's id and that contact's details. Switching the primary does not change any assignment.
- **Phones:** an empty number stores no country either. A number needs a country.
- **Actual date "not after today":** today is the date in India (`APP_TIME_ZONE = 'Asia/Kolkata'`, `todayIn()` in `shared/`), used by both the API and the browser. One constant, so it can later become the organization's time zone.
- **Gate codes** come from `projects.last_gate_number` under a row lock ([db.md, rule 1](db.md#1-partner-codes-and-gate-codes)). A deleted gate's code is never given again.
- The tables are not paginated (design answer 10). The available-partner list is capped at 50 (`LIMITS.availablePartners.max`).
- **Rate limit:** every `/projects` route uses the shared `limitRequestsPerUser` (`backend/src/middlewares/rateLimiter.js`), after `authenticate`: 300 requests per minute per logged-in user, one counter shared with every other router that uses it (project-structure's); above that the answer is 429 `TOO_MANY_REQUESTS` (stage 8 security review, 2026-12-07).

### Objects

Codes are formatted by the API: partners `PTR-001`, gates `GATE-01`. Types, roles and statuses are the stored slugs; the UI shows their labels from `shared/`. Empty optional values are `null`.

**Project** (auth's object, plus): `clientName`, `projectManagerName`, `executionStage`. The gate counter is not returned.

**Partner row** (project detail table): `partnerId`, `code`, `name`, `type`, `partnerRole`, `status` (on this project), `primaryContact` (`id`, `fullName`, `email`), `activeMemberCount`.

**Partner detail** (Organization Detail and Edit Organization): the Partner row, plus `email`, `phoneCountry`, `phoneNumber`, `city`, `country`, `registeredAddress`, the full primary contact (`id`, `fullName`, `email`, `phoneCountry`, `phoneNumber`, `designation`, `projectRole` on this project or null), and `members`: every Member on this project, the primary first, then by full name.

**Available partner:** `id`, `code`, `name`, `type`.

**Contact:** `id`, `fullName`, `email`, `designation`.

**Member** (an assigned person): `id`, `contactId`, `fullName`, `email`, `phoneCountry`, `phoneNumber`, `designation`, `projectRole`, `status`, `isPrimary`.

**Milestone:** `id`, `gateCode`, `name`, `description`, `plannedDate`, `status`, `actualDate`, `criticalPathGate`. Dates are `YYYY-MM-DD` text.

### New error code

| Code | Status | Message |
| --- | --- | --- |
| `PROJECT_PARTNER_INACTIVE` | 409 | `partnerMessages.inactiveOnProject`: "This organization is inactive on this project. Activate it to add members" |

## UI/design references

Figma file `j2uIqUaCMYu3hH2MWpWn0l`, section `2019:34386`. Page registry and the screens without a frame: [figma.md](figma.md) (stage 2).

## Dependencies

- Auth (in `testing`): users, organizations, memberships, roles, permissions, `projects`, the permission check and the app shell.
- Planning & Scheduling (later): schedule baselines and critical path. Milestones stay in this module (DEC-015).
- Procurement (later): its planned `suppliers` may overlap with partners of type Supplier (DEC-014).

## Acceptance criteria

- [ ] A user with `projects.view` sees a project's information, partners and milestones, with the empty states when there are none.
- [ ] A user with `projects.edit` can edit the project fields listed above, and every rule is enforced with the shared messages.
- [ ] A user with `partners.manage` can add a new partner with its primary contact in one step, or choose an existing partner for the project, and nothing is saved when any part fails.
- [ ] The same partner can be on several projects with a different partner role and status on each, and editing its details shows on all of them.
- [ ] Deactivating a partner on one project leaves it unchanged on others, and it can be activated again.
- [ ] People can be assigned to a project partner with a project role, deactivated and activated, and the headcount counts only active people.
- [ ] A user with `milestones.manage` can add, edit and delete milestones. Gate codes are unique per project and never reused. The actual date rules are enforced.
- [ ] Users without a permission do not see its buttons and get 403 `FORBIDDEN` from the API.
- [ ] No user can read or change a project, partner, contact or milestone of another organization (404).
- [ ] Every validation message is the same in the API response, the form and on screen.

## Tests and verification

Listed in `docs/execution/project/TEST-CASES.md`.

## Open questions and assumptions

Approved answers, 2026-12-05 (stage 1, questions 1 to 11): all as recommended. The picker for an existing partner is built in this module.

Approved with the spec on 2026-12-05:

- The primary contact is assigned when its partner is added to a project, with an optional project role.
- Milestones are listed by planned date, then gate code.
- A partner that is inactive on one project can still be chosen for another project, where it starts active.
- Changing which contact is primary does not change any assignment.
- Deactivating a project partner does not deactivate its assigned people; they simply cannot be added to while it is inactive.

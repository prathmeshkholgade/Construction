# Project test cases

Every test written for this module, how it was tested and the latest result. Update it in the same commit as the tests. One row per test case; link the ticket it proves.

| ID | Ticket | What is tested | Type | How it was tested (steps / input) | Expected result | Test file | Result (date) |
| -- | ------ | -------------- | ---- | --------------------------------- | --------------- | --------- | ------------- |
| PROJ-TC-001 | Stage 3 | New project defaults | integration | Create a project with the factory, reload | `execution_stage` planning, `last_gate_number` 0, client and manager NULL | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-002 | Stage 3 | Gate counter NOT NULL | integration | `UPDATE projects SET last_gate_number = NULL` | ER_BAD_NULL_ERROR | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-003 | Stage 3 | Creation sequence (partner, contact, pointer) is accepted by the keys | integration | Factory creates partner, first contact and pointer in one transaction; load with `primaryContact`, `contacts` | Primary contact belongs to the partner; one contact | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-004 | Stage 3 | Primary contact of another partner refused | integration | Set partner A `primary_contact_id` to partner B's contact | Foreign key error (`fk_partners_partner_contacts`) | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-005 | Stage 3 | Partner code unique per organization | integration | Same code number in two organizations, then twice in one | Second organization accepted; repeat refused (unique) | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-006 | Stage 3 | Partner name unique per organization, ignoring case and accents | integration | "Apex Builders" in two organizations, then "APEX BUILDERS" and "Apéx Builders" in the first | Repeat refused (unique `uq_partners_organization_id_name`) | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-007 | Stage 3 | Partner phone pair | integration | Only phone country, only phone number | `chk_partners_phone` refuses both | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-008 | Stage 3 | Partner with a contact cannot be deleted | integration | Destroy a partner with a contact | Foreign key error | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-009 | Stage 3 | Organization or creator with a partner | integration | Destroy the organization, then the creating user | Foreign key error for both | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-010 | Stage 3 | Contact email unique per partner, any case | integration | Same email at two partners, then upper case at the first | Repeat refused (unique) | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-011 | Stage 3 | Contact phone pair | integration | Only phone country | `chk_partner_contacts_phone` refuses | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-012 | Stage 3 | Primary contact cannot be deleted | integration | Destroy the primary contact | Foreign key error | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-013 | Stage 3 | Project partner defaults and once per project | integration | Add a partner to a project twice | Status active; second refused (unique) | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-014 | Stage 3 | Partner of another organization refused | integration | Add a partner of organization B to a project of A, with either copy of `organization_id` | Foreign key error both ways | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-015 | Stage 3 | Project with a partner or milestone | integration | Destroy each project | Foreign key error | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-016 | Stage 3 | Assigned person defaults and once per project partner | integration | Assign the same contact twice | Status active, project role NULL; second refused (unique) | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-017 | Stage 3 | Contact of another partner refused | integration | Assign a contact of partner B to a project partner of A, with either copy of `partner_id` | Foreign key error both ways | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-018 | Stage 3 | Assigned contact or its project partner | integration | Destroy each | Foreign key error | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-019 | Stage 3 | Project loads partners, contacts, people | integration | Load project with `projectPartners` → `partner.primaryContact`, `assignedPeople.contact` | All loaded, project role kept | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-020 | Stage 3 | Milestone defaults | integration | Create, reload | `critical_path_gate` false | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-021 | Stage 3 | Gate number unique per project | integration | Gate 1 in two projects, then again in the first | Repeat refused (unique) | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-022 | Stage 3 | Actual date rule | integration | Completed without actual date; In Progress with one | `chk_milestones_actual_date` refuses both | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-023 | Stage 3 | Completed milestone and delete | integration | Completed with actual date, then destroy | Saved, then deleted (only deletable record) | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-024 | Stage 3 | Milestone status default | integration | Column default; INSERT without status | No declared default; MySQL stores Upcoming (first ENUM value), so Joi must require it | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-025 | Stage 3 | Project loads milestones | integration | Include `milestones` | One milestone | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-026 | Stage 3 | Models match the database | integration | Columns, indexes, keys by first column, every column of each composite key (pinned list), delete rules, ascii collations of partners and contacts | Equal | `backend/src/models/__tests__/schema.test.js` | pass (2026-12-05) |
| PROJ-TC-027 | Stage 3 | Seeded permissions | integration | Built-in roles' permissions | SA, Administrator and Project Manager have `partners.manage` and `milestones.manage`; Member does not | `backend/src/models/__tests__/constraints.test.js`, `backend/src/middlewares/__tests__/authorize.test.js`, `backend/src/modules/auth/__tests__/login.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-028 | Stage 3 | Shared slug lists | unit | Lengths, snake_case, planning first, new permissions | Pass | `shared/src/__tests__/constants.test.js` | pass (2026-12-05) |
| PROJ-TC-029 | Stage 3 | Migrations up, down, up; seeder down and up | manual | sequelize-cli on `construction_project_test`, one undo at a time | All 6 revert and re-apply; seeder reverts and re-applies | manual (CLI) | pass (2026-12-05) |
| PROJ-TC-030 | Stage 3 | Primary contact switch | integration | Add a second contact to the partner, point `primary_contact_id` at it | Accepted | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-031 | Stage 3 | NULL pointer after creation (gap pinned) | integration | `UPDATE partners SET primary_contact_id = NULL` after creation | Accepted by the database, so the service and Joi must refuse it (db.md rule 2) | `backend/src/models/__tests__/projectModule.test.js` | pass (2026-12-05) |
| PROJ-TC-032 | PROJ-001 | Existing project API unchanged after the move | integration | The auth project route tests, moved with the files (100% rename), and every other backend test | Same answers as before | `backend/src/modules/project/__tests__/project.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-033 | PROJ-001 | Partner code format | unit | 1, 999, 1000 | PTR-001, PTR-999, PTR-1000 | `backend/src/modules/project/__tests__/projectHelpers.test.js` | pass (2026-12-05) |
| PROJ-TC-034 | PROJ-001 | Gate code format | unit | 1, 99, 100 | GATE-01, GATE-99, GATE-100 | `backend/src/modules/project/__tests__/projectHelpers.test.js` | pass (2026-12-05) |
| PROJ-TC-035 | PROJ-001 | Error with details | integration | Route throws a 422 with `details: { existingPartnerId: 12 }`; another without | Body has `error.details`; without it there is no `details` key | `backend/src/modules/project/__tests__/projectHelpers.test.js` | pass (2026-12-05) |
| PROJ-TC-036 | PROJ-001 | Duplicate keys become field errors | integration | Real duplicates in the test database: partner name (other case), contact email, partner twice on a project, contact assigned twice | 422 on `name`, `contact.email`, `partnerId`, `contactId` with the shared messages | `backend/src/modules/project/__tests__/projectHelpers.test.js` | pass (2026-12-05) |
| PROJ-TC-037 | PROJ-001 | Field renamed for one endpoint, details kept | integration | Duplicate contact email mapped with `primaryContact.email` and details | Field `primaryContact.email`, details kept | `backend/src/modules/project/__tests__/projectHelpers.test.js` | pass (2026-12-05) |
| PROJ-TC-038 | PROJ-001 | Other errors unchanged | integration | Duplicate partner code number; a plain error | Returned as is (not a field error) | `backend/src/modules/project/__tests__/projectHelpers.test.js` | pass (2026-12-05) |
| PROJ-TC-039 | PROJ-002 | New fields on GET | integration | GET a new project | `executionStage` planning, client and manager null, no gate counter | `backend/src/modules/project/__tests__/editProject.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-040 | PROJ-002 | Edit Project saves every editable field | integration | PUT the full form | 200 with the Project; GET returns the same | `backend/src/modules/project/__tests__/editProject.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-041 | PROJ-002 | Empty optional fields | integration | PUT with empty description, client, manager | Stored as null | `backend/src/modules/project/__tests__/editProject.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-042 | PROJ-002 | Completed and Cancelled editable | integration | PUT on each | 200 | `backend/src/modules/project/__tests__/editProject.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-043 | PROJ-002 | Never written: gate counter, progress, code, creator, currency | integration | PUT on a project with counter 4 and 30% | Unchanged in the database | `backend/src/modules/project/__tests__/editProject.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-044 | PROJ-002 | Fields that cannot be sent | integration | code, currency, progressPercent, lastGateNumber, organizationId | 422 `commonMessages.unknownField` | `backend/src/modules/project/__tests__/editProject.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-045 | PROJ-002 | Validation parity (API) | integration | name, type, value, completion before start, client, manager, stage, status, wrong id | 422 with the shared message on the field | `backend/src/modules/project/__tests__/editProject.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-046 | PROJ-002 | Permissions | integration | Administrator, Project Manager, Member | 200, 200, 403 `FORBIDDEN` and nothing saved | `backend/src/modules/project/__tests__/editProject.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-047 | PROJ-002 | Organization scoping | integration | PUT a project of another organization; a missing id | Same 404 `NOT_FOUND`, nothing saved | `backend/src/modules/project/__tests__/editProject.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-048 | PROJ-002 | List and create return the new fields | integration | GET list, POST create (moved auth tests) | Project includes client, manager and stage | `backend/src/modules/project/__tests__/project.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-049 | PROJ-009 | Add a milestone | integration | POST the form | 201, GATE-01, actual date null | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-050 | PROJ-009 | Gate codes under concurrency | integration | 10 POSTs at once; then another project | GATE-01 to GATE-10 without a gap, counter 10; other project starts at GATE-01 | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-051 | PROJ-009 | Deleted gate code never reused | integration | Add 2, delete GATE-02, add | GATE-03 | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-052 | PROJ-009 | Counter does not touch updated_at | integration | Add after 1.1 s | Project updated_at unchanged | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-053 | PROJ-009 | Refused milestone leaves the counter | integration | POST with empty name | Counter stays 0 | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-054 | PROJ-009 | Actual date today in India time | integration | Completed with today's India date | 201 | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-055 | PROJ-009 | Validation parity (API) | integration | name, description, planned date, status, actual date (required, invalid, not allowed, after today), critical path gate, gate number sent | 422 with the shared message on the field | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-056 | PROJ-009 | List order and meta | integration | Gates with planned dates; Member reads | By planned date then gate code, meta.total; 200 for Member | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-057 | PROJ-009 | Edit and delete | integration | PUT every field; PUT back from Completed; DELETE | Gate code unchanged; actual date cleared; 200 null and row gone | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-058 | PROJ-009 | Scoping of milestones | integration | Milestone of another project in the URL; another organization | 404, nothing changed | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-059 | PROJ-009 | Permissions | integration | Administrator, Project Manager, Member | 201, 201, 403 on POST, PUT and DELETE | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |
| PROJ-TC-060 | PROJ-009 | Project scoping | integration | Project of another organization; missing id; no login | Same 404; 401 | `backend/src/modules/project/__tests__/milestones.routes.test.js` | pass (2026-12-05) |

Types:
- **unit**: Jest, one function or schema (`shared/`, backend services, frontend components).
- **integration**: Jest + supertest against the API and the `_test` database.
- **e2e**: Playwright against the running app.
- **manual**: checked by hand (for example Figma screenshot comparison); say what was compared.

## Validation parity

For every form field rule: the same invalid input, the message from `shared/`, and the three places it was checked.

| Field | Invalid input | Shared message key | Schema test (shared) | API test (`error.fields`) | UI test (on screen) |
| ----- | ------------- | ------------------ | -------------------- | ------------------------- | ------------------- |
| Edit Project: `clientName`, `projectManagerName` | over the limit | `projectMessages.clientName.max`, `.projectManagerName.max` | `shared/src/schemas/__tests__/project.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Edit Project: `executionStage`, `status` | missing, not in the list | `projectMessages.executionStage.invalid`, `.status.invalid` | `shared/src/schemas/__tests__/project.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Edit Project: `code`, `currency`, `progressPercent`, `lastGateNumber` | sent | `commonMessages.unknownField` | `shared/src/schemas/__tests__/project.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Partner `name`, `city` | empty, over the limit | `partnerMessages.name.required`/`.max`, `.city.required`/`.max` | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Partner `name` (unique) | name of another partner of the organization | `partnerMessages.name.taken`, with `error.details.existingPartnerId` | API only (database key) | stage 5 | stage 6 to 8 |
| Partner `type`, `partnerRole`, `country` | missing, not in the list | `partnerMessages.type.invalid`, `.partnerRole.invalid`, `.country.invalid` | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Partner `registeredAddress` | over the limit, not text | `partnerMessages.registeredAddress.max`/`.invalid` | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| `email` (partner and contact) | empty, invalid | `authMessages.email.required`/`.invalid` | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| `phoneCountry`, `phoneNumber` (partner and contact) | number without country, 3 or 15 digits | `authMessages.phoneCountry.invalid`, `.phoneNumber.invalid` | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| `primaryContact` and its fields | missing; empty full name; over the limits | `partnerMessages.primaryContact.required`, `partnerContactMessages.fullName.*`, `.designation.max`, `.projectRole.max` | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| `partnerId` (choose) | empty, 0, text, too large | `partnerMessages.partnerId.invalid` | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| `partnerId` (choose) | partner already on the project | `partnerMessages.partnerId.alreadyOnProject` | API only | stage 5 | stage 6 to 8 |
| `primaryContactId` (edit) | missing, null, 0 | `partnerMessages.primaryContactId.invalid` | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Contact `email` (unique per partner) | email of another contact of the partner | `partnerContactMessages.emailTaken` | API only (database key) | stage 5 | stage 6 to 8 |
| Add Member: `contactId` or `contact` | neither, or both | `partnerContactMessages.choice` (form-level `_form`) | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Add Member: `contactId` | text; contact already assigned | `partnerContactMessages.contactId.invalid`; `.alreadyAssigned` (API only) | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| `projectRole` (Add and Edit Member) | empty, spaces | `partnerContactMessages.projectRole.required` | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| `status` (partner, member) | missing, unknown | `partnerMessages.status.invalid` | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| `search` | over 150 characters | `partnerMessages.search.invalid` | `shared/src/schemas/__tests__/partner.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Milestone `name`, `description` | empty, over the limit | `milestoneMessages.name.*`, `.description.max` | `shared/src/schemas/__tests__/milestone.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Milestone `plannedDate` | empty, 30 February, wrong format | `milestoneMessages.plannedDate.invalid` | `shared/src/schemas/__tests__/milestone.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Milestone `status` | missing, unknown | `milestoneMessages.status.invalid` | `shared/src/schemas/__tests__/milestone.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Milestone `actualDate` | completed without one; invalid; after today; set when not completed | `milestoneMessages.actualDate.required`, `.invalid`, `.future`, `.notAllowed` | `shared/src/schemas/__tests__/milestone.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |
| Milestone `criticalPathGate` | "yes" | `milestoneMessages.criticalPathGate.invalid` | `shared/src/schemas/__tests__/milestone.schema.test.js` pass (2026-12-05) | stage 5 | stage 6 to 8 |

## Not tested

- The database cannot refuse a milestone without a status (MySQL uses the first ENUM value); the shared Joi schema covers it in stage 4.
- Concurrency of the partner code and gate counter (row lock on the project or organization) is tested with the services in stage 5.
- A partner is never committed without its primary contact, and the pointer is never set back to NULL: service rule, tested with the partner API in stage 5 (db.md rule 2). The database alone accepts a NULL pointer (PROJ-TC-031).
- The actual date is not after today: Joi and API, stages 4 and 5 (db.md rule 5).
- A gate number is never reused after a delete, and the counter update does not change `updated_at`: service, stage 5 (db.md rule 1).
- Add Member is refused on an inactive project partner: service, stage 5 (db.md rule 4).
- The duplicate partner name answer ("An organization with this name already exists"): API and form, stages 4 to 6.

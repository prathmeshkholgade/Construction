# Architecture and Product Decisions

Use one entry per meaningful decision that changes more than one module. Decisions inside one module go in `docs/execution/<module>/decisions/`.

## DEC-NNN: [Decision title]

- Status: Proposed | Accepted | Superseded by DEC-NNN
- Date: YYYY-MM-DD
- Context: [Why this needs deciding]
- Decision: [What we do]
- Alternatives considered: [Option (why not)]
- Consequences/trade-offs: [What this costs or makes harder]

## DEC-001: Project stack

- Status: Accepted
- Date: 2026-12-04
- Context: The setup template has a default stack (Zod, RTK Query, bcryptjs, plain CSS). The developer asked for a different one.
- Decision: The developer chose Node.js with route, controller, service and repository layers, Joi, bcrypt, JWT, Sequelize with sequelize-cli and MySQL; and React with Redux Toolkit, Axios, react-hook-form with reusable Controller components, Tailwind CSS, and the folders services, slices, pages, components, constants and routes. Areas the developer did not mention keep the template default: JavaScript, Express 5, npm workspaces, Vite, React Router, Jest, Playwright, ESLint and Prettier.
- Alternatives considered: Zod and RTK Query (template defaults; the developer asked for Joi and Axios).
- Consequences/trade-offs: Joi makes the browser bundle larger than Zod would. Loading, error and caching state is written by hand in each slice, which RTK Query would have done.

## DEC-002: Organizations and authorization

- Status: Accepted
- Date: 2026-12-04
- Context: The foundation puts global role names in the access token and checks them with `authorize(...roles)`. A user can belong to several organizations, with a different role in each.
- Decision: A membership links a user to an organization and holds one role. The access token carries the user ID and the active organization ID, and no roles. Every request checks the user's status, the membership and its permissions in the database. Routes ask for a permission such as `projects.create`, not a role. Every query for organization data filters by the active organization.
- Alternatives considered: Roles in the token (a block or role change would wait up to 15 minutes). An organization ID in a header or URL (every route would have to handle it).
- Consequences/trade-offs: One more indexed query per request. `authenticate`, `authorize`, `signAccessToken`, the frontend `ProtectedRoute` and their tests change when the auth APIs are built. Switching organization needs a new access token.

## DEC-003: Sessions

- Status: Accepted
- Date: 2026-12-04
- Context: Figma has "Remember this device". The foundation has one refresh lifetime.
- Decision: A session lasts 30 days with "Remember this device". Without it, it lasts until the browser closes, and at most 24 hours. Both are counted from login and never extended. Refresh tokens rotate on every use and are stored only as hashes. Reuse of an old token ends that session, except within 10 seconds of its rotation. IP address and browser are not stored.
- Alternatives considered: Sliding expiry (a stolen session could live forever). No reuse allowance (two tabs refreshing together would log the user out).
- Consequences/trade-offs: `JWT_REFRESH_EXPIRES_IN` is replaced by two lifetimes when login is built. After "log out from all devices", an issued access token can work for up to 15 more minutes.

## DEC-004: Built-in roles

- Status: Accepted
- Date: 2026-12-04
- Context: Figma names only Super Administrator.
- Decision: Four built-in roles shared by all organizations: Super Administrator, Administrator, Project Manager and Member. The schema allows custom roles per organization later. Each later module adds its own permissions and says which built-in roles get them.
- Alternatives considered: Copying the roles into each organization (every new permission would have to be added to every copy).
- Consequences/trade-offs: An organization cannot change a built-in role; it will need a custom one.

## DEC-005: Email over SMTP

- Status: Accepted
- Date: 2026-12-04
- Context: Verification codes and reset links are sent by email. No library or provider was configured.
- Decision: Nodemailer over SMTP, with the server and credentials in `backend/.env`. Development sends through the SMTP account the product owner supplied. Tests write messages to a temporary folder and never send, because the browser tests read them from another process.
- Alternatives considered: A provider's own API (ties the code to one provider). Saving development emails to a folder (the product owner chose a real SMTP account).
- Consequences/trade-offs: Development sends real email, so use only addresses you own. A personal mailbox has sending limits, so production needs its own provider; changing it only changes the environment variables.

## DEC-006: Fixed lists and money

- Status: Accepted
- Date: 2026-12-04
- Context: Types, statuses, departments and countries could be lookup tables. `.claude/rules/database.md` sets money to `DECIMAL(12,2)`, which stops just below ₹1,000 crore.
- Decision: These lists are constants in `shared/`, matched by the database columns. Project value is `DECIMAL(15,2)` with a currency column that accepts only INR for now.
- Alternatives considered: Lookup tables (no screen edits them). `DECIMAL(12,2)` (too small for large projects).
- Consequences/trade-offs: Adding a value needs a migration and a release. Project value is an approved exception to the money rule.

## DEC-007: Brands and user ownership

- Status: Accepted
- Date: 2026-12-04
- Context: Figma shows "Fyinders" on sign-in and onboarding and "Real Construction" on the dashboard.
- Decision: Both are correct. Fyinders is the company brand and Real Construction is this product. This project owns its users and shares no login with other Fyinders applications.
- Alternatives considered: One brand everywhere (Figma uses both on purpose). A shared Fyinders login (no such service is in scope).
- Consequences/trade-offs: A shared login later would need a migration of users.

## DEC-008: Deletion and retention

- Status: Accepted
- Date: 2026-12-04
- Context: Later modules will link to users, organizations and projects.
- Decision: Verified users, organizations and projects cannot be deleted in the app, and there is no soft delete. Users are active or blocked; organizations are active or suspended. The database refuses to delete a user or organization that still has business records. A daily script deletes codes, reset links and sessions 30 days after they expired or were revoked (whichever came first), never counted from their creation, so an active session is never deleted. Expired items are refused at once, whether or not the script has run. An account is deleted by the app in one case only: it was never verified, and someone signs up with its email or changes theirs to it. Its password, codes, links and sessions then stop working. A verified account is never replaced.
- Alternatives considered: Soft delete (no confirmed need, and every query would have to filter it). Updating the unverified account in place (an access token of the first person would work on the new account).
- Consequences/trade-offs: A column that says who did something, such as `projects.created_by_user_id`, is a foreign key to `users` with ON DELETE RESTRICT. A request to erase personal data needs a separate, agreed process.

## DEC-009: Uploaded images

- Status: Accepted
- Date: 2026-12-04
- Context: Figma allows SVG logos. SVG can carry scripts, and the upload middleware does not accept it.
- Decision: Profile photos and logos are JPG, PNG or WebP, up to 5 MB.
- Alternatives considered: Accepting SVG and cleaning it (another dependency and a lasting risk).
- Consequences/trade-offs: The logo help text differs from Figma.

## DEC-010: Who created a project

- Status: Accepted
- Date: 2026-12-04
- Context: No approved screen shows who created a project, and Audit Trail does not exist yet. The creator cannot be filled in later for projects that already exist.
- Decision: `projects.created_by_user_id` is required and points to `users`. The server sets it from the logged-in user, never from the request body, and it never changes. Deleting that user is refused, as for every user with business records (DEC-008).
- Alternatives considered: Leaving it to Audit Trail (lost for every project created before it). SET NULL on delete (loses the answer, and users with business records cannot be deleted anyway).
- Consequences/trade-offs: Audit Trail can still record the full history later.

## DEC-011: Database conventions from the auth design

- Status: Accepted
- Date: 2026-12-04
- Context: The auth tables are the first ones, and later modules will follow them. Reasons and details are in `docs/modules/auth/db.md`.
- Decision:
  - ENUM columns store slugs such as `in_progress`. The labels are in `shared/`.
  - Times that a rule compares, such as an expiry, are `DATETIME(3)` and are compared with a time passed by the API. Other times are `DATETIME`. A Date never goes through Sequelize `replacements`, which use the local time zone.
  - Transactions that lock rows run at READ COMMITTED and are repeated after a deadlock, at most 3 times in total. In the default level, unrelated inserts can deadlock.
  - Numbered codes are stored as a number and formatted by the API: `ORG-000124` from the organization's id, `PRJ-001` from a number per organization.
  - A phone number is stored as an ISO country and the digits after the dial code.
  - A session is one row per login, separate from its refresh tokens.
  - A membership repeats the scope of its role, so the database refuses another organization's custom role.
  - Database tests run in a transaction that is rolled back. `npm test -w backend` first migrates and seeds the `_test` database.
- Alternatives considered: Labels in ENUMs (a new label would need a migration). Formatted codes as text (`PRJ-1000` sorts before `PRJ-999`). One E.164 phone column (the country cannot be told from `+1`).
- Consequences/trade-offs: Backend tests need MySQL and a `backend/.env` with database settings. Without them they stop with a clear message, because skipped constraint tests would look like a pass.

## DEC-012: API and authorization contract of auth

- Status: Accepted
- Date: 2026-12-04
- Context: Every module needs the same login, organization and permission checks. The details are in `docs/modules/auth/README.md`, under "Interfaces".
- Decision:
  - Routes use `authenticate` and then `authorize(permission)`, with names from `PERMISSIONS` in `shared/`. They never check a role name. This replaces `authorize(...roles)`.
  - Services take the organization from `req.auth.organizationId` and use it in every query. Data of another organization is a 404.
  - Login, refresh and each onboarding step return the same session object. The API decides the next onboarding step, not the frontend.
  - Paths below `/auth` need no access token. The logged-in user's own data is below `/account`, because the frontend does not refresh an expired token for `/auth` paths.
  - A form with an image is one multipart request.
- Alternatives considered: Uploading the image in a separate request (leaves files that no record uses). Roles in routes (custom roles would need code changes).
- Consequences/trade-offs: Rate limits are counted in memory, so the API must run as one process until they move to a shared store.

## DEC-013: A suspended organization stays active until the user chooses

- Status: Accepted
- Date: 2026-12-05
- Context: After AUTH-008 the refresh kept a suspended organization as the active one. The product owner was asked whether it should switch to a working organization by itself.
- Decision:
  - The refresh never switches organization by itself. It keeps the current organization, and every request for it gets 403 `ORGANIZATION_SUSPENDED`.
  - The frontend shows this clearly: a screen that says the organization is suspended, with the shared message, instead of a page that fails part by part.
  - In this module the screen offers "Log out" only. Choosing another organization needs an organization switcher, which stays out of scope (product owner, 2026-12-05). It is future work for when invitations exist, because until then a user has at most one organization.
  - Also confirmed: a token without an organization, or for one the user does not belong to, gets 403 `ORGANIZATION_REQUIRED`; if all of the user's organizations are suspended, 403 `ORGANIZATION_SUSPENDED` (AUTH-008, assumptions 1 and 2).
- Alternatives considered: Switching to the last used working organization on refresh (rejected: the user would land in another organization's data without noticing).
- Consequences/trade-offs: Until the switcher exists, a member of a suspended organization can only log out. Nobody in this module can have a second organization, so nobody is stuck with a working one out of reach.

## DEC-014: Partners are separate from organizations

- Status: Accepted
- Date: 2026-12-05
- Context: The project screens list "Organizations" (contractors, consultants) with contacts and "project members" who have "platform access". An auth organization is a customer's own workspace with members and logins. Figma's Add Organization note says contacts are registered once and given project membership when the firm is allocated to a project. Auth has no invitations. Details: `docs/modules/project/README.md`.
- Decision:
  - A **partner** is a firm kept once per organization, in its own tables, never in `organizations`. It can work on several projects.
  - A **project partner** links a partner to one project, with its partner role and an active or inactive status for that project.
  - A **partner contact** is a person at a partner, without a login. An **assigned person** is a contact working on one project partner, with a free-text project role and a status.
  - Adding a partner to a project either chooses an existing partner or creates a new one. Partners, contacts and assignments are deactivated, never deleted.
  - Giving contacts a login is later work. Until then "Platform access" shows "No access".
- Alternatives considered: Partners as rows of `organizations` (would mix customer workspaces with firms that have no logins, and every permission check would have to tell them apart). One partner row per project (the same firm typed again for every project, and its details drift apart).
- Consequences/trade-offs: Editing a partner changes it on every project. Inviting contacts later needs a link from a contact to a user. Procurement's planned `suppliers` overlaps with partners of type Supplier; that module decides whether to reuse partners.

## DEC-015: Milestones belong to the project module and can be deleted

- Status: Accepted
- Date: 2026-12-05
- Context: The project detail screen has milestones with a gate code, a critical path flag and a "Schedule Baseline" footer. Planning & Scheduling is a later module. DEC-008 forbids deleting projects, users and organizations.
- Decision:
  - Milestones are stored by this module. The server numbers them per project (`GATE-01`), and a number is never used again after a delete.
  - The critical path flag is only stored. Schedule baselines, critical path calculation and delay notifications belong to later modules.
  - A milestone can be deleted by a user with `milestones.manage`, after a confirmation. It is the only record of this module that can be deleted. Nothing else links to a milestone yet.
- Alternatives considered: Milestones as Planning & Scheduling activities (that module does not exist, and Figma puts milestones on the project page). Only "cancelling" milestones (no screen or status for it, and a gate entered by mistake would stay forever).
- Consequences/trade-offs: When a later module links to milestones (tasks, progress), deleting a milestone must then be refused or reconsidered. Gate numbering needs a counter per project, because the highest remaining number may have been deleted.

## DEC-016: Client and project manager are free text

- Status: Accepted
- Date: 2026-12-05
- Context: The project screen shows "Project Owner: ABC Enterprise" and "Project Manager: Rahul Sharma". Without invitations an organization has only one user, and "owner" already means the user who created an organization.
- Decision: A project has an optional **client** (shown as "Project Owner", at most 150 characters) and an optional **project manager** name (at most 100 characters). Both are plain text, linked to no user, contact or partner.
- Alternatives considered: The project manager as a user of the organization (the picker would list one person until invitations exist). The client as a partner (no partner type or screen fits a client).
- Consequences/trade-offs: Linking the project manager to a user later needs a new column and a manual match of existing names. Projects created before this module have neither.

## DEC-017: A child repeats its parent's scope, guarded by composite keys

- Status: Accepted
- Date: 2026-12-05
- Context: The project module must guarantee in the database that a project partner joins a partner and a project of the same organization, that an assigned person is a contact of the same partner, and that a partner's primary contact is its own contact. Auth already does this for role scope (DEC-011).
- Decision:
  - A child row repeats its parent's scope column (`project_partners.organization_id`, `assigned_people.partner_id`). Composite foreign keys point at explicit UNIQUE (`id`, scope) targets, so the copy can only hold the right value.
  - A required one-to-one back-pointer in a cycle (`partners.primary_contact_id`) stays nullable. The partner, its first contact and the pointer are written in one transaction, and services never set it back to NULL.
- Alternatives considered: Checking scope only in services (one missed check leaks data across organizations). Triggers (harder to read and test than keys). A "primary" flag on contacts (needs a functional unique index to allow only one, and still not "at least one").
- Consequences/trade-offs: One extra column and one extra unique index per guarded table. Later modules that hang records below a partner or project copy the same pattern. "At least one primary contact" is kept by the services, not the database. Details: [project/db.md](modules/project/db.md).

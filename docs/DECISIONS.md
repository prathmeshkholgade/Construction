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

## DEC-030: A structure item has an item type, a name and a code

- Status: Accepted
- Date: 2026-12-05
- Context: The Project Structure tree shows a title ("Tower A", "Floor 01"), a code chip ("T-A", "FL-01") and counts by kind ("3 Floors · 8 Units"). The Add and Edit Level dialogs in Figma have only "Level Name" and "Level prefix", and their examples disagree with the tree. Numbers DEC-014 to DEC-029 are reserved for the project module, which is built in parallel. Details: `docs/modules/project-structure/README.md`.
- Decision: Each structure item stores an item type (a singular word such as "Floor"), a name (the title) and an item code (the chip), all required. The Add and Edit dialogs get three fields instead of two. Generate fills them as "<item type>", "<item type> <number>" and "<prefix>-<number>". A code is unique among its siblings, ignoring case; names are not unique.
- Alternatives considered: Two fields only, with the title built from the type and the code (cannot give both "Tower A" and "Floor 01"). Counting by level instead of by type (would change Figma's "3 Floors · 8 Units").
- Consequences/trade-offs: The dialogs differ from Figma by one field. Later modules can show any of the three.

## DEC-031: One items tree per project, at most three levels, without a levels table

- Status: Accepted
- Date: 2026-12-05
- Context: Figma puts items of different kinds at the same depth (Tower A and Clubhouse both at level 1), and says "A maximum of 3 hierarchy levels". The project module owns `projects` and may not be changed here.
- Decision: Structure items form one tree per project through a parent link. An item's level is its depth, at most 3, enforced by the server. There is no table of level types. One project structure row per project holds its draft or published state and its counters, so `projects` gets no new column.
- Alternatives considered: A levels table per project with one type per depth (does not fit Figma's mixed kinds). Columns on `projects` (owned by the project module).
- Consequences/trade-offs: Allowing a fourth level later is a rule change, not a schema change. Later modules link to structure items, not to levels.

## DEC-032: WBS IDs are built from sequence numbers that are never reused

- Status: Accepted
- Date: 2026-12-05
- Context: Figma shows IDs such as `WBS-IN-BHO-082.01`. A project has no country or city code. Other modules will cite these IDs, so they must not change.
- Decision: The structure's WBS ID is `WBS-` and the project code (`WBS-PRJ-001`). An item adds its sequence number at each level (`WBS-PRJ-001.01.03`), shown with at least two digits and more when needed (100 and up). Each item stores its own sequence number. Each item stores the last number used for its children, and the project structure the one for level 1, so a number is never given again after a delete. Renaming, changing the code and reordering never change the ID; moving to another parent does not exist. The ID is computed when shown, not stored as text.
- Alternatives considered: The position among siblings (IDs would change on every reorder and delete). The highest existing number plus one (reuses a deleted item's number). Country and city parts (no such data on a project).
- Consequences/trade-offs: IDs have gaps after deletes. Adding "move to another parent" later must decide whether the ID changes.

## DEC-033: Generate is one transaction with fixed limits, and the tree loads whole

- Status: Accepted
- Date: 2026-12-05
- Context: Generate multiplies quantities per parent (4 × 3 × 5 makes 76 items), so a small form can ask for a very large tree.
- Decision: Each level's quantity is 1 to 100. One Generate creates at most 500 items, and a project has at most 2,000 items. Generate runs in one transaction: a clashing code or any limit creates nothing. The whole tree is loaded in one request, and search, expand and collapse run in the browser. The waiting dialog shows a spinner, not a percentage.
- Alternatives considered: A background job with real progress (needs a job runner the project does not have). Loading the tree level by level from the server (more requests, and search would need its own endpoint).
- Consequences/trade-offs: Raising the limits later needs a check of the response size and the transaction time.

## DEC-034: Deleting a structure item deletes everything below it

- Status: Accepted
- Date: 2026-12-05
- Context: Figma's delete confirmation counts the children that go with an item. DEC-008 forbids deleting users, organizations and projects, not structure items. No module links to structure items yet.
- Decision: Deleting a structure item, after a confirmation, hard-deletes it, every item below it and their specifications, in one transaction, before and after publishing. A later module that links to structure items must refuse the delete with `ON DELETE RESTRICT`, and this rule is then revisited.
- Alternatives considered: Soft delete (no confirmed need, and every query would filter it). Refusing to delete an item with children (Figma deletes the whole branch).
- Consequences/trade-offs: A deleted branch cannot be restored. Its sequence numbers are not given again (DEC-032).

## DEC-035: Draft and published structures, and who manages them

- Status: Accepted
- Date: 2026-12-05
- Context: Figma's editor has "Save as draft" and "Publish Structure", and the empty state mentions "baseline locking".
- Decision: A project structure is a draft until it is published. Every change is saved at once; "Save as draft" only leaves the editor. Publishing happens once, records who and when, and cannot be undone; a published structure can still be changed. A new permission, `project_structure.manage`, held by Super Administrator, Administrator and Project Manager, allows seeing a draft and every change, including publishing. Anyone with `projects.view` sees a published structure. Baseline locking is out of scope.
- Alternatives considered: Keeping draft changes apart from the published tree until the next publish (two copies of the tree to keep in step). Everyone seeing drafts (later modules and members would see an unfinished structure).
- Consequences/trade-offs: After publishing, changes are visible at once, without review. Locking a baseline later needs its own design.

## DEC-036: Siblings share a generated scope, and the service deletes a branch

- Status: Accepted
- Date: 2026-12-05
- Context: Codes must be unique among siblings, also for level 1 items, whose `parent_id` is NULL, and a UNIQUE key treats every NULL as different. Deleting an item must remove everything below it (DEC-034). Details: `docs/modules/project-structure/db.md`.
- Decision:
  - `structure_items.scope_id` is a stored generated column, `IFNULL(parent_id, 0)`, and the unique keys are (structure, scope, code) and (structure, scope, sequence number), as auth does with `roles.scope_id`.
  - The key to the parent is `ON DELETE RESTRICT`. The service deletes a branch in one transaction, children before parents (`ORDER BY level DESC`). MySQL refuses CASCADE there, because `parent_id` is the base of a generated column and is used in a CHECK.
  - Specifications are deleted with their item by `ON DELETE CASCADE`.
  - Order among siblings is a `position` with a non-unique index; a reorder rewrites the positions of one sibling group in one statement.
- Alternatives considered: CASCADE on the parent key (illegal with the generated scope, and the service needs the branch anyway for the "1 Tower · 3 Floors" counts). A unique `position` (a swap would collide halfway through the statement).
- Consequences/trade-offs: Every delete of an item goes through the service. Positions keep gaps after deletes.

## DEC-037: The tree's shape is guarded by the database, and every write locks the structure

- Status: Accepted
- Date: 2026-12-05
- Context: An item must be on level 1 to 3, exactly one level below its parent, in the same structure. Sequence numbers must never be reused, and a project has at most 2,000 items. DEC-017 already guards scope with composite foreign keys.
- Decision:
  - `parent_level` is a stored generated column, `level - 1`, and the key to the parent is (parent_id, project_structure_id, parent_level) to (id, project_structure_id, level). With the CHECKs "level 1 to 3" and "no parent exactly on level 1", the database refuses a wrong level, a parent of another structure and any cycle.
  - Every write to a tree first locks its `project_structures` row (`SELECT ... FOR UPDATE`, READ COMMITTED, up to 3 tries, DEC-011). Under that lock the service reads and raises the "last number used" counters, counts the items against 2,000 and checks Generate's 500.
  - This module never locks `projects` itself. Only the INSERT that creates the structure briefly waits on a project-module lock of that row (the foreign key check takes a shared lock); no deadlock is possible, because the project module never waits on a structure lock.
- Alternatives considered: Checking the level only in the service (one missed check breaks the tree for every later module). Triggers (harder to read and test). Locking the `projects` row (would make this module wait on the project module).
- Consequences/trade-offs: Two extra columns and one extra unique index. Writes to one project's structure run one at a time.

## DEC-038: Specifications are saved as a whole list, at most 20 per item

- Status: Accepted
- Date: 2026-12-05
- Context: The Add Specification dialog adds, changes and removes rows in one save. An item has at most 20 specifications, with names unique ignoring case.
- Decision: Saving deletes the item's specifications and inserts the new list with positions 1 to n, in one transaction. `position` is 1 to 20 (CHECK) and unique per item, so the database itself refuses a 21st. Names are unique per item through the collation, which ignores case and accents.
- Alternatives considered: Updating rows one by one (a rename or reorder could collide with the unique keys halfway). A count check in the service only (a bug could store more).
- Consequences/trade-offs: A specification's id changes on every save, so no later module may link to a specification.

## DEC-039: Planning builds with at most two sub-agents at a time

- Status: Accepted
- Date: 2026-12-07
- Context: The development laptop has 8 GB RAM. Earlier modules were built one ticket at a time, without sub-agents or task worktrees, after parallel agents filled the memory (AUTH-DEC-001). For the build stages of Planning & Scheduling the product owner allowed limited parallel work.
- Decision:
  - At most 2 sub-agents run at the same time, each in its own task worktree `.claude/worktrees/<TICKET-ID>-<slug>` on branch `agent/planning/<TICKET-ID>-<slug>`.
  - One `developer` sub-agent takes backend tickets. Only it runs backend tests, because they share `construction_planning_test`.
  - One `ui-implementer` sub-agent takes screen tickets. It runs only frontend Jest tests (MSW, no database) and screenshot checks against the dev servers, never backend tests or Playwright.
  - Two tickets run together only if they edit different files. `shared/`, migrations, `backend/src/routes/index.js`, `backend/src/models/index.js` and other shared files are done first by the module session itself.
  - Playwright runs only when no sub-agent is working, with 1 worker. Jest keeps `maxWorkers` 2.
  - Each finished task is merged into `feature/planning`, its tests are run there, and its task worktree is removed (the branch stays).
  - If any run is killed for memory (exit 137), or tests fail at random with MySQL 1213 or 1205, the work goes back to one ticket at a time and the product owner is told.
- Alternatives considered: One ticket at a time (the earlier rule; safe but slow). Free parallel work as in `.claude/rules/parallel-work.md` (filled the memory during auth).
- Consequences/trade-offs: Backend and screen tickets can overlap, so the contract (stage 4) and the shared files must be finished before stage 6 starts. Applies to this module only; other modules keep their own rule until the product owner says otherwise.

## DEC-040: Working days are Monday to Saturday, with no holidays yet

- Status: Accepted
- Date: 2026-12-07
- Context: Figma's "14 Working Days" chip counts calendar days, while its Gantt shades Saturday and Sunday. Durations and dependency lags need one calendar, and later modules (progress, daily reports) will count the same days. Details: `docs/modules/planning/README.md`.
- Decision: One fixed working week for every project: Monday to Saturday, Sunday off. No holiday list. Planned start and finish must be working days. A duration is the number of working days from start to finish, both included; a lag is counted in working days. The rule is one helper in `shared/`, used by the API and the browser.
- Alternatives considered: Monday to Friday (matches the Gantt shading, not the six-day week of Indian sites). Calendar days (matches Figma's numbers, but no working-day logic). A working week and holiday list per project (needs settings screens that Figma does not have).
- Consequences/trade-offs: Adding holidays or another working week later changes every duration and conflict; it needs a project calendar table and one change in the shared helper. Sundays are shaded on the Gantt, not Saturdays.

## DEC-041: Dependencies are stored and flagged, never enforced

- Status: Accepted. Amended by DEC-046 (2026-12-07): a sub-activity's own save that breaks its predecessors is refused.
- Date: 2026-12-07
- Context: Figma shows predecessors with a type ("(SS)") and links on the Gantt. A scheduler could refuse broken dates or move successors by itself.
- Decision: A dependency links a predecessor sub-activity to a successor of the same project, with a type (FS, SS, FF, SF) and a lag of -365 to 365 working days. No link to itself, one per pair, no cycles (refused by the server). Dates are always what the user saved: a dependency whose dates do not hold is flagged as a conflict, and nothing moves automatically. There is no critical path calculation and no baseline.
- Alternatives considered: Refusing dates that break a dependency (users would have to move successors before predecessors). Moving successors forward by itself (large scope, and silent bulk changes to approved plans).
- Consequences/trade-offs: A plan can hold conflicts until a planner fixes them. Automatic scheduling or a critical path later can reuse the stored types and lags.

## DEC-042: Sub-activities are approved one at a time, never by the user who last changed them

- Status: Accepted
- Date: 2026-12-07
- Context: Figma has Approve (with an optional note) and Reject (with a required reason) on each sub-activity. The product owner wants planners and approvers to be different people for each sub-activity.
- Decision:
  - Approval status: Not planned (no dates or no responsible organization yet), Pending (set by itself once both are saved), Approved, Rejected. Only Pending can be approved or rejected, one sub-activity at a time.
  - Two permissions: `planning.manage` and `planning.approve`, both for Super Administrator, Administrator and Project Manager.
  - The user who last changed the plan of a sub-activity (created it, or last saved a change to its planned fields, locations or predecessors) cannot approve or reject it. The server refuses; the UI hides the buttons.
  - Saving a change to a planned field of an Approved or Rejected sub-activity returns it to Pending. An Approved sub-activity cannot be deleted.
  - Every approve and reject is kept as a history row: decision, user, time, note or reason.
- Alternatives considered: Letting anyone with the permission approve (no second pair of eyes). Approval only by administrators (a Project Manager could not sign off another's plan). Locking approved sub-activities (corrections would need new ones).
- Consequences/trade-offs: A project needs at least two users who can plan or approve; with one user nothing can be approved. Auth has no invitations yet, so until it does, an organization has one user and approval cannot be tested by hand with a single account; tests and seeders create the second user.

## DEC-043: A structure item linked to a sub-activity cannot be deleted

- Status: Accepted
- Date: 2026-12-07
- Context: DEC-034 lets Project Structure delete a branch and says a later module that links to structure items must refuse the delete, and the rule is then revisited. Planning links sub-activities to structure items ("Assign Project Location").
- Decision: The link from a sub-activity to a structure item uses `ON DELETE RESTRICT`. Project Structure's delete service gets a small, additive check (code only, no table change): before deleting a branch it counts the links to the branch's items and refuses with 409 and the message "This item is linked to N sub-activities"; its confirmation shows that message. Locations can be assigned only from a published structure.
- Alternatives considered: `ON DELETE CASCADE` on the link (approved plans would lose locations without notice). RESTRICT without the check (the delete would fail with a generic error).
- Consequences/trade-offs: A linked branch must first be unlinked in Planning. This partly replaces DEC-034's "nothing blocks a delete today". Project Structure's code now reads a Planning table: the check is one query in its repository, written by this module.

## DEC-044: Planning stores the approval status and the estimated cost, not progress

- Status: Accepted
- Date: 2026-12-07
- Context: Figma's Sub Activity form shows "Status: Not Started" and a progress bar ("Newly configured activities remain Not Started until execution begins"), and the review dialog shows "Estimated Cost ₹0" without a form field. Progress Management and Cost Management are later modules.
- Decision: Planning stores no execution status and no progress. It shows "Not Started" and 0% read-only until Progress Management supplies them. A sub-activity has an optional estimated cost in INR, `DECIMAL(15,2)` like project value (DEC-006), entered in the Sub Activity form (a field Figma does not have). An activity shows the sum of its sub-activities.
- Alternatives considered: Setting status and progress by hand here (Progress Management would have to take them over). Leaving the cost out (the review dialog shows it).
- Consequences/trade-offs: Until Progress Management exists every sub-activity shows Not Started and 0%. Cost Management may read the estimated cost or replace it.

## DEC-045: A plan has two levels, and every activity has a permanent code

- Status: Accepted
- Date: 2026-12-07
- Context: Figma shows activities ("1. Project Planning") with sub-activities ("1.3 Site Visit"), and the drawer shows "ACT-003". Later modules (tasks, progress, daily reports) and the Excel import need identifiers that do not change.
- Decision: A plan has activities and sub-activities, nothing deeper. An activity is a named group; its dates and cost are computed from its sub-activities. Every activity and sub-activity gets a code `ACT-001`… per project from one counter, never reused after a delete. The outline number ("1.3") is the current position and is not stored. A project has at most 200 activities and 2,000 sub-activities, loaded whole in one request.
- Alternatives considered: Any depth (Figma shows two). Outline numbers as the only identifier (they change on every reorder). Separate counters for the two levels (two code styles for one concept).
- Consequences/trade-offs: Codes have gaps after deletes. Later modules link to sub-activities by id and show their code. Raising the limits later needs a check of the response size and of the cycle check's time.

## DEC-046: A sub-activity's own save may not break its predecessors; a predecessor's save is never refused

- Status: Accepted
- Date: 2026-12-07
- Context: The product owner approved the contract's conflict rules (C1) and clarified them. DEC-041 refused nothing; the product owner wants a planner who sets a sub-activity's own dates or predecessors to respect them, while a predecessor can still move freely.
- Decision:
  - The lag counts working days, Monday to Saturday, like the dates.
  - When a predecessor's dates change so that a successor no longer fits, the predecessor's save is accepted, the successor is not moved, and the successor is shown as a conflict: red on the Gantt and flagged in the list, the form and the drawer.
  - A sub-activity's own save is refused (422) when its own dates would break one of its predecessors. The message is under the date to fix and names the predecessor, its type and the earliest allowed date ("ACT-002 (FS) needs this to start on or after 15 Oct 2026").
  - The earliest date per dependency type is the shared `dependencyLimit` (contract C1), used by the API, the form and the conflict flags.
- Alternatives considered: Refusing nothing (DEC-041 as written: a planner could save dates that break the plan on purpose). Refusing a predecessor's save too (moving a predecessor would need every successor moved first). Moving successors by themselves (silent bulk changes to approved plans).
- Consequences/trade-offs: A plan can still hold conflicts, but only ones caused by a predecessor moving later. Which own saves are checked is assumption C9 in the planning spec. Excel import rows are own saves too (build stage 3).
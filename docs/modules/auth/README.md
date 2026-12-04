# Auth (authentication, authorization and onboarding)

Status: Stage 1 (Align) approved by the product owner on 2026-12-04. Decisions that affect other modules are in [DECISIONS.md](../../DECISIONS.md) (DEC-002 to DEC-011). Terms are in [GLOSSARY.md](../../../GLOSSARY.md).

## Purpose and users

Lets a person create an account, verify their email, set up their profile and organization, create a first project and reach the dashboard. It also gives every later module the same login, active organization and permission checks.

Users: someone new who sets up an organization, and returning users of any role.

## Scope

### In scope

- Sign up, email verification (code, resend, change email before verification)
- Log in, "Remember this device", token refresh, log out, log out from all devices
- Forgot and reset password
- Onboarding: profile, organization, "organization is ready" screen
- Projects: create and list only
- Default roles and permissions, and the permission check other modules use
- "Continue with Google" and "Continue with Apple" as dummy buttons

### Out of scope

- Working Google and Apple sign-in
- Team invitations, and the admin screens for members, roles and permissions
- Change password and changing a verified email (no Figma screens)
- An organization switcher, and creating a second organization in the UI
- Viewing, editing or deleting one project, per-project teams, and the dashboard's data
- Deleting users, organizations or projects
- A list of signed-in devices

## User workflows

1. **New user:** sign up > verify email > profile > organization > organization is ready > create project > dashboard.
2. **Returning user:** log in > select project > dashboard.
3. **Resume:** after login, someone who left midway goes to the first unfinished step, checked in this order:
   1. email not verified: verify email
   2. profile not complete: profile
   3. no organization: create organization
   4. otherwise: select project
4. **"Back to home"** on the "organization is ready" screen goes to the project list, which shows an empty state when there are no projects.
5. **Header "X":** logs out. Onboarding progress is kept.
6. **Forgot password:** enter email > receive a link > set a new password > success > log in.

Onboarding is finished once the user has an organization. Creating a project is optional.

## Business rules

### Account and names

- A user's email is unique across the whole system, stored in lower case.
- Sign up asks for one full name (max 100 characters). Only the first and last name are stored: the last word becomes the last name and the rest the first name. A one-word name leaves the last name empty.
- The profile form is prefilled with both. First name, last name and phone are required there; photo, display name, job title and department are optional.
- Without a display name, the user is shown as "First Last".
- Job title and department belong to the user, not to a membership.
- A user is active or blocked. A blocked user cannot log in, and a session that is already open stops working on its next request.

### Passwords

- At least 8 characters with at least one letter and one number, and at most 72 bytes (the bcrypt limit).
- Repeated failed logins are rate limited. The account itself is never locked.

### Email verification

- The code has 6 digits and is valid for 10 minutes, with at most 5 wrong attempts per code.
- A new code can be requested after 60 seconds, at most 5 codes per hour. Only the newest code works.
- Codes are stored only as a hash keyed with a server secret (HMAC). A plain hash of 6 digits can be reversed by trying every value.
- Sign up starts a limited session that can only verify, resend, change the email or log out.
- Signing up with, or changing the email to, an address of another account replaces that account only if it was never verified. Its password, codes, links and sessions stop working at once. A verified or blocked account is never replaced: the email field shows a message.
- The limits on new codes count per user and per address.

### Password reset

- An emailed link, valid for 30 minutes, that works once. Only a hash of its token is stored.
- The reply to "forgot password" is the same whether or not the account exists.
- A successful reset logs the user out on every device.

### Sessions

- With "Remember this device": 30 days. Without it: until the browser closes, and at most 24 hours. Both are counted from login; activity does not extend them.
- The refresh token is replaced each time it is used, and only its hash is stored. Using an old one ends that session. Use within 10 seconds of the replacement is allowed, because two tabs may refresh at the same moment.
- "Log out from all devices" ends every session. An access token that was already issued can work for up to 15 more minutes.
- IP address and browser are not stored.
- An expired code, link or session is refused at once, whether or not the cleanup has run. An access token never outlives its session.

### Organizations

- A user can belong to several organizations, through a membership with exactly one role in each.
- The user who creates an organization is its owner and a Super Administrator. An organization always keeps at least one Super Administrator.
- Login opens the organization used last.
- Required: name, type, business email, contact number, country, state, city, street address. Optional: logo, website.
- Name, business email and contact number do not have to be unique.
- Each organization has a public ID such as `ORG-000124`, and is active or suspended. Members of a suspended organization can log in, but every request for it is refused with a clear message.
- "Cloud region" on the "organization is ready" screen is display text from configuration. It is not stored.
- The "Verified Enterprise" badge is not shown, because nothing verifies an organization.

### Roles and permissions

| Role | Can do |
| ---- | ------ |
| Super Administrator | Everything |
| Administrator | Everything except managing Super Administrators and transferring ownership |
| Project Manager | View, create and edit projects; view members |
| Member | View projects |

- These four are built in and shared by all organizations. The schema must allow custom roles per organization later.
- "Project Director" and "Project Lead" in Figma are job titles, not roles.
- The permission names are in [db.md](db.md#permissions-and-roles-for-the-seeder).

### Projects

- Everyone in the organization with permission to view projects sees all of its projects.
- Required: name, type, location, value, start date, expected completion. Optional: description (max 500 characters).
- The code is generated (`PRJ-001`, then up to `PRJ-999`, `PRJ-1000` and so on), and is counted and unique per organization.
- The value is more than 0 and is stored with its currency. Only INR is accepted for now.
- A project remembers who created it. The server sets this from the logged-in user, never from the request.
- Expected completion cannot be before the start date.
- A new project has status Planning and 0% progress.
- "N Active Projects" counts every project that is not Completed or Cancelled. Figma's "Active" badge means In Progress.
- The open project is kept in the URL, not in the database.

### Images

- Profile photo and organization logo: JPG, PNG or WebP, up to 5 MB. SVG is not accepted because it can carry scripts, so the logo help text differs from Figma.

### Fixed lists

Defined once in `shared/`. No lookup tables.

| List | Values |
| ---- | ------ |
| Organization type | Company, Partnership, Sole Proprietorship, Government Body, Non-Profit, Other |
| Department | Operations, Management, Engineering, Planning, Procurement, Finance, Quality & Safety, Human Resources, Administration, Other |
| Project type | Residential, Commercial, Industrial, Infrastructure, Mixed Use, Other |
| Project status | Planning, In Progress, On Hold, Completed, Cancelled |
| Country and dial code | ISO 3166 list, default India (+91) |

State and city are free text.

### Google and Apple

- Both buttons are dummies for now: they are shown as in Figma, and a click shows a short "not available yet" message.
- There is no linked-identities table yet; it is added when sign-in with Google and Apple is built. The user's password may be empty in the database, so social-only users fit later.
- Rules for when they are built: link to an existing account only if the provider confirms the email is verified. If the local account was never verified, remove its password and sessions first. A social-only user has no password and adds a phone number on the profile step.

## Data

- Entities: user, organization, membership, role, permission, session (refresh token), email verification code, password reset, project. Tables: [db.md](db.md).
- Data owner: this module. `projects` moves to the projects module when it starts.
- Personal data: names, email, phone, photo, job title, department.
- Nothing can be deleted through the app, except that an account that was never verified can be replaced. The database refuses to delete a user or organization that still has business records. A daily script deletes codes, reset links and sessions 30 days after they expired or were revoked.

## Interfaces

- The endpoint table and schemas are written in Stage 4.
- The access token carries the user ID and active organization ID, without roles. Each request checks the user's status, membership and permissions in the database (DEC-002).

## UI/design references

Figma file `TKk31QpP5IXexPwBUrNs8v`: login flow `2019:120233`, onboarding `2019:120594`, dashboard `2019:34150`. The page registry is [figma.md](figma.md).

## Dependencies

- MySQL 8.0.16 or newer.
- An SMTP account. Its settings are in `backend/.env` (DEC-005).
- Nodemailer, installed with the first email ticket.

## Acceptance criteria

- [ ] A new user can go from sign up to the dashboard, and can leave at any step and resume there.
- [ ] A returning user can log in, pick a project and reach the dashboard.
- [ ] Every limit above (code, resend, reset link, sessions) is enforced and tested at its boundary.
- [ ] A user can never read or change data of an organization they do not belong to.
- [ ] Blocking a user, or changing their role, takes effect on their next request.
- [ ] Passwords, codes, reset tokens and refresh tokens are never stored or logged in plain text.
- [ ] Every validation message is the same in the API response, the form and on screen.

## Tests and verification

Listed in `docs/execution/auth/TEST-CASES.md`. Tests never send real email.

## Open questions and assumptions

- Design gaps and their approved answers are in [figma.md](figma.md).

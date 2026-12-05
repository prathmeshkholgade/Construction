# Auth (authentication, authorization and onboarding)

Status: scope, database and API contract (stages 1 to 4) approved by the product owner on 2026-12-04. Decisions that affect other modules are in [DECISIONS.md](../../DECISIONS.md) (DEC-002 to DEC-012). Terms are in [GLOSSARY.md](../../../GLOSSARY.md).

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
- An organization switcher, and creating a second organization in the UI. The switcher is future work for when invitations exist; until then a member of a suspended organization sees a clear screen with "Log out" (DEC-013)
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
- Each organization has a public ID such as `ORG-000124`, and is active or suspended. Members of a suspended organization can log in, but every request for it is refused with a clear message. A refresh keeps the suspended organization: it never switches by itself (DEC-013).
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

**Contract approved by the product owner on 2026-12-04.** Schemas, messages, lists and limits are in `shared/` and tested there. Built so far: sign up, verify email, resend the code, change email, the profile with a photo, the organization with a logo, forgot and reset password, the permission check, log in, log out, refresh and log out from all devices.

### Endpoints

All paths start with `/api`. Bodies are JSON, except the two forms with an image, which are `multipart/form-data`. "Session" is the [session object](#session-object).

`/auth` needs no access token. `/account` is the logged-in user's own data.

| Method and path | Who | Body (shared schema) | Success | Errors besides 422 |
| --- | --- | --- | --- | --- |
| POST `/auth/signup` | Anyone | `signUpSchema` | 201 Session, cookie, code emailed | 429. Email taken is a 422 on `email` |
| POST `/auth/login` | Anyone | `loginSchema` | 200 Session, cookie | 401 `INVALID_CREDENTIALS`, 403 `ACCOUNT_BLOCKED` (only with the right password), 429 |
| POST `/auth/refresh` | Refresh cookie | none | 200 Session, new cookie | 401 `SESSION_ENDED` if the cookie is refused, 401 `UNAUTHORIZED` without one |
| POST `/auth/logout` | Refresh cookie | none | 200 `null`, cookie cleared. Also when the session had already ended | |
| POST `/auth/password/forgot` | Anyone | `forgotPasswordSchema` | 200 `null`, always the same | 429 |
| POST `/auth/password/check-link` | Link | `resetLinkSchema` | 200 `null`: show the form | 400 `RESET_LINK_INVALID`, 429 |
| POST `/auth/password/reset` | Link | `resetPasswordSchema` | 200 `null`. Every session ends | 400 `RESET_LINK_INVALID`, 429 |
| POST `/account/logout-all` | Logged in | none | 200 `null`, cookie cleared | |
| POST `/account/email/verify` | Not verified | `verifyEmailSchema` | 200 Session | 409 `EMAIL_ALREADY_VERIFIED`. A wrong, expired or used-up code is a 422 on `code` |
| POST `/account/email/resend` | Not verified | none | 200 `{ resendInSeconds }` | 409 `EMAIL_ALREADY_VERIFIED`, 429 |
| PATCH `/account/email` | Not verified | `changeEmailSchema` | 200 Session, code emailed | 409 `EMAIL_ALREADY_VERIFIED`, 429. Email taken is a 422 on `email` |
| PUT `/account/profile` | Verified | `profileSchema`, file `photo` | 200 Session | |
| GET `/account/photo` | Verified | none | 200 image | 404 |
| POST `/organizations` | Verified, with a profile | `createOrganizationSchema`, file `logo` | 201 `{ organization, session }`. The session has a new access token for this organization | 403 `PROFILE_INCOMPLETE`, 409 `ORGANIZATION_EXISTS` |
| GET `/organizations/current` | Any membership | none | 200 Organization, with the role of the user who asks | 403 `ORGANIZATION_SUSPENDED`: the frontend shows the suspended screen (DEC-013) |
| GET `/organizations/current/logo` | Any membership | none | 200 image | 404 |
| GET `/projects` | `projects.view` | Query: `listProjectsQuerySchema` | 200 list of Project, newest first. `meta`: `{ page, pageSize, total, activeCount }` | |
| POST `/projects` | `projects.create` | `createProjectSchema` | 201 Project | |
| GET `/projects/:id` | `projects.view` | Params: `idParamsSchema` | 200 Project | 404, also for a project of another organization |

- Success and error bodies have the shapes in `.claude/rules/backend.md` and `.claude/rules/validation.md`.
- A 429 has a `Retry-After` header. For codes its message is `authMessages.waitForCode` or `authMessages.tooManyCodes`.
- `POST /organizations` refuses a user who already has a membership. This stops a double click from creating two organizations, and the UI offers only one. It is lifted when an organization switcher is built. The new access token expires when the one used for the request does, so it cannot outlive the session.
- `POST /account/email/verify`: the fifth wrong attempt already gets `noAttemptsLeft`. Without a code for the current address the answer is `expired`. The new access token ends with the old one, as above.
- `GET /projects/:id` is needed when the dashboard is opened from its URL. It returns the same data as the list.
- `POST /auth/password/check-link` is a POST, so that the token does not appear in server logs.

### Session object

Every answer that changes who the user is, or where they are in the onboarding, returns it.

| Key | Content |
| --- | --- |
| `accessToken` | For the `Authorization: Bearer` header. Kept in memory only |
| `user` | `id`, `email`, `firstName`, `lastName`, `displayName`, `name` (the display name, or "First Last"), `phoneCountry`, `phoneNumber`, `jobTitle`, `department`, `photoPath` or null |
| `nextStep` | `verify_email`, `profile`, `organization`, or null when onboarding is finished (`ONBOARDING_STEPS`) |
| `resendInSeconds` | Only with `verify_email`: seconds until a new code can be requested |
| `organization` | The active organization: `id`, `publicId` (`ORG-000124`), `name`, `logoPath`, `role`. Null if there is none, or if all are suspended |
| `permissions` | Permission names in the active organization, such as `projects.create`. The UI uses them to hide buttons; the API always checks again |

**Organization:** `id`, `publicId`, `name`, `type`, `status`, `businessEmail`, `ownerName`, `logoPath`, `role` (of the user who asks), `createdAt`.

**Project:** `id`, `code` (`PRJ-001`), `name`, `type`, `location`, `value` (text such as `"250000000.00"`, so it stays exact), `currency`, `startDate`, `expectedCompletionDate`, `description`, `status`, `progressPercent`, `createdAt`. The creator is stored but not returned, because no screen shows it.

Types and statuses are the stored values. The UI shows their labels from `shared/`.

### Images

- A form with an image is one request: either everything is saved or nothing. A wrong image is a 422 on `photo` or `logo`, with the message of `checkImage`.
- The API also reads the first bytes of the file, because the type that a browser sends can be false.
- `removePhoto` deletes the photo. If a new photo is sent too, the new one is used.
- `photoPath` and `logoPath` are paths below `/api` that need the access token, so the frontend loads them with the Axios client. They change when the image does.

### Authorization contract for every module

The access token carries the user ID and the active organization ID, without roles. Each request reads the rest from the database (DEC-002).

| Middleware | Lets through | Sets |
| --- | --- | --- |
| `requireVerifiedEmail`, `requireCompleteProfile` (after `authenticate`) | A verified user; with the second, one who also completed the profile (else 403 `PROFILE_INCOMPLETE`) | nothing |
| `authenticate` | A valid token of a user who exists and is not blocked | `req.auth.user`, `req.auth.tokenExpiresAt`, and `req.auth.tokenOrganizationId` for `authorize` only |
| `requireVerifiedEmail` (after `authenticate`) | A verified user | |
| `authorize('projects.create')` (after `authenticate`) | A verified user whose role in the active organization has this permission | `req.auth.organizationId`, `req.auth.permissions` |
| `authorize()` | The same, for any role | The same |

- Permission names come from `PERMISSIONS` in `shared/`. Routes never check a role name.
- Services take the organization from `req.auth.organizationId`, never from the request, and use it in every query. Data of another organization is a 404.
- A token without an organization, or for one the user does not belong to, gets 403 `ORGANIZATION_REQUIRED`, also when the user has another membership. The check never switches organization by itself: the frontend refreshes the session, which opens the last used one. If all of the user's organizations are suspended, the answer is 403 `ORGANIZATION_SUSPENDED` (AUTH-008).

The first problem decides the answer:

| Order | Problem | Answer |
| --- | --- | --- |
| 1 | No token, a bad or expired one, or a deleted or blocked user | 401 `UNAUTHORIZED` |
| 2 | Email not verified | 403 `EMAIL_NOT_VERIFIED` |
| 3 | No membership | 403 `ORGANIZATION_REQUIRED` |
| 4 | The active organization is suspended, or all of the user's are | 403 `ORGANIZATION_SUSPENDED` |
| 5 | Permission missing | 403 `FORBIDDEN` |

```json
{ "success": false, "error": { "code": "FORBIDDEN", "message": "You do not have permission to do this" } }
```

On a 401 outside `/auth`, the frontend refreshes once and repeats the request. If that fails, it shows the login page with `authMessages.sessionEnded`.

### Rate limits

Besides the limits on codes and links in the business rules. They are counted in the memory of the API process, so they start again when it restarts.

| Request | Limit |
| --- | --- |
| Login, failed | 10 per email and IP address in 15 minutes, and 100 per IP address |
| Sign up | 20 per IP address in an hour |
| Forgot password | 20 per IP address in an hour |
| Check link and reset password | 20 per IP address in 15 minutes |

### Settings to add with the APIs

`APP_URL` (the web address in reset links), with the password reset. `VERIFICATION_CODE_SECRET` (the HMAC key of the codes) was added with sign up. `JWT_REFRESH_SECRET` and `JWT_REFRESH_EXPIRES_IN` are gone: refresh tokens are random values, and the two session lengths are fixed rules.

## UI/design references

Figma file `TKk31QpP5IXexPwBUrNs8v`: login flow `2019:120233`, onboarding `2019:120594`, dashboard `2019:34150`. The page registry is [figma.md](figma.md).

## Dependencies

- MySQL 8.0.16 or newer.
- An SMTP account. Its settings are in `backend/.env` (DEC-005).
- Nodemailer. `MAIL_DRIVER=smtp` sends real email. `MAIL_DRIVER=file` writes emails to `MAIL_DIR`: always in tests, possible in development, refused in production.

## Acceptance criteria

Ticked by AUTH-016 on 2026-12-05, with the tests that prove each one ([TEST-CASES.md](../../execution/auth/TEST-CASES.md)).

- [x] A new user can go from sign up to the dashboard, and can leave at any step and resume there. AUTH-TC-238, 052, 138
- [x] A returning user can log in, pick a project and reach the dashboard. AUTH-TC-238, 191, 225
- [x] Every limit above (code, resend, reset link, sessions) is enforced and tested at its boundary. Codes: AUTH-TC-067, 074, 088; reset links: AUTH-TC-098, 100, 103; sessions: AUTH-TC-039, 057, 058, 059; logins: AUTH-TC-043
- [x] A user can never read or change data of an organization they do not belong to. AUTH-TC-239, 145, 147, 184, 197, 214, 226
- [x] Blocking a user, or changing their role, takes effect on their next request. AUTH-TC-240, 241, 044, 109, 165
- [x] Passwords, codes, reset tokens and refresh tokens are never stored or logged in plain text. AUTH-TC-012, 039, 040, 045, 064, 069, 094
- [x] Every validation message is the same in the API response, the form and on screen. The "Validation parity" and "Field coverage" tables of TEST-CASES.md

## Tests and verification

Listed in `docs/execution/auth/TEST-CASES.md`. Tests never send real email.

## Open questions and assumptions

- Design gaps and their approved answers are in [figma.md](figma.md).

Choices in the contract, approved by the product owner on 2026-12-04:

1. The numbers under [rate limits](#rate-limits).
2. A user can create one organization for now.
3. "Forgot password" also works for an account that is not verified. A reset does not verify the email.
4. "Your account is blocked" is shown only after the right password, so nobody can find out which accounts are blocked.
5. The country list has the 242 ISO countries and territories with a dial code. It leaves out uninhabited ones, such as Antarctica, and Kosovo, which has no official ISO code.
6. "Log out from all devices" has an API but no button, because no Figma screen has one.
7. Cloud region: the tile is hidden until the product owner supplies the text. Figma's "US-East (Virginia) · Multi-Tenant Dedicated" may not be true, because hosting is not decided.
8. A website must be a full address with `http://` or `https://`.
9. `GET /projects/:id` is added, although a page to view a project is out of scope. The dashboard needs the project's name and code when it is opened from its URL.

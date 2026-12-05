# Architecture

## Current state

Project foundation only: tooling, shared validation, API skeleton, React skeleton and tests, plus the tables and models of the first module, `auth` ([SCHEMA.md](database/SCHEMA.md)). The first feature is the login and logout API.

## Technology stack

Confirmed on 2026-12-04, see DEC-001 in [DECISIONS.md](DECISIONS.md) and the library list in [DEPENDENCIES.md](DEPENDENCIES.md).

## Repository layout

```
shared/     Joi schemas, messages, error codes, limits (@construction/shared)
backend/    Express API. Layout: .claude/rules/backend.md
frontend/   React app. Layout: .claude/rules/frontend.md
e2e/        Playwright tests
docs/       Project docs, module specs, tickets
```

## Request flow

1. A page dispatches a thunk from `slices/`. The thunk calls a function in `services/`, which uses the one Axios client. Its interceptor adds the Bearer token.
2. Vite proxies `/api` to the backend in development.
3. Express: logging, helmet, CORS, JSON and cookie parsing, then route -> `authenticate`/`authorize` -> `validate` -> controller -> service -> repository -> MySQL.
4. Errors go through one error handler, in the shape defined in `.claude/rules/validation.md`. The service layer of the frontend turns them into `{ status, code, message, fields }` with `toApiError`.
5. On a 401 the Axios client calls `POST /api/auth/refresh` once, shared by all waiting requests, and retries. On a 403 `EMAIL_NOT_VERIFIED` or `ORGANIZATION_REQUIRED` it also refreshes once, because the `nextStep` in the store may be out of date (see [Auth](#auth)).

`backend/src/modules/health` and `frontend/src/slices/healthSlice.js` show the full path and are the example to copy.

## Auth

The contract, with the session object and the middlewares, is in [modules/auth/README.md](modules/auth/README.md#interfaces).

- Built: sign up with an email code, log in, refresh, log out and log out from all devices, and the checks below. The access token carries the user ID and the active organization ID, without roles (DEC-002).

### Checks on every request (AUTH-008)

Routes ask for a permission name from `PERMISSIONS` in `shared/`, never for a role (DEC-012).

```js
router.post('/', authenticate, authorize(PERMISSIONS.projectsCreate), validate(...), asyncWrap(...));
router.get('/current', authenticate, authorize(), asyncWrap(...)); // any role
router.post('/verify', authenticate, requireVerifiedEmail, asyncWrap(...)); // no organization needed
```

- `authenticate` (`middlewares/authenticate.js`): reads the user, one query. A missing, bad or expired token, or a deleted or blocked user, is a 401 `UNAUTHORIZED`. It also keeps the token's organization as `req.auth.tokenOrganizationId`, which only `authorize` reads.
- `requireVerifiedEmail` (`middlewares/requireVerifiedEmail.js`): 403 `EMAIL_NOT_VERIFIED` for a user who has not verified the email.
- `authorize(permission)` and `authorize()` (`middlewares/authorize.js`): one more query (`modules/auth/authorization.repository.js`) reads every membership of the user with its organization's status, and the permission names of the role in the token's organization. Nothing is cached, so a changed role, a removed membership, a suspended organization or a blocked user counts on the next request with the same token. It sets `req.auth.organizationId` and `req.auth.permissions`. Services use `req.auth.organizationId` in every query, never an ID from the request.
- An unknown permission name throws when the route is defined, so the API does not start.
- The first problem decides the answer: 401 `UNAUTHORIZED`, 403 `EMAIL_NOT_VERIFIED`, 403 `ORGANIZATION_REQUIRED` (no membership in the token's organization, or none at all), 403 `ORGANIZATION_SUSPENDED` (the token's organization is suspended, or the token has none and all of the user's are), 403 `FORBIDDEN` (the role lacks the permission).

In the frontend:

- `usePermission(name)` (`hooks/usePermission.js`) and `<Can permission={name} fallback={...}>` (`components/auth/Can.jsx`) show or hide a part of a page with the `permissions` of the session. This is only for the screen: the API checks again.
- `setupInterceptors`: a 403 `EMAIL_NOT_VERIFIED` or `ORGANIZATION_REQUIRED` refreshes the session once. If the new session has a `nextStep`, the request fails and `ProtectedRoute` leads the user to `startPath(nextStep)`. If it has none (another organization was opened), the request is repeated once. `ORGANIZATION_SUSPENDED` and `FORBIDDEN` go to the page, which shows the message of the error.
- `ProtectedRoute` leads a logged-in user with an unfinished onboarding step to that step's page.

## Module boundaries and ownership

Shared foundations and their owner: `DEPENDENCIES.md` and `.claude/rules/parallel-work.md`.

## Environment variables (names only)

`backend/.env` (copy of `backend/env.example`), validated at startup in `backend/src/config/env.js`:

- `NODE_ENV`, `PORT`, `LOG_LEVEL`
- `CORS_ORIGINS`: allowed web origins, separated by commas
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `DB_NAME_TEST`: must end with `_test`
- `JWT_ACCESS_SECRET`: at least 32 characters
- `JWT_ACCESS_EXPIRES_IN`
- `BCRYPT_ROUNDS`
- `UPLOAD_DIR`: folder for uploaded files, never served directly. Images go through `middlewares/uploadImage.js` (type, size and first bytes, with the messages of `checkImage`) and are sent back only by a route that checks access, with `utils/uploads.js`. Tests use a folder per Jest worker and E2E a temporary folder
- `APP_URL`: the address of the web app, for the links in emails. Required in production
- `VERIFICATION_CODE_SECRET`: at least 32 characters, the key for the hashes of email codes
- `MAIL_DRIVER` (`smtp`, or `file` to write emails to `MAIL_DIR`), `MAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`: email (DEC-005)

Frontend (optional): `VITE_API_BASE_URL`, default `/api`. Per worktree: `.env.worktree`, see [execution/README.md](execution/README.md).

## Environments

| | Web | API | Database |
| --- | --- | --- | --- |
| Development (`npm run dev`) | 5173 | 5000 | `DB_NAME` |
| E2E (`npm run test:e2e`) | 5174 | 5100 | `DB_NAME_TEST` |

Production hosting is not decided.

## Scheduled jobs

| Job | Command | When | What it does |
| --- | ------- | ---- | ------------ |
| Delete expired login data (AUTH-015) | `npm run cleanup -w backend` | Once a day | Deletes verification codes, reset links and sessions (with their refresh tokens) 30 days after they expired or were revoked. Never an active session. Logs only the numbers deleted; exit code 1 on failure |

- The hosting has to schedule it (for example cron or the host's scheduled tasks); nothing in the app runs it. Until it runs, nothing is accepted that should not be: expired items are refused at once (`docs/modules/auth/db.md`, "Expiry and cleanup").
- It uses the database of `NODE_ENV` and the same `backend/.env` as the API: in production set `NODE_ENV=production`. It deletes rows, so do not run it on a development or shared database without asking its owner. Two runs at the same time do no harm.

## Architecture constraints

- MySQL 8.0.16 or newer, not MariaDB. The API checks this and refuses to start otherwise.
- The access token stays in Redux memory, never in browser storage.

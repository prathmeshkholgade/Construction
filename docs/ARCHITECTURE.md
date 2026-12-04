# Architecture

## Current state

Project foundation only: tooling, shared validation, API skeleton, React skeleton and tests, plus the tables and models of the first module, `auth` ([SCHEMA.md](database/SCHEMA.md)). No feature yet.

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
5. On a 401 the Axios client calls `POST /api/auth/refresh` once, shared by all waiting requests, and retries.

`backend/src/modules/health` and `frontend/src/slices/healthSlice.js` show the full path and are the example to copy.

## Auth contract the auth module must meet

The foundation assumes the following. The endpoint does not exist yet.

- `POST /api/auth/refresh` reads the httpOnly `refresh_token` cookie and returns `{ success: true, data: { user, accessToken } }`.
- `user` has `id` and `roles` (an array of role names). The access token carries the user id (`sub`) and `roles`.

**Will change (DEC-002, not built yet):** the access token will carry the user ID and the active organization ID without roles, and routes will check permissions in the database. The new contract, with the session object and the middlewares, is in [modules/auth/README.md](modules/auth/README.md#interfaces). The code above still works with global roles until the auth APIs are built.

## Module boundaries and ownership

Shared foundations and their owner: `DEPENDENCIES.md` and `.claude/rules/parallel-work.md`.

## Environment variables (names only)

`backend/.env` (copy of `backend/env.example`), validated at startup in `backend/src/config/env.js`:

- `NODE_ENV`, `PORT`, `LOG_LEVEL`
- `CORS_ORIGINS`: allowed web origins, separated by commas
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `DB_NAME_TEST`: must end with `_test`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`: two different values, at least 32 characters
- `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`
- `BCRYPT_ROUNDS`
- `UPLOAD_DIR`: folder for uploaded files, never served directly
- `MAIL_DRIVER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`: email (DEC-005). Not read by the code yet; `env.js` will validate them with the first email ticket

Frontend (optional): `VITE_API_BASE_URL`, default `/api`. Per worktree: `.env.worktree`, see [execution/README.md](execution/README.md).

## Environments

| | Web | API | Database |
| --- | --- | --- | --- |
| Development (`npm run dev`) | 5173 | 5000 | `DB_NAME` |
| E2E (`npm run test:e2e`) | 5174 | 5100 | `DB_NAME_TEST` |

Production hosting is not decided.

## Architecture constraints

- MySQL 8.0.16 or newer, not MariaDB. The API checks this and refuses to start otherwise.
- The access token stays in Redux memory, never in browser storage.

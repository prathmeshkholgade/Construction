# Backend Rules (Node.js + Express)

## Layout (per module)
```
backend/src/modules/<module>/
  <module>.routes.js       # Express router: paths, auth, validate(schema), controller
  <module>.controller.js   # HTTP only: read req, call service, send response
  <module>.service.js      # business rules, transactions; no req/res, no direct Sequelize queries
  <module>.repository.js   # every Sequelize call; services never import models
  __tests__/               # unit (service) + integration (supertest) tests
backend/src/models/        # Sequelize models (one file per table, `define<Model>(sequelize)`), registered in models/index.js
backend/src/migrations/    # sequelize-cli migrations, CommonJS `.cjs` (package is ESM)
backend/src/seeders/       # sequelize-cli seeders, `.cjs`, synthetic data only
backend/src/middlewares/   # validate, authenticate/authorize, errorHandler, notFound, rateLimiter
backend/src/config/        # env.js (Joi-validated env), database.cjs (shared by app and sequelize-cli), sequelize.js
backend/src/scripts/       # jobs run outside the server, such as cleanupLoginData.js (docs/ARCHITECTURE.md, "Scheduled jobs")
backend/src/utils/         # ExpressError, jwt (access token), tokens (createToken/hashToken), inTransaction (READ COMMITTED + retry), password (bcrypt), cookies, asyncWrap, responseHandler (sendSuccess/sendError), logger
backend/src/routes/index.js  # mounts module routers under /api
backend/src/app.js         # createApp(): builds the app (no listen), used by tests
backend/src/server.js      # connects DB, listens, graceful shutdown
```

## Auth (JWT)
- Access token: short-lived (`JWT_ACCESS_EXPIRES_IN`), returned in the JSON body, sent as `Authorization: Bearer`. `authenticate` reads the user on every request and sets `req.auth.user` and `req.auth.tokenExpiresAt`. Then `authorize(PERMISSIONS.x)` (or `authorize()` for any role) checks the membership, the organization and the permission in the database, and sets `req.auth.organizationId` and `req.auth.permissions`; `requireVerifiedEmail` is for routes that need no organization. Routes never check a role name (DEC-012, `docs/ARCHITECTURE.md`).
- Refresh token: a random value from `createToken()`; set it only as the httpOnly cookie `refresh_token` (`refreshCookieOptions`, path `/api/auth`). Store only `hashToken(token)` in the DB; rotate on every refresh and revoke on logout or when reuse is detected.
- Never put tokens or password hashes in responses or logs.

## Conventions
- Validation: `validate({ body, params, query })` middleware using schemas from `shared/`. Controllers receive already-parsed data (`req.validated`).
- Errors: throw `new ExpressError(code, { message?, fields? })` with a code from `ERROR_CODES` in `shared` (status comes from the code); a single error-handling middleware formats every response per `.claude/rules/validation.md`. Never send raw error messages or stacks to clients.
- Wrap every controller in its route with `asyncWrap(...)`. No `try/catch` in controllers; use it in a service only to turn an error into an `ExpressError`.
- Responses: controllers answer only with `sendSuccess(res, data, { status?, meta? })`. `sendError` is called only by the global `errorHandler`. Never call `res.json` directly.
- Success response shape: `{ "success": true, "data": ..., "meta"?: { page, pageSize, total } }`.
- Use Sequelize transactions for multi-row writes. Use parameterized queries only; no string-built SQL.
- Security baseline: `helmet`, CORS allow-list from env, rate limiting on auth routes, body-size limit, password hashing (bcrypt, at most 72 bytes: longer passwords are rejected by validation), authorization checked in the service or route layer, never only on the client.
- Config: read env once in `config/`, validate it with Joi, and fail fast on startup. Document variable names in `docs/ARCHITECTURE.md` and keep values in `backend/.env` (never committed); `backend/env.example` lists the names.
- Logging: structured logger (for example `pino`); never log passwords, tokens or full personal data.
- Pagination: `page`/`pageSize` query params validated in shared schemas, with a max page size.

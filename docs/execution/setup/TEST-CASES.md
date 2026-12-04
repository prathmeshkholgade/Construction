# Setup test cases

Tests of the project foundation (`SETUP.md` step 2b). One row per group of cases.

| ID | What is tested | Type | How it was tested | Expected result | Test file | Result (date) |
| -- | -------------- | ---- | ----------------- | --------------- | --------- | ------------- |
| SETUP-TC-001 | Pagination and id schemas: defaults, conversion, limits, every rule | unit | Valid, boundary and invalid values | Parsed value, or the exact shared message | `shared/src/schemas/__tests__/common.schema.test.js` | pass (2026-12-04) |
| SETUP-TC-002 | `validateSchema` reports nested fields | unit | Missing name, empty address.city | Dotted field paths | `shared/src/schemas/__tests__/common.schema.test.js` | pass (2026-12-04) |
| SETUP-TC-003 | GET /api/health, database up and down | integration, repository mocked | supertest | 200, or 503 without internal details | `backend/src/modules/health/__tests__/health.routes.test.js` | pass (2026-12-04) |
| SETUP-TC-004 | `validate` middleware | integration | Bad params, query and unknown body field | 422 shape with shared messages | `backend/src/middlewares/__tests__/middlewares.test.js` | pass (2026-12-04) |
| SETUP-TC-005 | Error handler | integration | Unknown route, bad JSON, large body, crash, duplicate, foreign key, lost database, rate limit | 404, 400, 413, 500, 409, 503 and 429 in the standard shape, without details | `backend/src/middlewares/__tests__/middlewares.test.js` | pass (2026-12-04) |
| SETUP-TC-006 | `authenticate` | integration | Valid, missing, malformed, expired, unsigned and refresh tokens | 200, or 401 | `backend/src/middlewares/__tests__/middlewares.test.js` | pass (2026-12-04) |
| SETUP-TC-007 | `authorize` | integration | Wrong role, right role | 403, 200 | `backend/src/middlewares/__tests__/middlewares.test.js` | pass (2026-12-04) |
| SETUP-TC-008 | Upload | integration | Hostile file name, large file, wrong type | Random safe name, or 422 on the file field | `backend/src/middlewares/__tests__/middlewares.test.js` | pass (2026-12-04) |
| SETUP-TC-009 | CORS | integration | Allowed and other origin | Header only for the allowed origin | `backend/src/middlewares/__tests__/middlewares.test.js` | pass (2026-12-04) |
| SETUP-TC-010 | Passwords, tokens, cookies, ExpressError | unit | bcrypt compare, 73-byte password, token mix-up | Match, rejection, error | `backend/src/utils/__tests__/utils.test.js` | pass (2026-12-04) |
| SETUP-TC-019 | `asyncWrap` | unit | Rejected promise, synchronous throw, success | Error passed to `next` once; `next` not called on success | `backend/src/utils/__tests__/asyncWrap.test.js` | pass (2026-12-04) |
| SETUP-TC-011 | Environment check, `_test` guard, MySQL version check | unit | Missing and weak values, wrong names, old versions | Clear error without printing values | `backend/src/config/__tests__/config.test.js` | pass (2026-12-04) |
| SETUP-TC-012 | Home and NotFound pages | unit | API up, API error and retry, no network, unknown URL | Shared message on screen | `frontend/src/pages/Home/__tests__/Home.test.jsx` | pass (2026-12-04) |
| SETUP-TC-013 | ProtectedRoute | unit | Visitor, wrong role, right role | Login, home, page | `frontend/src/routes/__tests__/ProtectedRoute.test.jsx` | pass (2026-12-04) |
| SETUP-TC-014 | Axios refresh on 401 | unit | Two requests at once, failed refresh, repeated 401 | One refresh and a retry, session cleared, no loop | `frontend/src/services/__tests__/setupInterceptors.test.js` | pass (2026-12-04) |
| SETUP-TC-015 | Form fields and server errors | unit | Invalid input, valid input, API field errors | Exact message under the right field, or in the form alert | `frontend/src/components/form/__tests__/form.test.jsx` | pass (2026-12-04) |
| SETUP-TC-016 | App, API and database together | e2e | Open `/`, call /api/health, open `/nope` | API connected, Tailwind loaded, no console errors; 200; not-found page | `e2e/tests/smoke.spec.js` | pass (2026-12-04) |
| SETUP-TC-017 | Sequelize CLI | manual | Create databases, then create, run and undo an empty migration | All succeed; a test database name without `_test` is refused | - | pass (2026-12-04) |
| SETUP-TC-018 | `npm run dev` | manual | Start both apps and open http://localhost:5173 | API connected | - | pass (2026-12-04) |

The e2e rows and database creation ran against the developer's local MySQL 8.0. The migration and `npm run dev` rows ran against a temporary MySQL 8.0.45 instance.

## Not tested

- Real tables, models and transactions: none exist yet.
- `POST /api/auth/refresh`: the frontend was tested against a fake one; the auth module builds it.
- A real form in a browser: no page has a form yet, so form tests run in jsdom only.
- Production build behind a real web server.

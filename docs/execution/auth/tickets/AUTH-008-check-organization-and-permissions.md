# AUTH-008: Check organization and permissions on every request

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-002
- **Cites:** module spec "Authorization contract for every module", db.md "How the rules work" 5, 12, DEC-002, DEC-012
- **Figma:** none

## What to build

Every module can protect a request with one permission name. The check reads the role and permissions of the active organization each time, so a change works on the next request. Requests that are refused say why, so that the app can send the user to the right step.

## Acceptance criteria

- [x] authorize(permission) and authorize() replace the check on role names, and an unknown permission name stops the API at start
- [x] The answers come in the order of the contract: 401, EMAIL_NOT_VERIFIED, ORGANIZATION_REQUIRED, ORGANIZATION_SUSPENDED, FORBIDDEN; each is tested, also when several apply
- [x] Permissions: all four built-in roles are tested against all seven permissions
- [x] Changing a role, removing a membership, suspending the organization or blocking the user works on the next request with the same access token
- [x] A token for an organization the user does not belong to gives no access to it
- [x] The organization and permissions come from the database and never from the request
- [x] A request needs one query for this check
- [x] The app can show or hide a part by permission, and sends the user to the right step for each 403 code
- [x] ARCHITECTURE.md describes the new check, and nothing mentions the old one

## Out of scope

- Screens to manage members, roles or permissions
- Custom roles

## Verification

Built on 2026-12-05. Tests: AUTH-TC-109 to 120. Backend tests run against the ticket's own test database.

- `authorize(permission)` and `authorize()` are in `backend/src/middlewares/authorize.js`, `requireVerifiedEmail` in its own file. No route uses them yet; a test router proves them, as `middlewares.test.js` does.
- One query (`modules/auth/authorization.repository.js`) reads every membership of the user with its organization's status, and the permission names of the role in the token's organization only. A test counts the SQL statements of a request: `authenticate` 1, `authorize` 1 more, also when it refuses.
- `authenticate` also keeps the token's `organizationId` claim as `req.auth.tokenOrganizationId`. Only `authorize` reads it; services use `req.auth.organizationId`, which `authorize` sets after the check.
- Nothing is cached, so a changed role, a removed membership, a suspended organization and a blocked user count on the next request with the same token.
- Frontend: `usePermission(name)` and `<Can permission fallback>` show or hide a part. A 403 `EMAIL_NOT_VERIFIED` or `ORGANIZATION_REQUIRED` refreshes the session once (as for a 401). If the new session has a `nextStep`, the request fails and `ProtectedRoute` leads to `startPath(nextStep)`; if not, another organization was opened and the request is repeated once. `ORGANIZATION_SUSPENDED` and `FORBIDDEN` go to the page, which shows the error's message.
- `ProtectedRoute` now leads a logged-in user with an unfinished step to that step's page (the verify email step keeps its "change email" page). Before, only the verify email pages checked the step.
- `PROFILE_INCOMPLETE` exists in `shared/` but is not in the contract's order. `authorize` never answers it, and the frontend passes it to the page like any other 403.

Assumptions (the contract does not say). 1 and 2 were confirmed by the product owner on 2026-12-05 (DEC-013):

1. A token without an organization, or for an organization the user does not belong to (or that does not exist), gives 403 `ORGANIZATION_REQUIRED`, even when the user has another active membership. It never falls back to another organization: a new organization needs a new token from the refresh, which opens the last used one. The frontend's refresh on this code does exactly that.
2. In that case, if the user has memberships and all of them are suspended, the answer is 403 `ORGANIZATION_SUSPENDED` ("or all of the user's are" in the contract), so they are never sent to "create organization".
3. An unknown permission name is any value not in `PERMISSIONS`, also an empty string, other case, a role name or a number. `authorize()` without an argument means any role.

| ID | What | Type | How | Expected | File | Result |
| -- | ---- | ---- | --- | -------- | ---- | ------ |
| AUTH-TC-109 | Four built-in roles against seven permissions | integration | A member of each role calls a test route for each permission, then `authorize()` | 200 for exactly the permissions of the approved table, 403 `FORBIDDEN` for the others; `req.auth.organizationId` and the sorted `req.auth.permissions` are set | `backend/src/middlewares/__tests__/authorize.test.js` | pass (2026-12-05) |
| AUTH-TC-110 | Unknown permission and seeded names | unit + integration | `authorize('projects.delete')`, `''`, `'PROJECTS.VIEW'`, a role name, `7`; the `permissions` table | Each throws when the route is defined; every name in `PERMISSIONS` is in the table | `backend/src/middlewares/__tests__/authorize.test.js` | pass (2026-12-05) |
| AUTH-TC-111 | 401 first | integration | A blocked, unverified user without an organization; no token at all | 401 `UNAUTHORIZED` | `backend/src/middlewares/__tests__/authorize.test.js` | pass (2026-12-05) |
| AUTH-TC-112 | `EMAIL_NOT_VERIFIED` alone and with others | integration | Unverified Super Administrator; unverified without membership; unverified Member of a suspended organization asking for `projects.create`; `requireVerifiedEmail` with and without verification | 403 `EMAIL_NOT_VERIFIED` each time; a verified user without an organization passes `requireVerifiedEmail` | `backend/src/middlewares/__tests__/authorize.test.js` | pass (2026-12-05) |
| AUTH-TC-113 | `ORGANIZATION_REQUIRED` | integration | Verified user without membership; token without an organization for a Super Administrator | 403 `ORGANIZATION_REQUIRED` | `backend/src/middlewares/__tests__/authorize.test.js` | pass (2026-12-05) |
| AUTH-TC-114 | `ORGANIZATION_SUSPENDED` alone and with a missing permission | integration | Token's organization suspended; Member of a suspended one asking for `projects.create`; token without an organization when both of the user's are suspended | 403 `ORGANIZATION_SUSPENDED` | `backend/src/middlewares/__tests__/authorize.test.js` | pass (2026-12-05) |
| AUTH-TC-115 | `FORBIDDEN` alone | integration | Member asks for `projects.create` | 403 `FORBIDDEN` | `backend/src/middlewares/__tests__/authorize.test.js` | pass (2026-12-05) |
| AUTH-TC-116 | Changes count on the next request with the same token | integration | Member to Project Manager and back; membership removed; organization suspended and active again; user blocked | 403 then 200 then 403; `ORGANIZATION_REQUIRED`; `ORGANIZATION_SUSPENDED` then 200; 401 | `backend/src/middlewares/__tests__/authorize.test.js` | pass (2026-12-05) |
| AUTH-TC-117 | The organization comes from the token and the database only | integration | Token for another user's organization or one that does not exist; `?organizationId=`, `?role=` and `X-Organization-Id` of another organization; a user who is Member in one organization and Super Administrator in another | 403 `ORGANIZATION_REQUIRED`; the request's values are ignored (403 `FORBIDDEN`, own organization in `req.auth`); only the token's organization's role counts | `backend/src/middlewares/__tests__/authorize.test.js` | pass (2026-12-05) |
| AUTH-TC-118 | One query for the check | integration | Count SQL statements through Sequelize's logging, for a user with two memberships, allowed and refused | `authenticate` alone 1; with `authorize` 2 | `backend/src/middlewares/__tests__/authorize.test.js` | pass (2026-12-05) |
| AUTH-TC-119 | Each 403 leads to the right step | component (MSW) | `EMAIL_NOT_VERIFIED` and `ORGANIZATION_REQUIRED` with a refresh that has a step or none; a repeat refused again; a failed refresh; `ORGANIZATION_SUSPENDED`, `FORBIDDEN`, `PROFILE_INCOMPLETE`; `ProtectedRoute` with each `nextStep` and after a new session | One refresh, store updated, request repeated only without a step and only once, the 403 reported otherwise; no refresh for the other codes; the step's page is shown, its own pages stay open | `frontend/src/services/__tests__/setupInterceptors.test.js`, `frontend/src/routes/__tests__/ProtectedRoute.test.jsx` | pass (2026-12-05) |
| AUTH-TC-120 | Show or hide a part by permission | component | `usePermission` and `<Can>` with the permission, another one, none, no session, a fallback, and a new session | Shown only with the permission, else the fallback; follows a new session at once | `frontend/src/components/auth/__tests__/Can.test.jsx` | pass (2026-12-05) |

Not tested here: a real module route with `authorize` (none exists until projects, AUTH-012 and 013) and an E2E test of a 403 (no page calls such a route yet). Custom roles are out of scope.

## Requests for the module session

1. `docs/modules/auth/README.md`, "Authorization contract for every module": add that `authenticate` also sets `req.auth.tokenOrganizationId` (for `authorize` only), and the two assumptions above about a token without an organization or for an organization the user does not belong to.
2. `.claude/skills/express-module/SKILL.md`: line "auth/role" in the contract list, and `authorize(...)` in step 2, could say "permission" and `authorize(PERMISSIONS.x)`, so that no instruction mentions a check on roles.
3. `docs/execution/auth/TEST-CASES.md`: add AUTH-TC-109 to 120 from the table above.
4. `session.service.js` returns the organization and permissions of a suspended organization after a refresh (it finds the membership without its status). The API refuses every request for it, so it is safe, but the UI may show buttons that end in `ORGANIZATION_SUSPENDED`.

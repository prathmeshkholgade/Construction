# AUTH-008: Check organization and permissions on every request

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-002
- **Cites:** module spec "Authorization contract for every module", db.md "How the rules work" 5, 12, DEC-002, DEC-012
- **Figma:** none

## What to build

Every module can protect a request with one permission name. The check reads the role and permissions of the active organization each time, so a change works on the next request. Requests that are refused say why, so that the app can send the user to the right step.

## Acceptance criteria

- [ ] authorize(permission) and authorize() replace the check on role names, and an unknown permission name stops the API at start
- [ ] The answers come in the order of the contract: 401, EMAIL_NOT_VERIFIED, ORGANIZATION_REQUIRED, ORGANIZATION_SUSPENDED, FORBIDDEN; each is tested, also when several apply
- [ ] Permissions: all four built-in roles are tested against all seven permissions
- [ ] Changing a role, removing a membership, suspending the organization or blocking the user works on the next request with the same access token
- [ ] A token for an organization the user does not belong to gives no access to it
- [ ] The organization and permissions come from the database and never from the request
- [ ] A request needs one query for this check
- [ ] The app can show or hide a part by permission, and sends the user to the right step for each 403 code
- [ ] ARCHITECTURE.md describes the new check, and nothing mentions the old one

## Out of scope

- Screens to manage members, roles or permissions
- Custom roles

## Verification

Filled when done.

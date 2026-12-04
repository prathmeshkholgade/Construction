# Auth: execution board

Prefix `AUTH`. Branch `feature/auth`. Module docs: [docs/modules/auth/](../../modules/auth/). Rules: [issue-tracker.md](../../agents/issue-tracker.md).

## Tickets

The order, and which tickets may run together, is in [AUTH-DEC-001](decisions/AUTH-DEC-001-run-ticket-groups-together.md).

| ID  | Title | Status | Blocked by |
| --- | ----- | ------ | ---------- |
| [AUTH-001](tickets/AUTH-001-build-shared-screen-parts.md) | Build the shared screen parts from Figma | ready-for-agent | - |
| [AUTH-002](tickets/AUTH-002-log-in-and-log-out.md) | Log in and log out | ready-for-agent | AUTH-001 |
| [AUTH-003](tickets/AUTH-003-stay-logged-in.md) | Stay logged in, and end sessions safely | ready-for-agent | AUTH-002 |
| [AUTH-004](tickets/AUTH-004-sign-up-with-email-code.md) | Sign up and get a verification code by email | ready-for-agent | AUTH-002 |
| [AUTH-005](tickets/AUTH-005-verify-email-with-code.md) | Verify the email with a code | ready-for-agent | AUTH-004 |
| [AUTH-006](tickets/AUTH-006-change-email-before-verifying.md) | Change the email before verifying it | ready-for-agent | AUTH-005 |
| [AUTH-007](tickets/AUTH-007-reset-forgotten-password.md) | Reset a forgotten password | ready-for-agent | AUTH-003, AUTH-004 |
| [AUTH-008](tickets/AUTH-008-check-organization-and-permissions.md) | Check organization and permissions on every request | ready-for-agent | AUTH-002 |
| [AUTH-009](tickets/AUTH-009-complete-the-profile.md) | Complete the profile with a photo | ready-for-agent | AUTH-005, AUTH-008 |
| [AUTH-010](tickets/AUTH-010-create-the-organization.md) | Create the organization with a logo | ready-for-agent | AUTH-009 |
| [AUTH-011](tickets/AUTH-011-show-organization-is-ready.md) | Show "Your organization is ready" | ready-for-agent | AUTH-008, AUTH-010 |
| [AUTH-012](tickets/AUTH-012-list-and-select-projects.md) | List and select projects | ready-for-agent | AUTH-003, AUTH-008 |
| [AUTH-013](tickets/AUTH-013-create-a-project.md) | Create a project | ready-for-agent | AUTH-012 |
| [AUTH-014](tickets/AUTH-014-open-the-dashboard.md) | Open the dashboard of a project | ready-for-agent | AUTH-012 |
| [AUTH-015](tickets/AUTH-015-delete-expired-login-data.md) | Delete old codes, reset links and sessions | ready-for-agent | - |
| [AUTH-016](tickets/AUTH-016-test-the-whole-journey.md) | Test the whole journey in a real browser | ready-for-agent | AUTH-001 to AUTH-015 |

## Open questions

The small ones are at the end of the [module spec](../../modules/auth/README.md).

| ID  | Question | Blocks |
| --- | -------- | ------ |

## Decisions

Auth decisions affect every module, so they are in [docs/DECISIONS.md](../../DECISIONS.md): DEC-002 to DEC-012. Only about how this module is built:

| ID  | Decision |
| --- | -------- |
| [AUTH-DEC-001](decisions/AUTH-DEC-001-run-ticket-groups-together.md) | Some auth tickets may run at the same time |

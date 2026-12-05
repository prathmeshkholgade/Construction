# AUTH-011: Show "Your organization is ready"

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-008, AUTH-010
- **Cites:** module spec "Organizations", module spec "Endpoints", figma.md answer 8 and "Differences from Figma"
- **Figma:** Your organization is ready 2019:120991

## What to build

After creating the organization, the user sees a summary of it, can copy its ID, and goes on to create a project or to the project list. The page also works after a reload.

## Acceptance criteria

- [x] Shows the real name, type, status, public ID, owner, business email, role and creation date
- [x] Copy puts the ID on the clipboard and says so, also to screen readers
- [x] "Create Project" goes to the project form and "Back to home" to the project list
- [x] The "Verified Enterprise" badge and the "Cloud region" tile are not shown
- [x] Permissions: any member can read it; a user without an organization is sent to the right step; a suspended organization gives 403 ORGANIZATION_SUSPENDED
- [x] Loading, and "Could not load" with "Try again"
- [x] A 403 ORGANIZATION_SUSPENDED on any organization page shows one clear screen that the organization is suspended, with the shared message and "Log out", instead of a page that fails part by part (DEC-013). No organization switcher: it is future work for when invitations exist
- [x] E2E: create an organization, see the summary, reload, copy the ID
- [x] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- The real "Cloud region" text (the product owner supplies it later)

## Verification

Built on 2026-12-05, alone in the module folder. Tests: AUTH-TC-162 to 178.

- API: GET `/organizations/current` (`authenticate`, `authorize()`) in `organization.routes.js`. The service reads the membership with its organization, the owner and the role (`findMembershipWithOwner`) and answers the Organization object of the contract, with the role of the user who asks.
- POST `/organizations` now reads the new row back, so its `createdAt` is the stored value (whole seconds), the same as GET answers.
- Frontend: `pages/auth/OrganizationReady/` at `/onboarding/ready`, loaded through the `loadCurrentOrganization` thunk, with a loading placeholder and `components/ui/LoadFailed.jsx` ("Could not load" and "Try again"). Copy uses the clipboard and reports in a `status` region. Eight icons were downloaded from the frame; the lock, close, user and shield icons already existed.
- After the organization step is finished, its route opens the ready screen (`donePath` on `OnboardingRoute`). A user without an organization who opens the ready screen is sent to the organization step by `ProtectedRoute`.
- Suspended organization (DEC-013): the Axios interceptor marks the session on any 403 `ORGANIZATION_SUSPENDED` for the current token. `ProtectedRoute` then shows `pages/auth/OrganizationSuspended/` instead of every page: the shared message and "Log out". A refresh for the same user and organization keeps the mark; logging out or another session clears it. No organization switcher (future work, STATUS).
- "Create Project" opens `/projects/new`, a placeholder until AUTH-013.

Differences from Figma (recorded in `figma.md`): no "Verified Enterprise" badge, no "Cloud region" tile, no line under the name (there is no data for it), the text of answer 8, "Your role" instead of "Default role", and the type and role without the words in brackets.

Not tested here: a login whose organizations are all suspended lands on the project list placeholder, which calls no API, so the suspended screen appears there only once AUTH-012 loads the projects.

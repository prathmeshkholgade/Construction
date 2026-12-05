# AUTH-010: Create the organization with a logo

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-009
- **Cites:** module spec "Organizations", module spec "Images", db.md "How the rules work" 2, 3, 6, figma.md answers 5 and 7
- **Figma:** Create your organization 2019:120779

## What to build

The user enters the details of their organization and can add a logo. They become its owner and Super Administrator and can work in it at once, without logging in again.

## Acceptance criteria

- [x] The organization and the Super Administrator membership are saved together, or nothing is; the session is switched to it
- [x] The answer has the organization, its public ID (ORG-000124) and a new access token that works for it at once and expires no later than the old one
- [x] The session object has the organization, the role and the permissions
- [x] A second organization, also from a double click, gives 409 ORGANIZATION_EXISTS, and one organization exists
- [x] Permissions: without a verified email or a profile the request gives 403 EMAIL_NOT_VERIFIED or PROFILE_INCOMPLETE
- [x] Owner, status and role sent by the client are refused
- [x] The logo follows the same rules as the profile photo, and only members of the organization can read it
- [x] Validation: every rule of every field, and the logo shows the same shared message in the schema, the API response and on screen
- [x] The default country is India; "Back" goes to the profile and the saved profile is shown
- [x] E2E: create an organization with and without a logo
- [x] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Note from AUTH-008

- Since AUTH-008, `ProtectedRoute` sends a user with an unfinished step to that step. The approved "Back" on this page goes to the profile page, so `ProtectedRoute` must let the profile page open during the organization step.
- Since AUTH-009 the profile page is also behind `OnboardingRoute step="profile"` (`routes/AppRoutes.jsx`), which leads away once the profile is complete. The exception for "Back" goes there too. Saving the profile again keeps the photo unless a new one is sent or `removePhoto` is true.
- For the logo, reuse `components/form/ImagePicker.jsx` and `middlewares/uploadImage.js` (with the field `logo`), and `useImageUrl` for `logoPath`.

## Out of scope

- The summary screen (AUTH-011); the project list or its placeholder is shown until then
- Editing an organization, a second organization, invitations

## Verification

Built on 2026-12-05, alone in the module folder. Tests: AUTH-TC-142 to 161.

- API: POST `/organizations` (`authenticate`, `requireCompleteProfile`, `uploadImage('logo')`, `validate(createOrganizationSchema)`) and GET `/organizations/current/logo` (`authenticate`, `authorize()`), in `organization.routes.js`, mounted in `routes/index.js`. Service `organization.service.js`, repository `organization.repository.js`.
- The service locks the user row, refuses a user who already has a membership with 409 `ORGANIZATION_EXISTS`, then saves the organization and the Super Administrator membership in one transaction. Three requests at the same moment give one 201 and two 409.
- The membership gets `last_used_at`, so the next refresh and login open the new organization. The answer's session has a token for it that ends no later than the old one (`presentChangedUser`).
- `requireCompleteProfile` (in `middlewares/requireVerifiedEmail.js`) answers 403 `EMAIL_NOT_VERIFIED`, then `PROFILE_INCOMPLETE`, before the logo is read. The service checks both again under the lock.
- Frontend: `pages/auth/CreateOrganization/`, `components/layout/OnboardingPage.jsx` (shared by both onboarding pages), `hooks/useChosenImage.js`, a `logo` look on `ImagePicker`, and a `compact` country code on `FormPhone`. Four icons were downloaded from the frame: `file-upload`, `globe`, `street`, `chevron-down-tiny`.
- "Back": `utils/startPath.js` lists the finished steps that may still open (`OPEN_BEFORE`); `ProtectedRoute` and `OnboardingRoute` use it, so the profile opens during the organization step. Saving the profile then returns to the organization page.

Test fixes found while checking:

- The shared test cleanup (`backend/src/test/committedUsers.js`) now runs in a READ COMMITTED transaction through `inTransaction`. With MySQL's default level its deletes locked index ranges and sometimes deadlocked other test files that inserted organizations at the same time (3 failures in 9 full backend runs, in tests outside this ticket). Afterwards: 6 of 6 runs passed.
- The frontend Jest limit is 15 seconds, as in the backend, and the page tests paste long values instead of typing them: on the busy laptop, typing went over 5 seconds.

Differences from Figma (recorded in `figma.md`): the agreed subtitle (answer 7) and logo help text without SVG; "Remove" only when there is a logo; every required mark has the same colour.

Not tested here: the "organization is ready" screen, which AUTH-011 builds; until then a finished onboarding opens the project list placeholder.

# AUTH-010: Create the organization with a logo

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-009
- **Cites:** module spec "Organizations", module spec "Images", db.md "How the rules work" 2, 3, 6, figma.md answers 5 and 7
- **Figma:** Create your organization 2019:120779

## What to build

The user enters the details of their organization and can add a logo. They become its owner and Super Administrator and can work in it at once, without logging in again.

## Acceptance criteria

- [ ] The organization and the Super Administrator membership are saved together, or nothing is; the session is switched to it
- [ ] The answer has the organization, its public ID (ORG-000124) and a new access token that works for it at once and expires no later than the old one
- [ ] The session object has the organization, the role and the permissions
- [ ] A second organization, also from a double click, gives 409 ORGANIZATION_EXISTS, and one organization exists
- [ ] Permissions: without a verified email or a profile the request gives 403 EMAIL_NOT_VERIFIED or PROFILE_INCOMPLETE
- [ ] Owner, status and role sent by the client are refused
- [ ] The logo follows the same rules as the profile photo, and only members of the organization can read it
- [ ] Validation: every rule of every field, and the logo shows the same shared message in the schema, the API response and on screen
- [ ] The default country is India; "Back" goes to the profile and the saved profile is shown
- [ ] E2E: create an organization with and without a logo
- [ ] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Note from AUTH-008

- Since AUTH-008, `ProtectedRoute` sends a user with an unfinished step to that step. The approved "Back" on this page goes to the profile page, so `ProtectedRoute` must let the profile page open during the organization step.
- Since AUTH-009 the profile page is also behind `OnboardingRoute step="profile"` (`routes/AppRoutes.jsx`), which leads away once the profile is complete. The exception for "Back" goes there too. Saving the profile again keeps the photo unless a new one is sent or `removePhoto` is true.
- For the logo, reuse `components/form/ImagePicker.jsx` and `middlewares/uploadImage.js` (with the field `logo`), and `useImageUrl` for `logoPath`.

## Out of scope

- The summary screen (AUTH-011); the project list or its placeholder is shown until then
- Editing an organization, a second organization, invitations

## Verification

Filled when done.

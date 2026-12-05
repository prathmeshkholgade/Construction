# AUTH-009: Complete the profile with a photo

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-005, AUTH-008
- **Cites:** module spec "Account and names", module spec "Images", db.md "How the rules work" 1, 2, figma.md answer 5
- **Figma:** Complete your profile 2019:120595

## What to build

After verifying the email, the user checks their name and phone, and can add a photo, display name, job title and department. Saving continues to the organization step. Going back from there shows the saved values.

## Acceptance criteria

- [x] The form is filled in with the name and phone from sign up; the email is locked and marked verified
- [x] Saving completes the profile step, and the session has the next step and the new name
- [x] Optional fields can be emptied again; the display name falls back to "First Last"
- [x] A photo can be added, replaced and removed; the old file is deleted only after the data is saved, and a new file is deleted if saving fails
- [x] SVG, GIF, a file over 5 MB, and a text file that claims to be a PNG give 422 on photo with the shared message; exactly 5 MB is accepted
- [x] Permissions: an unverified user gets 403 EMAIL_NOT_VERIFIED, and a user can only read their own photo
- [x] The photo is sent with its real type, and the browser may not guess another
- [x] Validation: every rule of every field, and the photo shows the same shared message in the schema, the API response and on screen
- [x] The picker shows a preview, the progress and the errors, and works with the keyboard
- [x] E2E: complete the profile with and without a photo, and come back to it after logging in again
- [x] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- A profile page after onboarding

## Verification

Built on 2026-12-05, alone in the module folder (AUTH-DEC-001, change of 2026-12-05). Tests: AUTH-TC-121 to 141.

- API: PUT `/account/profile` (`authenticate`, `requireVerifiedEmail`, `uploadImage('photo')`, `validate(profileSchema)`) and GET `/account/photo` (`authenticate`, `requireVerifiedEmail`), in `account.routes.js`. Service `profile.service.js`, repository `profile.repository.js`.
- `middlewares/uploadImage.js` checks the photo like `checkImage` in `shared/` and with its messages: JPG, PNG or WebP, at most 5 MB, and the first bytes must match the type. `createUpload` takes the message for a wrong type. When the request does not succeed, the new file is deleted after the answer. After saving, the service deletes the old file.
- The new session object comes from `presentChangedUser`: the token ends like the old one, and keeps the token's organization only while the user is still a member of it.
- `utils/uploads.js` sends a stored image with its type from the stored name, `Cache-Control: private, no-cache` and helmet's `nosniff`. A name that does not look like one of ours, or a missing file, is a 404.
- Frontend: `pages/auth/Profile/` with `ImagePicker` (`components/form/`, for the logo in AUTH-010 too) and `useImageUrl` (loads `photoPath` with the access token; the top bar shows the photo). The page is behind `OnboardingRoute step="profile"`.
- Each Jest worker has its own upload folder, and E2E uses a temporary one, so tests never touch the photos of development.

Differences from Figma (recorded in `figma.md`): "Back" is hidden (answer 5); "Remove" is shown only when there is a photo; the phone shows the stored digits, as on sign up.

Not tested here:

- Going back from the organization step to this page with the saved values: the "Back" button is built in AUTH-010, which must let this page open during the organization step (see its note).
- The bytes of the file in the component test: jsdom sends a file only as text. The API tests and E2E check the real upload.
- The upload progress in a real browser: the local upload is too fast to see. The component test shows the bar for a given percentage.

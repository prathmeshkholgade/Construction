# AUTH-009: Complete the profile with a photo

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-005, AUTH-008
- **Cites:** module spec "Account and names", module spec "Images", db.md "How the rules work" 1, 2, figma.md answer 5
- **Figma:** Complete your profile 2019:120595

## What to build

After verifying the email, the user checks their name and phone, and can add a photo, display name, job title and department. Saving continues to the organization step. Going back from there shows the saved values.

## Acceptance criteria

- [ ] The form is filled in with the name and phone from sign up; the email is locked and marked verified
- [ ] Saving completes the profile step, and the session has the next step and the new name
- [ ] Optional fields can be emptied again; the display name falls back to "First Last"
- [ ] A photo can be added, replaced and removed; the old file is deleted only after the data is saved, and a new file is deleted if saving fails
- [ ] SVG, GIF, a file over 5 MB, and a text file that claims to be a PNG give 422 on photo with the shared message; exactly 5 MB is accepted
- [ ] Permissions: an unverified user gets 403 EMAIL_NOT_VERIFIED, and a user can only read their own photo
- [ ] The photo is sent with its real type, and the browser may not guess another
- [ ] Validation: every rule of every field, and the photo shows the same shared message in the schema, the API response and on screen
- [ ] The picker shows a preview, the progress and the errors, and works with the keyboard
- [ ] E2E: complete the profile with and without a photo, and come back to it after logging in again
- [ ] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- A profile page after onboarding

## Verification

Filled when done.

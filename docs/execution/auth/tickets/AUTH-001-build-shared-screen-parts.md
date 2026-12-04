# AUTH-001: Build the shared screen parts from Figma

- **Status:** done
- **Module:** auth
- **Blocked by:** None (can start immediately)
- **Cites:** figma.md "Shared components seen on these pages" and answers 1, 2, 4, 6 and 9
- **Figma:** Log in 2019:120234, Sign up 2019:120356, Complete your profile 2019:120595, Create project 2019:121120

## What to build

The parts that several auth pages share exist once, with the colors, type and spacing of Figma: the split layout with the blue brand panel, the top bar, the four-step progress bar, buttons, alerts and the form fields. Later tickets only put them together.

## Acceptance criteria

- [x] Colors, type, spacing and radii from the frames are tokens, and the parts use no hardcoded values
- [x] Logo, icons and pictures are downloaded from Figma and stored in the project
- [x] Split layout: the brand panel is hidden below 1024 px and the form fills the width
- [x] Top bar with logo, avatar (the photo, or the user icon of Figma without one) and "X", and the four-step progress bar
- [x] Fields that work with the form library: text with icon, password with show/hide, select, phone with country code (India first chosen), date, money, text area with counter
- [x] Every field shows its error below it, and links label, error and input for screen readers
- [x] Alert above a form, and a submit button that is disabled with a spinner while sending
- [x] Every part can be used with the keyboard only, and its focus is visible
- [x] UI: compared with the Figma frames at 1440 px, and works at 1366x768 and 375x812

## Out of scope

- Six-box code input (AUTH-005), image picker (AUTH-009), and any page or API

## Verification

Done on 2026-12-04. Tests: AUTH-TC-046 to 050.

- The parts were put together as sign up, log in, profile and create project on a temporary page (deleted afterwards), and compared by eye with the Figma frames in Chromium at 1440 px. Differences are in `figma.md` "Differences in the shared parts".
- No horizontal scroll: sign up at 1440, 1366x768, 1024x768 and 375x812; profile and create project at 1440 and 375x812; log in at 1440.
- Keyboard: every control of sign up and create project was reached with Tab and showed a focus ring.
- Found and fixed this way: the country code had two plus signs, the progress line crossed the current step, the calendar button had no focus ring, and the amount lost its selection on focus, so new digits were added to the old ones.

The final pages are compared again in their own tickets.

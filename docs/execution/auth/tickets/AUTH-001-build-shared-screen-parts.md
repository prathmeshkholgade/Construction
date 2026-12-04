# AUTH-001: Build the shared screen parts from Figma

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** None (can start immediately)
- **Cites:** figma.md "Shared components seen on these pages" and answers 1, 2, 4, 6 and 9
- **Figma:** Log in 2019:120234, Sign up 2019:120356, Complete your profile 2019:120595, Create project 2019:121120

## What to build

The parts that several auth pages share exist once, with the colors, type and spacing of Figma: the split layout with the blue brand panel, the top bar, the four-step progress bar, buttons, alerts and the form fields. Later tickets only put them together.

## Acceptance criteria

- [ ] Colors, type, spacing and radii from the frames are tokens, and the parts use no hardcoded values
- [ ] Logo, icons and pictures are downloaded from Figma and stored in the project
- [ ] Split layout: the brand panel is hidden below 1024 px and the form fills the width
- [ ] Top bar with logo, avatar (initials without a photo) and "X", and the four-step progress bar
- [ ] Fields that work with the form library: text with icon, password with show/hide, select, phone with country code (India first chosen), date, money, text area with counter
- [ ] Every field shows its error below it, and links label, error and input for screen readers
- [ ] Alert above a form, and a submit button that is disabled with a spinner while sending
- [ ] Every part can be used with the keyboard only, and its focus is visible
- [ ] UI: compared with the Figma frames at 1440 px, and works at 1366x768 and 375x812

## Out of scope

- Six-box code input (AUTH-005), image picker (AUTH-009), and any page or API

## Verification

Filled when done.

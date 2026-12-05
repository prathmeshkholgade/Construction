# Auth: Figma pages

Figma file `TKk31QpP5IXexPwBUrNs8v` (read-only). Used by `/figma-to-module`. Status: `todo` | `in-progress` | `matches-figma` | `needs-design-answer`.

Every frame is a 1440 px desktop frame. There are no tablet or mobile frames.

## Pages with a Figma frame

| Page | Figma frame | Route | Status | Notes |
| ---- | ----------- | ----- | ------ | ----- |
| Log in | [2019:120234](https://www.figma.com/design/TKk31QpP5IXexPwBUrNs8v/Construction--Claude-?node-id=2019-120234) | `/login` | matches-figma | Work email, password (show/hide), remember this device, forgot password, dummy Google and Apple buttons |
| Sign up | [2019:120356](https://www.figma.com/design/TKk31QpP5IXexPwBUrNs8v/Construction--Claude-?node-id=2019-120356) | `/signup` | matches-figma | Full name, work email, country code and phone, password, confirm password, dummy Google and Apple buttons |
| Verify email | [2019:120515](https://www.figma.com/design/TKk31QpP5IXexPwBUrNs8v/Construction--Claude-?node-id=2019-120515) | `/verify-email` | matches-figma | Six code boxes, resend. "Change" opens change email (AUTH-006) |
| Complete your profile | [2019:120595](https://www.figma.com/design/TKk31QpP5IXexPwBUrNs8v/Construction--Claude-?node-id=2019-120595) | `/onboarding/profile` | matches-figma | Step 3 of 4. The email is locked and marked verified |
| Create your organization | [2019:120779](https://www.figma.com/design/TKk31QpP5IXexPwBUrNs8v/Construction--Claude-?node-id=2019-120779) | `/onboarding/organization` | matches-figma | Step 4 of 4. Frame is named "Profile" in Figma |
| Your organization is ready | [2019:120991](https://www.figma.com/design/TKk31QpP5IXexPwBUrNs8v/Construction--Claude-?node-id=2019-120991) | `/onboarding/ready` | done | Summary, copy organization ID, "Back to home" (project list), "Create Project". Frame is named "Profile" in Figma |
| Create project | [2019:121120](https://www.figma.com/design/TKk31QpP5IXexPwBUrNs8v/Construction--Claude-?node-id=2019-121120) | `/projects/new` | done | Description counter "0 / 500 characters" |
| Select project (login flow) | [2027:79712](https://www.figma.com/design/TKk31QpP5IXexPwBUrNs8v/Construction--Claude-?node-id=2027-79712) | `/projects` | done | Three cards |
| Select project (onboarding) | [2019:121236](https://www.figma.com/design/TKk31QpP5IXexPwBUrNs8v/Construction--Claude-?node-id=2019-121236) | `/projects` | done | Same page as the row above, with one card. Built once |
| Dashboard | [2019:34151](https://www.figma.com/design/TKk31QpP5IXexPwBUrNs8v/Construction--Claude-?node-id=2019-34151) | `/projects/:projectId/dashboard` | done | Static screen, no API of its own. Only the project name and code, the user's name and log out are real |

The Dashboard section also has frames for the sidebar (`2019:34277`, collapsed `2019:34278`) and the project switcher (`2019:34279`, empty `2019:34352`). They belong to the dashboard module and are not built here.

## Screens without a Figma frame

No Figma, build our own: made in code from the colors, type, components and layout of the frames above.

| Screen | Route | Based on | Content |
| ------ | ----- | -------- | ------- |
| Forgot password | `/forgot-password` | Log in | Work email, "Send reset link", back to sign in |
| Forgot password, sent | `/forgot-password` (state) | Verify email | "Check your email". Same text whether or not the account exists. Resend after 60 seconds |
| Reset password | `/reset-password?token=` | Log in | New password, confirm password |
| Reset link invalid or expired | `/reset-password` (state) | Log in | Message and "Request a new link" |
| Reset success | `/reset-password/success` | Log in | Message and "Sign in" |
| Change email during verification | `/verify-email/change` | Verify email | New work email, "Send code", cancel |

## States without a Figma frame

No Figma, build our own.

| State | Where |
| ----- | ----- |
| Field error: message under the field | Every form |
| Form error: alert above the form (wrong login, blocked user, too many requests, no connection) | Every form |
| Submitting: button disabled, with a spinner | Every form |
| Wrong code, expired code, no attempts left | Verify email |
| Resend countdown and "code sent" message | Verify email |
| Uploading, wrong type, too large; preview of the chosen image | Profile photo, organization logo |
| Initials when there is no image | Profile, organization, dashboard |
| Loading placeholder | Select project, organization is ready, dashboard |
| No projects yet, with "Create Project" | Select project |
| Could not load, with "Try again" | Select project, organization is ready, dashboard |
| Page of results, when there are more than 20 projects | Select project |
| "Create Project" hidden without permission | Select project |
| App start: checking the session | Whole app |
| Session ended: back to log in with a message | Whole app |
| "Not available yet" message | Google and Apple buttons |
| Question before logging out ("Log out?", cancel, log out) | Top bar |

## Shared components seen on these pages

- Split layout with the blue brand panel: log in, sign up, verify email, and every screen without a frame
- Top bar with logo, avatar and "X": onboarding and project pages
- Four-step progress bar: profile, organization
- Text field with icon, password field with show/hide, select, phone field with country code, six-box code input, date field, money field, text area with counter
- Image picker with preview (round for the photo, square for the logo)
- Buttons (primary, secondary, outline), badge, project card, info tile

## Differences from Figma (agreed in Stage 1)

- Logo help text says JPG, PNG or WebP instead of PNG, JPG or SVG.
- No "Verified Enterprise" badge.
- Default country is India (+91) instead of the United States.
- Project codes look like `PRJ-001` everywhere, also on the dashboard.
- The "Cloud region" tile on the ready screen is hidden until the product owner supplies the text (Stage 4).

## Differences in the shared parts (AUTH-001)

- The country code is shown as `+91 (IN)` without a flag, because browsers on Windows show flag emojis as letters. The open list shows full names.
- Icon position, text size and left padding are the same in all fields of a form. In Figma they differ by 1 to 4 px from field to field. Chevrons are centred.
- The example in the phone field is an Indian number, because India is chosen first.
- The avatar in the top bar shows the photo, or the user icon of Figma without one.
- Below 1024 px the logo is shown above the form, because the brand panel is hidden. Below 640 px the steps of the progress bar may use two lines and "256-bit Encrypted Connection" is hidden.
- While a password is shown, the eye icon has a line through it.
- The fonts (Public Sans and Inter) are files in the project, not loaded from another server.

## Differences on verify email (AUTH-005)

- An "X" at the top right logs out, after a confirmation. The frame has no way to leave.
- During the countdown "Resend Code" is grey and says "Resend in 0:45".

## Differences on complete your profile (AUTH-009)

- "Back" is hidden (answer 5).
- "Remove" is shown only when there is a photo to remove.
- The phone shows the stored digits, as on sign up, and the country code has no flag.
- Uploading shows a bar with the percentage under the help text; a refused photo shows the message there.

## Differences on create your organization (AUTH-010)

- The subtitle of answer 7, and the logo help text says "PNG, JPG or WebP" (no SVG, module spec "Images").
- "Remove" is shown only when there is a logo to remove.
- Every required mark has the accent colour of the profile page; Figma mixes red and orange.
- The country code shows the code, not a flag, as on the other phone fields.

## Differences on your organization is ready (AUTH-011)

- No "Verified Enterprise" badge and no "Cloud region" tile (Stage 1). The five other details fill the grid.
- No line under the name: Figma shows "Enterprise Cloud Infrastructure & Shared Services", and no organization data matches it.
- The text under "Ready to start operational workflows?" is the one of answer 8.
- The type and the role are the stored labels ("Company", "Super Administrator"), without the words in brackets. "Default role" is "Your role", because it is the role of the user who looks.
- After copying, "Organization ID copied" appears under the ID.
- Below 640 px the details are one column and the ID goes under the name.

## Differences on select project (AUTH-012)

- "⋮" is hidden (answer 3).
- Figma shows only In Progress (green) and Planning (blue). On Hold is amber, Completed and Cancelled are grey.
- One active project reads "1 Active Project".
- The empty state ("No projects yet", with "Create Project" when allowed) and the paging under the list (Previous, "Page 1 of 3", Next) have no frame. They use the card and button styles of the page.
- Below 768 px the three parts of a card stack, and "Create Project" goes under the title when there is no room.

## Differences on create project (AUTH-013)

- The counter counts the real text: the sample of the frame has 143 characters, Figma says 142.
- Project Type starts empty with "Select a type", so nobody creates a Residential project by accident.
- The description can be made taller by dragging its corner.
- Someone without permission to create who opens the address sees the shared "not allowed" message and "Back" instead of the form.
- Below 640 px the fields are one column.

## Differences on dashboard (AUTH-014)

- The project code reads PRJ-001, as everywhere. The name, role and initials (or photo) are the logged-in user's, the same in the top bar and the sidebar; Figma shows two different people.
- The stages and the "Start With Project Structure" panel are example content from the frame and do nothing. The other sidebar entries, the sections, the search, help, notifications and the user chevron are shown but do nothing (answer 10).
- The arrow on the edge of the sidebar that folds it is hidden: the folded sidebar belongs to the dashboard module.
- The sidebar fills the window height and its menu scrolls; the product name and the user stay in place.
- The search is shown from 1280 px; below that it would be too narrow to read. Help and notifications are hidden below 640 px, the user's name below 768 px.
- Below 1024 px the sidebar is hidden. A menu button of our own (three lines, no Figma icon) opens it over the page, with the arrow of the frame to close it.
- The stages are two columns below 1280 px and one below 640 px; the panel text wraps instead of the fixed lines of the frame.
- A project that cannot be opened shows "Project not found" or "No access", the message and "Back to projects".

## Screen built without a frame (AUTH-011)

- Organization suspended: a card with the shared message and "Log out", under the top bar, built from the parts of the onboarding pages.

## Screens built without a frame (AUTH-006, AUTH-007)

- Change email, forgot password, link sent, new password, link not valid and password changed are built from the parts of log in and verify email. Each was checked at the six sizes with a stored screenshot.

## Answers to the design gaps

Approved by the product owner on 2026-12-04.

1. **Tokens:** the log in and profile frames return no Figma variables. Tokens are created in `styles/tokens.css` from the values used in the frames, for example `#002270` for the primary button.
2. **Small screens:** below 1024 px the blue brand panel is hidden and the form fills the width. Two-column forms become one column below 640 px. Project cards stack their parts, and the dashboard sidebar collapses behind a button.
3. **"⋮" on a project card:** hidden until the projects module gives it actions.
4. **Avatar in the top bar:** not clickable. "X" logs out, after a confirmation.
5. **"Back" buttons:** on profile it is hidden, because the steps before it are finished. On organization it goes to profile. On create project it goes to the project list.
6. **Privacy Policy, Terms of Service, Security and Help Center:** shown as in Figma but with no page behind them until you supply the text or links.
7. **Organization page subtitle:** Figma repeats the profile text ("Tell us a little about yourself..."). Use "Tell us about your organization to set up your workspace."
8. **"Invite team members anytime" on the ready screen:** invitations do not exist yet. Use "You can create your first project now or come back to it later."
9. **Claims on the brand panel ("10K+ customers", "4.8/5", "06+ applications") and "256-bit Encrypted Connection":** kept as in Figma. Please confirm they are true before the product goes public.
10. **Dashboard sidebar and search:** shown as in Figma, but only Dashboard and log out work.

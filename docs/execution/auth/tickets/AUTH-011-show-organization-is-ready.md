# AUTH-011: Show "Your organization is ready"

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-008, AUTH-010
- **Cites:** module spec "Organizations", module spec "Endpoints", figma.md answer 8 and "Differences from Figma"
- **Figma:** Your organization is ready 2019:120991

## What to build

After creating the organization, the user sees a summary of it, can copy its ID, and goes on to create a project or to the project list. The page also works after a reload.

## Acceptance criteria

- [ ] Shows the real name, type, status, public ID, owner, business email, role and creation date
- [ ] Copy puts the ID on the clipboard and says so, also to screen readers
- [ ] "Create Project" goes to the project form and "Back to home" to the project list
- [ ] The "Verified Enterprise" badge and the "Cloud region" tile are not shown
- [ ] Permissions: any member can read it; a user without an organization is sent to the right step; a suspended organization gives 403 ORGANIZATION_SUSPENDED
- [ ] Loading, and "Could not load" with "Try again"
- [ ] A 403 ORGANIZATION_SUSPENDED on any organization page shows one clear screen that the organization is suspended, with the shared message and "Log out", instead of a page that fails part by part (DEC-013). Choosing another organization waits for the open question in STATUS
- [ ] E2E: create an organization, see the summary, reload, copy the ID
- [ ] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- The real "Cloud region" text (the product owner supplies it later)

## Verification

Filled when done.

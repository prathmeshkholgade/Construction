# AUTH-014: Open the dashboard of a project

- **Status:** ready-for-agent
- **Module:** auth
- **Blocked by:** AUTH-012
- **Cites:** module spec "Endpoints", figma.md answers 2 and 10
- **Figma:** Dashboard 2019:34151

## What to build

Opening a project shows the dashboard from Figma. Only the project name and code, the user and log out are real; the rest is example content until the dashboard module is built.

## Acceptance criteria

- [ ] Shows the real project name and code, user name and photo or initials, also after a reload and from a saved link
- [ ] Permissions: without projects.view 403; a project of another organization and one that does not exist give the same 404 and the same "not found" page
- [ ] Validation: a project ID that is not a number (API only) show the same shared message in the schema, the API response and on screen
- [ ] Sidebar and search are shown as in Figma; only Dashboard and log out do something
- [ ] The example content is in one place and marked as such in the code, so the dashboard module can replace it
- [ ] On small screens the sidebar opens with a button and can be closed with the keyboard
- [ ] Loading, and "Could not load" with "Try again"
- [ ] E2E: open a project, reload, log out
- [ ] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- Real figures, the project switcher and the collapsed sidebar (dashboard module)

## Verification

Filled when done.

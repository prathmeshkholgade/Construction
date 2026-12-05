# AUTH-014: Open the dashboard of a project

- **Status:** done
- **Module:** auth
- **Blocked by:** AUTH-012
- **Cites:** module spec "Endpoints", figma.md answers 2 and 10
- **Figma:** Dashboard 2019:34151

## What to build

Opening a project shows the dashboard from Figma. Only the project name and code, the user and log out are real; the rest is example content until the dashboard module is built.

## Acceptance criteria

- [x] Shows the real project name and code, user name and photo or initials, also after a reload and from a saved link
- [x] Permissions: without projects.view 403; a project of another organization and one that does not exist give the same 404 and the same "not found" page
- [x] Validation: a project ID that is not a number (API only) show the same shared message in the schema, the API response and on screen
- [x] Sidebar and search are shown as in Figma; only Dashboard and log out do something
- [x] The example content is in one place and marked as such in the code, so the dashboard module can replace it
- [x] On small screens the sidebar opens with a button and can be closed with the keyboard
- [x] Loading, and "Could not load" with "Try again"
- [x] E2E: open a project, reload, log out
- [x] UI: matches the Figma frame, with the agreed differences, and works at 1366x768 and 375x812

## Out of scope

- Real figures, the project switcher and the collapsed sidebar (dashboard module)

## Verification

Built on 2026-12-05, alone in the module folder. Tests: AUTH-TC-213 to 229.

- API: GET `/projects/:id` (`authenticate`, `authorize('projects.view')`, `validate({ params: idParamsSchema })`) in `project.routes.js`. The repository looks the project up by ID and organization together, so a project of another organization is the same 404 `NOT_FOUND` as a missing one. The answer is the same object as in the list.
- Frontend: `pages/auth/Dashboard/` at `/projects/:projectId/dashboard`, outside the top bar of the onboarding pages, because the dashboard has its own sidebar and top bar. The ID is sent to the API as written in the address, so `abc` shows the shared ID message from the 422.
- Real: the project name (the page heading) and code, the user's name, role, photo or initials, Dashboard and log out (the sign-out icon of the sidebar, with the usual question). Reloading and a saved link load the project again after the session is restored.
- Example content: `ExampleContent.jsx` holds the four setup stages and the "Start With Project Structure" panel, marked as example content for the dashboard module to replace. The other sidebar entries, the sections, the search, help, notifications and the user chevron are shown but do nothing (answer 10).
- 404, 422 and 403 show "Project not found" or "No access" with the message and "Back to projects"; other errors show "Could not load" with "Try again". A suspended organization shows the suspended screen (DEC-013).
- Below 1024 px the sidebar is hidden and "Open menu" opens it as a modal dialog: the focus stays inside, and Escape, "Close menu", a click outside or choosing Dashboard close it; the focus then returns to the button.
- New: 37 icons and the sidebar logo from the frame (only the white arrow already existed), the Contrail One font (SIL Open Font License) for the product name, tokens `subtle`, `search-text`, `outline`, `divider`, `neutral` and `font-brand`, `LogoutButton` with a sign-out look, and `utils/initialsOf.js` (the copies in two pages now use it). The unused `Placeholder` page is removed.

Differences from Figma (recorded in `figma.md`): the code reads PRJ-001; the user, role and initials are real; the collapse arrow of the sidebar is hidden; the search is shown from 1280 px; a menu icon of our own opens the sidebar on small screens.

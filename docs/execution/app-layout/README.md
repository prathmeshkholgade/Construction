# App layout and general screen parts (`feature/app-layout`)

A shared foundation change, made once by the integration owner before the `project` and `project-structure` modules build pages (product owner, 2026-12-05). No tickets: this file and [TEST-CASES.md](TEST-CASES.md) are its record. Module sessions take it with `git merge origin/testing` and do not copy or rebuild these parts.

## App layout of an open project

Every page under `/projects/:projectId/...` is a child route of `ProjectRoute` in `frontend/src/routes/AppRoutes.jsx`:

```jsx
<Route path={ROUTE_PATHS.project} element={<ProjectRoute />}>
  <Route path={ROUTE_PATHS.dashboard} element={<Dashboard />} />
  <Route index element={<ComingSoon title="Project" />} />                          {/* project module replaces */}
  <Route path={ROUTE_PATHS.projectStructure} element={<ComingSoon title="Project Structure" />} /> {/* project-structure replaces */}
</Route>
```

- `routes/ProjectRoute.jsx` loads the project once (`loadProject` of the auth slice) and shows the page in `components/layout/AppLayout.jsx` (sidebar, top bar, `<main>`). While it loads it shows the loading placeholders, and when it cannot be opened the "Project not found" / "No access" / "Could not load" states, instead of the page. Moving between the pages of one project does not load it again.
- A page reads the project with `useOpenProject()` (`hooks/useOpenProject.js`): `{ project, reloadProject }`. The top bar shows the project's name as the page's only `h1`, so page titles are `h2`.
- Paths: `ROUTE_PATHS.project` (`/projects/:projectId`), `ROUTE_PATHS.projectStructure` (`/projects/:projectId/structure`), and `projectPath(id)`, `projectStructurePath(id)`, `dashboardPath(id)` in `constants/routePaths.js`. More pages of a module are more child routes, for example `/projects/:projectId/structure/edit`.
- Sidebar (`components/layout/AppSidebar.jsx`): Dashboard, Project and Project Structure are links for the project in the address; the open page is marked (`aria-current="page"`, dark row). An entry becomes a link by adding `to` (and `end` when pages below it must not mark it) in `SECTIONS`.
- `SignedInLayout` with `TopBar` stays the layout of onboarding, the project list and "Create project".

## General screen parts (`components/ui/`)

From Figma file `j2uIqUaCMYu3hH2MWpWn0l`, sections `2019:34386` (Project Management) and `2019:35587` (Project structure). Colors, sizes, radii and dialog widths are tokens in `styles/tokens.css`.

| Part | Figma reference | Use |
| ---- | --------------- | --- |
| `Dialog` | "Add Milestone" `2019:35491`, "Delete Structure?" `2019:37816` | `title`, `description`, body as children, `confirmLabel`/`onConfirm`/`onCancel`, `formId` (the confirm button submits that form), `isLoading`, `isConfirmDisabled`, `error`, `size` (`small` 440, `medium` 460, `large` 568, `wide` 698), `tone="danger"` with `icon` and `confirmIcon` for deletes. No `confirmLabel`: no footer. Built on `DialogFrame`, which `ConfirmDialog` (log out) also uses |
| `EmptyState` | "No Organizations Added" `2019:34548` | `icon`, `title`, `description`, `actionLabel` with `onAction` or `actionTo` (leave out without permission), `headingLevel` |
| `Badge` | `2019:34654`, `2019:34907`, `2019:34783`, `2019:34652` | `variant="status"` with `tone` `progress` / `planning` / `hold` / `closed` / `warm`; `variant="type"` with `navy` / `peach` / `sky`; `variant="code"` for IDs like PRJ-001 |
| `CountPill` | "4 members" `2019:34786`, "3 Levels" `2019:35783`, "IMPACT" `2019:37840` | `variant` `soft` (with `icon`, for example `assets/icons/members.svg`), `plain`, `raised` (`tone="danger"` for the deleted item) |
| `Avatar` | organizations `2019:34775`, members `2057:46502` | `name` (initials), `shape` `square` / `round`, `tone` (default: picked from the name), `photoUrl` |
| `SearchInput` | "Search structure…" `2019:35764` | `label`, `value`, `onChange(value)`, `placeholder`, `shortcutKey` (Ctrl/⌘ + key focuses it) |
| `DataTableCard` | Organizations `2019:34743`, Project Members `2057:46473` | `title`, `description`, `icon`, `actions`, `columns` (`key`, `header`, `render`, `align`), `rows`, `rowMenu(row)` → `{ label, items }` for the "⋮" column, `isLoading`, `error` + `onRetry`, `emptyState`, `footer` |
| `RowMenu` | "Options" `2019:37084` | The "⋮" button and its menu, used by `DataTableCard` and usable alone (a tree row): `label`, `items` (`label`, `onSelect`, `tone="danger"`, `disabled`) |

New Button variants and sizes for these parts: `quiet`, `plain`, `danger`; `dialog`, `dialogSmall`, `empty`. Existing variants and sizes are unchanged.

Not built here (module parts): the section header styles of each page, the form fields inside dialogs (`components/form`), the tree of project-structure, the milestone and partner rows.

## Decisions

- The sidebar icons are drawn as a CSS mask in the color of the text, so an entry can be dark (open page) or light. The Dashboard icon file is white and the others are dark; as images they could only be right in one state. They fill the same 16 px box as before.
- The Dashboard looks the same as before: its Playwright screenshots at 7 sizes (`e2e/tests/auth/dashboard.spec.js-snapshots`) pass unchanged.

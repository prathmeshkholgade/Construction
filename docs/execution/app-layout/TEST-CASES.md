# App layout test cases

Every test written for the shared app layout and the general screen parts (`feature/app-layout`), how it was tested and the latest result.

| ID | What is tested | Type | How it was tested (steps / input) | Expected result | Test file | Result (date) |
| -- | -------------- | ---- | --------------------------------- | --------------- | --------- | ------------- |
| LAYOUT-TC-001 | Project and Project Structure placeholders in the app layout | unit | Open `/projects/7` and `/projects/7/structure` | Placeholder `h2`, project name `h1` in the top bar, only that entry has `aria-current="page"` | `frontend/src/components/layout/__tests__/AppLayout.test.jsx` | pass (2026-12-07) |
| LAYOUT-TC-002 | Moving between the pages of one project loads it once | unit | Dashboard → Project → Project Structure → Dashboard with the sidebar | Each page shows; `GET /projects/7` asked once | same | pass (2026-12-07) |
| LAYOUT-TC-003 | Sidebar links follow the project in the address | unit | Open `/projects/12/structure` | Project → `/projects/12`, Dashboard → `/projects/12/dashboard` | same | pass (2026-12-07) |
| LAYOUT-TC-004 | The menu of small screens closes when a page is chosen | unit | Open menu, click Project Structure | Menu gone, structure placeholder shown | same | pass (2026-12-07) |
| LAYOUT-TC-005 | `useOpenProject` gives the project and reloads it | unit | Page reads `project.code`, clicks `reloadProject` | PRJ-007 shown, project asked twice | same | pass (2026-12-07) |
| LAYOUT-TC-006 | Dashboard unchanged: project, user, role, links | unit | Open `/projects/7/dashboard` | Same content as before; sidebar links are Dashboard (current), Project, Project Structure | `frontend/src/pages/auth/Dashboard/__tests__/Dashboard.test.jsx` | pass (2026-12-07) |
| LAYOUT-TC-007 | Dashboard errors, retry, menu, log out, suspended (moved into the layout) | unit | The existing Dashboard tests | Unchanged results | same | pass (2026-12-07) |
| LAYOUT-TC-008 | Dialog: name, description, body | unit | Render with title and description | Modal dialog named by title, described by text | `frontend/src/components/ui/__tests__/Dialog.test.jsx` | pass (2026-12-07) |
| LAYOUT-TC-009 | Dialog: confirm, Cancel, X, Escape | unit | Click each, send Escape | onConfirm once, onCancel three times | same | pass (2026-12-07) |
| LAYOUT-TC-010 | Dialog while loading | unit | `isLoading` | Confirm busy and disabled, Cancel and X disabled, Escape ignored | same | pass (2026-12-07) |
| LAYOUT-TC-011 | Dialog: error, formId submit, no footer, disabled confirm, danger tone | unit | One test each | Alert shown; form submitted instead of onConfirm; only the X; no call; icon and red button, 440 px | same | pass (2026-12-07) |
| LAYOUT-TC-012 | ConfirmDialog on the shared frame | unit | Render "Log out?", Escape | Named, described, onCancel called | same | pass (2026-12-07) |
| LAYOUT-TC-013 | EmptyState: text, button or link action, no action | unit | Render with onAction, actionTo, none | Heading and text; action called; link href; no button | `frontend/src/components/ui/__tests__/EmptyState.test.jsx` | pass (2026-12-07) |
| LAYOUT-TC-014 | Badge: status tones, type tones, code | unit | Each variant and tone | Token classes; dot hidden from screen readers; no dot on type | `frontend/src/components/ui/__tests__/Badge.test.jsx` | pass (2026-12-07) |
| LAYOUT-TC-015 | CountPill: soft, plain, raised (default, danger) | unit | Each variant | Token classes, decorative icon | `frontend/src/components/ui/__tests__/CountPill.test.jsx` | pass (2026-12-07) |
| LAYOUT-TC-016 | Avatar: initials, shapes, photo, tone from name, empty name | unit | Each case | "AC"; square 32 px / round 36 px; photo instead of initials; same tone for same name | `frontend/src/components/ui/__tests__/Avatar.test.jsx` | pass (2026-12-07) |
| LAYOUT-TC-017 | SearchInput: typing, shortcut (Ctrl and ⌘), other keys | unit | Type "Tower"; Ctrl+F / ⌘F; F alone, Ctrl+G | Value reported; box focused and browser find prevented; no focus | `frontend/src/components/ui/__tests__/SearchInput.test.jsx` | pass (2026-12-07) |
| LAYOUT-TC-018 | DataTableCard: header, columns, rows, row menu action | unit | Two rows, choose Edit on row 2 | Headers incl. Actions; edit(2) called; menu closed | `frontend/src/components/ui/__tests__/DataTableCard.test.jsx` | pass (2026-12-07) |
| LAYOUT-TC-019 | DataTableCard: no menu column, null menu, empty, loading, error, footer | unit | One test each | No Actions column; one ⋮; empty state instead of table; status; "Could not load" + Try again; footer | same | pass (2026-12-07) |
| LAYOUT-TC-020 | RowMenu: ARIA, focus, keyboard, disabled item | unit | Open; ArrowDown/Up/Home/End/Enter | `aria-haspopup`, `aria-expanded`, `aria-controls`; first item focused; disabled skipped; choice made and focus back on ⋮ | `frontend/src/components/ui/__tests__/RowMenu.test.jsx` | pass (2026-12-07) |
| LAYOUT-TC-021 | RowMenu closes: Escape (not passed on), outside click, button, Tab, scroll; position | unit | Each case | Closed; Escape not seen outside; fixed under the button, right-aligned | same | pass (2026-12-07) |
| LAYOUT-TC-022 | Dashboard looks the same | e2e | Stored screenshots of the Dashboard at 1440, 1366, 1280, 1024, 768, 375 and the 375 menu, not regenerated | All match | `e2e/tests/auth/dashboard.spec.js` | pass (2026-12-07) |
| LAYOUT-TC-023 | Sidebar opens Project and Project Structure in a real browser | e2e | Log in, open the dashboard, click Project, Project Structure, reload, Dashboard | Right URLs, placeholders, marked entry, project name kept | `e2e/tests/appLayout.spec.js` | pass (2026-12-07) |

## Not tested

- The look of the new parts against Figma in a browser: no page uses them yet. Each module checks them on its own pages with its Figma screenshot comparison (`/figma-to-module`).
- The look of the placeholder pages: they are replaced by the modules.

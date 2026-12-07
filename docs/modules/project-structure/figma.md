# Project Structure: Figma pages

Figma file `j2uIqUaCMYu3hH2MWpWn0l` (read-only), section `2019:35587`. Used by `/figma-to-module`. Status per frame: `todo`, `in-progress`, `matches-figma`, `needs-design-answer`, or `accepted-difference` (a known difference the product owner accepted).

Page frames are 1440 px desktop frames. Dialogs are 460 px (add, edit, specification), 568 px (Generate), 440 px (delete) and 369 to 405 px (generating, generated). There are no tablet or mobile frames. Business rules: [README.md](README.md). Every frame was read on 2026-12-05.

## Shared parts and our own

The app layout and the general parts come from `feature/app-layout` through `testing`. They are **not built here** (product owner, 2026-12-05). Merge `origin/testing` before the frontend stage.

| Part | Where it comes from | Used on |
| ---- | ------------------- | ------- |
| App layout: sidebar, top bar | `feature/app-layout` (`components/layout/`) | Empty state, editor, published structure |
| `Dialog` | `feature/app-layout` | Every dialog below |
| `EmptyState` | `feature/app-layout` | Not used: the empty state is the module's own `StructureEmptyState` (product owner, 2026-12-07) |
| `Badge` | `feature/app-layout` | Tree rows (level label, code, specification chips), "PROJECT ROOT", "Level 0", Generate level labels |
| `CountPill` | `feature/app-layout` | "3 Levels · 9 Nodes Total", "1 ROWS" in the specification dialog, delete impact counts |
| `SearchInput` | `feature/app-layout` | "Search structure…" |
| `Avatar`, `DataTableCard` | `feature/app-layout` | Not used by this module |
| `Button`, `ConfirmDialog`, `Alert`, `LoadFailed`, `Spinner` | `components/ui` (already in `testing`) | Everywhere; `ConfirmDialog` is the base of the delete confirmation; `Spinner` in the generating dialog; `LoadFailed` when the tree cannot load |
| Form fields | `components/form` (`FormInput`, `FormSelect`) | Every dialog form |

Our own components, in `components/project-structure/`, built only for this module:

| Component | What it is |
| --------- | ---------- |
| `StructureTree` | The whole tree: root card, items, expand and collapse, search filtering, drag to reorder among siblings |
| `StructureRootCard` | The project root: icon, project name, "PROJECT ROOT", WBS ID, "Level 0", and the root's buttons ("Add Level", "Generate") |
| `StructureTreeRow` | One item: caret, type icon, name, level label, code chip, specification chips, child counts, row buttons (editor) or ⋯ menu (published), drag handle |
| `StructureItemMenu` | The ⋯ menu: Add specification, Add Level, Edit, Move up, Move down, Delete |
| `GenerateLevelCard` | One level block of Generate: level and role labels, item type, quantity, prefix, number format, starting point, sequence preview |
| `SpecificationRows` | The rows of name and value with delete icons, the row count and "Add Another Specification"; used in Add Level and Add Specification |

### Built in PSTR-009 (2026-12-07): screenshot-checked against 2019:36237, 2019:35588, 2019:36973 and 2019:37685

The parts match the frames in position (every row within 1 px), text (size, weight, line height, letter spacing and colour read from the browser) and icons (downloaded to `frontend/src/assets/project-structure/`). Differences, each from the spec or a design answer above:

- **Code chip on every row.** Figma shows no code on level 3 rows; the README says every row shows its code, so units show it before their specification chips.
- **Level label only on level 1** ("ROOT CONTAINER"), as in Figma. Levels 2 and 3 show no label in the tree; all three labels show in Generate.
- **"Generate" on level 2 rows** (spec: Generate creates the levels below an item). Figma shows it only on level 1.
- **When row tools show:** always on an open row, on level 3 rows and on touch screens; on other rows on hover and keyboard focus (Figma's "Hover for node actions").
- **⋯ button:** the shared `RowMenu` with its ⋮ icon turned a quarter (12×3 px against Figma's 10.7×2.7), in Figma's white 32 px box (28 px on level 3).
- **Narrow screens (below 640 px):** chips wrap under the name, rows keep only the ⋯ menu, and in the editor that menu also offers "Generate" for levels 1 and 2, so it stays reachable.
- **Generate card columns** follow the card's width (container query, two and three columns from 448 px), so the card matches Figma inside the 568 px dialog and stacks in a narrow one.
- **Sequence preview** shows the real codes ("PA-01 · PA-02 · …", "…" after four), not Figma's "PA - 01".
- **Chips are the module's own.** No `Badge` variant matches them (the code chip is 10 px regular on `#e5eeff`, the level label 20 px high), and `Badge.jsx` is not changed here.

### Built in PSTR-010 (2026-12-07): screenshot-checked against 2019:36053, 2019:36147, 2019:36237 and 2019:35588

- **Empty state** is the module's own `StructureEmptyState` (product owner, 2026-12-07), not the shared `EmptyState`: it has the WBS badge, the 28 px title and the footnote. Its card matches the frame (312 px high).
- **Left edge** matches (x 268 at 1440 px). The right edge is 10 px short of the frame: the shared layout's `<main>` ends there. Not changed here.
- **Editor exit:** ‹, Back and Save as draft go to the Dashboard while the structure is a draft, and to the structure page once published (product owner, 2026-12-07).
- **Open rows:** every level 1 row starts open; Figma shows only the first.
- **Counts:** "1 Level" / "N Levels" and "1 Node Total" / "N Nodes Total".
- **Search key:** the shared `SearchInput` shows "⌘F" on a Mac and "Ctrl F" elsewhere.
- **Footer hint** only for users who can manage. "Publish Structure" works since PSTR-016.

### Built in PSTR-011 (2026-12-07): screenshot-checked against 2019:36559, 2019:37570, 2019:36626, 2019:37751 and 2019:37505 (after merging `testing`, 2026-12-07)

- Built on the shared `Dialog`; the three fields (design answer 1) are Item type across the dialog, then Name and Code side by side, as Figma's two fields.
- The fields use the project module's shared `dialog` look since `feature/project` reached `testing`. Measured against Figma: label 13/16 semibold, 0.13 px, `#0b1c30`; red star 13/16 bold `#ba1a1a`; "0 / 60" 10/12 bold, 0.6 px, `#757682`; field 44 px, `#f6f9ff`, 14 px padding, 8 px corners; placeholder `#757682`. All match.
- **Heights:** the Item type row adds 82 px to each frame (16 px label, 6, 44 px field, 16 px gap). Add Level 401 (Figma 320 + 82), Add Level 2 401, Add Level with a specification 493 (412 + 82), Edit Level 345 (264 + 82): each 1 px under. At 375 px the fields stack and nothing scrolls sideways.
- **Fixed in the check:** `SpecificationRows` was 10 px taller than Figma. Its header is now 16 px with 8 below (the "1 row" count's line box made it 32), rows are 8 px apart instead of 8 px under each, and "Add Another Specification" is 12 px below the rows (it was 14) and right at the form's gap when there are no rows (it had 6 px more). The specification box is now 132 px, as in 2019:36626.
- **Left:** the field text is 13 px (the shared `dialog` look); Figma's placeholders in these frames are 12 px. Not changed here: the look is shared.

### PSTR-012, checked again after the `SpecificationRows` fix (2026-12-07): 2019:37635

- The rows part now matches 2019:37635 exactly (116 px: 16 px header, 8, a 40 px row, 12, the 40 px button). The dialog is 305 px against 316: the whole 11 px is the description, which the shared `Dialog` sets at 16 px a line (as in the other dialogs) and this frame at 22. Before the fix the 10 px of extra row spacing hid this, so the dialog measured within 1 px. The shared `Dialog` is not changed here.

### Built in PSTR-014 (2026-12-07): screenshot-checked against 2019:37816

- `DeleteItemDialog` on the shared `Dialog` (tone "danger"), with the downloaded trash icons `delete-header.svg` and `delete-white.svg`. Text as in the row below; the name in straight quotes as in Figma.
- 440x260 against 440x262: the box text uses the `tree-leaf` token (12/16), Figma 12/16.5.

### Built in PSTR-015 (2026-12-07): screenshot-checked against 2019:36973, 2019:37269, 2019:37858 and 2019:37880

- `GenerateDialog` on the shared `Dialog` (size large, 568 px) with `GenerateLevelCard` (PSTR-009) and the downloaded `plus-circle.svg`; the waiting and done dialogs on the shared `DialogFrame` (rounded 20 px, 405 and 369 px) with `generated-check.svg`. The ring is a CSS spinner (68 px, 5 px stroke, `primary` on `control-soft`); the pill dot is `accent` with a `warm` pulse.
- **Not in Figma:** "Creates N items." under the cards (the ticket's total), so the one-level dialog is 33 px taller than 2019:36973.
- **Tooltips (2019:37888, 2019:38000, 2019:38112), checked 2026-12-07:** `ink`, 6 px corners, 11/14.85 Regular white, 4.4 px above and 5.3 px below, Figma's shadow, 11 px above the ⓘ; 210x39.4 against 210x39.7. All five break their lines where Figma does, with 9 px on the right (Figma's text runs into its 17.5 px padding). As in Figma, the Prefix tip starts 84 px before its ⓘ and the Starting point tip ends 71 px after it, so both stay inside the dialog; the others are centred. Checked at 1440 and 375: every tip inside the dialog, its arrow under the ⓘ. **Left:** Figma fits each box to its longest line (194 to 210 px); ours is always 210 px (CSS cannot shrink a wrapped box to its longest line), so three tips are up to 16 px wider on the right. (The PSTR-015 commit marked this row and the number-format row as matching before they were checked.)
- **Number format list (2019:37077), accepted difference (product owner, 2026-12-07):** the field is the shared `FormSelect`, a native `<select>`, so the open list is drawn by the browser and does not show Figma's white panel, the "Select" caption and the tinted chosen row. No custom dropdown is built. The closed field matches 2019:37030.
- The done dialog's ring border is Tailwind's `emerald-100` (#d1fae5, no token).

## Pages with a Figma frame

| Page | Figma frame | Route | Shared parts | Status | Notes |
| ---- | ----------- | ----- | ------------ | ------ | ----- |
| Empty state | [2019:36053](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-36053) | `/projects/:projectId/structure` | Layout, `Button`; own `StructureEmptyState` | matches-figma | Title "Project Structure" and intro, card with "UNCONFIGURED WORK BREAKDOWN STRUCTURE (WBS)", "Build your project structure", text, "Create Project Structure" (only with `project_structure.manage`). "How to create a structure" and "Documentation / Guide" are not built (no content). The line "…before baseline locking." becomes "You can add, rename, reorder or remove items at any time." |
| Editor, only the root | [2019:36147](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-36147) | `/projects/:projectId/structure/edit` | Layout, `Badge`, `Button` | matches-figma | "‹ Create Project Structure". Root card with "Level 0" and "Generate"; under it "+ Add Level" and "Generate". The editor's bottom bar ("Back", "Save as draft", "Publish Structure") is in the next frame and shows here too |
| Editor, with items | [2019:36237](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-36237) | `/projects/:projectId/structure/edit` | Layout, `Badge`, `Button` | matches-figma | Rows with "Add Level 2" / "Add Level 3", "Generate" (levels 1 and 2), pencil, drag handle and ⋯. "+ Add Level 1" under the last level 1 item. Bottom bar: "Back", "Save as draft", "Publish Structure". After publishing, see design question 9 |
| Published structure | [2019:35588](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-35588) | `/projects/:projectId/structure` | Layout, `SearchInput`, `CountPill`, `Badge`, `Button` | matches-figma | Search, "Expand All", "Collapse All", "3 Levels · 9 Nodes Total", root card ("Add Level"), rows with ⋯ only (the row buttons are hidden layers). The root pencil is not built (the project's name is edited in the project module). Footer: "Hierarchy is published." without the sync claim; the "Press ⌘F…" hint becomes "Drag to reorder · Use ⋯ for item actions" |
| Add Level | [2019:36559](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-36559) | Dialog | `Dialog`, form fields, `Button` | matches-figma | Title "Add Level" for level 1, "Add Level 2" or "Add Level 3" below. Fields become **Item type**, **Name** and **Code** (DEC-030), each with "0 / 60". "+ Add Specification" opens the rows below. Hidden layer "Field 4: Optional Technical Code" (WBS ID preview): not built |
| Add Level 2, empty | [2019:37570](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37570) | Dialog | As above | matches-figma | Layer name says "Add Level 4", the title says "Add Level 2". Shows the disabled "Add" button while required fields are empty. Use "Add Level" as the button text everywhere (the next frame) |
| Add Level with a specification | [2019:36626](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-36626) | Dialog | As above, `CountPill` | matches-figma | `SpecificationRows` inside the dialog, "1 ROWS" counter becomes "1 row" / "2 rows" |
| Edit Level | [2019:37751](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37751) | Dialog | `Dialog`, form fields, `Button` | matches-figma | "Update the details of this project structure." becomes "Update the details of this item." Same three fields as Add Level, filled in, "Save Changes" |
| Edit Level, disabled save | [2019:37505](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37505) | Dialog | As above | matches-figma | "Save" disabled while nothing changed. Use the text "Save Changes" in both states |
| Add Specification, one row | [2019:37635](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37635) | Dialog | `Dialog`, `CountPill`, `Button` | matches-figma | Opens with the item's saved specifications. Title "Add Specification" when the item has none, "Specifications" when it has some. Button "Save" |
| Add Specification, two rows | [2019:37685](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37685) | Dialog | As above | todo | The row number shows "1" on both rows in Figma: number them 1, 2, 3 |
| Generate, level 1 | [2019:36973](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-36973) | Dialog | `Dialog`, `Badge`, form fields, `Button` | matches-figma | One `GenerateLevelCard`, "Add Hierarchy Level (L2)", Cancel, "Generate Structure". "Level Name" is the item type and is labelled **"Item type"** here too, with the same shared messages as Add and Edit Level (product owner, 2026-12-07: one field, one name); "Node Quantity" the quantity per parent |
| Generate, levels 1 and 2 | [2019:37100](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37100) | Dialog | As above | matches-figma | Second card "LEVEL 2 · SUB-CONTAINER", "Add Hierarchy Level (L3)" |
| Generate, levels 1 to 3 | [2019:37269](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37269) | Dialog | As above | matches-figma | Third card "LEVEL 3 · TERMINAL NODES". No more add button; note "A maximum of 3 hierarchy levels can be created per structure." Level 3 labels say "FORMAT" and "START": use "NUMBER FORMAT" and "STARTING POINT" like the others. The ⋮⋮ handle on each card is not built (cards cannot be reordered: the order is the depth); a level card can be removed with a remove button (last card only) |
| Generate, help tooltips | [2019:37888](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37888), [2019:38000](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-38000), [2019:38112](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-38112) | Tooltips in the Generate dialog | `GenerateLevelCard` | matches-figma | Texts: "Name of nodes at this hierarchy level. (e.g. Tower, Block, place, etc)", "Number of nodes to generate at this hierarchy level. (e.g. 1,2,3 or etc)", "Short identifier added before the generated sequence.", "Format used to number generated nodes.", "Number or character from which the sequence begins." Shown on hover and on keyboard focus of the ⓘ icon. Texts go to `shared/` messages |
| Number format options | [2019:37077](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37077) | Select in Generate | `FormSelect` | accepted-difference | "01, 02, 03…" and "A, B, C…". The open list is the browser's own (native `<select>`); accepted by the product owner on 2026-12-07 |
| Item menu, level 1 and 2 | [2019:37089](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37089) | ⋯ menu | `StructureItemMenu` | needs-design-answer | Figma: View Activity, Add specification, Add Level, Edit, Delete. Built: Add specification, Add Level, Edit, **Move up**, **Move down**, Delete. "View Activity" is not built |
| Item menu, level 3 | [2019:37084](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37084) | ⋯ menu | `StructureItemMenu` | needs-design-answer | Figma: Add specification, Delete. Built: Add specification, Edit, Move up, Move down, Delete |
| Delete confirmation | [2019:37816](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37816) | Dialog | `Dialog` (danger), `CountPill`, `DeleteItemDialog` | matches-figma | "Delete Structure?" becomes "Delete item?". "You are about to delete 'Tower A'." The red box names the direct children and counts everything below; "IMPACT:" shows one pill per item type with its count, the deleted item first. Without children: "This item has no items below it." Button "Delete" |
| Generating | [2019:37858](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37858) | Dialog | `Dialog`, `Spinner` | matches-figma | "Generating Project Structure", "Please wait while we create your project structure." The "65%" ring becomes the spinner without a number (DEC-033); the "PROCESSING WORK PACKAGES…" pill becomes "Creating N items…" |
| Structure generated | [2019:37880](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-37880) | Dialog | `Dialog` | matches-figma | "Structure Generated", "Your project structure has been created successfully." Closes by itself after 2 seconds, or on click or Escape |
| Item detail (Assigned Activities) | [2019:36749](https://www.figma.com/design/j2uIqUaCMYu3hH2MWpWn0l/Construction--Claude-?node-id=2019-36749) | Not built | | out of scope | Shows Planning & Scheduling activities and "View In Gantt Chart". Hidden layers: KPI cards, overall progress, per-activity progress bars. Belongs to a later module |

## Screens without a Figma frame

No Figma, build our own: made in code from the tokens, type and components of the frames above.

| Screen | Route or place | Based on | Content |
| ------ | -------------- | -------- | ------- |
| Draft, for a user who cannot manage | `/projects/:projectId/structure` | Empty state | The empty state without "Create Project Structure", and the line "The project structure has not been published yet." |
| Draft, for a user who can manage | `/projects/:projectId/structure` | Empty state | A draft with items opens the editor directly. A draft without items (every item deleted) shows the empty state |
| Publish confirmation | Dialog from "Publish Structure" | `ConfirmDialog` | "Publish the structure?", "Everyone who can view this project will see it. You can still change it after publishing.", Cancel and "Publish" |
| Published, success | Message on the published page | `Alert` | "Structure published." |

## States without a Figma frame

No Figma, build our own.

| State | Where | What it shows |
| ----- | ----- | ------------- |
| Loading | Structure page, editor | `Spinner` in the card while the tree loads |
| Load failed | Structure page, editor | `LoadFailed` with "Try again" |
| Project not found or of another organization | Structure page | The app's not-found page (API 404) |
| No search results | Published page | In the tree card: "No items match '<text>'." and a "Clear search" link |
| Search results | Published page | Matching items with all their ancestors, expanded; the match highlighted in the name or code |
| Form errors | Every dialog form | The shared message under the field; API errors that are not field errors in an `Alert` at the top of the dialog |
| Save in progress | Every dialog | The submit button disabled, with `Spinner` |
| Generate refused | Generate dialog | The message (code clash, more than 500 items, more than 2,000 in the project) in an `Alert`; the clashing code named |
| Fourth level | Level 3 rows | No "Add Level" and no "Generate" on level 3 items |
| Limit of 2,000 reached | Editor, published page | "Add Level" and "Generate" disabled, with the reason as a tooltip |
| Reorder in progress or failed | Tree | The row stays in its new place while saving; on failure it goes back and an `Alert` says why |
| Move up / Move down at an edge | ⋯ menu | Move up not shown on the first sibling, Move down not shown on the last |
| Read-only user | Published page | No ⋯ menus, no root "Add Level", no drag handles |
| Narrow screens (375 px and up) | Every page | Tree rows wrap: chips under the name, buttons in the ⋯ menu only; Generate's three fields stack in one column; dialogs use the full width less a margin |

## Design questions

Each has a recommended answer. They are applied in the table above unless the product owner says otherwise.

1. **Add and Edit Level have two fields, but an item needs three (DEC-030).** Recommended: three fields in this order: Item type ("e.g. Tower, Floor, Unit"), Name ("e.g. Tower A, Floor 01"), Code ("e.g. T-A, FL-01"). Same style, each with its "0 / 60" counter.
2. **The disabled button reads "Add" in one frame and "+ Add Level" in another; "Save" and "Save Changes" likewise.** Recommended: always "+ Add Level" and "Save Changes", disabled until the form can be sent.
3. **Generate's ⋮⋮ handle on each level card.** Recommended: not built, because a card's order is its depth. The last card gets a small remove button instead, so a level added by mistake can be taken away.
4. **The generating ring shows "65%".** Recommended: a spinner without a number, because generating is one request (DEC-033).
5. **The published footer claims sync with Drawing Sheets and RFIs, and the empty state mentions "baseline locking".** Recommended: "Hierarchy is published." and "You can add, rename, reorder or remove items at any time.", because neither feature exists.
6. **The level 3 menu has only Add specification and Delete.** Recommended: add Edit, Move up and Move down on every level, as agreed in stage 1 (question 11).
7. **The specification dialog numbers every row "1", and says "1 ROWS".** Recommended: number rows 1, 2, 3 and say "1 row" / "2 rows".
8. **The root card's pencil, "Documentation / Guide" and "How to create a structure".** Recommended: not built (stage 1, question 13).
9. **After publishing, where is the editor?** Figma's published page has the ⋯ menus and the root's "Add Level", which cover every change. Recommended: the published page is where changes are made after publishing; the editor route stays reachable from the browser but has no link once published.
10. **Where the item type shows in the tree.** Figma shows only the name and code. Recommended: the item type is shown only in the counts ("3 Floors") and as the tooltip of the row's type icon, so the rows stay as in Figma.
11. **Row icons per item type (tower, floor, unit, clubhouse).** Figma uses a different icon per kind, but item types are free text. Recommended: one icon per level (level 1 building, level 2 layers, level 3 door), taken from Figma's three icons.

# Module Inventory

Each module has its own folder: copy `_template/` to `docs/modules/<module>/`.

- `README.md`: spec (scope, workflows, business rules, API contract, acceptance criteria)
- `figma.md`: Figma page registry (one row per page/frame, used by `/figma-to-module`)
- `db.md`: tables and ERD for the module (from `/db-design`)

Start a module with `/new-module <name>`.

| Module        | Folder         | Status                                          | Owner   | Dependencies   | Figma      |
| ------------- | -------------- | ----------------------------------------------- | ------- | -------------- | ---------- |
| auth | [auth/](auth/) | In progress | Auth session | None | [figma.md](auth/figma.md) |
| project | [project/](project/) | Stage 3 (Database) done | Project session | auth | [figma.md](project/figma.md) |

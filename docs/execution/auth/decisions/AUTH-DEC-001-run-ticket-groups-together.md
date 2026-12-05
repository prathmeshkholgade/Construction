# AUTH-DEC-001: Some auth tickets may run at the same time

- **Status:** accepted (product owner, 2026-12-04)
- **Answers:** none
- **Tickets:** AUTH-006 to AUTH-013, AUTH-015

## Decision

Auth was to be built one ticket at a time, without parallel sub-agents or task worktrees. That still holds for AUTH-001 to AUTH-005, AUTH-014 and AUTH-016. The others may run in these groups, one group after another:

| Order | Tickets |
| ----- | ------- |
| 1 | AUTH-001, then 002, 003, 004 and 005, each alone |
| 2 | AUTH-006, AUTH-007 and AUTH-008 together |
| 3 | AUTH-009 and AUTH-015 together |
| 4 | AUTH-010 and AUTH-012 together |
| 5 | AUTH-011 and AUTH-013 together |
| 6 | AUTH-014, then AUTH-016, each alone |

- Before a group starts, the module session commits what its tickets share: routes, route registration, store, endpoint lists and anything in `shared/`. The tickets do not edit those files.
- Each ticket has its own branch and folder (`agent/auth/<TICKET-ID>-<slug>`, in `.claude/worktrees/`), test database and ports. A test database has a name that ends in `_test`. `construction_auth` is never used for this.
- A finished ticket is reviewed and merged into `feature/auth`, and all tests run there before the next group starts.
- Only `feature/auth` is pushed. `git worktree prune` is never run, because it would remove the registration of this module folder. A finished task folder is removed with `git worktree remove` only.
- No other module starts before `auth` is in `testing`. That rule does not change.

## Change on 2026-12-05

Group 2 (AUTH-006, 007 and 008) ran at the same time and worked, but the laptop has 8 GB of memory, and three copies of the API, the web server and the test browsers filled it. The product owner chose to build the rest one ticket at a time, in the module folder, without task folders: AUTH-009, 015, 010, 012, 011, 013, 014, then 016. Browser tests run in one browser. While a ticket is built, only its own tests run; all tests run before each commit.

## Change on 2026-12-05, after AUTH-009

The product owner asked why AUTH-015 came before AUTH-010. There was no dependency reason: AUTH-015 has no blockers and kept its early place from the plan for groups. Without groups, the user's journey decides: AUTH-010, 011, 012, 013, 014, then 015 and 016. AUTH-011 needs AUTH-010; AUTH-013 and 014 need AUTH-012.

## Why

The core login tickets change the same files, so running them together would cost more than it saves. The later ones mostly touch different parts. 16 rounds become 11.

## Alternatives rejected

- All 16 in order: safe, but slower.
- Backend and screens of one ticket at the same time: each ticket is small, so merging would take as long as it saves.

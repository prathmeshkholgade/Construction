# PLAN-001: Load a project's plan

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** None (can start immediately)
- **Cites:** README "Interfaces" (router, GET `/`, Objects), "The plan"; db.md "Main queries"; DEC-002, DEC-012, DEC-045
- **Figma:** none (API; the page is PLAN-011)

## What to build

Anyone in the organization with `projects.view` opens a project's plan and gets every activity with its sub-activities, in plan order, in one answer, with the project's name, code and dates and whether its structure is published. A project without a plan yet answers an empty plan. This ticket mounts the module's router and builds the project scoping every later endpoint reuses. **Done by the module session itself** (it adds the router line to the shared route index), not by a sub-agent.

## Acceptance criteria

- [ ] GET `/api/projects/:projectId/plan` answers 200 with the Plan object of the contract: activities in plan order, each with its SubActivities in order, codes formatted `ACT-001` by the shared helper, money as text with two decimals, dates `YYYY-MM-DD`
- [ ] A project without a plan answers a Plan with `activities: []`; nothing is written
- [ ] SubActivity carries its responsible organization (`partnerId`, `code`, `name`, `status`), person (`id`, `fullName`, `status`), locations with `wbsId` and `path`, `lastEditedBy`, `lastEditedAt`, the latest decision and `predecessors`
- [ ] `structurePublished` is true only for a published project structure
- [ ] Errors: a project of another organization or unknown is 404 `NOT_FOUND`; a bad `projectId` is 422 with `commonMessages.id.invalid`
- [ ] Permissions: a Member with `projects.view` may; without a login 401
- [ ] The router is mounted at `/api/projects/:projectId/plan` above the `/projects` line
- [ ] Test cases listed in `docs/execution/planning/TEST-CASES.md`

## Out of scope

- Any write (PLAN-002 on). The page (PLAN-011).

## Verification


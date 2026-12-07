# PLAN-010: Build the planning screen parts and the page's route

- **Status:** ready-for-agent
- **Module:** planning
- **Blocked by:** PLAN-001
- **Cites:** figma.md "Shared parts and our own"; README "Interfaces" (Objects); `.claude/rules/frontend.md`
- **Figma:** frames 2019:38550, 2019:39008, 2019:39733 (panel and table parts)

## What to build

The parts only this module uses, styled from the Figma tokens and reused by the page and dialog tickets: the activities panel with its tree rows, the sub-activity table, the activity blocks of the Add dialogs, and the status badges for Not planned, Pending, Approved and Rejected. Also the plumbing every screen ticket needs: the page route `/projects/:projectId/planning`, the sidebar's "Planning & Scheduling" entry as a link, the API service, the slice that loads the plan, and the MSW handlers for tests. **Done by the module session itself**, because it edits shared files (route paths, routes, sidebar, store, API endpoints) before any screen sub-agent starts.

## Acceptance criteria

- [ ] `ActivitiesPanel`, `ActivityTreeRow`, `SubActivityTable`, `ActivityBlocks` and the status badge render from props, with RTL tests (outline numbers from `formatOutlineNumber`, working days from `countWorkingDays`, the activity pill from its sub-activities, A5)
- [ ] The sidebar's "Planning & Scheduling" links to the planning page of the open project and is active on it
- [ ] The slice loads the plan through the service and the shared Axios client; loading, loaded and failed states
- [ ] Parts are keyboard reachable and labelled; screenshot of each part compared with its frame
- [ ] Test cases listed in `TEST-CASES.md`

## Out of scope

- The page's states and the dialogs (PLAN-011 on).

## Verification


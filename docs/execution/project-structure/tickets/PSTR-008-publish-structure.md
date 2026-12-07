# PSTR-008: Publish the structure

- **Status:** ready-for-agent
- **Module:** project-structure
- **Blocked by:** PSTR-002
- **Cites:** README "The structure"; db.md "Edit and publish"; DEC-035
- **Figma:** none (API; the confirmation is PSTR-016)

## What to build

A user with `project_structure.manage` publishes the draft structure; who and when are recorded and everyone with `projects.view` can see it. Publishing again changes nothing.

## Acceptance criteria

- [ ] 200 with the Structure, `status` published and `publishedAt` set; a Member now sees the items
- [ ] Already published: 200 with the current structure, `publishedAt` unchanged
- [ ] Errors: no items (or no structure) returns 409 `CONFLICT` with `publishEmpty`
- [ ] Permissions: Member 403; another organization's project 404
- [ ] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Unpublishing (out of scope)

## Verification

<Filled when done.>

# PSTR-016: Publish the structure from the editor

- **Status:** done (2026-12-07)
- **Module:** project-structure
- **Blocked by:** PSTR-008, PSTR-010
- **Cites:** figma.md "Publish confirmation", "Published, success"
- **Figma:** editor footer; ConfirmDialog (shared)

## What to build

"Publish Structure" asks for confirmation, publishes, and shows the published page with "Structure published."; "Save as draft" leaves the editor.

## Acceptance criteria

- [x] Confirmation texts as in figma.md; the success alert after publishing
- [x] An empty structure shows the `publishEmpty` message
- [x] Test cases listed in `docs/execution/project-structure/TEST-CASES.md`

## Out of scope

- Nothing beyond the other tickets

## Verification

- "Publish Structure" in the editor opens the shared `ConfirmDialog`: "Publish the structure?", "Everyone who can view this project will see it. You can still change it after publishing.", Cancel and "Publish". Publish calls `publishStructure` and goes to the structure page with `{ published: true }` in the history state, where "Structure published." shows (`Alert`, tone success) above the published structure. Opening the page otherwise shows no message.
- The API's refusal stays in the dialog: without items, the shared `publishEmpty` message.
- "Save as draft" leaves the editor (PSTR-010, design answer: the Dashboard while a draft).
- The enabled button checked against the editor bar of 2019:36237 (159x44, `primary-strong`, 13 px semibold, as in Figma). The dialog and the message have no Figma frame (figma.md "States without a Figma frame") and use the shared parts unchanged.

Test cases: PSTR-TC-193 to PSTR-TC-197.

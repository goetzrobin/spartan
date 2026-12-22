# Handoff: the select conversion for 2.0 (helper38, branch `claude/helper38-select-next-target`)

Built on pull request 183 (`4e89306f`), so it goes in after it. The shapes are confirmed by helper32 for
`select-next` at `b8a603ed`.

## What the health check `Brain Select` does now

- On brain 1.x, or while the helm copy of the workspace is the one of 1.x: as in 183.
- When the helm copy is the one of 2.0 (`hlm-select-trigger.ts` has `hlm-select-trigger-icon`): the trigger becomes
  `<button hlmSelectTrigger>` with `<hlm-select-trigger-icon />` last, for the early select and for the one of 1.11.
  `buttonId` becomes `id`. This is the row `helm-trigger-element` of the select map.
- The finding names what changes without an error: `[items]` or `itemToStringLabel`, a one-way `[value]`, the place of
  the popup, `[modal]`, and `HlmSelectTriggerIcon` for a component that imports single parts.
- `compareWith` becomes `isItemEqualToValue` on both. The brain package `0.0.1-alpha.500` calls the function in both
  orders itself, so the order of the arguments does not matter.
- Left to a person: `forceInvalid`, an `id` beside `buttonId`, a plain `#ref`, an `ng-icon[hlm]` in the trigger (the
  early trigger dropped its own icon for it, the one of 1.11 does not), a label outside a group, `open`, `closeDelay`.

A test compiles the converted templates with strict templates against `libs/helm/select-next`.

## Open

- The other rows of the select map (`itemToString`, `state`, `offsetX`, the value templates) are still reported by no
  health check. A template can compile or fail with them after this fix.
- Until stage 5 the CLI ships the select of 1.x, so nothing of the 2.0 part runs in a workspace yet.

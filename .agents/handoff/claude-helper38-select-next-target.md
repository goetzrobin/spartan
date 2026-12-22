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

## Design: a health check `Select 2.0`

Not built. It would call `describeFinding`, and the fence allows that only for the files in its list `DYNAMIC`, which
waits for the owner. The rows are the 63 of the select map on helper32's branch at `b8a603ed`.

- It runs on brain 2.0, visits the user's files as `Tooltip 2.0` does, and skips helm copies.
- Report only, no fix: 8 of the reported rows are marked `script` in the map and could become a script later, but each needs its own proof.
- A finding goes away when the code is changed, so every reported row needs a sign that 2.0 never has.
- Tests: one case for each row, one that 2.0 templates give no finding, one that every row exists in the map, and the
  grammar of each message.

### Report: an input or output of the root that 2.0 does not have (8)

On `hlm-select`, `[hlmSelect]`, `brn-select` and `[brnSelect]`.

`item-to-string`, `is-single-value-present`, `offset-x`, `state`, `state-changed`, `closed`, `close-on-outside`, `scroll-strategy`

### Report: a part or attribute that 2.0 does not have (15)

The element, attribute or variable is enough to know it is 1.x. `trigger-force-invalid` counts on the trigger only, `portal-context` and `portal-class` on the portal only.

`trigger-force-invalid`, `brain-popover-attribute`, `content-element`, `portal-context`, `portal-class`, `helm-show-scroll`, `scroll-up`, `scroll-down`, `placeholder`, `value-template`, `values-template`, `helm-values-content`, `helm-value-attribute`, `attr-data-hidden`, `var-select-width`

### Report: a name that code imports (5)

`config-provider` only with one of its three 1.x keys, because 2.0 has the same function.

`base-token`, `item-token`, `types`, `value-accessors`, `config-provider`

### Leave to another check (6)

`Names 2.0 does not have` reports `multiple-root`, `data-state 2.0` the variants of `data-state`, and `Brain Select` converts the rest.

`multiple-root`, `helm-trigger-element`, `helm-trigger-button-id`, `helm-scroll-up`, `helm-scroll-down`, `attr-data-state`

### Cannot be told from 2.0 code (10)

The same text is right in both, so a finding would come back in every run. `Brain Select` names the first three while a template still has a sign of 1.x. The others stay in the migration guide.

`value`, `align`, `side-offset`, `group-label`, `config-inject`, `key-manager`, `item-members`, `unchanged-names`, `helm-root-element`, `focus-model`

### Nothing to do, or a notice (19)

As in the checks for popover and hover card, no finding.

`data-attribute-presence`, `touched-on-blur`, `helm-trigger-size`, `brain-trigger`, `trigger-aria-invalid`, `group`, `separator`, `list`, `item`, `item-id`, `value-placeholder`, `is-item-equal`, `value-change`, `disabled`, `align-item-with-trigger`, `modal-default`, `drag-to-select`, `removed-item-resets`, `keyboard`

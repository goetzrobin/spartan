# Handoff: the look of the helm autocomplete (branch `claude/helper31-autocomplete-style`)

Base: `claude/ci-unit-shards` at `9b367702d`. Scope: `libs/helm/autocomplete-next`, its story and its e2e spec.

## What was measured on `/test/autocomplete-next/default` (28 December, port 4311)

- The popup stands 6 px under the input group (`sideOffset: 6` in `hlm-autocomplete.token.ts`). Already on the base.
- The popup has the left edge and the width of the input group, not of the input. Already on the base
  (`BrnComboboxAnchorRegistry`).
- `HlmAutocompleteClear` has the classes of the ghost icon button of an input group. Already on the base.
- `HlmAutocompleteTrigger` had no class. Repaired here.

The first two had a unit test only (`hlm-autocomplete-popup-position.spec.ts`, `brn-autocomplete-anchor.spec.ts`).
The e2e test "autocomplete-next popup position" now measures both in the page.

## The trigger

- Inside `hlmAutocompleteInputGroup` it is the ghost `icon-xs` button of the input group, as shadcn's `ComboboxInput`
  renders its trigger (`InputGroupButton size="icon-xs" variant="ghost" render={<ComboboxTrigger />}`,
  `apps/v4/registry/bases/base/ui/combobox.tsx:85-92`, read on 28 December).
- shadcn hides that trigger while a clear button is in the group
  (`group-has-data-[slot=combobox-clear]/input-group:hidden`). Our clear button stays in the page with `hidden`, so the
  rule here is `group-has-[[data-slot=autocomplete-clear]:not([hidden])]/input-group:hidden`.
- shadcn removes the background of the open trigger with `data-pressed:bg-transparent`. Base UI sets `data-pressed` on
  the trigger while the popup is open (`combobox/utils/stateAttributesMapping.ts:8`,
  `utils/popups/popupStateMapping.ts:39-46`, v1.10.0). Our trigger has `data-popup-open` then and no `data-pressed`, so
  the class here is `data-popup-open:bg-transparent`.
- Everywhere it has `spartan-combobox-trigger`, as shadcn's `ComboboxTrigger` has `cn-combobox-trigger` and as
  `HlmComboboxTrigger` has it. Outside an input group that is all: the app gives it its look.
- 1.x has no trigger part (`libs/helm/autocomplete/src/lib`), so there is nothing to compare with.
- The two utilities of the trigger in a group are a constant of their own (`TRIGGER_IN_INPUT_GROUP`), not part of the
  string with `spartan-combobox-trigger`. In shadcn they are on the `InputGroupButton` of `ComboboxInput`, in a string
  without a theme class. In one string with `spartan-combobox-trigger` the ratchet (`shadcnParity`) counts them as
  classes of `combobox-trigger` that shadcn does not have, and the count goes up by one. For the lead to confirm.
- As for the clear button: do not add `hlmInputGroupButton` or `hlmBtn` to a trigger in the group.

## Tests

- `libs/helm/autocomplete-next/src/lib/hlm-autocomplete-trigger.spec.ts`
- `apps/ui-e2e/src/autocomplete-next/autocomplete-next.spec.ts`: "popup position" and "with trigger" (story
  `WithTrigger`, test page `/test/autocomplete-next/with-trigger`, a11y baseline row at 0).

## Open

- The brain trigger has no `data-pressed`. Base UI has it. Not built here: it is a behaviour of the brain part.
- The theme has no `spartan-autocomplete-trigger` class. The combobox one is used.
- Not checked: whether shadcn has an autocomplete component of its own. Its combobox source was the reference.

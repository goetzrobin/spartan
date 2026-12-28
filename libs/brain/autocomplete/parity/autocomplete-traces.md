# Autocomplete traces

Sources, each test listed once:

- Base UI `packages/react/src/autocomplete`, commit 37df60d (v1.10.0). Ids `ac-<n>`. Base UI builds the autocomplete on its combobox, so the combobox behaviour it shares sits in `libs/brain/combobox/parity/combobox-traces.md`; these are the tests of the autocomplete parts.
- ng-primitives has no autocomplete, so no ids come from it.
- Our own Angular cases: ids `acng-<n>`.
- 1.x tests of the autocomplete, commit 1018df53. Ids `old-ac-<n>`, in the last part.

The autocomplete (`libs/brain/autocomplete`) is the older primitive: `BrnAutocomplete` sits on `BrnPopover` from `libs/brain/popover` (the CDK overlay), and the CDK `ActiveDescendantKeyManager` moves the active option. DOM focus stays on the input. The input holds the query (`search`); the consumer filters the items. A selection sets `value` and closes the content. `brnAutocompleteSearch` puts the input inside the content. It is not on the new popover engine, so no trace here is `shared` with `libs/brain/popover-next`.

The rewrite is `libs/brain/autocomplete-next` with `libs/helm/autocomplete-next`: its own explicit-state model (the typed value, the inline completion, the highlight) on `BrnPopover` from `libs/brain/popover-next` and `BrnFormControl` from `libs/brain/form-control-next`, beside `libs/brain/combobox-next`, whose model always has a selection. A note that starts with "Ours", "Reading" or "No" describes the 1.x primitive and stands until a test of the rewrite closes the trace.

Each note holds the layer and one status:

- **covered**: a spartan test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. A line after it says how ours differs, where it does.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the behaviour cannot exist here, or spartan deliberately does not offer it. The reason follows.
- **react-only**: the test is about React itself.

Layers: **browser** (real DOM) for every trace except one **server** trace.

Spec files: `brain` is `libs/brain/autocomplete/src/lib/brn-autocomplete.spec.ts`; `helm form`, `helm accessibility` and `helm aria-invalid` are `hlm-autocomplete-form.spec.ts`, `hlm-autocomplete-accessibility.spec.ts` and `hlm-autocomplete-aria-invalid.spec.ts` in `libs/helm/autocomplete/src/lib/__tests__`; `e2e` is `apps/ui-e2e/src/autocomplete/autocomplete.spec.ts` and `e2e manual` is `autocomplete.manual.spec.ts` next to it.

Tests of the rewrite: `brain next` is a spec in `libs/brain/autocomplete-next/src/lib`, `helm next` one in `libs/helm/autocomplete-next/src/lib`, `e2e next` one in `apps/ui-e2e/src/autocomplete-next`.

A family (`describe.for`, `it.each`) is one line. "Reading" means I read our code and ran no test.

# Base UI autocomplete tests

## AutocompleteItem.test.tsx

### prop: onClick

1. `ac-1` **calls onClick when clicked with a pointer** (browser; covered)
   brain next `brn-autocomplete-item.spec.ts`: "calls onClick when clicked with a pointer".
2. `ac-2` **calls onClick when selected with Enter key (via root interaction)** (browser; covered)
   brain next `brn-autocomplete-item.spec.ts`: "calls onClick when selected with Enter key (via root interaction)".

3. `ac-3` **does not expose data-selected when reopening after a value is chosen** (browser; covered)
   brain next `brn-autocomplete-item.spec.ts`: "does not expose data-selected when reopening after a value is chosen".

## AutocompleteRoot.test.tsx

1. `ac-4` **exposes the orientation attribute rendered by Separator** (browser; covered)
   brain next `brn-autocomplete-field.spec.ts`: "exposes the orientation attribute rendered by Separator".

### manual unmount lifecycle

1. `ac-5` **automatically unmounts with an actions ref and completes closing once** (browser; covered)
   brain next `brn-autocomplete-unmount.spec.ts`: "automatically unmounts with an actions ref and completes closing once". The popover actions are the root's `api`; `openChangeDetails` offers `preventUnmountOnClose()`. Fails when `unmount()` on a closed popup completes the close again.
2. `ac-6` **keeps the popup mounted until the unmount action completes closing** (browser; covered)
   brain next `brn-autocomplete-unmount.spec.ts`: "keeps the popup mounted until the unmount action completes closing". The popover actions are the root's `api`; `openChangeDetails` offers `preventUnmountOnClose()`. Fails when `unmount()` does nothing, when the opt-out is ignored, and when a close through `open` keeps an old opt-out.
3. `ac-7` **clears the opt-out when a controlled reopen interrupts a pending unmount** (browser; covered)
   brain next `brn-autocomplete-unmount.spec.ts`: "clears the opt-out when a controlled reopen interrupts a pending unmount". The popover actions are the root's `api`; `openChangeDetails` offers `preventUnmountOnClose()`. Fails when the opt-out is ignored, and when a close through `open` keeps an old opt-out.
4. `ac-8` **ignores an opt-out on a canceled close** (browser; covered)
   brain next `brn-autocomplete-unmount.spec.ts`: "ignores an opt-out on a canceled close". The popover actions are the root's `api`; `openChangeDetails` offers `preventUnmountOnClose()`. Fails when `cancel()` is ignored, and when a later close keeps an old opt-out.
5. `ac-9` **keeps the opt-out when a controlled close is applied in a transition** (react-only: AutocompleteRoot.test.tsx:167, wraps the controlled close in `React.startTransition`)
6. `ac-10` **closes through the `close` action so `onOpenChange` can opt out** (browser; covered)
   brain next `brn-autocomplete-unmount.spec.ts`: "closes through the `close` action so `onOpenChange` can opt out". The popover actions are the root's `api`; `openChangeDetails` offers `preventUnmountOnClose()`. Fails when `close()` or `unmount()` does nothing, and when the opt-out is ignored.
7. `ac-11` **ignores `unmount` while the popup is open** (browser; covered)
   brain next `brn-autocomplete-unmount.spec.ts`: "ignores `unmount` while the popup is open". The popover actions are the root's `api`; `openChangeDetails` offers `preventUnmountOnClose()`. Fails when `unmount()` closes an open popup.
8. `ac-12` **unmounts when `close` and `unmount` are called in one batch** (browser; covered)
   brain next `brn-autocomplete-unmount.spec.ts`: "unmounts when `close` and `unmount` are called in one batch". The popover actions are the root's `api`; `openChangeDetails` offers `preventUnmountOnClose()`. With a controlled `open`, `close()` waits for the consumer, and the engine records the `unmount()` on that waiting close. Fails when the engine ignores `unmount()` while the close waits.
9. `ac-13` **still unmounts on a later close after `unmount` was called while open** (browser; covered)
   brain next `brn-autocomplete-unmount.spec.ts`: "still unmounts on a later close after `unmount` was called while open". The popover actions are the root's `api`; `openChangeDetails` offers `preventUnmountOnClose()`. Fails when `unmount()` closes an open popup, and when a later close holds the popup.
10. `ac-14` **still unmounts on a later close after `unmount` and a reopen in one batch** (browser; covered)
    brain next `brn-autocomplete-unmount.spec.ts`: "still unmounts on a later close after `unmount` and a reopen in one batch". The popover actions are the root's `api`; `openChangeDetails` offers `preventUnmountOnClose()`. Fails when `close()` or `unmount()` does nothing, and when a later close holds the popup.
11. `ac-15` **does not call `onOpenChange` when the `close` action is called while closed** (browser; covered)
    brain next `brn-autocomplete-unmount.spec.ts`: "does not call `onOpenChange` when the `close` action is called while closed". The popover actions are the root's `api`; `openChangeDetails` offers `preventUnmountOnClose()`. Fails when `close()` on a closed popup asks for a change.
12. `ac-16` **completes closing once when `unmount` is called twice in one batch** (browser; covered)
    brain next `brn-autocomplete-unmount.spec.ts`: "completes closing once when `unmount` is called twice in one batch". The popover actions are the root's `api`; `openChangeDetails` offers `preventUnmountOnClose()`. Fails when `unmount()` does nothing or completes a closed popup again, and when the opt-out is ignored.

### keyboard interactions

1. `ac-108` **does not fill the input with the highlighted item on an Enter that commits IME text** (browser; covered)
   brain next `brn-autocomplete-keyboard.spec.ts`: "does not fill the input with the highlighted item on an Enter that commits IME text". New upstream in v1.10.0.
2. `ac-17` **closes popup on Tab after selecting with Enter and typing again** (browser; covered)
   brain next `brn-autocomplete-keyboard.spec.ts`: "closes popup on Tab after selecting with Enter and typing again".
3. `ac-18` **fills the input with the highlighted item on Space while the input is empty** (browser; covered)
   brain next `brn-autocomplete-keyboard.spec.ts`: "fills the input with the highlighted item on Space while the input is empty".

### input inside popup composition

1. `ac-19` **commits a keyboard selection, restores trigger focus, and preserves it on reopen** (browser; covered)
   brain next `brn-autocomplete-popup-input.spec.ts`: "commits a keyboard selection, restores trigger focus, and preserves it on reopen".
2. `ac-20` **preserves the typed value when the popup is dismissed with Escape** (browser; covered)
   brain next `brn-autocomplete-popup-input.spec.ts`: "preserves the typed value when the popup is dismissed with Escape".

3. `ac-21` **should handle browser autofill** (browser; covered)
   brain next `brn-autocomplete-hidden-input.spec.ts`: "applies hidden-input autofill to the popup input value". Removed upstream in v1.10.0; its successor `ac-109` has the same test.
4. `ac-109` **applies hidden-input autofill to the popup input value** (browser; covered)
   brain next `brn-autocomplete-hidden-input.spec.ts`: "applies hidden-input autofill to the popup input value". New upstream in v1.10.0, in place of `ac-21`. The root renders the hidden input; the model proposes the autofilled value. Fails when the model proposes nothing or another reason, and when the model starts with the input beside the trigger.
5. `ac-110` **ignores hidden-input autofill when the visible input owns the form value** (browser; covered)
   brain next `brn-autocomplete-hidden-input.spec.ts`: "ignores hidden-input autofill when the visible input owns the form value". New upstream in v1.10.0. Fails when the model does not ask which input owns the form value.
6. `ac-111` **ignores hidden-input autofill when $name** (browser; covered)
   brain next `brn-autocomplete-hidden-input.spec.ts`: "ignores hidden-input autofill when %s". New upstream in v1.10.0, in place of `ac-22` and `ac-27`. A family (`each`): readOnly, disabled. Fails when neither the autocomplete model nor the form control refuses the value; each of the two refuses it alone.
7. `ac-22` **ignores hidden-input autofill when readOnly** (browser; covered)
   brain next `brn-autocomplete-hidden-input.spec.ts`: "ignores hidden-input autofill when %s". Removed upstream in v1.10.0; its successor is `ac-111`.
8. `ac-23` **opens the list with the arrow keys but does not commit on item press when readOnly** (browser; covered)
   brain next `brn-autocomplete-read-only.spec.ts`: "opens the list with the arrow keys but does not commit on item press when readOnly".
9. `ac-24` **does not fill the input with the highlighted item when readOnly** (browser; covered)
   brain next `brn-autocomplete-read-only.spec.ts`: "does not fill the input with the highlighted item when readOnly".
10. `ac-25` **drops a pending inline completion when readOnly is turned on** (browser; covered)
    brain next `brn-autocomplete-read-only.spec.ts`: "drops a pending inline completion when readOnly is turned on".
11. `ac-26` **exposes aria-autocomplete="none" when readOnly** (browser; covered)
    brain next `brn-autocomplete-read-only.spec.ts`: "exposes aria-autocomplete="none" when readOnly".
12. `ac-27` **ignores hidden-input autofill when disabled** (browser; covered)
    brain next `brn-autocomplete-hidden-input.spec.ts`: "ignores hidden-input autofill when %s". Removed upstream in v1.10.0; its successor is `ac-111`.
13. `ac-28` **should pass autoComplete to the visible input** (browser; covered)
    brain next `brn-autocomplete-read-only.spec.ts`: "should pass autoComplete to the visible input". Fails when the hidden input keeps the name, when the visible one has none, and when the hidden input has no id.
14. `ac-29` **does not expose data-placeholder on Trigger or InputGroup** (browser; covered)
    brain next `brn-autocomplete-read-only.spec.ts`: "does not expose data-placeholder on Trigger or InputGroup".

### highlight when items change

1. `ac-112` **preserves the typed input when a hovered item moves in $mode mode (keepHighlight=$keepHighlight)** (browser; covered)
   brain next `brn-autocomplete-items-change.spec.ts`: "preserves the typed input when a hovered item moves in $mode mode (keepHighlight=$keepHighlight)". New upstream in v1.10.0. A family (`each`): inline and both, each with and without keepHighlight.
2. `ac-113` **updates the $mode keyboard completion when a moved item changes its label** (browser; covered)
   brain next `brn-autocomplete-items-change.spec.ts`: "updates the $mode keyboard completion when a moved item changes its label". New upstream in v1.10.0. A family (`each`): inline, both.
3. `ac-114` **accepts the first async result with $name** (browser; covered)
   brain next `brn-autocomplete-items-change.spec.ts`: "accepts the first async result with $name". New upstream in v1.10.0. A family (`each`): autoHighlight after typing, autoHighlight="always" on open.
4. `ac-115` **resets a keyboard highlight when typing restarts autoHighlight under the same trimmed query** (browser; covered)
   brain next `brn-autocomplete-items-change.spec.ts`: "resets a keyboard highlight when typing restarts autoHighlight under the same trimmed query". New upstream in v1.10.0.
5. `ac-116` **$name when refreshed results reorder the matches** (browser; covered)
   brain next `brn-autocomplete-items-change.spec.ts`: "$name when refreshed results reorder the matches". New upstream in v1.10.0. A family (`each`): keeps the item under the same query, keeps the index under a new query.

### prop: onItemHighlighted

1. `ac-30` **passes native mouse and pointer events for pointer highlights** (browser; covered)
   brain next `brn-autocomplete-highlight-event.spec.ts`: "passes native mouse and pointer events for pointer highlights". Recorded difference: the items listen to `pointermove` and `pointerleave`, where Base UI listens to `mousemove` and `pointerout`, so the test dispatches those; the details carry the event that was dispatched. Highlights that no pointer event caused report `event: null`.

### prop: autoHighlight

1. `ac-31` **calls onItemHighlighted when the popup auto highlights on open** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "calls onItemHighlighted when the popup auto highlights on open".
2. `ac-32` **highlights the first item when typing and keeps it during filtering** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "highlights the first item when typing and keeps it during filtering".
3. `ac-33` **does not highlight on open via click or when pressing arrow keys initially** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "does not highlight on open via click or when pressing arrow keys initially".
4. `ac-34` **highlights the first item when opening via ArrowDown** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "highlights the first item when opening via ArrowDown".
5. `ac-35` **links aria-activedescendant to the highlighted item after filtering** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "links aria-activedescendant to the highlighted item after filtering".
6. `ac-36` **does not highlight first/last item when pressing ArrowDown/ArrowUp initially** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "does not highlight first/last item when pressing ArrowDown/ArrowUp initially".
7. `ac-37` **retains highlight when clearing the query with autoHighlight enabled** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "retains highlight when clearing the query with autoHighlight enabled".
8. `ac-38` **highlights the first item immediately when behavior is "always"** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "highlights the first item immediately when behavior is "always"".
9. `ac-39` **keeps the latest pointer highlight on outside blur when behavior is "always"** (browser; covered)
   brain next `brn-autocomplete-inline.spec.ts`: "keeps the latest pointer highlight on outside blur when behavior is "always"". An inline list is its own model state; blur clears its highlight only when `autoHighlight` is not `'always'`. Fails when blur clears it with `'always'` too.

### prop: autoHighlight › asynchronous items

1. `ac-40` **highlights a candidate arriving after typing** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "highlights a candidate arriving after typing".
2. `ac-41` **highlights asynchronous results while an inline input stays focused** (browser; covered)
   brain next `brn-autocomplete-inline.spec.ts`: "highlights asynchronous results while an inline input stays focused". Fails when the input never reports its focus, so the inline state stays `outside` and the late results are not highlighted.
3. `ac-42` **handles asynchronous results after an inline input blurs with autoHighlight=%s** (browser; covered)
   brain next `brn-autocomplete-inline.spec.ts`: "handles asynchronous results after an inline input blurs with autoHighlight=%s". A family (`each`): true and 'always'. Fails, for `true`, when focus outside the input no longer turns off the deferred auto-highlight (Base UI `AriaCombobox.tsx` 1109-1117).
4. `ac-43` **discards the request when the clear button clears the query** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "discards the request when the clear button clears the query".
5. `ac-44` **discards the request when closing with keepMounted=%s** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "discards the request when closing with keepMounted=%s".
6. `ac-45` **discards the request when a controlled popup closes** (browser; covered)
   brain next `brn-autocomplete-auto-highlight.spec.ts`: "discards the request when a controlled popup closes".

### prop: keepHighlight

1. `ac-46` **keeps the current highlight when the pointer leaves the list** (browser; covered)
   brain next `brn-autocomplete-keep-highlight.spec.ts`: "keeps the current highlight when the pointer leaves the list".
2. `ac-47` **clears the highlight when the pointer leaves the list without keepHighlight** (browser; covered)
   brain next `brn-autocomplete-keep-highlight.spec.ts`: "clears the highlight when the pointer leaves the list without keepHighlight".
3. `ac-48` **continues keyboard navigation from the kept highlight after pointer leave** (browser; covered)
   brain next `brn-autocomplete-keep-highlight.spec.ts`: "continues keyboard navigation from the kept highlight after pointer leave".

### prop: mode

1. `ac-49` **mode="%s": uses the locale when applying the default filter** (browser; covered)
   brain next `brn-autocomplete-mode.spec.ts`: "mode="%s": uses the locale when applying the default filter".
2. `ac-50` **mode="list" (default): no inline overlay, consumer handles filtering** (browser; covered)
   brain next `brn-autocomplete-mode.spec.ts`: "mode="list" (default): no inline overlay, consumer handles filtering".
3. `ac-51` **mode="both": inline overlay + autocomplete handles filtering** (browser; covered)
   brain next `brn-autocomplete-mode.spec.ts`: "mode="both": inline overlay + autocomplete handles filtering".
4. `ac-52` **mode="both": hovering items should not change the inline overlay (preserve temporary value)** (browser; covered)
   brain next `brn-autocomplete-mode.spec.ts`: "mode="both": hovering items should not change the inline overlay (preserve temporary value)".
5. `ac-53` **mode="both": external controlled updates replace the temporary inline value** (browser; covered)
   brain next `brn-autocomplete-mode.spec.ts`: "mode="both": external controlled updates replace the temporary inline value".
6. `ac-54` **mode="both": a completion queued after a pointer highlight does not replace an external controlled update** (browser; covered)
   brain next `brn-autocomplete-mode.spec.ts`: "mode="both": a completion queued after a pointer highlight does not replace an external controlled update".
7. `ac-55` **mode="inline": static items with inline overlay** (browser; covered)
   brain next `brn-autocomplete-mode.spec.ts`: "mode="inline": static items with inline overlay".
8. `ac-56` **mode="none": static items without inline overlay** (browser; covered)
   brain next `brn-autocomplete-mode.spec.ts`: "mode="none": static items without inline overlay".

### scroll reset on input value change

1. `ac-57` **resets the list scroll position to the top when typing** (browser; covered)
   brain next `brn-autocomplete-mode.spec.ts`: "resets the list scroll position to the top when typing".
2. `ac-58` **mode="both": inline navigation does not reset the scroll to the top** (browser; covered)
   brain next `brn-autocomplete-mode.spec.ts`: "mode="both": inline navigation does not reset the scroll to the top".

### prop: filter

1. `ac-59` **mode="both": keeps filtering against the typed query during inline completion** (browser; covered)
   brain next `brn-autocomplete-filter.spec.ts`: "mode="both": keeps filtering against the typed query during inline completion".
2. `ac-60` **mode="inline": does not call a custom filter** (browser; covered)
   brain next `brn-autocomplete-filter.spec.ts`: "mode="inline": does not call a custom filter".
3. `ac-61` **mode="%s": uses a custom filter instead of the locale-aware default** (browser; covered)
   brain next `brn-autocomplete-filter.spec.ts`: "mode="%s": uses a custom filter instead of the locale-aware default".
4. `ac-62` **mode="%s": does not apply default filtering when filter is null** (browser; covered)
   brain next `brn-autocomplete-filter.spec.ts`: "mode="%s": does not apply default filtering when filter is null".

### prop: value

1. `ac-63` **treats a controlled null value as an empty query** (browser; covered)
   brain next `brn-autocomplete-filter.spec.ts`: "treats a controlled null value as an empty query".
2. `ac-64` **delivers a burst of controlled input without exceeding the update depth (mode="$mode")** (browser; covered)
   brain next `brn-autocomplete-filter.spec.ts`: "delivers a burst of controlled input without exceeding the update depth (mode="$mode")".

### prop: submitOnItemClick

1. `ac-65` **prevents submit on Enter when an item is highlighted by default (false)** (browser; covered)
   brain next `brn-autocomplete-form.spec.ts`: "prevents submit on Enter when an item is highlighted by default (false)".
2. `ac-66` **when true, clicking with pointer submits the owning form** (browser; covered)
   brain next `brn-autocomplete-form.spec.ts`: "when true, clicking with pointer submits the owning form". Recorded difference, tested in `brn-autocomplete-canceled-pick.spec.ts`: when a handler cancels the change of the pick, the form is not submitted, where Base UI still submits it with the old value.
3. `ac-67` **submits the form of the input when only the input is inside the form** (browser; covered)
   brain next `brn-autocomplete-form.spec.ts`: "submits the form of the input when only the input is inside the form".
4. `ac-68` **submits its own form when an unscoped control in another form owns the validation ref** (browser; covered)
   brain next `brn-autocomplete-form.spec.ts`: "submits its own form when an unscoped control in another form owns the validation ref".
5. `ac-69` **when true, pressing Enter in the Input submits the owning form when an item is highlighted** (browser; covered)
   brain next `brn-autocomplete-form.spec.ts`: "when true, pressing Enter in the Input submits the owning form when an item is highlighted".
6. `ac-70` **when true, clicking with pointer submits an associated external form when `form` is provided** (browser; covered)
   brain next `brn-autocomplete-form.spec.ts`: "when true, clicking with pointer submits an associated external form when `form` is provided".
7. `ac-71` **focusing the listbox should keep the input focused and maintain functionality** (browser; covered)
   brain next `brn-autocomplete-form.spec.ts`: "focusing the listbox should keep the input focused and maintain functionality".

### Form

1. `ac-72` **submits the typed input value when wrapped in Field.Root** (browser; covered)
   brain next `brn-autocomplete-form.spec.ts`: "submits the typed input value when wrapped in Field.Root".
2. `ac-73` **submits the typed input value when name is provided on Autocomplete.Root** (browser; covered)
   brain next `brn-autocomplete-form.spec.ts`: "submits the typed input value when name is provided on Autocomplete.Root".
3. `ac-74` **submits the popup input value through native FormData when rendering a field-aware input** (browser; covered)
   brain next `brn-autocomplete-hidden-input-form.spec.ts`: "submits the popup input value through native FormData when rendering a field-aware input". The field-aware input is `brnInput` on the same element. Fails when the input in the popup keeps the name, and when the hidden input has no value.
4. `ac-75` **submits the inline input value through native FormData** (browser; covered)
   brain next `brn-autocomplete-hidden-input-form.spec.ts`: "submits the inline input value through native FormData". Fails when the hidden input keeps the name, and when the visible one has none.
5. `ac-76` **server-renders only the inline input name for native FormData** (react-only: AutocompleteRoot.test.tsx:2698, renders with React's `renderToString`)
6. `ac-77` **server-renders only the outside-popup input name for native FormData** (react-only: AutocompleteRoot.test.tsx:2724, renders with React's `renderToString`)
7. `ac-78` **submits a default popup input value through native FormData before the popup opens** (browser; covered)
   brain next `brn-autocomplete-hidden-input-form.spec.ts`: "submits a default popup input value through native FormData before the popup opens". Fails when the model starts with the input beside the trigger, and when the hidden input has no value. Base UI starts with the input in the popup (`AriaCombobox.tsx:417`).
8. `ac-79` **server-renders the default popup input value without a form name before hydration** (react-only: AutocompleteRoot.test.tsx:2795, renders with React's `renderToString`)
9. `ac-80` **submits to an external form when `form` is provided** (browser; covered)
   brain next `brn-autocomplete-form.spec.ts`: "submits to an external form when `form` is provided".
10. `ac-81` **triggers native validation when required and empty** (browser; covered)
    brain next `brn-autocomplete-native-form.spec.ts`: "triggers native validation when required and empty". Recorded difference: the field error stays in the DOM with `hidden` while no error shows, where Base UI does not render it.
11. `ac-82` **clears external errors on change** (browser; covered)
    brain next `brn-autocomplete-field-validation.spec.ts`: "clears external errors on change". Recorded difference: the field error stays in the DOM with `hidden`, where Base UI removes it.
12. `ac-83` **submits the input value directly (not selection value)** (browser; covered)
    brain next `brn-autocomplete-form.spec.ts`: "submits the input value directly (not selection value)".
13. `ac-84` **Enter submits when no item is highlighted** (browser; covered)
    brain next `brn-autocomplete-form.spec.ts`: "Enter submits when no item is highlighted".
14. `ac-85` **pressing Enter in the Input submits the owning form when no item is highlighted** (browser; covered)
    brain next `brn-autocomplete-form.spec.ts`: "pressing Enter in the Input submits the owning form when no item is highlighted".
15. `ac-86` **pressing Enter in the List when it has focus submits the owning form** (browser; covered)
    brain next `brn-autocomplete-form.spec.ts`: "pressing Enter in the List when it has focus submits the owning form".

### object item stringification

1. `ac-87` **filters and displays using label for {label} objects** (browser; covered)
   brain next `brn-autocomplete-objects.spec.ts`: "filters and displays using label for {label} objects".
2. `ac-88` **uses itemToStringValue when object lacks label** (browser; covered)
   brain next `brn-autocomplete-objects.spec.ts`: "uses itemToStringValue when object lacks label".
3. `ac-89` **filters and displays using value for {value} objects** (browser; covered)
   brain next `brn-autocomplete-objects.spec.ts`: "filters and displays using value for {value} objects".

### Field

1. `ac-90` **sets `required` on the visible input** (browser; covered)
   brain next `brn-autocomplete-field.spec.ts`: "sets `required` on the visible input".
2. `ac-91` **[data-touched]** (browser; covered)
   brain next `brn-autocomplete-field.spec.ts`: "[data-touched]".
3. `ac-92` **[data-dirty]** (browser; covered)
   brain next `brn-autocomplete-field.spec.ts`: "[data-dirty]".

### Field › [data-filled]

1. `ac-93` **adds [data-filled] attribute when input has content** (browser; covered)
   brain next `brn-autocomplete-field.spec.ts`: "adds [data-filled] attribute when input has content".
2. `ac-94` **adds [data-filled] attribute when already filled with defaultValue** (browser; covered)
   brain next `brn-autocomplete-field.spec.ts`: "adds [data-filled] attribute when already filled with defaultValue".

### Field

1. `ac-95` **[data-focused]** (browser; covered)
   brain next `brn-autocomplete-field.spec.ts`: "[data-focused]".
2. `ac-96` **[data-invalid]** (browser; covered)
   brain next `brn-autocomplete-field.spec.ts`: "[data-invalid]".
3. `ac-97` **[data-valid]** (browser; covered)
   brain next `brn-autocomplete-field.spec.ts`: "[data-valid]".
4. `ac-98` **prop: validate** (browser; covered)
   brain next `brn-autocomplete-field-validation.spec.ts`: "prop: validate".
5. `ac-99` **prop: validationMode=onSubmit** (browser; covered)
   brain next `brn-autocomplete-field-validation.spec.ts`: "prop: validationMode=onSubmit".
6. `ac-100` **prop: validationMode=onChange** (browser; covered)
   brain next `brn-autocomplete-field-validation.spec.ts`: "prop: validationMode=onChange". Upstream runs it in jsdom only (`it.skipIf(!isJSDOM)`, AutocompleteRoot.test.tsx:3454); ours runs in the browser.
7. `ac-101` **prop: validationMode=onBlur** (browser; covered)
   brain next `brn-autocomplete-field-validation.spec.ts`: "prop: validationMode=onBlur". Upstream runs it in jsdom only (`it.skipIf(!isJSDOM)`, AutocompleteRoot.test.tsx:3487); ours runs in the browser and also checks the error text.
8. `ac-102` **Field.Label** (browser; covered)
   brain next `brn-autocomplete-field.spec.ts`: "Field.Label".
9. `ac-103` **Field.Description** (browser; covered)
   brain next `brn-autocomplete-field.spec.ts`: "Field.Description".

## AutocompleteValue.test.tsx

### prop: children

1. `ac-104` **renders current input value via function child** (browser; covered)
   brain next `brn-autocomplete-value.spec.ts`: "renders current input value via function child".
2. `ac-105` **renders function child with empty string when no value typed** (browser; covered)
   brain next `brn-autocomplete-value.spec.ts`: "renders function child with empty string when no value typed".
3. `ac-106` **overrides the display when children is a static ReactNode** (browser; covered)
   brain next `brn-autocomplete-value.spec.ts`: "overrides the display when children is a static ReactNode".
4. `ac-107` **renders complex ReactNode children** (browser; covered)
   brain next `brn-autocomplete-value.spec.ts`: "renders complex ReactNode children".

# Our own Angular cases

## Angular forms and the input

1. `acng-1` **writes a value from the form control to the input as its label** (browser; covered)
   brain next `brn-autocomplete-ng-forms.spec.ts`: "writes a value from the form control to the input as its label".
2. `acng-2` **reports a selection to the form control** (browser; covered)
   brain next `brn-autocomplete-ng-forms.spec.ts`: "reports a selection to the form control".
3. `acng-3` **ignores option clicks once disabled while open, from its input or from the form control** (browser; covered)
   brain: "ignores option clicks after disabling through its %s".
4. `acng-4` **reflects the state of the form control in data attributes and aria-invalid** (browser; covered)
   brain next `brn-autocomplete-ng-forms.spec.ts`: "reflects the state of the form control in data attributes and aria-invalid". data-invalid is the shown state (`field-1x:data-invalid-shown`).
5. `acng-5` **announces aria-invalid once the error state matcher reports the error** (browser; covered)
   helm aria-invalid: "is not announced while the error state matcher does not report the error". helm aria-invalid: "is announced once the error state matcher reports the error".
6. `acng-6` **lets the consumer set aria-invalid, and an explicit false wins over the error state matcher** (browser; covered)
   helm aria-invalid: "can be set by the consumer". helm aria-invalid: "keeps an explicit false from the consumer over the error state matcher".
7. `acng-7` **adds the description and error ids of its field to aria-describedby** (browser; covered)
   helm form: "adds description and error ids to aria-describedby".
8. `acng-8` **names the active option with aria-activedescendant and names the listbox** (browser; covered)
   helm accessibility: "exposes the active option and names the listbox".
9. `acng-9` **names the active option in the search variant** (browser; covered)
   helm accessibility: "exposes the active option for the search variant".
10. `acng-10` **closes on Tab without committing the active option** (browser; covered)
    helm accessibility: "closes the listbox without committing the active option on Tab". e2e manual: "should close popup when tabbing out". e2e manual: "should not select the highlighted option on tab out".
11. `acng-11` **selects the active option on Enter** (browser; covered)
    e2e manual: "should select highlighted option on enter".
12. `acng-12` **does not commit a disabled active option on Enter** (browser; covered)
    helm accessibility: "does not commit a disabled active option on Enter".
13. `acng-13` **does not commit a disabled active option on Enter in the search variant** (browser; covered)
    helm accessibility: "does not commit a disabled active option on Enter for the search variant".
14. `acng-14` **shows the options as the user types** (browser; covered)
    e2e: "should show options when typing".
15. `acng-15` **clears the value on Escape while closed, and leaves Escape alone when there is nothing to clear** (browser; covered)
    brain next `brn-autocomplete-ng-forms.spec.ts`: "clears the value on Escape while closed, and leaves Escape alone when there is nothing to clear".
16. `acng-16` **selects an option on click and shows its label in the input** (browser; covered)
    e2e: "should select an option". e2e: "should work within a form".
17. `acng-17` **renders on the server without touching the DOM** (server; covered)
    brain next `brn-autocomplete.server.spec.ts`: "renders on the server without touching the DOM".

Own test changed on purpose: `brn-autocomplete-keyboard.spec.ts:146`, "takes a real press on an item whose keyboard pick click never arrived". Before: after Enter with the item's click swallowed by a capture listener, the popup closed (`aria-expanded="false"`). After: it stays open (`aria-expanded="true"`). The close comes from the item's click, as in Base UI: the item's `onClick` commits the selection (`combobox/item/ComboboxItem.tsx:183-188`), and `handleSelection` closes the popup with reason `item-press` (`combobox/root/AriaCombobox.tsx:973`). Enter clicks the highlighted item (`combobox/utils/parts.ts:46-58`); when that click never reaches the item, nothing closes.

## 1.x

Every 1.x test of the autocomplete, once, under its spec file, with its title word for word. A trace here is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration. The 1.x library is untouched.

### libs/brain/autocomplete/src/lib/brn-autocomplete.spec.ts

1. `old-ac-1` **ignores option clicks after disabling through its %s** (browser)
   A family (`each`): one line for every case.

<!-- prettier-ignore -->
### libs/helm/autocomplete/src/lib/__tests__/hlm-autocomplete-accessibility.spec.ts

1. `old-ac-2` **exposes the active option and names the listbox** (browser)
2. `old-ac-3` **closes the listbox without committing the active option on Tab** (browser)
3. `old-ac-4` **exposes the active option for the search variant** (browser)
4. `old-ac-5` **does not commit a disabled active option on Enter** (browser)
5. `old-ac-6` **does not commit a disabled active option on Enter for the search variant** (browser)

<!-- prettier-ignore -->
### libs/helm/autocomplete/src/lib/__tests__/hlm-autocomplete-aria-invalid.spec.ts

1. `old-ac-7` **is not announced while the error state matcher does not report the error** (browser)
2. `old-ac-8` **is announced once the error state matcher reports the error** (browser)
3. `old-ac-9` **can be set by the consumer** (browser)
4. `old-ac-10` **keeps an explicit false from the consumer over the error state matcher** (browser)

<!-- prettier-ignore -->
### libs/helm/autocomplete/src/lib/__tests__/hlm-autocomplete-form.spec.ts

1. `old-ac-11` **adds description and error ids to aria-describedby** (browser)

### apps/ui-e2e/src/autocomplete/autocomplete.manual.spec.ts

1. `old-ac-12` **should close popup when tabbing out** (browser)
2. `old-ac-13` **should not select the highlighted option on tab out** (browser)
3. `old-ac-14` **should select highlighted option on enter** (browser)

### apps/ui-e2e/src/autocomplete/autocomplete.spec.ts

1. `old-ac-15` **should render autocomplete input** (browser)
2. `old-ac-16` **should show options when typing** (browser)
3. `old-ac-17` **should select an option** (browser)
4. `old-ac-18` **should pass accessibility checks** (browser)
5. `old-ac-19` **should pass accessibility checks when opened** (browser)
6. `old-ac-20` **should work within a form** (browser)
7. `old-ac-21` **should show loading state** (browser)

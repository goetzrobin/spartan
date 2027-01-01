# Combobox traces

Sources, each test listed once:

- Base UI `packages/react/src/combobox`, commit 37df60d (v1.10.0), with the shared suites its tests call (`packages/react/test`). Ids `cbx-<n>`.
- ng-primitives `packages/ng-primitives/combobox`, commit 9c4c57d. Ids `ngcbx-<n>`.
- Our own Angular cases: ids `cbng-<n>`.
- 1.x tests of the combobox, commit 1018df53. Ids `old-cbx-<n>`, in the last part.

The combobox (`libs/brain/combobox`) is the older primitive: `BrnCombobox` (single) or `BrnComboboxMultiple` (chips) sits on `BrnPopover` from `libs/brain/popover` (the CDK overlay), and the CDK `ActiveDescendantKeyManager` moves the active option. DOM focus stays on the input. The input sits either outside the content (`combobox` mode) or inside it, opened by a button (`brnComboboxTrigger`, `popup` mode). Items are projected children that filter themselves with `filter` and `search`. It is not on the new popover engine, so no trace here is `shared` with `libs/brain/popover-next`.

ng-primitives' listbox (`packages/ng-primitives/listbox`) is listed with the select, in `libs/brain/select/parity/select-traces.md`: neither ng-primitives' combobox nor ours is built on it.

Each note holds the layer and one status:

- **covered**: a spartan test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. A line after it says how ours differs, where it does.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the behaviour cannot exist here, or spartan deliberately does not offer it. The reason follows.
- **react-only**: the test is about React itself.

Layers: **browser** (real DOM) for almost every trace; **unit** for the filter functions; **server** for server rendering.

Spec files: `brain input`, `brain chip input` and `brain popover trigger` are `brn-combobox-input.spec.ts`, `brn-combobox-chip-input.spec.ts` and `brn-combobox-popover-trigger.spec.ts` in `libs/brain/combobox/src/lib`; `helm form`, `helm aria-invalid`, `helm disabled` and `helm multiple` are `combobox-form.spec.ts`, `hlm-combobox-aria-invalid.spec.ts`, `hlm-combobox-disabled.spec.ts` and `hlm-combobox-multiple-accessibility.spec.ts` in `libs/helm/combobox/src/lib/__tests__`; `e2e` is `apps/ui-e2e/src/combobox/combobox.spec.ts` and `e2e manual` is `combobox.manual.spec.ts` next to it.

A family (`describe.for`, `it.each`) is one line. "Reading" means I read our code and ran no test.

## The rewrite: `libs/brain/combobox-next`

The rewrite follows Base UI's `AriaCombobox`, the root that its combobox, autocomplete and filterable select share. Its tests are scored here from `libs/brain/combobox-next/src` (see `specs.json`). Design, in the order of work:

- **Model** (`src/lib/model/`, pure, state in `brnProgram`). `BrnComboboxState` is `closed` (with the `opening` highlight an arrow key asked for), `open` (`highlight`, `modality`, `queryChanged`), `closing` (`highlight` and the `closeQuery` frozen for the exit animation, Base UI's `closeQuery`) or `destroyed`. Every live kind holds the registered `entries` (key, value, label, disabled, group), the selection (`BrnSelectedValue` from select-next: `single` or `multiple`), the `inputValue`, the match `result` (`BrnFilterResult` from filter-next) and `pending`, the value and reason of a proposal not yet settled by the form control (a different value that arrives meanwhile is an outside write, not the answer). Multiple selection is in the model: a pick toggles, Backspace in an empty input and a chip remove press drop a value, and `mode-changed` swaps single and multiple.
- **Events** are what a directive saw: item registration, `value-changed` / `value-settled` from the form control, `input-value-changed` (an accepted input proposal) and `input-value-input-changed` (a controlled `inputValue`), `input-edited`, `composition-ended`, `key-pressed` (filter-next's key press with the caret), `input-pressed`, `item-hovered`, `items-left`, `item-pressed`, `clear-pressed`, `chip-remove-pressed`, `mode-changed`, the popover announcements `popup-opened` / `popup-closed` / `popup-hidden`, and `destroyed`. `BrnComboboxOutsideEvent` is `never`.
- **Commands** carry their reason: `propose-value` and `propose-input-value` (`BrnComboboxChangeReason`: the popover reasons plus `input-change`, `input-clear`, `input-press`, `clear-press`, `list-navigation`, `chip-remove-press`), `request-open` / `request-close` with an open or close reason, `report-highlight`, `scroll-into-view`, `move-caret` (Home/End edit the text) and `focus-input`. A keyboard pick (Enter, or Space with an empty input) holds `pick: { kind: 'clicking', key, cause }` in the open state and asks for the highlighted item to be pressed; the item reads the key event from the model when its click arrives. The pick is one-shot: any event clears it before its own step. Open item: a `click()` that never dispatches (a native disabled host) leaves the pick until the next event of any kind; clearing it in the step that asks for the press would lose the key event for the `item-pressed` that follows. The two ways out are carrying the cause on the DOM click event (an expando, rejected) or a new event the directive sends after `click()` returns (`pick-dispatched`, a new table column); neither is built.
- **The highlight is derived in the same update as the query**: every change of entries, input value, selection or open state goes through one settle step that re-matches and then places the highlight (selected item on open, first or last after an arrow key, first with `autoHighlight`, kept while its item stays visible).
- **Matching** is passed in through the context (`match`), built by the directive from filter-next's `brnFilterMatches` with a predicate, a scorer or off, and `normalizeQuery` (trim by default) is a replaceable context function. A model may not import filter-next's values, so the matcher is injected instead of copied.
- **Shared, not copied**: list highlight and next-index rules come from `@spartan-ng/brain/core/pure`; the selection union is select-next's `BrnSelectedValue` and should move to `core/pure` (that needs a select-next change, so it is left for the owner); the key press, match result, modality and pointer exit are filter-next's types. filter-next's own update is not reused: it is the menu's filter engine and clears its value on every close, which a single combobox with the input outside the popup must not do.
- **Directives** (not written yet): root (BrnFormControl for the value, BrnPopover for open, the store), input, trigger, popup/positioner from popover-next, list, item, item indicator, empty, clear, group and group label, then chips and the hidden input.

Engine gaps found: popover-next has no way to open or close with the combobox reasons (`input-change`, `input-press`, `list-navigation`, `input-clear`), and form-control-next's change reasons have no `item-press`, `clear-press`, `escape-key` or `chip-remove-press`.

# Base UI combobox tests

## ComboboxChipRemove.test.tsx

1. `cbx-1` **throws a descriptive error when rendered outside <Combobox.Chip>** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "throws a descriptive error when rendered outside <Combobox.Chip> [cbx-1]".
   Ours throws its own message, `BRN_COMBOBOX_CHIP_REMOVE_OUTSIDE_CHIP`. Proof: fails when the chip is injected without the check (Angular's injector error is thrown instead).

### prop: disabled

1. `cbx-2` **should render disabled attribute when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "should render disabled attribute when disabled [cbx-2]".
2. `cbx-3` **should not remove chip when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "should not remove chip when disabled [cbx-3]".

### prop: readOnly

1. `cbx-4` **should not remove chip when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "should not remove chip when readOnly [cbx-4]".
2. `cbx-5` **should be focusable but not functional when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "should be focusable but not functional when readOnly [cbx-5]".

### interaction behavior

1. `cbx-6` **should remove chip on click when enabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips.spec.ts`: "should remove chip on click when enabled [cbx-6]".
2. `cbx-7` **should focus input after removing chip** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips.spec.ts`: "should focus input after removing chip [cbx-7]".
3. `cbx-8` **should keep the popup open while removing a chip** (browser; gap)
   Blocked (engine): Base UI exempts the chips container from outside press only (AriaCombobox.tsx:1415-1419); focus moving to a chip still closes the popup (cbx-29). `parts.registerInside` makes an element inside for both outside press and focus-out, so registering the chips breaks cbx-29. Needs an inside-for-press-only registration.
4. `cbx-9` **keeps a popup input focused when removing a chip rendered outside the popup** (browser; gap)
   Blocked (engine) as cbx-8: the press on the chip closes the popup. Red test: `.agents/handoff/helper33-combobox-tests/brn-combobox-chip-press.spec.ts`.
5. `cbx-10` **should prevent event propagation** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips.spec.ts`: "should prevent event propagation [cbx-10]".
6. `cbx-11` **allows click and keyboard events to propagate when requested** (browser; gap)
   Needs engine change: allowPropagation on form control change details.
7. `cbx-12` **ignores click and keyboard activation on a non-native button: %o** (browser; not applicable)
   Not applicable: the remove part is always a native `button` (`button[brnComboboxChipRemove]`).
8. `cbx-13` **removes a chip with Space but ignores unrelated keys** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "removes a chip with Space, while ArrowDown removes nothing and the chip handles it [cbx-13]".
   Upstream asserts only that ArrowDown removes nothing (ComboboxChipRemove.test.tsx:369). Ours also asserts `defaultPrevented`: the key bubbles to the chip, which stops it and opens the list, as ComboboxChip.tsx:69-70 does.
9. `cbx-14` **keeps a different active item highlighted when removing a chip** (browser; gap)
   Blocked (engine): Base UI exempts the chips container from outside press only (AriaCombobox.tsx:1415-1419); focus moving to a chip still closes the popup (cbx-29). `parts.registerInside` makes an element inside for both outside press and focus-out, so registering the chips breaks cbx-29. Needs an inside-for-press-only registration.
10. `cbx-15` **removes a filtered-out chip without clearing the visible highlight** (browser; gap)
    Blocked (engine): Base UI exempts the chips container from outside press only (AriaCombobox.tsx:1415-1419); focus moving to a chip still closes the popup (cbx-29). `parts.registerInside` makes an element inside for both outside press and focus-out, so registering the chips breaks cbx-29. Needs an inside-for-press-only registration.
11. `cbx-16` **records pointer-origin removal when clearing the highlighted item** (browser; gap)
    Blocked (engine): Base UI exempts the chips container from outside press only (AriaCombobox.tsx:1415-1419); focus moving to a chip still closes the popup (cbx-29). `parts.registerInside` makes an element inside for both outside press and focus-out, so registering the chips breaks cbx-29. Needs an inside-for-press-only registration.
12. `cbx-17` **should handle keyboard activation** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "should handle keyboard activation [cbx-17]".
13. `cbx-18` **should have proper tab index** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "should have proper tab index [cbx-18]".

## ComboboxChip.test.tsx

### prop: disabled

1. `cbx-846` **has data-readonly only while the combobox is readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "has data-readonly only while the combobox is readOnly [cbx-846]".
2. `cbx-19` **should render aria-disabled attribute when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "should render aria-disabled attribute when disabled [cbx-19]".
3. `cbx-20` **should prevent keyboard navigation when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "should prevent keyboard navigation when disabled [cbx-20]".
4. `cbx-21` **should prevent deletion when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "should prevent deletion when disabled [cbx-21]".
5. `cbx-22` **should prevent mouse interactions when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-area.spec.ts`: "should prevent mouse interactions when disabled [cbx-22]".
   Proof: fails when the model's disabled guard and the input's `[disabled]` binding are removed.
6. `cbx-23` **should prevent focus when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-area.spec.ts`: "should prevent focus when disabled [cbx-23]".
   Proof: fails when `input-area-pressed` returns PASSED instead of HANDLED (no `preventDefault`).
7. `cbx-847` **does not set aria-readonly on the chip when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "does not set aria-readonly on the chip when readOnly [cbx-847]".
   Successor of cbx-24 in v1.10.0.

### prop: readOnly

1. `cbx-24` **should render aria-readonly attribute when readOnly** (browser)
   Removed upstream in v1.10.0: Base UI now leaves `aria-readonly` off the chip; its successor is cbx-847.
2. `cbx-25` **should prevent deletion when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "should prevent deletion when readOnly [cbx-25]".
3. `cbx-26` **should prevent navigation when readOnly and also prevent deletion** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "should prevent navigation when readOnly and also prevent deletion [cbx-26]".
4. `cbx-27` **moves focus to the input when a chip is pressed while readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-area.spec.ts`: "moves focus to the input when a chip is pressed while readOnly [cbx-27]".
   Proof: fails when the `(mousedown)` binding of `brnComboboxChips` is removed.

### interaction behavior

1. `cbx-28` **does not dismiss the popup when clicking a chip (outsidePress is blocked)** (browser; gap)
   Blocked (engine): Base UI exempts the chips container from outside press only (AriaCombobox.tsx:1415-1419); focus moving to a chip still closes the popup (cbx-29). `parts.registerInside` makes an element inside for both outside press and focus-out, so registering the chips breaks cbx-29. Needs an inside-for-press-only registration.
2. `cbx-29` **closes the popup when a chip receives focus** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "closes the popup when a chip receives focus [cbx-29]".
3. `cbx-30` **should handle keyboard navigation when enabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "should handle keyboard navigation when enabled [cbx-30]".
4. `cbx-31` **returns focus to the input for activation, vertical navigation, and text entry** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "returns focus to the input for activation, vertical navigation, and text entry [cbx-31]".
5. `cbx-32` **focuses a conditional input when reopening from a chip with %s** (browser; missing feature)
   Chips are not navigable: a chip has `tabindex="-1"` and no keys; the chip input only removes the last chip with Backspace.
6. `cbx-33` **leaves focus on a chip for modified printable keys** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "leaves focus on a chip for modified printable keys [cbx-33]".
7. `cbx-34` **handles Delete as a chip removal key** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "handles Delete as a chip removal key [cbx-34]".
8. `cbx-35` **focuses the next chip after removing a chip rendered from the value** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "focuses the next chip after removing a chip rendered from the value [cbx-35]".
9. `cbx-36` **mirrors chip keyboard navigation in RTL mode** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "mirrors chip keyboard navigation in RTL mode [cbx-36]".
10. `cbx-37` **should navigate through only rendered chips** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "should navigate through only rendered chips [cbx-37]".
11. `cbx-38` **should handle deletion when enabled** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-chip-nav.spec.ts`: "should handle deletion when enabled [cbx-38]".
12. `cbx-39` **should focus input on mouse down when enabled** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-area.spec.ts`: "should focus input on mouse down when enabled [cbx-39]".
    Proof: fails when the `(mousedown)` binding of `brnComboboxChips` is removed.

## ComboboxChips.test.tsx

1. `cbx-40` **does not set role="toolbar" when there are no chips** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "does not set role="toolbar" when there are no chips [cbx-40]".
2. `cbx-41` **sets role="toolbar" when there is at least one chip** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chips-states.spec.ts`: "sets role="toolbar" when there is at least one chip [cbx-41]".
3. `cbx-42` **focuses the input when clicking anywhere in the Chips area** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-area.spec.ts`: "focuses the input when clicking anywhere in the Chips area [cbx-42]".
   Proof: fails when the `(mousedown)` binding of `brnComboboxChips` is removed.
4. `cbx-43` **does not focus the input when pressing content in a nested React portal** (browser; not applicable)
   Not applicable: a React portal inside the content.
5. `cbx-44` **lets onMouseDown prevent the built-in focus and open behavior** (react-only: `event.preventBaseUIHandler`)
6. `cbx-45` **lets nested chip onMouseDown prevent the built-in focus and open behavior** (react-only: `event.preventBaseUIHandler`)
7. `cbx-46` **lets nested chip onContextMenu call preventBaseUIHandler** (react-only: `event.preventBaseUIHandler`)
8. `cbx-47` **does not treat chip remove presses as chips-area presses** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-area.spec.ts`: "does not treat chip remove presses as chips-area presses [cbx-47]".
   Proof: fails when `brnComboboxInputAreaTarget` stops skipping interactive targets.
9. `cbx-48` **does not focus or open when disabled by Field.Root** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-area.spec.ts`: "does not focus or open when disabled by Field.Root [cbx-48]".
   Proof: fails when the model's disabled guard in `brnComboboxInputAreaPressed` is removed.
10. `cbx-49` **focuses the input and opens when readOnly** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-area.spec.ts`: "focuses the input and opens when readOnly [cbx-49]".
    Proof: fails when the `(mousedown)` binding of `brnComboboxChips` is removed.
11. `cbx-50` **opens and focuses an input rendered inside the popup when the chips area is pressed** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-area.spec.ts`: "opens and focuses an input rendered inside the popup when the chips area is pressed [cbx-50]".
    Proof: fails when the store's `initialFocus` stays `false` for an input inside the popup.
12. `cbx-51` **clears the highlighted chip when the popup opens** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-area.spec.ts`: "clears the highlighted chip when the popup opens [cbx-51]".
    Proof: fails when a chip's ArrowDown no longer requests the open (`brnComboboxChipKeyPressed`).

## ComboboxClear.test.tsx

1. `cbx-52` **renders in single mode when a value is selected** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear-empty.spec.ts`: "renders in single mode when a value is selected [cbx-52]".
2. `cbx-53` **does not render without a value by default** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear-empty.spec.ts`: "does not render without a value by default [cbx-53]".
   Ours keeps the part in the DOM with `hidden` where Base UI unmounts it; the test checks visibility.
3. `cbx-54` **renders and clears the typed value in no-selection mode** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear.spec.ts`: "renders and clears the typed value in no-selection mode [cbx-54]".
   Ours has no Autocomplete: the combobox with a `defaultInputValue` and no value plays the no-selection root.
4. `cbx-55` **renders and clears chips in multiple mode** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear.spec.ts`: "renders and clears chips in multiple mode [cbx-55]".
   Ours has no `Combobox.Value`: the host renders the chips from `valueChange`.
5. `cbx-56` **click clears selected value and focuses input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear-empty.spec.ts`: "click clears selected value and focuses input [cbx-56]".
   Ours keeps the part in the DOM with `hidden` where Base UI unmounts it; the test checks visibility.
6. `cbx-57` **clears after pointer interaction marks keyboard navigation inactive** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear.spec.ts`: "clears after pointer interaction marks keyboard navigation inactive [cbx-57]".
7. `cbx-58` **does not dismiss the popup on click (outsidePress is blocked)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear.spec.ts`: "does not dismiss the popup on click (outsidePress is blocked) [cbx-58]".
8. `cbx-59` **does not dismiss a popup input when the clear button is rendered outside it** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear.spec.ts`: "does not dismiss a popup input when the clear button is rendered outside it [cbx-59]".
9. `cbx-60` **is disabled when root disabled and does nothing on click** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear-empty.spec.ts`: "is disabled when root disabled and does nothing on click [cbx-60]".
10. `cbx-61` **when root is readOnly it does nothing on click** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-clear.spec.ts`: "when root is readOnly it does nothing on click [cbx-61]".
11. `cbx-62` **clears selection without closing and restores popup input focus** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-clear.spec.ts`: "clears selection without closing and restores popup input focus [cbx-62]".
    Ours keeps the clear in the DOM with `hidden` and has no `keepMounted`, `data-visible` or `Combobox.Value`: the test checks visibility and leaves out the trigger text.

### animations

1. `cbx-63` **triggers enter animation via data-starting-style when becoming visible** (browser; missing feature)
   The clear button has no enter or exit animation attributes.
2. `cbx-64` **triggers exit animation via data-ending-style before unmount** (browser; missing feature)
   The clear button has no enter or exit animation attributes.

## ComboboxCollection.test.tsx

1. `cbx-65` **renders filtered items** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "renders filtered items [cbx-65]".
2. `cbx-66` **renders nothing when a nested group does not provide items** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "renders nothing when a nested group does not provide items [cbx-66]".
   Difference: the collection renders through an empty `display: contents` element (`brn-combobox-collection-view`), so the group holds that one empty element rather than no element at all.

## ComboboxEmpty.test.tsx

1. `cbx-67` **renders when there are no filtered items** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear-empty.spec.ts`: "renders when there are no filtered items [cbx-67]".
   The empty part stays mounted as the live region and renders its content only while the list is empty; the test checks the text.
   Difference (owner decision): helm `[hlmComboboxEmpty]` stays a directive with the live region as a host directive, so its content stays projected and shadcn's classes hide it while the list has items.
2. `cbx-68` **does not render when there are items** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear-empty.spec.ts`: "does not render when there are items [cbx-68]".
   The empty part stays mounted as the live region and renders its content only while the list is empty; the test checks the text.
3. `cbx-69` **renders when the search query matches no items** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear-empty.spec.ts`: "renders when the search query matches no items [cbx-69]".
4. `cbx-70` **does not render when the search query matches an item** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-clear-empty.spec.ts`: "does not render when the search query matches an item [cbx-70]".
   The empty part stays mounted as the live region and renders its content only while the list is empty; the test checks the text.

### a11y

1. `cbx-71` **removes the initial text mutation after the reset delay** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-empty-live.spec.ts`: "removes the initial text mutation after the reset delay [cbx-71]".
   Not built: the iOS skip of the text marker. Base UI 37df60d has no Empty test for iOS (its iOS test covers `Combobox.Status`).
2. `cbx-72` **updates the live region immediately when the empty content appears after mount** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-empty-live.spec.ts`: "updates the live region immediately when the empty content appears after mount [cbx-72]".
3. `cbx-73` **preserves a custom render prop on the visible element** (react-only: the `render` prop)

## ComboboxGroupLabel.test.tsx

### a11y attributes

1. `cbx-74` **wires to group aria-labelledby** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-group.spec.ts`: "wires to group aria-labelledby [cbx-74]".
2. `cbx-75` **is hidden from the accessibility tree by default** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-group.spec.ts`: "is hidden from the accessibility tree by default [cbx-75]".
3. `cbx-76` **allows overriding aria-hidden** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-group.spec.ts`: "allows overriding aria-hidden [cbx-76]".
4. `cbx-77` **uses provided id in aria-labelledby** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-group.spec.ts`: "uses provided id in aria-labelledby [cbx-77]".
5. `cbx-78` **does not let an older label cleanup clear a newer label** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-group.spec.ts`: "does not let an older label cleanup clear a newer label [cbx-78]".

### prop: render

1. `cbx-79` **labels the group with the id of the render element** (react-only: the `render` prop)
2. `cbx-80` **does not reference a missing id when the render element removes it** (react-only: the `render` prop)

## ComboboxGroup.test.tsx

1. `cbx-81` **should render group with label** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-group.spec.ts`: "should render group with label [cbx-81]".
2. `cbx-82` **should associate label with group** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-group.spec.ts`: "should associate label with group [cbx-82]".

## ComboboxGroupContext.test.tsx

1. `cbx-83` **throws a descriptive error when used outside <Combobox.Group>** (react-only: a React context hook used outside its provider)

## ComboboxInputGroup.test.tsx

1. `cbx-84` **should not dismiss the popup when clicking inside the input group** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-inside-press.spec.ts`: "should not dismiss the popup when clicking inside the input group [cbx-84]".
   Proof: fails when `brnComboboxInputGroup` does not register as an inside element of the popover (`parts.registerInside`).
2. `cbx-85` **focuses the input and opens when clicking input-group padding around chips** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-group.spec.ts`: "focuses the input and opens when clicking input-group padding around chips [cbx-85]".
   Proof: fails when the `(mousedown)` binding of `brnComboboxInputGroup` is removed.
3. `cbx-848` **focuses the input and opens when pressing a non-interactive child inside a tabbable ancestor** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-group.spec.ts`: "focuses the input and opens when pressing a non-interactive child inside a tabbable ancestor [cbx-848]".
   Proof: fails when `input-area-pressed` returns PASSED instead of HANDLED: the tabbable ancestor takes focus.
4. `cbx-86` **does not focus the input when pressing content in a nested React portal** (browser; not applicable)
   Not applicable: a React portal inside the content.
5. `cbx-87` **does not handle chip presses a second time when chips are nested inside the input group** (browser; gap)
   `brnComboboxInputGroup` ignores presses inside `brnComboboxChips`, as Base UI does, but no test proves it: a second `input-area-pressed` only repeats an open request the popover ignores, so `openChange` fires once either way (upstream's assertion stays green when the ignore is dropped).
6. `cbx-88` **focuses the input without opening when openOnInputClick is false** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-group.spec.ts`: "focuses the input without opening when openOnInputClick is false [cbx-88]".
   Proof: fails when `brnComboboxInputAreaPressed` ignores `openOnInputClick`.
7. `cbx-89` **does not focus or open when disabled by Field.Root** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-group.spec.ts`: "does not focus or open when disabled by Field.Root [cbx-89]".
   Proof: fails when the model's disabled guard in `brnComboboxInputAreaPressed` is removed.
8. `cbx-90` **focuses the input and opens when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-group.spec.ts`: "focuses the input and opens when readOnly [cbx-90]".
   Proof: fails when the `(mousedown)` binding of `brnComboboxInputGroup` is removed.
9. `cbx-91` **has role prop** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-group.spec.ts`: "has role prop [cbx-91]".
   Proof: fails when the group's `role` host binding is removed.

## ComboboxInput.android.test.tsx

1. `cbx-92` **propagates changes during Android composition** (browser; not applicable)
   Not applicable: the test fakes an Android or Gecko browser to check how Base UI reads its input events.

## ComboboxInput.gecko.test.tsx

1. `cbx-93` **uses Gecko RTL caret positions for Home and End** (browser; not applicable)
   Not applicable: the test fakes an Android or Gecko browser to check how Base UI reads its input events.

## ComboboxInput.test.tsx

### prop: disabled

1. `cbx-94` **should render aria-disabled attribute when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-states.spec.ts`: "should render aria-disabled attribute when disabled [cbx-94]".
2. `cbx-95` **should inherit disabled state from ComboboxRoot** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-states.spec.ts`: "should inherit disabled state from ComboboxRoot [cbx-95]".
3. `cbx-96` **should inherit disabled state from Field.Root** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-element.spec.ts`: "should inherit disabled state from Field.Root [cbx-96]".
   Proof: fails when the input's `[disabled]` binding is removed.
4. `cbx-97` **should not open popup when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-states.spec.ts`: "should not open popup when disabled [cbx-97]".
5. `cbx-98` **should prioritize local disabled over root disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-states.spec.ts`: "should prioritize local disabled over root disabled [cbx-98]".

### rendering as a different element

1. `cbx-99` **renders as a <textarea> without an invalid `type` attribute and stays editable** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-element.spec.ts`: "renders as a <textarea> without an invalid `type` attribute and stays editable [cbx-99]".
   Proof: fails when the input gets a static `type: 'text'` host attribute again.
2. `cbx-100` **applies combobox aria attributes to a <textarea> only while the popup is open** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-element.spec.ts`: "applies combobox aria attributes to a <textarea> only while the popup is open [cbx-100]".
   Proof: fails when the textarea always carries the combobox ARIA (`_aria` is always true).
3. `cbx-101` **applies combobox aria attributes to an inline <textarea> before it is interacted with** (browser; missing feature)
   No inline list: the list always sits in the popover content.

### prop: readOnly

1. `cbx-102` **should render aria-readonly and readonly attributes when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-states.spec.ts`: "should render aria-readonly and readonly attributes when readOnly [cbx-102]".
2. `cbx-103` **should open popup when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-states.spec.ts`: "should open popup when readOnly [cbx-103]".
3. `cbx-104` **should not change the input value when typing while readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-states.spec.ts`: "should not change the input value when typing while readOnly [cbx-104]".
4. `cbx-105` **allows interactions when readOnly={false}** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-states.spec.ts`: "allows interactions when readOnly={false} [cbx-105]".

### prop: required

1. `cbx-106` **sets aria-required attribute when required** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-states.spec.ts`: "sets aria-required attribute when required [cbx-106]".

### onOpenChange reason

1. `cbx-107` **fires with reason input-press when Input is clicked** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-states.spec.ts`: "fires with reason input-press when Input is clicked [cbx-107]".

### interaction behavior

1. `cbx-108` **clears selected value when input text is cleared (single selection)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "clears selected value when input text is cleared (single selection) [cbx-108]".
2. `cbx-109` **should open popup on typing when enabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "should open popup on typing when enabled [cbx-109]".
3. `cbx-110` **should handle multiple selection with chips when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-keys.spec.ts`: "should handle multiple selection with chips when disabled [cbx-110]".
4. `cbx-111` **should handle multiple selection with chips when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-chip-keys.spec.ts`: "should handle multiple selection with chips when readOnly [cbx-111]".
5. `cbx-112` **should move focus to clear button when pressing Escape and popup is closed** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "should move focus to clear button when pressing Escape and popup is closed [cbx-112]".
6. `cbx-113` **pressing Home moves caret to start** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "pressing Home moves caret to start [cbx-113]".
7. `cbx-114` **pressing End moves caret to end** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "pressing End moves caret to end [cbx-114]".
8. `cbx-115` **scrolls to the start and end when pressing Home/End on overflowing input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "scrolls to the start and end when pressing Home/End on overflowing input [cbx-115]".
9. `cbx-116` **preserves caret position when controlled and inserting in the middle** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "preserves caret position when controlled and inserting in the middle [cbx-116]".
10. `cbx-117` **clears the chip highlight when focus returns to the input** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-chip-keys.spec.ts`: "clears the chip highlight when focus returns to the input [cbx-117]".
11. `cbx-118` **removes the last chip after clicking from a chip back to the input** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-chip-keys.spec.ts`: "removes the last chip after clicking from a chip back to the input [cbx-118]".
12. `cbx-119` **removes the last chip after leaving a chip and tabbing back to the input** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-chip-keys.spec.ts`: "removes the last chip after leaving a chip and tabbing back to the input [cbx-119]".
13. `cbx-120` **keeps focus on the input when navigating toward chips but none are rendered** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-chip-keys.spec.ts`: "keeps focus on the input when navigating toward chips but none are rendered [cbx-120]".
14. `cbx-121` **treats a null selectionStart as the beginning of a custom input** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-chip-keys.spec.ts`: "treats a null selectionStart as the beginning of a custom input [cbx-121]".
15. `cbx-122` **keeps the popup open after modified keyboard navigation** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "keeps the popup open after modified keyboard navigation [cbx-122]".
16. `cbx-123` **toggles the highlighted item with Space in multiple mode while keeping the popup open** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-keys.spec.ts`: "toggles the highlighted item with Space in multiple mode while keeping the popup open [cbx-123]".
    Proof: fails when Space in an empty input no longer clicks the highlighted item.
17. `cbx-124` **ignores Space in an empty input without a highlighted item** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "ignores Space in an empty input without a highlighted item [cbx-124]".
18. `cbx-125` **types Space into a non-empty input with a highlighted item** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "types Space into a non-empty input with a highlighted item [cbx-125]".
19. `cbx-126` **does not select an item for an IME keydown without a highlight** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "does not select an item for an IME keydown without a highlight [cbx-126]".
20. `cbx-127` **does not restore an inline highlight after the highlighted slot is removed** (browser; missing feature)
    No inline list: the list always sits in the popover content.
21. `cbx-128` **clears a closed multiple value on Escape and stops propagation** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-ports.spec.ts`: "clears a closed multiple value on Escape and stops propagation [cbx-128]".
22. `cbx-129` **lets Escape propagate when a closed multiple value is already empty** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-ports.spec.ts`: "lets Escape propagate when a closed multiple value is already empty [cbx-129]".
23. `cbx-130` **lets Escape propagate from a closed inline combobox** (browser; missing feature)
    No inline list: the list always sits in the popover content.
24. `cbx-131` **closes on an empty composition update when input clicks do not open the popup** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "closes on an empty composition update when input clicks do not open the popup [cbx-131]".
25. `cbx-132` **clears the highlight on an empty composition update while staying open** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "clears the highlight on an empty composition update while staying open [cbx-132]".
26. `cbx-133` **removes the last rendered chip when pressing Backspace in an empty input** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-keys.spec.ts`: "removes the last rendered chip when pressing Backspace in an empty input [cbx-133]".
    Proof: fails when Backspace removes the last value instead of the last rendered chip.
27. `cbx-134` **removes the last chip after tabbing from a chip back to the input** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-chip-keys.spec.ts`: "removes the last chip after tabbing from a chip back to the input [cbx-134]".
28. `cbx-135` **focuses the last chip with ArrowLeft after tabbing from a chip back to the input** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-chip-keys.spec.ts`: "focuses the last chip with ArrowLeft after tabbing from a chip back to the input [cbx-135]".
29. `cbx-136` **removes the last selected value when no chips are rendered** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "removes the last selected value when no chips are rendered [cbx-136]".
30. `cbx-137` **closes the popup when tabbing out** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-input-ports.spec.ts`: "closes the popup when tabbing out [cbx-137]".

### data state attributes

1. `cbx-138` **sets data-popup-side to the current popup side** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-ports.spec.ts`: "sets data-popup-side to the current popup side [cbx-138]".
2. `cbx-139` **toggles data-list-empty when the filtered list is empty** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-keys.spec.ts`: "toggles data-list-empty when the filtered list is empty [cbx-139]".

## ComboboxItemIndicator.test.tsx

1. `cbx-140` **hides the indicator when the item comparator returns undefined** (browser; gap)
   Left open: a comparator that returns `undefined` cannot be written in TypeScript without a cast (`BrnSelectItemEquality` returns `boolean`).
2. `cbx-141` **updates a mounted indicator when its item becomes unselected** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-indicator.spec.ts`: "updates a mounted indicator when its item becomes unselected [cbx-141]".
3. `cbx-142` **mounts only while selected when keepMounted is false** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-indicator.spec.ts`: "mounts only while selected when keepMounted is false [cbx-142]".
   Ours keeps the indicator in the DOM with `hidden` where Base UI unmounts it; the test checks visibility.
4. `cbx-143` **preserves the kept-mounted element across selection changes** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-indicator.spec.ts`: "preserves the kept-mounted element across selection changes [cbx-143]".
   Assertion changed upstream in v1.10.0 (also checks that the kept-mounted indicator is never `hidden`); the test already asserts it.

## ComboboxItem.test.tsx

1. `cbx-144` **selects item and closes in single mode** (browser; covered)
   e2e: "click on combobox should open, click on Angular option should closed".

### prop: onClick

1. `cbx-145` **calls onClick when clicked with a pointer** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-ports.spec.ts`: "calls onClick when clicked with a pointer [cbx-145]".
2. `cbx-146` **calls onClick when selected with Enter key (via root interaction)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-ports.spec.ts`: "calls onClick when selected with Enter key (via root interaction) [cbx-146]".
3. `cbx-147` **does not select the item when onClick prevents Base UI handler** (browser; gap)
   Ours binds `(click)` on the item.

4. `cbx-148` **does not select disabled item** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-ports.spec.ts`: "does not select disabled item [cbx-148]".
5. `cbx-149` **inherits the disabled state from the root** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-ports.spec.ts`: "inherits the disabled state from the root [cbx-149]".
6. `cbx-150` **Enter selects highlighted item** (browser; covered)
   brain chip input: "selects the active item on Enter". The brain test drives the part against a stubbed combobox.
7. `cbx-151` **keeps the input focused after selecting an item with touch** (browser; missing feature)
   No touch-specific focus, positioning or scroll lock.
8. `cbx-152` **prevents default on mousedown so pointer selection does not steal input focus** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-ports.spec.ts`: "prevents default on mousedown so pointer selection does not steal input focus [cbx-152]".
9. `cbx-153` **multiple mode toggles selection and stays open** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-ports.spec.ts`: "multiple mode toggles selection and stays open [cbx-153]".
10. `cbx-154` **reflects selected value with aria-selected when reopening** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-item-ports.spec.ts`: "reflects selected value with aria-selected when reopening [cbx-154]".

### link handling

1. `cbx-155` **clicking a link inside an item does not select or close (anchor with href)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-links.spec.ts`: "clicking a link inside an item does not select or close (anchor with href) [cbx-155]".
2. `cbx-156` **clicking a hash link inside an item does not select and closes popup (anchor with #hash)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-links.spec.ts`: "clicking a hash link inside an item does not select and closes popup (anchor with #hash) [cbx-156]".
3. `cbx-157` **clicking an anchor without href behaves like normal item (selects and closes)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-item-links.spec.ts`: "clicking an anchor without href behaves like normal item (selects and closes) [cbx-157]".

### virtualized without explicit index

1. `cbx-158` **selects the highlighted filtered item with the keyboard after filtering** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
2. `cbx-159` **selects the clicked filtered item after filtering** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
3. `cbx-160` **registers a rendered window at its filtered indexes** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
4. `cbx-161` **does not register an item missing from the filtered values** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).

### virtualized with explicit index

1. `cbx-162` **selects the highlighted filtered item with the keyboard after filtering** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).

### item re-renders on keystroke

1. `cbx-163` **does not re-render still-mounted items when filtering keeps the same membership** (react-only: React re-render counts)

### prop: index

1. `cbx-164` **updates the highlight on hover in a non-virtualized list** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
2. `cbx-165` **does not assign an id to an explicitly unregistered item** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).

## ComboboxItemContext.test.tsx

1. `cbx-166` **throws a descriptive error when used outside <Combobox.Item>** (react-only: a React context hook used outside its provider)

## createItems.test.tsx

### collection

1. `cbx-167` **rejects an items object that is not a collection** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection-data.spec.ts`: "rejects an items object that is not a collection [cbx-167]".
2. `cbx-168` **treats undefined data as the absence of items rather than as an empty list** (browser; missing feature)
   No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.

### integration

1. `cbx-169` **uses the derived value for selection and resolves the label while closed** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "uses the derived value for selection and resolves the label while closed [cbx-169]".
2. `cbx-170` **supports rich API-loaded items with primitive ID values end to end** (browser; missing feature)
   No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
3. `cbx-171` **keeps separately fetched selected metadata outside paginated search results** (browser; missing feature)
   No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
4. `cbx-172` **falls back to the raw selected ID when API results are cleared** (browser; missing feature)
   No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
5. `cbx-173` **keeps nullish entries out of the accessors and out of filtered results** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "keeps nullish entries out of the accessors [cbx-173]".
6. `cbx-174` **treats a non-array items field as item data rather than as a group** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection-data.spec.ts`: "treats a non-array items field as item data rather than as a group [cbx-174]".
7. `cbx-175` **treats an array-valued items field as a group when its declared type is unknown** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection-data.spec.ts`: "treats an array-valued items field as a group when its declared type is unknown [cbx-175]".
8. `cbx-176` **renders a sentinel item for the empty selection like any other item** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection-data.spec.ts`: "renders a sentinel item for the empty selection like any other item [cbx-176]".
9. `cbx-177` **resolves the label of an initially selected value** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "resolves the label of an initially selected value [cbx-177]".
10. `cbx-178` **renders an empty list while the data is undefined and fills in once it loads** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "renders an empty list while the data is undefined and fills in once it loads [cbx-178]".
11. `cbx-179` **resolves and degrades the selected label as the data loads and shrinks** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "resolves and degrades the selected label as the data loads and shrinks [cbx-179]".
12. `cbx-180` **highlights an initially selected derived value when opened** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection-data.spec.ts`: "highlights an initially selected derived value when opened [cbx-180]".
13. `cbx-181` **highlights an initially selected derived value on mount when inline** (browser; missing feature)
    No inline list: the list always sits in the popover content.
14. `cbx-182` **renders the selected label via Combobox.Value** (browser; missing feature)
    Ours has no `Combobox.Value`: the input shows the selected label and the host renders anything else from `valueChange`.
15. `cbx-183` **filters items by their derived labels** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "filters items by their derived labels [cbx-183]".
16. `cbx-184` **keeps filtering on the collection label when itemToStringLabel is provided** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "keeps filtering on the collection label when itemToStringLabel is provided [cbx-184]".
17. `cbx-185` **falls back to itemToStringLabel only for values the collection cannot resolve** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "falls back to itemToStringLabel only for values the collection cannot resolve [cbx-185]".
18. `cbx-186` **uses the root locale for filtering** (browser; missing feature)
    No `locale` input: matching does not take a locale.
19. `cbx-187` **updates a selected label when a stable accessor returns a new result** (browser; gap)
    Labels are re-read when `items` or `itemToStringLabel` change; an accessor that returns a new result for the same collection is not re-read until one of them changes, and there is no `locale` input to trigger it.
20. `cbx-188` **resolves a value that only a custom comparer matches from the collection** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
21. `cbx-189` **passes source items to a custom root filter** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection-filter.spec.ts`: "passes source items to a custom root filter [cbx-189]".
22. `cbx-190` **labels a derived selection when useFilter receives its value** (browser; missing feature)
    No `useFilter` hook with a selected `value` option: ours ships `comboboxContainsFilter`, `comboboxStartsWithFilter` and `comboboxEndsWithFilter`. The root filter itself receives the source item (cbx-189).
23. `cbx-191` **lets a custom root filter match source fields that are neither the value nor the label** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection-filter.spec.ts`: "lets a custom root filter match source fields that are neither the value nor the label [cbx-191]".
24. `cbx-192` **labels a selected value that is not in the collection as itself** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "labels a selected value that is not in the collection as itself [cbx-192]".
25. `cbx-193` **uses the default label fallback outside the collection** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection-data.spec.ts`: "uses the default label fallback outside the collection [cbx-193]".
26. `cbx-194` **uses derived labels for closed trigger typeahead** (browser; missing feature)
    No typeahead on the trigger.
27. `cbx-195` **does not stringify null when no value is selected** (browser; missing feature)
    Ours has no `Combobox.Value`: the input shows the selected label and the host renders anything else from `valueChange`.
28. `cbx-196` **does not treat source value fields as derived selections** (browser; missing feature)
    Ours has no `Combobox.Value`: the input shows the selected label and the host renders anything else from `valueChange`.
29. `cbx-197` **toggles derived values in multiple mode** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "toggles derived values in multiple mode [cbx-197]".
30. `cbx-198` **serializes derived values in multiple mode** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection-serialize.spec.ts`: "serializes derived values in multiple mode [cbx-198]".
    Proof: fails when the root renders one hidden input for a multiple selection instead of one per value.
31. `cbx-199` **serializes a derived value in single mode** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection-serialize.spec.ts`: "serializes a derived value in single mode [cbx-199]".
    Proof: fails when the single hidden input carries no serialised value.
32. `cbx-200` **serializes the derived value with itemToStringValue** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection-serialize.spec.ts`: "serializes the derived value with itemToStringValue [cbx-200]".
    Proof: fails when the single hidden input carries no serialised value, and when it ignores `itemToStringValue` (`String(value)`).
33. `cbx-201` **matches browser autofill against %s** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection-serialize.spec.ts`: "matches browser autofill against %s [cbx-201]" (both cases).
    Proof: the derived-label case failed first (the collection match compared serialised values only; fixed in the same commit). Fails when the label fallback is removed; both cases fail when the hidden input ignores `itemToStringValue`. The model test "falls back to a collection label when no serialised value matches, after every value is tried" fails when values and labels are matched in one pass (Base UI AriaCombobox.tsx:1643-1664).
34. `cbx-202` **passes the derived value to the Combobox.Value render prop** (react-only: the `render` prop)
35. `cbx-203` **renders every selected label via Combobox.Value in multiple mode** (browser; missing feature)
    Ours has no `Combobox.Value`: the input shows the selected label and the host renders anything else from `valueChange`.
36. `cbx-204` **labels a selection that arrives together with its externally filtered item** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
37. `cbx-205` **re-labels an unchanged selection when its item arrives in a later external window** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
38. `cbx-206` **labels a defaultValue whose item only exists in the externally filtered window** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
39. `cbx-207` **uses the custom comparer to label a value from the externally filtered window** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
40. `cbx-208` **keeps an external result visible when the selected item is absent from known data** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
41. `cbx-209` **projects externally filtered source items into the derived value domain** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
42. `cbx-210` **degrades the label of an externally filtered item after its window is gone** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
43. `cbx-211` **relabels a borrowed value when a later window carries a fresher item** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
44. `cbx-212` **resolves each root against its own external window when the collection is shared** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
45. `cbx-213` **labels multiple selected values from the current external window** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
46. `cbx-214` **resolves a server-rendered defaultValue label from the external window** (react-only: React server rendering and hydration)
47. `cbx-215` **opens a reordered external list at the selected value in rendered-list coordinates** (browser; missing feature)
    No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
48. `cbx-216` **resolves virtualized collection items to their derived value** (browser; missing feature)
    No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
49. `cbx-217` **resolves $label as a primitive selection** (browser; missing feature)
    Ours has no `Combobox.Value` and no hidden input with a `name`: the value reaches a form through `ControlValueAccessor` only.
50. `cbx-218` **resolves a duplicated derived value to the same label regardless of lookup order** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection.spec.ts`: "resolves a duplicated derived value to the first item regardless of lookup order [cbx-218]".
    The development warning for a duplicated derived value is not ported: brain has no development-only console warnings.
51. `cbx-219` **selects the derived value with the keyboard** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection-groups.spec.ts`: "selects the derived value with the keyboard [cbx-219]".
52. `cbx-220` **resolves externally virtualized item indexes and callbacks in the derived value domain** (browser; missing feature)
    No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
53. `cbx-221` **uses explicit item values in the derived value domain** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-collection-data.spec.ts`: "uses explicit item values in the derived value domain [cbx-221]".
54. `cbx-222` **stops filtering when the limit is reached** (browser; missing feature)
    No `limit` input.

### lazy normalization

1. `cbx-223` **does not call the accessors when creating a flat collection** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-items.spec.ts`: "does not call the accessors when creating a flat collection [cbx-223]".
2. `cbx-224` **does not call the accessors when creating a grouped collection** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-items.spec.ts`: "does not call the accessors when creating a grouped collection [cbx-224]".
3. `cbx-225` **only projects the leaf items of the data** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection-data.spec.ts`: "only projects the leaf items of the data [cbx-225]".
4. `cbx-226` **resolves labels only for the values that need them** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-items.spec.ts`: "resolves labels only for the values that need them [cbx-226]".

### grouped items

1. `cbx-227` **uses the derived value for selection and resolves the label while closed** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection-groups.spec.ts`: "uses the derived value for selection and resolves the label while closed [cbx-227]".
2. `cbx-228` **resolves the label of an initially selected value** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection-groups.spec.ts`: "resolves the label of an initially selected value [cbx-228]".
3. `cbx-229` **filters items by their derived labels and drops empty groups** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection-groups.spec.ts`: "filters items by their derived labels and drops empty groups [cbx-229]".
4. `cbx-230` **passes leaf source items to a custom root filter** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-collection-filter.spec.ts`: "passes leaf source items to a custom root filter [cbx-230]".
5. `cbx-231` **applies the limit across groups and drops the emptied ones** (browser; missing feature)
   No `limit` input.
6. `cbx-232` **projects externally filtered grouped source items into the derived value domain** (browser; missing feature)
   No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
7. `cbx-233` **resets an emptied external result when reopening a grouped selection** (browser; missing feature)
   No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
8. `cbx-234` **resets an initially empty external result when opening a grouped selection** (browser; missing feature)
   No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
9. `cbx-235` **only applies accessors to group items** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-items.spec.ts`: "only applies the accessors to the leaf items of groups [cbx-235]".

## ComboboxLabel.test.tsx

1. `cbx-236` **warns without relying on React.captureOwnerStack when labeling an external input** (react-only: React development warnings and owner stacks)
2. `cbx-237` **does not run the development warning in production** (react-only: React development warnings and owner stacks)

### prop: render

1. `cbx-238` **labels the trigger with the id of the render element** (react-only: the `render` prop)
2. `cbx-239` **does not reference a missing id when the render element removes it** (react-only: the `render` prop)

## ComboboxList.test.tsx

1. `cbx-240` **sets role=listbox and aria-multiselectable in multiple mode** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-list-aria.spec.ts`: "sets role=listbox and aria-multiselectable in multiple mode [cbx-240]".
2. `cbx-241` **sets aria-readonly on the listbox when the root is readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-list-aria.spec.ts`: "sets aria-readonly on the listbox when the root is readOnly [cbx-241]".
3. `cbx-242` **does not set aria-readonly on the grid when the root is readOnly** (browser; missing feature)
   No `readOnly` input.
4. `cbx-243` **does not set aria-readonly on the listbox by default** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-list-aria.spec.ts`: "does not set aria-readonly on the listbox by default [cbx-243]".
5. `cbx-244` **sets aria-readonly on the Autocomplete listbox when the root is readOnly** (browser; missing feature)
   No `readOnly` input.
6. `cbx-245` **does not prevent Enter when no item is highlighted** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-list-popup.spec.ts`: "does not prevent Enter when no item is highlighted [cbx-245]".
7. `cbx-246` **selects the highlighted item with Enter** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-list-popup.spec.ts`: "selects the highlighted item with Enter [cbx-246]".
8. `cbx-247` **ignores Enter when interaction is disabled: %o** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-list-popup.spec.ts`: "ignores Enter when interaction is disabled: %o [cbx-247]".

## ComboboxPopup.test.tsx

1. `cbx-248` **exposes open state via data attributes mapping** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-list-popup.spec.ts`: "exposes open state via data attributes mapping [cbx-248]".
2. `cbx-249` **sets role to presentation when input renders outside the popup** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-list-popup.spec.ts`: "sets role to presentation when input renders outside the popup [cbx-249]".
3. `cbx-250` **sets role to dialog when input renders inside the popup** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-list-popup.spec.ts`: "sets role to dialog when input renders inside the popup [cbx-250]".
4. `cbx-251` **focuses the popup instead of its input when opened by touch** (browser; missing feature)
   No touch-specific focus, positioning or scroll lock.
5. `cbx-252` **honors initialFocus={false}** (browser; missing feature)
   No `initialFocus` or `finalFocus` input.
6. `cbx-253` **passes the close type of an item press to a finalFocus function** (browser; missing feature)
   Blocked (engine): popover-next calls `finalFocus` with the change reason, not the interaction type.
7. `cbx-254` **returns focus to an explicitly provided element when the popup closes** (browser; gap)

### data-instant

1. `cbx-255` **is "dismiss" when Escape closes the popup** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-instant.spec.ts`: "is "dismiss" when Escape closes the popup [cbx-255]".
2. `cbx-256` **stays "dismiss" on the popup while the exit animation runs** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-instant.spec.ts`: "stays "dismiss" on the popup while the exit animation runs [cbx-256]".
3. `cbx-257` **is "click" on the popup and the positioner when a keyboard press on the trigger opens the popup** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-instant.spec.ts`: "is "click" on the popup and the positioner when a keyboard press on the trigger opens the popup [cbx-257]".
4. `cbx-258` **is "click" on the popup and the positioner when an arrow key on the trigger opens the popup** (browser; missing feature)
   No `data-instant` attribute.
5. `cbx-259` **is "click" on the popup and the positioner when an arrow key on the input opens the popup** (browser; missing feature)
   No `data-instant` attribute.
6. `cbx-260` **is "click" when Enter selects the highlighted item** (browser; missing feature)
   No `data-instant` attribute.
7. `cbx-261` **is absent when a mouse press on an item closes the popup** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-instant.spec.ts`: "is absent when a mouse press on an item closes the popup [cbx-261]".
8. `cbx-262` **is removed when a controlled `open` reopens the popup after a dismissal** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-instant.spec.ts`: "is removed when a controlled `open` reopens the popup after a dismissal [cbx-262]".

### data-instant › controlled `open` prop

1. `cbx-263` **stays "dismiss" when the parent accepts an Escape close** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-instant.spec.ts`: "stays "dismiss" when the parent accepts an Escape close [cbx-263]".
2. `cbx-264` **is removed when the prop closes a popup that a keyboard press opened** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-instant.spec.ts`: "is removed when the prop closes a popup that a keyboard press opened [cbx-264]".
3. `cbx-265` **is removed when the prop reopens the popup during a dismissal** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-instant.spec.ts`: "is removed when the prop reopens the popup during a dismissal [cbx-265]".

## ComboboxPortalContext.test.tsx

1. `cbx-266` **throws a descriptive error when used outside <Combobox.Portal>** (react-only: a React context hook used outside its provider)

## ComboboxPositioner.test.tsx

1. `cbx-267` **should not lock body scroll when controlled value={[]} triggers a re-render** (react-only: React re-render counts)
2. `cbx-268` **keeps the popup on the preferred side when its capped height fits below tall content** (browser; covered)
   `brn-combobox-parts-conformance.spec.ts`. Fails when the positioning does not write `--available-height`.

### default anchor

1. `cbx-269` **uses the input when input group is absent** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-default-anchor.spec.ts`: "uses the input when input group is absent and the trigger beside it opened the popup [cbx-269]".
   Proof: fails when the popup is anchored to the trigger that opened it. The literal port with `open` set is in `brn-combobox-anchor.spec.ts`; it passes without that rule, because no trigger opened the popup.
2. `cbx-270` **uses the input group when present** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-default-anchor.spec.ts`: "uses the input group when present [cbx-270]".
   Proof: fails when the popup is anchored to the trigger that opened it

## ComboboxPositionerContext.test.tsx

1. `cbx-271` **throws a descriptive error when a required consumer is outside the positioner** (react-only: a React context hook used outside its provider)

## ComboboxRoot.test.tsx

### closing before the popup attaches

1. `cbx-272` **unmounts the popup when a layout effect closes it on mount** (react-only: React layout effects closing the popup on mount)
2. `cbx-273` **finishes closing when a layout effect closes it right after a press opens it** (react-only: React layout effects closing the popup on mount)

3. `cbx-274` **exposes the orientation attribute rendered by Separator** (browser; gap)

### IME composition

1. `cbx-275` **does not select the highlighted item with an Enter that commits IME text** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-list-popup.spec.ts`: "does not select the highlighted item with an Enter that commits IME text [cbx-275]".
2. `cbx-276` **does not move the highlight with arrow keys that pick an IME candidate** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-list-popup.spec.ts`: "does not move the highlight with arrow keys that pick an IME candidate [cbx-276]".

3. `cbx-277` **calls onOpenChangeComplete after the closed popup resets the input** (browser; missing feature)
   Blocked (engine): popover-next emits `openChangeComplete` before it announces `popup-hidden`, so the query reset lands after it; Base UI resets first.

### manual unmount lifecycle

1. `cbx-278` **automatically unmounts with an actions ref and completes closing once** (browser; missing feature)
   No `actionsRef` and no manual unmount.
2. `cbx-279` **keeps the popup mounted until the unmount action completes closing** (browser; missing feature)
   No `actionsRef` and no manual unmount.
3. `cbx-280` **clears the opt-out when a controlled reopen interrupts a pending unmount** (browser; missing feature)
   No `actionsRef` and no manual unmount.
4. `cbx-281` **ignores an opt-out on a canceled close** (browser; missing feature)
   No `actionsRef` and no manual unmount.
5. `cbx-282` **keeps the opt-out when a controlled close is applied in a transition** (react-only: React transitions)
6. `cbx-283` **closes through the `close` action so `onOpenChange` can opt out** (browser; missing feature)
   No `actionsRef` and no manual unmount.
7. `cbx-284` **ignores `unmount` while the popup is open** (browser; missing feature)
   No `actionsRef` and no manual unmount.
8. `cbx-285` **unmounts when `close` and `unmount` are called in one batch** (browser; missing feature)
   No `actionsRef` and no manual unmount.
9. `cbx-286` **still unmounts on a later close after `unmount` was called while open** (browser; missing feature)
   No `actionsRef` and no manual unmount.
10. `cbx-287` **still unmounts on a later close after `unmount` and a reopen in one batch** (browser; missing feature)
    No `actionsRef` and no manual unmount.
11. `cbx-288` **completes closing once when `unmount` is called twice in one batch** (browser; missing feature)
    No `actionsRef` and no manual unmount.

### server-side rendering

1. `cbx-289` **sets combobox aria attributes on the input** (react-only: React server rendering and hydration)
2. `cbx-290` **sets combobox aria attributes on the trigger when input is inside popup** (react-only: React server rendering and hydration)
3. `cbx-291` **does not link Combobox.Label to trigger before hydration** (react-only: React server rendering and hydration)

4. `cbx-292` **does not focus input when closing via trigger click (input inside popup)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-ports.spec.ts`: "does not focus input when closing via trigger click (input inside popup) [cbx-292]".

### input inside popup composition

1. `cbx-293` **selects with the keyboard, restores focus, and resets the query on reopen** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-ports.spec.ts`: "selects with the keyboard, restores focus, and resets the query on reopen [cbx-293]".
   Ours has no `Combobox.Value`: the test checks the committed value through `valueChange` where Base UI reads the trigger text.
2. `cbx-294` **discards an uncommitted query on Escape and preserves the selection** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-ports.spec.ts`: "discards an uncommitted query on Escape and preserves the selection [cbx-294]".
   Ours has no `Combobox.Value`: the test checks that `valueChange` stays silent where Base UI reads the trigger text.
3. `cbx-295` **keeps filtering responsive when the selection close is canceled** (browser; missing feature)
   `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
4. `cbx-296` **clears a single-select query and restores the selection when reopening during the close animation** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-reopen-popup-input.spec.ts`: "clears a single-select query and restores the selection when reopening during the close animation [cbx-296]".
   Proof: failed before a reopen cleared the text the interrupted close left in a popup input
5. `cbx-297` **preserves a typed query when input reopens single-select during the close animation** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-reopen-popup-input.spec.ts`: "preserves a typed query when input reopens single-select during the close animation [cbx-297]".
   Proof: fails when every reopen clears the popup input
   Differences while the popup closes, all open and listed in the combobox handoff note: a canceled typed open after a popup that typing itself had opened shows the live list, Base UI the frozen one; an open the parent ignores releases the left text only when typing asked for it, in Base UI whoever asked; a canceled typed open keeps the highlight, Base UI clears it (ComboboxInput.tsx:235-239).

6. `cbx-298` **does not aria-hide the input group when the input is outside the popup** (browser; gap)
7. `cbx-299` **does not aria-hide a label pointing to the input when the input is outside the popup** (browser; gap)
   Blocked (engine): the non-modal combobox popup marks nothing outside it `aria-hidden`; Base UI does.
8. `cbx-300` **dismisses the popup when clicking a plain wrapper around the input** (browser; gap)
9. `cbx-301` **does not dismiss when pressing portalled content inside the popup but outside the list** (browser; gap)
10. `cbx-302` **does not navigate the list with arrow keys from portalled controls inside the popup** (browser; gap)
11. `cbx-303` **does not dismiss when pressing content inside a nested popover** (browser; gap)
12. `cbx-304` **wraps modal focus from popup controls back to the input** (browser; missing feature)
    No modal combobox.
13. `cbx-849` **closes a modal popup when Tab moves focus on from the input outside it** (browser; missing feature)
    No `modal` input: the combobox popup is never modal.
14. `cbx-305` **does not cause infinite re-renders when items becomes undefined** (react-only: React re-render counts)
15. `cbx-306` **hides the trigger when popup is open with input outside the popup** (browser; gap)
    Blocked (engine): the non-modal combobox popup makes nothing outside it inert; Base UI does.
16. `cbx-307` **does not render the start dismiss button while closed** (browser; missing feature)
    No hidden dismiss buttons for screen readers around the input and the content.
17. `cbx-308` **renders internal dismiss buttons before the input and after the popup** (browser; missing feature)
    No hidden dismiss buttons for screen readers around the input and the content.
18. `cbx-309` **renders an internal dismiss button for the input-outside-popup pattern** (browser; missing feature)
    No hidden dismiss buttons for screen readers around the input and the content.

### selection behavior › single

1. `cbx-310` **fires onOpenChange once with reason item-press on mouse click** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-selection-single.spec.ts`: "fires onOpenChange once with reason item-press on mouse click [cbx-310]".
2. `cbx-311` **fires onOpenChange once with reason item-press on Enter selection** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-selection-single.spec.ts`: "fires onOpenChange once with reason item-press on Enter selection [cbx-311]".
3. `cbx-312` **should auto-close popup after selection when open state is uncontrolled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-selection-single.spec.ts`: "should auto-close popup after selection when open state is uncontrolled [cbx-312]".
4. `cbx-313` **syncs selected index when items change after close** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-selection-single.spec.ts`: "syncs selected index when items change after close [cbx-313]".
5. `cbx-314` **should not auto-close popup when open state is controlled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-selection-single.spec.ts`: "should not auto-close popup when open state is controlled [cbx-314]".
6. `cbx-315` **should show all items when query is empty with enhanced filter** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-selection-single.spec.ts`: "should show all items when query is empty with enhanced filter [cbx-315]".
7. `cbx-316` **should show all items when query matches current selection** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-selection-single.spec.ts`: "should show all items when query matches current selection [cbx-316]".
8. `cbx-317` **should reset input value to selected value when popup closes without selection** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-selection-single.spec.ts`: "should reset input value to selected value when popup closes without selection [cbx-317]".
9. `cbx-318` **should not auto-close during browser autofill** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-closed-autofill.spec.ts`: "should not auto-close during browser autofill [cbx-318]".
10. `cbx-319` **highlights and scrolls the selected item into view on first open (no items prop)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selection-restore.spec.ts`: "highlights and scrolls the selected item into view on first open (no items prop) [cbx-319]".
11. `cbx-320` **highlights and scrolls the selected item into view on mount when inline (items prop)** (browser; missing feature)
    No inline list: the list always sits in the popover content.
12. `cbx-321` **does not restore the initial highlight after focus leaves an inline input (items prop)** (browser; missing feature)
    No inline list: the list always sits in the popover content.
13. `cbx-322` **does not apply the initial highlight when a selection resolves after blur (items prop)** (browser; missing feature)
    No inline list: the list always sits in the popover content.
14. `cbx-323` **does not snap the highlight to a stale index while filtering an inline list (items prop)** (browser; missing feature)
    No inline list: the list always sits in the popover content.
15. `cbx-324` **does not transfer a stale highlight when clearing an inline list without a selection (items prop)** (browser; missing feature)
    No inline list: the list always sits in the popover content.
16. `cbx-325` **waits for a controlled query clear to commit before restoring the selection (items prop)** (browser; missing feature)
    No inline list: the list always sits in the popover content.
17. `cbx-326` **highlights the first selected item on mount and keeps the highlight when toggling in a multiple inline list (items prop)** (browser; missing feature)
    No inline list: the list always sits in the popover content.
18. `cbx-327` **does not highlight a non-selected item when an initial input value pre-filters the inline list (items prop)** (browser; missing feature)
    No inline list: the list always sits in the popover content.
19. `cbx-328` **does not replace a pointer highlight when the initial selection resolves after mount (items prop)** (browser; missing feature)
    No inline list: the list always sits in the popover content.
20. `cbx-329` **does not restore the initial highlight after pointer navigation is cleared (items prop)** (browser; missing feature)
    No inline list: the list always sits in the popover content.
21. `cbx-330` **emits the selected item index to onItemHighlighted on mount when inline and virtualized (items prop)** (browser; missing feature)
    No `onItemHighlighted` output.
22. `cbx-331` **restores the highlight and scroll to the selected item when the query is cleared** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selection-restore.spec.ts`: "restores the highlight and scroll to the selected item when the query is cleared [cbx-331]".
23. `cbx-332` **restores the selected direct item after its registration index changes** (browser; gap)
    Reading: ours does not make the selected option active when the list opens.
24. `cbx-333` **does not navigate kept-mounted items while controlled closed** (browser; missing feature)
    No `keepMounted`: the content is destroyed when it closes.
25. `cbx-334` **restores the selected item with the input outside the popup** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selection-restore.spec.ts`: "restores the selected item with the input outside the popup [cbx-334]".
26. `cbx-335` **scrolls to programmatic highlights after the filtered list changes** (browser; gap)
27. `cbx-336` **restores the selected item instead of the first item when clearing with autoHighlight** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selection-restore.spec.ts`: "restores the selected item instead of the first item when clearing with autoHighlight [cbx-336]".
28. `cbx-337` **emits onItemHighlighted for the selected item when the query is cleared** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selection-restore.spec.ts`: "emits onItemHighlighted for the selected item when the query is cleared [cbx-337]".
29. `cbx-338` **restores the selected item through an externally virtualized list** (browser; missing feature)
    No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
30. `cbx-339` **consumes a query-clear restore when the selected item is absent** (browser; gap)
31. `cbx-340` **clears selectedIndex when the value is cleared externally while closed (no items prop)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selection-external.spec.ts`: "clears selectedIndex when the value is cleared externally while closed (no items prop) [cbx-340]".
    Base UI also reads its internal `selectedIndex`; ours has no counterpart, so the test keeps the visible assertions (no highlight, no `aria-activedescendant` on reopen).
32. `cbx-341` **clears selectedIndex when the value is set to an unmatched value while closed (no items prop)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selection-external.spec.ts`: "clears selectedIndex when the value is set to an unmatched value while closed (no items prop) [cbx-341]".
    Base UI also reads its internal `selectedIndex`; ours has no counterpart, so the test keeps the visible assertions (no highlight, no `aria-activedescendant` on reopen).
33. `cbx-342` **registers selectedIndex before opening with a keepMounted portal (no items prop)** (browser; missing feature)
    No `keepMounted`: the content is destroyed when it closes.
34. `cbx-343` **does not highlight the previous item after the value changes while open (no items prop)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selection-external.spec.ts`: "does not highlight the previous item after the value changes while open (no items prop) [cbx-343]".
    Base UI also reads its internal `selectedIndex`; ours has no counterpart, so the test keeps the visible assertions.
35. `cbx-344` **re-highlights the selection on reopen when the value object is recreated with equal contents (no items prop)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selection-external.spec.ts`: "re-highlights the selection on reopen when the value object is recreated with equal contents (no items prop) [cbx-344]".

### selection behavior › multiple

1. `cbx-345` **should handle multiple selection** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-multiple-anchor.spec.ts`: "should handle multiple selection [cbx-345]".
2. `cbx-346` **opens with an empty input and highlights the first selected item (input inside popup)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-multiple-anchor.spec.ts`: "opens with an empty input and highlights the first selected item (input inside popup) [cbx-346]".
3. `cbx-347` **anchors the highlight to the first selected item in rendered order regardless of value order** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-multiple-anchor.spec.ts`: "anchors the highlight to the first selected item in rendered order regardless of value order [cbx-347]".
4. `cbx-348` **anchors the highlight to the first selected item with individually rendered items** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-multiple-anchor.spec.ts`: "anchors the highlight to the first selected item with individually rendered items [cbx-348]".
5. `cbx-349` **anchors to the first selected item in rendered order across groups** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-multiple-anchor.spec.ts`: "anchors to the first selected item in rendered order across groups [cbx-349]".
6. `cbx-350` **keeps the highlight on an item a controlled value refused to select** (browser; missing feature)
   `value` is a `model()`: a selection updates it even when the parent does not take the change.
7. `cbx-351` **anchors to the first selected item when opened with the keyboard** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-keys.spec.ts`: "anchors to the first selected item when opened with the keyboard [cbx-351]".
   Proof: fails when the trigger's `(keydown)` binding is removed.
8. `cbx-352` **continues arrow navigation from the anchor rather than the top of the list** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-multiple-anchor.spec.ts`: "continues arrow navigation from the anchor rather than the top of the list [cbx-352]".
9. `cbx-353` **keeps the toggled item highlighted when selecting with the keyboard while filtering** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-multiple-toggle.spec.ts`: "keeps the toggled item highlighted when selecting with the keyboard while filtering [cbx-353]".
10. `cbx-354` **moves the anchor when the anchor item value changes** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selected-anchor.spec.ts`: "moves the anchor when the anchor item value changes [cbx-354]".
    Proof: fails when the open highlight ignores the selected anchor. Upstream reads its internal `selectedIndex` through a probe; ours derives the anchor from the value, so the port asserts the item the list opens on, which that index drives.
11. `cbx-355` **moves the anchor to the next selected item when the anchor item leaves the list** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selected-anchor.spec.ts`: "moves the anchor to the next selected item when the anchor item leaves the list [cbx-355]".
    Proof: fails when the open highlight ignores the selected anchor. Upstream reads its internal `selectedIndex` through a probe; ours derives the anchor from the value, so the port asserts the item the list opens on, which that index drives.
12. `cbx-356` **restores the anchor rather than the toggled item when deselecting while filtering** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-toggle.spec.ts`: "restores the anchor rather than the toggled item when deselecting while filtering [cbx-356]".
13. `cbx-357` **restores the highlight to the first selected item when clearing (input inside popup)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-toggle.spec.ts`: "restores the highlight to the first selected item when clearing (input inside popup) [cbx-357]".
14. `cbx-358` **keeps the popup open and highlights the newly selected item after clearing its query** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-toggle.spec.ts`: "keeps the popup open and highlights the newly selected item after clearing its query [cbx-358]".
15. `cbx-359` **keeps the toggled item highlighted when deselecting a selected item** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-toggle.spec.ts`: "keeps the toggled item highlighted when deselecting a selected item [cbx-359]".
16. `cbx-360` **clears the highlight when filtering deselects the only selected item** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-toggle.spec.ts`: "clears the highlight when filtering deselects the only selected item [cbx-360]".
17. `cbx-361` **clears a closing query and restores the first selected item on reopen** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-toggle.spec.ts`: "clears a closing query and restores the first selected item on reopen [cbx-361]".
18. `cbx-362` **scrolls the first selected item into view when clearing (input inside popup)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-toggle.spec.ts`: "scrolls the first selected item into view when clearing (input inside popup) [cbx-362]".
19. `cbx-363` **restores the highlight when clearing with the input outside the popup** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-toggle.spec.ts`: "restores the highlight when clearing with the input outside the popup [cbx-363]".
20. `cbx-364` **resets selectedIndex when clearing all selections while open** (browser; gap)
    Reading: ours does not make the selected option active when the list opens.
21. `cbx-365` **re-syncs selectedIndex after an external controlled update when closing** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selected-anchor.spec.ts`: "re-syncs selectedIndex after an external controlled update when closing [cbx-365]".
    Proof: fails when the open highlight ignores the selected anchor and when `value-changed` is ignored. Upstream reads its internal `selectedIndex` through a probe; ours derives the anchor from the value, so the port asserts the item the list opens on, which that index drives.
22. `cbx-366` **clears selectedIndex when all values are removed externally while closed (no items prop)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-selected-anchor.spec.ts`: "clears selectedIndex when all values are removed externally while closed (no items prop) [cbx-366]".
    Proof: fails when `value-changed` is ignored (the cleared selection still anchors `apple`). Upstream reads its internal `selectedIndex` through a probe; ours derives the anchor from the value, so the port asserts the item the list opens on, which that index drives.
23. `cbx-367` **should create multiple hidden inputs for form submission** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "should create multiple hidden inputs for form submission [cbx-367]".
24. `cbx-368` **does not submit multiple values when disabled** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "does not submit multiple values when disabled [cbx-368]".
25. `cbx-369` **should handle disabled state with chips** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-root-misc.spec.ts`: "should handle disabled state with chips [cbx-369]".
    Proof: fails when the chip remove button drops its `aria-disabled` binding. The click is forced: Playwright refuses to click an `aria-disabled` button.
26. `cbx-370` **should handle readOnly state with chips** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "should handle readOnly state with chips [cbx-370]".
    The test dispatches the click: Playwright refuses to click an `aria-disabled` button. The assertion follows v1.10.0: no `aria-readonly` on the chip, `aria-readonly` on the input.

### keyboard interaction

1. `cbx-371` **focuses first item on ArrowDown and last item on ArrowUp** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "focuses first item on ArrowDown and last item on ArrowUp [cbx-371]".
2. `cbx-372` **opens, navigates with ArrowDown, and Enter selects** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "opens, navigates with ArrowDown, and Enter selects [cbx-372]".
3. `cbx-373` **Enter selects with manual indices provided to items** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
4. `cbx-374` **clicking on "listbox" keeps the focus on the input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "clicking on "listbox" keeps the focus on the input [cbx-374]".
   The test clicks the listbox padding: in a real browser a click at its centre lands on an item.
5. `cbx-375` **Escape closes the popup without committing when nothing highlighted** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "Escape closes the popup without committing when nothing highlighted [cbx-375]".
6. `cbx-376` **bubbles Escape key when rendered inline without Positioner/Popup** (browser; missing feature)
   No inline list: the list always sits in the popover content.
7. `cbx-377` **keeps input value on Enter when inline and no item is highlighted** (browser; missing feature)
   No inline list: the list always sits in the popover content.
8. `cbx-378` **bubbles Escape key when list is empty and popup hidden with CSS** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-misc.spec.ts`: "bubbles Escape key when list is empty and popup hidden with CSS [cbx-378]".
   Proof: fails when the input stops the propagation of Escape.
9. `cbx-379` **does not bubble Escape key when Empty component is present** (browser; gap)
   Blocked (engine): Escape on an open popup is the popover engine's `escape-key`, which a combobox model may not handle, and ours lets the key bubble to ancestors whether or not `brnComboboxEmpty` shows; Base UI stops it at the input when the popup is shown (ComboboxRoot.test.tsx:4343). Needs the engine to stop the Escape it consumes.
10. `cbx-850` **selects the item highlighted by opening with ArrowUp after it moves** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-reopen.spec.ts`: "selects the item highlighted by opening with ArrowUp after it moves [cbx-850]".
    Proof: fails when a list change drops the highlight instead of following the item (`kept`).

### aria attributes

1. `cbx-380` **sets all aria attributes on the input when closed** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "sets all aria attributes on the input when closed [cbx-380]".
2. `cbx-381` **sets all aria attributes on the input when open** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "sets all aria attributes on the input when open [cbx-381]".
3. `cbx-382` **sets aria-expanded on the input when rendered inline and open** (browser; missing feature)
   No inline list: the list always sits in the popover content.
4. `cbx-383` **sets the popup type on the input when rendered inline as a grid** (browser; missing feature)
   No grid layout (`grid`).
5. `cbx-384` **keeps the input expanded when rendered inline without the `open` prop** (browser; missing feature)
   No inline list: the list always sits in the popover content.
6. `cbx-385` **sets correct attributes on the item when highlighted** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "sets correct attributes on the item when highlighted [cbx-385]".
7. `cbx-386` **sets aria-controls to the dialog popup on trigger** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "sets aria-controls to the dialog popup on trigger [cbx-386]".
8. `cbx-387` **points aria-controls at a custom popup id on the trigger** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "points aria-controls at a custom popup id on the trigger [cbx-387]".
9. `cbx-388` **points aria-controls at a popup id supplied through the render prop** (react-only: the `render` prop)

10. `cbx-389` **should handle browser autofill** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-hidden-input.spec.ts`: "should handle browser autofill [cbx-389]".
11. `cbx-390` **ignores hidden-input autofill when $lockState $label** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-autofill-locked.spec.ts`: "ignores hidden-input autofill when $lock $label [cbx-390]", four cases.
    Proof: all four fail when `brnFormControlAutofilled` does not put the kept value back in the hidden input. The value itself is guarded twice, by the combobox model and by the form control's own lock, so dropping one of those does not fail it.
12. `cbx-391` **shows all items when opening after browser autofill** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-closed-autofill.spec.ts`: "shows all items when opening after browser autofill [cbx-391]".
13. `cbx-392` **does not open or filter the popup on browser autofill with insertReplacementText** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-autofill-items.spec.ts`: "does not open or filter the popup on browser autofill with insertReplacementText [cbx-392]".
    Proof: fails when every input event counts as typed (`insertReplacementText` then opens the list and filters it).
14. `cbx-851` **shows all options on open when the selected label has $name** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-reopen.spec.ts`: "shows all options on open when the selected label has ${name} [cbx-851]".
    Proof: fails when the filter query is the raw input value, so the mirrored label filters on open.
15. `cbx-852` **shows all options on reopen after selecting an object item whose label has surrounding spaces** (browser; gap)
16. `cbx-393` **should handle browser autofill with object values** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-closed-autofill.spec.ts`: "should handle browser autofill with object values [cbx-393]".
17. `cbx-394` **should handle browser autofill with object values when autofill uses the label** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-closed-autofill.spec.ts`: "should handle browser autofill with object values when autofill uses the label [cbx-394]".
18. `cbx-395` **matches browser autofill against an item rendered label for primitive values regardless of case** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-closed-autofill.spec.ts`: "matches browser autofill against an item rendered label for primitive values regardless of case [cbx-395]".
19. `cbx-396` **matches browser autofill by serialized value before an earlier rendered label** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-closed-autofill.spec.ts`: "matches browser autofill by serialized value before an earlier rendered label [cbx-396]".
20. `cbx-397` **matches browser autofill when an earlier item has no rendered label** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-closed-autofill.spec.ts`: "matches browser autofill when an earlier item has no rendered label [cbx-397]".
21. `cbx-398` **matches browser autofill against an item rendered label when using the items prop** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-autofill-items.spec.ts`: "matches browser autofill against an item rendered label when using the items prop [cbx-398]".
    Proof: fails when autofill matches neither `itemToStringLabel` nor the rendered label of a registered item.
22. `cbx-399` **does not force-mount the list when autofill matches a serialized value with the items prop** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-autofill-items.spec.ts`: "does not force-mount the list when autofill matches a serialized value with the items prop [cbx-399]".
    Proof: fails when autofill does not match a serialised value against the items collection (the list is then force-mounted). Fixed in this round: the model's context carries the collection values.
23. `cbx-400` **marks the field dirty and validates after successful autofill** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-autofill-field.spec.ts`: "marks the field dirty and validates after successful autofill [cbx-400]".
    Proof: fails when the input beside the trigger drops its `data-dirty` binding (added in this round with the other field state attributes).
24. `cbx-401` **does not update field state when autofill is canceled** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-autofill-field.spec.ts`: "does not update field state when autofill is canceled [cbx-401]".
    Proof: fails when the form control ignores a canceled change (temporary mutation of `brn-form-control-runner.ts`, reverted).
25. `cbx-402` **does not mark the field dirty when input autofill is canceled** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-autofill-field.spec.ts`: "does not mark the field dirty when input autofill is canceled [cbx-402]".
    Proof: fails when the form control ignores a canceled change (temporary mutation of `brn-form-control-runner.ts`, reverted).
26. `cbx-403` **should pass autoComplete to the hidden input** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "should pass autoComplete to the hidden input [cbx-403]".

### scroll locking › touch scroll lock

1. `cbx-404` **applies scroll lock when a touch-opened popup covers the viewport width** (browser; missing feature)
   No touch-specific focus, positioning or scroll lock.
2. `cbx-405` **does not apply scroll lock when a touch-opened popup is narrower than the viewport** (browser; missing feature)
   No touch-specific focus, positioning or scroll lock.

3. `cbx-406` **does not open on programmatic input events** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "does not open on programmatic input events [cbx-406]".
4. `cbx-407` **opens on paste input events** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "opens on paste input events [cbx-407]".

### prop: id

1. `cbx-408` **sets the id on the input when it is outside the popup** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-keyboard-aria.spec.ts`: "sets the id on the input when it is outside the popup [cbx-408]".
2. `cbx-409` **sets the id on the trigger when the input is inside the popup** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-id.spec.ts`: "sets the id on the trigger when the input is inside the popup [cbx-409]".

### prop: disabled

1. `cbx-410` **should render disabled state on all interactive components** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-initial.spec.ts`: "should render disabled state on all interactive components [cbx-410]".
   Proof: fails when the trigger's `[attr.disabled]` binding and its disabled click guard are removed.
2. `cbx-411` **should not open popup when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-initial.spec.ts`: "should not open popup when disabled [cbx-411]".
   Proof: fails when the input's and the trigger's disabled bindings and guards and the model's input-press disabled guard are removed.
3. `cbx-412` **should prevent keyboard interactions when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-initial.spec.ts`: "should prevent keyboard interactions when disabled [cbx-412]".
   Proof: fails when the input's `[disabled]` binding and the model's disabled edit guard are removed.
4. `cbx-413` **should set disabled attribute on hidden input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "should set disabled attribute on hidden input [cbx-413]".
5. `cbx-853` **enables the input and trigger before a parent $name runs** (react-only: the order of React effects in a parent)

### prop: required

1. `cbx-414` **does not mark the hidden input as required when selection exists in multiple mode** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "does not mark the hidden input as required when selection exists in multiple mode [cbx-414]".
2. `cbx-415` **keeps the hidden input required when no selection exists in multiple mode** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "keeps the hidden input required when no selection exists in multiple mode [cbx-415]".

### prop: readOnly

1. `cbx-416` **should render readOnly state on the input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "should render readOnly state on the input [cbx-416]".
2. `cbx-417` **should expose aria-autocomplete="none" when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "should expose aria-autocomplete="none" when readOnly [cbx-417]".
3. `cbx-418` **should open the popup from the input and the trigger when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "should open the popup from the input and the trigger when readOnly [cbx-418]".
4. `cbx-419` **should browse the items with the arrow keys when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "should browse the items with the arrow keys when readOnly [cbx-419]".
5. `cbx-420` **should not change the input value when typing while readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "should not change the input value when typing while readOnly [cbx-420]".
6. `cbx-421` **should set readOnly attribute on hidden input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "should set readOnly attribute on hidden input [cbx-421]".
7. `cbx-422` **should prevent value changes when readOnly with items** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "should prevent value changes when readOnly with items [cbx-422]".
8. `cbx-423` **should not submit the form with Enter on a highlighted item when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "should not submit the form with Enter on a highlighted item when readOnly [cbx-423]".
9. `cbx-424` **should report arrow-key highlights as keyboard-driven when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "should report arrow-key highlights as keyboard-driven when readOnly [cbx-424]".
10. `cbx-425` **should not commit a value with Enter on a highlighted item when readOnly** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "should not commit a value with Enter on a highlighted item when readOnly [cbx-425]".

### prop: itemToStringLabel

1. `cbx-426` **uses itemToStringLabel for input value synchronization** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-labels.spec.ts`: "uses itemToStringLabel for input value synchronization [cbx-426]".
2. `cbx-427` **shows the label for a controlled object value not in items** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-labels.spec.ts`: "shows the label for a controlled object value not in items [cbx-427]".

### prop: itemToStringValue

1. `cbx-428` **uses itemToStringValue for form submission** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "uses itemToStringValue for form submission [cbx-428]".
2. `cbx-429` **uses itemToStringValue for multiple selection form submission** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "uses itemToStringValue for multiple selection form submission [cbx-429]".

### initial input value derivation

1. `cbx-430` **derives input from defaultValue on first mount when unspecified** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-initial.spec.ts`: "derives input from defaultValue on first mount when unspecified [cbx-430]".
   Proof: fails when a registered input that mirrors the label keeps its empty value.
2. `cbx-431` **derives input from defaultValue on first mount with items prop** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-initial.spec.ts`: "derives input from defaultValue on first mount with items prop [cbx-431]".
   Proof: fails when the store's `itemToStringLabel` stringifies the item instead of reading its label.
3. `cbx-432` **derives input from controlled value on first mount when unspecified** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-initial.spec.ts`: "derives input from controlled value on first mount when unspecified [cbx-432]".
   Proof: fails when a registered input that mirrors the label keeps its empty value.
4. `cbx-433` **defaultInputValue overrides derivation when provided** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-initial.spec.ts`: "defaultInputValue overrides derivation when provided [cbx-433]".
   Proof: fails when the root ignores `inputValue` and `defaultInputValue` on init.
5. `cbx-434` **inputValue overrides derivation when provided** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-root-initial.spec.ts`: "inputValue overrides derivation when provided [cbx-434]".
   Proof: fails when the root ignores `inputValue` and `defaultInputValue` on init.
6. `cbx-435` **multiple mode initial input remains empty** (browser; gap)
   Left open: a port passes, but no mutation makes it fail (nothing seeds the input of a multiple selection, and a seeded text is reset when the items register), so it proves nothing yet.
7. `cbx-436` **does not set input value for input-inside-popup pattern** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-placement.spec.ts`: "does not set input value for input-inside-popup pattern [cbx-436]".

### input value synchronization

1. `cbx-437` **updates derived input when controlled value changes externally** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-labels.spec.ts`: "updates derived input when controlled value changes externally [cbx-437]".
2. `cbx-438` **does not force-mount the list when controlled value changes externally (strict: %s)** (react-only: Strict Mode)
3. `cbx-439` **re-derives input when items array changes** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-input-sync.spec.ts`: "re-derives input when items array changes [cbx-439]".
   Proof: fails when neither a value change nor a relabel writes the selected label into a mirroring input.
4. `cbx-440` **restores the selected label after a one-step clear and items reload** (browser; gap)
   Reading: ours does not make the selected option active when the list opens.
5. `cbx-441` **reports a single input value change when the controlled value changes** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-labels.spec.ts`: "reports a single input value change when the controlled value changes [cbx-441]".
6. `cbx-442` **syncs again after a canceled sync to the same label** (browser; missing feature)
   `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
7. `cbx-443` **reports a single input value change when the selection is remapped** (browser; gap)
8. `cbx-444` **re-syncs the input when the resolved label of an unchanged value changes** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-labels.spec.ts`: "re-syncs the input when the resolved label of an unchanged value changes [cbx-444]".
9. `cbx-445` **restores derived input after items load asynchronously** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-labels.spec.ts`: "restores derived input after items load asynchronously [cbx-445]".

### reopening during the close animation

1. `cbx-446` **shows every item when a controlled reopen interrupts a canceled mirrored-selection clear** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-reopen-parent-input.spec.ts`: "shows every item when a controlled reopen interrupts a canceled mirrored-selection clear [cbx-446]".
   Proof: fails when a mirrored selected label filters the list
   Difference: a text the parent refused while the popup was open does not count as a changed query, so a reopen does not ask to clear the parent's own text; Base UI asks. The query is what filters the list, and a refused text never did.
2. `cbx-447` **keeps the typed filter when items change afterwards (input outside popup)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-reopen-closing.spec.ts`: "keeps the typed filter when items change afterwards (input outside popup) [cbx-447]".
   Proof: fails when a relabel (new `items`) always writes the selected label into the input, even over a typed query.
3. `cbx-448` **keeps filtering when typing reopens the popup (input outside popup)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-reopen-closing.spec.ts`: "keeps filtering when typing reopens the popup (input outside popup) [cbx-448]".
   Proof: fails when a typed query that equals the selected label stops filtering (treated like a mirrored label).
4. `cbx-449` **does not re-emit a clear when closing again without typing (multiple, input outside popup)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-reopen-closing.spec.ts`: "does not re-emit a clear when closing again without typing (multiple, input outside popup) [cbx-449]".
   Proof: fails when a multiple close with the input beside the trigger defers the clear until the popup is hidden (the rule before this port).
5. `cbx-450` **keeps a keystroke typed into an empty input when items refresh synchronously** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-reopen-closing.spec.ts`: "keeps a keystroke typed into an empty input when items refresh synchronously [cbx-450]".
   Proof: fails when refreshed items always write the selected label into the input, even over a typed query
6. `cbx-451` **releases the frozen query when controlled open reopens the popup** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-reopen-closing.spec.ts`: "releases the frozen query when controlled open reopens the popup [cbx-451]".
   Proof: fails when a multiple close keeps the text of an input beside the trigger
7. `cbx-452` **unfreezes filtering when a controlled open ignores the close request (multiple, input outside popup)** (browser; missing feature)
   No controlled open state: the popover closes on a selection or a dismissal whatever the parent does.
8. `cbx-453` **opens blank when the input only mirrors the selection (single, input inside popup)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-reopen-parent-input.spec.ts`: "opens blank when the input only mirrors the selection (single, input inside popup) [cbx-453]".
   Proof: failed before a reopen cleared the text the interrupted close left in a popup input
9. `cbx-454` **keeps an input value set in the same batch as a controlled reopen (input inside popup)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-reopen-parent-input.spec.ts`: "keeps an input value set in the same batch as a controlled reopen (input inside popup) [cbx-454]".
   Proof: fails when the reopen is handled before the input value the parent set with it
10. `cbx-455` **shows every item when selection reopens the popup** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-reopen-closing.spec.ts`: "shows every item when selection reopens the popup [cbx-455]".
    Proof: fails when a mirrored selected label filters the list (the label match no longer empties the query).
11. `cbx-854` **highlights the first item when ArrowDown reopens the popup** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-reopen.spec.ts`: "highlights the first item when ArrowDown reopens the popup [cbx-854]".
    Proof: fails when an arrow key during the close animation is ignored (the rule before this port: the closing state did not handle keys).
12. `cbx-855` **selects the first enabled item after Enter closes and ArrowDown reopens the popup** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-reopen.spec.ts`: "selects the first enabled item after Enter closes and ArrowDown reopens the popup [cbx-855]".
    Proof: fails when an arrow key during the close animation is ignored (the rule before this port: the closing state did not handle keys).

13. `cbx-456` **does not render aria-orientation on the listbox role** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-reopen.spec.ts`: "does not render aria-orientation on the listbox role [cbx-456]".
    Proof: fails when the list gets an `aria-orientation` host attribute.

### prop: grid

1. `cbx-457` **sets grid roles when grid is enabled and rows are used** (browser; missing feature)
   No grid layout (`grid`).
2. `cbx-458` **arrow keys navigate across rows and columns in grid mode** (browser; missing feature)
   No grid layout (`grid`).
3. `cbx-459` **does not re-report the highlight on keys the grid does not handle** (browser; missing feature)
   No grid layout (`grid`).
4. `cbx-460` **moves the input caret on ArrowLeft when no item is highlighted in grid mode** (browser; missing feature)
   No grid layout (`grid`).
5. `cbx-461` **moves the input caret on ArrowRight when no item is highlighted in grid mode** (browser; missing feature)
   No grid layout (`grid`).
6. `cbx-462` **keeps grid navigation when autoHighlight surfaces an item before typing arrow keys** (browser; missing feature)
   No grid layout (`grid`).
7. `cbx-463` **mirrors horizontal grid navigation in RTL mode** (browser; missing feature)
   No grid layout (`grid`).
8. `cbx-464` **supports uneven rows navigation** (browser; missing feature)
   No grid layout (`grid`).
9. `cbx-465` **supports uneven rows navigation within groups** (browser; missing feature)
   No grid layout (`grid`).
10. `cbx-466` **does not render aria-orientation on the grid role** (browser; missing feature)
    No grid layout (`grid`).
11. `cbx-467` **renders groups with the rowgroup role** (browser; missing feature)
    No grid layout (`grid`).

### prop: multiple

1. `cbx-468` **"single" selects and closes, then reopens with selection focused** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-multiple-prop.spec.ts`: ""single" selects and closes, then reopens with selection focused [cbx-468]".
   Proof: fails when the item's `aria-selected` binding is fixed to false.
2. `cbx-469` **"single" keeps the popup open when selection is canceled** (browser; missing feature)
   `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
3. `cbx-470` **"multiple" clears uncontrolled input after select when filtering** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-multiple-prop.spec.ts`: ""multiple" clears uncontrolled input after select when filtering [cbx-470]".
   Proof: fails when a multiple pick while filtering keeps the query and the popup open (pick outcome 'keep').
4. `cbx-471` **keeps the active item when the post-selection input clear is canceled** (browser; missing feature)
   `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
5. `cbx-472` **keeps the filter text when the "item-press" close is canceled (input outside popup)** (browser; missing feature)
   `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
6. `cbx-473` **marks the close-path clear as an item press only when an item press closed the popup (input outside popup)** (browser; gap)
7. `cbx-474` **keeps the filter text when the selection clear is canceled (input inside popup)** (browser; missing feature)
   `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
8. `cbx-475` **keeps the filter text in an inline list when the selection clear is canceled** (browser; missing feature)
   No inline list: the list always sits in the popover content.
9. `cbx-476` **still clears the kept filter text once the popup closes** (browser; gap)
10. `cbx-477` **clears the input with the "input-clear" reason and the item click event on pointer selection** (browser; missing feature)
    `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
11. `cbx-478` **clears the input with the "input-clear" reason and the originating keydown event on keyboard selection** (browser; missing feature)
    `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
12. `cbx-479` **keeps the filter text when a drag-select release commits the selection** (browser; missing feature)
    No drag-to-select: a press that starts on the trigger and ends on an item does not select it.
13. `cbx-480` **clears the pending filter with the "input-clear" reason when reopening interrupts the close animation** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-reopen-popup-input.spec.ts`: "clears the pending filter with the "input-clear" reason when reopening interrupts the close animation [cbx-480]".
    Proof: failed before a reopen cleared the text the interrupted close left in a popup input
14. `cbx-481` **releases the frozen query when reopening during the close animation with the input outside the popup** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-reopen-closing.spec.ts`: "releases the frozen query when reopening during the close animation with the input outside the popup [cbx-481]".
    Proof: fails when a multiple close keeps the text of an input beside the trigger
15. `cbx-482` **does not close popup when filtering with input inside popup in multiple mode** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-popup-input-multiple.spec.ts`: "does not close popup when filtering with input inside popup in multiple mode [cbx-482]".
    Proof: fails when a multiple pick while filtering with the input in the popup closes instead of clearing the query.
16. `cbx-483` **keeps the popup input focused through keyboard selection and restores the last selection** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-value-root.spec.ts`: "keeps the popup input focused through keyboard selection and restores the last selection [cbx-483]".
    Upstream checks that the popup is unmounted after Escape; ours checks that it is hidden, the same difference as `cbx-484`. Proof: fails when the value part renders no text.
17. `cbx-484` **keeps filtered popup content stable while closing with input inside popup** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-popup-input-multiple.spec.ts`: "keeps filtered popup content stable while closing with input inside popup [cbx-484]".
    Upstream checks that the popup is unmounted after the exit; ours checks that it is hidden, since a trigger mousedown keeps it mounted. Proof: fails when the closing state filters with an empty query instead of the frozen close query.
18. `cbx-485` **keeps filtered popup content stable when input changes during the close animation** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-popup-input-multiple.spec.ts`: "keeps filtered popup content stable when input changes during the close animation [cbx-485]".
    Proof: fails when the closing state filters with an empty query instead of the frozen close query.
19. `cbx-486` **clears the deferred popup input when reopening during close animation** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-reopen-popup-input.spec.ts`: "clears the deferred popup input when reopening during close animation [cbx-486]".
    Proof: failed before a reopen cleared the text the interrupted close left in a popup input
20. `cbx-487` **does not emit another clear when controlled input is already empty on interrupted close** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-reopen-parent-input.spec.ts`: "does not emit another clear when controlled input is already empty on interrupted close [cbx-487]".
    Proof: fails when every reopen clears the popup input
21. `cbx-488` **"multiple" clears typed input on close when no selection made** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-prop.spec.ts`: ""multiple" clears typed input on close when no selection made [cbx-488]".
    Proof: fails when the closing input reset reports the reason 'none' instead of 'input-clear'.
22. `cbx-489` **does not clear popup input after canceled multiple value changes** (browser; missing feature)
    `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
23. `cbx-490` **"single" clears typed input on close when no selection made (input outside popup)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-multiple-prop.spec.ts`: ""single" clears typed input on close when no selection made (input outside popup) [cbx-490]".
    Proof: fails when the closing input reset reports the reason 'none' instead of 'input-clear'.

### prop: filter

1. `cbx-491` **uses custom filter to narrow results** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-filter-prop.spec.ts`: "uses custom filter to narrow results [cbx-491]".
   Upstream filters with useFilter; ours passes the same startsWith predicate. Proof: fails when the root drops a given `filter` and matches nothing out (matching 'off').
2. `cbx-492` **resets filtered results after selecting when using a custom search stringifier** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-filter-prop.spec.ts`: "resets filtered results after selecting when using a custom search stringifier [cbx-492]".
   Ours writes the multilingual `contains` inline: there is no `useFilter` helper yet. Proof: fails when the filter query is the raw input value, so a selected label keeps filtering on reopen.
3. `cbx-856` **$name** (browser; gap)
4. `cbx-857` **highlights a newly registered $name option for a controlled selection** (browser; gap)

### prop: filteredItems

1. `cbx-493` **resets external filteredItems when reopening after a selection** (browser; missing feature)
   No `filteredItems` input: our items filter themselves with `filter`.
2. `cbx-494` **uses filteredItems when items prop is omitted** (browser; missing feature)
   No `filteredItems` input: an externally filtered window is not supported, so a label resolves from the collection's own data or falls back.
3. `cbx-495` **highlights the externally filtered item order when filtering reorders items** (browser; missing feature)
   No `filteredItems` input: our items filter themselves with `filter`.
4. `cbx-858` **keeps the navigated item for an equivalent $name selection** (browser; missing feature)
   No `filteredItems` input (collection API, owner decision pending).
5. `cbx-496` **opens a reordered external list at the selected value in rendered-list coordinates** (browser; missing feature)
   No `filteredItems` input: our items filter themselves with `filter`.
6. `cbx-497` **resets an initially empty external result when opening a grouped selection** (browser; missing feature)
   No `filteredItems` input: our items filter themselves with `filter`.
7. `cbx-498` **does not re-render the list while typing when the external result is unchanged** (react-only: React re-render counts)

### prop: openOnInputClick

1. `cbx-499` **keeps the popup open on a second input click by default** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-controlled-open.spec.ts`: "keeps the popup open on a second input click by default [cbx-499]".
   Proof: fails when a press on the open input requests a close
2. `cbx-500` **does not open on input click when false, but opens on typing** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-controlled-open.spec.ts`: "does not open on input click when false, but opens on typing [cbx-500]".
   Proof: fails when the press ignores openOnInputClick

### scroll reset on input value change

1. `cbx-501` **resets the list scroll position to the top when the query changes** (browser; covered)
   `brn-combobox-scroll-reset.spec.ts`. Fails when typing does not reset the scroll.
2. `cbx-502` **resets manually filtered children without deferring the reset until hover** (browser; covered)
   `brn-combobox-scroll-reset.spec.ts`. Fails when typing does not reset the scroll.
3. `cbx-503` **resets the scroll position of a scrollable wrapper around the list** (browser; covered)
   `brn-combobox-scroll-reset.spec.ts`. Fails when the first element that is not `overflow-y: visible` is reset, also one that has nothing to scroll.
4. `cbx-504` **skips clipping ancestors when finding the scroll container** (browser; covered)
   `brn-combobox-scroll-reset.spec.ts`. Fails when the first element that is not `overflow-y: visible` is reset, also a clipping one.
5. `cbx-505` **keeps the auto-highlighted first item in view after the query changes** (browser; covered)
   `brn-combobox-scroll-reset.spec.ts`. Fails when the highlighted match is scrolled into view before the filtered list has rendered (the case with `overflow-anchor: none`).
6. `cbx-506` **resets the scroll container when filtering reorders retained items** (browser; covered)
   `brn-combobox-scroll-reset.spec.ts`. Fails when typing does not reset the scroll. There is no `filteredItems` input: the app reorders the items itself, with `[filter]="null"`.
7. `cbx-507` **resets only the nearest scrollable wrapper when composed in a scrollable dialog** (browser; gap)
   Needs `inline`, which the combobox does not have. The scroll reset itself is there (cbx-501, 508).
8. `cbx-508` **does not reset a surrounding dialog** (browser; covered)
   `brn-combobox-scroll-reset.spec.ts`. Fails when the search for the scroller goes on above the popup.

### prop: autoHighlight

1. `cbx-509` **keeps the first highlight when typing opens a kept-mounted list** (browser; missing feature)
   No `keepMounted`: the content is destroyed when it closes.

### prop: autoHighlight › asynchronous items

1. `cbx-510` **highlights a candidate arriving after typing with %s** (browser; gap)
2. `cbx-511` **waits for a controlled popup to open** (browser; missing feature)
   No controlled open state: the popover closes on a selection or a dismissal whatever the parent does.
3. `cbx-512` **discards the request when a rejected typed open is followed by a controlled open** (browser; missing feature)
   No controlled open state: the popover closes on a selection or a dismissal whatever the parent does.
4. `cbx-513` **keeps a hovered item highlighted when individually rendered items arrive** (browser; gap)
5. `cbx-514` **highlights the first result when typing filters out individually rendered items** (browser; gap)
6. `cbx-515` **discards the request when an ignored typed open is followed by another open** (browser; gap)
7. `cbx-516` **discards the request when a rejected typed open is followed by opening with %s** (browser; gap)
8. `cbx-517` **discards the request when the controlled input is cleared** (browser; gap)
9. `cbx-518` **discards the request when a controlled close is interrupted** (browser; missing feature)
   No controlled open state: the popover closes on a selection or a dismissal whatever the parent does.
10. `cbx-519` **does not reset keyboard navigation when candidates change** (browser; gap)
11. `cbx-520` **discards the request when autoHighlight is disabled** (browser; gap)

### prop: autoHighlight

1. `cbx-521` **does not auto-highlight on initial open when no selection** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-auto-highlight.spec.ts`: "does not auto-highlight on initial open when no selection [cbx-521]".
   Proof: fails when the model auto-highlights with an empty query (`autoHighlights` uses 'always').
2. `cbx-522` **shows the selected item as selected on initial open (no active highlight)** (browser; gap)
3. `cbx-523` **highlights the first matching item after typing (single mode)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-auto-highlight.spec.ts`: "highlights the first matching item after typing (single mode) [cbx-523]".
   Proof: fails when the model never auto-highlights (`autoHighlights` uses 'off').
4. `cbx-524` **highlights the first matching item after IME composition** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-auto-highlight.spec.ts`: "highlights the first matching item after IME composition [cbx-524]".
   Proof: fails when the model never auto-highlights (`autoHighlights` uses 'off').
5. `cbx-525` **highlights the first matching item for a static list without the items prop** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-auto-highlight.spec.ts`: "highlights the first matching item for a static list without the items prop [cbx-525]".
   Proof: fails when the model never auto-highlights (`autoHighlights` uses 'off').
6. `cbx-526` **keeps gridcell typeahead active across Space in row mode without selecting** (browser; missing feature)
   No grid layout (`grid`).
7. `cbx-527` **does not run follow-up state changes after canceled input value changes** (browser; missing feature)
   `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
8. `cbx-528` **retains highlight when query is cleared back to empty** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-auto-highlight.spec.ts`: "retains highlight when query is cleared back to empty [cbx-528]".
   Proof: fails when a cleared query drops a highlight that is not selected (the rule before this port), or the model never auto-highlights.
9. `cbx-529` **retains highlight when clearing the query with input-change behavior** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-auto-highlight.spec.ts`: "retains highlight when clearing the query with input-change behavior [cbx-529]".
   Proof: fails when a cleared query drops a highlight that is not selected (the rule before this port), or the model never auto-highlights.
10. `cbx-530` **highlights the first matching item after typing (multiple mode)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-auto-highlight.spec.ts`: "highlights the first matching item after typing (multiple mode) [cbx-530]".
    Proof: fails when the model never auto-highlights (`autoHighlights` uses 'off').
11. `cbx-531` **clears highlight after removing the highlighted chip while filtering (multiple mode)** (browser; gap)
12. `cbx-532` **keeps the active item highlighted after clearing the last selected value** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-highlight-selection.spec.ts`: "keeps the active item highlighted after clearing the last selected value [cbx-532]".
    Proof: fails when the settle step drops a kept highlight (`kept` returns no highlight) and when ArrowDown starts from no index.
13. `cbx-533` **does not shift highlight to the previous selected item on Enter deselect** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-highlight-selection.spec.ts`: "does not shift highlight to the previous selected item on Enter deselect [cbx-533]".
    Proof: fails when the settle step drops a kept highlight (`kept` returns no highlight).
14. `cbx-534` **continues ArrowDown navigation from the Enter-selected item (multiple mode)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-highlight-selection.spec.ts`: "continues ArrowDown navigation from the Enter-selected item (multiple mode) [cbx-534]".
    Proof: fails when the settle step drops a kept highlight and when ArrowDown starts from no index.
15. `cbx-535` **clears active highlight when removing the highlighted chip item** (browser; gap)
16. `cbx-536` **keeps highlight in sync after selecting then backspacing to a single match** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-highlight-selection.spec.ts`: "keeps highlight in sync after selecting then backspacing to a single match [cbx-536]".
    Proof: fails when a typed query does not highlight the first match under `autoHighlight`.
17. `cbx-537` **navigates on first ArrowDown after editing selection to a new matching query** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-highlight-selection.spec.ts`: "navigates on first ArrowDown after editing selection to a new matching query [cbx-537]".
    Proof: fails when ArrowDown starts from no index instead of the auto-highlighted item.
18. `cbx-538` **updates highlighted callback with newly filtered first item** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-highlight-callback.spec.ts`: "updates highlighted callback with newly filtered first item [cbx-538]".
    Proof: fails when a typed query does not highlight the first match under `autoHighlight`.
19. `cbx-539` **fires a single clearing highlight on Enter selection** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-highlight-callback.spec.ts`: "fires a single clearing highlight on Enter selection [cbx-539]".
    Proof: fails when every settle without a highlight reports a clear (the same-highlight guard of `brnComboboxHighlightCommands` removed). The one clear comes from the highlighted item unmounting while the popup closes.

### prop: onItemHighlighted

1. `cbx-540` **fires on keyboard navigation** (browser; missing feature)
   No `onItemHighlighted` output.
2. `cbx-541` **passes native mouse and pointer events for pointer highlights** (browser; missing feature)
   No `onItemHighlighted` output.
3. `cbx-542` **reports a pointer highlight after keyboard navigation** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-highlight-events.spec.ts`: "reports a pointer highlight after keyboard navigation [cbx-542]".
   Ours reports `{ value, index, reason }` without the native event. Proof: fails when every highlight is reported with the reason 'keyboard'.
4. `cbx-543` **reports no keyboard reason when typing clears the highlight** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-highlight-events.spec.ts`: "reports no keyboard reason when typing clears the highlight [cbx-543]".
   Ours reports `{ value, index, reason }` without the native event. Proof: fails when every highlight is reported with the reason 'keyboard' or 'pointer'.
5. `cbx-544` **reports no keyboard reason when the clear button clears the highlight** (browser; missing feature)
   No `onItemHighlighted` output.

### highlight restoration when clearing the query

1. `cbx-545` **returns the highlight to the selected item when the input is cleared** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-highlight-restore.spec.ts`: "returns the highlight to the selected item when the input is cleared [cbx-545]".
   Proof: fails when a cleared query highlights the first rendered item instead of the selected one.
2. `cbx-546` **returns the highlight to the selected item without the items prop** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-highlight-restore.spec.ts`: "returns the highlight to the selected item without the items prop [cbx-546]".
   Proof: fails when a cleared query highlights the first rendered item instead of the selected one.
3. `cbx-547` **restores an array-valued single selection when the query is cleared** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-highlight-restore.spec.ts`: "restores an array-valued single selection when the query is cleared [cbx-547]".
   Proof: fails when a cleared query highlights the first rendered item instead of the selected one.
4. `cbx-548` **does not highlight anything when there is no selected item** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-highlight-restore.spec.ts`: "does not highlight anything when there is no selected item [cbx-548]".
   Proof: fails when a cleared query highlights the first rendered item, or the model auto-highlights with an empty query.

### prop: open

1. `cbx-549` **controls the open state** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-highlight-events.spec.ts`: "controls the open state [cbx-549]".
   Proof: fails when the root stops forwarding `open` to the popover.
2. `cbx-550` **keeps filtering responsive after selection when inline and open is controlled** (browser; missing feature)
   No inline list: the list always sits in the popover content.
3. `cbx-551` **releases filtering when a controlled popup ignores a close request** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-controlled-open.spec.ts`: "releases filtering when a controlled popup ignores a close request [cbx-551]".
   Proof: fails when the open popup filters by an empty query
4. `cbx-552` **keeps filtered content stable when a controlled close is deferred** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-controlled-open.spec.ts`: "keeps filtered content stable when a controlled close is deferred [cbx-552]".
   Proof: fails when the closing popup filters by the input text of the pick

### prop: defaultOpen

1. `cbx-553` **mounts the popup on the first render** (browser; gap)
   Ours opens initially with `state="open"` on the popover.

### prop: onOpenChange

1. `cbx-554` **fires when opening and closing** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-highlight-events.spec.ts`: "fires when opening and closing [cbx-554]".
   Proof: fails when the root stops forwarding the popover's `openChange`.
2. `cbx-555` **ignores a request to open an open popup before anything is notified** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-controlled-open.spec.ts`: "ignores a request to open an open popup before anything is notified [cbx-555]".
   Proof: fails when a press on the open input requests a close

### prop: limit

1. `cbx-556` **keeps the selected index unset when the selected item is outside the rendered limit** (browser; missing feature)
   No `limit` input.
2. `cbx-557` **limits the number of items displayed when no groups are used** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-limit.spec.ts`: "limits the number of items displayed when no groups are used [cbx-557]".
   Proof: fails when the model renders every matched entry (no cap).
3. `cbx-558` **limits the number of items displayed when groups are used** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-limit.spec.ts`: "limits the number of items displayed when groups are used [cbx-558]".
   Proof: fails when the model renders every matched entry (no cap).
4. `cbx-559` **respects limit when filtering items** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-limit.spec.ts`: "respects limit when filtering items [cbx-559]".
   Proof: fails when the model renders every matched entry (no cap).
5. `cbx-560` **stops filtering grouped items once the limit is reached** (browser; missing feature)
   No `limit` input.
6. `cbx-561` **shows all items when limit is -1 (default)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-limit.spec.ts`: "shows all items when limit is -1 (default) [cbx-561]".
   Proof: fails when a negative `limit` is passed on as is (it caps at 0) instead of meaning no limit.
7. `cbx-562` **handles limit of 0 gracefully** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-limit.spec.ts`: "handles limit of 0 gracefully [cbx-562]".
   Proof: fails when the model renders every matched entry (no cap).
8. `cbx-563` **preserves order of items when applying limit across groups** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-limit.spec.ts`: "preserves order of items when applying limit across groups [cbx-563]".
   Proof: fails when the model renders every matched entry (no cap).
9. `cbx-564` **does not limit items when not using items prop** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-limit.spec.ts`: "does not limit items when not using items prop [cbx-564]".
   Proof: fails when the limit applies without the `items` prop (the rule before this port).
10. `cbx-565` **updates displayed items when limit changes** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-limit.spec.ts`: "updates displayed items when limit changes [cbx-565]".
    Proof: fails when the model renders every matched entry (no cap).

### dialog pattern

1. `cbx-566` **clears the highlight when a keepMounted dialog closes (multiple=%s, query="%s")** (browser; missing feature)
   No `keepMounted`: the content is destroyed when it closes.
2. `cbx-567` **clears the highlight when an inline list in an unbound dialog unmounts** (browser; missing feature)
   No inline list: the list always sits in the popover content.
3. `cbx-568` **does not let pending dialog initial focus steal focus from an async-enabled combobox** (browser; gap)

### dialog pattern › multiple

1. `cbx-569` **clears input after filtering, removes filter and highlight** (browser; gap)
2. `cbx-570` **still filters after selecting an item** (browser; gap)
3. `cbx-571` **retains highlight on selected item when not filtering** (browser; gap)
   Reading: ours does not make the selected option active when the list opens.

### dialog pattern › single

1. `cbx-572` **closes the dialog after selecting an item and updates the trigger value** (browser; gap)
2. `cbx-573` **clears the filter input when re-opening after a selection** (browser; gap)
3. `cbx-574` **restores highlight when the input regains focus** (browser; gap)
   Reading: ours does not make the selected option active when the list opens.

### Form

1. `cbx-575` **submits stringified value to onFormSubmit when itemToStringValue is provided** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form-values.spec.ts`: "submits stringified value to onFormSubmit when itemToStringValue is provided [cbx-575]".
   Proof: fails when the members' form value serialises the raw item instead of calling `itemToStringValue` (`{ country: '{"code":"US",...}' }`). Base UI's `onFormSubmit` is `brnForm`'s `(formSubmit)` values.
2. `cbx-576` **submits to an external form when `form` is provided** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "submits to an external form when `form` is provided [cbx-576]".
3. `cbx-577` **submits multiple values to an external form when `form` is provided** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "submits multiple values to an external form when `form` is provided [cbx-577]".

### Form › serialization for object values

1. `cbx-578` **serializes {value,label} objects using their value field** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-serialize.spec.ts`: "serializes {value,label} objects using their value field [cbx-578]".
   Proof: fails when the root's hidden input carries no serialised single value. The value comes from the root-owned hidden input (`BrnComboboxInputs`), as Base UI's root renders it.
2. `cbx-579` **serializes multiple {value,label} objects into multiple hidden inputs** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-serialize.spec.ts`: "serializes multiple {value,label} objects into multiple hidden inputs [cbx-579]".
   Proof: fails when the root renders no hidden input per selected value.
3. `cbx-580` **falls back to itemToStringValue when object lacks value** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-serialize.spec.ts`: "falls back to itemToStringValue when object lacks value [cbx-580]".
   Proof: fails when the single hidden input ignores `itemToStringValue`.

### Form

1. `cbx-581` **triggers native HTML validation on submit** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form-submit.spec.ts`: "triggers native HTML validation on submit [cbx-581]".
   Proof: fails when the root does not provide `BRN_FORM_CONTROL_MEMBERS` (`provideBrnComboboxMembers`): the hidden inputs sit after the root element, so the form control saw only the valid visible input. Failed first, before the provider existed.
2. `cbx-582` **focuses trigger and surfaces errors when input is inside popup** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-field-form.spec.ts`: "focuses trigger and surfaces errors when input is inside popup [cbx-582]".
   Proof: fails when the trigger drops its `data-invalid` binding and when the members provider gives no focus target. Upstream renders its field-aware `Input`; ours is `input[brnComboboxInput]` in the popup, which carries no field attributes either.
3. `cbx-583` **submits when input renders a field-aware input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form-values.spec.ts`: "submits when input renders a field-aware input [cbx-583]".
   Proof: fails when the combobox input stops writing the picked label into its text (`[value]` bound to `''`): the field-aware input then submits `''`. Base UI's field-aware `Input` is `brnFieldControl` on the same element, which takes the field's `name`.
4. `cbx-584` **submits when input inside popup renders a field-aware input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form-values.spec.ts`: "submits when input inside popup renders a field-aware input [cbx-584]".
   The input provides an empty field for its own element inside the popup, as Base UI wraps it in the default field context (ComboboxInput.tsx:421-424).
   Proof: fails (the input takes the field's name) when `brnComboboxInput` does not provide `BRN_FIELD`; failed first.
5. `cbx-585` **clears external errors on change** (browser; not applicable)
   Not applicable: Base UI `Form` errors; in Angular the form control holds its errors.
6. `cbx-586` **submits on Enter when no item is highlighted (does not prevent)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form-submit.spec.ts`: "submits on Enter when no item is highlighted (does not prevent) [cbx-586]".
   Proof: fails when Enter without a highlight prevents the default. Plain native form: the upstream `Form`/`Field.Root` wrappers add nothing to this assertion.
7. `cbx-587` **prevents submit on Enter when an item is highlighted** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form-submit.spec.ts`: "prevents submit on Enter when an item is highlighted [cbx-587]".
   Proof: fails when the keyboard pick lets Enter through (`brnComboboxPicking` returns PASSED). Plain native form, as cbx-586.

### Field

1. `cbx-588` **should receive disabled prop from Field.Root** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-edge-cases.spec.ts`: "should receive disabled prop from Field.Root [cbx-588]".
   Proof: fails when the input's `[disabled]` and the trigger's `[attr.disabled]` bindings are removed.
2. `cbx-589` **should receive name prop from Field.Root** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-field-form.spec.ts`: "should receive name prop from Field.Root [cbx-589]".
   Proof: fails when the root's hidden input drops its `name` binding.
3. `cbx-590` **Field.Label links to Combobox.Trigger when input is inside popup and trigger has an explicit id** (browser; gap)
4. `cbx-591` **does not apply validation ARIA attributes to input inside popup** (browser)
   1.x only, no test of the rewrite yet: brain input: "does not set aria-invalid or data-invalid even when the control is invalid". The brain test drives the part against a stubbed combobox. Ours suppresses the form-state attributes on an input inside the content.
5. `cbx-592` **Combobox.Label links to Combobox.Trigger when input is inside popup and trigger has an explicit id** (browser; gap)
   Reading: `brnComboboxLabel` labels a group, not the input.
6. `cbx-593` **Combobox.Label focuses trigger without opening when input is inside popup** (browser; gap)
   Reading: `brnComboboxLabel` labels a group, not the input.
7. `cbx-594` **[data-touched]** (browser)
   1.x only, no test of the rewrite yet: brain input: "sets data-touched when the control is touched". The brain test drives the part against a stubbed combobox.
8. `cbx-595` **[data-dirty]** (browser)
   1.x only, no test of the rewrite yet: brain input: "sets data-dirty when the control is dirty". The brain test drives the part against a stubbed combobox.
9. `cbx-596` **removes [data-dirty] in multiple mode after returning to the initial value** (browser; not applicable)
   Not applicable: Angular forms keep a control dirty once its value changes, even if it returns to its initial value.
10. `cbx-597` **removes [data-dirty] when an equal object value is reselected (different reference)** (browser; not applicable)
    Not applicable: Angular forms keep a control dirty once its value changes, even if it returns to its initial value.
11. `cbx-598` **keeps [data-dirty] when the same values are reselected in a different order** (browser; gap)

### Field › [data-filled]

1. `cbx-599` **adds [data-filled] attribute when filled** (browser; missing feature)
   No `data-filled` attribute.
2. `cbx-600` **adds [data-filled] attribute when already filled** (browser; missing feature)
   No `data-filled` attribute.

### Field

1. `cbx-601` **[data-focused]** (browser; missing feature)
   No `data-focused` attribute.

### Field › [data-focused] without a blur event

1. `cbx-602` **is removed when the focused input becomes disabled** (browser; missing feature)
   No `data-focused` attribute.
2. `cbx-603` **is removed when the focused input unmounts** (browser; missing feature)
   No `data-focused` attribute.
3. `cbx-604` **is removed when the focused trigger becomes disabled** (browser; missing feature)
   No `data-focused` attribute.
4. `cbx-605` **is removed when the focused trigger unmounts** (browser; missing feature)
   No `data-focused` attribute.

### Field

1. `cbx-606` **does not mark as touched when focus moves into the popup** (browser; gap)
   Ours marks the control touched when focus leaves the combobox and its content.
2. `cbx-607` **validates when the popup is blurred** (browser; gap)
   Ours marks the control touched when focus leaves the combobox and its content.
   Assertion changed upstream in v1.10.0.
3. `cbx-608` **[data-invalid]** (browser)
   1.x only, no test of the rewrite yet: brain input: "sets only data-invalid while the error state matcher does not report the error". The brain test drives the part against a stubbed combobox.
4. `cbx-609` **[data-valid]** (browser; missing feature)
   No `data-valid` attribute.
5. `cbx-610` **prop: validate** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
6. `cbx-611` **passes raw value to validate when itemToStringValue is provided** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
7. `cbx-612` **prop: validationMode=onSubmit** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
8. `cbx-613` **prop: validationMode=onChange** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
9. `cbx-614` **prop: validationMode=onBlur** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
10. `cbx-615` **Field.Label** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-field-labels.spec.ts`: "Field.Label [cbx-615]".
    Proof: fails when the input ignores the field's label id.
11. `cbx-616` **Combobox.Label does not label Combobox.Input and warns when input is the form control** (browser; gap)
    Reading: `brnComboboxLabel` labels a group, not the input.
12. `cbx-617` **does not set fallback aria-labelledby when no label is rendered** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-field-labels.spec.ts`: "does not set fallback aria-labelledby when no label is rendered [cbx-617]".
    Proof: fails when the input falls back to a generated `aria-labelledby` when nothing labels it.
13. `cbx-618` **updates Combobox.Label linkage when root id changes** (browser; gap)
    Reading: `brnComboboxLabel` labels a group, not the input.
14. `cbx-619` **Field.Description** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-field-labels.spec.ts`: "Field.Description [cbx-619]".
    Proof: fails when the input ignores the field's description ids.

### prop: isItemEqualToValue

1. `cbx-620` **matches object values using the provided comparator** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-root.spec.ts`: "matches object values using the provided comparator [cbx-620]".
   Proof: fails when the value part renders no text.
2. `cbx-859` **selects the highlighted item after a refresh when $name** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-comparator.spec.ts`: "selects the highlighted item after a refresh when $name [cbx-859]".
   Proof: fails when a changed item clears the highlight
3. `cbx-621` **properly deselects object values using the provided comparator** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-equality.spec.ts`: "properly deselects object values using the provided comparator [cbx-621]".
   Proof: fails when the store compares by identity instead of `isItemEqualToValue`.
4. `cbx-622` **passes item as the first comparator argument in multiple mode** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-equality.spec.ts`: "passes item as the first comparator argument in multiple mode [cbx-622]".
   Proof: fails when the store passes the comparator its arguments in the other order.
5. `cbx-623` **does not call comparator with null when clearing the value** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-comparator.spec.ts`: "does not call comparator with null when clearing the value [cbx-623]".
   Proof: fails when an empty value is compared as null. The list is kept mounted because only registered items are compared here, while Base UI compares its items prop
6. `cbx-624` **does not call comparator with undefined when items load asynchronously after opening** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-comparator.spec.ts`: "does not call comparator with undefined when items load asynchronously after opening [cbx-624]".
   Proof: fails when an empty value is compared as null
7. `cbx-625` **keeps showing items after selecting in controlled input-inside-popup async load flow** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-comparator.spec.ts`: "keeps showing items after selecting in controlled input-inside-popup async load flow [cbx-625]".
   Proof: fails when a reopened popup filters by the picked label and a null filter counts as the default

### prop: highlightItemOnHover

1. `cbx-626` **highlights an item on mouse move by default** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-loop-hover.spec.ts`: "highlights an item on mouse move by default [cbx-626]".
   Proof: fails when the store passes `highlightItemOnHover: false` whatever the input says.
2. `cbx-627` **does not highlight items from mouse movement when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-loop-hover.spec.ts`: "does not highlight items from mouse movement when disabled [cbx-627]".
   Proof: fails when the store passes `highlightItemOnHover: true` whatever the input says.

### prop: loopFocus

1. `cbx-628` **loops focus from last to first item with ArrowDown by default** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-loop-hover.spec.ts`: "loops focus from last to first item with ArrowDown by default [cbx-628]".
   Proof: fails when the store passes `loopFocus: false` whatever the input says.
2. `cbx-629` **loops focus from first to last item with ArrowUp by default** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-loop-hover.spec.ts`: "loops focus from first to last item with ArrowUp by default [cbx-629]".
   Proof: fails when the store passes `loopFocus: false` whatever the input says.
3. `cbx-630` **does not loop focus from last to first with ArrowDown when loopFocus={false}** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-loop-hover.spec.ts`: "does not loop focus from last to first with ArrowDown when loopFocus={false} [cbx-630]".
   Proof: fails when the store passes `loopFocus: true` whatever the input says.
4. `cbx-631` **does not loop focus from first to last with ArrowUp when loopFocus={false}** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-loop-hover.spec.ts`: "does not loop focus from first to last with ArrowUp when loopFocus={false} [cbx-631]".
   Proof: fails when the store passes `loopFocus: true` whatever the input says.

### coverage edge cases

1. `cbx-632` **allows an attempted open to be canceled** (browser; missing feature)
   `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
2. `cbx-633` **handles closing after a changed query is cleared** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-edge-cases.spec.ts`: "handles closing after a changed query is cleared [cbx-633]".
   Proof: fails when the store's popover behaviour stops closing on Escape.
3. `cbx-634` **clears a multiple inline query on close** (browser; missing feature)
   No inline list: the list always sits in the popover content.
4. `cbx-635` **normalizes a controlled null value when selecting in multiple mode** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-edge-cases.spec.ts`: "normalizes a controlled null value when selecting in multiple mode [cbx-635]".
   Proof: fails when the store keeps a controlled null multiple value as `[null]` instead of `[]`.
5. `cbx-636` **normalizes a controlled null value while closed in multiple mode** (browser; gap)
6. `cbx-637` **does not seed an initial highlight for an unmatched inline value** (browser; missing feature)
   No inline list: the list always sits in the popover content.
7. `cbx-638` **seeds the initial highlight for a matched inline value** (browser; missing feature)
   No inline list: the list always sits in the popover content.
8. `cbx-639` **restores the first highlight after an always-highlighted query becomes empty** (browser; missing feature)
   `autoHighlight` is a boolean: no `'always'` mode.
9. `cbx-640` **omits groups with no matching items** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-edge-cases.spec.ts`: "omits groups with no matching items [cbx-640]".
   Proof: fails when the store never hides a group whose items are all filtered out.
10. `cbx-641` **exposes an unmount action that is ignored while open** (browser; missing feature)
    No `actionsRef` and no manual unmount.
11. `cbx-642` **moves focus from the hidden control to an external input** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-hidden-input.spec.ts`: "moves focus from the hidden control to an external input [cbx-642]".
12. `cbx-643` **falls back to the trigger when the hidden control is focused** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-hidden-input.spec.ts`: "falls back to the trigger when the hidden control is focused [cbx-643]".
13. `cbx-644` **falls back to the trigger after an external input unmounts** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-hidden-input.spec.ts`: "falls back to the trigger after an external input unmounts [cbx-644]".
14. `cbx-645` **moves hidden-control focus to the trigger when the input is inside the popup** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-hidden-input.spec.ts`: "moves hidden-control focus to the trigger when the input is inside the popup [cbx-645]".
15. `cbx-646` **safely handles hidden-control focus without a visible control** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-hidden-input.spec.ts`: "safely handles hidden-control focus without a visible control [cbx-646]".
16. `cbx-647` **ignores scalar browser autofill in multiple mode** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-hidden-input.spec.ts`: "ignores scalar browser autofill in multiple mode [cbx-647]".
17. `cbx-648` **ignores unmatched browser autofill in single mode** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-hidden-input.spec.ts`: "ignores unmatched browser autofill in single mode [cbx-648]".
18. `cbx-649` **does not request form submission when no form owns the autocomplete** (browser; missing feature)
    No hidden input, `name` or native form submission: the value reaches a form through `ControlValueAccessor` only.
19. `cbx-650` **does not request form submission when requestSubmit is unavailable** (browser; missing feature)
    No hidden input, `name` or native form submission: the value reaches a form through `ControlValueAccessor` only.
20. `cbx-651` **validates the autocomplete input when focus leaves its popup** (browser; not applicable)
    Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.

### within Composite

1. `cbx-652` **should navigate between combobox and composite items** (browser; not applicable)
   Not applicable: Base UI `Composite` has no counterpart in spartan.

## ComboboxRootContext.test.tsx

1. `cbx-653` **$name throws when its provider is missing** (react-only: a React context hook used outside its provider)

## useFilter.test.tsx

1. `cbx-654` **uses default options when called without arguments** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-text-filter.spec.ts`: "uses default options when called without arguments [cbx-654]".
   Base UI's `useComboboxFilter` (`combobox/root/utils/useFilter.ts`) is a React hook; the rewrite has the plain function `brnComboboxFilter` (`brn-combobox-text-filter.ts`), with no `use` prefix, built on `brnFilterContains` / `brnFilterStartsWith` / `brnFilterEndsWith` of `core/pure` and Base UI's collator defaults (`internals/filter.ts`: `usage: 'search'`, `sensitivity: 'base'`, `ignorePunctuation: true`).
2. `cbx-655` **matches the start and end of an item label** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-text-filter.spec.ts`: "matches the start and end of an item label [cbx-655]".
   `brnComboboxFilter`, as `cbx-654`.
3. `cbx-656` **filters selected and unselected items in single and multiple modes** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-text-filter.spec.ts`: "filters selected and unselected items in single and multiple modes [cbx-656]".
   In single mode a query that matches the selected label keeps every item, as Base UI's `createSingleSelectionCollatorFilter` (`combobox/root/utils/index.ts:36-81`).

## ComboboxStatus.iOS.test.tsx

1. `cbx-657` **skips the initial text mutation** (browser; missing feature)
   No reset delay for the live region: the status and empty parts are plain `role="status"` elements.

## ComboboxStatus.test.tsx

1. `cbx-658` **renders only when open** (browser; covered)
   `brn-combobox-parts-conformance.spec.ts`. Fails when the engine keeps the closed popup mounted.

### a11y

1. `cbx-659` **removes the initial text mutation after the reset delay** (browser; missing feature)
   No reset delay for the live region: the status and empty parts are plain `role="status"` elements.
2. `cbx-660` **updates content immediately after the live region has mounted** (browser; missing feature)
   No reset delay for the live region: the status and empty parts are plain `role="status"` elements.
3. `cbx-661` **preserves a custom render prop on the visible element** (react-only: the `render` prop)
4. `cbx-662` **restores the marker before unmounting during the reset delay** (browser; missing feature)
   No reset delay for the live region: the status and empty parts are plain `role="status"` elements.

## store.test.tsx

1. `cbx-663` **publishes an inline transition in a single store transaction** (react-only: the internal React store and its transactions)
2. `cbx-664` **settles inputOwnsFormValue through the useStore path when inline is set** (react-only: the internal React store and its transactions)
3. `cbx-665` **exposes real commands to a descendant ref callback on the first commit** (react-only: the internal React store and its transactions)
4. `cbx-666` **gives form value ownership to the hidden input when the input is inside the popup** (react-only: the internal React store and its transactions)
5. `cbx-667` **keeps form value ownership across hydration** (react-only: React server rendering and hydration)

### interaction anchor

1. `cbx-668` **follows the input, and returns to it after a trigger press or a change of open state** (react-only: the internal React store and its transactions)

## ComboboxTrigger.test.tsx

1. `cbx-669` **sets tabIndex to -1 when not used as the main anchor** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-ports.spec.ts`: "sets tabIndex to -1 when not used as the main anchor [cbx-669]".
   Proof: fails when the trigger's `tabindex` is always 0.

### prop: disabled

1. `cbx-670` **should render aria-disabled attribute when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-ports.spec.ts`: "should render aria-disabled attribute when disabled [cbx-670]".
   Proof: fails when the trigger ignores its own `disabled` input.
2. `cbx-671` **should inherit disabled state from ComboboxRoot** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-ports.spec.ts`: "should inherit disabled state from ComboboxRoot [cbx-671]".
   Proof: fails when the trigger ignores the root's disabled state.
3. `cbx-672` **should inherit disabled state from Field.Root** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-ports.spec.ts`: "should inherit disabled state from Field.Root [cbx-672]".
   Proof: fails when the trigger ignores the root's disabled state (which carries Field.Root's).
4. `cbx-673` **should not open popup when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-ports.spec.ts`: "should not open popup when disabled [cbx-673]".
   Proof: fails when the trigger ignores its own `disabled` input.
5. `cbx-674` **ignores native keydown events on a disabled non-native trigger** (browser; not applicable)
   Not applicable: the trigger is always a native `button` (`button[brnComboboxTrigger]`).
6. `cbx-675` **should prioritize local disabled over root disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-ports.spec.ts`: "should prioritize local disabled over root disabled [cbx-675]".
   Proof: fails when the trigger ignores its own `disabled` input.

7. `cbx-676` **validates the $name value when blurred** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
8. `cbx-677` **ignores a pending mouseup after the trigger unmounts** (browser; missing feature)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it.
9. `cbx-678` **does not select when closed typeahead matches a sparse label without a value** (browser; missing feature)
   No typeahead on the trigger.

### prop: readOnly

1. `cbx-679` **applies the data-readonly style hook only when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "applies the data-readonly style hook only when readOnly [cbx-679]".
2. `cbx-680` **opens the popup when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "opens the popup when readOnly [cbx-680]".
3. `cbx-681` **opens on $name when readOnly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-keys.spec.ts`: "opens on ${name} when readOnly [cbx-681]".
   Proof: fails when the trigger's `(keydown)` binding is removed. (its ArrowDown and ArrowUp cases; Enter and Space are the native button's click).
4. `cbx-682` **does not commit a value with typeahead on a closed trigger** (browser; missing feature)
   No `readOnly` input.
5. `cbx-683` **should not toggle when readOnly=false (control)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-read-only.spec.ts`: "should not toggle when readOnly=false (control) [cbx-683]".

### interaction behavior

1. `cbx-684` **should toggle popup when enabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-ports.spec.ts`: "should toggle popup when enabled [cbx-684]".
   Upstream checks that no accessible listbox is left; ours checks that the list is not shown, since a trigger mousedown keeps the popup mounted. Proof: fails when a click on the open trigger sends no press.
2. `cbx-685` **closes a popup opened with an arrow key** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-keys.spec.ts`: "closes a popup opened with an arrow key [cbx-685]".
   Proof: fails when a click on the open trigger sends no press.
3. `cbx-686` **should call onOpenChange when toggling** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-ports.spec.ts`: "should call onOpenChange when toggling [cbx-686]".
   Proof: fails when the root stops forwarding the popover's `openChange`.
4. `cbx-687` **opens popup when pressing ArrowDown or ArrowUp** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-keys.spec.ts`: "opens popup when pressing ArrowDown or ArrowUp [cbx-687]".
   Proof: fails when the trigger's `(keydown)` binding is removed.
5. `cbx-688` **does not open on ArrowDown/ArrowUp when reference is a textarea** (browser; missing feature)
   The input is always an `input` element (`input[brnComboboxInput]`).
6. `cbx-689` **fires with reason trigger-press when Trigger is clicked** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-ports.spec.ts`: "fires with reason trigger-press when Trigger is clicked [cbx-689]".
   Proof: fails when the root stops forwarding the popover's `openChangeDetails`.
7. `cbx-690` **keeps focus on the input after a screen reader press** (browser; gap)

### drag selection

1. `cbx-691` **commits selection when the input is outside the popup** (browser; missing feature)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it.
2. `cbx-692` **commits selection when the input is inside the popup and the pointer is released over an item** (browser; missing feature)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it.
3. `cbx-693` **does not double-commit when a non-primary touch lands on another item** (browser; missing feature)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it.
4. `cbx-694` **commits a later drag-select onto an item whose earlier pointerdown never released** (browser; missing feature)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it.
5. `cbx-695` **does not commit selection if the pointer never hovers the item** (browser; missing feature)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it.

### cancel-open

1. `cbx-696` **closes the popup when mouseup occurs outside the trigger bounds** (browser; missing feature)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it.
2. `cbx-697` **keeps the popup open when mouseup remains near the trigger bounds** (browser; missing feature)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it.
3. `cbx-698` **closes the popup when the release is more than 5px outside the trigger bounds** (browser; missing feature)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it.

### aria attributes

1. `cbx-699` **sets aria-required attribute when required (input inside popup)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "sets aria-required attribute when required (input inside popup) [cbx-699]".
   Proof: failed first, before the trigger had `aria-required`.
2. `cbx-700` **does not set aria-required attribute when the input is outside the popup** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "does not set aria-required attribute when the input is outside the popup [cbx-700]".
   Proof: fails when `aria-required` does not look at where the input is.
3. `cbx-701` **sets aria-readonly attribute when readOnly (input inside popup)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "sets aria-readonly attribute when readOnly (input inside popup) [cbx-701]".
   Proof: failed first, before the trigger had `aria-readonly`.
4. `cbx-702` **does not set aria-readonly attribute when the input is outside the popup** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "does not set aria-readonly attribute when the input is outside the popup [cbx-702]".
   Proof: fails when `aria-readonly` does not look at where the input is.
5. `cbx-703` **sets all aria attributes on the input when closed** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "sets all aria attributes on the input when closed [cbx-703]".
   Proof: fails when `aria-controls` is set while the popup is closed.
6. `cbx-704` **sets all aria attributes on the trigger when open** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "sets all aria attributes on the trigger when open [cbx-704]".
   Proof: fails when `aria-controls` does not name the popup.

### typeahead

1. `cbx-705` **selects item when typing on focused trigger (input inside popup)** (browser; missing feature)
   No typeahead on the trigger.
2. `cbx-706` **selects item when typing after the popup has been opened and closed (items prop, strict: %s)** (react-only: Strict Mode)
3. `cbx-707` **cycles to the next matching item when typing after open/close (no items prop, keepMounted %s)** (browser; missing feature)
   No `keepMounted`: the content is destroyed when it closes.
4. `cbx-708` **cycles from the selected item after reordering items while closed (no items prop)** (browser; missing feature)
   No typeahead on the trigger.
5. `cbx-709` **only matches mounted indexed item labels when typing on the focused trigger** (browser; missing feature)
   No typeahead on the trigger.

### data state attributes

1. `cbx-710` **sets data-popup-side to the current popup side** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "sets data-popup-side to the current popup side [cbx-710]".
   Proof: failed first, before the trigger had `data-popup-side`.
2. `cbx-711` **toggles data-list-empty when the filtered list is empty** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "toggles data-list-empty when the filtered list is empty [cbx-711]".
   Proof: failed first, before the trigger had `data-list-empty`.
3. `cbx-712` **has data-placeholder when no value is selected** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "has data-placeholder when no value is selected [cbx-712]".
   Proof: failed first, before the trigger had `data-placeholder`.
4. `cbx-713` **does not have data-placeholder when value is selected** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "does not have data-placeholder when value is selected [cbx-713]".
   Proof: fails when `data-placeholder` is always set.
5. `cbx-714` **has data-placeholder when multiple mode has empty array** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "has data-placeholder when multiple mode has empty array [cbx-714]".
   Proof: failed first, before the trigger had `data-placeholder`.
6. `cbx-715` **does not have data-placeholder when multiple mode has a default value** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-trigger-attributes.spec.ts`: "does not have data-placeholder when multiple mode has a default value [cbx-715]".
   Proof: fails when `data-placeholder` is always set.

## ComboboxValue.test.tsx

### prop: children

1. `cbx-716` **renders current selected value via function child** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-content.spec.ts`: "renders current selected value via function child [cbx-716]".
   Content of `brn-combobox-value` replaces the label and the placeholder, and reads the value through `#selected="brnComboboxValue"`. Proof: fails when the value part does not project its content.
2. `cbx-717` **renders function child with null when no value selected** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-content.spec.ts`: "renders function child with null when no value selected [cbx-717]".
   Content of `brn-combobox-value` replaces the label and the placeholder, and reads the value through `#selected="brnComboboxValue"`. Proof: fails when the value part does not project its content.
3. `cbx-718` **renders function child with complex objects** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-content.spec.ts`: "renders function child with complex objects [cbx-718]".
   Content of `brn-combobox-value` replaces the label and the placeholder, and reads the value through `#selected="brnComboboxValue"`. Proof: fails when the value part does not project its content.
4. `cbx-719` **overrides the value display when children is a static ReactNode** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-content.spec.ts`: "overrides the value display when children is a static ReactNode [cbx-719]".
   Content of `brn-combobox-value` replaces the label and the placeholder, and reads the value through `#selected="brnComboboxValue"`. Proof: fails when the value part does not project its content.
5. `cbx-720` **renders complex ReactNode children** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-content.spec.ts`: "renders complex ReactNode children [cbx-720]".
   Content of `brn-combobox-value` replaces the label and the placeholder, and reads the value through `#selected="brnComboboxValue"`. Proof: fails when the value part does not project its content.

### selected value with label property

1. `cbx-721` **renders label from selected value object** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "renders label from selected value object [cbx-721]".
   Proof: fails when the value part renders no text.
2. `cbx-722` **renders ReactNode label from selected value object** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-content.spec.ts`: "renders ReactNode label from selected value object [cbx-722]".
   Recorded difference: Base UI takes a ReactNode here (`packages/react/src/combobox/value/ComboboxValue.test.tsx:144`); ours are strings, so markup is content of `brn-combobox-value`. Proof: fails when the value part does not project its content.
3. `cbx-723` **handles selected value with null label** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "handles selected value with null label [cbx-723]".
   Proof: fails when the value part renders no text.

### items array format

1. `cbx-724` **renders null item label from items array when no value selected** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "renders null item label from items array when no value selected [cbx-724]".
   The label comes from the root's `items`. Proof: fails when the value part does not read the root's `items`.
2. `cbx-725` **renders null item label when input is inside popup and no defaultValue** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "renders null item label when input is inside popup and no defaultValue [cbx-725]".
   The label comes from the root's `items`. Proof: fails when the value part does not read the root's `items`.
3. `cbx-726` **displays the label from items array when value is selected** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "displays the label from items array when value is selected [cbx-726]".
   Proof: fails when the value part renders no text.
4. `cbx-727` **updates the label when value changes with items array** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "updates the label when value changes with items array [cbx-727]".
   Proof: fails when the value part renders no text.
5. `cbx-728` **supports ReactNode labels in items array** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-content.spec.ts`: "supports ReactNode labels in items array [cbx-728]".
   Recorded difference: Base UI takes a ReactNode here (`packages/react/src/combobox/value/ComboboxValue.test.tsx:331`); ours are strings, so markup is content of `brn-combobox-value`. Proof: fails when the value part does not project its content.
6. `cbx-729` **handles duplicate values in items array (uses first match)** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "handles duplicate values in items array (uses first match) [cbx-729]".
   Proof: fails when the value part renders no text.
7. `cbx-730` **is not stale after items are updated** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "is not stale after items are updated [cbx-730]".
   Proof: fails when the value part renders no text.

### grouped items

1. `cbx-731` **handles grouped items correctly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "handles grouped items correctly [cbx-731]".
   Proof: fails when the value part renders no text.
2. `cbx-732` **handles null items in grouped structure** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "handles null items in grouped structure [cbx-732]".
   The label comes from the root's `items`. Proof: fails when the value part does not read the root's `items`.

### multiple selection

1. `cbx-733` **displays comma-separated labels from items array** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "displays comma-separated labels from items array [cbx-733]".
   Proof: fails with the labels joined by ' | '.
2. `cbx-734` **supports ReactNode labels for multiple selections** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-content.spec.ts`: "supports ReactNode labels for multiple selections [cbx-734]".
   Recorded difference: Base UI takes a ReactNode here (`packages/react/src/combobox/value/ComboboxValue.test.tsx:559`); ours are strings, so markup is content of `brn-combobox-value`. Proof: fails when the value part does not project its content.
3. `cbx-735` **falls back to raw values when items are not provided** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "falls back to raw values when items are not provided [cbx-735]".
   Proof: fails with the labels joined by ' | '.

### primitive values

1. `cbx-736` **handles string values correctly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "handles string values correctly [cbx-736]".
   Proof: fails when the value part renders no text.
2. `cbx-737` **handles number values correctly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "handles number values correctly [cbx-737]".
   Proof: fails when the value part renders no text.
3. `cbx-738` **handles boolean values correctly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "handles boolean values correctly [cbx-738]".
   Proof: fails when the value part renders no text.

### prop: itemToStringLabel

1. `cbx-739` **uses custom itemToStringLabel function** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "uses custom itemToStringLabel function [cbx-739]".
   Proof: fails when the value part ignores `itemToStringLabel`.

### prop: placeholder

1. `cbx-740` **displays placeholder when no value is selected** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "displays placeholder when no value is selected [cbx-740]".
   Proof: fails when the value part ignores `placeholder`.
2. `cbx-741` **does not display placeholder when value is selected** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "does not display placeholder when value is selected [cbx-741]".
   Proof: fails when the value part renders no text.
3. `cbx-742` **children prop takes precedence over placeholder** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-content.spec.ts`: "children prop takes precedence over placeholder [cbx-742]".
   Content of `brn-combobox-value` replaces the label and the placeholder, and reads the value through `#selected="brnComboboxValue"`. Proof: fails when the value part does not project its content.
4. `cbx-743` **children function takes precedence over placeholder** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-content.spec.ts`: "children function takes precedence over placeholder [cbx-743]".
   Content of `brn-combobox-value` replaces the label and the placeholder, and reads the value through `#selected="brnComboboxValue"`. Proof: fails when the value part does not project its content.
5. `cbx-744` **null item label in items takes precedence over placeholder** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "null item label in items takes precedence over placeholder [cbx-744]".
   Proof: fails when the value part does not look for the null item of `items`.
6. `cbx-745` **uses placeholder when items have null value without label** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "uses placeholder when items have null value without label [cbx-745]".
   Proof: fails when the value part ignores `placeholder`.
7. `cbx-746` **supports ReactNode as placeholder** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value-content.spec.ts`: "supports ReactNode as placeholder [cbx-746]".
   Recorded difference: Base UI takes a ReactNode here (`packages/react/src/combobox/value/ComboboxValue.test.tsx:858`); ours are strings, so markup is content of `brn-combobox-value`. Proof: fails when the value part does not project its content.
8. `cbx-747` **displays placeholder when multiple mode has empty array** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-value.spec.ts`: "displays placeholder when multiple mode has empty array [cbx-747]".
   Proof: fails when the value part ignores `placeholder`.

## Shared suite: popupConformanceTests

Called from ComboboxRoot.test.tsx with the input as the trigger, a click, the role `listbox`, `combobox: true` and `exitAnimation: false`.

### IME dismissal

### controlled mode

1. `cbx-750` **opens the popup with the `open` prop** (browser; covered)
   `brn-combobox-popup-conformance.spec.ts`. Fails when the root does not take `open`.
2. `cbx-751` **reports every close request while `open={true}` keeps the popup open** (browser; missing feature)
   No controlled open state: the popover closes on a selection or a dismissal whatever the parent does.

### prop: defaultOpen

1. `cbx-752` **opens initially and remains uncontrolled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-default-open.spec.ts`: "opens initially and remains uncontrolled [cbx-752]".
2. `cbx-753` **is ignored when `open={false}` is passed** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-default-open.spec.ts`: "is ignored when `open={false}` is passed [cbx-753]".
3. `cbx-754` **is ignored when `open={true}` is passed, so Escape cannot close** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-default-open.spec.ts`: "is ignored when `open={true}` is passed, so Escape cannot close [cbx-754]".

### prop: onOpenChange

1. `cbx-755` **is called with the new open state and the change details** (browser; missing feature)
   `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
   Assertion changed upstream in v1.10.0.
2. `cbx-756` **keeps the popup closed when the open change is canceled** (browser; missing feature)
   `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
3. `cbx-757` **is not called when the `close` action is called while closed** (browser; missing feature)
   No `actionsRef` and no manual unmount.
4. `cbx-758` **is not called when the `close` action is called after the `open` prop opened and closed the popup** (browser; missing feature)
   No `actionsRef` and no manual unmount.
5. `cbx-759` **is called when the `close` action is called while open** (browser; missing feature)
   No `actionsRef` and no manual unmount.
6. `cbx-760` **cancels a pending hover open when the `close` action is called** (browser; not applicable)
   Not applicable: the suite runs this only for a hover trigger; the combobox opens on a press on the input.
7. `cbx-761` **cancels a pending hover open when the `close` action is called while the popup is still mounted** (browser; not applicable)
   Not applicable: the suite runs this only for a hover trigger; the combobox opens on a press on the input.
8. `cbx-762` **reopens a popup that is still mounted once the hover delay ends without a `close` action** (browser; not applicable)
   Not applicable: the suite runs this only for a hover trigger; the combobox opens on a press on the input.
9. `cbx-763` **is not called when the pointer leaves the trigger before the hover delay ends** (browser; not applicable)
   Not applicable: the suite runs this only for a hover trigger; the combobox opens on a press on the input.
10. `cbx-764` **opens once the hover delay ends without a `close` action** (browser; not applicable)
    Not applicable: the suite runs this only for a hover trigger; the combobox opens on a press on the input.
11. `cbx-765` **closes normally after a canceled close that asked to keep the popup mounted** (browser; missing feature)
    `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.
12. `cbx-766` **keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name** (browser; missing feature)
    `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.

### trigger DOM node

1. `cbx-767` **keeps the same node from the first commit through open and close** (react-only: React keeping the same DOM node between renders)
2. `cbx-768` **keeps the same node when the `id` prop changes** (react-only: React keeping the same DOM node between renders)
3. `cbx-860` **opens on a tap on the trigger** (browser; covered)
   `brn-combobox-popup-conformance.spec.ts`. Fails when the input does not hear clicks.
4. `cbx-861` **closes on another tap on the trigger** (browser; gap)
5. `cbx-862` **covers the page with a backdrop when a tap opens it** (browser; gap)

### ARIA attributes

1. `cbx-769` **has the listbox role on the popup** (browser; covered)
   `brn-combobox-popup-conformance.spec.ts`. Fails when the list has the role `list`.
2. `cbx-770` **has the `aria-controls` attribute on the trigger** (browser; covered)
   `brn-combobox-popup-conformance.spec.ts`. Fails when the input has no `aria-controls`.
3. `cbx-771` **opens on trigger click and sets `aria-expanded` on the trigger** (browser; covered)
   `brn-combobox-popup-conformance.spec.ts`. Fails when `aria-expanded` of the input is always `false`.
4. `cbx-772` **has the `aria-haspopup` attribute on the trigger** (browser; covered)
   `brn-combobox-popup-conformance.spec.ts`. Fails when `aria-haspopup` of the input is `menu`.
5. `cbx-773` **allows a custom `id` prop** (browser; covered)
   `brn-combobox-popup-conformance.spec.ts`. Fails when the list ignores its `id`, as it did before this test.

### prop: onOpenChangeComplete without animations

1. `cbx-774` **is called on open in the commit that mounts the popup** (browser; missing feature)
   No `onOpenChangeComplete`.

### prop: onOpenChangeComplete

1. `cbx-775` **is not called on mount when closed** (browser; missing feature)
   No `onOpenChangeComplete`.
2. `cbx-776` **is called on open when there is no enter animation** (browser; missing feature)
   No `onOpenChangeComplete`.
3. `cbx-777` **is called on close when there is no exit animation** (browser; missing feature)
   No `onOpenChangeComplete`.
4. `cbx-778` **is not called on close when onOpenChange prevents unmounting after an await** (browser; missing feature)
   No `onOpenChangeComplete`.
5. `cbx-779` **is called on open once the enter animation finishes** (browser; missing feature)
   No `onOpenChangeComplete`.
6. `cbx-780` **is called on close once the exit animation finishes** (browser; missing feature)
   No `onOpenChangeComplete`.

### animations

1. `cbx-781` **removes the popup when there is no exit animation defined** (browser; covered)
   `brn-combobox-popup-conformance.spec.ts`. Fails when the engine does not unmount the closed popup.
2. `cbx-782` **hides the kept-mounted popup once the exit animation finishes** (browser; missing feature)
   No `keepMounted`: the content is destroyed when it closes.

## Shared suite: popupListConformanceTests

Called from ComboboxRoot.test.tsx with virtual focus, `selectable`, no Home and End, no typeahead, no Enter or Space opening, a non-modal popup, an input press that does not close, and `listEnd: 'escape'`.

### pointer

1. `cbx-783` **highlights and focuses the hovered item** (browser; covered)
   `brn-combobox-list-conformance-pointer.spec.ts`. Fails when a hover sets no highlight.
2. `cbx-784` **clears the highlight when the pointer leaves the list without leaving focus on an item** (browser; covered)
   `brn-combobox-list-conformance-pointer.spec.ts`. Fails when a pointer that leaves the list keeps the highlight.
3. `cbx-785` **continues keyboard navigation from the hovered item** (browser; covered)
   `brn-combobox-list-conformance-pointer.spec.ts`. Fails when a hover sets no highlight.
4. `cbx-786` **activates the hovered item with Enter** (browser; covered)
   `brn-combobox-list-conformance-pointer.spec.ts`. Fails when Enter does not pick the highlighted item.
5. `cbx-787` **lets the pointer take the highlight back after keyboard navigation** (browser; covered)
   `brn-combobox-list-conformance-pointer.spec.ts`. Fails when a hover sets no highlight.
6. `cbx-788` **keeps the highlight when a touch scroll starts on the highlighted item** (browser; covered)
   `brn-combobox-list-conformance-pointer.spec.ts`. Fails when a touch that leaves clears the highlight.
7. `cbx-789` **keeps the highlight when the pointer moves straight onto content inside another item** (browser; covered)
   `brn-combobox-list-conformance-pointer.spec.ts`. Fails when a pointer that goes to another item clears the highlight.
8. `cbx-790` **clears the highlight when the pointer leaves an item to outside the document** (browser; covered)
   `brn-combobox-list-conformance-pointer.spec.ts`. Fails when a pointer that leaves the list keeps the highlight.
9. `cbx-791` **does not activate a disabled item** (browser; covered)
   `brn-combobox-list-conformance-pointer.spec.ts`. Fails when a press on a disabled item picks it.
10. `cbx-792` **ignores right clicks on the trigger and on items** (browser; covered)
    `brn-combobox-list-conformance-pointer.spec.ts`. Fails when the input opens on `pointerdown`, so with any button.
11. `cbx-793` **keeps the keyboard highlight while the list scrolls under a resting pointer** (browser; covered)
    `brn-combobox-list-conformance-pointer.spec.ts`. Fails when an item takes the highlight on `pointerenter` and the check for a moved pointer is gone (both at once; with one of them it stays green in Chromium).
12. `cbx-794` **does not scroll the list when hovering a partially visible item at either edge** (browser; covered)
    `brn-combobox-list-conformance-pointer.spec.ts`. Fails when a highlight by the pointer scrolls into view.

### opening

1. `cbx-795` **starts without a highlight after a pointer opening** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when a pointer opening highlights the first item.
2. `cbx-796` **opens on the first item with ArrowDown** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when every arrow key opens on the last item.
3. `cbx-797` **opens on the last item with ArrowUp** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when every arrow key opens on the first item.
4. `cbx-798` **scrolls the last item into view when opening with ArrowUp** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when the highlighted item is not scrolled into view.
5. `cbx-799` **opens past a disabled first item** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when an opening arrow key does not skip disabled items.
6. `cbx-800` **opens with %s without activating an item** (browser; not applicable)
   Not applicable: the combobox calls the suite with `enterSpaceOpen: false`.
7. `cbx-801` **starts fresh when reopened after Escape** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when a pointer opening highlights the first item.
8. `cbx-802` **opens on the selected item with %s** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when an opening ignores the selected item.
9. `cbx-803` **marks only the selected item as selected** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when every item has `aria-selected="true"`.
10. `cbx-804` **reveals and highlights the selected item when opening** (browser; covered)
    `brn-combobox-list-conformance-keys.spec.ts`. Fails when the highlighted item is not scrolled into view.

### keyboard

1. `cbx-805` **moves the highlight one item at a time with the arrow keys** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when the two arrow keys are swapped.
2. `cbx-806` **moves focus along with the highlight** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when the two arrow keys are swapped.
3. `cbx-807` **activates the highlighted item once with %s** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when Enter, or Space, does not pick the highlighted item.
4. `cbx-808` **does not submit a surrounding form** (browser; covered)
   `brn-combobox-list-conformance-dismiss.spec.ts`. Fails when the default of a handled key is not prevented.
5. `cbx-809` **stops on a disabled item while navigating** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when the arrow keys skip disabled items.
6. `cbx-810` **moves the highlight to the last and first items with End and Home** (browser; not applicable)
   Not applicable: the combobox calls the suite with `homeEnd: false`: Home and End belong to the caret.
7. `cbx-811` **scrolls the last and first items into view with End and Home** (browser; not applicable)
   Not applicable: the combobox calls the suite with `homeEnd: false`: Home and End belong to the caret.
8. `cbx-812` **moves to disabled ends with End and Home** (browser; not applicable)
   Not applicable: the combobox calls the suite with `homeEnd: false`: Home and End belong to the caret.
9. `cbx-813` **scrolls the highlighted item into view in both directions, only as far as needed** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when the item is scrolled to the center of the list.
10. `cbx-814` **reveals an item reached by typing its label** (browser; not applicable)
    Not applicable: the combobox calls the suite with `typeahead: false`: typing goes into the input.
11. `cbx-815` **starts a new typeahead search after a pause** (browser; not applicable)
    Not applicable: the combobox calls the suite with `typeahead: false`: typing goes into the input.
12. `cbx-816` **prevents the default scrolling of navigation keys** (browser; covered)
    `brn-combobox-list-conformance-keys.spec.ts`. Fails when the default of a handled key is not prevented.

### list boundaries

1. `cbx-817` **leaves the list past the first item** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when the arrow keys do not leave the list at its ends.
2. `cbx-818` **leaves the list past the last item** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when the arrow keys do not leave the list at its ends.
3. `cbx-819` **scrolls the first item into view when wrapping past the last item** (browser; not applicable)
   Not applicable: the suite runs this only for a list that wraps; Base UI's combobox leaves the list at the ends.
4. `cbx-820` **keeps a single item reachable** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when the arrow keys do not leave the list at its ends.
5. `cbx-821` **opens and handles keys without losing focus when the list is empty** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when the input loses focus on a handled key.
6. `cbx-822` **does not activate anything when every item is disabled** (browser; covered)
   `brn-combobox-list-conformance-keys.spec.ts`. Fails when a press on a disabled item picks it and the arrow keys do not leave the list.

### dismissal

1. `cbx-823` **closes on Escape without committing, and keeps focus on the trigger** (browser; covered)
   `brn-combobox-list-conformance-dismiss.spec.ts`. Fails when the Escape listener of the overlay tree never matches the key.
2. `cbx-824` **closes on Tab without committing, and moves focus past the trigger** (browser; covered)
   `brn-combobox-list-conformance-dismiss.spec.ts`. Fails when the popup does not close when focus leaves it.
3. `cbx-825` **closes on Shift+Tab without committing, and moves focus to the element before the popup** (browser; covered)
   `brn-combobox-list-conformance-dismiss.spec.ts`. Fails when the popup does not close when focus leaves it.
4. `cbx-826` **closes on an outside press without committing** (browser; covered)
   `brn-combobox-list-conformance-dismiss.spec.ts`. Fails when the overlay tree finds no overlay outside of a press.
5. `cbx-827` **closes on a real outside click that reaches the page underneath** (browser; covered)
   `brn-combobox-list-conformance-dismiss.spec.ts`. Fails when the popup is modal.
6. `cbx-828` **closes when the trigger is clicked again** (browser; not applicable)
   Not applicable: the combobox calls the suite with `triggerClickCloses: false`: a press on the input keeps the list open.
7. `cbx-829` **closes only itself on Escape inside a dialog** (browser; covered)
   `brn-combobox-list-conformance-dismiss.spec.ts`. Fails when the overlay tree sends the Escape to every open overlay.

## Shared suites: hiddenInputTypeTests and hiddenInputSizeTests

Called from ComboboxRoot.test.tsx.

1. `cbx-830` **is hidden when the control takes no part in a form** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "is hidden when the control takes no part in a form [cbx-830]".
2. `cbx-831` **is a text input when $name is set** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-form.spec.ts`: "is a text input when $label is set [cbx-831]".
3. `cbx-832` **is a text input inside Field.Root** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-hidden-input-shape.spec.ts`: "is a text input inside Field.Root [cbx-832]".
   Proof: fails when the shared `BrnFormControlInput` ignores the form control's `inField`; failed first, before combobox used the shared part.
4. `cbx-833` **stays focusable through inputRef** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-hidden-input-focusable.spec.ts`: "stays focusable through inputRef [cbx-833]".
   Angular has no `inputRef` (Base UI AriaCombobox.tsx:1695-1701, 1613-1621); the opt-in root input `hiddenInputFocusable` (owner's decision) takes its place, and the test focuses the hidden input itself.
   Proof: fails when the root's inputs drop the `focusable` binding; failed first, before the option existed.
5. `cbx-834` **grows from zero size to an on-screen 1px box when reported invalid** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-hidden-input-shape.spec.ts`: "grows from zero size to an on-screen 1px box when reported invalid [cbx-834]".
   Proof: fails when the root's input drops `hiddenValue` (no pinned 0x0 style, no 1px grow from the member model's `shape`); failed first. Mechanism differs from Base UI (a model `shape` changed by `invalid-reported` instead of a style write), behaviour identical.

## Shared suite: positionerConformanceTests

Called from ComboboxPositioner.test.tsx with `stableState: false` and no Viewport.

### prop: $prop

1. `cbx-835` **offsets the positioner when a number is specified** (browser; covered)
   `brn-combobox-positioner-conformance.spec.ts`. Fails when the root does not take `sideOffset` and `alignOffset`.
2. `cbx-836` **offsets the positioner when a function is specified** (browser; missing feature)
   The CDK overlay takes fixed offsets only: no function, collision padding or collision avoidance option.
3. `cbx-837` **reads $description inside the function** (browser; missing feature)
   The CDK overlay takes fixed offsets only: no function, collision padding or collision avoidance option.

4. `cbx-838` **rests exactly at collisionPadding from the colliding edge** (browser; missing feature)
   The CDK overlay takes fixed offsets only: no function, collision padding or collision avoidance option.
5. `cbx-839` **places the popup on the default side when it fits** (browser; covered)
   `brn-combobox-positioner-conformance.spec.ts`. Fails when `data-side` is `top`.
6. `cbx-863` **marks the anchor hidden while a scrolling ancestor clips it** (browser; covered)
   `brn-combobox-positioner-conformance.spec.ts`. Fails when the engine reads the anchor as never hidden.

### prop: collisionAvoidance

1. `cbx-840` **uses the dropdown default when the prop is not set** (browser; missing feature)
   The CDK overlay takes fixed offsets only: no function, collision padding or collision avoidance option.
2. `cbx-841` **uses the prop over the default** (browser; missing feature)
   The CDK overlay takes fixed offsets only: no function, collision padding or collision avoidance option.

3. `cbx-842` **passes the same state object while nothing it holds changes** (browser; not applicable)
   Not applicable: the combobox calls the suite with `stableState: false`, which skips it.
4. `cbx-843` **uses transform positioning without Viewport** (browser; not applicable)
   Not applicable: positioning is the CDK overlay's, which writes its own styles.
5. `cbx-844` **uses top/left positioning with Viewport** (browser; not applicable)
   Not applicable: the suite runs this only with a Viewport part; the combobox has none.
6. `cbx-845` **updates positioning when Viewport mounts and unmounts** (browser; not applicable)
   Not applicable: the suite runs this only with a Viewport part; the combobox has none.

# ng-primitives combobox tests

ng-primitives' combobox can work without an input, can hold a list part beside other content in its dropdown, and supports virtual scrolling; ours has none of these.

## Shared suite: popupDismissConformanceTests

Called from ComboboxRoot.test.tsx with `outsidePressEvent: { mouse: 'sloppy', touch: 'intentional' }` and `ignoresElementsAddedWhileOpen`; cbx-880 to cbx-890 are listed although upstream runs them only when `mouse` is not `sloppy` (popupDismissConformanceTests.tsx:602-613), so never for the combobox; they stay open until the owner decides.

### Escape key

1. `cbx-864` **prevents the default action of the Escape key that closes it** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the Escape listener of the overlay tree never matches the key.
2. `cbx-865` **passes the Escape keydown to onOpenChange** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the overlay tree passes on another event than the one it heard.
3. `cbx-866` **keeps the default action of an Escape key whose close is canceled** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the overlay tree prevents the default of every Escape, also of a canceled close.
4. `cbx-867` **closes only the later of two instances opened in $order on Escape, and the earlier on the next** (browser; covered)
   `brn-combobox-dismiss-conformance-layers.spec.ts`. Fails when the overlay tree sends the Escape to every open overlay.

### IME composition

1. `cbx-748` **dismisses after a composition is dropped without compositionend** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the Escape listener of the overlay tree never matches the key.
   Moved in v1.10.0 from popupConformanceTests › IME dismissal to this suite.
2. `cbx-868` **dismisses on an Escape after the composition ends** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the Escape listener ignores `isComposing` and key code 229.
3. `cbx-749` **preserves the popup for an IME Escape identified by $name** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the Escape listener ignores `isComposing` and key code 229.
   Moved in v1.10.0 from popupConformanceTests › IME dismissal to this suite.
4. `cbx-869` **$name** (browser; gap)
   Two cases: "preserves a reopened popup when the composition ends right before the Escape" and "dismisses a reopened popup when the composition ended while it was closed" (`popupDismissConformanceTests.tsx:235-267`). Open: the second case passes (`brn-combobox-dismiss-presses.spec.ts`: "dismisses a reopened popup when the composition ended while it was closed"). The first does not: the engine does not keep a composition pending for the moment after its end. Engine question, the same as select's (`select-traces.md`, the same trace).

### outside press

1. `cbx-870` **closes on an outside click** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the overlay tree finds no overlay outside of a press.
2. `cbx-871` **stays open on a click inside the popup** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the tree reads every press as outside, forgets presses that began inside, and `ignoresAdded` is off. Without all three it stays green, because each guard keeps the popup open.
3. `cbx-872` **closes on an outside press that a listener on its target stops** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the press listeners of the document run in the bubble phase.
4. `cbx-873` **$name on a press on $on of a scrolling outside element** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. The staying cases fail when no press is read as one on a scrollbar, the closing cases when the overlay tree finds no overlay outside of a press.
5. `cbx-874` **closes on a press on $name when rendered in a shadow root** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-dismiss-presses.spec.ts`: "closes on a press on %s when rendered in a shadow root [cbx-874]".
   The portal renders into the shadow root with `brnComboboxPortalContainer`, as select's `sel-593`.
6. `cbx-875` **registers its document touch listeners as passive** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the touch listeners are registered as not passive.
7. `cbx-876` **does not cancel the default action of an outside touchmove** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the `touchmove` listener is not passive and prevents the default.
8. `cbx-877` **stays open on a click on an element added to the page while open** (browser; covered)
   `brn-combobox-dismiss-conformance.spec.ts`. Fails when the store does not set `ignoresAdded`. Only a new child of `<body>` counts, and a press that moves focus to it still closes with `focus-out`; the two tests after it hold both limits, which Base UI 1.10.0 has too (run in Chromium).
9. `cbx-878` **$name on a press inside the $pressed of two instances opened in $order** (browser; covered)
   `brn-combobox-dismiss-conformance-layers.spec.ts`. Fails when the tree reads every press as outside and `ignoresAdded` is off.
10. `cbx-879` **closes on the outside $pointerType press, before its click** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-dismiss-presses.spec.ts`: "closes on the outside %s press, before its click [cbx-879]".
    Base UI's combobox closes on the outside mouse press (`outsidePressEvent: { mouse: 'sloppy', touch: 'intentional' }`, `root/AriaCombobox.tsx:1402-1410`). The store now passes that policy, `brnSloppyMouseOutsidePress`, where it passed the popover's drag policy (`mouse: 'intentional'`).
    Proof: failed before that change (no close on the press).
11. `cbx-880` **closes on the click of an outside $pointerType press, not on the press** (browser; gap)
12. `cbx-881` **stays open when a press starts inside and is released outside** (browser; gap)
13. `cbx-882` **stays open when a press starts outside and is released inside** (browser; gap)
14. `cbx-883` **ignores only the first outside click after a press is dragged out** (browser; gap)
15. `cbx-884` **closes on an outside click after a right-click inside the popup** (browser; gap)
16. `cbx-885` **stays open on the rest of the press that opened it** (browser; gap)
17. `cbx-886` **closes on $name outside click without a press** (browser; gap)
18. `cbx-887` **closes on an outside click whose press had only a pointerdown** (browser; gap)
19. `cbx-888` **ignores only an outside click right after the press is $name outside** (browser; gap)
20. `cbx-889` **closes on the next outside click when no click follows the release** (browser; gap)
21. `cbx-890` **stays open on an outside click after $name while open** (browser; gap)
22. `cbx-891` **closes on the click after an outside tap, not on its touch or compatibility mouse events** (browser; covered)
    `brn-combobox-dismiss-conformance.spec.ts`. Fails when the policy for touch is `sloppy`.
23. `cbx-892` **stays open when an outside touch $name, then dismisses on a fresh tap** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-dismiss-presses.spec.ts`: "stays open when an outside touch $name, then dismisses on a fresh tap [cbx-892]".
    `touch: 'intentional'`, as `cbx-879`.
    Proof: the `scrolls` case failed with the drag policy, which closes once a touch moves.

## Shared suite: popupFocusConformanceTests

Called from ComboboxPopup.test.tsx (input inside the popup) with `initialFocus: false`, `alwaysMounted` and `focusTrap: false`; only the tests those options run are listed.

### input inside the popup

1. `cbx-893` **moves focus into the popup right away when a screen reader press opens it** (browser; gap)

### input inside the popup › prop: finalFocus

1. `cbx-894` **uses the latest finalFocus target without moving focus while open** (browser; missing feature)
   No `finalFocus` input on the combobox: popover-next has one, the root does not forward it.
2. `cbx-895` **clears the keyboard close type before a programmatic close in the next keepMounted session** (browser; missing feature)
   No `finalFocus` input on the combobox: popover-next has one, the root does not forward it.
3. `cbx-896` **focuses the trigger by default** (browser; covered)
   `brn-combobox-focus-conformance.spec.ts`. Fails when the final focus is `none`.
4. `cbx-897` **focuses the element of a ref** (browser; missing feature)
   No `finalFocus` input on the combobox: popover-next has one, the root does not forward it.
5. `cbx-898` **focuses the right element when a function returns $name** (browser; missing feature)
   No `finalFocus` input on the combobox: popover-next has one, the root does not forward it.
6. `cbx-899` **focuses the first tabbable element inside a target that is not focusable** (browser; missing feature)
   No `finalFocus` input on the combobox: popover-next has one, the root does not forward it.
7. `cbx-900` **does not move focus when a function returns $name** (browser; missing feature)
   No `finalFocus` input on the combobox: popover-next has one, the root does not forward it.
8. `cbx-901` **calls a function while the refs inside the popup are still set** (browser; missing feature)
   No `finalFocus` input on the combobox: popover-next has one, the root does not forward it.
9. `cbx-902` **$name the focus ring of the trigger it returns to after a $closeWith close** (browser; covered)
   `brn-combobox-focus-conformance.spec.ts`. Fails when the engine asks for no focus ring after a keyboard close.
10. `cbx-903` **does not scroll the page to the trigger it returns focus to** (browser; covered)
    `brn-combobox-focus-conformance.spec.ts`. Fails when the engine focuses the trigger without `preventScroll`.
11. `cbx-904` **does not move focus when `false`** (browser; missing feature)
    No `finalFocus` input on the combobox: popover-next has one, the root does not forward it.
12. `cbx-905` **passes the close type of a click without a pointer type and $name** (browser; missing feature)
    No `finalFocus` input on the combobox: popover-next has one, the root does not forward it.
13. `cbx-906` **passes the close type to a function** (browser; missing feature)
    No `finalFocus` input on the combobox: popover-next has one, the root does not forward it.

### input inside the popup › Tab order

1. `cbx-907` **keeps the content outside the popup exposed to assistive technology while open** (browser; covered)
   `brn-combobox-focus-conformance.spec.ts`. Fails when the engine makes the outside inert for every popup.
2. `cbx-908` **keeps the popup content exposed to assistive technology while open** (browser; covered)
   `brn-combobox-focus-conformance.spec.ts`. Fails when the popup has `aria-hidden="true"`.
3. `cbx-909` **moves focus from the trigger into the popup on Tab** (browser; covered)
   `brn-combobox-focus-conformance.spec.ts`. Fails when the trigger leaves Tab to the browser, as it did before this test.
4. `cbx-910` **moves focus from the start of the popup back to the trigger on Shift+Tab** (browser; covered)
   `brn-combobox-focus-conformance.spec.ts`. Fails when the popup leaves Tab to the browser.
5. `cbx-911` **closes and moves focus from the end of the popup to the element after the trigger on Tab** (browser; covered)
   `brn-combobox-focus-conformance.spec.ts`. Fails when the popup leaves Tab to the browser.

## Shared suite: portalConformanceTests

Called from ComboboxPortal.test.tsx without `exhaustive`; only the tests that run are listed.

### prop: container

1. `cbx-912` **renders the popup inside an element** (browser; covered)
   `brn-combobox-portal-conformance.spec.ts`. Fails when the portal mounts in `<body>`.
2. `cbx-913` **renders the popup inside the element of a ref** (browser; covered)
   `brn-combobox-portal-conformance.spec.ts`. Fails when the portal mounts in `<body>`.
3. `cbx-914` **renders the popup inside a container that is set after the first render** (browser; covered)
   `brn-combobox-portal-conformance.spec.ts`. Fails when the portal mounts in `<body>`.
4. `cbx-915` **moves the popup when the container changes** (browser; covered)
   `brn-combobox-portal-conformance.spec.ts`. Fails when the portal ignores a changed container.
5. `cbx-916` **mounts only inside the ref of $name attached in the same commit (strict: $strict)** (react-only: React refs attached in one commit)

### event propagation

1. `cbx-917` **dispatches a nested popup click once per ancestor (stopPropagation: $stopPropagation)** (browser; gap)
2. `cbx-918` **dispatches a bubbling event from the popup to React ancestors once** (react-only: React synthetic event bubbling through a portal)
3. `cbx-919` **dispatches a bubbling event from the popup to the portal element once** (browser; gap)

## combobox-list.test.ts

1. `ngcbx-1` **should make the list the listbox and leave the dropdown without a role** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
2. `ngcbx-2` **should put aria-multiselectable on the list rather than the dropdown** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
3. `ngcbx-3` **should keep the other dropdown content outside the listbox** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
4. `ngcbx-4` **should point the input and the button aria-controls at the list** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
5. `ngcbx-5` **should navigate and select options inside the list with the keyboard** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
6. `ngcbx-6` **should leave the dropdown as the listbox when there is no list** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
7. `ngcbx-7` **should make the dropdown the listbox again when the list is removed** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
8. `ngcbx-8` **should keep the list registered when an earlier list is removed** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
9. `ngcbx-9` **should fall back to the remaining list when the list created last is removed** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
10. `ngcbx-10` **should keep the dropdown without a role while the mounted list is empty** (browser; missing feature)
    No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.

### a mouse press in a dropdown with a list

1. `ngcbx-11` **should keep focus on the input and the keys working after a press on a group label inside the list** (browser; gap)
   Reading: nothing hands keys or focus to other controls in the content; the input keeps the keys.
2. `ngcbx-12` **should keep focus on the input and the keys working after a press on text beside the list** (browser; gap)
   Reading: nothing hands keys or focus to other controls in the content; the input keeps the keys.
3. `ngcbx-13` **should keep focus on the input after a press on text inside an element with a tabindex of -1** (browser; gap)
   Reading: nothing hands keys or focus to other controls in the content; the input keeps the keys.
4. `ngcbx-14` **should keep focus on the input after a press on a control whose role is the first token of its role attribute: %s** (browser; gap)
   Reading: nothing hands keys or focus to other controls in the content; the input keeps the keys.
5. `ngcbx-15` **should keep focus on the input and the keys working after a press on a control with a tabindex of -1 inside a focusable region: %s** (browser; gap)
   Reading: nothing hands keys or focus to other controls in the content; the input keeps the keys.
6. `ngcbx-16` **should click a button beside the list and keep focus on the input** (browser; gap)
   Reading: nothing hands keys or focus to other controls in the content; the input keeps the keys.
7. `ngcbx-17` **should let a pressed text field in the dropdown take focus and stay open** (browser; gap)
   Reading: nothing hands keys or focus to other controls in the content; the input keeps the keys.

### a mouse press in a dropdown without a list

1. `ngcbx-18` **should keep focus on the input when a button in the dropdown is pressed** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.

### content beside the list, in a dropdown rendered inside the combobox

1. `ngcbx-19` **should leave Enter to a button in the dropdown** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
2. `ngcbx-20` **should not move the active option on an arrow key pressed on a button in the dropdown** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
3. `ngcbx-21` **should close the dropdown on Escape pressed on a button in the dropdown** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
4. `ngcbx-22` **should move focus from the input to a button in the dropdown on Tab and stay open** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
5. `ngcbx-23` **should skip a list that scrolls on Tab from the input** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
6. `ngcbx-24` **should keep focus on the input and the keys working after a press on the list beside its options** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
7. `ngcbx-25` **should leave Enter to a button in the dropdown when the combobox sits inside an option of another widget** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.
8. `ngcbx-26` **should leave the keys of an option of another widget in the dropdown alone** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.

### controls in a dropdown rendered inside a combobox without an input

1. `ngcbx-27` **should navigate and select options inside the list from a text field** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should navigate and select options inside the list from a text field [ngcbx-27]".
   Ours: the text field in the popup is the `brnComboboxInput`; the trigger stands for the combobox.
   Proof: fails when Enter no longer picks the highlighted item.
2. `ngcbx-28` **should move the active option back on ArrowUp from a text field** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should move the active option back on ArrowUp from a text field [ngcbx-28]".
   Ours: the text field in the popup is the `brnComboboxInput`; the trigger stands for the combobox.
   Proof: fails when ArrowUp no longer moves the highlight in the open list.
3. `ngcbx-29` **should close the dropdown on Escape from a text field** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should close the dropdown on Escape from a text field [ngcbx-29]".
   Ours: the text field in the popup is the `brnComboboxInput`; the trigger stands for the combobox.
   Proof: fails when the overlay tree no longer reads the Escape key.
4. `ngcbx-30` **should leave %s to a text field** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should leave %s to a text field [ngcbx-30]".
   Ours: the text field in the popup is the `brnComboboxInput`; the trigger stands for the combobox.
   Proof: all seven cases fail when the key step no longer returns early for a modifier or a composition (Base UI `input/ComboboxInput.tsx:298` and `:383`).
5. `ngcbx-31` **should select the active option on Enter from a text field that prevents it** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should select the active option on Enter from a text field that prevents it [ngcbx-31]".
   Ours: the text field in the popup is the `brnComboboxInput`; the trigger stands for the combobox.
   Proof: fails when Enter no longer picks the highlighted item. A mutation that only ignores a prevented keydown was not run alone.
6. `ngcbx-32` **should move the active option on ArrowDown from a text field with the role "%s"** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should move the active option on ArrowDown from a text field with the role "%s" [ngcbx-32]".
   Differs from ng-primitives, Base UI wins: a plain field with a text role in the popup keeps its keys. Only the Input handles the arrow keys (Base UI `input/ComboboxInput.tsx:297`, `root/AriaCombobox.tsx:1481`); ng-primitives hands a list key of any single-line text field to the list (`utils.ts`, `leavesKeyToList`). The test asserts that the highlight does not move and Enter picks nothing.
   Proof: fails when the popup handles ArrowDown and Enter from other fields.
7. `ngcbx-33` **should step a spin button on ArrowDown and not move the active option** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should step a spin button on ArrowDown and not move the active option [ngcbx-33]".
   Ours: a native number field. Proof: fails when the popup handles ArrowDown and Enter from other fields.
8. `ngcbx-34` **should leave Enter to a spin button and not select the active option** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should leave Enter to a spin button and not select the active option [ngcbx-34]".
   Ours: a native number field. Proof: fails when the popup handles ArrowDown and Enter from other fields.
9. `ngcbx-35` **should type a space into a text field and stay open** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should type a space into a text field and stay open [ngcbx-35]".
   Ours: the text field in the popup is the `brnComboboxInput`; the trigger stands for the combobox.
   Proof: fails when Space in a non-empty input is no longer left to the input.
10. `ngcbx-36` **should leave Home and End to the caret of a text field** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should leave Home and End to the caret of a text field [ngcbx-36]".
    Ours: the text field in the popup is the `brnComboboxInput`; the trigger stands for the combobox.
    Proof: fails when Home and End jump in the list without `jumpKeys`.
    The upstream check that the first option stays active is not ported: a typed query drops the highlight without `autoHighlight` (see ngcbx-113).
11. `ngcbx-37` **should leave the keys of %s alone (%s, %s)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should leave the keys of %s alone (%s, %s) [ngcbx-37]".
    Proof: the ArrowDown and Enter cases fail when the popup handles ArrowDown and Enter from other fields.
12. `ngcbx-38` **should leave the keys of a field inside a web component alone** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should leave the keys of a field inside a web component alone [ngcbx-38]".
    Ours: a shadow root on a plain element. Proof: fails when the popup handles ArrowDown and Enter from other fields.
13. `ngcbx-39` **should let a pressed field inside a web component take focus** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should let a pressed field inside a web component take focus [ngcbx-39]".
    Proof: failed before `brnComboboxPressTakesFocus` (the popup prevented every mousedown outside `input` and `textarea`).
14. `ngcbx-40` **should let a pressed select take focus** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should let a pressed select take focus [ngcbx-40]".
    Proof: failed before `brnComboboxPressTakesFocus` (the popup prevented every mousedown outside `input` and `textarea`).
15. `ngcbx-41` **should let editable content take focus when a child of it is pressed** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should let editable content take focus when a child of it is pressed [ngcbx-41]".
    Proof: failed before `brnComboboxPressTakesFocus` (the popup prevented every mousedown outside `input` and `textarea`).
16. `ngcbx-42` **should let a custom widget take focus when a child of it is pressed** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should let a custom widget take focus when a child of it is pressed [ngcbx-42]".
    Proof: failed before `brnComboboxPressTakesFocus` (the popup prevented every mousedown outside `input` and `textarea`).
17. `ngcbx-43` **should let a pressed link take focus** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should let a pressed link take focus [ngcbx-43]".
    Proof: failed before `brnComboboxPressTakesFocus` (the popup prevented every mousedown outside `input` and `textarea`).
18. `ngcbx-44` **should let a pressed video with controls take focus** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should let a pressed video with controls take focus [ngcbx-44]".
    Proof: failed before `brnComboboxPressTakesFocus` (the popup prevented every mousedown outside `input` and `textarea`).
19. `ngcbx-45` **should move a range slider on a press** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-popup-controls.spec.ts`: "should move a range slider on a press [ngcbx-45]".
    Proof: fails when a press on an `input` no longer takes focus.

### a dropdown rendered inside the combobox without a list

1. `ngcbx-46` **should navigate and select options from a field in the dropdown** (browser; missing feature)
   No separate list part in a dropdown with other content: `brnComboboxList` is always the listbox.

## combobox-component.test.ts

1. `ngcbx-47` **renders the input with role combobox** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-component.spec.ts`: "renders the input with role combobox [ngcbx-47]".
2. `ngcbx-48` **opens the dropdown when the toggle button is clicked** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-component.spec.ts`: "opens the dropdown when the toggle button is clicked [ngcbx-48]".
3. `ngcbx-49` **selects an option on click and closes the dropdown** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-component.spec.ts`: "selects an option on click and closes the dropdown [ngcbx-49]".
4. `ngcbx-50` **filters the visible options as the user types** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-component.spec.ts`: "filters the visible options as the user types [ngcbx-50]".
5. `ngcbx-51` **shows the empty message when no options match the filter** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-component.spec.ts`: "shows the empty message when no options match the filter [ngcbx-51]".
6. `ngcbx-52` **supports keyboard selection with arrow keys and Enter** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-component.spec.ts`: "supports keyboard selection with arrow keys and Enter [ngcbx-52]".
7. `ngcbx-53` **does not open the dropdown when disabled** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-component.spec.ts`: "does not open the dropdown when disabled [ngcbx-53]".
8. `ngcbx-54` **renders the placeholder on the input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-component.spec.ts`: "renders the placeholder on the input [ngcbx-54]".

## combobox-composition.test.ts

1. `ngcbx-55` **forwards aliased inputs and outputs for selection and open state** (browser; not applicable)
   Not applicable: ng-primitives' reusable component re-exports its inputs under other names; spartan's helm parts pass inputs through `hostDirectives`.
2. `ngcbx-56` **marks an option selected when the value is an equal but distinct object** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-composition.spec.ts`: "marks an option selected when the value is an equal but distinct object [ngcbx-56]".
   The comparator is `isItemEqualToValue` (Base UI's name). `data-active` is `data-highlighted` here; Base UI highlights the selected item on open (`cbx-319`).
3. `ngcbx-57` **deselects by comparator in multiple mode** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-composition.spec.ts`: "deselects by comparator in multiple mode [ngcbx-57]".
4. `ngcbx-58` **does not select or emit activated when a disabled option is clicked** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-composition.spec.ts`: "does not select or emit activated when a disabled option is clicked [ngcbx-58]".
5. `ngcbx-59` **skips disabled options during keyboard navigation** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-composition.spec.ts`: "stops on a disabled option during keyboard navigation, unlike ng-primitives [ngcbx-59]".
   Recorded difference, Base UI wins: Base UI highlights disabled items with the arrow keys (`disabledIndices: EMPTY_ARRAY`, `root/AriaCombobox.tsx:1439`; `focusableWhenDisabled: true`, `item/ComboboxItem.tsx:137`; `test/popupListConformanceTests.tsx:684-699`, `cbx-809`), and only a press on one selects nothing. The test checks that the second ArrowDown stops on the disabled `Two` and the third reaches `Three`.
6. `ngcbx-60` **opens, closes and toggles the dropdown, emitting openChange each time** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-state-api.spec.ts`: "opens, closes and toggles the dropdown through [open], emitting nothing, unlike ng-primitives [ngcbx-60]".
   Recorded difference, Base UI wins: Base UI has no imperative `openDropdown` / `closeDropdown` / `toggleDropdown`; the app opens it with the controlled `open` prop, and `onOpenChange` reports only the combobox's own requests (`root/AriaCombobox.tsx:799-815`; `test/popupConformanceTests.tsx:67-95`). The test drives `[open]` and checks that `openChange` stays silent.
7. `ngcbx-61` **exposes the active option through activeDescendantManager index, id and reset** (browser; missing feature)
   No public active-descendant manager on the combobox state.
8. `ngcbx-62` **selects the programmatically activated option on Enter** (browser; gap)
9. `ngcbx-63` **ignores pointerenter shortly after a keyboard-origin activation** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-state-api.spec.ts`: "ignores pointerenter shortly after a keyboard-origin activation [ngcbx-63]".
   The keyboard highlights `Three` (ArrowUp), where ng-primitives calls `activateByIndex(2, { origin: 'keyboard' })`. Base UI highlights on `mousemove`, not `pointerenter` (`utils/popups/interactions/useListNavigation.ts:682-690`), and so do we (`pointermove`), so a `pointerenter` alone moves nothing.
10. `ngcbx-64` **activates on pointerenter and clears the active option on pointerleave** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-composition.spec.ts`: "activates on pointerenter and clears the active option on pointerleave [ngcbx-64]".
    Base UI clears the highlight on pointer leave unless `keepHighlight` (`resetOnPointerLeave: !keepHighlight`, `root/AriaCombobox.tsx:1436`, default `false` at `:127`). Hovers with the pointer, where ng-primitives fires `pointerenter` and `pointerleave`.
11. `ngcbx-65` **exposes width, available height and transform origin as CSS variables** (browser; missing feature)
    Only `--brn-combobox-width` is set; no available height or transform origin variables.
12. `ngcbx-66` **places the dropdown above the combobox for a top placement** (browser; not applicable)
    Not applicable: the placement is the CDK overlay's.
13. `ngcbx-67` **keeps the root and the button out of the tab order when an input is present** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-composition-input.spec.ts`: "keeps the root and the button out of the tab order when an input is present [ngcbx-67]".
    The root has no `tabindex`; Base UI's trigger takes `tabIndex: -1` and `aria-haspopup="listbox"` when the input is outside the popup (`trigger/ComboboxTrigger.tsx:158`, `:161`).
14. `ngcbx-68` **focuses the input after the button toggles the dropdown** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-composition-input.spec.ts`: "focuses the input after the button toggles the dropdown [ngcbx-68]".
    Base UI's trigger points `aria-controls` at the list while open with the input outside the popup (`trigger/ComboboxTrigger.tsx:94-100`) and focuses the input (`:206`, `:255`).
    Proof: failed before the trigger set `aria-controls` with the input outside the popup (it was `null`).
15. `ngcbx-69` **selects the whole input text on programmatic focus but not on pointer focus** (browser; missing feature)
    Reading: nothing selects the input text on focus.
16. `ngcbx-70` **opens the dropdown on Backspace when the input has text** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-composition-input.spec.ts`: "opens the dropdown on Backspace when the input has text [ngcbx-70]".
    Base UI opens on an input change that leaves text (`input/ComboboxInput.tsx:229-235`); Backspace on `Apple` leaves `Appl`. The text comes from `defaultInputValue`.
17. `ngcbx-71` **supports arrow navigation and Enter selection on a readonly input** (browser; missing feature)
    No `readOnly` input.
18. `ngcbx-72` **stays open when focus moves from the input into the dropdown** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-composition-input.spec.ts`: "stays open when focus moves from the input into the dropdown [ngcbx-72]".
19. `ngcbx-73` **closes when focus leaves the input for an element outside the combobox** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-composition.spec.ts`: "closes when focus leaves the input for an element outside the combobox [ngcbx-73]".

## combobox-dropdown-press.test.ts

1. `ngcbx-74` **stays open and keeps focus on the input when non-focusable content is pressed** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-dropdown-press.spec.ts`: "stays open and keeps focus on the input when non-focusable content is pressed [ngcbx-74]".
   Proof: fails when the popup's mousedown no longer prevents the default focus move.
2. `ngcbx-75` **stays open when the press lands between two buttons** (browser; gap)
   Reading: nothing hands keys or focus to other controls in the content; the input keeps the keys.
3. `ngcbx-76` **runs a button and stays open, with focus still on the input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-dropdown-press.spec.ts`: "runs a button and stays open, with focus still on the input [ngcbx-76]".
   Proof: fails when the popup's mousedown no longer prevents the default focus move.
4. `ngcbx-77` **keeps focus on the input when an option is pressed** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-dropdown-press.spec.ts`: "keeps focus on the input when an option is pressed [ngcbx-77]".
   Proof: fails when the popup's and the item's mousedown no longer prevent the default focus move.
5. `ngcbx-78` **toggles a checkbox and stays open, with focus still on the input** (browser; gap)
   Differs from ng-primitives, Base UI wins: Base UI's popup leaves a press on a checkbox outside the list alone, so the checkbox takes focus (`popup/ComboboxPopup.tsx:83`, focus returns to the input only from the list or the popup itself); ours does the same. No test, as the trace asserts that focus stays on the input.
   Reading: nothing hands keys or focus to other controls in the content; the input keeps the keys.
6. `ngcbx-79` **lets a text field inside the dropdown take focus** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-dropdown-press.spec.ts`: "lets a text field inside the dropdown take focus [ngcbx-79]".
   Proof: fails when the popup's mousedown also prevents the focus move on a text field.
7. `ngcbx-80` **stays open when the dropdown is rendered inside the combobox** (browser; missing feature)
   No container input: the content always moves to the CDK overlay container.
8. `ngcbx-81` **leaves the keys of a text field to the field when rendered inside the combobox** (browser; missing feature)
   No container input: the content always moves to the CDK overlay container.
9. `ngcbx-82` **stays open and keeps focus on the combobox without an input** (browser; missing feature)
   No combobox without an input: in popup mode the input sits in the content and the button opens it.
10. `ngcbx-83` **still closes on an outside click** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-dropdown-press.spec.ts`: "still closes on an outside click [ngcbx-83]".
    Proof: fails when the store's popover behaviour closes neither on an outside press nor on focus out.

## combobox-forms.test.ts

1. `ngcbx-84` **reflects the initial [(ngModel)] value** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-forms.spec.ts`: "reflects the initial [(ngModel)] value [ngcbx-84]".
   Proof: fails when neither the registered input nor a value change writes the selected label into the input.
2. `ngcbx-85` **binds with [(ngModel)] two-way on selection** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-forms.spec.ts`: "binds with [(ngModel)] two-way on selection [ngcbx-85]".
   Proof: fails when neither the registered input nor a value change writes the selected label into the input.
3. `ngcbx-86` **reflects the initial form control value** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-forms.spec.ts`: "reflects the initial form control value [ngcbx-86]".
   Proof: fails when neither the registered input nor a value change writes the selected label into the input.
4. `ngcbx-87` **updates the form control on selection and the DOM on setValue** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-forms.spec.ts`: "updates the form control on selection and the DOM on setValue [ngcbx-87]".
   Proof: fails when neither the registered input nor a value change writes the selected label into the input.
5. `ngcbx-88` **reflects the disabled state from the form control** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-forms.spec.ts`: "reflects the disabled state from the form control [ngcbx-88]".
   Proof: fails when the root's `data-disabled` and the input's `[disabled]` bindings are removed.
6. `ngcbx-89` **marks the control as touched on blur** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-forms.spec.ts`: "marks the control as touched on blur [ngcbx-89]".
   Proof: fails when the form control's `(focusout)` listener is removed (a temporary mutation of form-control-next).
7. `ngcbx-90` **clears the value when the control is reset** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-forms.spec.ts`: "clears the value when the control is reset [ngcbx-90]".
   Proof: fails when neither the registered input nor a value change writes the selected label into the input.
8. `ngcbx-91` **clears the form control when the input is emptied then closed** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-forms.spec.ts`: "clears the form control when the input is emptied then closed [ngcbx-91]".
   Proof: fails when emptying the input no longer proposes a null value.
9. `ngcbx-92` **does not mark the control dirty when opened and closed without a change** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-forms.spec.ts`: "does not mark the control dirty when opened and closed without a change [ngcbx-92]".
   Proof: fails when the hidden popup writes an empty value.
10. `ngcbx-93` **does not loop writeValue back through onChange (regression)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-forms.spec.ts`: "does not loop writeValue back through onChange (regression) [ngcbx-93]".
    Proof: fails when an outside write is answered by a write of another value.

## combobox-primitive.test.ts

### roles & attributes

1. `ngcbx-94` **should initialize correctly** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should initialize correctly [ngcbx-94]".
2. `ngcbx-95` **should have appropriate ARIA attributes on the input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should have appropriate ARIA attributes on the input [ngcbx-95]".
3. `ngcbx-96` **should render the dropdown with role="listbox"** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should render the dropdown with role="listbox" [ngcbx-96]".
4. `ngcbx-97` **should set aria-multiselectable="false" on the dropdown in single selection mode** (browser; missing feature)
   Differs from ng-primitives, Base UI wins: the list sets `aria-multiselectable` only when multiple (Base UI `list/ComboboxList.tsx:71`); no test, as the trace asserts `false` in single mode.
5. `ngcbx-98` **should render options with role="option"** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should render options with role="option" [ngcbx-98]".
6. `ngcbx-99` **should set aria-selected on the selected option** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should set aria-selected on the selected option [ngcbx-99]".
   Differs from ng-primitives, Base UI wins: an unselected option says `aria-selected="false"` (Base UI `item/ComboboxItem.tsx:164`) where ng-primitives leaves the attribute off; the test asserts Base UI's value.

### open / close

1. `ngcbx-100` **should open the dropdown when button is clicked** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should open the dropdown when button is clicked [ngcbx-100]".
2. `ngcbx-101` **should emit open/close events** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should emit open/close events [ngcbx-101]".
3. `ngcbx-102` **should close dropdown when clicking outside** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-filter-nav.spec.ts`: "should close dropdown when clicking outside [ngcbx-102]".
   Checks that the items are no longer shown, where ng-primitives checks that they left the document: a mousedown on the trigger keeps the popup mounted after it closes, as in Base UI (`trigger/ComboboxTrigger.tsx:203` calls `forceMount`, which without an `items` prop sets a sticky `forceMounted`, `root/AriaCombobox.tsx:626-632`; the portal renders while it is set, `portal/ComboboxPortal.tsx:24-27`).
4. `ngcbx-103` **should close dropdown when pressing Escape key** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should close dropdown when pressing Escape key [ngcbx-103]".

### open / close › reopening while the dropdown is closing

1. `ngcbx-104` **should stay open when an openChange(false) handler reopens it** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-reopen.spec.ts`: "should stay open when an openChange(false) handler reopens it [ngcbx-104]".
   Recorded difference: Base UI has no imperative `openDropdown`, so the handler keeps the popup open the Base UI way, by not passing the close on to a controlled `[open]` (`test/popupConformanceTests.tsx:76-95`). The popup never starts to close, stays the same element, and the emits are `[true, false]`, where ng-primitives' reopen adds a third `true`.
2. `ngcbx-105` **should open without waiting a microtask once the exit animation has ended** (browser; gap)
   Not ported yet: it calls the imperative `openDropdown()` and checks that `openChange(true)` is emitted at once; Base UI has no imperative open (it takes the controlled `open` prop, `test/popupConformanceTests.tsx:67-95`), and a change of `[open]` emits nothing (`ngcbx-60`).
3. `ngcbx-106` **should reopen the dropdown when a character is typed during the exit animation** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-reopen.spec.ts`: "should reopen the dropdown when a character is typed during the exit animation [ngcbx-106]".
   The close animation is a 2s CSS animation on `[data-ending-style]` (ng-primitives holds `getAnimations()` on `data-exit`).
4. `ngcbx-107` **should reopen the dropdown when ArrowDown is pressed during the exit animation** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-reopen.spec.ts`: "should reopen the dropdown when ArrowDown is pressed during the exit animation [ngcbx-107]".
   The close animation is a 2s CSS animation on `[data-ending-style]`, as `ngcbx-106`.

### selection

1. `ngcbx-108` **should select an option when clicked** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should select an option when clicked [ngcbx-108]".
2. `ngcbx-109` **should apply active state to the currently selected option** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should apply active state to the currently selected option [ngcbx-109]".
   Differs in name, Base UI wins: the attribute is `data-highlighted` (Base UI item state `highlighted`), ng-primitives calls it `data-active`.

### filtering

1. `ngcbx-110` **should filter options based on input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should filter options based on input [ngcbx-110]".
2. `ngcbx-111` **should allow typing and filtering in the input** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should allow typing and filtering in the input [ngcbx-111]".
3. `ngcbx-112` **should display "No options found" when filter has no matches** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should display "No options found" when filter has no matches [ngcbx-112]".
4. `ngcbx-113` **should validate aria-activedescendant when the active option is filtered out while open** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-filter-nav.spec.ts`: "drops aria-activedescendant when the active option is filtered out while open, unlike ng-primitives [ngcbx-113]".
   Recorded difference, Base UI wins: without `autoHighlight`, typing while open clears the highlight so that `aria-activedescendant` goes back to the input (`input/ComboboxInput.tsx:290-295`), where ng-primitives moves it to the first match. Both leave no stale id: the test checks that `aria-activedescendant` is gone and the old option is not shown.
5. `ngcbx-114` **should clear aria-activedescendant when filtering to no options while open** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should clear aria-activedescendant when filtering to no options while open [ngcbx-114]".
6. `ngcbx-115` **should not validate changed options while closed** (browser; gap)
   Not ported: it drives ng-primitives' internal `activeDescendantManager`, which has no counterpart.

### keyboard navigation

1. `ngcbx-116` **should support keyboard navigation** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should support keyboard navigation [ngcbx-116]".
2. `ngcbx-117` **should navigate options with keyboard up/down and select with Enter** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should navigate options with keyboard up/down and select with Enter [ngcbx-117]".
3. `ngcbx-118` **should wrap keyboard navigation when reaching end of options** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-filter-nav.spec.ts`: "escapes to the input past the last option before it wraps, unlike ng-primitives [ngcbx-118]".
   Recorded difference, Base UI wins: with `loopFocus` (default `true`, `root/AriaCombobox.tsx:129`) an arrow past the last item first escapes to the input (`allowEscape: loopFocus && !autoHighlightMode`, `:1432`; `root/ComboboxRoot.test.tsx:14529-14545`), so the fifth ArrowDown after opening clears the highlight and the sixth lands on the first item. ArrowUp from the first item escapes too, and the next reaches the last.
4. `ngcbx-119` **should allow caret navigation with Home and End keys when dropdown is closed** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive.spec.ts`: "should allow caret navigation with Home and End keys when dropdown is closed [ngcbx-119]".

### keyboard focus ring

1. `ngcbx-120` **should set data-focus-visible on the option the keyboard makes active** (browser; missing feature)
   No `data-focus-visible` on options.
2. `ngcbx-121` **should clear data-focus-visible when the pointer makes another option active** (browser; missing feature)
   No `data-focus-visible` on options.
3. `ngcbx-122` **should set data-focus-visible again on a keyboard move after the pointer** (browser; missing feature)
   No `data-focus-visible` on options.

### disabled

1. `ngcbx-123` **should respect disabled state** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive-multiple.spec.ts`: "should respect disabled state [ngcbx-123]".
   Proof: fails when the trigger no longer reads the disabled state of the root.

2. `ngcbx-124` **should set aria-multiselectable="true" on the dropdown** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive-multiple.spec.ts`: "should set aria-multiselectable="true" on the dropdown [ngcbx-124]".
   Proof: fails when the list no longer binds `aria-multiselectable`.
3. `ngcbx-125` **should allow multiple selections** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive-multiple.spec.ts`: "should allow multiple selections [ngcbx-125]".
   Proof: fails when a pick in multiple mode no longer adds the value.
4. `ngcbx-126` **should toggle selections when clicking on already selected options** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive-multiple.spec.ts`: "should toggle selections when clicking on already selected options [ngcbx-126]".
   Proof: fails when a pick in multiple mode no longer adds the value.
   The upstream `data-active` check on the first selected option is not ported; the test asserts `aria-selected` on each option.
5. `ngcbx-127` **should support keyboard navigation with multi-select** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive-multiple.spec.ts`: "should support keyboard navigation with multi-select [ngcbx-127]".
   Proof: fails when a pick in multiple mode no longer adds the value.
6. `ngcbx-128` **should close multi-select dropdown with Escape key** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive-multiple.spec.ts`: "should close multi-select dropdown with Escape key [ngcbx-128]".
   Proof: fails when the overlay tree no longer reads the Escape key.
7. `ngcbx-129` **should deselect an already selected option when pressing Enter key** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive-multiple.spec.ts`: "should deselect an already selected option when pressing Enter key [ngcbx-129]".
   Proof: fails when a pick in multiple mode no longer adds the value.
8. `ngcbx-130` **should render custom content inside option** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive-multiple.spec.ts`: "should render custom content inside option [ngcbx-130]".
   Proof: fails when an item ignores a click on its child.
9. `ngcbx-131` **should not throw when text in entered that does not match any options and committed with enter** (browser; covered)
   `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive-multiple.spec.ts`: "should not throw when text in entered that does not match any options and committed with enter [ngcbx-131]".
   Proof: fails when Enter without a highlight no longer asks to close (Base UI `input/ComboboxInput.tsx:400-407`).
   Ours also clears the unmatched text on that close; the Base UI line for that: not checked.
10. `ngcbx-132` **should not throw when a synthetic keydown omits key (browser autofill)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive-multiple.spec.ts`: "should not throw when a synthetic keydown omits key (browser autofill) [ngcbx-132]".
    Proof: fails when the key mapping reads a property of the key.
11. `ngcbx-133` **should render the dropdown in a portal outside the component** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-primitive-multiple.spec.ts`: "should render the dropdown in a portal outside the component [ngcbx-133]".
    Proof: fails when the portal mounts the popup inside the combobox root.
12. `ngcbx-134` **should display "Select All" option** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-select-all.spec.ts`: "should display "Select All" option [ngcbx-134]".
    Proof: fails when the select-all row no longer has the role `option`.
13. `ngcbx-135` **should select all options when "Select All" is clicked** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-select-all.spec.ts`: "should select all options when "Select All" is clicked [ngcbx-135]".
    Proof: fails when a press on the select-all row no longer adds the items in scope.
14. `ngcbx-136` **should deselect all options when "Select All" is clicked while all are selected** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-select-all.spec.ts`: "should deselect all options when "Select All" is clicked while all are selected [ngcbx-136]".
    ng-primitives sets `[]` (`combobox/combobox.ts:493`); our row clears only the items in scope. Here every value is in scope, so both give `[]`.
    Proof: fails when a press with every item in scope selected no longer clears them, and when the row never shows checked.
15. `ngcbx-137` **should show "Select All" as selected when all individual options are selected** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-select-all.spec.ts`: "should show "Select All" as selected when all individual options are selected [ngcbx-137]".
    Proof: fails when the row never shows checked.
16. `ngcbx-138` **should not show "Select All" as selected when only some options are selected** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-select-all.spec.ts`: "should not show "Select All" as selected when only some options are selected [ngcbx-138]".
    Proof: fails when the row shows checked as soon as one item in scope is selected.
17. `ngcbx-139` **should work with keyboard navigation** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-select-all.spec.ts`: "should work with keyboard navigation [ngcbx-139]".
    Proof: fails when a press on the select-all row no longer adds the items in scope.
18. `ngcbx-140` **should handle filtering correctly with "Select All"** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-select-all.spec.ts`: "should handle filtering correctly with "Select All" [ngcbx-140]".
    ng-primitives replaces the value with the visible options (`combobox/combobox.ts:440`); our row adds the items in scope and keeps the rest. The value starts empty, so both give `['Elderberry']`.
    Proof: fails when a press on the select-all row no longer adds the items in scope.
19. `ngcbx-141` **should not allow "Select All" in single selection mode** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-select-all.spec.ts`: "should not allow "Select All" in single selection mode [ngcbx-141]".
    Proof: fails when a press on the select-all row in single mode proposes a value.
20. `ngcbx-142` **should handle empty options list gracefully** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-select-all.spec.ts`: "should handle empty options list gracefully [ngcbx-142]".
    Proof: fails when an empty scope counts as checked.

### Virtual Scrolling Integration

1. `ngcbx-143` **should use allOptions for active descendant count instead of DOM options** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
2. `ngcbx-144` **should call custom scroll function when opening dropdown with selected item** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
3. `ngcbx-145` **should handle keyboard navigation with virtual indices** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
4. `ngcbx-146` **should select options by index when virtual scrolling is used** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
5. `ngcbx-147` **should support option selection with Enter key using virtual indices** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
6. `ngcbx-148` **should maintain virtual scroll position when filtering** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
7. `ngcbx-149` **should handle pointer events correctly with virtual indices** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
8. `ngcbx-150` **should find selected option from allOptions when opening dropdown** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).

### Virtual Scrolling with Multiple Selection

1. `ngcbx-151` **should support multiple selection with virtual scrolling** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
2. `ngcbx-152` **should toggle virtual options in multi-select mode** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
3. `ngcbx-153` **should show selected state for virtual options** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).

### Custom Scroll Function Integration

1. `ngcbx-154` **should call custom scroll function during keyboard navigation** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
2. `ngcbx-155` **should not call default scrollIntoView when custom scroll function is provided** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
3. `ngcbx-156` **should handle Home and End keys with virtual scrolling** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).

### Edge Cases and Error Handling

1. `ngcbx-157` **should handle empty allOptions gracefully** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
2. `ngcbx-158` **should fall back to DOM options when allOptions is not provided** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
3. `ngcbx-159` **should handle mismatched allOptions and rendered options** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
4. `ngcbx-160` **should handle selection state correctly with virtual options** (browser; missing feature)
   No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).

5. `ngcbx-161` **should have proper tabindex when no input is present** (browser; missing feature)
   No combobox without an input: in popup mode the input sits in the content and the button opens it.
6. `ngcbx-162` **should focus combobox element when focus() is called without input** (browser; missing feature)
   No combobox without an input: in popup mode the input sits in the content and the button opens it.
7. `ngcbx-163` **should handle keyboard navigation without input** (browser; missing feature)
   No combobox without an input: in popup mode the input sits in the content and the button opens it.
8. `ngcbx-164` **should open dropdown with arrow up and select last item** (browser; missing feature)
   No combobox without an input: in popup mode the input sits in the content and the button opens it.
9. `ngcbx-165` **should navigate to first item with Home key** (browser; missing feature)
   No combobox without an input: in popup mode the input sits in the content and the button opens it.
10. `ngcbx-166` **should navigate to last item with End key** (browser; missing feature)
    No combobox without an input: in popup mode the input sits in the content and the button opens it.
11. `ngcbx-167` **should close dropdown with Escape key** (browser; missing feature)
    No combobox without an input: in popup mode the input sits in the content and the button opens it.
12. `ngcbx-168` **should handle blur events correctly without input** (browser; missing feature)
    No combobox without an input: in popup mode the input sits in the content and the button opens it.
13. `ngcbx-169` **should not close dropdown when focus moves to button** (browser; missing feature)
    No combobox without an input: in popup mode the input sits in the content and the button opens it.
14. `ngcbx-170` **should have tabindex -1 when disabled** (browser; missing feature)
    No combobox without an input: in popup mode the input sits in the content and the button opens it.
15. `ngcbx-171` **should open the dropdown when pressing Space on focused combobox without input** (browser; missing feature)
    No combobox without an input: in popup mode the input sits in the content and the button opens it.
16. `ngcbx-172` **should emit activated when option with value is clicked** (browser; missing feature)
    No `activated` output.
17. `ngcbx-173` **should emit activated when option without value is clicked** (browser; missing feature)
    No `activated` output.
18. `ngcbx-174` **should emit activated when Enter is pressed on option with value** (browser; missing feature)
    No `activated` output.
19. `ngcbx-175` **should emit activated when Enter is pressed on option without value** (browser; missing feature)
    No `activated` output.
20. `ngcbx-176` **should emit activated for each click on the same option** (browser; missing feature)
    No `activated` output.
21. `ngcbx-177` **should emit when clicking outside** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-open-change.spec.ts`: "should emit when clicking outside [ngcbx-177]".
22. `ngcbx-178` **should emit when pressing Escape key** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-open-change.spec.ts`: "should emit when pressing Escape key [ngcbx-178]".
23. `ngcbx-179` **should emit on outside click after selecting an option in multi-select** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-open-change.spec.ts`: "should emit on outside click after selecting an option in multi-select [ngcbx-179]".
24. `ngcbx-180` **should emit on Escape key after selecting an option in multi-select** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-open-change.spec.ts`: "should emit on Escape key after selecting an option in multi-select [ngcbx-180]".
25. `ngcbx-181` **should emit openChange false when destroyed while open** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-open-change.spec.ts`: "emits nothing when destroyed while open, unlike ng-primitives [ngcbx-181]".
    Recorded difference: Base UI calls `onOpenChange` only from `handleOpenChange` (`root/AriaCombobox.tsx:799-815`), and its only effect (`:1273`) has no cleanup that emits, so an unmounted combobox reports no change. Popover records the same (`ngp-24`: emitting from a destroyed directive is Angular's NG0953 error), and select too (`ngsel-132`).
26. `ngcbx-182` **should not emit when destroyed when already closed** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-open-change.spec.ts`: "should not emit when destroyed when already closed [ngcbx-182]".
27. `ngcbx-183` **should not yank focus from the combobox input inside the dialog's dropdown** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-dialog.spec.ts`: "should not yank focus from the combobox input inside the dialog's dropdown [ngcbx-183]".
    The dialog is `brnDialog` from `dialog-next`, its popup placed with `position: fixed` as the dialog specs do, so that the dialog's own backdrop does not cover the trigger.
28. `ngcbx-184` **should let the user type into the combobox input inside the dialog** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-dialog.spec.ts`: "should let the user type into the combobox input inside the dialog [ngcbx-184]".
    Types with the keyboard, where ng-primitives sets the value with `fireEvent.input`, and also checks that the list filters to `Apple`.
29. `ngcbx-185` **should apply data-invalid to the combobox when the form control is invalid** (browser)
    1.x only, no test of the rewrite yet: brain input: "sets only data-invalid while the error state matcher does not report the error". The brain test drives the part against a stubbed combobox.
30. `ngcbx-186` **should apply data-invalid to the combobox without an input when the form control is invalid** (browser; missing feature)
    No combobox without an input: in popup mode the input sits in the content and the button opens it.
31. `ngcbx-187` **should apply data-valid to the combobox without an input when the form control is valid** (browser; missing feature)
    No combobox without an input: in popup mode the input sits in the content and the button opens it.
32. `ngcbx-188` **should render dropdown into updated container when [ngpComboboxDropdownContainer] changes between opens** (browser; missing feature)
    No container input: the content always moves to the CDK overlay container.
33. `ngcbx-189` **ArrowUp opens dropdown and activates last option (input)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-arrow-up.spec.ts`: "ArrowUp opens dropdown and activates last option (input) [ngcbx-189]".
    Base UI does the same (`root/ComboboxRoot.test.tsx:4061`, `cbx-371`). `data-active` is `data-highlighted` here.
34. `ngcbx-190` **ArrowUp opens dropdown and preserves selected option (input)** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-arrow-up.spec.ts`: "ArrowUp opens dropdown and preserves selected option (input) [ngcbx-190]".
    Base UI highlights the selected item on open (`cbx-319`).
35. `ngcbx-191` **ArrowUp scrolls last option into view** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-arrow-up.spec.ts`: "ArrowUp scrolls last option into view [ngcbx-191]".
    ng-primitives counts calls of its `ngpComboboxScrollToOption` function; we have no such input (Base UI has none) and spy on `scrollIntoView`, which the runner calls for the highlighted item (`brn-combobox-runner.ts`, `scroll-into-view`).
36. `ngcbx-192` **ArrowUp scrolls last option into view only once** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-arrow-up.spec.ts`: "ArrowUp scrolls last option into view only once [ngcbx-192]".
    Spies on `scrollIntoView`, as `ngcbx-191`.
    Proof: fails when the runner scrolls the item twice.
37. `ngcbx-193` **Preselected option scrolls into view only once** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-arrow-up.spec.ts`: "Preselected option scrolls into view only once [ngcbx-193]".
    Spies on `scrollIntoView`, as `ngcbx-191`.
    Proof: fails when the runner scrolls the item twice.
38. `ngcbx-194` **ArrowUp on empty dropdown does not scroll or activate** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-arrow-up.spec.ts`: "ArrowUp on empty dropdown does not scroll or activate [ngcbx-194]".
39. `ngcbx-195` **ArrowUp on all-disabled options does not scroll or activate** (browser; covered)
    `libs/brain/combobox-next/src/lib/brn-combobox-ng-arrow-up.spec.ts`: "ArrowUp on all-disabled options does not scroll or activate [ngcbx-195]".
40. `ngcbx-196` **Virtual scrolling with TanStack Virtualizer (@tanstack/angular-virtual)** (browser; missing feature)
    No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).
41. `ngcbx-197` **Virtual scrolling with 100,000 items activates the last option and scrolls correctly** (browser; missing feature)
    No virtualized lists: no `index` on items and no virtual scrolling (`allOptions`, a custom scroll function).

## combobox-signal-forms.test.ts

1. `ngcbx-198` **reflects the initial field value** (browser; gap)
2. `ngcbx-199` **updates the model on selection and the DOM on a model change** (browser; gap)
3. `ngcbx-200` **reflects the disabled state from the field** (browser; gap)
4. `ngcbx-201` **marks the field as touched on blur** (browser; gap)
   Ours marks the control touched when focus leaves the combobox and its content.
5. `ngcbx-202` **clears the value when the model is cleared** (browser; gap)
6. `ngcbx-203` **clears the model when the input is emptied then closed** (browser; gap)
7. `ngcbx-204` **reports validation errors from the field** (browser; gap)

# Our own Angular cases

## Angular forms and the input

1. `cbng-1` **writes a value from the form control to the input as its label** (browser; gap)
2. `cbng-2` **reports a selection to the form control** (browser; gap)
3. `cbng-3` **takes the disabled state from the form control** (browser; gap)
4. `cbng-4` **reflects the state of the form control in data attributes and aria-invalid on the input** (browser; covered)
   brain input: "sets aria-invalid once the error state matcher reports the error". brain input: "omits aria-invalid and data-invalid when the control is valid". brain input: "sets data-matches-spartan-invalid when spartanInvalid is true". brain input: "omits data-matches-spartan-invalid when spartanInvalid is false". brain input: "omits data-touched when the control is not touched". brain input: "omits data-dirty when the control is not dirty". brain input: "omits all form-state attributes when controlState is null". The brain test drives the part against a stubbed combobox.
5. `cbng-5` **reflects the state of the form control on the chip input** (browser; covered)
   brain chip input: "sets only data-invalid while the error state matcher does not report the error". brain chip input: "sets aria-invalid once the error state matcher reports the error". brain chip input: "omits aria-invalid and data-invalid when the control is valid". brain chip input: "sets data-matches-spartan-invalid when spartanInvalid is true". brain chip input: "sets data-touched and data-dirty when the control is touched/dirty". The brain test drives the part against a stubbed combobox.
6. `cbng-6` **announces aria-invalid once the error state matcher reports the error** (browser; covered)
   helm aria-invalid: "is not announced while the error state matcher does not report the error". helm aria-invalid: "is announced once the error state matcher reports the error". helm form: "sets aria-invalid on the input when form is invalid and touched".
7. `cbng-7` **lets the consumer set aria-invalid, and an explicit false wins over the error state matcher** (browser; covered)
   helm aria-invalid: "can be set by the consumer". helm aria-invalid: "keeps an explicit false from the consumer over the error state matcher".
8. `cbng-8` **suppresses the form-state attributes on an input inside the content** (browser; covered)
   brain input: "does not set data-matches-spartan-invalid even when spartanInvalid is true". brain input: "does not set data-touched even when the control is touched". brain input: "does not set data-dirty even when the control is dirty". The brain test drives the part against a stubbed combobox.
9. `cbng-9` **adds the description and error ids of its field to aria-describedby** (browser; covered)
   helm form: "renders description/error ids on the input".
10. `cbng-10` **shows the label of a falsy value such as 0 or false, and none for null or undefined** (browser; covered)
    brain input: "displays the label of a string value". brain input: "displays the label of a numeric value (including 0)". brain input: "displays the label of a boolean false value". brain input: "does not display a label for null value". brain input: "does not display a label for undefined value". The brain test drives the part against a stubbed combobox.
11. `cbng-11` **does not reopen the list on the Enter that selects an item and closes it** (browser; covered)
    brain input: "does not re-open the popover on the Enter that selects and closes an item". The brain test drives the part against a stubbed combobox.
12. `cbng-12` **leaves Escape to outer handlers when there is nothing to clear** (browser; covered)
    brain input: "leaves Escape to outer handlers when there is nothing to clear". The brain test drives the part against a stubbed combobox.
13. `cbng-13` **does not commit a disabled active option on Enter** (browser; covered)
    helm disabled: "does not commit a disabled active option on Enter".
14. `cbng-14` **does not toggle a disabled active option on Enter when multiple** (browser; covered)
    helm disabled: "does not toggle a disabled active option on Enter when multiple".
15. `cbng-15` **toggles the content from a button trigger and only opens it from the input** (browser; covered)
    brain popover trigger: "only opens the overlay on click when closeOnTriggerClick is false (input trigger)". brain popover trigger: "keeps the behavior in sync with the closeOnTriggerClick input". e2e: "clicking the input while open keeps it open (closeOnTriggerClick is false)".
16. `cbng-16` **does nothing on a press while disabled** (browser; gap)
17. `cbng-17` **renders on the server without touching the DOM** (server; gap)
    Reading: the item scrolls itself into view only in a browser (`isPlatformBrowser`).
18. `cbng-18` **opens the list on Enter while it is collapsed** (browser; covered)
    brain input: "opens a collapsed combobox on Enter". The brain test drives the part against a stubbed combobox.
19. `cbng-19` **closes on Tab without selecting, and keeps focus in an input inside the content** (browser; covered)
    brain input: "closes without selecting and prevents default on Tab in popup mode". The brain test drives the part against a stubbed combobox.
20. `cbng-20` **omits aria-controls and aria-activedescendant while collapsed** (browser; covered)
    brain chip input: "omits aria-controls while collapsed". brain chip input: "omits aria-activedescendant while collapsed". The brain test drives the part against a stubbed combobox.
21. `cbng-21` **names the active option with aria-activedescendant and follows the highlight** (browser; covered)
    brain chip input: "exposes the active option via aria-activedescendant while expanded". brain chip input: "updates aria-activedescendant as the highlight moves". helm multiple: "links the chip input to the listbox and exposes the active option". helm multiple: "updates aria-activedescendant as the highlight moves".

## 1.x

Every 1.x test of the combobox, once, under its spec file, with its title word for word. The combobox is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/combobox/src/lib/brn-combobox-chip-input.spec.ts

1. `old-cbx-1` **sets only data-invalid while the error state matcher does not report the error** (browser; breaking combobox-1x:data-invalid-shown)
2. `old-cbx-2` **sets aria-invalid once the error state matcher reports the error** (browser)
3. `old-cbx-3` **omits aria-invalid and data-invalid when the control is valid** (browser)
4. `old-cbx-4` **sets data-matches-spartan-invalid when spartanInvalid is true** (browser)
5. `old-cbx-5` **sets data-touched and data-dirty when the control is touched/dirty** (browser)
6. `old-cbx-6` **links the input to the listbox via aria-controls while expanded** (browser)
7. `old-cbx-7` **omits aria-controls while collapsed** (browser)
8. `old-cbx-8` **exposes the active option via aria-activedescendant while expanded** (browser)
9. `old-cbx-9` **updates aria-activedescendant as the highlight moves** (browser)
10. `old-cbx-10` **omits aria-activedescendant while collapsed** (browser)
11. `old-cbx-11` **selects the active item on Enter** (browser)
12. `old-cbx-12` **removes the last selected chip on Backspace when the search is empty** (browser)
13. `old-cbx-13` **clears the selection and prevents default on Escape when collapsed** (browser)
14. `old-cbx-14` **leaves Escape to outer handlers when there is nothing to clear** (browser)

### libs/brain/combobox/src/lib/brn-combobox-input.spec.ts

1. `old-cbx-15` **displays the label of a string value** (browser)
2. `old-cbx-16` **displays the label of a numeric value (including 0)** (browser)
3. `old-cbx-17` **displays the label of a boolean false value** (browser)
4. `old-cbx-18` **does not display a label for null value** (browser)
5. `old-cbx-19` **does not display a label for undefined value** (browser)
6. `old-cbx-20` **sets only data-invalid while the error state matcher does not report the error** (browser; breaking combobox-1x:data-invalid-shown)
7. `old-cbx-21` **sets aria-invalid once the error state matcher reports the error** (browser)
8. `old-cbx-22` **omits aria-invalid and data-invalid when the control is valid** (browser)
9. `old-cbx-23` **sets data-matches-spartan-invalid when spartanInvalid is true** (browser)
10. `old-cbx-24` **omits data-matches-spartan-invalid when spartanInvalid is false** (browser)
11. `old-cbx-25` **sets data-touched when the control is touched** (browser)
12. `old-cbx-26` **omits data-touched when the control is not touched** (browser)
13. `old-cbx-27` **sets data-dirty when the control is dirty** (browser)
14. `old-cbx-28` **omits data-dirty when the control is not dirty** (browser)
15. `old-cbx-29` **omits all form-state attributes when controlState is null** (browser)
16. `old-cbx-30` **does not set aria-invalid or data-invalid even when the control is invalid** (browser)
17. `old-cbx-31` **does not set data-matches-spartan-invalid even when spartanInvalid is true** (browser)
18. `old-cbx-32` **does not set data-touched even when the control is touched** (browser)
19. `old-cbx-33` **does not set data-dirty even when the control is dirty** (browser)
20. `old-cbx-34` **does not re-open the popover on the Enter that selects and closes an item** (browser)
21. `old-cbx-35` **opens a collapsed combobox on Enter** (browser; breaking combobox-1x:enter-does-not-open)
22. `old-cbx-36` **closes without selecting on Tab** (browser)
23. `old-cbx-37` **closes without selecting and prevents default on Tab in popup mode** (browser; breaking combobox-1x:tab-not-prevented)
24. `old-cbx-38` **clears the value and prevents default on Escape when collapsed** (browser)
25. `old-cbx-39` **leaves Escape to outer handlers when there is nothing to clear** (browser)

### libs/brain/combobox/src/lib/brn-combobox-popover-trigger.spec.ts

1. `old-cbx-40` **toggles the overlay on click when closeOnTriggerClick is true (button trigger)** (browser)
2. `old-cbx-41` **only opens the overlay on click when closeOnTriggerClick is false (input trigger)** (browser; breaking combobox-1x:close-on-trigger-click-removed)
3. `old-cbx-42` **does nothing on click when the combobox is disabled** (browser)
4. `old-cbx-43` **keeps the behavior in sync with the closeOnTriggerClick input** (browser; breaking combobox-1x:close-on-trigger-click-removed)

<!-- prettier-ignore -->
### libs/helm/combobox/src/lib/__tests__/combobox-form.spec.ts

1. `old-cbx-44` **renders description/error ids on the input** (browser)
2. `old-cbx-45` **sets aria-invalid on the input when form is invalid and touched** (browser)

<!-- prettier-ignore -->
### libs/helm/combobox/src/lib/__tests__/hlm-combobox-aria-invalid.spec.ts

1. `old-cbx-46` **is not announced while the error state matcher does not report the error** (browser; breaking combobox-1x:data-invalid-shown)
2. `old-cbx-47` **is announced once the error state matcher reports the error** (browser)
3. `old-cbx-48` **can be set by the consumer** (browser)
4. `old-cbx-49` **keeps an explicit false from the consumer over the error state matcher** (browser)

<!-- prettier-ignore -->
### libs/helm/combobox/src/lib/__tests__/hlm-combobox-disabled.spec.ts

1. `old-cbx-50` **does not commit a disabled active option on Enter** (browser)
2. `old-cbx-51` **does not toggle a disabled active option on Enter when multiple** (browser)

<!-- prettier-ignore -->
### libs/helm/combobox/src/lib/__tests__/hlm-combobox-multiple-accessibility.spec.ts

1. `old-cbx-52` **links the chip input to the listbox and exposes the active option** (browser)
2. `old-cbx-53` **updates aria-activedescendant as the highlight moves** (browser)

### apps/ui-e2e/src/combobox/combobox.manual.spec.ts

1. `old-cbx-54` **should open the framework dropdown, and the list should be scrollable** (browser)
2. `old-cbx-55` **clicking outside should close the content** (browser)
   In `combobox--default › default`, line 20.
3. `old-cbx-56` **clicking outside should close the content** (browser)
   In `combobox--popup`, line 35.

### apps/ui-e2e/src/combobox/combobox.spec.ts

1. `old-cbx-57` **click on combobox should open, click on Angular option should closed** (browser)
2. `old-cbx-58` **should open the framework dropdown, type "Vue", and ensure "Angular" is hidden** (browser)
3. `old-cbx-59` **clicking the input while open keeps it open (closeOnTriggerClick is false)** (browser)
4. `old-cbx-60` **should pass accessibility checks when opened** (browser)
5. `old-cbx-61` **clicking the button trigger again should close the content (closeOnTriggerClick is true)** (browser)

# Toggle group (next) traces

The inventory of `toggle-group-next`, the rewrite of the toggle group on the explicit-state architecture
(`libs/brain/toggle-group-next`, `libs/helm/toggle-group-next`). It is scored against:

- Base UI `packages/react/src/toggle-group`, commit 37df60d (v1.10.0). Ids `tgg-<n>`.
- ng-primitives `packages/ng-primitives/toggle-group`, commit 9c4c57d. Ids `ngtgg-<n>`.
- Our own Angular traces: ids `ng-tgg-<n>`.
- 1.x tests of the toggle group, commit 1018df53. Ids `old-tgg-<n>`, in the last part.

This file is named `toggle-group-next-traces.md`, not `toggle-group-traces.md`, because
`libs/brain/toggle-group/parity/toggle-group-traces.md` already holds the inventory of the 1.x toggle group
and an inventory is found by its file name.

## What the rewrite is

`[brnToggleGroup]` (or `brn-toggle-group`) with `role="group"`, and `button[brnToggle]` from `toggle-next`
as its items: there is no separate item directive any more, a toggle inside a group is a group item. The
API follows Base UI:

- `value` is the controlled value and `defaultValue` the uncontrolled start; both are arrays, also when the
  group is not `multiple`. `[(value)]` binds both ways.
- A click on an item first asks the item (`pressedChangeDetails`), then the group (`valueChangeDetails`,
  with the next array and `cancel()`), inside the same click. Either can cancel; then nothing changes.
  When nobody cancels the group changes (uncontrolled) and `valueChange` emits. The item's `pressedChange`
  emits after it, only when the group took the change.
- `multiple` lets several items be pressed. `disabled` disables every item. `orientation` and `loopFocus`
  configure the roving focus, which is the shared `composite-next`: the group is one tab stop, the arrow
  keys of its orientation move between the items (mirrored in RTL), Home and End jump to the ends.
- The group is the form control, through the shared `BrnFormControl` of `form-control-next` (a host
  directive; the group writes no `ControlValueAccessor` code): `ngModel`, `formControl` and a signal forms
  `[formField]` bind the array.
- An item is pressed when the group value holds its `value`; its own `pressed` input is not read in a
  group. It is disabled when it or the group is. It has `aria-disabled` beside the native `disabled`, as
  Base UI sets both on a native button inside a composite.

Kept from 1.x, with no counterpart in Base UI: `nullable` (false: the last pressed item cannot be
released; ng-primitives calls it `allowDeselection`) and the `brn-toggle-group` element selector. The items'
`data-state="on|off"` is gone; `data-pressed` replaces it (migration `toggle-group-1x:data-state`). Added from ng-primitives: `compareWith` for values that are not
compared by identity, and a config token (`provideBrnToggleGroupConfig`).

Its state is a model (`src/lib/model`): `live` (with `multiple`, `nullable` and whether the missing-value
warning was printed) and `destroyed`. The value itself is the form control's.

Differences from an upstream library, each with a test of what we do:

- ng-primitives gives the items of a single group `role="radio"` and `aria-checked` (`ngtgg-16`). Base UI
  keeps `aria-pressed` in both modes, and so do we.
- ng-primitives marks the mode with `data-type` (`ngtgg-15`, `ngtgg-21`); ours is Base UI's `data-multiple`.
- ng-primitives names the inputs `type`, `allowDeselection` and `wrap`; ours are `multiple` (Base UI),
  `nullable` (1.x) and `loopFocus` (Base UI). Its item attribute `data-selected` is our `data-pressed`. The
  ng-primitives titles below are kept word for word; the tests carry our names.
- A written value that is not an array is read as an array of one (`null` and `undefined` as the empty
  array), so a 1.x form value such as `'sparta'` still presses its item. What the group emits is always
  an array (`toggle-group-1x:value-is-an-array`).

A note that says **waits for the toolbar rewrite** is a toggle group used inside Base UI's Toolbar, which has no
`-next` library yet; it is counted as waiting, not as open or done.

Every test here is a **browser** test; the model has its own transition table
(`brn-toggle-group-transition-table.spec.ts`), which is not scored here.

Spec files, all under `libs/brain/toggle-group-next/src/lib` unless a path says otherwise: `base-ui` is
`brn-toggle-group-base-ui.spec.ts`, `ng-primitives` is `brn-toggle-group-ng-primitives.spec.ts`, `1.x` is
`brn-toggle-group-1x.spec.ts`, `server` is `brn-toggle-group.server.spec.ts`. `helm` is
`libs/helm/toggle-group-next/src/lib/hlm-toggle-group.spec.ts`, `forms` is `hlm-toggle-group-forms.spec.ts`
and `signal forms` is `hlm-toggle-group-signal-forms.spec.ts` beside it. `e2e` is
`apps/ui-e2e/src/toggle-group-next/toggle-group-next.spec.ts`. The grouped toggle has more tests in
`libs/brain/toggle-next/src/lib/brn-toggle-grouped.spec.ts`, scored in the toggle's inventory (`tgl-6`).

# Base UI toggle group tests

## ToggleGroup.test.tsx

1. `tgg-1` **describeConformance in ToggleGroup.test.tsx** (react-only: ref type and render prop)
2. `tgg-2` **renders a `group`** (browser)
   base-ui: "renders a `group`". e2e: "one item is pressed at a time, a second click releases it, and the pressed state is painted".

### uncontrolled

1. `tgg-3` **pressed state** (browser)
   base-ui: "pressed state". e2e: "one item is pressed at a time, a second click releases it, and the pressed state is painted".
2. `tgg-4` **prop: defaultValue** (browser)
   base-ui: "prop: defaultValue".
3. `tgg-5` **when Toggles omit value** (browser)
   base-ui: "when Toggles omit value". A toggle without a value, or with an empty one, stands in the group for its id, as Base UI does with `useBaseUiId`.
4. `tgg-6` **should warn if Toggle value is not set and ToggleGroup value is defined** (browser)
   base-ui: "should warn if Toggle value is not set and ToggleGroup value is defined". The message is ours (`BRN_TOGGLE_GROUP_VALUELESS_ITEM`), printed once per group with `console.error` in dev mode. The group has a value when `value` or `defaultValue` is bound.

### controlled

1. `tgg-7` **pressed state, controlled** (browser)
   base-ui: "does not warn about a toggle without a value while the group has no value of its own', async () => { const...".
2. `tgg-8` **prop: value** (browser)
   base-ui: "prop: value".

### prop: disabled

1. `tgg-9` **can disable the whole group** (browser)
   base-ui: "a click asks for the change and the items keep showing the bound value', async () => { const { fixture, ins...". e2e: "a disabled group cannot be pressed or focused, and arrows skip a disabled item". A toggle in a group has the native `disabled` and `aria-disabled="true"`, as Base UI sets both on a native button inside a composite.
2. `tgg-10` **can disable individual items** (browser)
   base-ui: "can disable individual items". e2e: "a disabled group cannot be pressed or focused, and arrows skip a disabled item".

### prop: orientation

1. `tgg-11` **vertical** (browser)
   base-ui: "vertical". e2e: "a vertical group is stacked and moves with Up and Down only".
2. `tgg-12` **does not render aria-orientation on role="group"** (browser)
   base-ui: "does not render aria-orientation on role="group"". e2e: "a vertical group is stacked and moves with Up and Down only".

### prop: multiple

1. `tgg-13` **sets data-multiple only when true** (browser)
   base-ui: "sets data-multiple only when true". e2e: "a multiple group keeps several items pressed".
2. `tgg-14` **multiple items can be pressed when true** (browser)
   base-ui: "multiple items can be pressed when true". e2e: "a multiple group keeps several items pressed".
3. `tgg-15` **only one item can be pressed when false** (browser)
   base-ui: "only one item can be pressed when false". e2e: "one item is pressed at a time, a second click releases it, and the pressed state is painted".
4. `tgg-16` **when Toggles omit value, multiple** (browser)
   base-ui: "when Toggles omit value, multiple".

### prop: multiple transitions

1. `tgg-17` **preserves selection and roving focus when %s** (browser)
   base-ui: "preserves selection and roving focus when standalone". The standalone case.
2. `tgg-17-2` **preserves selection and roving focus when nested in Toolbar.Group** (browser; waits for the toolbar rewrite)
   The second case of the same Base UI test. Spartan has no toolbar, in 1.x or rewritten, so it has nothing to run in until a `toolbar-next` exists.

### keyboard interactions

1. `tgg-18` **$direction, orientation: $orientation moves focus with arrow keys** (browser)
   base-ui: "$direction, orientation: $orientation moves focus with arrow keys". e2e: "the group is one tab stop: arrows move and wrap, Home and End jump, Space and Enter press, Tab leaves". One test per row of the Base UI table: ltr and rtl, horizontal and vertical. The direction comes from `provideBrnTextDirection`.
2. `tgg-19` **Home key moves focus to the first item** (browser)
   base-ui: "Home key moves focus to the first item". e2e: "the group is one tab stop: arrows move and wrap, Home and End jump, Space and Enter press, Tab leaves".
3. `tgg-20` **End key moves focus to the last item** (browser)
   base-ui: "End key moves focus to the last item". e2e: "the group is one tab stop: arrows move and wrap, Home and End jump, Space and Enter press, Tab leaves".
4. `tgg-21` **key: $key toggles the pressed state** (browser)
   base-ui: "key: $key toggles the pressed state". e2e: "the group is one tab stop: arrows move and wrap, Home and End jump, Space and Enter press, Tab leaves".

### prop: onValueChange

1. `tgg-22` **fires when an Item is clicked** (browser)
   base-ui: "fires when an Item is clicked". e2e: "1.x form: 1. should sparta selected by default. 2. should have toggle-group with role=group and 3 buttons t...".
2. `tgg-23` **does not change the value when the event is canceled** (browser)
   base-ui: "does not change the value when the event is canceled". e2e: "a group that cancels never changes, and an item that cancels keeps the group as it was". The cancel is on `valueChangeDetails`.
3. `tgg-24` **fires when the $key is pressed** (browser)
   base-ui: "fires when the $key is pressed". e2e: "the group is one tab stop: arrows move and wrap, Home and End jump, Space and Enter press, Tab leaves".

# ng-primitives toggle group tests

`ngpToggleGroup` has `value` with a separate `defaultValue`, `orientation`, `allowDeselection`, `compareWith`, a config token and roving focus; in single mode its items are radios. Its forms tests run through a reusable component; ours run through the helm group.

## toggle-group-component.test.ts

1. `ngtgg-1` **renders with initial unselected state** (browser)
   helm: "renders with initial unselected state".
2. `ngtgg-2` **toggles selection on click** (browser)
   helm: "toggles selection on click".
3. `ngtgg-3` **does not toggle when disabled** (browser)
   helm: "does not toggle when disabled". e2e: "a disabled group cannot be pressed or focused, and arrows skip a disabled item".

## toggle-group-config.test.ts

1. `ngtgg-4` **should keep exactly one item selected when configured as single without deselection** (browser)
   ng-primitives: "should keep exactly one item selected when configured as single without deselection". Our config is `provideBrnToggleGroupConfig({ multiple, nullable, orientation, loopFocus })`; `nullable: false` is ng-primitives' `allowDeselection: false`.
2. `ngtgg-5` **should allow several selected items when configured as multiple** (browser)
   ng-primitives: "should allow several selected items when configured as multiple".
3. `ngtgg-6` **should not select an individually disabled item** (browser)
   ng-primitives: "should not select an individually disabled item".

## toggle-group-forms.test.ts

### template-driven forms

1. `ngtgg-7` **binds with [(ngModel)] two-way** (browser)
   forms: "binds with [(ngModel)] two-way".

### reactive forms

1. `ngtgg-8` **reflects initial form control value** (browser)
   forms: "reflects initial form control value".
2. `ngtgg-9` **updates form control on click and DOM on setValue** (browser)
   forms: "updates form control on click and DOM on setValue".
3. `ngtgg-10` **handles a null value from form control reset** (browser)
   forms: "handles a null value from form control reset".
4. `ngtgg-11` **reflects disabled state from form control** (browser)
   forms: "reflects disabled state from form control".
5. `ngtgg-12` **does not loop writeValue back through onChange (regression)** (browser)
   forms: "does not loop writeValue back through onChange (regression)".

## toggle-group-primitive.test.ts

1. `ngtgg-13` **should set the default orientation** (browser)
   ng-primitives: "an input of the group wins over the config', async () => { await render(`<div brnToggleGroup [nullable]="tr...".
2. `ngtgg-14` **should set the orientation to vertical** (browser)
   ng-primitives: "should set the orientation to vertical".

### Single

1. `ngtgg-15` **should have the expected defaults** (browser)
   ng-primitives: "should have the expected defaults". Difference: ng-primitives writes `data-type="single"`. Base UI writes `data-multiple` only on a multiple group, and so do we; the test asserts that a single group has no `data-multiple`.
2. `ngtgg-16` **should expose radio semantics on items** (browser)
   ng-primitives: "should expose radio semantics on items". Difference: ng-primitives gives the items of a single group `role="radio"` and `aria-checked`. Base UI keeps `aria-pressed` on a button in both modes, and so do we: a single group whose pressed item can be released is not a radio group. The test asserts `aria-pressed` and no `role` or `aria-checked`. Who is affected: nobody coming from 1.x, which used `aria-pressed` in both modes too.
3. `ngtgg-17` **should allow deselection** (browser)
   ng-primitives: "should allow deselection". e2e: "one item is pressed at a time, a second click releases it, and the pressed state is painted". `nullable` is the 1.x name of ng-primitives' `allowDeselection`.
4. `ngtgg-18` **should not allow deselection when disabled** (browser)
   ng-primitives: "should not allow deselection when disabled".
5. `ngtgg-19` **should emit valueChange on selection** (browser)
   ng-primitives: "should emit valueChange on selection".
6. `ngtgg-20` **should not allow selection when disabled** (browser)
   ng-primitives: "should not allow selection when disabled".

### Multiple

1. `ngtgg-21` **multiple: should have the expected defaults** (browser)
   ng-primitives: "multiple: should have the expected defaults". Difference: ng-primitives writes `data-type="multiple"`; ours is Base UI's `data-multiple`.
2. `ngtgg-22` **should expose toggle button semantics on items** (browser)
   ng-primitives: "should expose toggle button semantics on items".
3. `ngtgg-23` **should allow multiple selections** (browser)
   ng-primitives: "should allow multiple selections". e2e: "a multiple group keeps several items pressed".
4. `ngtgg-24` **should allow deselection of individual items** (browser)
   ng-primitives: "should allow deselection of individual items".
5. `ngtgg-25` **multiple: should emit valueChange on selection** (browser)
   ng-primitives: "multiple: should emit valueChange on selection".
6. `ngtgg-26` **multiple: should not allow selection when disabled** (browser)
   ng-primitives: "multiple: should not allow selection when disabled".

### defaultValue (uncontrolled)

1. `ngtgg-27` **should initialize with empty array when no defaultValue is provided** (browser)
   ng-primitives: "should initialize with empty array when no defaultValue is provided".
2. `ngtgg-28` **should initialize with defaultValue when provided** (browser)
   ng-primitives: "should initialize with defaultValue when provided".
3. `ngtgg-29` **should toggle from defaultValue state on click** (browser)
   ng-primitives: "should toggle from defaultValue state on click".
4. `ngtgg-30` **should not reset internal state when defaultValue changes after user interaction** (browser)
   ng-primitives: "should not reset internal state when defaultValue changes after user interaction".
5. `ngtgg-31` **should use controlled value over defaultValue when both provided** (browser)
   ng-primitives: "should use controlled value over defaultValue when both provided".
6. `ngtgg-32` **should toggle on click with no defaultValue and no value binding** (browser)
   ng-primitives: "should toggle on click with no defaultValue and no value binding".

### controlled mode

1. `ngtgg-33` **should reflect controlled value binding** (browser)
   ng-primitives: "should reflect controlled value binding".
2. `ngtgg-34` **should update the DOM when controlled value changes via two-way binding on click** (browser)
   ng-primitives: "should update the DOM when controlled value changes via two-way binding on click".
3. `ngtgg-35` **should emit valueChange on click but not update DOM without parent updating binding** (browser)
   ng-primitives: "should emit valueChange on click but not update DOM without parent updating binding".

### Focus Management

The roving focus is `composite-next`; `loopFocus` is ng-primitives' `wrap`.

1. `ngtgg-36` **should allow focus wrapping by default** (browser)
   ng-primitives: "should allow focus wrapping by default". ng-primitives' `wrap` is Base UI's `loopFocus`, the name we use.
2. `ngtgg-37` **should allow reverse focus wrapping by default** (browser)
   ng-primitives: "should allow reverse focus wrapping by default".
3. `ngtgg-38` **should not wrap focus when wrap is disabled** (browser)
   ng-primitives: "should not wrap focus when wrap is disabled".
4. `ngtgg-39` **should handle focus wrapping in vertical orientation** (browser)
   ng-primitives: "should handle focus wrapping in vertical orientation". e2e: "a vertical group is stacked and moves with Up and Down only".
5. `ngtgg-40` **should not wrap focus in vertical orientation when wrap is disabled** (browser)
   ng-primitives: "should not wrap focus in vertical orientation when wrap is disabled".
6. `ngtgg-41` **should respect wrap setting in multiple type toggle group** (browser)
   ng-primitives: "should respect wrap setting in multiple type toggle group".
7. `ngtgg-42` **should disable keyboard navigation when toggle group is disabled** (browser)
   ng-primitives: "should disable keyboard navigation when toggle group is disabled". e2e: "a disabled group cannot be pressed or focused, and arrows skip a disabled item". Ours are native buttons with the `disabled` attribute, as in Base UI, so a disabled item cannot take focus at all; the test asserts that focus stays where it was.
8. `ngtgg-43` **should disable keyboard navigation when disabled programmatically via setDisabled** (browser)
   ng-primitives: "should disable keyboard navigation when disabled programmatically via setDisabled". ng-primitives calls `setDisabled()` on the state; ours is disabled from outside through its form control (`setDisabledState`), which is what that method stands for.

### disabled items

1. `ngtgg-44` **should mark every item disabled when the group is disabled** (browser)
   ng-primitives: "should mark every item disabled when the group is disabled".
2. `ngtgg-45` **should follow the group disabled state as it changes** (browser)
   ng-primitives: "should follow the group disabled state as it changes".
3. `ngtgg-46` **should keep an item disabled when only the item is disabled** (browser)
   ng-primitives: "should keep an item disabled when only the item is disabled".

### state hoisting with projected content

1. `ngtgg-47` **should not throw when items are projected into a hoisted toggle group** (browser)
   ng-primitives: "arrow keys skip an item that is disabled on its own', async () => { await render( `<div brnToggleGroup> <bu...". In Angular a projected item finds its group through the element the content is declared in, so our reusable group applies `BrnToggleGroup`as a host directive (as`hlm-toggle-group` does) and needs no hoisting provider. The three tests use such a component.
2. `ngtgg-48` **should navigate with arrow keys when items are projected into a hoisted toggle group** (browser)
   ng-primitives: "should navigate with arrow keys when items are projected into a hoisted toggle group".
3. `ngtgg-49` **should toggle selection when clicking projected items** (browser)
   ng-primitives: "should toggle selection when clicking projected items".

### compareWith (non-string values)

1. `ngtgg-50` **supports numeric values** (browser)
   ng-primitives: "supports numeric values".
2. `ngtgg-51` **selects by value equality when the default value is a different object instance** (browser)
   ng-primitives: "selects by value equality when the default value is a different object instance".
3. `ngtgg-52` **toggles recreated object instances off via compareWith** (browser)
   ng-primitives: "toggles recreated object instances off via compareWith".

## toggle-group-signal-forms.test.ts

1. `ngtgg-53` **reflects the initial field value** (browser)
   signal forms: "reflects the initial field value".
2. `ngtgg-54` **updates the model on click and the DOM on a model change** (browser)
   signal forms: "updates the model on click and the DOM on a model change".
3. `ngtgg-55` **reflects the disabled state from the field** (browser)
   signal forms: "reflects the disabled state from the field".
4. `ngtgg-56` **does not select while the field is disabled** (browser)
   signal forms: "does not select while the field is disabled".
5. `ngtgg-57` **marks the field as touched on focusout** (browser)
   signal forms: "marks the field as touched on focusout". Focus has to be inside the group first; the form control reports a touch when focus leaves the group, not when it moves between items.
6. `ngtgg-58` **reports validation errors from the field** (browser)
   signal forms: "reports validation errors from the field".

# Our own Angular traces

1. `ng-tgg-1` **with nullable false the last pressed item cannot be released, in single mode** (browser)
   e2e: "1. should sparta selected by default. 2. should have toggle-group with role=group and 3 buttons toggled off...".
2. `ng-tgg-2` **with nullable false the last pressed item cannot be released, in multiple mode** (browser)
   e2e: "1.x multiple: 1. should have sparta selected by default. 2. should have toggle-group with role=group and 3...".
3. `ng-tgg-3` **an item added after the first render joins the group** (browser)
   e2e: "8. click on add piraeus should dynamically add the city 9. click on piraeus should unselect syracuse and se...".
4. `ng-tgg-4` **a value set from outside the group presses the matching items and releases the others** (browser)
   e2e: "1. should sparta selected by default. 2. should have toggle-group with role=group and 3 buttons toggled off...".
5. `ng-tgg-5` **the group is one tab stop: Tab enters at the tab stop and leaves the group, arrows move inside it** (browser)
   e2e: "the group is one tab stop: arrows move and wrap, Home and End jump, Space and Enter press, Tab leaves". New with the rewrite: 1.x had no roving focus.
6. `ng-tgg-6` **with the keyboard, arrows reach every item of a single group, also one added later, and Space and Enter press it** (browser)
   e2e: "with the keyboard: arrows reach every city, also one added later, and Space and Enter press it". The 1.x keyboard walks of the single and dynamic stories, with arrow keys.
7. `ng-tgg-7` **with the keyboard, each item of a multiple group is reached with an arrow and pressed on its own** (browser)
   e2e: "with the keyboard in a multiple group: each city is reached with an arrow and pressed on its own". The 1.x keyboard walks of the multiple stories, with arrow keys.
8. `ng-tgg-8` **the group and the pressed state of its items are in the server markup** (server)
   server: "renders the group and the pressed state of its items in the server markup".

## 1.x

Every 1.x test of the toggle group, once, under its spec file, with its title word for word. The unit tests are ported to `brn-toggle-group-1x.spec.ts` with their assertions unchanged; only the template changes (`brnToggle` items, `multiple` for `type="multiple"`, an array for a single value). The click tests of the e2e files are ported to the e2e spec of the rewrite against the same stories; their keyboard tests walked the items with Tab, which the roving focus replaces, so they are breaking changes with the row `toggle-group-1x:roving-focus`.

### libs/brain/toggle-group/src/lib/brn-toggle-group.spec.ts

1. `old-tgg-1` **should allow only a single selected toggle button when type is single** (browser)
   1.x: "should allow only a single selected toggle button when type is single".
2. `old-tgg-2` **should allow multiple selected toggle buttons when type is multiple** (browser)
   1.x: "should allow multiple selected toggle buttons when type is multiple".
3. `old-tgg-3` **should disable all toggle buttons when disabled is true** (browser)
   1.x: "should disable all toggle buttons when disabled is true".
4. `old-tgg-4` **should disable all toggle buttons when the form control is disabled** (browser)
   1.x: "should disable all toggle buttons when the form control is disabled".
5. `old-tgg-5` **should initially select the button with the provided value (type = single)** (browser)
   1.x: "should initially select the button with the provided value (type = single)".
6. `old-tgg-6` **should initially select the buttons with the provided values (type = multiple)** (browser)
   1.x: "should initially select the buttons with the provided values (type = multiple)".
7. `old-tgg-7` **should initially select the button with the provided value (type = single) using ngModel** (browser)
   1.x: "should initially select the button with the provided value (type = single) using ngModel".
8. `old-tgg-8` **should initially select the buttons with the provided values (type = multiple) using ngModel** (browser)
   1.x: "should initially select the buttons with the provided values (type = multiple) using ngModel".
9. `old-tgg-9` **should deselect a selected toggle when clicked again (type = single, nullable by default)** (browser)
   1.x: "should deselect a selected toggle when clicked again (type = single, nullable by default)".
10. `old-tgg-10` **should deselect the last selected toggle when clicked again (type = multiple, nullable by default)** (browser)
    1.x: "should deselect the last selected toggle when clicked again (type = multiple, nullable by default)".
11. `old-tgg-11` **should not deselect a selected toggle when nullable is false (type = single)** (browser)
    1.x: "should not deselect a selected toggle when nullable is false (type = single)".
12. `old-tgg-12` **should not deselect the last selected toggle when nullable is false (type = multiple)** (browser)
    1.x: "should not deselect the last selected toggle when nullable is false (type = multiple)".

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-form.manual.spec.ts

1. `old-tgg-13` **1. should sparta selected by default.** (browser)
   The title runs over several lines: "1. should sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. click on sparta should not unselect sparta.", "4. click on syracuse should unselect sparta and select syracuse".
   e2e: "1.x form: 1. should sparta selected by default. 2. should have toggle-group with role=group and 3 buttons t...".

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-multiple-nullable.manual.spec.ts

1. `old-tgg-14` **1. should have no city selected by default.** (browser)
   The title runs over several lines: "1. should have no city selected by default.", "2. should have toggle-group with role=group and 4 buttons all toggled off.", "3. click on sparta should select sparta.", "4. click on syracuse should keep sparta selected and select syracuse", "5. click on athens should keep sparta, syracuse selected and select athens", "6. click on syracuse should unselect syracuse, but keep sparta and athens selected", "7. click on set-to-syracuse button should unselect all others but syracuse".
   e2e: "1.x multiple nullable: 1. should have no city selected by default. 2. should have toggle-group with role=gr...".
2. `old-tgg-15` **1. should have no city selected by default.** (browser; breaking toggle-group-1x:roving-focus)
   The title runs over several lines: "1. should have no city selected by default.", "2. should have toggle-group with role=group and 4 buttons all toggled off.", "3. tab to and space on sparta should select sparta.", "4. tab to and enter on syracuse should keep sparta selected and select syracuse", "5. tab to and space on athens should keep sparta, syracuse selected and select athens", "6. tab to and enter on syracuse should unselect syracuse, but keep sparta and athens selected", "7. tab to and space on set-to-syracuse button should unselect all others but syracuse".
   Intended change: the group is one tab stop and the arrow keys move between its items, as in Base UI, so no item is reached with Tab alone. The same presses with arrow keys are tested as `ng-tgg-5`, `ng-tgg-6` and `ng-tgg-7`.

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-multiple.manual.spec.ts

1. `old-tgg-16` **1. should have sparta selected by default.** (browser)
   The title runs over several lines: "1. should have sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. click on sparta should not unselect sparta.", "4. click on syracuse should keep sparta selected and select syracuse", "5. click on athens should keep sparta, syracuse selected and select athens", "6. click on syracuse should unselect syracuse, but keep sparta and athens selected", "7. click on set-to-syracuse button should unselect all others but syracuse", "8. click on syracuse should not unselect syracuse".
   e2e: "1.x multiple: 1. should have sparta selected by default. 2. should have toggle-group with role=group and 3...".
2. `old-tgg-17` **1. should have sparta selected by default.** (browser; breaking toggle-group-1x:roving-focus)
   The title runs over several lines: "1. should have sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. tab to and space on sparta should select sparta.", "4. tab to and enter on syracuse should keep sparta selected and select syracuse", "5. tab to and space on athens should keep sparta, syracuse selected and select athens", "6. tab to and enter on syracuse should unselect syracuse, but keep sparta and athens selected", "7. tab to and space on set-to-syracuse button should unselect all others but syracuse", "8. tab to and enter syracuse should not unselect syracuse".
   Intended change: the group is one tab stop and the arrow keys move between its items, as in Base UI, so no item is reached with Tab alone. The same presses with arrow keys are tested as `ng-tgg-5`, `ng-tgg-6` and `ng-tgg-7`.

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-single--dynamic-options.manual.spec.ts

1. `old-tgg-18` **1. should sparta selected by default.** (browser)
   The title runs over several lines: "1. should sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. click on sparta should not unselect sparta.", "4. click on syracuse should unselect sparta and select syracuse", "5. click on athens should unselect syracuse and select athens", "6. click on set-to-syracuse button should unselect athens and select syracuse", "7. click on syracuse should not unselect syracuse", "8. click on add piraeus should dynamically add the city", "9. click on piraeus should unselect syracuse and select piraeus", "10. click on piraeus should not unselect piraeus".
   e2e: "8. click on add piraeus should dynamically add the city 9. click on piraeus should unselect syracuse and se...".
2. `old-tgg-19` **1. should sparta selected by default.** (browser; breaking toggle-group-1x:roving-focus)
   The title runs over several lines: "1. should sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. tab to and space on sparta should not unselect sparta.", "4. tab to and enter on syracuse should unselect sparta and select syracuse", "5. tab to and space on athens should unselect syracuse and select athens", "6. tab to and enter on set-to-syracuse button should unselect athens and select syracuse", "7. tab to and space on syracuse should not unselect syracuse", "8. tab to and enter on add piraeus should dynamically add the city", "9. tab to and space on piraeus should unselect syracuse and select piraeus", "10. tab to and enter on piraeus should not unselect piraeus".
   Intended change: the group is one tab stop and the arrow keys move between its items, as in Base UI, so no item is reached with Tab alone. The same presses with arrow keys are tested as `ng-tgg-5`, `ng-tgg-6` and `ng-tgg-7`.

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-single-nullable.manual.spec.ts

1. `old-tgg-20` **1. should have no city selected by default.** (browser)
   The title runs over several lines: "1. should have no city selected by default.", "2. should have toggle-group with role=group and 4 buttons all toggled off.", "3. click on sparta should select sparta.", "4. click on syracuse should unselect sparta and select syracuse", "5. click on athens should unselect syracuse and select athens", "6. click on set-to-syracuse button should unselect athens and select syracuse".
   e2e: "1.x single nullable: 1. should have no city selected by default. 2. should have toggle-group with role=grou...".
2. `old-tgg-21` **1. should have no city selected by default.** (browser; breaking toggle-group-1x:roving-focus)
   The title runs over several lines: "1. should have no city selected by default.", "2. should have toggle-group with role=group and 4 buttons all toggled off.", "3. tab to and space on sparta should select sparta.", "4. tab to and enter on syracuse should unselect sparta and select syracuse", "5. tab to and space on athens should unselect syracuse and select athens", "6. tab to and enter on set-to-syracuse button should unselect athens and select syracuse".
   Intended change: the group is one tab stop and the arrow keys move between its items, as in Base UI, so no item is reached with Tab alone. The same presses with arrow keys are tested as `ng-tgg-5`, `ng-tgg-6` and `ng-tgg-7`.

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-single.manual.spec.ts

1. `old-tgg-22` **1. should sparta selected by default.** (browser)
   The title runs over several lines: "1. should sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. click on sparta should not unselect sparta.", "4. click on syracuse should unselect sparta and select syracuse", "5. click on athens should unselect syracuse and select athens", "6. click on set-to-syracuse button should unselect athens and select syracuse", "7. click on syracuse should not unselect syracuse".
   e2e: "1. should sparta selected by default. 2. should have toggle-group with role=group and 3 buttons toggled off...".
2. `old-tgg-23` **1. should sparta selected by default.** (browser; breaking toggle-group-1x:roving-focus)
   The title runs over several lines: "1. should sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. tab to and space on sparta should not unselect sparta.", "4. tab to and enter on syracuse should unselect sparta and select syracuse", "5. tab to and space on athens should unselect syracuse and select athens", "6. tab to and enter on set-to-syracuse button should unselect athens and select syracuse", "7. tab to and space on syracuse should not unselect syracuse".
   Intended change: the group is one tab stop and the arrow keys move between its items, as in Base UI, so no item is reached with Tab alone. The same presses with arrow keys are tested as `ng-tgg-5`, `ng-tgg-6` and `ng-tgg-7`.

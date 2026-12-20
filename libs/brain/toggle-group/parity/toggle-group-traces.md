# Toggle group traces

Sources, each test listed once:

- Base UI `packages/react/src/toggle-group`, commit 37df60d (v1.10.0). Ids `tgg-<n>`.
- ng-primitives `packages/ng-primitives/toggle-group`, commit 9c4c57d. Ids `ngtgg-<n>`.
- Our own Angular traces: ids `ng-tgg-<n>`.
- 1.x tests of the toggle group, commit 1018df53. Ids `old-tgg-<n>`, in the last part.

The toggle group (`libs/brain/toggle-group`) is the `brnToggleGroup` directive with `role="group"` and `button[brnToggleGroupItem]` items. It has `type` (`'single'` or `'multiple'`), a `value` input that is also the start value (a `linkedSignal`), `valueChange` and `change` outputs, `nullable` (whether the last pressed item can be released, true by default) and `disabled`, and it is a `ControlValueAccessor`. An item is a native button with `value`, `disabled`, `type`, `id` and `aria-label`; it sets `aria-pressed`, `data-state` and `data-disabled`, and gets the native `disabled` attribute when it or the group is disabled. There is no roving focus: every item is a tab stop and arrow keys do nothing. There is no orientation, no `compareWith` and no config token.

Each note holds the layer and one status:

- **covered**: a spartan test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. When ours behaves differently, the note says so.
- **missing feature**: upstream has an API or behaviour we do not have.
- **react-only**: the test is about React (render props, refs). Out of the total.

Every test here is a browser test.

Spec files: `brain` is `libs/brain/toggle-group/src/lib/brn-toggle-group.spec.ts`. The e2e tests are in `apps/ui-e2e/src/toggle-group/`, one story per file, each with a click test and a keyboard test; their titles are long numbered lists. `e2e single clicks` is the first test of `toggle--toggle-group-single.manual.spec.ts` and `e2e single keys` its second; `e2e multiple`, `e2e single nullable`, `e2e multiple nullable` and `e2e dynamic` are named the same way after their files; `e2e form` is the one test of `toggle--toggle-group-form.manual.spec.ts`. The `single` and `multiple` stories set `nullable` to false. The helm toggle group has no tests of its own.

# Base UI toggle group tests

## ToggleGroup.test.tsx

1. `tgg-1` **describeConformance in ToggleGroup.test.tsx** (react-only: ref type and render prop)
2. `tgg-2` **renders a `group`** (browser; covered)
   e2e single clicks.

### uncontrolled

1. `tgg-3` **pressed state** (browser; covered)
   brain: "should allow only a single selected toggle button when type is single".
2. `tgg-4` **prop: defaultValue** (browser; covered)
   brain: "should initially select the button with the provided value (type = single)".
3. `tgg-5` **when Toggles omit value** (browser; gap)
   An item without `value` has the value `undefined`; no test.
4. `tgg-6` **should warn if Toggle value is not set and ToggleGroup value is defined** (browser; missing feature)
   Ours does not warn.

### controlled

1. `tgg-7` **pressed state, controlled** (browser; covered)
   e2e single clicks. A button outside the group sets the value, and the items follow.
2. `tgg-8` **prop: value** (browser; covered)
   brain: "should initially select the buttons with the provided values (type = multiple)".

### prop: disabled

1. `tgg-9` **can disable the whole group** (browser; covered)
   brain: "should disable all toggle buttons when disabled is true".
2. `tgg-10` **can disable individual items** (browser; gap)
   `brnToggleGroupItem` has `disabled`; no test.

### prop: orientation

1. `tgg-11` **vertical** (browser; missing feature)
   We have no `orientation`.
2. `tgg-12` **does not render aria-orientation on role="group"** (browser; gap)
   Ours never sets `aria-orientation`; no test.

### prop: multiple

1. `tgg-13` **sets data-multiple only when true** (browser; missing feature)
   We have no `data-multiple`.
2. `tgg-14` **multiple items can be pressed when true** (browser; covered)
   brain: "should allow multiple selected toggle buttons when type is multiple".
3. `tgg-15` **only one item can be pressed when false** (browser; covered)
   e2e single nullable clicks.
4. `tgg-16` **when Toggles omit value, multiple** (browser; gap)

### prop: multiple transitions

1. `tgg-17` **preserves selection and roving focus when %s** (browser; missing feature)
   We have no roving focus.

### keyboard interactions

1. `tgg-18` **$direction, orientation: $orientation moves focus with arrow keys** (browser; missing feature)
   We have no roving focus; arrow keys do nothing.
2. `tgg-19` **Home key moves focus to the first item** (browser; missing feature)
3. `tgg-20` **End key moves focus to the last item** (browser; missing feature)
4. `tgg-21` **key: $key toggles the pressed state** (browser; covered)
   e2e multiple nullable keys. Enter and Space on a native button.

### prop: onValueChange

1. `tgg-22` **fires when an Item is clicked** (browser; covered)
   e2e form. The story prints the value of the form control.
2. `tgg-23` **does not change the value when the event is canceled** (browser; missing feature)
   A change cannot be cancelled.
3. `tgg-24` **fires when the $key is pressed** (browser; covered)
   e2e single keys.

# ng-primitives toggle group tests

`ngpToggleGroup` has `value` with a separate `defaultValue`, `orientation`, `allowDeselection`, `compareWith`, a config token and roving focus; in single mode its items are radios. Forms tests are real Angular traces.

## toggle-group-component.test.ts

1. `ngtgg-1` **renders with initial unselected state** (browser; covered)
   e2e single nullable clicks.
2. `ngtgg-2` **toggles selection on click** (browser; covered)
   e2e multiple nullable clicks.
3. `ngtgg-3` **does not toggle when disabled** (browser; gap)
   brain checks the `disabled` attribute, not a click.

## toggle-group-config.test.ts

1. `ngtgg-4` **should keep exactly one item selected when configured as single without deselection** (browser; missing feature)
   We have no config token. `nullable` false does it per group (brain: "should not deselect a selected toggle when nullable is false (type = single)").
2. `ngtgg-5` **should allow several selected items when configured as multiple** (browser; missing feature)
   We have no config token.
3. `ngtgg-6` **should not select an individually disabled item** (browser; gap)

## toggle-group-forms.test.ts

### template-driven forms

1. `ngtgg-7` **binds with [(ngModel)] two-way** (browser; gap)
   brain sets the value through `ngModel`; no test reads it back after a click.

### reactive forms

1. `ngtgg-8` **reflects initial form control value** (browser; gap)
2. `ngtgg-9` **updates form control on click and DOM on setValue** (browser; gap)
3. `ngtgg-10` **handles a null value from form control reset** (browser; gap)
4. `ngtgg-11` **reflects disabled state from form control** (browser; covered)
   brain: "should disable all toggle buttons when the form control is disabled".
5. `ngtgg-12` **does not loop writeValue back through onChange (regression)** (browser; gap)

## toggle-group-primitive.test.ts

1. `ngtgg-13` **should set the default orientation** (browser; missing feature)
   We have no `orientation`.
2. `ngtgg-14` **should set the orientation to vertical** (browser; missing feature)

### Single

1. `ngtgg-15` **should have the expected defaults** (browser; covered)
   e2e single nullable keys.
2. `ngtgg-16` **should expose radio semantics on items** (browser; missing feature)
   Ours uses `aria-pressed` in both modes.
3. `ngtgg-17` **should allow deselection** (browser; covered)
   brain: "should deselect a selected toggle when clicked again (type = single, nullable by default)".
4. `ngtgg-18` **should not allow deselection when disabled** (browser; gap)
5. `ngtgg-19` **should emit valueChange on selection** (browser; gap)
   brain reads `data-state`, not the output.
6. `ngtgg-20` **should not allow selection when disabled** (browser; gap)
   brain checks the `disabled` attribute, not a click.

### Multiple

1. `ngtgg-21` **multiple: should have the expected defaults** (browser; covered)
   e2e multiple nullable keys.
2. `ngtgg-22` **should expose toggle button semantics on items** (browser; covered)
   e2e multiple clicks. It reads `aria-pressed`.
3. `ngtgg-23` **should allow multiple selections** (browser; covered)
   e2e multiple keys.
4. `ngtgg-24` **should allow deselection of individual items** (browser; covered)
   brain: "should deselect the last selected toggle when clicked again (type = multiple, nullable by default)".
5. `ngtgg-25` **multiple: should emit valueChange on selection** (browser; gap)
6. `ngtgg-26` **multiple: should not allow selection when disabled** (browser; gap)

### defaultValue (uncontrolled)

1. `ngtgg-27` **should initialize with empty array when no defaultValue is provided** (browser; gap)
   Ours starts at `undefined`, which counts as nothing pressed.
2. `ngtgg-28` **should initialize with defaultValue when provided** (browser; covered)
   brain: "should initially select the button with the provided value (type = single) using ngModel".
3. `ngtgg-29` **should toggle from defaultValue state on click** (browser; covered)
   e2e dynamic clicks.
4. `ngtgg-30` **should not reset internal state when defaultValue changes after user interaction** (browser; missing feature)
   A new `value` from the parent replaces ours; we have no `defaultValue`.
5. `ngtgg-31` **should use controlled value over defaultValue when both provided** (browser; missing feature)
   We have no `defaultValue`.
6. `ngtgg-32` **should toggle on click with no defaultValue and no value binding** (browser; gap)

### controlled mode

1. `ngtgg-33` **should reflect controlled value binding** (browser; covered)
   brain: "should initially select the buttons with the provided values (type = multiple) using ngModel".
2. `ngtgg-34` **should update the DOM when controlled value changes via two-way binding on click** (browser; covered)
   brain: "should not deselect the last selected toggle when nullable is false (type = multiple)". The group is bound with `[(value)]`.
3. `ngtgg-35` **should emit valueChange on click but not update DOM without parent updating binding** (browser; missing feature)
   Ours updates itself on a click whatever the binding does; there is no controlled mode.

### Focus Management

We have no roving focus: every item is a tab stop and arrow keys do nothing.

1. `ngtgg-36` **should allow focus wrapping by default** (browser; missing feature)
2. `ngtgg-37` **should allow reverse focus wrapping by default** (browser; missing feature)
3. `ngtgg-38` **should not wrap focus when wrap is disabled** (browser; missing feature)
4. `ngtgg-39` **should handle focus wrapping in vertical orientation** (browser; missing feature)
5. `ngtgg-40` **should not wrap focus in vertical orientation when wrap is disabled** (browser; missing feature)
6. `ngtgg-41` **should respect wrap setting in multiple type toggle group** (browser; missing feature)
7. `ngtgg-42` **should disable keyboard navigation when toggle group is disabled** (browser; missing feature)
8. `ngtgg-43` **should disable keyboard navigation when disabled programmatically via setDisabled** (browser; missing feature)

### disabled items

1. `ngtgg-44` **should mark every item disabled when the group is disabled** (browser; covered)
   brain: "should disable all toggle buttons when disabled is true".
2. `ngtgg-45` **should follow the group disabled state as it changes** (browser; covered)
   brain: "should disable all toggle buttons when the form control is disabled". The form control is disabled and enabled again.
3. `ngtgg-46` **should keep an item disabled when only the item is disabled** (browser; gap)

### state hoisting with projected content

1. `ngtgg-47` **should not throw when items are projected into a hoisted toggle group** (browser; covered)
   e2e single clicks. The helm group applies `BrnToggleGroup` as a host directive and the items are projected into it.
2. `ngtgg-48` **should navigate with arrow keys when items are projected into a hoisted toggle group** (browser; missing feature)
   We have no roving focus.
3. `ngtgg-49` **should toggle selection when clicking projected items** (browser; covered)
   e2e single nullable clicks.

### compareWith (non-string values)

1. `ngtgg-50` **supports numeric values** (browser; gap)
   `value` is typed `T`; ours compares with `===`.
2. `ngtgg-51` **selects by value equality when the default value is a different object instance** (browser; missing feature)
   We have no `compareWith`.
3. `ngtgg-52` **toggles recreated object instances off via compareWith** (browser; missing feature)

## toggle-group-signal-forms.test.ts

1. `ngtgg-53` **reflects the initial field value** (browser; gap)
2. `ngtgg-54` **updates the model on click and the DOM on a model change** (browser; gap)
3. `ngtgg-55` **reflects the disabled state from the field** (browser; gap)
4. `ngtgg-56` **does not select while the field is disabled** (browser; gap)
5. `ngtgg-57` **marks the field as touched on focusout** (browser; gap)
   The group reports a touch on `focusout`; no test.
6. `ngtgg-58` **reports validation errors from the field** (browser; gap)

# Our own Angular traces

1. `ng-tgg-1` **with nullable false the last pressed item cannot be released, in single mode** (browser; covered)
   brain: "should not deselect a selected toggle when nullable is false (type = single)". e2e single clicks.
2. `ng-tgg-2` **with nullable false the last pressed item cannot be released, in multiple mode** (browser; covered)
   brain: "should not deselect the last selected toggle when nullable is false (type = multiple)". e2e multiple clicks.
3. `ng-tgg-3` **an item added after the first render joins the group** (browser; covered)
   e2e dynamic keys.
4. `ng-tgg-4` **a value set from outside the group presses the matching items and releases the others** (browser; covered)
   e2e multiple nullable clicks.

## 1.x

Every 1.x test of the toggle group, once, under its spec file, with its title word for word. The toggle group is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/toggle-group/src/lib/brn-toggle-group.spec.ts

1. `old-tgg-1` **should allow only a single selected toggle button when type is single** (browser)
2. `old-tgg-2` **should allow multiple selected toggle buttons when type is multiple** (browser)
3. `old-tgg-3` **should disable all toggle buttons when disabled is true** (browser)
4. `old-tgg-4` **should disable all toggle buttons when the form control is disabled** (browser)
5. `old-tgg-5` **should initially select the button with the provided value (type = single)** (browser)
6. `old-tgg-6` **should initially select the buttons with the provided values (type = multiple)** (browser)
7. `old-tgg-7` **should initially select the button with the provided value (type = single) using ngModel** (browser)
8. `old-tgg-8` **should initially select the buttons with the provided values (type = multiple) using ngModel** (browser)
9. `old-tgg-9` **should deselect a selected toggle when clicked again (type = single, nullable by default)** (browser)
10. `old-tgg-10` **should deselect the last selected toggle when clicked again (type = multiple, nullable by default)** (browser)
11. `old-tgg-11` **should not deselect a selected toggle when nullable is false (type = single)** (browser)
12. `old-tgg-12` **should not deselect the last selected toggle when nullable is false (type = multiple)** (browser)

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-form.manual.spec.ts

1. `old-tgg-13` **1. should sparta selected by default.** (browser)
   The title runs over several lines: "1. should sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. click on sparta should not unselect sparta.", "4. click on syracuse should unselect sparta and select syracuse".

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-multiple-nullable.manual.spec.ts

1. `old-tgg-14` **1. should have no city selected by default.** (browser)
   The title runs over several lines: "1. should have no city selected by default.", "2. should have toggle-group with role=group and 4 buttons all toggled off.", "3. click on sparta should select sparta.", "4. click on syracuse should keep sparta selected and select syracuse", "5. click on athens should keep sparta, syracuse selected and select athens", "6. click on syracuse should unselect syracuse, but keep sparta and athens selected", "7. click on set-to-syracuse button should unselect all others but syracuse".
2. `old-tgg-15` **1. should have no city selected by default.** (browser)
   The title runs over several lines: "1. should have no city selected by default.", "2. should have toggle-group with role=group and 4 buttons all toggled off.", "3. tab to and space on sparta should select sparta.", "4. tab to and enter on syracuse should keep sparta selected and select syracuse", "5. tab to and space on athens should keep sparta, syracuse selected and select athens", "6. tab to and enter on syracuse should unselect syracuse, but keep sparta and athens selected", "7. tab to and space on set-to-syracuse button should unselect all others but syracuse".

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-multiple.manual.spec.ts

1. `old-tgg-16` **1. should have sparta selected by default.** (browser)
   The title runs over several lines: "1. should have sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. click on sparta should not unselect sparta.", "4. click on syracuse should keep sparta selected and select syracuse", "5. click on athens should keep sparta, syracuse selected and select athens", "6. click on syracuse should unselect syracuse, but keep sparta and athens selected", "7. click on set-to-syracuse button should unselect all others but syracuse", "8. click on syracuse should not unselect syracuse".
2. `old-tgg-17` **1. should have sparta selected by default.** (browser)
   The title runs over several lines: "1. should have sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. tab to and space on sparta should select sparta.", "4. tab to and enter on syracuse should keep sparta selected and select syracuse", "5. tab to and space on athens should keep sparta, syracuse selected and select athens", "6. tab to and enter on syracuse should unselect syracuse, but keep sparta and athens selected", "7. tab to and space on set-to-syracuse button should unselect all others but syracuse", "8. tab to and enter syracuse should not unselect syracuse".

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-single--dynamic-options.manual.spec.ts

1. `old-tgg-18` **1. should sparta selected by default.** (browser)
   The title runs over several lines: "1. should sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. click on sparta should not unselect sparta.", "4. click on syracuse should unselect sparta and select syracuse", "5. click on athens should unselect syracuse and select athens", "6. click on set-to-syracuse button should unselect athens and select syracuse", "7. click on syracuse should not unselect syracuse", "8. click on add piraeus should dynamically add the city", "9. click on piraeus should unselect syracuse and select piraeus", "10. click on piraeus should not unselect piraeus".
2. `old-tgg-19` **1. should sparta selected by default.** (browser)
   The title runs over several lines: "1. should sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. tab to and space on sparta should not unselect sparta.", "4. tab to and enter on syracuse should unselect sparta and select syracuse", "5. tab to and space on athens should unselect syracuse and select athens", "6. tab to and enter on set-to-syracuse button should unselect athens and select syracuse", "7. tab to and space on syracuse should not unselect syracuse", "8. tab to and enter on add piraeus should dynamically add the city", "9. tab to and space on piraeus should unselect syracuse and select piraeus", "10. tab to and enter on piraeus should not unselect piraeus".

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-single-nullable.manual.spec.ts

1. `old-tgg-20` **1. should have no city selected by default.** (browser)
   The title runs over several lines: "1. should have no city selected by default.", "2. should have toggle-group with role=group and 4 buttons all toggled off.", "3. click on sparta should select sparta.", "4. click on syracuse should unselect sparta and select syracuse", "5. click on athens should unselect syracuse and select athens", "6. click on set-to-syracuse button should unselect athens and select syracuse".
2. `old-tgg-21` **1. should have no city selected by default.** (browser)
   The title runs over several lines: "1. should have no city selected by default.", "2. should have toggle-group with role=group and 4 buttons all toggled off.", "3. tab to and space on sparta should select sparta.", "4. tab to and enter on syracuse should unselect sparta and select syracuse", "5. tab to and space on athens should unselect syracuse and select athens", "6. tab to and enter on set-to-syracuse button should unselect athens and select syracuse".

### apps/ui-e2e/src/toggle-group/toggle--toggle-group-single.manual.spec.ts

1. `old-tgg-22` **1. should sparta selected by default.** (browser)
   The title runs over several lines: "1. should sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. click on sparta should not unselect sparta.", "4. click on syracuse should unselect sparta and select syracuse", "5. click on athens should unselect syracuse and select athens", "6. click on set-to-syracuse button should unselect athens and select syracuse", "7. click on syracuse should not unselect syracuse".
2. `old-tgg-23` **1. should sparta selected by default.** (browser)
   The title runs over several lines: "1. should sparta selected by default.", "2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on.", "3. tab to and space on sparta should not unselect sparta.", "4. tab to and enter on syracuse should unselect sparta and select syracuse", "5. tab to and space on athens should unselect syracuse and select athens", "6. tab to and enter on set-to-syracuse button should unselect athens and select syracuse", "7. tab to and space on syracuse should not unselect syracuse".

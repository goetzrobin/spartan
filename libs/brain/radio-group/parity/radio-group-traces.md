# Radio group traces

Sources, each test listed once:

- Base UI `packages/react/src/radio`, commit 37df60d (v1.10.0). Ids `rdo-<n>`.
- Base UI `packages/react/src/radio-group`, commit 37df60d (v1.10.0). Ids `rg-<n>`.
- ng-primitives `packages/ng-primitives/radio`, commit 9c4c57d. Ids `ngrg-<n>`. Its radio items and radio group are one package with one set of tests.
- Our own Angular traces: ids `ng-rg-<n>`.
- 1.x tests of the radio group, commit 1018df53. Ids `old-rad-<n>`, in the last part.

The radio group (`libs/brain/radio-group`) is the `brnRadioGroup` directive with `role="radiogroup"` and `brn-radio` items. Each item renders a visually hidden native `<input type="radio">` that shares the group's `name`, so focus, arrow keys, the tab stop, `required` and native form data are the browser's own radio behaviour. The group has a `value` input that is also the start value (a `linkedSignal`), `valueChange` and `change` outputs, `disabled`, `required`, `name` and `aria-invalid`, and it is a `ControlValueAccessor` that gets its form state from `BrnFieldControl`. An item has `value`, `disabled`, `required`, `id` and the ARIA inputs, and puts `data-checked` and `data-disabled` on its host. There is no orientation, no readOnly, no Indicator part with its own state and no `compareWith`; the helm indicator is styled from the item's `data-checked`.

Each note holds the layer and one status:

- **covered**: a spartan test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. When ours behaves differently, the note says so.
- **missing feature**: upstream has an API or behaviour we do not have.
- **react-only**: the test is about React (render props, refs, `inputRef`, prop forwarding). Out of the total.
- **not applicable**: the behaviour belongs to another part of the stack in Angular. Out of the total.

Every test here is a browser test.

Spec files: `brain` is `libs/brain/radio-group/src/lib/brn-radio.spec.ts`, `helm a11y` is `libs/helm/radio-group/src/lib/__tests__/hlm-radio-group-a11y.spec.ts`, `helm form` is `libs/helm/radio-group/src/lib/__tests__/hlm-radio-group-form.spec.ts`, `e2e` is `apps/ui-e2e/src/radio-group/radio-group.spec.ts`. The two e2e tests have long titles; `e2e clicks` is the one that starts "1. should display default version. 2. should update based on click of outside button", `e2e keyboard` is the one that starts "1. should display default version. 2. should focus first radio when tabbed in", and `e2e label` is "should check the option when clicking the label".

A family (`it.each`, `describe.each`) is one line.

# Base UI radio tests

## RadioRoot.test.tsx

1. `rdo-1` **describeConformance in RadioRoot.test.tsx** (react-only: ref type and render prop)
2. `rdo-2` **sets checked and unchecked data attributes** (browser; gap)
   The item host has `data-checked="true"` or `"false"`; no test reads it.
3. `rdo-3` **does not forward `value` prop** (react-only: React prop forwarding)
4. `rdo-4` **allows `null` value** (browser; gap)
   `value` is typed `T`, so `null` is allowed; no test.
5. `rdo-5` **associates `id` with the native button when `nativeButton=true`** (browser; gap)
   The `id` input goes on the native input; no test reads it.
6. `rdo-6` **sets `aria-labelledby` from a sibling label associated with the hidden input** (browser; covered)
   e2e label. The input is a real radio, so a `label[for]` names it without `aria-labelledby`.
7. `rdo-7` **updates fallback `aria-labelledby` when the hidden input id changes** (browser; gap)
8. `rdo-8` **prefers `aria-label` over an associated label** (browser; gap)
   The `aria-label` input goes on the native input, where it wins over a label.
9. `rdo-9` **prefers a render element's `aria-label` over an associated label** (react-only: render prop)

### prop: onClick

1. `rdo-10` **propagates a single click event to ancestors per user click (nativeButton=%s)** (browser; gap)
   Ours stops the click of the native input, so an ancestor sees only the click on the item. No test counts them.
2. `rdo-11` **does not propagate to ancestors when stopPropagation() is called (nativeButton=%s)** (browser; gap)
3. `rdo-12` **does not propagate a click to ancestors when selecting with arrow keys** (browser; gap)
   The browser fires a click on the radio an arrow key selects; ours stops it at the input. No test.

### prop: disabled

1. `rdo-13` **uses aria-disabled instead of HTML disabled** (browser; gap)
   Ours sets both `disabled` and `aria-disabled` on the native input, so a disabled radio cannot take focus.
2. `rdo-14` **does not acquire the field focused state when focused programmatically** (browser; missing feature)
   We have no `data-focused`.
3. `rdo-15` **tabs to the first enabled radio when the checked native button is disabled** (browser; gap)
   The browser does this for native radios; no test disables the checked one.
4. `rdo-16` **moves the tab stop as radios become available or unavailable** (browser; gap)

### prop: readOnly

1. `rdo-17` **acquires the field focused state on focus** (browser; missing feature)
   We have no `readOnly` and no `data-focused`.

## RadioIndicator.test.tsx

We have no Indicator part with its own state. The helm indicator is always rendered and styled from the item's `data-checked`.

1. `rdo-18` **describeConformance in RadioIndicator.test.tsx** (react-only: ref type and render prop)
2. `rdo-19` **should remove the indicator when there is no exit animation defined** (browser; missing feature)
3. `rdo-20` **should remove the indicator when the animation finishes** (browser; missing feature)
4. `rdo-21` **triggers enter animation via data-starting-style when mounting** (browser; missing feature)
5. `rdo-22` **applies data-ending-style before unmount** (browser; missing feature)

# Base UI radio group tests

## RadioGroup.test.tsx

1. `rg-1` **describeConformance in RadioGroup.test.tsx** (react-only: ref type and render prop)

### extra props

1. `rg-2` **can override the built-in attributes** (react-only: React prop spreading onto the root element)

### prop: id

1. `rg-3` **is forwarded to the root element** (react-only: React prop forwarding; the group is a directive on the consumer's own element)

### prop: onValueChange

1. `rg-4` **should call onValueChange when an item is clicked** (browser; covered)
   e2e clicks. The story prints the value the group reports.
2. `rg-5` **should report keyboard modifier event properties when calling onCheckedChange** (browser; missing feature)
   `valueChange` carries only the value; `change` carries the item and the value, not the event.
3. `rg-6` **should select an item with Space on keyup** (browser; gap)
   The browser selects a native radio on Space; no test.
4. `rg-7` **should not select an item with Enter** (browser; gap)
   The browser does not select a native radio on Enter; no test.
5. `rg-8` **does not change state when canceled via a root click** (browser; missing feature)
   A change cannot be cancelled.
6. `rg-9` **does not change state when canceled via a hidden input click** (browser; missing feature)
7. `rg-10` **does not change state when canceled via arrow key navigation** (browser; missing feature)

### prop: disabled

1. `rg-11` **should have the `aria-disabled` attribute** (browser; gap)
   Ours puts `disabled` and `aria-disabled` on each native input, not on the group.
2. `rg-12` **should not have the aria attribute when `disabled` is not set** (browser; gap)
3. `rg-13` **should not change its state when clicked** (browser; covered)
   brain: "should disable the radio button when disabled is true (reactive forms)". Every input is disabled.
4. `rg-14` **is not a tab stop when the whole group is disabled** (browser; gap)
   Disabled native radios are skipped by Tab; no test.
5. `rg-15` **lets a tabIndex prop override the disabled group tab index** (browser; missing feature)
   The group has no `tabIndex` input.

### prop: readOnly

1. `rg-16` **should have the `aria-readonly` attribute** (browser; missing feature)
   We have no `readOnly` input.
2. `rg-17` **should not have the aria attribute when `readOnly` is not set** (browser; missing feature)
3. `rg-18` **should not change its state when clicked** (browser; missing feature)

### root tests

1. `rg-19` **should update its state if the underlying input is toggled** (browser; covered)
   e2e clicks. Our input is the radio; a click on it selects the item.
2. `rg-20` **should place the style hooks on the root and subcomponents** (browser; gap)
   `data-checked` and `data-disabled` are on the items; the group has the form state hooks. No test reads them.
3. `rg-21` **should set the name attribute on each radio input** (browser; gap)
   Each native input gets the group's `name`; no test reads it.

### inputRef

1. `rg-22` **points inputRef to the checked radio input when present** (react-only: `inputRef`)
2. `rg-23` **allows reading inputRef.current in an effect** (react-only: `inputRef` and effects)
3. `rg-24` **supports inputRef as a function** (react-only: `inputRef`)
4. `rg-25` **does not detach a stable inputRef callback on unrelated re-renders** (react-only: `inputRef` and re-renders)
5. `rg-26` **transfers the current input when the object inputRef changes** (react-only: `inputRef`)
6. `rg-27` **detaches the previous callback inputRef when it changes (cleanup: %s)** (react-only: `inputRef`)
7. `rg-28` **cleans up inputRef bindings when selecting, clearing, and unmounting** (react-only: `inputRef`)
8. `rg-29` **detaches inputRef when an initially disabled radio is enabled and then unmounted** (react-only: `inputRef`)
9. `rg-30` **skips disabled radios when assigning inputRef** (react-only: `inputRef`)
10. `rg-31` **points inputRef to the first radio input when nativeButton wraps a button** (react-only: `inputRef`)
11. `rg-32` **keeps inputRef pointing to the first radio when the value is cleared** (react-only: `inputRef`)
12. `rg-33` **detaches inputRef when its current radio unmounts** (react-only: `inputRef`)
13. `rg-34` **detaches inputRef when a radio selected after mount unmounts** (react-only: `inputRef`)

### native form data

1. `rg-35` **should return null when no radio is selected (matching native behavior)** (browser; gap)
   Ours uses native radios, so the form data is the browser's; no test.
2. `rg-36` **should return null in form data when no radio is selected** (browser; gap)
3. `rg-37` **should include selected radio value in form data** (browser; gap)

### keyboard

1. `rg-38` **should automatically select radio upon navigation** (browser; covered)
   e2e keyboard.
2. `rg-39` **does not select on refocus after an ignored arrow (%s)** (browser; gap)
3. `rg-40` **moves focus with arrow keys and Tab (direction: ltr, rtl)** (browser; covered)
   e2e keyboard. Left to right only; the group sets `dir` from `Directionality`, and no test runs right to left.
4. `rg-41` **when Shift is pressed arrow keys move focus normally** (browser; gap)

### item removal

1. `rg-42` **moves the tab stop to the checked radio when the highlighted radio is removed** (browser; gap)

### prop: value

1. `rg-43` **moves the tab stop to the checked radio when the value changes from outside the group** (browser; covered)
   e2e keyboard. A button outside sets the value, and Shift+Tab lands on the new checked radio.
2. `rg-44` **moves the tab stop to a newly mounted checked radio that replaces the $name radio** (browser; gap)
3. `rg-45` **keeps the tab stop on the focused radio when the value changes** (browser; gap)

### style hooks

1. `rg-46` **should apply data-checked and data-unchecked to radio root and indicator** (browser; gap)
   Ours is `data-checked="true"` or `"false"` on the item; no test reads it.
2. `rg-47` **does not forward `value` prop** (react-only: React prop forwarding)
3. `rg-48` **sets tabIndex=0 to the correct element initially** (browser; covered)
   brain: "should focus the first radio when tabbing into a group reset to no selected value". The checked radio takes the focus first.

### with native label

1. `rg-49` **associates implicitly** (browser; gap)
2. `rg-50` **associates explicitly** (browser; covered)
   e2e label.

### Field

`BrnField` is the Field. It has no `disabled` or `name` input. Validation is Angular forms' job (validators and `updateOn`). We have no `data-focused`; the CDK focus monitor puts `cdk-focused` classes on the item.

1. `rg-51` **passes the `name` prop to the radio input** (browser; gap)
   The group's `name` input reaches every native input; no test.
2. `rg-52` **is removed when the focused group becomes disabled** (browser; missing feature)
   We have no `data-focused`.
3. `rg-53` **is removed when the focused group unmounts** (browser; missing feature)
4. `rg-54` **is kept when a previously focused radio unmounts after focus moves to a sibling** (browser; missing feature)
5. `rg-55` **is removed when the focused radio unmounts but its group remains** (browser; missing feature)
6. `rg-56` **is not acquired when focus lands on a disabled radio** (browser; missing feature)
7. `rg-57` **is not reacquired when a radio disabled while focused is refocused** (browser; missing feature)
8. `rg-58` **is reacquired when a radio that kept focus while disabled is re-enabled** (browser; missing feature)
9. `rg-59` **is not acquired when a radio inherits disabled from Field.Item** (browser; missing feature)
10. `rg-60` **is reacquired when an arrow key moves focus from a disabled radio to an enabled sibling** (browser; missing feature)
11. `rg-61` **should receive disabled prop from Field.Root** (browser; missing feature)
    `BrnField` has no `disabled` input.
12. `rg-62` **should receive name prop from Field.Root** (browser; missing feature)
    `BrnField` has no `name` input.
13. `rg-63` **revalidates when the controlled value changes externally** (browser; not applicable)
    Angular forms runs the validators.
14. `rg-64` **Field.Label associates implicitly** (browser; gap)
    The group is not a labelable control of `BrnField`; no test.
15. `rg-65` **Field.Label associates explicitly** (browser; gap)
16. `rg-66` **links the group and individual radios** (browser; covered)
    helm form: "propagates description/error ids to the radio group". The ids go on the group only.
17. `rg-67` **onSubmit** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`.
18. `rg-68` **onBlur validates only when focus leaves the group** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`. The group reports a touch on `focusout`.

### Fieldset

1. `rg-69` **keeps inputRef available after an ancestor fieldset is enabled** (react-only: `inputRef`)
2. `rg-70` **labels the radio group from the fieldset legend** (browser; missing feature)
   We have no Fieldset part.
3. `rg-71` **updates label precedence without retaining replaced or unmounted IDs** (browser; missing feature)

### Form

1. `rg-72` **submits to an external form when `form` is provided** (browser; missing feature)
   We have no `form` input.
2. `rg-73` **triggers native HTML validation on submit** (browser; gap)
   `required` goes on the native inputs, so the browser validates; no test.
3. `rg-74` **submits null to onFormSubmit when no radio is selected** (browser; missing feature)
   We have no Form part with `onFormSubmit`.
4. `rg-75` **unblocks submission after every radio in the group unmounts** (browser; missing feature)
5. `rg-76` **runs the custom validator after every radio in the group unmounts** (browser; missing feature)
6. `rg-77` **excludes a disabled selected radio from onFormSubmit to match native form data** (browser; missing feature)
7. `rg-78` **includes a selected radio again when it is re-enabled before form submission** (browser; missing feature)
8. `rg-79` **excludes an initially disabled selected radio from onFormSubmit to match native form data** (browser; missing feature)
9. `rg-80` **projects an enabled selected radio, matching native form data** (browser; missing feature)
10. `rg-81` **excludes a radio disabled through an ancestor fieldset disabled to match native form data** (browser; missing feature)
11. `rg-82` **includes a selected radio after its ancestor fieldset is enabled** (browser; missing feature)
12. `rg-83` **omits a radio associated to another form via the `form` prop** (browser; missing feature)
13. `rg-84` **includes a context-portaled radio without native form association in onFormSubmit** (browser; missing feature)
14. `rg-85` **includes a group fully portaled outside the form element in onFormSubmit** (browser; missing feature)
15. `rg-86` **submits null when the selected radio in a required group is disabled, matching native validity** (browser; missing feature)
16. `rg-87` **clears required validation when a value is selected** (browser; gap)
    The browser clears `required` on a native radio group once one is checked; no test.
17. `rg-88` **validates when inputRef is a function** (react-only: `inputRef`)
18. `rg-89` **focuses the first enabled radio when all radios start disabled** (browser; missing feature)
    We have no Form that focuses the invalid control.
19. `rg-90` **validates and focuses the first radio after its ancestor fieldset is enabled** (browser; missing feature)
20. `rg-91` **clears external errors on change** (browser; missing feature)
    We have no Form part with external errors.
21. `rg-92` **appends the id attribute of the error to aria-describedby of individual radios** (browser; gap)
    Ours puts the error id on the group, not on each radio (helm form).

# ng-primitives radio tests

`ngpRadioGroup` has `value`, a separate `defaultValue`, `orientation`, `compareWith` and its own roving focus. Ours leaves focus and arrow keys to the native radios. Forms tests are real Angular traces.

## radio-component.test.ts

1. `ngrg-1` **renders with initial unselected state** (browser; covered)
   e2e clicks. After Reset no radio is checked.
2. `ngrg-2` **selects an item on click** (browser; covered)
   e2e clicks.
3. `ngrg-3` **moves selection when a different item is clicked** (browser; covered)
   e2e clicks.
4. `ngrg-4` **does not select a disabled item on click** (browser; covered)
   e2e clicks.

## radio-forms.test.ts

### template-driven forms

1. `ngrg-5` **reflects the initial [(ngModel)] value** (browser; gap)
2. `ngrg-6` **binds with [(ngModel)] two-way on selection** (browser; gap)

### reactive forms

1. `ngrg-7` **reflects the initial form control value** (browser; gap)
2. `ngrg-8` **updates the form control on click and the DOM on setValue** (browser; gap)
3. `ngrg-9` **reflects the disabled state from the form control** (browser; covered)
   brain: "should disable the radio button when disabled is true (reactive forms)".
4. `ngrg-10` **does not allow selection while the form control is disabled** (browser; gap)
5. `ngrg-11` **does not roam focus with the keyboard while the form control is disabled** (browser; gap)
   Disabled native radios cannot take focus; no test.
6. `ngrg-12` **marks the control as touched on focusout** (browser; gap)
   The group reports a touch on `focusout`; no test.
7. `ngrg-13` **clears the selection when the control is reset** (browser; gap)
8. `ngrg-14` **gives the tab stop to the item writeValue checked** (browser; gap)
   brain sets the value through the `value` input, not through a form.
9. `ngrg-15` **does not loop writeValue back through onChange (regression)** (browser; gap)

## radio-primitive.test.ts

### roles & attributes

1. `ngrg-16` **should set role="radiogroup" on the container** (browser; gap)
2. `ngrg-17` **should set role="radio" on each item** (browser; covered)
   brain: "should focus the first radio when tabbing into a group reset to no selected value". It finds the native radios by role.
3. `ngrg-18` **should set to horizontal orientation by default** (browser; missing feature)
   We have no `orientation`.
4. `ngrg-19` **should set to vertical orientation** (browser; missing feature)
5. `ngrg-20` **should set data-disabled when the group is disabled** (browser; gap)
   Each item gets `data-disabled`; the group itself does not.
6. `ngrg-21` **should apply a generated id by default** (browser; gap)
   Each item and its input get a generated id; no test.
7. `ngrg-22` **should reflect a custom id** (browser; gap)

### selection

1. `ngrg-23` **should not select any item by default** (browser; gap)
2. `ngrg-24` **should select an item when clicked** (browser; covered)
   e2e clicks.
3. `ngrg-25` **should move selection to another item when clicked** (browser; covered)
   e2e clicks.
4. `ngrg-26` **should not re-emit when the already-selected item is clicked** (browser; gap)
   `select()` returns early for the current value; no test.
5. `ngrg-27` **should reflect the selected item when the value input is set** (browser; covered)
   brain: "should focus the first radio when tabbing into a group reset to no selected value".
6. `ngrg-28` **should start selected from defaultValue in uncontrolled mode** (browser; gap)
   Our `value` input is the start value.
7. `ngrg-29` **should not drift a controlled value on interaction** (browser; missing feature)
   Ours updates itself on a click whatever the binding does; there is no controlled mode.
8. `ngrg-30` **should compare object values with a custom compareWith** (browser; missing feature)
   We compare with `===`.

### focus behaviour

1. `ngrg-31` **should select an item when it receives focus** (browser; gap)
   Ours selects on arrow keys and clicks, as native radios do; focus alone does not select.
2. `ngrg-32` **should not select a disabled item when it receives focus** (browser; gap)

### keyboard navigation

1. `ngrg-33` **should navigate with ArrowRight in horizontal orientation** (browser; covered)
   e2e keyboard.
2. `ngrg-34` **should navigate with ArrowLeft in horizontal orientation** (browser; covered)
   e2e keyboard.
3. `ngrg-35` **should navigate with ArrowDown in vertical orientation** (browser; covered)
   e2e keyboard.
4. `ngrg-36` **should navigate with ArrowUp in vertical orientation** (browser; covered)
   e2e keyboard.
5. `ngrg-37` **should jump to the first and last items with Home and End** (browser; missing feature)
   Native radios ignore Home and End.
6. `ngrg-38` **should skip disabled items during navigation** (browser; covered)
   e2e keyboard.
7. `ngrg-39` **should not select via click when the group is disabled** (browser; gap)
8. `ngrg-40` **should not navigate when the group is disabled** (browser; gap)
9. `ngrg-41` **should wrap to the first item past the last (ArrowRight)** (browser; gap)
   e2e keyboard wraps with ArrowDown; native radios wrap with ArrowRight too.
10. `ngrg-42` **should wrap to the last item before the first (ArrowLeft)** (browser; gap)
11. `ngrg-43` **should ignore vertical keys in horizontal orientation** (browser; missing feature)
    We have no `orientation`; native radios take all four arrows.
12. `ngrg-44` **should ignore horizontal keys in vertical orientation** (browser; missing feature)

### direction (RTL)

1. `ngrg-45` **should move to the next item on ArrowLeft in horizontal RTL** (browser; gap)
   The group sets `dir` from `Directionality`; no test runs right to left.
2. `ngrg-46` **should move to the previous item on ArrowRight in horizontal RTL** (browser; gap)

### multiple groups

1. `ngrg-47` **should keep selection isolated between independent groups** (browser; gap)
   Each group gets its own generated `name`; no test.

### directive API

1. `ngrg-48` **should select and emit via the select() method** (browser; gap)
   `select(radio, value)` is public; no test.
2. `ngrg-49` **should dedupe repeated setValue calls but emit on change** (browser; gap)

### roving focus

1. `ngrg-50` **should set tabindex="0" on the selected item and "-1" on others** (browser; covered)
   brain: "should focus the first radio when tabbing into a group reset to no selected value". The browser gives the tab stop to the checked native radio.
2. `ngrg-51` **should not change the value when tabbing into a group with a checked item** (browser; covered)
   e2e keyboard.
3. `ngrg-52` **should move the tab stop when the value changes programmatically** (browser; covered)
   e2e keyboard.
4. `ngrg-53` **should keep the tab stop off a checked item that is disabled** (browser; gap)
5. `ngrg-54` **should leave the tab stop on the first item when nothing is checked** (browser; covered)
   brain: "should focus the first radio when tabbing into a group reset to no selected value".
6. `ngrg-55` **should keep the tab stop on the focused item while roving away from the checked item** (browser; gap)
7. `ngrg-56` **should give the tab stop to a checked item that renders after the group** (browser; gap)
8. `ngrg-57` **should keep the tab stop where it was when the value is cleared** (browser; gap)
   Ours moves the tab stop to the first radio when the value is cleared (brain), as native radios do.
9. `ngrg-58` **should give each sibling group its own tab stop** (browser; gap)
10. `ngrg-59` **should update orientation and sync roving focus when setOrientation is called** (browser; missing feature)
    We have no `orientation`.
11. `ngrg-60` **should stop roving focus navigation when setDisabled is called** (browser; gap)
    `setDisabledState` disables every native input; no test reads the keys.

### disabled items

1. `ngrg-61` **should expose data-disabled and block selection on a disabled item** (browser; covered)
   e2e clicks.
2. `ngrg-62` **should expose aria-disabled reflecting the item disabled state** (browser; gap)
   The native input gets `aria-disabled`; no test reads it.
3. `ngrg-63` **should mark every item disabled when the group is disabled** (browser; covered)
   brain: "should disable the radio button when disabled is true (reactive forms)".
4. `ngrg-64` **should follow the group disabled state as it changes** (browser; gap)
5. `ngrg-65` **should keep an item disabled when only the item is disabled** (browser; gap)
6. `ngrg-66` **should throw when a radio item has no value** (browser; gap)
   `value` is a required input, so Angular throws NG0950 when it is read; no test.

### indicator

1. `ngrg-67` **should mirror the checked and disabled state of its item** (browser; missing feature)
   We have no Indicator part with its own state.
2. `ngrg-68` **should mirror the group disabled state** (browser; missing feature)
3. `ngrg-69` **should honour a custom compareWith when computing checked** (browser; missing feature)

## radio-signal-forms.test.ts

1. `ngrg-70` **reflects the initial field value** (browser; gap)
2. `ngrg-71` **updates the model on click and the DOM on a model change** (browser; gap)
3. `ngrg-72` **reflects the disabled state from the field** (browser; gap)
4. `ngrg-73` **does not allow selection while the field is disabled** (browser; gap)
5. `ngrg-74` **does not roam focus with the keyboard while the field is disabled** (browser; gap)
6. `ngrg-75` **marks the field as touched on focusout** (browser; gap)
7. `ngrg-76` **reports validation errors from the field** (browser; gap)

# Our own Angular traces

1. `ng-rg-1` **the group announces aria-invalid only once the error state matcher reports it** (browser; covered)
   helm a11y: "announces invalid only once the error state matcher reports it".
2. `ng-rg-2` **an aria-invalid input on the group wins over the form state** (browser; covered)
   helm a11y: "lets the consumer override aria-invalid".
3. `ng-rg-3` **the group keeps the consumer's aria-describedby** (browser; covered)
   helm a11y: "keeps the consumer provided aria-describedby".
4. `ng-rg-4` **tabbing into a group with no value lands on the first enabled radio** (browser; covered)
   brain: "should focus the first enabled radio when tabbing into a reset group with a disabled first radio".

## 1.x

Every 1.x test of the radio group, once, under its spec file, with its title word for word. The radio group is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/radio-group/src/lib/brn-radio.spec.ts

1. `old-rad-1` **should focus the first radio when tabbing into a group reset to no selected value** (browser)
2. `old-rad-2` **should focus the first enabled radio when tabbing into a reset group with a disabled first radio** (browser)
3. `old-rad-3` **should disable the radio button when disabled is true (reactive forms)** (browser)

<!-- prettier-ignore -->
### libs/helm/radio-group/src/lib/__tests__/hlm-radio-group-a11y.spec.ts

1. `old-rad-4` **announces invalid only once the error state matcher reports it** (browser)
2. `old-rad-5` **lets the consumer override aria-invalid** (browser)
3. `old-rad-6` **keeps the consumer provided aria-describedby** (browser)

<!-- prettier-ignore -->
### libs/helm/radio-group/src/lib/__tests__/hlm-radio-group-form.spec.ts

1. `old-rad-7` **propagates description/error ids to the radio group** (browser)

### apps/ui-e2e/src/radio-group/radio-group.spec.ts

1. `old-rad-8` **1. should display default version.** (browser)
   The title runs over several lines: "1. should display default version.", "2. should update based on click of outside button setting to 16.0.0.", "3. should uncheck all checked radios when reset to none.", "4. should check correct version when clicked on 15.8.0 radio", "5. should not change when clicked on disabled radio".
2. `old-rad-9` **1. should display default version.** (browser)
   The title runs over several lines: "1. should display default version.", "2. should focus first radio when tabbed in.", "3. should jump to next button when tabbed out and set version correctly when enter is hit on it", "4. should jump to newly selected radio when focus moved back to group", "5. should move checked radio with up and down arrows.", "6. should move checked radio with left and right arrows.", "5. should not move to disabled radio".
3. `old-rad-10` **should check the option when clicking the label** (browser)

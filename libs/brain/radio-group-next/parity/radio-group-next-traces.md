# Radio group (next) traces

The inventory of `radio-group-next`, the rewrite of the radio group on the explicit-state architecture
(`libs/brain/radio-group-next`, `libs/helm/radio-group-next`, on the shared form control of
`libs/brain/form-control-next` and the shared roving focus of `libs/brain/composite-next`). Sources, each test
listed once:

- Base UI `packages/react/src/radio`, commit c89b313. Ids `rdo-<n>`.
- Base UI `packages/react/src/radio-group`, commit c89b313. Ids `rg-<n>`.
- ng-primitives `packages/ng-primitives/radio`, commit 9c4c57d. Ids `ngrg-<n>`. Its radio items and radio group are one package with one set of tests.
- Our own Angular traces: ids `ng-rg-<n>`.
- 1.x tests of the radio group, commit 1018df53. Ids `old-rad-<n>`, in the last part.

This file is named `radio-group-next-traces.md` because `libs/brain/radio-group/parity/radio-group-traces.md`
already holds the inventory of the 1.x radio group and an inventory is found by its file name.

The group is the `brnRadioGroup` directive (`role="radiogroup"`). It is the form control: the value, disabled,
read-only, touched, focus and label state live in the form control model (`BrnFormControl`), and the arrow keys and
the tab stop are the composite's (`BrnCompositeRoot`). `value` is controlled, `defaultValue` is the start value,
`valueChange` emits the value and `valueChangeDetails` the cancelable details; `compareWith` decides which radio a
value checks. The group model (`model/brn-radio-group-model.ts`) holds two things: whether an arrow key is down, so
that the radio that takes the focus next is selected (`resting`, `navigating`), and which radio holds the focus,
so that the focused state is dropped when that radio is disabled.

A radio is `brn-radio` (a component that renders a native `<button role="radio">` and a hidden
`<input type="radio">` that carries the group's `name`, submits and validates natively) or, for a styled radio, the
`brnRadioRoot` directive with `brnRadioButton` and `brn-radio-input`. `brnRadioIndicator` carries the state of its
radio and `data-starting-style` / `data-ending-style`; `*brnRadioIndicatorPresence` keeps it out of the DOM while
the radio is unchecked and through its exit animation, as Base UI's Indicator without `keepMounted`. The radio model
(`model/brn-radio-model.ts`) holds that presence (`configuring`, `unchecked`, `entering`, `checked`, `leaving`).

Each note holds the layer and one status:

- **covered**: a test of the rewrite proves it and carries the id as a tag. The spec follows.
- **waits for a fix**: the Field, Fieldset and Form parts are `libs/brain/field-next` (`brnField`, `brnFieldItem`,
  `brnFieldLabel`, `brnFieldDescription`, `brnFieldError`, `brnFieldset`, `form[brnForm]`) and the group registers
  with the field above it through `BrnFieldBinding`. The upstream test is ported with its tag and fails today; the
  note names the spec and what is missing. Not in the total until the test passes and the note says covered.
- **react-only**: the test is about React (render props, refs, `inputRef`, prop forwarding). Out of the total.
- **not applicable**: the behaviour belongs to another part of the stack in Angular, or is a recorded deliberate
  difference. The reason follows. Out of the total.

Spec files, all in `libs/brain/radio-group-next/src/lib` unless a path is given: `base-ui radio` is
`brn-radio-base-ui.spec.ts`, `base-ui indicator` is `brn-radio-indicator-base-ui.spec.ts`, `base-ui` is
`brn-radio-group-base-ui.spec.ts`, `base-ui keyboard` is `brn-radio-group-base-ui-keyboard.spec.ts`, `base-ui form`
is `brn-radio-group-base-ui-form.spec.ts`, `base-ui submit` is `brn-radio-group-base-ui-submit.spec.ts`, `ngp` is
`brn-radio-group-ng-primitives.spec.ts`, `ngp keyboard` is `brn-radio-group-ng-primitives-keyboard.spec.ts`, `ngp roving` is `brn-radio-group-ng-primitives-roving.spec.ts`, `ngp forms`
is `brn-radio-group-ng-primitives-forms.spec.ts`, `1.x` is `brn-radio-group-1x.spec.ts`, `field` is `brn-radio-group-field.spec.ts`, `server` is
`brn-radio-group.server.spec.ts`, `helm` is `libs/helm/radio-group-next/src/lib/hlm-radio-group.spec.ts` and `e2e` is
`apps/ui-e2e/src/radio-group-next/radio-group-next.spec.ts`. The two models have their own tables,
`model/brn-radio-group-transition-table.spec.ts` and `model/brn-radio-transition-table.spec.ts`, and the form control
has `libs/brain/form-control-next/src/lib/model/brn-form-control-transition-table.spec.ts`.

A family (`it.each`, `describe.each`) is one line. The Base UI Form tests that submit through `onFormSubmit`
(rg-74 to rg-86) are covered by their native half: the same radios in a native `<form>`, read with `FormData`,
which is what those tests compare against ("to match native form data"). The Form part itself (`form[brnForm]`
and its `(formSubmit)` values) is in `field`: rg-76, rg-84, rg-85, rg-89 to rg-91.

# Base UI radio tests

## RadioRoot.test.tsx

1. `rdo-1` **describeConformance in RadioRoot.test.tsx** (react-only: ref type and render prop)
2. `rdo-2` **sets checked and unchecked data attributes** (browser; covered)
   base-ui radio.
3. `rdo-3` **does not forward `value` prop** (react-only: React prop forwarding)
4. `rdo-4` **allows `null` value** (browser; covered)
   base-ui radio.
5. `rdo-5` **associates `id` with the native button when `nativeButton=true`** (browser; covered)
   base-ui radio. Ours is always the native button case: the `id` is on the button, which a `label[for]` targets, and the hidden input has none.
6. `rdo-6` **sets `aria-labelledby` from a sibling label associated with the hidden input** (browser; covered)
   base-ui radio. Ours is always a native button, and for a native button Base UI sets no fallback `aria-labelledby` either (`useAriaLabelledBy`, `enableFallback = !nativeButton`): the `label[for]` names the button natively. The test reads `button.labels` and the accessible name.
7. `rdo-7` **updates fallback `aria-labelledby` when the hidden input id changes** (browser; covered)
   base-ui radio. As rdo-6: the native label association follows the `id`.
8. `rdo-8` **prefers `aria-label` over an associated label** (browser; covered)
   base-ui radio.
9. `rdo-9` **prefers a render element's `aria-label` over an associated label** (react-only: render prop)

### prop: onClick

1. `rdo-10` **propagates a single click event to ancestors per user click (nativeButton=%s)** (browser; covered)
   base-ui radio.
2. `rdo-11` **does not propagate to ancestors when stopPropagation() is called (nativeButton=%s)** (browser; covered)
   base-ui radio. The stop is on a wrapper between the radio and the ancestor, since an Angular `(click)` on `brn-radio` would be on its host, not on the button.
3. `rdo-12` **does not propagate a click to ancestors when selecting with arrow keys** (browser; covered)
   base-ui radio.

### prop: disabled

1. `rdo-13` **uses aria-disabled instead of HTML disabled** (browser; deliberate difference; not applicable)
   Deliberate difference, the same as the switch (sw-20). Base UI renders a `span` by default, which has no `disabled` attribute, so it sets only `aria-disabled`. Ours is always a native `button`, and for a native button Base UI itself sets the HTML `disabled` attribute (`useButton`, `native`; rdo-15 is its test). We set both `disabled` and `aria-disabled="true"`, as ng-primitives does on a button, so a disabled radio cannot take focus and leaves the tab order, as the native radio of 1.x did. Dropping the native attribute would make every disabled 1.x radio focusable by script. Affected: code that focuses a disabled radio. Tested as ng-rg-6.
2. `rdo-14` **does not acquire the field focused state when focused programmatically** (browser; not applicable)
   Follows from rdo-13: a disabled radio is a disabled native button and cannot take focus, so there is no focused state to refuse. ng-rg-6 and ng-rg-8.
3. `rdo-15` **tabs to the first enabled radio when the checked native button is disabled** (browser; covered)
   base-ui radio.
4. `rdo-16` **moves the tab stop as radios become available or unavailable** (browser; covered)
   base-ui radio.

### prop: readOnly

1. `rdo-17` **acquires the field focused state on focus** (browser; covered)
   base-ui radio. Read on the group and on the radio, which carry `data-focused` themselves. The same attribute on the `brnField` root is rg-53.

## RadioIndicator.test.tsx

1. `rdo-18` **describeConformance in RadioIndicator.test.tsx** (react-only: ref type and render prop)
2. `rdo-19` **should remove the indicator when there is no exit animation defined** (browser; covered)
   base-ui indicator.
3. `rdo-20` **should remove the indicator when the animation finishes** (browser; covered)
   base-ui indicator. With `brnRadioIndicator` alone (always in the DOM, Base UI `keepMounted`): the exit animation runs on `data-ending-style` and the attribute goes when it ends.
4. `rdo-21` **triggers enter animation via data-starting-style when mounting** (browser; covered)
   base-ui indicator.
5. `rdo-22` **applies data-ending-style before unmount** (browser; covered)
   base-ui indicator.

# Base UI radio group tests

## RadioGroup.test.tsx

1. `rg-1` **describeConformance in RadioGroup.test.tsx** (react-only: ref type and render prop)

### extra props

1. `rg-2` **can override the built-in attributes** (react-only: React prop spreading onto the root element)

### prop: id

1. `rg-3` **is forwarded to the root element** (react-only: React prop forwarding; the group is a directive on the consumer's own element)

### prop: onValueChange

1. `rg-4` **should call onValueChange when an item is clicked** (browser; covered)
   base-ui.
2. `rg-5` **should report keyboard modifier event properties when calling onCheckedChange** (browser; covered)
   base-ui. `valueChangeDetails` carries the click event.
3. `rg-6` **should select an item with Space on keyup** (browser; covered)
   base-ui.
4. `rg-7` **should not select an item with Enter** (browser; covered)
   base-ui.
5. `rg-8` **does not change state when canceled via a root click** (browser; covered)
   base-ui. `valueChangeDetails` with `cancel()`. The state hooks are read on the group.
6. `rg-9` **does not change state when canceled via a hidden input click** (browser; covered)
   base-ui. A click on the hidden input is prevented and sent to the model as a proposal, so the input never runs ahead of the group.
7. `rg-10` **does not change state when canceled via arrow key navigation** (browser; covered)
   base-ui.

### prop: disabled

1. `rg-11` **should have the `aria-disabled` attribute** (browser; covered)
   base-ui.
2. `rg-12` **should not have the aria attribute when `disabled` is not set** (browser; covered)
   base-ui.
3. `rg-13` **should not change its state when clicked** (browser; covered)
   base-ui. Also through a click on the hidden input.
4. `rg-14` **is not a tab stop when the whole group is disabled** (browser; covered)
   base-ui.
5. `rg-15` **lets a tabIndex prop override the disabled group tab index** (browser; covered)
   base-ui. The `tabIndex` input of the radio.

### prop: readOnly

1. `rg-16` **should have the `aria-readonly` attribute** (browser; covered)
   base-ui.
2. `rg-17` **should not have the aria attribute when `readOnly` is not set** (browser; covered)
   base-ui.
3. `rg-18` **should not change its state when clicked** (browser; covered)
   base-ui.

### root tests

1. `rg-19` **should update its state if the underlying input is toggled** (browser; covered)
   base-ui.
2. `rg-20` **should place the style hooks on the root and subcomponents** (browser; covered)
   base-ui.
3. `rg-21` **should set the name attribute on each radio input** (browser; covered)
   base-ui.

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

1. `rg-35` **should return null when no radio is selected (matching native behavior)** (browser; covered)
   base-ui form.
2. `rg-36` **should return null in form data when no radio is selected** (browser; covered)
   base-ui form.
3. `rg-37` **should include selected radio value in form data** (browser; covered)
   base-ui form.

### keyboard

1. `rg-38` **should automatically select radio upon navigation** (browser; covered)
   base-ui keyboard. `data-touched` is read on the group: a group that no Angular form owns is touched by a settled change, as in Base UI (`touchesOnChange` of the form control).
2. `rg-39` **does not select on refocus after an ignored arrow (%s)** (browser; covered)
   base-ui keyboard.
3. `rg-40` **moves focus with arrow keys and Tab (direction: ltr, rtl)** (browser; covered)
   base-ui keyboard.
4. `rg-41` **when Shift is pressed arrow keys move focus normally** (browser; covered)
   base-ui keyboard.

### item removal

1. `rg-42` **moves the tab stop to the checked radio when the highlighted radio is removed** (browser; covered)
   base-ui keyboard.

### prop: value

1. `rg-43` **moves the tab stop to the checked radio when the value changes from outside the group** (browser; covered)
   base-ui keyboard.
2. `rg-44` **moves the tab stop to a newly mounted checked radio that replaces the $name radio** (browser; covered)
   base-ui keyboard.
3. `rg-45` **keeps the tab stop on the focused radio when the value changes** (browser; covered)
   base-ui keyboard.

### style hooks

1. `rg-46` **should apply data-checked and data-unchecked to radio root and indicator** (browser; covered)
   base-ui keyboard.
2. `rg-47` **does not forward `value` prop** (react-only: React prop forwarding)
3. `rg-48` **sets tabIndex=0 to the correct element initially** (browser; covered)
   base-ui keyboard.

### with native label

1. `rg-49` **associates implicitly** (browser; covered)
   base-ui keyboard.
2. `rg-50` **associates explicitly** (browser; covered)
   base-ui keyboard.

### Field

1. `rg-51` **passes the `name` prop to the radio input** (browser; covered)
   field. The `name` of `brnField` wins over the `name` of the group on the hidden radio.
2. `rg-52` **is removed when the focused group becomes disabled** (browser; covered)
   base-ui form. Read on the group.
3. `rg-53` **is removed when the focused group unmounts** (browser; covered)
   field. `data-focused` is read on the `brnField` root.
4. `rg-54` **is kept when a previously focused radio unmounts after focus moves to a sibling** (browser; covered)
   base-ui form. Read on the group.
5. `rg-55` **is removed when the focused radio unmounts but its group remains** (browser; covered)
   base-ui form. Read on the group. The browser reports the focus leaving when the focused button is removed.
6. `rg-56` **is not acquired when focus lands on a disabled radio** (browser; not applicable)
   Follows from rdo-13: a disabled radio is a disabled native button and cannot take focus. ng-rg-6.
7. `rg-57` **is not reacquired when a radio disabled while focused is refocused** (browser; covered)
   base-ui form. Read on the group. The browser fires no blur when the focused button becomes disabled, so the radio reports that it was disabled (`radio-disabled`), the group model knows which radio holds the focus and the form control is told the focus is lost (`focus-lost`). The disabled radio cannot be focused again.
8. `rg-58` **is reacquired when a radio that kept focus while disabled is re-enabled** (browser; not applicable)
   Follows from rdo-13: a radio that becomes disabled is a disabled native button and loses the focus, so none is kept to reacquire. The losing half is rg-57.
9. `rg-59` **is not acquired when a radio inherits disabled from Field.Item** (browser; waits for a fix in radio-group-next)
   A radio does not read the disabled state of the `brnFieldItem` around it (the 1.x radio root reads only its group and its own input); the lane may not change radio-group-next. The ported test is kept outside the suite until the fix lands.
10. `rg-60` **is reacquired when an arrow key moves focus from a disabled radio to an enabled sibling** (browser; not applicable)
    Follows from rdo-13: no key reaches a disabled native button, so an arrow key cannot leave it. Arrow keys skip disabled radios (ngrg-38).
11. `rg-61` **should receive disabled prop from Field.Root** (browser; covered)
    field. `brnField disabled` disables the group and its radios.
12. `rg-62` **should receive name prop from Field.Root** (browser; covered)
    field. The `name` of `brnField` is the `name` of the hidden radios.
13. `rg-63` **revalidates when the controlled value changes externally** (browser; covered)
    field. In a `brnField` without a forms library: `validationMode="onChange"` with `[validate]`; a change of the bound `value` is validated as a change. With Angular forms the forms run the validators.
14. `rg-64` **Field.Label associates implicitly** (browser; waits for a fix in radio-group-next)
    A radio does not register its button id with the label of the `brnFieldItem` around it. The ported test is kept outside the suite until the fix lands.
15. `rg-65` **Field.Label associates explicitly** (browser; waits for a fix in radio-group-next)
    The same registration with the field item's label and description (see rg-64). The ported test is kept outside the suite until the fix lands.
16. `rg-66` **links the group and individual radios** (browser; covered)
    base-ui form. With `brnField`, whose description and error ids are merged after the consumer ids, on the group and on each radio.
17. `rg-67` **onSubmit** (browser; covered)
    field. In a `form[brnForm]` with `[validate]` on the field: nothing is validated before the submit, then every change revalidates. With Angular forms the timing is the forms' `updateOn`.
18. `rg-68` **onBlur validates only when focus leaves the group** (browser; covered)
    base-ui submit. With a reactive control and `updateOn: 'blur'`: moving between the radios neither commits nor touches, leaving the group does.

### Fieldset

1. `rg-69` **keeps inputRef available after an ancestor fieldset is enabled** (react-only: `inputRef`)
2. `rg-70` **labels the radio group from the fieldset legend** (browser; waits for a fix in radio-group-next)
   The radio group does not take `aria-labelledby` from a fieldset legend. The ported test is kept outside the suite until the fix lands.
3. `rg-71` **updates label precedence without retaining replaced or unmounted IDs** (browser; waits for a fix in radio-group-next)
   The same legend association (see rg-70). The ported test is kept outside the suite until the fix lands.

### Form

1. `rg-72` **submits to an external form when `form` is provided** (browser; covered)
   base-ui form.
2. `rg-73` **triggers native HTML validation on submit** (browser; covered)
   base-ui form. The required hidden radio blocks the submit and fires `invalid`; its focus goes to the radio button. Showing a `brnFieldError` for it is rg-90.
3. `rg-74` **submits null to onFormSubmit when no radio is selected** (browser; covered)
   base-ui submit.
4. `rg-75` **unblocks submission after every radio in the group unmounts** (browser; covered)
   base-ui submit.
5. `rg-76` **runs the custom validator after every radio in the group unmounts** (browser; covered)
   field. `[validate]` of `brnField` blocks the submit and its message shows in `brnFieldError`.
6. `rg-77` **excludes a disabled selected radio from onFormSubmit to match native form data** (browser; covered)
   base-ui submit.
7. `rg-78` **includes a selected radio again when it is re-enabled before form submission** (browser; covered)
   base-ui submit.
8. `rg-79` **excludes an initially disabled selected radio from onFormSubmit to match native form data** (browser; covered)
   base-ui submit.
9. `rg-80` **projects an enabled selected radio, matching native form data** (browser; covered)
   base-ui submit.
10. `rg-81` **excludes a radio disabled through an ancestor fieldset disabled to match native form data** (browser; covered)
    base-ui submit.
11. `rg-82` **includes a selected radio after its ancestor fieldset is enabled** (browser; covered)
    base-ui submit.
12. `rg-83` **omits a radio associated to another form via the `form` prop** (browser; covered)
    base-ui submit.
13. `rg-84` **includes a context-portaled radio without native form association in onFormSubmit** (browser; covered)
    field. The radio is rendered from a template of the group and moved out of the form; `(formSubmit)` has the group value.
14. `rg-85` **includes a group fully portaled outside the form element in onFormSubmit** (browser; covered)
    field.
15. `rg-86` **submits null when the selected radio in a required group is disabled, matching native validity** (browser; covered)
    base-ui submit.
16. `rg-87` **clears required validation when a value is selected** (browser; covered)
    base-ui form. Native validity of the hidden radios. `aria-invalid` from the field is rg-67 and rg-91; with Angular forms it is old-rad-4.
17. `rg-88` **validates when inputRef is a function** (react-only: `inputRef`)
18. `rg-89` **focuses the first enabled radio when all radios start disabled** (browser; covered)
    field.
19. `rg-90` **validates and focuses the first radio after its ancestor fieldset is enabled** (browser; covered)
    field.
20. `rg-91` **clears external errors on change** (browser; covered)
    field. `form[brnForm]` `[errors]`: the error shows and the group is `aria-invalid` until the first change. The error part stays in the DOM with `hidden`.
21. `rg-92` **appends the id attribute of the error to aria-describedby of individual radios** (browser; covered)
    base-ui form. With `brnField`: the error id is appended on each radio.

# ng-primitives radio tests

## radio-component.test.ts

1. `ngrg-1` **renders with initial unselected state** (browser; covered)
   ngp.
2. `ngrg-2` **selects an item on click** (browser; covered)
   ngp.
3. `ngrg-3` **moves selection when a different item is clicked** (browser; covered)
   ngp.
4. `ngrg-4` **does not select a disabled item on click** (browser; covered)
   ngp.

## radio-forms.test.ts

### template-driven forms

1. `ngrg-5` **reflects the initial [(ngModel)] value** (browser; covered)
   ngp forms.
2. `ngrg-6` **binds with [(ngModel)] two-way on selection** (browser; covered)
   ngp forms.

### reactive forms

1. `ngrg-7` **reflects the initial form control value** (browser; covered)
   ngp forms.
2. `ngrg-8` **updates the form control on click and the DOM on setValue** (browser; covered)
   ngp forms.
3. `ngrg-9` **reflects the disabled state from the form control** (browser; covered)
   ngp forms.
4. `ngrg-10` **does not allow selection while the form control is disabled** (browser; covered)
   ngp forms.
5. `ngrg-11` **does not roam focus with the keyboard while the form control is disabled** (browser; covered)
   ngp forms. Ours also takes the focus off the disabled native button; the port asserts that the key moves nothing.
6. `ngrg-12` **marks the control as touched on focusout** (browser; covered)
   ngp forms. With a real focus inside the group first: a focusout with no focus before it is not a touch.
7. `ngrg-13` **clears the selection when the control is reset** (browser; covered)
   ngp forms.
8. `ngrg-14` **gives the tab stop to the item writeValue checked** (browser; covered)
   ngp forms.
9. `ngrg-15` **does not loop writeValue back through onChange (regression)** (browser; covered)
   ngp forms.

## radio-primitive.test.ts

### roles & attributes

1. `ngrg-16` **should set role="radiogroup" on the container** (browser; covered)
   ngp.
2. `ngrg-17` **should set role="radio" on each item** (browser; covered)
   ngp.
3. `ngrg-18` **should set to horizontal orientation by default** (browser; deliberate difference; not applicable)
   Deliberate difference. ng-primitives defaults to `orientation="horizontal"`, which makes the vertical arrow keys do nothing. Base UI has no orientation and moves on all four arrow keys, as native radios and 1.x do. Ours has an `orientation` input (`horizontal`, `vertical`) that is unset by default: every arrow key moves and no `aria-orientation` is set. Affected: nobody coming from 1.x; code ported from ng-primitives sets `orientation="horizontal"` to get its default. Tested as ng-rg-12.
4. `ngrg-19` **should set to vertical orientation** (browser; covered)
   ngp.
5. `ngrg-20` **should set data-disabled when the group is disabled** (browser; covered)
   ngp.
6. `ngrg-21` **should apply a generated id by default** (browser; covered)
   ngp. `brn-radio-group-<n>` on the group and `brn-radio-<n>` on each radio button.
7. `ngrg-22` **should reflect a custom id** (browser; covered)
   ngp.

### selection

1. `ngrg-23` **should not select any item by default** (browser; covered)
   ngp.
2. `ngrg-24` **should select an item when clicked** (browser; covered)
   ngp.
3. `ngrg-25` **should move selection to another item when clicked** (browser; covered)
   ngp.
4. `ngrg-26` **should not re-emit when the already-selected item is clicked** (browser; covered)
   ngp.
5. `ngrg-27` **should reflect the selected item when the value input is set** (browser; covered)
   ngp.
6. `ngrg-28` **should start selected from defaultValue in uncontrolled mode** (browser; covered)
   ngp.
7. `ngrg-29` **should not drift a controlled value on interaction** (browser; covered)
   ngp.
8. `ngrg-30` **should compare object values with a custom compareWith** (browser; covered)
   ngp.

### focus behaviour

1. `ngrg-31` **should select an item when it receives focus** (browser; deliberate difference; not applicable)
   Deliberate difference. ng-primitives selects a radio whenever it takes focus. Base UI selects on focus only when an arrow key moved it there, and has a test that a refocus does not select (rg-39); native radios and 1.x do the same. Ours follows Base UI: Tab, a script or a screen reader moving focus does not change the value. Affected: code ported from ng-primitives that calls `focus()` to select; it calls `select(value)` instead. Tested as ng-rg-13.
2. `ngrg-32` **should not select a disabled item when it receives focus** (browser; covered)
   ngp. A disabled radio cannot take focus at all.

### keyboard navigation

1. `ngrg-33` **should navigate with ArrowRight in horizontal orientation** (browser; covered)
   ngp keyboard.
2. `ngrg-34` **should navigate with ArrowLeft in horizontal orientation** (browser; covered)
   ngp keyboard.
3. `ngrg-35` **should navigate with ArrowDown in vertical orientation** (browser; covered)
   ngp keyboard.
4. `ngrg-36` **should navigate with ArrowUp in vertical orientation** (browser; covered)
   ngp keyboard.
5. `ngrg-37` **should jump to the first and last items with Home and End** (browser; deliberate difference; not applicable)
   Deliberate difference. ng-primitives jumps to the first and last radio on Home and End. Base UI turns those keys off for the radio group (`enableHomeAndEndKeys={false}`), and native radios and 1.x ignore them too, so the keys keep scrolling the page. Affected: nobody coming from 1.x. Tested as ng-rg-14.
6. `ngrg-38` **should skip disabled items during navigation** (browser; covered)
   ngp keyboard.
7. `ngrg-39` **should not select via click when the group is disabled** (browser; covered)
   ngp keyboard.
8. `ngrg-40` **should not navigate when the group is disabled** (browser; covered)
   ngp keyboard.
9. `ngrg-41` **should wrap to the first item past the last (ArrowRight)** (browser; covered)
   ngp keyboard.
10. `ngrg-42` **should wrap to the last item before the first (ArrowLeft)** (browser; covered)
    ngp keyboard.
11. `ngrg-43` **should ignore vertical keys in horizontal orientation** (browser; covered)
    ngp keyboard.
12. `ngrg-44` **should ignore horizontal keys in vertical orientation** (browser; covered)
    ngp keyboard.

### direction (RTL)

1. `ngrg-45` **should move to the next item on ArrowLeft in horizontal RTL** (browser; covered)
   ngp keyboard.
2. `ngrg-46` **should move to the previous item on ArrowRight in horizontal RTL** (browser; covered)
   ngp keyboard.

### multiple groups

1. `ngrg-47` **should keep selection isolated between independent groups** (browser; covered)
   ngp.

### directive API

1. `ngrg-48` **should select and emit via the select() method** (browser; covered)
   ngp.
2. `ngrg-49` **should dedupe repeated setValue calls but emit on change** (browser; covered)
   ngp. With `select(value)`, which emits and dedupes by `compareWith`. `setValue(value)` sets the value without an output, as `writeValue` does.

### roving focus

1. `ngrg-50` **should set tabindex="0" on the selected item and "-1" on others** (browser; covered)
   ngp roving.
2. `ngrg-51` **should not change the value when tabbing into a group with a checked item** (browser; covered)
   ngp roving.
3. `ngrg-52` **should move the tab stop when the value changes programmatically** (browser; covered)
   ngp roving.
4. `ngrg-53` **should keep the tab stop off a checked item that is disabled** (browser; covered)
   ngp roving.
5. `ngrg-54` **should leave the tab stop on the first item when nothing is checked** (browser; covered)
   ngp roving.
6. `ngrg-55` **should keep the tab stop on the focused item while roving away from the checked item** (browser; covered)
   ngp roving.
7. `ngrg-56` **should give the tab stop to a checked item that renders after the group** (browser; covered)
   ngp roving.
8. `ngrg-57` **should keep the tab stop where it was when the value is cleared** (browser; covered)
   ngp roving. As Base UI's composite. 1.x moved the tab stop to the first radio (`radio-group-1x:tab-stop-after-clear`).
9. `ngrg-58` **should give each sibling group its own tab stop** (browser; covered)
   ngp roving.
10. `ngrg-59` **should update orientation and sync roving focus when setOrientation is called** (browser; covered)
    ngp roving. Through the `orientation` input.
11. `ngrg-60` **should stop roving focus navigation when setDisabled is called** (browser; covered)
    ngp roving. Through `setDisabledState` of the form control.

### disabled items

1. `ngrg-61` **should expose data-disabled and block selection on a disabled item** (browser; covered)
   ngp roving.
2. `ngrg-62` **should expose aria-disabled reflecting the item disabled state** (browser; covered)
   ngp roving. `aria-disabled="true"` when disabled and no attribute otherwise, as Base UI; ng-primitives writes `"false"`.
3. `ngrg-63` **should mark every item disabled when the group is disabled** (browser; covered)
   ngp roving.
4. `ngrg-64` **should follow the group disabled state as it changes** (browser; covered)
   ngp roving.
5. `ngrg-65` **should keep an item disabled when only the item is disabled** (browser; covered)
   ngp roving.
6. `ngrg-66` **should throw when a radio item has no value** (browser; covered)
   ngp roving. `value` is a required input, so Angular throws NG0950.

### indicator

1. `ngrg-67` **should mirror the checked and disabled state of its item** (browser; covered)
   ngp roving.
2. `ngrg-68` **should mirror the group disabled state** (browser; covered)
   ngp roving.
3. `ngrg-69` **should honour a custom compareWith when computing checked** (browser; covered)
   ngp roving.

## radio-signal-forms.test.ts

1. `ngrg-70` **reflects the initial field value** (browser; covered)
   ngp forms.
2. `ngrg-71` **updates the model on click and the DOM on a model change** (browser; covered)
   ngp forms.
3. `ngrg-72` **reflects the disabled state from the field** (browser; covered)
   ngp forms.
4. `ngrg-73` **does not allow selection while the field is disabled** (browser; covered)
   ngp forms.
5. `ngrg-74` **does not roam focus with the keyboard while the field is disabled** (browser; covered)
   ngp forms. As ngrg-11.
6. `ngrg-75` **marks the field as touched on focusout** (browser; covered)
   ngp forms. As ngrg-12.
7. `ngrg-76` **reports validation errors from the field** (browser; covered)
   ngp forms.

# Our own Angular traces

1. `ng-rg-1` **the group announces aria-invalid only once the error state matcher reports it** (browser; covered)
   helm.
2. `ng-rg-2` **an aria-invalid input on the group wins over the form state** (browser; covered)
   helm.
3. `ng-rg-3` **the group keeps the consumer's aria-describedby** (browser; covered)
   helm.
4. `ng-rg-4` **tabbing into a group that never had a value lands on the first enabled radio** (browser; covered)
   1.x.
5. `ng-rg-5` **a click on the hidden input does not reach ancestors** (browser; covered)
   base-ui radio. As Base UI (`onClick` of the hidden input stops the propagation).
6. `ng-rg-6` **a disabled radio has the native disabled attribute and aria-disabled, and cannot take focus** (browser; covered)
   base-ui radio. The recorded difference from rdo-13.
7. `ng-rg-7` **a radio outside a group is checked only when its value is the empty string, and a click changes nothing** (browser; covered)
   base-ui radio. As Base UI: without a group `checked` is `value === ''` and there is nothing to change.
8. `ng-rg-8` **a radio outside a group is a tab stop of its own and leaves the tab order when disabled** (browser; covered)
   base-ui radio. As Base UI: outside a group the radio is not a composite item.
9. `ng-rg-9` **an indicator that starts checked is shown without a starting style** (browser; covered)
   base-ui indicator. As Base UI (`useTransitionStatus`).
10. `ng-rg-10` **an indicator stays when its radio is checked again before the exit animation ends** (browser; covered)
    base-ui indicator.
11. `ng-rg-11` **the touched state of a group bound to an Angular form is the form's, set on blur** (browser; covered)
    ngp forms. A settled change touches a group that no form owns (rg-38). The touch listener of a form is called only on blur, so `updateOn: 'blur'` still commits on blur (rg-68).
12. `ng-rg-12` **with no orientation every arrow key moves and the group has no aria-orientation** (browser; covered)
    ngp. The recorded difference from ngrg-18.
13. `ng-rg-13` **a radio that only receives focus is not selected** (browser; covered)
    ngp. The recorded difference from ngrg-31.
14. `ng-rg-14` **Home and End are left to the page** (browser; covered)
    ngp keyboard. The recorded difference from ngrg-37.
15. `ng-rg-15` **the direction comes from the dir input, a provided direction or the DOM** (browser; covered)
    ngp keyboard.
16. `ng-rg-16` **the label of the group gets data-disabled with the disabled state** (browser; covered)
    1.x. The form control marks the label of the group. 1.x marked the label of each radio from `hlm-radio` (`radio-group-1x:label-data-disabled`).
17. `ng-rg-17` **a value that is not a string is submitted as Base UI serializes it** (browser; covered)
    base-ui form. `serializeValue`: a string as it is, anything else as JSON.
18. `ng-rg-18` **a native form reset leaves the group and its hidden inputs as they are** (browser; covered)
    base-ui form. As the switch (ng-sw-7): the `checked` attribute of the hidden radios follows the model.
19. `ng-rg-19` **renders on the server without reading the DOM** (server; covered)
    server.
20. `ng-rg-20` **the field label names the group** (browser; covered)
    helm. With the 1.x `hlmFieldLabel`.
21. `ng-rg-22` **an arrow key that moves nothing does not make the next focus select** (browser; covered)
    base-ui keyboard. The arrow key arms the selection only until it is released (`arrow-key-released`), until the focus moves or until the focus leaves the group. Base UI stays armed until the next focus or blur, so there a script focus after an ignored arrow key selects.
22. `ng-rg-21` **helm styles the group, the item and the indicator as shadcn does, and its hosts stay out of the layout** (browser; covered)
    helm.

## 1.x

Every 1.x test of the radio group, once, under its spec file, with its title word for word. Each is covered by a
test of the rewrite that carries its id. Where 1.x asserted something that changed on purpose, the port asserts the
2.0 behaviour and the note names the row of `libs/cli/src/generators/healthcheck/migrations/radio-group-1x.json`
that records the change.

### libs/brain/radio-group/src/lib/brn-radio.spec.ts

1. `old-rad-1` **should focus the first radio when tabbing into a group reset to no selected value** (browser; covered)
   1.x. Ported with the 2.0 tab stop: after the value is cleared the tab stop stays on the radio that had it, as Base UI and ng-primitives (ngrg-57); 1.x moved it to the first radio (`radio-group-1x:tab-stop-after-clear`).
2. `old-rad-2` **should focus the first enabled radio when tabbing into a reset group with a disabled first radio** (browser; covered)
   1.x. Ported with the 2.0 tab stop, as old-rad-1. Tabbing into a group that never had a value is ng-rg-4.
3. `old-rad-3` **should disable the radio button when disabled is true (reactive forms)** (browser; covered)
   1.x.

<!-- prettier-ignore -->
### libs/helm/radio-group/src/lib/__tests__/hlm-radio-group-a11y.spec.ts

1. `old-rad-4` **announces invalid only once the error state matcher reports it** (browser; covered)
   helm. Ported with the 2.0 attributes: `data-invalid` is present or absent and follows the error state matcher, as `aria-invalid` does (`radio-group-1x` rows `data-invalid`, `data-state-presence`).
2. `old-rad-5` **lets the consumer override aria-invalid** (browser; covered)
   helm.
3. `old-rad-6` **keeps the consumer provided aria-describedby** (browser; covered)
   helm.

<!-- prettier-ignore -->
### libs/helm/radio-group/src/lib/__tests__/hlm-radio-group-form.spec.ts

1. `old-rad-7` **propagates description/error ids to the radio group** (browser; covered)
   helm. The ids are also on each radio (rg-66).

### apps/ui-e2e/src/radio-group/radio-group.spec.ts

1. `old-rad-8` **1. should display default version.** (browser; covered)
   e2e. On the story `radio-group-next--default`.
   The title runs over several lines: "1. should display default version.", "2. should update based on click of outside button setting to 16.0.0.", "3. should uncheck all checked radios when reset to none.", "4. should check correct version when clicked on 15.8.0 radio", "5. should not change when clicked on disabled radio".
2. `old-rad-9` **1. should display default version.** (browser; covered)
   e2e. On the story `radio-group-next--default`. Ported with the 2.0 behaviour of Enter on the outside button and the tab stop.
   The title runs over several lines: "1. should display default version.", "2. should focus first radio when tabbed in.", "3. should jump to next button when tabbed out and set version correctly when enter is hit on it", "4. should jump to newly selected radio when focus moved back to group", "5. should move checked radio with up and down arrows.", "6. should move checked radio with left and right arrows.", "5. should not move to disabled radio".
3. `old-rad-10` **should check the option when clicking the label** (browser; covered)
   e2e. On the story `radio-group-next--label-for`.

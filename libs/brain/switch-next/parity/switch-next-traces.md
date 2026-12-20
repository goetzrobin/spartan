# Switch (next) traces

The inventory of `switch-next`, the rewrite of the switch on the explicit-state architecture
(`libs/brain/switch-next`, `libs/helm/switch-next`, on the shared form control of
`libs/brain/form-control-next`). Sources, each test listed once:

- Base UI `packages/react/src/switch`, commit 37df60d (v1.10.0). Ids `sw-<n>`.
- ng-primitives `packages/ng-primitives/switch`, commit 9c4c57d. Ids `ngsw-<n>`.
- Our own Angular traces: ids `ng-sw-<n>`.
- 1.x tests of the switch, commit 1018df53. Ids `old-sw-<n>`, in the last part.

This file is named `switch-next-traces.md` because `libs/brain/switch/parity/switch-traces.md` already holds the
inventory of the 1.x switch and an inventory is found by its file name.

The switch is `brn-switch` (a component that renders a native `<button role="switch">` and a hidden checkbox)
or, for a styled switch, the `brnSwitchRoot` directive with `brnSwitchButton`, `brn-switch-inputs` and
`brnSwitchThumb`. The value, disabled, read-only, touched, focus and label state live in the form control model
(`BrnFormControl`); the switch model turns a press into a proposed value. `checked` is controlled, `defaultChecked`
is the start value, `checkedChange` emits the boolean and `checkedChangeDetails` the cancelable details.
`name`, `value`, `uncheckedValue` and `form` go to the hidden inputs, which submit and validate natively.

Each note holds the layer and one status:

- **covered**: a test of the rewrite proves it and carries the id as a tag. The spec follows.
- **waits for the field rewrite**: none is left. The Field and Form parts are `libs/brain/field-next`
  (`brnField`, `brnFieldLabel`, `brnFieldDescription`, `brnFieldError`, `brnFieldItem`, `form[brnForm]`); the switch
  registers with the field above it through `BrnFieldBinding`, and the traces that waited are covered by `field`.
- **react-only**: the test is about React (render props, refs, prop forwarding). Out of the total.
- **not applicable**: the behaviour belongs to another part of the stack in Angular, or is a recorded deliberate
  difference. The reason follows. Out of the total.

Spec files: `base-ui` is `libs/brain/switch-next/src/lib/brn-switch-base-ui.spec.ts`, `base-ui form` is
`brn-switch-base-ui-form.spec.ts`, `ngp` is `brn-switch-ng-primitives.spec.ts`, `ngp forms` is
`brn-switch-ng-primitives-forms.spec.ts`, `1.x` is `brn-switch-1x.spec.ts`, `1.x ngModel` is
`brn-switch-1x-ng-model.spec.ts`, `field` is `brn-switch-field.spec.ts`, `server` is `brn-switch.server.spec.ts` (all in the same folder), `helm` is
`libs/helm/switch-next/src/lib/hlm-switch.spec.ts` and `e2e` is `apps/ui-e2e/src/switch-next/switch-next.spec.ts`.
The model has its own table, `model/brn-switch-transition-table.spec.ts`, and the form control has
`libs/brain/form-control-next/src/lib/model/brn-form-control-transition-table.spec.ts`.

A family (`it.each`) is one line.

# Base UI switch tests

## SwitchRoot.test.tsx

1. `sw-1` **describeConformance in SwitchRoot.test.tsx** (react-only: ref type and render prop)

### interactions

1. `sw-2` **tolerates imperative interaction in its ref callback before the hidden input mounts** (react-only: ref callback and the hidden input)
2. `sw-3` **should change its state when clicked** (browser; covered)
   base-ui.
3. `sw-4` **should update its state when changed from outside** (browser; covered)
   base-ui.
4. `sw-5` **should update its state if the underlying input is toggled** (browser; covered)
   base-ui. A click on the hidden checkbox is prevented and sent to the model as a proposal, so the input never runs ahead of the switch.
5. `sw-6` **ignores a hidden input click canceled before React handles it** (react-only: React event handling of the hidden input)
6. `sw-7` **can be activated with $key key** (browser; covered)
   base-ui.

### extra props

1. `sw-8` **should override the built-in attributes** (react-only: React prop spreading onto the root element)
2. `sw-9` **sets `aria-labelledby` from a sibling label associated with the hidden input** (browser; covered)
   base-ui.
3. `sw-10` **updates fallback `aria-labelledby` when the hidden input id changes** (browser; covered)
   base-ui.
4. `sw-11` **prefers `aria-label` over an associated label** (browser; covered)
   base-ui and helm. The native label is in the brain spec, a label of the 1.x `hlmFieldLabel` in the helm spec.
5. `sw-12` **prefers a render element's `aria-label` over an associated label** (react-only: render prop)

### prop: onCheckedChange

1. `sw-13` **should call onCheckedChange when clicked** (browser; covered)
   base-ui.
2. `sw-14` **should report keyboard modifier event properties when calling onCheckedChange** (browser; covered)
   base-ui. The details are the `checkedChangeDetails` output: `{ value, event, reason, cancel() }`. `checkedChange` stays a plain boolean, so `[(checked)]` works.
3. `sw-15` **does not change state when canceled via a root click** (browser; covered)
   base-ui. `cancel()` on the details sends `change-canceled` to the form control model; the announcement then ends without a change.
4. `sw-16` **does not change state when canceled via a hidden input click** (browser; covered)
   base-ui. `cancel()` on the details sends `change-canceled` to the form control model; the announcement then ends without a change.

### prop: onClick

1. `sw-17` **should call onClick when clicked** (browser; covered)
   base-ui.
2. `sw-18` **propagates a single click event to ancestors per user click (nativeButton=%s)** (browser; covered)
   base-ui. One variant: ours is always a native button. The button press is not routed through the hidden input, so there is no second click to stop.
3. `sw-19` **does not propagate to ancestors when stopPropagation() is called (nativeButton=%s)** (browser; covered)
   base-ui.

### prop: disabled

1. `sw-20` **uses aria-disabled instead of HTML disabled** (browser; deliberate difference; not applicable)
   Deliberate difference. Base UI renders a `span` by default, which has no `disabled` attribute, so it sets only `aria-disabled`. Ours is always a native `button`, and for a native button Base UI itself sets the HTML `disabled` attribute (`useButton`, `native`). We set both `disabled` and `aria-disabled="true"`, as ng-primitives does on a button (ngsw-16), so a disabled switch leaves the tab order as it does in 1.x. Dropping the native attribute would make every disabled 1.x switch focusable. Tested as ng-sw-8.
2. `sw-21` **should not have the `disabled` attribute when `disabled` is not set** (browser; covered)
   base-ui.
3. `sw-22` **should not change its state when clicked** (browser; covered)
   base-ui.

### prop: readOnly

1. `sw-23` **should have the `aria-readonly` attribute** (browser; covered)
   base-ui.
2. `sw-24` **should not have the aria attribute when `readOnly` is not set** (browser; covered)
   base-ui.
3. `sw-25` **should not change its state when clicked** (browser; covered)
   base-ui.
4. `sw-26` **should not change its state when its label is clicked** (browser; covered)
   base-ui.

### prop: required

1. `sw-27` **should have the `aria-required` attribute** (browser; covered)
   base-ui.
2. `sw-28` **should not have the aria attribute when `required` is not set** (browser; covered)
   base-ui.

### prop: inputRef

1. `sw-29` **should be able to access the native input** (browser; covered)
   base-ui. `BrnSwitch.input()` is the hidden checkbox; `BrnSwitchInputs.input()` for a styled switch.

### root tests

1. `sw-30` **should place the style hooks on the root and the thumb** (browser; covered)
   base-ui. On the host, the button and the thumb: `data-checked` / `data-unchecked`, `data-disabled`, `data-readonly`, `data-required`; the 1.x `data-state` is gone (migration `switch-1x:data-state`).
2. `sw-31` **should set the name attribute only on the input** (browser; covered)
   base-ui. Breaking for 1.x, which put `name` on the button and on the host (`switch-1x:name-on-input`).
3. `sw-32` **should not set the value attribute by default** (browser; covered)
   base-ui. Breaking for 1.x, whose button carried `value="on"` or `value="off"` (`switch-1x:button-value`).
4. `sw-33` **should set the value attribute only on the input** (browser; covered)
   base-ui. Breaking for 1.x, whose button carried `value="on"` or `value="off"` (`switch-1x:button-value`).

### with native label

1. `sw-34` **should toggle the switch when a wrapping label is clicked** (browser; covered)
   base-ui.
2. `sw-35` **should toggle the switch when a explicitly linked label is clicked** (browser; covered)
   base-ui.
3. `sw-36` **should associate `id` with the native button when `nativeButton=true`** (browser; covered)
   base-ui. Ours is always the native button case: the `id` is on the button and the hidden checkbox has none.

### Form

1. `sw-37` **preserves Field validation props through canceled changes, submit, and reset** (browser; covered)
   field. In a `form[brnForm]` with `brnFieldError match="valueMissing"`: the canceled change keeps the switch off, the submit is blocked with `aria-invalid` and the error, and the reset keeps the checked switch valid and its description ids.
2. `sw-38` **should include the switch value in form submission, matching native checkbox behavior** (browser; covered)
   base-ui form. The `name` is on the switch; a name from Field.Root is sw-49.
3. `sw-39` **submits to an external form when `form` is provided** (browser; covered)
   base-ui form.
4. `sw-40` **submits uncheckedValue to an external form when off** (browser; covered)
   base-ui form.
5. `sw-41` **does not submit uncheckedValue when disabled** (browser; covered)
   base-ui form.
6. `sw-42` **matches native checkbox form submission behavior** (browser; covered)
   base-ui form. The `name` is on the switch; a name from Field.Root is sw-49.
7. `sw-43` **should submit uncheckedValue when switch is off and uncheckedValue is specified** (browser; covered)
   base-ui form. The `name` is on the switch; a name from Field.Root is sw-49.
8. `sw-44` **should submit custom uncheckedValue when switch is off** (browser; covered)
   base-ui form. The `name` is on the switch; a name from Field.Root is sw-49.
9. `sw-45` **submits custom value and uncheckedValue across an off/on/off cycle** (browser; covered)
   base-ui form. The `name` is on the switch; a name from Field.Root is sw-49.
10. `sw-46` **triggers native HTML validation on submit** (browser; covered)
    base-ui form. The required hidden checkbox blocks the submit and fires `invalid`. Showing a `brnFieldError` for it is sw-37.
11. `sw-47` **clears external errors on change** (browser; covered)
    field. `form[brnForm]` `[errors]`: the error shows and the switch is `aria-invalid` until the first change. The error part stays in the DOM with `hidden`.

### Field

The Field is `brnField` of `libs/brain/field-next`. Its `disabled` and `name` reach the switch, and without a forms library it validates natively with `validationMode` and `[validate]`, as Base UI. With Angular forms, validation is the forms' job (validators and `updateOn`); the switch reports changes and touches.

1. `sw-48` **should receive disabled prop from Field.Root** (browser; covered)
   field. `brnField disabled` disables the switch (`data-disabled` and the native `disabled`).
2. `sw-49` **should receive name prop from Field.Root** (browser; covered)
   field. The `name` of `brnField` is the `name` of the hidden checkbox.
3. `sw-50` **[data-touched]** (browser; covered)
   base-ui form. The switch sets the attribute itself, in a field or not. With an Angular form, touched and dirty are those of the form control.
4. `sw-51` **[data-dirty]** (browser; covered)
   base-ui form. The switch sets the attribute itself, in a field or not. With an Angular form, touched and dirty are those of the form control.
5. `sw-52` **adds [data-filled] attribute when checked after being initially unchecked** (browser; covered)
   base-ui form. The switch sets the attribute itself, in a field or not. With an Angular form, touched and dirty are those of the form control.
6. `sw-53` **clears [data-filled] when a controlled switch remounts unchecked** (browser; covered)
   field. `data-filled` is read on the `brnField` root.
7. `sw-54` **removes [data-filled] attribute when unchecked after being initially checked** (browser; covered)
   base-ui form. The switch sets the attribute itself, in a field or not. With an Angular form, touched and dirty are those of the form control.
8. `sw-55` **[data-focused]** (browser; covered)
   base-ui form. The switch sets the attribute itself, in a field or not. With an Angular form, touched and dirty are those of the form control.
9. `sw-56` **does not set [data-focused] when disabled** (browser; covered)
   base-ui form. The switch sets the attribute itself, in a field or not. With an Angular form, touched and dirty are those of the form control.
10. `sw-57` **is removed when the focused switch becomes disabled** (browser; covered)
    base-ui form. Read on the switch button. The same attribute on the `brnField` root is sw-58.
11. `sw-58` **is removed when the focused switch unmounts** (browser; covered)
    field. `data-focused` is read on the `brnField` root.
12. `sw-59` **prop: validationMode=onSubmit** (browser; covered)
    field. In a `brnField` without a forms library the field validates natively, as Base UI: the default mode is `onSubmit`, then every change revalidates. With Angular forms the timing is the forms' `updateOn`.
13. `sw-60` **prop: validationMode=onChange** (browser; covered)
    field. `brnField validationMode="onChange"` with `[validate]`.
14. `sw-61` **validates once when changed by the user** (browser; covered)
    field. `[validate]` runs once for one press.
15. `sw-62` **revalidates when a controlled value changes externally** (browser; covered)
    field. A change of the bound `checked` is validated as a change.
16. `sw-63` **prop: validationMode=onBlur** (browser; covered)
    field. `brnField validationMode="onBlur"` with `[validate]`: the change does not validate, leaving the switch does.
17. `sw-64` **sets `for` on the label** (browser; covered)
    helm. With the 1.x `hlmFieldLabel`: "associates the field label with the switch button when no id is provided".
18. `sw-65` **when the label is sibling to the switch** (browser; covered)
    helm. With the 1.x `hlmFieldLabel`: "associates the field label with the switch button when no id is provided".
19. `sw-66` **when rendering a non-native button** (browser; not applicable)
    Ours is always a native button.
20. `sw-67` **when rendering a non-native label** (browser; covered)
    field. `<span brnFieldLabel [nativeLabel]="false">` around the switch: no `for`, the switch is `aria-labelledby` the label, and a click on the label does not toggle.
21. `sw-68` **Field.Description** (browser; covered)
    base-ui form. With `brnField`, whose description and error ids are merged after the consumer ids.

### native button

1. `sw-69` **can render a native button** (browser; covered)
   base-ui.

## SwitchThumb.test.tsx

1. `sw-70` **describeConformance in SwitchThumb.test.tsx** (react-only: ref type and render prop)
2. `sw-71` **throws a descriptive error when rendered outside Switch.Root** (browser; covered)
   base-ui. A part outside the switch throws "BrnSwitchPart: BrnSwitch is missing. Switch parts must be placed within <brn-switch>."

# ng-primitives switch tests

`ngpSwitch` is a directive on any element, with a `checked` input and a separate `defaultChecked`. Ours always renders a native button, with the same `checked` and `defaultChecked`. Forms tests are real Angular traces.

## switch-component.test.ts

1. `ngsw-1` **renders with correct initial ARIA attributes** (browser; covered)
   ngp. An enabled switch has no `aria-disabled`, where ng-primitives writes `aria-disabled="false"`.
2. `ngsw-2` **toggles aria-checked on click** (browser; covered)
   ngp.
3. `ngsw-3` **mirrors the checked state onto the thumb** (browser; covered)
   ngp.
4. `ngsw-4` **does not toggle when disabled** (browser; covered)
   ngp.

## switch-forms.test.ts

### template-driven forms

1. `ngsw-5` **reflects the initial [(ngModel)] value** (browser; covered)
   ngp forms.
2. `ngsw-6` **binds with [(ngModel)] two-way on click** (browser; covered)
   ngp forms.

### reactive forms

1. `ngsw-7` **reflects the initial form control value** (browser; covered)
   ngp forms.
2. `ngsw-8` **updates the form control on click and the DOM on setValue** (browser; covered)
   ngp forms.
3. `ngsw-9` **reflects the disabled state from the form control** (browser; covered)
   ngp forms.
4. `ngsw-10` **does not toggle while the form control is disabled** (browser; covered)
   ngp forms.
5. `ngsw-11` **marks the control as touched on focusout** (browser; covered)
   ngp forms.
6. `ngsw-12` **does not loop writeValue back through onChange (regression)** (browser; covered)
   ngp forms.

## switch-primitive.test.ts

### roles & attributes

1. `ngsw-13` **should render with a generated id and default unchecked state** (browser; covered)
   ngp. The generated id starts with `brn-switch-`.
2. `ngsw-14` **should reflect a provided id and initial checked state** (browser; covered)
   ngp.
3. `ngsw-15` **should not set the type attribute on a non-button element** (browser; not applicable)
   Ours always renders a button.
4. `ngsw-16` **should expose disabled state via aria and data attributes on a button** (browser; covered)
   ngp.
5. `ngsw-17` **should not set the native disabled attribute on a non-button element** (browser; not applicable)
   Ours always renders a button.
6. `ngsw-18` **should not expose aria-required by default** (browser; covered)
   ngp.
7. `ngsw-19` **should expose aria-required="true" when required** (browser; covered)
   ngp.

### toggle interaction

1. `ngsw-20` **should toggle on click when enabled and emit changes** (browser; covered)
   ngp.
2. `ngsw-21` **should not toggle or emit when disabled, and resume once enabled** (browser; covered)
   ngp.
3. `ngsw-22` **should toggle on the Space key when the element is not a button** (browser; not applicable)
   Ours always renders a button.
4. `ngsw-23` **should toggle on the Enter key when the element is not a button** (browser; not applicable)
   Ours always renders a button.
5. `ngsw-24` **should toggle once on the Space key when the element is a button** (browser; covered)
   ngp.
6. `ngsw-25` **should toggle once on the Enter key when the element is a button** (browser; covered)
   ngp.
7. `ngsw-26` **should not toggle repeatedly while Space is held on a non-button** (browser; not applicable)
   Ours always renders a button.
8. `ngsw-27` **should toggle on every repeat while Enter is held on a non-button** (browser; not applicable)
   Ours always renders a button.
9. `ngsw-28` **should not toggle on activation keys when a non-button is disabled** (browser; not applicable)
   Ours always renders a button.
10. `ngsw-29` **should not toggle on unrelated keys** (browser; covered)
    ngp.

### toggleOnEnter

1. `ngsw-30` **should not toggle on Enter but still toggle on Space on a non-button when toggleOnEnter is false** (browser; not applicable)
   Ours always renders a button.
2. `ngsw-31` **should block the native Enter activation but keep Space on a button when toggleOnEnter is false** (browser; covered)
   ngp. `toggleOnEnter` input and `provideBrnSwitchConfig({ toggleOnEnter })`. The Enter keydown is prevented, with real key presses.
3. `ngsw-32` **should not toggle on Enter when toggleOnEnter is false in the global config** (browser; covered)
   ngp. `toggleOnEnter` input and `provideBrnSwitchConfig({ toggleOnEnter })`. The Enter keydown is prevented, with real key presses.
4. `ngsw-33` **should let the input override the global config** (browser; covered)
   ngp. `toggleOnEnter` input and `provideBrnSwitchConfig({ toggleOnEnter })`. The Enter keydown is prevented, with real key presses.

### controlled mode

1. `ngsw-34` **should reflect an external two-way binding on click** (browser; covered)
   ngp.

### directive API

1. `ngsw-35` **should toggle via the toggle() method** (browser; covered)
   ngp. `toggle()` is public on `BrnSwitch` and `BrnSwitchRoot`; it goes through the same cancelable change as a click.
2. `ngsw-36` **should update state silently when setChecked is called with emit: false** (browser; covered)
   ngp. `setChecked(value)` sets the state without an output; there is no `emit` option, a change with an output is `toggle()`.

### controlled mode (no round-trip)

1. `ngsw-37` **should emit checkedChange on click but not update the DOM when the parent does not update the binding** (browser; covered)
   ngp. Breaking for 1.x, where `checked` was only the start value (`switch-1x:checked-controlled`).

### defaultChecked (uncontrolled)

1. `ngsw-38` **should start checked from the default value** (browser; covered)
   ngp.
2. `ngsw-39` **should let a click override the default value (uncontrolled)** (browser; covered)
   ngp.
3. `ngsw-40` **should prefer a controlled value over the default value when both are provided** (browser; covered)
   ngp.
4. `ngsw-41` **should stay uncontrolled when the checked binding is explicitly undefined** (browser; covered)
   ngp.

## switch-signal-forms.test.ts

1. `ngsw-42` **reflects the initial field value** (browser; covered)
   ngp forms.
2. `ngsw-43` **updates the model on click and the DOM on a model change** (browser; covered)
   ngp forms.
3. `ngsw-44` **reflects the disabled state from the field** (browser; covered)
   ngp forms.
4. `ngsw-45` **does not toggle while the field is disabled** (browser; covered)
   ngp forms.
5. `ngsw-46` **marks the field as touched on focusout** (browser; covered)
   ngp forms.
6. `ngsw-47` **reports validation errors from the field** (browser; covered)
   ngp forms.

# Our own Angular traces

1. `ng-sw-1` **a static required attribute stays when the signal form field has no required validator** (browser; covered)
   1.x.
2. `ng-sw-2` **the size input is reflected as data-size on the button** (browser; covered)
   1.x.
3. `ng-sw-3` **content projected into the thumb is rendered** (browser; covered)
   1.x ngModel.
4. `ng-sw-4` **the label of the switch gets data-disabled with the disabled state** (browser; covered)
   e2e. The label carries `data-disabled="true"` or `"false"`, as in 1.x.
5. `ng-sw-5` **the host carries the id with a -switch suffix, the button carries the id, and only the hidden input carries the name** (browser; covered)
   1.x.
6. `ng-sw-6` **renders on the server without reading the DOM** (server; covered)
   server.
7. `ng-sw-7` **a native form reset leaves the switch and its hidden input as they are** (browser; covered)
   base-ui form and e2e. As in Base UI (sw-37: "a native form reset does not change it"). The `checked` attribute of the hidden checkbox follows the model, so the value a reset restores is the current one and the next submit still sends what the switch shows.
8. `ng-sw-8` **a disabled switch has the native disabled attribute and aria-disabled, and leaves the tab order** (browser; covered)
   base-ui. The recorded difference from sw-20.
9. `ng-sw-9` **focus on the hidden input moves to the switch button** (browser; covered)
   base-ui. As Base UI (`onFocus` of the hidden input), so the focus of native validation lands on the visible control.

## 1.x

Every 1.x test of the switch, once, under its spec file, with its title word for word. Each is covered by a test of the rewrite that carries its id. Where 1.x asserted an attribute that changed on purpose, the port asserts the 2.0 attribute and the note names the row of `libs/cli/src/generators/healthcheck/migrations/switch-1x.json` that records the change.

### libs/brain/switch/src/lib/brn-switch-ng-model.spec.ts

1. `old-sw-1` **click should toggle value correctly** (browser; covered)
   1.x ngModel. Reads `aria-checked` where 1.x read the `value` of the button (`switch-1x:button-value`).
2. `old-sw-2` **should set input as default correctly and click should toggle then** (browser; covered)
   1.x ngModel. Reads `aria-checked` where 1.x read the `value` of the button (`switch-1x:button-value`).
3. `old-sw-3` **should set input as default correctly and enter should toggle then** (browser; covered)
   1.x ngModel.
4. `old-sw-4` **should do nothing when disabled** (browser; covered)
   1.x ngModel. Reads `aria-checked` where 1.x read the `value` of the button (`switch-1x:button-value`).
5. `old-sw-5` **should display the thumb content** (browser; covered)
   1.x ngModel.

### libs/brain/switch/src/lib/brn-switch.spec.ts

1. `old-sw-6` **unchecked by default** (browser; covered)
   1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
   In `BrnSwitchComponent › with aria-label`, line 167.
2. `old-sw-7` **merges consumer and Field descriptions on the switch button** (browser; covered)
   base-ui form.
3. `old-sw-8` **auto-generates an id when the id is null so a label can target the button** (browser; covered)
   ngp.
4. `old-sw-9` **exposes required and invalid state on the switch button** (browser; covered)
   1.x.
5. `old-sw-10` **preserves static required when the form field has no required validator** (browser; covered)
   1.x.
6. `old-sw-11` **mouse click on element toggles** (browser; covered)
   1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
   In `BrnSwitchComponent › with aria-label`, line 226.
7. `old-sw-12` **focus with tab and enter toggles** (browser; covered)
   1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
   In `BrnSwitchComponent › with aria-label`, line 234.
8. `old-sw-13` **focus with tab and space toggles** (browser; covered)
   1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
   In `BrnSwitchComponent › with aria-label`, line 245.
9. `old-sw-14` **unchecked by default** (browser; covered)
   1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
   In `BrnSwitchComponent › inside <label>`, line 259.
10. `old-sw-15` **mouse click on element toggles** (browser; covered)
    1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
    In `BrnSwitchComponent › inside <label>`, line 263.
11. `old-sw-16` **focus with tab and enter toggles** (browser; covered)
    1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
    In `BrnSwitchComponent › inside <label>`, line 271.
12. `old-sw-17` **focus with tab and space toggles** (browser; covered)
    1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
    In `BrnSwitchComponent › inside <label>`, line 282.
13. `old-sw-18` **unchecked by default** (browser; covered)
    1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
    In `BrnSwitchComponent › outside <label> with aria-labelledby`, line 296.
14. `old-sw-19` **mouse click on element toggles** (browser; covered)
    1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
    In `BrnSwitchComponent › outside <label> with aria-labelledby`, line 300.
15. `old-sw-20` **focus with tab and enter toggles** (browser; covered)
    1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
    In `BrnSwitchComponent › outside <label> with aria-labelledby`, line 308.
16. `old-sw-21` **focus with tab and space toggles** (browser; covered)
    1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
    In `BrnSwitchComponent › outside <label> with aria-labelledby`, line 319.
17. `old-sw-22` **unchecked by default** (browser; covered)
    1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
    In `BrnSwitchComponent › outside <label> with for and id`, line 333.
18. `old-sw-23` **mouse click on element toggles** (browser; covered)
    1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
    In `BrnSwitchComponent › outside <label> with for and id`, line 337.
19. `old-sw-24` **focus with tab and enter toggles** (browser; covered)
    1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
    In `BrnSwitchComponent › outside <label> with for and id`, line 345.
20. `old-sw-25` **focus with tab and space toggles** (browser; covered)
    1.x. Ported with the 2.0 attributes: no `name` on the button or host, `data-disabled`, `data-focused` and `data-focus-visible` present or absent (`switch-1x` rows `name-on-input`, `data-disabled-presence`, `data-focus`, `data-focus-visible`). Clicks and keys are real browser input.
    In `BrnSwitchComponent › outside <label> with for and id`, line 356.
21. `old-sw-26` **defaults data-size to "default" on the button** (browser; covered)
    1.x.
22. `old-sw-27` **reflects the size input on the button** (browser; covered)
    1.x.
23. `old-sw-28` **is unchecked by default** (browser; covered)
    1.x.
24. `old-sw-29` **reflects the checked state** (browser; covered)
    1.x.

<!-- prettier-ignore -->
### libs/helm/switch/src/lib/__tests__/hlm-switch-form.spec.ts

1. `old-sw-30` **merges consumer and Field descriptions on the switch button** (browser; covered)
   helm. With `id` where 1.x had `inputId` (`switch-1x:helm-input-id`).
2. `old-sw-31` **associates the field label with the switch button when no id is provided** (browser; covered)
   helm.

### apps/ui-e2e/src/switch/switch.manual.spec.ts

1. `old-sw-32` **should toggle switch state on component click** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › default`, line 62.
2. `old-sw-33` **should show visible focus indication for keyboard users** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
3. `old-sw-34` **should toggle switch state on component click** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › inside label`, line 99.
4. `old-sw-35` **should toggle switch state on component click** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › labeled with aria-labelledby`, line 111.
5. `old-sw-36` **should not be interactive when disabled** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).

### apps/ui-e2e/src/switch/switch.spec.ts

1. `old-sw-37` **should toggle switch state on thumb click** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › default`, line 110.
2. `old-sw-38` **should toggle switch state using [Tab][Enter] keys** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › default`, line 114.
3. `old-sw-39` **should toggle switch state using [Tab][Space] keys** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › default`, line 118.
4. `old-sw-40` **should toggle switch state by clicking on the label** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › inside label`, line 130.
5. `old-sw-41` **should toggle switch state on thumb click** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › inside label`, line 134.
6. `old-sw-42` **should toggle switch state using [Tab][Enter] keys** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › inside label`, line 138.
7. `old-sw-43` **should toggle switch state using [Tab][Space] keys** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › inside label`, line 142.
8. `old-sw-44` **should toggle switch state by clicking on the label** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › labeled with aria-labelledby`, line 154.
9. `old-sw-45` **should toggle switch state on thumb click** (browser; covered)
   e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
   In `brn-switch accessibility and functionality tests › labeled with aria-labelledby`, line 158.
10. `old-sw-46` **should toggle switch state using [Tab][Enter] keys** (browser; covered)
    e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
    In `brn-switch accessibility and functionality tests › labeled with aria-labelledby`, line 162.
11. `old-sw-47` **should toggle switch state using [Tab][Space] keys** (browser; covered)
    e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).
    In `brn-switch accessibility and functionality tests › labeled with aria-labelledby`, line 166.
12. `old-sw-48` **should reflect changes in form values and touched state** (browser; covered)
    e2e. On the `switch-next` stories; the styled switch has no inner `brn-switch` element (`switch-1x:helm-structure`).

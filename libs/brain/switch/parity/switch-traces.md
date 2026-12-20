# Switch traces

Sources, each test listed once:

- Base UI `packages/react/src/switch`, commit 37df60d (v1.10.0). Ids `sw-<n>`.
- ng-primitives `packages/ng-primitives/switch`, commit 9c4c57d. Ids `ngsw-<n>`.
- Our own Angular traces: ids `ng-sw-<n>`.
- 1.x tests of the switch, commit 1018df53. Ids `old-sw-<n>`, in the last part.

The switch (`libs/brain/switch`) is one component, `brn-switch`, and a `brnSwitchThumb` part. The host is `display: contents` and renders a native `<button role="switch">`; ARIA state is on the button and the `data-*` state hooks are on both. The button carries `value="on"` or `value="off"`. It has no hidden native input, so it takes no part in native form submission or native validation, and it has no `readOnly`, `value` or `uncheckedValue` input. It has a `checked` input that is also the start value (a `linkedSignal`), a `checkedChange` output, `disabled`, `required`, `size`, `tabIndex` and `forceInvalid`. It is a `ControlValueAccessor` and gets its form state (`data-touched`, `data-dirty`) from `BrnFieldControl`. The thumb has `data-state`.

Each note holds the layer and one status:

- **covered**: a spartan test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. When ours behaves differently, the note says so.
- **missing feature**: upstream has an API or behaviour we do not have.
- **react-only**: the test is about React (render props, refs, prop forwarding). Out of the total.
- **not applicable**: the behaviour belongs to another part of the stack in Angular, or to an API the other library has and ours cannot have. Out of the total.

Every test here is a browser test.

Spec files: `brain` is `libs/brain/switch/src/lib/brn-switch.spec.ts`, `brain ngModel` is `libs/brain/switch/src/lib/brn-switch-ng-model.spec.ts`, `helm field` is `libs/helm/switch/src/lib/__tests__/hlm-switch-form.spec.ts`, `e2e` is `apps/ui-e2e/src/switch/switch.spec.ts`, `e2e manual` is `apps/ui-e2e/src/switch/switch.manual.spec.ts`. In `brain` and the e2e files the same titles repeat in several `describe` blocks; the block is named in front of the title.

A family (`it.each`) is one line.

# Base UI switch tests

## SwitchRoot.test.tsx

1. `sw-1` **describeConformance in SwitchRoot.test.tsx** (react-only: ref type and render prop)

### interactions

1. `sw-2` **tolerates imperative interaction in its ref callback before the hidden input mounts** (react-only: ref callback and the hidden input)
2. `sw-3` **should change its state when clicked** (browser; covered)
   brain, with aria-label: "mouse click on element toggles".
3. `sw-4` **should update its state when changed from outside** (browser; gap)
   The `checked` input and `writeValue` both set the state; no test changes it after the first render.
4. `sw-5` **should update its state if the underlying input is toggled** (browser; missing feature)
   We have no hidden native input.
5. `sw-6` **ignores a hidden input click canceled before React handles it** (react-only: React event handling of the hidden input)
6. `sw-7` **can be activated with $key key** (browser; covered)
   brain, with aria-label: "focus with tab and enter toggles" and "focus with tab and space toggles".

### extra props

1. `sw-8` **should override the built-in attributes** (react-only: React prop spreading onto the root element)
2. `sw-9` **sets `aria-labelledby` from a sibling label associated with the hidden input** (browser; gap)
   Ours sets `aria-labelledby` on the button to the id of a `label[for]` or a wrapping label, and gives the label an id when it has none. No test reads the attribute.
3. `sw-10` **updates fallback `aria-labelledby` when the hidden input id changes** (browser; gap)
4. `sw-11` **prefers `aria-label` over an associated label** (browser; gap)
   Ours sets `aria-labelledby` from a label even when `aria-label` is set, so the label wins.
5. `sw-12` **prefers a render element's `aria-label` over an associated label** (react-only: render prop)

### prop: onCheckedChange

1. `sw-13` **should call onCheckedChange when clicked** (browser; covered)
   e2e, form integration: "should reflect changes in form values and touched state". The story prints the `checkedChange` value.
2. `sw-14` **should report keyboard modifier event properties when calling onCheckedChange** (browser; missing feature)
   `checkedChange` carries no event details.
3. `sw-15` **does not change state when canceled via a root click** (browser; missing feature)
   A change cannot be cancelled.
4. `sw-16` **does not change state when canceled via a hidden input click** (browser; missing feature)
   A change cannot be cancelled, and we have no hidden input.

### prop: onClick

1. `sw-17` **should call onClick when clicked** (browser; gap)
   A `(click)` listener on the host sees one click; no test.
2. `sw-18` **propagates a single click event to ancestors per user click (nativeButton=%s)** (browser; gap)
   We have no hidden input that could repeat the click. No test counts the clicks an ancestor sees.
3. `sw-19` **does not propagate to ancestors when stopPropagation() is called (nativeButton=%s)** (browser; gap)

### prop: disabled

1. `sw-20` **uses aria-disabled instead of HTML disabled** (browser; gap)
   Ours sets the native `disabled` attribute on the button, so a disabled switch cannot take focus.
2. `sw-21` **should not have the `disabled` attribute when `disabled` is not set** (browser; gap)
3. `sw-22` **should not change its state when clicked** (browser; covered)
   brain ngModel: "should do nothing when disabled".

### prop: readOnly

1. `sw-23` **should have the `aria-readonly` attribute** (browser; missing feature)
   We have no `readOnly` input.
2. `sw-24` **should not have the aria attribute when `readOnly` is not set** (browser; missing feature)
3. `sw-25` **should not change its state when clicked** (browser; missing feature)
4. `sw-26` **should not change its state when its label is clicked** (browser; missing feature)

### prop: required

1. `sw-27` **should have the `aria-required` attribute** (browser; covered)
   brain, with aria-label: "exposes required and invalid state on the switch button".
2. `sw-28` **should not have the aria attribute when `required` is not set** (browser; gap)

### prop: inputRef

1. `sw-29` **should be able to access the native input** (browser; missing feature)
   We have no hidden native input. The `switch` view query gives the button.

### root tests

1. `sw-30` **should place the style hooks on the root and the thumb** (browser; covered)
   brain, thumb data-state: "reflects the checked state". `data-state` on the host, the button and the thumb; `data-disabled` and `data-focus` on the host and the button. We have no `data-readonly` or `data-required`.
2. `sw-31` **should set the name attribute only on the input** (browser; missing feature)
   We have no hidden native input; `name` goes on the button, and on the host with a `-switch` suffix.
3. `sw-32` **should not set the value attribute by default** (browser; missing feature)
   Ours puts `value="on"` or `value="off"` on the button.
4. `sw-33` **should set the value attribute only on the input** (browser; missing feature)
   We have no `value` input and no hidden native input.

### with native label

1. `sw-34` **should toggle the switch when a wrapping label is clicked** (browser; covered)
   brain, inside label: "mouse click on element toggles".
2. `sw-35` **should toggle the switch when a explicitly linked label is clicked** (browser; covered)
   brain, outside label with for and id: "mouse click on element toggles".
3. `sw-36` **should associate `id` with the native button when `nativeButton=true`** (browser; covered)
   brain, outside label with for and id: "unchecked by default". Ours is always a native button and the `id` is on it.

### Form

1. `sw-37` **preserves Field validation props through canceled changes, submit, and reset** (browser; missing feature)
   A change cannot be cancelled and we have no native form submission.
2. `sw-38` **should include the switch value in form submission, matching native checkbox behavior** (browser; missing feature)
   No native form submission.
3. `sw-39` **submits to an external form when `form` is provided** (browser; missing feature)
4. `sw-40` **submits uncheckedValue to an external form when off** (browser; missing feature)
5. `sw-41` **does not submit uncheckedValue when disabled** (browser; missing feature)
6. `sw-42` **matches native checkbox form submission behavior** (browser; missing feature)
7. `sw-43` **should submit uncheckedValue when switch is off and uncheckedValue is specified** (browser; missing feature)
8. `sw-44` **should submit custom uncheckedValue when switch is off** (browser; missing feature)
9. `sw-45` **submits custom value and uncheckedValue across an off/on/off cycle** (browser; missing feature)
10. `sw-46` **triggers native HTML validation on submit** (browser; missing feature)
    We have no hidden native input, so no native validation.
11. `sw-47` **clears external errors on change** (browser; missing feature)
    We have no Form part with external errors.

### Field

`BrnField` is the Field. It has no `disabled` or `name` input; those come from the form control. Validation is Angular forms' job (validators and `updateOn`); the switch only reports changes and touches.

1. `sw-48` **should receive disabled prop from Field.Root** (browser; missing feature)
   `BrnField` has no `disabled` input.
2. `sw-49` **should receive name prop from Field.Root** (browser; missing feature)
   `BrnField` has no `name` input.
3. `sw-50` **[data-touched]** (browser; gap)
   The host and the button have `data-touched` from the form control; no test reads it. e2e form integration reads the `ng-touched` class of the helm switch.
4. `sw-51` **[data-dirty]** (browser; gap)
   The host and the button have `data-dirty`; no test reads it.
5. `sw-52` **adds [data-filled] attribute when checked after being initially unchecked** (browser; missing feature)
   We have no `data-filled`.
6. `sw-53` **clears [data-filled] when a controlled switch remounts unchecked** (browser; missing feature)
7. `sw-54` **removes [data-filled] attribute when unchecked after being initially checked** (browser; missing feature)
8. `sw-55` **[data-focused]** (browser; covered)
   brain, with aria-label: "mouse click on element toggles". Ours is `data-focus`.
9. `sw-56` **does not set [data-focused] when disabled** (browser; covered)
   e2e manual, disabled switch: "should not be interactive when disabled". Tab skips the disabled switch.
10. `sw-57` **is removed when the focused switch becomes disabled** (browser; gap)
11. `sw-58` **is removed when the focused switch unmounts** (browser; gap)
12. `sw-59` **prop: validationMode=onSubmit** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`, not a switch input.
13. `sw-60` **prop: validationMode=onChange** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`.
14. `sw-61` **validates once when changed by the user** (browser; not applicable)
    Angular forms runs the validators.
15. `sw-62` **revalidates when a controlled value changes externally** (browser; not applicable)
    Angular forms runs the validators.
16. `sw-63` **prop: validationMode=onBlur** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`.
17. `sw-64` **sets `for` on the label** (browser; covered)
    helm field: "associates the field label with the switch button when no id is provided".
18. `sw-65` **when the label is sibling to the switch** (browser; covered)
    helm field: "associates the field label with the switch button when no id is provided".
19. `sw-66` **when rendering a non-native button** (browser; not applicable)
    Ours is always a native button.
20. `sw-67` **when rendering a non-native label** (browser; gap)
    A `<span>` around the switch is not a label to ours; only a `label` element or `label[for]` sets `aria-labelledby`.
21. `sw-68` **Field.Description** (browser; covered)
    brain, with aria-label: "merges consumer and Field descriptions on the switch button". helm field: "merges consumer and Field descriptions on the switch button".

### native button

1. `sw-69` **can render a native button** (browser; covered)
   e2e, default: "should toggle switch state on thumb click". It checks `type="button"`.

## SwitchThumb.test.tsx

1. `sw-70` **describeConformance in SwitchThumb.test.tsx** (react-only: ref type and render prop)
2. `sw-71` **throws a descriptive error when rendered outside Switch.Root** (browser; gap)
   `brnSwitchThumb` injects `BrnSwitch` without `optional`, so Angular throws NG0201, which names the missing provider. No test.

# ng-primitives switch tests

`ngpSwitch` is a directive on any element, with a `checked` input and a separate `defaultChecked`. Ours is a component that always renders a button, with one `checked` input that is the start value and is then owned by the switch. Forms tests are real Angular traces.

## switch-component.test.ts

1. `ngsw-1` **renders with correct initial ARIA attributes** (browser; covered)
   e2e, default: "should toggle switch state using [Tab][Space] keys". It reads `aria-checked="false"` first.
2. `ngsw-2` **toggles aria-checked on click** (browser; covered)
   e2e, default: "should toggle switch state on thumb click".
3. `ngsw-3` **mirrors the checked state onto the thumb** (browser; covered)
   brain, thumb data-state: "reflects the checked state".
4. `ngsw-4` **does not toggle when disabled** (browser; covered)
   e2e manual, disabled switch: "should not be interactive when disabled".

## switch-forms.test.ts

### template-driven forms

1. `ngsw-5` **reflects the initial [(ngModel)] value** (browser; covered)
   brain ngModel: "should set input as default correctly and click should toggle then".
2. `ngsw-6` **binds with [(ngModel)] two-way on click** (browser; covered)
   brain ngModel: "click should toggle value correctly".

### reactive forms

1. `ngsw-7` **reflects the initial form control value** (browser; gap)
2. `ngsw-8` **updates the form control on click and the DOM on setValue** (browser; gap)
   e2e form integration checks the click half only.
3. `ngsw-9` **reflects the disabled state from the form control** (browser; gap)
   `setDisabledState` disables the button; no test.
4. `ngsw-10` **does not toggle while the form control is disabled** (browser; gap)
5. `ngsw-11` **marks the control as touched on focusout** (browser; covered)
   e2e, form integration: "should reflect changes in form values and touched state".
6. `ngsw-12` **does not loop writeValue back through onChange (regression)** (browser; gap)

## switch-primitive.test.ts

### roles & attributes

1. `ngsw-13` **should render with a generated id and default unchecked state** (browser; covered)
   brain, with aria-label: "auto-generates an id when the id is null so a label can target the button".
2. `ngsw-14` **should reflect a provided id and initial checked state** (browser; covered)
   brain, thumb data-state: "reflects the checked state", and brain, with aria-label: "unchecked by default" for the id.
3. `ngsw-15` **should not set the type attribute on a non-button element** (browser; not applicable)
   Ours always renders a button.
4. `ngsw-16` **should expose disabled state via aria and data attributes on a button** (browser; covered)
   e2e manual, disabled switch: "should not be interactive when disabled". Ours uses the native `disabled` attribute and `data-disabled`.
5. `ngsw-17` **should not set the native disabled attribute on a non-button element** (browser; not applicable)
   Ours always renders a button.
6. `ngsw-18` **should not expose aria-required by default** (browser; gap)
7. `ngsw-19` **should expose aria-required="true" when required** (browser; covered)
   brain, with aria-label: "preserves static required when the form field has no required validator".

### toggle interaction

1. `ngsw-20` **should toggle on click when enabled and emit changes** (browser; covered)
   e2e, form integration: "should reflect changes in form values and touched state".
2. `ngsw-21` **should not toggle or emit when disabled, and resume once enabled** (browser; gap)
   brain ngModel "should do nothing when disabled" covers the first half; nothing enables it again.
3. `ngsw-22` **should toggle on the Space key when the element is not a button** (browser; not applicable)
   Ours always renders a button.
4. `ngsw-23` **should toggle on the Enter key when the element is not a button** (browser; not applicable)
   Ours always renders a button.
5. `ngsw-24` **should toggle once on the Space key when the element is a button** (browser; covered)
   brain, inside label: "focus with tab and space toggles".
6. `ngsw-25` **should toggle once on the Enter key when the element is a button** (browser; covered)
   brain, inside label: "focus with tab and enter toggles".
7. `ngsw-26` **should not toggle repeatedly while Space is held on a non-button** (browser; not applicable)
   Ours always renders a button.
8. `ngsw-27` **should toggle on every repeat while Enter is held on a non-button** (browser; not applicable)
   Ours always renders a button.
9. `ngsw-28` **should not toggle on activation keys when a non-button is disabled** (browser; not applicable)
   Ours always renders a button.
10. `ngsw-29` **should not toggle on unrelated keys** (browser; gap)

### toggleOnEnter

1. `ngsw-30` **should not toggle on Enter but still toggle on Space on a non-button when toggleOnEnter is false** (browser; not applicable)
   Ours always renders a button.
2. `ngsw-31` **should block the native Enter activation but keep Space on a button when toggleOnEnter is false** (browser; missing feature)
   We have no `toggleOnEnter`.
3. `ngsw-32` **should not toggle on Enter when toggleOnEnter is false in the global config** (browser; missing feature)
   We have no switch config token.
4. `ngsw-33` **should let the input override the global config** (browser; missing feature)

### controlled mode

1. `ngsw-34` **should reflect an external two-way binding on click** (browser; gap)
   `[(checked)]` works through the `checked` input and the `checkedChange` output; no test.

### directive API

1. `ngsw-35` **should toggle via the toggle() method** (browser; missing feature)
   Our `toggle()` is protected.
2. `ngsw-36` **should update state silently when setChecked is called with emit: false** (browser; gap)
   `checked.set()` changes the state without an output; no test.

### controlled mode (no round-trip)

1. `ngsw-37` **should emit checkedChange on click but not update the DOM when the parent does not update the binding** (browser; missing feature)
   Ours updates itself on a click whatever the binding does; there is no controlled mode.

### defaultChecked (uncontrolled)

1. `ngsw-38` **should start checked from the default value** (browser; covered)
   brain, thumb data-state: "reflects the checked state". Our `checked` input is the start value.
2. `ngsw-39` **should let a click override the default value (uncontrolled)** (browser; gap)
3. `ngsw-40` **should prefer a controlled value over the default value when both are provided** (browser; missing feature)
   We have no `defaultChecked`.
4. `ngsw-41` **should stay uncontrolled when the checked binding is explicitly undefined** (browser; missing feature)
   We have no separate controlled and uncontrolled modes.

## switch-signal-forms.test.ts

1. `ngsw-42` **reflects the initial field value** (browser; gap)
2. `ngsw-43` **updates the model on click and the DOM on a model change** (browser; gap)
3. `ngsw-44` **reflects the disabled state from the field** (browser; gap)
4. `ngsw-45` **does not toggle while the field is disabled** (browser; gap)
5. `ngsw-46` **marks the field as touched on focusout** (browser; gap)
6. `ngsw-47` **reports validation errors from the field** (browser; covered)
   brain, with aria-label: "exposes required and invalid state on the switch button".

# Our own Angular traces

1. `ng-sw-1` **a static required attribute stays when the signal form field has no required validator** (browser; covered)
   brain, with aria-label: "preserves static required when the form field has no required validator".
2. `ng-sw-2` **the size input is reflected as data-size on the button** (browser; covered)
   brain, size: both tests, "defaults data-size to default on the button" and "reflects the size input on the button".
3. `ng-sw-3` **content projected into the thumb is rendered** (browser; covered)
   brain ngModel: "should display the thumb content".
4. `ng-sw-4` **the label of the switch gets data-disabled with the disabled state** (browser; covered)
   e2e manual, disabled switch: "should not be interactive when disabled".
5. `ng-sw-5` **the host carries the id and name with a -switch suffix and the button carries them without it** (browser; covered)
   brain, outside label with aria-labelledby: "unchecked by default".
6. `ng-sw-6` **renders on the server without reading the DOM** (server; gap)
   The label lookup runs only in the browser. No server test.

## 1.x

Every 1.x test of the switch, once, under its spec file, with its title word for word. The switch is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/switch/src/lib/brn-switch-ng-model.spec.ts

1. `old-sw-1` **click should toggle value correctly** (browser)
2. `old-sw-2` **should set input as default correctly and click should toggle then** (browser)
3. `old-sw-3` **should set input as default correctly and enter should toggle then** (browser)
4. `old-sw-4` **should do nothing when disabled** (browser)
5. `old-sw-5` **should display the thumb content** (browser)

### libs/brain/switch/src/lib/brn-switch.spec.ts

1. `old-sw-6` **unchecked by default** (browser)
   In `BrnSwitchComponent › with aria-label`, line 167.
2. `old-sw-7` **merges consumer and Field descriptions on the switch button** (browser)
3. `old-sw-8` **auto-generates an id when the id is null so a label can target the button** (browser)
4. `old-sw-9` **exposes required and invalid state on the switch button** (browser)
5. `old-sw-10` **preserves static required when the form field has no required validator** (browser)
6. `old-sw-11` **mouse click on element toggles** (browser)
   In `BrnSwitchComponent › with aria-label`, line 226.
7. `old-sw-12` **focus with tab and enter toggles** (browser)
   In `BrnSwitchComponent › with aria-label`, line 234.
8. `old-sw-13` **focus with tab and space toggles** (browser)
   In `BrnSwitchComponent › with aria-label`, line 245.
9. `old-sw-14` **unchecked by default** (browser)
   In `BrnSwitchComponent › inside <label>`, line 259.
10. `old-sw-15` **mouse click on element toggles** (browser)
    In `BrnSwitchComponent › inside <label>`, line 263.
11. `old-sw-16` **focus with tab and enter toggles** (browser)
    In `BrnSwitchComponent › inside <label>`, line 271.
12. `old-sw-17` **focus with tab and space toggles** (browser)
    In `BrnSwitchComponent › inside <label>`, line 282.
13. `old-sw-18` **unchecked by default** (browser)
    In `BrnSwitchComponent › outside <label> with aria-labelledby`, line 296.
14. `old-sw-19` **mouse click on element toggles** (browser)
    In `BrnSwitchComponent › outside <label> with aria-labelledby`, line 300.
15. `old-sw-20` **focus with tab and enter toggles** (browser)
    In `BrnSwitchComponent › outside <label> with aria-labelledby`, line 308.
16. `old-sw-21` **focus with tab and space toggles** (browser)
    In `BrnSwitchComponent › outside <label> with aria-labelledby`, line 319.
17. `old-sw-22` **unchecked by default** (browser)
    In `BrnSwitchComponent › outside <label> with for and id`, line 333.
18. `old-sw-23` **mouse click on element toggles** (browser)
    In `BrnSwitchComponent › outside <label> with for and id`, line 337.
19. `old-sw-24` **focus with tab and enter toggles** (browser)
    In `BrnSwitchComponent › outside <label> with for and id`, line 345.
20. `old-sw-25` **focus with tab and space toggles** (browser)
    In `BrnSwitchComponent › outside <label> with for and id`, line 356.
21. `old-sw-26` **defaults data-size to "default" on the button** (browser)
22. `old-sw-27` **reflects the size input on the button** (browser)
23. `old-sw-28` **is unchecked by default** (browser)
24. `old-sw-29` **reflects the checked state** (browser)

<!-- prettier-ignore -->
### libs/helm/switch/src/lib/__tests__/hlm-switch-form.spec.ts

1. `old-sw-30` **merges consumer and Field descriptions on the switch button** (browser)
2. `old-sw-31` **associates the field label with the switch button when no id is provided** (browser)

### apps/ui-e2e/src/switch/switch.manual.spec.ts

1. `old-sw-32` **should toggle switch state on component click** (browser)
   In `brn-switch accessibility and functionality tests › default`, line 62.
2. `old-sw-33` **should show visible focus indication for keyboard users** (browser)
3. `old-sw-34` **should toggle switch state on component click** (browser)
   In `brn-switch accessibility and functionality tests › inside label`, line 99.
4. `old-sw-35` **should toggle switch state on component click** (browser)
   In `brn-switch accessibility and functionality tests › labeled with aria-labelledby`, line 111.
5. `old-sw-36` **should not be interactive when disabled** (browser)

### apps/ui-e2e/src/switch/switch.spec.ts

1. `old-sw-37` **should toggle switch state on thumb click** (browser)
   In `brn-switch accessibility and functionality tests › default`, line 110.
2. `old-sw-38` **should toggle switch state using [Tab][Enter] keys** (browser)
   In `brn-switch accessibility and functionality tests › default`, line 114.
3. `old-sw-39` **should toggle switch state using [Tab][Space] keys** (browser)
   In `brn-switch accessibility and functionality tests › default`, line 118.
4. `old-sw-40` **should toggle switch state by clicking on the label** (browser)
   In `brn-switch accessibility and functionality tests › inside label`, line 130.
5. `old-sw-41` **should toggle switch state on thumb click** (browser)
   In `brn-switch accessibility and functionality tests › inside label`, line 134.
6. `old-sw-42` **should toggle switch state using [Tab][Enter] keys** (browser)
   In `brn-switch accessibility and functionality tests › inside label`, line 138.
7. `old-sw-43` **should toggle switch state using [Tab][Space] keys** (browser)
   In `brn-switch accessibility and functionality tests › inside label`, line 142.
8. `old-sw-44` **should toggle switch state by clicking on the label** (browser)
   In `brn-switch accessibility and functionality tests › labeled with aria-labelledby`, line 154.
9. `old-sw-45` **should toggle switch state on thumb click** (browser)
   In `brn-switch accessibility and functionality tests › labeled with aria-labelledby`, line 158.
10. `old-sw-46` **should toggle switch state using [Tab][Enter] keys** (browser)
    In `brn-switch accessibility and functionality tests › labeled with aria-labelledby`, line 162.
11. `old-sw-47` **should toggle switch state using [Tab][Space] keys** (browser)
    In `brn-switch accessibility and functionality tests › labeled with aria-labelledby`, line 166.
12. `old-sw-48` **should reflect changes in form values and touched state** (browser)

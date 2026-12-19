# Checkbox traces

Sources, each test listed once:

- Base UI `packages/react/src/checkbox`, commit 37df60d (v1.10.0). Ids `cb-<n>`.
- Base UI `packages/react/src/checkbox-group`, commit 37df60d (v1.10.0). Ids `cbg-<n>`. Spartan has no checkbox group, so these traces are a missing feature or React-only.
- ng-primitives `packages/ng-primitives/checkbox`, commit 9c4c57d. Ids `ngcb-<n>`. ng-primitives has no checkbox group.
- Our own Angular traces: ids `ng-cb-<n>`.
- 1.x tests of the checkbox, commit 1018df53. Ids `old-cb-<n>`, in the last part.

The checkbox (`libs/brain/checkbox`) is one component, `brn-checkbox`. Its host is `display: contents` and renders a native `<button role="checkbox">`; ARIA state is on the button and the `data-*` state hooks are on both. It has no hidden native input, so it takes no part in native form submission or native validation, and it has no `readOnly`, `value` or `uncheckedValue`. It has a `checked` input that is also the start value (a `linkedSignal`), a `checkedChange` output, an `indeterminate` model, `disabled`, `required` and `forceInvalid`. It is a `ControlValueAccessor` and gets its form state (`data-touched`, `data-dirty`, `data-invalid`) from `BrnFieldControl`. It has no Indicator part: the helm checkbox (`libs/helm/checkbox`) renders a check icon inside the button while the checkbox is checked or indeterminate.

Each note holds the layer and one status:

- **covered**: a spartan test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. When ours behaves differently, the note says so.
- **missing feature**: upstream has an API or behaviour we do not have.
- **react-only**: the test is about React (render props, refs, keys, Strict Mode, React SSR, React 17, prop forwarding). Out of the total.
- **not applicable**: the behaviour belongs to another part of the stack in Angular. Out of the total.

Every test here is a browser test.

Spec files: `brain` is `libs/brain/checkbox/src/lib/brn-checkbox.spec.ts`, `brain ngModel` is `libs/brain/checkbox/src/lib/brn-checkbox-ng-model.spec.ts`, `brain form` is `libs/brain/checkbox/src/lib/brn-checkbox-form.spec.ts`, `helm form` is `libs/helm/checkbox/src/lib/hlm-checkbox-form.spec.ts`, `helm field` is `libs/helm/checkbox/src/lib/__tests__/hlm-checkbox-form.spec.ts`, `e2e` is `apps/ui-e2e/src/checkbox/checkbox.spec.ts`. In `brain` the same titles repeat in four `describe` blocks; the block is named in front of the title.

A family (`it.each`) is one line.

# Base UI checkbox tests

## CheckboxRoot.test.tsx

1. `cb-1` **describeConformance in CheckboxRoot.test.tsx** (react-only: ref type and render prop)

### ARIA attributes

1. `cb-2` **sets the correct aria attributes** (browser; covered)
   brain, with aria-label: "exposes required and invalid state on the checkbox button". The role and `aria-checked` are on the button, which is the element with the role.

### extra props

1. `cb-3` **can override the built-in attributes** (react-only: React prop spreading onto the root element)

### id

1. `cb-4` **drops an explicit id when the prop is removed (nativeButton=%s)** (browser; gap)
   Setting `id` back to `null` gives the auto id. brain, with aria-label: "auto-generates an id when the id is null so a label can target the button" starts from `null`; no test changes the id.
2. `cb-5` **does not reuse an unmounted Checkbox id for a keyed id-less Checkbox (nativeButton=%s)** (react-only: React keys and `useId`)
3. `cb-6` **defers an explicit id until hydration but keeps Field.Label associated during SSR (nativeButton=%s)** (react-only: React SSR hydration)

### prop: onClick

1. `cb-7` **propagates a single click event to ancestors per user click (nativeButton=%s)** (browser; gap)
   We have no hidden input that could repeat the click. No test counts the clicks an ancestor sees.
2. `cb-8` **does not propagate to ancestors when stopPropagation() is called (nativeButton=%s)** (browser; gap)

### interactions

1. `cb-9` **tolerates imperative interaction in its ref callback before the hidden input mounts** (react-only: ref callback and the hidden input)
2. `cb-10` **should change its state when clicked** (browser; covered)
   brain, with aria-label: "mouse click on element toggles".
3. `cb-11` **should update its state when changed from outside** (browser; covered)
   brain form: "should emit false when a checked checkbox is clicked". The form sets the value, then a click turns it off.
4. `cb-12` **should call onCheckedChange when clicked** (browser; covered)
   brain form: "should emit true when an unchecked checkbox is clicked". The output is `checkedChange`.
5. `cb-13` **does not update its state when onCheckedChange cancels the event** (browser; missing feature)
   `checkedChange` carries only the new value; a change cannot be cancelled.
6. `cb-14` **should report keyboard modifier event properties when calling onCheckedChange** (browser; missing feature)
   `checkedChange` carries no event details.
7. `cb-15` **should update its state if the underlying input is toggled** (browser; missing feature)
   We have no hidden native input.
8. `cb-16` **ignores a hidden input click canceled before React handles it** (react-only: React event handling of the hidden input)
9. `cb-17` **can be activated with Space key** (browser; covered)
   brain, with aria-label: "focus with tab and space toggles".
10. `cb-18` **does not activate with Enter key** (browser; gap)
    Ours toggles on Enter, as a native button does, and tests prove it (brain: "focus with tab and enter toggles"). To decide: follow Base UI and WAI-ARIA, or keep Enter.

### prop: disabled

1. `cb-19` **uses aria-disabled instead of HTML disabled** (browser; gap)
   Ours sets the native `disabled` attribute on the button, so a disabled checkbox cannot take focus.
2. `cb-20` **should not change its state when clicked** (browser; covered)
   brain ngModel: "should do nothing when disabled".

### prop: readOnly

1. `cb-21` **should have the `aria-readonly` attribute** (browser; missing feature)
   We have no `readOnly` input.
2. `cb-22` **should not have the aria attribute when `readOnly` is not set** (browser; missing feature)
3. `cb-23` **should not change its state when clicked** (browser; missing feature)
4. `cb-24` **should not change its state when its label is clicked** (browser; missing feature)

### prop: indeterminate

1. `cb-25` **should set the `aria-checked` attribute as "mixed"** (browser; covered)
   e2e, indeterminate: "click interactions should render as indeterminate, become checked on label click, become unchecked on checkbox click".
2. `cb-26` **should not change its state when clicked** (browser; gap)
   Ours leaves the indeterminate state on a click and turns checked, as ng-primitives does (e2e, indeterminate). Base UI keeps it indeterminate.
3. `cb-27` **should not have the aria attribute when `indeterminate` is not set** (browser; covered)
   brain, with aria-label: "unchecked by default". It checks `aria-checked="false"`.
4. `cb-28` **should not be overridden by `checked` prop** (browser; gap)
   `indeterminate` wins over `checked` in our code; no test sets both.
5. `cb-29` **sets the native input state when indeterminate** (browser; missing feature)
   We have no hidden native input.
6. `cb-30` **keeps the native input state when checked changes while indeterminate remains** (browser; missing feature)
   We have no hidden native input.
7. `cb-31` **sets indeterminate style hooks on the root and indicator** (browser; covered)
   e2e, indeterminate: "click interactions should render as indeterminate, become checked on label click, become unchecked on checkbox click". `data-state="indeterminate"` on the host; there is no Indicator part.
8. `cb-32` **sets grouped parent aria when manually indeterminate** (browser; missing feature)
   We have no checkbox group.
9. `cb-33` **sets grouped parent native input state when manually indeterminate** (browser; missing feature)
   We have no checkbox group.

### root tests

1. `cb-34` **should update its state if the underlying input is toggled** (browser; missing feature)
   We have no hidden native input.
2. `cb-35` **should place the style hooks on the root and the indicator** (browser; covered)
   brain, with aria-label: "mouse click on element toggles". `data-state`, `data-disabled` and `data-focus` on the host and the button. We have no `data-readonly` or `data-required`, and no Indicator part.
3. `cb-36` **should set the name attribute only on the input** (browser; missing feature)
   We have no hidden native input; `name` goes on the button, and on the host with a `-checkbox` suffix.

### with native label

1. `cb-37` **should toggle the checkbox when a wrapping label is clicked** (browser; covered)
   brain, inside label: "mouse click on element toggles".
2. `cb-38` **should toggle the checkbox when a explicitly linked label is clicked** (browser; covered)
   brain, outside label with for and id: "mouse click on element toggles".
3. `cb-39` **should associate `id` with the native button when `nativeButton=true`** (browser; covered)
   brain, outside label with for and id: "unchecked by default". Ours is always a native button and the `id` is on it.
4. `cb-40` **falls back to the Field control id when id is empty** (browser; covered)
   helm field: "associates the field label with the checkbox button when no id is provided".
5. `cb-41` **assigns an input id to a valueless child in a parent checkbox group** (browser; missing feature)
   We have no checkbox group.
6. `cb-42` **assigns a root id to a valueless native button in a parent checkbox group** (browser; missing feature)
   We have no checkbox group.

### Form

1. `cb-43` **triggers native HTML validation on submit** (browser; missing feature)
   We have no hidden native input, so no native validation.
2. `cb-44` **clears external errors on change** (browser; missing feature)
   We have no Form part with external errors.
3. `cb-45` **should include the checkbox value in form submission, matching native checkbox behavior** (browser; missing feature)
   No native form submission.
4. `cb-46` **submits the form when Enter is pressed while focused** (browser; missing feature)
   Enter toggles ours; it does not submit the form.
5. `cb-47` **does not submit the form with Enter when the consumer prevents default** (browser; missing feature)
6. `cb-48` **does not submit the form with Enter when an ancestor prevents default** (browser; missing feature)
7. `cb-49` **submits the form with Enter when readOnly** (browser; missing feature)
8. `cb-50` **submits the form once with Enter when rendered as a native button** (browser; missing feature)
9. `cb-51` **does not submit the form with Enter when there is no submit button** (browser; missing feature)
10. `cb-52` **does not submit the form with Enter when the default button is disabled** (browser; missing feature)
11. `cb-53` **submits to an external form when `form` is provided** (browser; missing feature)
12. `cb-54` **submits to an external form with Enter when `form` is provided** (browser; missing feature)
13. `cb-55` **submits uncheckedValue to an external form when unchecked** (browser; missing feature)
14. `cb-56` **should include the custom checkbox value in form submission, matching native checkbox behavior** (browser; missing feature)
15. `cb-57` **matches native checkbox form submission behavior** (browser; missing feature)
16. `cb-58` **should submit uncheckedValue when checkbox is unchecked and uncheckedValue is specified** (browser; missing feature)
17. `cb-59` **does not submit uncheckedValue when disabled** (browser; missing feature)
18. `cb-60` **should submit custom uncheckedValue when checkbox is unchecked** (browser; missing feature)

### Field

`BrnField` is the Field. It has no `disabled` or `name` input; those come from the form control. Validation is Angular forms' job (validators and `updateOn`); the checkbox only reports changes and touches.

1. `cb-61` **should receive disabled prop from Field.Root** (browser; missing feature)
   `BrnField` has no `disabled` input. A disabled form control disables the checkbox, see ngcb "reflects the disabled state from the form control".
2. `cb-62` **should receive name prop from Field.Root** (browser; missing feature)
   `BrnField` has no `name` input.
3. `cb-63` **[data-touched]** (browser; gap)
   The host has `data-touched` from the form control; no test reads it.
4. `cb-64` **[data-dirty]** (browser; gap)
   The host has `data-dirty` from the form control; no test reads it.
5. `cb-65` **adds [data-filled] attribute when checked after being initially unchecked** (browser; missing feature)
   We have no `data-filled`.
6. `cb-66` **removes [data-filled] attribute when unchecked after being initially checked** (browser; missing feature)
7. `cb-67` **clears [data-filled] when a controlled checkbox remounts unchecked** (browser; missing feature)
8. `cb-68` **adds [data-filled] attribute when any checkbox is filled when inside a group** (browser; missing feature)
9. `cb-69` **[data-focused]** (browser; covered)
   brain, with aria-label: "mouse click on element toggles". Ours is `data-focus`, on the host and the button.
10. `cb-70` **does not set [data-focused] when disabled** (browser; covered)
    brain, inside label: "disabled". The disabled checkbox is skipped by Tab and `data-focus` stays false.
11. `cb-71` **is removed when the focused checkbox becomes disabled** (browser; gap)
12. `cb-72` **is removed when the focused checkbox unmounts** (browser; gap)
13. `cb-73` **is kept when the checkbox is focused during mount in StrictMode** (react-only: React Strict Mode)
14. `cb-74` **[data-invalid]** (browser; gap)
    The host has `data-invalid` from the form control; no test reads it. brain "exposes required and invalid state on the checkbox button" reads `aria-invalid`.
15. `cb-75` **[data-valid]** (browser; missing feature)
    We have no `data-valid`.
16. `cb-76` **prop: validationMode=onSubmit** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`, not a checkbox input.
17. `cb-77` **props: validationMode=onChange** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`.
18. `cb-78` **validates once when changed by the user** (browser; not applicable)
    Angular forms runs the validators.
19. `cb-79` **revalidates when a controlled value changes externally** (browser; not applicable)
    Angular forms runs the validators.
20. `cb-80` **prop: validationMode=onBlur** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`.
21. `cb-81` **when label and checkbox are siblings** (browser; covered)
    helm field: "associates the field label with the checkbox button when no id is provided".
22. `cb-82` **sets `for` on the label** (browser; covered)
    helm field: "associates the field label with the checkbox button when no id is provided".
23. `cb-83` **Field.Description** (browser; covered)
    brain, with aria-label: "merges consumer and Field descriptions on the checkbox button". helm field: "merges consumer and Field descriptions on the checkbox button".

### accessible name

1. `cb-84` **should change state when clicking the checkbox if it has a wrapping label** (browser; gap)
   Our tests inside a label click the label text, not the button.
2. `cb-85` **sets `aria-labelledby` from a sibling label associated with the hidden input** (browser; gap)
   Ours sets `aria-labelledby` on the button to the id of a `label[for]` or a wrapping label, and gives the label an id when it has none. No test reads the attribute.
3. `cb-86` **updates fallback `aria-labelledby` when the hidden input id changes** (browser; gap)
4. `cb-87` **prefers `aria-label` over an associated label** (browser; gap)
   Ours sets `aria-labelledby` from a label even when `aria-label` is set, so the label wins.
5. `cb-88` **prefers a render element's `aria-label` over an associated label** (react-only: render prop)
6. `cb-89` **ignores a blank `aria-label` (%j)** (browser; gap)
   An empty `aria-label` is dropped; one of spaces is kept.
7. `cb-90` **updates the accessible name when `aria-label` is added, cleared, or removed** (browser; gap)
8. `cb-91` **updates the accessible name when the associated label mounts and unmounts** (browser; gap)
9. `cb-92` **can render a native button** (browser; covered)
   e2e, default: "click interactions should render as unchecked, become checked on label click, become unchecked on checkbox click". It checks `type="button"`.

### prop: indeterminate › grouped parent

1. `cb-109` **returns to the mixed value once no longer forced after a full cycle** (browser; missing feature)
   We have no checkbox group and no parent checkbox.
2. `cb-110` **checks every child while forced indeterminate after a full cycle** (browser; missing feature)
   We have no checkbox group and no parent checkbox.
3. `cb-111` **keeps the cycle when forced indeterminate while already mixed** (browser; missing feature)
   We have no checkbox group and no parent checkbox.

## CheckboxRoot.react17.test.tsx

1. `cb-93` **drops an explicit id when the prop is removed (nativeButton=%s), React 17** (react-only: React 17 id fallback)
2. `cb-94` **does not reuse an unmounted Checkbox id for a keyed id-less Checkbox (nativeButton=%s), React 17** (react-only: React 17 id fallback)
3. `cb-95` **assigns the label association once the fallback ids arrive (nativeButton=%s)** (react-only: React 17 id fallback)
4. `cb-96` **wires parent aria-controls once the fallback ids are assigned (nativeButton=%s)** (react-only: React 17 id fallback)

## CheckboxIndicator.test.tsx

We have no Indicator part. The helm checkbox shows its check icon with `@if`, while the checkbox is checked or indeterminate.

1. `cb-97` **describeConformance in CheckboxIndicator.test.tsx** (react-only: ref type and render prop)
2. `cb-98` **throws a descriptive error when rendered outside Checkbox.Root** (browser; missing feature)
   We have no Indicator part.
3. `cb-99` **should not render indicator by default** (browser; gap)
   The helm icon is not rendered while unchecked; no test checks it.
4. `cb-100` **should render indicator when checked** (browser; gap)
   The helm icon is rendered while checked; no test checks it.
5. `cb-101` **should keep indicator mounted when unchecked** (browser; missing feature)
   No `keepMounted`.
6. `cb-102` **should keep indicator mounted when checked** (browser; missing feature)
7. `cb-103` **should keep indicator mounted when indeterminate** (browser; missing feature)
8. `cb-104` **should remove the indicator when there is no exit animation defined** (browser; missing feature)
   No exit animation for the indicator.
9. `cb-105` **should remove the indicator when the animation finishes** (browser; missing feature)
10. `cb-106` **triggers enter animation via data-starting-style when mounting** (browser; missing feature)
11. `cb-107` **applies data-ending-style before unmount** (browser; missing feature)
12. `cb-108` **removes all indicators in a single commit when multiple checkboxes are unchecked** (react-only: React commit batching)

# Base UI checkbox group tests

Spartan has no checkbox group and no parent checkbox.

## CheckboxGroup.test.tsx

1. `cbg-1` **describeConformance in CheckboxGroup.test.tsx** (react-only: ref type and render prop)

### prop: id

1. `cbg-2` **is forwarded to the root element** (browser; missing feature)

### prop: value

1. `cbg-3` **should control the value** (browser; missing feature)
2. `cbg-4` **supports an empty string item value** (browser; missing feature)
3. `cbg-5` **treats a controlled value that becomes undefined as an empty array** (browser; missing feature)

### prop: onValueChange

1. `cbg-6` **should be called when the value changes** (browser; missing feature)
2. `cbg-7` **should treat an omitted defaultValue as an empty array** (browser; missing feature)
3. `cbg-8` **does not update the group when onValueChange cancels the event** (browser; missing feature)

### prop: defaultValue

1. `cbg-9` **treats null as an empty array** (browser; missing feature)
2. `cbg-10` **should set the initial value** (browser; missing feature)
3. `cbg-11` **keeps omitted defaults isolated between groups in Strict Mode** (react-only: React Strict Mode)

### prop: disabled

1. `cbg-12` **disables all checkboxes when `true`** (browser; missing feature)
2. `cbg-13` **does not disable all checkboxes when `false`** (browser; missing feature)
3. `cbg-14` **takes precedence over individual checkboxes** (browser; missing feature)

### Field

1. `cbg-15` **[data-dirty]** (browser; missing feature)
2. `cbg-16` **[data-filled] follows the group value even without a matching rendered checkbox** (browser; missing feature)
3. `cbg-17` **keeps a required error while another required checkbox in the group is unchecked** (browser; missing feature)
4. `cbg-18` **ignores a disabled required checkbox when validating the group** (browser; missing feature)
5. `cbg-19` **keeps validating the remaining required checkbox after a checked sibling unmounts** (browser; missing feature)
6. `cbg-20` **validationMode=onChange keeps the error until every required checkbox is ticked** (browser; missing feature)
7. `cbg-21` **validationMode=onBlur keeps the error until every required checkbox is ticked** (browser; missing feature)
8. `cbg-22` **does not leave a stale custom error when toggling checkboxes in a group** (browser; missing feature)
9. `cbg-23` **clears custom validity from disabled registered inputs when the group becomes valid** (browser; missing feature)
10. `cbg-24` **prop: validationMode=onSubmit** (browser; missing feature)
11. `cbg-25` **prop: validationMode=onChange** (browser; missing feature)
12. `cbg-26` **validates with the group value when toggling the parent checkbox** (browser; missing feature)
13. `cbg-27` **revalidates when the controlled value changes externally** (browser; missing feature)
14. `cbg-28` **prop: validationMode=onBlur** (browser; missing feature)

### Field.Label

1. `cbg-29` **keeps checkbox ids unique when the group shares one Field.Root (nativeButton=%s)** (browser; missing feature)
2. `cbg-30` **keeps checkbox ids unique in a shared Field.Root during SSR (nativeButton=%s)** (react-only: React SSR)
3. `cbg-31` **keeps ids unique without allValues in a shared Field.Root (nativeButton=%s)** (browser; missing feature)
4. `cbg-32` **labels the group rather than pointing Field.Label at one checkbox inside it** (browser; missing feature)
5. `cbg-33` **gives each checkbox in a shared Field.Root its own accessible name** (browser; missing feature)
6. `cbg-34` **associates Field.Label with a grouped Checkbox during SSR (nativeButton, parent)** (react-only: React SSR)
7. `cbg-35` **points parent aria-controls at the children once they register (nativeButton=%s)** (browser; missing feature)
8. `cbg-36` **implicit association** (browser; missing feature)
9. `cbg-37` **explicit association** (browser; missing feature)

### Field.Description

1. `cbg-38` **links the group and individual checkboxes** (browser; missing feature)

### Form values

1. `cbg-39` **projects selected enabled checkboxes while preserving the logical validation value** (browser; missing feature)
2. `cbg-40` **omits selected unmounted checkboxes while retaining group state across remounts** (browser; missing feature)
3. `cbg-41` **preserves the logical field-name value when Checkbox.Root has no value prop** (browser; missing feature)
4. `cbg-42` **updates duplicate-value registrations before a parent layout effect submits** (react-only: React layout effect ordering)
5. `cbg-43` **omits selected checkboxes associated with another form** (browser; missing feature)
6. `cbg-44` **includes a context-portaled checkbox without native form association** (browser; missing feature)
7. `cbg-45` **includes a group fully portaled outside the form element** (browser; missing feature)
8. `cbg-46` **includes a portaled checkbox explicitly associated with the Form** (browser; missing feature)
9. `cbg-47` **omits checkboxes disabled by a fieldset** (browser; missing feature)

### Form

1. `cbg-48` **includes the checkbox group value in form submission** (browser; missing feature)
2. `cbg-49` **is validated as a group upon form submission** (browser; missing feature)
3. `cbg-50` **focuses the first checkbox when the field receives an error from Form** (browser; missing feature)
4. `cbg-51` **focuses the invalid checkbox when a later checkbox in the group fails validation** (browser; missing feature)
5. `cbg-52` **ignores required checkboxes associated with a different form** (browser; missing feature)
6. `cbg-53` **stops validating a checkbox after it changes form owner** (browser; missing feature)
7. `cbg-54` **validates and focuses required portaled checkboxes within the form** (browser; missing feature)
8. `cbg-55` **ignores a checkbox portaled into another form without a form attribute** (browser; missing feature)
9. `cbg-56` **skips a checkbox disabled by a fieldset when focusing Form errors** (browser; missing feature)
10. `cbg-57` **focuses a remaining checkbox when Form errors unmount the first checkbox** (browser; missing feature)
11. `cbg-58` **unblocks submission after every checkbox in the group unmounts** (browser; missing feature)
12. `cbg-59` **still runs custom validation after every checkbox in the group unmounts** (browser; missing feature)
13. `cbg-60` **clears a custom error when an inputless group becomes valid after submission** (browser; missing feature)
14. `cbg-61` **does not validate on change with validationMode=%s after the final checkbox unmounts** (browser; missing feature)
15. `cbg-62` **respects validationMode=%s when a controlled group starts without inputs** (browser; missing feature)
16. `cbg-63` **validates an inputless controlled group on change with validationMode=onChange** (browser; missing feature)
17. `cbg-64` **validates an initially empty group through the imperative action** (browser; missing feature)
18. `cbg-65` **skips a disabled representative checkbox on a later focus attempt** (browser; missing feature)
19. `cbg-66` **focuses the first child checkbox instead of a parent checkbox for Form errors** (browser; missing feature)
20. `cbg-67` **focuses a later invalid field when an inputless group is invalid without a control** (browser; missing feature)
21. `cbg-68` **focuses a later invalid field when every checkbox in an invalid group is disabled** (browser; missing feature)
22. `cbg-69` **excludes parent checkboxes from form submission** (browser; missing feature)
23. `cbg-70` **appends the id attribute of the error to aria-describedby of individual checkboxes** (browser; missing feature)

### Field

1. `cbg-91` **[data-dirty] is removed when the parent checkbox returns to the initial value** (browser; missing feature)
   We have no checkbox group and no parent checkbox.

## useCheckboxGroupParent.test.tsx

The parent checkbox. Our `indeterminate` model lets a consumer build one by hand; there is no group that does it.

1. `cbg-71` **should control child checkboxes** (browser; missing feature)
2. `cbg-72` **parent should be marked as mixed if some children are checked** (browser; missing feature)
3. `cbg-73` **updates uncontrolled parent-enabled groups from child clicks without duplicate callbacks** (browser; missing feature)
4. `cbg-74` **should correctly initialize the values array** (browser; missing feature)
5. `cbg-75` **should update the values array when a child checkbox is clicked** (browser; missing feature)
6. `cbg-76` **should apply space-separated aria-controls attribute with child names** (browser; missing feature)
7. `cbg-77` **keeps a custom child id in aria-controls** (browser; missing feature)
8. `cbg-78` **keeps a rendered child id in aria-controls (nativeButton=%s)** (browser; missing feature)
9. `cbg-79` **references the exposed child rather than its custom-id input without nativeButton** (browser; missing feature)
10. `cbg-80` **does not read aria-controls ids off Object.prototype** (browser; missing feature)
11. `cbg-81` **drops an unmounted child from aria-controls** (browser; missing feature)
12. `cbg-82` **keeps both ids for checkboxes sharing a value and retains the survivor** (browser; missing feature)
13. `cbg-83` **does not select a child without an identifying value** (browser; missing feature)
14. `cbg-84` **preserves initial state if mixed when parent is clicked** (browser; missing feature)
15. `cbg-85` **lets a parent checkbox cancel a parent-enabled group change** (browser; missing feature)
16. `cbg-86` **lets a child checkbox cancel a parent-enabled group change** (browser; missing feature)
17. `cbg-87` **does not advance the parent toggle cycle when the group cancels a parent change** (browser; missing feature)
18. `cbg-88` **does not remember a child change the group cancels** (browser; missing feature)
    Title changed upstream in v1.10.0 (d6abbb8).
19. `cbg-89` **handles unchecked disabled checkboxes** (browser; missing feature)
20. `cbg-90` **handles checked disabled checkboxes** (browser; missing feature)
21. `cbg-92` **returns to the mixed value in its original order** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
22. `cbg-93` **keeps it checked when it was disabled after checking all** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
23. `cbg-94` **keeps it unchecked when it was disabled after unchecking all** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
24. `cbg-95` **returns to the mixed value around it** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
25. `cbg-96` **checks every child once a child is enabled after checking all from an empty group** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
26. `cbg-97` **checks every remaining child after unchecking all and the list shrinks** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
27. `cbg-98` **checks every child after unchecking all and the list grows** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
28. `cbg-99` **unchecks every child once a disabled checked child is enabled after checking all** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
29. `cbg-100` **cycles an uncontrolled group through all, none and the mixed value** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
30. `cbg-101` **checks every child after a child is checked and unchecked following a full cycle** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
31. `cbg-102` **returns to the mixed value after a child change is canceled** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
32. `cbg-103` **unchecks every child after all of them were checked from outside** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
33. `cbg-104` **keeps the cycle when the same values are set from outside in another order** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
34. `cbg-105` **returns to the second of two mixed values set from outside** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
35. `cbg-106` **keeps a disabled child checked from outside while toggling the others** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
36. `cbg-107` **checks every child once a child is enabled after checking all around a disabled checked one** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
37. `cbg-108` **does not return to a mixed value that was cleared from outside** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
38. `cbg-109` **treats an outside value after a canceled change as a new mixed value** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
39. `cbg-110` **treats an outside value after an ignored change as a new mixed value** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
40. `cbg-111` **keeps the mixed value when a forced indeterminate change is canceled** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
41. `cbg-112` **keeps the cycle when a change is landed synchronously** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
42. `cbg-113` **keeps the cycle when the handler filters the value** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
43. `cbg-114` **keeps a child change that lands after the parent was clicked** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
44. `cbg-115` **returns to a mixed value set from outside while changes are deferred** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
45. `cbg-116` **keeps the cycle when a derived value rerenders before a deferred change lands** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
46. `cbg-117` **$name** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
47. `cbg-118` **returns to a mixed value set $name** (browser; missing feature)
    We have no checkbox group and no parent checkbox.
48. `cbg-119` **retries a parent change when $name group keeps the same selection in a new array** (browser; missing feature)
    We have no checkbox group and no parent checkbox.

# ng-primitives checkbox tests

`ngpCheckbox` has a `checked` input with a separate `defaultChecked`; ours has one `checked` input that is the start value and is then owned by the checkbox. Forms tests are real Angular traces.

## checkbox-component.test.ts

1. `ngcb-1` **renders with correct initial ARIA attributes** (browser; covered)
   brain, with aria-label: "unchecked by default".
2. `ngcb-2` **is focusable via Tab** (browser; covered)
   brain, with aria-label: "focus with tab and space toggles".
3. `ngcb-3` **toggles aria-checked on click** (browser; covered)
   brain, with aria-label: "mouse click on element toggles".
4. `ngcb-4` **toggles aria-checked on Space keypress** (browser; covered)
   brain, with aria-label: "focus with tab and space toggles".
5. `ngcb-5` **does not toggle when disabled** (browser; covered)
   brain, outside label with for and id: "sets data-disabled to the label toggles do not change anything".

## checkbox-forms.test.ts

### template-driven forms

1. `ngcb-6` **reflects the initial [(ngModel)] value** (browser; covered)
   brain ngModel: "should set input as default correctly and click should toggle then".
2. `ngcb-7` **binds with [(ngModel)] two-way on click** (browser; covered)
   brain ngModel: "click should toggle value correctly".

### reactive forms

1. `ngcb-8` **reflects the initial form control value** (browser; gap)
2. `ngcb-9` **updates the form control on click and the DOM on setValue** (browser; gap)
   brain form reads the `checkedChange` output, not the control value or the DOM.
3. `ngcb-10` **reflects the disabled state from the form control** (browser; gap)
   `setDisabledState` disables the button; no test.
4. `ngcb-11` **does not toggle while the form control is disabled** (browser; gap)
5. `ngcb-12` **marks the control as touched on focusout** (browser; gap)
   Ours calls the touch callback on blur and on a toggle.
6. `ngcb-13` **clears the checked state when the control is reset** (browser; gap)
7. `ngcb-14` **does not loop writeValue back through onChange (regression)** (browser; gap)
   brain form "should not emit change when the value is set programmatically" checks the `checkedChange` output, not the form's change callback.

## checkbox-primitive.test.ts

### roles & attributes

1. `ngcb-15` **should have a role of checkbox** (browser; covered)
   brain, with aria-label: "unchecked by default".
2. `ngcb-16` **should have a tabindex of 0** (browser; covered)
   brain, with aria-label: "focus with tab and enter toggles". Tab reaches the button.
3. `ngcb-17` **should set the tabindex to -1 when disabled** (browser; covered)
   brain, inside label: "disabled". Tab skips the button.
4. `ngcb-18` **should set aria-checked to "false" when unchecked** (browser; covered)
   brain, inside label: "unchecked by default".
5. `ngcb-19` **should set aria-checked to "true" when checked** (browser; covered)
   brain, inside label: "mouse click on element toggles".
6. `ngcb-20` **should set aria-checked to "mixed" when indeterminate** (browser; covered)
   e2e, indeterminate: "[Tab][Space] interactions should render as indeterminate, become checked when pressing space, become unchecked when pressing enter space".
7. `ngcb-21` **should set data-checked only when checked** (browser; covered)
   brain, outside label with aria-labelledby: "mouse click on element toggles". Ours is `data-state="checked"`.
8. `ngcb-22` **should set data-indeterminate when indeterminate** (browser; covered)
   e2e, indeterminate: "[Tab][Enter] interactions should render as indeterminate, become checked when pressing enter, become unchecked when pressing enter again". Ours is `data-state="indeterminate"`.
9. `ngcb-23` **should set data-disabled when disabled** (browser; covered)
   brain, inside label: "disabled".
10. `ngcb-24` **should not expose aria-required by default** (browser; gap)
11. `ngcb-25` **should expose aria-required="true" when required** (browser; covered)
    brain, with aria-label: "preserves static required when the form field has no required validator".

### toggle interaction

1. `ngcb-26` **should emit checkedChange when clicked** (browser; covered)
   helm form: "should emit true when an unchecked checkbox is clicked".
2. `ngcb-27` **should not emit checkedChange when clicked and disabled** (browser; gap)
   brain ngModel "should do nothing when disabled" reads the model, not the output.
3. `ngcb-28` **should toggle on the Space key** (browser; covered)
   brain, outside label with aria-labelledby: "focus with tab and space toggles".
4. `ngcb-29` **should not toggle on the Space key when disabled** (browser; covered)
   brain, outside label with for and id: "sets data-disabled to the label toggles do not change anything".
5. `ngcb-30` **should not toggle on the Enter key (WAI-ARIA)** (browser; gap)
   Ours toggles on Enter, see cb "does not activate with Enter key".
6. `ngcb-31` **should resolve indeterminate to checked on click and clear indeterminate** (browser; covered)
   e2e, indeterminate: "click interactions should render as indeterminate, become checked on label click, become unchecked on checkbox click".

### controlled mode

1. `ngcb-32` **should reflect an external checked binding on click via two-way binding** (browser; gap)
   `[(checked)]` works through the `checked` input and the `checkedChange` output; no test.
2. `ngcb-33` **should emit checkedChange but not update the DOM when the binding is not updated** (browser; missing feature)
   Ours updates itself on a click whatever the binding does; there is no controlled mode.
3. `ngcb-34` **should prefer controlled checked over defaultChecked when both are provided** (browser; missing feature)
   We have no `defaultChecked`.

### defaultChecked (uncontrolled)

1. `ngcb-35` **should initialise unchecked with no defaultChecked** (browser; covered)
   brain, outside label with for and id: "unchecked by default".
2. `ngcb-36` **should initialise checked when defaultChecked is true** (browser; gap)
   Our `checked` input is the start value; no test starts checked through it.
3. `ngcb-37` **should stay uncontrolled when the checked binding is explicitly undefined** (browser; missing feature)
   We have no separate controlled and uncontrolled modes.
4. `ngcb-38` **should toggle freely from a defaultChecked start** (browser; gap)
5. `ngcb-39` **should not reset internal state when the parent re-renders with the same defaultChecked** (browser; gap)
   A `linkedSignal` only resets when the input value changes.
6. `ngcb-40` **should not reset internal state when defaultChecked changes after interaction** (browser; missing feature)
   Ours resets to the new `checked` input value; we have no `defaultChecked`.
7. `ngcb-41` **should not toggle when disabled in uncontrolled mode** (browser; covered)
   brain, inside label: "disabled".

### directive API

1. `ngcb-42` **should update state silently when setChecked is called with emit: false** (browser; gap)
   `checked.set()` changes the state without an output; no test.
2. `ngcb-43` **should toggle via the toggle() method** (browser; gap)
   `toggle()` is public; no test calls it.

## checkbox-signal-forms.test.ts

1. `ngcb-44` **reflects the initial field value** (browser; gap)
2. `ngcb-45` **updates the model on click and the DOM on a model change** (browser; gap)
3. `ngcb-46` **reflects the disabled state from the field** (browser; gap)
4. `ngcb-47` **does not toggle while the field is disabled** (browser; gap)
5. `ngcb-48` **marks the field as touched on focusout** (browser; gap)
6. `ngcb-49` **reports validation errors from the field** (browser; covered)
   brain, with aria-label: "exposes required and invalid state on the checkbox button".
7. `ngcb-50` **clears the touched and dirty state on reset** (browser; gap)

# Our own Angular traces

1. `ng-cb-1` **the checkbox does not emit checkedChange when a form sets its value** (browser; covered)
   brain form: "should not emit change when the value is set programmatically". helm form: "should not emit change when the value is set programmatically".
2. `ng-cb-2` **the helm checkbox passes a click to its reactive form control** (browser; covered)
   helm form: "should emit false when a checked checkbox is clicked".
3. `ng-cb-3` **a static required attribute stays when the signal form field has no required validator** (browser; covered)
   brain, with aria-label: "preserves static required when the form field has no required validator".
4. `ng-cb-4` **no touched output after the checkbox is destroyed while a blur is deferred** (browser; covered)
   brain, with aria-label: "does not emit touched after destruction while blur handling is deferred". The NG0953 case.
5. `ng-cb-5` **the label of the checkbox gets data-disabled with the disabled state** (browser; covered)
   brain, outside label with for and id: "sets data-disabled to the label toggles do not change anything".
6. `ng-cb-6` **the host carries the id and name with a -checkbox suffix and the button carries them without it** (browser; covered)
   brain, outside label with aria-labelledby: "unchecked by default".
7. `ng-cb-7` **renders on the server without reading the DOM** (server; gap)
   The label lookup runs only in the browser. No server test.

## 1.x

Every 1.x test of the checkbox, once, under its spec file, with its title word for word. The checkbox is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/checkbox/src/lib/brn-checkbox-form.spec.ts

1. `old-cb-1` **should not emit change when the value is set programmatically** (browser)
2. `old-cb-2` **should emit true when an unchecked checkbox is clicked** (browser)
3. `old-cb-3` **should emit false when a checked checkbox is clicked** (browser)

### libs/brain/checkbox/src/lib/brn-checkbox-ng-model.spec.ts

1. `old-cb-4` **click should toggle value correctly** (browser)
2. `old-cb-5` **should set input as default correctly and click should toggle then** (browser)
3. `old-cb-6` **should set input as default correctly and enter should toggle then** (browser)
4. `old-cb-7` **should do nothing when disabled** (browser)

### libs/brain/checkbox/src/lib/brn-checkbox.spec.ts

1. `old-cb-8` **unchecked by default** (browser)
   In `BrnCheckboxComponent › with aria-label`, line 201.
2. `old-cb-9` **merges consumer and Field descriptions on the checkbox button** (browser)
3. `old-cb-10` **auto-generates an id when the id is null so a label can target the button** (browser)
4. `old-cb-11` **exposes required and invalid state on the checkbox button** (browser)
5. `old-cb-12` **preserves static required when the form field has no required validator** (browser)
6. `old-cb-13` **mouse click on element toggles** (browser)
   In `BrnCheckboxComponent › with aria-label`, line 260.
7. `old-cb-14` **focus with tab and enter toggles** (browser)
   In `BrnCheckboxComponent › with aria-label`, line 268.
8. `old-cb-15` **focus with tab and space toggles** (browser)
   In `BrnCheckboxComponent › with aria-label`, line 279.
9. `old-cb-16` **does not emit touched after destruction while blur handling is deferred** (browser)
10. `old-cb-17` **unchecked by default** (browser)
    In `BrnCheckboxComponent › inside <label>`, line 309.
11. `old-cb-18` **mouse click on element toggles** (browser)
    In `BrnCheckboxComponent › inside <label>`, line 313.
12. `old-cb-19` **focus with tab and enter toggles** (browser)
    In `BrnCheckboxComponent › inside <label>`, line 321.
13. `old-cb-20` **focus with tab and space toggles** (browser)
    In `BrnCheckboxComponent › inside <label>`, line 332.
14. `old-cb-21` **disabled** (browser)
15. `old-cb-22` **unchecked by default** (browser)
    In `BrnCheckboxComponent › outside <label> with aria-labelledby`, line 359.
16. `old-cb-23` **mouse click on element toggles** (browser)
    In `BrnCheckboxComponent › outside <label> with aria-labelledby`, line 363.
17. `old-cb-24` **focus with tab and enter toggles** (browser)
    In `BrnCheckboxComponent › outside <label> with aria-labelledby`, line 371.
18. `old-cb-25` **focus with tab and space toggles** (browser)
    In `BrnCheckboxComponent › outside <label> with aria-labelledby`, line 382.
19. `old-cb-26` **unchecked by default** (browser)
    In `BrnCheckboxComponent › outside <label> with for and id`, line 396.
20. `old-cb-27` **mouse click on element toggles** (browser)
    In `BrnCheckboxComponent › outside <label> with for and id`, line 400.
21. `old-cb-28` **focus with tab and enter toggles** (browser)
    In `BrnCheckboxComponent › outside <label> with for and id`, line 408.
22. `old-cb-29` **focus with tab and space toggles** (browser)
    In `BrnCheckboxComponent › outside <label> with for and id`, line 419.
23. `old-cb-30` **sets data-disabled to the label toggles do not change anything** (browser)

<!-- prettier-ignore -->
### libs/helm/checkbox/src/lib/__tests__/hlm-checkbox-form.spec.ts

1. `old-cb-31` **merges consumer and Field descriptions on the checkbox button** (browser)
2. `old-cb-32` **associates the field label with the checkbox button when no id is provided** (browser)

### libs/helm/checkbox/src/lib/hlm-checkbox-form.spec.ts

1. `old-cb-33` **should not emit change when the value is set programmatically** (browser)
2. `old-cb-34` **should emit true when an unchecked checkbox is clicked** (browser)
3. `old-cb-35` **should emit false when a checked checkbox is clicked** (browser)

### apps/ui-e2e/src/checkbox/checkbox.spec.ts

1. `old-cb-36` **click interactions should render as unchecked, become checked on label click, become unchecked on checkbox click** (browser)
   In `checkbox › default`, line 74.
2. `old-cb-37` **[Tab][Enter] interactions should render as unchecked, become checked when pressing enter, become unchecked when pressing enter again** (browser)
   In `checkbox › default`, line 87.
3. `old-cb-38` **[Tab][Space] interactions should render as unchecked, become checked when pressing space, become unchecked when pressing enter space** (browser)
   In `checkbox › default`, line 93.
4. `old-cb-39` **click interactions should render as unchecked, become checked on label click, become unchecked on checkbox click** (browser)
   In `checkbox › inside label`, line 105.
5. `old-cb-40` **[Tab][Enter] interactions should render as unchecked, become checked when pressing enter, become unchecked when pressing enter again** (browser)
   In `checkbox › inside label`, line 111.
6. `old-cb-41` **[Tab][Space] interactions should render as unchecked, become checked when pressing space, become unchecked when pressing enter space** (browser)
   In `checkbox › inside label`, line 117.
7. `old-cb-42` **click interactions should render as unchecked, become checked on label click, become unchecked on checkbox click** (browser)
   In `checkbox › labeled with aria-labelledby`, line 129.
8. `old-cb-43` **[Tab][Enter] interactions should render as unchecked, become checked when pressing enter, become unchecked when pressing enter again** (browser)
   In `checkbox › labeled with aria-labelledby`, line 135.
9. `old-cb-44` **[Tab][Space] interactions should render as unchecked, become checked when pressing space, become unchecked when pressing enter space** (browser)
   In `checkbox › labeled with aria-labelledby`, line 141.
10. `old-cb-45` **click interactions should render as indeterminate, become checked on label click, become unchecked on checkbox click** (browser)
11. `old-cb-46` **[Tab][Enter] interactions should render as indeterminate, become checked when pressing enter, become unchecked when pressing enter again** (browser)
12. `old-cb-47` **[Tab][Space] interactions should render as indeterminate, become checked when pressing space, become unchecked when pressing enter space** (browser)

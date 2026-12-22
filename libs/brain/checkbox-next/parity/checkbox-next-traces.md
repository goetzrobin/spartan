# Checkbox (next) traces

The inventory of `checkbox-next`, the rewrite of the checkbox on the explicit-state architecture
(`libs/brain/checkbox-next`, `libs/helm/checkbox-next`, on the shared form control of
`libs/brain/form-control-next`), with the checkbox group that Base UI has and 1.x did not. Sources, each test
listed once:

- Base UI `packages/react/src/checkbox`, commit 37df60d (v1.10.0). Ids `cb-<n>`.
- Base UI `packages/react/src/checkbox-group`, commit 37df60d (v1.10.0). Ids `cbg-<n>`.
- ng-primitives `packages/ng-primitives/checkbox`, commit 9c4c57d. Ids `ngcb-<n>`. ng-primitives has no checkbox group.
- Our own Angular traces: ids `ng-cb-<n>`.
- 1.x tests of the checkbox, commit 1018df53. Ids `old-cb-<n>`, in the last part.

This file is named `checkbox-next-traces.md` because `libs/brain/checkbox/parity/checkbox-traces.md` already holds
the inventory of the 1.x checkbox and an inventory is found by its file name.

The checkbox is `brn-checkbox` (a component that renders a native `<button role="checkbox">` and a hidden
checkbox) or, for a styled checkbox, the `brnCheckboxRoot` directive with `brnCheckboxButton`,
`brn-checkbox-inputs`, `brnCheckboxIndicator` and `*brnCheckboxIndicatorPresence`. The value, disabled, read-only,
touched, focus and label state live in the form control model (`BrnFormControl`); the checkbox model turns a
press into a proposed value and an Enter press into a form submit. `checked` is controlled, `defaultChecked` is
the start value, `checkedChange` emits the boolean and `checkedChangeDetails` the cancelable details.
`indeterminate` is an input and a third way to show the checkbox, not a value: it is in neither model.
`name`, `value`, `uncheckedValue` and `form` go to the hidden inputs, which submit and validate natively.

The group is the `brnCheckboxGroup` directive. It is a form control of its own (`BrnFormControl<readonly
string[]>`, so `value`, `defaultValue`, `disabled`, `valueChange`, `valueChangeDetails`, ngModel, formControl and
formField work on it). A checkbox inside it with a `value` (or a `name`) shows whether the group holds that
value and proposes its change to the group; a `parent` checkbox in a group with `allValues` shows and toggles
them all. The group model holds the members and the last change it proposed: the proposed value, the
mixed selection the parent returns to (in its own order), whether a child or the parent made it (and from
which value), and the value stored at the first render after it was taken (`change-rendered`). As in Base UI's
`useCheckboxGroupParent`, a parent press cycles from the last proposed value through all, none and the mixed
selection; disabled children keep their state; the record is dropped when the value was set from outside or
when the parent's own `indeterminate` input is set while the group is not mixed. The parent's
`checkedChange` carries the checked state its press asked for, as Base UI passes the flipped state of the hidden
input (`CheckboxRoot.tsx`, `event.currentTarget.checked`), also when the group then leaves the parent mixed.

What a checkbox shows comes from three places (its form control, the `indeterminate` input, its group). An
indicator learns of a change through commands, not through an effect: the form control relays every value change
(`relay-value`, `relay-disabled`), the root sends `display-changed` for its inputs, a group sends
`notify-members`, and the checkbox model sends `notify-indicators`. One path is not covered: a grouped checkbox
identified by `name` alone (no `value`) whose `name` changes at run time keeps its indicator until the next
change; give such a checkbox a `value`.

Each note holds the layer and one status:

- **covered**: a test of the rewrite proves it and carries the id as a tag. The spec follows.
- **waits for a fix**: the upstream test is ported with its tag and fails until another library changes; the note
  names that library and what is missing. Not in the total until that fix lands with the test. No trace waits today:
  the Field and Form parts are `libs/brain/field-next` (`brnField`, `brnFieldItem`, `brnFieldLabel`,
  `brnFieldDescription`, `brnFieldError`, `form[brnForm]`), the checkbox and the group register with the field above
  them through `BrnFieldBinding`, and the group reports its member checkboxes to the field for validation, focus and
  the submitted value.
- **react-only**: the test is about React (render props, refs, keys, Strict Mode, React SSR, React 17, prop
  forwarding). Out of the total.
- **not applicable**: the behaviour belongs to another part of the stack in Angular, or is a recorded deliberate
  difference. The reason follows. Out of the total.

Spec files, all in `libs/brain/checkbox-next/src/lib`: `base-ui` is `brn-checkbox-base-ui.spec.ts`, `base-ui form`
is `brn-checkbox-base-ui-form.spec.ts`, `indicator` is `brn-checkbox-indicator.spec.ts`, `group` is
`brn-checkbox-group.spec.ts`, `parent` is `brn-checkbox-group-parent.spec.ts`, `ngp` is
`brn-checkbox-ng-primitives.spec.ts`, `ngp forms` is `brn-checkbox-ng-primitives-forms.spec.ts`, `1.x` is
`brn-checkbox-1x.spec.ts`, `field` is `brn-checkbox-field.spec.ts`, `group field` is
`brn-checkbox-group-field.spec.ts`, `group form` is `brn-checkbox-group-field-form.spec.ts`, `server` is
`brn-checkbox.server.spec.ts`. `helm` is
`libs/helm/checkbox-next/src/lib/hlm-checkbox.spec.ts` and `e2e` is
`apps/ui-e2e/src/checkbox-next/checkbox-next.spec.ts`. The three models have their own tables in `model/`
(`brn-checkbox-transition-table.spec.ts`, `libs/brain/core/pure/src/indicator-presence-transition-table.spec.ts`,
`brn-checkbox-group-transition-table.spec.ts`), and the form control has
`libs/brain/form-control-next/src/lib/model/brn-form-control-transition-table.spec.ts` and
`brn-form-control-governed.spec.ts`.

A family (`it.each`) is one line.

# Base UI checkbox tests

## CheckboxRoot.test.tsx

1. `cb-1` **describeConformance in CheckboxRoot.test.tsx** (react-only: ref type and render prop)

### ARIA attributes

1. `cb-2` **sets the correct aria attributes** (browser; covered)
   base-ui.

### extra props

1. `cb-3` **can override the built-in attributes** (react-only: React prop spreading onto the root element)

### id

1. `cb-4` **drops an explicit id when the prop is removed (nativeButton=%s)** (browser; covered)
   base-ui. The button takes the generated id again. The `for` of a Field.Label following the id is part of the field rewrite; a 1.x `hlmFieldLabel` follows it today (helm, old-cb-32).
2. `cb-5` **does not reuse an unmounted Checkbox id for a keyed id-less Checkbox (nativeButton=%s)** (react-only: React keys and `useId`)
3. `cb-6` **defers an explicit id until hydration but keeps Field.Label associated during SSR (nativeButton=%s)** (react-only: React SSR hydration)

### prop: onClick

1. `cb-7` **propagates a single click event to ancestors per user click (nativeButton=%s)** (browser; covered)
   base-ui. The click on the hidden checkbox stops there, so an ancestor sees one click.
2. `cb-8` **does not propagate to ancestors when stopPropagation() is called (nativeButton=%s)** (browser; covered)
   base-ui. The click on the hidden checkbox stops there, so an ancestor sees one click.

### interactions

1. `cb-9` **tolerates imperative interaction in its ref callback before the hidden input mounts** (react-only: ref callback and the hidden input)
2. `cb-10` **should change its state when clicked** (browser; covered)
   base-ui.
3. `cb-11` **should update its state when changed from outside** (browser; covered)
   base-ui.
4. `cb-12` **should call onCheckedChange when clicked** (browser; covered)
   base-ui.
5. `cb-13` **does not update its state when onCheckedChange cancels the event** (browser; covered)
   base-ui. `checkedChangeDetails` carries `cancel()`; a canceled change emits no `checkedChange`.
6. `cb-14` **should report keyboard modifier event properties when calling onCheckedChange** (browser; covered)
   base-ui. `checkedChangeDetails.event` is the click, with its modifier keys.
7. `cb-15` **should update its state if the underlying input is toggled** (browser; covered)
   base-ui. A click on the hidden checkbox is prevented and sent to the model as a proposal, so the input never runs ahead of the checkbox.
8. `cb-16` **ignores a hidden input click canceled before React handles it** (react-only: React event handling of the hidden input)
9. `cb-17` **can be activated with Space key** (browser; covered)
   base-ui.
10. `cb-18` **does not activate with Enter key** (browser; covered)
    base-ui. Enter does not toggle; it submits the form the checkbox belongs to (cb-46). The 1.x checkbox toggled on Enter: migration `checkbox-1x:enter-key`.

### prop: disabled

1. `cb-19` **uses aria-disabled instead of HTML disabled** (browser; deliberate difference; not applicable)
   Deliberate difference, the same as the switch (sw-20). Base UI renders a `span` by default, which has no `disabled` attribute, so it sets only `aria-disabled`. Ours is always a native `button`, and for a native button Base UI itself sets the HTML `disabled` attribute (`useButton`, `native`). We set both `disabled` and `aria-disabled="true"`, as ng-primitives does on a button and as 1.x did, so a disabled checkbox leaves the tab order (ngcb-17). Matching the span would let a disabled native button take focus, which no 1.x user expects. Proven by base-ui: "sets aria-disabled and, on its native button, the HTML disabled attribute" (ng-cb-8).
2. `cb-20` **should not change its state when clicked** (browser; covered)
   base-ui. `readonly` is the input (Base UI `readOnly`).

### prop: readOnly

1. `cb-21` **should have the `aria-readonly` attribute** (browser; covered)
   base-ui. `readonly` is the input (Base UI `readOnly`).
2. `cb-22` **should not have the aria attribute when `readOnly` is not set** (browser; covered)
   base-ui. `readonly` is the input (Base UI `readOnly`).
3. `cb-23` **should not change its state when clicked** (browser; covered)
   base-ui. `readonly` is the input (Base UI `readOnly`).
4. `cb-24` **should not change its state when its label is clicked** (browser; covered)
   base-ui. `readonly` is the input (Base UI `readOnly`).

### prop: indeterminate

1. `cb-25` **should set the `aria-checked` attribute as "mixed"** (browser; covered)
   base-ui.
2. `cb-26` **should not change its state when clicked** (browser; covered)
   base-ui. `indeterminate` is an input the application owns: a click proposes the other checked value and the mixed mark stays until the input changes. 1.x cleared it on a click: migration `checkbox-1x:indeterminate-stays`.
3. `cb-27` **should not have the aria attribute when `indeterminate` is not set** (browser; covered)
   base-ui. `data-indeterminate` replaces `data-checked` / `data-unchecked`; the 1.x `data-state` is gone (migration `checkbox-1x:data-state`).
4. `cb-28` **should not be overridden by `checked` prop** (browser; covered)
   base-ui. `data-indeterminate` replaces `data-checked` / `data-unchecked`; the 1.x `data-state` is gone (migration `checkbox-1x:data-state`).
5. `cb-29` **sets the native input state when indeterminate** (browser; covered)
   base-ui. `data-indeterminate` replaces `data-checked` / `data-unchecked`; the 1.x `data-state` is gone (migration `checkbox-1x:data-state`).
6. `cb-30` **keeps the native input state when checked changes while indeterminate remains** (browser; covered)
   base-ui. `data-indeterminate` replaces `data-checked` / `data-unchecked`; the 1.x `data-state` is gone (migration `checkbox-1x:data-state`).
7. `cb-31` **sets indeterminate style hooks on the root and indicator** (browser; covered)
   base-ui. `data-indeterminate` replaces `data-checked` / `data-unchecked`; the 1.x `data-state` is gone (migration `checkbox-1x:data-state`).
8. `cb-32` **sets grouped parent aria when manually indeterminate** (browser; covered)
   base-ui.
9. `cb-33` **sets grouped parent native input state when manually indeterminate** (browser; covered)
   base-ui.

### root tests

1. `cb-34` **should update its state if the underlying input is toggled** (browser; covered)
   base-ui.
2. `cb-35` **should place the style hooks on the root and the indicator** (browser; covered)
   base-ui. `data-checked`, `data-unchecked`, `data-disabled`, `data-readonly`, `data-required` on the host, the button and the indicator.
3. `cb-36` **should set the name attribute only on the input** (browser; covered)
   base-ui. 1.x put `name` on the button and the host: migration `checkbox-1x:name-on-input`.

### with native label

1. `cb-37` **should toggle the checkbox when a wrapping label is clicked** (browser; covered)
   base-ui form. Ours is always a native button; the `id` is on it and the host carries it with a `-checkbox` suffix.
2. `cb-38` **should toggle the checkbox when a explicitly linked label is clicked** (browser; covered)
   base-ui form. Ours is always a native button; the `id` is on it and the host carries it with a `-checkbox` suffix.
3. `cb-39` **should associate `id` with the native button when `nativeButton=true`** (browser; covered)
   base-ui form. Ours is always a native button; the `id` is on it and the host carries it with a `-checkbox` suffix.
4. `cb-40` **falls back to the Field control id when id is empty** (browser; covered)
   helm: "associates the field label with the checkbox button when no id is provided". With the 1.x `hlmFieldLabel`.
5. `cb-41` **assigns an input id to a valueless child in a parent checkbox group** (browser; covered)
   base-ui form. One test: the labelable element is always the native button.
6. `cb-42` **assigns a root id to a valueless native button in a parent checkbox group** (browser; covered)
   base-ui form. One test: the labelable element is always the native button.

### Form

1. `cb-43` **triggers native HTML validation on submit** (browser; covered)
   base-ui form. Native validation of the hidden required checkbox blocks the submit. Showing a `brnFieldError` for it is cb-76.
2. `cb-44` **clears external errors on change** (browser; covered)
   field. `form[brnForm]` `[errors]`: the error shows and the checkbox is `aria-invalid` until the first change. The error part stays in the DOM with `hidden`.
3. `cb-45` **should include the checkbox value in form submission, matching native checkbox behavior** (browser; covered)
   base-ui form. The `name` is on the checkbox; a name from Field.Root is cb-62.
4. `cb-46` **submits the form when Enter is pressed while focused** (browser; covered)
   base-ui form. The `name` is on the checkbox; a name from Field.Root is cb-62.
5. `cb-47` **does not submit the form with Enter when the consumer prevents default** (browser; covered)
   base-ui form. The `name` is on the checkbox; a name from Field.Root is cb-62.
6. `cb-48` **does not submit the form with Enter when an ancestor prevents default** (browser; covered)
   base-ui form. The `name` is on the checkbox; a name from Field.Root is cb-62.
7. `cb-49` **submits the form with Enter when readOnly** (browser; covered)
   base-ui form. The `name` is on the checkbox; a name from Field.Root is cb-62.
8. `cb-50` **submits the form once with Enter when rendered as a native button** (browser; covered)
   base-ui form: "submits the form when Enter is pressed while focused". Ours is always the native button; it counts one submit and one click of the submitter.
9. `cb-51` **does not submit the form with Enter when there is no submit button** (browser; covered)
   base-ui form.
10. `cb-52` **does not submit the form with Enter when the default button is disabled** (browser; covered)
    base-ui form.
11. `cb-53` **submits to an external form when `form` is provided** (browser; covered)
    base-ui form.
12. `cb-54` **submits to an external form with Enter when `form` is provided** (browser; covered)
    base-ui form.
13. `cb-55` **submits uncheckedValue to an external form when unchecked** (browser; covered)
    base-ui form.
14. `cb-56` **should include the custom checkbox value in form submission, matching native checkbox behavior** (browser; covered)
    base-ui form.
15. `cb-57` **matches native checkbox form submission behavior** (browser; covered)
    base-ui form.
16. `cb-58` **should submit uncheckedValue when checkbox is unchecked and uncheckedValue is specified** (browser; covered)
    base-ui form.
17. `cb-59` **does not submit uncheckedValue when disabled** (browser; covered)
    base-ui form.
18. `cb-60` **should submit custom uncheckedValue when checkbox is unchecked** (browser; covered)
    base-ui form.

### Field

The Field is `brnField` of `libs/brain/field-next`. Its `disabled` and `name` reach the checkbox, and without a forms library it validates natively with `validationMode` and `[validate]`, as Base UI. With Angular forms, validation is the forms' job (validators and `updateOn`); the checkbox reports changes and touches. The `data-*` marks are read on the checkbox button unless a note says the root.

1. `cb-61` **should receive disabled prop from Field.Root** (browser; covered)
   field. `brnField disabled` disables the checkbox.
2. `cb-62` **should receive name prop from Field.Root** (browser; covered)
   field. The `name` of `brnField` is the `name` of the hidden checkbox.
3. `cb-63` **[data-touched]** (browser; covered)
   base-ui form. Read on the checkbox button, also without a field.
4. `cb-64` **[data-dirty]** (browser; covered)
   base-ui form. Read on the checkbox button, also without a field.
5. `cb-65` **adds [data-filled] attribute when checked after being initially unchecked** (browser; covered)
   base-ui form. Read on the checkbox button, also without a field.
6. `cb-66` **removes [data-filled] attribute when unchecked after being initially checked** (browser; covered)
   base-ui form. Read on the checkbox button, also without a field.
7. `cb-67` **clears [data-filled] when a controlled checkbox remounts unchecked** (browser; covered)
   field. `data-filled` is read on the `brnField` root.
8. `cb-68` **adds [data-filled] attribute when any checkbox is filled when inside a group** (browser; covered)
   base-ui form. In a group every checkbox is filled while the group value is not empty.
9. `cb-69` **[data-focused]** (browser; covered)
   base-ui form. Read on the checkbox button. The same attribute on the `brnField` root is cb-72.
10. `cb-70` **does not set [data-focused] when disabled** (browser; covered)
    base-ui form. Read on the checkbox button. The same attribute on the `brnField` root is cb-72.
11. `cb-71` **is removed when the focused checkbox becomes disabled** (browser; covered)
    base-ui form. Read on the checkbox button. The same attribute on the `brnField` root is cb-72.
12. `cb-72` **is removed when the focused checkbox unmounts** (browser; covered)
    field. `data-focused` is read on the `brnField` root.
13. `cb-73` **is kept when the checkbox is focused during mount in StrictMode** (react-only: React Strict Mode)
14. `cb-74` **[data-invalid]** (browser; covered)
    base-ui form. `forceInvalid` or an invalid form control; Field.Root `invalid` is part of the field rewrite.
15. `cb-75` **[data-valid]** (browser; covered)
    field. `data-valid` on the checkbox once the field it belongs to validated it as valid; the mark follows `BrnFormControl.valid`.
16. `cb-76` **prop: validationMode=onSubmit** (browser; covered)
    field. In a `brnField` without a forms library the field validates natively, as Base UI: the default mode is `onSubmit`, then every change revalidates. With Angular forms the timing is the forms' `updateOn`.
17. `cb-77` **props: validationMode=onChange** (browser; covered)
    field. `brnField validationMode="onChange"` with `[validate]`.
18. `cb-78` **validates once when changed by the user** (browser; covered)
    field. `[validate]` runs once for one press.
19. `cb-79` **revalidates when a controlled value changes externally** (browser; covered)
    field. A change of the bound `checked` is validated as a change.
20. `cb-80` **prop: validationMode=onBlur** (browser; covered)
    field. `brnField validationMode="onBlur"` with `[validate]`: the change does not validate, leaving the checkbox does.
21. `cb-81` **when label and checkbox are siblings** (browser; covered)
    helm: "associates the field label with the checkbox button when no id is provided". With the 1.x `hlmFieldLabel`.
22. `cb-82` **sets `for` on the label** (browser; covered)
    helm: "associates the field label with the checkbox button when no id is provided". With the 1.x `hlmFieldLabel`.
23. `cb-83` **Field.Description** (browser; covered)
    base-ui form, with `BrnField`; helm, with `hlmFieldDescription` and `hlm-field-error`.

### accessible name

1. `cb-84` **should change state when clicking the checkbox if it has a wrapping label** (browser; covered)
   base-ui form.
2. `cb-85` **sets `aria-labelledby` from a sibling label associated with the hidden input** (browser; covered)
   base-ui form.
3. `cb-86` **updates fallback `aria-labelledby` when the hidden input id changes** (browser; covered)
   base-ui form.
4. `cb-87` **prefers `aria-label` over an associated label** (browser; covered)
   base-ui form, with a native label; helm, with `hlmFieldLabel`. 1.x set `aria-labelledby` although `aria-label` was given: migration `checkbox-1x:aria-label-wins`.
5. `cb-88` **prefers a render element's `aria-label` over an associated label** (react-only: render prop)
6. `cb-89` **ignores a blank `aria-label` (%j)** (browser; covered)
   base-ui form. A blank `aria-label` counts as none (`brnLabelledBy` in form-control-next trims it).
7. `cb-90` **updates the accessible name when `aria-label` is added, cleared, or removed** (browser; covered)
   base-ui form.
8. `cb-91` **updates the accessible name when the associated label mounts and unmounts** (browser; covered)
   base-ui form. The accessible name follows the label as it mounts and unmounts, because the control is a native button. One assertion of the Base UI test is left out and recorded under "Differences": the fallback `aria-labelledby` id is read when the checkbox renders and when its id changes, not when a sibling label unmounts.
9. `cb-92` **can render a native button** (browser; covered)
   base-ui form.

### prop: indeterminate › grouped parent

1. `cb-109` **returns to the mixed value once no longer forced after a full cycle** (browser; covered)
   New upstream since c89b313. forced indeterminate parent (`brn-checkbox-group-parent-nested.spec.ts`).
2. `cb-110` **checks every child while forced indeterminate after a full cycle** (browser; covered)
   New upstream since c89b313. forced indeterminate parent (`brn-checkbox-group-parent-nested.spec.ts`).
3. `cb-111` **keeps the cycle when forced indeterminate while already mixed** (browser; covered)
   New upstream since c89b313. forced indeterminate parent (`brn-checkbox-group-parent-nested.spec.ts`).

## CheckboxRoot.react17.test.tsx

1. `cb-93` **drops an explicit id when the prop is removed (nativeButton=%s), React 17** (react-only: React 17 id fallback)
2. `cb-94` **does not reuse an unmounted Checkbox id for a keyed id-less Checkbox (nativeButton=%s), React 17** (react-only: React 17 id fallback)
3. `cb-95` **assigns the label association once the fallback ids arrive (nativeButton=%s)** (react-only: React 17 id fallback)
4. `cb-96` **wires parent aria-controls once the fallback ids are assigned (nativeButton=%s)** (react-only: React 17 id fallback)

## CheckboxIndicator.test.tsx

The indicator is `[brnCheckboxIndicator]`, mounted by `*brnCheckboxIndicatorPresence` (two directives, because an attribute directive cannot remove its own element). Its phases live in the indicator model.

1. `cb-97` **describeConformance in CheckboxIndicator.test.tsx** (react-only: ref type and render prop)
2. `cb-98` **throws a descriptive error when rendered outside Checkbox.Root** (browser; covered)
   indicator. `brnCheckboxIndicator` and `*brnCheckboxIndicatorPresence` both throw "BrnCheckbox is missing".
3. `cb-99` **should not render indicator by default** (browser; covered)
   indicator. The indicator is `[brnCheckboxIndicator]`; `*brnCheckboxIndicatorPresence` mounts it while the checkbox is ticked or mixed, and `brnCheckboxIndicatorPresenceKeepMounted` on the presence keeps it in the DOM.
4. `cb-100` **should render indicator when checked** (browser; covered)
   indicator. The indicator is `[brnCheckboxIndicator]`; `*brnCheckboxIndicatorPresence` mounts it while the checkbox is ticked or mixed, and `brnCheckboxIndicatorPresenceKeepMounted` on the presence keeps it in the DOM.
5. `cb-101` **should keep indicator mounted when unchecked** (browser; covered)
   indicator. The indicator is `[brnCheckboxIndicator]`; `*brnCheckboxIndicatorPresence` mounts it while the checkbox is ticked or mixed, and `brnCheckboxIndicatorPresenceKeepMounted` on the presence keeps it in the DOM.
6. `cb-102` **should keep indicator mounted when checked** (browser; covered)
   indicator. The indicator is `[brnCheckboxIndicator]`; `*brnCheckboxIndicatorPresence` mounts it while the checkbox is ticked or mixed, and `brnCheckboxIndicatorPresenceKeepMounted` on the presence keeps it in the DOM.
7. `cb-103` **should keep indicator mounted when indeterminate** (browser; covered)
   indicator. The indicator is `[brnCheckboxIndicator]`; `*brnCheckboxIndicatorPresence` mounts it while the checkbox is ticked or mixed, and `brnCheckboxIndicatorPresenceKeepMounted` on the presence keeps it in the DOM.
8. `cb-104` **should remove the indicator when there is no exit animation defined** (browser; covered)
   indicator. `data-starting-style` for one frame after it shows, `data-ending-style` until its animations end.
9. `cb-105` **should remove the indicator when the animation finishes** (browser; covered)
   indicator. `data-starting-style` for one frame after it shows, `data-ending-style` until its animations end.
10. `cb-106` **triggers enter animation via data-starting-style when mounting** (browser; covered)
    indicator. `data-starting-style` for one frame after it shows, `data-ending-style` until its animations end.
11. `cb-107` **applies data-ending-style before unmount** (browser; covered)
    indicator. `data-starting-style` for one frame after it shows, `data-ending-style` until its animations end.
12. `cb-108` **removes all indicators in a single commit when multiple checkboxes are unchecked** (react-only: React commit batching)

# Base UI checkbox group tests

The group is `brnCheckboxGroup`, in the same library as the checkbox. It is the form control for the array; a grouped checkbox takes its checked state from it.

## CheckboxGroup.test.tsx

1. `cbg-1` **describeConformance in CheckboxGroup.test.tsx** (react-only: ref type and render prop)

### prop: id

1. `cbg-2` **is forwarded to the root element** (browser; covered)
   group.

### prop: value

1. `cbg-3` **should control the value** (browser; covered)
   group.
2. `cbg-4` **supports an empty string item value** (browser; covered)
   group.
3. `cbg-5` **treats a controlled value that becomes undefined as an empty array** (browser; covered)
   group. In a template the empty binding is `null`, which is an empty array. `undefined` hands the value back to the group, as for every form control here (ngcb-37); a second test proves that.

### prop: onValueChange

1. `cbg-6` **should be called when the value changes** (browser; covered)
   group. `valueChange` emits the array, `valueChangeDetails` carries `cancel()`.
2. `cbg-7` **should treat an omitted defaultValue as an empty array** (browser; covered)
   group. `valueChange` emits the array, `valueChangeDetails` carries `cancel()`.
3. `cbg-8` **does not update the group when onValueChange cancels the event** (browser; covered)
   group. `valueChange` emits the array, `valueChangeDetails` carries `cancel()`.

### prop: defaultValue

1. `cbg-9` **treats null as an empty array** (browser; covered)
   group. `valueChange` emits the array, `valueChangeDetails` carries `cancel()`.
2. `cbg-10` **should set the initial value** (browser; covered)
   group. `valueChange` emits the array, `valueChangeDetails` carries `cancel()`.
3. `cbg-11` **keeps omitted defaults isolated between groups in Strict Mode** (react-only: React Strict Mode)

### prop: disabled

1. `cbg-12` **disables all checkboxes when `true`** (browser; covered)
   group.
2. `cbg-13` **does not disable all checkboxes when `false`** (browser; covered)
   group.
3. `cbg-14` **takes precedence over individual checkboxes** (browser; covered)
   group.

### Field

1. `cbg-15` **[data-dirty]** (browser; covered)
   group. Read on the group element, also without a field.
2. `cbg-16` **[data-filled] follows the group value even without a matching rendered checkbox** (browser; covered)
   group. Read on the group element, also without a field.
3. `cbg-17` **keeps a required error while another required checkbox in the group is unchecked** (browser; covered)
   group field. The group is the field control; its representative input is the first invalid enabled hidden checkbox, so `valueMissing` stays until every required checkbox is ticked.
4. `cbg-18` **ignores a disabled required checkbox when validating the group** (browser; covered)
   group field. A disabled hidden checkbox is not a candidate for validation.
5. `cbg-19` **keeps validating the remaining required checkbox after a checked sibling unmounts** (browser; covered)
   group field.
6. `cbg-20` **validationMode=onChange keeps the error until every required checkbox is ticked** (browser; covered)
   group field. `brnField validationMode="onChange"`.
7. `cbg-21` **validationMode=onBlur keeps the error until every required checkbox is ticked** (browser; covered)
   group field. `brnField validationMode="onBlur"`: leaving the group validates.
8. `cbg-22` **does not leave a stale custom error when toggling checkboxes in a group** (browser; covered)
   group field.
9. `cbg-23` **clears custom validity from disabled registered inputs when the group becomes valid** (browser; covered)
   group field. The field records which input took its custom message (`target`, the key of the group member) and restores that input when the group becomes valid, also when it is disabled by then.
10. `cbg-24` **prop: validationMode=onSubmit** (browser; covered)
    group field. `[validate]` on the field sees the group value; the default mode is `onSubmit`, then every change revalidates.
11. `cbg-25` **prop: validationMode=onChange** (browser; covered)
    group field.
12. `cbg-26` **validates with the group value when toggling the parent checkbox** (browser; covered)
    group field. One validation per press of the parent, with the whole group value.
13. `cbg-27` **revalidates when the controlled value changes externally** (browser; covered)
    group field. A change of the bound `value` is validated as a change.
14. `cbg-28` **prop: validationMode=onBlur** (browser; covered)
    group field.
15. `cbg-91` **[data-dirty] is removed when the parent checkbox returns to the initial value** (browser; covered)
    New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`). Field.Item is `brnFieldItem`.

### Field.Label

1. `cbg-29` **keeps checkbox ids unique when the group shares one Field.Root (nativeButton=%s)** (browser; covered)
   group, inside a `brnField`.
2. `cbg-30` **keeps checkbox ids unique in a shared Field.Root during SSR (nativeButton=%s)** (react-only: React SSR)
3. `cbg-31` **keeps ids unique without allValues in a shared Field.Root (nativeButton=%s)** (browser; covered)
   group, inside a `brnField`.
4. `cbg-32` **labels the group rather than pointing Field.Label at one checkbox inside it** (browser; covered)
   group field. `label[brnFieldLabel]` has no `for` and the group is `aria-labelledby` it. Without the hydration half, which is React.
5. `cbg-33` **gives each checkbox in a shared Field.Root its own accessible name** (browser; covered)
   group.
6. `cbg-34` **associates Field.Label with a grouped Checkbox during SSR (nativeButton, parent)** (react-only: React SSR)
7. `cbg-35` **points parent aria-controls at the children once they register (nativeButton=%s)** (browser; covered)
   group: "keeps checkbox ids unique when the group shares one field". Children register when they are created, so the parent names them on the first render, also on the server (ng-cb-7).
8. `cbg-36` **implicit association** (browser; covered)
   group, with native labels.
9. `cbg-37` **explicit association** (browser; covered)
   group field. Each `brnFieldItem` has its own `brnFieldLabel` and `brnFieldDescription`; `for` is the id of the checkbox button, which is the labelable element.

### Field.Description

1. `cbg-38` **links the group and individual checkboxes** (browser; covered)
   group, with `BrnField`.

### Form values

1. `cbg-39` **projects selected enabled checkboxes while preserving the logical validation value** (browser; covered)
   group field. The group reports its members to the field (`BRN_FORM_CONTROL_MEMBERS`); the submitted value keeps the selected values whose checkbox is mounted, enabled and owned by the form, while `[validate]` gets the logical value.
2. `cbg-40` **omits selected unmounted checkboxes while retaining group state across remounts** (browser; covered)
   group field. The projection of cbg-39; the group value stays across the remount.
3. `cbg-41` **preserves the logical field-name value when Checkbox.Root has no value prop** (browser; covered)
   group field.
4. `cbg-42` **updates duplicate-value registrations before a parent layout effect submits** (react-only: React layout effect ordering)
5. `cbg-43` **omits selected checkboxes associated with another form** (browser; covered)
   group field. The projection of cbg-39 leaves out a checkbox whose `form` names another form.
6. `cbg-44` **includes a context-portaled checkbox without native form association** (browser; covered)
   group field. The checkbox is rendered from a template of the group and moved out of the form; the value comes from the group, not from the DOM.
7. `cbg-45` **includes a group fully portaled outside the form element** (browser; covered)
   group field. The projection of cbg-39 for a group rendered outside the form element.
8. `cbg-46` **includes a portaled checkbox explicitly associated with the Form** (browser; covered)
   group field.
9. `cbg-47` **omits checkboxes disabled by a fieldset** (browser; covered)
   group field. The projection of cbg-39 leaves out a checkbox disabled by a fieldset.

### Form

1. `cbg-48` **includes the checkbox group value in form submission** (browser; covered)
   group. Each checkbox carries the `name`; a name from Field.Root is cb-62.
2. `cbg-49` **is validated as a group upon form submission** (browser; covered)
   group form.
3. `cbg-50` **focuses the first checkbox when the field receives an error from Form** (browser; covered)
   group form.
4. `cbg-51` **focuses the invalid checkbox when a later checkbox in the group fails validation** (browser; covered)
   group form.
5. `cbg-52` **ignores required checkboxes associated with a different form** (browser; covered)
   group form.
6. `cbg-53` **stops validating a checkbox after it changes form owner** (browser; covered)
   group form.
7. `cbg-54` **validates and focuses required portaled checkboxes within the form** (browser; covered)
   group form. The field validates and focuses the inputs the group reports as members, wherever they render.
8. `cbg-55` **ignores a checkbox portaled into another form without a form attribute** (browser; covered)
   group form.
9. `cbg-56` **skips a checkbox disabled by a fieldset when focusing Form errors** (browser; covered)
   group form. The focus target is the representative member: a checkbox disabled by a fieldset is not eligible.
10. `cbg-57` **focuses a remaining checkbox when Form errors unmount the first checkbox** (browser; covered)
    group form. An unmounted checkbox leaves the group members, so the focus target is the remaining checkbox.
11. `cbg-58` **unblocks submission after every checkbox in the group unmounts** (browser; covered)
    group form.
12. `cbg-59` **still runs custom validation after every checkbox in the group unmounts** (browser; covered)
    group form.
13. `cbg-60` **clears a custom error when an inputless group becomes valid after submission** (browser; covered)
    group form.
14. `cbg-61` **does not validate on change with validationMode=%s after the final checkbox unmounts** (browser; covered)
    group form. The validator gets the projected form values (see cbg-39).
15. `cbg-62` **respects validationMode=%s when a controlled group starts without inputs** (browser; covered)
    group form. The validator gets the projected form values (see cbg-39).
16. `cbg-63` **validates an inputless controlled group on change with validationMode=onChange** (browser; covered)
    group form.
17. `cbg-64` **validates an initially empty group through the imperative action** (browser; covered)
    group form. The imperative action is `validateNow()` of `brnField`.
18. `cbg-65` **skips a disabled representative checkbox on a later focus attempt** (browser; covered)
    group form.
19. `cbg-66` **focuses the first child checkbox instead of a parent checkbox for Form errors** (browser; covered)
    group form. A parent checkbox reports no input to the group, so the focus target is the first child.
20. `cbg-67` **focuses a later invalid field when an inputless group is invalid without a control** (browser; covered)
    group form.
21. `cbg-68` **focuses a later invalid field when every checkbox in an invalid group is disabled** (browser; covered)
    group form.
22. `cbg-69` **excludes parent checkboxes from form submission** (browser; covered)
    group. The parent has no `name` on its hidden checkbox.
23. `cbg-70` **appends the id attribute of the error to aria-describedby of individual checkboxes** (browser; covered)
    group form.

## useCheckboxGroupParent.test.tsx

The parent checkbox is a `brn-checkbox parent` inside a group with `allValues`. The last change it and the children proposed lives in the group model (`last`).

1. `cbg-71` **should control child checkboxes** (browser; covered)
   parent.
2. `cbg-72` **parent should be marked as mixed if some children are checked** (browser; covered)
   parent.
3. `cbg-73` **updates uncontrolled parent-enabled groups from child clicks without duplicate callbacks** (browser; covered)
   parent.
4. `cbg-74` **should correctly initialize the values array** (browser; covered)
   parent.
5. `cbg-75` **should update the values array when a child checkbox is clicked** (browser; covered)
   parent.
6. `cbg-76` **should apply space-separated aria-controls attribute with child names** (browser; covered)
   parent.
7. `cbg-77` **keeps a custom child id in aria-controls** (browser; covered)
   parent: "keeps a custom child id in aria-controls". Ours is always the native button, which carries the id.
8. `cbg-78` **keeps a rendered child id in aria-controls (nativeButton=%s)** (browser; covered)
   parent: "keeps a custom child id in aria-controls". Ours is always the native button, which carries the id.
9. `cbg-79` **references the exposed child rather than its custom-id input without nativeButton** (browser; not applicable)
   Only for a checkbox that is not a native button. Ours is always one, and its custom `id` is on the button (cbg-77).
10. `cbg-80` **does not read aria-controls ids off Object.prototype** (browser; covered)
    parent.
11. `cbg-81` **drops an unmounted child from aria-controls** (browser; covered)
    parent.
12. `cbg-82` **keeps both ids for checkboxes sharing a value and retains the survivor** (browser; covered)
    parent.
13. `cbg-83` **does not select a child without an identifying value** (browser; covered)
    parent.
14. `cbg-84` **preserves initial state if mixed when parent is clicked** (browser; covered)
    parent.
15. `cbg-85` **lets a parent checkbox cancel a parent-enabled group change** (browser; covered)
    parent.
16. `cbg-86` **lets a child checkbox cancel a parent-enabled group change** (browser; covered)
    parent.
17. `cbg-87` **does not advance the parent toggle cycle when the group cancels a parent change** (browser; covered)
    parent.
18. `cbg-88` **does not pollute the parent snapshot when the group cancels a child change** (browser; covered)
    parent.
    Title changed upstream in v1.10.0 by d6abbb8 (#6414): "does not remember a child change the group cancels". Only its comments changed; the assertions are the same.
19. `cbg-89` **handles unchecked disabled checkboxes** (browser; covered)
    parent.
20. `cbg-90` **handles checked disabled checkboxes** (browser; covered)
    parent.
    Changed upstream in v1.10.0 by d6abbb8 (#6414): a third parent click, with only the disabled child checked, checks every child again. The group model now derives the next parent value from the last proposed value (not from an on/off/mixed cycle), as `useCheckboxGroupParent` does, so the third click checks `b` and `c`.
21. `cbg-92` **returns to the mixed value in its original order** (browser; covered)
    New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`).
22. `cbg-96` **checks every child once a child is enabled after checking all from an empty group** (browser; covered)
    New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`).
23. `cbg-97` **checks every remaining child after unchecking all and the list shrinks** (browser; covered)
    New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`).
24. `cbg-98` **checks every child after unchecking all and the list grows** (browser; covered)
    New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`).
25. `cbg-99` **unchecks every child once a disabled checked child is enabled after checking all** (browser; covered)
    New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`).
26. `cbg-100` **cycles an uncontrolled group through all, none and the mixed value** (browser; covered)
    New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`).
27. `cbg-101` **checks every child after a child is checked and unchecked following a full cycle** (browser; covered)
    New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`).
28. `cbg-102` **returns to the mixed value after a child change is canceled** (browser; covered)
    New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`).

### child disabled after the parent was clicked

1. `cbg-93` **keeps it checked when it was disabled after checking all** (browser; covered)
   New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`).
2. `cbg-94` **keeps it unchecked when it was disabled after unchecking all** (browser; covered)
   New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`).
3. `cbg-95` **returns to the mixed value around it** (browser; covered)
   New upstream since c89b313. parent cycle (`brn-checkbox-group-parent-cycle.spec.ts`).

### value changed from outside

1. `cbg-103` **returns to a mixed value set $name** (browser; covered)
   New upstream since c89b313. parent, value changed from outside (`brn-checkbox-group-parent-outside.spec.ts`).
2. `cbg-104` **unchecks every child after all of them were checked from outside** (browser; covered)
   New upstream since c89b313. parent, value changed from outside (`brn-checkbox-group-parent-outside.spec.ts`).
3. `cbg-105` **keeps the cycle when the same values are set from outside in another order** (browser; covered)
   New upstream since c89b313. parent, value changed from outside (`brn-checkbox-group-parent-outside.spec.ts`).
4. `cbg-106` **returns to the second of two mixed values set from outside** (browser; covered)
   New upstream since c89b313. parent, value changed from outside (`brn-checkbox-group-parent-outside.spec.ts`).
5. `cbg-107` **keeps a disabled child checked from outside while toggling the others** (browser; covered)
   New upstream since c89b313. parent, value changed from outside (`brn-checkbox-group-parent-outside.spec.ts`).
6. `cbg-108` **checks every child once a child is enabled after checking all around a disabled checked one** (browser; covered)
   New upstream since c89b313. parent, value changed from outside (`brn-checkbox-group-parent-outside.spec.ts`).
7. `cbg-109` **does not return to a mixed value that was cleared from outside** (browser; covered)
   New upstream since c89b313. parent, value changed from outside (`brn-checkbox-group-parent-outside.spec.ts`).
8. `cbg-110` **treats an outside value after a canceled change as a new mixed value** (browser; covered)
   New upstream since c89b313. parent, value changed from outside (`brn-checkbox-group-parent-outside.spec.ts`).
9. `cbg-111` **treats an outside value after an ignored change as a new mixed value** (browser; covered)
   New upstream since c89b313. parent, value changed from outside (`brn-checkbox-group-parent-outside.spec.ts`).
10. `cbg-112` **keeps the mixed value when a forced indeterminate change is canceled** (browser; covered)
    New upstream since c89b313. parent, value changed from outside (`brn-checkbox-group-parent-outside.spec.ts`).

### value stored by onValueChange

1. `cbg-113` **keeps the cycle when a change is landed synchronously** (browser; covered)
   New upstream since c89b313. parent, value stored by `valueChange` (`brn-checkbox-group-parent-stored.spec.ts`). Base UI lands the change with `ReactDOM.flushSync`; the port sets the value and runs `detectChanges()` inside the handler.
2. `cbg-114` **keeps the cycle when the handler filters the value** (browser; covered)
   New upstream since c89b313. parent, value stored by `valueChange` (`brn-checkbox-group-parent-stored.spec.ts`).
3. `cbg-115` **retries a parent change when $name group keeps the same selection in a new array** (browser; covered)
   New upstream since c89b313. parent, value stored by `valueChange` (`brn-checkbox-group-parent-stored.spec.ts`).
4. `cbg-116` **keeps a child change that lands after the parent was clicked** (browser; covered)
   New upstream since c89b313. parent, value stored by `valueChange` (`brn-checkbox-group-parent-stored.spec.ts`).
5. `cbg-117` **returns to a mixed value set from outside while changes are deferred** (browser; covered)
   New upstream since c89b313. parent, value stored by `valueChange` (`brn-checkbox-group-parent-stored.spec.ts`).
6. `cbg-118` **keeps the cycle when a derived value rerenders before a deferred change lands** (browser; covered)
   New upstream since c89b313. parent, value stored by `valueChange` (`brn-checkbox-group-parent-stored.spec.ts`). Base UI passes a new array on every render; the port binds a `computed` that returns a new array whenever a `rerender` counter changes.

### nested group

1. `cbg-119` **$name** (browser; covered)
   New upstream since c89b313. nested group (`brn-checkbox-group-parent-nested.spec.ts`), one test per upstream case.

# ng-primitives checkbox tests

`ngpCheckbox` has a `checked` input with a separate `defaultChecked`, and so has ours. Forms tests are real Angular traces.

## checkbox-component.test.ts

1. `ngcb-1` **renders with correct initial ARIA attributes** (browser; covered)
   ngp. An enabled checkbox has no `aria-disabled`, where ng-primitives writes `aria-disabled="false"` (difference 9 below).
2. `ngcb-2` **is focusable via Tab** (browser; covered)
   ngp.
3. `ngcb-3` **toggles aria-checked on click** (browser; covered)
   ngp.
4. `ngcb-4` **toggles aria-checked on Space keypress** (browser; covered)
   ngp.
5. `ngcb-5` **does not toggle when disabled** (browser; covered)
   ngp.

## checkbox-forms.test.ts

### template-driven forms

1. `ngcb-6` **reflects the initial [(ngModel)] value** (browser; covered)
   ngp forms.
2. `ngcb-7` **binds with [(ngModel)] two-way on click** (browser; covered)
   ngp forms.

### reactive forms

1. `ngcb-8` **reflects the initial form control value** (browser; covered)
   ngp forms.
2. `ngcb-9` **updates the form control on click and the DOM on setValue** (browser; covered)
   ngp forms.
3. `ngcb-10` **reflects the disabled state from the form control** (browser; covered)
   ngp forms.
4. `ngcb-11` **does not toggle while the form control is disabled** (browser; covered)
   ngp forms.
5. `ngcb-12` **marks the control as touched on focusout** (browser; covered)
   ngp forms.
6. `ngcb-13` **clears the checked state when the control is reset** (browser; covered)
   ngp forms.
7. `ngcb-14` **does not loop writeValue back through onChange (regression)** (browser; covered)
   ngp forms.

## checkbox-primitive.test.ts

### roles & attributes

1. `ngcb-15` **should have a role of checkbox** (browser; covered)
   ngp.
2. `ngcb-16` **should have a tabindex of 0** (browser; covered)
   ngp.
3. `ngcb-17` **should set the tabindex to -1 when disabled** (browser; covered)
   ngp.
4. `ngcb-18` **should set aria-checked to "false" when unchecked** (browser; covered)
   ngp.
5. `ngcb-19` **should set aria-checked to "true" when checked** (browser; covered)
   ngp.
6. `ngcb-20` **should set aria-checked to "mixed" when indeterminate** (browser; covered)
   ngp.
7. `ngcb-21` **should set data-checked only when checked** (browser; covered)
   ngp.
8. `ngcb-22` **should set data-indeterminate when indeterminate** (browser; covered)
   ngp.
9. `ngcb-23` **should set data-disabled when disabled** (browser; covered)
   ngp.
10. `ngcb-24` **should not expose aria-required by default** (browser; covered)
    ngp.
11. `ngcb-25` **should expose aria-required="true" when required** (browser; covered)
    ngp.

### toggle interaction

1. `ngcb-26` **should emit checkedChange when clicked** (browser; covered)
   ngp.
2. `ngcb-27` **should not emit checkedChange when clicked and disabled** (browser; covered)
   ngp.
3. `ngcb-28` **should toggle on the Space key** (browser; covered)
   ngp.
4. `ngcb-29` **should not toggle on the Space key when disabled** (browser; covered)
   ngp.
5. `ngcb-30` **should not toggle on the Enter key (WAI-ARIA)** (browser; covered)
   ngp.
6. `ngcb-31` **should resolve indeterminate to checked on click and clear indeterminate** (browser; deliberate difference; not applicable)
   Deliberate difference: Base UI wins (cb-26). ng-primitives and 1.x clear `indeterminate` on a click and emit `indeterminateChange`. Ours keeps the mixed mark until the `indeterminate` input changes, and has no `indeterminateChange`: the click still proposes the other checked value (`checkedChange`), so an application that wants the old behaviour sets its own flag there. Users of `[(indeterminate)]` are affected: migration `checkbox-1x:indeterminate-stays`. Proven by base-ui: "should not change its state when clicked" (cb-26).

### controlled mode

1. `ngcb-32` **should reflect an external checked binding on click via two-way binding** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.
2. `ngcb-33` **should emit checkedChange but not update the DOM when the binding is not updated** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.
3. `ngcb-34` **should prefer controlled checked over defaultChecked when both are provided** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.

### defaultChecked (uncontrolled)

1. `ngcb-35` **should initialise unchecked with no defaultChecked** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.
2. `ngcb-36` **should initialise checked when defaultChecked is true** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.
3. `ngcb-37` **should stay uncontrolled when the checked binding is explicitly undefined** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.
4. `ngcb-38` **should toggle freely from a defaultChecked start** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.
5. `ngcb-39` **should not reset internal state when the parent re-renders with the same defaultChecked** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.
6. `ngcb-40` **should not reset internal state when defaultChecked changes after interaction** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.
7. `ngcb-41` **should not toggle when disabled in uncontrolled mode** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.

### directive API

1. `ngcb-42` **should update state silently when setChecked is called with emit: false** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.
2. `ngcb-43` **should toggle via the toggle() method** (browser; covered)
   ngp. `setChecked(value)` sets the value without an output.

## checkbox-signal-forms.test.ts

1. `ngcb-44` **reflects the initial field value** (browser; covered)
   ngp forms.
2. `ngcb-45` **updates the model on click and the DOM on a model change** (browser; covered)
   ngp forms.
3. `ngcb-46` **reflects the disabled state from the field** (browser; covered)
   ngp forms.
4. `ngcb-47` **does not toggle while the field is disabled** (browser; covered)
   ngp forms.
5. `ngcb-48` **marks the field as touched on focusout** (browser; covered)
   ngp forms.
6. `ngcb-49` **reports validation errors from the field** (browser; covered)
   ngp forms.
7. `ngcb-50` **clears the touched and dirty state on reset** (browser; covered)
   ngp forms.

# Our own Angular traces

1. `ng-cb-1` **the checkbox does not emit checkedChange when a form sets its value** (browser; covered)
   ngp forms; helm.
2. `ng-cb-2` **the helm checkbox passes a click to its reactive form control** (browser; covered)
   helm.
3. `ng-cb-3` **a static required attribute stays when the signal form field has no required validator** (browser; covered)
   1.x.
4. `ng-cb-4` **no touched output after the checkbox is destroyed while a blur is deferred** (browser; covered)
   1.x. The NG0953 case.
5. `ng-cb-5` **the label of the checkbox gets data-disabled with the disabled state** (browser; covered)
   1.x.
6. `ng-cb-6` **the host carries the id with a -checkbox suffix, the button carries the id, and the name is only on the hidden checkbox** (browser; covered)
   1.x.
7. `ng-cb-7` **renders on the server without reading the DOM** (server; covered)
   server. The label lookup runs only in the browser.
8. `ng-cb-8` **a disabled checkbox sets aria-disabled and the HTML disabled attribute on its native button** (browser; covered)
   base-ui. The recorded difference from cb-19.
9. `ng-cb-9` **every indicator is removed when many checkboxes are unchecked at once** (browser; covered)
   indicator. The Angular form of cb-108.
10. `ng-cb-10` **a grouped checkbox is asked first, then the group; the checkbox emits once the group took the change** (browser; covered)
    group. `checkedChangeDetails`, then the group's `valueChangeDetails`, then the group's `valueChange`, then `checkedChange`, as a grouped toggle does. The group answers the checkbox only after it emitted, so the order is the same for a press and for a `toggle()` called from inside a group handler, and for the parent checkbox. Base UI calls the checkbox before the group, but both of its callbacks are the cancelable question, which is the order of the two `Details` outputs here. A change the group cancels emits no `checkedChange`.
11. `ng-cb-11` **two groups on a page do not share state** (browser; covered)
    group. The Angular form of cbg-11.
12. `ng-cb-12` **the group is focused while focus is in one of its checkboxes and touched when focus leaves it** (browser; covered)
    group.
13. `ng-cb-13` **the group is named by aria-labelledby or by a label for its id** (browser; covered)
    group.
14. `ng-cb-14` **a parent checkbox in a group without allValues is an ordinary checkbox** (browser; covered)
    parent.
15. `ng-cb-15` **the group binds a string array to a reactive form control** (browser; covered)
    ngp forms.
16. `ng-cb-16` **the helm checkbox styles the button and the indicator, shows the indicator while ticked or mixed, and groups with a parent** (browser; covered)
    helm.
17. `ng-cb-17` **Enter does not toggle the checkbox in a real browser** (browser; covered)
    e2e.
18. `ng-cb-18` **the keyboard shows the focus mark and a pointer click does not** (browser; covered)
    e2e.
19. `ng-cb-19` **an indeterminate checkbox stays indeterminate through clicks and keys** (browser; covered)
    e2e.
20. `ng-cb-20` **disabled checkboxes ignore clicks and are skipped by Tab** (browser; covered)
    e2e.
21. `ng-cb-21` **a disabled form disables the checkbox** (browser; covered)
    e2e.
22. `ng-cb-22` **a read-only checkbox takes focus and does not change** (browser; covered)
    e2e.
23. `ng-cb-23` **the field error shows after validation and clears when ticked** (browser; covered)
    e2e.
24. `ng-cb-24` **a native form blocks an invalid submit, submits value and uncheckedValue, and submits on Enter** (browser; covered)
    e2e.
25. `ng-cb-25` **the parent cycles every enabled value, none and the last selection, and is not submitted** (browser; covered)
    e2e.
26. `ng-cb-26` **a canceled change leaves the checkbox as it was** (browser; covered)
    e2e.
27. `ng-cb-27` **the indicators of grouped checkboxes follow the group value, whoever set it** (browser; covered)
    indicator. A value change is relayed by the form control to the group, the group tells its members, each member tells its indicators.
28. `ng-cb-28` **a group that becomes disabled takes focus and the enabled label mark from its checkboxes** (browser; covered)
    group. The group relays its disabled state; each member's form control takes it as `governor-disabled-changed`.

# Differences

Recorded, deliberate differences. Base UI wins wherever the libraries disagree; these are the places where ours
is not Base UI's, or where a Base UI choice changes what 1.x did.

1. **The disabled checkbox has the HTML `disabled` attribute** (`cb-19`). Base UI sets only `aria-disabled` on its
   default `span`; on a native button it sets `disabled` itself. Ours is always a native button, sets both, and
   so leaves the tab order, as 1.x and ng-primitives do.
2. **Indeterminate stays** (`cb-26` against `ngcb-31`, `old-cb-45` to `old-cb-47`). Base UI wins: a click does not
   clear `indeterminate`. `[(indeterminate)]` and `indeterminateChange` are gone; migration
   `checkbox-1x:indeterminate-stays`.
3. **Enter does not toggle; it submits the form** (`cb-18`, `cb-46`, `ngcb-30` against `old-cb-6` and the other
   Enter tests). Base UI and ng-primitives agree; migration `checkbox-1x:enter-key`. The native button's Enter
   click is taken as "nobody prevented the key", so a `preventDefault()` on the keydown anywhere on the way up
   stops the submit, as in Base UI (`cb-47`, `cb-48`).
4. **The fallback `aria-labelledby` is not re-read when a label unmounts** (one assertion of `cb-91`). Base UI
   re-reads the associated label on every React render of the checkbox, so the attribute goes when a sibling
   label goes. Angular does not run a checkbox directive when a sibling `@if` changes; matching it would cost a
   DOM read per form control after every application render. The accessible name still follows the label,
   because the control is a native button and the browser pairs it with `label[for]` and a wrapping label
   itself; the id of a removed label names no element and adds nothing to the name. The id is read again when
   the checkbox renders first and whenever its `id` changes (`cb-86`). Affected: nobody who reads the accessible
   name; code that reads the `aria-labelledby` attribute after removing a label sees the old id.
5. **A group value bound to `undefined` is uncontrolled** (`cbg-5`). In Base UI a controlled `value` that becomes
   `undefined` shows an empty group (and React warns). Here `undefined` means "not bound", as for every form
   control in this library (`ngcb-37`): the group keeps the value it had and owns it from then on. `null` is the
   empty value and is what a template passes; the trace is covered with `null`.
6. **The parent's snapshot is taken at its first press** (no trace). Base UI remembers the group value at mount
   as the "mixed" state the parent returns to, and replaces it on every child press. Ours replaces it on every
   child press too, and otherwise takes the value at the first parent press, so a value a form or a binding
   wrote after mount is what the parent returns to. Every `cbg-7x` and `cbg-8x` parent trace passes unchanged.
7. **The indicator is two directives** (`cb-99` to `cb-107`). Base UI's Indicator removes itself. An Angular
   attribute directive cannot remove its host, so `*brnCheckboxIndicatorPresence` (a template) mounts and
   unmounts `[brnCheckboxIndicator]` (the element). An indicator without a presence stays in the DOM, as
   `keepMounted` does.
8. **The group and each grouped checkbox are both form controls** (design, no trace). As in Base UI, the group
   holds the value and a grouped checkbox is controlled by it. In ours the checkbox keeps its own
   `BrnFormControl` for its id, label, focus, touched and hidden input, and that control is told its value is
   held by a governor (`BRN_FORM_CONTROL_GOVERNOR` in form-control-next). Do not bind `ngModel` or `formControl` to a
   checkbox inside a group; bind the group.
9. **An enabled checkbox has no `aria-disabled`** (one assertion of `ngcb-1`). Base UI writes `aria-disabled` only
   while the control is disabled; ng-primitives also writes `aria-disabled="false"`. Base UI wins, and our radio
   does the same. Affected: CSS or tests that read `aria-disabled="false"`. 1.x did not write the attribute.

## 1.x

Every 1.x test of the checkbox, once, under its spec file, with its title word for word. A trace is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in `libs/cli/src/generators/healthcheck/migrations/checkbox-1x.json`.

### libs/brain/checkbox/src/lib/brn-checkbox-form.spec.ts

1. `old-cb-1` **should not emit change when the value is set programmatically** (browser; covered)
   ngp forms.
2. `old-cb-2` **should emit true when an unchecked checkbox is clicked** (browser; covered)
   ngp forms: "emits checkedChange for a click and not for a value the form sets".
3. `old-cb-3` **should emit false when a checked checkbox is clicked** (browser; covered)
   ngp forms: "emits checkedChange for a click and not for a value the form sets".

### libs/brain/checkbox/src/lib/brn-checkbox-ng-model.spec.ts

1. `old-cb-4` **click should toggle value correctly** (browser; covered)
   ngp forms.
2. `old-cb-5` **should set input as default correctly and click should toggle then** (browser; covered)
   1.x; ngp forms.
3. `old-cb-6` **should set input as default correctly and enter should toggle then** (browser; breaking checkbox-1x:enter-key)
   Enter no longer toggles.
4. `old-cb-7` **should do nothing when disabled** (browser; covered)
   1.x; ngp forms.

### libs/brain/checkbox/src/lib/brn-checkbox.spec.ts

1. `old-cb-8` **unchecked by default** (browser; covered)
   1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › with aria-label`, line 201.
2. `old-cb-9` **merges consumer and Field descriptions on the checkbox button** (browser; covered)
   base-ui form.
3. `old-cb-10` **auto-generates an id when the id is null so a label can target the button** (browser; covered)
   1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`).
4. `old-cb-11` **exposes required and invalid state on the checkbox button** (browser; covered)
   1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`).
5. `old-cb-12` **preserves static required when the form field has no required validator** (browser; covered)
   1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`).
6. `old-cb-13` **mouse click on element toggles** (browser; covered)
   1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › with aria-label`, line 260.
7. `old-cb-14` **focus with tab and enter toggles** (browser; breaking checkbox-1x:enter-key)
   Enter no longer toggles. In `BrnCheckboxComponent › with aria-label`, line 268.
8. `old-cb-15` **focus with tab and space toggles** (browser; covered)
   1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › with aria-label`, line 279.
9. `old-cb-16` **does not emit touched after destruction while blur handling is deferred** (browser; covered)
   1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`).
10. `old-cb-17` **unchecked by default** (browser; covered)
    1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › inside <label>`, line 309.
11. `old-cb-18` **mouse click on element toggles** (browser; covered)
    1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › inside <label>`, line 313.
12. `old-cb-19` **focus with tab and enter toggles** (browser; breaking checkbox-1x:enter-key)
    Enter no longer toggles. In `BrnCheckboxComponent › inside <label>`, line 321.
13. `old-cb-20` **focus with tab and space toggles** (browser; covered)
    1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › inside <label>`, line 332.
14. `old-cb-21` **disabled** (browser; covered)
    1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`).
15. `old-cb-22` **unchecked by default** (browser; covered)
    1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › outside <label> with aria-labelledby`, line 359.
16. `old-cb-23` **mouse click on element toggles** (browser; covered)
    1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › outside <label> with aria-labelledby`, line 363.
17. `old-cb-24` **focus with tab and enter toggles** (browser; breaking checkbox-1x:enter-key)
    Enter no longer toggles. In `BrnCheckboxComponent › outside <label> with aria-labelledby`, line 371.
18. `old-cb-25` **focus with tab and space toggles** (browser; covered)
    1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › outside <label> with aria-labelledby`, line 382.
19. `old-cb-26` **unchecked by default** (browser; covered)
    1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › outside <label> with for and id`, line 396.
20. `old-cb-27` **mouse click on element toggles** (browser; covered)
    1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › outside <label> with for and id`, line 400.
21. `old-cb-28` **focus with tab and enter toggles** (browser; breaking checkbox-1x:enter-key)
    Enter no longer toggles. In `BrnCheckboxComponent › outside <label> with for and id`, line 408.
22. `old-cb-29` **focus with tab and space toggles** (browser; covered)
    1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`). In `BrnCheckboxComponent › outside <label> with for and id`, line 419.
23. `old-cb-30` **sets data-disabled to the label toggles do not change anything** (browser; covered)
    1.x. `data-disabled`, `data-focused` and `data-focus-visible` are present or absent (migrations `data-disabled-presence`, `data-focus`, `data-focus-visible`), and `name` is on the hidden checkbox (`name-on-input`).

<!-- prettier-ignore -->
### libs/helm/checkbox/src/lib/__tests__/hlm-checkbox-form.spec.ts

1. `old-cb-31` **merges consumer and Field descriptions on the checkbox button** (browser; covered)
   helm.
2. `old-cb-32` **associates the field label with the checkbox button when no id is provided** (browser; covered)
   helm.

### libs/helm/checkbox/src/lib/hlm-checkbox-form.spec.ts

1. `old-cb-33` **should not emit change when the value is set programmatically** (browser; covered)
   helm.
2. `old-cb-34` **should emit true when an unchecked checkbox is clicked** (browser; covered)
   helm.
3. `old-cb-35` **should emit false when a checked checkbox is clicked** (browser; covered)
   helm.

### apps/ui-e2e/src/checkbox/checkbox.spec.ts

1. `old-cb-36` **click interactions should render as unchecked, become checked on label click, become unchecked on checkbox click** (browser; covered)
   e2e. In `checkbox › default`, line 74.
2. `old-cb-37` **[Tab][Enter] interactions should render as unchecked, become checked when pressing enter, become unchecked when pressing enter again** (browser; breaking checkbox-1x:enter-key)
   Enter no longer toggles (e2e: "Enter does not toggle the checkbox"). In `checkbox › default`, line 87.
3. `old-cb-38` **[Tab][Space] interactions should render as unchecked, become checked when pressing space, become unchecked when pressing enter space** (browser; covered)
   e2e. In `checkbox › default`, line 93.
4. `old-cb-39` **click interactions should render as unchecked, become checked on label click, become unchecked on checkbox click** (browser; covered)
   e2e. In `checkbox › inside label`, line 105.
5. `old-cb-40` **[Tab][Enter] interactions should render as unchecked, become checked when pressing enter, become unchecked when pressing enter again** (browser; breaking checkbox-1x:enter-key)
   Enter no longer toggles (e2e: "Enter does not toggle the checkbox"). In `checkbox › inside label`, line 111.
6. `old-cb-41` **[Tab][Space] interactions should render as unchecked, become checked when pressing space, become unchecked when pressing enter space** (browser; covered)
   e2e. In `checkbox › inside label`, line 117.
7. `old-cb-42` **click interactions should render as unchecked, become checked on label click, become unchecked on checkbox click** (browser; covered)
   e2e. In `checkbox › labeled with aria-labelledby`, line 129.
8. `old-cb-43` **[Tab][Enter] interactions should render as unchecked, become checked when pressing enter, become unchecked when pressing enter again** (browser; breaking checkbox-1x:enter-key)
   Enter no longer toggles (e2e: "Enter does not toggle the checkbox"). In `checkbox › labeled with aria-labelledby`, line 135.
9. `old-cb-44` **[Tab][Space] interactions should render as unchecked, become checked when pressing space, become unchecked when pressing enter space** (browser; covered)
   e2e. In `checkbox › labeled with aria-labelledby`, line 141.
10. `old-cb-45` **click interactions should render as indeterminate, become checked on label click, become unchecked on checkbox click** (browser; breaking checkbox-1x:indeterminate-stays)
    The mixed mark stays through clicks and keys (e2e: "stays indeterminate through clicks and keys, and shows its mark").
11. `old-cb-46` **[Tab][Enter] interactions should render as indeterminate, become checked when pressing enter, become unchecked when pressing enter again** (browser; breaking checkbox-1x:indeterminate-stays)
    The mixed mark stays through clicks and keys (e2e: "stays indeterminate through clicks and keys, and shows its mark").
12. `old-cb-47` **[Tab][Space] interactions should render as indeterminate, become checked when pressing space, become unchecked when pressing enter space** (browser; breaking checkbox-1x:indeterminate-stays)
    The mixed mark stays through clicks and keys (e2e: "stays indeterminate through clicks and keys, and shows its mark").

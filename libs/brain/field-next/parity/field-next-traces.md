# Field (next) traces

The inventory of `field-next`, the rewrite of the field on the explicit-state architecture
(`libs/brain/field-next`, `libs/helm/field-next`). Sources, each test listed once:

- Base UI `packages/react/src/field`, commit 37df60d (v1.10.0). Ids `fld-<n>`.
- Base UI `packages/react/src/fieldset`, commit 37df60d (v1.10.0). Ids `fst-<n>`.
- Base UI `packages/react/src/form`, commit 37df60d (v1.10.0). Ids `frm-<n>`.
- ng-primitives `packages/ng-primitives/form-field`, commit 9c4c57d. Ids `ngfld-<n>`.
- Our own Angular traces. Ids `ng-fld-<n>`.
- 1.x tests of the field, commit 1018df53. Ids `old-fld-<n>`, in the last part.

This file is named `field-next-traces.md` because `libs/brain/field/parity/field-traces.md` already holds the
inventory of the 1.x field and an inventory is found by its file name.

The 1.x field left validation to Angular forms, so the 1.x inventory counted Base UI's `validate`,
`validationMode`, debounce, custom validity, dirty baseline and Form tests as not applicable. The rewrite has
the native path (no forms library, as Base UI), so those tests are applicable here and are listed under
"Base UI tests the 1.x field left to Angular forms".

Each note holds the layer and one status:

- no status: open until a test of the rewrite carries the id as a tag.
- **react-only**: the test is about React (render props, refs, hydration, Strict Mode). Out of the total.
- **not applicable**: a recorded deliberate difference. The reason follows. Out of the total.

A family (`it.each`) is one line.

## Recorded differences from Base UI

Each has a test of what we do.

- **The error stays in the DOM.** Base UI unmounts `Field.Error` while it does not show. An Angular directive
  cannot unmount its host, so `brnFieldError` keeps its element with the `hidden` attribute and renders its
  content only while it shows. Upstream's "is not rendered" is asserted as hidden.
- **Angular forms own validity where they are bound.** With `formControl`, `formControlName`, `ngModel` or
  `[formField]` on the control, the field does not run native validation or `validate`: it mirrors what the
  forms adapter observed (status, touched, dirty, submitted, errors) on each change detection pass, the same
  moment Angular's own `ng-touched` classes update. `validationMode` then only decides when the verdict
  shows: `onBlur` once touched, `onChange` once dirty, `onSubmit` once the form was submitted; a submitted
  form always shows it. Without a mode a field uses Base UI's `onSubmit` for every form style; a signal
  forms submit counts as a submit, though signal forms keep no submitted state
  (`brn-field-show-errors.spec.ts`). A forms binding outside any field uses `onBlur`, the 1.x default.
  `provideBrnFieldConfig` takes `validationMode`, `showErrors` and `showErrorsFactory`; a 1.x
  `ErrorStateMatcher` still applies and is deprecated. `brn-field-forms-matrix.spec.ts` proves the same ten
  behaviours on all four rows.
- **Validator keys map onto the native validity flags.** Under Angular forms `match` takes the validator key
  (`required`, `minlength`, a custom key; the `kind` of a signal forms error) and the native key the standard
  validators map onto (`required` to `valueMissing`, `minlength` to `tooShort`, `maxlength` to `tooLong`,
  `min` to `rangeUnderflow`, `max` to `rangeOverflow`, `pattern` to `patternMismatch`, `email` to
  `typeMismatch`, any other key to `customError`).
- **No controlled `value` input on the control.** Signal forms treat a directive with a `value` input as a
  custom control, so `brnFieldControl` has none. The control observes its DOM value on each change detection
  pass instead, which covers a `[value]` property binding and a value written by a forms directive.
  `fld-18` (a custom element as the control) is not applicable: see its note.
- **`formSubmit` and the native `submit`.** Base UI calls `onSubmit` and then `onFormSubmit`. `brnForm`
  listens to `submit` in the capture phase: an invalid form stops the event before any other listener on the
  form; a valid form emits `formSubmit` first and prevents the native submission unless
  `[preventsDefault]="false"`.
- **A native form reset resets the field.** Base UI does not handle `reset`. `brnForm` does: every field
  goes back to untouched, pristine and unchecked and takes the reset value as its baseline.
- **A legend works without a fieldset** (`fst-6`): see its note.
- **A control outside the field yields to the nearer one.** When a field binding has its own `NgControl` and
  an outer one also reaches it, `brnFieldOuterControl` and `brnFieldBindingClaim` (`brn-field-claim.ts`, and
  the claim table "the NgControl and forms owner a field binding claims" in `brn-field-control-views.spec.ts`)
  decide by where the outer one sits:
  - an outer plain `NgControl` in the same field, claimed by no binding, wins over the binding's own
    (`ngfld-113`: a value accessor bound in the field's own template);
  - an outer `brnFieldBinding` in the same field that claims that `NgControl` loses to the inner binding's own
    control; the outer binding keeps it only when the inner binding has none;
  - an outer control outside the field, or claimed in another field, loses to the binding's own, nearer
    control: Angular's nearest-provider rule and the 1.x behaviour. A field inside
    `<app-address formControlName="address">` that binds `formControlName="street"` shows street's errors.
    Consequence: an outer `brnFieldBinding` whose value accessor renders its own field around an inner
    control with its own `ngModel` does not show the outer control's errors in that inner field.

  `brn-field-forms-nearest.spec.ts` covers the DOM cases.

- **Two controls in one field follow two rules.** The label's `for` targets the FIRST registered control
  (`ngfld-114`, the labelable model), while the value, the validity, the focus target and the submit block
  follow the LATEST registered control (the field model's current registration). The two rules are kept as
  they are; a field meant for one value has one control.
- **A new forms source starts unrevealed.** When a registration displaces the binding that held the forms
  source, or the source passes from one forms binding to another, a reveal the old holder had (a submit, a
  `validate()` call) is dropped: the new source shows its errors only once its own trigger fires. The
  displacement test in `brn-field-control-views.spec.ts` ("drops the reveal the holder had") pins both steps.

# Base UI field tests

## FieldControl.test.tsx

1. `fld-8` **syncs state and validates when the controlled value changes programmatically** (browser)
2. `fld-12` **sets filled state on mount when the control is prefilled** (browser)
3. `fld-13` **does not set filled state on mount for an empty controlled value** (browser)
4. `fld-14` **clears filled state when a controlled control remounts empty** (browser)
5. `fld-15` **clears filled state when an uncontrolled control remounts empty** (browser)
6. `fld-18` **sets filled state from a controlled value on a custom element** (browser; not applicable)
   Recorded difference. Base UI renders Field.Control as any element with a `value` prop; `brnFieldControl` is a native input, textarea or select, because Angular's forms directives and the native constraint validation need one. A custom control is built on `BrnFormControl` (switch, checkbox, radio group), which registers with the field and reports filled; `brn-switch-field.spec.ts` proves the filled state of such a control.
7. `fld-26` **shows a required error when a prefilled value is cleared** (browser)

### [data-focused]

1. `fld-27` **is removed when the focused control becomes disabled** (browser)
2. `fld-28` **is removed when the field root becomes disabled** (browser)
3. `fld-29` **can be re-acquired after the control is re-enabled** (browser)
4. `fld-30` **is removed when the focused control unmounts** (browser)

### id

1. `fld-32` **updates the label association when the control is swapped** (browser)

## FieldDescription.test.tsx

1. `fld-34` **should set aria-describedby on the control automatically** (browser)
2. `fld-35` **should preserve user aria-describedby values on the control** (browser)
3. `fld-36` **does not register an empty description id** (browser)
4. `fld-37` **reflects the disabled state from Field.Item** (browser)

## FieldError.test.tsx

1. `fld-41` **should set aria-describedby on the control automatically** (browser)
2. `fld-42` **should show error messages by default** (browser)

### prop: match

1. `fld-43` **should only render when `match` matches constraint validation** (browser)
2. `fld-44` **should show custom errors** (browser)
3. `fld-45` **uses `match={false}` as the default slot for Form errors** (browser)
4. `fld-46` **uses an omitted `match` as the default slot for Form errors** (browser)
5. `fld-47` **uses the Field.Control name fallback for Form errors** (browser)
6. `fld-48` **ignores inherited Form error properties** (browser)
7. `fld-49` **renders Form error arrays as a list** (browser)
8. `fld-50` **renders single-item Form error arrays as text** (browser)
9. `fld-52` **does not register an empty error id** (browser)
10. `fld-53` **ignores empty Form error arrays** (browser)
11. `fld-55` **uses the client validation path for specific matches when Form errors are present** (browser)
12. `fld-56` **always renders the error message when `match` is true** (browser)

### animations

1. `fld-57` **triggers enter animation via data-starting-style when mounting** (browser)
2. `fld-58` **applies data-ending-style before unmount** (browser)

## FieldItem.test.tsx

### prop: disabled

1. `fld-63` **reflects disabled state on the item** (browser)
2. `fld-64` **disables a wrapped checkbox** (browser)
3. `fld-65` **disables a wrapped radio** (browser; covered)
   A radio reads the disabled state of the `brnFieldItem` around it.
4. `fld-66` **associates a Field.Item label with a parent checkbox** (browser)

## FieldLabel.test.tsx

1. `fld-68` **should set htmlFor referencing the control automatically** (browser)
2. `fld-69` **when nativeLabel={false}, clicking focuses the associated control** (browser)

### control selection

1. `fld-70` **keeps the selected control id when another control unmounts** (browser)
2. `fld-71` **falls over to the remaining control when the selected one unmounts** (browser)
3. `fld-72` **reflects the disabled state from Field.Item** (browser)

### dev warnings

1. `fld-73` **does not warn by default** (browser)
2. `fld-75` **errors if nativeLabel=true but ref is not a label** (browser)
3. `fld-76` **errors if nativeLabel=false but ref is a label** (browser)

## FieldRoot.test.tsx

1. `fld-86` **updates label association when replacing one control with another** (browser)
2. `fld-87` **drops a stale explicit id when an id-less control replaces the control that owned it** (browser)
3. `fld-88` **re-associates the label when a CheckboxGroup is replaced by another control** (browser)
4. `fld-89` **updates label associations when the control id changes** (browser)
5. `fld-90` **falls back to a generated id when the control id is removed** (browser)

### prop: disabled

1. `fld-98` **should add data-disabled style hook to all components** (browser)
2. `fld-99` **keeps an explicitly invalid field marked invalid while disabled** (browser)
3. `fld-100` **keeps a disabled field with form errors marked invalid** (browser)

### prop: validate

1. `fld-111` **should apply aria-invalid prop to control once validation finishes** (browser)

### prop: validationMode

#### onSubmit

1. `fld-120` **should validate the field on submit** (browser)

#### onChange

1. `fld-122` **validates the field on change** (browser)

#### onBlur

1. `fld-123` **validates the field on blur** (browser)
2. `fld-129` **should apply [data-field] style hooks to field components** (browser)

### style hooks

#### touched

1. `fld-158` **should apply [data-touched] style hook to all components when touched** (browser)

#### dirty

1. `fld-159` **should apply [data-dirty] style hook to all components when dirty** (browser)

#### filled

1. `fld-167` **should apply [data-filled] style hook to all components when filled** (browser)
2. `fld-168` **changes [data-filled] when the value is changed externally** (browser)

#### focused

1. `fld-169` **should apply [data-focused] style hook to all components when focused** (browser)

### prop: dirty

1. `fld-172` **controls the dirty state** (browser)

### prop: touched

1. `fld-175` **controls the touched state** (browser)

## FieldValidity.test.tsx

### validationMode=onSubmit

1. `fld-182` **should pass validity data** (browser)

### validationMode=onBlur

1. `fld-183` **should pass validity data** (browser)

# Base UI fieldset tests

Spartan's fieldset is the native `fieldset` with a native `legend`. The browser names the fieldset after the legend and disables its native descendants.

## FieldsetLegend.test.tsx

1. `fst-2` **should set aria-labelledby on the fieldset automatically** (browser)
2. `fst-4` **reflects the disabled state** (browser)

## FieldsetRoot.test.tsx

1. `fst-15` **passes disabled to rendered Base UI roots** (browser; waits for the slider rewrite)

# Base UI form tests

Spartan has no form part. Angular forms (`NgForm`, `FormGroupDirective`) handle submit and validation; spartan adds only the error state matcher, which can follow the submitted form (`ng-inp-4` and `ng-inp-5` in the input inventory). Base UI's form features are missing: blocking submit, focusing the first invalid field, server `errors`, `onFormSubmit` and `actionsRef`.

## Form.test.tsx

1. `frm-2` **does not submit if there are errors** (browser)
2. `frm-3` **blocks submit and focuses the first invalid field across custom and native validation** (browser)
3. `frm-4` **keeps focusing the first invalid field after a control value changes** (browser)
4. `frm-5` **keeps the registration-order focus fallback stable across disconnected trees** (browser)
5. `frm-6` **focuses the first invalid field in document order when keyed fields are reordered** (browser)
6. `frm-7` **submits when a valid async validator is pending** (browser)
7. `frm-8` **re-runs an onBlur cross-field validator on submit** (browser)
8. `frm-9` **retires a stale async validation result on the next submit** (browser)
9. `frm-10` **blocks submission on a resolved async error in $validationMode mode** (browser)
10. `frm-11` **does not submit if an unnamed registered field control is invalid** (browser)
11. `frm-12` **clears invalid state for an unnamed registered field control on change** (browser)
12. `frm-13` **keeps same-name field validity scoped on submit** (browser)
13. `frm-14` **removes the previous registered field id when another control takes over** (browser)
14. `frm-15` **unmounted fields should be removed from the form** (browser)
15. `frm-16` **excludes disabled fieldset fields from validation and onFormSubmit values** (browser)
16. `frm-17` **clears invalid UI when a fieldset field becomes disabled** (browser)
17. `frm-18` **clears invalid attributes when a field control becomes disabled** (browser)
18. `frm-19` **re-registers field controls when they become enabled again** (browser)

### prop: errors

1. `frm-20` **should mark <Field.Control> as invalid and populate <Field.Error>** (browser)
2. `frm-21` **should not mark <Field.Control> as invalid if no error is provided** (browser)
3. `frm-22` **focuses asynchronously replaced external errors and clears only the changed own property** (browser)
4. `frm-23` **focuses the first invalid field only on submit** (browser)
5. `frm-24` **does not swap focus immediately on change after two submissions** (browser)
6. `frm-25` **removes errors upon change** (browser)
7. `frm-26` **runs field validation on first change after Form error is set** (browser)
8. `frm-27` **runs field validation on change when invalid prop is true and validationMode is onChange** (browser)
9. `frm-28` **does not run field validation on change for onBlur mode when invalid prop is true** (browser)
10. `frm-29` **removes errors for every field that changes within a single commit** (browser)

### prop: onFormSubmit

1. `frm-30` **runs when the form is submitted** (browser; waits for the number field rewrite)
2. `frm-31` **does not run when the form is invalid** (browser)

### <Form />

1. `frm-32` **does not submit when invalid prop remains true even if validate returns null** (browser)

### prop: noValidate

1. `frm-33` **should disable native validation if set to true (default)** (browser)
2. `frm-34` **should enable native validation if set to false** (browser)

### prop: actionsRef

1. `frm-35` **validates the form when the `validate` method is called** (browser; waits for the number field rewrite)
2. `frm-36` **validates a field when the `validate` method is called with the field name** (browser; waits for the number field rewrite)

# ng-primitives form-field tests

Our parts map to ng-primitives' parts: `NgpFormField` is `BrnField`, `NgpFormControl` is `BrnFieldControl` (through `BrnInput`), `NgpLabel` is `BrnLabel`, `NgpDescription` is `HlmFieldDescription`, `NgpError` is `HlmFieldError`. ng-primitives sets the status attributes (`data-valid`, `data-pristine`, `data-pending`, `data-disabled` and more) on every part; we set fewer, and only on the field root and the control.

## description.test.ts

1. `ngfld-1` **should initialize with correct attributes** (browser)
2. `ngfld-2` **should use provided ID when specified** (browser)
3. `ngfld-3` **should register with form field when description is present** (browser)
4. `ngfld-4` **should unregister from form field when description is removed** (browser)
5. `ngfld-5` **should reflect form field status in data attributes** (browser)
6. `ngfld-6` **should show disabled status when form control is disabled** (browser)
7. `ngfld-7` **should show pending status during async validation** (browser)
8. `ngfld-8` **should work without a form field parent** (browser)
9. `ngfld-9` **should handle multiple descriptions in same form field** (browser)
10. `ngfld-10` **should clean up properly when description is removed** (browser)
11. `ngfld-11` **should handle all form field state combinations** (browser)

## error.test.ts

1. `ngfld-12` **should initialize with correct attributes** (browser)
2. `ngfld-13` **should use provided ID when specified** (browser)
3. `ngfld-14` **should register and unregister with form field when error is present** (browser)
4. `ngfld-15` **should only register when specific validator fails** (browser)
5. `ngfld-16` **should show all errors when no specific validator is specified** (browser)
6. `ngfld-17` **should reflect form field status in data attributes** (browser)
7. `ngfld-18` **should show validator state in data-validator attribute** (browser)
8. `ngfld-19` **should handle ID changes properly** (browser)
9. `ngfld-20` **should handle disabled status** (browser)
10. `ngfld-21` **should work without a form field parent** (browser)
11. `ngfld-22` **should handle multiple errors for different validators** (browser)
12. `ngfld-23` **should clean up properly on destroy** (browser)
13. `ngfld-24` **should handle async validation errors** (browser)

## form-control.test.ts

1. `ngfld-25` **should initialise correctly** (browser)

### data attributes with NgModel

1. `ngfld-31` **should set data-pristine initially** (browser)
2. `ngfld-32` **should set data-disabled when disabled** (browser)

### data attributes with Reactive Forms

1. `ngfld-33` **should set data-pristine initially** (browser)
2. `ngfld-34` **should set data-valid when form control is valid** (browser)
3. `ngfld-35` **should set data-invalid when form control has validation errors** (browser)
4. `ngfld-36` **should set data-disabled when form control is disabled** (browser)

### form field integration

1. `ngfld-37` **should connect with form field labels and descriptions** (browser)
2. `ngfld-38` **should register and unregister with form field** (browser)
3. `ngfld-39` **should handle multiple labels and descriptions** (browser)
4. `ngfld-40` **should work without a form field parent** (browser)

### status signal

1. `ngfld-41` **should return correct status signal** (browser)
2. `ngfld-42` **should reflect status through data attributes** (browser)

### async validation

1. `ngfld-43` **should handle async validation status** (browser)

### combined disabled state

1. `ngfld-44` **should handle disabled status from both parent and form control** (browser)

### id handling

1. `ngfld-45` **should generate unique ID when not provided** (browser)
2. `ngfld-46` **should use provided ID when specified** (browser)

### aria-invalid

1. `ngfld-47` **should not expose aria-invalid without a tracked control** (browser)
2. `ngfld-48` **should not expose aria-invalid when the control is valid** (browser)
3. `ngfld-49` **should not expose aria-invalid while the control is invalid but untouched** (browser)
4. `ngfld-50` **should expose aria-invalid="true" once an invalid control is touched** (browser)
5. `ngfld-51` **should expose aria-invalid="true" after an invalid control is blurred** (browser)
6. `ngfld-52` **should keep data-invalid ungated while aria-invalid waits for interaction** (browser)
7. `ngfld-53` **should toggle aria-invalid as validity changes once touched** (browser)

## form-field-component.test.ts

1. `ngfld-54` **renders and projects its content** (browser)
2. `ngfld-55` **wires the label to the control via for/aria-labelledby** (browser)
3. `ngfld-56` **wires descriptions into aria-describedby** (browser)
4. `ngfld-57` **reflects validity as data attributes and aria-invalid** (browser)
5. `ngfld-58` **reflects the disabled state onto the wrapper and projected parts** (browser)

## form-field-composition.test.ts

1. `ngfld-59` **should wire a projected control to labels and descriptions rendered in the host component view** (browser)
2. `ngfld-60` **should keep a nested field with an isolated state from taking over the outer field** (browser)
3. `ngfld-61` **should not register controls inside an isolated scope with the surrounding field** (browser; not applicable)
   ng-primitives cuts a control off from the enclosing field with `provideFormFieldState({ inherit: false })` on a directive that is not a field. Base UI has no such API and neither do we: a nested `brnField` is the way to give a control its own field, and `brn-field.ngp-form-field-composition.spec.ts` proves it (`ngfld-60`).
4. `ngfld-62` **should forward an id to a label composed as a host directive and expose its resolved for** (browser)
5. `ngfld-63` **should label a non-form element that composes the form control as a host directive** (browser)
6. `ngfld-64` **should let a control register its id manually and read labels and descriptions from the injected state** (browser)
7. `ngfld-65` **should provide no form field state to a control outside of a form field** (browser)

## form-field-primitive.test.ts

### initialisation

1. `ngfld-66` **should initialise correctly** (browser)
2. `ngfld-67` **should work without a form control** (browser)

### status tracking

1. `ngfld-68` **should track form control status with reactive forms** (browser)
2. `ngfld-69` **should update status when form control is touched and dirty** (browser)
3. `ngfld-70` **should show invalid status when form control has validation errors** (browser)
4. `ngfld-71` **should show disabled status when form control is disabled** (browser)
5. `ngfld-72` **should handle pending status for async validators** (browser)
6. `ngfld-73` **should track validation errors from form control** (browser)
7. `ngfld-74` **should handle form control status subscription cleanup** (browser)

### label registration

1. `ngfld-75` **should track labels registration and removal** (browser)
2. `ngfld-76` **should track form control ID registration and removal** (browser)

### description registration

1. `ngfld-77` **should track descriptions registration and removal** (browser)

### accessible relationships (ARIA)

1. `ngfld-78` **should reference both description and error ids in aria-describedby** (browser)
2. `ngfld-79` **should drop the error id from aria-describedby once the control is valid** (browser)
3. `ngfld-80` **should expose aria-invalid on the control once it is invalid and touched** (browser)
4. `ngfld-81` **should not expose aria-invalid when there is no tracked control** (browser)
5. `ngfld-82` **SUSPECTED BUG: references the error id even while pristine and untouched** (browser)
6. `ngfld-83` **SUSPECTED BUG: does not expose aria-required for a required control** (browser)

## integration.test.ts

1. `ngfld-84` **should create a complete accessible form field** (browser)
2. `ngfld-85` **should update all components when form state changes** (browser)
3. `ngfld-86` **should handle multiple labels and descriptions in aria-labelledby and aria-describedby** (browser)
4. `ngfld-87` **should handle label click behavior correctly** (browser)
5. `ngfld-88` **should handle disabled form controls properly** (browser)
6. `ngfld-89` **should handle dynamic component addition and removal** (browser)
7. `ngfld-90` **should handle complex validation scenarios** (browser)
8. `ngfld-91` **should handle async validation with proper status updates** (browser)
9. `ngfld-92` **should work with external disabled control** (browser)
10. `ngfld-93` **should clean up all registrations on component destroy** (browser)

## label.test.ts

1. `ngfld-94` **should initialize with correct attributes** (browser)
2. `ngfld-95` **should use provided ID when specified** (browser)
3. `ngfld-96` **should register with form field when label is present** (browser)
4. `ngfld-97` **should unregister from form field when label is removed** (browser)
5. `ngfld-98` **should reflect form field status in data attributes** (browser)
6. `ngfld-99` **should show disabled status when form control is disabled** (browser)
7. `ngfld-100` **should set htmlFor attribute to form control ID when in form field** (browser)
8. `ngfld-101` **should not set htmlFor attribute when no form control is present** (browser)
9. `ngfld-102` **should handle click events on HTML label elements** (browser)
10. `ngfld-103` **should handle click events for checkbox inputs** (browser)
11. `ngfld-104` **should handle click events for radio inputs** (browser)
12. `ngfld-105` **should handle click events for elements with role="checkbox"** (browser)
13. `ngfld-106` **should not trigger click on aria-disabled elements** (browser)
14. `ngfld-107` **should work without a form field parent** (browser)
15. `ngfld-108` **should handle click when target element is not found** (browser)

## registered-control.test.ts

1. `ngfld-109` **reads the status and errors of a control rendered by a child component** (browser)
2. `ngfld-110` **follows the visible control when @if swaps the child component** (browser)
3. `ngfld-111` **falls back to the remaining control when the active one leaves** (browser)
4. `ngfld-112` **clears the status when the last registered control leaves** (browser)
5. `ngfld-113` **prefers the control in its own template over a control registered from inside it** (browser)
6. `ngfld-114` **warns in dev mode when a second control registers with the same form field** (browser)
7. `ngfld-115` **does not warn when two elements resolve the same control** (browser)
8. `ngfld-116` **does not warn for a single control** (browser)
9. `ngfld-117` **lets a consumer register a control from an effect without looping** (browser)

## signal-forms.test.ts

`BrnFieldControl` reads signal forms through the same state tracker. No spartan test uses signal forms yet.

### NgpFormField status tracking

1. `ngfld-118` **should reflect the initial invalid state of the field** (browser)
2. `ngfld-119` **should become valid when the model satisfies the validators** (browser)
3. `ngfld-120` **should become dirty and valid as the user types** (browser)
4. `ngfld-121` **should become touched when the control is blurred** (browser)
5. `ngfld-122` **should reflect a disabled field** (browser)
6. `ngfld-123` **should reflect a pending async validator** (browser)
7. `ngfld-124` **should track the newly bound field when the binding is swapped** (browser)

### NgpFormControl

1. `ngfld-125` **should mirror the field status on the control** (browser)
2. `ngfld-126` **should only advertise aria-invalid once the field is touched** (browser)
3. `ngfld-127` **should drop aria-invalid once the field becomes valid** (browser)
4. `ngfld-128` **should disable the control when the field is disabled** (browser)

### NgpLabel

1. `ngfld-129` **should associate the label with the control** (browser)
2. `ngfld-130` **should mirror the field status on the label** (browser)
3. `ngfld-131` **should focus the control when the label is clicked** (browser)

### NgpDescription

1. `ngfld-132` **should describe the control** (browser)
2. `ngfld-133` **should mirror the field status on the description** (browser)

### NgpError

1. `ngfld-134` **should fail only for the validator kind that is erroring** (browser)
2. `ngfld-135` **should switch which error fails as the value changes** (browser)
3. `ngfld-136` **should pass every error once the field is valid** (browser)
4. `ngfld-137` **should only describe the control while the error is failing** (browser)
5. `ngfld-138` **should mirror the field status on the error** (browser)

# Our own Angular traces

## Angular forms

1. `ng-fld-1` **tracks a control whose host component is a ControlValueAccessor** (browser)
2. `ng-fld-2` **sets the label `for` to an input inside a ControlValueAccessor host** (browser)
3. `ng-fld-3` **follows a new form control bound to the same input** (browser)
4. `ng-fld-4` **gives the generated ids of different controls distinct prefixes** (browser)

# Base UI tests the 1.x field left to Angular forms

## FieldControl.test.tsx

1. `fld-2` **fieldControlConformanceTests in FieldControl.test.tsx** (browser)
2. `fld-5` **validates once when changed by the user** (browser)
3. `fld-6` **validates once when a controlled value is changed by the user** (browser)
4. `fld-7` **clears dirty state when a numeric controlled value returns to its initial value** (browser)
5. `fld-9` **validates the final controlled value when it is normalized on blur** (browser)
6. `fld-10` **keeps the final async validation when a controlled value is normalized on blur** (browser)
7. `fld-11` **does not validate when a controlled value is reset to the initial value on blur** (browser)
8. `fld-19` **does not validate when the change is canceled** (browser)
9. `fld-20` **does not clear errors or validate when change is prevented** (browser)
10. `fld-21` **validates once when Enter implicitly submits a form** (browser)
11. `fld-22` **validates when Enter does not implicitly submit the form** (browser)
12. `fld-23` **validates when a disabled submit button blocks implicit submission** (browser)
13. `fld-24` **validates the latest value when Enter does not submit the form** (browser)
14. `fld-25` **validates when Enter is pressed outside a form** (browser)

## FieldError.test.tsx

1. `fld-51` **renders client validation error arrays as a list** (browser)
2. `fld-54` **uses `match={false}` as the default slot for client validation errors** (browser)

## FieldLabel.test.tsx

1. `fld-80` **labels the control with the new id when the id changes** (browser)

## FieldRoot.test.tsx

1. `fld-101` **when not in <Form> the function does not run by default** (browser)
2. `fld-102` **runs after native validations** (browser)
3. `fld-103` **treats $label result as valid** (browser)
4. `fld-104` **publishes neutral validity while a validator is in flight in %s mode** (browser)
5. `fld-105` **retires a previously valid result to neutral while revalidating in %s mode** (browser)
6. `fld-106` **keeps a previously resolved error while revalidating in %s mode** (browser)
7. `fld-107` **retires a stale native error to neutral once the constraint passes again** (browser)
8. `fld-108` **keeps a native constraint failure published while the validator is in flight in %s mode** (browser)
9. `fld-109` **retires a resolved async error to neutral while revalidating in onSubmit mode** (browser)
10. `fld-110` **accepts synchronous and async validators with no return value** (browser)
11. `fld-112` **receives all form values as the 2nd argument** (browser; waits for the number field rewrite)
12. `fld-113` **unmounted fields are excluded from the validate fn** (browser)
13. `fld-114` **submits the replacement control value when swapping field-aware controls** (browser; waits for the select rewrite)
14. `fld-115` **excludes registration-gated controls from onFormSubmit when their field name is removed** (browser)
15. `fld-116` **uses the Field.Control name for form submission and form validation values** (browser)
16. `fld-117` **updates the Field.Control name fallback when the name changes** (browser)
17. `fld-118` **uses the Field.Control name fallback when the Field.Root name is removed** (browser)
18. `fld-119` **updates field-aware control name fallbacks when the name changes** (browser; waits for the number field rewrite)
19. `fld-121` **revalidates on change** (browser)
20. `fld-124` **should not mark invalid if `valueMissing` is the only error and not yet dirtied** (browser)
21. `fld-125` **does not publish errors while `valueMissing` is suppressed** (browser)
22. `fld-126` **should mark invalid if `valueMissing` is the only error and dirtied** (browser)
23. `fld-127` **supports async validation** (browser)
24. `fld-128` **ignores stale async validation results** (browser)
25. `fld-130` **revalidates on change for `valueMissing`** (browser)
26. `fld-131` **handles both `required` and `typeMismatch`** (browser)
27. `fld-132` **revalidates on change when clearing a type mismatch leaves only `valueMissing`** (browser)
28. `fld-133` **clears valueMissing on change but defers other native errors like typeMismatch until blur when both are active** (browser)
29. `fld-134` **should not mark field as invalid for valueMissing if not dirty** (browser)
30. `fld-135` **should mark field as invalid for valueMissing if dirty** (browser)
31. `fld-136` **should mark field as invalid for other errors (e.g., typeMismatch) even if not dirty** (browser)
32. `fld-137` **should debounce validation** (browser)
33. `fld-138` **should debounce validation for field-aware controls** (browser)
34. `fld-139` **should debounce validation for radio groups** (browser)
35. `fld-140` **drops a pending debounced validation when the control unmounts** (browser)
36. `fld-141` **ignores async validation results superseded during debounce** (browser)
37. `fld-142` **drops an in-flight async validation when the control unmounts** (browser)
38. `fld-143` **keeps the published error when async validation rejects** (browser)
39. `fld-144` **drops a pending validation when another field-aware control takes ownership** (browser)
40. `fld-145` **keeps a pending debounce armed across the first registration** (browser)
41. `fld-146` **keeps a message set outside the field when submitting** (browser)
42. `fld-147` **keeps a message set outside the field when validating on change** (browser)
43. `fld-148` **keeps a message set outside the field when revalidating on change** (browser)
44. `fld-149` **keeps other native errors deferred while a message set outside the field survives** (browser)
45. `fld-150` **clears the message it set itself** (browser)
46. `fld-151` **restores a message its own one displaced** (browser)
47. `fld-152` **does not restore a message that was withdrawn while its own one was installed** (browser)
48. `fld-153` **clears its own message on an input that became disabled** (browser)
49. `fld-154` **does not adopt a native message as the message it displaced** (browser)
50. `fld-155` **keeps a message set outside the field on another input of the same field** (browser)
51. `fld-156` **ignores a message set outside the field on a control barred from validation** (browser)
52. `fld-157` **does not write its own message to a barred control** (browser)
53. `fld-160` **should clear [data-dirty] when a null-valued control returns to its empty initial value** (browser; waits for the number field rewrite)
54. `fld-161` **should clear [data-dirty] when a Select returns to its null initial value** (browser; waits for the select rewrite)
55. `fld-162` **keeps [data-dirty] on a RadioGroup when returning to the first picked value** (browser)
56. `fld-163` **clears dirty after an empty text control returns to empty following a null-valued control** (browser; waits for the number field rewrite)
57. `fld-164` **keeps the original baseline when a controlled control remounts** (browser)
58. `fld-165` **keeps the field baseline when the control is swapped** (browser)
59. `fld-173` **uses the controlled dirty state for required validation** (browser)
60. `fld-174` **does not update controlled dirty state from user input** (browser)
61. `fld-176` **does not update controlled touched state on blur** (browser)
62. `fld-177` **validates the field when the `validate` method is called** (browser)
63. `fld-178` **validates a logical field without a mounted control** (browser)
64. `fld-179` **validates the current control value when the `validate` method is called** (browser)

## FieldValidity.test.tsx

1. `fld-180` **surfaces valueMissing immediately after a stale custom error in $validationMode mode** (browser)
2. `fld-181` **defers badInput during required change revalidation** (browser)
3. `fld-184` **should correctly pass errors when validate function returns a string** (browser)
4. `fld-185` **should correctly pass errors when validate function returns an array of strings** (browser)

## FieldsetLegend.test.tsx

1. `fst-3` **should set aria-labelledby on the fieldset with custom id** (browser)
2. `fst-5` **updates and clears the legend association** (browser)
3. `fst-6` **throws a descriptive error when rendered outside <Fieldset.Root>** (browser; not applicable)
   Recorded difference. Base UI throws when Fieldset.Legend has no Fieldset.Root. `brnFieldsetLegend` renders with its id and no association, because the 1.x `hlmFieldLegend` is used on a legend in a plain fieldset and must keep working; `brn-fieldset.base-ui.spec.ts` › renders outside a fieldset, with its id and no association proves it.

## FieldsetRoot.test.tsx

1. `fst-12` **sets the native disabled attribute** (browser)
2. `fst-13` **keeps nested fieldsets disabled when an ancestor fieldset is disabled** (browser)
3. `fst-14` **updates nested disabled precedence in both directions** (browser)

## form-control.test.ts

1. `ngfld-26` **should not apply disabled attribute on div even if disabled is true** (browser)
2. `ngfld-27` **should not apply disabled attribute on custom element even if disabled is true** (browser)
3. `ngfld-28` **`should apply disabled attribute on <${element}> when disabled is true`** (browser)
4. `ngfld-29` **`should not apply disabled attribute on <${element}> when disabled is false`** (browser)
5. `ngfld-30` **`should not apply disabled attribute on <${element}> by default`** (browser)

## Not applicable

1. `fld-1` **describeConformance in FieldControl.test.tsx** (react-only: FieldControl.test.tsx, ref type and render prop)
2. `fld-3` **avoids rerendering for uncontrolled input changes** (react-only: FieldControl.test.tsx, React render count)
3. `fld-4` **renders once per keystroke for controlled input changes** (react-only: FieldControl.test.tsx, React render count)
4. `fld-16` **forwards a changing defaultValue without warning** (react-only: FieldControl.test.tsx, the `defaultValue` prop)
5. `fld-17` **keeps filled state from the edited value when defaultValue changes** (react-only: FieldControl.test.tsx, the `defaultValue` prop)
6. `fld-31` **should sync focused state when autoFocus is used with SSR** (react-only: FieldControl.test.tsx, React SSR hydration)
7. `fld-33` **describeConformance in FieldDescription.test.tsx** (react-only: FieldDescription.test.tsx, ref type and render prop)
8. `fld-38` **describes the control with the id of the render element** (react-only: FieldDescription.test.tsx, the `render` prop)
9. `fld-39` **does not reference a missing id when the render element removes it** (react-only: FieldDescription.test.tsx, the `render` prop)
10. `fld-40` **describeConformance in FieldError.test.tsx** (react-only: FieldError.test.tsx, ref type and render prop)
11. `fld-59` **describes the control with the id of the render element** (react-only: FieldError.test.tsx, the `render` prop)
12. `fld-60` **does not reference a missing id when the render element removes it** (react-only: FieldError.test.tsx, the `render` prop)
13. `fld-61` **does not unwrap a pending lazy render element while hidden** (react-only: FieldError.test.tsx, `React.lazy` in the `render` prop)
14. `fld-62` **describeConformance in FieldItem.test.tsx** (react-only: FieldItem.test.tsx, ref type and render prop)
15. `fld-67` **describeConformance in FieldLabel.test.tsx** (react-only: FieldLabel.test.tsx, ref type and render prop)
16. `fld-74` **does not warn when the render function returns no element** (react-only: FieldLabel.test.tsx, the `render` function)
17. `fld-77` **labels the control with the id of the render element** (react-only: FieldLabel.test.tsx, the `render` prop)
18. `fld-78` **does not reference a missing id when the render element removes it** (react-only: FieldLabel.test.tsx, the `render` prop)
19. `fld-79` **labels the control with the id prop when the render element id goes away** (react-only: FieldLabel.test.tsx, the `render` prop)
20. `fld-81` **falls back to a generated id when an explicit control id is removed** (react-only: FieldRoot.react17.test.tsx, the React 17 id fallback)
21. `fld-82` **allows mount-time imperative validation before the fallback id is assigned** (react-only: FieldRoot.react17.test.tsx, the React 17 id fallback)
22. `fld-83` **reports label mismatches without the owner-stack API** (react-only: FieldRoot.react17.test.tsx, the React owner-stack API)
23. `fld-84` **reports non-native label mismatches without the owner-stack API** (react-only: FieldRoot.react17.test.tsx, the React owner-stack API)
24. `fld-85` **describeConformance in FieldRoot.test.tsx** (react-only: FieldRoot.test.tsx, ref type and render prop)
25. `fld-91` **does not set `aria-labelledby` during SSR when Field.Label is absent** (react-only: FieldRoot.test.tsx, React SSR hydration; we also label with `for`, not `aria-labelledby`)
26. `fld-92` **keeps `aria-labelledby` valid when toggling from Checkbox.Root to Select.Root after hydration** (react-only: FieldRoot.test.tsx, React SSR hydration)
27. `fld-93` **removes `aria-labelledby` when Field.Label is removed after hydration** (react-only: FieldRoot.test.tsx, React SSR hydration)
28. `fld-94` **preserves label association without looping when a control is unmounted and remounted** (react-only: FieldRoot.test.tsx, a React effect loop)
29. `fld-95` **preserves a non-native label association when a control is unmounted and remounted** (react-only: FieldRoot.test.tsx, a React effect loop with `nativeLabel`)
30. `fld-96` **keeps an explicit control id while the subtree is hidden** (react-only: FieldRoot.test.tsx, `React.Activity`)
31. `fld-97` **keeps the group label suppressed while its subtree is hidden** (react-only: FieldRoot.test.tsx, `React.Activity`)
32. `fld-166` **captures the baseline only once in StrictMode** (react-only: FieldRoot.test.tsx, React Strict Mode)
33. `fld-170` **should not reset to defaultValue when input value is programmatically changed and then focused** (react-only: FieldRoot.test.tsx, the `defaultValue` prop)
34. `fld-171` **should not reset to defaultValue when input value is programmatically changed to non-empty value and then focused** (react-only: FieldRoot.test.tsx, the `defaultValue` prop)
35. `fst-1` **describeConformance in FieldsetLegend.test.tsx** (react-only: FieldsetLegend.test.tsx, ref type and render prop)
36. `fst-7` **does not set `aria-labelledby` during SSR when legend is absent** (react-only: FieldsetLegend.test.tsx, React SSR hydration)
37. `fst-8` **sets `aria-labelledby` after hydration without a custom legend id** (react-only: FieldsetLegend.test.tsx, React SSR hydration)
38. `fst-9` **labels the fieldset with the id of the render element** (react-only: FieldsetLegend.test.tsx, the `render` prop)
39. `fst-10` **does not reference a missing id when the render element removes it** (react-only: FieldsetLegend.test.tsx, the `render` prop)
40. `fst-11` **describeConformance in FieldsetRoot.test.tsx** (react-only: FieldsetRoot.test.tsx, ref type and render prop)
41. `frm-1` **describeConformance in Form.test.tsx** (react-only: Form.test.tsx, ref type and render prop)
42. `frm-37` **targets only the current Strict Mode registration after name, id, and control replacement** (react-only: Form.test.tsx, React Strict Mode)

## 1.x

Every 1.x test of the field, once, under its spec file, with its title word for word. The field is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/field/src/lib/brn-field-control.spec.ts

1. `old-fld-1` **should create a state tracker when the control becomes available** (browser)
2. `old-fld-2` **should expose dirty state from the underlying form control** (browser)
3. `old-fld-3` **should expose touched state from the underlying form control** (browser)
4. `old-fld-4` **should expose invalid state from the underlying form control** (browser)
5. `old-fld-5` **should update tracker when formControl binding changes to a new instance** (browser)
6. `old-fld-6` **should clear invalid state when swapping to a valid control** (browser)
7. `old-fld-7` **should create a state tracker for a field control whose host component is a Control Value Accessor** (browser)
8. `old-fld-8` **should render the correct for attribute when the control is bound on the input** (browser)
9. `old-fld-9` **should render the correct for attribute when control is not bound on the input** (browser)
10. `old-fld-10` **should render the correct for attribute when wrapped in a ControlValueAccessor host** (browser)
11. `old-fld-11` **should render the correct for attribute when wrapped in a ControlValueAccessor host without an assigned form control** (browser)

<!-- prettier-ignore -->
### libs/helm/field/src/lib/__tests__/field-label-association.spec.ts

1. `old-fld-12` **gives auto-generated checkbox and switch ids distinct prefixes** (browser)

### apps/ui-e2e/src/field/field.manual.spec.ts

1. `old-fld-13` **should allow typing in textarea** (browser)

### apps/ui-e2e/src/field/field.spec.ts

1. `old-fld-14` **should render field with label, input, and description** (browser)
2. `old-fld-15` **should allow typing in inputs** (browser)
3. `old-fld-16` **should support keyboard navigation** (browser)
4. `old-fld-17` **should render multiple fields with descriptions** (browser)
5. `old-fld-18` **should allow input in password field** (browser)
6. `old-fld-19` **should render fieldset with legend and checkboxes** (browser)
7. `old-fld-20` **should allow checking and unchecking checkboxes** (browser)
8. `old-fld-21` **should render checkbox with field content** (browser)
9. `old-fld-22` **should have separator between field groups** (browser)
10. `old-fld-23` **should render field with switch in horizontal orientation** (browser)
11. `old-fld-24` **should toggle switch** (browser)
12. `old-fld-25` **should render fieldset with radio group** (browser)
13. `old-fld-26` **should allow selecting an option** (browser; waits for the select rewrite)
    The 1.x test drives `hlm-select`; there is no select-next library, so the field-next stories have no select.
14. `old-fld-27` **should render field with textarea** (browser)
15. `old-fld-28` **should render fields with error states** (browser)
16. `old-fld-29` **should have data-invalid attribute on field wrapper** (browser)
17. `old-fld-30` **should handle disabled checkbox in first group** (browser)
18. `old-fld-31` **should render fields with horizontal layout** (browser)
19. `old-fld-32` **should allow interaction with horizontal fields** (browser)
20. `old-fld-33` **should render field content with label and description** (browser)
21. `old-fld-34` **should have checkbox checked by default** (browser)
22. `old-fld-35` **should render field title above fieldset** (browser)
23. `old-fld-36` **should allow input in fields under title** (browser)

# Field traces

Sources, each test listed once:

- Base UI `packages/react/src/field`, commit 37df60d (v1.10.0). Ids `fld-<n>`.
- Base UI `packages/react/src/fieldset`, commit 37df60d (v1.10.0). Ids `fst-<n>`.
- Base UI `packages/react/src/form`, commit 37df60d (v1.10.0). Ids `frm-<n>`.
- ng-primitives `packages/ng-primitives/form-field`, commit 9c4c57d. Ids `ngfld-<n>`.
- Our own Angular traces. Ids `ng-fld-<n>`.
- 1.x tests of the field, commit 1018df53. Ids `old-fld-<n>`, in the last part.

The field (`libs/brain/field`) has these parts:

- `BrnField` is the root. It sets `data-invalid`, `data-touched`, `data-dirty` and `data-matches-spartan-invalid` from the control it holds. `forceInvalid` and `data-invalid` force it invalid. The helm root `HlmField` adds `role="group"` and `orientation`.
- `BrnFieldControl` reads the Angular `NgControl` (reactive forms, template-driven forms or signal forms) and the error state matcher. `BrnInput` uses it as a host directive. The field holds the first control that registers.
- `BrnLabel` (in the helm `HlmFieldLabel`) sets the native `for` to the id of the field's labelable control.
- `HlmFieldDescription` and `HlmFieldError` register their ids. `BrnFieldControlDescribedBy` (on `HlmInput`) merges them into `aria-describedby` with the consumer's own ids.
- `HlmFieldError` has `role="alert"`. It shows its projected content only while the error state matcher matches. `validator` limits it to one Angular validator key; `forceShow` always shows it. Its id is in `aria-describedby` only while it shows.
- `HlmFieldSet` and `HlmFieldLegend` are the native `fieldset` and `legend`, with styles only.

How it differs from upstream:

- Validation belongs to Angular forms. Validators sit on the form control; the error state matcher decides when the error shows (touched by default, dirty, or submitted). There is no `validate`, `validationMode`, `validateDebounceTime`, custom validity or `actionsRef`. Those tests are not applicable. The three validation modes map to error state matchers, which the input inventory proves (`ng-inp-2` to `ng-inp-5`).
- `dirty` and `touched` come from the Angular form control. We do not compute them.
- The state attributes sit on the field root and the control only. Label, description and error get none. There is no `data-disabled`, `data-valid`, `data-pristine`, `data-pending`, `data-focused` or `data-filled`, and the field has no `disabled` input.
- The label works through the native `for`, never `aria-labelledby`.
- There is no `Field.Item`, no `Field.Validity` component and no form part. Spartan has no form part: Angular forms (`NgForm`, `FormGroupDirective`) handle submit.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.
- **shared**: the trace lives in the input inventory, where `HlmInput` is tested inside a field.
- **not applicable**: the test is about React, or about an API that Angular forms own. These are in the last section.

Layers: every test here is a **browser** test.

Spec files: `brain` is `libs/brain/field/src/lib/brn-field-control.spec.ts`, `helm` is `libs/helm/field/src/lib/__tests__/field-label-association.spec.ts`, `e2e` is `apps/ui-e2e/src/field/field.spec.ts`.

# Base UI field tests

## FieldControl.test.tsx

1. `fld-8` **syncs state and validates when the controlled value changes programmatically** (browser; shared input:ng-inp-11)
   `setValue` on the form control updates the state; the input inventory proves it.
2. `fld-12` **sets filled state on mount when the control is prefilled** (browser; missing feature)
   No `data-filled`.
3. `fld-13` **does not set filled state on mount for an empty controlled value** (browser; missing feature)
   No `data-filled`.
4. `fld-14` **clears filled state when a controlled control remounts empty** (browser; missing feature)
   No `data-filled`.
5. `fld-15` **clears filled state when an uncontrolled control remounts empty** (browser; missing feature)
   No `data-filled`.
6. `fld-18` **sets filled state from a controlled value on a custom element** (browser; missing feature)
   No `data-filled`.
7. `fld-26` **shows a required error when a prefilled value is cleared** (browser; gap)
   Missing test: clear a prefilled required input; once it is touched, `hlm-field-error` shows.

### [data-focused]

1. `fld-27` **is removed when the focused control becomes disabled** (browser; missing feature)
   No `data-focused`.
2. `fld-28` **is removed when the field root becomes disabled** (browser; missing feature)
   No `data-focused`, and the field has no `disabled`.
3. `fld-29` **can be re-acquired after the control is re-enabled** (browser; missing feature)
   No `data-focused`.
4. `fld-30` **is removed when the focused control unmounts** (browser; missing feature)
   No `data-focused`.

### id

1. `fld-32` **updates the label association when the control is swapped** (browser; gap)
   Missing test: swap the input with `@if`; the label `for` follows the new input's id.

## FieldDescription.test.tsx

1. `fld-34` **should set aria-describedby on the control automatically** (browser; shared input:nginp-25)
   `HlmInput` inside a field is described by the description; the input inventory proves it.
2. `fld-35` **should preserve user aria-describedby values on the control** (browser; gap)
   `BrnFieldControlDescribedBy` merges both lists. `ng-inp-9` proves only the consumer id without a field. Missing test: a consumer id and a description id are both in `aria-describedby`.
3. `fld-36` **does not register an empty description id** (browser; gap)
   Empty ids are filtered out. Missing test.
4. `fld-37` **reflects the disabled state from Field.Item** (browser; missing feature)
   No `Field.Item` and no `data-disabled`.

## FieldError.test.tsx

1. `fld-41` **should set aria-describedby on the control automatically** (browser; shared input:nginp-25)
   The error id joins `aria-describedby` while the error shows; the input inventory proves it.
2. `fld-42` **should show error messages by default** (browser; covered)
   e2e: "should render fields with error states".

### prop: match

1. `fld-43` **should only render when `match` matches constraint validation** (browser; gap)
   Our `validator` input matches an Angular validator key. Missing test: with `validator="required"`, the error shows only for the `required` error.
2. `fld-44` **should show custom errors** (browser; gap)
   A custom Angular validator key works with `validator`. Missing test.
3. `fld-45` **uses `match={false}` as the default slot for Form errors** (browser; missing feature)
   No form part and no server `errors`.
4. `fld-46` **uses an omitted `match` as the default slot for Form errors** (browser; missing feature)
   No form part and no server `errors`.
5. `fld-47` **uses the Field.Control name fallback for Form errors** (browser; missing feature)
   No form part and no server `errors`.
6. `fld-48` **ignores inherited Form error properties** (browser; missing feature)
   No form part and no server `errors`.
7. `fld-49` **renders Form error arrays as a list** (browser; missing feature)
   No form part and no server `errors`.
8. `fld-50` **renders single-item Form error arrays as text** (browser; missing feature)
   No form part and no server `errors`.
9. `fld-52` **does not register an empty error id** (browser; gap)
   Empty ids are filtered out. Missing test.
10. `fld-53` **ignores empty Form error arrays** (browser; missing feature)
    No form part and no server `errors`.
11. `fld-55` **uses the client validation path for specific matches when Form errors are present** (browser; missing feature)
    No form part and no server `errors`.
12. `fld-56` **always renders the error message when `match` is true** (browser; gap)
    `forceShow` does this. Missing test.

### animations

1. `fld-57` **triggers enter animation via data-starting-style when mounting** (browser; missing feature)
   No `data-starting-style`.
2. `fld-58` **applies data-ending-style before unmount** (browser; missing feature)
   No `data-ending-style`.

## FieldItem.test.tsx

### prop: disabled

1. `fld-63` **reflects disabled state on the item** (browser; missing feature)
   No `Field.Item`.
2. `fld-64` **disables a wrapped checkbox** (browser; missing feature)
   No `Field.Item`.
3. `fld-65` **disables a wrapped radio** (browser; missing feature)
   No `Field.Item`.
4. `fld-66` **associates a Field.Item label with a parent checkbox** (browser; missing feature)
   No `Field.Item`.

## FieldLabel.test.tsx

1. `fld-68` **should set htmlFor referencing the control automatically** (browser; covered)
   brain: "should render the correct for attribute when the control is bound on the input"; brain: "should render the correct for attribute when control is not bound on the input".
2. `fld-69` **when nativeLabel={false}, clicking focuses the associated control** (browser; missing feature)
   No `nativeLabel`. The label works only through the native `for`.

### control selection

1. `fld-70` **keeps the selected control id when another control unmounts** (browser; gap)
   The field keeps the first control that registers. Missing test.
2. `fld-71` **falls over to the remaining control when the selected one unmounts** (browser; missing feature)
   When the held control leaves, the field holds none until a new control registers.
3. `fld-72` **reflects the disabled state from Field.Item** (browser; missing feature)
   No `Field.Item` and no `data-disabled`.

### dev warnings

1. `fld-73` **does not warn by default** (browser; missing feature)
   No `nativeLabel` and no dev warning.
2. `fld-75` **errors if nativeLabel=true but ref is not a label** (browser; missing feature)
   No `nativeLabel` and no dev warning.
3. `fld-76` **errors if nativeLabel=false but ref is a label** (browser; missing feature)
   No `nativeLabel` and no dev warning.

## FieldRoot.test.tsx

1. `fld-86` **updates label association when replacing one control with another** (browser; gap)
   Missing test: replace the input with another control; the label `for` follows.
2. `fld-87` **drops a stale explicit id when an id-less control replaces the control that owned it** (browser; gap)
   Missing test: the label `for` takes the generated id of the new control.
3. `fld-88` **re-associates the label when a CheckboxGroup is replaced by another control** (browser; gap)
   Missing test: replace a checkbox with an input; the label `for` follows.
4. `fld-89` **updates label associations when the control id changes** (browser; gap)
   The label `for` reads the control's `id` signal. Missing test.
5. `fld-90` **falls back to a generated id when the control id is removed** (browser; gap)
   Missing test: bind `id` to `undefined`; the input and the label `for` fall back to a generated id.

### prop: disabled

1. `fld-98` **should add data-disabled style hook to all components** (browser; missing feature)
   The field has no `disabled` and no `data-disabled`.
2. `fld-99` **keeps an explicitly invalid field marked invalid while disabled** (browser; missing feature)
   The field has no `disabled`.
3. `fld-100` **keeps a disabled field with form errors marked invalid** (browser; missing feature)
   The field has no `disabled`.

### prop: validate

1. `fld-111` **should apply aria-invalid prop to control once validation finishes** (browser; shared input:ng-inp-2)
   `aria-invalid` follows the error state matcher; the input inventory proves it.

### prop: validationMode

#### onSubmit

1. `fld-120` **should validate the field on submit** (browser; shared input:ng-inp-5)
   An error state matcher that checks the submitted form is our `onSubmit`.

#### onChange

1. `fld-122` **validates the field on change** (browser; shared input:ng-inp-3)
   `ShowOnDirtyErrorStateMatcher` is our `onChange`.

#### onBlur

1. `fld-123` **validates the field on blur** (browser; shared input:ng-inp-2)
   The default matcher (touched, which Angular sets on blur) is our `onBlur`.
2. `fld-129` **should apply [data-field] style hooks to field components** (browser; missing feature)
   We set the state attributes on the field root and the control only, and have no `data-valid`.

### style hooks

#### touched

1. `fld-158` **should apply [data-touched] style hook to all components when touched** (browser; missing feature)
   `data-touched` is on the field root and the control only. `brain` proves the control: "should expose touched state from the underlying form control".

#### dirty

1. `fld-159` **should apply [data-dirty] style hook to all components when dirty** (browser; missing feature)
   `data-dirty` is on the field root and the control only. `brain` proves the control: "should expose dirty state from the underlying form control".

#### filled

1. `fld-167` **should apply [data-filled] style hook to all components when filled** (browser; missing feature)
   No `data-filled`.
2. `fld-168` **changes [data-filled] when the value is changed externally** (browser; missing feature)
   No `data-filled`.

#### focused

1. `fld-169` **should apply [data-focused] style hook to all components when focused** (browser; missing feature)
   No `data-focused`.

### prop: dirty

1. `fld-172` **controls the dirty state** (browser; covered)
   brain: "should expose dirty state from the underlying form control".

### prop: touched

1. `fld-175` **controls the touched state** (browser; covered)
   brain: "should expose touched state from the underlying form control".

## FieldValidity.test.tsx

### validationMode=onSubmit

1. `fld-182` **should pass validity data** (browser; gap)
   We have no `Field.Validity` component; `brnField.errors()` and `brnField.controlState()` expose the same data. Missing test.

### validationMode=onBlur

1. `fld-183` **should pass validity data** (browser; gap)
   Same as the onSubmit case. Missing test.

# Base UI fieldset tests

Spartan's fieldset is the native `fieldset` with a native `legend`. The browser names the fieldset after the legend and disables its native descendants.

## FieldsetLegend.test.tsx

1. `fst-2` **should set aria-labelledby on the fieldset automatically** (browser; gap)
   The native `legend` names the `fieldset`; no `aria-labelledby` is needed. Missing test: the fieldset's accessible name is the legend text.
2. `fst-4` **reflects the disabled state** (browser; missing feature)
   No `data-disabled` on the legend.

## FieldsetRoot.test.tsx

1. `fst-15` **passes disabled to rendered Base UI roots** (browser; missing feature)
   Spartan controls do not read the fieldset's disabled state. The browser disables a native button inside it, but the brain state stays enabled.

# Base UI form tests

Spartan has no form part. Angular forms (`NgForm`, `FormGroupDirective`) handle submit and validation; spartan adds only the error state matcher, which can follow the submitted form (`ng-inp-4` and `ng-inp-5` in the input inventory). Base UI's form features are missing: blocking submit, focusing the first invalid field, server `errors`, `onFormSubmit` and `actionsRef`.

## Form.test.tsx

1. `frm-2` **does not submit if there are errors** (browser; missing feature)
   No form part.
2. `frm-3` **blocks submit and focuses the first invalid field across custom and native validation** (browser; missing feature)
   No form part.
3. `frm-4` **keeps focusing the first invalid field after a control value changes** (browser; missing feature)
   No form part.
4. `frm-5` **keeps the registration-order focus fallback stable across disconnected trees** (browser; missing feature)
   No form part.
5. `frm-6` **focuses the first invalid field in document order when keyed fields are reordered** (browser; missing feature)
   No form part.
6. `frm-7` **submits when a valid async validator is pending** (browser; missing feature)
   No form part.
7. `frm-8` **re-runs an onBlur cross-field validator on submit** (browser; missing feature)
   No form part.
8. `frm-9` **retires a stale async validation result on the next submit** (browser; missing feature)
   No form part.
9. `frm-10` **blocks submission on a resolved async error in $validationMode mode** (browser; missing feature)
   No form part.
10. `frm-11` **does not submit if an unnamed registered field control is invalid** (browser; missing feature)
    No form part.
11. `frm-12` **clears invalid state for an unnamed registered field control on change** (browser; missing feature)
    No form part.
12. `frm-13` **keeps same-name field validity scoped on submit** (browser; missing feature)
    No form part.
13. `frm-14` **removes the previous registered field id when another control takes over** (browser; missing feature)
    No form part.
14. `frm-15` **unmounted fields should be removed from the form** (browser; missing feature)
    No form part.
15. `frm-16` **excludes disabled fieldset fields from validation and onFormSubmit values** (browser; missing feature)
    No form part.
16. `frm-17` **clears invalid UI when a fieldset field becomes disabled** (browser; missing feature)
    No form part.
17. `frm-18` **clears invalid attributes when a field control becomes disabled** (browser; missing feature)
    No form part.
18. `frm-19` **re-registers field controls when they become enabled again** (browser; missing feature)
    No form part.

### prop: errors

1. `frm-20` **should mark <Field.Control> as invalid and populate <Field.Error>** (browser; missing feature)
   No form part and no server `errors`.
2. `frm-21` **should not mark <Field.Control> as invalid if no error is provided** (browser; missing feature)
   No form part and no server `errors`.
3. `frm-22` **focuses asynchronously replaced external errors and clears only the changed own property** (browser; missing feature)
   No form part and no server `errors`.
4. `frm-23` **focuses the first invalid field only on submit** (browser; missing feature)
   No form part and no server `errors`.
5. `frm-24` **does not swap focus immediately on change after two submissions** (browser; missing feature)
   No form part and no server `errors`.
6. `frm-25` **removes errors upon change** (browser; missing feature)
   No form part and no server `errors`.
7. `frm-26` **runs field validation on first change after Form error is set** (browser; missing feature)
   No form part and no server `errors`.
8. `frm-27` **runs field validation on change when invalid prop is true and validationMode is onChange** (browser; missing feature)
   No form part and no server `errors`.
9. `frm-28` **does not run field validation on change for onBlur mode when invalid prop is true** (browser; missing feature)
   No form part and no server `errors`.
10. `frm-29` **removes errors for every field that changes within a single commit** (browser; missing feature)
    No form part and no server `errors`.

### prop: onFormSubmit

1. `frm-30` **runs when the form is submitted** (browser; missing feature)
   No form part.
2. `frm-31` **does not run when the form is invalid** (browser; missing feature)
   No form part.

### <Form />

1. `frm-32` **does not submit when invalid prop remains true even if validate returns null** (browser; missing feature)
   No form part.

### prop: noValidate

1. `frm-33` **should disable native validation if set to true (default)** (browser; missing feature)
   No form part. Angular's forms modules add `novalidate` to a `form` on their own.
2. `frm-34` **should enable native validation if set to false** (browser; missing feature)
   No form part.

### prop: actionsRef

1. `frm-35` **validates the form when the `validate` method is called** (browser; missing feature)
   No form part.
2. `frm-36` **validates a field when the `validate` method is called with the field name** (browser; missing feature)
   No form part.

# ng-primitives form-field tests

Our parts map to ng-primitives' parts: `NgpFormField` is `BrnField`, `NgpFormControl` is `BrnFieldControl` (through `BrnInput`), `NgpLabel` is `BrnLabel`, `NgpDescription` is `HlmFieldDescription`, `NgpError` is `HlmFieldError`. ng-primitives sets the status attributes (`data-valid`, `data-pristine`, `data-pending`, `data-disabled` and more) on every part; we set fewer, and only on the field root and the control.

## description.test.ts

1. `ngfld-1` **should initialize with correct attributes** (browser; gap)
   The description gets a generated id and `data-slot="field-description"`. Missing test.
2. `ngfld-2` **should use provided ID when specified** (browser; gap)
   Missing test.
3. `ngfld-3` **should register with form field when description is present** (browser; shared input:nginp-25)
   The description id joins the input's `aria-describedby`; the input inventory proves it.
4. `ngfld-4` **should unregister from form field when description is removed** (browser; gap)
   Missing test: remove the description with `@if`; its id leaves `aria-describedby`.
5. `ngfld-5` **should reflect form field status in data attributes** (browser; missing feature)
   The description has no status attributes.
6. `ngfld-6` **should show disabled status when form control is disabled** (browser; missing feature)
   No `data-disabled`.
7. `ngfld-7` **should show pending status during async validation** (browser; missing feature)
   No `data-pending`.
8. `ngfld-8` **should work without a form field parent** (browser; gap)
   Missing test.
9. `ngfld-9` **should handle multiple descriptions in same form field** (browser; gap)
   Every description id joins `aria-describedby`. Missing test.
10. `ngfld-10` **should clean up properly when description is removed** (browser; gap)
    Missing test.
11. `ngfld-11` **should handle all form field state combinations** (browser; missing feature)
    The description has no status attributes.

## error.test.ts

1. `ngfld-12` **should initialize with correct attributes** (browser; gap)
   The error gets a generated id and `role="alert"`. Missing test.
2. `ngfld-13` **should use provided ID when specified** (browser; gap)
   Missing test.
3. `ngfld-14` **should register and unregister with form field when error is present** (browser; gap)
   Missing test: the error id joins `aria-describedby` while the error shows, and leaves it when the control turns valid.
4. `ngfld-15` **should only register when specific validator fails** (browser; gap)
   `validator` limits the error to one key. Missing test.
5. `ngfld-16` **should show all errors when no specific validator is specified** (browser; covered)
   e2e: "should render fields with error states".
6. `ngfld-17` **should reflect form field status in data attributes** (browser; missing feature)
   The error has no status attributes.
7. `ngfld-18` **should show validator state in data-validator attribute** (browser; missing feature)
   No `data-validator`. Our error hides instead.
8. `ngfld-19` **should handle ID changes properly** (browser; gap)
   Missing test.
9. `ngfld-20` **should handle disabled status** (browser; missing feature)
   No `data-disabled`.
10. `ngfld-21` **should work without a form field parent** (browser; gap)
    Outside a field the error always shows. Missing test.
11. `ngfld-22` **should handle multiple errors for different validators** (browser; gap)
    Missing test.
12. `ngfld-23` **should clean up properly on destroy** (browser; gap)
    Missing test.
13. `ngfld-24` **should handle async validation errors** (browser; gap)
    Missing test: an async validator's error shows once it resolves.

## form-control.test.ts

1. `ngfld-25` **should initialise correctly** (browser; covered)
   brain: "should create a state tracker when the control becomes available".

### data attributes with NgModel

1. `ngfld-31` **should set data-pristine initially** (browser; missing feature)
   No `data-pristine`.
2. `ngfld-32` **should set data-disabled when disabled** (browser; missing feature)
   No `data-disabled`.

### data attributes with Reactive Forms

1. `ngfld-33` **should set data-pristine initially** (browser; missing feature)
   No `data-pristine`.
2. `ngfld-34` **should set data-valid when form control is valid** (browser; missing feature)
   No `data-valid`.
3. `ngfld-35` **should set data-invalid when form control has validation errors** (browser; covered)
   brain: "should expose invalid state from the underlying form control".
4. `ngfld-36` **should set data-disabled when form control is disabled** (browser; missing feature)
   No `data-disabled`.

### form field integration

1. `ngfld-37` **should connect with form field labels and descriptions** (browser; covered)
   brain: "should render the correct for attribute when the control is bound on the input".
2. `ngfld-38` **should register and unregister with form field** (browser; gap)
   Missing test: remove the input with `@if`; the field drops its state and the label loses `for`.
3. `ngfld-39` **should handle multiple labels and descriptions** (browser; gap)
   Every label reads the same control id. Missing test.
4. `ngfld-40` **should work without a form field parent** (browser; covered)
   brain: "should expose dirty state from the underlying form control"; brain: "should expose touched state from the underlying form control".

### status signal

1. `ngfld-41` **should return correct status signal** (browser; covered)
   brain: "should update tracker when formControl binding changes to a new instance".
2. `ngfld-42` **should reflect status through data attributes** (browser; covered)
   brain: "should expose invalid state from the underlying form control"; brain: "should update tracker when formControl binding changes to a new instance".

### async validation

1. `ngfld-43` **should handle async validation status** (browser; missing feature)
   No `data-pending`.

### combined disabled state

1. `ngfld-44` **should handle disabled status from both parent and form control** (browser; missing feature)
   The field has no `disabled`.

### id handling

1. `ngfld-45` **should generate unique ID when not provided** (browser; covered)
   brain: "should render the correct for attribute when control is not bound on the input"; helm: "gives auto-generated checkbox and switch ids distinct prefixes".
2. `ngfld-46` **should use provided ID when specified** (browser; covered)
   brain: "should render the correct for attribute when wrapped in a ControlValueAccessor host".

### aria-invalid

1. `ngfld-47` **should not expose aria-invalid without a tracked control** (browser; gap)
   Missing test: a `brnInput` with no form control has no `aria-invalid`.
2. `ngfld-48` **should not expose aria-invalid when the control is valid** (browser; gap)
   Missing test.
3. `ngfld-49` **should not expose aria-invalid while the control is invalid but untouched** (browser; shared input:ng-inp-1)
4. `ngfld-50` **should expose aria-invalid="true" once an invalid control is touched** (browser; shared input:ng-inp-2)
5. `ngfld-51` **should expose aria-invalid="true" after an invalid control is blurred** (browser; shared input:ng-inp-2)
   Angular marks the control touched on blur.
6. `ngfld-52` **should keep data-invalid ungated while aria-invalid waits for interaction** (browser; shared input:ng-inp-1)
   That test also checks `data-invalid="true"`.
7. `ngfld-53` **should toggle aria-invalid as validity changes once touched** (browser; gap)
   Missing test.

## form-field-component.test.ts

1. `ngfld-54` **renders and projects its content** (browser; covered)
   e2e: "should render field with label, input, and description".
2. `ngfld-55` **wires the label to the control via for/aria-labelledby** (browser; covered)
   e2e: "should render field with label, input, and description".
3. `ngfld-56` **wires descriptions into aria-describedby** (browser; shared input:nginp-25)
4. `ngfld-57` **reflects validity as data attributes and aria-invalid** (browser; covered)
   e2e: "should render fields with error states"; e2e: "should have data-invalid attribute on field wrapper".
5. `ngfld-58` **reflects the disabled state onto the wrapper and projected parts** (browser; missing feature)
   No `data-disabled`.

## form-field-composition.test.ts

1. `ngfld-59` **should wire a projected control to labels and descriptions rendered in the host component view** (browser; gap)
   Missing test.
2. `ngfld-60` **should keep a nested field with an isolated state from taking over the outer field** (browser; gap)
   A nested `BrnField` provides itself to its own content. Missing test.
3. `ngfld-61` **should not register controls inside an isolated scope with the surrounding field** (browser; missing feature)
   No isolated scope API.
4. `ngfld-62` **should forward an id to a label composed as a host directive and expose its resolved for** (browser; gap)
   Missing test.
5. `ngfld-63` **should label a non-form element that composes the form control as a host directive** (browser; covered)
   helm: "gives auto-generated checkbox and switch ids distinct prefixes".
6. `ngfld-64` **should let a control register its id manually and read labels and descriptions from the injected state** (browser; gap)
   `provideBrnLabelable` registers a custom labelable. Missing test.
7. `ngfld-65` **should provide no form field state to a control outside of a form field** (browser; gap)
   Missing test.

## form-field-primitive.test.ts

### initialisation

1. `ngfld-66` **should initialise correctly** (browser; covered)
   e2e: "should render field with label, input, and description".
2. `ngfld-67` **should work without a form control** (browser; gap)
   Missing test: a field with no control has no `data-invalid`.

### status tracking

1. `ngfld-68` **should track form control status with reactive forms** (browser; covered)
   e2e: "should have data-invalid attribute on field wrapper".
2. `ngfld-69` **should update status when form control is touched and dirty** (browser; gap)
   Missing test: the field root gets `data-touched` and `data-dirty`.
3. `ngfld-70` **should show invalid status when form control has validation errors** (browser; covered)
   e2e: "should have data-invalid attribute on field wrapper".
4. `ngfld-71` **should show disabled status when form control is disabled** (browser; missing feature)
   No `data-disabled`.
5. `ngfld-72` **should handle pending status for async validators** (browser; missing feature)
   No `data-pending`.
6. `ngfld-73` **should track validation errors from form control** (browser; covered)
   e2e: "should render fields with error states".
7. `ngfld-74` **should handle form control status subscription cleanup** (browser; gap)
   Missing test.

### label registration

1. `ngfld-75` **should track labels registration and removal** (browser; gap)
   Missing test.
2. `ngfld-76` **should track form control ID registration and removal** (browser; gap)
   Missing test.

### description registration

1. `ngfld-77` **should track descriptions registration and removal** (browser; gap)
   Missing test: a removed description leaves `aria-describedby`.

### accessible relationships (ARIA)

1. `ngfld-78` **should reference both description and error ids in aria-describedby** (browser; shared input:nginp-25)
2. `ngfld-79` **should drop the error id from aria-describedby once the control is valid** (browser; gap)
   Missing test.
3. `ngfld-80` **should expose aria-invalid on the control once it is invalid and touched** (browser; shared input:ng-inp-2)
4. `ngfld-81` **should not expose aria-invalid when there is no tracked control** (browser; gap)
   Missing test.
5. `ngfld-82` **SUSPECTED BUG: references the error id even while pristine and untouched** (browser; gap)
   We reference the error id only while the error shows, which is the fix. Missing test.
6. `ngfld-83` **SUSPECTED BUG: does not expose aria-required for a required control** (browser; missing feature)
   A `Validators.required` control gets no `required` or `aria-required`. The native `required` attribute works.

## integration.test.ts

1. `ngfld-84` **should create a complete accessible form field** (browser; covered)
   e2e: "should render fields with error states".
2. `ngfld-85` **should update all components when form state changes** (browser; missing feature)
   Only the field root and the control get status attributes.
3. `ngfld-86` **should handle multiple labels and descriptions in aria-labelledby and aria-describedby** (browser; gap)
   Missing test.
4. `ngfld-87` **should handle label click behavior correctly** (browser; gap)
   The native `for` focuses the control. Missing test.
5. `ngfld-88` **should handle disabled form controls properly** (browser; missing feature)
   No `data-disabled`.
6. `ngfld-89` **should handle dynamic component addition and removal** (browser; gap)
   Missing test.
7. `ngfld-90` **should handle complex validation scenarios** (browser; gap)
   Missing test.
8. `ngfld-91` **should handle async validation with proper status updates** (browser; missing feature)
   No `data-pending`.
9. `ngfld-92` **should work with external disabled control** (browser; missing feature)
   No `data-disabled`.
10. `ngfld-93` **should clean up all registrations on component destroy** (browser; gap)
    Missing test.

## label.test.ts

1. `ngfld-94` **should initialize with correct attributes** (browser; gap)
   Missing test.
2. `ngfld-95` **should use provided ID when specified** (browser; gap)
   Missing test.
3. `ngfld-96` **should register with form field when label is present** (browser; covered)
   brain: "should render the correct for attribute when the control is bound on the input".
4. `ngfld-97` **should unregister from form field when label is removed** (browser; gap)
   Missing test.
5. `ngfld-98` **should reflect form field status in data attributes** (browser; missing feature)
   The label has no status attributes.
6. `ngfld-99` **should show disabled status when form control is disabled** (browser; missing feature)
   No `data-disabled`.
7. `ngfld-100` **should set htmlFor attribute to form control ID when in form field** (browser; covered)
   brain: "should render the correct for attribute when the control is bound on the input"; brain: "should render the correct for attribute when wrapped in a ControlValueAccessor host".
8. `ngfld-101` **should not set htmlFor attribute when no form control is present** (browser; gap)
   Missing test.
9. `ngfld-102` **should handle click events on HTML label elements** (browser; gap)
   The native `for` does this. Missing test.
10. `ngfld-103` **should handle click events for checkbox inputs** (browser; gap)
    The native `for` does this. Missing test.
11. `ngfld-104` **should handle click events for radio inputs** (browser; gap)
    The native `for` does this. Missing test.
12. `ngfld-105` **should handle click events for elements with role="checkbox"** (browser; gap)
    Our checkbox is a `button`, which a native label activates. Missing test.
13. `ngfld-106` **should not trigger click on aria-disabled elements** (browser; gap)
    Missing test.
14. `ngfld-107` **should work without a form field parent** (browser; gap)
    Missing test.
15. `ngfld-108` **should handle click when target element is not found** (browser; gap)
    Missing test.

## registered-control.test.ts

1. `ngfld-109` **reads the status and errors of a control rendered by a child component** (browser; gap)
   Missing test.
2. `ngfld-110` **follows the visible control when @if swaps the child component** (browser; gap)
   Missing test.
3. `ngfld-111` **falls back to the remaining control when the active one leaves** (browser; missing feature)
   When the held control leaves, the field holds none until a new control registers.
4. `ngfld-112` **clears the status when the last registered control leaves** (browser; gap)
   Missing test.
5. `ngfld-113` **prefers the control in its own template over a control registered from inside it** (browser; gap)
   The field holds the first control that registers. Missing test.
6. `ngfld-114` **warns in dev mode when a second control registers with the same form field** (browser; missing feature)
   No dev warning; the second control is ignored.
7. `ngfld-115` **does not warn when two elements resolve the same control** (browser; missing feature)
   No dev warning.
8. `ngfld-116` **does not warn for a single control** (browser; missing feature)
   No dev warning.
9. `ngfld-117` **lets a consumer register a control from an effect without looping** (browser; gap)
   Missing test.

## signal-forms.test.ts

`BrnFieldControl` reads signal forms through the same state tracker. No spartan test uses signal forms yet.

### NgpFormField status tracking

1. `ngfld-118` **should reflect the initial invalid state of the field** (browser; gap)
   Missing test with signal forms.
2. `ngfld-119` **should become valid when the model satisfies the validators** (browser; gap)
   Missing test with signal forms.
3. `ngfld-120` **should become dirty and valid as the user types** (browser; gap)
   Missing test with signal forms.
4. `ngfld-121` **should become touched when the control is blurred** (browser; gap)
   Missing test with signal forms.
5. `ngfld-122` **should reflect a disabled field** (browser; missing feature)
   No `data-disabled`.
6. `ngfld-123` **should reflect a pending async validator** (browser; missing feature)
   No `data-pending`.
7. `ngfld-124` **should track the newly bound field when the binding is swapped** (browser; gap)
   Missing test with signal forms.

### NgpFormControl

1. `ngfld-125` **should mirror the field status on the control** (browser; gap)
   Missing test with signal forms.
2. `ngfld-126` **should only advertise aria-invalid once the field is touched** (browser; gap)
   Missing test with signal forms.
3. `ngfld-127` **should drop aria-invalid once the field becomes valid** (browser; gap)
   Missing test with signal forms.
4. `ngfld-128` **should disable the control when the field is disabled** (browser; gap)
   Missing test with signal forms.

### NgpLabel

1. `ngfld-129` **should associate the label with the control** (browser; gap)
   Missing test with signal forms.
2. `ngfld-130` **should mirror the field status on the label** (browser; missing feature)
   The label has no status attributes.
3. `ngfld-131` **should focus the control when the label is clicked** (browser; gap)
   Missing test with signal forms.

### NgpDescription

1. `ngfld-132` **should describe the control** (browser; gap)
   Missing test with signal forms.
2. `ngfld-133` **should mirror the field status on the description** (browser; missing feature)
   The description has no status attributes.

### NgpError

1. `ngfld-134` **should fail only for the validator kind that is erroring** (browser; gap)
   Missing test with signal forms.
2. `ngfld-135` **should switch which error fails as the value changes** (browser; gap)
   Missing test with signal forms.
3. `ngfld-136` **should pass every error once the field is valid** (browser; gap)
   Missing test with signal forms.
4. `ngfld-137` **should only describe the control while the error is failing** (browser; gap)
   Missing test with signal forms.
5. `ngfld-138` **should mirror the field status on the error** (browser; missing feature)
   The error has no status attributes.

# Our own Angular traces

## Angular forms

1. `ng-fld-1` **tracks a control whose host component is a ControlValueAccessor** (browser; covered)
   brain: "should create a state tracker for a field control whose host component is a Control Value Accessor".
2. `ng-fld-2` **sets the label `for` to an input inside a ControlValueAccessor host** (browser; covered)
   brain: "should render the correct for attribute when wrapped in a ControlValueAccessor host"; brain: "should render the correct for attribute when wrapped in a ControlValueAccessor host without an assigned form control".
3. `ng-fld-3` **follows a new form control bound to the same input** (browser; covered)
   brain: "should update tracker when formControl binding changes to a new instance"; brain: "should clear invalid state when swapping to a valid control".
4. `ng-fld-4` **gives the generated ids of different controls distinct prefixes** (browser; covered)
   helm: "gives auto-generated checkbox and switch ids distinct prefixes".

## Not applicable

1. `fld-1` **describeConformance in FieldControl.test.tsx** (react-only: FieldControl.test.tsx, ref type and render prop)
2. `fld-2` **fieldControlConformanceTests in FieldControl.test.tsx** (FieldControl.test.tsx: the same suite runs on Input; it is listed once in the input inventory as `inp-2` to `inp-7`)
3. `fld-3` **avoids rerendering for uncontrolled input changes** (react-only: FieldControl.test.tsx, React render count)
4. `fld-4` **renders once per keystroke for controlled input changes** (react-only: FieldControl.test.tsx, React render count)
5. `fld-5` **validates once when changed by the user** (FieldControl.test.tsx: validation belongs to Angular forms)
6. `fld-6` **validates once when a controlled value is changed by the user** (FieldControl.test.tsx: validation belongs to Angular forms)
7. `fld-7` **clears dirty state when a numeric controlled value returns to its initial value** (FieldControl.test.tsx: `dirty` comes from the Angular form control, which stays dirty once changed)
8. `fld-9` **validates the final controlled value when it is normalized on blur** (FieldControl.test.tsx: validation belongs to Angular forms)
9. `fld-10` **keeps the final async validation when a controlled value is normalized on blur** (FieldControl.test.tsx: validation belongs to Angular forms)
10. `fld-11` **does not validate when a controlled value is reset to the initial value on blur** (FieldControl.test.tsx: validation belongs to Angular forms)
11. `fld-16` **forwards a changing defaultValue without warning** (react-only: FieldControl.test.tsx, the `defaultValue` prop)
12. `fld-17` **keeps filled state from the edited value when defaultValue changes** (react-only: FieldControl.test.tsx, the `defaultValue` prop)
13. `fld-19` **does not validate when the change is canceled** (FieldControl.test.tsx: validation belongs to Angular forms)
14. `fld-20` **does not clear errors or validate when change is prevented** (FieldControl.test.tsx: validation belongs to Angular forms)
15. `fld-21` **validates once when Enter implicitly submits a form** (FieldControl.test.tsx: validation belongs to Angular forms)
16. `fld-22` **validates when Enter does not implicitly submit the form** (FieldControl.test.tsx: validation belongs to Angular forms)
17. `fld-23` **validates when a disabled submit button blocks implicit submission** (FieldControl.test.tsx: validation belongs to Angular forms)
18. `fld-24` **validates the latest value when Enter does not submit the form** (FieldControl.test.tsx: validation belongs to Angular forms)
19. `fld-25` **validates when Enter is pressed outside a form** (FieldControl.test.tsx: validation belongs to Angular forms)
20. `fld-31` **should sync focused state when autoFocus is used with SSR** (react-only: FieldControl.test.tsx, React SSR hydration)
21. `fld-33` **describeConformance in FieldDescription.test.tsx** (react-only: FieldDescription.test.tsx, ref type and render prop)
22. `fld-38` **describes the control with the id of the render element** (react-only: FieldDescription.test.tsx, the `render` prop)
23. `fld-39` **does not reference a missing id when the render element removes it** (react-only: FieldDescription.test.tsx, the `render` prop)
24. `fld-40` **describeConformance in FieldError.test.tsx** (react-only: FieldError.test.tsx, ref type and render prop)
25. `fld-51` **renders client validation error arrays as a list** (FieldError.test.tsx: the error shows its projected content; Angular validators return error keys, not messages)
26. `fld-54` **uses `match={false}` as the default slot for client validation errors** (FieldError.test.tsx: the error shows its projected content; Angular validators return error keys, not messages)
27. `fld-59` **describes the control with the id of the render element** (react-only: FieldError.test.tsx, the `render` prop)
28. `fld-60` **does not reference a missing id when the render element removes it** (react-only: FieldError.test.tsx, the `render` prop)
29. `fld-61` **does not unwrap a pending lazy render element while hidden** (react-only: FieldError.test.tsx, `React.lazy` in the `render` prop)
30. `fld-62` **describeConformance in FieldItem.test.tsx** (react-only: FieldItem.test.tsx, ref type and render prop)
31. `fld-67` **describeConformance in FieldLabel.test.tsx** (react-only: FieldLabel.test.tsx, ref type and render prop)
32. `fld-74` **does not warn when the render function returns no element** (react-only: FieldLabel.test.tsx, the `render` function)
33. `fld-77` **labels the control with the id of the render element** (react-only: FieldLabel.test.tsx, the `render` prop)
34. `fld-78` **does not reference a missing id when the render element removes it** (react-only: FieldLabel.test.tsx, the `render` prop)
35. `fld-79` **labels the control with the id prop when the render element id goes away** (react-only: FieldLabel.test.tsx, the `render` prop)
36. `fld-80` **labels the control with the new id when the id changes** (FieldLabel.test.tsx: the native `for` labels the control; nothing references the label id)
37. `fld-81` **falls back to a generated id when an explicit control id is removed** (react-only: FieldRoot.react17.test.tsx, the React 17 id fallback)
38. `fld-82` **allows mount-time imperative validation before the fallback id is assigned** (react-only: FieldRoot.react17.test.tsx, the React 17 id fallback)
39. `fld-83` **reports label mismatches without the owner-stack API** (react-only: FieldRoot.react17.test.tsx, the React owner-stack API)
40. `fld-84` **reports non-native label mismatches without the owner-stack API** (react-only: FieldRoot.react17.test.tsx, the React owner-stack API)
41. `fld-85` **describeConformance in FieldRoot.test.tsx** (react-only: FieldRoot.test.tsx, ref type and render prop)
42. `fld-91` **does not set `aria-labelledby` during SSR when Field.Label is absent** (react-only: FieldRoot.test.tsx, React SSR hydration; we also label with `for`, not `aria-labelledby`)
43. `fld-92` **keeps `aria-labelledby` valid when toggling from Checkbox.Root to Select.Root after hydration** (react-only: FieldRoot.test.tsx, React SSR hydration)
44. `fld-93` **removes `aria-labelledby` when Field.Label is removed after hydration** (react-only: FieldRoot.test.tsx, React SSR hydration)
45. `fld-94` **preserves label association without looping when a control is unmounted and remounted** (react-only: FieldRoot.test.tsx, a React effect loop)
46. `fld-95` **preserves a non-native label association when a control is unmounted and remounted** (react-only: FieldRoot.test.tsx, a React effect loop with `nativeLabel`)
47. `fld-96` **keeps an explicit control id while the subtree is hidden** (react-only: FieldRoot.test.tsx, `React.Activity`)
48. `fld-97` **keeps the group label suppressed while its subtree is hidden** (react-only: FieldRoot.test.tsx, `React.Activity`)
49. `fld-101` **when not in <Form> the function does not run by default** (FieldRoot.test.tsx: validation belongs to Angular forms)
50. `fld-102` **runs after native validations** (FieldRoot.test.tsx: validation belongs to Angular forms)
51. `fld-103` **treats $label result as valid** (FieldRoot.test.tsx: validation belongs to Angular forms)
52. `fld-104` **publishes neutral validity while a validator is in flight in %s mode** (FieldRoot.test.tsx: validation belongs to Angular forms)
53. `fld-105` **retires a previously valid result to neutral while revalidating in %s mode** (FieldRoot.test.tsx: validation belongs to Angular forms)
54. `fld-106` **keeps a previously resolved error while revalidating in %s mode** (FieldRoot.test.tsx: validation belongs to Angular forms)
55. `fld-107` **retires a stale native error to neutral once the constraint passes again** (FieldRoot.test.tsx: validation belongs to Angular forms)
56. `fld-108` **keeps a native constraint failure published while the validator is in flight in %s mode** (FieldRoot.test.tsx: validation belongs to Angular forms)
57. `fld-109` **retires a resolved async error to neutral while revalidating in onSubmit mode** (FieldRoot.test.tsx: validation belongs to Angular forms)
58. `fld-110` **accepts synchronous and async validators with no return value** (FieldRoot.test.tsx: validation belongs to Angular forms)
59. `fld-112` **receives all form values as the 2nd argument** (FieldRoot.test.tsx: validation belongs to Angular forms)
60. `fld-113` **unmounted fields are excluded from the validate fn** (FieldRoot.test.tsx: validation belongs to Angular forms)
61. `fld-114` **submits the replacement control value when swapping field-aware controls** (FieldRoot.test.tsx: submit values come from Angular forms)
62. `fld-115` **excludes registration-gated controls from onFormSubmit when their field name is removed** (FieldRoot.test.tsx: submit values come from Angular forms)
63. `fld-116` **uses the Field.Control name for form submission and form validation values** (FieldRoot.test.tsx: names come from Angular forms (`formControlName`, `name`))
64. `fld-117` **updates the Field.Control name fallback when the name changes** (FieldRoot.test.tsx: names come from Angular forms)
65. `fld-118` **uses the Field.Control name fallback when the Field.Root name is removed** (FieldRoot.test.tsx: names come from Angular forms)
66. `fld-119` **updates field-aware control name fallbacks when the name changes** (FieldRoot.test.tsx: names come from Angular forms)
67. `fld-121` **revalidates on change** (FieldRoot.test.tsx: Angular validators run on every change; the matcher only decides when the error shows)
68. `fld-124` **should not mark invalid if `valueMissing` is the only error and not yet dirtied** (FieldRoot.test.tsx: native constraint validation; Angular forms do not use it)
69. `fld-125` **does not publish errors while `valueMissing` is suppressed** (FieldRoot.test.tsx: native constraint validation; Angular forms do not use it)
70. `fld-126` **should mark invalid if `valueMissing` is the only error and dirtied** (FieldRoot.test.tsx: native constraint validation; Angular forms do not use it)
71. `fld-127` **supports async validation** (FieldRoot.test.tsx: async validators belong to Angular forms)
72. `fld-128` **ignores stale async validation results** (FieldRoot.test.tsx: async validators belong to Angular forms)
73. `fld-130` **revalidates on change for `valueMissing`** (FieldRoot.test.tsx: native constraint validation; Angular forms do not use it)
74. `fld-131` **handles both `required` and `typeMismatch`** (FieldRoot.test.tsx: native constraint validation; Angular forms do not use it)
75. `fld-132` **revalidates on change when clearing a type mismatch leaves only `valueMissing`** (FieldRoot.test.tsx: native constraint validation; Angular forms do not use it)
76. `fld-133` **clears valueMissing on change but defers other native errors like typeMismatch until blur when both are active** (FieldRoot.test.tsx: native constraint validation; Angular forms do not use it)
77. `fld-134` **should not mark field as invalid for valueMissing if not dirty** (FieldRoot.test.tsx: native constraint validation; Angular forms do not use it)
78. `fld-135` **should mark field as invalid for valueMissing if dirty** (FieldRoot.test.tsx: native constraint validation; Angular forms do not use it)
79. `fld-136` **should mark field as invalid for other errors (e.g., typeMismatch) even if not dirty** (FieldRoot.test.tsx: native constraint validation; Angular forms do not use it)
80. `fld-137` **should debounce validation** (FieldRoot.test.tsx: Angular forms decide when to validate (`updateOn`))
81. `fld-138` **should debounce validation for field-aware controls** (FieldRoot.test.tsx: Angular forms decide when to validate (`updateOn`))
82. `fld-139` **should debounce validation for radio groups** (FieldRoot.test.tsx: Angular forms decide when to validate (`updateOn`))
83. `fld-140` **drops a pending debounced validation when the control unmounts** (FieldRoot.test.tsx: Angular forms decide when to validate (`updateOn`))
84. `fld-141` **ignores async validation results superseded during debounce** (FieldRoot.test.tsx: Angular forms decide when to validate (`updateOn`))
85. `fld-142` **drops an in-flight async validation when the control unmounts** (FieldRoot.test.tsx: Angular forms decide when to validate (`updateOn`))
86. `fld-143` **keeps the published error when async validation rejects** (FieldRoot.test.tsx: Angular forms decide when to validate (`updateOn`))
87. `fld-144` **drops a pending validation when another field-aware control takes ownership** (FieldRoot.test.tsx: Angular forms decide when to validate (`updateOn`))
88. `fld-145` **keeps a pending debounce armed across the first registration** (FieldRoot.test.tsx: Angular forms decide when to validate (`updateOn`))
89. `fld-146` **keeps a message set outside the field when submitting** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
90. `fld-147` **keeps a message set outside the field when validating on change** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
91. `fld-148` **keeps a message set outside the field when revalidating on change** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
92. `fld-149` **keeps other native errors deferred while a message set outside the field survives** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
93. `fld-150` **clears the message it set itself** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
94. `fld-151` **restores a message its own one displaced** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
95. `fld-152` **does not restore a message that was withdrawn while its own one was installed** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
96. `fld-153` **clears its own message on an input that became disabled** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
97. `fld-154` **does not adopt a native message as the message it displaced** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
98. `fld-155` **keeps a message set outside the field on another input of the same field** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
99. `fld-156` **ignores a message set outside the field on a control barred from validation** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
100. `fld-157` **does not write its own message to a barred control** (FieldRoot.test.tsx: Angular forms do not use the native `setCustomValidity`)
101. `fld-160` **should clear [data-dirty] when a null-valued control returns to its empty initial value** (FieldRoot.test.tsx: `dirty` comes from the Angular form control, which stays dirty once changed)
102. `fld-161` **should clear [data-dirty] when a Select returns to its null initial value** (FieldRoot.test.tsx: `dirty` comes from the Angular form control, which stays dirty once changed)
103. `fld-162` **keeps [data-dirty] on a RadioGroup when returning to the first picked value** (FieldRoot.test.tsx: `dirty` comes from the Angular form control)
104. `fld-163` **clears dirty after an empty text control returns to empty following a null-valued control** (FieldRoot.test.tsx: `dirty` comes from the Angular form control)
105. `fld-164` **keeps the original baseline when a controlled control remounts** (FieldRoot.test.tsx: `dirty` comes from the Angular form control)
106. `fld-165` **keeps the field baseline when the control is swapped** (FieldRoot.test.tsx: `dirty` comes from the Angular form control)
107. `fld-166` **captures the baseline only once in StrictMode** (react-only: FieldRoot.test.tsx, React Strict Mode)
108. `fld-170` **should not reset to defaultValue when input value is programmatically changed and then focused** (react-only: FieldRoot.test.tsx, the `defaultValue` prop)
109. `fld-171` **should not reset to defaultValue when input value is programmatically changed to non-empty value and then focused** (react-only: FieldRoot.test.tsx, the `defaultValue` prop)
110. `fld-173` **uses the controlled dirty state for required validation** (FieldRoot.test.tsx: validation belongs to Angular forms)
111. `fld-174` **does not update controlled dirty state from user input** (FieldRoot.test.tsx: Angular forms mark the control dirty on input; there is no controlled mode)
112. `fld-176` **does not update controlled touched state on blur** (FieldRoot.test.tsx: Angular forms mark the control touched on blur; there is no controlled mode)
113. `fld-177` **validates the field when the `validate` method is called** (FieldRoot.test.tsx: `updateValueAndValidity()` on the Angular form control does this)
114. `fld-178` **validates a logical field without a mounted control** (FieldRoot.test.tsx: `updateValueAndValidity()` on the Angular form control does this)
115. `fld-179` **validates the current control value when the `validate` method is called** (FieldRoot.test.tsx: `updateValueAndValidity()` on the Angular form control does this)
116. `fld-180` **surfaces valueMissing immediately after a stale custom error in $validationMode mode** (FieldValidity.test.tsx: native constraint validation; Angular forms do not use it)
117. `fld-181` **defers badInput during required change revalidation** (FieldValidity.test.tsx: native constraint validation; Angular forms do not use it)
118. `fld-184` **should correctly pass errors when validate function returns a string** (FieldValidity.test.tsx: validation belongs to Angular forms)
119. `fld-185` **should correctly pass errors when validate function returns an array of strings** (FieldValidity.test.tsx: validation belongs to Angular forms)
120. `fst-1` **describeConformance in FieldsetLegend.test.tsx** (react-only: FieldsetLegend.test.tsx, ref type and render prop)
121. `fst-3` **should set aria-labelledby on the fieldset with custom id** (FieldsetLegend.test.tsx: the native `legend` names the `fieldset` without an id)
122. `fst-5` **updates and clears the legend association** (FieldsetLegend.test.tsx: the native `legend` names the `fieldset`; there is no id association to keep)
123. `fst-6` **throws a descriptive error when rendered outside <Fieldset.Root>** (FieldsetLegend.test.tsx: `HlmFieldLegend` is a native `legend` and reads no context)
124. `fst-7` **does not set `aria-labelledby` during SSR when legend is absent** (react-only: FieldsetLegend.test.tsx, React SSR hydration)
125. `fst-8` **sets `aria-labelledby` after hydration without a custom legend id** (react-only: FieldsetLegend.test.tsx, React SSR hydration)
126. `fst-9` **labels the fieldset with the id of the render element** (react-only: FieldsetLegend.test.tsx, the `render` prop)
127. `fst-10` **does not reference a missing id when the render element removes it** (react-only: FieldsetLegend.test.tsx, the `render` prop)
128. `fst-11` **describeConformance in FieldsetRoot.test.tsx** (react-only: FieldsetRoot.test.tsx, ref type and render prop)
129. `fst-12` **sets the native disabled attribute** (FieldsetRoot.test.tsx: `HlmFieldSet` is the native `fieldset`; `disabled` is its own attribute)
130. `fst-13` **keeps nested fieldsets disabled when an ancestor fieldset is disabled** (FieldsetRoot.test.tsx: native `fieldset` behaviour)
131. `fst-14` **updates nested disabled precedence in both directions** (FieldsetRoot.test.tsx: native `fieldset` behaviour)
132. `frm-1` **describeConformance in Form.test.tsx** (react-only: Form.test.tsx, ref type and render prop)
133. `frm-37` **targets only the current Strict Mode registration after name, id, and control replacement** (react-only: Form.test.tsx, React Strict Mode)
134. `ngfld-26` **should not apply disabled attribute on div even if disabled is true** (form-control.test.ts: `BrnFieldControl` has no `disabled` input; the native attribute and Angular forms do this)
135. `ngfld-27` **should not apply disabled attribute on custom element even if disabled is true** (form-control.test.ts: `BrnFieldControl` has no `disabled` input)
136. `ngfld-28` **`should apply disabled attribute on <${element}> when disabled is true`** (form-control.test.ts: `BrnFieldControl` has no `disabled` input; the native attribute and Angular forms do this)
137. `ngfld-29` **`should not apply disabled attribute on <${element}> when disabled is false`** (form-control.test.ts: `BrnFieldControl` has no `disabled` input)
138. `ngfld-30` **`should not apply disabled attribute on <${element}> by default`** (form-control.test.ts: `BrnFieldControl` has no `disabled` input)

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
13. `old-fld-26` **should allow selecting an option** (browser)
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

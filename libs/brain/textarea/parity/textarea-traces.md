# Textarea traces

Sources, each test listed once:

- Base UI has no textarea primitive. A Base UI textarea is a `Field.Control` that renders a `textarea`; those tests are in the field inventory (`libs/brain/field/parity/field-traces.md`) and are not repeated here.
- ng-primitives `packages/ng-primitives/textarea`, commit 9c4c57d. Ids `ngta-<n>`.
- Our own Angular traces. Ids `ng-ta-<n>`.
- 1.x tests of the textarea, commit 9004e488. Ids `old-ta-<n>`, in the last part.

The textarea (`libs/brain/textarea`) is one directive, `BrnTextarea`, on a native `textarea`. It works like `BrnInput` (see `libs/brain/input/parity/input-traces.md`), with code of its own. It uses `BrnFieldControl` as a host directive, so it reads the Angular form control and the error state matcher, and it registers with the field through `provideBrnLabelable`. It sets:

- `id`, generated as `brn-textarea-<n>` unless given. A field label uses it for `for`.
- `data-invalid`, `data-touched` and `data-dirty` from the form control.
- `aria-invalid` and `data-matches-spartan-invalid` from the error state matcher. `forceInvalid` forces both. A consumer `aria-invalid` overrides the matcher.

The helm `HlmTextarea` forwards `id`, `forceInvalid` and `aria-invalid`, adds `BrnFieldControlDescribedBy` and its styles. Its `field-sizing-content` class grows the textarea with its content: that is the auto-resize, in CSS only. There is no resize code.

How it differs from upstream:

- There is no `disabled` input. The native `disabled` attribute, set directly or by Angular forms, disables the textarea. There is no `data-disabled`.
- There is no `data-hover`, `data-press` or `data-focus`.

The field's own behaviour (the field root's state, the label `for`, when the error shows) does not depend on which control the field holds. It is scored in the field inventory.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: native behaviour that `BrnTextarea` does not touch. These are in the last section.

Layers: every test here is a **browser** test.

Spec files: `form` is `libs/helm/textarea/src/lib/__tests__/hlm-textarea-form.spec.ts`. The brain textarea has no spec, and there is no e2e test of its own. The field e2e test "should render field with textarea" checks that a field label names a textarea; it lives in the field folder, which this inventory does not read.

# ng-primitives textarea tests

## textarea-component.test.ts

1. `ngta-1` **generates an id on the underlying textarea** (browser; gap)
   Missing test: a `brnTextarea` gets `brn-textarea-<n>`.
2. `ngta-2` **adds data-hover on mouse enter and removes it on mouse leave** (browser; missing feature)
   No `data-hover`.
3. `ngta-3` **adds data-press on pointer down and removes it on pointer up** (browser; missing feature)
   No `data-press`.
4. `ngta-4` **sets the disabled and data-disabled attributes when disabled** (browser; missing feature)
   No `disabled` input and no `data-disabled`.
5. `ngta-5` **does not add data-hover when disabled** (browser; missing feature)
   No `data-hover`.

## textarea-composition.test.ts

1. `ngta-7` **should disable and re-enable the textarea through setDisabled while the input stays false** (browser; missing feature)
   `BrnTextarea` has no disabled state to set.

## textarea-primitive.test.ts

### id

1. `ngta-8` **should set a generated id when none is provided** (browser; gap)
   Missing test.
2. `ngta-9` **should apply the provided id** (browser; gap)
   Missing test: `<textarea hlmTextarea id="message">` keeps the id. The form spec sets an id but does not check it.

### interactions

1. `ngta-14` **should set data-hover on mouseenter and remove on mouseleave** (browser; missing feature)
   No `data-hover`.
2. `ngta-15` **should set data-press on pointerdown and remove on pointerup** (browser; missing feature)
   No `data-press`.
3. `ngta-16` **should set data-focus on focus and remove on blur** (browser; missing feature)
   No `data-focus`.
4. `ngta-17` **should not set data-hover when disabled** (browser; missing feature)
   No `data-hover`.
5. `ngta-18` **should not set data-press when disabled** (browser; missing feature)
   No `data-press`.

### form control status

1. `ngta-20` **should add data attributes for form control status when ngModel is used** (browser; gap)
   Missing test: with `ngModel`, `data-dirty`, `data-touched` and `data-invalid` follow the control.

### form field integration

1. `ngta-21` **should connect the label and description with the textarea** (browser; gap)
   The description part is `ng-ta-8`, which is covered. Missing test: the field label `for` is the textarea id.

## textarea-signal-forms.test.ts

1. `ngta-22` **should mirror the field status** (browser; gap)
   `BrnFieldControl` reads signal forms. Missing test with signal forms.
2. `ngta-23` **should propagate the status to the surrounding form field** (browser; gap)
   Missing test with signal forms.
3. `ngta-24` **should label the textarea from the form field** (browser; gap)
   Missing test with signal forms.
4. `ngta-26` **should only advertise aria-invalid once touched** (browser; gap)
   Missing test with signal forms.
5. `ngta-27` **should disable the textarea when the field is disabled** (browser; gap)
   Missing test with signal forms: the signal form disables the native textarea.

# Our own Angular traces

## Error state matcher

1. `ng-ta-1` **has no aria-invalid while an invalid control is untouched (default matcher)** (browser; gap)
   Missing test. The input proves it for `BrnInput` (`ng-inp-1`); `BrnTextarea` has its own copy of the code.
2. `ng-ta-2` **sets aria-invalid once an invalid control is touched (default matcher)** (browser; gap)
   Missing test.
3. `ng-ta-3` **follows a custom error state matcher, such as ShowOnDirtyErrorStateMatcher** (browser; gap)
   Missing test.
4. `ng-ta-4` **sets aria-invalid and data-matches-spartan-invalid when forceInvalid is set** (browser; gap)
   Missing test.
5. `ng-ta-5` **lets the consumer set aria-invalid, for example for a server error** (browser; gap)
   Missing test.

## Form control state

1. `ng-ta-6` **sets data-invalid, data-touched and data-dirty from the form control** (browser; gap)
   Missing test.
2. `ng-ta-7` **removes data-invalid when the control becomes valid** (browser; gap)
   Missing test.

## Description

1. `ng-ta-8` **puts the description and error ids in aria-describedby** (browser; covered)
   form: "attaches description and error ids to the textarea".
2. `ng-ta-9` **keeps the consumer's aria-describedby ids** (browser; gap)
   Missing test.

## Auto-resize

1. `ng-ta-10` **grows with its content** (browser; gap)
   The helm class `field-sizing-content` does it where the browser supports `field-sizing`. Missing test: typing more lines makes the textarea taller.

## Not applicable

1. `ngta-6` **allows typing text** (textarea-component.test.ts: native `textarea` behaviour; `BrnTextarea` does not touch it)
2. `ngta-10` **should not be disabled by default** (textarea-primitive.test.ts: `BrnTextarea` has no `disabled` input; the native attribute does this)
3. `ngta-11` **should reflect the disabled state when it changes** (textarea-primitive.test.ts: `BrnTextarea` has no `disabled` input; the native attribute does this)
4. `ngta-12` **should add the disabled attribute when the form control is disabled via ReactiveForms** (textarea-primitive.test.ts: Angular's value accessor sets the native `disabled`; `BrnTextarea` does not touch it)
5. `ngta-13` **should not allow text entry when disabled** (textarea-primitive.test.ts: native `textarea` behaviour; `BrnTextarea` does not touch it)
6. `ngta-19` **should allow typing text into the textarea** (textarea-primitive.test.ts: native `textarea` behaviour; `BrnTextarea` does not touch it)
7. `ngta-25` **should update the model as the user types** (textarea-signal-forms.test.ts: the signal forms directive of Angular writes the model; `BrnTextarea` does not touch the value)

## 1.x

Every 1.x test of the textarea, once, under its spec file, with its title word for word. The textarea is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration. The field e2e tests that use a textarea (`old-fld-13`, `old-fld-27`) are listed once, in the field inventory.

<!-- prettier-ignore -->
### libs/helm/textarea/src/lib/__tests__/hlm-textarea-form.spec.ts

1. `old-ta-1` **attaches description and error ids to the textarea** (browser)

# Input traces

Sources, each test listed once:

- Base UI `packages/react/src/input`, commit 37df60d (v1.10.0), with the shared suite `packages/react/test/fieldControlConformanceTests.tsx` that `Input.test.tsx` runs. Ids `inp-<n>`.
- ng-primitives `packages/ng-primitives/input`, commit 9c4c57d. Ids `nginp-<n>`.
- Our own Angular traces. Ids `ng-inp-<n>`.
- 1.x tests of the input, commit 1018df53. Ids `old-inp-<n>`, in the last part.

The input (`libs/brain/input`) is one directive, `BrnInput`, on a native `input`. It uses `BrnFieldControl` (from `libs/brain/field`) as a host directive, so it reads the Angular form control and the error state matcher. The helm `HlmInput` adds styles and `BrnFieldControlDescribedBy`. `BrnInput` sets:

- `id`, generated as `brn-input-<n>` unless given. A field label uses it for `for`.
- `data-invalid`, `data-touched` and `data-dirty` from the form control. `data-invalid` is the raw validity.
- `aria-invalid` and `data-matches-spartan-invalid` from the error state matcher. The default matcher shows the error once the control is touched; `ShowOnDirtyErrorStateMatcher` once it is dirty; a custom matcher can follow the submitted form. `forceInvalid` forces both. A consumer `aria-invalid` overrides the matcher.

How it differs from upstream:

- There is no `disabled` input. The native `disabled` attribute, set directly or by Angular forms, disables the input. There is no `data-disabled`.
- There is no `data-hover`, `data-press`, `data-focus`, `data-focused`, `data-filled` or `data-valid`. The helm input styles hover and focus with CSS.
- There is no `onValueChange`. The native `input` event and Angular forms carry the value.

The input works inside the field (`libs/brain/field`). Label traces are in the field inventory; this inventory points there with `shared field:<id>`.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.
- **shared**: the trace lives in the field inventory.
- **not applicable**: the test is about React, or about native behaviour that `BrnInput` does not touch. These are in the last section.

Layers: every test here is a **browser** test.

Spec files: `helm` is `libs/helm/input/src/lib/hlm-input.spec.ts`, `a11y` is `libs/helm/input/src/lib/hlm-input-a11y.spec.ts`, `form` is `libs/helm/input/src/lib/__tests__/hlm-input-form.spec.ts`. The brain input has no spec, and there is no e2e test.

# Base UI input tests

## Input.test.tsx

### fieldControlConformanceTests: Field integration

1. `inp-2` **is labeled by Field.Label** (browser; shared field:fld-68)
2. `inp-3` **reflects the focused, filled, dirty and touched state** (browser; missing feature)
   No `data-focused` and no `data-filled`. `data-dirty` and `data-touched` exist; `ng-inp-10` proves them.
3. `inp-4` **is focused when it mounts with autoFocus** (browser; missing feature)
   The native `autofocus` works, but there is no `data-focused` to check.
4. `inp-5` **reflects the validity** (browser; covered)
   helm: "should clear error state when field becomes valid".
5. `inp-7` **is disabled by Field.Root** (browser; missing feature)
   The field has no `disabled`.

# ng-primitives input tests

## input-component.test.ts

1. `nginp-1` **generates an id on the underlying input** (browser; shared field:ngfld-45)
2. `nginp-2` **adds data-hover on mouse enter and removes it on mouse leave** (browser; missing feature)
   No `data-hover`.
3. `nginp-3` **adds data-press on pointer down and removes it on pointer up** (browser; missing feature)
   No `data-press`.
4. `nginp-4` **sets the disabled and data-disabled attributes when disabled** (browser; missing feature)
   No `disabled` input and no `data-disabled`.
5. `nginp-5` **does not add data-hover when disabled** (browser; missing feature)
   No `data-hover`.

## input-composition.test.ts

1. `nginp-7` **should apply a forwarded id and disabled state and use the id as the label target** (browser; gap)
   `HlmInput` forwards `id` to `BrnInput` as a host directive. Missing test: a forwarded id becomes the label `for`. There is no `disabled` to forward.

## input-primitive.test.ts

### id

1. `nginp-8` **should set a generated id when none is provided** (browser; shared field:ngfld-45)
2. `nginp-9` **should allow the user to set a custom id** (browser; shared field:ngfld-46)

### disabled

1. `nginp-12` **should set the data-disabled attribute when disabled** (browser; missing feature)
   No `data-disabled`.

### interactions

1. `nginp-16` **should add the data-hover attribute on hover** (browser; missing feature)
   No `data-hover`.
2. `nginp-17` **should add the data-press attribute on press** (browser; missing feature)
   No `data-press`.
3. `nginp-18` **should add the data-focus attribute on focus** (browser; missing feature)
   No `data-focus`.
4. `nginp-19` **should not add the data-hover attribute when disabled** (browser; missing feature)
   No `data-hover`.
5. `nginp-20` **should not add the data-press attribute when disabled** (browser; missing feature)
   No `data-press`.

### form control status

1. `nginp-23` **should add data attributes for form control status when ngModel is used** (browser; gap)
   Missing test: with `ngModel`, `data-dirty`, `data-touched` and `data-invalid` follow the control. The spartan tests use reactive forms.

### form field integration

1. `nginp-24` **should connect the label with the input** (browser; shared field:ngfld-100)
2. `nginp-25` **should describe the input with a description** (browser; covered)
   form: "includes description/error ids on the input".

## input-signal-forms.test.ts

1. `nginp-26` **should mirror the field status** (browser; gap)
   `BrnFieldControl` reads signal forms. Missing test with signal forms.
2. `nginp-27` **should propagate the status to the surrounding form field** (browser; gap)
   Missing test with signal forms.
3. `nginp-28` **should label the input from the form field** (browser; gap)
   Missing test with signal forms.
4. `nginp-29` **should only advertise aria-invalid once touched** (browser; gap)
   Missing test with signal forms.
5. `nginp-30` **should disable the input when the field is disabled** (browser; gap)
   Missing test with signal forms: the signal form disables the native input.

# Our own Angular traces

## Error state matcher

1. `ng-inp-1` **has no aria-invalid while an invalid control is untouched (default matcher)** (browser; covered)
   a11y: "is not announced for an invalid but untouched field (default matcher)".
2. `ng-inp-2` **sets aria-invalid once an invalid control is touched (default matcher)** (browser; covered)
   a11y: "is announced once the field is touched (default matcher)".
3. `ng-inp-3` **follows a custom error state matcher, such as ShowOnDirtyErrorStateMatcher** (browser; covered)
   a11y: "follows a custom ErrorStateMatcher instead of the raw validity".
4. `ng-inp-4` **sets aria-invalid once a template-driven form is submitted** (browser; covered)
   a11y: "is announced once the template-driven form is submitted".
5. `ng-inp-5` **follows the submitted state of a reactive form through submit and reset** (browser; covered)
   a11y: "follows the submitted state of a reactive form through submit and reset".
6. `ng-inp-6` **clears aria-invalid on reset for a standalone ngModel inside a submitted form** (browser; covered)
   a11y: "is cleared on reset for a standalone ngModel inside a submitted form".
7. `ng-inp-7` **sets aria-invalid when forceInvalid is set** (browser; covered)
   a11y: "is set when the field is forced invalid".
8. `ng-inp-8` **lets the consumer set aria-invalid, for example for a server error** (browser; covered)
   a11y: "can be set by the consumer, e.g. for server-side errors".
9. `ng-inp-9` **keeps the consumer's aria-describedby ids** (browser; covered)
   a11y: "keeps the consumer provided ids".

## Form control state

1. `ng-inp-10` **sets data-invalid, data-touched and data-dirty from the form control** (browser; covered)
   helm: "should not show error state initially for untouched invalid field"; helm: "should show error state when field is invalid and touched".
2. `ng-inp-11` **removes data-invalid when the control becomes valid** (browser; covered)
   helm: "should clear error state when field becomes valid"; helm: "should work with valid fields".
3. `ng-inp-12` **sets data-matches-spartan-invalid from the error state matcher** (browser; covered)
   a11y: "is announced once the template-driven form is submitted".

## Not applicable

1. `inp-1` **describeConformance in Input.test.tsx** (react-only: Input.test.tsx, ref type and render prop)
2. `inp-6` **calls onValueChange with the new value** (Input.test.tsx: there is no `onValueChange`; the native `input` event and Angular forms carry the value)
3. `nginp-6` **allows typing text** (input-component.test.ts: native `input` behaviour; `BrnInput` does not touch it)
4. `nginp-10` **should not be disabled by default** (input-primitive.test.ts: `BrnInput` has no `disabled` input; the native attribute does this)
5. `nginp-11` **should set the disabled attribute when disabled is true** (input-primitive.test.ts: `BrnInput` has no `disabled` input; the native attribute does this)
6. `nginp-13` **should reflect the disabled state when it changes** (input-primitive.test.ts: `BrnInput` has no `disabled` input; the native attribute does this)
7. `nginp-14` **should add the disabled attribute when the form control is disabled via ReactiveForms** (input-primitive.test.ts: Angular's value accessor sets the native `disabled`; `BrnInput` does not touch it)
8. `nginp-15` **should not allow text entry when disabled** (input-primitive.test.ts: native `input` behaviour; `BrnInput` does not touch it)
9. `nginp-21` **should allow typing text into the input** (input-primitive.test.ts: native `input` behaviour; `BrnInput` does not touch it)
10. `nginp-22` **should support typing with the spacebar key** (input-primitive.test.ts: native `input` behaviour; `BrnInput` does not touch it)

## 1.x

Every 1.x test of the input, once, under its spec file, with its title word for word. The input is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

<!-- prettier-ignore -->
### libs/helm/input/src/lib/__tests__/hlm-input-form.spec.ts

1. `old-inp-1` **includes description/error ids on the input** (browser)

### libs/helm/input/src/lib/hlm-input-a11y.spec.ts

1. `old-inp-2` **is not announced for an invalid but untouched field (default matcher)** (browser)
2. `old-inp-3` **is announced once the field is touched (default matcher)** (browser)
3. `old-inp-4` **follows a custom ErrorStateMatcher instead of the raw validity** (browser)
4. `old-inp-5` **is announced once the template-driven form is submitted** (browser)
5. `old-inp-6` **follows the submitted state of a reactive form through submit and reset** (browser)
6. `old-inp-7` **is cleared on reset for a standalone ngModel inside a submitted form** (browser)
7. `old-inp-8` **is set when the field is forced invalid** (browser)
8. `old-inp-9` **can be set by the consumer, e.g. for server-side errors** (browser)
9. `old-inp-10` **keeps the consumer provided ids** (browser)

### libs/helm/input/src/lib/hlm-input.spec.ts

1. `old-inp-11` **should not show error state initially for untouched invalid field** (browser)
2. `old-inp-12` **should show error state when field is invalid and touched** (browser)
3. `old-inp-13` **should show error state when field is invalid and dirty** (browser)
   In `HlmInputDirective › Error state and styling`, line 68.
4. `old-inp-14` **should clear error state when field becomes valid** (browser)
5. `old-inp-15` **should show error state when field is invalid and dirty** (browser)
   In `HlmInputDirective › Error state and styling`, line 106.
6. `old-inp-16` **should maintain error state when switching between touched and dirty states** (browser)
7. `old-inp-17` **should merge user classes** (browser)
8. `old-inp-18` **should work with valid fields** (browser)
9. `old-inp-19` **should update error state on ngDoCheck** (browser)

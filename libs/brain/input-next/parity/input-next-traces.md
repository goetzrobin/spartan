# Input (next) traces

The inventory of `input-next`, the rewrite of the input on the explicit-state architecture
(`libs/brain/input-next`, `libs/helm/input-next`). The input is the field control of `field-next`
(`BrnFieldControl`) under its own name, as Base UI's Input is `Field.Control`. Sources, each test listed once:

- Base UI `packages/react/src/input`, commit 37df60d (v1.10.0). Ids `inp-<n>`.
- ng-primitives `packages/ng-primitives/input`, commit 9c4c57d. Ids `nginp-<n>`.
- Our own Angular traces. Ids `ng-inp-<n>`.
- 1.x tests of the input, commit 1018df53. Ids `old-inp-<n>`, in the last part.

This file is named `input-next-traces.md` because `libs/brain/input/parity/input-traces.md` already holds the
inventory of the 1.x input and an inventory is found by its file name.

Each note holds the layer and one status:

- **covered**: a test of the rewrite proves it and carries the id as a tag. The spec follows.
- no status: open until a test of the rewrite carries the id as a tag.
- **react-only**: the test is about React. Out of the total.
- **not applicable**: a recorded deliberate difference. The reason follows. Out of the total.

Spec files: `base-ui` is `libs/brain/input-next/src/lib/brn-input.base-ui.spec.ts`, `ngp component` is
`brn-input.ngp-input-component.spec.ts`, `ngp composition` is `brn-input.ngp-input-composition.spec.ts`,
`ngp primitive` is `brn-input.ngp-input-primitive.spec.ts`, `ngp signal forms` is
`brn-input.ngp-input-signal-forms.spec.ts`, `forms` is `brn-input-forms.spec.ts` (all in the same folder), and for
the 1.x traces `helm` is `libs/helm/input-next/src/lib/hlm-input.spec.ts`, `a11y` is `hlm-input-a11y.spec.ts` and
`form` is `__tests__/hlm-input-form.spec.ts`.

Where ng-primitives and Base UI disagree, Base UI wins and the note says what the ported test asserts instead.
With Angular forms `data-touched`, `data-dirty` and `data-disabled` mirror the form control; `data-invalid`,
`data-valid` and `aria-invalid` are the shown state. A bare `brnInput` shows it once the control is touched or its
form was submitted. Inside a `brnField` the default `validationMode` is `onSubmit`; `onBlur` shows once touched,
`onChange` once dirty.

# Base UI input tests

## Input.test.tsx

### fieldControlConformanceTests: Field integration

1. `inp-2` **is labeled by Field.Label** (browser; covered)
   base-ui.
2. `inp-3` **reflects the focused, filled, dirty and touched state** (browser; covered)
   base-ui.
3. `inp-4` **is focused when it mounts with autoFocus** (browser; covered)
   base-ui. Focused by a test directive in `ngOnInit`, as React's `autoFocus` focuses on mount.
4. `inp-5` **reflects the validity** (browser; covered)
   base-ui.
5. `inp-7` **is disabled by Field.Root** (browser; covered)
   base-ui.

# ng-primitives input tests

## input-component.test.ts

1. `nginp-1` **generates an id on the underlying input** (browser; covered)
   ngp component. The generated id has the prefix `brn-field-control`, not `ngp-input`. The fixture composes `BrnInput` as a plain host directive: the inputs `BrnInput` exposes from `BrnFieldControl` stay bindable on the host, and cannot be listed again.
2. `nginp-4` **sets the disabled and data-disabled attributes when disabled** (browser; covered)
   ngp component.

## input-composition.test.ts

1. `nginp-7` **should apply a forwarded id and disabled state and use the id as the label target** (browser; covered)
   ngp composition. `hostDirectives: [BrnInput]` forwards `id` and `disabled` without listing them.

## input-primitive.test.ts

### id

1. `nginp-8` **should set a generated id when none is provided** (browser; covered)
   ngp primitive. The prefix is `brn-field-control`.
2. `nginp-9` **should allow the user to set a custom id** (browser; covered)
   ngp primitive.

### disabled

1. `nginp-12` **should set the data-disabled attribute when disabled** (browser; covered)
   ngp primitive.

### interactions

1. `nginp-18` **should add the data-focus attribute on focus** (browser; covered)
   ngp primitive. The attribute is Base UI's `data-focused`, not `data-focus`.

### form control status

1. `nginp-23` **should add data attributes for form control status when ngModel is used** (browser; covered)
   ngp primitive. ng-primitives shows `data-valid` and `data-pristine` at once. Ours has no `data-pristine`, and `data-valid` is the shown state: absent until the bare control is touched, present after the blur, with `data-dirty` and `data-touched`.

### form field integration

1. `nginp-24` **should connect the label with the input** (browser; covered)
   ngp primitive.
2. `nginp-25` **should describe the input with a description** (browser; covered)
   ngp primitive.

## input-signal-forms.test.ts

1. `nginp-26` **should mirror the field status** (browser; covered)
   ngp signal forms. ng-primitives shows `data-invalid` and `data-pristine` at once. Ours has no `data-pristine` and shows `data-invalid` once touched (the field sets `validationMode="onBlur"`), then `data-valid` when the model becomes valid.
2. `nginp-27` **should propagate the status to the surrounding form field** (browser; covered)
   ngp signal forms. The field gets `data-invalid` once the control is touched (`validationMode="onBlur"`), not at once.
3. `nginp-28` **should label the input from the form field** (browser; covered)
   ngp signal forms.
4. `nginp-29` **should only advertise aria-invalid once touched** (browser; covered)
   ngp signal forms. The field sets `validationMode="onBlur"`.
5. `nginp-30` **should disable the input when the field is disabled** (browser; covered)
   ngp signal forms.

# Our own Angular traces

## Error state matcher

1. `ng-inp-1` **has no aria-invalid while an invalid control is untouched (default matcher)** (browser; covered)
   forms. A bare input; `data-invalid` is also absent, because it is the shown state and no longer the raw validity.
2. `ng-inp-2` **sets aria-invalid once an invalid control is touched (default matcher)** (browser; covered)
   forms. A bare input shows once touched; inside a field with `validationMode="onBlur"`.
3. `ng-inp-3` **follows a custom error state matcher, such as ShowOnDirtyErrorStateMatcher** (browser; covered)
   forms. `ShowOnDirtyErrorStateMatcher` is `validationMode="onChange"`, on the field or from `provideBrnFieldConfig`; a submitted form shows it too. A custom `ErrorStateMatcher` provider is asked instead of the timing.
4. `ng-inp-4` **sets aria-invalid once a template-driven form is submitted** (browser; covered)
   forms.
5. `ng-inp-5` **follows the submitted state of a reactive form through submit and reset** (browser; covered)
   forms. A submit-only matcher is `validationMode="onSubmit"`, which is also the default inside a field; a bare input follows submit and reset too.
6. `ng-inp-6` **clears aria-invalid on reset for a standalone ngModel inside a submitted form** (browser; covered)
   forms.
7. `ng-inp-7` **sets aria-invalid when forceInvalid is set** (browser; covered)
   forms.
8. `ng-inp-8` **lets the consumer set aria-invalid, for example for a server error** (browser; covered)
   forms.
9. `ng-inp-9` **keeps the consumer's aria-describedby ids** (browser; covered)
   forms. The consumer's ids come first, the ids of the field parts follow.

## Form control state

1. `ng-inp-10` **sets data-invalid, data-touched and data-dirty from the form control** (browser; covered)
   forms. `data-touched` and `data-dirty` mirror the control; `data-invalid` is the shown state (1.x: the raw validity).
2. `ng-inp-11` **removes data-invalid when the control becomes valid** (browser; covered)
   forms. `data-valid` takes its place.
3. `ng-inp-12` **sets data-matches-spartan-invalid from the error state matcher** (browser; covered)
   forms.

# Tests the 1.x input left out

## Input.test.tsx

1. `inp-6` **calls onValueChange with the new value** (browser; covered)
   base-ui. `valueChange` is the output.

## input-component.test.ts

1. `nginp-6` **allows typing text** (browser; covered)
   ngp component.

## input-primitive.test.ts

1. `nginp-10` **should not be disabled by default** (browser; covered)
   ngp primitive.
2. `nginp-11` **should set the disabled attribute when disabled is true** (browser; covered)
   ngp primitive.
3. `nginp-13` **should reflect the disabled state when it changes** (browser; covered)
   ngp primitive.
4. `nginp-14` **should add the disabled attribute when the form control is disabled via ReactiveForms** (browser; covered)
   ngp primitive.
5. `nginp-15` **should not allow text entry when disabled** (browser; covered)
   ngp primitive.
6. `nginp-21` **should allow typing text into the input** (browser; covered)
   ngp primitive.
7. `nginp-22` **should support typing with the spacebar key** (browser; covered)
   ngp primitive.

## Not applicable

1. `inp-1` **describeConformance in Input.test.tsx** (react-only: Input.test.tsx, ref type and render prop)
2. `nginp-2` **adds data-hover on mouse enter and removes it on mouse leave** (not applicable: input-component.test.ts: `data-hover` comes from the ng-primitives interactions; Base UI's input has no hover attribute and neither has ours. Hover is styled with CSS `:hover`)
3. `nginp-3` **adds data-press on pointer down and removes it on pointer up** (not applicable: input-component.test.ts: `data-press` comes from the ng-primitives interactions; Base UI's input has no press attribute and neither has ours. Press is styled with CSS `:active`)
4. `nginp-5` **does not add data-hover when disabled** (not applicable: input-component.test.ts: there is no `data-hover`, see `nginp-2`)
5. `nginp-16` **should add the data-hover attribute on hover** (not applicable: input-primitive.test.ts: there is no `data-hover`, see `nginp-2`)
6. `nginp-17` **should add the data-press attribute on press** (not applicable: input-primitive.test.ts: there is no `data-press`, see `nginp-3`)
7. `nginp-19` **should not add the data-hover attribute when disabled** (not applicable: input-primitive.test.ts: there is no `data-hover`, see `nginp-2`)
8. `nginp-20` **should not add the data-press attribute when disabled** (not applicable: input-primitive.test.ts: there is no `data-press`, see `nginp-3`)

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
4. `old-inp-14` **should clear error state when field becomes valid** (browser)
5. `old-inp-15` **should show error state when field is invalid and dirty** (browser)
6. `old-inp-16` **should maintain error state when switching between touched and dirty states** (browser)
7. `old-inp-17` **should merge user classes** (browser)
8. `old-inp-18` **should work with valid fields** (browser)
9. `old-inp-19` **should update error state on ngDoCheck** (browser)

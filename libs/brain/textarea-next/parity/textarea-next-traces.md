# Textarea (next) traces

The inventory of `textarea-next`, the rewrite of the textarea on the explicit-state architecture
(`libs/brain/textarea-next`, `libs/helm/textarea-next`). The textarea is the field control of `field-next`
(`BrnFieldControl`) under its own name. Sources, each test listed once:

- Base UI has no textarea primitive. A Base UI textarea is a `Field.Control` that renders a `textarea`; those tests are in the field inventory (`libs/brain/field-next/parity/field-next-traces.md`) and are not repeated here.
- ng-primitives `packages/ng-primitives/textarea`, commit 9c4c57d. Ids `ngta-<n>`.
- Our own Angular traces. Ids `ng-ta-<n>`.
- 1.x tests of the textarea, commit 9004e488. Ids `old-ta-<n>`, in the last part.

This file is named `textarea-next-traces.md` because `libs/brain/textarea/parity/textarea-traces.md` already holds
the inventory of the 1.x textarea and an inventory is found by its file name.

Each note holds the layer and one status:

- **covered**: a test of the rewrite proves it and carries the id as a tag. The spec follows.
- no status: open until a test of the rewrite carries the id as a tag.
- **missing feature**: upstream has an API or behaviour we do not have. Open.

Spec files: `ngp component` is `libs/brain/textarea-next/src/lib/brn-textarea.ngp-textarea-component.spec.ts`,
`ngp composition` is `brn-textarea.ngp-textarea-composition.spec.ts`, `ngp primitive` is
`brn-textarea.ngp-textarea-primitive.spec.ts`, `ngp signal forms` is
`brn-textarea.ngp-textarea-signal-forms.spec.ts`, `forms` is `brn-textarea-forms.spec.ts` (all in the same folder),
`helm form` is `libs/helm/textarea-next/src/lib/__tests__/hlm-textarea-form.spec.ts` and `e2e` is
`apps/ui-e2e/src/textarea-next/textarea-next.spec.ts`.

Where ng-primitives and Base UI disagree, Base UI wins and the note says what the ported test asserts instead.
With Angular forms `data-touched`, `data-dirty` and `data-disabled` mirror the form control; `data-invalid`,
`data-valid` and `aria-invalid` are the shown state. A bare `brnTextarea` shows it once the control is touched or
its form was submitted. Inside a `brnField` the default `validationMode` is `onSubmit`; `onBlur` shows once touched,
`onChange` once dirty.

# ng-primitives textarea tests

## textarea-component.test.ts

1. `ngta-1` **generates an id on the underlying textarea** (browser; covered)
   ngp component. The generated id has the prefix `brn-field-control`, not `ngp-textarea`. The fixture composes `BrnTextarea` as a plain host directive: the inputs `BrnTextarea` exposes from `BrnFieldControl` stay bindable on the host.
2. `ngta-4` **sets the disabled and data-disabled attributes when disabled** (browser; covered)
   ngp component.
3. `ngta-6` **allows typing text** (browser; covered)
   ngp component.

## textarea-composition.test.ts

1. `ngta-7` **should disable and re-enable the textarea through setDisabled while the input stays false** (browser; covered)
   ngp composition. ng-primitives calls `setDisabled()` on the directive. Ours has no such method: code disables the textarea through its form control (`disable()` and `enable()`), as in `ngtgg-43` and `ngrg-60`. The test checks that the `disabled` input stays false.

## textarea-primitive.test.ts

### id

1. `ngta-8` **should set a generated id when none is provided** (browser; covered)
   ngp primitive. The prefix is `brn-field-control`.
2. `ngta-9` **should apply the provided id** (browser; covered)
   ngp primitive.

### disabled

1. `ngta-10` **should not be disabled by default** (browser; covered)
   ngp primitive.
2. `ngta-11` **should reflect the disabled state when it changes** (browser; covered)
   ngp primitive.
3. `ngta-12` **should add the disabled attribute when the form control is disabled via ReactiveForms** (browser; covered)
   ngp primitive.
4. `ngta-13` **should not allow text entry when disabled** (browser; covered)
   ngp primitive.

### interactions

1. `ngta-16` **should set data-focus on focus and remove on blur** (browser; covered)
   ngp primitive. The attribute is Base UI's `data-focused`, not `data-focus`.

### typing

1. `ngta-19` **should allow typing text into the textarea** (browser; covered)
   ngp primitive.

### form control status

1. `ngta-20` **should add data attributes for form control status when ngModel is used** (browser; covered)
   ngp primitive. ng-primitives shows `data-valid` and `data-pristine` at once. Ours has no `data-pristine`, and `data-valid` is the shown state: absent until the bare control is touched, present after the blur, with `data-dirty` and `data-touched`.

### form field integration

1. `ngta-21` **should connect the label and description with the textarea** (browser; covered)
   ngp primitive. The field label also names the textarea with `for`.

## textarea-signal-forms.test.ts

1. `ngta-22` **should mirror the field status** (browser; covered)
   ngp signal forms. ng-primitives shows `data-invalid` and `data-pristine` at once. Ours has no `data-pristine` and shows `data-invalid` once touched (the field sets `validationMode="onBlur"`), then `data-valid` when the model becomes valid.
2. `ngta-23` **should propagate the status to the surrounding form field** (browser; covered)
   ngp signal forms. The field gets `data-invalid` once the control is touched (`validationMode="onBlur"`), not at once.
3. `ngta-24` **should label the textarea from the form field** (browser; covered)
   ngp signal forms.
4. `ngta-25` **should update the model as the user types** (browser; covered)
   ngp signal forms.
5. `ngta-26` **should only advertise aria-invalid once touched** (browser; covered)
   ngp signal forms. The field sets `validationMode="onBlur"`.
6. `ngta-27` **should disable the textarea when the field is disabled** (browser; covered)
   ngp signal forms.

# Our own Angular traces

## Error state matcher

1. `ng-ta-1` **has no aria-invalid while an invalid control is untouched (default matcher)** (browser; covered)
   forms. A bare textarea; `data-invalid` is also absent, because it is the shown state and no longer the raw validity.
2. `ng-ta-2` **sets aria-invalid once an invalid control is touched (default matcher)** (browser; covered)
   forms. A bare textarea shows once touched; inside a field with `validationMode="onBlur"`.
3. `ng-ta-3` **follows a custom error state matcher, such as ShowOnDirtyErrorStateMatcher** (browser; covered)
   forms. `ShowOnDirtyErrorStateMatcher` is `validationMode="onChange"`, on the field or from `provideBrnFieldConfig`. A custom `ErrorStateMatcher` provider is asked instead of the timing.
4. `ng-ta-4` **sets aria-invalid and data-matches-spartan-invalid when forceInvalid is set** (browser; covered)
   forms.
5. `ng-ta-5` **lets the consumer set aria-invalid, for example for a server error** (browser; covered)
   forms.

## Form control state

1. `ng-ta-6` **sets data-invalid, data-touched and data-dirty from the form control** (browser; covered)
   forms. `data-touched` and `data-dirty` mirror the control; `data-invalid` is the shown state (1.x: the raw validity).
2. `ng-ta-7` **removes data-invalid when the control becomes valid** (browser; covered)
   forms. `data-valid` takes its place.

## Description

1. `ng-ta-8` **puts the description and error ids in aria-describedby** (browser; covered)
   helm form: "attaches description and error ids to the textarea".
2. `ng-ta-9` **keeps the consumer's aria-describedby ids** (browser; covered)
   forms. The consumer's ids come first, the ids of the field parts follow.

## Auto-resize

1. `ng-ta-10` **grows with its content** (browser; covered)
   e2e. The helm class `field-sizing-content` does it, in CSS only, where the browser supports `field-sizing`.

## Not applicable

1. `ngta-2` **adds data-hover on mouse enter and removes it on mouse leave** (not applicable: textarea-component.test.ts: `data-hover` comes from the ng-primitives interactions; Base UI's `Field.Control` has no hover attribute and neither has ours. Hover is styled with CSS `:hover`)
2. `ngta-3` **adds data-press on pointer down and removes it on pointer up** (not applicable: textarea-component.test.ts: `data-press` comes from the ng-primitives interactions; Base UI's `Field.Control` has no press attribute and neither has ours. Press is styled with CSS `:active`)
3. `ngta-5` **does not add data-hover when disabled** (not applicable: textarea-component.test.ts: there is no `data-hover`, see `ngta-2`)
4. `ngta-14` **should set data-hover on mouseenter and remove on mouseleave** (not applicable: textarea-primitive.test.ts: there is no `data-hover`, see `ngta-2`)
5. `ngta-15` **should set data-press on pointerdown and remove on pointerup** (not applicable: textarea-primitive.test.ts: there is no `data-press`, see `ngta-3`)
6. `ngta-17` **should not set data-hover when disabled** (not applicable: textarea-primitive.test.ts: there is no `data-hover`, see `ngta-2`)
7. `ngta-18` **should not set data-press when disabled** (not applicable: textarea-primitive.test.ts: there is no `data-press`, see `ngta-3`)

## 1.x

Every 1.x test of the textarea, once, under its spec file, with its title word for word. A trace is done when a test of the rewrite carries its id. The field e2e tests that use a textarea (`old-fld-13`, `old-fld-27`) are listed once, in the field inventory.

<!-- prettier-ignore -->
### libs/helm/textarea/src/lib/__tests__/hlm-textarea-form.spec.ts

1. `old-ta-1` **attaches description and error ids to the textarea** (browser)

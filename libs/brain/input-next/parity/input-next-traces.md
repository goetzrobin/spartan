# Input (next) traces

The inventory of `input-next`, the rewrite of the input on the explicit-state architecture
(`libs/brain/input-next`, `libs/helm/input-next`). The input is the field control of `field-next`
(`BrnFieldControl`) under its own name, as Base UI's Input is `Field.Control`. Sources, each test listed once:

- Base UI `packages/react/src/input`, commit c89b313. Ids `inp-<n>`.
- ng-primitives `packages/ng-primitives/input`, commit 9c4c57d. Ids `nginp-<n>`.
- Our own Angular traces. Ids `ng-inp-<n>`.
- 1.x tests of the input, commit 1018df53. Ids `old-inp-<n>`, in the last part.

This file is named `input-next-traces.md` because `libs/brain/input/parity/input-traces.md` already holds the
inventory of the 1.x input and an inventory is found by its file name.

Each note holds the layer and one status:

- no status: open until a test of the rewrite carries the id as a tag.
- **react-only**: the test is about React. Out of the total.
- **not applicable**: a recorded deliberate difference. The reason follows. Out of the total.

# Base UI input tests

## Input.test.tsx

### fieldControlConformanceTests: Field integration

1. `inp-2` **is labeled by Field.Label** (browser)
2. `inp-3` **reflects the focused, filled, dirty and touched state** (browser)
3. `inp-4` **is focused when it mounts with autoFocus** (browser)
4. `inp-5` **reflects the validity** (browser)
5. `inp-7` **is disabled by Field.Root** (browser)

# ng-primitives input tests

## input-component.test.ts

1. `nginp-1` **generates an id on the underlying input** (browser)
2. `nginp-2` **adds data-hover on mouse enter and removes it on mouse leave** (browser)
3. `nginp-3` **adds data-press on pointer down and removes it on pointer up** (browser)
4. `nginp-4` **sets the disabled and data-disabled attributes when disabled** (browser)
5. `nginp-5` **does not add data-hover when disabled** (browser)

## input-composition.test.ts

1. `nginp-7` **should apply a forwarded id and disabled state and use the id as the label target** (browser)

## input-primitive.test.ts

### id

1. `nginp-8` **should set a generated id when none is provided** (browser)
2. `nginp-9` **should allow the user to set a custom id** (browser)

### disabled

1. `nginp-12` **should set the data-disabled attribute when disabled** (browser)

### interactions

1. `nginp-16` **should add the data-hover attribute on hover** (browser)
2. `nginp-17` **should add the data-press attribute on press** (browser)
3. `nginp-18` **should add the data-focus attribute on focus** (browser)
4. `nginp-19` **should not add the data-hover attribute when disabled** (browser)
5. `nginp-20` **should not add the data-press attribute when disabled** (browser)

### form control status

1. `nginp-23` **should add data attributes for form control status when ngModel is used** (browser)

### form field integration

1. `nginp-24` **should connect the label with the input** (browser)
2. `nginp-25` **should describe the input with a description** (browser)

## input-signal-forms.test.ts

1. `nginp-26` **should mirror the field status** (browser)
2. `nginp-27` **should propagate the status to the surrounding form field** (browser)
3. `nginp-28` **should label the input from the form field** (browser)
4. `nginp-29` **should only advertise aria-invalid once touched** (browser)
5. `nginp-30` **should disable the input when the field is disabled** (browser)

# Our own Angular traces

## Error state matcher

1. `ng-inp-1` **has no aria-invalid while an invalid control is untouched (default matcher)** (browser)
2. `ng-inp-2` **sets aria-invalid once an invalid control is touched (default matcher)** (browser)
3. `ng-inp-3` **follows a custom error state matcher, such as ShowOnDirtyErrorStateMatcher** (browser)
4. `ng-inp-4` **sets aria-invalid once a template-driven form is submitted** (browser)
5. `ng-inp-5` **follows the submitted state of a reactive form through submit and reset** (browser)
6. `ng-inp-6` **clears aria-invalid on reset for a standalone ngModel inside a submitted form** (browser)
7. `ng-inp-7` **sets aria-invalid when forceInvalid is set** (browser)
8. `ng-inp-8` **lets the consumer set aria-invalid, for example for a server error** (browser)
9. `ng-inp-9` **keeps the consumer's aria-describedby ids** (browser)

## Form control state

1. `ng-inp-10` **sets data-invalid, data-touched and data-dirty from the form control** (browser)
2. `ng-inp-11` **removes data-invalid when the control becomes valid** (browser)
3. `ng-inp-12` **sets data-matches-spartan-invalid from the error state matcher** (browser)

# Tests the 1.x input left out

## Input.test.tsx

1. `inp-6` **calls onValueChange with the new value** (browser)

## input-component.test.ts

1. `nginp-6` **allows typing text** (browser)

## input-primitive.test.ts

1. `nginp-10` **should not be disabled by default** (browser)
2. `nginp-11` **should set the disabled attribute when disabled is true** (browser)
3. `nginp-13` **should reflect the disabled state when it changes** (browser)
4. `nginp-14` **should add the disabled attribute when the form control is disabled via ReactiveForms** (browser)
5. `nginp-15` **should not allow text entry when disabled** (browser)
6. `nginp-21` **should allow typing text into the input** (browser)
7. `nginp-22` **should support typing with the spacebar key** (browser)

## Not applicable

1. `inp-1` **describeConformance in Input.test.tsx** (react-only: Input.test.tsx, ref type and render prop)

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

# Label traces

Sources:

- Base UI has no label primitive. Its label is `Field.Label`, whose tests (`packages/react/src/field`, commit 37df60d, v1.10.0) are listed in the field-next inventory (`libs/brain/field-next/parity/field-next-traces.md`). Ids `lbl-<n>`: each points to its field-next trace with `shared field-next:<id>`.
- ng-primitives has no label package either. Its label is `NgpLabel` in `packages/ng-primitives/form-field`, commit 9c4c57d, whose tests are listed in the field-next inventory too. Ids `nglbl-<n>`: each points to its field-next trace with `shared field-next:<id>`.
- Our own Angular traces. Ids `ng-lbl-<n>`.
- 1.x tests of the label, commit 9004e488. Ids `old-lbl-<n>`, in the last part.

This file lists the label-related field traces once more, as pointers, so the label has a score of its own. A pointer is done when its field-next trace is done. The React-only `Field.Label` tests (`fld-67`, `fld-74`, `fld-77` to `fld-79`) are not repeated here; they stay out of the field-next total. `fld-80` was not applicable to the 1.x field (its label had no id that anything referenced) and is applicable to field-next, so it is listed here as `lbl-16`.

## The 2.x label

The rewrite has no brain library of its own. As in Base UI, the label is the field's label part: `BrnFieldLabel` in `@spartan-ng/brain/field-next`, which works inside and outside a `BrnField`. It sets:

- `id`, generated as `brn-field-label-<n>` unless given.
- the native `for`: the `for` input when given, else the id of the labelable control of the surrounding field. Outside a field and without `for` it sets no `for`.
- with `nativeLabel` false (a non-`<label>` host) no `for`; a click focuses the control instead.
- inside a field, the field's state attributes (`data-disabled`, `data-invalid` and the rest).

The helm `HlmLabel` (`libs/helm/label-next`) uses `BrnFieldLabel` as a host directive and forwards `id`, `for` and `nativeLabel`. `libs/brain/label/parity/specs.json` adds its spec and its e2e spec to this inventory. The 1.x move is the migration `label-1x`.

## The 1.x label

The 1.x label (`libs/brain/label`) is one directive, `BrnLabel`, kept unchanged until the owner removes it. It sets the `id` (generated as `brn-label-<n>`) and the native `for`, the same way, and has no click handling and no state attributes. The helm `HlmLabel` of `libs/helm/label` forwards `id` and `for` to it.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, and no test proves it. The missing test follows.
- **shared**: the trace lives in the field-next inventory.

Layers: every test here is a **browser** test.

Spec files: `e2e` is `apps/ui-e2e/src/label/label.spec.ts`, `e2e manual` is `apps/ui-e2e/src/label/label.manual.spec.ts`, `e2e next` is `apps/ui-e2e/src/label-next/label-next.spec.ts`, `helm next` is `libs/helm/label-next/src/lib/hlm-label.spec.ts`. The 1.x brain and helm label have no spec.

# Base UI Field.Label tests

## FieldLabel.test.tsx

1. `lbl-1` **should set htmlFor referencing the control automatically** (browser; shared field-next:fld-68)
2. `lbl-2` **when nativeLabel={false}, clicking focuses the associated control** (browser; shared field-next:fld-69)
3. `lbl-16` **labels the control with the new id when the id changes** (browser; shared field-next:fld-80)

### control selection

1. `lbl-3` **keeps the selected control id when another control unmounts** (browser; shared field-next:fld-70)
2. `lbl-4` **falls over to the remaining control when the selected one unmounts** (browser; shared field-next:fld-71)
3. `lbl-5` **reflects the disabled state from Field.Item** (browser; shared field-next:fld-72)

### dev warnings

1. `lbl-6` **does not warn by default** (browser; shared field-next:fld-73)
2. `lbl-7` **errors if nativeLabel=true but ref is not a label** (browser; shared field-next:fld-75)
3. `lbl-8` **errors if nativeLabel=false but ref is a label** (browser; shared field-next:fld-76)

## FieldControl.test.tsx

1. `lbl-9` **updates the label association when the control is swapped** (browser; shared field-next:fld-32)

## FieldItem.test.tsx

1. `lbl-10` **associates a Field.Item label with a parent checkbox** (browser; shared field-next:fld-66)

## FieldRoot.test.tsx

1. `lbl-11` **updates label association when replacing one control with another** (browser; shared field-next:fld-86)
2. `lbl-12` **drops a stale explicit id when an id-less control replaces the control that owned it** (browser; shared field-next:fld-87)
3. `lbl-13` **re-associates the label when a CheckboxGroup is replaced by another control** (browser; shared field-next:fld-88)
4. `lbl-14` **updates label associations when the control id changes** (browser; shared field-next:fld-89)
5. `lbl-15` **falls back to a generated id when the control id is removed** (browser; shared field-next:fld-90)

# ng-primitives NgpLabel tests

## label.test.ts

1. `nglbl-1` **should initialize with correct attributes** (browser; shared field-next:ngfld-94)
   `ng-lbl-1` proves the same for the 1.x `BrnLabel` with an e2e test.
2. `nglbl-2` **should use provided ID when specified** (browser; shared field-next:ngfld-95)
   `ng-lbl-2` proves the same through the 1.x and the 2.x `HlmLabel` with e2e tests.
3. `nglbl-3` **should register with form field when label is present** (browser; shared field-next:ngfld-96)
4. `nglbl-4` **should unregister from form field when label is removed** (browser; shared field-next:ngfld-97)
5. `nglbl-5` **should reflect form field status in data attributes** (browser; shared field-next:ngfld-98)
6. `nglbl-6` **should show disabled status when form control is disabled** (browser; shared field-next:ngfld-99)
7. `nglbl-7` **should set htmlFor attribute to form control ID when in form field** (browser; shared field-next:ngfld-100)
8. `nglbl-8` **should not set htmlFor attribute when no form control is present** (browser; shared field-next:ngfld-101)
9. `nglbl-9` **should handle click events on HTML label elements** (browser; shared field-next:ngfld-102)
10. `nglbl-10` **should handle click events for checkbox inputs** (browser; shared field-next:ngfld-103)
11. `nglbl-11` **should handle click events for radio inputs** (browser; shared field-next:ngfld-104)
12. `nglbl-12` **should handle click events for elements with role="checkbox"** (browser; shared field-next:ngfld-105)
13. `nglbl-13` **should not trigger click on aria-disabled elements** (browser; shared field-next:ngfld-106)
14. `nglbl-14` **should work without a form field parent** (browser; shared field-next:ngfld-107)
15. `nglbl-15` **should handle click when target element is not found** (browser; shared field-next:ngfld-108)

## form-control.test.ts

1. `nglbl-16` **should connect with form field labels and descriptions** (browser; shared field-next:ngfld-37)
2. `nglbl-17` **should handle multiple labels and descriptions** (browser; shared field-next:ngfld-39)

## form-field-component.test.ts

1. `nglbl-18` **wires the label to the control via for/aria-labelledby** (browser; shared field-next:ngfld-55)

## form-field-composition.test.ts

1. `nglbl-19` **should wire a projected control to labels and descriptions rendered in the host component view** (browser; shared field-next:ngfld-59)
2. `nglbl-20` **should forward an id to a label composed as a host directive and expose its resolved for** (browser; shared field-next:ngfld-62)

## form-field-primitive.test.ts

1. `nglbl-21` **should track labels registration and removal** (browser; shared field-next:ngfld-75)

## integration.test.ts

1. `nglbl-22` **should handle multiple labels and descriptions in aria-labelledby and aria-describedby** (browser; shared field-next:ngfld-86)
2. `nglbl-23` **should handle label click behavior correctly** (browser; shared field-next:ngfld-87)

## signal-forms.test.ts

1. `nglbl-24` **should associate the label with the control** (browser; shared field-next:ngfld-129)
2. `nglbl-25` **should mirror the field status on the label** (browser; shared field-next:ngfld-130)
3. `nglbl-26` **should focus the control when the label is clicked** (browser; shared field-next:ngfld-131)

# Our own Angular traces

## Id

1. `ng-lbl-1` **generates an id brn-label-n when none is given** (browser; covered)
   e2e: "should have an id autogenerated if none provided".
2. `ng-lbl-2` **keeps an id given through HlmLabel** (browser; covered)
   e2e manual: "should override default id if one is defined". e2e next: "keeps the id it is given". helm next: "keeps a consumer id and for, and focuses the control it names when clicked".

## For

1. `ng-lbl-3` **lets the for input win over the id of the field's control** (browser; covered)
   helm next: "keeps its for inside a field instead of the id of the field's control".
2. `ng-lbl-4` **forwards for from HlmLabel to BrnLabel** (browser; covered)
   helm next: "keeps a consumer id and for, and focuses the control it names when clicked".

## 1.x

Every 1.x test of the label, once, under its spec file, with its title word for word. Each is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration. The `for` tests of the 1.x field (`libs/brain/field/src/lib/brn-field-control.spec.ts`) exercise `BrnLabel` too; they are listed once, in the 1.x field inventory (`libs/brain/field/parity/field-traces.md`, `old-fld-8` to `old-fld-11`).

### apps/ui-e2e/src/label/label.manual.spec.ts

1. `old-lbl-1` **should override default id if one is defined** (browser)
   e2e next: "keeps the id it is given".

### apps/ui-e2e/src/label/label.spec.ts

1. `old-lbl-2` **should have an id autogenerated if none provided** (browser)
   e2e next: "has an id generated when none is given, and names the input it wraps". The generated id is now `brn-field-label-<n>`, not `brn-label-<n>`: migration row `label-1x:generated-id`.

# Label traces

Sources:

- Base UI has no label primitive. Its label is `Field.Label`, whose tests (`packages/react/src/field`, commit c89b313) are listed in the field inventory (`libs/brain/field/parity/field-traces.md`). Ids `lbl-<n>`: each points to its field trace with `shared field:<id>`.
- ng-primitives has no label package either. Its label is `NgpLabel` in `packages/ng-primitives/form-field`, commit 9c4c57d, whose tests are listed in the field inventory too. Ids `nglbl-<n>`: each points to its field trace with `shared field:<id>`.
- Our own Angular traces. Ids `ng-lbl-<n>`.
- 1.x tests of the label, commit 9004e488. Ids `old-lbl-<n>`, in the last part.

This file lists the label-related field traces once more, as pointers, so the label has a score of its own. A pointer is done when its field trace is done. The React-only `Field.Label` tests (`fld-67`, `fld-74`, `fld-77` to `fld-80`) are not repeated here; they stay in the field inventory's Not applicable part.

The label (`libs/brain/label`) is one directive, `BrnLabel`. It sets:

- `id`, generated as `brn-label-<n>` unless given.
- the native `for`: the `for` input when given, else the id of the labelable control of the surrounding `BrnField`. Outside a field and without `for` it sets no `for`.

The helm `HlmLabel` uses `BrnLabel` as a host directive and forwards `id` and `for`. The helm field label `HlmFieldLabel` uses `BrnLabel` too, so the field tests exercise this directive.

How it differs from upstream:

- The label works through the native `for`, never `aria-labelledby`. There is no `nativeLabel` and no click handling of its own: the browser focuses or activates the control.
- The label has no state attributes (`data-invalid`, `data-disabled` and the rest).

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, and no test proves it. The missing test follows.
- **shared**: the trace lives in the field inventory.

Layers: every test here is a **browser** test.

Spec files: `e2e` is `apps/ui-e2e/src/label/label.spec.ts`, `e2e manual` is `apps/ui-e2e/src/label/label.manual.spec.ts`. The brain and helm label have no spec.

# Base UI Field.Label tests

## FieldLabel.test.tsx

1. `lbl-1` **should set htmlFor referencing the control automatically** (browser; shared field:fld-68)
2. `lbl-2` **when nativeLabel={false}, clicking focuses the associated control** (browser; shared field:fld-69)

### control selection

1. `lbl-3` **keeps the selected control id when another control unmounts** (browser; shared field:fld-70)
2. `lbl-4` **falls over to the remaining control when the selected one unmounts** (browser; shared field:fld-71)
3. `lbl-5` **reflects the disabled state from Field.Item** (browser; shared field:fld-72)

### dev warnings

1. `lbl-6` **does not warn by default** (browser; shared field:fld-73)
2. `lbl-7` **errors if nativeLabel=true but ref is not a label** (browser; shared field:fld-75)
3. `lbl-8` **errors if nativeLabel=false but ref is a label** (browser; shared field:fld-76)

## FieldControl.test.tsx

1. `lbl-9` **updates the label association when the control is swapped** (browser; shared field:fld-32)

## FieldItem.test.tsx

1. `lbl-10` **associates a Field.Item label with a parent checkbox** (browser; shared field:fld-66)

## FieldRoot.test.tsx

1. `lbl-11` **updates label association when replacing one control with another** (browser; shared field:fld-86)
2. `lbl-12` **drops a stale explicit id when an id-less control replaces the control that owned it** (browser; shared field:fld-87)
3. `lbl-13` **re-associates the label when a CheckboxGroup is replaced by another control** (browser; shared field:fld-88)
4. `lbl-14` **updates label associations when the control id changes** (browser; shared field:fld-89)
5. `lbl-15` **falls back to a generated id when the control id is removed** (browser; shared field:fld-90)

# ng-primitives NgpLabel tests

## label.test.ts

1. `nglbl-1` **should initialize with correct attributes** (browser; shared field:ngfld-94)
   `ng-lbl-1` proves the same for `BrnLabel` with an e2e test, which the field inventory does not read.
2. `nglbl-2` **should use provided ID when specified** (browser; shared field:ngfld-95)
   `ng-lbl-2` proves the same for `BrnLabel` with an e2e test, which the field inventory does not read.
3. `nglbl-3` **should register with form field when label is present** (browser; shared field:ngfld-96)
4. `nglbl-4` **should unregister from form field when label is removed** (browser; shared field:ngfld-97)
5. `nglbl-5` **should reflect form field status in data attributes** (browser; shared field:ngfld-98)
6. `nglbl-6` **should show disabled status when form control is disabled** (browser; shared field:ngfld-99)
7. `nglbl-7` **should set htmlFor attribute to form control ID when in form field** (browser; shared field:ngfld-100)
8. `nglbl-8` **should not set htmlFor attribute when no form control is present** (browser; shared field:ngfld-101)
9. `nglbl-9` **should handle click events on HTML label elements** (browser; shared field:ngfld-102)
10. `nglbl-10` **should handle click events for checkbox inputs** (browser; shared field:ngfld-103)
11. `nglbl-11` **should handle click events for radio inputs** (browser; shared field:ngfld-104)
12. `nglbl-12` **should handle click events for elements with role="checkbox"** (browser; shared field:ngfld-105)
13. `nglbl-13` **should not trigger click on aria-disabled elements** (browser; shared field:ngfld-106)
14. `nglbl-14` **should work without a form field parent** (browser; shared field:ngfld-107)
15. `nglbl-15` **should handle click when target element is not found** (browser; shared field:ngfld-108)

## form-control.test.ts

1. `nglbl-16` **should connect with form field labels and descriptions** (browser; shared field:ngfld-37)
2. `nglbl-17` **should handle multiple labels and descriptions** (browser; shared field:ngfld-39)

## form-field-component.test.ts

1. `nglbl-18` **wires the label to the control via for/aria-labelledby** (browser; shared field:ngfld-55)

## form-field-composition.test.ts

1. `nglbl-19` **should wire a projected control to labels and descriptions rendered in the host component view** (browser; shared field:ngfld-59)
2. `nglbl-20` **should forward an id to a label composed as a host directive and expose its resolved for** (browser; shared field:ngfld-62)

## form-field-primitive.test.ts

1. `nglbl-21` **should track labels registration and removal** (browser; shared field:ngfld-75)

## integration.test.ts

1. `nglbl-22` **should handle multiple labels and descriptions in aria-labelledby and aria-describedby** (browser; shared field:ngfld-86)
2. `nglbl-23` **should handle label click behavior correctly** (browser; shared field:ngfld-87)

## signal-forms.test.ts

1. `nglbl-24` **should associate the label with the control** (browser; shared field:ngfld-129)
2. `nglbl-25` **should mirror the field status on the label** (browser; shared field:ngfld-130)
3. `nglbl-26` **should focus the control when the label is clicked** (browser; shared field:ngfld-131)

# Our own Angular traces

## Id

1. `ng-lbl-1` **generates an id brn-label-n when none is given** (browser; covered)
   e2e: "should have an id autogenerated if none provided".
2. `ng-lbl-2` **keeps an id given through HlmLabel** (browser; covered)
   e2e manual: "should override default id if one is defined".

## For

1. `ng-lbl-3` **lets the for input win over the id of the field's control** (browser; gap)
   Missing test: inside a `BrnField`, `<label hlmLabel for="other">` keeps `for="other"`.
2. `ng-lbl-4` **forwards for from HlmLabel to BrnLabel** (browser; gap)
   Missing test: outside a field, `<label hlmLabel for="name">` gets `for="name"`.

## 1.x

Every 1.x test of the label, once, under its spec file, with its title word for word. The label is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration. The `for` tests of the 1.x field (`libs/brain/field/src/lib/brn-field-control.spec.ts`) exercise `BrnLabel` too; they are listed once, in the field inventory (`old-fld-8` to `old-fld-11`).

### apps/ui-e2e/src/label/label.manual.spec.ts

1. `old-lbl-1` **should override default id if one is defined** (browser)

### apps/ui-e2e/src/label/label.spec.ts

1. `old-lbl-2` **should have an id autogenerated if none provided** (browser)

# Toggle (next) traces

The inventory of `toggle-next`, the rewrite of the toggle on the explicit-state architecture
(`libs/brain/toggle-next`, `libs/helm/toggle-next`). It is scored against:

- Base UI `packages/react/src/toggle`, commit 37df60d (v1.10.0). Ids `tgl-<n>`.
- ng-primitives `packages/ng-primitives/toggle`, commit 9c4c57d. Ids `ngtgl-<n>`.
- Our own Angular traces: ids `ng-tgl-<n>`.
- 1.x tests of the toggle, commit 1018df53. Ids `old-tgl-<n>`, in the last part.

This file is named `toggle-next-traces.md`, not `toggle-traces.md`, because
`libs/brain/toggle/parity/toggle-traces.md` already holds the inventory of the 1.x toggle and an inventory
is found by its file name.

## What the rewrite is

`button[brnToggle]` on a native button, as in 1.x. Its pressed value, its disabled state and its forms
binding are the shared form control (`BrnFormControl<boolean>` from `@spartan-ng/brain/form-control-next`, a
host directive, the way `switch-next` is built); the toggle writes no `ControlValueAccessor` code. Its own
model (`src/lib/model`) is thin: `live` and `destroyed`, and a click or `toggle()` becomes one proposal to
the form control. The API follows Base UI:

- `pressed` is the controlled value, `defaultPressed` the uncontrolled start. `pressed` left off, or bound
  to `undefined`, is uncontrolled. `[(pressed)]` binds both ways.
- A click (or `toggle()`) first emits `pressedChangeDetails` (`{ value, event, reason, cancel() }`, the
  form control's change details) with the next value. When
  nobody cancels, the toggle changes (uncontrolled) and `pressedChange` emits the next value. This is Base
  UI's one `onPressedChange(pressed, details)` callback as two outputs, the way the popover has `openChange`
  and `openChangeDetails`.
- `disabled` sets the native `disabled` attribute and `data-disabled`.
- `aria-pressed` and Base UI's `data-pressed` follow the state. The 1.x `data-state="on|off"` is gone
  (migration `toggle-1x:data-state`); the helm styles read `aria-pressed`.
- The form control makes it a `ControlValueAccessor`, so `ngModel`, `formControl` and a signal forms
  `[formField]` bind it. Base UI has no forms layer; ng-primitives tests one through its reusable component.
- Inside a toggle group (`toggle-group-next`) the toggle is a group item, as a Base UI Toggle in a
  ToggleGroup: it is pressed when the group value holds its `value` (its id when it has none) and its own
  `pressed` input is not read; it is disabled when it or the group is, and says so with `aria-disabled`
  beside the native `disabled`; it takes the roving `tabindex` of the group (`composite-next`). A click
  asks the toggle's own `pressedChangeDetails` first, then the group's `valueChangeDetails`; `pressedChange`
  emits once both let the change through, after the group's `valueChange`. Base UI has one callback and calls
  it before the group commits; our second output says the change happened, so it waits for the group.
- A change proposed while another is being asked about waits for it, and is dropped when it asks for the
  value the first one already brought (`toggle()` from inside a `pressedChangeDetails` handler). A form
  write or a disable that arrives during the question does not cancel it; only `cancel()` does, as in
  Base UI.

Differences from an upstream library, each with a test of what we do:

- ng-primitives sets `aria-disabled` on the button, `"true"` or `"false"`. Base UI sets only the native
  `disabled` on a native button, and so do we: a disabled native button is already disabled for assistive
  technology and `aria-disabled` would say it twice (`ngtgl-25`, `ngtgl-26`).
- ng-primitives names the attribute `data-selected` and the inputs `selected` and `defaultSelected`; ours
  are Base UI's `data-pressed`, `pressed` and `defaultPressed`. The ng-primitives titles below are kept word
  for word; the tests carry our names.

Each note holds the layers a trace needs. Every test here is a **browser** test; the model has its own
transition table (`brn-toggle-transition-table.spec.ts`), which is not scored here.

Spec files: `brain` is `libs/brain/toggle-next/src/lib/brn-toggle.spec.ts`, `helm` is
`libs/helm/toggle-next/src/lib/hlm-toggle.spec.ts`, `forms` is `hlm-toggle-forms.spec.ts` and `signal forms`
is `hlm-toggle-signal-forms.spec.ts` beside it, `e2e` is `apps/ui-e2e/src/toggle-next/toggle-next.spec.ts`,
`grouped` is `libs/brain/toggle-next/src/lib/brn-toggle-grouped.spec.ts`.

# Base UI toggle tests

## Toggle.test.tsx

1. `tgl-1` **describeConformance in Toggle.test.tsx** (react-only: ref type and render prop)

### pressed state

1. `tgl-2` **controlled** (browser)
   brain: "controlled".
2. `tgl-3` **uncontrolled** (browser)
   brain: "uncontrolled". e2e: "a click switches a toggle on and off, and the pressed state is painted".

### prop: onPressedChange

1. `tgl-4` **is called when the pressed state changes** (browser)
   brain: "is called when the pressed state changes".
2. `tgl-5` **does not change the pressed state when the event is canceled** (browser)
   brain: "does not change the pressed state when the event is canceled". The cancel is on `pressedChangeDetails`.
3. `tgl-6` **canceling in a grouped Toggle prevents the group value from changing** (browser)
   grouped: "canceling in a grouped Toggle prevents the group value from changing". The group is `toggle-group-next`; the toggle asks its own `pressedChangeDetails` first and only then hands the change to the group.

### prop: disabled

1. `tgl-7` **disables the component** (browser)
   brain: "disables the component".

### prop: render

1. `tgl-8` **should pass composite props** (react-only: render prop)

# ng-primitives toggle tests

## toggle-component.test.ts

The helm toggle is our reusable component; it applies `BrnToggle` as a host directive.

1. `ngtgl-1` **renders with initial unselected state** (browser)
   helm: "renders with initial unpressed state".
2. `ngtgl-2` **toggles aria-pressed on click** (browser)
   helm: "toggles aria-pressed on click".
3. `ngtgl-3` **does not toggle when disabled** (browser)
   helm: "does not toggle when disabled".

## toggle-forms.test.ts

1. `ngtgl-4` **binds with [(ngModel)] two-way** (browser)
   forms: "binds with [(ngModel)] two-way".
2. `ngtgl-5` **respects [disabled] in template-driven forms** (browser)
   forms: "respects [disabled] in template-driven forms". Ours is disabled natively, without `aria-disabled`.
3. `ngtgl-6` **reflects initial form control value** (browser)
   forms: "reflects initial form control value".
4. `ngtgl-7` **updates form control on click and DOM on setValue** (browser)
   forms: "updates form control on click and DOM on setValue".
5. `ngtgl-8` **reflects disabled state from form control** (browser)
   forms: "reflects disabled state from form control". Ours is disabled natively, without `aria-disabled`.
6. `ngtgl-9` **does not loop writeValue back through onChange (regression)** (browser)
   forms: "does not loop writeValue back through onChange (regression)".

## toggle-primitive.test.ts

1. `ngtgl-10` **should initialize with default values** (browser)
   brain: "should initialize with default values".
2. `ngtgl-11` **should apply the correct aria-pressed attribute** (browser)
   brain: "should apply the correct aria-pressed attribute".
3. `ngtgl-12` **should apply the correct data-selected attribute** (browser)
   brain: "should apply the correct data-pressed attribute". Ours is `data-pressed`, with no `data-state` beside it.
4. `ngtgl-13` **should apply the correct data-disabled attribute** (browser)
   brain: "should apply the correct data-disabled attribute".
5. `ngtgl-14` **should toggle the pressed state on click** (browser)
   brain: "should toggle the pressed state on click".
6. `ngtgl-15` **should not toggle the pressed state when disabled** (browser)
   brain: "should not toggle the pressed state when disabled".

### defaultSelected (uncontrolled)

1. `ngtgl-16` **should initialize as unselected when no defaultSelected is provided** (browser)
   brain: "should initialize as unpressed when no defaultPressed is provided".
2. `ngtgl-17` **should initialize as selected when defaultSelected is true** (browser)
   brain: "should initialize as pressed when defaultPressed is true".
3. `ngtgl-18` **should stay uncontrolled when the selected binding is explicitly undefined** (browser)
   brain: "should stay uncontrolled when the pressed binding is explicitly undefined".
4. `ngtgl-19` **should toggle from defaultSelected state on click** (browser)
   brain: "should toggle from defaultPressed state on click".
5. `ngtgl-20` **should not reset internal state when parent re-renders with same defaultSelected** (browser)
   brain: "should not reset internal state when parent re-renders with same defaultPressed".
6. `ngtgl-21` **should not reset internal state when defaultSelected changes after user interaction** (browser)
   brain: "should not reset internal state when defaultPressed changes after user interaction". The default is read until the inputs are first bound and never after, as a React default prop.
7. `ngtgl-22` **should not toggle when disabled in uncontrolled mode** (browser)
   brain: "should not toggle when disabled in uncontrolled mode".
8. `ngtgl-23` **should use controlled selected over defaultSelected when both provided** (browser)
   brain: "should use controlled pressed over defaultPressed when both provided".
9. `ngtgl-24` **should toggle on click with no defaultSelected and no selected binding** (browser)
   brain: "should toggle on click with no defaultPressed and no pressed binding".

### accessibility

1. `ngtgl-25` **should set aria-disabled when disabled** (browser)
   brain: "should be disabled for assistive technology when disabled". Difference: ng-primitives writes `aria-disabled="true"`; Base UI and we write the native `disabled` attribute and no `aria-disabled`. The test asserts the button is disabled and has no `aria-disabled`.
2. `ngtgl-26` **should not set aria-disabled when enabled** (browser)
   brain: "should not be disabled for assistive technology when enabled". Difference: ng-primitives writes `aria-disabled="false"`; Base UI and we write nothing.

## toggle-signal-forms.test.ts

1. `ngtgl-27` **reflects the initial field value** (browser)
   signal forms: "reflects the initial field value".
2. `ngtgl-28` **updates the model on click and the DOM on a model change** (browser)
   signal forms: "updates the model on click and the DOM on a model change".
3. `ngtgl-29` **reflects the disabled state from the field** (browser)
   signal forms: "reflects the disabled state from the field". Ours is disabled natively, without `aria-disabled`.
4. `ngtgl-30` **does not toggle while the field is disabled** (browser)
   signal forms: "does not toggle while the field is disabled".
5. `ngtgl-31` **marks the field as touched on focusout** (browser)
   signal forms: "marks the field as touched on focusout".
6. `ngtgl-32` **reports validation errors from the field** (browser)
   signal forms: "reports validation errors from the field".

# Our own Angular traces

## Angular

1. `ng-tgl-1` **Enter and Space on the focused toggle switch its state** (browser)
   brain: the 1.x tests for enter and for space. e2e: "Enter and Space on the focused toggle switch its state".
2. `ng-tgl-2` **the toggle gets a generated id** (browser)
   brain: "should add correct id, aria and disabled toggling when disabled". The id now comes from the shared `BrnIds` counter (`toggle-1x:generated-ids`).
3. `ng-tgl-3` **the type input sets the button type, button by default** (browser)
   brain: "the type input sets the button type, button by default".

## 1.x

Every 1.x test of the toggle, once, under its spec file, with its title word for word. Each is ported to
`brn-toggle.spec.ts` of the rewrite with its assertions unchanged, except the id format in `old-tgl-4`.

### libs/brain/toggle/src/lib/brn-toggle.spec.ts

1. `old-tgl-1` **should be toggled off by default and then toggle between on and off on for click** (browser)
2. `old-tgl-2` **should be toggled off by default and then toggle between on and off on for enter** (browser)
3. `old-tgl-3` **should be toggled off by default and then toggle between on and off on for space** (browser)
4. `old-tgl-4` **should add correct id, aria and disabled toggling when disabled** (browser)
   The generated id is `brn-toggle-<app id>-<n>` instead of `brn-toggle-<n>` (`toggle-1x:generated-ids`); the ported test matches the new format. Everything else it asserts holds unchanged.

# Toggle traces

Sources, each test listed once:

- Base UI `packages/react/src/toggle`, commit 37df60d (v1.10.0). Ids `tgl-<n>`.
- ng-primitives `packages/ng-primitives/toggle`, commit 9c4c57d. Ids `ngtgl-<n>`.
- Our own Angular traces: ids `ng-tgl-<n>`.
- 1.x tests of the toggle, commit 1018df53. Ids `old-tgl-<n>`, in the last part.

The toggle (`libs/brain/toggle`) is the `button[brnToggle]` directive on a native button. It has a `state` model (`'on'` or `'off'`, so `[(state)]` and `stateChange`), `disabled`, `value`, `type`, `id` and `aria-label`, and it sets `aria-pressed`, `data-state` and `data-disabled`. A disabled toggle gets the native `disabled` attribute. It is not a `ControlValueAccessor`, so it cannot be bound to a form control. A toggle inside a toggle group is a different directive, `brnToggleGroupItem` (`libs/brain/toggle-group`).

Each note holds the layer and one status:

- **covered**: a spartan test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. When ours behaves differently, the note says so.
- **missing feature**: upstream has an API or behaviour we do not have.
- **react-only**: the test is about React (render props, refs). Out of the total.

Every test here is a browser test.

Spec files: `brain` is `libs/brain/toggle/src/lib/brn-toggle.spec.ts`. The helm toggle has no tests.

# Base UI toggle tests

## Toggle.test.tsx

1. `tgl-1` **describeConformance in Toggle.test.tsx** (react-only: ref type and render prop)

### pressed state

1. `tgl-2` **controlled** (browser; gap)
   `[(state)]` binds the state both ways; no test sets it from outside.
2. `tgl-3` **uncontrolled** (browser; covered)
   brain: "should be toggled off by default and then toggle between on and off on for click".

### prop: onPressedChange

1. `tgl-4` **is called when the pressed state changes** (browser; gap)
   `stateChange` reports each change; no test reads it.
2. `tgl-5` **does not change the pressed state when the event is canceled** (browser; missing feature)
   A change cannot be cancelled.
3. `tgl-6` **canceling in a grouped Toggle prevents the group value from changing** (browser; missing feature)
   A change cannot be cancelled.

### prop: disabled

1. `tgl-7` **disables the component** (browser; covered)
   brain: "should add correct id, aria and disabled toggling when disabled".

### prop: render

1. `tgl-8` **should pass composite props** (react-only: render prop)

# ng-primitives toggle tests

`ngpToggle` has a `selected` input with a separate `defaultSelected`, and it is a form control. Ours has one `state` model and is not a form control. Forms tests are real Angular traces.

## toggle-component.test.ts

1. `ngtgl-1` **renders with initial unselected state** (browser; covered)
   brain: "should be toggled off by default and then toggle between on and off on for space".
2. `ngtgl-2` **toggles aria-pressed on click** (browser; gap)
   `aria-pressed` follows the state; brain reads `data-state` only.
3. `ngtgl-3` **does not toggle when disabled** (browser; covered)
   brain: "should add correct id, aria and disabled toggling when disabled".

## toggle-forms.test.ts

The toggle is not a `ControlValueAccessor`.

1. `ngtgl-4` **binds with [(ngModel)] two-way** (browser; missing feature)
2. `ngtgl-5` **respects [disabled] in template-driven forms** (browser; missing feature)
3. `ngtgl-6` **reflects initial form control value** (browser; missing feature)
4. `ngtgl-7` **updates form control on click and DOM on setValue** (browser; missing feature)
5. `ngtgl-8` **reflects disabled state from form control** (browser; missing feature)
6. `ngtgl-9` **does not loop writeValue back through onChange (regression)** (browser; missing feature)

## toggle-primitive.test.ts

1. `ngtgl-10` **should initialize with default values** (browser; covered)
   brain: "should be toggled off by default and then toggle between on and off on for enter".
2. `ngtgl-11` **should apply the correct aria-pressed attribute** (browser; gap)
3. `ngtgl-12` **should apply the correct data-selected attribute** (browser; covered)
   brain: "should be toggled off by default and then toggle between on and off on for click". Ours is `data-state="on"`.
4. `ngtgl-13` **should apply the correct data-disabled attribute** (browser; covered)
   brain: "should add correct id, aria and disabled toggling when disabled".
5. `ngtgl-14` **should toggle the pressed state on click** (browser; covered)
   brain: "should be toggled off by default and then toggle between on and off on for click".
6. `ngtgl-15` **should not toggle the pressed state when disabled** (browser; covered)
   brain: "should add correct id, aria and disabled toggling when disabled".

### defaultSelected (uncontrolled)

1. `ngtgl-16` **should initialize as unselected when no defaultSelected is provided** (browser; covered)
   brain: "should be toggled off by default and then toggle between on and off on for click".
2. `ngtgl-17` **should initialize as selected when defaultSelected is true** (browser; gap)
   `state="on"` starts it on; no test.
3. `ngtgl-18` **should stay uncontrolled when the selected binding is explicitly undefined** (browser; missing feature)
   We have no separate controlled and uncontrolled modes.
4. `ngtgl-19` **should toggle from defaultSelected state on click** (browser; gap)
5. `ngtgl-20` **should not reset internal state when parent re-renders with same defaultSelected** (browser; gap)
6. `ngtgl-21` **should not reset internal state when defaultSelected changes after user interaction** (browser; missing feature)
   A new `state` value from the parent replaces ours; we have no `defaultSelected`.
7. `ngtgl-22` **should not toggle when disabled in uncontrolled mode** (browser; covered)
   brain: "should add correct id, aria and disabled toggling when disabled".
8. `ngtgl-23` **should use controlled selected over defaultSelected when both provided** (browser; missing feature)
   We have no `defaultSelected`.
9. `ngtgl-24` **should toggle on click with no defaultSelected and no selected binding** (browser; covered)
   brain: "should be toggled off by default and then toggle between on and off on for click".

### accessibility

1. `ngtgl-25` **should set aria-disabled when disabled** (browser; gap)
   Ours sets the native `disabled` attribute, not `aria-disabled`.
2. `ngtgl-26` **should not set aria-disabled when enabled** (browser; gap)

## toggle-signal-forms.test.ts

The toggle is not a `ControlValueAccessor`.

1. `ngtgl-27` **reflects the initial field value** (browser; missing feature)
2. `ngtgl-28` **updates the model on click and the DOM on a model change** (browser; missing feature)
3. `ngtgl-29` **reflects the disabled state from the field** (browser; missing feature)
4. `ngtgl-30` **does not toggle while the field is disabled** (browser; missing feature)
5. `ngtgl-31` **marks the field as touched on focusout** (browser; missing feature)
6. `ngtgl-32` **reports validation errors from the field** (browser; missing feature)

# Our own Angular traces

1. `ng-tgl-1` **Enter and Space on the focused toggle switch its state** (browser; covered)
   brain: "should be toggled off by default and then toggle between on and off on for enter" and "should be toggled off by default and then toggle between on and off on for space".
2. `ng-tgl-2` **the toggle gets a generated id** (browser; covered)
   brain: "should add correct id, aria and disabled toggling when disabled".
3. `ng-tgl-3` **the type input sets the button type, button by default** (browser; gap)

## 1.x

Every 1.x test of the toggle, once, under its spec file, with its title word for word. The toggle is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/toggle/src/lib/brn-toggle.spec.ts

1. `old-tgl-1` **should be toggled off by default and then toggle between on and off on for click** (browser)
2. `old-tgl-2` **should be toggled off by default and then toggle between on and off on for enter** (browser)
3. `old-tgl-3` **should be toggled off by default and then toggle between on and off on for space** (browser)
4. `old-tgl-4` **should add correct id, aria and disabled toggling when disabled** (browser)

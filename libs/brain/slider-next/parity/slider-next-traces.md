# Slider (next) traces

The inventory of `slider-next`, the rewrite of the slider on the explicit-state architecture
(`libs/brain/slider-next`, `libs/helm/slider-next`, on the shared form control of
`libs/brain/form-control-next`). Sources, each test listed once:

- Base UI `packages/react/src/slider`, commit 37df60d (v1.10.0). Ids `sld-<n>`.
- ng-primitives `packages/ng-primitives/slider`, commit 9c4c57d. Ids `ngsld-<n>`. Its single slider (`ngpSlider`) and its range slider (`ngpRangeSlider`) are both listed; ours is one slider with any number of thumbs.
- Our own Angular traces: ids `ng-sld-<n>`.
- 1.x tests of the slider, commit 1018df53. Ids `old-sld-<n>`, in the last part.

This file is named `slider-next-traces.md` because `libs/brain/slider/parity/slider-traces.md` already holds the
inventory of the 1.x slider and an inventory is found by its file name. The ids are the same in both.

The slider is `brnSliderRoot` with the parts `brnSliderLabel`, `brnSliderValue`, `brnSliderControl` (the area that
takes presses), `brnSliderTrack`, `brnSliderIndicator` and `brnSliderThumb`, the Base UI names. Each thumb renders a
visually hidden `input type="range"`: it takes the focus and carries the slider role, `aria-valuenow`, `min`, `max`,
`step`, `aria-valuetext`, `name` and `form`, so the slider submits and validates natively. The value is a number for one
thumb and a number[] for a range (`value` controlled, `defaultValue` the start value), `valueChange` comes from
the form control, `valueChangeDetails` (cancelable, with Base UI's `reason` and `activeThumbIndex`) asks before each change
and reports the start of a drag (`track-press`, then `drag`), `valueCommitted` and `valueCommittedDetails` (with the
reason) end an interaction. There are no `dragStart` / `dragEnd` outputs (owner decision). Inputs: `min`, `max`, `step`, `largeStep`, `minStepsBetweenValues`, `orientation`,
`thumbAlignment`, `thumbCollisionBehavior`, `rangeDrag`, `inverted`, `format`, `locale`, `dir`, `disabled`, `name`, `form`, `id`,
`aria-labelledby` and `aria-describedby`; `focusRegion` (`thumbs`, or `root` as in 1.x) is a config setting only, because it is decided once
when the slider is created; a thumb takes `disabled`, `tabIndex`, `getAriaLabel`, `getAriaValueText` and
the aria attributes.

## The model

`src/lib/model/`: the state is `live` (the thumbs in DOM order with their measured width and height and whether each is disabled, the control's, whether a
label part is rendered and its custom id, the active and the last used thumb, how many presses there were, the gesture and the open question) or `destroyed`. The gesture is `idle` or
`pressed` (its number, the press input, thumb index, the grab, inset size, the values at the press, the last applied value and its
reason). The press input owns the ids: `pointer` and `touch-pending` have the pointer, `touch-tracked` the pointer and
the finger, `touch-started` (with the count of its moves, 0 to 2) and `touch-dragged` the finger of a touch that no
accepted `pointerdown` came before. The grab is `thumb` (with the offset of the pointer from its middle, or none
after a press on the track) or `range`
(with the value under the pointer at the press, `rangeDrag`). `rangeDrag` is `none` (default), `range` (the indicator moves all thumbs) or
`only` (so do the thumbs and the keys, and the track does nothing). A range with a disabled thumb
does not move, by pointer, key or native input; a plain drag that pushes a disabled neighbour is unchanged. The question is `quiet` or `asking` (the proposal that `valueChangeDetails` announced and whether it was
canceled). The value itself is the form control's, passed in the context, so no value is stored twice. Events are what the
directives observe (`control-pressed`, `pointer-moved`, `pointer-released`, `pointer-cancelled`, `control-touched`, `touch-moved`, `touch-ended`, `thumb-key-pressed`,
`thumb-input-changed`, `thumb-focused`, `thumb-blurred`, `thumb-disabled-changed`, `thumb-registered`,
`thumb-unregistered`, `thumb-resized`, `control-resized`, `label-registered`, `label-unregistered`, `label-clicked`,
`disabled-changed` (the form control's disabled relay: the slider root is its governor), `change-cancelled`,
`change-answered`, `change-settled`, `destroyed`); `BrnSliderOutsideEvent` is `never`. Commands ask
before a change, propose a change to the form control,
commit, focus, refocus or blur a thumb, release the field focus, capture or release the pointer, watch the pressed pointer or finger on the document (each listener carries the number of its press and is deaf once another press or none is running), and prevent a default or stop
a propagation. `model/brn-slider-transition-table.spec.ts` has one outcome for every state and event pair, and
`model/brn-slider-numbers.spec.ts` ports Base UI's rounding, push and collision helper tests.

Each note holds the layer and one status:

- **covered**: a test of the rewrite proves it and carries the id as a tag. The spec follows.
- **gap**: no test proves it. The reason, the upstream file and line, and a proposal follow.
- **missing feature**: upstream has an API or behaviour we do not have. The reason follows.
- **breaking**: an intended change from 1.x, with its row in `libs/cli/src/generators/healthcheck/migrations/slider-1x.json`.
- **react-only**: the test is about React (render props, refs, `inputRef`, React SSR and hydration). Out of the total.
- **not applicable**: the behaviour belongs to another part of the stack in Angular. Out of the total.

Spec files, all in `libs/brain/slider-next/src/lib`: `root` is `brn-slider-root.base-ui.spec.ts`, `commit`
`brn-slider-commit.base-ui.spec.ts`, `keyboard` `brn-slider-keyboard.base-ui.spec.ts`, `field`
`brn-slider-field.base-ui.spec.ts`, `control` `brn-slider-control.base-ui.spec.ts`, `indicator`
`brn-slider-indicator.base-ui.spec.ts`, `label` `brn-slider-label.base-ui.spec.ts`, `thumb`
`brn-slider-thumb.base-ui.spec.ts`, `value` `brn-slider-value.base-ui.spec.ts`, `server` `brn-slider.server.spec.ts`,
`ngp` `brn-slider.ng-primitives.spec.ts`, `ngp range` `brn-slider-range.ng-primitives.spec.ts`, `ngp forms`
`brn-slider-forms.ng-primitives.spec.ts`, `ngp thumb` `brn-slider-thumb.ng-primitives.spec.ts` and `1.x`
`brn-slider-1x.spec.ts`.

A family (`it.each`, `describe.each`) is one line. The Base UI keyboard tests run in four `describe.each` blocks (left to right and right to left, horizontal and vertical); each test inside is one line for all four.

# Base UI slider tests

## SliderControl.test.tsx

`brnSliderControl` is the Control.

1. `sld-1` **describeConformance in SliderControl.test.tsx** (react-only: ref type and render prop)
2. `sld-2` **does not apply a tabIndex by default** (browser; covered)
   control.
3. `sld-3` **throws a descriptive error when rendered outside Slider.Root** (browser; covered)
   control.
4. `sld-4` **moves the first of several thumbs stacked at the maximum** (browser; covered)
   control.
5. `sld-5` **clears the grabbed offset when swapping to a thumb that is not rendered** (browser; covered)
   control.
6. `sld-6` **ignores a drag when collision behavior cannot satisfy the minimum distance** (browser; covered)
   control.
7. `sld-7` **resolves a press on the thumb inside the control (horizontal, vertical)** (browser; covered)
   control. Upstream title: "accounts for the thumb size when pressing an inset $name control".
8. `sld-8` **preserves single-element array values on track press** (browser; covered)
   control.
9. `sld-9` **releases pointer capture when the interaction ends** (browser; covered)
   control.
10. `sld-10` **degrades safely when a custom render function drops the control ref** (react-only: render function and ref)
11. `sld-11` **handles touch interactions that originate on a text node** (browser; covered)
    control. Upstream fires `touchstart` / `touchmove` / `touchend`; the port fires the same
    gesture as the pointer events with `pointerType: 'touch'` that browsers send first.
12. `sld-12` **ignores touch interactions when no thumbs are composed** (browser; covered)
    control. Upstream fires `touchstart` / `touchmove` / `touchend`; the port fires the same
    gesture as the pointer events with `pointerType: 'touch'` that browsers send first.
13. `sld-13` **ignores %s from another finger during a touch drag** (browser; covered)
    control.
14. `sld-14` **ends a cancelled %s drag after disabling and re-enabling during a touch drag** (browser; covered)
    control.
15. `sld-15` **commits and ends a %s drag on pointercancel** (browser; covered)
    control.
16. `sld-16` **keeps a touch drag going after pointercancel and commits and ends it on touchcancel** (browser; covered)
    touch. Upstream control/SliderControl.test.tsx:453. A `touchstart` on the control right after a touch or pen `pointerdown` records the finger (`control-touched`); `pointercancel` then leaves the drag to the document `touchmove` / `touchend` / `touchcancel` listeners (`touch-moved`, `touch-ended`).
17. `sld-17` **does not resurrect a removed thumb value when the range shrinks mid-drag** (browser; covered)
    control. With real layout the drag moves the last thumb to 50 (upstream reads 100 from a mocked control rect).
18. `sld-18` **does not commit a stale value when the range shrinks mid-drag and the pressed thumb stays valid** (browser; covered)
    control.
19. `sld-19` **clears cached interaction state when the controlled range grows mid-drag** (browser; covered)
    control. With real layout the last value is 80 (upstream reads 100 from a mocked control rect).

## SliderIndicator.test.tsx

`brnSliderIndicator` is the Indicator.

1. `sld-20` **describeConformance in SliderIndicator.test.tsx** (react-only: ref type and render prop)
2. `sld-21` **preserves keyboard and indicator parity for $axis $alignment $valueShape sliders** (browser; covered)
   indicator.

## SliderLabel.test.tsx

`brnSliderLabel` is the Label.

1. `sld-22` **describeConformance in SliderLabel.test.tsx** (react-only: ref type and render prop)
2. `sld-23` **focuses the registered thumb when composed within a Field** (browser; covered)
   label.
3. `sld-24` **focuses the thumb in its shadow root when the outer document has a matching ID** (browser; covered)
   label.
4. `sld-25` **focuses a thumb in the light DOM from a label in a shadow root** (browser; covered)
   label.
5. `sld-26` **does not throw when the label is clicked in a detached React root** (browser; covered)
   label. The rendered slider is moved into a detached element before the click.
6. `sld-27` **does nothing when a Field slider has no thumb to focus** (browser; covered)
   label.
7. `sld-28` **labels the thumb with the id of the render element** (browser; covered)
   label. The label part takes an `id` input; React's render element is the host element.
8. `sld-29` **does not reference a missing id when the render element removes it** (react-only: render prop)

## SliderRoot.test.tsx

1. `sld-30` **describeConformance in SliderRoot.test.tsx** (react-only: ref type and render prop)
2. `sld-31` **warns when max is not greater than min** (browser; covered)
   value.
3. `sld-32` **does not link Slider.Label before hydration** (react-only: React SSR hydration)
4. `sld-33` **should not break when initial value is out of range** (browser; covered)
   root. Upstream mocks a 100px control rect while the thumbs keep a wider layout; the port does the same, so the press picks the low thumb as upstream.

### ARIA attributes

1. `sld-34` **has the correct aria attributes** (browser; covered)
   root.
2. `sld-35` **should update aria-valuenow** (browser; covered)
   root.
3. `sld-36` **should set default aria-valuetext on range slider thumbs** (browser; covered)
   root.

### rtl

1. `sld-37` **should handle RTL** (browser; covered)
   root. The direction comes from the `dir` input (Base UI: DirectionProvider).

### prop: disabled

1. `sld-38` **should render data-disabled on all subcomponents** (browser; covered)
   root.
2. `sld-39` **explicitly blurs the focused thumb when disabled** (browser; covered)
   root.
3. `sld-40` **should not respond to drag events after becoming disabled** (browser; covered)
   root.
4. `sld-41` **should not respond to drag events if disabled** (browser; covered)
   root.
5. `sld-42` **does not drag a thumb disabled via the `disabled` prop** (browser; covered)
   root.
6. `sld-43` **does not drag a disabled thumb with touch events** (browser; covered)
   root. Upstream fires `touchstart` / `touchmove` / `touchend`; the port fires the same
   gesture as the pointer events with `pointerType: 'touch'` that browsers send first.
7. `sld-44` **does not change a single disabled thumb when pressing the track** (browser; covered)
   root.
8. `sld-45` **does not select a disabled thumb when pressing the track** (browser; covered)
   root.

### prop: orientation

1. `sld-46` **sets the `aria-orientation` attribute** (browser; covered)
   root.
2. `sld-47` **sets the data-orientation attribute** (browser; covered)
   root.
3. `sld-48` **does not set the orientation via appearance for WebKit browsers** (browser; gap)
   gap. Upstream root/SliderRoot.test.tsx:512 runs only in WebKit. The browser project runs Chromium only, where
   `slider-vertical` is no longer a valid appearance, so a port could not fail. Our vertical input sets only `writing-mode`.
   Proposal: a WebKit instance in the browser project, then port it.
4. `sld-49` **should report the right position** (browser; covered)
   root.

### prop: step

1. `sld-50` **supports non-integer values** (browser; covered)
   root.
2. `sld-51` **should round value to step precision** (browser; covered)
   root.
3. `sld-52` **should not fail to round value to step precision when step is very small** (browser; covered)
   root.
4. `sld-53` **should not fail to round value to step precision when step is very small and negative** (browser; covered)
   root.

### prop: max

1. `sld-54` **sets the max attribute on the input** (browser; covered)
   root.
2. `sld-55` **should not go more than the max** (browser; covered)
   root.
3. `sld-56` **should reach right edge value** (browser; covered)
   root.

### prop: min

1. `sld-57` **sets the min attribute on the input** (browser; covered)
   root.
2. `sld-58` **should use min as the step origin** (browser; covered)
   root.
3. `sld-59` **should not go less than the min** (browser; covered)
   root.
4. `sld-60` **clamps range values that fall outside the min and max bounds** (browser; covered)
   root.

### prop: minStepsBetweenValues

1. `sld-61` **should enforce a minimum difference between range slider values** (browser; covered)
   root.

### prop: onValueCommitted

`valueCommitted` and `valueCommittedDetails` are `onValueCommitted`.

1. `sld-62` **single value** (browser; covered)
   commit.
2. `sld-63` **commits a %s track tap** (browser; covered)
   commit.
3. `sld-64` **commits a real touch track tap** (browser; covered)
   touch. Real touch through CDP `Input.dispatchTouchEvent` in Chromium, as upstream (root/SliderRoot.test.tsx:907).
4. `sld-65` **keeps tracking a touch drag with touch listeners after the browser cancels the pointer** (browser; covered)
   touch, see sld-16 (root/SliderRoot.test.tsx:960).
5. `sld-66` **handles a touch press normally after a cancelled %s gesture** (browser; covered)
   commit. The second press is not prevented: upstream prevents it only to reach its touch-event path, which the port does not need: a press that is not prevented starts the same gesture.
6. `sld-67` **does not change the value on a %s tap on the thumb** (browser; covered)
   commit.
7. `sld-68` **array value** (browser; covered)
   commit.
8. `sld-69` **does not commit a canceled change** (browser; covered)
   commit.
9. `sld-70` **does not commit when keyboard interaction leaves the value unchanged** (browser; covered)
   commit.
10. `sld-71` **does not commit when keyboard interaction leaves a range value unchanged** (browser; covered)
    commit.
11. `sld-72` **does not commit when thumb press leaves the value unchanged** (browser; covered)
    commit.
12. `sld-73` **does not commit a canceled track press** (browser; covered)
    commit.
13. `sld-74` **does not commit a canceled drag** (browser; covered)
    commit.
14. `sld-75` **commits the last applied value when a later move is canceled** (browser; covered)
    commit.
15. `sld-76` **commits the last applied range value when a later move is canceled** (browser; covered)
    commit.

### events

1. `sld-77` **should call handlers** (browser; covered)
   commit. Upstream also asserts `activeThumbIndex` on the change details; the shared form-control details have no such property (see sld-92).
2. `sld-78` **should support touch events** (browser; covered)
   commit. Upstream fires `touchstart` / `touchmove` / `touchend`; the port fires the same
   gesture as the pointer events with `pointerType: 'touch'` that browsers send first.
3. `sld-79` **should only listen to changes from the same touchpoint** (browser; covered)
   commit. Upstream fires `touchstart` / `touchmove` / `touchend`; the port fires the same
   gesture as the pointer events with `pointerType: 'touch'` that browsers send first.
4. `sld-80` **does not call onValueCommitted on outside taps after a touch interaction** (browser; covered)
   commit. Upstream fires `touchstart` / `touchmove` / `touchend`; the port fires the same
   gesture as the pointer events with `pointerType: 'touch'` that browsers send first.
5. `sld-81` **removes the document touchend listener after a touch interaction** (browser; covered)
   commit. Ours listens to pointer events, also for touch: the document `pointerup` listener added at the press is removed
   (its abort signal fires) when the gesture ends.
6. `sld-82` **should hedge against a dropped mouseup event** (browser; covered)
   commit.
7. `sld-83` **should focus the slider when touching** (browser; covered)
   commit. Upstream fires `touchstart` / `touchmove` / `touchend`; the port fires the same
   gesture as the pointer events with `pointerType: 'touch'` that browsers send first.
8. `sld-84` **should focus the slider when dragging** (browser; covered)
   commit.
9. `sld-85` **should not override the event.target on touch events** (react-only: React synthetic events)
10. `sld-86` **should not override the event.target on mouse events** (react-only: React synthetic events)

### dragging state

1. `sld-87` **should not apply data-dragging for click modality** (browser; covered)
   touch. A `touchstart` that no `pointerdown` came before starts a gesture of its own, as in Base UI; `data-dragging`
   waits there for the third move, while a pointer press sets it at once. Fails when the touch sets it at once.
   A refused `pointerdown` (prevented by the consumer) leaves the touch to start the gesture too, also as in Base UI
   (control/SliderControl.tsx:445 returns before it marks the pointer gesture). When that `pointerdown` was on a thumb,
   Base UI has kept the
   thumb and the grab offset (thumb/SliderThumb.tsx:499) and ours has not: the closest thumb goes to the finger. A second `touchstart` ends the gesture
   that is running, commits it and starts over, so a lost `touchend` cannot leave the slider pressed.
   Difference: Base UI starts over without a commit (control/SliderControl.tsx:195), as in ng-sld-12.
2. `sld-88` **should apply data-dragging for dragging modality** (browser; covered)
   touch. See sld-87. Fails when the slider ignores such a touch, and when the third move does not start the drag.

### prop: onValueChange

1. `sld-89` **is called when clicking on the control** (browser; covered)
   commit.
2. `sld-90` **is not called when clicking on the thumb** (browser; covered)
   commit.
3. `sld-91` **should not react to right clicks** (browser; covered)
   commit.
4. `sld-92` **provides the change reason for input events** (browser; covered)
   commit. `valueChangeDetails` is the slider's own output: `reason` (`input-change`, `track-press`, `drag`, `keyboard`) and `activeThumbIndex`, cancelable, before the value goes to the form control.
5. `sld-93` **provides the change reason for keyboard interactions** (browser; covered)
   commit.
6. `sld-94` **shows :focus-visible after keyboard interaction following a pointer press** (browser; covered)
   keyboard.
7. `sld-95` **provides the change reason for track presses** (browser; covered)
   commit.
8. `sld-96` **drags the intended thumb when 3 thumbs are present** (browser; covered)
   commit.
9. `sld-97` **keeps focus and the active index on the logical thumb after a swap from a %s** (browser; covered)
   commit.
10. `sld-98` **keeps the original pressed thumb after a canceled swap and commits the next accepted move** (browser; covered)
    commit. Upstream also asserts `activeThumbIndex` (see sld-92).
11. `sld-99` **should fire only when the value changes** (browser; covered)
    commit.
12. `sld-100` **is called even if the $name did not change** (browser; covered)
    commit.
13. `sld-101` **should pass "name" and "value" as part of the event.target for onValueChange** (react-only: React change event from the hidden input)
14. `sld-102` **should not rely on the global event when cloning change events** (react-only: React change event)
15. `sld-103` **should handle keyboard changes inside a shadow root** (browser; covered)
    keyboard.
16. `sld-104` **onValueCommitted is called with the same value as the latest onValueChange when pointerUp occurs at a different location than onValueChange** (browser; covered)
    keyboard.

### keyboard interactions

1. `sld-105` **decrements the value** (browser; covered)
   keyboard.
2. `sld-106` **decrements the value by largeStep when Shift is pressed** (browser; covered)
   keyboard.
3. `sld-107` **stops at min when decrementing while Shift is pressed** (browser; covered)
   keyboard.
4. `sld-108` **increments the value** (browser; covered)
   keyboard.
5. `sld-109` **rounds fractional values to the configured step** (browser; covered)
   keyboard.
6. `sld-110` **increments the value by largeStep when Shift is pressed** (browser; covered)
   keyboard.
7. `sld-111` **stops at max when incrementing while Shift is pressed** (browser; covered)
   keyboard.
8. `sld-112` **sets value to max in a single value slider** (browser; covered)
   keyboard.
9. `sld-113` **sets value to the maximum possible value in a range slider** (browser; covered)
   keyboard.
10. `sld-114` **sets value to min in a single value slider** (browser; covered)
    keyboard.
11. `sld-115` **sets value to the minimum possible value in a range slider** (browser; covered)
    keyboard.
12. `sld-116` **increments the value by largeStep on PageUp** (browser; covered)
    keyboard.
13. `sld-117` **preserves largeStep increments when step uses a different grid** (browser; covered)
    keyboard.
14. `sld-118` **does not exceed max on PageUp** (browser; covered)
    keyboard.
15. `sld-119` **decrements the value by largeStep on PageDown** (browser; covered)
    keyboard.
16. `sld-120` **does not go below min on PageDown** (browser; covered)
    keyboard.
17. `sld-121` **keypresses should correct invalid values** (browser; covered)
    keyboard.

### prop: format

1. `sld-122` **formats the value** (browser; covered)
   field.
2. `sld-123` **recomputes the thumb aria text when the format option changes** (browser; covered)
   field.
3. `sld-124` **formats range values** (browser; covered)
   field.

### prop: locale

1. `sld-125` **sets the locale when formatting a single value** (browser; covered)
   field.
2. `sld-126` **sets the locale when formatting a range value** (browser; covered)
   field.

### Form

1. `sld-127` **clears external errors on change** (browser; covered)
   field. The error part is hidden rather than removed (field-next keeps `brnFieldError` in the DOM with `hidden`).
2. `sld-128` **should include the slider value** (browser; covered)
   field.
3. `sld-129` **should include range slider value** (browser; covered)
   field.
4. `sld-130` **submits clamped range slider values to onFormSubmit** (browser; covered)
   field.
5. `sld-131` **submits a clamped single-thumb slider value to onFormSubmit** (browser; covered)
   field.
6. `sld-132` **submits to an external form when `form` is provided** (browser; covered)
   field.

### Field

`brnField` of `libs/brain/field-next` is the Field; its `disabled`, `name`, `validate` and `validationMode` reach the slider, and `form[brnForm]` is the Form.

1. `sld-133` **should receive disabled prop from Field.Root** (browser; covered)
   field.
2. `sld-134` **should receive name prop from Field.Root** (browser; covered)
   field.
3. `sld-135` **[data-touched]** (browser; covered)
   field.
4. `sld-136` **[data-dirty]** (browser; covered)
   field.
5. `sld-137` **[data-dirty] with a range value** (browser; covered)
   field.
6. `sld-138` **[data-focused]** (browser; covered)
   field.
7. `sld-139` **is removed when the focused thumb becomes disabled** (browser; covered)
   field.
8. `sld-140` **is removed when the focused thumb unmounts** (browser; covered)
   field.
9. `sld-141` **is kept when focus moved to a sibling before the first thumb is disabled** (browser; covered)
   field.
10. `sld-142` **is kept when a sibling thumb is disabled or unmounted** (browser; covered)
    field.
11. `sld-143` **validationMode=onSubmit** (browser; covered)
    field. `brnField` validates with `validationMode` and `[validate]` without a forms library (field-next).
12. `sld-144` **moves focus to the range input on invalid submit** (browser; covered)
    field.
13. `sld-145` **validationMode=onBlur** (browser; covered)
    field. `brnField` validates with `validationMode` and `[validate]` without a forms library (field-next).
14. `sld-146` **validationMode=onBlur preserves single-element array values** (browser; covered)
    field. `brnField` validates with `validationMode` and `[validate]` without a forms library (field-next).
15. `sld-147` **validationMode=onChange** (browser; covered)
    field. `brnField` validates with `validationMode` and `[validate]` without a forms library (field-next).
16. `sld-148` **validates once when changed by the user** (browser; covered)
    field. `brnField` validates with `validationMode` and `[validate]` without a forms library (field-next).
17. `sld-149` **validates once with an array value for range sliders when changed by the user** (browser; covered)
    field. `brnField` validates with `validationMode` and `[validate]` without a forms library (field-next).
18. `sld-150` **revalidates when the controlled value changes externally** (browser; covered)
    field. `brnField` validates with `validationMode` and `[validate]` without a forms library (field-next).
19. `sld-151` **receives an array value for range sliders** (browser; covered)
    field. `brnField` validates with `validationMode` and `[validate]` without a forms library (field-next).
20. `sld-152` **does not call validate on change when validationMode is omitted** (browser; covered)
    field. `brnField` validates with `validationMode` and `[validate]` without a forms library (field-next).
21. `sld-153` **Field.Label** (browser; covered)
    field.
22. `sld-154` **Slider.Label** (browser; covered)
    field.
23. `sld-155` **Slider.Label focuses slider on click** (browser; covered)
    field.
24. `sld-156` **Slider.Label does not focus a thumb on click for range sliders** (browser; covered)
    field.
25. `sld-157` **does not set aria-labelledby when getAriaLabel is provided** (browser; covered)
    field.
26. `sld-158` **does not set fallback aria-labelledby when no label is rendered** (browser; covered)
    field.
27. `sld-159` **updates Slider.Label linkage when root id changes** (browser; covered)
    field.
28. `sld-160` **Field.Description** (browser; covered)
    field.

## SliderThumb.test.tsx

1. `sld-161` **describeConformance in SliderThumb.test.tsx** (react-only: ref type and render prop)
2. `sld-162` **adds data-disabled when only the thumb is disabled** (browser; covered)
   thumb.
3. `sld-163` **sets the thumb index data attribute** (browser; covered)
   thumb.
4. `sld-164` **settles when the rendered component recreates its merged ref** (react-only: merged refs)
5. `sld-247` **places the hidden input exactly over the thumb** (browser; covered)
   thumb. New in v1.10.0 (Base UI pull 6561, 8eb009f). Upstream (`thumb/SliderThumb.test.tsx:627-643`) compares the bounding box of the range input with the thumb's: top, left, width and height. The input took the visually hidden `margin: -1px` and sat 1px off; it now sets `top: 0`, `left: 0` and `margin: 0` over the hidden style, as Base UI does.

### ARIA attributes

1. `sld-165` **sets aria-valuetext from getAriaValueText or format** (browser; covered)
   thumb. Upstream title: "forwards $attr to the input"; aria-label, aria-labelledby, aria-describedby and aria-valuetext reach the input.
2. `sld-166` **prefers getAriaValueText over a direct aria-valuetext prop** (browser; covered)
   thumb.
3. `sld-167` **formats aria-valuetext with en-US until hydrated, then with the runtime locale** (server, browser; covered)
   server, hydration (`brn-slider.hydration.spec.ts`). The server spec renders with the runtime locale set to `de-DE` and gets
   `en-US`; the hydration spec hydrates that markup and gets `de-DE`.

### prop: onKeyDown

1. `sld-168` **forwards key events that the slider does not handle** (browser; covered)
   thumb.
2. `sld-169` **forwards handled $key key events** (browser; covered)
   thumb.
3. `sld-170` **allows preventing the internal key handling** (browser; covered)
   thumb. The thumb listens for keys after the listeners of its template, so a `(keydown)` of the consumer runs first.
   Fails when the thumb handles the key in its own host listener.
   Limits: a listener that the consumer adds after the first render still runs after the slider's, and a key pressed
   before hydration is not replayed to the slider.
4. `sld-171` **does not commit NaN when more thumbs are rendered than values** (browser; covered)
   thumb.

### focus and blur

1. `sld-172` **single thumb** (browser; covered)
   thumb.
2. `sld-173` **multiple thumbs** (browser; covered)
   thumb.
3. `sld-174` **does not emit extra blur and focus events when restoring focus-visible** (browser; covered)
   thumb.
4. `sld-175` **forwards focus and blur to the input so `currentTarget` is the input** (react-only: the hidden input)
5. `sld-176` **does not commit field validation when moving focus between range thumbs** (browser; covered)
   thumb.
6. `sld-177` **commits field validation when focus moves from a thumb to an arbitrary Control child** (browser; covered)
   focus region. Only the thumbs count as the focus of the form control (`focusScope: 'registered'`, `thumb/SliderThumb.tsx:374-390`). `focusRegion: 'root'` in the config keeps the whole slider as the control, as 1.x did. Other focusable content inside a thumb counts as the thumb here, and leaving it touches the field; upstream listens on the input only. Several thumbs in the shadow root of one child cannot be told apart, so removing one can end the focus of another, and removing the focused one may not end its own unless the browser sends a `focusout`.

### change

1. `sld-178` **handles change events** (browser; covered)
   thumb. React's `onChange` of the range input is the DOM `input` event, which the test dispatches.
2. `sld-179` **does not change the value beyond min and max** (browser; covered)
   thumb.
3. `sld-180` **handles non-integer values** (browser; covered)
   thumb.

### prop: tabIndex

1. `sld-181` **does not apply tabIndex to the thumb element by default** (browser; covered)
   thumb.
2. `sld-182` **can be removed from the tab sequence** (browser; covered)
   thumb.

### prop: children

1. `sld-183` **renders the nested input as a sibling to children** (browser; covered)
   thumb.
2. `sld-184` **renders the nested input when using the short form render prop** (react-only: render prop)
3. `sld-185` **renders the nested input when using the long form render prop** (react-only: render prop)

### prop: inputRef

1. `sld-186` **can focus the input element** (browser; covered)
   thumb. `inputRef` is the thumb's public `input` view query.

### grab offset and stacking

1. `sld-187` **preserves the grab offset when dragging a vertical thumb** (browser; covered)
   thumb.
2. `sld-188` **relies on DOM order before any thumb is used** (browser; covered)
   thumb.
3. `sld-189` **keeps the most recently active thumb on top after focus moves away** (browser; covered)
   thumb.

### prop: thumbAlignment

`thumbAlignment` is `center`, `edge` or `edge-client-only`; edge positions come from the thumb and control sizes measured by ResizeObserver and kept in the model.

1. `sld-190` **positions edge-aligned thumbs (strict)** (browser; covered)
   thumb. Upstream title: "recomputes inset positions when the slider becomes visible (strict: $strict)". Angular has no strict mode; the case runs once.
2. `sld-191` **positions edge-aligned range thumbs (strict)** (browser; covered)
   thumb. Upstream title: "recomputes range inset positions when the slider becomes visible (strict: $strict)".
3. `sld-192` **recomputes inset positions when the control resizes** (browser; covered)
   thumb.
4. `sld-193` **recomputes inset positions when the value changes** (browser; covered)
   thumb.
5. `sld-194` **hides the thumb when min and max become equal** (browser; covered)
   thumb.
6. `sld-195` **positions thumbs for each orientation and direction** (browser; covered)
   edge. Upstream title: "moves the indicator end to a thumb that becomes the last thumb ($name)" (thumb/SliderThumb.test.tsx:970); both cases, with and without a resize.
7. `sld-196` **moves the indicator start to a thumb that becomes the first thumb** (browser; covered)
   edge. Thumbs tracked by value, so the first thumb is destroyed, as upstream keys them.
8. `sld-197` **disconnects its ResizeObserver when the slider unmounts during the mount measurement** (browser; covered)
   edge. Angular has no render function on the indicator: the test destroys the fixture inside the first ResizeObserver callback that shows the indicator, and checks every observer of the control is disconnected.
9. `sld-198` **after the control resizes** (browser; covered)
   edge. A later ResizeObserver reads the layout before paint; the slider's own ResizeObserver callback now renders the measured layout synchronously.
10. `sld-199` **after the slider is shown again** (browser; covered)
    edge, see sld-198 (thumb/SliderThumb.test.tsx:1213).

### positioning styles

1. `sld-200` **single thumb** (browser; covered)
   thumb.
2. `sld-201` **multiple thumbs** (browser; covered)
   thumb.
3. `sld-202` **prevents thumbs from passing each other when set to "none"** (browser; covered)
   thumb.
4. `sld-203` **pushes adjacent thumbs forward when set to "push"** (browser; covered)
   thumb.
5. `sld-204` **allows thumbs to swap when set to "swap"** (browser; covered)
   thumb.
6. `sld-205` **maintains minimum steps between values when swapping** (browser; covered)
   thumb.
7. `sld-206` **single thumb, controlled value changes externally** (browser; covered)
   thumb.
8. `sld-207` **multiple thumbs, controlled value changes externally** (browser; covered)
   thumb.
9. `sld-208` **thumb should not go out of bounds when the controlled value goes out of bounds** (browser; covered)
   thumb.

### server-side rendering

1. `sld-209` **single thumb on the server** (server, browser; covered)
   server, hydration. Upstream reads the computed `left` (30px in a 100px control); the hydration spec reads it from the
   served markup before Angular runs.
2. `sld-210` **renders the inline pre-hydration script for edge-aligned thumbs** (server; covered)
   server. On the server the control appends the script (with the `CSP_NONCE`) to its last thumb when the alignment is
   `edge`; ng-sld-17 runs the served script in a browser.
3. `sld-211` **renders a single pre-hydration script with the last thumb** (server; covered)
   server.
4. `sld-212` **multiple thumbs on the server** (server, browser; covered)
   server, hydration. Upstream reads the computed `left` (30px in a 100px control); the hydration spec reads it from the
   served markup before Angular runs.

## SliderTrack.test.tsx

1. `sld-213` **describeConformance in SliderTrack.test.tsx** (react-only: ref type and render prop)

## SliderValue.test.tsx

`brnSliderValue` is the Value.

1. `sld-214` **describeConformance in SliderValue.test.tsx** (react-only: ref type and render prop)
2. `sld-215` **renders a single value** (browser; covered)
   value.
3. `sld-216` **renders a range** (browser; covered)
   value.
4. `sld-217` **associates the output with every thumb input** (browser; covered)
   value.
5. `sld-218` **renders all thumb values** (browser; covered)
   value.
6. `sld-219` **recomputes the formatted output when the format option changes** (browser; covered)
   value.
7. `sld-220` **accepts a render function** (react-only: render function)
8. `sld-221` **hydrates directly inside Root without a mismatch, then uses the runtime locale** (server, browser; covered)
   server, hydration. The value part keeps its served node, Angular logs no error, and the text is in the runtime locale.
9. `sld-222` **hydrates inside a Suspense boundary without a mismatch, then uses the runtime locale** (react-only: React Suspense)

## utils/getPushedThumbValues.test.ts

Model helper `brnSliderPushed`, spec `model/brn-slider-numbers.spec.ts`.

1. `sld-223` **pushes the next thumb forward when moving past it** (model; covered)
2. `sld-224` **ensures minimum distance between thumbs while pushing forward** (model; covered)
3. `sld-225` **pushes previous thumbs backward when moving before them** (model; covered)
4. `sld-226` **pushes multiple thumbs in sequence** (model; covered)
5. `sld-227` **allows fractional minimum distances** (model; covered)
6. `sld-228` **restores pushed thumbs towards their initial value when space allows** (model; covered)

## utils/getSliderValue.test.ts

Model helper `brnSliderInputValue`, spec `model/brn-slider-numbers.spec.ts`.

1. `sld-229` **clamps a single value to the min/max range** (model; covered)
2. `sld-230` **does not let a thumb cross a neighbour whose value is 0** (model; covered)
3. `sld-231` **bounds a thumb between its real neighbours** (model; covered)
4. `sld-232` **leaves the outer edges unbounded by missing neighbours** (model; covered)

## utils/resolveThumbCollision.test.ts

Model helper `brnSliderCollision`, spec `model/brn-slider-numbers.spec.ts`.

1. `sld-233` **prevents thumbs from passing each other when behavior is "none"** (model; covered)
2. `sld-234` **pushes thumbs forward without cling when behavior is "push"** (model; covered)
3. `sld-235` **keeps pushed thumbs in place when moving backward in push mode** (model; covered)
4. `sld-236` **swaps thumbs when behavior is "swap"** (model; covered)
5. `sld-237` **maintains swap continuity with minimum steps when provided current and initial values** (model; covered)
6. `sld-238` **does not swap before reaching neighbour value with minimum steps** (model; covered)
7. `sld-239` **swaps once reaching the neighbour value with minimum steps** (model; covered)
8. `sld-240` **does not swap backward before reaching neighbour value with minimum steps** (model; covered)
9. `sld-241` **swaps backward once reaching the neighbour value with minimum steps** (model; covered)
10. `sld-242` **does not move the clamped neighbour when swapping across with minimum steps** (model; covered)
11. `sld-243` **uses current values when a controlled range grows during a swap interaction** (model; covered)
12. `sld-244` **returns a scalar when the live values shrink to one item during an interaction** (model; covered)

## utils/roundValueToStep.test.ts

Model helper `brnSliderRoundToStep`, spec `model/brn-slider-numbers.spec.ts`.

1. `sld-245` **preserves precision from the step origin** (model; covered)
2. `sld-246` **preserves decimal precision for steps greater than one** (model; covered)

# ng-primitives slider tests

`ngpSlider` has one value and `ngpRangeSlider` has `low` and `high`; ours is one slider whose value is a number or an array. Where Base UI and ng-primitives disagree, Base UI wins and the note records it. The range tests run with `thumbCollisionBehavior="swap"`, which gives ng-primitives' hand-off between thumbs.

## range-slider-component.test.ts

1. `ngsld-1` **renders two thumbs with the slider role and initial values** (browser; covered)
   ngp thumb.
2. `ngsld-2` **reflects custom min/max on the thumbs** (browser; covered)
   ngp range.
3. `ngsld-3` **updates the low thumb value with the keyboard** (browser; covered)
   ngp range.
4. `ngsld-4` **clamps the low thumb so it cannot cross the high thumb** (browser; covered)
   ngp range.
5. `ngsld-5` **marks the thumbs disabled and removes them from the tab order when disabled** (browser; covered)
   ngp range.
6. `ngsld-6` **supports vertical orientation** (browser; covered)
   ngp range.

## range-slider-forms.test.ts

### template-driven forms

1. `ngsld-7` **range: reflects the initial [(ngModel)] value** (browser; covered)
   ngp forms.
2. `ngsld-8` **range: binds with [(ngModel)] two-way when a thumb moves** (browser; covered)
   ngp forms.

### reactive forms

1. `ngsld-9` **range: reflects the initial form control value** (browser; covered)
   ngp forms.
2. `ngsld-10` **range: updates the form control when a thumb moves and the DOM on setValue** (browser; covered)
   ngp forms.
3. `ngsld-11` **range: reflects the disabled state from the form control** (browser; covered)
   ngp forms.
4. `ngsld-12` **range: does not respond to the keyboard while the form control is disabled** (browser; covered)
   ngp forms.
5. `ngsld-13` **range: marks the control as touched on focusout** (browser; covered)
   ngp forms.
6. `ngsld-14` **range: does not loop writeValue back through onChange (regression)** (browser; covered)
   ngp forms.

## range-slider-primitive.test.ts

### roles & attributes

1. `ngsld-15` **should initialize correctly with default values** (browser; covered)
   ngp range. A range without a value starts at `[min]` (Base UI defaultValue is min); ng-primitives starts a range at both ends.
2. `ngsld-16` **should have correct ARIA attributes on thumbs** (browser; covered)
   ngp thumb.

### value pair

1. `ngsld-17` **should update low value and emit lowChange event** (browser; covered)
   ngp range.
2. `ngsld-18` **should update high value and emit highChange event** (browser; covered)
   ngp range.
3. `ngsld-19` **should prevent low value from exceeding high value** (browser; covered)
   ngp range.
4. `ngsld-20` **should prevent high value from going below low value** (browser; covered)
   ngp range.
5. `ngsld-21` **should handle equal low and high values** (browser; covered)
   ngp range.

### keyboard

1. `ngsld-22` **should handle navigation with arrow keys** (browser; covered)
   ngp range.
2. `ngsld-23` **should handle Home and End keys** (browser; covered)
   ngp range.
3. `ngsld-24` **range: should increase the value on ArrowLeft in RTL** (browser; covered)
   ngp range.
4. `ngsld-25` **range: should decrease the value on ArrowRight in RTL** (browser; covered)
   ngp range.
5. `ngsld-26` **range: should increase the value on ArrowUp regardless of RTL** (browser; covered)
   ngp range.
6. `ngsld-27` **range: should decrease the value on ArrowDown regardless of RTL** (browser; covered)
   ngp range.
7. `ngsld-28` **range: should move to the minimum on Home regardless of RTL** (browser; covered)
   ngp range.
8. `ngsld-29` **range: should move to the maximum on End regardless of RTL (clamped to high)** (browser; covered)
   ngp range.
9. `ngsld-30` **should handle Shift modifier for larger steps** (browser; covered)
   ngp range.

### min/max/step

1. `ngsld-31` **should respect step value** (browser; covered)
   ngp range.
2. `ngsld-32` **should work with custom min/max values** (browser; covered)
   ngp range.
3. `ngsld-33` **should respect min and max value while stepping** (browser; covered)
   ngp range.
4. `ngsld-34` **should handle negative ranges** (browser; covered)
   ngp range.
5. `ngsld-35` **should handle decimal step values** (browser; covered)
   ngp range.

### orientation

1. `ngsld-36` **should reflect horizontal orientation attributes** (browser; covered)
   ngp range.
2. `ngsld-37` **should work correctly in vertical orientation** (browser; covered)
   ngp range.
3. `ngsld-38` **should handle vertical keyboard navigation** (browser; covered)
   ngp range.
4. `ngsld-39` **range: should invert thumb positions for vertical orientation (higher value = lower inset)** (browser; covered)
   ngp range. Base UI placement (`bottom`), see ngsld-128.
5. `ngsld-40` **should position range correctly for vertical orientation** (browser; covered)
   ngp range. Base UI placement (`bottom` and height), see ngsld-128.
6. `ngsld-41` **range: should set higher value when clicking near top of vertical track** (browser; covered)
   ngp range.
7. `ngsld-42` **range: should set lower value when clicking near bottom of vertical track** (browser; covered)
   ngp range.

### disabled

1. `ngsld-43` **should set data-disabled on the host when disabled from the first render** (browser; covered)
   ngp range.
2. `ngsld-44` **should set and remove data-disabled on the host when disabled changes** (browser; covered)
   ngp range.
3. `ngsld-45` **should respect disabled state** (browser; covered)
   ngp range.
4. `ngsld-46` **should not respond to interactions when disabled** (browser; covered)
   ngp range.
5. `ngsld-47` **range: should not focus thumb when clicking the track while disabled** (browser; covered)
   ngp range.

### track

1. `ngsld-48` **track: should have correct orientation attributes** (browser; covered)
   ngp range.
2. `ngsld-49` **should handle track clicks to move closest thumb** (browser; covered)
   ngp range.
3. `ngsld-50` **should move either thumb when clicking the track** (browser; covered)
   ngp range.
4. `ngsld-51` **range: should focus the closest thumb with mouse origin when clicking the track** (browser; covered)
   ngp range. No focus origin, see ngsld-136.
5. `ngsld-52` **range: should use touch focus origin when track is tapped** (browser; covered)
   Recorded difference. Upstream (range-slider-primitive.test.ts:767) focuses through the CDK `FocusMonitor` with
   origin `touch`. Ours has no `@angular/cdk` and no focus origin, as Base UI: the press focuses the thumb without
   `:focus-visible`. Fails when the press does not focus the thumb, and when it asks for a visible focus.
6. `ngsld-53` **range: should prevent mousedown default to preserve thumb focus after track click** (browser; covered)
   ngp range. The port presses the track before the `mousedown`, as a real click does: ours prevents it only after a press the
   slider took (ng-sld-13); ng-primitives prevents every primary `mousedown`.
7. `ngsld-54` **should respect step value when setting low value via pointer** (browser; covered)
   ngp range.
8. `ngsld-55` **should respect step value when setting high value via pointer** (browser; covered)
   ngp range.
9. `ngsld-56` **should move the low thumb with the pointer after pressing near it** (browser; covered)
   ngp range.
10. `ngsld-57` **should move the high thumb with the pointer after pressing near it** (browser; covered)
    ngp range.
11. `ngsld-58` **range: should stop following the pointer after pointerup** (browser; covered)
    ngp range.
12. `ngsld-59` **range: should stop following the pointer after pointercancel** (browser; covered)
    ngp range.
13. `ngsld-60` **range: should ignore moves from a different pointer** (browser; covered)
    ngp range.
14. `ngsld-61` **should move the high thumb when pressing above thumbs stacked at the minimum** (browser; covered)
    ngp range.
15. `ngsld-62` **should move the low thumb when pressing exactly on thumbs stacked at the maximum** (browser; covered)
    ngp range. Run with thumbCollisionBehavior="swap", which gives ng-primitives' hand-off between low and high.
16. `ngsld-63` **should move the low thumb when pressing exactly between separated thumbs** (browser; covered)
    ngp range. Recorded difference, Base UI wins: on a press exactly between two thumbs Base UI picks the later thumb, so the high thumb moves ([20, 50]); ng-primitives moves the low one.
17. `ngsld-64` **range: should ignore presses from a non-primary mouse button** (browser; covered)
    ngp range.
18. `ngsld-65` **should move the low thumb when pressing below thumbs stacked at the maximum** (browser; covered)
    ngp range. Run with thumbCollisionBehavior="swap".
19. `ngsld-66` **should keep dragging the low thumb up after pressing below stacked thumbs** (browser; covered)
    ngp range. Run with thumbCollisionBehavior="swap".
20. `ngsld-67` **should only drag the pressed thumb when the press lands on a thumb** (browser; covered)
    ngp range.

### range

1. `ngsld-68` **range: should have correct orientation attributes** (browser; covered)
   ngp range.
2. `ngsld-69` **should update visual representation when values change** (browser; covered)
   ngp range.

### thumbs

1. `ngsld-70` **should identify thumbs correctly as low and high** (browser; covered)
   ngp range.
2. `ngsld-71` **should handle pointer events for dragging** (browser; covered)
   1.x.
3. `ngsld-72` **range: should ignore pointermove from a different pointer during drag** (browser; covered)
   ngp range.

### grabbing a thumb

1. `ngsld-73` **range: should keep the point where the thumb was grabbed under the pointer** (browser; covered)
   ngp range.
2. `ngsld-74` **should drag the low thumb when pressing thumbs stacked at the maximum** (browser; covered)
   ngp range. Run with thumbCollisionBehavior="swap".
3. `ngsld-75` **should focus the low thumb when pressing thumbs stacked at the maximum** (browser; covered)
   ngp range.
4. `ngsld-76` **should keep focus on the pressed thumb when min and max are equal** (browser; covered)
   ngp range. Recorded difference, Base UI wins: Base UI walks down from a pressed thumb while the previous value is at max, so the low thumb gets the focus; ng-primitives keeps the high one.
5. `ngsld-77` **should drag the high thumb when pressing thumbs stacked at the minimum** (browser; covered)
   ngp range.
6. `ngsld-78` **should drag the high thumb when stacked mid-track thumbs are dragged up** (browser; covered)
   ngp range. Run with thumbCollisionBehavior="swap".
7. `ngsld-79` **should drag the low thumb when stacked mid-track thumbs are dragged down** (browser; covered)
   ngp range. Run with thumbCollisionBehavior="swap".
8. `ngsld-80` **should keep the low thumb after a hand-off when the next move reverses** (browser; covered)
   ngp range. Run with thumbCollisionBehavior="swap".

### thumb drag events

We have no `dragStart` or `dragEnd` outputs.

1. `ngsld-81` **should hand the drag events to the low thumb when stacked mid-track thumbs are dragged down** (browser; covered)
   Recorded difference. Upstream (range-slider-primitive.test.ts:1292) emits `dragStart` / `dragEnd`. Ours has no
   such outputs (decided): `data-dragging` marks a press, `valueChangeDetails` reports each change with its reason
   and `activeThumbIndex`, `valueCommittedDetails` ends one that changed the value. Ours pushes the low thumb along
   (`thumbCollisionBehavior` `push`, Base UI's default), so the drag stays with the pressed thumb. Fails when the
   default is `none`.
2. `ngsld-82` **should emit drag events on the thumb that moves when stacked at the maximum** (browser; covered)
   Recorded difference. Upstream (range-slider-primitive.test.ts:1318) emits `dragStart` / `dragEnd`. Ours has no
   such outputs (decided): `data-dragging` marks a press, `valueChangeDetails` reports each change with its reason
   and `activeThumbIndex`, `valueCommittedDetails` ends one that changed the value. The press goes to the low thumb
   there too. Fails when the press keeps the upper of two thumbs at the maximum.
3. `ngsld-83` **should emit dragStart and dragEnd on the low thumb when pressing near it** (browser; covered)
   covered through `valueChangeDetails` (reason and `activeThumbIndex`) and `valueCommittedDetails`; no `dragStart` / `dragEnd` outputs (the owner chose the reason-carrying details). The missing outputs are a recorded difference, see ngsld-87.
4. `ngsld-84` **should emit dragStart and dragEnd on the high thumb when pressing near it** (browser; covered)
   covered through `valueChangeDetails` (reason and `activeThumbIndex`) and `valueCommittedDetails`; no `dragStart` / `dragEnd` outputs (the owner chose the reason-carrying details). The missing outputs are a recorded difference, see ngsld-87.
5. `ngsld-85` **range: should emit dragStart before the value jumps to the press** (browser; covered)
   covered through `valueChangeDetails` (reason and `activeThumbIndex`) and `valueCommittedDetails`; no `dragStart` / `dragEnd` outputs (the owner chose the reason-carrying details). The missing outputs are a recorded difference, see ngsld-87.
6. `ngsld-86` **should emit dragStart only once when pressing directly on a thumb** (browser; covered)
   Recorded difference. Upstream (range-slider-primitive.test.ts:1388) emits `dragStart` / `dragEnd`. Ours has no
   such outputs (decided): `data-dragging` marks a press, `valueChangeDetails` reports each change with its reason
   and `activeThumbIndex`, `valueCommittedDetails` ends one that changed the value. Fails when the release does not
   commit.
7. `ngsld-87` **should emit dragStart when pointer down on low thumb** (browser; covered)
   Recorded difference. Upstream (range-slider-primitive.test.ts:1399) emits `dragStart` / `dragEnd`. Ours has no
   such outputs (decided): `data-dragging` marks a press, `valueChangeDetails` reports each change with its reason
   and `activeThumbIndex`, `valueCommittedDetails` ends one that changed the value. Fails when the thumb gets a
   `dragStart` output, and when `data-dragging` is not set.
8. `ngsld-88` **should emit dragEnd when pointer up after pointer down on low thumb** (browser; covered)
   Recorded difference. Upstream (range-slider-primitive.test.ts:1411) emits `dragStart` / `dragEnd`. Ours has no
   such outputs (decided): `data-dragging` marks a press, `valueChangeDetails` reports each change with its reason
   and `activeThumbIndex`, `valueCommittedDetails` ends one that changed the value. Fails when a press without a
   change commits, and when the release does not end the gesture.
9. `ngsld-89` **should emit dragStart when pointer down on high thumb** (browser; covered)
   Recorded difference. Upstream (range-slider-primitive.test.ts:1422) emits `dragStart` / `dragEnd`. Ours has no
   such outputs (decided): `data-dragging` marks a press, `valueChangeDetails` reports each change with its reason
   and `activeThumbIndex`, `valueCommittedDetails` ends one that changed the value. Fails when the thumb gets a
   `dragStart` output, and when `data-dragging` is not set.
10. `ngsld-90` **should emit dragEnd when pointer up after pointer down on high thumb** (browser; covered)
    Recorded difference. Upstream (range-slider-primitive.test.ts:1434) emits `dragStart` / `dragEnd`. Ours has no
    such outputs (decided): `data-dragging` marks a press, `valueChangeDetails` reports each change with its reason
    and `activeThumbIndex`, `valueCommittedDetails` ends one that changed the value. Fails when a press without a
    change commits, and when the release does not end the gesture.
11. `ngsld-91` **range: should not emit drag events when slider is disabled** (browser; covered)
    covered through `valueChangeDetails` (reason and `activeThumbIndex`) and `valueCommittedDetails`; no `dragStart` / `dragEnd` outputs (the owner chose the reason-carrying details). The missing outputs are a recorded difference, see ngsld-87.
12. `ngsld-92` **should emit events independently for each thumb** (browser; covered)
    Recorded difference. Upstream (range-slider-primitive.test.ts:1460) emits `dragStart` / `dragEnd`. Ours has no
    such outputs (decided): `data-dragging` marks a press, `valueChangeDetails` reports each change with its reason
    and `activeThumbIndex`, `valueCommittedDetails` ends one that changed the value. Fails when the release does not
    commit.
13. `ngsld-93` **range: should ignore pointerup from a different pointer during drag** (browser; covered)
    ngp range.
14. `ngsld-94` **range: should ignore pointercancel from a different pointer during drag** (browser; covered)
    ngp range.
15. `ngsld-95` **should focus the low thumb with mouse origin on pointerdown** (browser; covered)
    ngp range. No focus origin, see ngsld-136.
16. `ngsld-96` **should focus the high thumb with mouse origin on pointerdown** (browser; covered)
    ngp range. No focus origin, see ngsld-136.
17. `ngsld-97` **range: should not focus the thumb on pointerdown when disabled** (browser; covered)
    ngp range.

### controlled mode (no round-trip)

1. `ngsld-98` **should emit lowChange but not move the thumb when the parent does not update the binding** (browser; covered)
   ngp range.

### defaultValue (uncontrolled)

1. `ngsld-99` **should start from the default low/high and let interaction move a thumb** (browser; covered)
   ngp range.
2. `ngsld-100` **should fall back to the declared defaults when the default bindings are explicitly undefined** (browser; covered)
   ngp thumb.

## range-slider-signal-forms.test.ts

1. `ngsld-101` **range: reflects the initial field value** (browser; covered)
   ngp forms.
2. `ngsld-102` **range: updates the model when a thumb moves and the DOM on a model change** (browser; covered)
   ngp forms.
3. `ngsld-103` **range: reflects the disabled state from the field** (browser; covered)
   ngp forms.
4. `ngsld-104` **range: does not respond to the keyboard while the field is disabled** (browser; covered)
   ngp forms.
5. `ngsld-105` **range: marks the field as touched on focusout** (browser; covered)
   ngp forms.
6. `ngsld-106` **range: reports validation errors from the field** (browser; covered)
   ngp forms.

## slider-component.test.ts

1. `ngsld-107` **renders a thumb with the correct slider ARIA** (browser; covered)
   ngp.
2. `ngsld-108` **forwards aria-label onto the thumb** (browser; covered)
   ngp thumb.
3. `ngsld-109` **increments the value with the ArrowRight key** (browser; covered)
   ngp thumb.
4. `ngsld-110` **does not change the value with the keyboard when disabled** (browser; covered)
   ngp.

## slider-forms.test.ts

### template-driven forms

1. `ngsld-111` **reflects the initial [(ngModel)] value** (browser; covered)
   ngp forms.
2. `ngsld-112` **binds with [(ngModel)] two-way on keyboard interaction** (browser; covered)
   ngp forms.

### reactive forms

1. `ngsld-113` **reflects the initial form control value** (browser; covered)
   ngp forms.
2. `ngsld-114` **updates the form control on keyboard and the DOM on setValue** (browser; covered)
   ngp forms.
3. `ngsld-115` **reflects the disabled state from the form control** (browser; covered)
   ngp forms.
4. `ngsld-116` **does not change value with the keyboard while disabled** (browser; covered)
   ngp forms.
5. `ngsld-117` **marks the control as touched on focusout** (browser; covered)
   ngp forms.
6. `ngsld-118` **does not loop writeValue back through onChange (regression)** (browser; covered)
   ngp forms.

## slider-primitive.test.ts

1. `ngsld-119` **should render with generated id and orientation** (browser; covered)
   ngp.
2. `ngsld-120` **should respect disabled state (attributes and interactions)** (browser; covered)
   ngp.
3. `ngsld-121` **should adjust value with keyboard on thumb** (browser; covered)
   ngp.

### keyboard navigation (RTL)

1. `ngsld-122` **should increase the value on ArrowLeft in RTL** (browser; covered)
   ngp.
2. `ngsld-123` **should decrease the value on ArrowRight in RTL** (browser; covered)
   ngp.
3. `ngsld-124` **should increase the value on ArrowUp regardless of RTL** (browser; covered)
   ngp.
4. `ngsld-125` **should decrease the value on ArrowDown regardless of RTL** (browser; covered)
   ngp.
5. `ngsld-126` **should move to the minimum on Home regardless of RTL** (browser; covered)
   ngp.
6. `ngsld-127` **should move to the maximum on End regardless of RTL** (browser; covered)
   ngp.

### layout and pointer

1. `ngsld-128` **should render vertical orientation styles** (browser; covered)
   ngp. Recorded difference, Base UI wins: a vertical thumb is placed with `bottom: <value>%` (Base UI), not ng-primitives' `inset-block-start: <100 - value>%`.
2. `ngsld-129` **should invert thumb position for vertical orientation (higher value = lower inset)** (browser; covered)
   ngp. Base UI placement (`bottom`), see ngsld-128.
3. `ngsld-130` **should position thumb at top (0% inset) for max value in vertical orientation** (browser; covered)
   ngp. Base UI placement (`bottom`), see ngsld-128.
4. `ngsld-131` **should position thumb at bottom (100% inset) for min value in vertical orientation** (browser; covered)
   ngp. Base UI placement (`bottom`), see ngsld-128.
5. `ngsld-132` **should anchor range at bottom with inset-block-end and correct height for vertical orientation** (browser; covered)
   ngp. Base UI placement: the indicator is anchored with `bottom: 0` and its height, see ngsld-128.
6. `ngsld-133` **should set higher value when clicking near top of vertical track** (browser; covered)
   ngp.
7. `ngsld-134` **should set lower value when clicking near bottom of vertical track** (browser; covered)
   ngp.
8. `ngsld-135` **should respect step value when adjusting with keyboard** (browser; covered)
   ngp.
9. `ngsld-136` **should focus the thumb with mouse origin when clicking the track** (browser; covered)
   ngp. No focus origin: the press focuses the thumb without focus-visible, which is what a mouse origin shows.
10. `ngsld-137` **should use touch focus origin when track is tapped** (browser; covered)
    Recorded difference. Upstream (slider-primitive.test.ts:368) focuses through the CDK `FocusMonitor` with origin
    `touch`. Ours has no `@angular/cdk` and no focus origin, as Base UI: the press focuses the thumb without
    `:focus-visible`. Fails when the press does not focus the thumb, and when it asks for a visible focus.
11. `ngsld-138` **should allow arrow key interaction after clicking the track** (browser; covered)
    ngp.
12. `ngsld-139` **should prevent mousedown default to preserve thumb focus after track click** (browser; covered)
    ngp. The port presses the track first, see ngsld-53.
13. `ngsld-140` **should not focus the thumb when clicking the track while disabled** (browser; covered)
    ngp.
14. `ngsld-141` **should respect step value when setting value via pointer** (browser; covered)
    ngp.

### dragging from the track

1. `ngsld-142` **should jump to the press position and follow the pointer while held** (browser; covered)
   ngp.
2. `ngsld-143` **should stop following the pointer after pointerup** (browser; covered)
   ngp.
3. `ngsld-144` **should stop following the pointer after pointercancel** (browser; covered)
   ngp.
4. `ngsld-145` **should ignore moves from a different pointer** (browser; covered)
   ngp.
5. `ngsld-146` **should clamp to the track bounds while dragging** (browser; covered)
   ngp.
6. `ngsld-147` **should ignore presses from a non-primary mouse button** (browser; covered)
   ngp.
7. `ngsld-148` **should not drag when disabled** (browser; covered)
   ngp.

### controlled mode (no round-trip)

1. `ngsld-149` **should emit valueChange but not update the DOM when the parent does not update the binding** (browser; covered)
   ngp.

### two-way binding

1. `ngsld-150` **should round-trip a two-way binding and move the thumb on interaction** (browser; covered)
   ngp.

### defaultValue (uncontrolled)

1. `ngsld-151` **should start from the default value and let interaction override it** (browser; covered)
   ngp.
2. `ngsld-152` **should prefer a controlled value over the default value** (browser; covered)
   ngp.
3. `ngsld-153` **should stay uncontrolled when the value binding is explicitly undefined** (browser; covered)
   ngp.
4. `ngsld-154` **should fall back to the declared default when defaultValue is explicitly undefined** (browser; covered)
   ngp.

## slider-signal-forms.test.ts

1. `ngsld-155` **reflects the initial field value** (browser; covered)
   ngp forms.
2. `ngsld-156` **updates the model on keyboard and the DOM on a model change** (browser; covered)
   ngp forms.
3. `ngsld-157` **reflects the disabled state from the field** (browser; covered)
   ngp forms.
4. `ngsld-158` **does not change value with the keyboard while the field is disabled** (browser; covered)
   ngp forms.
5. `ngsld-159` **marks the field as touched on focusout** (browser; covered)
   ngp forms.
6. `ngsld-160` **reports validation errors from the field** (browser; covered)
   ngp forms.

## slider-state.test.ts

1. `ngsld-161` **should move focus to the thumb when focusThumb is called** (browser; covered)
   Recorded difference. Upstream (slider-state.test.ts:43) has a `focusThumb` method on the slider state. Base UI
   has none and neither has ours: an app focuses the thumb's `input()`. Fails when the root gets a `focusThumb`
   method.
2. `ngsld-162` **should set data-press on the thumb while it is pressed** (browser; covered)
   Recorded difference. Upstream (slider-state.test.ts:54) sets `data-press`. Ours sets Base UI's `data-dragging` on
   every part while a pointer presses a thumb. Fails when the thumb gets `data-press`, and when `data-dragging` is not set.
3. `ngsld-163` **should move focus to the requested thumb when focusThumb is called** (browser; covered)
   Recorded difference. Upstream (slider-state.test.ts:69) has a `focusThumb` method on the slider state. Base UI
   has none and neither has ours: an app focuses the thumb's `input()`. Fails when the root gets a `focusThumb`
   method.

## slider-thumb.test.ts

We have no `dragStart` or `dragEnd` outputs.

1. `ngsld-164` **should emit dragStart when pointer down on thumb** (browser; covered)
   Recorded difference. Upstream (slider-thumb.test.ts:29) emits `dragStart` / `dragEnd`. Ours has no such outputs
   (decided): `data-dragging` marks a press, `valueChangeDetails` reports each change with its reason and
   `activeThumbIndex`, `valueCommittedDetails` ends one that changed the value. Fails when the thumb gets a
   `dragStart` output, and when `data-dragging` is not set.
2. `ngsld-165` **should emit dragStart before the value jumps to a track press** (browser; covered)
   covered through `valueChangeDetails` (reason and `activeThumbIndex`) and `valueCommittedDetails`; no `dragStart` / `dragEnd` outputs (the owner chose the reason-carrying details). The missing outputs are a recorded difference, see ngsld-87.
3. `ngsld-166` **should emit dragEnd when pointer up after pointer down** (browser; covered)
   Recorded difference. Upstream (slider-thumb.test.ts:80) emits `dragStart` / `dragEnd`. Ours has no such outputs
   (decided): `data-dragging` marks a press, `valueChangeDetails` reports each change with its reason and
   `activeThumbIndex`, `valueCommittedDetails` ends one that changed the value. Fails when a press without a change
   commits, and when the release does not end the gesture.
4. `ngsld-167` **should emit dragEnd when pointer cancel after pointer down** (browser; covered)
   Recorded difference. Upstream (slider-thumb.test.ts:98) emits `dragStart` / `dragEnd`. Ours has no such outputs
   (decided): `data-dragging` marks a press, `valueChangeDetails` reports each change with its reason and
   `activeThumbIndex`, `valueCommittedDetails` ends one that changed the value. Fails when a press without a change
   commits, and when the release does not end the gesture.
5. `ngsld-168` **should not emit dragStart when slider is disabled** (browser; covered)
   covered through `valueChangeDetails` (reason and `activeThumbIndex`) and `valueCommittedDetails`; no `dragStart` / `dragEnd` outputs (the owner chose the reason-carrying details). The missing outputs are a recorded difference, see ngsld-87.
6. `ngsld-169` **should emit both events during a complete drag operation** (browser; covered)
   covered through `valueChangeDetails` (reason and `activeThumbIndex`) and `valueCommittedDetails`; no `dragStart` / `dragEnd` outputs (the owner chose the reason-carrying details). The missing outputs are a recorded difference, see ngsld-87.
7. `ngsld-170` **should ignore pointermove from a different pointer during drag** (browser; covered)
   ngp thumb.
8. `ngsld-171` **should ignore pointerup from a different pointer during drag** (browser; covered)
   ngp thumb.
9. `ngsld-172` **should ignore pointercancel from a different pointer during drag** (browser; covered)
   ngp thumb.
10. `ngsld-173` **should focus the thumb with mouse origin on pointerdown** (browser; covered)
    ngp thumb. No focus origin, see ngsld-136.
11. `ngsld-174` **should focus the thumb with touch origin on touch pointerdown** (browser; covered)
    Recorded difference. Upstream (slider-thumb.test.ts:328) focuses through the CDK `FocusMonitor` with origin
    `touch`. Ours has no `@angular/cdk` and no focus origin, as Base UI: the press focuses the thumb without
    `:focus-visible`. Fails when the press does not focus the thumb, and when it asks for a visible focus.
12. `ngsld-175` **should not focus the thumb on pointerdown when disabled** (browser; covered)
    ngp thumb.
13. `ngsld-176` **should emit dragStart on the thumb when the track is pressed** (browser; covered)
    covered through `valueChangeDetails` (reason and `activeThumbIndex`) and `valueCommittedDetails`; no `dragStart` / `dragEnd` outputs (the owner chose the reason-carrying details). The missing outputs are a recorded difference, see ngsld-87.
14. `ngsld-177` **should emit dragEnd on the thumb when the pointer is released** (browser; covered)
    covered through `valueChangeDetails` (reason and `activeThumbIndex`) and `valueCommittedDetails`; no `dragStart` / `dragEnd` outputs (the owner chose the reason-carrying details). The missing outputs are a recorded difference, see ngsld-87.
15. `ngsld-178` **should emit dragEnd on the thumb when the pointer is cancelled** (browser; covered)
    covered through `valueChangeDetails` (reason and `activeThumbIndex`) and `valueCommittedDetails`; no `dragStart` / `dragEnd` outputs (the owner chose the reason-carrying details). The missing outputs are a recorded difference, see ngsld-87.
16. `ngsld-179` **should keep the point where the thumb was grabbed under the pointer** (browser; covered)
    ngp thumb.
17. `ngsld-180` **should use the grab offset vertically** (browser; covered)
    ngp thumb.

# Our own Angular traces

1. `ng-sld-1` **a slider without a value starts at min** (browser; covered)
   1.x.
2. `ng-sld-2` **a value from the form outside min and max stays in the form and the thumb is clamped** (browser; covered)
   1.x.
3. `ng-sld-3` **a value set from outside through ngModel moves the thumb** (browser; covered)
   1.x.
4. `ng-sld-4` **a value at min or max through ngModel is kept** (browser; covered)
   1.x.
5. `ng-sld-5` **a value set from outside through a reactive form moves the thumb** (browser; covered)
   1.x.
6. `ng-sld-6` **each thumb without a label is named by its position** (browser; covered)
   Recorded difference (Base UI wins). 1.x writes an aria-label by position. Ours writes Base UI's `aria-valuetext`, "<value> start
   range" / "end range" (sld-36; migration slider-1x:positional-labels). Fails without the positional value text.
7. `ng-sld-7` **the slider is aria-invalid when its form control is invalid** (browser; covered)
   1.x.
8. `ng-sld-8` **draggableRange drags the whole range by its range part** (browser; covered)
   range-drag. In 2.x this is `rangeDrag="range"`, off by default; Base UI has no range drag (migration
   slider-1x:draggable-range).
9. `ng-sld-9` **draggableRangeOnly drags every thumb together** (browser; covered)
   range-drag. In 2.x this is `rangeDrag="only"` (migration slider-1x:draggable-range).
10. `ng-sld-10` **inverted fills from the other end** (browser; covered)
    inverted. `inverted` is off by default; Base UI has none (migration slider-1x:inverted).
11. `ng-sld-11` **ticks are rendered when showTicks is set** (browser; covered)
    Recorded difference (Base UI wins). 1.x renders the ticks. Base UI has no tick part, its docs render the marks in the app
    (docs, slider/page.mdx:107), and so does ours (migration slider-1x:ticks). Fails when the control renders an
    element of its own.
12. `ng-sld-12` **a second press during a drag commits the first drag and releases its pointer** (browser; covered)
    commit. Base UI starts the new press over the old one; ours ends the old gesture first, as `pointercancel` does.
13. `ng-sld-13` **prevents the mousedown default only after a press the slider takes** (browser; covered)
    commit. The control keeps the focus on the thumb by preventing `mousedown`, but only while the model holds a press.
14. `ng-sld-14` **reads the direction of an rtl ancestor for both the layout and the pointer** (browser; covered)
    root. The direction is the `dir` input (also bound as the `dir` attribute), then `BRN_TEXT_DIRECTION`, then the
    direction measured on the root after the first render, then `ltr`; layout and interaction read the same one.
15. `ng-sld-15` **keeps the focused thumb on top after an earlier thumb is removed** (browser; covered)
    thumb. Removing a thumb shifts the stored active, last used and pressed thumb indexes.
16. `ng-sld-16` **places an edge-aligned thumb by the size along the new orientation** (browser; covered)
    thumb. The model keeps the measured width and height of the control and each thumb and picks one by the orientation.
17. `ng-sld-17` **places and shows a served edge-aligned thumb before hydration** (browser; covered)
    hydration. The served pre-hydration script gives the edge-aligned thumbs and the indicator their position and removes
    `visibility: hidden` before Angular runs (review S6: `hlm-slider` is edge-aligned by default).
18. `ng-sld-18` **a repeated press with the same pointer keeps one document watch** (browser; covered)
    commit. A press by the pointer that already holds the gesture (a mouse after a lost `pointerup`) adds no second watch,
    so each document event reaches the model once.

## 1.x

Every 1.x test of the slider, once, under its spec file, with its title word for word. A trace is done when a test of the rewrite carries its id (`1.x`, with the value as a number for one thumb, migration slider-1x:value-shape), or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

<!-- prettier-ignore -->
### libs/brain/slider/src/lib/__tests__/brn-slider-accessibility.spec.ts

1. `old-sld-1` **should forward aria-labelledby from slider to thumb** (browser; covered)
   1.x.
2. `old-sld-2` **should forward aria-label from slider to thumb** (browser; breaking slider-1x:aria-label-thumb)
3. `old-sld-3` **should generate default positional aria-labels for multiple thumbs** (browser; breaking slider-1x:positional-labels)
4. `old-sld-4` **should not set aria-labelledby when not provided** (browser; covered)
   1.x.
5. `old-sld-5` **should generate unique IDs for multiple slider instances** (browser; covered)
   1.x.

<!-- prettier-ignore -->
### libs/brain/slider/src/lib/__tests__/brn-slider-reactive-form.spec.ts

1. `old-sld-6` **should reflect correct initial values** (browser; covered)
   1.x.
2. `old-sld-7` **should update correctly when selecting a value within bounds** (browser; covered)
   1.x.
3. `old-sld-8` **should clamp thumb to min when selecting a value below min** (browser; covered)
   1.x.
4. `old-sld-9` **should clamp thumb to max when selecting a value above max** (browser; covered)
   1.x.
5. `old-sld-10` **should update via button click and clamp thumb accordingly** (browser; covered)
   1.x.

<!-- prettier-ignore -->
### libs/brain/slider/src/lib/__tests__/brn-slider-template-driven-form.spec.ts

1. `old-sld-11` **should default to 0 when no initial value is provided** (browser; covered)
   1.x.
2. `old-sld-12` **should handle initial value within bounds** (browser; covered)
   1.x.
3. `old-sld-13` **should clamp thumb if initial value is below min** (browser; covered)
   1.x.
4. `old-sld-14` **should clamp thumb if initial value is above max** (browser; covered)
   1.x.
5. `old-sld-15` **should update correctly when selecting a value within bounds** (browser; covered)
   1.x.
6. `old-sld-16` **should clamp thumb to min when selecting a value below min** (browser; covered)
   1.x.
7. `old-sld-17` **should clamp thumb to max when selecting a value above max** (browser; covered)
   1.x.
8. `old-sld-18` **should update via button click and clamp thumb accordingly** (browser; covered)
   1.x.
9. `old-sld-19` **should correctly handle value exactly at min (0)** (browser; covered)
   1.x.
10. `old-sld-20` **should correctly handle value exactly at max (100)** (browser; covered)
    1.x.

<!-- prettier-ignore -->
### libs/helm/slider/src/lib/__tests__/hlm-slider-form.spec.ts

1. `old-sld-21` **marks slider aria-invalid when control invalid** (browser; covered)
   1.x.

### apps/ui-e2e/src/slider/slider.manual.spec.ts

1. `old-sld-22` **should allow dragging to change the value** (browser; covered)
   1.x.
2. `old-sld-23` **should support keyboard interactions** (browser; covered)
   1.x.
3. `old-sld-24` **should drag the whole range when draggableRange is enabled** (browser; breaking slider-1x:draggable-range)
4. `old-sld-25` **should drag all thumbs together when draggableRangeOnly is enabled** (browser; breaking slider-1x:draggable-range)

### apps/ui-e2e/src/slider/slider.spec.ts

1. `old-sld-26` **should render the slider with the correct initial value** (browser; covered)
   1.x.

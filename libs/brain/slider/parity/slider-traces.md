# Slider traces

Sources, each test listed once:

- Base UI `packages/react/src/slider`, commit 37df60d (v1.10.0). Ids `sld-<n>`.
- ng-primitives `packages/ng-primitives/slider`, commit 9c4c57d. Ids `ngsld-<n>`. Its single slider (`ngpSlider`) and its range slider (`ngpRangeSlider`) are both listed; ours is one slider with any number of thumbs.
- Our own Angular traces: ids `ng-sld-<n>`.
- 1.x tests of the slider, commit 1018df53. Ids `old-sld-<n>`, in the last part.

The slider (`libs/brain/slider`) is the `brnSlider` directive with `brnSliderTrack`, `brnSliderRange`, `brnSliderThumb` and `brnSliderTick` parts. Its value is always a `number[]`, one entry per thumb; the `value` input is also the start value (a `linkedSignal`), and `valueChange` reports every change. It has `min`, `max`, `step`, `minStepsBetweenThumbs`, `maxStepsBetweenThumbs`, `preventStepOverThumb`, `orientation`, `inverted`, `disabled`, `draggableRange`, `draggableRangeOnly` and tick inputs, and it reads the text direction from `Directionality`. The thumb is the element with `role="slider"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and `aria-orientation`; it handles Arrow keys, Page Up and Page Down, Home and End, and Shift for ten steps. A press on the track moves the closest thumb and focuses it; a drag uses pointer capture. It is a `ControlValueAccessor` and gets its form state from `BrnFieldControl`. There is no hidden native input, so no native form submission or validation; there is no `onValueCommitted`, no change reason, no `aria-valuetext`, no `format` or `locale`, no `largeStep` input, no `data-dragging`, no grab offset, no thumb alignment, and no Label or Value part.

Each note holds the layer and one status:

- **covered**: a spartan test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. When ours behaves differently, the note says so.
- **missing feature**: upstream has an API or behaviour we do not have.
- **react-only**: the test is about React (render props, refs, `inputRef`, React SSR and hydration). Out of the total.
- **not applicable**: the behaviour belongs to another part of the stack in Angular. Out of the total.

Every test here is a browser test.

Spec files: `brain a11y` is `libs/brain/slider/src/lib/__tests__/brn-slider-accessibility.spec.ts`, `brain reactive` is `libs/brain/slider/src/lib/__tests__/brn-slider-reactive-form.spec.ts`, `brain ngModel` is `libs/brain/slider/src/lib/__tests__/brn-slider-template-driven-form.spec.ts`, `helm form` is `libs/helm/slider/src/lib/__tests__/hlm-slider-form.spec.ts`, `e2e` is `apps/ui-e2e/src/slider/slider.spec.ts`, `e2e manual` is `apps/ui-e2e/src/slider/slider.manual.spec.ts`.

A family (`it.each`, `describe.each`) is one line. The Base UI keyboard tests run in four `describe.each` blocks (left to right and right to left, horizontal and vertical); each test inside is one line for all four.

# Base UI slider tests

## SliderControl.test.tsx

Our track is the Control.

1. `sld-1` **describeConformance in SliderControl.test.tsx** (react-only: ref type and render prop)
2. `sld-2` **does not apply a tabIndex by default** (browser; gap)
   The track has no `tabindex`; no test reads it.
3. `sld-3` **throws a descriptive error when rendered outside Slider.Root** (browser; gap)
   The track injects the slider without `optional`, so Angular throws NG0201; no test.
4. `sld-4` **moves the first of several thumbs stacked at the maximum** (browser; gap)
   A press picks the first of equally close thumbs; no test.
5. `sld-5` **clears the grabbed offset when swapping to a thumb that is not rendered** (browser; missing feature)
   We have no grab offset.
6. `sld-6` **ignores a drag when collision behavior cannot satisfy the minimum distance** (browser; gap)
   `minStepsBetweenThumbs` refuses a move that breaks the gap; no test.
7. `sld-7` **resolves a press on the thumb inside the control (horizontal, vertical)** (browser; gap)
8. `sld-8` **preserves single-element array values on track press** (browser; gap)
   Our value is always an array; no test presses the track.
9. `sld-9` **releases pointer capture when the interaction ends** (browser; gap)
   The track releases the capture on `pointerup`; no test.
10. `sld-10` **degrades safely when a custom render function drops the control ref** (react-only: render function and ref)
11. `sld-11` **handles touch interactions that originate on a text node** (browser; gap)
    Touch goes through pointer events; no test.
12. `sld-12` **ignores touch interactions when no thumbs are composed** (browser; gap)
13. `sld-13` **ignores %s from another finger during a touch drag** (browser; gap)
    Pointer capture ties a drag to one pointer; no test.
14. `sld-14` **ends a cancelled %s drag after disabling and re-enabling during a touch drag** (browser; gap)
15. `sld-15` **commits and ends a %s drag on pointercancel** (browser; missing feature)
    We have no `onValueCommitted`, and no `pointercancel` handler.
16. `sld-16` **keeps a touch drag going after pointercancel and commits and ends it on touchcancel** (browser; missing feature)
17. `sld-17` **does not resurrect a removed thumb value when the range shrinks mid-drag** (browser; gap)
18. `sld-18` **does not commit a stale value when the range shrinks mid-drag and the pressed thumb stays valid** (browser; missing feature)
    We have no `onValueCommitted`.
19. `sld-19` **clears cached interaction state when the controlled range grows mid-drag** (browser; gap)

## SliderIndicator.test.tsx

Our range is the Indicator.

1. `sld-20` **describeConformance in SliderIndicator.test.tsx** (react-only: ref type and render prop)
2. `sld-21` **preserves keyboard and indicator parity for $axis $alignment $valueShape sliders** (browser; gap)
   The range follows the thumbs in both directions and orientations; no test reads its position. We have no edge alignment.

## SliderLabel.test.tsx

We have no Label part. `aria-labelledby` on the slider is passed to every thumb.

1. `sld-22` **describeConformance in SliderLabel.test.tsx** (react-only: ref type and render prop)
2. `sld-23` **focuses the registered thumb when composed within a Field** (browser; missing feature)
   We have no Label part.
3. `sld-24` **focuses the thumb in its shadow root when the outer document has a matching ID** (browser; missing feature)
4. `sld-25` **focuses a thumb in the light DOM from a label in a shadow root** (browser; missing feature)
5. `sld-26` **does not throw when the label is clicked in a detached React root** (react-only: detached React root)
6. `sld-27` **does nothing when a Field slider has no thumb to focus** (browser; missing feature)
7. `sld-28` **labels the thumb with the id of the render element** (react-only: render prop)
8. `sld-29` **does not reference a missing id when the render element removes it** (react-only: render prop)

## SliderRoot.test.tsx

1. `sld-30` **describeConformance in SliderRoot.test.tsx** (react-only: ref type and render prop)
2. `sld-31` **warns when max is not greater than min** (browser; missing feature)
   Ours does not warn.
3. `sld-32` **does not link Slider.Label before hydration** (react-only: React SSR hydration)
4. `sld-33` **should not break when initial value is out of range** (browser; covered)
   brain ngModel: "should clamp thumb if initial value is above max".

### ARIA attributes

1. `sld-34` **has the correct aria attributes** (browser; covered)
   brain reactive: "should reflect correct initial values".
2. `sld-35` **should update aria-valuenow** (browser; covered)
   brain reactive: "should update correctly when selecting a value within bounds".
3. `sld-36` **should set default aria-valuetext on range slider thumbs** (browser; gap)
   Ours sets no `aria-valuetext`; each thumb gets the name "Value 1 of 2" through `aria-label` (brain a11y).

### rtl

1. `sld-37` **should handle RTL** (browser; gap)
   The slider reads `Directionality` and fills from the right; no test runs right to left.

### prop: disabled

1. `sld-38` **should render data-disabled on all subcomponents** (browser; gap)
   The root, the track and the thumbs get `data-disabled`; no test.
2. `sld-39` **explicitly blurs the focused thumb when disabled** (browser; gap)
   A disabled thumb gets `tabindex="-1"` but is not blurred.
3. `sld-40` **should not respond to drag events after becoming disabled** (browser; gap)
4. `sld-41` **should not respond to drag events if disabled** (browser; gap)
5. `sld-42` **does not drag a thumb disabled via the `disabled` prop** (browser; missing feature)
   A thumb has no `disabled` input of its own.
6. `sld-43` **does not drag a disabled thumb with touch events** (browser; missing feature)
7. `sld-44` **does not change a single disabled thumb when pressing the track** (browser; missing feature)
8. `sld-45` **does not select a disabled thumb when pressing the track** (browser; missing feature)

### prop: orientation

1. `sld-46` **sets the `aria-orientation` attribute** (browser; gap)
   Each thumb gets `aria-orientation`; no test.
2. `sld-47` **sets the data-orientation attribute** (browser; gap)
3. `sld-48` **does not set the orientation via appearance for WebKit browsers** (react-only: style of the hidden range input)
4. `sld-49` **should report the right position** (browser; gap)

### prop: step

1. `sld-50` **supports non-integer values** (browser; gap)
   Values round to the decimals of `step`; no test.
2. `sld-51` **should round value to step precision** (browser; gap)
3. `sld-52` **should not fail to round value to step precision when step is very small** (browser; gap)
   Ours counts decimals from the text of the step, which is wrong for `1e-7`.
4. `sld-53` **should not fail to round value to step precision when step is very small and negative** (browser; gap)

### prop: max

1. `sld-54` **sets the max attribute on the input** (browser; covered)
   brain reactive: "should reflect correct initial values". Ours is `aria-valuemax` on the thumb; we have no input.
2. `sld-55` **should not go more than the max** (browser; covered)
   e2e manual: "should support keyboard interactions". End stops at 100.
3. `sld-56` **should reach right edge value** (browser; gap)

### prop: min

1. `sld-57` **sets the min attribute on the input** (browser; covered)
   brain ngModel: "should handle initial value within bounds". Ours is `aria-valuemin` on the thumb.
2. `sld-58` **should use min as the step origin** (browser; gap)
   Steps count from `min`; no test.
3. `sld-59` **should not go less than the min** (browser; covered)
   e2e manual: "should support keyboard interactions". Home stops at 0.
4. `sld-60` **clamps range values that fall outside the min and max bounds** (browser; covered)
   brain reactive: "should clamp thumb to min when selecting a value below min".

### prop: minStepsBetweenValues

1. `sld-61` **should enforce a minimum difference between range slider values** (browser; gap)
   Ours is `minStepsBetweenThumbs`; no test.

### prop: onValueCommitted

We have no `onValueCommitted`.

1. `sld-62` **single value** (browser; missing feature)
2. `sld-63` **commits a %s track tap** (browser; missing feature)
3. `sld-64` **commits a real touch track tap** (browser; missing feature)
4. `sld-65` **keeps tracking a touch drag with touch listeners after the browser cancels the pointer** (browser; missing feature)
5. `sld-66` **handles a touch press normally after a cancelled %s gesture** (browser; gap)
   A new press starts a new drag; no test.
6. `sld-67` **does not change the value on a %s tap on the thumb** (browser; gap)
   A press on a thumb only picks it; no test.
7. `sld-68` **array value** (browser; missing feature)
8. `sld-69` **does not commit a canceled change** (browser; missing feature)
9. `sld-70` **does not commit when keyboard interaction leaves the value unchanged** (browser; missing feature)
10. `sld-71` **does not commit when keyboard interaction leaves a range value unchanged** (browser; missing feature)
11. `sld-72` **does not commit when thumb press leaves the value unchanged** (browser; missing feature)
12. `sld-73` **does not commit a canceled track press** (browser; missing feature)
13. `sld-74` **does not commit a canceled drag** (browser; missing feature)
14. `sld-75` **commits the last applied value when a later move is canceled** (browser; missing feature)
15. `sld-76` **commits the last applied range value when a later move is canceled** (browser; missing feature)

### events

1. `sld-77` **should call handlers** (browser; gap)
   A press on the track emits `valueChange`; no test.
2. `sld-78` **should support touch events** (browser; gap)
3. `sld-79` **should only listen to changes from the same touchpoint** (browser; gap)
4. `sld-80` **does not call onValueCommitted on outside taps after a touch interaction** (browser; missing feature)
5. `sld-81` **removes the document touchend listener after a touch interaction** (browser; not applicable)
   Ours adds no document listener; pointer capture keeps the drag on the thumb or track.
6. `sld-82` **should hedge against a dropped mouseup event** (browser; gap)
7. `sld-83` **should focus the slider when touching** (browser; gap)
8. `sld-84` **should focus the slider when dragging** (browser; gap)
   `setValue` focuses the moved thumb; no test reads the focus.
9. `sld-85` **should not override the event.target on touch events** (react-only: React synthetic events)
10. `sld-86` **should not override the event.target on mouse events** (react-only: React synthetic events)

### dragging state

1. `sld-87` **should not apply data-dragging for click modality** (browser; missing feature)
   We have no `data-dragging`.
2. `sld-88` **should apply data-dragging for dragging modality** (browser; missing feature)

### prop: onValueChange

1. `sld-89` **is called when clicking on the control** (browser; gap)
2. `sld-90` **is not called when clicking on the thumb** (browser; gap)
3. `sld-91` **should not react to right clicks** (browser; gap)
   Ours does not check the mouse button.
4. `sld-92` **provides the change reason for input events** (browser; missing feature)
   `valueChange` carries no reason.
5. `sld-93` **provides the change reason for keyboard interactions** (browser; missing feature)
6. `sld-94` **shows :focus-visible after keyboard interaction following a pointer press** (browser; gap)
7. `sld-95` **provides the change reason for track presses** (browser; missing feature)
8. `sld-96` **drags the intended thumb when 3 thumbs are present** (browser; gap)
9. `sld-97` **keeps focus and the active index on the logical thumb after a swap from a %s** (browser; gap)
   Values are sorted and the moved thumb's new index is focused; no test.
10. `sld-98` **keeps the original pressed thumb after a canceled swap and commits the next accepted move** (browser; missing feature)
    A change cannot be cancelled.
11. `sld-99` **should fire only when the value changes** (browser; gap)
    `setValue` returns early when the value is the same; no test.
12. `sld-100` **is called even if the $name did not change** (browser; gap)
    Ours does not emit when the sorted value is the same.
13. `sld-101` **should pass "name" and "value" as part of the event.target for onValueChange** (react-only: React change event from the hidden input)
14. `sld-102` **should not rely on the global event when cloning change events** (react-only: React change event)
15. `sld-103` **should handle keyboard changes inside a shadow root** (browser; gap)
16. `sld-104` **onValueCommitted is called with the same value as the latest onValueChange when pointerUp occurs at a different location than onValueChange** (browser; missing feature)
    We have no `onValueCommitted`.

### keyboard interactions

1. `sld-105` **decrements the value** (browser; covered)
   e2e manual: "should support keyboard interactions". Left to right and horizontal only.
2. `sld-106` **decrements the value by largeStep when Shift is pressed** (browser; covered)
   e2e manual: "should support keyboard interactions". Shift is ten steps; we have no `largeStep` input.
3. `sld-107` **stops at min when decrementing while Shift is pressed** (browser; gap)
4. `sld-108` **increments the value** (browser; covered)
   e2e manual: "should support keyboard interactions".
5. `sld-109` **rounds fractional values to the configured step** (browser; gap)
6. `sld-110` **increments the value by largeStep when Shift is pressed** (browser; covered)
   e2e manual: "should support keyboard interactions".
7. `sld-111` **stops at max when incrementing while Shift is pressed** (browser; gap)
8. `sld-112` **sets value to max in a single value slider** (browser; covered)
   e2e manual: "should support keyboard interactions".
9. `sld-113` **sets value to the maximum possible value in a range slider** (browser; gap)
10. `sld-114` **sets value to min in a single value slider** (browser; covered)
    e2e manual: "should support keyboard interactions".
11. `sld-115` **sets value to the minimum possible value in a range slider** (browser; gap)
12. `sld-116` **increments the value by largeStep on PageUp** (browser; gap)
13. `sld-117` **preserves largeStep increments when step uses a different grid** (browser; missing feature)
    We have no `largeStep` input.
14. `sld-118` **does not exceed max on PageUp** (browser; gap)
15. `sld-119` **decrements the value by largeStep on PageDown** (browser; gap)
16. `sld-120` **does not go below min on PageDown** (browser; gap)
17. `sld-121` **keypresses should correct invalid values** (browser; gap)

### prop: format

1. `sld-122` **formats the value** (browser; missing feature)
   We have no `format`.
2. `sld-123` **recomputes the thumb aria text when the format option changes** (browser; missing feature)
3. `sld-124` **formats range values** (browser; missing feature)

### prop: locale

1. `sld-125` **sets the locale when formatting a single value** (browser; missing feature)
   We have no `locale`.
2. `sld-126` **sets the locale when formatting a range value** (browser; missing feature)

### Form

1. `sld-127` **clears external errors on change** (browser; missing feature)
   We have no Form part with external errors.
2. `sld-128` **should include the slider value** (browser; missing feature)
   We have no hidden native input, so no native form data.
3. `sld-129` **should include range slider value** (browser; missing feature)
4. `sld-130` **submits clamped range slider values to onFormSubmit** (browser; missing feature)
5. `sld-131` **submits a clamped single-thumb slider value to onFormSubmit** (browser; missing feature)
6. `sld-132` **submits to an external form when `form` is provided** (browser; missing feature)

### Field

`BrnField` is the Field. It has no `disabled` or `name` input. Validation is Angular forms' job (validators and `updateOn`).

1. `sld-133` **should receive disabled prop from Field.Root** (browser; missing feature)
   `BrnField` has no `disabled` input.
2. `sld-134` **should receive name prop from Field.Root** (browser; missing feature)
   `BrnField` has no `name` input.
3. `sld-135` **[data-touched]** (browser; gap)
   The root has `data-touched` once focus leaves it; no test.
4. `sld-136` **[data-dirty]** (browser; gap)
5. `sld-137` **[data-dirty] with a range value** (browser; gap)
6. `sld-138` **[data-focused]** (browser; missing feature)
   We have no `data-focused`.
7. `sld-139` **is removed when the focused thumb becomes disabled** (browser; missing feature)
8. `sld-140` **is removed when the focused thumb unmounts** (browser; missing feature)
9. `sld-141` **is kept when focus moved to a sibling before the first thumb is disabled** (browser; missing feature)
10. `sld-142` **is kept when a sibling thumb is disabled or unmounted** (browser; missing feature)
11. `sld-143` **validationMode=onSubmit** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`.
12. `sld-144` **moves focus to the range input on invalid submit** (browser; missing feature)
    We have no Form that focuses the invalid control.
13. `sld-145` **validationMode=onBlur** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`. The root reports a touch when focus leaves it.
14. `sld-146` **validationMode=onBlur preserves single-element array values** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`.
15. `sld-147` **validationMode=onChange** (browser; not applicable)
    Validation timing is Angular forms' `updateOn`.
16. `sld-148` **validates once when changed by the user** (browser; not applicable)
    Angular forms runs the validators.
17. `sld-149` **validates once with an array value for range sliders when changed by the user** (browser; not applicable)
    Angular forms runs the validators.
18. `sld-150` **revalidates when the controlled value changes externally** (browser; not applicable)
    Angular forms runs the validators.
19. `sld-151` **receives an array value for range sliders** (browser; not applicable)
    Angular forms runs the validators; our value is always an array.
20. `sld-152` **does not call validate on change when validationMode is omitted** (browser; not applicable)
    Angular forms runs the validators.
21. `sld-153` **Field.Label** (browser; gap)
    The slider is not a labelable control of `BrnField`; `aria-labelledby` must be set by hand.
22. `sld-154` **Slider.Label** (browser; covered)
    brain a11y: "should forward aria-labelledby from slider to thumb". We have no Label part; the id is passed to the thumb.
23. `sld-155` **Slider.Label focuses slider on click** (browser; missing feature)
    We have no Label part.
24. `sld-156` **Slider.Label does not focus a thumb on click for range sliders** (browser; missing feature)
25. `sld-157` **does not set aria-labelledby when getAriaLabel is provided** (browser; gap)
    Ours sets both `aria-label` and `aria-labelledby` when both inputs are set.
26. `sld-158` **does not set fallback aria-labelledby when no label is rendered** (browser; covered)
    brain a11y: "should not set aria-labelledby when not provided".
27. `sld-159` **updates Slider.Label linkage when root id changes** (browser; missing feature)
    We have no Label part.
28. `sld-160` **Field.Description** (browser; gap)
    The slider does not take `aria-describedby` from `BrnField`.

## SliderThumb.test.tsx

1. `sld-161` **describeConformance in SliderThumb.test.tsx** (react-only: ref type and render prop)
2. `sld-162` **adds data-disabled when only the thumb is disabled** (browser; missing feature)
   A thumb has no `disabled` input of its own.
3. `sld-163` **sets the thumb index data attribute** (browser; missing feature)
   We have no `data-index`.
4. `sld-164` **settles when the rendered component recreates its merged ref** (react-only: merged refs)
5. `sld-223` **places the hidden input exactly over the thumb** (browser; gap)
   New upstream since c89b313.

### ARIA attributes

1. `sld-165` **sets aria-valuetext from getAriaValueText or format** (browser; missing feature)
   We have no `aria-valuetext`.
2. `sld-166` **prefers getAriaValueText over a direct aria-valuetext prop** (browser; missing feature)
3. `sld-167` **formats aria-valuetext with en-US until hydrated, then with the runtime locale** (react-only: React SSR hydration)

### prop: onKeyDown

1. `sld-168` **forwards key events that the slider does not handle** (browser; gap)
   A `(keydown)` listener on the thumb sees every key; no test.
2. `sld-169` **forwards handled $key key events** (browser; gap)
3. `sld-170` **allows preventing the internal key handling** (browser; missing feature)
   Ours handles the key whatever another listener does.
4. `sld-171` **does not commit NaN when more thumbs are rendered than values** (browser; gap)
   A thumb without a value gets no `aria-valuenow` and ignores keys; no test.

### focus and blur

1. `sld-172` **single thumb** (browser; gap)
2. `sld-173` **multiple thumbs** (browser; gap)
3. `sld-174` **does not emit extra blur and focus events when restoring focus-visible** (browser; gap)
4. `sld-175` **forwards focus and blur to the input so `currentTarget` is the input** (react-only: the hidden input)
5. `sld-176` **does not commit field validation when moving focus between range thumbs** (browser; gap)
   The root reports a touch only when focus leaves it; no test.
6. `sld-177` **commits field validation when focus moves from a thumb to an arbitrary Control child** (browser; gap)

### change

1. `sld-178` **handles change events** (react-only: change events of the hidden range input)
2. `sld-179` **does not change the value beyond min and max** (browser; covered)
   brain reactive: "should clamp thumb to max when selecting a value above max".
3. `sld-180` **handles non-integer values** (browser; gap)

### prop: tabIndex

1. `sld-181` **does not apply tabIndex to the thumb element by default** (browser; not applicable)
   Our thumb is the focusable element, so it has `tabindex="0"`.
2. `sld-182` **can be removed from the tab sequence** (browser; missing feature)
   The thumb has no `tabIndex` input; only `disabled` removes it.

### prop: children

1. `sld-183` **renders the nested input as a sibling to children** (react-only: the hidden input and React children)
2. `sld-184` **renders the nested input when using the short form render prop** (react-only: render prop)
3. `sld-185` **renders the nested input when using the long form render prop** (react-only: render prop)

### prop: inputRef

1. `sld-186` **can focus the input element** (react-only: `inputRef`)

### grab offset and stacking

1. `sld-187` **preserves the grab offset when dragging a vertical thumb** (browser; missing feature)
   We have no grab offset.
2. `sld-188` **relies on DOM order before any thumb is used** (browser; gap)
3. `sld-189` **keeps the most recently active thumb on top after focus moves away** (browser; missing feature)
   Ours does not raise the active thumb.

### prop: thumbAlignment

We have no `thumbAlignment`. Our thumb is kept inside the track (edge alignment) by an offset.

1. `sld-190` **positions edge-aligned thumbs (strict)** (browser; missing feature)
2. `sld-191` **positions edge-aligned range thumbs (strict)** (browser; missing feature)
3. `sld-192` **recomputes inset positions when the control resizes** (browser; gap)
   The thumb measures itself and moves when its size changes; no test.
4. `sld-193` **recomputes inset positions when the value changes** (browser; gap)
5. `sld-194` **hides the thumb when min and max become equal** (browser; gap)
   Ours puts the thumb at 0 percent.
6. `sld-195` **positions thumbs for each orientation and direction** (browser; gap)
7. `sld-196` **moves the indicator start to a thumb that becomes the first thumb** (browser; gap)
8. `sld-197` **disconnects its ResizeObserver when the slider unmounts during the mount measurement** (browser; gap)
9. `sld-198` **after the control resizes** (browser; gap)
10. `sld-199` **after the slider is shown again** (browser; gap)

### positioning styles

1. `sld-200` **single thumb** (browser; gap)
   No test reads the thumb position after a drag.
2. `sld-201` **multiple thumbs** (browser; gap)
3. `sld-202` **prevents thumbs from passing each other when set to "none"** (browser; gap)
   Ours is `preventStepOverThumb`; no test.
4. `sld-203` **pushes adjacent thumbs forward when set to "push"** (browser; missing feature)
   Ours cannot push.
5. `sld-204` **allows thumbs to swap when set to "swap"** (browser; gap)
   Ours swaps by default; no test.
6. `sld-205` **maintains minimum steps between values when swapping** (browser; gap)
7. `sld-206` **single thumb, controlled value changes externally** (browser; gap)
8. `sld-207` **multiple thumbs, controlled value changes externally** (browser; gap)
9. `sld-208` **thumb should not go out of bounds when the controlled value goes out of bounds** (browser; covered)
   brain reactive: "should clamp thumb to min when selecting a value below min".

### server-side rendering

1. `sld-209` **single thumb on the server** (server; gap)
   The thumb puts itself at a percentage on the server; no server test.
2. `sld-210` **renders the inline pre-hydration script for edge-aligned thumbs** (react-only: React SSR script)
3. `sld-211` **renders a single pre-hydration script with the last thumb** (react-only: React SSR script)
4. `sld-212` **multiple thumbs on the server** (server; gap)

## SliderTrack.test.tsx

1. `sld-213` **describeConformance in SliderTrack.test.tsx** (react-only: ref type and render prop)

## SliderValue.test.tsx

We have no Value part.

1. `sld-214` **describeConformance in SliderValue.test.tsx** (react-only: ref type and render prop)
2. `sld-215` **renders a single value** (browser; missing feature)
3. `sld-216` **renders a range** (browser; missing feature)
4. `sld-217` **associates the output with every thumb input** (browser; missing feature)
5. `sld-218` **renders all thumb values** (browser; missing feature)
6. `sld-219` **recomputes the formatted output when the format option changes** (browser; missing feature)
7. `sld-220` **accepts a render function** (react-only: render function)
8. `sld-221` **hydrates directly inside Root without a mismatch, then uses the runtime locale** (react-only: React SSR hydration)
9. `sld-222` **hydrates inside a Suspense boundary without a mismatch, then uses the runtime locale** (react-only: React Suspense)

# ng-primitives slider tests

`ngpSlider` has one value and `ngpRangeSlider` has `low` and `high`; ours is one slider whose value is an array. ng-primitives has a separate `defaultValue`, drag events and a thumb grab offset. Forms tests are real Angular traces.

## range-slider-component.test.ts

1. `ngsld-1` **renders two thumbs with the slider role and initial values** (browser; covered)
   brain a11y: "should generate default positional aria-labels for multiple thumbs".
2. `ngsld-2` **reflects custom min/max on the thumbs** (browser; gap)
3. `ngsld-3` **updates the low thumb value with the keyboard** (browser; gap)
4. `ngsld-4` **clamps the low thumb so it cannot cross the high thumb** (browser; gap)
   Only with `preventStepOverThumb`; by default ours swaps.
5. `ngsld-5` **marks the thumbs disabled and removes them from the tab order when disabled** (browser; gap)
6. `ngsld-6` **supports vertical orientation** (browser; gap)

## range-slider-forms.test.ts

### template-driven forms

1. `ngsld-7` **range: reflects the initial [(ngModel)] value** (browser; gap)
2. `ngsld-8` **range: binds with [(ngModel)] two-way when a thumb moves** (browser; gap)

### reactive forms

1. `ngsld-9` **range: reflects the initial form control value** (browser; gap)
2. `ngsld-10` **range: updates the form control when a thumb moves and the DOM on setValue** (browser; gap)
3. `ngsld-11` **range: reflects the disabled state from the form control** (browser; gap)
4. `ngsld-12` **range: does not respond to the keyboard while the form control is disabled** (browser; gap)
5. `ngsld-13` **range: marks the control as touched on focusout** (browser; gap)
6. `ngsld-14` **range: does not loop writeValue back through onChange (regression)** (browser; gap)

## range-slider-primitive.test.ts

### roles & attributes

1. `ngsld-15` **should initialize correctly with default values** (browser; gap)
   A slider without a value starts at `[min]`, one thumb value; the range slider of ng-primitives starts at both ends.
2. `ngsld-16` **should have correct ARIA attributes on thumbs** (browser; covered)
   brain ngModel: "should handle initial value within bounds".

### value pair

1. `ngsld-17` **should update low value and emit lowChange event** (browser; gap)
   Ours emits the whole array on `valueChange`.
2. `ngsld-18` **should update high value and emit highChange event** (browser; gap)
3. `ngsld-19` **should prevent low value from exceeding high value** (browser; gap)
   Only with `preventStepOverThumb`; by default the values swap.
4. `ngsld-20` **should prevent high value from going below low value** (browser; gap)
5. `ngsld-21` **should handle equal low and high values** (browser; gap)

### keyboard

1. `ngsld-22` **should handle navigation with arrow keys** (browser; gap)
2. `ngsld-23` **should handle Home and End keys** (browser; gap)
3. `ngsld-24` **range: should increase the value on ArrowLeft in RTL** (browser; gap)
4. `ngsld-25` **range: should decrease the value on ArrowRight in RTL** (browser; gap)
5. `ngsld-26` **range: should increase the value on ArrowUp regardless of RTL** (browser; gap)
6. `ngsld-27` **range: should decrease the value on ArrowDown regardless of RTL** (browser; gap)
7. `ngsld-28` **range: should move to the minimum on Home regardless of RTL** (browser; gap)
8. `ngsld-29` **range: should move to the maximum on End regardless of RTL (clamped to high)** (browser; gap)
   Ours moves the low thumb to the max and swaps, unless `preventStepOverThumb` is set.
9. `ngsld-30` **should handle Shift modifier for larger steps** (browser; gap)

### min/max/step

1. `ngsld-31` **should respect step value** (browser; gap)
2. `ngsld-32` **should work with custom min/max values** (browser; gap)
3. `ngsld-33` **should respect min and max value while stepping** (browser; gap)
4. `ngsld-34` **should handle negative ranges** (browser; gap)
5. `ngsld-35` **should handle decimal step values** (browser; gap)

### orientation

1. `ngsld-36` **should reflect horizontal orientation attributes** (browser; gap)
2. `ngsld-37` **should work correctly in vertical orientation** (browser; gap)
3. `ngsld-38` **should handle vertical keyboard navigation** (browser; gap)
4. `ngsld-39` **range: should invert thumb positions for vertical orientation (higher value = lower inset)** (browser; gap)
5. `ngsld-40` **should position range correctly for vertical orientation** (browser; gap)
6. `ngsld-41` **range: should set higher value when clicking near top of vertical track** (browser; gap)
7. `ngsld-42` **range: should set lower value when clicking near bottom of vertical track** (browser; gap)

### disabled

1. `ngsld-43` **should set data-disabled on the host when disabled from the first render** (browser; gap)
2. `ngsld-44` **should set and remove data-disabled on the host when disabled changes** (browser; gap)
3. `ngsld-45` **should respect disabled state** (browser; gap)
4. `ngsld-46` **should not respond to interactions when disabled** (browser; gap)
5. `ngsld-47` **range: should not focus thumb when clicking the track while disabled** (browser; gap)

### track

1. `ngsld-48` **track: should have correct orientation attributes** (browser; gap)
2. `ngsld-49` **should handle track clicks to move closest thumb** (browser; gap)
3. `ngsld-50` **should move either thumb when clicking the track** (browser; gap)
4. `ngsld-51` **range: should focus the closest thumb with mouse origin when clicking the track** (browser; gap)
   Ours focuses the thumb with `focus()`; we do not set a focus origin.
5. `ngsld-52` **range: should use touch focus origin when track is tapped** (browser; missing feature)
   We do not set a focus origin.
6. `ngsld-53` **range: should prevent mousedown default to preserve thumb focus after track click** (browser; gap)
   Ours prevents the default of `pointerdown` on the track.
7. `ngsld-54` **should respect step value when setting low value via pointer** (browser; gap)
8. `ngsld-55` **should respect step value when setting high value via pointer** (browser; gap)
9. `ngsld-56` **should move the low thumb with the pointer after pressing near it** (browser; gap)
10. `ngsld-57` **should move the high thumb with the pointer after pressing near it** (browser; gap)
11. `ngsld-58` **range: should stop following the pointer after pointerup** (browser; gap)
12. `ngsld-59` **range: should stop following the pointer after pointercancel** (browser; gap)
13. `ngsld-60` **range: should ignore moves from a different pointer** (browser; gap)
    Pointer capture ties a drag to one pointer.
14. `ngsld-61` **should move the high thumb when pressing above thumbs stacked at the minimum** (browser; gap)
15. `ngsld-62` **should move the low thumb when pressing exactly on thumbs stacked at the maximum** (browser; gap)
16. `ngsld-63` **should move the low thumb when pressing exactly between separated thumbs** (browser; gap)
17. `ngsld-64` **range: should ignore presses from a non-primary mouse button** (browser; gap)
    Ours does not check the mouse button.
18. `ngsld-65` **should move the low thumb when pressing below thumbs stacked at the maximum** (browser; gap)
19. `ngsld-66` **should keep dragging the low thumb up after pressing below stacked thumbs** (browser; gap)
20. `ngsld-67` **should only drag the pressed thumb when the press lands on a thumb** (browser; gap)

### range

1. `ngsld-68` **range: should have correct orientation attributes** (browser; gap)
2. `ngsld-69` **should update visual representation when values change** (browser; gap)

### thumbs

1. `ngsld-70` **should identify thumbs correctly as low and high** (browser; gap)
2. `ngsld-71` **should handle pointer events for dragging** (browser; covered)
   e2e manual: "should allow dragging to change the value".
3. `ngsld-72` **range: should ignore pointermove from a different pointer during drag** (browser; gap)

### grabbing a thumb

1. `ngsld-73` **range: should keep the point where the thumb was grabbed under the pointer** (browser; missing feature)
   We have no grab offset; the thumb jumps to the pointer.
2. `ngsld-74` **should drag the low thumb when pressing thumbs stacked at the maximum** (browser; gap)
3. `ngsld-75` **should focus the low thumb when pressing thumbs stacked at the maximum** (browser; gap)
4. `ngsld-76` **should keep focus on the pressed thumb when min and max are equal** (browser; gap)
5. `ngsld-77` **should drag the high thumb when pressing thumbs stacked at the minimum** (browser; gap)
6. `ngsld-78` **should drag the high thumb when stacked mid-track thumbs are dragged up** (browser; gap)
7. `ngsld-79` **should drag the low thumb when stacked mid-track thumbs are dragged down** (browser; gap)
8. `ngsld-80` **should keep the low thumb after a hand-off when the next move reverses** (browser; gap)

### thumb drag events

We have no `dragStart` or `dragEnd` outputs.

1. `ngsld-81` **should hand the drag events to the low thumb when stacked mid-track thumbs are dragged down** (browser; missing feature)
2. `ngsld-82` **should emit drag events on the thumb that moves when stacked at the maximum** (browser; missing feature)
3. `ngsld-83` **should emit dragStart and dragEnd on the low thumb when pressing near it** (browser; missing feature)
4. `ngsld-84` **should emit dragStart and dragEnd on the high thumb when pressing near it** (browser; missing feature)
5. `ngsld-85` **range: should emit dragStart before the value jumps to the press** (browser; missing feature)
6. `ngsld-86` **should emit dragStart only once when pressing directly on a thumb** (browser; missing feature)
7. `ngsld-87` **should emit dragStart when pointer down on low thumb** (browser; missing feature)
8. `ngsld-88` **should emit dragEnd when pointer up after pointer down on low thumb** (browser; missing feature)
9. `ngsld-89` **should emit dragStart when pointer down on high thumb** (browser; missing feature)
10. `ngsld-90` **should emit dragEnd when pointer up after pointer down on high thumb** (browser; missing feature)
11. `ngsld-91` **range: should not emit drag events when slider is disabled** (browser; missing feature)
12. `ngsld-92` **should emit events independently for each thumb** (browser; missing feature)
13. `ngsld-93` **range: should ignore pointerup from a different pointer during drag** (browser; gap)
14. `ngsld-94` **range: should ignore pointercancel from a different pointer during drag** (browser; gap)
15. `ngsld-95` **should focus the low thumb with mouse origin on pointerdown** (browser; gap)
16. `ngsld-96` **should focus the high thumb with mouse origin on pointerdown** (browser; gap)
17. `ngsld-97` **range: should not focus the thumb on pointerdown when disabled** (browser; gap)

### controlled mode (no round-trip)

1. `ngsld-98` **should emit lowChange but not move the thumb when the parent does not update the binding** (browser; missing feature)
   Ours moves the thumb whatever the binding does; there is no controlled mode.

### defaultValue (uncontrolled)

1. `ngsld-99` **should start from the default low/high and let interaction move a thumb** (browser; gap)
   Our `value` input is the start value.
2. `ngsld-100` **should fall back to the declared defaults when the default bindings are explicitly undefined** (browser; missing feature)
   We have no `defaultValue`.

## range-slider-signal-forms.test.ts

1. `ngsld-101` **range: reflects the initial field value** (browser; gap)
2. `ngsld-102` **range: updates the model when a thumb moves and the DOM on a model change** (browser; gap)
3. `ngsld-103` **range: reflects the disabled state from the field** (browser; gap)
4. `ngsld-104` **range: does not respond to the keyboard while the field is disabled** (browser; gap)
5. `ngsld-105` **range: marks the field as touched on focusout** (browser; gap)
6. `ngsld-106` **range: reports validation errors from the field** (browser; gap)

## slider-component.test.ts

1. `ngsld-107` **renders a thumb with the correct slider ARIA** (browser; covered)
   e2e: "should render the slider with the correct initial value".
2. `ngsld-108` **forwards aria-label onto the thumb** (browser; covered)
   brain a11y: "should forward aria-label from slider to thumb".
3. `ngsld-109` **increments the value with the ArrowRight key** (browser; covered)
   e2e manual: "should support keyboard interactions".
4. `ngsld-110` **does not change the value with the keyboard when disabled** (browser; gap)

## slider-forms.test.ts

### template-driven forms

1. `ngsld-111` **reflects the initial [(ngModel)] value** (browser; covered)
   brain ngModel: "should handle initial value within bounds".
2. `ngsld-112` **binds with [(ngModel)] two-way on keyboard interaction** (browser; gap)
   brain ngModel changes the model from outside only.

### reactive forms

1. `ngsld-113` **reflects the initial form control value** (browser; covered)
   brain reactive: "should reflect correct initial values".
2. `ngsld-114` **updates the form control on keyboard and the DOM on setValue** (browser; gap)
   brain reactive covers the DOM on `patchValue`; no test uses the keyboard with a form.
3. `ngsld-115` **reflects the disabled state from the form control** (browser; gap)
4. `ngsld-116` **does not change value with the keyboard while disabled** (browser; gap)
5. `ngsld-117` **marks the control as touched on focusout** (browser; gap)
6. `ngsld-118` **does not loop writeValue back through onChange (regression)** (browser; gap)

## slider-primitive.test.ts

1. `ngsld-119` **should render with generated id and orientation** (browser; covered)
   brain a11y: "should generate unique IDs for multiple slider instances".
2. `ngsld-120` **should respect disabled state (attributes and interactions)** (browser; gap)
3. `ngsld-121` **should adjust value with keyboard on thumb** (browser; covered)
   e2e manual: "should support keyboard interactions".

### keyboard navigation (RTL)

1. `ngsld-122` **should increase the value on ArrowLeft in RTL** (browser; gap)
2. `ngsld-123` **should decrease the value on ArrowRight in RTL** (browser; gap)
3. `ngsld-124` **should increase the value on ArrowUp regardless of RTL** (browser; gap)
4. `ngsld-125` **should decrease the value on ArrowDown regardless of RTL** (browser; gap)
5. `ngsld-126` **should move to the minimum on Home regardless of RTL** (browser; gap)
6. `ngsld-127` **should move to the maximum on End regardless of RTL** (browser; gap)

### layout and pointer

1. `ngsld-128` **should render vertical orientation styles** (browser; gap)
2. `ngsld-129` **should invert thumb position for vertical orientation (higher value = lower inset)** (browser; gap)
3. `ngsld-130` **should position thumb at top (0% inset) for max value in vertical orientation** (browser; gap)
4. `ngsld-131` **should position thumb at bottom (100% inset) for min value in vertical orientation** (browser; gap)
5. `ngsld-132` **should anchor range at bottom with inset-block-end and correct height for vertical orientation** (browser; gap)
6. `ngsld-133` **should set higher value when clicking near top of vertical track** (browser; gap)
7. `ngsld-134` **should set lower value when clicking near bottom of vertical track** (browser; gap)
8. `ngsld-135` **should respect step value when adjusting with keyboard** (browser; gap)
9. `ngsld-136` **should focus the thumb with mouse origin when clicking the track** (browser; gap)
   Ours focuses the thumb with `focus()`; we do not set a focus origin.
10. `ngsld-137` **should use touch focus origin when track is tapped** (browser; missing feature)
    We do not set a focus origin.
11. `ngsld-138` **should allow arrow key interaction after clicking the track** (browser; gap)
12. `ngsld-139` **should prevent mousedown default to preserve thumb focus after track click** (browser; gap)
13. `ngsld-140` **should not focus the thumb when clicking the track while disabled** (browser; gap)
14. `ngsld-141` **should respect step value when setting value via pointer** (browser; gap)

### dragging from the track

1. `ngsld-142` **should jump to the press position and follow the pointer while held** (browser; gap)
2. `ngsld-143` **should stop following the pointer after pointerup** (browser; gap)
3. `ngsld-144` **should stop following the pointer after pointercancel** (browser; gap)
   Ours has no `pointercancel` handler; the browser drops the capture.
4. `ngsld-145` **should ignore moves from a different pointer** (browser; gap)
5. `ngsld-146` **should clamp to the track bounds while dragging** (browser; gap)
6. `ngsld-147` **should ignore presses from a non-primary mouse button** (browser; gap)
   Ours does not check the mouse button.
7. `ngsld-148` **should not drag when disabled** (browser; gap)

### controlled mode (no round-trip)

1. `ngsld-149` **should emit valueChange but not update the DOM when the parent does not update the binding** (browser; missing feature)
   Ours moves the thumb whatever the binding does; there is no controlled mode.

### two-way binding

1. `ngsld-150` **should round-trip a two-way binding and move the thumb on interaction** (browser; gap)
   `[value]` with `(valueChange)` works; no test.

### defaultValue (uncontrolled)

1. `ngsld-151` **should start from the default value and let interaction override it** (browser; gap)
   Our `value` input is the start value.
2. `ngsld-152` **should prefer a controlled value over the default value** (browser; missing feature)
   We have no `defaultValue`.
3. `ngsld-153` **should stay uncontrolled when the value binding is explicitly undefined** (browser; missing feature)
   We have no separate controlled and uncontrolled modes.
4. `ngsld-154` **should fall back to the declared default when defaultValue is explicitly undefined** (browser; missing feature)
   We have no `defaultValue`.

## slider-signal-forms.test.ts

1. `ngsld-155` **reflects the initial field value** (browser; gap)
2. `ngsld-156` **updates the model on keyboard and the DOM on a model change** (browser; gap)
3. `ngsld-157` **reflects the disabled state from the field** (browser; gap)
4. `ngsld-158` **does not change value with the keyboard while the field is disabled** (browser; gap)
5. `ngsld-159` **marks the field as touched on focusout** (browser; gap)
6. `ngsld-160` **reports validation errors from the field** (browser; gap)

## slider-state.test.ts

1. `ngsld-161` **should move focus to the thumb when focusThumb is called** (browser; missing feature)
   We have no `focusThumb`.
2. `ngsld-162` **should set data-press on the thumb while it is pressed** (browser; missing feature)
   We have no `data-press`.
3. `ngsld-163` **should move focus to the requested thumb when focusThumb is called** (browser; missing feature)

## slider-thumb.test.ts

We have no `dragStart` or `dragEnd` outputs.

1. `ngsld-164` **should emit dragStart when pointer down on thumb** (browser; missing feature)
2. `ngsld-165` **should emit dragStart before the value jumps to a track press** (browser; missing feature)
3. `ngsld-166` **should emit dragEnd when pointer up after pointer down** (browser; missing feature)
4. `ngsld-167` **should emit dragEnd when pointer cancel after pointer down** (browser; missing feature)
5. `ngsld-168` **should not emit dragStart when slider is disabled** (browser; missing feature)
6. `ngsld-169` **should emit both events during a complete drag operation** (browser; missing feature)
7. `ngsld-170` **should ignore pointermove from a different pointer during drag** (browser; gap)
   Pointer capture ties a drag to one pointer.
8. `ngsld-171` **should ignore pointerup from a different pointer during drag** (browser; gap)
9. `ngsld-172` **should ignore pointercancel from a different pointer during drag** (browser; gap)
10. `ngsld-173` **should focus the thumb with mouse origin on pointerdown** (browser; gap)
11. `ngsld-174` **should focus the thumb with touch origin on touch pointerdown** (browser; missing feature)
    We do not set a focus origin.
12. `ngsld-175` **should not focus the thumb on pointerdown when disabled** (browser; gap)
13. `ngsld-176` **should emit dragStart on the thumb when the track is pressed** (browser; missing feature)
14. `ngsld-177` **should emit dragEnd on the thumb when the pointer is released** (browser; missing feature)
15. `ngsld-178` **should emit dragEnd on the thumb when the pointer is cancelled** (browser; missing feature)
16. `ngsld-179` **should keep the point where the thumb was grabbed under the pointer** (browser; missing feature)
    We have no grab offset.
17. `ngsld-180` **should use the grab offset vertically** (browser; missing feature)

# Our own Angular traces

1. `ng-sld-1` **a slider without a value starts at min** (browser; covered)
   brain ngModel: "should default to 0 when no initial value is provided".
2. `ng-sld-2` **a value from the form outside min and max stays in the form and the thumb is clamped** (browser; covered)
   brain ngModel: "should clamp thumb if initial value is below min". brain reactive: "should clamp thumb to max when selecting a value above max".
3. `ng-sld-3` **a value set from outside through ngModel moves the thumb** (browser; covered)
   brain ngModel: "should update correctly when selecting a value within bounds", "should update via button click and clamp thumb accordingly", "should clamp thumb to min when selecting a value below min" and "should clamp thumb to max when selecting a value above max".
4. `ng-sld-4` **a value at min or max through ngModel is kept** (browser; covered)
   brain ngModel: "should correctly handle value exactly at min (0)" and "should correctly handle value exactly at max (100)".
5. `ng-sld-5` **a value set from outside through a reactive form moves the thumb** (browser; covered)
   brain reactive: "should update via button click and clamp thumb accordingly".
6. `ng-sld-6` **each thumb without a label is named by its position** (browser; covered)
   brain a11y: "should generate default positional aria-labels for multiple thumbs".
7. `ng-sld-7` **the slider is aria-invalid when its form control is invalid** (browser; covered)
   helm form: "marks slider aria-invalid when control invalid".
8. `ng-sld-8` **draggableRange drags the whole range by its range part** (browser; covered)
   e2e manual: "should drag the whole range when draggableRange is enabled".
9. `ng-sld-9` **draggableRangeOnly drags every thumb together** (browser; covered)
   e2e manual: "should drag all thumbs together when draggableRangeOnly is enabled".
10. `ng-sld-10` **inverted fills from the other end** (browser; gap)
11. `ng-sld-11` **ticks are rendered when showTicks is set** (browser; gap)

## 1.x

Every 1.x test of the slider, once, under its spec file, with its title word for word. The slider is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

<!-- prettier-ignore -->
### libs/brain/slider/src/lib/__tests__/brn-slider-accessibility.spec.ts

1. `old-sld-1` **should forward aria-labelledby from slider to thumb** (browser)
2. `old-sld-2` **should forward aria-label from slider to thumb** (browser)
3. `old-sld-3` **should generate default positional aria-labels for multiple thumbs** (browser)
4. `old-sld-4` **should not set aria-labelledby when not provided** (browser)
5. `old-sld-5` **should generate unique IDs for multiple slider instances** (browser)

<!-- prettier-ignore -->
### libs/brain/slider/src/lib/__tests__/brn-slider-reactive-form.spec.ts

1. `old-sld-6` **should reflect correct initial values** (browser)
2. `old-sld-7` **should update correctly when selecting a value within bounds** (browser)
3. `old-sld-8` **should clamp thumb to min when selecting a value below min** (browser)
4. `old-sld-9` **should clamp thumb to max when selecting a value above max** (browser)
5. `old-sld-10` **should update via button click and clamp thumb accordingly** (browser)

<!-- prettier-ignore -->
### libs/brain/slider/src/lib/__tests__/brn-slider-template-driven-form.spec.ts

1. `old-sld-11` **should default to 0 when no initial value is provided** (browser)
2. `old-sld-12` **should handle initial value within bounds** (browser)
3. `old-sld-13` **should clamp thumb if initial value is below min** (browser)
4. `old-sld-14` **should clamp thumb if initial value is above max** (browser)
5. `old-sld-15` **should update correctly when selecting a value within bounds** (browser)
6. `old-sld-16` **should clamp thumb to min when selecting a value below min** (browser)
7. `old-sld-17` **should clamp thumb to max when selecting a value above max** (browser)
8. `old-sld-18` **should update via button click and clamp thumb accordingly** (browser)
9. `old-sld-19` **should correctly handle value exactly at min (0)** (browser)
10. `old-sld-20` **should correctly handle value exactly at max (100)** (browser)

<!-- prettier-ignore -->
### libs/helm/slider/src/lib/__tests__/hlm-slider-form.spec.ts

1. `old-sld-21` **marks slider aria-invalid when control invalid** (browser)

### apps/ui-e2e/src/slider/slider.manual.spec.ts

1. `old-sld-22` **should allow dragging to change the value** (browser)
2. `old-sld-23` **should support keyboard interactions** (browser)
3. `old-sld-24` **should drag the whole range when draggableRange is enabled** (browser)
4. `old-sld-25` **should drag all thumbs together when draggableRangeOnly is enabled** (browser)

### apps/ui-e2e/src/slider/slider.spec.ts

1. `old-sld-26` **should render the slider with the correct initial value** (browser)

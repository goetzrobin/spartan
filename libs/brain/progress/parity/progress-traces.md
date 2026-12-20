# Progress traces

Sources, each test listed once:

- Base UI `packages/react/src/progress`, commit 37df60d (v1.10.0). Ids `prg-<n>`.
- Base UI `packages/react/src/meter`, commit 37df60d (v1.10.0). Ids `mtr-<n>`.
- ng-primitives `packages/ng-primitives/progress`, commit 9c4c57d. Ids `ngprg-<n>`.
- ng-primitives `packages/ng-primitives/meter`, commit 9c4c57d. Ids `ngmtr-<n>`.
- Our own Angular traces. Ids `ng-prg-<n>`.
- 1.x tests of the progress, commit 1018df53. Ids `old-prg-<n>`, in the last part.

The progress (`libs/brain/progress`) has two parts: `BrnProgress` (`brn-progress`, the role `progressbar`) and `BrnProgressIndicator` (`brn-progress-indicator`). Its inputs are `value`, `max` and `getValueLabel(value, max)`. How it differs from upstream:

- The minimum is always 0. There is no `min` input.
- A value above `max` or below 0, or a negative `max`, throws an error. Upstream clamps the value instead.
- The state is one attribute, `data-state`, with `indeterminate`, `loading` or `complete`, on the root and the indicator. Upstream has `data-indeterminate`, `data-progressing` and `data-complete`. A value of 0 is `loading`; ng-primitives calls a value at `min` neither progressing nor complete.
- A `null` or `undefined` value is indeterminate. `NaN` and `Infinity` are not.
- While indeterminate the indicator is 100% wide, so the helm indicator can animate across the whole track.
- There is no label, value or track part, no generated `id`, and no `format` or `locale`. `aria-valuetext` comes from `getValueLabel`; it is not set while indeterminate.

**Meter.** Spartan has no meter (the role `meter`, for a value within a known range, such as disk usage). A progress is not a meter: its role and meaning differ. Every meter test is listed here as `missing feature`, so the gap stays visible in the progress score.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the test is about React, or about an API with no counterpart here. These are in the last section.

Layers: every test here is a **browser** test.

Spec files: `brain` is `libs/brain/progress/src/lib/brn-progress.spec.ts`, `helm` is `libs/helm/progress/src/lib/hlm-progress.spec.ts`, `e2e` is `apps/ui-e2e/src/progress/progress.spec.ts`. The four e2e tests share one title, "should give the correct roles and data values to indicators with values and indeterminate if null"; the note names the story (`LoadingNotStarted`, `LoadingStarted`, `Indeterminate`, `Complete`).

# Base UI progress tests

## ProgressIndicator.test.tsx

### internal styles

1. `prg-2` **determinate** (browser; covered)
   brain: "should size the indicator relative to the max". helm: "fills the indicator relative to the default max". We set only the width; the helm track lays the indicator out from the start.
2. `prg-3` **sets zero width when value is 0** (browser; gap)
   Missing test: with `value` 0 the indicator is 0% wide.

## ProgressLabel.test.tsx

1. `prg-6` **updates and clears the progress bar label association** (browser; missing feature)
   No label part. The story sets `aria-labelledby` by hand.
2. `prg-7` **throws a descriptive error when rendered outside <Progress.Root>** (browser; missing feature)
   No label part. The indicator outside a progress fails with Angular's own `NullInjectorError`.

## ProgressRoot.test.tsx

### ARIA attributes

1. `prg-11` **sets the correct aria attributes** (browser; covered)
   brain: "should set aria attributes based on provided value and max". The `aria-labelledby` half needs a label part (see `prg-6`).
2. `prg-12` **should update aria-valuenow when value changes** (browser; gap)
   Missing test: changing `value` from 50 to 77 updates `aria-valuenow`.

### data attributes

1. `prg-13` **keeps every composed part synchronized through the status cycle** (browser; gap)
   Our names: `data-state` on the root and the indicator. Missing test: one progress goes through `null`, 50, 100 and `null`, and the root, the indicator, `aria-valuenow` and the width follow each step.

### range

1. `prg-14` **normalizes the formatted value, aria-valuetext, and indicator within a custom range** (browser; missing feature)
   No `min` input.
2. `prg-15` **clamps aria-valuenow, the value text, and the indicator when the value overshoots max** (browser; missing feature)
   A value above `max` throws.
3. `prg-16` **clamps aria-valuenow, the value text, and the indicator when the value undershoots min** (browser; missing feature)
   No `min`; a value below 0 throws.
4. `prg-17` **formats the clamped value $expectedValue when a custom-formatted value $value is outside the range** (browser; missing feature)
   A family of two. No `format`, no `min`, and no clamping.
5. `prg-18` **reports complete when the value reaches or exceeds max** (browser; missing feature)
   Reaching `max` is `complete` (brain: "should set state to "complete" when value equals max"); a value above `max` throws, and that is what this test uses.
6. `prg-19` **normalizes aria attributes when min equals max** (browser; missing feature)
   No `min` input.
7. `prg-20` **keeps non-finite value %s indeterminate** (browser; missing feature)
   A family of three. `NaN` and `Infinity` are not indeterminate.

### prop: getAriaValueText

1. `prg-21` **receives the formatted and raw values for determinate and indeterminate states** (browser; missing feature)
   `getValueLabel` gets the raw value and `max`, not a formatted value, and it is not called while indeterminate.

### prop: format

1. `prg-22` **formats the value** (browser; missing feature)
   No `format` input and no value part.
2. `prg-23` **reflects format changes without lagging a commit** (browser; missing feature)
   No `format` input.

### prop: locale

1. `prg-24` **sets the locale when formatting the value** (browser; missing feature)
   No `locale` input.

### server-side rendering

1. `prg-25` **formats with en-US until hydrated, then with the runtime locale** (browser; missing feature)
   No formatting.

## ProgressValue.test.tsx

1. `prg-28` **renders the value when children is not provided** (browser; missing feature)
   No value part.
2. `prg-29` **renders a formatted value when a format is provided** (browser; missing feature)
   No value part and no `format`.
3. `prg-32` **hydrates $name without a mismatch, then uses the runtime locale** (browser; missing feature)
   A family of two. No value part.

# Base UI meter tests

## MeterIndicator.test.tsx

1. `mtr-2` **clamps the width to 100% when the value exceeds max** (browser; missing feature)
   No meter.
2. `mtr-3` **clamps the width to 0% when the value is below min** (browser; missing feature)
   No meter.
3. `mtr-4` **produces a finite width when min equals max** (browser; missing feature)
   No meter.
4. `mtr-5` **sets positioning styles** (browser; missing feature)
   No meter.
5. `mtr-6` **sets zero width when value is 0** (browser; missing feature)
   No meter.

## MeterLabel.test.tsx

1. `mtr-8` **updates and clears the meter label association** (browser; missing feature)
   No meter.
2. `mtr-9` **throws a descriptive error when rendered outside <Meter.Root>** (browser; missing feature)
   No meter.

## MeterRoot.test.tsx

1. `mtr-13` **sets the correct aria attributes** (browser; missing feature)
   No meter.
2. `mtr-14` **defaults aria-valuetext to the localized formatted value, matching Meter.Value** (browser; missing feature)
   No meter.
3. `mtr-15` **rounds the default aria-valuetext like the displayed value** (browser; missing feature)
   No meter.
4. `mtr-16` **refreshes aria-valuenow, aria-valuetext, the value text, and the indicator when value changes** (browser; missing feature)
   No meter.
5. `mtr-17` **uses the returned text and receives the formatted and raw value** (browser; missing feature)
   No meter.
6. `mtr-18` **formats the value as its position within a custom range and keeps the indicator in sync** (browser; missing feature)
   No meter.
7. `mtr-19` **formats the value relative to a non-zero min** (browser; missing feature)
   No meter.
8. `mtr-20` **keeps range attributes, formatted text, and the indicator synchronized on rerender** (browser; missing feature)
   No meter.
9. `mtr-21` **normalizes aria attributes when $label** (browser; missing feature)
   A family. No meter.
10. `mtr-22` **formats the value** (browser; missing feature)
    No meter.
11. `mtr-23` **formats the clamped value while clamping range attributes and indicator width** (browser; missing feature)
    No meter.
12. `mtr-24` **sets the locale when formatting the value** (browser; missing feature)
    No meter.
13. `mtr-25` **formats with en-US until hydrated, then with the runtime locale** (browser; missing feature)
    No meter.

## MeterValue.test.tsx

1. `mtr-28` **renders the value when children is not provided** (browser; missing feature)
   No meter.
2. `mtr-29` **renders a formatted value when a format is provided** (browser; missing feature)
   No meter.
3. `mtr-32` **hydrates $name without a mismatch, then uses the runtime locale** (browser; missing feature)
   A family of two. No meter.

# ng-primitives progress tests

## progress-component.test.ts

1. `ngprg-1` **renders the label and value text** (browser; missing feature)
   No label or value part.
2. `ngprg-2` **applies the progressbar role and ARIA attributes** (browser; gap)
   The ARIA attributes are checked (brain: "should set aria attributes based on provided value and max"), the role is not. Missing test: the helm progress has the role `progressbar` and its `aria-value*` attributes.
3. `ngprg-3` **associates the label via aria-labelledby** (browser; missing feature)
   No label part.
4. `ngprg-4` **sets the indicator width based on value** (browser; covered)
   helm: "fills the indicator relative to the default max".
5. `ngprg-5` **updates the indicator width when value changes** (browser; gap)
   Missing test: changing `value` changes the width of the helm indicator.
6. `ngprg-6` **marks the value element as aria-hidden** (browser; missing feature)
   No value part.

## progress-label.test.ts

1. `ngprg-7` **should set the id attribute** (browser; missing feature)
   No label part.
2. `ngprg-8` **should set the for attribute to the progress id when directive is applied to a label** (browser; missing feature)
   No label part.
3. `ngprg-9` **should not set the for attribute when directive is not applied to a label** (browser; missing feature)
   No label part.

## progress-primitive.test.ts

### roles & attributes

1. `ngprg-10` **should initialise correctly** (browser; covered)
   brain: "should initialize with default values and set aria attributes".
2. `ngprg-11` **should set role="progressbar"** (browser; gap)
   Missing test: `brn-progress` has the role `progressbar`.
3. `ngprg-12` **should set an auto-generated id** (browser; missing feature)
   No generated `id`.
4. `ngprg-13` **should use a custom id when provided** (browser; gap)
   A plain `id` attribute stays on the host. Missing test.

### value & max state

1. `ngprg-14` **should set data-progressing when value is between min and max** (browser; covered)
   brain: "should set state to "loading" when value is within bounds and not equal to max". Our name is `data-state="loading"`.
2. `ngprg-15` **should not set data-progressing when value equals max** (browser; covered)
   brain: "should set state to "complete" when value equals max".
3. `ngprg-16` **should not set data-progressing when value equals min** (browser; missing feature)
   A value of 0 is `loading`; we have no state for "not started". e2e (`LoadingNotStarted`) checks exactly that.
4. `ngprg-17` **should set data-complete when value equals max** (browser; covered)
   brain: "should set state to "complete" when value equals max". Our name is `data-state="complete"`.
5. `ngprg-18` **should not set data-complete when value is below max** (browser; covered)
   brain: "should set state to "loading" when value is within bounds and not equal to max".
6. `ngprg-19` **should not be progressing at a non-zero min start value** (browser; missing feature)
   No `min` input.
7. `ngprg-20` **should be complete (consistent with aria) for a value above max** (browser; missing feature)
   A value above `max` throws.
8. `ngprg-21` **should clamp the indicator width to 100% when value is above max** (browser; missing feature)
   A value above `max` throws.
9. `ngprg-22` **should not produce a NaN width for a zero-length range (min === max)** (browser; missing feature)
   No `min` input. With `max` 0 the width is 0%.
10. `ngprg-23` **should clamp the indicator width to 0% when value is below min** (browser; missing feature)
    A value below 0 throws.

### ARIA value attributes

1. `ngprg-24` **should set aria-valuemin from the default min (0)** (browser; covered)
   brain: "should initialize with default values and set aria attributes".
2. `ngprg-25` **should set aria-valuemax from the default max (100)** (browser; covered)
   brain: "should initialize with default values and set aria attributes".
3. `ngprg-26` **should reflect a custom min via aria-valuemin** (browser; missing feature)
   No `min` input.
4. `ngprg-27` **should reflect a custom max via aria-valuemax** (browser; covered)
   brain: "should set aria attributes based on provided value and max".
5. `ngprg-28` **should expose the raw value via aria-valuenow (not a percentage)** (browser; covered)
   brain: "should set aria attributes based on provided value and max". 50 of 200 gives `aria-valuenow="50"`.
6. `ngprg-29` **should keep aria-valuenow on the same scale as aria-valuemin/aria-valuemax** (browser; covered)
   brain: "should set aria attributes based on provided value and max".
7. `ngprg-30` **should expose the raw mid-range value via aria-valuenow with a custom min** (browser; missing feature)
   No `min` input.
8. `ngprg-31` **should clamp aria-valuenow to min when value is below min** (browser; missing feature)
   A value below 0 throws.
9. `ngprg-32` **should clamp aria-valuenow to max when value is above max** (browser; missing feature)
   A value above `max` throws.

### aria-valuetext

1. `ngprg-33` **should default to the percentage within [min, max]** (browser; covered)
   brain: "should set aria attributes based on provided value and max".
2. `ngprg-34` **should compute the default percentage relative to a custom min/max** (browser; missing feature)
   No `min` input.
3. `ngprg-35` **should support a legacy (value, max) custom valueLabel (backward compatible)** (browser; gap)
   `getValueLabel(value, max)` is our only form. Missing test: a custom `getValueLabel` sets `aria-valuetext`. The brain test host passes one that matches the default.
4. `ngprg-36` **should pass (value, max, min) to a custom valueLabel** (browser; missing feature)
   No `min`.

### indeterminate state

1. `ngprg-37` **should set data-indeterminate when value is null** (browser; covered)
   brain: "should display "indeterminate" state when value is null or undefined". Our name is `data-state="indeterminate"`.
2. `ngprg-38` **should omit aria-valuenow when indeterminate** (browser; covered)
   e2e (`Indeterminate`).
3. `ngprg-39` **should omit aria-valuetext when indeterminate** (browser; covered)
   brain: "should display "indeterminate" state when value is null or undefined".
4. `ngprg-40` **should restore aria-valuenow when a value is set again** (browser; gap)
   Missing test: from `null` back to a number brings `aria-valuenow` back.

### dynamic updates

1. `ngprg-41` **should update ARIA values when the value changes** (browser; gap)
   As `prg-12`.

### NgpProgressIndicator width

1. `ngprg-42` **should set width based on the progress percentage** (browser; covered)
   brain: "should size the indicator relative to the max".
2. `ngprg-43` **should set width to 0% when value is 0** (browser; gap)
   As `prg-3`.
3. `ngprg-44` **should set width to 100% when value equals max** (browser; gap)
   Missing test: at `max` the indicator is 100% wide.
4. `ngprg-45` **should compute width against custom min/max values** (browser; missing feature)
   No `min` input.
5. `ngprg-46` **should update width dynamically when value changes** (browser; gap)
   As `ngprg-5`, on the brain indicator.

### label wiring

1. `ngprg-47` **should associate the label via aria-labelledby** (browser; missing feature)
   No label part.
2. `ngprg-48` **should not set aria-labelledby when no label is present** (browser; missing feature)
   No label part.
3. `ngprg-49` **should clear aria-labelledby when the label is removed** (browser; missing feature)
   No label part.

### NgpProgressValue

1. `ngprg-50` **should set aria-hidden="true"** (browser; missing feature)
   No value part.

### NgpProgressTrack

1. `ngprg-51` **should render as a container element** (browser; missing feature)
   No track part; the helm progress is the track.

# ng-primitives meter tests

## meter-component.test.ts

1. `ngmtr-1` **renders the label and value text** (browser; missing feature)
   No meter.
2. `ngmtr-2` **applies correct ARIA attributes** (browser; missing feature)
   No meter.
3. `ngmtr-3` **sets the indicator width based on value** (browser; missing feature)
   No meter.
4. `ngmtr-4` **updates the indicator width when value changes** (browser; missing feature)
   No meter.

## meter-primitive.test.ts

1. `ngmtr-5` **should initialise correctly** (browser; missing feature)
   No meter.
2. `ngmtr-6` **should set role="meter"** (browser; missing feature)
   No meter.

### ARIA attributes

1. `ngmtr-7` **should set aria-valuemin from input (default 0)** (browser; missing feature)
   No meter.
2. `ngmtr-8` **should set aria-valuemax from input (default 100)** (browser; missing feature)
   No meter.
3. `ngmtr-9` **should set aria-valuenow based on percentage** (browser; missing feature)
   No meter.
4. `ngmtr-10` **should set aria-valuetext based on percentage** (browser; missing feature)
   No meter.
5. `ngmtr-11` **should set custom aria-valuemin** (browser; missing feature)
   No meter.
6. `ngmtr-12` **should set custom aria-valuemax** (browser; missing feature)
   No meter.
7. `ngmtr-13` **should expose the raw value via aria-valuenow, on the same scale as min/max** (browser; missing feature)
   No meter.
8. `ngmtr-14` **should set aria-labelledby when label is present** (browser; missing feature)
   No meter.
9. `ngmtr-15` **should use auto-generated label id when no id is provided** (browser; missing feature)
   No meter.
10. `ngmtr-16` **should clear aria-labelledby when the label is removed** (browser; missing feature)
    No meter.

### aria-valuenow clamping

1. `ngmtr-17` **should clamp aria-valuenow to min when value is below min** (browser; missing feature)
   No meter.
2. `ngmtr-18` **should clamp aria-valuenow to max when value is above max** (browser; missing feature)
   No meter.
3. `ngmtr-19` **should expose the raw mid-range value via aria-valuenow** (browser; missing feature)
   No meter.

### aria-valuetext

1. `ngmtr-20` **should default to the percentage within the [min, max] range** (browser; missing feature)
   No meter.
2. `ngmtr-21` **should support a legacy (value, max) custom valueLabel (backward compatible)** (browser; missing feature)
   No meter.
3. `ngmtr-22` **should pass (value, max, min) to a custom valueLabel** (browser; missing feature)
   No meter.

### dynamic updates

1. `ngmtr-23` **should update ARIA values when value changes** (browser; missing feature)
   No meter.

### NgpMeterIndicator

1. `ngmtr-24` **should set width style based on percentage** (browser; missing feature)
   No meter.
2. `ngmtr-25` **should update width when value changes** (browser; missing feature)
   No meter.
3. `ngmtr-26` **should set width to 0% when value is 0** (browser; missing feature)
   No meter.
4. `ngmtr-27` **should set width to 100% when value equals max** (browser; missing feature)
   No meter.

### NgpMeterLabel

1. `ngmtr-28` **should render label with id** (browser; missing feature)
   No meter.

### NgpMeterValue

1. `ngmtr-29` **should set aria-hidden="true"** (browser; missing feature)
   No meter.

### NgpMeterTrack

1. `ngmtr-30` **should render as a container element** (browser; missing feature)
   No meter.

# Angular traces

## Angular

1. `ng-prg-1` **keeps the indicator full width while indeterminate** (browser; covered)
   brain and helm: "should keep the indicator full width while indeterminate" / "keeps the indicator full width while indeterminate". Upstream leaves the width unset (see `prg-4`).
2. `ng-prg-2` **throws when the value is above max or below 0, or max is negative** (browser; covered)
   brain: "should throw an error if value is out of bounds" and "should throw an error if max is set to a negative number". Upstream clamps instead.
3. `ng-prg-3` **mirrors data-state, data-value and data-max on the indicator** (browser; covered)
   brain: "should reflect state, value, and max in BrnProgressIndicatorComponent". e2e (all four stories).

## Not applicable

1. `prg-1` **describeConformance in ProgressIndicator.test.tsx** (react-only: ref type and render prop)
2. `prg-4` **indeterminate** (ProgressIndicator.test.tsx: we make the indicator 100% wide while indeterminate on purpose, for the helm animation; see `ng-prg-1`)
3. `prg-5` **describeConformance in ProgressLabel.test.tsx** (react-only: ref type and render prop)
4. `prg-8` **labels the progressbar with the id of the render element** (react-only: ProgressLabel.test.tsx, the `render` prop)
5. `prg-9` **does not reference a missing id when the render element removes it** (react-only: ProgressLabel.test.tsx, the `render` prop)
6. `prg-10` **describeConformance in ProgressRoot.test.tsx** (react-only: ref type and render prop)
7. `prg-26` **describeConformance in ProgressTrack.test.tsx** (react-only: ref type and render prop; the file has no other test)
8. `prg-27` **describeConformance in ProgressValue.test.tsx** (react-only: ref type and render prop)
9. `prg-30` **numerical value** (react-only: ProgressValue.test.tsx, children as a render function)
10. `prg-31` **indeterminate value %s** (react-only: ProgressValue.test.tsx, children as a render function; a family)
11. `mtr-1` **describeConformance in MeterIndicator.test.tsx** (react-only: ref type and render prop)
12. `mtr-7` **describeConformance in MeterLabel.test.tsx** (react-only: ref type and render prop)
13. `mtr-10` **labels the meter with the id of the render element** (react-only: MeterLabel.test.tsx, the `render` prop)
14. `mtr-11` **does not reference a missing id when the render element removes it** (react-only: MeterLabel.test.tsx, the `render` prop)
15. `mtr-12` **describeConformance in MeterRoot.test.tsx** (react-only: ref type and render prop)
16. `mtr-26` **describeConformance in MeterTrack.test.tsx** (react-only: ref type and render prop; the file has no other test)
17. `mtr-27` **describeConformance in MeterValue.test.tsx** (react-only: ref type and render prop)
18. `mtr-30` **accepts a render function** (react-only: MeterValue.test.tsx, children as a render function)
19. `mtr-31` **passes updated arguments to the render function when value changes** (react-only: MeterValue.test.tsx, children as a render function)
20. `ngprg-52` **should update aria values, indicator width and the state value when setValue is called** (progress-state.test.ts: ng-primitives' writable state API; our value is only an input)

## 1.x

Every 1.x test of the progress, once, under its spec file, with its title word for word. The progress is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/progress/src/lib/brn-progress.spec.ts

1. `old-prg-1` **should initialize with default values and set aria attributes** (browser)
2. `old-prg-2` **should display "indeterminate" state when value is null or undefined** (browser)
3. `old-prg-3` **should set aria attributes based on provided value and max** (browser)
4. `old-prg-4` **should set state to "complete" when value equals max** (browser)
5. `old-prg-5` **should set state to "loading" when value is within bounds and not equal to max** (browser)
6. `old-prg-6` **should throw an error if value is out of bounds** (browser)
7. `old-prg-7` **should throw an error if max is set to a negative number** (browser)
8. `old-prg-8` **should reflect state, value, and max in BrnProgressIndicatorComponent** (browser)
9. `old-prg-9` **should size the indicator relative to the max** (browser)
10. `old-prg-10` **should keep the indicator full width while indeterminate** (browser)

### libs/helm/progress/src/lib/hlm-progress.spec.ts

1. `old-prg-11` **fills the indicator relative to the max** (browser)
2. `old-prg-12` **fills the indicator relative to the default max** (browser)
3. `old-prg-13` **keeps the indicator full width while indeterminate** (browser)

### apps/ui-e2e/src/progress/progress.spec.ts

1. `old-prg-14` **should give the correct roles and data values to indicators with values and indeterminate if null** (browser)
   In `progress › LoadingNotStarted`, line 9.
2. `old-prg-15` **should give the correct roles and data values to indicators with values and indeterminate if null** (browser)
   In `progress › LoadingStarted`, line 52.
3. `old-prg-16` **should give the correct roles and data values to indicators with values and indeterminate if null** (browser)
   In `progress › Indeterminate`, line 95.
4. `old-prg-17` **should give the correct roles and data values to indicators with values and indeterminate if null** (browser)
   In `progress › Complete`, line 138.

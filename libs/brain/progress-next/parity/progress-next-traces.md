# Progress (next) traces

The inventory of `progress-next`, the rewrite of the progress on the explicit-state architecture
(`libs/brain/progress-next`, `libs/helm/progress-next`). It also holds the meter, which spartan did not have
before. Sources, each test listed once:

- Base UI `packages/react/src/progress`, commit 37df60d (v1.10.0). Ids `prg-<n>`.
- Base UI `packages/react/src/meter`, commit 37df60d (v1.10.0). Ids `mtr-<n>`.
- ng-primitives `packages/ng-primitives/progress`, commit 9c4c57d. Ids `ngprg-<n>`.
- ng-primitives `packages/ng-primitives/meter`, commit 9c4c57d. Ids `ngmtr-<n>`.
- Our own Angular traces. Ids `ng-prg-<n>`.
- 1.x tests of the progress, commit 1018df53. Ids `old-prg-<n>`, in the last part.

This file is named `progress-next-traces.md`, not `progress-traces.md`, because
`libs/brain/progress/parity/progress-traces.md` already holds the inventory of the 1.x progress and an
inventory is found by its file name. The ids are the same in both.

## The model

Nothing a user does changes a progress bar or a meter, so there is no interaction to model. What is shown is
a pure function of the inputs, in `src/lib/model/`:

- `brnRangeOf({ value, min, max })` gives the clamped value and its position in the range as a percentage.
  It is total: a value that is not a number counts as `min`, and the percentage is always within 0 and 100.
  A meter shows exactly this (`brnMeterOf`).
- `brnProgressOf({ value, min, max })` gives the progress state, a tagged union with Base UI's three
  statuses: `indeterminate` (no value, or one that is not finite), `progressing`, and `complete` (the
  clamped value equals `max`).
- `brnRangeTextOf` says which number to format and how (the position as a percentage, or the clamped value
  with the `format` input); the directive runs `Intl.NumberFormat` on that. `brnFormatLocaleOf` picks the
  locale: the `locale` input, else `en-US` on the server and the runtime locale in the browser.
- `brnProgressAriaValueText` and `brnMeterAriaValueText` give `aria-valuetext` from one of four sources: an
  `aria-valuetext` written by hand, `getAriaValueText(formatted, value)` (Base UI), `getValueLabel(value,
max, min)` (1.x and ng-primitives), or the formatted value.

Each of these is tested as a table in `brn-progress-derivation.spec.ts` and `brn-progress-text.spec.ts`.

The one thing that does happen is that a label part appears, changes its id or goes away. That is a model
with events: `BrnProgressLabelState` (`unlabelled`, `labelled`), `BrnProgressLabelEvent` (`label-added`,
`label-id-changed`, `label-removed`) and `nextBrnProgressLabelState`, with its transition table in
`brn-progress-label-table.spec.ts`. The root keeps it in a `brnProgram`; `aria-labelledby` is derived from it.

## Why the meter lives here

Base UI and ng-primitives each have a meter beside the progress. Here the meter is a set of parts in
`progress-next` (`BrnMeter`, `BrnMeterLabel`, `BrnMeterValue`, `BrnMeterTrack`, `BrnMeterIndicator`, and the
`Hlm` forms), not a `meter-next` library:

- A meter is the range half of a progress bar: the same clamping, percentage, formatting, locale,
  `aria-valuetext` and label association, without the status. A second library could not share that model
  (a model file imports values only from its own `model/` directory), so the range would be written twice or
  moved into `libs/brain/core` for two users.
- A `-next` library sits beside the 1.x library it replaces. There is no 1.x meter, and a library named
  `meter` would not be checked by the explicit-state ratchet, which reads `libs/brain/*-next`.
- The inventory already scores the meter with the progress, and one library with several parts and one
  inventory is how `resizable-next` holds its group, panel and handle.

When the rewrite takes over the `progress` name, the meter can move to its own entry point without a
change to its parts.

## How it differs from 1.x

Every row is in `libs/cli/src/generators/healthcheck/migrations/progress-1x.json`.

- A value outside the range is clamped, as in Base UI. 1.x threw.
- `min`, `format`, `locale`, `getAriaValueText`, `id` and the label, value and track parts are new.
- While indeterminate, `aria-valuetext` is "indeterminate progress" (Base UI). 1.x left it out.
- A value that is not finite is indeterminate (Base UI).
- The brain indicator has no width while indeterminate (Base UI). The helm indicator spans the track with a
  class, so its animation still runs across the whole track.
- The helm root is no longer the track; the indicator goes in `hlm-progress-track`, as in shadcn.
- `data-value` and `data-max` stay on the root and the indicator, beside Base UI's `data-indeterminate`,
  `data-progressing` and `data-complete`, which are on every part. `data-state` is gone (migration
  `progress-1x:data-state`).

Each note holds the layers and at most one status:

- no status: tests of the rewrite prove it; they carry the id as a tag.
- **deliberate difference; not applicable**: upstream and Base UI disagree, Base UI wins. What upstream
  does, what we do, why, and who is affected follow.
- **breaking**: a 1.x test whose behaviour changes on purpose, with its migration row.
- **react-only**, **not applicable**: in the last section but one; not in the total.

Layers: **browser** is a directive test (`libs/brain/progress-next/src/lib/*.spec.ts`,
`libs/helm/progress-next/src/lib/hlm-progress.spec.ts`, `apps/ui-e2e/src/progress-next/progress-next.spec.ts`);
**server** is `brn-progress.server.spec.ts`, which renders with Angular's server platform.

# Base UI progress tests

## ProgressIndicator.test.tsx

### internal styles

1. `prg-2` **determinate** (browser)
2. `prg-3` **sets zero width when value is 0** (browser)
3. `prg-4` **indeterminate** (browser)
   The brain indicator sets no width, inset or height while indeterminate. The helm indicator spans the track with a class (`ng-prg-1`).

## ProgressLabel.test.tsx

1. `prg-6` **updates and clears the progress bar label association** (browser)
2. `prg-7` **throws a descriptive error when rendered outside <Progress.Root>** (browser)
   Our message: "BrnProgress is missing. Progress parts must be placed within brn-progress." Every part throws it, not only the label.

## ProgressRoot.test.tsx

### ARIA attributes

1. `prg-11` **sets the correct aria attributes** (browser)
2. `prg-12` **should update aria-valuenow when value changes** (browser)

### data attributes

1. `prg-13` **keeps every composed part synchronized through the status cycle** (browser)
   The value part renders its text as fallback content, which leaves Angular's comment anchor in the element, so the test compares `textContent` with the empty string where upstream asks for an empty element.

### range

1. `prg-14` **normalizes the formatted value, aria-valuetext, and indicator within a custom range** (browser)
2. `prg-15` **clamps aria-valuenow, the value text, and the indicator when the value overshoots max** (browser)
3. `prg-16` **clamps aria-valuenow, the value text, and the indicator when the value undershoots min** (browser)
4. `prg-17` **formats the clamped value $expectedValue when a custom-formatted value $value is outside the range** (browser)
   A family of two.
   A family of two.
5. `prg-18` **reports complete when the value reaches or exceeds max** (browser)
6. `prg-19` **normalizes aria attributes when min equals max** (browser)
7. `prg-20` **keeps non-finite value %s indeterminate** (browser)
   A family of three.
   A family of three.

### prop: getAriaValueText

1. `prg-21` **receives the formatted and raw values for determinate and indeterminate states** (browser)

### prop: format

1. `prg-22` **formats the value** (browser)
2. `prg-23` **reflects format changes without lagging a commit** (browser)

### prop: locale

1. `prg-24` **sets the locale when formatting the value** (browser)

### server-side rendering

1. `prg-25` **formats with en-US until hydrated, then with the runtime locale** (server, browser)
   The server spec renders with the runtime locale set to `de-DE` and gets `en-US`; the hydration spec hydrates that markup and gets `de-DE`; the Playwright spec runs a browser with a German locale.

## ProgressValue.test.tsx

1. `prg-28` **renders the value when children is not provided** (browser)
2. `prg-29` **renders a formatted value when a format is provided** (browser)
3. `prg-32` **hydrates $name without a mismatch, then uses the runtime locale** (server, browser)
   A family of two. "Directly inside Root" is the value part in the root. "Inside a Suspense boundary" is the value part in a `@defer (hydrate on idle)` block with incremental hydration: the server renders it and it hydrates later. The server spec writes the markup, the hydration spec (`brn-progress.hydration.spec.ts`) hydrates it and checks that every node is the served one, that Angular logs no hydration error, and that the text is in the runtime locale afterwards.

# Base UI meter tests

## MeterIndicator.test.tsx

1. `mtr-2` **clamps the width to 100% when the value exceeds max** (browser)
2. `mtr-3` **clamps the width to 0% when the value is below min** (browser)
3. `mtr-4` **produces a finite width when min equals max** (browser)
4. `mtr-5` **sets positioning styles** (browser)
5. `mtr-6` **sets zero width when value is 0** (browser)

## MeterLabel.test.tsx

1. `mtr-8` **updates and clears the meter label association** (browser)
2. `mtr-9` **throws a descriptive error when rendered outside <Meter.Root>** (browser)
   Our message: "BrnMeter is missing. Meter parts must be placed within brn-meter."

## MeterRoot.test.tsx

1. `mtr-13` **sets the correct aria attributes** (browser)
2. `mtr-14` **defaults aria-valuetext to the localized formatted value, matching Meter.Value** (browser)
3. `mtr-15` **rounds the default aria-valuetext like the displayed value** (browser)
4. `mtr-16` **refreshes aria-valuenow, aria-valuetext, the value text, and the indicator when value changes** (browser)
5. `mtr-17` **uses the returned text and receives the formatted and raw value** (browser)
6. `mtr-18` **formats the value as its position within a custom range and keeps the indicator in sync** (browser)
7. `mtr-19` **formats the value relative to a non-zero min** (browser)
8. `mtr-20` **keeps range attributes, formatted text, and the indicator synchronized on rerender** (browser)
9. `mtr-21` **normalizes aria attributes when $label** (browser)
   A family of four. The model table adds infinity and a negative `max`.
   A family.
10. `mtr-22` **formats the value** (browser)
11. `mtr-23` **formats the clamped value while clamping range attributes and indicator width** (browser)
12. `mtr-24` **sets the locale when formatting the value** (browser)
13. `mtr-25` **formats with en-US until hydrated, then with the runtime locale** (server, browser)
    As `prg-25`.

## MeterValue.test.tsx

1. `mtr-28` **renders the value when children is not provided** (browser)
2. `mtr-29` **renders a formatted value when a format is provided** (browser)
3. `mtr-32` **hydrates $name without a mismatch, then uses the runtime locale** (server, browser)
   A family of two. As `prg-32`.

# ng-primitives progress tests

## progress-component.test.ts

1. `ngprg-1` **renders the label and value text** (browser)
2. `ngprg-2` **applies the progressbar role and ARIA attributes** (browser)
3. `ngprg-3` **associates the label via aria-labelledby** (browser)
4. `ngprg-4` **sets the indicator width based on value** (browser)
5. `ngprg-5` **updates the indicator width when value changes** (browser)
6. `ngprg-6` **marks the value element as aria-hidden** (browser)

## progress-label.test.ts

1. `ngprg-7` **should set the id attribute** (browser)
   Our generated id starts with `brn-progress-label-`.
2. `ngprg-8` **should set the for attribute to the progress id when directive is applied to a label** (browser)
   The root has a generated id (`ngprg-12`). The label also has `role="presentation"`, as Base UI's.
3. `ngprg-9` **should not set the for attribute when directive is not applied to a label** (browser)

## progress-primitive.test.ts

### roles & attributes

1. `ngprg-10` **should initialise correctly** (browser)
2. `ngprg-11` **should set role="progressbar"** (browser)
3. `ngprg-12` **should set an auto-generated id** (browser)
   Our generated id starts with `brn-progress-`.
4. `ngprg-13` **should use a custom id when provided** (browser)

### value & max state

1. `ngprg-14` **should set data-progressing when value is between min and max** (browser)
2. `ngprg-15` **should not set data-progressing when value equals max** (browser)
3. `ngprg-16` **should not set data-progressing when value equals min** (browser; deliberate difference; not applicable)
   What ng-primitives does: a value equal to `min` is neither progressing nor complete, so no status attribute is set. What we do: any determinate value below `max` is `progressing`, also 0. Why: Base UI's status is `clampedValue === max ? 'complete' : 'progressing'`, and its status is a three-way union with no fourth "not started" member; 1.x agrees (0 is `loading`, e2e `LoadingNotStarted`). Who is affected: someone porting ng-primitives styles that rely on no attribute at the start of the range; they can style `[data-value="0"]`. Tested: "is progressing at the start of the range, as in Base UI and 1.x".
4. `ngprg-17` **should set data-complete when value equals max** (browser)
5. `ngprg-18` **should not set data-complete when value is below max** (browser)
6. `ngprg-19` **should not be progressing at a non-zero min start value** (browser; deliberate difference; not applicable)
   As `ngprg-16`, with `min` 50 and a value of 50: we are `progressing`, ng-primitives sets no status. Same reason and the same test.
7. `ngprg-20` **should be complete (consistent with aria) for a value above max** (browser)
8. `ngprg-21` **should clamp the indicator width to 100% when value is above max** (browser)
9. `ngprg-22` **should not produce a NaN width for a zero-length range (min === max)** (browser; deliberate difference; not applicable)
   What ng-primitives does: with `min` equal to `max` and the value on it, the indicator is 100% wide. What we do: 0% wide. Why: Base UI's `prg-19` and `mtr-4` ("normalizes aria attributes when min equals max", "produces a finite width when min equals max") expect `0%` for exactly this input, and we cannot satisfy both. Neither is `NaN`, which is what the ng-primitives test guards. Who is affected: a progress with an empty range, which shows an empty track while its status is `complete`. Tested by `prg-19`.
10. `ngprg-23` **should clamp the indicator width to 0% when value is below min** (browser)

### ARIA value attributes

1. `ngprg-24` **should set aria-valuemin from the default min (0)** (browser)
2. `ngprg-25` **should set aria-valuemax from the default max (100)** (browser)
3. `ngprg-26` **should reflect a custom min via aria-valuemin** (browser)
4. `ngprg-27` **should reflect a custom max via aria-valuemax** (browser)
5. `ngprg-28` **should expose the raw value via aria-valuenow (not a percentage)** (browser)
6. `ngprg-29` **should keep aria-valuenow on the same scale as aria-valuemin/aria-valuemax** (browser)
7. `ngprg-30` **should expose the raw mid-range value via aria-valuenow with a custom min** (browser)
8. `ngprg-31` **should clamp aria-valuenow to min when value is below min** (browser)
9. `ngprg-32` **should clamp aria-valuenow to max when value is above max** (browser)

### aria-valuetext

1. `ngprg-33` **should default to the percentage within [min, max]** (browser)
2. `ngprg-34` **should compute the default percentage relative to a custom min/max** (browser)
3. `ngprg-35` **should support a legacy (value, max) custom valueLabel (backward compatible)** (browser)
   The 1.x input name `getValueLabel` is kept; a function of `(value, max)` works unchanged.
4. `ngprg-36` **should pass (value, max, min) to a custom valueLabel** (browser)

### indeterminate state

1. `ngprg-37` **should set data-indeterminate when value is null** (browser)
2. `ngprg-38` **should omit aria-valuenow when indeterminate** (browser)
3. `ngprg-39` **should omit aria-valuetext when indeterminate** (browser; deliberate difference; not applicable)
   What ng-primitives does: no `aria-valuetext` while indeterminate (1.x did the same). What we do: `aria-valuetext="indeterminate progress"`, or what `getAriaValueText('', null)` returns. Why: Base UI's `prg-13`, `prg-20` and `prg-21` expect exactly that, so the two cannot both hold. Who is affected: 1.x users whose tests or styles expect the attribute to be absent; the row `indeterminate-valuetext` of the 1.x migration says so, and an `aria-valuetext` written by hand still wins. Tested by `prg-13`.
4. `ngprg-40` **should restore aria-valuenow when a value is set again** (browser)

### dynamic updates

1. `ngprg-41` **should update ARIA values when the value changes** (browser)

### NgpProgressIndicator width

1. `ngprg-42` **should set width based on the progress percentage** (browser)
2. `ngprg-43` **should set width to 0% when value is 0** (browser)
3. `ngprg-44` **should set width to 100% when value equals max** (browser)
4. `ngprg-45` **should compute width against custom min/max values** (browser)
5. `ngprg-46` **should update width dynamically when value changes** (browser)

### label wiring

1. `ngprg-47` **should associate the label via aria-labelledby** (browser)
2. `ngprg-48` **should not set aria-labelledby when no label is present** (browser)
3. `ngprg-49` **should clear aria-labelledby when the label is removed** (browser)

### NgpProgressValue

1. `ngprg-50` **should set aria-hidden="true"** (browser)

### NgpProgressTrack

1. `ngprg-51` **should render as a container element** (browser)

# ng-primitives meter tests

## meter-component.test.ts

1. `ngmtr-1` **renders the label and value text** (browser)
2. `ngmtr-2` **applies correct ARIA attributes** (browser)
3. `ngmtr-3` **sets the indicator width based on value** (browser)
4. `ngmtr-4` **updates the indicator width when value changes** (browser)

## meter-primitive.test.ts

1. `ngmtr-5` **should initialise correctly** (browser)
2. `ngmtr-6` **should set role="meter"** (browser)

### ARIA attributes

1. `ngmtr-7` **should set aria-valuemin from input (default 0)** (browser)
2. `ngmtr-8` **should set aria-valuemax from input (default 100)** (browser)
3. `ngmtr-9` **should set aria-valuenow based on percentage** (browser)
4. `ngmtr-10` **should set aria-valuetext based on percentage** (browser)
5. `ngmtr-11` **should set custom aria-valuemin** (browser)
6. `ngmtr-12` **should set custom aria-valuemax** (browser)
7. `ngmtr-13` **should expose the raw value via aria-valuenow, on the same scale as min/max** (browser)
8. `ngmtr-14` **should set aria-labelledby when label is present** (browser)
9. `ngmtr-15` **should use auto-generated label id when no id is provided** (browser)
   Our generated id starts with `brn-meter-label-`.
10. `ngmtr-16` **should clear aria-labelledby when the label is removed** (browser)

### aria-valuenow clamping

1. `ngmtr-17` **should clamp aria-valuenow to min when value is below min** (browser)
2. `ngmtr-18` **should clamp aria-valuenow to max when value is above max** (browser)
3. `ngmtr-19` **should expose the raw mid-range value via aria-valuenow** (browser)

### aria-valuetext

1. `ngmtr-20` **should default to the percentage within the [min, max] range** (browser)
2. `ngmtr-21` **should support a legacy (value, max) custom valueLabel (backward compatible)** (browser)
   The input is `getValueLabel`, as on the progress.
3. `ngmtr-22` **should pass (value, max, min) to a custom valueLabel** (browser)

### dynamic updates

1. `ngmtr-23` **should update ARIA values when value changes** (browser)

### NgpMeterIndicator

1. `ngmtr-24` **should set width style based on percentage** (browser)
2. `ngmtr-25` **should update width when value changes** (browser)
3. `ngmtr-26` **should set width to 0% when value is 0** (browser)
4. `ngmtr-27` **should set width to 100% when value equals max** (browser)

### NgpMeterLabel

1. `ngmtr-28` **should render label with id** (browser)

### NgpMeterValue

1. `ngmtr-29` **should set aria-hidden="true"** (browser)

### NgpMeterTrack

1. `ngmtr-30` **should render as a container element** (browser)

# Angular traces

## Angular

1. `ng-prg-1` **keeps the helm indicator full width while indeterminate** (browser)
   The brain indicator sets no width while indeterminate (`prg-4`). The helm indicator gets `w-full` and `animate-indeterminate` instead; the Playwright test measures that it is as wide as the track and animates.
2. `ng-prg-2` **clamps instead of throwing when the value is out of bounds or max is negative** (browser)
   This trace described 1.x, which threw. The rewrite follows Base UI and clamps, so the trace now says what replaced it; the 1.x tests that expect the error are `old-prg-6` and `old-prg-7`, both breaking changes with a migration row.

## Not applicable

1. `prg-1` **describeConformance in ProgressIndicator.test.tsx** (react-only: ref type and render prop)
2. `prg-5` **describeConformance in ProgressLabel.test.tsx** (react-only: ref type and render prop)
3. `prg-8` **labels the progressbar with the id of the render element** (react-only: ProgressLabel.test.tsx, the `render` prop)
4. `prg-9` **does not reference a missing id when the render element removes it** (react-only: ProgressLabel.test.tsx, the `render` prop)
5. `prg-10` **describeConformance in ProgressRoot.test.tsx** (react-only: ref type and render prop)
6. `prg-26` **describeConformance in ProgressTrack.test.tsx** (react-only: ref type and render prop; the file has no other test)
7. `prg-27` **describeConformance in ProgressValue.test.tsx** (react-only: ref type and render prop)
8. `prg-30` **numerical value** (react-only: ProgressValue.test.tsx, children as a render function. The Angular form is the part's own content with its exported `text`: `<span brnProgressValue #shown="brnProgressValue">{{ shown.text() }}</span>`.)
9. `prg-31` **indeterminate value %s** (react-only: ProgressValue.test.tsx, children as a render function; a family)
10. `mtr-1` **describeConformance in MeterIndicator.test.tsx** (react-only: ref type and render prop)
11. `mtr-7` **describeConformance in MeterLabel.test.tsx** (react-only: ref type and render prop)
12. `mtr-10` **labels the meter with the id of the render element** (react-only: MeterLabel.test.tsx, the `render` prop)
13. `mtr-11` **does not reference a missing id when the render element removes it** (react-only: MeterLabel.test.tsx, the `render` prop)
14. `mtr-12` **describeConformance in MeterRoot.test.tsx** (react-only: ref type and render prop)
15. `mtr-26` **describeConformance in MeterTrack.test.tsx** (react-only: ref type and render prop; the file has no other test)
16. `mtr-27` **describeConformance in MeterValue.test.tsx** (react-only: ref type and render prop)
17. `mtr-30` **accepts a render function** (react-only: MeterValue.test.tsx, children as a render function)
18. `mtr-31` **passes updated arguments to the render function when value changes** (react-only: MeterValue.test.tsx, children as a render function)
19. `ngprg-52` **should update aria values, indicator width and the state value when setValue is called** (progress-state.test.ts: ng-primitives' writable state API; our value is only an input)
20. `ng-prg-3` **mirrors data-state, data-value and data-max on the indicator** (not applicable: 2.x has no `data-state`, as in Base UI)
    An intended difference (migration `progress-1x:data-state`). Base UI's `progress/root/stateAttributesMapping.ts` maps the status to `data-progressing`, `data-complete` or `data-indeterminate` and to nothing else, and these replace `data-state`. `data-value` and `data-max` stay on the indicator and stay under test: "mirrors the status, data-value and data-max of the root on the indicator, without data-state" in `brn-progress.spec.ts`. `data-value` is the clamped value.

## 1.x

Every 1.x test of the progress, once, under its spec file, with its title word for word. A trace is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/progress/src/lib/brn-progress.spec.ts

1. `old-prg-1` **should initialize with default values and set aria attributes** (browser)
2. `old-prg-2` **should display "indeterminate" state when value is null or undefined** (browser; breaking progress-1x:indeterminate-valuetext)
   The state is still `indeterminate` for `null` and `undefined` (`null` in `prg-13`; both in "mirrors the status, data-value and data-max of the root on the indicator, without data-state" in `brn-progress.spec.ts`). The test also expects no `aria-valuetext`, and that changes: it is "indeterminate progress", as in Base UI (`prg-13`).
3. `old-prg-3` **should set aria attributes based on provided value and max** (browser)
4. `old-prg-4` **should set state to "complete" when value equals max** (browser)
5. `old-prg-5` **should set state to "loading" when value is within bounds and not equal to max** (browser)
6. `old-prg-6` **should throw an error if value is out of bounds** (browser; breaking progress-1x:out-of-range-clamps)
   A value above `max` or below `min` is clamped, as in Base UI (`prg-15`, `prg-16`); nothing throws.
7. `old-prg-7` **should throw an error if max is set to a negative number** (browser; breaking progress-1x:negative-max)
   A negative `max` is not validated; the range is computed as Base UI does (`ng-prg-2`).
8. `old-prg-8` **should reflect state, value, and max in BrnProgressIndicatorComponent** (browser)
9. `old-prg-9` **should size the indicator relative to the max** (browser)
10. `old-prg-10` **should keep the indicator full width while indeterminate** (browser; breaking progress-1x:indeterminate-indicator-width)
    The brain indicator has no width while indeterminate, as in Base UI (`prg-4`). The helm indicator still spans the track (`old-prg-13`).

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

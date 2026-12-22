# Handoff: `yearsBefore` and `yearsAfter` must be whole numbers

Branch `claude/helper37-year-settings`. `injectBrnCalendarYearSettings` throws an error that names the setting, the
reason and the fix for NaN, a fraction and Infinity, from the input and from the config. The tests are in
`libs/brain/calendar-next/src/lib/brn-calendar-year-settings.spec.ts`.

## Left as it was

- A negative number counts as no years.
- A very large whole number still fails with "Invalid array length" on a calendar without limits.
- A setting is not read, so not checked, on a side where `startMonth` or `endMonth` is set.

## Reviews by a fresh agent, unedited

The first is of commit 854d86388, the second of 4e56f2c09. The wording point of the second was taken after it.

````text
**Verdict: approve. `explicit-state: pass`**

There are no blocking or medium findings. The four low ones are optional. I judged the tests by reading them, because I was told not to run them.

## Findings

1. **Low: the error gives no way out to someone who used `Infinity` for "all years".** `libs/brain/calendar-next/src/lib/brn-calendar-config.ts:119-121`
   - Failing case: a Hijri calendar with `yearsBefore` and `yearsAfter` at `Infinity` listed 1343 to 1500 (158 years) before this commit. It now throws, and the advice "a whole number such as 10" gives a different list.
   - Two replacements work today: a large whole number (`hlm-calendar-limited-years.spec.ts` lists all 158 years with 500/500), or `startMonth` and `endMonth`.
   - Fix: end the message with something like "Fix: set `yearsBefore` to a whole number such as 10, or set `startMonth` to list every year from a month on" (`endMonth` for `yearsAfter`). At least mention the changed Hijri case in the commit or PR text.

2. **Low: the "why" sentence is vague.** `brn-calendar-config.ts:120`
   - "Beside this year" does not say which side, although the function knows the name. The list also counts from the calendar's `today` input, or from the nearest supported year, not always from the current year.
   - Fix: "The year select lists that many years before today's year" (or "after"), chosen by `name`. `errorOf` in the spec has to change with it.

3. **Low: very large whole numbers still fail with the old unclear error.** `brn-calendar-config.ts:117`
   - Failing case: `[yearsBefore]="1e10"` on a Gregorian calendar passes `Number.isInteger`, then `Array.from` throws `RangeError: Invalid array length`. On Hijri the same value works, because the list is cut.
   - The commit message only claims `Infinity`, so it is not false. I would leave this as it is: a cap would be an invented limit.

4. **Low, owner's choice: negative numbers are still silently treated as 0.** `brn-calendar-config.ts:117`, kept on purpose by the test at `brn-calendar-year-settings.spec.ts:47`
   - Failing case: `yearsBefore="-3"` lists only this year and gives no hint of the mistake. `spartan-review` section 5 asks that inputs fail early and that numbers state their range.
   - The -next libraries do both. Popover's `brnPositivePixels` rejects negatives; scroll-area's `edge` clamps them to 0.
   - The commit does not change this behaviour, so it is no reason to hold it. If you want it strict, use "must be a whole number of 0 or more".

## Answers

**1. Coverage and timing**

| Source | Result |
|---|---|
| Input: text that is no number, NaN, a fraction, ±Infinity | Throws |
| Input: `null`, `undefined`, `''` | Uses the config, as before |
| Brain config: NaN, a fraction, ±Infinity | Throws |
| Brain config: `undefined` | Uses the default |
| Brain config: `null`, `''`, `'10'` (types forbid them) | Throws. `'10'` used to work and now reads "must be a whole number, got 10", which is confusing but needs a cast |
| Helm config: invalid number | Reaches the select through its inputs (`hlm-calendar-caption-selects.ts:55-56`), so it throws |
| Helm config: `null` or `''` (types forbid them) | The input reads it as not set, so the select uses the brain config or default |

The error is thrown when `options()` (or `settings.yearsBefore()` / `yearsAfter()`) is read. In practice that is the first render of the year select, not when the input is set.

An invalid value is still ignored in these cases:
- `startMonth` is set (for `yearsBefore`) or `endMonth` is set (for `yearsAfter`). If that month is cleared later, the error appears then.
- No year select is rendered, for example helm's `label` or `dropdown-months` layout.
- A valid input covers an invalid config value.

In all three the value has no effect at that moment, so I do not count them as bugs.

**2. Values that worked before**
- `Infinity` on a limited calendar did work and now throws. On a Gregorian calendar it always failed, unless `startMonth` / `endMonth` made the setting unused.
- Rejecting it everywhere is right. Otherwise the same setting would be valid or invalid depending on the date adapter. I found no doc or test that promises `Infinity`. The error does not explain the alternative well enough (finding 1).
- Finite negative whole numbers behave as before. `-Infinity` used to count as 0 and now throws; negative fractions throw too. Neither matters in practice.

**3. Form of the error**
- It has the form `<what>. <why>. Fix: <step>`, and "must be …, got …" matches popover, menu and scroll-area. It is true apart from the vague wording in finding 2.
- The libraries use both `Error` and `RangeError` for bad numbers. Popover inputs use `Error`, so this fits.

**4. Tests**
- The seven throwing cases would all fail without the check. They also catch swapped names, a check missing on one setting, a check on the input only, and `isFinite` used in place of `isInteger`.
- The last three tests (whole numbers, negatives, null or empty) pass without the change too. They protect existing behaviour and can fail for real bugs, such as rejecting negatives or treating `''` as 0.
- Optional additions:
  - An invalid `yearsBefore` with `startMonth` set, to pin that it is unused.
  - An explicit `yearsBefore="0"` against a non-zero config. This spec would not notice `??` becoming `||`.
  - One helm config case.

**5. Rules**
- Kept. The library change is a pure function called from the existing `computed`s. It adds no comments, casts, lint disables or baseline changes, and the scope matches the title.
- The commit message passes commitlint and correctly has no AI trailer.
- I found no calendar-next docs page that describes these settings, so none needs updating.

Explicit-state checklist:
1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found.
6. Coordination outside a model: none found.
7. Ratchet: none found; no file under `tools/ratchet` changed.

## What I did

- **Ran:**
  - git read commands; the diff file is identical to `origin/main...HEAD`.
  - commitlint on the commit: 0 problems.
  - Prettier on both files, output compared only: no differences.
  - A small inline Node copy of the year-list arithmetic, for the before-and-after values above. It is a copy, not the real component.
- **Only read:** the config and select files, `brnCalendarYearOptions`, the layered config helper, the helm caption selects and config, the limited-years specs, the errors of the other -next libraries, both skills and AGENTS.md.
- **Could not check:** whether the tests pass, or fail when the code is broken on purpose; also lint, typecheck, ratchet and build. I did not see the error in a real browser. I wrote nothing in the repo and made no scratch files.
````

````text
**Confirmed: findings 1 and 2 are resolved in `4e56f2c09`. Approve, `explicit-state: pass`.** One low, optional wording point remains.

## Is each sentence of the message true?

| Sentence | Verdict |
|---|---|
| "`<name>` must be a whole number, got …" | True. |
| "The year select lists that many years before/after the year of today." | The side is right, but as a count it is not exact in every case (see below). |
| "set `<name>` to a whole number such as 10" | True. |
| "or set `startMonth`/`endMonth`, whose year then ends the list on that side" | True, also on limited calendars and when the requested month lies outside. |

**Why the last sentence holds:** once that month is set, the select stops reading the setting. The calendar also moves its shown month inside `startMonth` and `endMonth` (`brnCalendarNearestMonth`), so the shown year does not extend the list past them. I found two exceptions, both too special to put in the message:
- A `startMonth` or `endMonth` outside the supported years is moved to the nearest supported one, and the list ends there.
- A custom template can give the year select its own `[month]`, which is not moved inside.

**Low, optional: the second sentence.** `libs/brain/calendar-next/src/lib/brn-calendar-config.ts:125`
- On a limited calendar the list is cut. Hijri with `yearsBefore` 500 and today in 1446 lists 103 years before today, not 500.
- When the shown year lies outside, the list is longer. With `yearsAfter` 3 and 1500 shown, it runs to 1500, which is 54 years after today.
- "Counts" is true in both cases, because it describes the setting and not the length of the list. Exact wording:

```ts
`The year select counts that many years ${side} the year of today. ` +
```

The two matching lines of `errorOf` in the spec need the same word. The current text will not mislead anyone about the fix, so I would not hold the commit for this.

## Can the two new tests fail?

- **"lets a 0 of the input win over the config": yes.** With `||` in place of `??`, the config's 5/5 would apply and the list would be 2020 to 2030, not only 2025.
- **"does not read a setting whose side startMonth or endMonth decides": yes.** If either setting were read, or checked when the input is set, `"abc"` would throw. If either month were ignored, the 2024 to 2026 list would not come out.
  - It sets both months, so it would not notice `startMonth` and `endMonth` being swapped in the select. `hlm-calendar-limited-years.spec.ts` covers that by setting one at a time, so nothing needs adding.

The expected messages are written out per side in the spec, so a swapped side or month name in the code also fails the error tests.

## Rules

- The new `YEAR_SIDES` is a module-level constant that is never written to, so it is not hidden state. All seven explicit-state items remain "none found".
- The commit message is true. `startMonth` / `endMonth` "still do that" when set to the ends of the supported years, each for its own side.
- Leaving findings 3 and 4 as they are is fine with me.

## What I did

- **Ran:** git read commands (the diff file is the head commit); commitlint on both commits, which passed; Prettier on both files with output compared only, no differences; and a small inline Node copy of the year-list arithmetic for the numbers above. That is a copy, not the real component.
- **Only read:** the new code and spec, and the code that limits and places the shown month.
- **Could not check:** the tests themselves (whether they pass, or fail when the code is broken on purpose), lint, typecheck, ratchet and build.
- I changed nothing in the repo. I made one empty scratch directory and removed it again.
````

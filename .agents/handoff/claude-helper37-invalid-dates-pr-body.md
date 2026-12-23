## PR Checklist

Please check if your PR fulfills the following requirements:

- [x] The commit message follows our
      guidelines: https://github.com/spartan-ng/spartan/blob/main/CONTRIBUTING.md#-commit-message-guidelines
- [x] Tests for the changes have been added (for bug fixes / features)
- [ ] Docs have been added / updated (for bug fixes / features)
- [x] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

## PR Type

What kind of change does this PR introduce?

- [x] Bugfix
- [ ] Feature
- [ ] Code style update (formatting, local variables)
- [ ] Refactoring (no functional changes, no api changes)
- [ ] Build related changes
- [ ] CI related changes
- [ ] Documentation content changes
- [ ] Other... Please describe:

## Which package are you modifying?

### Primitives

- [ ] accordion
- [ ] alert
- [ ] alert-dialog
- [ ] aspect-ratio
- [ ] attachment
- [ ] autocomplete
- [ ] avatar
- [ ] badge
- [ ] breadcrumb
- [ ] bubble
- [ ] button
- [ ] button-group
- [x] calendar
- [ ] card
- [ ] carousel
- [ ] chart
- [ ] checkbox
- [ ] code-block
- [ ] collapsible
- [ ] combobox
- [ ] command
- [ ] context-menu
- [ ] data-table
- [x] date-picker
- [ ] dialog
- [ ] empty
- [ ] dropdown-menu
- [ ] field
- [ ] hover-card
- [ ] icon
- [ ] input
- [ ] input-group
- [ ] input-otp
- [ ] item
- [ ] kbd
- [ ] label
- [ ] marker
- [ ] menubar
- [ ] message
- [ ] message-scroller
- [ ] native-select
- [ ] navigation-menu
- [ ] pagination
- [ ] popover
- [ ] progress
- [ ] questionnaire
- [ ] radio-group
- [ ] resizable
- [ ] scroll-area
- [ ] select
- [ ] separator
- [ ] sheet
- [ ] sidebar
- [ ] skeleton
- [ ] slider
- [ ] sonner
- [ ] spinner
- [ ] switch
- [ ] table
- [ ] tabs
- [ ] textarea
- [ ] toggle
- [ ] toggle-group
- [ ] tooltip
- [ ] trace
- [ ] typography

### Others

- [ ] trpc
- [ ] nx
- [ ] repo
- [ ] cli
- [ ] mcp

## What is the current behavior?

An invalid date (its time is NaN) breaks the 2.x calendar and date picker in different ways:

- An invalid `value` stops the render with an unnamed `RangeError`.
- An invalid `max`, `endMonth` or `dateDisabled` does not throw, but turns the next button off, shows 8 weeks, or disables every day.
- An invalid date in `value` counts as picked.
- The text field of a date picker can show "NaN/NaN/NaN".

This is question 8 of the owner's list.

## What is the new behavior?

The owner's decision:

- `month` and `defaultFocusedDate` throw an error that names the input and says how to fix it.
- Every other input counts as not set. An invalid `today` uses the clock.
- An ignored date in `value` does not count as picked.
- A range value and `{ before, after }` keep their good side. `{ from, to }` is dropped whole.
- If the app replaces an invalid value by `null` or by a good date, the calendar and the date picker take it.

## Does this PR introduce a breaking change?

- [ ] Yes
- [x] No

Nothing released changes. The `-next` entry points lose some names that only our own code used: `brnCalendarValuesEqual`
(use `brnCalendarValuesMatch`) and `BrnCalendarRef.startMonth` / `endMonth` (use `limits()`, already in PR 276).

## Other information

**Checks on `78875587e`:** 21 of 21, with 11417 brain and 818 helm tests, and 120 browser tests of calendar and date picker in
each mode (zone.js and zoneless). Not run: the full `pnpm run test`, and browser tests of other components.

**Changed assertion:** one, in `brn-date-picker-zone.spec.ts`: an invalid value gives an empty field, not "NaN/NaN/NaN".

**Known limits**

- Angular's own `Validators.required` sees the raw value, so it accepts an invalid `Date`.
- A date picker that holds only an invalid date has nothing to clear. The app keeps that date until it corrects it.
- A time zone change while `month` or `defaultFocusedDate` is invalid is lost.
- An invalid start of a range is as no start: the range is the end alone.
- After an invalid start value, an emptied calendar is dirty, because `null` is another value than an invalid date.
- If the app answers a typed date with `null`, leaving the field asks for the same text again.

**Reviews**, unedited, each from a fresh agent. The verdict of the newest is `explicit-state: pass`. The commit after it,
`3f748c168`, removes the dead function, adds tests, and was not reviewed again.

<details>
<summary>The three reviews of this change</summary>

#### Review of the change itself, of 957e3ec93 and 16566e761

Findings 1 to 4 are fixed in the commits after it, each with a test that was red first. Finding 5 is left: a time zone that
changes while `month` or `defaultFocusedDate` is invalid is not applied to the stored day. Replaced: the path of the scratch
folder before `review-invalid`, 1 time. Nothing else was edited.

explicit-state: pass

This verdict covers only the seven explicit-state checklist items. As a correctness review, **changes are needed**: two HIGH findings.

"Ran" means an esbuild bundle of the real source files, run in node. Nothing was rendered in a browser.

##### HIGH 1. Luxon: an invalid `value` locks the calendar (`calendar-next/src/lib/brn-calendar-control.ts:25`), confirmed by running

- `getTime` is right for Luxon: it gives NaN, and `filled` is false.
- `equal` still gets the raw value. It uses `brnCalendarSameDay`, then `compare`, and Luxon's `compare` returns 0 when a side is invalid. So `equal(invalid, 20 June)` is **true**, also for `[invalid]` against `[20 June]`.
- In the form-control model, picking a day is then ignored as equal. A corrected `[value]` input is ignored too, so the calendar stays stuck. By the same check, valid to invalid keeps the old day (by reading).
- The calendar inside a picker compares picks the same way (by reading). The picker's own control uses `isEqual`, which is not affected.
- `equal` is older than these commits, but it breaks the decided rule.
- **Fix:** clean both sides with `brnCalendarValidValue` in `equal`, and add a Luxon test.

##### HIGH 2. Regression without any invalid date: `[modifiers]="{ booked: undefined }"` now throws (`model/brn-calendar-valid.ts:88`), confirmed by running

- Before, `context.modifiers[name] ?? false` (`brn-calendar-views.ts:148`) made it match nothing.
- Now undefined is wrapped as `[undefined]`, which gets past `?? false`. The result is `TypeError: Cannot read properties of undefined (reading 'getFullYear')`. `null` fails the same way.
- The declared type does not allow this, but data that has not loaded yet can produce it at runtime.
- **Fix:** `brnCalendarValidMatchers(dates, matchers ?? false)`, plus a test.

##### MEDIUM 3. The picker still counts an ignored date when a day is kept (`date-picker-next/src/lib/brn-date-picker-parts.ts:78`), confirmed by running `completes`

- `selectionKept` passes the raw `control.value()` to `values.completes`, which cleans only the "before" side.
- With `[ok, bad]` and `maxSelected=2`, it returns true; `[ok]` gives false.
- With range `{ start: ok, end: bad }`, it returns true; `{ start: ok, end: null }` gives false.
- With `closeOnSelect` and a required or minimum rule, pressing the kept day closes the popup too early (effect by reading).
- **Fix:** clean the value inside `completes`.

##### MEDIUM 4. Native dates: an invalid initial value makes the control dirty at once, `equal` run, rest by reading

- `equal(bad, bad)` is false, so `brnFormControlDirty` is true before the user does anything. The picker's input and trigger get `data-dirty`, unless Angular forms supplies the dirty state.
- Each new invalid Date object is also reported to the field as a change.
- Cleaning both sides in `equal`, in the picker too, fixes this together with finding 1.

##### LOW 5. A time zone change is lost while `month` or `defaultFocusedDate` is invalid (`brn-calendar-root.ts:260-265`), confirmed by reading

- Reading the context throws before `time-zone-input` is stepped, so the event is dropped and never sent again.
- After the app corrects the input, the stored focused day and month still belong to the old zone.
- Without a zone change I see no lasting lock: the computed runs again when its input changes, and a corrected `month` sends a new `month-input`.

##### Test gaps

- No test corrects an invalid `month` or `defaultFocusedDate` after the error.
- No test uses Luxon, the kept-day path, or an undefined modifier.
- `filled` is asserted only through the picker's `data-filled`. No test covers a required rule or the standalone calendar's `filled`.
- I found no new test that passes for a wrong reason.

##### Checked, no finding

- **Input paths:** typed text, submission inputs, format functions, limits passed from the picker, parts with their own `month`, and helm code.
- **Identity:** a valid value keeps its identity. New matcher arrays appear only when the context recomputes, and I found no loop.
- **Cost:** 10,000 disabled dates take about 1.6 ms per context. Matching one 42-day grid against that list takes about 120 ms and already did.
- **Rules:** `{ from, to }`, `{ before, after }` and `today` follow the decision.

##### Checklist

1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; the new `switch` lists every kind and has no `default:`.
6. Coordination outside a model: none found.
7. Ratchet: none found; `tools/` is unchanged and the explicitState report says "ok, no count is above its baseline".

I changed nothing in the checkout. The script is `review-invalid/a.ts`.

#### Review of the fixes and of the drawer test, of afe4b2899 and 43a3c694d, and of aee749a07

Unedited, except that the headings are lower and the path of the reviewer's script is left out. Its MEDIUM and its LOW finding
and its first note are answered by `377993290`: two dates are the same when both are invalid, or both valid and equal.

**A: findings 1 to 4 are fixed, but the new `equal` adds one MEDIUM fault, and one LOW mismatch with #265 remains. `explicit-state: pass`.**
**B: good to merge, no weakened assertion.**

"Ran" means the real model files run in plain node. No vitest or browser.

##### A

**Findings 1 to 4, confirmed by reading**

- 1: both sides of `equal` are cleaned.
- 2: `matchers ?? false`.
- 3: `completes` cleans its value through `_selectionOf`.
- 4: an invalid start value is not dirty (also ran).

**MEDIUM: an owner's correction from invalid to "without it" is dropped (ran)**

- Where: `brn-form-control-settings.ts:38`, `value-input-changed`.
- `[value]` going from Invalid Date to `null`, or from `[bad, ok]` to `[ok]`, returns UNCHANGED. The control keeps the raw invalid value and relays nothing. With the old native `equal` it was stored and relayed.
- By reading: `control.value()` and the field handle keep returning Invalid Date after the owner bound `null`. A native field `validate`, or a schema at submit, can therefore still report a bad date.
- Calendar and picker views clean the value, so they look right.
- Fix idea: store the owner's new value even when it is equal, but do not relay it as a change. That is form-control code, so it is a design choice. Add a test.

**LOW: the field and the control disagree on "dirty"; this does not fit #265**

- Start invalid, pick a day, clear it. The control is clean (ran).
- #265's `brnFieldIsInitial(null, bad)` and `([], [bad])` are false (ran), so the field stays `data-dirty` (by reading).
- `null` against `[]` works.

**NOTE: a form can keep an Invalid Date that the user cannot clear**

- `equal` refuses a proposed `null`: no form write and no `valueChange` (ran).
- This is not new in the picker. Since 957e3ec93, clear and empty text propose nothing when the cleaned value is null (by reading).
- `Validators.required` accepts an Invalid Date, so the form is valid while the picker looks empty (by reading). Document it or decide on it.

**Checked, no fault (ran)**

- A form reset to `null` is stored.
- Picking a day over an invalid value is emitted and written to the form.
- Correcting to a different valid date is relayed.

**Tests (by reading)**

- They prove their titles, with two limits:
  - "stays open after a press that keeps…" never checks that the value was kept, only that the popup stays open.
  - The Luxon row uses a stub adapter whose `compare` returns 0, not Luxon.
- Missing: the owner correction above, and start invalid, pick, clear inside a field.

**Merge with 61614b868**

- `brn-calendar-control.ts` and `brn-calendar-token.ts` conflict. The right result keeps #265's `start` and DI factory plus the cleaned `filled` and `equal`. When I last looked, the working tree had exactly that, and both files were still marked unmerged (`UU`).
- #265 no longer exports `brnCalendarControlOptions(dates)`, so the new `brn-calendar-control.spec.ts` must use the provider. The working tree already does, but that change was unstaged. **Stage it with the merge.**

**Explicit-state checklist:** 1 to 7 none found. `tools/` is unchanged in these commits. I did not run the ratchet.

##### B (all by reading)

- **Does it prove the scroll?** Yes. It waits until the field's centre is within 1 px of the middle of the visible form area above the keyboard, the same target as the product code (`brn-drawer-keyboard-align.ts:54`; the 16 px margins cancel out). The handoff reports 270 px off without the scroll; I did not re-run that.
- **Can it pass wrongly?** Unlikely. A missing element gives `Infinity`. `toBeInViewport` alone would prove little, because it ignores the simulated keyboard, but it does catch a field clipped by the form.
- **Can it fail by chance?** I found no likely cause. The smooth scroll moves towards one target and the poll retries. The final focus may move during the last pixel, which could matter only to an exact screenshot.
- **Limit:** a layout change that makes the centre unreachable (scroll at its end) would fail the test although the product is right.
- **Earlier assertions:** all unchanged; the diff only adds lines.

Nothing in the checkout was changed.

#### Review of `377993290`

Unedited, except that the headings are lower. Finding 2 is fixed and most tests of finding 5 are added in the commit after it.
Findings 1 and 3 are left as known limits (see `claude-helper37-state.md`).

explicit-state: pass

**Review of 377993290: no blocker, two should-fix, three notes.** "Ran" means the pure models in plain node, not a browser or vitest.

**1. Should fix, or decide: an emptied control stays dirty after an invalid start.**
`calendar-next/src/lib/brn-calendar-control.ts:36`, `date-picker-next/src/lib/brn-date-picker.ts:55`, read by `form-control-next/src/lib/model/brn-form-control-views.ts:119`.

- **Default value:** `defaultValue` is invalid, the user picks June 20, then unpicks it. The control looks as it did at the start, but `dirty` is now true. The parent commit gave false.
- **Bound value:** the app corrects invalid to `null` with no user action. `dirty` also becomes true (parent: false).
- **Form reset:** the control's own comparison gives the same result when a form writes invalid and later `null`. With Angular forms, the form's own dirty flag wins.
- This conflicts with "an invalid date is not set". `brn-calendar-multiple-start.spec.ts` already expects a field to be clean again once the last date is taken away.
- `equal` must keep the two values different so the correction is heard. Only the dirty comparison needs to treat them as the same.
- The field has the same gap, older than this commit: `brnFieldIsInitial(null, invalid)` is false (`field-next/src/lib/model/brn-field-validity.ts:141`). Corrections now reach it, so it also becomes dirty and `required` is enforced.
- Control ran; field only read.

**2. Should fix: dead code.**
`brnCalendarValuesEqual` (`calendar-next/src/lib/model/brn-calendar-selection.ts:229`) lost its only production caller. Only its spec uses it, and it is still publicly exported. Remove it and move its cases to `brnCalendarValuesMatch`. Read.

**3. Note: one typed text can be proposed twice.**
The picker holds an invalid date. The user types a date and presses Enter, and the app answers with `null`. That now sends `value-changed`, which clears `asked`, so blur proposes the same text again. By reading, a valid value answered with `null` already does this. Ran on the text model.

**4. Note: one test case proves nothing new.**
`brn-date-picker-invalid.spec.ts`, "one date to a good one", would also pass on the parent, where invalid and valid already differed. The other three cases do test the change. Read.

**5. Note: missing tests.**

- dirty after a correction, and after pick then unpick
- a calendar with an invalid start is not dirty (helm covers only the picker, single value)
- a new invalid `Date` on every render, through the directive
- the picker's `equal` with an adapter like Luxon

**Checked without a finding**

- **New invalid object every render (ran):** single and list values cause no loop, emit or lock.
- **Owner ignores a pick (ran):** one emit per press; the next press works.
- **Adapters (ran):** `equal` is correct and symmetric for zoned and Luxon, in calendar and picker form, for single, list, range, `null`, `[]` and empty range. Validity is checked first, so Luxon's `compare` giving 0 does no harm. Jalali's NaN time is detected. Native and UTC were read.
- **Clear, or unreadable text, over an invalid-only value (read):** nothing is proposed, and the app keeps its invalid date. This is unchanged.
- **Clear over a mixed list or range (read):** proposes empty.
- **Cancelled or refused proposals (read):** they settle as before.
- **Changed assertions:** they follow the new rule; none is weakened.

**Checklist**

1. Stored state: none found.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found.
6. Coordination outside a model: none found.
7. Ratchet: no baseline or allowlist file changed; I did not run the ratchet.

</details>

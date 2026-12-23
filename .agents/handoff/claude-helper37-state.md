# Handoff: state of helper37 on 23 December 2026, 09:20 UTC

Read this first if you take over the calendars, the invalid-date question or the checks of main. No code of helper37 is
unfinished. What is left waits for the owner or for another pull request.

## Resumed on 23 December, 10:45 UTC

Question 8 and the drawer test are settled (`state-2026-12-23.md`, old numbers 8 and 15).

- **Question 8 is built** on `claude/helper37-invalid-dates`, on top of `claude/helper34-picker-months`, which must be
  merged first. The parked tests are real specs now: `hlm-calendar-invalid.spec.ts`, `hlm-date-picker-invalid.spec.ts`,
  `brn-calendar-invalid.spec.ts` and `brn-calendar-valid.spec.ts`. State of the gate and the review: see the end of this
  section.
- **Pull request body:** `claude-helper37-invalid-dates-pr-body.md`, in the layout of the template.
- **How it works:** `model/brn-calendar-valid.ts` leaves invalid dates out where the calendar and the date picker build
  their context, so the model never sees one. `brnRequireCalendarDate` throws the named error for `month` and
  `defaultFocusedDate`, also for the `month` of the grid, the label and the two selects.
- **Changed assertion:** one, `brn-date-picker-zone.spec.ts`: the field is empty for an invalid value, not "NaN/NaN/NaN".
- **Known limits:** Angular's own `Validators.required` sees the raw value of the form control, so an invalid Date passes
  it; our `data-filled` and our `required` rules do not count it. An invalid start of a range is as no start: the range
  is the end alone, as before for `start: null`.
- **After the merge of main `61614b868` (PR 265):** two dates count as the same when both are invalid, or when both are valid
  and equal (`brnCalendarSameOrInvalid`). Before that, an app that replaced an invalid value by `null` was not heard.
- **More known limits:** after an invalid start, an emptied calendar is dirty, because `null` is another value than an
  invalid date; the control and the field agree on it. To change it, the dirty comparison of `form-control-next` and
  `field-next` has to change, which every component shares: a decision for the lead. A picker over an invalid value alone
  has nothing to clear, so the app keeps its invalid date until it corrects it. If the app answers a typed date
  with `null`, leaving the field asks for the same text again, as it already does over a valid value.
- **Next:** merge in this order: `claude/helper34-picker-months`, `claude/helper37-invalid-dates`. The other two
  branches of helper37 stand on main alone and can merge at any time.

Review: a fresh agent found two serious faults, one with the Luxon adapter and one with an undefined modifier, and two
smaller ones. All four are fixed, each with a red test first. The text is at the end of
`claude-helper37-invalid-dates-review.md`. Its fifth finding is left as a known limit: a time zone that changes while
`month` or `defaultFocusedDate` is invalid is lost. Full gate on `43a3c694d`: 21 of 21 checks, and the
browser tests of calendar and date picker, 120 of 120 in each mode. After it only handoff files changed.

**Newest gate, on `78875587e`**, with main `f03388bb0` and `claude/helper34-picker-months` `317824a28`: 21 of 21 checks, 11417
brain and 818 helm tests, and the browser tests of calendar and date picker, 120 passed in each mode. 4 more are
`test.skip` in the 1.x date picker spec, as before. After it only this file changed. The drawer test (PR 281) and the
migration row (PR 282) are on main.

- **Drawer test (old number 15) is done** on `claude/helper37-drawer-keyboard-test`, proof in
  `claude-helper37-drawer-keyboard-order.md` there.
- **Migration row (old number 10) is done** on `claude/helper37-tab-row`: `tab-selects-the-date`.

## Done, on main

| Pull request            | What                                                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------------------- |
| 208, 216, 218, 221, 225 | timing fixes in unit and end-to-end tests                                                            |
| 233, 237, 243           | invalid dates in the time zone adapter, calendars with limited years, year settings that throw       |
| 244                     | a fully selected date stays selected when the field changes format                                   |
| 249                     | machine paths removed from 19 handoff files                                                          |
| 260                     | the drawer writes the keyboard inset before it measures (`claude-helper37-drawer-keyboard-order.md`) |

## Not done

1. **Owner question 8, invalid dates.** Evidence and tests are ready, no library code is written. See below.
2. **Drawer test, owner decides.** `drawer-next.spec.ts`, "publishes the software keyboard inset on the viewport while a
   field is focused", ends in one of two pictures, by chance: scrollTop 138 or 28. It moves the focus sometimes before
   the drawer has started to scroll. A (recommended): the test waits until the form has scrolled to the field, all
   present assertions stay. B: leave it and list the screenshot as noise. Do not change the test before the answer. PR 260
   makes the second picture rarer, not impossible: Base UI has the same two ends when focus leaves in the first two
   frames.
3. **Machine paths.** `helper33-combobox-reviews.md` still holds them on 21 lines. PR 231 changes the file, so clean it
   after 231 is merged. Way of working: remove the prefix, and say below the first line of the file what was replaced.
   To find them: `grep -rnE '(^|[^A-Za-z0-9_-])/(tmp|home|root)/|session_0' .agents/handoff`
4. **README.** After PR 257 it still says that the comparison of the screenshots is pending. The result: no screenshot
   changed between `d10362805` and `01c7c18c5`; one drawer screenshot varies on its own (point 2).

## Owner question 8: an invalid date given to the calendar or the date picker

Invalid means that its time is NaN. The table of every input is in `claude-helper37-invalid-dates.md`, three reviews of it
in `claude-helper37-invalid-dates-review.md`, the parked tests of answer B in `helper37-tests/`.

- 8a. A: ignore it everywhere. B (recommended): `month` and `defaultFocusedDate` throw an error that names the input,
  every other input ignores it. C: throw everywhere.
- 8b, with B: an invalid `today` uses the clock (recommended), or throws as in react-day-picker.
- 8c, with A or B: an ignored date in `value` also stops counting as picked, for `required`, `maxSelected` and the next
  emitted value (recommended), or is only not drawn.
- 8d, with A or B: a range value and `{ before, after }` keep their good side and `{ from, to }` is dropped whole
  (recommended), or every object with one bad date is dropped.

Evidence, measured on main `d10362805`:

- 208 tests, 146 red and 62 green, the same 73 red with and without a time zone.
- An invalid `value` alone breaks the render today with an unnamed `RangeError`. Beside a valid `min` or `startMonth` the
  calendar opens the wrong month without an error.
- Several inputs do not throw and still break something: `max` turns the next button off, `endMonth` shows 8 weeks,
  `dateDisabled` `{ before }` disables every day.
- react-day-picker 10.0.2 has no check. It throws by accident for `month`, `defaultMonth` and `today`.
- `BrnDateAdapter` has no `isValid`; the check is `Number.isNaN(dates.getTime(date))`.

Not measured: the date picker with several dates (PR 246) and with a range (PR 256), which are on main since then, and
the date picker with its own `timeZone`. With any answer, line 174 of `brn-date-picker-zone.spec.ts` changes.

## Browser tests of main

A merge that follows quickly cancels the run of main, and the next run tests only what its own merge changed. So merges
can go without browser tests on main (question 5 in the README, with the lines of the workflows). It happened to 244, 245,
247, 248, 250, 251 and 252. The run of PR 254 covered all of them and was green. The reference `ci-proof/baseline/main`
names the last run that wrote it, not the age of every picture.

To see what a run of main skipped, compare its `PUSH_BASE` in the log of `verify / affected` with the last commit whose
`verify` ran, then run `node tools/verify/verify.mjs --affected --list --base <that commit>`.

## Next three steps

1. Get the owner's answers to 8a to 8d and to the drawer test.
2. With an answer to question 8: run the parked tests on the main of that day, add rows for several dates, a range, and
   `timeZone` of the date picker, then change the model first. For A or C the parked tests need other expectations for
   `month` and `defaultFocusedDate`, or for every input.
3. After PR 231: clean `helper33-combobox-reviews.md`, and correct the line of the README named above.

## Branches

- `claude/helper37-readme-next`: this file, the invalid-date files, and two reviews of helper30 without machine paths.
- `claude/helper37-invalid-date-tests`: the invalid-date files alone, all of them also here.
- `claude/helper37-readme-0230`: the README of PR 257.
- All other `claude/helper37-*` branches are merged. `claude/helper37-nav-timing` shows one merge commit ahead of main
  and holds nothing else.

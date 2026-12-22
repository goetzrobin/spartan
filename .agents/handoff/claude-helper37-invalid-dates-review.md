# Reviews of the invalid date table, unedited, each from a fresh agent

## First review, of 6ccebfc74

Answered in the commits after it, except one part of finding 8, which the second review names in its item 3. The tables and the tests were changed after new runs.

Review of 6ccebfc74. I read the code and ran no tests. I ported two comparisons and the week loop to plain node to check findings 2 and 3.

Root cause: `compare` in the native, zoned, UTC and Jalali adapters returns -1 when either date is NaN (`native-date-adapter.ts`, `compare`). So "ignored" is often wrong.

**High: wrong "Today" cells, hidden by green tests (confirmed)**
Table rows are in `claude-helper37-invalid-dates.md`.

1. **`value`, one of a list:** the anchor is `value[0]` (`brn-calendar-selection.ts`, `brnCalendarSelectionAnchor`). `[bad, ok]` therefore throws today. The test only uses `[ok, bad]`.
2. **`value`, end of a range:** every day after the start gets `rangeMiddle`, 15 days for June 15 (`brn-calendar-range.ts`, `brnCalendarRangeMarks`). The test counts only `data-selected`, so it passes.
3. **`endMonth`:** `brnCalendarWeeks` runs to its limit, giving 8 weeks instead of 5. The test excludes outside days, so it misses this.
4. **`max` and `endMonth`:** the next button is disabled (`brn-calendar-views.ts`, `brnCalendarEdgeShown`). No test checks it. The picker's `max` has the same fault.

B differs from today in all four, so they should be bold with red tests. An implementation of B that leaves them broken would pass the parked files.

**High: missing cases (confirmed)**

5. **`{ before: bad }` in `dateHidden` and `modifiers`:** it hides or marks every day. The table lists only "one date".
6. **`{ before: bad, after: ok }` in `dateDisabled`:** it disables every day, and has no row.
7. **Picker `min` and `dateDisabled { before }`:** these also refuse every typed date under the default `outOfRange: 'refuse'`, through a separate path (`brn-date-picker-store.ts`, `_context`, `inRange`). A fix only in the calendar would pass every parked test.

**Medium (confirmed)**

8. **"Throws" is conditional.**
   - With a valid `month`, an invalid `value`, range start or `defaultFocusedDate` does not throw (`brn-calendar-place.ts`, `focusWithin`).
   - A valid `value` also masks an invalid `defaultFocusedDate` or `today`.
   - Only the `today` rows mention `month`.
9. **`today` with `month` set:** with a year dropdown the year list is empty, because its length is NaN (`brnCalendarYearOptions`). It is not simply "ignored".
10. **The table is helm with a Date adapter, and does not say so.**
    - The throw comes from `Intl` in `hlm-calendar.formats.ts`; I found no equivalent throw in the brain grid or label.
    - Luxon's `compare` returns 0 for NaN, so there an invalid `dateDisabled` date matches every day.

**Low (confirmed)**

11. `DayPicker.tsx:650` and `en-US.ts:77` are the weekday header label, not "the label of a day".
12. Calendar `defaultValue` is listed as not run. By reading, it reaches the same code as `value`. The calendar's form control path is not mentioned.

**Checked and correct**

- The other cited file:line references and the react-day-picker column, including version and commit.
- The bold cells match the red tests by count: 8 calendar and 11 picker per zone, so 38 of 72.
- No calendar or date picker test on main gives an invalid date to an input. The [rdp-507], `brn-date-picker-zone.spec.ts:174` and helper34 claims hold.
- Repo rules: no weakened check, machine path or private data. Prettier passes on the .md file.

**Suspected or not verified**

- I found no parked test that a correct B would fail. The error regex does fix the wording (backticked name, "invalid date", "Fix: ").
- I did not verify the red/green run or the type check.

Verdict: do not use it for the decision yet; fix the "Today" cells in 1-4, add the cases in 5-7, and strengthen the tests to match.

## Second review, of 740c2d948

Items 1 to 5 were reproduced in the browser and are in the table and the tests. Items 6 and 7 are now "Two rules to
confirm". Items 8 to 11 are corrected in the text, and item 12 is listed as not covered.

Review of `25d905491..740c2d948`. No vitest or Playwright. I bundled the calendar's pure model with the native adapter into a scratch node script and ran the input combinations. "Run" means that script; the rest is by reading. Line numbers without a file are in `.agents/handoff/claude-helper37-invalid-dates.md`.

**High: "Today" cells that are wrong or incomplete**

1. **Lines 50-53, 55, 61: "throws" is false when a valid `min` or `startMonth` is set (confirmed, run).** With today = 15 June and `min` = 10 March:
   - An invalid `month`, `value`, `defaultFocusedDate` or `today` silently opens March instead of June.
   - `startMonth` = January does the same for `month` and `value`: January opens.
   - Cause: `brn-calendar-place.ts:53`, and `tabStopOf` at `:85-98`.
   - So today can silently show the wrong month. That bears on the choice between A and B, and no parked test covers it.

2. **Lines 52-53: "ignored if `month` is set" is wrong by the file's own definition (line 44), which includes the tab stop (confirmed, run).**
   - `value` bad, `month` August, today 15 June: tab stop is 1 August; without `value` it is 15 August.
   - `[bad, 20 June]` with `month` June: tab stop 15; with `[20 June]` it is 20.
   - A bad `value` also hides a valid `defaultFocusedDate`.
   - The tests miss this because `month`, `today` and the valid list entry are all `ok` (calendar spec:7, 17, 88).

3. **Line 61: `today` does not throw either if `value` or `defaultFocusedDate` is set (confirmed, run).** No day is today and the year list is empty. The earlier review said this in finding 8. Its file claims findings 1 to 12 are answered, but this part is not.

4. **Line 62: `{ from, to }` with one bad end is not ignored in range mode with `excludeDisabled` (confirmed, run).** With `{ from: bad, to: 20 June }` and start 16 June, pressing 25 June restarts the range instead of completing 16-25. `{ from: 20 June, to: bad }` does the same. Cause: `brn-calendar-matchers.ts:230-234`. This B cell should be bold and has no red test.

5. **Line 54: a list ending with a bad date is ignored only when drawn (confirmed, run).** With `maxSelected` = 2, `[ok, bad]` counts as full, so the next press replaces the whole list. Without a maximum, the invalid date stays in the emitted value.

**Medium: undecided points**

6. **"Ignored" is not defined for the value itself.** An invalid value counts as filled today (`brn-calendar-selection.ts:170-174`, run; for the picker `brn-form-control.ts:241`, read). The table does not say whether A and B drop it from filled state, `required`, `maxSelected` and later emitted values.

7. **Half-valid objects follow two rules.** A range value and `{ before, after }` keep the good half; `{ from, to }` is dropped whole. A B that treats the bad end as unset would match one day and fail the parked rows `from` and `to` (calendar spec:64-65). The owner should confirm this rule.

8. **Line 80 mixes formats (confirmed by reading).** "NaN/NaN/NaN" comes from the test's `editFormat`; the default gives "Invalid Date" (`brn-date-picker-config.ts:20-29`). A `displayFormat` built on `Intl` would throw when the page renders.

9. **Line 24 leaves out that an invalid `value` can already break the render today**, so C looks worse against today than it is.

**Low**

10. `{ before: bad }` also turns off both navigation buttons (run); lines 63-64 and 84 mention only the days.
11. "Adds three weeks" (line 22) holds only for a five-week month: the loop runs to 8.
12. The parked tests cover first render only, not a valid input that later becomes invalid.

**Checked and correct**

- Other calendar cells: `min`, `max`, `startMonth`, `endMonth`, end of a range, `{ before }` and both interval rows (run); `dateHidden` and `modifiers` (read, same matcher).
- Picker rows for `min`, `max`, `dateDisabled` and typed text (read).
- The react-day-picker column, version, commit and every cited line.
- Statements 1-4, 5 (except item 11) and 7, and the Luxon note.
- Every claim under "Tests that would change".
- Bold cells match the red tests: by my count 34 + 14 per zone, 160 tests in all. No bold row lacks a red test; the gaps are the combinations above.
- No parked test passes for a wrong reason, apart from the fixture blind spot in item 2.
- AGENTS.md: no weakened check, machine path or private data.

I did not verify the red/green run or the type check. My script covers the native adapter only.

**Verdict: no, not as it stands. Correct items 1-5 and define "ignored" for the value (6) first; the A, B and C columns otherwise follow their definitions.**

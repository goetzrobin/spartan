# Review of 6ccebfc74, unedited, from a fresh agent that saw only the diff

Answered in the commits after it: findings 1 to 12. The tables and the tests were changed after new runs.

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

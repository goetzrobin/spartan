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

## Third review, of 26c4ac0dc

The conditions of findings 1 to 6 are in the table. Findings 7 to 11 stay here only. The typed date test now expects the
exact date, and `today` beside `defaultFocusedDate` has a test. The other missing tests are not written.

Review of `25d905491..26c4ac0dc`. I bundled the calendar's pure model with the native adapter and ran every calendar row beside about 25 other input sets. "Run" means that script, not a browser. The zoned adapter's `compare` also gives -1 for NaN (run); I did not run it through the grid. `T` = `.agents/handoff/claude-helper37-invalid-dates.md`, `C` / `P` = the calendar / picker spec.

## A cell is wrong

None for the input given alone, or beside the inputs its cell names.

## Right, but leaves out a condition

**Medium**

1. **T:71 `min`, "throws"** (run). With a valid `startMonth` it does not throw. The calendar is identical to one without `min`, because `brnCalendarEarliest` falls back to `navStart`. This is the closest to a wrong cell, since it has no footnote.
2. **T:100 picker `value`, "no calendar on opening"** (model run, picker wiring read). Footnote (1) applies here too. With a valid picker `min`, the popup opens on the month of `min`. A valid `month` or `startMonth` on the inner calendar does the same.
3. **T:75 `today`** (run).
   - With `month` set, the tab stop also moves: 1 June instead of 15 June.
   - The year select keeps its years when `startMonth` and `endMonth` are both valid.
4. **T:65 `defaultFocusedDate`, "no error if `month` or `value` is set"** (run). With `month` August, the tab stop is 1 August instead of 15 August. The `value` row states this effect; this one does not.
5. **T:74 `endMonth`, "the next button is off"** (run). With a valid later `max` the button works. The 8 weeks and the empty year select remain.
6. **T:67 list that starts with one** (run). It also counts for `maxSelected`; only T:68 says so. Any invalid entry also counts for `minSelected` and `required`, so the last valid date can be removed.

**Low**

7. **T:72 `max`** (run). With a valid `endMonth`, the month select no longer disables the months after it.
8. **T:70 end of a range** (run). `{ start: null, end: bad }` throws; the cell assumes a start.
9. **T:69 start of a range** (run). With `month` set, picking a day after the end restarts the range instead of extending it.
10. **T:66 and T:70** (run). With `preserveTime`, picking a day gives another invalid date, so a pick does not repair the value.
11. **T:101 picker `min`** (model run, wiring read). The calendar opens if the inner calendar has a valid `startMonth`. Typed dates are still refused.

The remaining rows held in every combination, including `{ from, to }` with `excludeDisabled`. Picker typed-text cells are by reading.

## Parked tests

| Test      | Row                     | Proves column B? |
| --------- | ----------------------- | ---------------- |
| C:92-98   | T:64, 65                | yes              |
| C:103     | null = not set (T:6)    | yes              |
| C:109-118 | T:66-74                 | yes, for drawing |
| C:124-129 | T:66 with (1)           | yes              |
| C:132     | T:68                    | yes              |
| C:139-147 | T:77                    | yes              |
| C:149-153 | T:76-81                 | yes              |
| C:155     | T:81                    | yes              |
| C:173-184 | T:75                    | yes              |
| P:38, 45  | T:100, field and button | yes              |
| P:50      | T:100-104, opening      | yes              |
| P:64      | T:101-104, typing       | weakly           |

The calendar tests compare with a calendar without the bad date. A fix that only stops the throw, or drops a whole range, fails.

**Weak (confirmed by reading):** P:74 only checks that the value is not null, so a wrong or invalid date would pass. It should expect 10 June 2025. P:75 proves nothing, because a refused text also stays in the field.

**Overclaim:** T:20 says the tests want the error for `defaultFocusedDate` "with every other input set". They cover only `month`, `value` and `min`.

**No test for:**

- `today` beside `defaultFocusedDate`, which T:75 names
- a list start, range start or `defaultValue` beside `min` or `startMonth` (footnote 1)
- `defaultFocusedDate` beside `startMonth`
- a list that starts with a bad date and `maxSelected`
- the combinations in findings 1, 2, 5 and 7-11
- T:105, typed text that parses to an invalid date (not bold)

Every bold cell has at least one red test. By my model, 58 calendar and 14 picker tests per zone are red, and the total is 206; both match T:135. I did not run the specs.

**Verdict: no "Today" cell is wrong on its own terms, but six rows (T:65, 67, 71, 74, 75, 100) leave out a condition that matters; every parked test asserts what its row says, except that the typed-date test (P:64) is too weak to prove the right date is taken.**

## Review of the change itself, of 957e3ec93 and 16566e761

Findings 1 to 4 are fixed in the commits after it, each with a test that was red first. Finding 5 is left: a time zone that
changes while `month` or `defaultFocusedDate` is invalid is not applied to the stored day. Replaced: the path of the scratch
folder before `review-invalid`, 1 time. Nothing else was edited.

explicit-state: pass

This verdict covers only the seven explicit-state checklist items. As a correctness review, **changes are needed**: two HIGH findings.

"Ran" means an esbuild bundle of the real source files, run in node. Nothing was rendered in a browser.

### HIGH 1. Luxon: an invalid `value` locks the calendar (`calendar-next/src/lib/brn-calendar-control.ts:25`), confirmed by running

- `getTime` is right for Luxon: it gives NaN, and `filled` is false.
- `equal` still gets the raw value. It uses `brnCalendarSameDay`, then `compare`, and Luxon's `compare` returns 0 when a side is invalid. So `equal(invalid, 20 June)` is **true**, also for `[invalid]` against `[20 June]`.
- In the form-control model, picking a day is then ignored as equal. A corrected `[value]` input is ignored too, so the calendar stays stuck. By the same check, valid to invalid keeps the old day (by reading).
- The calendar inside a picker compares picks the same way (by reading). The picker's own control uses `isEqual`, which is not affected.
- `equal` is older than these commits, but it breaks the decided rule.
- **Fix:** clean both sides with `brnCalendarValidValue` in `equal`, and add a Luxon test.

### HIGH 2. Regression without any invalid date: `[modifiers]="{ booked: undefined }"` now throws (`model/brn-calendar-valid.ts:88`), confirmed by running

- Before, `context.modifiers[name] ?? false` (`brn-calendar-views.ts:148`) made it match nothing.
- Now undefined is wrapped as `[undefined]`, which gets past `?? false`. The result is `TypeError: Cannot read properties of undefined (reading 'getFullYear')`. `null` fails the same way.
- The declared type does not allow this, but data that has not loaded yet can produce it at runtime.
- **Fix:** `brnCalendarValidMatchers(dates, matchers ?? false)`, plus a test.

### MEDIUM 3. The picker still counts an ignored date when a day is kept (`date-picker-next/src/lib/brn-date-picker-parts.ts:78`), confirmed by running `completes`

- `selectionKept` passes the raw `control.value()` to `values.completes`, which cleans only the "before" side.
- With `[ok, bad]` and `maxSelected=2`, it returns true; `[ok]` gives false.
- With range `{ start: ok, end: bad }`, it returns true; `{ start: ok, end: null }` gives false.
- With `closeOnSelect` and a required or minimum rule, pressing the kept day closes the popup too early (effect by reading).
- **Fix:** clean the value inside `completes`.

### MEDIUM 4. Native dates: an invalid initial value makes the control dirty at once, `equal` run, rest by reading

- `equal(bad, bad)` is false, so `brnFormControlDirty` is true before the user does anything. The picker's input and trigger get `data-dirty`, unless Angular forms supplies the dirty state.
- Each new invalid Date object is also reported to the field as a change.
- Cleaning both sides in `equal`, in the picker too, fixes this together with finding 1.

### LOW 5. A time zone change is lost while `month` or `defaultFocusedDate` is invalid (`brn-calendar-root.ts:260-265`), confirmed by reading

- Reading the context throws before `time-zone-input` is stepped, so the event is dropped and never sent again.
- After the app corrects the input, the stored focused day and month still belong to the old zone.
- Without a zone change I see no lasting lock: the computed runs again when its input changes, and a corrected `month` sends a new `month-input`.

### Test gaps

- No test corrects an invalid `month` or `defaultFocusedDate` after the error.
- No test uses Luxon, the kept-day path, or an undefined modifier.
- `filled` is asserted only through the picker's `data-filled`. No test covers a required rule or the standalone calendar's `filled`.
- I found no new test that passes for a wrong reason.

### Checked, no finding

- **Input paths:** typed text, submission inputs, format functions, limits passed from the picker, parts with their own `month`, and helm code.
- **Identity:** a valid value keeps its identity. New matcher arrays appear only when the context recomputes, and I found no loop.
- **Cost:** 10,000 disabled dates take about 1.6 ms per context. Matching one 42-day grid against that list takes about 120 ms and already did.
- **Rules:** `{ from, to }`, `{ before, after }` and `today` follow the decision.

### Checklist

1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; the new `switch` lists every kind and has no `default:`.
6. Coordination outside a model: none found.
7. Ratchet: none found; `tools/` is unchanged and the explicitState report says "ok, no count is above its baseline".

I changed nothing in the checkout. The script is `review-invalid/a.ts`.

## Review of the fixes and of the drawer test, of afe4b2899 and 43a3c694d, and of aee749a07

Unedited, except that the headings are lower and the path of the reviewer's script is left out. Its MEDIUM and its LOW finding
and its first note are answered by `377993290`: two dates are the same when both are invalid, or both valid and equal.

**A: findings 1 to 4 are fixed, but the new `equal` adds one MEDIUM fault, and one LOW mismatch with #265 remains. `explicit-state: pass`.**
**B: good to merge, no weakened assertion.**

"Ran" means the real model files run in plain node. No vitest or browser.

### A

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

### B (all by reading)

- **Does it prove the scroll?** Yes. It waits until the field's centre is within 1 px of the middle of the visible form area above the keyboard, the same target as the product code (`brn-drawer-keyboard-align.ts:54`; the 16 px margins cancel out). The handoff reports 270 px off without the scroll; I did not re-run that.
- **Can it pass wrongly?** Unlikely. A missing element gives `Infinity`. `toBeInViewport` alone would prove little, because it ignores the simulated keyboard, but it does catch a field clipped by the form.
- **Can it fail by chance?** I found no likely cause. The smooth scroll moves towards one target and the poll retries. The final focus may move during the last pixel, which could matter only to an exact screenshot.
- **Limit:** a layout change that makes the centre unreachable (scroll at its end) would fail the test although the product is right.
- **Earlier assertions:** all unchanged; the diff only adds lines.

Nothing in the checkout was changed.

## Review of `377993290`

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

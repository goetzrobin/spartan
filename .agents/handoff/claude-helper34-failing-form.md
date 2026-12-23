# Handoff of helper34: calendar and date picker, state of 2026-12-23

Details, design notes and older open items are in `helper34-calendar.md`. Reviews are in `helper34-reviews/`, unedited.

## Branches

They stand on each other in this order; each one contains those above it. Pull requests go in the same order.

| branch                          | what                                    | last full gate                                                |
| ------------------------------- | --------------------------------------- | ------------------------------------------------------------- |
| `claude/helper34-picker-months` | months and hidden days on the picker    | `317824a28`, its head: green, main `190183abf` merged. PR 276 |
| `claude/helper34-failing-form`  | change-settled                          | `988ca3117`: green. Head `4e0a7da79` adds only that merge     |
| `claude/helper34-clear-button`  | disabled buttons, clear is no tab stop  | not gated, head `46b972903`                                   |
| `claude/helper34-day-labels`    | "Today" and "selected" in the day names | not gated, head `bccde7ff9`                                   |
| `claude/helper34-month-motion`  | `animate`: the months slide             | not gated                                                     |

In the gate of `988ca3117` the lint step was killed for lack of memory, with no lint error. Run again alone, it passed.
Merged: range (256), limits (262), multiple (246), the calendar (238). `claude/helper34-caret-test` is one old test commit.

## Checks not run

- clear button (`4ae0d7df1`): ran the helm date picker specs (58), ESLint, prettier, the type checks. After the fixes of the
  reviews: not the brain date picker specs, no full gate, no browser tests.
- day labels (`db3739bb6`): ran the helm calendar and date picker specs before the last fix, and the two specs it touches after
  it. No full gate. `calendar-next.spec.ts` of the browser tests was changed and not run.
- month motion: ran the helm calendar specs (542), the server specs and the table of the slide (22), ESLint, prettier, the type
  checks and the parity check. No full gate. The three new browser tests and the new story did not run yet, so the entry
  `calendar-next--animate: 0` in the accessibility baseline is not proven.

## Reviews

| review | commit      | verdict                                                                                                                          |
| ------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 34     | `b479c2bd3` | months: explicit-state pass, no behaviour bug; its test and README findings were fixed in `e2a1b7d19`                            |
| 35     | `9ce0f2628` | changes needed: a stale place was told last. Fixed                                                                               |
| 36     | `c278c6deb` | changes needed: a changed time zone lost the month, a closed day told nothing. Fixed                                             |
| 37     | `0034ce256` | changes needed: a closed day followed by a focus or an opened view told nothing. Fixed, except the listed limits                 |
| 38     | `2c5a00cf0` | changes needed: the calendar told a place it did not store, wrong when the day opened again. Fixed                               |
| 39     | `01141920f` | explicit-state pass, would merge. Its first finding is the accepted limit "worse than main"                                      |
| 40     | `442cc232f` | clear button: explicit-state pass, changes needed: `data-disabled` was lost as well. Findings 1, 2, 3 and 5 fixed in `163fb00af` |
| 41     | `b0572136b` | clear button and day labels: explicit-state pass, changes needed: the middle of a range was not called selected. Fixed           |
| 42     | `3eb08d3f6` | sliding months: changes needed. Findings 1 to 6 and 8 to 11 fixed, 7 is in the README. No review has read the fixes              |

## Open decisions

- Owner: what an invalid `Date` does in `hlm-calendar`: ignore it everywhere, do as react-day-picker, or throw. Red tests are
  in `helper34-tests/hlm-calendar-invalid.spec.ts.txt`. Nothing is built.
- Owner: whether the five rules "A command that can throw app code" go into `AGENTS.md`, and the out-of-date status line of the
  date picker in `tools/parity/roadmap.json`. Do not edit either before the answer.
- For the owner to know: the clear button beside a trigger WITHOUT a text field stays a tab stop, because there is no text to
  delete. That differs from Base UI.
- Finding 4 of review 40 is open: in the lyra style a read-only field looks disabled, because its group dims for any disabled
  button (`style-lyra.css`). That file is outside our scope.

## Next three steps

1. Run the full gate on `claude/helper34-month-motion`, which contains all the others, and a short review of its last fixes.
2. The other open react-day-picker traces (30): the month select names (`rdp-71`, `72`), a focused day that closes (`rdp-655`),
   label functions (`rdp-134`, `135`, `204`), the Persian day picker (`rdp-906` to `913`). Several wait for the owner.
3. The root `[id]` that changes while the popup is open (`helper34-tests/brn-date-picker-root-id.spec.ts.txt`), when
   `ownerRenamed()` is on main. After that the queue in `helper34-calendar.md`.

## Pull request text: months (`317824a28`, PR 276)

Title: `feat(date-picker): limit the months and hide days on the date picker`. Tick: Feature, calendar, date-picker, cli, all four
checklist items. Breaking change: No (none against a release).

**What is the current behavior?** `startMonth`, `endMonth` and `dateHidden` on a calendar inside a date picker hold for presses, but a
typed date gets past them.

**What is the new behavior?** They are inputs of the date picker and hold for presses and typed text. On the calendar inside a
picker each one is an error in dev mode; in production the value of the picker wins. The year select follows the months of
the date picker. The README says how a month is read in another time zone and that a range may contain hidden days.

**Breaking change** Only against main, not against a release: move the three inputs from the calendar to the date picker. The
migration row of the calendar inside the picker names all nine settings.

**Other information** Explicit-state review: pass (`review-34-b479c2bd3-picker-months.txt`). It found no behaviour bug; two weak
tests and a README gap were fixed afterwards. Full gate green on `317824a28`.

## Pull request text: change-settled

Title: `fix(calendar): tell the day and month of a pick also when the form throws`. Tick: Bugfix, calendar, cli, all four
checklist items. Breaking change: No for a release; see the visible differences.

**What is the current behavior?** When a form control throws while it takes a picked day, the calendar never tells
`focusedDateChange` and `monthChange`, so the parent keeps the old month.

**What is the new behavior?** The proposal is the last command of its step. The calendar answers its outcome with
`change-settled` and tells the day and month it is on now. A pick on its own is unchanged: value, day, month.

Visible differences against main, in the `valueChange` handler of a pick of 1 July:

1. It changes the time zone: main told day and month of the old zone, then the day of the new one. Now the day and month of the
   new zone.
2. It disables 1 July: main told 1 July. Now 2 July, the day the calendar is on.
3. **Also outside a pick:** when `min`, `max`, `dateDisabled`, `dateHidden`, `startMonth`, `endMonth` or `numberOfMonths` has moved the
   calendar, the next focus on a day, press on a day or opened months or years view tells the place. main told nothing (for
   `numberOfMonths` only the day). Ten cells of the transition table changed: `view-opened/cursor-out-of-range` in `resting`,
   `active`, `arriving`, `beyond`, `moving` and the five `-asking` states.
4. It picks 20 June: main told 1 July, July, 20 June, June. Now 20 June, June.
5. It opens September: main told 1 July and July, then September. Now September only.

Worse than main, accepted: a handler that disables the picked day and then picks a month or a year hears nothing after the
value; one that sends a key hears the month but not the day. main told 1 July and July, which was not the final place
either. Three tests with "limit" in the title pin this.

`brnCalendarMonthReplaced` is no longer exported from `calendar-next`; nothing in the repository used it.

**Other information** Explicit-state reviews 35 to 39: the first four asked for changes, all fixed or listed as limits; the last one,
on `01141920f`, is a pass. After it came only tests, the handoff and a merge of main. Run against main `a7ea5c2da`, 19 of the
23 tests that the two new spec files had then fail; the other 4 pin unchanged behaviour. Full gate green on `f577d3b04`,
with 49 of 49 browser tests on the built app. Against the dev server 2 to 3 explorer tests miss their 5 s limit on a slow
machine: the preview was ready after 3.2 to 5.1 s in 18 loads, 6 each on this branch, main and months. No limit was raised.

## Pull request text: clear button

Title: `fix(date-picker): mark the buttons of a locked date picker as disabled`. Tick: Bugfix, date-picker, cli, all four items.

**What is the current behavior?** In a disabled or read-only picker the trigger and the clear button lose `disabled` and `data-disabled`
at the first render when they are an `hlmBtn` or `hlmInputGroupButton` too, as in every story. A press does nothing, but the
button looks enabled and is a tab stop.

**What is the new behavior?** Both attributes stay. The clear button of a field is no tab stop any more, as in Base UI. **The keyboard
way to clear the date:** delete the text of the field and press Enter, or leave the field; a test proves it. A clear button
beside a trigger without a field stays a tab stop. `hlmDatePickerClear` has the look of a group button itself.

**Breaking change** No for a release. 1.x had the clear button in the tab order: migration row `clear-tab-stop`.

## Pull request text: day labels

Title: `feat(calendar): name today and the selected days as react-day-picker does`. Tick: Feature, calendar, all four items.

**What is the new behavior?** The button of today is called "Today, Monday, November 21, 2022" and a selected day ends with ", selected".
`todayLabel` and `selectedLabel` change the words; an empty one is left out. Closes `rdp-194` and `rdp-195` (942 to 944). An app in
another language sets both, like the other labels, or gets the English words.

## Pull request text: month motion

Title: `feat(calendar): slide the months when animate is set`. Tick: Feature, calendar, all four items. Breaking change: No, off by
default.

**What is the new behavior?** `animate` on `hlm-calendar` slides the old month out and the new one in, as `animate` of react-day-picker.
The old month is an inert copy that goes when the animation of its caption ends. Closes `rdp-228` to `rdp-286` (944 to 1,003 traces).
Different from upstream, on purpose: without a running animation (reduced motion) the copy goes at once, where upstream
waits for an event that never comes; and an untouched calendar that follows a late value does not slide.

## Known limits of change-settled

- The accepted one above.
- With a controlled `[month]`, a closed day is stored without a word when the focus leaves the days first.
- A handler that picks another day and changes the time zone steps the queued pick with the dates of the new zone (suspected).
- `report-kept` stands before the two emits. No failing case was found.

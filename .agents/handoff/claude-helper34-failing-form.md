# Handoff of helper34: calendar and date picker, state of 2026-12-23

Details, design notes and older open items are in `helper34-calendar.md`. Reviews are in `helper34-reviews/`, unedited.

## Branches

They stand on each other in this order; each one contains those above it. Pull requests go in the same order.

| branch                          | what                                    | last full gate                                    |
| ------------------------------- | --------------------------------------- | ------------------------------------------------- |
| `claude/helper34-picker-months` | months and hidden days on the picker    | `065c8fcbe`, its head, main `482e2bdd0` merged in |
| `claude/helper34-failing-form`  | change-settled                          | `f577d3b04`; the head `988ca3117` is not gated    |
| `claude/helper34-clear-button`  | disabled buttons, clear is no tab stop  | not gated                                         |
| `claude/helper34-day-labels`    | "Today" and "selected" in the day names | not gated                                         |

Merged: range (256), limits (262), multiple (246), the calendar (238). `claude/helper34-caret-test` is one old test commit.

## Checks not run

- change-settled: after `f577d3b04` came two merges of main, three tests with "limit" in the title and the handoff. Those tests and
  the type check passed; the full gate, the build and the browser tests did not run on `988ca3117`.
- clear button (`163fb00af`): ran the helm date picker specs (56) and, before the review's fixes, the brain date picker specs
  (896), ESLint, prettier and both type checks. The full gate and the browser tests did not run. Review 40 read the version
  before the fixes.
- day labels: ran the helm calendar and date picker specs (578), ESLint, prettier, the type check and the parity check. No
  review yet, no full gate, and `calendar-next.spec.ts` of the browser tests was changed but not run.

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

1. Gate `claude/helper34-failing-form`, then the clear button, then the day labels, and get the day labels reviewed.
2. The month animation (`rdp-232` to `rdp-286`, 55 of the 85 open react-day-picker traces).
3. The root `[id]` that changes while the popup is open (`helper34-tests/brn-date-picker-root-id.spec.ts.txt`), when
   `ownerRenamed()` is on main. After that the queue in `helper34-calendar.md`.

## Pull request text: months (`065c8fcbe`)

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
tests and a README gap were fixed afterwards. Full gate green on `065c8fcbe`.

## Pull request text: change-settled

In `claude-helper34-failing-form-pr.md`, in the layout of the template.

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

## Known limits of change-settled

- The accepted one above.
- With a controlled `[month]`, a closed day is stored without a word when the focus leaves the days first.
- A handler that picks another day and changes the time zone steps the queued pick with the dates of the new zone (suspected).
- `report-kept` stands before the two emits. No failing case was found.

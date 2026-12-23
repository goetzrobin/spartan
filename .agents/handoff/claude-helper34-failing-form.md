# Handoff of helper34: calendar and date picker, state of 2026-12-23

Details, design notes and older open items are in `helper34-calendar.md`. Reviews are in `helper34-reviews/`, unedited.

## Branches

| branch                          | head                      | last fully gated | state                                                          |
| ------------------------------- | ------------------------- | ---------------- | -------------------------------------------------------------- |
| `claude/helper34-range`         | `2bb591d26`               | `2bb591d26`      | merged, PR 256                                                 |
| `claude/helper34-picker-limits` | `aecd2b273`               | `aecd2b273`      | PR 262 open                                                    |
| `claude/helper34-picker-months` | `088dd2eb7`               | `088dd2eb7`      | no pull request yet, comes after 262                           |
| `claude/helper34-failing-form`  | the commit with this file | `f577d3b04`      | change-settled, contains limits and months, comes after months |
| `claude/helper34-caret-test`    | `9a436fb3d`               | not gated here   | one old test commit, left alone on purpose                     |

`claude/helper34-calendar` (PR 238) and `claude/helper34-multiple` (PR 246) are merged.

## Checks not run

On `claude/helper34-failing-form` after `f577d3b04` there are three commits: a merge of main `468b22019`, one test commit
(`6c6e4a58e`) and this file. For them ran: the closed-day spec (16 of 16), ESLint, prettier, commitlint, the type check of the
brain specs and the migration docs check. NOT run: the full gate, the browser tests and the build. Run them on the new head
before the pull request. The five reviews did not read the last two test commits.

## Reviews

| review | commit      | verdict                                                                                                          |
| ------ | ----------- | ---------------------------------------------------------------------------------------------------------------- |
| 34     | `b479c2bd3` | months: explicit-state pass, no behaviour bug; its test and README findings were fixed in `e2a1b7d19`            |
| 35     | `9ce0f2628` | changes needed: a stale place was told last. Fixed                                                               |
| 36     | `c278c6deb` | changes needed: a changed time zone lost the month, a closed day told nothing. Fixed                             |
| 37     | `0034ce256` | changes needed: a closed day followed by a focus or an opened view told nothing. Fixed, except the listed limits |
| 38     | `2c5a00cf0` | changes needed: the calendar told a place it did not store, wrong when the day opened again. Fixed               |
| 39     | `01141920f` | explicit-state pass, would merge. Its first finding is the accepted limit "worse than main"                      |

## Open decisions

- Owner: what an invalid `Date` does in `hlm-calendar`: ignore it everywhere, do as react-day-picker, or throw. Red tests are
  in `helper34-tests/hlm-calendar-invalid.spec.ts.txt`. Nothing is built.
- Owner: whether the five rules "A command that can throw app code" go into `AGENTS.md`, and the out-of-date status line of the
  date picker in `tools/parity/roadmap.json`. Do not edit either before the answer.
- Decided by the lead: the clear button follows Base UI (`tabindex="-1"`) only if a test proves that the keyboard can still
  clear the date by deleting the text of the field. Add a migration row if it was a tab stop in 1.x.

## Next three steps

1. Months: when 262 is on main, open its pull request with the text below. Then run the full gate on
   `claude/helper34-failing-form` and open change-settled after months.
2. `hlmDatePickerClear` with `hlmInputGroupButton` (three stories: input, multiple input, range input). `BrnDatePickerClear` binds
   `[attr.disabled]` from its input or the locked store, `BrnButton` from its input only, so they can disagree in a locked
   picker. Read in the source, NOT reproduced: write the red test first. The way out that helper31 uses: the helm clear part takes the
   button classes itself and the story drops `hlmInputGroupButton`. Add `brnDefaultButtonType()` there when
   `claude/helper38-part-type` is on main; helper38 left this class out for us.
3. The root `[id]` that changes while the popup is open (`helper34-tests/brn-date-picker-root-id.spec.ts.txt`), when
   `ownerRenamed()` is on main. After that the queue in `helper34-calendar.md`.

## Pull request text: months (`088dd2eb7`)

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
tests and a README gap were fixed afterwards. Full gate green on `088dd2eb7`.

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

## Known limits of change-settled

- The accepted one above.
- With a controlled `[month]`, a closed day is stored without a word when the focus leaves the days first.
- A handler that picks another day and changes the time zone steps the queued pick with the dates of the new zone (suspected).
- `report-kept` stands before the two emits. No failing case was found.

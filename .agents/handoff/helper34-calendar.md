# Handoff: calendar-next and the date picker (helper34, branch `claude/helper34-calendar`)

`pnpm parity date-picker` (and `--report`) is the authoritative list of open traces; this file says why
they are open and what comes next.

## Scope

- Allowed: `libs/brain/calendar-next`, `libs/helm/calendar-next`, `libs/brain/date-picker-next` (helm
  later), `libs/brain/date-picker/parity`, `PARITY.md` (generated), the calendar-next story and test
  pages, a new page at 0 in `tools/ratchet/a11y-baseline.json`, new entries in the ui docs snapshot
  (own commit), and rows in `calendar-1x.json` with the docs data made from it.
- Not allowed: every 1.x library, the rest of `tools/`, `.github`, the other `-next` libraries,
  `libs/brain/date-time`. A change one of them needs goes to the lead as a note.

## State

- Round 1 is merged (pull request 172, `50c6206f`). Round 2 is everything after it, with main
  `fe0627fc` merged in. The gated sha is in the last report to the lead.
- Not run here: the Playwright suite. A `RangeExtending` story, page and e2e test are new.
- Parity on this branch: 673 of 1,038 (react-day-picker 491 of 815, ng-primitives 89 of 89, 1.x 61 of 102).

## Done

- Round 1: Shift with the arrow keys, `resetOnSelect` (off by default, as upstream), and the Keyboard,
  Range, Input, CustomWeek, ModifiersToday, MultipleMonthsWithEndMonth, Disabled and
  DisabledSelectedDate examples, addToRange, useRange, getFocusableDate, `ngdp-62`, `ngdp-63`.
- Round 2: `monthPickFocus` (`old-cal-49`), focus stays on the month and year selects, the press on a
  range decided once in `brnCalendarRangePressOf`, a mouse press on a day outside the shown
  month (it selected nothing before), the calendar tested inside another form control, and the text model
  of the date picker (`libs/brain/date-picker-next/src/lib/model`, no directives).

## Open point of the review

The text model waits for the owner's answer to a proposed clear (`clearing`, `proposal-settled`,
`await-owner`, `owner-rendered`). The order is only proved in the model: the directives need a test with a
one-way owner, a two-way owner and a real form control.

## Queue

1. Date picker, single mode: the test above, directives, helm, stories (closing variants set
   `closeOnSelect`), e2e, config, migration rows, "Enter does not submit the form". The calendar in the
   popup needs `BRN_FIELD`, `BRN_FIELD_ITEM` and `BRN_LABELABLE` provided as null on its element.
2. When it is gated, send the lead the design note for the four calendar adapters; build after the answer.
3. Date picker, multiple and range modes. `date-picked` must then say whether the pick is complete.
4. Day names as upstream (`rdp-194`, `195`, `199`), with labels that can be translated.
5. Month animation (`rdp-232` to `rdp-286`).
6. Differences recorded as tests: `rdp-67`, `68` (Spanish caption), `rdp-138`, `139`, `203`, `211` and
   the Persian and Amharic labels (no language packs).
7. `rdp-655` (a focused day that becomes disabled keeps focus, `DayPicker.tsx:770-780`), `rdp-71`, `72`
   (short month names), `rdp-134`, `135`, `204` (label functions), `rdp-908`, `rdp-508`.

## Decisions of the owner

- One date picker with a `mode`. The month-year picker is a later unit of its own.
- `closeOnSelect` is false in every mode. The app writes the calendar inside the popup.
- A typed date outside min and max is refused; a config option accepts it as 1.x did (migration row).
- `transformDate` is dropped; the migration row says to do it in `valueChange`.
- The Spanish caption and English labels stay, as recorded differences.
- Ethiopic, Hijri, Hebrew and Buddhist calendars (236 traces) are built and stay in the total.
- Not decided: the broadcast calendar (`rdp-79` to `81`, `97`, `189`).

## Gotchas

- The commit hook regenerates the CLI templates of the helm files a commit changes. Keep those; run
  `pnpm helm-baseline` when `nx test cli` asks for it.
- After a change of a migration map run `pnpm migration-docs`.
- A new public input needs its entry in the ui docs snapshot: `pnpm nx test tools -- -u`, alone in a commit.
- Do not run the gate beside vitest: 15 GB is not enough, processes get killed.
- `.click()` moves no focus. Test a press with `userEvent` of `vitest/browser` and a `delay`: focus comes
  with the mouse down, before the click.
- A vitest run compiles all of `libs/brain` first (about 50 to 90 seconds), however few files it runs.
- `brn-calendar-table-extend.test.ts` holds the columns added in batch 1 for all rows.
- In a test template, read `calendar.marks(month, day)` with `@let`, not `cell.marks()` on the same
  element: the input of the cell is not set yet when its own style binding is evaluated.

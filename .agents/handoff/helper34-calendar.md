# Handoff: calendar-next and the date picker (helper34, branch `claude/helper34-calendar`)

`pnpm parity date-picker` (and `--report`) is the authoritative list of open traces; this file says why
they are open and what comes next.

## Scope

- Allowed: `libs/brain/calendar-next`, `libs/helm/calendar-next`, `libs/brain/date-picker-next`,
  `libs/helm/date-picker-next`, `libs/brain/date-picker/parity`, `PARITY.md` (generated), the story and test
  pages of both, a new page at 0 in `tools/ratchet/a11y-baseline.json`, new entries in the ui docs snapshot
  (own commit), and rows in `calendar-1x.json` and `date-picker-1x.json` with the docs data made from them.
- Not allowed: every 1.x library, the rest of `tools/`, `.github`, the other `-next` libraries,
  `libs/brain/date-time` (the lead allowed one exception, the required `monthsInYear` of 6be5ce1f). A change one
  of them needs goes to the lead as a note.

## State

- Rounds 1 and 2 are merged. Rounds 3 and 4 go in as one pull request (189) from the head of this branch. The
  gated sha is in the last report to the lead.
- Parity on this branch: 924 of 1,035 (react-day-picker 719 of 812, ng-primitives 89 of 89, 1.x 84 of 102,
  own 32 of 32).
- The reviews of rounds 3 and 4 are in `helper34-reviews/`, unedited, named after the commit each one read.

## Done

- Round 1: Shift with the arrow keys, `resetOnSelect`, and the Keyboard, Range, Input, CustomWeek,
  ModifiersToday, MultipleMonthsWithEndMonth, Disabled and DisabledSelectedDate examples.
- Round 2: `monthPickFocus`, focus on the month and year selects, a mouse press on a day outside the shown
  month (it selected nothing before), the text model of the date picker.
- Round 3: `monthsInYear` on `BrnDateAdapter` (6be5ce1f, helper37 builds on it), the calendar state
  `beyond`, and the date picker in single mode: brain, helm, stories, e2e, `date-picker-1x.json`.
- Round 4: the review findings of round 3, a press on the chosen day closes with `closeOnSelect`, the Gregorian
  day in forms (`getIsoDay`), `supportedDates`, held keys decided in the model, and the named outcome of
  `BrnFormControlSettle` (`brn-date-picker-repeated.spec.ts`).

## How the date picker is built

- `BrnDatePickerStore` is the governor of the picker's form control and holds the text model. The calendar in
  the popup gets both from `BrnDatePickerCalendar`, on its own element.
- A proposed date is answered before `propose` returns (tested). Its owner is asked once more after the next
  render, because a parent that binds `[value]` writes the new value there.
- The field never shows a text over another date. A text stays only while there is no date. A refused text is
  marked invalid until it is edited, also when the field is visited again.
- The model answers an event with a request (`open`, `close`, `propose-pick`, `close-after-pick`) and the directive
  that saw the event sends it to the popover. `BrnDatePickerCalendar` is the owner and governor of the calendar.
- The form input is a visually hidden one, so a required date blocks a native form too, and a blocked form
  focuses the text field, or the trigger when there is none (`brn-date-picker-members.ts`).

## Date adapters of an app

The owner decided that `monthsInYear`, `getIsoDay` and `supportedDates` are optional on `BrnDateAdapter`. The
defaults and the error for an adapter that is not Gregorian and has no `getIsoDay` are in
`libs/brain/core/pure/src/date-adapter-defaults.ts`. Call the three functions there, never the members.

## Queue

Finding 3 of `helper34-reviews/review-10-8a0fb7e7.txt` (a clear is lost while the owner has not applied a date)
waits for the form control. The owner decides whether the three new members of `BrnDateAdapter` become optional.

An adapter that begins inside a year leaves out months, so the month view of that year starts in another column
than the next year (finding 3 of `review-12-410d17a30.txt`). Accepted; only a custom adapter can do this.

A closed day at the calendar's own `min` or `max` still stops a page key, as in react-day-picker; only the ends of a
date adapter are searched inward (finding 3 of `review-13-719675062.txt`).

`min`, `max`, `dateDisabled`, `today` and the value are instants, read in the zone. A format with a time can not show a
time that the browser's own zone skips (daylight saving): it shows the next hour.

An invalid `Date` in `value`, `month`, `defaultFocusedDate`, `min` or `startMonth` makes `hlm-calendar` throw, with and
without a time zone. The red tests are in `helper34-tests/hlm-calendar-invalid.spec.ts.txt`. What the calendar shows
instead is a decision of the owner. react-day-picker 10.0.3 ignores an invalid `selected`, `startMonth`, `endMonth` and
`disabled` limit, and throws for an invalid `month`, `defaultMonth` and `today`.

Known limits of `timeZone`, from `review-19-a57a215c5-time-zone.txt`: when the browser's zone skips midnight and the
format has a time, a typed 01:00 is stored as 00:00, because `parse` returns only a `Date`. The comparison of the years
finds only adapters that are more than a year apart. An invalid date throws in the calendar until helper37's fix of
`BrnZonedDateAdapter` is in; then add a test that opens a picker with one.

A `brnDatePickerCalendar` outside the popup moves the focus as any calendar does (`brn-date-picker-inline.spec.ts`). It
once took no focus while the popup was closed, a regression of the `closeOnSelect` fix that `review-24` found.

## A command that can throw app code

One pattern for every model, agreed by helper31, helper34 and helper36 and accepted by the lead on 2026-12-23. The owner
decides whether it goes into `AGENTS.md`; until then cite it from here.

1. Nothing that must happen stands behind a command that can throw, in the same list. "Can throw" means: it calls a form
   listener, an app function (`compareWith`, `parse`, `dateDisabled`, the constructors of the app's content) or another
   program. An Angular `output()` is not one: it hands errors to the `ErrorHandler`.
2. If something depends on its result, the runner reports the outcome as an event of the library's own model, also when
   it throws, and before the error goes on. If nothing depends on it, there is no event.
3. If one step has several such commands, each gets a step of its own: the list only queues them, and the event that
   comes back runs one.
4. What must follow is the model's answer to that event, with the data it needs. The event says what happened; only the
   model decides what follows. It must be right in every state, because an answer can come later.
5. No state waits for a later command of the same list. It may wait for the event.

In the calendar: `propose-change` stands last (`brnCalendarProposedLast`) and carries the day and month it moved to. The
runner answers every outcome with `change-settled`, and the model then tells `focusedDateChange` and `monthChange`.
When the answer comes, the model asks whether a newer event has moved the calendar on. If none has, it tells the day and
the month the calendar is on NOW, because a handler that closes the picked day moves the calendar without an event. If one
has, the pick tells nothing, because it is no longer true. What it tells, it also stores: a day told but not stored would
stay the parent's last word when the closed day opens again (`review-38`, finding 1). For the same reason `day-focused`,
`day-pressed` and `view-opened` tell the place they store when the limits have moved the calendar since (`placing`), also
without a pick, and also after `startMonth`, `endMonth`, `dateHidden` or `numberOfMonths` moved it. The event carries the `dates` the pick was made with, so a changed time zone does not look like another
month. A `valueChange` handler that moves the calendar on hears less than on main (accepted by the lead on 2026-12-23):

| in the handler of the pick of 1 July | main                                                                         | now                                                  |
| ------------------------------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------- |
| nothing                              | value, day, month                                                            | the same                                             |
| picks 20 June                        | value 1 July, day 1 July, month July, value 20 June, day 20 June, month June | value 1 July, value 20 June, day 20 June, month June |
| opens September                      | value, day 1 July, month July, day 1 September, month September              | value, day 1 September, month September              |
| changes the time zone                | value, day and month as instants of the old zone, day of the new zone        | value, day and month as instants of the new zone     |
| closes 1 July                        | value, day 1 July, month July                                                | value, day 2 July, month July                        |

`brn-calendar-settled.spec.ts` has each of these. Two more, with a controlled `[month]` and read from the source only
(`review-36`, finding 3): when the handler focuses another day, or opens the months or years view, the request for July is
dropped and `monthChange` does not tell it; main told July first. The review's own case, a handler that focuses the day the
calendar is on, does ask for July: the press leaves `arriving-asking`, not `resting-asking` (the spec has it).

Worse than main, accepted by the lead for this unit (`review-39`, finding 1): a handler that closes the picked day and then
picks a month or a year hears nothing after the value, and one that sends a key hears the month but not the day. main told
1 July and July, which was not the final place either. `brn-calendar-settled-closed.spec.ts` pins the three cases with
"limit" in the title. A fix changes cells of the table that were decided for a controlled month.

The explorer tests on the dev server: the preview was ready after 3.2 to 5.1 s in 18 loads, 6 each on this branch, main
and months, against a limit of 5 s. On the built app, as in CI, they pass.

Limits; main tells the place in none of them either. With a controlled `[month]`, a day that closes is stored without a
word when the focus leaves the days before the calendar answers (`days-blurred`, `review-37`, finding 1, case C): a general
rule for every event changes about 150 decided cells of the table. While a controlled month is still asked for, the day is
the one the calendar holds, also when it is closed. A handler that picks another day and changes the time zone steps the
queued pick with the dates of the new zone (`review-37`, finding 6, suspected). When the handler closes the day AND changes
the time zone, the picked day is told in the new zone first, then the open day.

1.x, the single calendar (run): value 1 July, value 20 June, day 20 June, day 1 July. It ends on 1 July with 20 June selected.

Not in line with rule 1: `report-kept` stands before the two emits and calls the date picker's program.

Limit of a typed day: one that the BROWSER's zone skipped is lost inside `parse` (`review-25`, finding 2). In a browser in
Samoa, 30/12/2011 is taken as the 31st with `timeZone="UTC"` and without a time zone.

Open, from `review-28`, finding 6: `minSelected` above `maxSelected`, or a limit that is no number, refuses every typed
list without a word. It wants a dev-mode error in the calendar and the date picker together.

Parked: `helper34-tests/brn-date-picker-root-id.spec.ts.txt`, 16 cases of a root `[id]` that changes. Two are red, both the
same case with and without a time zone: the popup is open and the root changes from `day` to `day-trigger`, so the field
takes the id its trigger had. After Escape the focus does not return to the trigger. They wait for `ownerRenamed()` of the
popover handle (`claude/helper32-popover-owner-rename`) on main.

Open, from `review-33` (read in source, not run): `required`, `disabled`, `readOnly` and `preserveTime` on the calendar of a
date picker hold for presses, and typed text does not follow them.
`excludeDisabled` with a function looks at the first 3660 days of a range only, for presses and typed text alike.

helper37 has it (`claude/helper37-field-selection`): `Tab` into a filled field selects its text, but the switch to the edit format drops the selection, so typing adds
to the old text (`20/06/2024` and then `1` gives `20/06/20241`). Run in the helm field, one date.

`timeZone` belongs on the date picker, never on its calendar. `displayFormat`, `editFormat` and `parse` get the picked day
in the adapter of the app, so a function that converts to the time zone itself would do it twice. Say so in the docs page
of the date picker when it is written.

1. The date picker's range mode: `old-dp-27` to `31`, `39`. `mode="multiple"` is done. Known there: a value that does not fit the mode (a `Date` after
   a switch to multiple) shows the placeholder and stays until a pick or a valid text, so an app changes both together;
   and a `brnField` counts `null` and `[]` as different values, as with the select and the combobox (helper31).
   A press that keeps the dates never closes the popup there, also with `required maxSelected="1"`. For the range step:
   `splitAt` drops the space after a separator, so " a " splits inside "abril"; and the range code of
   `brn-date-picker-selection.ts` is there already, and is not public. The status text in `tools/parity/roadmap.json:116` is out of date. The lead accepted the design:
   `mode`, `minSelected`, `maxSelected`, values as the calendar has them, formats and `parse` of ONE date in every
   mode, joined with `displaySeparator` and `editSeparator`.
   The alternative, so it can be reversed: `displayFormat`, `editFormat` and `parse` take the whole value.
   It allows a text such as "next week" for a range and keeps the 1.x functions as they are.
   It needs a function per mode, so one config can not serve all modes.
2. Day names as upstream (`rdp-194`, `195`, `199`), with labels that can be translated.
3. Month animation (`rdp-232` to `rdp-286`).
4. Differences recorded as tests: `rdp-67`, `68` (Spanish caption), `rdp-138`, `139`, `203`, `211` and the
   Persian and Amharic labels (no language packs).
5. `rdp-655` (a focused day that becomes disabled keeps focus, `DayPicker.tsx:770-780`), `rdp-71`, `72`
   (short month names), `rdp-134`, `135`, `204` (label functions), `rdp-908`, `rdp-508`.
6. Open on purpose: the month-year picker (`old-dp-32` to `35`, `40`, `41`).

helper37 builds the Ethiopic, Hijri, Hebrew and Buddhist adapters and must not touch calendar-next.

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
- Playwright here: `TEST_PAGES=1 pnpm nx serve app`, then `TEST_BASE_URL=http://localhost:4200 pnpm exec
playwright test -c apps/ui-e2e/playwright.config.ts date-picker-next --trace off`, with
  `PLAYWRIGHT_BROWSERS_PATH` pointing at a folder that maps the wanted Chromium build to the installed one.
- The docs app gives `.spartan-date-picker-trigger` the width of a calendar. An icon button must not have it.
- `_pages/explorer.spec.ts` needs `--workers=1` against `nx serve`: with three pages loading at once the preview
  takes over 6 s, and the test allows 5 s. Stop the dev server afterwards, it holds port 4200 and up to 4 GB.
- Do not run the gate beside vitest: 15 GB is not enough, processes get killed.
- `.click()` moves no focus. Test a press with `userEvent` of `vitest/browser` and a `delay`: focus comes
  with the mouse down, before the click.
- A vitest run compiles all of `libs/brain` first (about 50 to 90 seconds), however few files it runs.
- `brn-calendar-table-extend.test.ts` holds the columns added in batch 1 for all rows.
- In a test template, read `calendar.marks(month, day)` with `@let`, not `cell.marks()` on the same
  element: the input of the cell is not set yet when its own style binding is evaluated.

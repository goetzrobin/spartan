# Handoff: calendar-next and the date picker (helper34, branch `claude/helper34-calendar`)

`pnpm parity date-picker` (and `--report`) is the authoritative list of open traces; this file says why
they are open and what comes next.

## Scope

- Allowed: `libs/brain/calendar-next`, `libs/helm/calendar-next`, `libs/brain/date-picker/parity`,
  `PARITY.md` (generated), the calendar-next story and test pages, and a new page at 0 in
  `tools/ratchet/a11y-baseline.json`.
- Not allowed: every 1.x library, `tools/`, `.github`, the other `-next` libraries, `libs/cli`,
  `libs/brain/date-time`. A change one of them needs goes to the lead as a note.

## State

- Last fully gated sha: none yet; batch 1 is pushed, its default for `resetOnSelect` still changes (below).
- Red tests: none.
- Parity on this branch: 672 of 1,038 (react-day-picker 491 of 815, ng-primitives 89 of 89, 1.x 60 of 102).

## Done

- Batch 1: Shift with the arrow keys, `resetOnSelect`, and the Keyboard, Range, Input, CustomWeek,
  ModifiersToday, MultipleMonthsWithEndMonth, Disabled and DisabledSelectedDate examples, addToRange,
  useRange, getFocusableDate, `ngdp-62` and `ngdp-63`.

## Queue

1. `rdp-655`: a focused day that becomes disabled should keep focus, with `aria-disabled` instead of
   `disabled` (upstream `DayPicker.tsx:770-780`). Today the model moves the tab stop to another day. It
   needs a decision per state in the model and new table columns.
2. `rdp-71`, `rdp-72`: short month names in the select are shadcn's design: a recorded difference.
3. `rdp-134`, `rdp-135`, `rdp-204`: label functions for the month buttons and the weekdays.
4. `rdp-908`: a caption formatter over the Jalali adapter.
5. `rdp-508`: a dropdown caption without `endMonth` should not show a month after this year.
6. The design note for date-picker-next, sent to the lead before any code. 41 of the 42 open 1.x tests
   (`old-dp-*`) and `rdp-501` wait for it.

## Waiting for a decision

- Decided by the lead: `resetOnSelect` takes the upstream default (false), with a migration row for 1.x.
- `rdp-67`, `rdp-68`: the Spanish caption is "noviembre de 2022" (Intl), upstream "noviembre 2022".
- `rdp-194`, `rdp-195`, `rdp-199`: upstream adds "Today, " and ", selected" to the name of a day.
- `old-cal-49`: 1.x moves focus from the month select to the day; calendar-next leaves it on the
  select. It needs a row in `calendar-1x.json`, which is in `libs/cli`.
- The Buddhist, Ethiopic, Hebrew and Hijri calendars (about 230 traces) need date adapters in
  `libs/brain/date-time`; the locale packs (`rdp-138`, `139`, `203`, `211`) need a home.
- The month animation (`rdp-232` to `rdp-286`) and the broadcast calendar (`rdp-79` to `81`, `97`,
  `189`) are features that do not exist yet.

## Gotchas

- The commit hook regenerates `libs/cli/src/generators/ui` when a commit touches `libs/helm`. The
  templates on main are stale, so it adds 16 unrelated files. Take them out again before a push:
  `git checkout origin/main -- libs/cli/src/generators/ui && git commit --amend --no-edit`.
- A vitest run compiles all of `libs/brain` first (about 50 to 90 seconds), however few files it runs.
- `brn-calendar-table-extend.test.ts` holds the columns added in batch 1 for all rows.
- In a test template, read `calendar.marks(month, day)` with `@let`, not `cell.marks()` on the same
  element: the input of the cell is not set yet when its own style binding is evaluated.

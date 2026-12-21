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

- Last fully gated sha: `43c68803` (every check of the brief, main 6d31fa79 merged in). After it only the
  text of two rows in `calendar-1x.json`, its generated docs data and this file; the migration checks
  and `nx test cli` were run again on that.
- Not run: the Playwright suite. The range story changed (`resetOnSelect` added).
- Red tests: none.
- Parity on this branch: 672 of 1,038 (react-day-picker 491 of 815, ng-primitives 89 of 89, 1.x 60 of 102).

## Done

- `resetOnSelect` is off by default, as upstream; the 1.x presses come back with the option.
- Batch 1: Shift with the arrow keys, `resetOnSelect`, and the Keyboard, Range, Input, CustomWeek,
  ModifiersToday, MultipleMonthsWithEndMonth, Disabled and DisabledSelectedDate examples, addToRange,
  useRange, getFocusableDate, `ngdp-62` and `ngdp-63`.

## Queue

1. `old-cal-49` (decided): keep focus on the month select by default, add a calendar option that moves
   focus to a day of the new month as 1.x did, with a row in `calendar-1x.json`; the test runs with it.
   The place is `brnCalendarMonthPicked` in `model/brn-calendar-month-steps.ts` (its focus source).
2. date-picker-next, partial go: first prove that the calendar's own `BrnFormControl` inside a picker
   does not register with the field or form around the picker. `BrnFieldBinding` looks for a parent
   binding and can take over its `NgControl` (`_outer`, `brn-field-binding.ts`), so this can fail. Stop
   and report if form-control-next or field-next needs a change. Then the text model and its transition
   table, single mode only: `showing`, `focused`, `editing { text }`, `rejected { text }`.
3. Send the lead the public API of the date picker root before building any directive.
4. `rdp-655`: a focused day that becomes disabled should keep focus, with `aria-disabled` instead of
   `disabled` (upstream `DayPicker.tsx:770-780`). Needs table columns.
5. `rdp-71`, `rdp-72`: short month names in the select are shadcn's design: a recorded difference.
6. `rdp-134`, `rdp-135`, `rdp-204`: label functions for the month buttons and the weekdays.
7. `rdp-908`: a caption formatter over the Jalali adapter. `rdp-508`: the default end month.
8. Review notes: table columns for `move-start`, `collapse`, `reopen` and `keep`; a story for a range
   without `resetOnSelect`.

## Waiting for a decision

- With the owner: one date picker with a mode or one component per mode, and whether the month-year
  picker comes now. Build nothing that depends on either.
- `rdp-67`, `rdp-68`: the Spanish caption is "noviembre de 2022" (Intl), upstream "noviembre 2022".
- `rdp-194`, `rdp-195`, `rdp-199`: upstream adds "Today, " and ", selected" to the name of a day.
- The Buddhist, Ethiopic, Hebrew and Hijri calendars (about 230 traces) need date adapters in
  `libs/brain/date-time`; the locale packs (`rdp-138`, `139`, `203`, `211`) need a home.
- The month animation (`rdp-232` to `rdp-286`) and the broadcast calendar (`rdp-79` to `81`, `97`,
  `189`) are features that do not exist yet.

## Gotchas

- The commit hook regenerates the CLI templates of the helm files a commit changes. Keep those; run
  `pnpm helm-baseline` when `nx test cli` asks for it.
- After a change of a migration map run `pnpm migration-docs`.
- A new public input needs its entry in the ui docs snapshot: `pnpm nx test tools -- -u`, alone in a commit.
- Do not run the gate beside vitest: 15 GB is not enough, processes get killed.
- A vitest run compiles all of `libs/brain` first (about 50 to 90 seconds), however few files it runs.
- `brn-calendar-table-extend.test.ts` holds the columns added in batch 1 for all rows.
- In a test template, read `calendar.marks(month, day)` with `@let`, not `cell.marks()` on the same
  element: the input of the cell is not set yet when its own style binding is evaluated.

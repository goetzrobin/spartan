# Handoff: date adapters for four calendars (branch `claude/helper37-calendars`)

`pnpm parity date-picker --report` is the authoritative list of open traces. This branch owns rdp-676 to
rdp-905 (230 traces: Buddhist 7, Ethiopic 100, Hebrew 45, Hijri 78).

## State

- Last fully gated sha: see the last report to the lead. Commits after it are listed there.
- Red tests: none.
- Done: the Buddhist, Ethiopic and Hebrew arithmetic and adapters, 95 traces closed, 3 out of the total
  (rdp-773, 774, 778: no locale object to export).

## Design

- `calendar-system.ts` is the pure type every calendar implements. `calendar-system-date-adapter.ts` is
  the one class that runs a calendar on top of a civil adapter (native or zoned). The value stays a Date.
- `create` and `set` throw for a month or day that does not exist. A day that was not given is clamped.
- An invalid Date comes back unchanged, and its fields are NaN, as in the native adapter.
- Each provider also provides the adapter in a zone, so the `timeZone` input of the calendar works.
- `endOfMonth` is midnight of the last day, as the native adapter and upstream.

## Queue

1. The helm change, one isolated commit, after calendar round 2 is on main (the lead says when): the
   setting `calendar` in `hlm-calendar.token.ts` (default `gregory`, output unchanged), names from
   `getTime`, no era, no `dateStyle` for the day label, Geez numerals, month names from the date.
2. `monthsInYear(date)` in the adapter, once `BrnDateAdapter` has it (helper34).
3. The rendered tests: `libs/helm/calendar-next/src/lib/hlm-calendar-{buddhist,ethiopic,hebrew,hijri}.react-day-picker.spec.ts`.
   Approved recorded differences: rdp-684, 708 to 712, 714, 779, 781. rdp-782 is a real test with `labels`.
4. Hijri: copy only the month table of @tabby_ai/hijri-converter 1.0.5 with its MIT notice in a separate
   file. Helm takes the Hijri month and year from the adapter. Send the lead a note on the supported range
   (1 August 1924 to 16 November 2077) before building.

## Waiting for a decision

- rdp-808, rdp-813: upstream asserts wrong year lengths. `packages/hebrew/src/hebrew/utils/calendarMath.ts:33-36`
  does not carry the parts into the hours. Ours equals Intl.
- rdp-821: a Date in the years 0 to 99. `BrnNativeDateAdapter` builds dates with `new Date(year, ...)`, which reads
  them as 1900 to 1999. The 1.x calendar uses that adapter too, so the lead decides whether it changes.
- rdp-414, 475 and 496 say that the adapters do not exist. Their notes are outside the range of this branch.
- rdp-704: a `test.todo` without a body. The parity tool refuses `skipped upstream` for this library.
- rdp-701, 792 (a reversed interval of years) and rdp-717, 718 (grouped Latin numbers): ours has no such function.

## Gotchas

- Playwright's expected Chromium is missing in the container. Use a vitest config outside the repository that
  sets `launchOptions.executablePath` to `/opt/pw-browsers/chromium`.
- Chromium prints `dateStyle: 'full'` of `he` with the Hebrew calendar as "57850101 12:00 AM".
- Intl has no Geez digits (`geez` and `ethi` print Latin ones), and adds an era in English.

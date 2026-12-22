# Handoff: date adapters for four calendars (branch `claude/helper37-calendars`)

`pnpm parity date-picker --report` is the authoritative list of open traces. This branch owns rdp-676 to
rdp-905 (230 traces: Buddhist 7, Ethiopic 100, Hebrew 45, Hijri 78).

## State

- Last fully gated sha: see the last report to the lead. Commits after it are listed there.
- Red tests: none.
- Done: the Buddhist, Ethiopic and Hebrew arithmetic and adapters, 105 traces closed, 2 out of the total
  (rdp-773, 774: no locale object to export).

## Design

- `calendar-system.ts` is the pure type every calendar implements. `calendar-system-date-adapter.ts` is
  the one class that runs a calendar on top of a civil adapter (native or zoned). The value stays a Date.
- `create` and `set` throw for a month or day that does not exist. A day that was not given is clamped.
- On the native adapter an invalid Date comes back unchanged, and its year, month and day are NaN. On a zoned
  adapter it throws, because `BrnZonedDateAdapter` itself throws for an invalid Date.
- A month that is not a whole number throws.
- Each provider also provides the adapter in a zone, so the `timeZone` input of the calendar works.
- `endOfMonth` is midnight of the last day, as the native adapter and upstream.

## Queue

1. The helm change, one isolated commit, after calendar round 2 is on main (the lead says when): the
   setting `calendar` in `hlm-calendar.token.ts` (default `gregory`, output unchanged), names from
   `getTime`, no era, no `dateStyle` for the day label, Geez numerals, month names from the date.
2. Merge `6be5ce1f` of `claude/helper34-calendar`, then `monthsInYear` in the adapter, the years 0 to 99 in
   `BrnUtcDateAdapter`, and the required member `supportedDates(): BrnSupportedDates<T> | null` in every adapter.
3. The rendered tests: `libs/helm/calendar-next/src/lib/hlm-calendar-{buddhist,ethiopic,hebrew,hijri}.react-day-picker.spec.ts`.
   Recorded already: rdp-701, 717, 718, 792, 808, 813. Approved recorded differences still to write: rdp-684, 708 to 712, 714, 779, 781. rdp-782 is a real test with `labels`.
4. Hijri: copy only the month table of @tabby_ai/hijri-converter 1.0.5 with its MIT notice in a separate
   file. Helm takes the Hijri month and year from the adapter. The adapter clamps to 1 August 1924 and
   16 November 2077, as upstream.

## Waiting for a decision

- rdp-704: the owner lets `pnpm parity` take `skipped upstream` for this library (pull request 176). When that is on
  main, mark it with packages/ethiopic/src/ethiopic/lib/endOfWeek.test.ts:1.
- The notes of rdp-415, 476, 477, 497 and 498 still say that the adapters do not exist; they are outside this branch's range.

## Gotchas

- Playwright's expected Chromium is missing in the container. Use a vitest config outside the repository that
  sets `launchOptions.executablePath` to `/opt/pw-browsers/chromium`.
- Chromium prints `dateStyle: 'full'` of `he` with the Hebrew calendar as "57850101 12:00 AM".
- Intl has no Geez digits (`geez` and `ethi` print Latin ones), and adds an era in English.

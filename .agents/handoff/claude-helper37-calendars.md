# Handoff: date adapters for four calendars (branch `claude/helper37-calendars`)

`pnpm parity date-picker --report` is the authoritative list of open traces. This branch owns rdp-676 to
rdp-905 (230 traces: Buddhist 7, Ethiopic 100, Hebrew 45, Hijri 78).

## State

- Round 1 is merged (pull request 179). Round 2 is everything after it. Its pull request waits for helper34's round 3,
  because it contains `6be5ce1f`. The last fully gated sha is in the last report to the lead.
- Round 3 is the Hijri calendar, everything after `87e2e46d`.
- Open in the range: rdp-833 to 838. They need calendar-next to use `supportedDates` (helper34).
- Red tests: none.

## Design

- `calendar-system.ts` is the pure type every calendar implements. `calendar-system-date-adapter.ts` is
  the one class that runs a calendar on top of a civil adapter (native or zoned). The value stays a Date.
- A month or day that does not exist: each calendar says it with `missingDay`. Buddhist, Ethiopic and Hebrew throw, Hijri
  moves to the nearest day, as upstream. A day that was not given is clamped in all.
- On the native adapter an invalid Date comes back unchanged, and its year, month and day are NaN. On a zoned
  adapter it throws, because `BrnZonedDateAdapter` itself throws for an invalid Date.
- A year, month or day that is not a whole number throws in every calendar, and so does such a step of years or months.
- A step of days or hours goes to the civil adapter, also outside the Hijri table. A step of months or years,
  `startOfMonth`, `endOfMonth`, and a year, month or day that is set move such a date back into the table.
- Each provider also provides the adapter in a zone, so the `timeZone` input of the calendar works.
- `endOfMonth` is midnight of the last day, as the native adapter and upstream.

## Queue

1. helper34 makes `brnCalendarSubmission` submit `getIsoDay`, so that a form sends the Gregorian day in every calendar.
2. rdp-833 to 838 once calendar-next limits its months with `supportedDates`.

## Findings for the lead to assign

- calendar-next does not know `supportedDates` yet. With the Hijri adapter, at 1 August 1924 and 16 November 2077:
  - The grid shows days outside the table, with the number and the key of the nearest end. November 2077 has five days
    "30", four of them outside, and twelve with `fixedWeeks`, eleven outside. August 1924 has six days "1", five of them
    outside (weeks from Sunday).
  - They are not marked `outside`, so hiding outside days does not hide them, and they can be picked.
  - The arrow keys walk past the end. From 21 November 2077 and 26 July 1924 the focused day is not in the grid, so no
    day has a tab stop.
  - `numberOfMonths` 3 from 18 October 2077, the last month, shows the last month three times.
  - ISO weeks number the first two rows of August 1924 both 1.
  - rdp-833 to 838 ask for the first part of this: no month before the first or after the last.
- `BrnZonedDateAdapter` throws for an invalid Date: `new BrnZonedDateAdapter('Asia/Tokyo').startOfDay(new Date(NaN))`
  gives `RangeError: Invalid time value`. The native adapter returns an invalid Date.

## Gotchas

- The Hijri table is copied unchanged from @tabby_ai/hijri-converter 1.0.5. 740 of its 1,896 months start on another day
  than in Intl (ICU 78.3), and eight months between 1925 and 1945 have 28 or 31 days. The cause is unknown; the README of
  date-time lists them. So helm takes names from Intl in the middle of a month, and the day from the adapter.
- The 1.x calendar and 2.x read the same `persian-date.ts`. It differs from Intl by a day in some Jalali years, first in
  1503 (from 20 March 2124), then in 1602, 1635 and others: 33 years up to 2999. Not looked into which one is right.
- Node 22 aborts in `formatToParts` for Telugu with a month and a year of these calendars; helm asks for the era there.
- Run `pnpm nx test tools --skip-nx-cache`: the cached run can be green after a change of helm.
- Do not push while a gate runs: the pre-push lint and the gate together run out of memory.
- Playwright's expected Chromium is missing in the container. Use a vitest config outside the repository that
  sets `launchOptions.executablePath` to `/opt/pw-browsers/chromium`.
- Chromium prints `dateStyle: 'full'` of `he` with the Hebrew calendar as "57850101 12:00 AM".
- Intl has no Geez digits (`geez` and `ethi` print Latin ones), and adds an era in English.

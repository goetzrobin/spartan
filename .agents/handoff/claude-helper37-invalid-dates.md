# Handoff: an invalid date given to the calendar or the date picker (question 8)

Nothing in the libraries is changed. This file says what each answer does for every date input. The red tests of
answer B are parked in `helper37-tests/`.

"Invalid" means a date whose time is NaN, such as `new Date('')`. `null` and `undefined` mean "not set" and stay so.

- **A**: ignore an invalid date everywhere, as if the input was not set.
- **B**: throw an error that names the input for `month` and `defaultFocusedDate`, ignore it everywhere else.
- **C**: throw an error that names the input everywhere.

## Read before you decide

1. `BrnDateAdapter` has no `isValid`. The check that exists is `Number.isNaN(dates.getTime(date))`, which the date
   picker already uses for typed text (`brn-date-picker-store.ts:226`). It works for every adapter.
2. react-day-picker does not throw on purpose. It has no check for an invalid date. The date reaches date-fns `format`,
   which throws an unnamed `RangeError: Invalid time value`, as ours does today.
3. react-day-picker also throws for an invalid `today`. B as worded ignores it, and the parked tests follow the wording.
4. `defaultFocusedDate` has no counterpart in react-day-picker. The nearest is `defaultMonth`, which throws, but only
   when `month` is not set. The parked tests want our error for `defaultFocusedDate` with every other input set.
5. Few inputs are really ignored today. Many do not throw and still break something without an error: `max` turns the
   next button off, `endMonth` adds three weeks, `{ before: bad }` disables every day. The cause is that `compare` of the
   adapters returns -1 when one date is NaN.
6. An app can get an invalid `value` from a form or a server. With C that breaks the render of the page.
7. The date picker checks `min`, `max` and `dateDisabled` twice: in its calendar and for typed text
   (`brn-date-picker-store.ts`, `inRange`). A fix has to reach both.

## react-day-picker

Version 10.0.2 at commit 968b28e, paths from `packages/react-day-picker/src`. Every row was run with server rendering:
the markup with the invalid date against the markup without it, with and without `timeZone`, `month` and year select.

- `month` and `defaultMonth`: `helpers/getInitialMonth.ts:30` takes `month || defaultMonth || today`, and an invalid Date
  is truthy. The first throw is `formatters/formatCaption.ts:21`, called from `DayPicker.tsx:576`.
- `today`: the same line when neither month is set. With a valid `month` it throws in the label of a weekday,
  `locale/en-US.ts:77`, called from `DayPicker.tsx:650`.
- `selected`: `selection/useSingle.tsx:49` and `selection/useMulti.tsx:41` compare with `isSameDay`, which is false.
- `startMonth`, `endMonth`: `helpers/getInitialMonth.ts:33-43` compare with NaN, which is false.
- `disabled`, `hidden`, `modifiers`: `utils/dateMatchModifiers.ts:34-66`, the same.

## The calendar

`hlm-calendar` with the native adapter and with `provideZonedDateAdapter`; both give the same results. "Ignored" means
the days, the buttons, the selects and the tab stop are the same as in a calendar without the input. "Throws" today is
the unnamed `RangeError: Invalid time value`, which comes from `Intl` in `hlm-calendar.formats.ts`. **Bold** in column B
marks a difference from today. Column C is a named error in every row.

| Input                                                       | Today                                                                          | react-day-picker                             | A                    | B                       |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------- | -------------------- | ----------------------- |
| `month`                                                     | throws                                                                         | throws                                       | ignored              | **named error**         |
| `defaultFocusedDate`                                        | throws; no error if `month` or `value` is set                                  | none (`defaultMonth` throws)                 | ignored              | **named error**         |
| `value`, `defaultValue`, one date                           | throws; ignored if `month` is set                                              | ignored                                      | ignored              | **ignored**             |
| `value`, a list that starts with one                        | throws; ignored if `month` is set                                              | ignored                                      | ignored              | **ignored**             |
| `value`, a list that ends with one                          | ignored                                                                        | ignored                                      | ignored              | ignored                 |
| `value`, start of a range                                   | throws; if `month` is set, the end has no start mark and no tab stop           | selects no day                               | the end stays        | **the end stays**       |
| `value`, end of a range                                     | every day after the start is marked as inside the range                        | selects no day                               | the start stays      | **the start stays**     |
| `min`                                                       | throws                                                                         | none                                         | ignored              | **ignored**             |
| `max`                                                       | the next button is off                                                         | none                                         | ignored              | **ignored**             |
| `startMonth`                                                | throws                                                                         | ignored, but the year select loses its years | ignored              | **ignored**             |
| `endMonth`                                                  | 8 weeks instead of 5, the next button is off, the year select loses its years  | ignored, but the year select loses its years | ignored              | **ignored**             |
| `today`                                                     | throws; if `month` is set, no day is today and the year select loses its years | throws, also if `month` is set               | the clock is used    | **the clock is used**   |
| `dateDisabled`: a date, a list, `{ after }`, `{ from, to }` | ignored                                                                        | ignored                                      | ignored              | ignored                 |
| `dateDisabled`: `{ before }`                                | every day is disabled                                                          | ignored                                      | ignored              | **ignored**             |
| `dateDisabled`: `{ before: bad, after }`                    | every day is disabled                                                          | only `after` counts                          | only `after` counts  | **only `after` counts** |
| `dateDisabled`: `{ before, after: bad }`                    | only `before` counts                                                           | only `before` counts                         | only `before` counts | only `before` counts    |
| `dateHidden`, `modifiers`                                   | as `dateDisabled`: `{ before }` hides or marks every day                       | as `disabled`                                | as `dateDisabled`    | **as `dateDisabled`**   |

react-day-picker was run for `modifiers` with a date, `{ before }` and `{ after }` only.

Not run: a form control on the calendar itself, and the `month` input of the brain parts (`brnCalendarGrid`, the label
and the month and year selects), where B needs the same named error. Other adapters were not run. By reading, `compare`
of the Luxon adapter returns 0 for NaN, so there an invalid date in `dateDisabled` can match every day.

## The date picker

react-day-picker has no date picker, so the column is left out.

| Input                                              | Today                                                                                                     | A                         | B                             | C                     |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------- | ----------------------------- | --------------------- |
| `value`, `defaultValue`, form control              | "Invalid Date" on the button and in the field, "NaN/NaN/NaN" in the focused field, no calendar on opening | empty, the calendar opens | **empty, the calendar opens** | named error on render |
| `min`                                              | no calendar on opening, a typed date is refused                                                           | ignored                   | **ignored**                   | named error           |
| `max`                                              | the next button is off, typed dates are taken                                                             | ignored                   | **ignored**                   | named error           |
| `dateDisabled`, a date                             | ignored                                                                                                   | ignored                   | ignored                       | named error           |
| `dateDisabled` `{ before }`                        | every day is disabled, a typed date is refused                                                            | ignored                   | **ignored**                   | named error           |
| typed text that `parse` turns into an invalid date | invalid text, no value                                                                                    | the same                  | the same                      | the same              |

"No calendar on opening" is the unnamed RangeError in the console and a popup without its grid. `month` and
`defaultFocusedDate` belong to the calendar inside the popup. With B their error comes when the popup opens, not when
the page renders. No parked test covers that.

## Tests that would change

- On main: none, for A, B or C, by reading. No test on main gives an invalid date to an input.
  `brn-calendar-submission.spec.ts:29` calls the model function directly and expects an empty string, which stays right
  as long as the check sits at the inputs.
- `hlm-calendar-controlled.react-day-picker.spec.ts` "InvalidMonth" [rdp-507] is about a month outside the limits, not
  about an invalid date. It stays.
- On `claude/date-picker-time-zone` (pull request 238): `brn-date-picker-zone.spec.ts:174` expects "NaN/NaN/NaN" for an
  invalid value. A and B make it an empty field, C an error. Its assertion changes with every answer.
- `helper34-tests/hlm-calendar-invalid.spec.ts.txt` on `claude/helper34-calendar` is written for A. With B its rows
  `month` and `defaultFocusedDate` must go.

## The parked tests

To run them, copy each file without `.txt` into `src/lib` of its library.

| File                                                          | Library                      |
| ------------------------------------------------------------- | ---------------------------- |
| `helper37-tests/hlm-calendar-invalid-option-b.spec.ts.txt`    | `libs/helm/calendar-next`    |
| `helper37-tests/hlm-date-picker-invalid-option-b.spec.ts.txt` | `libs/helm/date-picker-next` |

Run on main at 25d905491: 160 tests, 96 red and 64 green, the same 48 red with and without a time zone (34 for the
calendar, 14 for the date picker). The red ones are the bold cells above. The green ones hold what must stay. The type
check of `libs/helm` passes with both files in place. The calendar tests draw two calendars, one with the invalid date
and one without the input, and compare them, so a fix that only stops the throw does not pass.

The tests expect the error to hold the input name in backticks, then "invalid date", then "Fix: ". A proposal:
``The calendar input `month` is an invalid date. The calendar cannot show a month for it. Fix: pass a valid date, or
null for none.``

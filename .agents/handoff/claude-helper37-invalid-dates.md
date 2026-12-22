# Handoff: an invalid date given to the calendar or the date picker (question 8)

Nothing in the libraries is changed. This file says what each answer does for every date input. The red tests of
answer B are parked in `helper37-tests/`.

"Invalid" means a date whose time is NaN, such as `new Date('')`. `null` and `undefined` mean "not set" and stay so.

- **A**: ignore an invalid date everywhere, as if the input was not set.
- **B**: throw an error that names the input for `month` and `defaultFocusedDate`, ignore it everywhere else.
- **C**: throw an error that names the input everywhere.

## Read before you decide

1. `BrnDateAdapter` has no `isValid`. The check that exists is `Number.isNaN(dates.getTime(date))`, which the date
   picker already uses for typed text (`brn-date-picker-store.ts:241`). It works for every adapter.
2. react-day-picker does not throw on purpose. It has no check for an invalid date. The date reaches date-fns `format`,
   which throws an unnamed `RangeError: Invalid time value`, as ours does today.
3. react-day-picker also throws for an invalid `today`. B as worded ignores it, and the parked tests follow the wording.
4. `defaultFocusedDate` has no counterpart in react-day-picker. The nearest is `defaultMonth`, which throws, but only
   when `month` is not set. B wants our error for `defaultFocusedDate` whatever else is set. The parked tests cover it beside `month`, `value` and `min`.
5. Few inputs are really ignored today. Many do not throw and still break something without an error: `max` turns the
   next button off, `endMonth` always shows 8 weeks, `{ before: bad }` disables every day. The cause is that `compare` of
   the adapters returns -1 when one date is NaN.
6. Today an invalid date can also show the wrong month without an error. With a valid `min` or `startMonth`, an invalid
   `month`, `value`, `defaultFocusedDate` or `today` opens the month of that limit instead of the month of today.
7. An app can get an invalid `value` from a form or a server. That often breaks the render today. C keeps it broken, with
   a clear error. A and B repair it.
8. The date picker checks `min`, `max` and `dateDisabled` twice: in its calendar and for typed text
   (`brn-date-picker-store.ts`, `inRange`). A fix has to reach both.

The date picker was not run with its own `timeZone` input, which came with pull request 238.

## Two rules to confirm with A or B

The word "ignore" leaves these open. The parked tests follow the first choice of each.

1. **An invalid date in `value`** counts as not picked: it is not drawn and does not count for `maxSelected`. By reading,
   it counts as filled today, also in the date picker, so `required` is met by it. With this rule it would not be, and it
   would not come back in the next emitted value. The tests cover only the drawing and `maxSelected`. The other choice is
   to change only what is drawn.
2. **An object with one good and one bad date**: a range value, and `{ before, after }`, keep the good side.
   `{ from, to }` is dropped as a whole, as in react-day-picker. The other choice is to drop every such object.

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

| Input                                            | Today                                                                                                                                                         | react-day-picker                             | A                    | B                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | -------------------- | ----------------------- |
| `month`                                          | throws (1)                                                                                                                                                    | throws                                       | ignored              | **named error**         |
| `defaultFocusedDate`                             | throws (1); no error if `month` or `value` is set, but the tab stop can be on the wrong day                                                                   | none (`defaultMonth` throws)                 | ignored              | **named error**         |
| `value`, `defaultValue`, one date                | throws (1); if `month` is set, the tab stop can be on the wrong day                                                                                           | ignored                                      | ignored              | **ignored**             |
| `value`, a list that starts with one             | throws (1); if `month` is set, the tab stop is on the wrong day; it counts for `maxSelected`                                                                  | ignored                                      | ignored              | **ignored**             |
| `value`, a list that ends with one               | drawn right, but it counts for `maxSelected`                                                                                                                  | ignored when drawn                           | ignored              | **ignored**             |
| `value`, start of a range                        | throws (1); if `month` is set, the end has no start mark and no tab stop                                                                                      | selects no day                               | the end stays        | **the end stays**       |
| `value`, end of a range                          | every day after the start is marked as inside the range                                                                                                       | selects no day                               | the start stays      | **the start stays**     |
| `min`                                            | throws; ignored if a valid `startMonth` is set                                                                                                                | none                                         | ignored              | **ignored**             |
| `max`                                            | the next button is off                                                                                                                                        | none                                         | ignored              | **ignored**             |
| `startMonth`                                     | throws                                                                                                                                                        | ignored, but the year select loses its years | ignored              | **ignored**             |
| `endMonth`                                       | 8 weeks, the next button is off (not beside a valid `max`), the year select loses its years                                                                   | ignored, but the year select loses its years | ignored              | **ignored**             |
| `today`                                          | throws (1); if `month`, `value` or `defaultFocusedDate` is set, no day is today, the tab stop can be on the wrong day and the year select loses its years (3) | throws, also if `month` is set               | the clock is used    | **the clock is used**   |
| `dateDisabled`: a date, a list, `{ after }`      | ignored                                                                                                                                                       | ignored                                      | ignored              | ignored                 |
| `dateDisabled`: `{ from, to }` with one bad side | no day is disabled, but with `excludeDisabled` a range over the good side cannot be picked                                                                    | ignored when drawn                           | ignored              | **ignored**             |
| `dateDisabled`: `{ before }`                     | every day is disabled                                                                                                                                         | ignored                                      | ignored              | **ignored**             |
| `dateDisabled`: `{ before: bad, after }`         | every day is disabled                                                                                                                                         | only `after` counts                          | only `after` counts  | **only `after` counts** |
| `dateDisabled`: `{ before, after: bad }`         | only `before` counts                                                                                                                                          | only `before` counts                         | only `before` counts | only `before` counts    |
| `dateHidden`, `modifiers`                        | drawn as `dateDisabled`: `{ before }` hides or marks every day                                                                                                | as `disabled`                                | as `dateDisabled`    | **as `dateDisabled`**   |

(1) With a valid `min` or `startMonth` it does not throw. The calendar opens the month of that limit.

(3) Not if `startMonth` and `endMonth` are both valid.

"Today" describes the input alone or beside the inputs that the cell names. Other inputs can change the details. The
third review lists the ones it found, with `minSelected`, `preserveTime` and valid limits.

react-day-picker was run for the first render only, not for a pick. `today` beside `defaultFocusedDate`, and `month`,
`value` and `defaultFocusedDate` beside a limit in the picker, are by reading.

react-day-picker was run for `modifiers` with a date, `{ before }` and `{ after }` only.

Not run: a form control on the calendar itself, and the `month` input of the brain parts (`brnCalendarGrid`, the label
and the month and year selects), where B needs the same named error. Other adapters were not run. By reading, `compare`
of the Luxon adapter returns 0 for NaN, so there an invalid date in `dateDisabled` can match every day.

## The date picker

react-day-picker has no date picker, so the column is left out.

| Input                                              | Today                                                                                                             | A                         | B                             | C                     |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------- | ----------------------------- | --------------------- |
| `value`, `defaultValue`, form control              | "Invalid Date" on the button and in the field, a text of NaN in the focused field (2), no calendar on opening (4) | empty, the calendar opens | **empty, the calendar opens** | named error on render |
| `min`                                              | no calendar on opening, a typed date is refused                                                                   | ignored                   | **ignored**                   | named error           |
| `max`                                              | the next button is off, typed dates are taken                                                                     | ignored                   | **ignored**                   | named error           |
| `dateDisabled`, a date                             | ignored                                                                                                           | ignored                   | ignored                       | named error           |
| `dateDisabled` `{ before }`                        | every day is disabled, a typed date is refused                                                                    | ignored                   | **ignored**                   | named error           |
| typed text that `parse` turns into an invalid date | invalid text, no value                                                                                            | the same                  | the same                      | the same              |

(2) The tests use an `editFormat` that gives "NaN/NaN/NaN". The default format gives "Invalid Date". By reading, a
`displayFormat` built on `Intl` throws when the page renders.

(4) By reading, with a valid `min`, or a valid `month` or `startMonth` on the calendar inside, the popup does open a
calendar, on that month.

"No calendar on opening" is the unnamed RangeError in the console and a popup without its grid. `month` and
`defaultFocusedDate` belong to the calendar inside the popup. With B their error comes when the popup opens, not when
the page renders. No parked test covers that.

## Tests that would change

- One test on main changes with every answer: `brn-date-picker-zone.spec.ts:171`, "shows an invalid date of the parent as
  the format does, and submits nothing". Line 174 expects "NaN/NaN/NaN" in the field. A and B make the field empty, C
  throws. Its other assertion, that nothing is submitted, stays with A and B.
- By reading, no other test on main gives an invalid date to an input. `brn-calendar-submission.spec.ts:29` calls the
  model function directly and expects an empty string, which stays right as long as the check sits at the inputs.
- `hlm-calendar-controlled.react-day-picker.spec.ts` "InvalidMonth" [rdp-507] is about a month outside the limits, not
  about an invalid date. It stays.
- `helper34-tests/hlm-calendar-invalid.spec.ts.txt`, also parked, is written for A. With B its rows
  `month` and `defaultFocusedDate` must go.

## The parked tests

To run them, copy each file without `.txt` into `src/lib` of its library.

| File                                                          | Library                      |
| ------------------------------------------------------------- | ---------------------------- |
| `helper37-tests/hlm-calendar-invalid-option-b.spec.ts.txt`    | `libs/helm/calendar-next`    |
| `helper37-tests/hlm-date-picker-invalid-option-b.spec.ts.txt` | `libs/helm/date-picker-next` |

Run on main at d10362805, with the same result for each test as at 25d905491: 208 tests, 146 red and 62 green, the same 73 red with and without a time zone (59 for the
calendar, 14 for the date picker). The bold cells above have red tests, and the green tests hold what must stay. The
type check of `libs/helm` passes with both files in place. The calendar tests draw two calendars, one with the invalid
date and one without it, and compare them, so a fix that only stops the throw does not pass.

Not covered: a valid input that becomes invalid later, `required` and the emitted value.

The tests expect the error to hold the input name in backticks, then "invalid date", then "Fix: ". A proposal:
``The calendar input `month` is an invalid date. The calendar cannot show a month for it. Fix: pass a valid date, or
null for none.``

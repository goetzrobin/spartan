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
4. `defaultFocusedDate` has no counterpart in react-day-picker. The nearest is `defaultMonth`, which throws.
5. `[dateDisabled]="{ before: bad }"` disables every day today, with no error. A and B open the days again.
6. An app can get an invalid `value` from a form or a server. With C that breaks the render of the page.

## react-day-picker

Version 10.0.2 at commit 968b28e, paths from `packages/react-day-picker/src`. Every row was run with server rendering,
with and without `timeZone`.

- `month` and `defaultMonth`: `helpers/getInitialMonth.ts:30` takes `month || defaultMonth || today`, and an invalid Date
  is truthy. The first throw is `formatters/formatCaption.ts:21`, called from `DayPicker.tsx:576`.
- `today`: the same line when neither month is set. With a valid `month` it throws in the label of a day,
  `locale/en-US.ts:77`, called from `DayPicker.tsx:650`.
- `selected`: `selection/useSingle.tsx:49` and `selection/useMulti.tsx:41` compare with `isSameDay`, which is false.
- `startMonth`, `endMonth`: `helpers/getInitialMonth.ts:33-43` compare with NaN, which is false.
- `disabled`, `hidden`, `modifiers`: `utils/dateMatchModifiers.ts:34-66`, the same.

## The calendar

"Ignored" means the calendar looks as if the input was not set. "Throws" today is always the unnamed
`RangeError: Invalid time value`. **Bold** in column B marks a difference from today.

| Input                                      | Today                    | react-day-picker                  | A                          | B                              | C           |
| ------------------------------------------ | ------------------------ | --------------------------------- | -------------------------- | ------------------------------ | ----------- |
| `month`                                    | throws                   | throws                            | ignored                    | **named error**                | named error |
| `defaultFocusedDate`                       | throws                   | none (`defaultMonth` throws)      | ignored                    | **named error**                | named error |
| `value`, one date                          | throws                   | ignored (`selected`)              | ignored                    | **ignored**                    | named error |
| `value`, one of a list                     | ignored, the others stay | the same                          | ignored                    | ignored                        | named error |
| `value`, start of a range                  | throws                   | selects no day                    | ignored, the end stays     | **ignored, the end stays**     | named error |
| `value`, end of a range                    | ignored, the start stays | selects no day                    | ignored                    | ignored                        | named error |
| `min`                                      | throws                   | none (`disabled` before: ignored) | ignored                    | **ignored**                    | named error |
| `max`                                      | ignored                  | none (`disabled` after: ignored)  | ignored                    | ignored                        | named error |
| `startMonth`                               | throws                   | ignored                           | ignored                    | **ignored**                    | named error |
| `endMonth`                                 | ignored                  | ignored                           | ignored                    | ignored                        | named error |
| `today`, no `month` set                    | throws                   | throws                            | ignored, the clock is used | **ignored, the clock is used** | named error |
| `today`, `month` set                       | ignored                  | throws                            | ignored                    | ignored                        | named error |
| `dateDisabled`, date or list               | ignored                  | ignored                           | ignored                    | ignored                        | named error |
| `dateDisabled` `{ before }`                | every day disabled       | ignored                           | ignored                    | **ignored**                    | named error |
| `dateDisabled` `{ after }`, `{ from, to }` | ignored                  | ignored                           | ignored                    | ignored                        | named error |
| `dateHidden`, `modifiers`, one date        | ignored                  | ignored                           | ignored                    | ignored                        | named error |

`defaultValue` of the calendar was not run. The `month` input of the brain parts (`brnCalendarGrid`, the label and the
month and year selects) was not run either; B needs the same named error there.

## The date picker

react-day-picker has no date picker, so the column is left out.

| Input                                              | Today                                                                                                     | A                         | B                             | C                     |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------- | ----------------------------- | --------------------- |
| `value`, `defaultValue`, form control              | "Invalid Date" on the button and in the field, "NaN/NaN/NaN" in the focused field, no calendar on opening | empty, the calendar opens | **empty, the calendar opens** | named error on render |
| `min`                                              | no calendar on opening                                                                                    | ignored                   | **ignored**                   | named error           |
| `max`                                              | ignored                                                                                                   | ignored                   | ignored                       | named error           |
| `dateDisabled`, date                               | ignored                                                                                                   | ignored                   | ignored                       | named error           |
| `dateDisabled` `{ before }`                        | every day disabled                                                                                        | ignored                   | **ignored**                   | named error           |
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

Run on main at 25d905491: 72 tests, 38 red and 34 green, the same 19 red with and without a time zone. The red ones are
the bold cells above. The green ones hold what must stay: the inputs already ignored, and `null` and `undefined`. The
type check of `libs/helm` passes with both files in place.

The tests expect the error to hold the input name in backticks, then "invalid date", then "Fix: ". A proposal:
``The calendar input `month` is an invalid date. The calendar cannot show a month for it. Fix: pass a valid date, or
null for none.``

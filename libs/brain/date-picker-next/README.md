# @spartan-ng/brain/date-picker-next

Secondary entry point of `@spartan-ng/brain`. It can be used by importing from `@spartan-ng/brain/date-picker-next`.

## Parts

One picker takes one text field and one input group. The popup is placed at the group, else at the text field,
else at the trigger that opened it. It is never placed at the clear button.

A picker without a text field gives its own `id` to its first trigger. A trigger that is added later keeps the id it
got, also when the first one is removed. Set `id` on a trigger that a `<label for>` of yours points at.

## Limits

Set `min`, `max`, `startMonth`, `endMonth`, `dateDisabled`, `dateHidden`, `minSelected`, `maxSelected` and
`excludeDisabled` on the date picker, not on its calendar. They hold for presses, and for typed text with
`outOfRange: 'refuse'`, the default. `startMonth` and `endMonth` limit both the months a user can page to and the dates
a user can type.

On the calendar each one is an error in dev mode, also when it is `false`, because typed text could not follow it. In
production the calendar ignores its own and follows the date picker.

## Several dates

With `mode="multiple"` the value is a list of dates. It starts with `[]`, `null` is taken as an empty list, and a clear gives `[]`.

- `displayFormat`, `editFormat` and `parse` are functions of one date. The picker joins and splits the text with
  `displaySeparator` and `editSeparator`, which are `", "`. The config sets them per mode:
  `editSeparator: { multiple: '; ' }`.
- The edit separator, without its trailing spaces, must not be in the text of a date. A separator that ends in a letter or
  digit, such as `" to "`, keeps them. With a text field, a
  separator inside a date is an error in dev mode.
- With `outOfRange: 'refuse'`, the default, a typed list with fewer dates than `minSelected` or more than `maxSelected` is
  refused: the text stays and the picker has no dates.
- A press on a day when the list is full starts a new list with that day. A press cannot take a day away when that leaves
  fewer dates than `minSelected`.
- The value must fit the mode. A list in a picker of one date, or one date in a picker of several, shows as empty, but
  the form control keeps the value and `Validators.required` still passes. Change `mode` and the value together.

## A range

With `mode="range"` the value is `{ start, end }`, or `null` while the range is empty. The calendar gives the same
values.

- The formats, `parse` and the separators work as for several dates. The separators are `" - "`. One typed date is the range
  of that day.
- `minSelected` and `maxSelected` count the days from the start to the end: a range of one day has 0.
- `Validators.required` and `required` take a range with a start and no end as filled. Add a validator of your own where
  both ends are needed. Start a required form control with `null`: Angular counts `{ start: null, end: null }` as filled. An empty range is never `{}`.
- A value of your own is shown and submitted as you give it: two swapped ends stay swapped. Only a range with an end and
  no start counts as the range of that day. Typed ends are put in order.
- With `excludeDisabled` a range may not have disabled days between its ends. A press that would make one starts a new
  range, and a typed one is refused with `outOfRange: 'refuse'`, the default. Without it only the ends are checked. Hidden days may lie between the ends in both cases.

## Time zone

Set `timeZone` on the date picker, not on its calendar. The dates and functions you pass use two kinds of date:

- `displayFormat` and `editFormat` get the day and time of the zone in the app's own time zone, so `getDate()` is right,
  and `parse` returns its date the same way. A format that converts to the zone itself would convert twice.
- `startMonth` and `endMonth` are read as the month they fall in there, so `new Date(2025, 5, 1)` can mean May. Use a day
  in the middle of the month.
- `value`, `min`, `max`, `dateDisabled` and `dateHidden` work with the real instant. `min` and `max` are compared by their day in the zone, so
  `new Date(2025, 5, 25)` can be the 24th there. `(day) => day.getDay() === 0` reads the weekday in the
  browser's zone, which can be another day. Use a matcher such as `{ dayOfWeek: [0] }`, or read the day in the zone.

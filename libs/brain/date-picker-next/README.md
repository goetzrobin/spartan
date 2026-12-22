# @spartan-ng/brain/date-picker-next

Secondary entry point of `@spartan-ng/brain`. It can be used by importing from `@spartan-ng/brain/date-picker-next`.

## Parts

One picker takes one text field and one input group. The popup is placed at the group, else at the text field,
else at the trigger that opened it. It is never placed at the clear button.

A picker without a text field gives its own `id` to its first trigger. A trigger that is added later keeps the id it
got, also when the first one is removed. Set `id` on a trigger that a `<label for>` of yours points at.

## A range

With `mode="range"` the value is `{ start, end }`, or `null` while the range is empty. The calendar gives the same
values.

- `Validators.required` and `required` take a range with a start and no end as filled. Add a validator of your own where
  both ends are needed.
- A value of your own is shown and submitted as you give it: two swapped ends stay swapped. Typed ends are put in order.
- `excludeDisabled` on the calendar holds for presses only. A typed range may still have disabled days between its ends;
  the ends themselves are always checked.

## Time zone

Set `timeZone` on the date picker, not on its calendar. The dates and functions you pass use two kinds of date:

- `displayFormat` and `editFormat` get the day and time of the zone in the app's own time zone, so `getDate()` is right,
  and `parse` returns its date the same way. A format that converts to the zone itself would convert twice.
- `value`, `min`, `max` and `dateDisabled` work with the real instant. `min` and `max` are compared by their day in the zone, so
  `new Date(2025, 5, 25)` can be the 24th there. `(day) => day.getDay() === 0` reads the weekday in the
  browser's zone, which can be another day. Use a matcher such as `{ dayOfWeek: [0] }`, or read the day in the zone.

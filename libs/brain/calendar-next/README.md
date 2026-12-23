# @spartan-ng/brain/calendar-next

Secondary entry point of `@spartan-ng/brain`. It can be used by importing from `@spartan-ng/brain/calendar-next`.

## A range

With `mode="range"` the value is `{ start, end }`, or `null` while the range is empty. `Validators.required` takes a
range with a start and no end as filled; add a validator of your own where both ends are needed. Start a required form control with `null`: Angular counts `{ start: null, end: null }` as filled. An empty range is never `{}`.

## A sliding month

`animate` on `hlm-calendar` slides the old month out while the new one slides in, as in react-day-picker. In a calendar of
your own, put `[brnCalendarMonth]="month" animate` on the element of a month and `brnCalendarMotionPart` with `caption`,
`weekdays` or `weeks` on its parts, and give the parts CSS animations by their `data-motion`: `enter-after`, `exit-before`
(the next month), `enter-before`, `exit-after` (the previous month). The caption that leaves ends the slide with its
`animationend`. Without an animation, as with reduced motion, the month changes at once. It also does while a day has the
focus, and when a calendar that nobody touched yet follows its value.

Two things a calendar of your own has to do itself. Track the months with `track $index`: tracked by their date, each month is
a new element and nothing slides. And keep the month buttons above the months while `motion()` of a `brnCalendarMonth` is not
`null`: give them a `z-index`, and the calendar `isolation: isolate`. With `reverseMonths`, a change of `numberOfMonths` slides too.

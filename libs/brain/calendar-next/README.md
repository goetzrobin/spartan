# @spartan-ng/brain/calendar-next

Secondary entry point of `@spartan-ng/brain`. It can be used by importing from `@spartan-ng/brain/calendar-next`.

## A range

With `mode="range"` the value is `{ start, end }`, or `null` while the range is empty. `Validators.required` takes a
range with a start and no end as filled; add a validator of your own where both ends are needed. Start a required form control with `null`: Angular counts `{ start: null, end: null }` as filled. An empty range is never `{}`.

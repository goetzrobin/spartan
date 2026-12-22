# @spartan-ng/brain/date-picker-next

Secondary entry point of `@spartan-ng/brain`. It can be used by importing from `@spartan-ng/brain/date-picker-next`.

## Parts

One picker takes one text field and one input group. The popup is placed at the group, else at the text field,
else at the trigger that opened it. It is never placed at the clear button.

A picker without a text field gives its own `id` to its first trigger. A trigger that is added later keeps the id it
got, also when the first one is removed. Set `id` on a trigger that a `<label for>` of yours points at.

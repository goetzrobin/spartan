# @spartan-ng/brain/field-next

The label, the description, the errors and the state of a form control: dirty, touched, filled, valid.

## When a field is dirty

A field without an Angular form is dirty while the value differs from the first one it saw. Two lists are the same when
their items are the same, in the same order.

For that question `null` and an empty list count as the same value, because both mean that nothing is chosen. So a control
that starts with `null` and ends with `[]` leaves its field clean. Nothing else counts as "nothing chosen": `undefined`, `''`, `0`, `false`
and an empty object each differ from `null` and from `[]`.

A `[validate]` function gets the value as the control has it, `null` or `[]`. A value that turns from `null` into `[]` is a
change for it, so it runs again where the validation mode says so.
These cases are left out:

- a control that changes between one choice and several while nothing is chosen;
- in `onBlur` mode, a value that a `touched` handler sets back to the very one the field started with. That is a reset, as
  in Base UI.

A required value counts as missing once the value moved away from the first one, or after a submit or `validate()`. Here
`null` and `[]` are two values: a required control whose `null` turns into `[]` is missing, although its field is clean.

With an Angular form, the form says what is dirty.

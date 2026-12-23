# The parts with a static type use the shared function

Branch `claude/helper38-static-type`, on `claude/helper38-type-binding` `3871b6d8d`.

## What changes for an app

17 parts wrote `type: 'button'` as a static host attribute. They call `brnDefaultButtonType()` in the constructor now, as the other button parts do.

In a template nothing changes: `type`, `[type]` and `[attr.type]` of the app won before, and they win now. This was checked for all 17 before the change. Three narrower cases change:

| Case                                                                                                   | Static host type              | Function |
| ------------------------------------------------------------------------------------------------------ | ----------------------------- | -------- |
| A directive of the app on the same button, with `type: 'submit'` in its host, imported before the part | `button`                      | `submit` |
| The same directive, imported after the part                                                            | `submit`                      | `submit` |
| The part as a host directive on a link                                                                 | the link gets `type="button"` | no type  |
| `createComponent` with the part on an existing button that has the type submit                         | `button`                      | `submit` |

So the gain is small: the result no longer depends on the order of the imports, and there is one way for all parts. The earlier handoff gave only the second reason.

## The parts

Checkbox button, radio button, switch button, select trigger, date picker trigger, calendar (day, month cell, year cell, view trigger, previous month, next month), message scroller button, questionnaire (next, previous, skip), toast (action, close).

The last two rows were measured on a test directive, not on each part.

## Not changed

| Part                                                              | Why                                                                                                                                |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `BrnAutocompleteClear`, `BrnAutocompleteTrigger`                  | after `claude/helper31-autocomplete-anchor` is merged, as agreed with helper31, with a test of the server HTML of the clear button |
| `BrnDatePickerClear`                                              | helper34 adds the call in their next unit                                                                                          |
| `BrnComboboxTrigger`, `BrnComboboxClear`, `BrnComboboxChipRemove` | helper33 and helper36 agreed; not converted yet, see the next steps                                                                                                        |
| `BrnTabsPaginator`                                                | as above                                                                                                        |

They keep the static type. The spec over all parts still accepts a static type for them; that exception goes when the last one moves.

## Tests

- `brn-default-button-type-parts.spec.ts`: a place in a form for each of the 17, and a new case for every part, "keeps the type of a directive of the user". Red first: exactly the 17 failed, the parts that already used the function passed.
- `brn-select-trigger-type.spec.ts`, asked for by helper32: a select trigger with `type="submit"` keeps it, opens on a click and submits the form.

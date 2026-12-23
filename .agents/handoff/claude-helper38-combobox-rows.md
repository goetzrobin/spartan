# The combobox names of 1.x that the CLI reports now

Branch `claude/helper38-combobox-rows`, on `claude/helper38-type-binding` `ab86703d0`. Only `libs/cli/src/generators/healthcheck` changes.

The check "Names 2.0 does not have" read the helm names of the combobox. The rows of the brain names came later, so an app that builds its combobox from brain parts got no finding for them.

## What it reports now

| Where                                              | Names                                                                                                                                                                                                                                     | Row                                                                             |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Template                                           | `brnComboboxChipInput`, `brnComboboxContent`, `brnComboboxPopoverTrigger`, `brnComboboxLabel`, `brnComboboxSeparator`, `brnComboboxStatus`, `brnComboboxValue`, `brnComboboxPlaceholder`, `brnComboboxValueTemplate`, `brnComboboxValues` | the `brain-*` row of each                                                       |
| Template                                           | `*brnComboboxClear`, and `brnComboboxClear` on an `ng-template`. On a button it is the part of 2.0                                                                                                                                        | `brain-clear`                                                                   |
| Template                                           | `showRemove` on a helm chip                                                                                                                                                                                                               | `helm-chip-show-remove`                                                         |
| Import or export from `@spartan-ng/brain/combobox` | `BrnComboboxMultiple`                                                                                                                                                                                                                     | `brain-multiple`                                                                |
| The same                                           | base class and tokens, item token, value accessors, filter functions, filter types                                                                                                                                                        | `sym-base`, `sym-item-token`, `sym-value-accessors`, `sym-filters`, `sym-types` |

It reports only, nothing is rewritten.

## Not reported, on purpose

- `root-id`: an `id` on the root is right in 1.x and in 2.0. Only a style, a script or a test that looks for the element is affected, and the template does not show that.
- The class of a part that a template shows, as `BrnComboboxContent` in `imports`. The finding in the template names the class where it changes, and two findings for one part would be noise. A class that is used only in code, as in `hostDirectives` or a query, is not found.
- `import * as x` from the entry point, and a dynamic import.

## Known limit

2.0 exports a type named `BrnComboboxBase` too, for the state of its model, with two type arguments. An app that imports that one is reported as if it were the base of 1.x. All other reported names were searched in the 2.0 library and are not there.

## Tests

`removed-names-2-combobox.spec.ts`: 34 red first. One existing case changed: a `brnComboboxPopoverTrigger` with `closeOnTriggerClick` gives two findings now, the part and the input. The old expectation is kept and the new one stands beside it.

---

## To continue from here

- **Last gated sha:** none yet. The branch below is gated at `ec74168f4`.
- **Waits on:** `claude/helper38-type-binding`.
- **Review:** not reviewed yet.
- **Next:** a fresh review, the gate, then the pull request after type-binding.

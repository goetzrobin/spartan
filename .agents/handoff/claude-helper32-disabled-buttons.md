# Buttons of a disabled root that are also an hlmBtn

Branch `claude/helper32-disabled-buttons`, from main 26fbeed6c.

## The question

In a disabled date picker, a trigger that was also an `hlmBtn` lost `disabled` and `data-disabled` at
the first render. Do popover, select, combobox, autocomplete and collapsible (all `-next`) do the same?

## The answer

| Library      | Result          | What was lost                                                               |
| ------------ | --------------- | --------------------------------------------------------------------------- |
| popover      | not affected    | nothing: the trigger and the button read the same `disabled` input          |
| select       | affected, fixed | `disabled`, `data-disabled`                                                 |
| combobox     | affected, fixed | `disabled`, `data-disabled`, `tabindex` of the trigger and the clear button |
| autocomplete | affected, fixed | `disabled`, `data-disabled`, `tabindex` of the trigger and the clear button |
| collapsible  | affected, fixed | `disabled`, `data-disabled`                                                 |

The loss needs the button directive to come after the part in the `imports`; `hlmInputGroupButton` does it
too. The order in the template does not matter. Tests: `hlm-<library>-disabled-button.spec.ts`, both orders.

The fix is `brnKeepAttributes` in `libs/brain/core`, called from `ngAfterViewChecked`. The date picker has
its own copy of this idea on its own branch; it can use the shared one once both are merged.

## Checks

- Break run: with `brnKeepAttributes` writing nothing, 20 of the 46 new helm tests fail.
- Run and green: the brain suites of the four changed libraries (the `brn-*` specs, not the model
  tables), the helm suites of all five, typecheck, brain build, ratchet, parity, format, commitlint, lint.
- Not run: Playwright, the complete unit suites, the app build.

## Open

- `hlmBtn` of `button-next` writes `tabindex="0"` itself. The clear buttons of combobox and autocomplete
  keep an existing tabindex, so with that button they are a tab stop. Read in the source, not tested.
- Read in the source, not tested: accordion, menu, menubar, pagination, toast, tabs (paginator), toggle in a
  disabled group and the calendar navigation bind `disabled` from their root the same way.

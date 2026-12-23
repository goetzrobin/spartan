# Buttons of a disabled root that are also an hlmBtn

Branch `claude/helper32-disabled-buttons`, from main 26fbeed6c.

## The question

In a disabled date picker, a trigger that was also an `hlmBtn` lost `disabled` and `data-disabled` at
the first render. Do popover, select, combobox, autocomplete and collapsible (all `-next`) do the same?

## The answer

- popover: not affected. The trigger and the button read the same `disabled` input. The test stays.
- select: affected, fixed. Lost `disabled`, `data-disabled`, `tabindex`; with button-next also `role`.
- combobox and autocomplete: affected, fixed. The trigger and the clear button lost `disabled`,
  `data-disabled` and `tabindex`; with button-next the trigger with the input inside the popup lost `role`.
- collapsible: affected, fixed. Lost `disabled` and `data-disabled`.

`disabled`, `data-disabled` are lost when the button directive comes after the part in the `imports`. The
static `tabindex` of the clear buttons is lost in both orders. Tests:
`hlm-<library>-disabled-button.spec.ts`, both orders, with no button, `button`, `button-next` and
`hlmInputGroupButton`.

The fix is `brnKeepAttributes` in `libs/brain/core`, called from `ngAfterViewChecked`. The date picker has
its own copy of this idea on its own branch; it can use the shared one once both are merged.

The clear buttons of combobox and autocomplete have a new input `tabindex` (default -1). An app that
wrote `[attr.tabindex]` on them must write `[tabindex]` or a plain `tabindex`.

## Review

A fresh review of the first version (explicit-state and spartan-review) approved core, collapsible and
popover, and asked for changes in combobox and autocomplete (the clear button read its tabindex back from
the element) and select (no test for the tabindex). All are done, with button-next in every spec. The
changes made after it have had no second review.

## Checks

- Breaks run: helper writes nothing (first version), 20 of 46 tests fail; `role` not kept, 6 of 112 fail;
  `tabindex` not kept, 20 of 112 fail.
- Run and green: the helm suites of the five libraries, the `brn-*` brain specs of combobox, autocomplete
  and select, typecheck, brain build, ratchet, parity, format, commitlint, lint. Collapsible's brain suite
  ran on the first version; its code has not changed since.
- Open problem, cause not known: twice on this branch the browser closed during a long brain run, once in
  `brn-combobox-item.spec.ts` (198 of 235 files done) and once in `brn-select-anchor-hidden.spec.ts` (91 of
  92 done). No test failed. Both files pass alone, and every file of the three libraries has passed on this
  code, select in two runs. The same closing was seen twice before on code without this change.
- The docs snapshot of the UI inputs gained the new `tabindex` input (4 entries), nothing else.
- Not run: Playwright, the model tables, the complete unit suites, the app build.

## Open

- button-next binds the `id` of its element too, so it and a trigger may disagree about the id. Read in
  the source, not tested.
- Read in the source, not tested: accordion, menu, menubar, pagination, toast, tabs (paginator), toggle in a
  disabled group and the calendar navigation bind `disabled` from their root the same way.

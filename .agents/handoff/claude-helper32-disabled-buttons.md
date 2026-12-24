# Buttons of a disabled root that are also an hlmBtn

Branch `claude/helper32-disabled-buttons`, from main 26fbeed6c, main `b7c2c34a3` merged in on 24 December.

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

## Second review, 24 December

A fresh review of the whole diff against main `b7c2c34a3` (explicit-state and spartan-review, diff only).
Verdict: `explicit-state: changes needed`; no high correctness fault found by reading. It checked, by
reading, that no `disabled`, `data-disabled` or `role` stays behind when the value goes back to null.

- Open, for the lead: `brnKeepAttributes` reads the attribute back from the element to decide whether to
  write (checklist items 1 and 6). The reviewer's explicit form is one owner per attribute:
  `BrnButton.registerDisabledSource` exists, but covers neither `role`, `tabindex` nor the 1.x `hlmBtn`. That
  is an engine change in `button-next`, not made here.
- Open, for the lead: an app's `[attr.tabindex]` on a clear button, and `[attr.role]` or `[attr.disabled]`
  on a trigger, lose against the part now, on every check. No test pins it. `[tabindex]` works.
- Done: the migration row `helm-input` of the autocomplete no longer says that `hlmBtn` and
  `hlmInputGroupButton` take the clear button's tabindex away.
- Done: the comment on `brnKeepAttributes` is out (lead's decision of 23 December).
- Not done: the new `tabindex` input of the clear buttons is on no docs page.
- Nits, not done: `NO_TAB_STOP` is declared in combobox and in autocomplete; a `tabindex` that is no number
  becomes -1 without an error; the helper builds its list on every check.

The merge of main conflicted in the six part files: main's `brnDefaultButtonType()` replaces the static
`type: 'button'`, and this branch's bindings and `ngAfterViewChecked` stay.

Run after the merge, all green: the five `hlm-*-disabled-button.spec.ts` (112 tests), the core helper spec
with the collapsible brain suite (1,619 tests), the nine trigger and clear brain specs of select and
combobox (56 tests). Not run after the merge: the complete brain suites of select, combobox and
autocomplete, Playwright, the app build.

## Checks (first version, before the merge)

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

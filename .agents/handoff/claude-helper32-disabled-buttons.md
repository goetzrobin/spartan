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

## One owner per attribute, 28 December

The person decided: "Yes, as Base UI". Main `d7cda2c91` is merged in.

Base UI at 37df60d (v1.10.0), read:

- `role`: `useButton.ts:231-233` merges `{ type: 'button' }` or `{ role: 'button' }` first and the author's
  props last; `mergeProps.ts` (`mutablyMergeInto`, default branch) lets the last value win. The author wins.
- `tabindex`: `Button.tsx:17-31` does not pass `tabIndex` to `useButton`, so it stays in the author's props and
  wins over the hook's value (`useFocusableWhenDisabled.ts:38-44`), also on a disabled custom host.
- `disabled`: `Button.tsx:20` takes it as the component's own prop; `useFocusableWhenDisabled.ts:46-55` writes
  `disabled` or `aria-disabled` from it. There is no second source.

What changed:

- `libs/brain/core/src/helpers/brn-host-attributes.ts`: `BRN_HOST_ATTRIBUTE_OWNER`. A part provides it and
  says which of `role`, `tabindex` and the disabled state it owns.
- `button-next`: a `role` input (static or `[role]`); a static `role` is also read once at creation for a
  host that does not forward the input. With an owner part the button writes the part's values and counts its
  disabled state as a disabled source. The views decide it (`roleOf`, `tabIndexOf` in `brn-button-views.ts`).
- The six parts (select, combobox and autocomplete trigger, both clear buttons, collapsible trigger) provide
  the token. `role` is out of every `brnKeepAttributes` call.
- `hlmBtn` of `button-next` forwards `role`.

Left, for the lead:

- `brnKeepAttributes` still keeps `disabled`, `data-disabled` and `tabindex`, for the 1.x `hlmBtn` and
  `hlmInputGroupButton` only. Break run with the helper switched off: all `button-next` and `no button` rows
  pass, 26 rows of `button` and `input group button` fail. The 1.x button cannot be told who owns an
  attribute without a change in 1.x, so the read-back stays until 1.x goes.
- An author's `tabindex` on a disabled custom host: Base UI keeps it, 2.x and 1.x write -1. Not changed: it
  changes 1.x behaviour and needs the config option and the migration row.
- A part with a static `role` and no owner token (tabs trigger, menu items and others) still loses it to a
  `button-next` on the same element. Read in the source, not tested.
- `tabs-next--disabled` uses the 1.x `hlmBtn` on this branch; the helm spec `hlm-button.spec.ts` plays its
  `role="switch"` button with the 2.x one.

Review findings of 24 December: the read-back is gone for `role` (above); `[attr.tabindex]` and the new
`tabindex` input of the clear buttons are in the migration rows `helm-input` of autocomplete and of
combobox; `tabindex` and `role` are in the generated API docs (snapshot).

Red before, green after: `brn-button-author-role.spec.ts` (3 of 4 red), `hlm-button.spec.ts` "keeps a role
the author wrote" (red). New: `brn-button-part-owner.spec.ts`, both import orders.

Third review, 28 December (explicit-state and spartan-review, diff only): `explicit-state: changes needed`,
for the read-back that stays for 1.x (above); no high code fault found by reading. It asked for two tests,
both added to `brn-button-part-owner.spec.ts`: a disabled part blocks a click on a custom host, and a
disabled part with `focusableWhenDisabled` is fully disabled. Its notes, not changed: `[nativeButton]="false"`
on a part's native button gives `disabled` and `aria-disabled` together; helm wrappers that forward only
`variant` and `size` of `HlmButton` do not forward `role`; the collapsible trigger writes `disabled=""`
where main writes `disabled="true"`.

Main `c8f6c8805` is merged in. `pnpm check:primitive button-next` and `select-next` pass; the disabled-button
specs of combobox, autocomplete, collapsible and popover and `hlm-autocomplete-trigger.spec.ts` pass (99).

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

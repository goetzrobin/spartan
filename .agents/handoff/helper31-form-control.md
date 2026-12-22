# Handoff: form-control-next options (branch `claude/helper31-form-control`)

Two options, both off for every library today.

## `equalProposal: 'reported'`, or a signal

- `'reported'`: an equal proposal runs the form's change listener and settles as taken. Nothing is announced or emitted, and the control is not touched.
- The option also takes a signal. It is read with every event, and a queued proposal gets the answer at its turn.
- First user: autocomplete, for 1.x's silent equal value.

## A change the owner has not answered

The owner `input` carries `answer`: `settled`, or `awaited` with the `id` and the `value` of the emitted change. It starts when a controlled value still has the old value after a change. It ends when the owner gives a value, or with `owner-render-passed` after one render, because a parent that refuses a change sends nothing. Only the runner that executed `await-owner-render` sends that event, with the id of the change it waited for; a late one for an older change is ignored. No other owner can wait, because the other owners take the change themselves.

`'reported'` and `'refused'` compare a proposal with the awaited value. A way back is emitted, and the same change is not emitted twice.

A governed control (a checkbox in a group, a toggle in a toggle group) never waits: it compares with the value its governor gives. The control of the group keeps the answer, because only the group knows its whole value.

**Limits for controlled inputs.**

- Apply a change before the next render. A parent that applies it later, for example after a request, still gives the old value: a proposal back to that value in the meantime counts as equal and is not emitted. The test "compares with the old value when the parent applies a change after the render" shows it.
- The control does not see a parent that applies `b` and goes back to `a` by itself, all before one render. A second `b` in that time counts as repeated and is not emitted.

**Open.** Slider, input-otp, autocomplete and the groups compare with, or build on, the rendered value before they propose. Two members changed before one render lose the first change (a spec of the checkbox group is named "known gap"), and a way back is not proposed there. The plan is to expose the latest value on `BrnFormControlRef`.

## The outcome of a proposal

`settle` gets a `BrnFormControlOutcome`, not a boolean:

- `emitted`: the change was emitted.
- `repeated`: the owner has not answered the same change yet. Nothing was emitted.
- `equal`: the control already has the value. Nothing was emitted; with `'reported'` the form was told.
- `refused`: disabled, read-only, vetoed or canceled.

A governor answers its member with the same outcome. The member emits only on `emitted`, so a member and its group emit together, as in Base UI, where one click calls both handlers (`CheckboxRoot.tsx:228` and `:247`). The slider commits only on `emitted`. `brnFormControlTaken` is true for `emitted` and `repeated`, for a control that only needs to know whether the change is with the owner (autocomplete, combobox, input-otp).

## `focusScope: 'registered'`

- Only the elements given to `focusRegions.register(element)` count as the control. Focus that moves from one of them to another child of the host blurs the field. `'host'` is the default.
- Do not nest registered elements: the outer one is remembered as the holder of the focus, so unregistering it loses the focus of the inner one.
- A registration must be stable: register an element once, for as long as it is part of the control. The control remembers which registered element holds the focus, from its `focusin`. Unregistering and registering a focused element loses the focus until the next `focusin`; a test shows it.
- With nothing registered after the first render the control warns in development. It does not throw, because parts may render later.
- First user: the slider thumbs, for `sld-177`.

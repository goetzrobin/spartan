# Handoff: form-control-next options (branch `claude/helper31-form-control`)

Two options, both off for every library today.

## `equalProposal: 'reported'`, or a signal

- `'reported'`: an equal proposal runs the form's change listener and settles as taken. Nothing is announced or emitted, and the control is not touched.
- The option also takes a signal. It is read with every event, and a queued proposal gets the answer at its turn.
- First user: autocomplete, for 1.x's silent equal value.

## A change the owner has not answered

`ownerAnswer` on the ready state is `settled`, or `awaited` with the `id` and the `value` of the emitted change. It starts when a controlled value (`owner: input`) still has the old value after a change. It ends when the owner gives a value, or with `owner-render-passed` after one render, because a parent that refuses a change sends nothing. Only the runner that executed `await-owner-render` sends that event, with the id of the change it waited for; a late one for an older change is ignored.

`'reported'` and `'refused'` compare a proposal with the awaited value. A way back is emitted. The same change is not emitted twice, and the repeated proposal settles as taken, because the change it asks for was emitted.

A governed control (a checkbox in a group, a toggle in a toggle group) never waits: it compares with the value its governor gives. The control of the group keeps the answer, because only the group knows its whole value.

**Limit for controlled inputs.** Apply a change before the next render. A parent that applies it later, for example after a request, still gives the old value: a proposal back to that value in the meantime counts as equal and is not emitted. The test "compares with the old value when the parent applies a change after the render" shows it.

## `focusScope: 'registered'`

- Only the elements given to `focusRegions.register(element)` count as the control. Focus that moves from one of them to another child of the host blurs the field. `'host'` is the default.
- Do not nest registered elements: the outer one is remembered as the holder of the focus, so unregistering it loses the focus of the inner one.
- A registration must be stable: register an element once, for as long as it is part of the control. The control remembers which registered element holds the focus, from its `focusin`. Unregistering and registering a focused element loses the focus until the next `focusin`; a test shows it.
- With nothing registered after the first render the control warns in development. It does not throw, because parts may render later.
- First user: the slider thumbs, for `sld-177`.

# Handoff: form-control-next options (branch `claude/helper31-form-control`)

Two options, both off for every library today.

## `equalProposal: 'reported'`, or a signal

- `'reported'`: an equal proposal runs the form's change listener and settles as taken. Nothing is announced or emitted, and the control is not touched.
- The option also takes a signal. It is read with every event, and a queued proposal gets the answer at its turn.
- First user: autocomplete, for 1.x's silent equal value.

**Proposed later unit.** A controlled value (`owner: input`) that the parent has not applied yet is still the old one. Example: the value is `a`, `b` was just emitted, and `a` is proposed before the parent applied `b`. The proposal counts as equal to the old value: it settles `true` and no `valueChange(a)` is emitted, so the parent ends on `b`. A cancel or a veto in the queue leads to the same comparison. With `b`, `a` (canceled) and `b` in one turn, `valueChange(b)` is emitted twice. A governed control whose governor lags would also report `a` to its form. `'refused'` has the same gap on main: it drops the proposal and settles `false`. Two tests show today's answer: "a proposal made before the owner applied the last change is compared with the value it still gives" and "a cancel in the queue compares the next proposal with the value the owner still gives". The explicit form is a ready state that waits for the owner and holds the announced value until the owner answers; it would fix both options.

## `focusScope: 'registered'`

- Only the elements given to `focusRegions.register(element)` count as the control. Focus that moves from one of them to another child of the host blurs the field. `'host'` is the default.
- Do not nest registered elements: the outer one is remembered as the holder of the focus, so unregistering it loses the focus of the inner one.
- A registration must be stable: register an element once, for as long as it is part of the control. The control remembers which registered element holds the focus, from its `focusin`. Unregistering and registering a focused element loses the focus until the next `focusin`; a test shows it.
- With nothing registered after the first render the control warns in development. It does not throw, because parts may render later.
- First user: the slider thumbs, for `sld-177`.

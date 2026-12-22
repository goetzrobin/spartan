# Handoff: form-control-next options (branch `claude/helper31-form-control`)

Two options, both off for every library today.

## `equalProposal: 'reported'`, or a function

- `'reported'`: an equal proposal runs the form's change listener and settles as taken. Nothing is announced or emitted, and the control is not touched.
- The option also takes a function. It must only read signals: it is read with every event, and a queued proposal gets the answer at its turn.
- First user: autocomplete, for 1.x's silent equal value.

**Proposed later unit.** A controlled value (`owner: input`) that the parent has not applied yet is still the old one. A proposal made in that gap is compared with the old value, so `settle(true)` can be wrong; no output and no form report is affected. The test "a proposal made before the owner applied the last change is compared with the value it still gives" shows today's answer. The explicit form is a ready state that waits for the owner and holds the announced value until the owner answers.

## `focusScope: 'registered'`

- Only the elements given to `focusRegions.register(element)` count as the control. Focus that moves from one of them to another child of the host blurs the field. `'host'` is the default.
- A registration must be stable: register an element once, for as long as it is part of the control. Unregistering and registering a focused element loses the focus until the next `focusin`; a test shows it.
- With nothing registered after the first render the control warns in development. It does not throw, because parts may render later.
- First user: the slider thumbs, for `sld-177`.

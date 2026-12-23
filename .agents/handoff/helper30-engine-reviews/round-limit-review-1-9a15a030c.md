explicit-state: changes needed

**Your two questions**

- **Can a program that comes to rest today now throw? Yes.** A finite queue of waiting changes can need more than 100 rounds (finding 1).
- **Are the order of steps and errors the same? Yes, below the limit.** I compared the new code with a re-implementation of the old loop on 20,000 random programs with nested sends, throwing `update`, throwing commands and `dispose`. There were 0 differences. By reading: dispose mid-round still stops, nested sends are still `queued`, and errors keep their order with the loop error last.

How I checked: a plain node script ran the real `brn-program.ts` and the real form-control and checkbox-group model files, with a small hand-written command runner. I ran no Angular components, vitest or ratchet.

## Findings

**1. Should fix (from this diff; the owner should decide). A finite queue now throws, and the component then stays stuck.**
`libs/brain/core/src/helpers/brn-program.ts:77-86`, checklist items 1 and 5.

Two models drain a list of waiting changes over several rounds per entry, so the round count grows with the list length, not only with a loop:

| Model                                                                     | Where it drains                                                                                                       | Old code           | Now throws at        |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------- |
| Checkbox group, 1 round per waiting toggle                                | `checkbox-next/src/lib/model/brn-checkbox-group-steps.ts:105,142`; answer sent at `brn-checkbox-group-program.ts:117` | no throw up to 300 | 100 waiting toggles  |
| Form control with a registered form listener, 4 rounds per waiting change | `form-control-next/src/lib/model/brn-form-control-resuming.ts:40-56`                                                  | no throw up to 300 | 25 waiting proposals |
| Form control without a listener, 3 rounds per change                      | same                                                                                                                  | no throw up to 300 | 34 waiting proposals |

- **Scenario, checkbox group:** a group has 101 or more boxes. The app's `valueChange` handler calls the public `toggle()` on the other 100 while the first change is still open. All 101 values are written, then `send` throws `BrnProgramLoopError`.
- **What gets stuck:** the dropped event is `change-settled`, which the state is waiting for. The group stays in `pending: asked`. In the simulation a later toggle was put on the waiting list and never applied.
- **Scenario, form control:** the same happens in `resuming` or `reporting`. A later proposal returned `accepted` but emitted nothing.
- **How likely:**
  - The checkbox case is reachable through public API but unusual.
  - The form-control case needs 25 or more direct `BrnFormControl.propose` calls in one handler. Pagination, switch, toggle and toggle-group appear to absorb nested calls in their own queue first (by reading, not run).
- **Real loops also leave the component stuck.** If the dropped event is the awaited answer, the component stays stuck until it is destroyed. That is still better than the old endless loop.
- **Hidden state:** "the answer this state waits for was dropped".
- **Explicit form, one of:**
  - Let those two models drain without a chain of self-sent events that grows with the list.
  - Raise the limit well above any real list. This changes the approved number, so it is the owner's call.
  - Report the stop to the model as an event, so it can leave the pending state.
- Whichever is chosen, add a spec with a long finite waiting list for both models.

**2. Note (from this diff). The combined error says something false when the loop is part of it.**
`brn-program.ts:43`. The `AggregateError` text says an error stops the commands behind it, "not the events that wait". With a `BrnProgramLoopError` inside, the waiting events were dropped. Scenario: a command throws once and then the program loops; the developer reads that all waiting events ran. Fix: word that sentence for the loop case too.

**3. Note (from this diff). The loop message states a cause that can be wrong.**
`brn-program.ts:33`. It says "The answer to each event sends the next one" and tells the reader to stop sending an event from a handler. In finding 1 there is no loop, only a long list. If the limit stays at 100, the text should mention that case.

**4. Note (the hang was there before; the new guard does not cover it). Rounds do not limit steps.**
`brn-program.ts:69-86`. If each event sends two more, round k has 2^k events, so round 100 is never reached. In my script one `send` was still running after 200,000 steps. Scenario: two handlers on the same change both send the reverse event, and the page still freezes. A step limit would catch this but would conflict with the spec that allows 500 events in one round, unless it is set much higher.

**5. Note (from this diff). The spec for "takes the next event as usual after a loop" proves less than its title.**
`brn-program.spec.ts:415`. It uses a counter that never waits for an answer. Finding 1 shows that models with a pending state do not recover.

**6. Note (from this diff). `BRN_PROGRAM_ROUND_LIMIT` becomes public API.**
`brn-program.ts:30` is re-exported by `libs/brain/core/src/index.ts:9`. Only the spec uses it, so changing the number later changes a public constant.

**7. Note (known). `AGENTS.md:148` still says "Only `dispose` drops events".**
The diff does not update it. The following rule, never let a state wait for something that may not come, now also needs to cover the round limit.

**Outside this diff:** `popover-next/src/lib/brn-popover.ts`, the main popover state, does not use `brnProgram`. The message's own example, "opens on close and closes on open", is therefore not guarded for a plain popover. I did not check what happens there.

## Checklist

1. Stored state outside the model: no new mutable field, module container or timer. The round counter is a loop-local `let` that no nested function reassigns. Finding 1 is the hidden state.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: no new state kind or event type. The "awaited answer was dropped" outcome is undecided in the two models (finding 1).
6. Coordination outside a model: none found.
7. Ratchet: none found. The diff touches no baseline, allowlist or lint rule and weakens no existing test. I did not run the ratchet, as instructed.

Only finding 1 needs a decision before merge. Findings 2 to 7 are notes.

[The last paragraph names scratch files of the reviewer and is left out here.]

explicit-state: pass

There is no blocker and no hidden state. By reading, both counts are exact, and dispose and error handling are correct. One finding outside the checklist is worth fixing before merge: finding 1, where the event limit can take a very long time to trigger. I ran no tests. I only timed the queue loop on its own in Node.

## Findings

**1. should fix (outside the checklist): the event limit does not stop a loop in useful time when each event sends several others.**

- Where: `libs/brain/core/src/helpers/brn-program.ts:94` (`queue.shift()` per event), with the check at :87.
- Cause: `eventLimit` counts handled events, not waiting ones. If every event sends k more, about (k-1) x 100,000 events wait when the limit is reached. `shift()` on an array that large moves the whole array each time.
- Time to reach 100,000 events, queue bookkeeping only, no model or DOM work:

| Events sent per event | `shift()` per event (current)           | One removal per round |
| --------------------- | --------------------------------------- | --------------------- |
| 1                     | 10 ms                                   | not measured          |
| 2                     | 0.7 s                                   | 11 ms                 |
| 5                     | 4.0 s                                   | 15 ms                 |
| 20                    | not finished after 25 s (97,108 events) | 53 ms                 |

- Failure scenario: a group of 101 checkboxes whose change handler clicks the other 100 on every change, not only the first. About 10 million events would wait, so the tab freezes instead of showing `BrnProgramLoopError`. This case is extrapolated, not measured.
- Work that does end is also slowed: one step that sends 99,000 events spends 0.7 s in `shift()`, against 1 ms.
- Proposed fix: remove the round in one go. Take `const waiting = [...queue]`, step each event, then call `queue.splice(0, waiting.length)` after the inner loop.
  - The queue stays non-empty during the round, so nested sends still answer `queued`.
  - The early returns stay safe, because `finally` clears the queue.
- Still open after that fix: with about 1,000 sends per event, some 100 million entries would wait, so memory may run out first (guess). Counting waiting events would prevent it, but that changes the limit the owner decided.
- Origin: the per-event `shift()` was there before. The limit that it defeats is new in this diff.

**2. should fix (test gap): nothing tests dispose together with a limit.**

- Where: `brn-program.ts:82-90`; tests at `brn-program.spec.ts:371` and below.
- The code is right, because it checks `disposed` before both limits. But if someone moved that check below them, no test would fail.
- What that would break: with `roundLimit: 1`, event 0 sends 1, and event 1 sends 2 and then disposes. Today `send` returns `stepped`. With the order swapped, it would throw a loop error for a program that was properly shut down.
- Proposed fix: one such test per limit.
- Origin: this diff.

**3. note: the `AggregateError` text is wrong in two cases.**

- Where: `brn-program.ts:51`.
- It says waiting events are still handled "unless one of the errors is a BrnProgramLoopError".
  - Nested programs: a command of program A sends to program B, B loops, and another command of A also throws. A's combined error contains B's loop error, so the text implies A dropped its events. A handled them.
  - Dispose: events dropped by dispose are not mentioned. The old text had this gap too.
- Proposed fix: say "unless this program was disposed or stopped by its own limit", or leave that sentence out.
- Origin: the first case comes from this diff; the second was there before.

**4. note: the loop error can be hard to find.**

- Where: `brn-program.ts:84`, `:88` and `:113-114`.
- If the looping command also throws each time, the result is an `AggregateError` with 10,002 entries, and the loop error is the last. The headline only says "10002 errors were thrown".
- The order is deliberate and tested (`brn-program.spec.ts:455`). Naming the loop in the headline would be enough.
- Origin: this diff.

**5. note: the main popover open/close is not covered by these limits.**

- Where: `libs/brain/popover-next/src/lib/brn-popover.ts:249`.
- `BrnPopover.send` calls the model directly, not through `brnProgram`. The error's example, "a handler that opens on close and closes on open", therefore does not get this error for a popover. It probably ends in a stack overflow (guess).
- Do not claim in the pull request that every component is covered.
- Origin: there before.

**6. note: programs created outside an injection context silently ignore the app's setting.**

- Where: `brn-program.ts:58`.
- One real case is `BrnDialogRef`, created inside `BrnDialogService.open()` (`libs/brain/dialog-next/src/lib/brn-dialog.service.ts:181`), usually from a click handler. Handles created at module level are the other.
- I found no practical harm: these programs have no commands, or only ones that end. If one did loop, the advice to raise the limit "in the injector that creates the program" could not work.
- Origin: this diff.

**7. note: wording.**

- Where: `brn-program.ts:32`, `:84` and `:88`.
- A limit of 1 gives "after 1 rounds of events" or "after 1 events".
- "100000 events that followed from one event" includes the first event itself. The provider's own text words this correctly.
- Origin: this diff.

## Checked and found correct

- **Round count:** with `roundLimit` n, the first event plus n rounds run. The error comes only if a further event waits.
- **Event count:** exactly `eventLimit` events are handled, the first included. `eventLimit: 1` also works. Events whose `update` throws count too.
- **Dispose in the middle of a round:** the current step finishes, the rest is dropped, and no false loop error appears. Earlier errors are still thrown.
- **Errors together with a limit:** the first event's `update` error comes first, then the later ones in order, then the loop error. The next `send` starts with an empty queue and fresh counts.
- **Test titles:** apart from the gap in finding 2, I found no test that proves less than its title says.

## Checklist

1. Stored state outside the model: none found. `events`, `round` and `errors` are local to one `send` call, and the queue is the allowed one.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. There is no new state kind or event type.
6. Coordination outside a model: none found. The limits come from the injector and are read once, when the program is created.
7. Ratchet: none found. The diff has no baseline, allowlist or lint-disable change, and no weakened test. I did not run the ratchet.

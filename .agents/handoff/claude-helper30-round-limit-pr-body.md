## PR Checklist

Please check if your PR fulfills the following requirements:

- [x] The commit message follows our
      guidelines: https://github.com/spartan-ng/spartan/blob/main/CONTRIBUTING.md#-commit-message-guidelines
- [x] Tests for the changes have been added (for bug fixes / features)
- [ ] Docs have been added / updated (for bug fixes / features)
- [x] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

## PR Type

What kind of change does this PR introduce?

<!-- Please check the one that applies to this PR using "x". -->

- [ ] Bugfix
- [x] Feature
- [ ] Code style update (formatting, local variables)
- [ ] Refactoring (no functional changes, no api changes)
- [ ] Build related changes
- [ ] CI related changes
- [ ] Documentation content changes
- [ ] Other... Please describe:

## Which package are you modifying?

### Primitives

- [ ] accordion
- [ ] alert
- [ ] alert-dialog
- [ ] aspect-ratio
- [ ] attachment
- [ ] autocomplete
- [ ] avatar
- [ ] badge
- [ ] breadcrumb
- [ ] bubble
- [ ] button
- [ ] button-group
- [ ] calendar
- [ ] card
- [ ] carousel
- [ ] chart
- [ ] checkbox
- [ ] code-block
- [ ] collapsible
- [ ] combobox
- [ ] command
- [ ] context-menu
- [ ] data-table
- [ ] date-picker
- [ ] dialog
- [ ] empty
- [ ] dropdown-menu
- [ ] field
- [ ] hover-card
- [ ] icon
- [ ] input
- [ ] input-group
- [ ] input-otp
- [ ] item
- [ ] kbd
- [ ] label
- [ ] marker
- [ ] menubar
- [ ] message
- [ ] message-scroller
- [ ] native-select
- [ ] navigation-menu
- [ ] pagination
- [ ] popover
- [ ] progress
- [ ] questionnaire
- [ ] radio-group
- [ ] resizable
- [ ] scroll-area
- [ ] select
- [ ] separator
- [ ] sheet
- [ ] sidebar
- [ ] skeleton
- [ ] slider
- [ ] sonner
- [ ] spinner
- [ ] switch
- [ ] table
- [ ] tabs
- [ ] textarea
- [ ] toggle
- [ ] toggle-group
- [ ] tooltip
- [ ] trace
- [ ] typography

### Others

- [ ] trpc
- [ ] nx
- [ ] repo
- [ ] cli
- [ ] mcp

## What is the current behavior?

A `brnProgram` whose events keep causing events never stops: the page hangs.

## What is the new behavior?

One `send` stops after 10,000 rounds of events that follow from one event, or after 100,000 handled events, whichever comes
first. It throws an `Error` with the name `BrnProgramLoopError`, which names the setting, and drops the events that still
waited. What the program belongs to may then stay in the middle of a change until it is created again; the error says so.

- A round is a generation: 500 events sent in one step are one round.
- Below the limits nothing changes: 20,000 random programs, old loop against new one, 0 differences.
- Both numbers are the owner's decision. 100 rounds was too low: a group of 101 checkboxes toggled from one handler, or 34
  proposals to a form control, need more and come to rest. Both are tests now.

| Option       | Where                                     | Type                    | Default  |
| ------------ | ----------------------------------------- | ----------------------- | -------- |
| `roundLimit` | `provideBrnProgramConfig({ roundLimit })` | whole number, 1 or more | `10000`  |
| `eventLimit` | `provideBrnProgramConfig({ eventLimit })` | whole number, 1 or more | `100000` |

Another value throws a `RangeError`. The setting works app-wide or in the providers of a component. A program created
outside of an injection context has the defaults.

Time until the error, measured with a bare program in node: one event per event 7 ms, two 15 ms, twenty 57 ms.

Not covered: the open state of a popover does not run in a program on main, so an app that opens on close and closes on open
still ends in a stack overflow. That comes with `claude/helper30-popover-queue`.

## Does this PR introduce a breaking change?

- [ ] Yes
- [x] No

## Other information

`AGENTS.md` says "Only `dispose` drops events." Proposed, not changed here: "Only `dispose` and the two limits drop events:
after 10,000 rounds or 100,000 events that follow from one event (`provideBrnProgramConfig`) `send` throws a
`BrnProgramLoopError`."

Known e2e failures in the author's container, on main too: `dropdown-menu-next.spec.ts:208`, `context-menu-next.spec.ts:48`.

Parity: no trace is touched.

Known limits, from the last review: the limits count per program and per `send`, so a program that loops by itself inside
another loop can still freeze the page for minutes. `roundLimit` above 100,000 has no effect unless `eventLimit` is raised
too. A program that an app creates outside of an injection context has the defaults.

**Explicit-state review of the whole diff: pass, nothing must change.** Unedited; the three earlier ones are in
`.agents/handoff/helper30-engine-reviews/round-limit-review-*`.

<details><summary>Review</summary>

explicit-state: pass

**Nothing must change before the pull request.** I read the whole diff, the full `brn-program.ts`, `brn-config.ts`, and the callers. I also ran a bundled node script against the old and the new `brnProgram`. I ran no vitest, tsc, lint or ratchet, so I cannot vouch for those.

**What I tried to break, and what held**

- **Programs that come to rest:** 50,000 random scripts gave 0 differences from main. They mixed nested sends from commands and from `update`, throwing commands, throwing updates, and dispose in the middle of a step. I compared order, send outcomes, errors, final state and disposed.
- **Off by one:** correct.
  - Default limits: 10,001 events for a single chain (the first one plus 10,000 rounds), and exactly 100,000 events for a fan-out.
  - `eventLimit: 1` lets a lone event pass and stops the second.
  - `roundLimit: 1` lets one round pass.
- **Errors and dispose:** dispose wins over a limit. The loop error comes after the command errors. The queue is cleared, so the next send starts fresh.
- **Configuration:** a component setting merges over the app setting. An explicit `undefined` inherits. Outside an injection context the defaults apply.
- **Two programs sending to each other:** stopped after 10,001 events each.
- **The "without moving the waiting events" test** does prove its title. The new code took about 70 ms. A plain `queue.shift()` version of the same load had not finished after 20 s, so the 5 s bound separates them.

**Findings (all notes)**

1. **`libs/brain/core/src/helpers/brn-program.ts:78-98`: the limits are per program and per send, so nested loops multiply.** From this diff; main never ends here.
   - Scenario: program B sends to itself and to A on every event, and A sends to B on every event. B's loop error lands in A's error list like any command error, and A goes on.
   - Measured, with `roundLimit` lowered on both: at 1,000, about 100 million steps in 15 s, then an `AggregateError` with 100,001 entries.
   - Extrapolated, not measured: with the defaults about 1 billion steps, so a freeze of minutes before the error.
   - It needs a program that loops by itself inside another loop, so it is rare. If you ever want to close it, let a program stop when a command throws a `BrnProgramLoopError`.

2. **`brn-program.ts:84-91` and `brn-program-config.ts:12-15`: raising `roundLimit` to 100,000 or more has no effect alone.** From this diff.
   - Scenario: an app hits the round limit, follows the "Fix" and sets `roundLimit: 1_000_000`. A single chain then stops at 100,000 events with the `eventLimit` error (measured).
   - The second error names the right setting, so the user gets there in two tries. One clause in the round-limit message would save the second try.

3. **`brn-program.ts:58`: a program created outside an injection context silently ignores the app's setting.** From this diff.
   - The error still says to use `provideBrnProgramConfig` "in the injector that creates the program", and such a program has none.
   - In the library this can apply to `new BrnDialogRef()` in `libs/brain/dialog-next/src/lib/brn-dialog.service.ts:181`, when `open()` is called from a click handler, and to menu handles created at module level. I see no way for those small programs to loop, so there is no failure today.
   - It matters for apps that call the exported `brnProgram` themselves.

4. **`brn-program.ts:49-52`: the loop error can be hard to find.** From this diff.
   - Scenario: a looping handler that also throws every round gives an `AggregateError` with 10,002 entries and the loop error last (measured). Its message does not say that a limit was reached, and `error.name` is not `BrnProgramLoopError`.
   - The order is deliberate and tested. Mentioning the limit in the aggregate message would be enough.

5. **`brn-program.ts:32`: the message does not say which program looped.** From this diff. The user sees "A program" and must read the stack. The stack shows the outermost send, not the handler that kept sending. An optional name in the definition could be added later without a break.

6. **Work that ends on main but passes a limit now stops.** From this diff, and it is the owner's decision.
   - Measured: 100,000 events sent in one step now stop one short, because the first event counts.
   - Guess, from reading the form control's command chain: it uses a few rounds per queued proposal, so a few thousand proposals from one `valueChange` handler would reach 10,000 rounds. Its `queue-resumed` event would then be dropped, and the control could stay stuck until it is created again. The error text does say this.

7. **`libs/brain/popover-next/src/lib/brn-popover.ts:249`: the popover engine is not covered.** It was there before. It keeps its state in its own signal and steps in its own `send`, not through `brnProgram`. An app that opens on close and closes on open on a popover gets no `BrnProgramLoopError` from the engine. I did not run that case. Do not describe this change as covering every overlay.

8. **`libs/brain/core/src/index.ts:11`: the new public provider appears on no docs page.** From this diff. It is reachable only through the error text.

**Difference from main that is an improvement:** main stopped working off the queue at an event whose value is `undefined` and dropped everything behind it. The new loop handles it.

**Tests**

- `brn-checkbox-group-many.spec.ts` and `brn-form-control-many-proposals.spec.ts` should pass on main too (inferred, not run). They guard against a limit that is too low; they do not show the limit working. Their titles do not claim otherwise.
- There is no test for a first event whose `update` throws together with a limit, nor for one limit set by the app and the other by a component. Reading and the script show both work.

**Checklist**

1. Stored state outside the model: none found. `events` and `round` (`brn-program.ts:79-80`) are locals of one drain. The queue is the re-entrancy queue AGENTS.md allows, and the limits are constants.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. No new state kind or event type.
6. Coordination outside a model: none found.
7. Ratchet: none found. The diff touches no baseline, allowlist, lint rule or `eslint-disable`, and removes no test.

</details>

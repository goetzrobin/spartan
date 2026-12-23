```
explicit-state: pass
```

No code in this diff has to change. One sentence of documentation should go in with it (finding 1). I read the code only; no tests, lint or ratchet were run.

## Findings, by severity

**1. should fix: `AGENTS.md:153` ("Only `dispose` drops events") is now false. Caused by this diff, which does not touch the file.**

- **Failure:** a model author relies on it and writes a state that waits for a queued event. That event can now also be lost when the round limit is hit (`libs/brain/core/src/helpers/brn-program.ts:85-94`, cleared in the `finally` of `send`).
- **Fix:** say that `dispose` and the round limit (`BrnProgramLoopError`) drop events. The advice after it ("never let a state wait for something that a later command would cause") should name this second case.

**2. note, for the owner: after the limit a program can be left mid-change and stay dead. Caused by this diff, and it follows from the decision to drop events.**

- **Hidden state:** "whether the event this state waits for was dropped".
- **Scenario, traced by reading:**
  - An uncontrolled `BrnFormControl` with no form listener has a `valueChange` handler that always proposes another value.
  - The rounds alternate between `change-announced` and `change-proposed`. With the default limit, round 10,000 is a `change-proposed`, so the state becomes `pending: announcing` (`libs/brain/form-control-next/src/lib/model/brn-form-control-changes.ts`, `brnProposedNow`).
  - The `change-announced` that would end it is dropped.
  - Every later user change is only added to `pending.queued` (`brnChangeProposed`). The control ignores the user, and no second error appears.
- `BrnCheckboxGroupProgram` has the same shape: its pending `asked` state waits for `change-settled`.
- This is still better than before, when the same handler froze the tab. The app gets one error and the bug is in the app.
- **Cheapest remedy:** add to the error message or the docs that the component may stay unusable until it is created again. A real recovery would need an explicit "loop stopped" event per model, which I would not ask for here.

**3. note: the "raise `roundLimit`" advice is wrong for programs that cannot see the app's provider. `brn-program.ts:32` and `:58`. Caused by this diff.**

- **Scenario A:** an app sets 50,000 and calls the exported `brnProgram` in a click handler. It silently gets 10,000, and the error tells it to raise a number it already raised.
- **Scenario B:** the provider sits on a route or component, but the program lives in a root service. That service reads the root injector only.
- **Fix:** one clause in the message, for example "where the program is created, in an injection context".

**4. note: a program created in an injector chain without a root scope now throws. `brn-program.ts:58`. Caused by this diff; exotic.**

- **Scenario:** `Injector.create({ providers: [X] })` without a parent, where `X` creates a program. The context check passes, then the `providedIn: 'root'` token is not found (NG0201). Before, it worked.
- A program created while the root injector is already destroyed would throw NG0205 in the same way.
- I found no library code that does either. The `Injector.create` calls in the tooltip, dialog and combobox `-next` code all pass a parent.

**5. note: the popover engine is not covered by the limit. Was there before.**

- `BrnPopover.send` (`libs/brain/popover-next/src/lib/brn-popover.ts`) keeps its own state signal and recurses directly. It does not use `brnProgram`.
- An `openChange` handler that opens on close and closes on open should therefore overflow the stack instead of raising `BrnProgramLoopError` (by reading, not run).
- The error message uses that example. It fits other `brnProgram` components such as collapsible, but not popovers.
- Loops that pass through a timer, a microtask or `afterNextRender` start a new `send` each time, so they are not counted either.

**6. note: test gap. Caused by this diff.**

- The setting is only tested through `TestBed` providers with a bare program.
- No test provides it on a component and reads it from a real directive, or shows that a root service ignores a component-level provider.

## Your questions

**Can reading the configuration at creation fail or change behaviour?** Not in the library, apart from the exotic cases in finding 4.

- **Class fields and services in a component's own providers:** both are injection contexts. A `provideBrnProgramConfig` on the same element is found.
- **Root services** (dialog service, overlay tree, button announcer, navigation pointer scopes): they read the root injector, as expected.
- **Circular dependency:** none. The config factory creates no program.
- **Change tracking:** the read touches no signal, so it adds no reactive dependency.
- **The `try/catch`:** it wraps only the assertion, not the `inject`. A real DI error is not swallowed.
- **Cost:** two extra token lookups per program. A popover creates more than ten programs. I expect this to be harmless, but that is a guess, not a measurement.

**Is the silent default outside an injection context acceptable?** Yes. Throwing would break `createBrnMenuHandle()` and `BrnDialogService.open()` from event handlers. Finding 3 is the only cost.

**Which programs that can loop are created there?** None in the library. I found two that can be created outside a context:

- `BrnMenuHandle._roots` (`libs/brain/menu-next/src/lib/brn-menu-handle.ts:41`) never issues commands.
- `BrnDialogRef._program` (`libs/brain/dialog-next/src/lib/brn-dialog-ref.ts:15`) issues one command, once, on entering its final `finished` state.

Every other creation I found runs in a field initializer, constructor or provider factory. Only programs an app creates itself could loop there, and the default limit stops those.

**The queue change itself:** rounds are counted correctly, `dispose` in the middle of a round stops at once, and the queue is cleared on every exit. The old loop also stopped early on an event that was `undefined`; the new one does not.

## Checklist

1. Stored state outside the model: none found. The limit is a constant per program, the round counter is a loop local, and the queue was there before.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. No new state kind or event type.
6. Coordination outside a model: none found.
7. Ratchet: none found. No baseline, allowlist, `eslint-disable` or weakened test in the diff.

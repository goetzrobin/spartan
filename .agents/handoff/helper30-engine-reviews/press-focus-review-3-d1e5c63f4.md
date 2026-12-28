explicit-state: changes needed

I read the whole diff, the delta, and the surrounding source in the working tree of the branch. I ran no tests, no lint and not `pnpm ratchet --only explicitState --report`, because it could touch the machine that is in use. The ratchet answer below comes from the diff only. Paths are relative to `libs/brain/popover-next/src/lib/`.

## Findings, most severe first

**1. blocker: untrue event `frame-ended` (checklist 3 and 5). In the delta.**

- **Where:** `brn-popover-owed-focus.ts:29-31`, `model/brn-popover-owed-focus.ts:13`.
- **Problem:** The delta removed the `outcome === 'completed'` check. When `BrnTimeExecutor` refuses the wait because there is no `requestAnimationFrame`, the service still sends `frame-ended`, although no frame ran.
- **Hidden state:** "whether the wait ended with a frame or was refused". The glue drops it, so the model never sees it, and the model's table (`model/brn-popover-owed-focus.spec.ts`) has no row for it.
- **Scenario:**
  - In an environment without frames, a `pointerdown` closes the popover.
  - `frame-ended` arrives synchronously, inside the same `owe()` call. `move-focus` runs before the browser's `mousedown` has moved the focus.
  - That is the situation this change exists to avoid, but the model believes a frame has passed.
- **Practical reach is small:** real browsers have frames. It is a blocker because the skill lists untrue events as blockers, not because of user impact.
- **Explicit form:** either map the outcome in the model, or use a neutral event name.
  - Map it: `frame-ended` plus `frame-refused`, each with table rows. `model/brn-popover-size.ts:101` does this, and select's indicator has `frame-unavailable`.
  - Neutral name: `wait-ended`, as collapsible does.
  - Moving the focus at once on a refusal is a reasonable decision. It should be the model's.

**2. should fix: a press-close loses the focus where Escape returns it, if the element focused before opening is removed by the close (checklist 1). The delta fixes only the trigger half; the gap itself is in the older part too.**

- **Where:** `brn-popover-focus-mover.ts:182-188`, compared with `:218`, `:223` and `:247-250`.
- **Problem:** The delta re-reads the trigger at the frame (`now()`), but `before` and `beforeOpen` are still resolved once, at close time. On the normal path, `_returnTarget()` is resolved after the render. If the remembered element is disconnected by then, it falls back to `_host.returnTarget()`, which walks the overlay origin to the nearest connected opener of a parent. The owed path has no such fallback.
- **Hidden state:** "the return target as it was at the close", frozen in a closure.
- **Scenario:**
  - An outer popover stays open. An inner popover (`outsidePress="sloppy"`) is opened from a button inside the outer popup, and that button sits in an `@if` that turns false when the inner one closes.
  - The user presses plain text inside the outer popup, so only the inner popover closes.
  - At the frame, `now()` is null, and `trigger` and `before` are the same disconnected button. Nothing is focused and the focus stays on `body`.
  - With Escape, `_returnTarget()` returns the outer trigger.
- **Basis:** I traced this in the code and did not run it. The new swap test does not cover it, because its replacement trigger has the same id.
- **Explicit form:** resolve the return target at the frame as well, as the last candidate, for both `trigger` and `before-open`. The inner popover's origin is kept after `leave-tree`, so it can still be read then. Add a nested test with a removed opener, and one for `before-open`.

**3. should fix: opening withdraws the owed focus as a side effect of `enter-tree` (checklist 1 and 6). Older part.**

- **Where:** `brn-popover-runner.ts:176-179`; also `brn-popover-focus-mover.ts:99`, where every `focus` command does the same.
- **Hidden transition:** "opening again cancels the focus the last close still owes". The runner decides it. The model's command list and the transition table show only `enter-tree`, so the table cannot tell whether a reopen cancels the return.
- **Scenario:** Someone reorders or drops `enter-tree` on one reopen path, or removes this line as unrelated to the tree. All table rows stay green, and an owed custom `finalFocus` (`always`) pulls the focus out of the reopened popup. Only the DOM test with the hover reopen guards it.
- **Explicit form:** `openingCommands` (`model/brn-popover-steps.ts`) emits the existing `cancel-focus-frame`, or a new `withdraw-owed-focus`, before `enter-tree`. The runner's `enter-tree` then only enters the tree.

**4. note: the owed-focus state now holds a function instead of data (checklist 1). In the delta.**

- **Where:** `brn-popover-owed-focus.ts:16` and `:75`, `brn-popover-focus-mover.ts:183-187`.
- **Problem:** `elements: () => ...` is stored in the root program's state. It closes over the mover and its host and reads the live trigger registry one frame later, possibly after that popover was destroyed. Reading the state no longer tells you which element is owed the focus, or in which order.
- **It works today:** `BrnPopoverRelations` keeps the handle after `unlink`.
- **Explicit form:** store data (`target`, `trigger` id, the elements seen at close) and resolve it when `move-focus` runs. This would also be the natural place to fix finding 2.

**5. note: the type narrowing is lost in the render callback. In the delta.**

- **Where:** `brn-popover-focus-mover.ts:127`.
- **Problem:** The old `const when` kept its narrowing inside the `write` closure; `command.when` does not. I confirmed this with a small `tsc` sample. The switch now has the type of all four `when` values and lists two, with no compile error.
- **Behaviour is correct today**, because both other values return earlier. If one of those early returns is removed, the focus move is silently skipped.
- **Explicit form:** keep a `const when = command.when` after the two early returns.

**6. note, partly a guess: an overlay opened between the press and the frame remembers `body` (checklist 6). Older part.**

- **Where:** `brn-popover-focus-mover.ts:66-71`, together with the one-frame wait.
- **Hidden state:** "the focus is on `body` only because another close still owes it".
- **Scenario:**
  - Popover A closes on `pointerdown`. A page handler on the same `mousedown`, or a very fast `click`, opens popover B from code before the frame.
  - B's `remember-focus` sees `body`, and A's `lost` rule then rightly leaves the focus in B.
  - When B closes it has no element to return to. It falls back to its first trigger, or to nothing.
- **What is a guess:** how often this happens. A normal human click usually comes more than a frame later.
- **Explicit form:** let `remember-focus` ask the owed-focus program for the target still owed, or record the limit as a known difference.

**7. note, a guess: "next frame" stands in for "the press has moved the focus" after a touch `lift`. Older part.**

- **Where:** `model/brn-overlay-press-policy.ts:20-32`.
- **Problem:** For `press` and `tap` the browser's focus change belongs to the same input. For `lift`, the emulated `mousedown` comes after `touchend`, and I know of no guarantee that it arrives before the next animation frame. If the frame wins, the trigger gets the focus and the later `mousedown` on plain text drops it again.
- **Evidence:** the test "touch that moves a little" covers this in Chromium. I have no evidence of a failure. Safari would be the place to check.

## Checklist

1. **Stored state outside the model:** found. Return target frozen in a closure (finding 2), withdraw hidden in `enter-tree` (3), function stored in state (4). No mutable fields, module containers or raw timers added.
2. **Re-derived modes:** none found. `moment` is an explicit event field, mapped once at `model/brn-overlay-press-policy.ts:20`.
3. **Untrue events:** found. `frame-ended` without a frame, `brn-popover-owed-focus.ts:29-31` (finding 1).
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** found. The refused wait has no event or table row (finding 1). Otherwise the owed-focus table covers its 4 states by 3 events, `outside-press/focus-to-come` has transition-table entries, and there is no `default:` and no optional state field.
6. **Coordination outside a model:** found. Reopening cancels the owed return in the runner (finding 3), and an overlay opened during the wait does not know about the owed focus (6). The list of owed returns across popovers is in a model.
7. **Ratchet:** none found in the diff. No file under `tools/ratchet/` changed, and there is no new `eslint-disable`, allowlist entry, skipped test or weakened rule. The ratchet report itself was not run.

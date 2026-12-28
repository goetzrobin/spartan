explicit-state: changes needed

There is no blocker, and nothing in the queue, the tear-down or the entering-focus model must change. The verdict is only because the skill allows `pass` when every item is "none found". Item 3 has one small finding, in drawer-next, that this diff makes reachable. By reading only; I ran nothing.

## Findings

**1. should fix: the drawer reports a wrong close reason when the popover has moved on before the queued announcement runs**

- **Where:** `libs/brain/drawer-next/src/lib/brn-drawer.ts:245`, caused by `libs/brain/popover-next/src/lib/brn-popover.ts:254-267`. Checklist item 3 (untrue event).
- **Hidden state:** "the popover state now", read as if it were the state at the close.
- **What happens:** the `announce-closed` branch ignores `announcement.reason` and sends `{ type: 'closed', reason: this._popover.api.reason() ?? 'none' }`. `api.reason()` is null while the popover is open (`model/brn-popover-reason.ts:12-15`). Before this diff the announcement ran inside the `send` that closed, so the live reason was right. Now it can run after a later `send` has already stored its state.
- **Scenario:** an uncontrolled drawer has snap points. Its `openChange(true)` handler calls `api.close()` and then `api.open()`.
  - Both decisions are stored at once and the work waits. When `announce-closed` runs, the state is `open`, so the drawer sends `closed` with reason `none`.
  - `resetOnClose` (`model/brn-drawer-step-helpers.ts:194-206`) puts that reason into the snap-point change the app gets: `none` instead of `imperative-action`.
- **Origin:** the live read is older. The wrong result comes from this diff.
- **Fix:** use `announcement.reason`, as select-next and date-picker-next do. Add a drawer test for close and reopen in one handler.
- **Others:** I looked at the `announced` handlers of select, combobox, date-picker, menu, dialog, drawer and tooltip. The only other live read is the tooltip's `_cursorOpened` (`brn-tooltip.ts:273-276`), and I found no visible harm there.

**2. note: `openChangeDetails` and `openChange` now interleave differently for sends from inside the queue**

- **Where:** `brn-popover.ts:251-267`.
- **Scenario:** an uncontrolled `openChange(true)` handler calls `close()` and then `open()`.
  - Before: details(false), change(false), details(true), change(true).
  - Now: details(false), details(true), change(false), change(true).
  - An `openChangeDetails` handler that reads a signal set by `(openChange)` sees the old value. `isOpen()` is already true when `openChange(false)` arrives.
- **Origin:** this diff. It follows from "decide at once, work later", so I would not change it. No test pins it and the public docs should say it.

**3. note: `reports.settle()` cannot see a report whose `owe` command still waits**

- **Where:** `brn-popover.ts:250`, with `brn-popover-report.ts:51-57`.
- **What happens:** `send` delivers owed reports before it asks for a new change. If `complete-after-render` is still queued, `settle()` returns false. `openChangeComplete(false)` then comes after the next `openChangeDetails`, and probably after `openChange(true)`.
- **Scenario (a guess, contrived):** a controlled popover closes at once after a released press. Its handler runs change detection synchronously and then calls `api.open()`, all inside the queue.
- **Origin:** this diff. Recording it as a known limit is enough.

**4. note: a bubble's fate after a throwing command depends on where `send` was called**

- **Where:** `brn-popover-work.ts:55-61`.
- **What happens:** called directly, a throwing command also loses the bubble, as before. Called from inside the queue, the bubble is an event of its own and still reaches the parent.
- **Scenario:** a submenu's `finalFocus` function throws on `item-press`. The parent menu stays open for a direct send and closes for a queued one.
- **Origin:** the queued half comes from this diff. Choose one rule, or say in a test that the difference is wanted.

**5. note: the bubble order is not really tested**

- **Where:** `brn-popover-work.spec.ts:56-62`.
- **What happens:** both bubbles are the same constant and both are logged as `bubbled`. The test proves they run after the own work, but not that the inner one runs before the outer one. Swapping them would still pass.
- **Origin:** this diff. Use two different events and log them.

**6. note: a focus that waits for a render that never comes is not reported back**

- **Where:** `brn-popover-after-render.ts:10-16`, `brn-popover-entering-focus.ts:21-23`.
- **What happens:** on a destroyed view `write` silently does nothing, so `waiting` keeps its entry. AGENTS.md asks the runner to report such a result as an event.
- **Effect:** I found none. The `destroyed` step of an open popover contains `cancel-focus-frame`, which empties the list (`model/brn-popover-moves.ts:78-86`).
- **Origin:** this diff. Optional.

## What I checked in the unseen part and found sound

- **Tear-down from inside the queue:** the rest of the running list, the queued events, the `destroyed` step and then `tear-down` run in that order. A late `enter-tree`, `lock-scroll` or `show-backdrop` is undone.
- **Late `mount-view`:** it finds no portal, because the portal has unregistered itself.
- **Timers after destroy:** `BrnTimeExecutor` refuses them.
- **Unguarded `afterNextRender` calls that remain:**
  - The sizer cannot reach its call after destroy, because the removed viewport leaves it `unsized`.
  - Combobox and autocomplete move to `destroyed` first.
  - Select, menu and navigation menu check `destroyed` themselves.
- **Entering focus:** each request is a new object, so comparing by identity is safe. Close and reopen in one tick drops only the old request. `cancel-focus-frame` comes only from a close or a tear-down, so `popup-closed` is true.
- **`brnSendCreated`:** same order as the old `ngOnInit`.

## Checklist

1. **Stored state outside the model:** none new. The mutable fields in `brn-popover-page-block.ts:19-22` are older. Finding 3 is an ordering limit, not a new store.
2. **Re-derived modes:** none found. `brn-popover-work.ts:58` branches on the explicit outcome of the program.
3. **Untrue events:** finding 1.
4. **Intercepted outputs:** none found. `emit-open-change` is delayed, not muted or cancelled.
5. **Undecided pairs:** none found. The entering-focus table covers every pair, there is no `default:` and no optional state field, and both new models declare their outside events as `never`.
6. **Coordination outside a model:** none new. The parent is reached only through the existing `bubble` command.
7. **Ratchet:** none found. The diff touches no baseline, allowlist or lint rule, and no existing test is weakened. I did not run the ratchet.

explicit-state: changes needed

No blocker. The queue does what it is meant to do for the reported bug, and I found no caller of `send` that breaks on a normal DOM-event path. Two things should change before merge (1 and 2). The rest are notes or older problems. This comes from reading only; nothing was run. Paths are under `libs/brain/popover-next/src/lib/` unless they start with `libs/`.

## Findings

**1. should fix, from this diff: close and then destroy in one handler now throws and loses the close reports**

- Where: `brn-popover-work.ts:54`, `brn-popover.ts:241-268`, `brn-popover-focus-mover.ts:209` (checklist item 1).
- Hidden state: "the popover was destroyed while its decided work still waited".
- Scenario: an app's `openChange(true)` handler, or the content's `ngOnInit`, calls `popover.api.close()` and then destroys the host synchronously (`componentRef.destroy()`).
- Before: `close()` ran its commands at once. The focus was scheduled and `openChange(false)` was delivered, then the destruction followed.
- Now:
  - The close waits, and the view is destroyed first.
  - The close list then runs on a dead view. Its `focus` command reaches `afterNextRender` with a destroyed node injector, and Angular 21.2 throws NG0911 from `DestroyRef.onDestroy`.
  - That error stops the rest of the list, so `announce-closed` and `openChange(false)` are skipped. The error comes out of the original `open()` or trigger press.
  - Without a focus command, `openChange(false)` still only gives the NG0953 console warning, because the output is already destroyed.
  - The tear-down still runs, so nothing leaks.
- Explicit form: give the work model a state (`living` / `view-destroyed`) in place of `null`, so that render-bound jobs of a destroyed view are dropped by decision. The minimum is the guard that `brn-popover-animations.ts:52` already has, put into `_afterRender` and the other `afterNextRender` calls that commands reach. State that a `false` which is still waiting at destruction is not delivered.
- Add a test for destruction in the middle of a list. There is none now.

**2. should fix, from this diff: the loop test proves less than its title**

- Where: `brn-popover-open-close-loop.spec.ts:31-43`.
- The title is "gets an error that says so". The assertion is `toBeInstanceOf(Error)`, plus fewer than 20,000 calls.
- A stack-overflow `RangeError`, or any unrelated error, satisfies both. Guess: the old recursive code might pass it too.
- Fix: assert `name: 'BrnProgramLoopError'`, as `libs/brain/core/src/helpers/brn-program.spec.ts:416` does, and destroy the fixture.

**3. note, from this diff: the order of parent and child reports changes for a bubbled Tab**

- Where: `brn-popover-work.ts:31`, `brn-popover-nesting.ts:49-59`, `model/brn-popover-nested.ts:45`. Submenus use this path (`libs/brain/menu-next/src/lib/brn-menu.ts:206`, `popupTab: true`).
- Scenario:
  - Tab in an open submenu runs the child's `bubble` job.
  - The parent closes and its `release-children` sends to the child. The child decides at once, but its queue is busy with that same bubble job.
  - So the parent finishes all its commands and emits `openChange(false)` first. Only then does the child leave the tree and emit its own `openChange(false)`.
- Before, the child emitted first. It still does when the parent closes by any other way, so the order now depends on who started the close.
- During the parent's handler the child is still registered in the overlay tree. If that handler destroys the tree synchronously, the child's `openChange(false)` is lost, as in finding 1.
- Focus is not affected: the child's release carries no focus command.
- `openChangeDetails` keeps its order (parent, then child).
- Explicit form: either pin this order in a test as decided, or let the parent wait for the child.
- A controlled child with a bubbled item press takes the same route.

**4. note, from this diff: the queue's own promises are not tested at popover level**

- Where: `model/brn-popover-work.spec.ts:4`.
- The title is "is done in the order in which it was decided". The test only checks that the pure function returns the array it was given.
- Nothing at popover level covers:
  - a command that throws while a nested `send` waits;
  - tear-down behind waiting work;
  - the order of `openChange` across two sends with a bubble.
- The close-on-mount and close-on-init specs do cover the main bug.

**5. note, from this diff: the entering-focus table misses the case the model exists for**

- Where: `model/brn-popover-entering-focus.spec.ts:20-28`.
- Missing row: asked `a`, closed, reopened and asked `b`, then `a`'s render arrives. In table terms: waiting `['b']`, event `popup-rendered a`, expected no command and still `['b']`.
- The code handles it correctly (`model/brn-popover-entering-focus.ts:36`).

**6. note, from this diff: an exhaustive switch became a fall-through**

- Where: `brn-popover-focus-mover.ts:213`, and `:66-67` (checklist item 2).
- `_focusWhen` takes every `when`, including `next-frame-if-dropped` and `next-frame-if-lost`, and treats anything that is not `always` as `lost`. The old code switched over the two values that can arrive.
- The `if (type === 'move-focus') … else …` in the runner has the same weakness if a third command is added.
- `move` filters the other values today, so nothing misbehaves.
- Explicit form: narrow the parameter to `'always' | 'lost'` and switch.

**7. note, there before: a handler of `openChangeDetails` that changes the popover is overwritten**

- Where: `brn-popover.ts:248-257`.
- `before` and `step` are computed first, then `openChangeDetails` is emitted, then the state is stored unconditionally.
- Scenario: the `openChangeDetails` handler for an opening destroys the popover.
  - The nested send stores `destroyed` and the tear-down runs at once, because the queue is idle.
  - The outer send then sets the state back to `open` and queues the opening commands. `enter-tree` and an immediate scroll lock can then run with no later tear-down.
- The queue does not cover this window, because the emission happens inside the decision.
- For the same reason, an app that loops through `openChangeDetails` still recurses and does not reach the round limit.
- Explicit form: step again when the state is no longer `before` after the answer, or refuse the step when it is `destroyed`.

**8. note, there before: a second popover opened from the first one's content is below it in the tree**

- Where: pinned as a known limit in `brn-popover-close-on-init.spec.ts:121`.
- Queues are per popover, so the second one runs `enter-tree` while the first is still in `mount-view`. Escape then closes the first and leaves the second open.
- The test is honest about it, but it fixes wrong behaviour in place. The owner should see it as an open bug.

**9. note, from this diff: after the loop limit, state and page can disagree until the next change or destruction**

- Where: `brn-popover.ts:257` together with `:268`.
- `send` has already stored states whose work was dropped, so `isOpen()` can be true for a popover that has left the tree.
- The error message says so, and a later destruction still tears down. This is acceptable for a programming error.

## What was asked about specifically

- **Callers after `send` returns:** menu, submenu, menubar, context menu, combobox and drawer swipe use the returned decision or the state, which are still immediate. From a DOM event the queue is idle, so the commands have also run by then.
  - Guess: if an app activates a menu trigger from inside a handler of the same popover, right after `api.close()` there, the menu's `opening` event can arrive before the queued `announce-closed` and lose its first-item highlight. I found no library path that does this.
- **Escape and close watcher:** both read only the decision. Correct.
- **Errors:** a command that throws still stops its own list, as before. Nested sends now still run, and the error reaches the outer caller. Errors from an `openChange` handler go to Angular's `ErrorHandler` and do not stop the queue.
- **Destruction in the middle of a list:** better than before. The tear-down now runs last, so a later `enter-tree` or backdrop of the interrupted list is undone. The exception is finding 1.
- **Work that waits while the state moves on:** order is kept, so each opening command is followed by its undo. Announcements, `openChange` and the animation watches now come in the order of the decisions, where the nested ones used to come first.

## Checklist

1. Stored state outside the model: finding 1. The queue itself is `brnProgram`'s, which is allowed. No new mutable fields, containers or timers.
2. Re-derived modes: finding 6 (`brn-popover-focus-mover.ts:213`), minor.
3. Untrue events: none found. `popup-closed` is sent only for `cancel-focus-frame`, which only a real close or a teardown issues (`model/brn-popover-steps.ts:262`, `model/brn-popover-moves.ts:81`).
4. Intercepted outputs: none found. The engine still emits its own `openChange`.
5. Undecided pairs: every state and event pair of the new models has an outcome. One telling row is missing (finding 5). No `default:` and no optional state field.
6. Coordination outside a model: none new. Findings 3 and 8 are about order between popovers.
7. Ratchet: none found. No baseline, allowlist, rule or `eslint-disable` is touched in the diff. I did not run the ratchet.

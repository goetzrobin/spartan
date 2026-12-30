explicit-state: pass

Nothing in the two commits (7b16f975f, efab92dd1) must change. There are three notes, all optional. This is from reading the code only: I ran no tests, no type check and no ratchet, as asked. Paths are relative to `libs/brain/popover-next/src/lib/` [local path of the working tree shortened].

## Findings, most severe first

**1. note: `brn-popover-focus-mover.ts:95`. The `focus` command still withdraws the owed focus on its own.**

- **Origin:** the implicit withdrawal is from the older part of the branch. Commit efab92dd1 rewrote the line (`dropReturn()` became `this._owed.withdraw(this)`) but kept the behaviour.
- **Hidden transition:** "any focus command also withdraws the focus a close owes". The commit's aim was to give this a command of its own, but the runner still does it here without one.
- **No failure today:** as far as I can trace, the call is redundant.
  - Every close pushes `cancel-focus-frame` first (`model/brn-popover-steps.ts:262`).
  - Every opening pushes `withdraw-owed-focus` (`steps.ts:233`).
  - `focus-owed` replaces the owner's earlier entry.
  - I found no `focus` command sent from `closing` or `closed` without one of these before it.
- **Risk later:** a new step that sends `focus` while a return is owed would withdraw it silently. The explorer would not report it, because its `focus` case copies the same side effect (`model/brn-popover-explorer.spec.ts`, `case 'focus'`).
- **Explicit form:** delete line 95 and let the model's commands do it. In the explorer, a `focus` command that does not wait should then leave `returnOwed` unchanged.

**2. note: `brn-popover-focus-mover.ts:181` and `:184`. The captured `before` looks like dead code.**

- **Origin:** commit 7b16f975f, which added the lookup at the frame and kept the old captured value as a last fallback.
- **Reasoning:** `before` only counts if it is connected at the frame.
  - If it was the remembered element, `this._returnTarget()` at the frame returns that same element.
  - If it came from the origin chain, `_returnTarget()` returns the first connected opener in that chain, or the remembered element if that is connected again.
  - Either way the entry in front of `before` is already non-null and connected.
  - The remembered element cannot change in between: it is only written on opening or by a press while open, and opening withdraws the owed focus.
- **Effect:** no wrong behaviour. It only suggests a case that does not exist, and the `before-open` branch has no such fallback.
- **Explicit form:** drop `before`. The captured `trigger` is different and should stay: a trigger can leave the registry while its element stays in the page.

**3. note, partly a guess: `brn-popover-focus-mover.ts:184` with `:246-249`. A return to `trigger` can end on `<body>`.**

- **Origin:** older. `_focusNow` (`:217`) has the same fallback for closes without a press. The two commits do not make it worse.
- **Scenario:**
  - A nested popover is opened from its trigger while the focus is on `<body>`, for example in a browser that does not focus a button on click.
  - A press outside closes it, and the close removes that trigger.
  - `_returnTarget()` returns `<body>`, which is connected, so the outer popover's trigger is never tried and the focus stays lost.
- **Not verified:** I did not reproduce this. The `before-open` path treats `<body>` as "nothing" (`_focusedBeforeOpen`, `:245`); the `trigger` path does not.

## Checklist

1. **Stored state outside the model:** none found in the two commits. The owed focus lives in `brnProgram` (`brn-popover-owed-focus.ts:34-45`). The closures in `_owe` capture constants and are never written later.
2. **Re-derived modes:** none found. `withdraw` (`focus-mover.ts:85-88`) branches only on the command type.
3. **Untrue events:** none found. 7b16f975f removes one: a refused frame was reported as `frame-ended` and is now `frame-refused` (`model/brn-popover-owed-focus.ts:31-43`).
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** none found.
   - `frame-refused` has a row for all four state shapes, and both outcomes are tested.
   - The switches are exhaustive and have no `default:`.
   - In the transition table `enter-tree` and `withdraw-owed-focus` both appear on 62 lines. `openingCommands` is the only place that sends either.
6. **Coordination outside a model:** none found. The withdrawal on reopening moved from the runner's `enter-tree` case into the model, at the same point in the order.
7. **Ratchet:** none found in the diff. No baseline, allowlist, lint-disable or weakened test. The explorer gained a check: "opens while it still owes the focus of its last close".

## Also checked

- **Test for 7b16f975f:** the commit adds no DOM test of its own. The commit just before it, a0b767540, adds one: `brn-popover-press-focus.spec.ts:295-315`. By reading, its `opener-button` by press case needs the lookup at the frame.
- **Model import:** `import type { BrnTimeOutcomes } from '@spartan-ng/brain/core'` is type-only, so the pure-model rule allows it.
- **Popover destroyed before the frame:** the lookups only read the trigger registry, the remembered element and the frozen origin chain. I found nothing there that would throw.

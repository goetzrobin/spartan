# Handoff: engine round (helper30)

Continues `.agents/handoff/helper23-engine-round.md`: its decisions, gotchas and queue details still
apply. This file holds what changed since.

## Shas

- Branch `claude/helper30-engine`, started from `origin/claude/helper23-engine-round` (e6d3e8f7).
- Last fully gated sha: d29c6bbfe (engine round 4, PR 166). See "Gate" for the head.
- 8b62c255 merges main 59698a8d.
- 2052062d `fix(popover)`: unit 1, the cancelled focus re-check. The code is in 0ccedbdf (`chore: wip`).
- 40fef654 `feat(popover)`: unit 2, the `suspended` input. 79670d24 adds one assertion to its test.
- The commit after that, `feat(popover)`: unit 3, the event `open-input-initial`.

## Unit 2: `suspended`

- State kind `suspended` (`lastTrigger`, `kept`, `closes`). `closing` has `end: 'closed' | 'suspended'`.
- Model in `model/brn-popover-suspended.ts`; the inputs that a render changes are ordered in
  `brn-popover-input-events.ts`. Entering is sent after the render (it emits `openChange`), leaving at
  once (it is silent).
- Reason `disabled`, not cancelable, does not wait for a controlled parent, focus returns as for any
  close.
- Leaving never reopens, also when `open` stayed true. Base UI's disabled tooltip root does show again
  there (`open = !disabled && openState`); ours follows the lead's brief.
- Autocomplete adopts it with the host directive mapping `suspended: inline`.

## Unit 3: `open-input-initial`

- `BrnPopover.ngOnInit` sends it, deferred, with `open` and `entry: 'still' | 'with-parent'`. The entry is
  the behaviour's `initialEntry()`: a menu created open inside a parent that is entering enters with it.
- menu-458 (4 red cases on `claude/helper15-menu`) needs this commit.

## Queue

4. Root half of `closeOnPointerReversal`, together with helper29-menu.
5. Remove the unread `pending.at` from `BrnDrawerKeyboardBase`.
6. The rest of the queue in helper23's file, from its item 4.

## Gotchas

- The repository's Playwright wants a newer Chromium than some containers have. Point
  `PLAYWRIGHT_BROWSERS_PATH` at a folder outside the repository that links the expected build name to the
  installed one. CI is the proof for the pinned version.
- The transition table spec takes six minutes in vitest. Its assertions are pure: bundle it with esbuild
  (alias `@spartan-ng/brain/core` to `core/pure`), define `describe`, `it` and `expect` as globals, and it
  runs in under a second. Use that to iterate and the real run to gate.
- A merge commit made by `git merge` stops at the commit-message hook. Finish it with
  `git commit --no-edit`.

# Handoff: engine round (helper30)

Continues `.agents/handoff/helper23-engine-round.md`: its decisions, gotchas and queue details still
apply. This file holds what changed since.

## Shas

- Branch `claude/helper30-engine`, started from `origin/claude/helper23-engine-round` (e6d3e8f7).
- Last fully gated sha: d29c6bbfe (engine round 4, PR 166). See "Gate" for the head.
- 8b62c255 merges main 59698a8d.
- 2052062d `fix(popover)`: unit 1, the cancelled focus re-check. The code is in 0ccedbdf (`chore: wip`).
- 40fef654 `feat(popover)`: unit 2, the `suspended` input. 79670d24 adds one assertion to its test.
- a9f24443 `feat(popover)`: unit 3, the event `open-input-initial`.
- 718d4a2a `refactor(drawer)`: unit 5, the unread `pending.at`.
- 54304b38 `fix(popover)`: unit 2 again, after the review: the suspension is sent at once and only its
  report waits for the render.
- f506d8cd `fix(popover)`: unit 3b, close and unmount in one batch.
- 5a6f5cbf merges main 6d31fa79. The full gate and the second review run on it.

## Unit 2: `suspended`

- State kind `suspended` (`lastTrigger`, `kept`, `closes`). `closing` has `end: 'closed' | 'suspended'`.
- Model in `model/brn-popover-suspended.ts`. `BrnPopover` sends the event when it observes the input. The
  close asks nobody; the command `report-after-render` tells the parent (`brn-popover-report.ts`), because
  an output during the parent's render breaks its change detection.
- The event carries the open input: a parent that closed the popover in the same render hears nothing.
- Reason `disabled`, cannot be cancelled, does not wait for a controlled parent, focus returns as for any
  close.
- Leaving never reopens, also when `open` stayed true. Base UI's disabled tooltip root does show again
  there (`open = !disabled && openState`); ours follows the lead's brief.
- Autocomplete adopts it with the host directive mapping `suspended: inline`.

## Unit 3: `open-input-initial`

- `BrnPopover.ngOnInit` sends it, deferred, with `open` and `entry: 'still' | 'with-parent'`. The entry is
  the behaviour's `initialEntry()`: a menu created open inside a parent that is entering enters with it.
- menu-458 (4 red cases on `claude/helper15-menu`) needs this commit.

## Unit 3b: close and unmount in one batch (ac-12, cbx-285, sel-179)

- `closeRequested.exit` is a `BrnRequestedExit`: `unmount`, `hold` or `at-once`. `program-unmount` with a
  request pending records `at-once`; the parent's `open=false` then closes and unmounts in one step.
- The next close request drops it. A late hold does not take it back.

## Queue

1. Unit 4, the root half of `closeOnPointerReversal`. Wait for the core commit of helper29
   (`brnPointerReversed`, `BrnPointerReversal`, `BrnTravelSide` in core/pure); no second copy.
2. From helper29, a design note to the lead first for each:
   a. outside press policy `intentional | sloppy` per overlay (menu-816, 818, 822, 823, 837 to 842);
   b. a required `press` on `item-press` (menu-865, 866; also sel-521, sel-581);
   c. focus recovery to a tabbable element (menu-875, 876; also sel-582, sel-583);
   d. the initial focus of a hover open;
   e. a popup's `initialFocus` as part of `parts.registerContent`.
3. The rest of the queue in helper23's file, from its item 4.

## Gotchas

- The repository's Playwright wants a newer Chromium than some containers have. Point
  `PLAYWRIGHT_BROWSERS_PATH` at a folder outside the repository that links the expected build name to the
  installed one. CI is the proof for the pinned version.
- The transition table spec takes six minutes in vitest. Its assertions are pure: bundle it with esbuild
  (alias `@spartan-ng/brain/core` to `core/pure`), define `describe`, `it` and `expect` as globals, and it
  runs in under a second. Use that to iterate and the real run to gate.
- A merge commit made by `git merge` stops at the commit-message hook. Finish it with
  `git commit --no-edit`.

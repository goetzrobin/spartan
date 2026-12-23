# Handoff: claude/helper30-popover-queue

Stacked on `claude/helper30-inside-press` (which is stacked on `claude/helper30-press-focus`), with
`claude/helper30-round-limit` merged in. All of these go to main first.

## What it is

The queue of work in `BrnPopover.send`. Design and measurements: `helper30-engine.md`, "Design: the order of commands in
`BrnPopover.send`". `send` still decides, stores and answers at once. Its work (commands, `openChange`, the animation watch,
the bubbles) is one list of plain data in `brn-popover-work.ts`; a list that arrives while another one of the same popover
runs waits. The queue is a `brnProgram`, so the round and event limits stop an app that opens on close and closes on open.

No event, no state and no table cell is added to the popover's model.

Second part: a focus INTO the popup that waits for the render is dropped by `cancel-focus-frame`, so a popover that opens
and closes in one tick does not take the focus. Only `popup`, `popup-initial`, `popup-first` and `popup-last`: helper35's
Tab unit sends its move beside the trigger before `cancel-focus-frame`, and that one must survive.

## Tests

- `brn-popover-close-on-init.spec.ts`: helper35's findings. One is a known limit as on main: Escape closes the first of
  two unrelated popovers when the content of the first opened the second in ngOnInit.
- `brn-popover-close-on-mount.spec.ts`: Base UI `PopoverRoot.test.tsx:48,94,126`.
- `brn-popover-open-close-loop.spec.ts`, `brn-popover-open-close-focus.spec.ts`: were parked red in the handoff.
- NOT PORTED: `MenuRoot.test.tsx:52,82`, `SelectRoot.test.tsx:43,80`, `ComboboxRoot.test.tsx:165,202`,
  `DialogRoot.detached-triggers.test.tsx:455`. They belong to libraries that are closed to this helper, or to dialog-next.

- `brn-popover-work.spec.ts`, `brn-popover-destroyed-by-handler.spec.ts`: from the review.
- KNOWN GAP, red with and without the queue: `helper30-close-on-mount-animation.spec.ts.txt`, the closing animation of
  Base UI `PopoverRoot.test.tsx:48` (`root-1`). When the content closes its popover in ngOnInit, `data-ending-style` never
  shows and the popup is removed without its animation. The trace `root-1` has only a model test.

## Merge notes

- `brn-popover-focus-mover.ts` has 279 lines and `brn-popover.ts` 295; the limit is 300.

## Review

`helper30-engine-reviews/popover-queue-review-1-dabfe33eb.md`: "changes needed", no blocker.

- Fixed: 1 (closed and removed in one handler; a `false` that still waits then is not delivered), 2 (loop test), 3 (a bubble
  runs when the own work is done, as on main), 4 and 5 (tests), 6 (switches).
- Open, on main too: 7, an `openChangeDetails` handler that removes the popover while it opens: the outer `send` stores
  `open` over `destroyed`, and the opening commands run with no tear-down after them. 8, the known limit about Escape.
- 9, after a loop error state and page can disagree until the next change: accepted.
- The fixes have had no review yet.

## Checks

Green on the head: 299 focused tests, ratchet, eslint of the changed files, types of the spec files. Mutation: without the
check for a destroyed view the removal test fails with NG0911. NOT RUN: the full gate.

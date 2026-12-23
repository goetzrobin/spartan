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
- `brn-popover-close-on-mount.spec.ts`: Base UI `PopoverRoot.test.tsx:48,94,126`. The first one, the closing
  animation, was red for a while because of the test itself: its styles never applied. It has a control now.
- `brn-popover-open-close-loop.spec.ts`, `brn-popover-open-close-focus.spec.ts`: were parked red in the handoff.
- NOT PORTED: `MenuRoot.test.tsx:52,82`, `SelectRoot.test.tsx:43,80`, `ComboboxRoot.test.tsx:165,202`,
  `DialogRoot.detached-triggers.test.tsx:455`. They belong to libraries that are closed to this helper, or to dialog-next.

- `brn-popover-work.spec.ts`, `brn-popover-destroyed-by-handler.spec.ts`: from the review.

## Merge notes

- `brn-popover-focus-mover.ts` has 279 lines and `brn-popover.ts` 295; the limit is 300.

## Visible changes, for the pull request body

- Content that closes its popover in ngOnInit leaves no backdrop, scroll lock or place in the overlay tree behind.
- An app that opens on close and closes on open gets a `BrnProgramLoopError` after about a quarter of a second instead of
  a stack overflow.
- A popover that opens and closes in one tick does not take the focus.
- A handler that calls `close()` and `open()`: both `openChangeDetails` come first, then both `openChange`, and `isOpen()`
  is true again when `openChange(false)` arrives. Before, each pair came together. It follows from "decide at once, work
  later".
- A handler that closes the popover and removes it does not get that `openChange(false)` any more.

## Reviews

1. `helper30-engine-reviews/popover-queue-review-1-dabfe33eb.md`: "changes needed", no blocker. Fixed: 1 (closed and removed
   in one handler), 2 (loop test), 3 (a bubble runs when the own work is done, as on main), 4 and 5 (tests), 6 (switches).
   Open, on main too: 7, an `openChangeDetails` handler that removes the popover while it opens: the outer `send` stores
   `open` over `destroyed`, and the opening commands run with no tear-down after them. 8, the known limit about Escape.
   Accepted: 9, after a loop error state and page can disagree until the next change.
2. `helper30-engine-reviews/popover-queue-review-2-23744c0fc.md`: "changes needed" for one finding in drawer-next, nothing in
   the queue. Fixed: 1 (the drawer took the reason from the popover as it is now, not from the close it was told of), 5
   (order of bubbles). Pinned as a known difference: 4 (a throwing command and the bubble). Recorded only: 2 (see the
   visible changes), 3 (a report that is still queued can come after the next `openChangeDetails`; contrived), 6.
3. The fixes after review 2 (one line in drawer-next and tests) have had no review.

## Checks

Green: the focused tests of popover-next (299 on 23744c0fc, then the changed specs), 33 tests with the drawer; types of the
spec files; eslint. Shown red first: removal without the check for a destroyed view (NG0911), the drawer's reason (`none`).
NOT RUN: the full gate.

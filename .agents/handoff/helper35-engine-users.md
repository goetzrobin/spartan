# Handoff: libraries that use the popover engine (helper35)

Branch `claude/helper35-engine-users`, from main 6d31fa79. Scope: dialog, alert dialog, tooltip, hover
card, and the popover tests that need no engine change. Popover source is off limits here.

## Shas

- Last fully gated sha: `c162dcbae`. The long checks ran on `527077c60`, which has the same `.ts` files.
- The review texts, unedited: `.agents/handoff/helper35-reviews/`.

## Sort of the open traces (at main f6574b27, 119 open)

| Kind                                      | Alert | Dialog | Tooltip | Hover card | Popover |
| ----------------------------------------- | ----- | ------ | ------- | ---------- | ------- |
| Plain port                                | 0     | 0      | 0       | 3          | 43      |
| Needs an engine change                    | 1     | 6      | 8       | 9          | 22      |
| New difference, owner decides             | 0     | 0      | 0       | 0          | 3       |
| Candidate to leave the total, owner calls | 0     | 4      | 4       | 5          | 11      |

## Next unit: outside press and touch

By the lead's change of scope this branch owns `overlay-tree/*`, `model/brn-overlay-press.ts`,
`model/brn-overlay-press-ignores.ts` and `model/brn-overlay-touch.ts` in popover-next, with gaps 1 to 7
below. helper30 owns every `model/brn-popover-*.ts`, the runner and the root. Order: the per-pointer
policy without a behaviour change, the scrollbar rule, then the policies of popover, dialog, tooltip and
hover card. Gaps 4, 5 and 7 follow, each with a design note to the lead first.

## Engine gaps

The red tests are in `.agents/handoff/helper35-engine-tests/`. Gaps 8 to 12 belong to helper30.

1. Outside-press policy per component, `touchend` and the mouse event after a tap: `tt-229` `tt-231`
   `tt-233` `tt-234`, `pc-161` `pc-163` `pc-165` `pc-166`, `dismiss-conformance-30` `-32` `-33`.
2. Passive `touchend` listener: `dlg-254`, `tt-224`, `pc-156`, `dismiss-conformance-13`.
3. Touch ownership of two instances, the `touchend` half: `pc-160`, `dismiss-conformance-17`.
4. `compositionend` right before the Escape: `dlg-247`, `tt-217`, `pc-149`, `dismiss-conformance-6`,
   `adlg-15`. The other tests of `adlg-15` are ported without its id in
   `brn-alert-dialog-dismiss-conformance.spec.ts`; add the id once `dlg-247` works.
5. An outside click stopped by another capture listener: `dlg-251`, `dismiss-conformance-10`.
6. Scrollbar presses: `tt-222`, `pc-154`, `dismiss-conformance-11`.
7. Elements added while open, for the popover: `dismiss-conformance-15`.
8. Close type of the close part: `dlg-231`, `focus-conformance-23` `-24`.
9. `initialFocus` input on the popover: `focus-conformance-7` to `-11`.
10. Focus: `dlg-213` `dlg-214`, `popup-11`, `popup-13`, `root-99`, `root-109`.
11. Fixed positioner with a transition: `tt-210`, `pc-142`, `viewport-conformance-7`.
12. `root-89`: a click opened the popup, then the pointer enters another trigger. Base UI moves the popup
    at once, ours waits out the second trigger's delay (`enterAnotherTrigger`, pinned case).
13. `title-8` `title-9` `description-5` `description-6`: the last registered label wins, not the lowest.
14. `root-102`: a modal select opened by keyboard or by a click event closes the hover-opened popover
    around it, and itself. `root-102-branch-backdrop.patch.txt` counts a nested backdrop as part of the
    branch, which fixes that but is only half: with the pointer resting on the trigger the popover then
    stays open for good. `BrnHoverGlue.triggerLeft` (`brn-popover-hover.ts`) drops a leave toward a node of
    the branch without an event, and a backdrop has no listeners that take over. It needs a true event
    and table cells for it (helper30's files). The spec beside the patch has both cases.

## Owner decisions of 21 December

- `root-102` `root-103` `root-104`: ours stays open. 103 and 104 are recorded as difference tests; `root-102`
  waits for gap 14.
- `root-109`: follow Base UI. It needs the engine (gap 10, red test in `popover-focus.spec.ts.txt`).
- 25 traces left the total: skipped upstream, React portal bubbling, the `render` prop, React internals,
  and `root-93` (React-only).

## Open bug

Blocks `title-8`, `title-9`, `description-5` and `description-6`. With two titles in one popup, the one registered last labels it. A title in an `@if` registers after a
static one below it, so the upper title wins. Test: `popover-two-titles.spec.ts.txt`.

## Gotchas

- A spec in brain popover-next cannot import menu-next (import cycle): such tests live in helm.
- `root-94`: re-run on engine round 5 (`origin/claude/helper30-engine`).

## Failing mutation of each ported test

Each name is a small change of the source that turned the test red; the source was restored after it.
`title-8` `title-9` `description-5` `description-6` and `root-94` are still open in the inventory.

- `conformance-32`: press-ignored-touch
- `conformance-33`: press-ignored-touch, press-never-closes
- `conformance-35` `conformance-36`: trigger-node
- `detached-conformance-18`: move-focuses-popup
- `dismiss-conformance-34`: touch-inside
- `focus-conformance-12` `focus-conformance-15`: final-ignores-element
- `focus-conformance-13`: close-type-sticky, final-default-ignored, final-late
- `focus-conformance-16`: final-default-ignored, final-ignores-element
- `focus-conformance-18`: final-false-moves
- `focus-conformance-19`: final-ignores-element, final-late
- `focus-conformance-22`: final-mode-default
- `focus-conformance-4`: no-autofocus
- `focus-conformance-6`: tap-focuses-input
- `pc-155`: no-outside-press
- `pc-171`: container-fixed
- `popup-10`: content-id
- `popup-12`: tabs-too-far
- `pc-143` `positioner-conformance-1`: anchor-never-hidden
- `root-100`: escape-to-bottom, no-family-focus
- `root-101` `root-104`: escape-to-bottom
- `root-105`: no-family-focus
- `root-106`: popup-leave-ignored
- `root-107`: never-unregisters
- `root-108`: no-press-no-focus-out
- `root-103` `root-110`: nested-hover-outside
- `root-88`: leave-ignored, uncancelled-hover
- `root-90`: press-does-not-pin
- `root-91`: escape-to-bottom, no-family-focus, tabs-too-far
- `root-92`: stale-press-path
- `root-93`: complete-twice
- `root-94`: complete-twice, unmount-repeats
- `root-95`: unmount-while-open
- `root-96`: focus-out-after-close
- `root-97`: press-seen-always, press-session-reset
- `root-98`: press-session-reset
- `description-2` `title-4`: ids-generated
- `description-1` `title-5`: ids-custom
- `description-5` `title-8`: ids-custom, titles-drop-all, titles-first
- `description-6` `title-9`: ids-custom, titles-first
- Alert dialog tests without an id: escape-no-prevent, escape-always-prevents, escape-wrong-event,
  escape-ignored, ime-ignored (all in `_onKeyDown` of the overlay tree) and outside-always.

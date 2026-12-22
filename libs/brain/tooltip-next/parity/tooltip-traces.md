# Tooltip traces

Sources, each test listed once:

- Base UI `packages/react/src/tooltip`, commit 37df60d (v1.10.0), with the shared suites its tests call (`packages/react/test`). Ids `tt-<n>`.
- ng-primitives `packages/ng-primitives/tooltip`, commit 9c4c57d. Ids `ngtt-<n>`.
- 1.x tests of the tooltip, commit 2e76e127. Ids `old-tip-<n>`.

The tooltip is a thin layer over the popover engine (`libs/brain/popover-next`), so many traces are already proven there. Each note holds the layer and one status:

- **covered**: a tooltip test proves it. The spec and test title follow; the test carries the id as a tag.
- **shared**: the tooltip runs the same engine code, and the popover trace named after the word already has a test (`libs/brain/popover-next/parity/popover-traces.md`).
- **gap**: we have the behaviour, or should, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.
- **skipped upstream**: Base UI itself never runs the test for this component: a skip that is always true in its own CI, or a shared-suite test it does not register for the component. The note names the file and line of that skip at the pinned commit. Out of the total, and counted in its own column of `PARITY.md` (`tools/parity/README.md`).

Layers: **model** (events into `next()`), **tree** (the overlay tree), **browser** (real DOM). A tooltip test file is always a browser test.

Spec files: `brain` is a spec in `libs/brain/tooltip-next/src/lib` (the file name follows in brackets; without one it is `brn-tooltip.spec.ts`), `helm` is `libs/helm/tooltip-next/src/lib/hlm-tooltip.spec.ts`, `e2e` is `apps/ui-e2e/src/tooltip-next/tooltip-next.spec.ts`.

A family (`describe.for`, `it.each`) is one line.

"Reading" below means I read our code; nothing was run for it. "Ran" means I ran a throwaway browser test against the brain tooltip and deleted it afterwards; no test in the repository proves the result.

# Base UI tooltip tests

## TooltipRoot.test.tsx

1. `tt-1` **keeps the payload while a controlled reopen moves to another trigger** (browser; covered)
   brain (`brn-tooltip-controlled.spec.ts`): "shows the payload of the new trigger when it reopens on another trigger".
2. `tt-2` **marks the popup data-instant dismiss when Escape closes it** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "marks the tooltip data-instant dismiss while Escape closes it".

### trigger unmount during the open delay

3. `tt-3` **does not open once the hovered $name has unmounted** (browser; covered)
   brain (`brn-tooltip-close.spec.ts`): "opens nothing when the hovered trigger is removed during the delay".

### uncontrolled open

Base UI runs the blocks from here to `dismissal` three times: contained, detached and multiple detached triggers. Most tooltip tests use a contained trigger; `brn-tooltip-triggers.spec.ts` and `brn-tooltip-close.spec.ts` also use triggers outside the tooltip.

4. `tt-4` **should open when the trigger is hovered** (browser; covered)
   brain: "opens above the trigger after the delay and describes it". e2e: "opens on the ${side} with its arrow pointing at the trigger".
5. `tt-5` **does not open when a touch pointer hovers the trigger** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "does not open for a touch pointer".
6. `tt-6` **should close when the trigger is unhovered** (browser; covered)
   brain: "closes when the pointer leaves". e2e: "has no accessibility violations while open, and closes when the pointer leaves".
7. `tt-7` **should open when the trigger is focused** (browser; covered)
   brain: "opens at once on keyboard focus and closes on blur, without moving focus". e2e: "opens on keyboard focus and closes when the trigger is pressed". Both use the Tab key; Base UI calls `focus()`.
8. `tt-8` **should close when the trigger is blurred** (browser; covered)
   brain: "opens at once on keyboard focus and closes on blur, without moving focus".

### controlled open

9. `tt-9` **should call onOpenChange when the open state changes** (browser; covered)
   brain (`brn-tooltip-controlled.spec.ts`): "asks to open on hover and to close on leave, and changes nothing itself".
10. `tt-10` **does not call onOpenChange again when the trigger is re-hovered while open** (browser; covered)
    brain (`brn-tooltip-controlled.spec.ts`): "does not ask again when the pointer enters the trigger of an open tooltip a second time".

### prop: defaultOpen

11. `tt-11` **closes when the trigger is unhovered after opening by default** (browser; covered)
    brain (`brn-tooltip-close.spec.ts`): "marks its only trigger and closes when the pointer leaves it".

### prop: delay

12. `tt-12` **should open after rest delay** (browser; covered)
    brain: "opens above the trigger after the delay and describes it". The restart of the delay on pointer movement is popover trace root-18.

### prop: closeDelay

13. `tt-13` **should close after delay** (model; shared root-19)
    The tooltip trigger passes its `closeDelay` to the engine's `hover-leave`. No tooltip test sets a close delay.

### preventUnmountOnClose()

14. `tt-14` **does not prevent unmounting on later closes** (browser; covered)
    brain (`brn-tooltip-unmount.spec.ts`): "keeps the first close mounted and unmounts on the next one". The engine change: `BrnPopoverChangeDetails.preventUnmountOnClose()` defers the engine's `hold` event, which marks the close request `held`.

### prop: actionsRef

15. `tt-15` **unmounts the tooltip when the `unmount` method is called** (browser; covered)
    brain (`brn-tooltip-unmount.spec.ts`): "unmounts a tooltip held mounted when code calls unmount()".
16. `tt-16` **closes the tooltip when the `close` method is called** (model; shared root-56)
    `brnTooltip`'s `api.close()` is the popover's. Browser half: popover trace conformance-13.

### animations

17. `tt-17` **toggles instant animations for adjacent tooltips only while opening** (browser; covered)
    brain (`brn-tooltip-group.spec.ts`): "opens a neighbour at once and marks it data-instant delay while the first is still open".
18. `tt-18` **unmounts an exiting tooltip when another tooltip opens** (browser; covered)
    brain (`brn-tooltip-group.spec.ts`): "removes a tooltip in its exit animation at once when another one in its group opens".
19. `tt-19` **inline opacity: 0 is removed before user CSS transitions run** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "opens at full opacity without starting an opacity transition from its own styles". The engine writes no inline opacity, so the content's own `transition: opacity` has nothing to run from.

### prop: disabled

20. `tt-20` **should not open when disabled** (browser; covered)
    brain: "does not open while disabled, and closes when it becomes disabled". Hover only; Base UI also focuses the trigger.
21. `tt-21` **should not open on focus when the trigger is disabled** (browser; covered)
    brain (`brn-tooltip-disabled.spec.ts`): "does not open on hover or keyboard focus".
22. `tt-22` **should close if open when becoming disabled** (browser; covered)
    brain: "does not open while disabled, and closes when it becomes disabled". Ours is opened by hover, Base UI's by `defaultOpen`. Ran: the `defaultOpen` case closes too, with reason `imperative-action`.
23. `tt-23` **reopens when re-enabled if the disabled close was canceled** (browser; covered)
    brain (`brn-tooltip-close.spec.ts`): "is open again after it is enabled when the close for disabled was cancelled".
24. `tt-24` **does not report the open completion again when it toggles on a kept-mounted open tooltip** (browser; covered)
    brain (`brn-tooltip-controlled.spec.ts`): "does not report the open as complete again when disabled goes on and off on a kept open tooltip".
25. `tt-25` **does not throw error when combined with defaultOpen** (browser; covered)
    brain (`brn-tooltip-close.spec.ts`): "stays closed and reports nothing when it is disabled and open by default".
26. `tt-26` **marks the trigger as disabled when the root is disabled** (browser; covered)
    brain: "does not open while disabled, and closes when it becomes disabled".
27. `tt-27` **keeps the tooltip disabled when the root is disabled and the trigger opts back in** (browser; covered)
    brain (`brn-tooltip-disabled.spec.ts`): "stays disabled inside a disabled tooltip even when the trigger sets disabled to false".

### prop: disableHoverablePopup

28. `tt-28` **applies pointer-events: none to the positioner when `disableHoverablePopup = true`** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "lets pointer events through the tooltip and closes on the way to it with disableHoverablePopup".
29. `tt-29` **does not apply pointer-events: none to the positioner when `disableHoverablePopup = false`** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "lets pointer events through the tooltip and closes on the way to it with disableHoverablePopup".

### prop: trackCursorAxis

30. `tt-30` **makes the positioner inert when tracking both axes** (browser; covered)
    brain (`brn-tooltip-cursor.spec.ts`): "lets pointer events through the tooltip when it tracks both axes". `trackCursorAxis` is an input of `brnTooltip`; `both` makes the content inert, as `disableHoverablePopup` does. The portal's positioner gets `pointer-events: none` only while the tooltip is not open; this inert style stays on the content.
31. `tt-31` **keeps the positioner hoverable when tracking a single axis** (browser; covered)
    brain (`brn-tooltip-cursor.spec.ts`): "keeps the tooltip hoverable when it tracks one axis".

### instant animations

32. `tt-32` **marks the popup as instant when opened by focus, but not when opened by hover** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "marks the tooltip data-instant focus for a focus open and not for a hover open".

### BaseUIChangeEventDetails

33. `tt-33` **allowPropagation() prevents stopPropagation on Escape while still closing** (browser; covered)
    brain (`brn-tooltip-close.spec.ts`): "allowPropagation() prevents stopPropagation on Escape while still closing". As Base UI (`useDismiss.ts`): the overlay tree stops the Escape at the document once the overlay on top has asked to close, also when the close is cancelled ("stops the Escape whose close was cancelled"), unless `allowPropagation()` was called on the close details. The details and the tree are the popover engine's, so every `-next` overlay behaves the same; the `escape-propagation` rows of `popover-1x.json`, `tooltip-1x.json` and `dialog-1x.json` record the change.

### dismissal

34. `tt-34` **should close when Escape is pressed** (browser; covered)
    brain: "closes on Escape". Ours is opened by hover, Base UI's by `defaultOpen`.
    Removed upstream in v1.10.0 by 03fb4c0 (#6488); its successors are the Escape key tests of popupDismissConformanceTests, which TooltipRoot.test.tsx calls (`tt-212` to `tt-214`).
35. `tt-35` **should not open when the trigger was clicked before delay duration** (browser; covered)
    brain: "cancels a pending open when the trigger is pressed first".
36. `tt-36` **should not open when the trigger receives pointerdown before delay duration** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "does not open when the trigger gets a pointerdown during the delay".
37. `tt-37` **should open when the trigger was clicked before delay duration and closeOnClick is false** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "still opens after a click during the delay when closeOnClick is off".
38. `tt-38` **should close when the trigger is clicked after delay duration** (browser; covered)
    e2e: "opens on keyboard focus and closes when the trigger is pressed". The click there comes from Enter on a tooltip opened by focus. The brain test "closes when the trigger is pressed" sends `pointerdown`, not `click`.
39. `tt-39` **should not close when the trigger is clicked after delay duration and closeOnClick is false** (browser; covered)
    brain: "stays open on a press when closeOnClick is off".
40. `tt-40` **reopens on hover after the trigger is clicked closed** (browser; covered)
    brain (`brn-tooltip-close.spec.ts`): "reports trigger-press for a click, stays closed under the resting pointer and opens on the next enter".

41. `tt-199` **closes on a pointerdown on the trigger, before its click** (browser; covered)
    brain (`brn-tooltip-group-timeout.spec.ts`): "closes on a pointerdown on the trigger, before its click".
    New upstream in v1.10.0 (dismissal, run for every trigger form).

### preventUnmountOnClose() with a handle

41. `tt-41` **unmounts on a normal close after a prevented close and initially open remount** (browser; covered)
    brain (`brn-tooltip-unmount.spec.ts`): "unmounts on a normal close after a held close and a remount that opens it".

### cursor tracking

42. `tt-42` **tracks the cursor on the first delayed hover when trackCursorAxis is x** (browser; covered)
    brain (`brn-tooltip-cursor.spec.ts`): "follows the cursor on the first delayed hover along x". The tooltip provides `BRN_POPOVER_ANCHOR_SOURCE` (popover-next `brn-popover-anchor-source.ts`), and the popover positions against its `positioningAnchor()`: a virtual anchor at the cursor, taken from the trigger's `pointerenter` and `pointermove`, while the cursor model tracks, otherwise the `anchor` input. One source per popover; while tracking, the cursor anchor overrides the `anchor` input.
43. `tt-43` **stops tracking the cursor after trackCursorAxis is disabled while closed** (browser; covered)
    brain (`brn-tooltip-cursor.spec.ts`): "stops following the cursor once trackCursorAxis is turned off while closed".
44. `tt-44` **updates the tracked cursor position after closing and reopening** (browser; covered)
    brain (`brn-tooltip-cursor.spec.ts`): "takes the new cursor position when it closes and opens again".
45. `tt-45` **anchors a reopen without a pointer to the last cursor position** (browser; covered)
    brain (`brn-tooltip-cursor.spec.ts`): "opens from code at the last cursor position". Base UI reopens through its controlled `open`; ours through `api.open()`.
46. `tt-46` **keeps following the cursor while a kept-mounted tooltip is closed** (browser; covered)
    brain (`brn-tooltip-cursor.spec.ts`): "keeps following the cursor while a kept-mounted tooltip is closed". While the content is mounted, the tooltip follows mouse moves on the document, outside the Angular zone, as Base UI's `useClientPoint` follows them on the window.

### hoverable popup

47. `tt-47` **survives the trip from the trigger to the popup, then closes after leaving it** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "survives the trip from the trigger to the tooltip and closes after the pointer leaves it".
48. `tt-48` **closes on that same trip when `disableHoverablePopup` is set** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "lets pointer events through the tooltip and closes on the way to it with disableHoverablePopup".

### several tooltips

49. `tt-49` **keeps the tooltip open when moving across spaced triggers without a closeDelay** (browser; covered)
    brain (`brn-tooltip-triggers.spec.ts`): "is open on each trigger as the pointer moves along them without a close delay".
50. `tt-50` **closes a tooltip that is still open when another tooltip in the group opens** (browser; covered)
    brain (`brn-tooltip-group.spec.ts`): "closes a tooltip that is still open when another one in its group opens".

### close requests

51. `tt-51` **reports the active trigger for an Escape close** (browser; covered)
    brain (`brn-tooltip-close.spec.ts`): "names its only trigger when Escape closes it".

### hover changes

52. `tt-52` **reopens immediately when re-hovering the trigger during its close transition** (model + browser; shared root-20)
    Both the model test and the browser test of the popover carry root-20. No tooltip test has an exit animation.

### nested tooltips

A tooltip whose trigger sits inside the trigger of another tooltip. Base UI lets only the innermost hovered trigger open, and opens the outer one again when the pointer goes back to its own area. `brnTooltipTrigger` does the same from `pointerover`: the innermost enabled trigger under the pointer wins. Inside a shadow root the browser retargets the event to the shadow host, so the same walk finds the inner trigger.

53. `tt-53` **should not open the outer tooltip when hovering over a nested tooltip trigger** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "opens only the inner tooltip when the pointer goes straight to the inner trigger".
54. `tt-54` **should not open the outer tooltip when moving between sibling nested triggers** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "keeps the outer tooltip closed while the pointer moves between two inner triggers".
55. `tt-55` **should not open ancestor tooltips when hovering over a third-level nested trigger** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "opens only the tooltip of the innermost trigger".
56. `tt-56` **should open the outer tooltip when moving from a nested trigger to the parent area with zero delay** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "opens the outer tooltip at once when the pointer moves back to its area with no delay".
57. `tt-57` **should not open a disabled outer tooltip when moving from a nested trigger to the parent area with zero delay** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "keeps a disabled outer tooltip closed while the pointer moves between the inner trigger and its area".
58. `tt-58` **should reopen the delayed outer tooltip when moving from a nested trigger to the parent area** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "waits for the full delay of the outer tooltip after the pointer moves back to its area".
59. `tt-59` **should not re-announce an open outer tooltip when the pending reopen fires** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "does not report an open outer tooltip again when the pointer comes back to its area".
60. `tt-60` **should support nested triggers inside a detached parent trigger** (browser; covered)
    brain (`brn-tooltip-nested-detached.spec.ts`): "opens only the inner tooltip on the inner trigger, and the outer one with its payload on its area".
61. `tt-61` **should not reopen the outer tooltip when rapidly moving back to a nested trigger** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "does not open the outer tooltip when the pointer goes back to the inner trigger before the delay ends".
62. `tt-62` **should not reopen the outer tooltip when hovering the nested tooltip popup** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "keeps the outer tooltip closed while the pointer is on the tooltip of the inner trigger".
63. `tt-63` **should cancel the pending parent reopen when the pointer leaves the parent trigger** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "does not open the outer tooltip when the pointer leaves the outer trigger before the delay ends".
64. `tt-64` **should not open the outer tooltip when the pointer moves onto a nested trigger before the delay expires** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "opens only the inner tooltip when the pointer goes straight to the inner trigger".
65. `tt-65` **should restart the parent delay when moving from a nested trigger to the parent area** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "waits for the full delay of the outer tooltip after the pointer moves back to its area".
66. `tt-66` **should close the outer tooltip when the pointer moves from outer area onto a nested trigger** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "closes the outer tooltip when the pointer moves from its area onto the inner trigger".
67. `tt-67` **should keep a focus-opened outer tooltip open when hovering over a nested trigger** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "keeps an outer tooltip that focus opened while the pointer is on the inner trigger".
68. `tt-68` **should keep a controlled-open outer tooltip open when hovering over a nested trigger** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "keeps an outer tooltip that its open input holds open while the pointer is on the inner trigger".
69. `tt-69` **should not open the outer tooltip when focusing a nested tooltip trigger** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "opens only the inner tooltip when keyboard focus lands on the inner trigger, and closes it when focus moves on".
70. `tt-70` **should close a focus-opened inner tooltip when the inner trigger loses focus** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "opens only the inner tooltip when keyboard focus lands on the inner trigger, and closes it when focus moves on".
71. `tt-71` **should allow the parent tooltip to open when a nested trigger is disabled** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "opens the outer tooltip when the pointer is on a disabled inner trigger".
72. `tt-72` **should not open the outer tooltip when hovering over a nested trigger inside a shadow root** (browser; covered)
    brain (`brn-tooltip-nested-detached.spec.ts`): "keeps the outer tooltip closed when the pointer is on a target in the shadow root of the inner trigger". Both triggers render inside a shadow root, as in Base UI; the browser retargets the event to the inner trigger, the shadow host.
73. `tt-73` **falls back to the event target when the composed path is empty** (browser; covered)
    brain (`brn-tooltip-nested-detached.spec.ts`): "keeps the outer tooltip closed for a pointerover whose composed path is empty". We read `event.target`, never `composedPath()`.
74. `tt-74` **should open the outer tooltip when hovering over the non-nested area** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "opens only the outer tooltip when the pointer is on the outer area".
75. `tt-75` **should not reopen the outer tooltip via the local reopen path for touch pointers** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "ignores a touch pointer on the inner trigger and the outer area, and follows the mouse afterwards".
76. `tt-76` **should allow mouse hover after leaving a touch interaction** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "ignores a touch pointer on the inner trigger and the outer area, and follows the mouse afterwards".
77. `tt-77` **should not open the outer tooltip when moving from the outer popup to a nested trigger** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "closes the outer tooltip for good when the pointer goes from its tooltip to the inner trigger".
78. `tt-78` **should suppress the safePolygon-driven open while a nested trigger is hovered** (browser; covered)
    brain (`brn-tooltip-nested-detached.spec.ts`): "does not let pointer moves over the inner trigger open the outer tooltip". Ours has no safe polygon on the trigger; a `pointermove` while a nested trigger covers it starts nothing.
79. `tt-79` **should support nested triggers with a Provider delay={0}** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "opens only the tooltip of the innermost trigger".

## TooltipRoot.detached-triggers.test.tsx

### does not re-render inactive triggers

Base UI counts React renders of a third trigger. The Angular counterpart is that the third trigger's attributes never change.

1. `tt-80` **when opened and closed imperatively** (browser; covered)
   brain (`brn-tooltip-triggers.spec.ts`): "leaves a third trigger untouched while the handle opens and closes it twice".
2. `tt-81` **when the popup moves to another trigger** (browser; covered)
   brain (`brn-tooltip-triggers.spec.ts`): "moves to another trigger when the handle opens it there, leaving a third trigger untouched".
3. `tt-82` **when focus opens and closes the popup** (browser; covered)
   brain (`brn-tooltip-triggers.spec.ts`): "leaves a third trigger untouched while focus opens and closes it twice".
4. `tt-83` **when hover opens and closes the popup** (browser; covered)
   brain (`brn-tooltip-triggers.spec.ts`): "leaves a third trigger untouched while hover moves the tooltip between the other two".

### cursor tracking

5. `tt-84` **closes a cursor-tracking tooltip when an inactive trigger is pressed** (browser; covered)
   brain (`brn-tooltip-cursor.spec.ts`): "closes when another trigger is pressed".

### multiple triggers within Root

6. `tt-85` **hands off open state and payload to a trigger with its own DOM id while open** (browser; covered)
   brain (`brn-tooltip-triggers.spec.ts`): "moves to the next trigger with its payload when keyboard focus moves there, in the same element".
7. `tt-86` **should close when the active trigger unmounts** (browser; covered)
   brain (`brn-tooltip-close.spec.ts`): "closes when the active trigger is removed and marks no other trigger".
8. `tt-87` **should remain open when the active trigger unmount close is canceled** (browser; covered)
   brain (`brn-tooltip-close.spec.ts`): "stays open when the close for a removed trigger is cancelled, and a later close names no trigger".

### multiple detached triggers

9. `tt-88` **should close when focusing a disabled trigger while another trigger is open** (browser; covered)
   brain (`brn-tooltip-triggers.spec.ts`): "closes when focus moves to a disabled trigger".
10. `tt-89` **should close when the active detached trigger unmounts** (browser; covered)
    brain (`brn-tooltip-close.spec.ts`): "closes when the active trigger is removed and marks no other trigger".
11. `tt-90` **should close when hovering a disabled trigger while another trigger is open** (browser; covered)
    brain (`brn-tooltip-triggers.spec.ts`): "closes when the pointer moves to a disabled trigger".
12. `tt-91` **should switch to a rendered disabled button trigger when trigger hover is enabled** (browser; covered)
    brain (`brn-tooltip-triggers.spec.ts`): "moves to the disabled button the real pointer moves onto and shows its payload". The button is disabled with `[attr.disabled]`; a plain `disabled` attribute would also set the trigger's own `disabled` input.

## TooltipProvider.test.tsx

Base UI's Provider is a component around a group of tooltips. Ours is the `brnTooltipProvider` directive (helm `hlmTooltipProvider`) with the reactive inputs `delay`, `closeDelay` and `timeout`; the provider spec files (`brn-tooltip-provider.spec.ts`, `brn-tooltip-provider-timeout.spec.ts`, `brn-tooltip-provider-handle.spec.ts`) port every test of this file against it, except tt-208 (an engine change, below). `provideBrnTooltipConfig({ delay, closeDelay, timeout })`, read once through injection, makes a group as well, and the older tests below run against it. Each provider makes its own `BrnTooltipGroup`; tooltips with no provider above them are in no group.

1. `tt-200` **does not re-render an unrelated trigger when another tooltip takes over the group** (browser; react-only: packages/react/src/tooltip/provider/TooltipProvider.test.tsx:61, counts calls of a render prop. Angular has no render prop and re-renders no component when a provider changes)
   New upstream in v1.10.0 (#6488, from FloatingDelayGroup). React re-render counting. Closed as react-only, by the owner's decision.
1. `tt-201` **keeps the new group independent when a shared tooltip $name** (browser; covered)
   brain (`brn-tooltip-group-handle.spec.ts`): "keeps the new group independent when a shared tooltip $name". Ours puts the group on the tooltip, not on the trigger, so the shared tooltip outside both groups is in neither.
   New upstream in v1.10.0.

### prop: delay

1. `tt-92` **waits for the delay before showing the tooltip** (browser; covered)
   brain (`brn-tooltip-group.spec.ts`): "waits for the configured delay when the trigger sets none".
2. `tt-93` **respects delay=0** (browser; covered)
   brain (`brn-tooltip-group.spec.ts`): "opens at once with a configured delay of 0".
3. `tt-94` **respects trigger delay prop over provider delay prop** (browser; covered)
   brain (`brn-tooltip-group.spec.ts`): "uses the delay of the trigger over the configured one".

### prop: closeDelay

4. `tt-95` **waits for the closeDelay before hiding the tooltip** (browser; covered)
   brain (`brn-tooltip-group.spec.ts`): "waits for the configured close delay before it closes".
5. `tt-96` **uses the latest closeDelay after the prop updates** (browser; covered)
   brain (`brn-tooltip-delays.spec.ts`): "waits for the latest closeDelay after it changes while the tooltip is open". Providers are static in Angular, so the reactive counterpart of the Provider prop is the trigger's `closeDelay` input.

### prop: timeout

6. `tt-97` **opens an adjacent tooltip instantly while the group is active** (browser; covered)
   brain: "opens the next tooltip at once after one has just closed, and waits again later".
7. `tt-98` **respects a trigger delay over delay=0 outside the instant phase** (browser; covered)
   brain (`brn-tooltip-group.spec.ts`): "waits for the delay of the trigger first, opens a neighbour at once, and waits again after the timeout".
8. `tt-99` **requires the full delay again once the timeout elapses** (browser; covered)
   brain: "opens the next tooltip at once after one has just closed, and waits again later".
9. `tt-202` **$name $elapsed ms after the last closed tooltip unmounts** (browser; covered)
   brain (`brn-tooltip-group-timeout.spec.ts`): "$name $elapsed ms after the last closed tooltip unmounts". Real timers, so the two rows wait 250 ms and 550 ms around the 400 ms timeout instead of 399 and 400.
   New upstream in v1.10.0 (#6488, from FloatingDelayGroup).
10. `tt-203` **applies the updated timeout when it changes to $name after closing** (browser; covered)
    brain (`brn-tooltip-provider-timeout.spec.ts`): "applies the updated timeout when it changes to $name after closing". The provider sends `timeout-changed` to its group, which restarts the window for the new timeout or cools at once at 0. Real timers, so the row waits the new timeout plus 50 ms before the hover.
    New upstream in v1.10.0.
11. `tt-204` **keeps the group active for the updated timeout after it increases** (browser; covered)
    brain (`brn-tooltip-provider-timeout.spec.ts`): "keeps the group active for the updated timeout after it increases". Real timers: the hover comes 700 ms after the change to 1000 ms, past the old 400 ms window. A changed timeout restarts the full window from the change, as Base UI's `scheduleTooltipDelayGroupReset` does.
    New upstream in v1.10.0 (#6488, from FloatingDelayGroup).
12. `tt-205` **keeps the group active when a closed tooltip unmounts** (browser; covered)
    brain (`brn-tooltip-group-timeout.spec.ts`): "keeps the group active when a closed tooltip unmounts".
    New upstream in v1.10.0 (#6488, from FloatingDelayGroup).
13. `tt-206` **marks a tooltip opened from an adjacent one as instant until the group resets in Strict Mode** (browser; covered)
    brain (`brn-tooltip-group-timeout.spec.ts`): "marks a tooltip opened from an adjacent one as instant until the group resets". Strict Mode has no counterpart; the instant mark is the same.
    New upstream in v1.10.0 (#6488, from FloatingDelayGroup). The instant mark is ours to test; the Strict Mode replay is React's.
14. `tt-207` **waits for the opening delay after an Activity hides the provider during its timeout** (browser; react-only: packages/react/src/tooltip/provider/TooltipProvider.test.tsx:509, React Activity mode hidden keeps state and tears down effects. Angular has no Activity, and destroying a view drops its state)
    New upstream in v1.10.0. React `<Activity>`. Closed as react-only, by the owner's decision.
15. `tt-208` **waits for the opening delay when the active trigger unmounts** (browser; covered)
    New upstream in v1.10.0 (#6488, from FloatingDelayGroup).

## TooltipTrigger.test.tsx

1. `tt-100` **throws a descriptive error when rendered without a root or a handle** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "throws for a trigger with no tooltip and no handle".
2. `tt-101` **removes `data-popup-open` as soon as `open` becomes false** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "takes the trigger marks away as soon as the close starts, before the exit animation ends".
3. `tt-102` **opens when the rendered trigger element has its own id** (browser; covered)
   e2e: "opens on the ${side} with its arrow pointing at the trigger". The story triggers have their own `id`. `data-popup-open` is not checked there.
4. `tt-103` **opens on delayed hover when rendered as a disabled toolbar button** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "opens for a trigger that is marked aria-disabled".

### once the tooltip has unmounted

5. `tt-104` **stays closed when focus returns to the trigger after leaving the window** (browser; covered)
   brain (`brn-tooltip-focus.spec.ts`): "stays closed after Escape when the window loses and regains focus".
6. `tt-105` **does not request an open when its previously active trigger is hovered while the tooltip is open without a trigger** (browser; covered)
   brain (`brn-tooltip-controlled.spec.ts`): "does not ask to open when the pointer is on the trigger of a tooltip that is open without a trigger".

## TooltipPopup.test.tsx

1. `tt-106` **should render the children** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "renders its text and an arrow that is hidden from screen readers, on the side of the tooltip and centred".

## TooltipPositioner.test.tsx

The portal creates the positioner (`[data-brn-popover-positioner]`) around `brnTooltipPopup` and places it; `side` is an input of `brnTooltip`, as there is no Positioner part to put it on.

1. `tt-107` **uses the side prop over the default** (browser; covered)
   helm: "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap". e2e: "opens on the ${side} with its arrow pointing at the trigger".
2. `tt-108` **throws a descriptive error when rendered outside <Tooltip.Root>** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "throws for content with no tooltip".
3. `tt-191` **throws a descriptive error when rendered outside <Tooltip.Positioner>** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "throws for content outside its own portal". The portal creates the positioner, so content outside the portal is content outside the positioner.
4. `tt-192` **throws a descriptive error when rendered outside <Tooltip.Portal>** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "throws for content outside its own portal".

## TooltipArrow.test.tsx

1. `tt-109` **is hidden from assistive technology and mirrors the resolved side** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "renders its text and an arrow that is hidden from screen readers, on the side of the tooltip and centred".
2. `tt-110` **is marked uncentered when it cannot point at the anchor** (browser; covered)
   brain (`brn-tooltip-collision.spec.ts`): "keeps the arrow off the corners by arrowPadding and marks it uncentered". The engine change: an `arrowPadding` setting and input on the popover (default 5, the old constant), which the tooltip forwards. Base UI puts it on the Positioner part; our positioner is created by the portal and takes no inputs, so it is on the root.
3. `tt-111` **is not marked uncentered when it can point at the anchor** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "renders its text and an arrow that is hidden from screen readers, on the side of the tooltip and centred".

## TooltipPortal.test.tsx

1. `tt-112` **renders the closed popup as hidden instead of unmounting it** (browser; covered)
   brain (`brn-tooltip-kept.spec.ts`): "renders the closed tooltip hidden instead of leaving it out". The engine change, opt-in: a `mountsKeptAtStart` behaviour (default off, the tooltip turns it on) makes a `keepMounted` popover send `parts-settled` at start while closed, and the model mounts the view hidden (`closed` —parts-settled→ `closed{kept}` [mount-view, hide-view]). Other overlays keep mounting on the first open until they opt in.
2. `tt-113` **unmounts the closed popup by default** (browser; covered)
   brain: "opens above the trigger after the delay and describes it".

## TooltipViewport.test.tsx

1. `tt-114` **anchors the positioner from the far edge while it transitions** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "anchors the positioner from its far edge while it transitions". `brnTooltipViewport` wraps the popover engine viewport, so a tooltip with one is placed by the adaptive origin: on the left side, by `right`.
2. `tt-115` **should mirror the instant animation type of the tooltip** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "mirrors the instant animation type of the tooltip": the viewport binds the tooltip's own `data-instant` (`focus` after a focus open).

## Shared suite: popupConformanceTests

Called from TooltipRoot.test.tsx with hover triggers and no popup role, so the suite's ARIA block does not run.

3. `tt-118` **opens the popup with the `open` prop** (model; shared conformance-4)
4. `tt-119` **reports every close request while `open={true}` keeps the popup open** (model; shared conformance-5)
5. `tt-120` **opens initially and remains uncontrolled** (model; shared conformance-6)
6. `tt-121` **is ignored when `open={false}` is passed** (browser; covered)
   brain (`brn-tooltip-controlled.spec.ts`): "ignores defaultOpen when [open]=%s is set". As in Base UI, the controlled `open` wins (it used to throw).
7. `tt-122` **is ignored when `open={true}` is passed, so Escape cannot close** (browser; covered)
   brain (`brn-tooltip-controlled.spec.ts`): the same test with `[open]="true"`; Escape only asks the parent to close.
8. `tt-123` **is called with the new open state and the change details** (browser; covered)
   brain: "closes on Escape". It checks the reasons `trigger-hover` then `escape-key`. The trigger in the details is not checked there; popover trace conformance-9 checks it in the engine.
9. `tt-124` **keeps the popup closed when the open change is canceled** (browser; covered)
   brain (`brn-tooltip-controlled.spec.ts`): "stays closed and unmarked when the request to open is cancelled".
10. `tt-125` **is not called when the `close` action is called while closed** (model; shared conformance-11)
11. `tt-126` **is not called when the `close` action is called after the `open` prop opened and closed the popup** (model; shared conformance-12)
12. `tt-127` **is called when the `close` action is called while open** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "reports the close when its api closes it while it is open".
13. `tt-128` **cancels a pending hover open when the `close` action is called** (model; shared root-82)
14. `tt-129` **cancels a pending hover open when the `close` action is called while the popup is still mounted** (browser; covered)
    brain (`brn-tooltip-unmount.spec.ts`): "cancels a pending hover open when code closes it while it is still mounted".
15. `tt-130` **reopens a popup that is still mounted once the hover delay ends without a `close` action** (browser; covered)
    brain (`brn-tooltip-unmount.spec.ts`): "opens again in place once the hover delay ends while it is still mounted".
16. `tt-131` **is not called when the pointer leaves the trigger before the hover delay ends** (browser; covered)
    brain (`brn-tooltip-controlled.spec.ts`): "reports nothing when the pointer leaves before the delay ends".
17. `tt-132` **opens once the hover delay ends without a `close` action** (browser; covered)
    brain: "opens above the trigger after the delay and describes it".
18. `tt-133` **closes normally after a canceled close that asked to keep the popup mounted** (browser; covered)
    brain (`brn-tooltip-unmount.spec.ts`): "closes and completes normally after a cancelled close that asked to stay mounted".
19. `tt-134` **keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name** (browser; covered)
    brain (`brn-tooltip-unmount.spec.ts`): "keeps a controlled tooltip from finishing its close with $name", all three variants.
20. `tt-135` **onOpenChangeComplete is not called on mount when closed** (model; shared conformance-24)
21. `tt-136` **onOpenChangeComplete is called on open when there is no enter animation** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "reports each change as complete when there is no animation".
22. `tt-137` **onOpenChangeComplete is called on close when there is no exit animation** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "reports each change as complete when there is no animation".
23. `tt-138` **onOpenChangeComplete is not called on close when onOpenChange prevents unmounting after an await** (browser; covered)
    brain (`brn-tooltip-unmount.spec.ts`): "reports no close completion when the hold came after an await".
24. `tt-139` **onOpenChangeComplete is called on open once the enter animation finishes** (browser; shared conformance-28)
25. `tt-140` **onOpenChangeComplete is called on close once the exit animation finishes** (browser; shared conformance-29)
26. `tt-141` **removes the popup when there is no exit animation defined** (browser; covered)
    brain: "closes when the pointer leaves". brain: "closes on Escape".
27. `tt-142` **hides the kept-mounted popup once the exit animation finishes** (browser; shared conformance-31)

## Shared suite: detachedTriggersConformanceTests

Called from TooltipRoot.detached-triggers.test.tsx with hover and focus as the ways to open, no `aria-expanded`, and a throw for an unknown trigger id. The first block runs twice: triggers inside the root and triggers outside it.

1. `tt-143` **opens with any trigger on $interaction and marks only that trigger as active** (browser; covered)
   brain (`brn-tooltip-triggers.spec.ts`): "opens for the hovered trigger, marks only that one and shows its payload".
2. `tt-144` **sets the payload of the active trigger and renders content based on it** (browser; covered)
   brain (`brn-tooltip-triggers.spec.ts`): "shows the payload of the hovered trigger".
3. `tt-145` **reports the trigger the popup was opened from for an Escape close** (model; shared detached-conformance-3)
4. `tt-146` **reports no trigger for a close once the trigger the popup was opened from has unmounted** (browser; covered)
   brain (`brn-tooltip-close.spec.ts`): "stays open when the close for a removed trigger is cancelled, and a later close names no trigger".
5. `tt-147` **reuses the popup DOM nodes when switching triggers** (browser; covered)
   brain (`brn-tooltip-triggers.spec.ts`): "moves to the next trigger with its payload when keyboard focus moves there, in the same element".
6. `tt-148` **marks the trigger matching a controlled `triggerId` as active** (browser; covered)
   brain (`brn-tooltip-controlled.spec.ts`): "marks the trigger its triggerId input names".
7. `tt-149` **opens initially with the payload of a non-first `defaultTriggerId`** (model + browser; shared detached-conformance-7)
8. `tt-150` **allows controlling the open state and active trigger programmatically** (model + browser; shared detached-conformance-8)
9. `tt-151` **keeps the trigger a controlled `triggerId` moved the popup to while it closes** (model; shared detached-conformance-9)
10. `tt-152` **does not leave an inline scale style on the popup after switching triggers** (browser; covered)
    viewport (`brn-tooltip-viewport.spec.ts`): "leaves no inline scale on the popup after a trigger switch". The size model's measurement sets `scale: 1` only inside one synchronous measure and restores it.

### detached triggers only

11. `tt-153` **opens by trigger id with its payload and closes** (model + browser; shared detached-conformance-11)
    `createBrnTooltipHandle` is the popover's handle.
12. `tt-154` **throws when opened with an unregistered trigger id** (browser; covered)
    brain (`brn-tooltip-triggers.spec.ts`): "throws when the handle is asked to open for an id no trigger has".
13. `tt-155` **ignores imperative calls while no root is attached and follows the root across remounts** (browser; covered)
    brain (`brn-tooltip-triggers.spec.ts`): "ignores the handle while no tooltip uses it, and follows the tooltip when it comes back".
14. `tt-156` **drops a hover open pending when the root mounts and opens on the next hover** (browser; covered)
    brain (`brn-tooltip-triggers.spec.ts`): "opens nothing for a hover that started before a tooltip used the handle, and opens on the next one".
15. `tt-157` **registers a detached trigger declared after the root** (browser; covered)
    brain (`brn-tooltip-triggers.spec.ts`): "opens for a trigger that was created after the tooltip".
16. `tt-158` **keeps a detached trigger working $name** (browser; covered)
    brain (`brn-tooltip-triggers.spec.ts`): "keeps a trigger working after it moves into a wrapper and out again".

17. `tt-209` **keeps focus in the popup when a controlled `triggerId` moves it to another trigger** (browser; skipped upstream: packages/react/test/detachedTriggersConformanceTests.tsx:354, skipIf !Close, and the tooltip passes no Close at packages/react/src/tooltip/root/TooltipRoot.detached-triggers.test.tsx:175)
    New upstream in v1.10.0 in detachedTriggersConformanceTests › $mode triggers › multiple triggers. Upstream skips it for the tooltip (`skipIf(!Close)`: no Close part). Out of the total as skipped upstream, by the owner's decision.

## Shared suite: viewportConformanceTests

Called from TooltipViewport.test.tsx. `brnTooltipViewport` with a `brnTooltipViewportContent` template is the Viewport part: it wraps the popover engine's viewport and its size model.

1. `tt-159` **renders children in the `current` container by default** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "renders the content in the current container, with no previous one and no transition attributes".
2. `tt-160` **remounts the `current` container when the active trigger changes** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "remounts the current container when the active trigger changes".
3. `tt-161` **does not restart a transition when the active trigger remounts while closed and retained (strict: $strict)** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "does not start a transition when the open trigger is created again while the tooltip is closed and kept". React StrictMode has no Angular counterpart; the case runs once.
4. `tt-162` **anchors the popup for side=$side in $direction mode** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "anchors the popup for side=$side in $dir mode". All twelve cases, including `inline-start` and `inline-end`; the popup is anchored by the popover engine's size model (popover `viewport-conformance-5`).
5. `tt-163` **creates morphing containers during transitions** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "creates morphing containers during a switch and removes the previous one when the animations end".
6. `tt-164` **sets `data-activation-direction` from the previous to the new trigger** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "sets data-activation-direction from the previous to the new trigger".
7. `tt-165` **creates morphing containers after a kept-mounted popup closes and reopens** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "creates morphing containers again after a kept-mounted tooltip closes and reopens".
8. `tt-166` **shows the latest content after rapid trigger changes** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "shows the latest content after rapid trigger changes".
9. `tt-167` **keeps the latest transition active during rapid trigger changes** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "keeps the latest transition active during rapid trigger changes".
10. `tt-168` **cleans up the transition when a lagging payload remounts the current container** (browser; covered)
    viewport (`brn-tooltip-viewport.spec.ts`): "cleans up the transition when a late payload remounts the current container".

11. `tt-210` **anchors a transitioning fixed positioner with $name** (browser; gap)
    New upstream in v1.10.0 in viewportConformanceTests.

## Shared suite: positionerConformanceTests

Called from TooltipPositioner.test.tsx with a Viewport, `top` as the default side and `popup` as the default collision avoidance.

1. `tt-169` **sideOffset: offsets the positioner when a number is specified** (browser; covered)
   helm: "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap". The 4px come from `hlm-tooltip`; no test binds `[sideOffset]`.
2. `tt-170` **alignOffset: offsets the positioner when a number is specified** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "keeps the sideOffset gap, moves along by alignOffset and names the edge it grows from".
3. `tt-171` **sideOffset and alignOffset: offsets the positioner when a function is specified** (browser; covered)
   brain (`brn-tooltip-offsets.spec.ts`): "offsets the tooltip by what the sideOffset and alignOffset functions return". The engine change: `sideOffset` and `alignOffset` take a number or a function of `{ side, align, anchor, positioner }` (`BrnOffset`), resolved inside Floating UI's `offset`. `alignOffset` now also moves a centred popup, as in Base UI, which passes it as both `crossAxis` and `alignmentAxis`.
4. `tt-172` **reads $description inside the function** (browser; covered)
   brain (`brn-tooltip-offset-data.spec.ts`): "$prop reads $description inside the function", all four variants for `sideOffset` and `alignOffset`. The function and the positioner's `data-side` get the side as Base UI names it: the logical name (`inline-start`, `inline-end`) when a logical side was asked for, also after a flip, and the physical one otherwise (popover `ng-32`).
5. `tt-173` **rests exactly at collisionPadding from the colliding edge** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "rests at its collisionPadding from the edge it would cross".
6. `tt-174` **places the popup on the default side when it fits** (browser; covered)
   brain: "opens above the trigger after the delay and describes it". e2e: "opens on the ${side} with its arrow pointing at the trigger".
7. `tt-175` **uses the popup default when the prop is not set** (browser; covered)
   brain (`brn-tooltip-collision.spec.ts`): "moves beside the trigger when it fits neither above nor below it". The engine change: a `fallbackAxisSide` setting and input on the popover (`start`, `end` or `none`, default `none`), passed to Floating UI's `flip` as `fallbackAxisSideDirection`. The tooltip's own layer sets `end`, Base UI's popup default.
8. `tt-176` **uses the prop over the default** (browser; covered)
   brain (`brn-tooltip-collision.spec.ts`): "stays above or below the trigger with fallbackAxisSide none". Base UI's prop is `collisionAvoidance.fallbackAxisSide`; ours is the `fallbackAxisSide` input next to `sideCollision` and `alignCollision`.
9. `tt-177` **uses top/left positioning with Viewport** (browser; covered)
   viewport (`brn-tooltip-viewport.spec.ts`): "places by top and left with a viewport".
10. `tt-178` **updates positioning when Viewport mounts and unmounts** (browser; covered)
    viewport (`brn-tooltip-viewport.spec.ts`): "places by a transform without a viewport and by top and left with one, again on each change".

11. `tt-211` **marks the anchor hidden while a scrolling ancestor clips it** (browser; covered)
    brain (`brn-tooltip-anchor-hidden.spec.ts`): "marks the anchor hidden while a scrolling ancestor clips it".
    New upstream in v1.10.0 in positionerConformanceTests.

## Shared suite: popupDismissConformanceTests

Called from TooltipRoot.test.tsx since v1.10.0 (#6488 moved these tests out of `useDismiss` and popupConformanceTests), with hover triggers, `outsidePressEvent: { mouse: 'sloppy', touch: 'sloppy' }` and `opensAlongsideOtherInstances: false`. Blocks the suite does not register for this config are left out, as for popupConformanceTests.

### Escape key

1. `tt-212` **prevents the default action of the Escape key that closes it** (browser; covered)
   New for the tooltip in v1.10.0.
2. `tt-213` **passes the Escape keydown to onOpenChange** (browser; covered)
   New for the tooltip in v1.10.0.
3. `tt-214` **keeps the default action of an Escape key whose close is canceled** (browser; covered)
   New for the tooltip in v1.10.0.

4. `tt-215` **closes only the later of two instances opened in $order on Escape, and the earlier on the next** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:175, skipIf !opensAlongsideOtherInstances, which the tooltip sets to false at packages/react/src/tooltip/root/TooltipRoot.test.tsx:106)
   New for the tooltip in v1.10.0. Upstream skips it for the tooltip (`skipIf(!opensAlongsideOtherInstances)`). Out of the total as skipped upstream, by the owner's decision.

### IME composition

1. `tt-116` **dismisses after a composition is dropped without compositionend** (tree; shared conformance-1)
   Moved upstream in v1.10.0 (#6488) from popupConformanceTests › IME dismissal to popupDismissConformanceTests › IME composition.
2. `tt-216` **dismisses on an Escape after the composition ends** (browser; covered)
   New for the tooltip in v1.10.0.
3. `tt-117` **preserves the popup for an IME Escape identified by isComposing or keyCode 229** (tree; shared conformance-2-3)
   Moved upstream in v1.10.0 (#6488) from popupConformanceTests › IME dismissal to popupDismissConformanceTests › IME composition.
4. `tt-217` **$name** (browser; gap)
   New for the tooltip in v1.10.0.

### outside press

1. `tt-218` **closes on an outside click** (browser; covered)
   New for the tooltip in v1.10.0.
2. `tt-219` **stays open on a click inside the popup** (browser; covered)
   New for the tooltip in v1.10.0.
3. `tt-220` **closes on an outside press that a listener on its target stops** (browser; covered)
   New for the tooltip in v1.10.0.
4. `tt-221` **stays open on a click inside after an outside click is stopped before its target** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:335, skipIf mouse is not intentional, and the tooltip passes sloppy at packages/react/src/tooltip/root/TooltipRoot.test.tsx:104)
   New for the tooltip in v1.10.0. Upstream skips it for the tooltip (`skipIf(mouse !== 'intentional')`). Out of the total as skipped upstream, by the owner's decision.
5. `tt-222` **$name on a press on $on of a scrolling outside element** (browser; covered)
   brn-tooltip-dismiss-conformance.spec.ts: the same title.
   Recorded difference: ours counts only the strip that the scrollbar occupies. Base UI (`useDismiss.ts:440-474`) also ignores presses on the border of a scrolling element, on `html` when the page is scrolled on both axes, and on the first pixel column in RTL; ours closes there (brn-overlay-scrollbar.dom.spec.ts). Base UI also measures a click where it ends; ours judges it by where its press began, so a press on content that is released over a scrollbar closes.
   New for the tooltip in v1.10.0.
6. `tt-223` **closes on a press on $name when rendered in a shadow root** (browser; covered)
   brain (`brn-tooltip-shadow-dismiss.spec.ts`): "closes on a press on $name when rendered in a shadow root".
   New for the tooltip in v1.10.0.
7. `tt-224` **registers its document touch listeners as passive** (browser; gap)
   New for the tooltip in v1.10.0.
8. `tt-225` **does not cancel the default action of an outside touchmove** (browser; covered)
   New for the tooltip in v1.10.0.
9. `tt-226` **stays open on a click on an element added to the page while open** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:507, skipIf !ignoresElementsAddedWhileOpen, false by default at :29 and not set by the tooltip at packages/react/src/tooltip/root/TooltipRoot.test.tsx:102)
   New for the tooltip in v1.10.0. Upstream skips it for the tooltip (`skipIf(!ignoresElementsAddedWhileOpen)`). Out of the total as skipped upstream, by the owner's decision.
10. `tt-227` **$name on a press inside the $pressed of two instances opened in $order** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:523, skipIf !opensAlongsideOtherInstances, which the tooltip sets to false at packages/react/src/tooltip/root/TooltipRoot.test.tsx:106)
    New for the tooltip in v1.10.0. Upstream skips it for the tooltip (`skipIf(!opensAlongsideOtherInstances || !stacksWithOtherInstances)`). Out of the total as skipped upstream, by the owner's decision.

### outside press › touch ownership in a shared portal container

1. `tt-228` **$name on a $phase inside the $pressed of two instances opened in $order** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:553, describe.skipIf !opensAlongsideOtherInstances, which the tooltip sets to false at packages/react/src/tooltip/root/TooltipRoot.test.tsx:106)
   New for the tooltip in v1.10.0. Upstream skips it for the tooltip (`skipIf(!opensAlongsideOtherInstances || !stacksWithOtherInstances || touch !== 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.

### outside press

1. `tt-229` **closes on the outside $pointerType press, before its click** (browser; gap)
   New for the tooltip in v1.10.0.
2. `tt-230` **closes as soon as an outside touch moves more than 10px** (browser; covered)
   New for the tooltip in v1.10.0.
3. `tt-231` **$name when an outside touch that moved $distance px ends** (browser; gap)
   New for the tooltip in v1.10.0.
4. `tt-232` **ignores a touch that began before the popup reopened and moves $distance px** (browser; covered)
   New for the tooltip in v1.10.0.
5. `tt-233` **closes on the mouse event that follows an outside tap, not on its pointerdown** (browser; gap)
   New for the tooltip in v1.10.0.
6. `tt-234` **$name on a mouse event $heldFor ms into an outside touch that has not ended** (browser; gap)
   New for the tooltip in v1.10.0.
7. `tt-235` **stays open when a touch that starts inside the popup moves away** (browser; covered)
   New for the tooltip in v1.10.0.

## Shared suite: portalConformanceTests

Called from TooltipPortal.test.tsx since v1.10.0 (#6488), with `exhaustive: true`.

### prop: container

1. `tt-236` **renders the popup inside an element** (browser; covered)
   New for the tooltip in v1.10.0.
2. `tt-237` **renders the popup inside the element of a ref** (browser; covered)
   New for the tooltip in v1.10.0.
3. `tt-238` **renders the popup inside a container that is set after the first render** (browser; covered)
   New for the tooltip in v1.10.0.
4. `tt-239` **moves the popup when the container changes** (browser; covered)
   New for the tooltip in v1.10.0.
5. `tt-240` **mounts only inside the ref of $name attached in the same commit (strict: $strict)** (browser; covered)
   New for the tooltip in v1.10.0.

### event propagation

1. `tt-241` **dispatches a nested popup click once per ancestor (stopPropagation: $stopPropagation)** (browser; react-only: packages/react/test/portalConformanceTests.tsx:248, counts onClick calls on JSX ancestors and on portal props across nested portals. React synthetic events bubble along the React tree, through portals, to JSX ancestors. Angular listeners follow the DOM only, so no listener sits on a component ancestor of a portaled popup)
   New for the tooltip in v1.10.0.
2. `tt-242` **dispatches a bubbling event from the popup to React ancestors once** (browser; react-only: packages/react/test/portalConformanceTests.tsx:278, counts onClick calls on a JSX ancestor of the portal. React synthetic events bubble along the React tree, through portals, to JSX ancestors. Angular listeners follow the DOM only, so no listener sits on a component ancestor of a portaled popup)
   New for the tooltip in v1.10.0.
3. `tt-243` **dispatches a bubbling event from the popup to the portal element once** (browser; covered)
   New for the tooltip in v1.10.0.

### container resolution

1. `tt-244` **mounts inside an ancestor ref before the next paint** (browser; covered)
   New for the tooltip in v1.10.0.
2. `tt-245` **mounts the popup once in a connected container when later updates replace its ref** (browser; covered)
   New for the tooltip in v1.10.0.
3. `tt-246` **$name a container that replaces a ref before it attaches** (browser; covered)
   brain (`brn-tooltip-portal-resolution.spec.ts`): "moves the popup to a container that replaces a reference before it attaches". Recorded difference, by the owner's decision: for the `clear` case Base UI keeps the popup unmounted while the container is an explicit `null`; ours mounts it in `<body>` and moves it into the container once one arrives. In Angular `null` and `undefined` both mean "nothing yet" (a `viewChild` before render, the `async` pipe before its first value), and the 2.x input rule reads `undefined` and `null` as not set. ng-primitives asserts `null` = body: ngdlg-63 ("renders into the body when the container option is null, despite the configured one") and ngdlg-134 ("renders into the body when the input is null, despite the configured container").
   New for the tooltip in v1.10.0.
4. `tt-247` **renders the popup in the default container when a ref stays empty** (browser; covered)
   brain (`brn-tooltip-portal-resolution.spec.ts`): "renders the popup in the default container when a template reference stays empty". The node the portal mounts is the positioner around the popup.
   New for the tooltip in v1.10.0.
5. `tt-248` **mounts a popup $name inside the portal it is rendered in** (browser; covered)
   New for the tooltip in v1.10.0.
6. `tt-249` **mounts deeply nested popups inside the refs of their ancestors** (browser; covered)
   brain (`brn-tooltip-portal-resolution.spec.ts`): "mounts deeply nested popups inside the template references of their ancestors".
   New for the tooltip in v1.10.0.
7. `tt-250` **mounts sibling popups in their ancestor refs without a commit for each** (browser; react-only: packages/react/test/portalConformanceTests.tsx:463, counts React commits with React.Profiler. Angular has no commit to count)
   New for the tooltip in v1.10.0.
8. `tt-251` **keeps the popup connected when an exit animation removes its container in the same checkpoint** (browser; covered)
   New for the tooltip in v1.10.0.

### container resolution › during a view transition

1. `tt-252` **$name without canceling the transition** (browser; react-only: packages/react/test/portalConformanceTests.tsx:562, the cases run inside a React `ViewTransition` and check that the portal's `flushSync` does not cancel it; Angular has no `ViewTransition` component or `flushSync`)
   New for the tooltip in v1.10.0. By the owner's decision the transition half is React-only. The container half (`clear`) is the recorded difference of tt-246; the same mounts without a transition are tt-244 (ancestor ref) and tt-245 (replaced ref).
2. `tt-253` **does not cancel a transition that reveals a hidden pending popup** (browser; react-only: packages/react/test/portalConformanceTests.tsx:658, the pending popup is hidden by React `Activity` while a React `ViewTransition` runs; Angular has neither)
   New for the tooltip in v1.10.0. React-only by the owner's decision.

### prop: render › $name

1. `tt-254` **renders the popup after the own children of the portal element** (browser; not applicable; packages/react/test/portalConformanceTests.tsx:718, sets the `render` prop of the portal element. Ours has no `render` prop and no portal element)
   New for the tooltip in v1.10.0. Out of the total by the owner's decision.
2. `tt-255` **dispatches a bubbling event from the popup to React ancestors once** (browser; not applicable; packages/react/test/portalConformanceTests.tsx:732, sets the `render` prop of the portal element. Ours has no `render` prop and no portal element)
   New for the tooltip in v1.10.0. Out of the total by the owner's decision.
3. `tt-256` **dispatches a bubbling event from the popup to the portal element once** (browser; not applicable; packages/react/test/portalConformanceTests.tsx:747, sets the `render` prop of the portal element. Ours has no `render` prop and no portal element)
   New for the tooltip in v1.10.0. Out of the total by the owner's decision.
4. `tt-257` **mounts the popup content in the document when the portal element is replaced** (browser; not applicable; packages/react/test/portalConformanceTests.tsx:758, sets the `render` prop of the portal element. Ours has no `render` prop and no portal element)
   New for the tooltip in v1.10.0. Out of the total by the owner's decision.

# ng-primitives tooltip tests

## tooltip-primitive.test.ts

### roles & attributes

1. `ngtt-1` **should expose role="tooltip" on the tooltip element** (browser; covered)
   brain: "opens above the trigger after the delay and describes it". helm: "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap". e2e: "opens on the ${side} with its arrow pointing at the trigger".
2. `ngtt-2` **should set the data-placement attribute on the tooltip element** (browser; covered)
   brain: "opens above the trigger after the delay and describes it". We use Base UI's name, `data-side`.
3. `ngtt-3` **should set data-open on the trigger while the tooltip is open** (browser; covered)
   brain (`brn-tooltip-triggers.spec.ts`): "opens for the hovered trigger, marks only that one and shows its payload".

### show / hide on hover & focus

4. `ngtt-4` **should show the tooltip on mouseenter** (browser; covered)
   brain: "opens above the trigger after the delay and describes it". e2e: "opens on the ${side} with its arrow pointing at the trigger".
5. `ngtt-5` **should show the tooltip on focus** (browser; covered)
   brain: "opens at once on keyboard focus and closes on blur, without moving focus". e2e: "opens on keyboard focus and closes when the trigger is pressed".
6. `ngtt-6` **should hide the tooltip on mouseleave** (browser; covered)
   brain: "closes when the pointer leaves". e2e: "has no accessibility violations while open, and closes when the pointer leaves".
7. `ngtt-7` **should hide the tooltip on blur** (browser; covered)
   brain: "opens at once on keyboard focus and closes on blur, without moving focus".
8. `ngtt-8` **should destroy the overlay when the trigger is destroyed** (model; shared ngp-24)
   ng-primitives destroys the whole fixture. Browser half: popover trace ng-4.

### showDelay / hideDelay

9. `ngtt-9` **should wait for showDelay before showing the tooltip** (browser; covered)
   brain: "opens above the trigger after the delay and describes it".
10. `ngtt-10` **should wait for hideDelay before hiding the tooltip** (model; shared root-19)
    No tooltip test sets a close delay.
11. `ngtt-11` **should skip the hideDelay when hide(true) is called** (model; shared root-56)
    Our `api.close()` never waits for the close delay.

### escape to close

12. `ngtt-12` **should close the tooltip when Escape is pressed** (browser; covered)
    brain: "closes on Escape".

### aria-describedby wiring

13. `ngtt-13` **should give the tooltip a generated id and link the trigger via aria-describedby** (browser; covered)
    brain: "opens above the trigger after the delay and describes it".
14. `ngtt-14` **should use a consumer-provided id over the generated one** (browser; covered)
    e2e: "opens on the ${side} with its arrow pointing at the trigger". The story gives each tooltip its own `id` and the test reads it from `aria-describedby`.
15. `ngtt-15` **should remove aria-describedby from the trigger once the tooltip closes** (browser; covered)
    brain: "closes when the pointer leaves".

### disabled

ng-primitives has one `disabled` input, on the trigger. We have one on `brnTooltip` and one on `brnTooltipTrigger`. `brn-tooltip-disabled.spec.ts` tests the one on the trigger.

16. `ngtt-16` **should not show tooltip on mouseenter when disabled** (browser; covered)
    brain: "does not open while disabled, and closes when it becomes disabled".
17. `ngtt-17` **should not show tooltip on focus when disabled** (browser; covered)
    brain (`brn-tooltip-focus.spec.ts`): "does not open on keyboard focus while disabled".
18. `ngtt-18` **should allow programmatic show() when disabled** (browser; covered)
    brain (`brn-tooltip-disabled.spec.ts`): "still opens and closes through the api of the tooltip".
19. `ngtt-19` **should allow programmatic hide() when disabled** (browser; covered)
    brain (`brn-tooltip-disabled.spec.ts`): "still opens and closes through the api of the tooltip".
20. `ngtt-20` **should not hide tooltip on mouseleave when disabled (if shown programmatically)** (browser; covered)
    brain (`brn-tooltip-disabled.spec.ts`): "stays open when the pointer leaves or the trigger loses focus after code opened it".
21. `ngtt-21` **should not hide tooltip on blur when disabled (if shown programmatically)** (browser; covered)
    brain (`brn-tooltip-disabled.spec.ts`): "stays open when the pointer leaves or the trigger loses focus after code opened it".
22. `ngtt-22` **should show when the pointer already rests on the trigger** (browser; covered)
    brain (`brn-tooltip-disabled.spec.ts`): "opens when it is enabled while the pointer rests on it, and closes when the pointer leaves".
23. `ngtt-23` **should show when the trigger already has keyboard focus** (browser; covered)
    brain (`brn-tooltip-focus.spec.ts`): "opens when it is enabled on a trigger the user tabbed to".
24. `ngtt-24` **should not show when the trigger has focus from a click and the pointer has left** (browser; covered)
    brain (`brn-tooltip-disabled.spec.ts`): "stays closed when it is enabled while it has focus from a click and the pointer has left".
25. `ngtt-25` **should not show when neither the pointer nor focus is on the trigger** (browser; covered)
    brain (`brn-tooltip-disabled.spec.ts`): "stays closed when it is enabled with no pointer and no focus on it".
26. `ngtt-26` **should hide when the pointer leaves after the tooltip showed** (browser; covered)
    brain (`brn-tooltip-disabled.spec.ts`): "opens when it is enabled while the pointer rests on it, and closes when the pointer leaves".

### interactive hover behavior

27. `ngtt-27` **should keep tooltip open when moving from trigger to content when hoverableContent=true** (browser; covered)
    brain: "stays open while the pointer is on the tooltip".
28. `ngtt-28` **should close when hoverableContent=false even if pointer enters tooltip content** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "lets pointer events through the tooltip and closes on the way to it with disableHoverablePopup".
29. `ngtt-29` **should keep open while pointer stays in polygon bridge and close when leaving it** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "stays open while the pointer crosses the gap to the tooltip and closes when it moves out of it".
30. `ngtt-30` **should close if pointer leaves trigger and does not move** (browser; covered)
    Deliberate difference. ng-primitives closes the tooltip when the pointer stays still for 150 ms in its hover corridor. Base UI uses `safePolygon`: a pointer resting in the trough between trigger and popup keeps it open, a pointer that stops in the triangle beside the trough closes it 40 ms after its last move, and a slow or outward pointer closes it. Ours follows Base UI, in the shared hover model of popover-next (`brn-popover-aim.ts`). Affected: a tooltip whose pointer rests right after leaving the trigger toward the tooltip stays open, where ng-primitives closes it. Tested as ngtt-30, brain (`brn-tooltip-safe-polygon.spec.ts`): "stays open while the pointer rests where it left the trigger, in the trough toward the tooltip", "stays open while the pointer rests in the trough between trigger and tooltip", "closes 40 ms after the pointer stops in the triangle beside the trough".
31. `ngtt-31` **should close on blur even while hovering tooltip content** (browser; covered)
    brain (`brn-tooltip-focus.spec.ts`): "closes on blur while the pointer is on the tooltip".
32. `ngtt-32` **should use provider defaults and allow input override for hoverableContent** (browser; covered)
    brain (`brn-tooltip-group.spec.ts`): "takes disableHoverablePopup from the configuration unless the tooltip sets it".

### useTextContent

33. `ngtt-33` **should show tooltip with trigger element text content when useTextContent is enabled** (browser; covered)
    brain (`brn-tooltip-text-content.spec.ts`): "shows the text of the trigger where the content asks for it". The trimmed text of the active trigger is `BrnTooltip.text()`; the content falls back to it after the payload.
34. `ngtt-34` **should not show tooltip when useTextContent is enabled but trigger has no text content** (browser; covered)
    brain (`brn-tooltip-text-content.spec.ts`): "stays closed when the trigger has no text".
35. `ngtt-35` **should prioritize tooltip template over useTextContent when both are provided** (browser; covered)
    brain (`brn-tooltip-text-content.spec.ts`): "shows the payload of the trigger over its text". The payload is our per-trigger content, as the template is there; a trigger with a payload does not read its text.
36. `ngtt-36` **should use global config for useTextContent when not specified on element** (browser; covered)
    brain (`brn-tooltip-text-content.spec.ts`): "takes useTextContent from the configuration when the trigger does not set it".
37. `ngtt-37` **should override global config when useTextContent is explicitly set to false** (browser; covered)
    brain (`brn-tooltip-text-content.spec.ts`): "ignores the text when the trigger turns off what the configuration turns on".
38. `ngtt-38` **should trim whitespace from text content** (browser; covered)
    brain (`brn-tooltip-text-content.spec.ts`): "trims the whitespace around the text".

### showOnOverflow

39. `ngtt-39` **should not show tooltip when showOnOverflow is true and element is not overflowing** (browser; covered)
    brain (`brn-tooltip-overflow.spec.ts`): "stays closed on hover while the text fits".
40. `ngtt-40` **should show tooltip when showOnOverflow is true and element is overflowing** (browser; covered)
    brain (`brn-tooltip-overflow.spec.ts`): "opens on hover while the text overflows".
41. `ngtt-41` **should not show tooltip when showOnOverflow is true, not overflowing, and triggered via focus** (browser; covered)
    brain (`brn-tooltip-overflow.spec.ts`): "stays closed on keyboard focus while the text fits".
42. `ngtt-42` **should show tooltip when showOnOverflow is true, overflowing, and triggered via focus** (browser; covered)
    brain (`brn-tooltip-overflow.spec.ts`): "opens on keyboard focus while the text overflows".
43. `ngtt-43` **should not show the tooltip via show() when showOnOverflow is true and the element is not overflowing** (browser; covered)
    brain (`brn-tooltip-overflow.spec.ts`): "stays closed when code calls show() on the trigger while the text fits".
44. `ngtt-44` **should show the tooltip via show() when showOnOverflow is true and the element is overflowing** (browser; covered)
    brain (`brn-tooltip-overflow.spec.ts`): "opens when code calls show() on the trigger while the text overflows".
45. `ngtt-45` **should re-evaluate overflow on every show attempt instead of relying on a stale measurement** (browser; covered)
    brain (`brn-tooltip-overflow.spec.ts`): "measures again at every attempt, though the box keeps its size".
46. `ngtt-46` **should report the measurement taken at the last show attempt** (browser; covered)
    brain (`brn-tooltip-overflow.spec.ts`): "reports the measurement of the last attempt in hasOverflow".
47. `ngtt-47` **should stay false while showOnOverflow is disabled, even when overflowing** (browser; covered)
    brain (`brn-tooltip-overflow.spec.ts`): "never measures, and reports no overflow, while showOnOverflow is off".

### cooldown

48. `ngtt-48` **should show a second tooltip instantly (data-instant) while another tooltip is active** (browser; covered)
    brain (`brn-tooltip-group.spec.ts`): "opens a neighbour at once and marks it data-instant delay while the first is still open".

### container

49. `ngtt-49` **should attach the tooltip to a custom container when provided** (browser; covered)
    brain (`brn-tooltip-container.spec.ts`): "renders the tooltip into the container it is given". The container is the `container` input of `*brnTooltipPortal`, not of the trigger.
50. `ngtt-50` **should render tooltip into updated container when [ngpTooltipTriggerContainer] changes between opens** (browser; covered)
    brain (`brn-tooltip-container.spec.ts`): "renders into the new container when it changes between opens".

### offset / flip / shift config

51. `ngtt-51` **should accept the offset input** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "keeps the sideOffset gap, moves along by alignOffset and names the edge it grows from".
52. `ngtt-52` **should accept the flip input** (browser; covered)
    brain (`brn-tooltip-positioning.spec.ts`): "flips to the other side near an edge by default and stays put with sideCollision none". The tooltip passes `sideCollision` to the popover.
53. `ngtt-53` **should accept the shift input** (browser; covered)
    brain (`brn-tooltip-positioning.spec.ts`): "shifts back into the viewport with alignCollision shift and overflows with none". The tooltip passes `alignCollision` to the popover.

### nested tooltips

54. `ngtt-54` **should not error when tooltip triggers are nested** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "shows both tooltips when code opens the outer and then the inner one".
55. `ngtt-55` **should allow both nested tooltips to show independently** (browser; covered)
    brain (`brn-tooltip-nested.spec.ts`): "shows both tooltips when code opens the outer and then the inner one".

### placements

56. `ngtt-56` **should support all 12 placements open simultaneously** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "shows twelve tooltips at once, one for each side and alignment".

### exit animation re-entry (issue #681)

57. `ngtt-57` **should cancel exit animation and reuse tooltip when hovering back during exit** (model + browser; shared root-20)
58. `ngtt-58` **should still hide normally after a cancelled exit animation** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "opens again in the same element on a hover during its exit animation, then closes and opens as usual".
59. `ngtt-59` **should show tooltip again after normal hide completes** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "opens again in the same element on a hover during its exit animation, then closes and opens as usual".

### anchor

60. `ngtt-60` **should position tooltip relative to anchor element when provided** (browser; shared ngp-37)
    `anchor` is an input of `brnTooltip`, passed straight to the popover.
61. `ngtt-61` **should fall back to trigger element when anchor is null** (browser; shared ngp-38)
62. `ngtt-62` **should accept anchor element input** (browser; shared ngp-37)
63. `ngtt-63` **should move a showing tooltip to a rebound anchor** (browser; shared ngp-39)

### position

64. `ngtt-64` **should accept position input for programmatic positioning** (browser; covered)
    brain (`brn-tooltip-positioning.spec.ts`): "opens from code at the coordinates of a point anchor". Our `position` is the `anchor` input with `brnPointAnchor(x, y)`.
65. `ngtt-65` **should allow null position to use trigger element positioning** (browser; covered)
    brain (`brn-tooltip-positioning.spec.ts`): "places itself against the trigger when the anchor is null".
66. `ngtt-66` **should work with trackPosition for smooth updates** (browser; covered)
    brain (`brn-tooltip-track.spec.ts`): "follows an anchor that moves without any layout change on every frame". The engine change: a `trackPosition` setting and input on the popover (default off), passed to Floating UI's `autoUpdate` as `animationFrame`; the tooltip forwards it.
67. `ngtt-67` **should position tooltip at specified coordinates** (browser; covered)
    brain (`brn-tooltip-positioning.spec.ts`): "opens from code at the coordinates of a point anchor".

### trackPosition

68. `ngtt-68` **should accept trackPosition attribute** (browser; covered)
    brain (`brn-tooltip-track.spec.ts`): "follows an anchor that moves without any layout change on every frame". The input is on the root, not the trigger.
69. `ngtt-69` **should use global config for trackPosition when not specified on element** (browser; covered)
    brain (`brn-tooltip-track.spec.ts`): "follows the moving anchor when the config turns trackPosition on". The global config is `provideBrnPopoverConfig({ trackPosition: true })`.

### scrollBehavior

70. `ngtt-70` **should not close tooltip on scroll when scrollBehavior is reposition** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "stays open on a scroll by default and closes on one with scrollBehavior close".
71. `ngtt-71` **should close tooltip on scroll when scrollBehavior is close** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "stays open on a scroll by default and closes on one with scrollBehavior close".
72. `ngtt-72` **should use global config for scrollBehavior** (browser; covered)
    brain (`brn-tooltip-features.spec.ts`): "closes on a scroll when a wrapper directive configures the popover so".

## tooltip-component.test.ts

A tooltip built as a reusable component with host directives. `hlm-tooltip` is ours.

1. `ngtt-73` **shows the tooltip content on hover** (browser; covered)
   brain: "opens above the trigger after the delay and describes it". helm: "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap". Neither reads the text.
2. `ngtt-74` **shows the tooltip content on focus** (browser; covered)
   brain: "opens at once on keyboard focus and closes on blur, without moving focus".
3. `ngtt-75` **links the trigger to the tooltip via aria-describedby while open** (browser; covered)
   brain: "opens above the trigger after the delay and describes it".
4. `ngtt-76` **hides the tooltip on mouseleave** (browser; covered)
   brain: "closes when the pointer leaves".
5. `ngtt-77` **closes the tooltip when Escape is pressed** (browser; covered)
   brain: "closes on Escape".
6. `ngtt-78` **does not show the tooltip on hover when disabled** (browser; covered)
   brain: "does not open while disabled, and closes when it becomes disabled".

## tooltip-arrow.test.ts

1. `ngtt-79` **should render the arrow inside the tooltip with a data-placement attribute** (browser; covered)
   helm: "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap". It reads `data-side` on the arrow.
2. `ngtt-80` **should accept the padding input** (browser; covered)
   brain (`brn-tooltip-collision.spec.ts`): "keeps the arrow off the corners by arrowPadding and marks it uncentered". The padding is the root's `arrowPadding` input, as Base UI has it on the Positioner, not an input of the arrow part.

## tooltip-config.test.ts

1. `ngtt-81` **should include interactive tooltip defaults** (browser; covered)
   brain (`brn-tooltip-group.spec.ts`): "lets the tooltip be hovered by default, and gives a configuration without a timeout 400ms".
2. `ngtt-82` **should merge interactive tooltip values from provider config** (browser; covered)
   brain (`brn-tooltip-group.spec.ts`): "lets the tooltip be hovered by default, and gives a configuration without a timeout 400ms".

## tooltip-focus.test.ts

One button is a tooltip trigger and also opens a dialog, a popover or a menu. When that overlay closes, focus comes back to the button and the tooltip must stay closed. Ran: after an Escape close, a `focus` event on the still focused trigger opens ours again; every `focus` on a `:focus-visible` trigger does.

1. `ngtt-83` **opens when the user tabs onto the trigger** (browser; covered)
   brain: "opens at once on keyboard focus and closes on blur, without moving focus". e2e: "opens on keyboard focus and closes when the trigger is pressed".
2. `ngtt-84` **stays closed when a dialog closed with Escape hands focus back** (browser; covered)
   brain (`brn-tooltip-focus.spec.ts`): "stays closed when a dialog closed with Escape hands focus back".
3. `ngtt-85` **stays closed when a dialog closed with its close button hands focus back** (browser; covered)
   brain (`brn-tooltip-focus.spec.ts`): "stays closed when a dialog closed with its close button hands focus back".
4. `ngtt-86` **stays closed when a popover closed with Escape hands focus back** (browser; covered)
   brain (`brn-tooltip-focus.spec.ts`): "stays closed when a popover closed with Escape hands focus back".
5. `ngtt-87` **stays closed when a menu closed with Escape hands focus back** (browser; gap; waits for the menu rewrite)
   There is no menu on the new engine yet. The rule that keeps the tooltip closed is the one the dialog and popover tests prove (ngtt-84, ngtt-86).
6. `ngtt-88` **stays closed when a mouse pick from a menu hands focus back** (browser; gap; waits for the menu rewrite)
   As the line above.
7. `ngtt-89` **stays closed when a popover whose content is cleared hands focus back** (browser; covered)
   brain (`brn-tooltip-focus.spec.ts`): "stays closed when a popover whose content is cleared hands focus back".
8. `ngtt-90` **opens on programmatic focus, as when a screen reader moves focus with no keydown** (browser; covered)
   brain (`brn-tooltip-focus.spec.ts`): "opens on a focus() call that no key or pointer came before".
9. `ngtt-91` **stays closed when re-enabled on focus a popover handed back while it was disabled** (browser; covered)
   brain (`brn-tooltip-focus.spec.ts`): "stays closed when it is enabled on a focus a popover handed back".
10. `ngtt-92` **opens when re-enabled on focus the user tabbed to while it was disabled** (browser; covered)
    brain (`brn-tooltip-focus.spec.ts`): "opens when it is enabled on a trigger the user tabbed to".

## tooltip-overflow-scale.test.ts

1. `ngtt-93` **should not force a layout read per trigger while rendering** (browser; covered)
   brain (`brn-tooltip-overflow.spec.ts`): "reads no layout while it renders two hundred triggers".
2. `ngtt-94` **should not construct a ResizeObserver or MutationObserver while rendering** (browser; covered)
   brain (`brn-tooltip-overflow.spec.ts`): "creates no ResizeObserver or MutationObserver while it renders two hundred triggers".

## tooltip-wrapper.test.ts

A wrapper directive that has the trigger as a host directive and configures it in its constructor. `hlm-tooltip` gives its 4px offset as a default of its config layer (`provideHlmTooltipConfigLayer`), so a set config wins over it.

1. `ngtt-95` **should keep positioning set through the state in the wrapper constructor** (browser; covered)
   helm: "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap". It checks the side passed through the wrapper and the gap the wrapper sets.
2. `ngtt-96` **should honour a tooltip config provided by the wrapper directive** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "closes on a scroll when a wrapper directive configures the popover so".
3. `ngtt-97` **should expose the transform origin as a CSS variable on the tooltip** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "keeps the sideOffset gap, moves along by alignOffset and names the edge it grows from".
4. `ngtt-98` **should remove the tooltip without its exit animation when the overlay is hidden immediately** (browser; covered)
   brain (`brn-tooltip-unmount.spec.ts`): "removes a closing tooltip at once, without its exit animation, when code calls unmount()". ng-primitives' `hideImmediate()` is `api.close()` followed by `api.unmount()` here, Base UI's `actionsRef.unmount()`.

## Not applicable

Base UI, React itself:

1. `tt-179` **describeConformance in TooltipTrigger.test.tsx** (react-only: ref type and render prop)
2. `tt-180` **describeConformance in TooltipPopup.test.tsx** (react-only: ref type and render prop)
3. `tt-181` **describeConformance in TooltipPositioner.test.tsx** (react-only: ref type and render prop)
4. `tt-182` **describeConformance in TooltipArrow.test.tsx** (react-only: ref type and render prop)
5. `tt-183` **describeConformance in TooltipPortal.test.tsx** (react-only: ref type and render prop)
6. `tt-184` **describeConformance in TooltipViewport.test.tsx** (react-only: ref type and render prop)
7. `tt-185` **type tests in TooltipTrigger.spec.tsx** (react-only: the type of the render prop and of `handle.open`; a type check, not a test run)
8. `tt-186` **type test in TooltipPositioner.spec.tsx** (react-only: `keepMounted` is not a prop of the Positioner; a type check, not a test run)
9. `tt-187` **commits a hover open while the hover event is dispatched** (react-only: TooltipRoot.test.tsx, a synchronous React commit inside the event; Angular renders in its own change detection)
10. `tt-188` **keeps a default-open root open until its detached trigger hydrates** (react-only: TooltipRoot.detached-triggers.test.tsx, hydration of separate React roots)
11. `tt-189` **keeps an open root open when ownership moves to a trigger that has not hydrated** (react-only: TooltipRoot.detached-triggers.test.tsx, hydration of separate React roots)
12. `tt-190` **keeps a default-open root open while a detached trigger migrates after the initial commit** (react-only: TooltipRoot.detached-triggers.test.tsx, the order of a microtask and a passive effect subscription)
13. `tt-193` **keeps the same trigger node from the first commit through open and close** (react-only: popupConformanceTests, React replacing a DOM node between renders)
14. `tt-194` **keeps the same trigger node when the `id` prop changes** (react-only: popupConformanceTests, React replacing a DOM node between renders)
15. `tt-195` **onOpenChangeComplete is called on open in the commit that mounts the popup** (react-only: popupConformanceTests, React commits)
16. `tt-196` **resolves a trigger still registered to the previous root during a transient overlap** (react-only: detachedTriggersConformanceTests, React mount order)
17. `tt-197` **passes the same state object while nothing it holds changes** (react-only: positionerConformanceTests, the state argument of a render prop)
18. `tt-198` **uses transform positioning without Viewport** (positionerConformanceTests: we always write `top` and `left`)

ng-primitives, its own API:

21. `ngtt-99` **should apply the ngpTooltip styling attribute to string-content tooltips** (tooltip-primitive.test.ts: the content can be a string input there; ours is a structural directive in the template)
22. `ngtt-100` **should log error when no tooltip content provided and useTextContent is false** (tooltip-primitive.test.ts: the content is an input there; ours is a structural directive in the template)
23. `ngtt-101` **should expose container on the injected state so it can be set programmatically** (tooltip-primitive.test.ts: ng-primitives' writable state API)
24. `ngtt-102` **should preserve data-open on trigger during exit animation** (tooltip-primitive.test.ts: we follow Base UI, whose trigger loses `data-popup-open` when the close starts; see TooltipTrigger.test.tsx)
25. `ngtt-103` **should show the new template when the reference changes while the tooltip is closed** (tooltip-primitive.test.ts, dynamic content: the content is a template input there; ours is a structural directive that Angular updates in place)
26. `ngtt-104` **should swap the visible tooltip when the reference changes while it is open** (tooltip-primitive.test.ts, dynamic content: template input)
27. `ngtt-105` **should keep aria-describedby pointing at the swapped tooltip** (tooltip-primitive.test.ts, dynamic content: template input)
28. `ngtt-106` **should hide the visible tooltip when the reference is cleared** (tooltip-primitive.test.ts, dynamic content: template input)
29. `ngtt-107` **should not bring the tooltip back when the reference changes during a pending hide** (tooltip-primitive.test.ts, dynamic content: template input)
30. `ngtt-108` **should not rebuild the tooltip when the content has not changed** (tooltip-primitive.test.ts, dynamic content: template input)
31. `ngtt-109` **should not throw when the reference is cleared during the show delay** (tooltip-primitive.test.ts, dynamic content: template input)
32. `ngtt-110` **should pick up a reference that changed during the exit animation** (tooltip-primitive.test.ts, dynamic content: template input)
33. `ngtt-111` **should not show a tooltip on hover once the reference is cleared** (tooltip-primitive.test.ts, dynamic content: template input)
34. `ngtt-112` **should show a tooltip once a reference is provided** (tooltip-primitive.test.ts, dynamic content: template input)
35. `ngtt-113` **should render, and update, a string set through the injected state** (tooltip-primitive.test.ts, dynamic content: ng-primitives' writable state API)
36. `ngtt-114` **should react to the tooltip being set through the injected state** (tooltip-primitive.test.ts, dynamic content: ng-primitives' writable state API)
37. `ngtt-115` **should update the state through $setter** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
38. `ngtt-116` **should update the state through setPosition** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
39. `ngtt-117` **should warn but still apply when a state signal is written directly** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
40. `ngtt-118` **should render the content passed to setTooltip** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
41. `ngtt-119` **should not show once disabled through setDisabled** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
42. `ngtt-120` **should reflect setPlacement on the tooltip** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
43. `ngtt-121` **should offset the tooltip by the value passed to setOffset** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
44. `ngtt-122` **should delay showing by the value passed to setShowDelay** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
45. `ngtt-123` **should delay hiding by the value passed to setHideDelay** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
46. `ngtt-124` **should attach the tooltip to the element passed to setContainer** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
47. `ngtt-125` **should position the tooltip against the element passed to setAnchor** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
48. `ngtt-126` **should position the tooltip against an svg element passed to the directive setAnchor** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
49. `ngtt-127` **should position the tooltip at the coordinates passed to setPosition** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
50. `ngtt-128` **should suppress the tooltip when setShowOnOverflow is enabled and the trigger fits** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
51. `ngtt-129` **should stop falling back to the trigger text when setUseTextContent is disabled** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
52. `ngtt-130` **should keep the tooltip open on content hover once setHoverableContent is enabled** (tooltip-primitive.test.ts, injected state setters: ng-primitives' writable state API)
53. `ngtt-131` **should render and update the context set through the state while open** (tooltip-wrapper.test.ts: ng-primitives' writable state API)
54. `ngtt-132` **accepts any element, including an svg one** (tooltip-trigger.test-d.ts: a type check of the `anchor` input, not a test run)

## 1.x

### libs/brain/tooltip/src/lib/brn-tooltip.spec.ts

1. `old-tip-1` **still hides on trigger leave after the content was hovered while closing** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "still closes on a trigger leave after the pointer entered the tooltip during its exit".
2. `old-tip-2` **stays open when revived during its exit animation and then hovered** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "stays open past the old exit when it opens again during the exit and the pointer moves onto it".
3. `old-tip-3` **opens on keyboard focus but not on focus moved by script after a mouse click** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "opens on keyboard focus, and not on focus moved by script after a mouse click".

### libs/brain/tooltip/src/lib/brn-tooltip-position.spec.ts

1. `old-tip-4` **offsets each placement along its own axis** (browser; covered)
   brain (`brn-tooltip-offsets.spec.ts`): "keeps the gap away from the trigger on each of the four sides".
2. `old-tip-5` **keeps explicit and negative offsets** (browser; covered)
   brain (`brn-tooltip-offsets.spec.ts`): "puts the tooltip against the trigger at 0 and over it with a negative offset".

### libs/helm/tooltip/src/lib/hlm-tooltip-animation.spec.ts

1. `old-tip-6` **keeps the tooltip mounted while the exit animation runs, then disposes it** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "opens again in the same element on a hover during its exit animation, then closes and opens as usual".
2. `old-tip-7` **revives the tooltip when re-hovered mid-animation** (browser; shared popover:old-pop-8)
   The tooltip reopens through the popover engine. "opens again in the same element on a hover during its exit animation, then closes and opens as usual" covers the revive, but not the wait past the old exit end.
3. `old-tip-8` **reflects a programmatic text change when revived mid-animation** (browser; breaking tooltip-1x:text-input)
   A test should change a binding inside the content during the exit, hover again and check the new text.
4. `old-tip-9` **detaches promptly when there is no exit animation** (browser; covered)
   brain: "closes when the pointer leaves".
5. `old-tip-10` **updates the tooltip text when the bound string signal changes while the tooltip is open** (browser; breaking tooltip-1x:text-input)
   A test should change a binding inside the open content and check the new text.
6. `old-tip-11` **cancels a pending open, so the tooltip never appears once the delay elapses** (browser; breaking tooltip-1x:escape-pending-open)
   Follows Base UI on purpose: Escape is ignored while the tooltip is still closed, so the pending open goes ahead. The `escape-pending-open` row in `tooltip-1x.json` records the change.

### libs/helm/tooltip/src/lib/hlm-tooltip-default-options.spec.ts

1. `old-tip-12` **keeps options provided by a parent component, with its own classes** (browser; breaking tooltip-1x:default-options)
   The side now comes from the `side` input or `provideBrnPopoverConfig`. The helm classes are covered by "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap". Missing: a test that sets the side in `provideBrnPopoverConfig` on a parent component.
2. `old-tip-13` **keeps options provided in the application config, with its own classes** (browser; breaking tooltip-1x:default-options)
   Missing: a test that sets the side in an application-wide `provideBrnPopoverConfig`.

### libs/helm/tooltip/src/lib/hlm-tooltip-group.spec.ts

1. `old-tip-14` **opens the first tooltip delayed, then the next instantly within the skip window** (browser; covered)
   brain (`brn-tooltip-group.spec.ts`): "opens a neighbour at once and marks it data-instant delay while the first is still open". `data-state="instant-open"` became `data-instant="delay"`.
2. `old-tip-15` **restores the delay once the skip window elapses after the group closes** (browser; covered)
   brain: "opens the next tooltip at once after one has just closed, and waits again later".

### libs/helm/tooltip/src/lib/hlm-tooltip-side-offset.spec.ts

1. `old-tip-16` **defaults to 8px** (browser; breaking tooltip-1x:default-gap)
   "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap" checks the new default.
2. `old-tip-17` **uses the sideOffset input** (browser; covered)
   brain (`brn-tooltip-features.spec.ts`): "keeps the sideOffset gap, moves along by alignOffset and names the edge it grows from".
3. `old-tip-18` **uses the sideOffset default option** (browser; breaking tooltip-1x:default-options)
   Missing: a test that sets `sideOffset` in `provideBrnPopoverConfig` and measures the gap.
4. `old-tip-19` **repositions an open tooltip when sideOffset changes** (browser; covered)
   brain (`brn-tooltip-offsets.spec.ts`): "moves an open tooltip when sideOffset changes".
5. `old-tip-20` **supports an explicit 0 offset** (browser; covered)
   helm: "puts the tooltip against the trigger with an explicit sideOffset of 0 over its default of 4".
6. `old-tip-21` **keeps the gap on the correct side in RTL** (browser; covered)
   brain (`brn-tooltip-offsets.spec.ts`): "keeps the gap pointing away from the trigger, with right meaning the physical right". The side itself changed: 1.x mirrored `right` to the physical left in right-to-left pages; the `rtl-sides` row in `tooltip-1x.json` records it.

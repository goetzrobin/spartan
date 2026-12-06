# Tooltip traces

Sources, each test listed once:

- Base UI `packages/react/src/tooltip`, commit c89b313, with the shared suites its tests call (`packages/react/test`). Ids `tt-<n>`.
- ng-primitives `packages/ng-primitives/tooltip`, commit 9c4c57d. Ids `ngtt-<n>`.

The tooltip is a thin layer over the popover engine (`libs/brain/popover-next`), so many traces are already proven there. Each note holds the layer and one status:

- **covered**: a tooltip test proves it. The spec and test title follow; the test carries the id as a tag.
- **shared**: the tooltip runs the same engine code, and the popover trace named after the word already has a test (`libs/brain/popover-next/parity/popover-traces.md`).
- **gap**: we have the behaviour, or should, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.

Layers: **model** (events into `next()`), **tree** (the overlay tree), **browser** (real DOM). A tooltip test file is always a browser test.

Spec files: `brain` is `libs/brain/tooltip-next/src/lib/brn-tooltip.spec.ts`, `helm` is `libs/helm/tooltip-next/src/lib/hlm-tooltip.spec.ts`, `e2e` is `apps/ui-e2e/src/tooltip-next/tooltip-next.spec.ts`.

A family (`describe.for`, `it.each`) is one line.

"Reading" below means I read our code; nothing was run for it. "Ran" means I ran a throwaway browser test against the brain tooltip and deleted it afterwards; no test in the repository proves the result.

# Base UI tooltip tests

## TooltipRoot.test.tsx

1. `tt-1` **keeps the payload while a controlled reopen moves to another trigger** (browser; gap)
   Missing: `[open]` and `[triggerId]` set together, closed, then reopened on the second trigger; the content shows the second payload and never an empty one.
2. `tt-2` **marks the popup data-instant dismiss when Escape closes it** (browser; missing feature)
   No `data-instant` attribute on `brnTooltipContent`. The engine derives `dismiss` (popover trace root-80).

### trigger unmount during the open delay

3. `tt-3` **does not open once the hovered $name has unmounted** (browser; gap)
   Two variants: trigger inside the tooltip and trigger with a handle. Missing: enter the trigger, remove it before the delay ends, nothing opens. Reading: `ngOnDestroy` of the trigger only sends a leave when it is the active trigger; I did not check what the engine does with the pending timer of an unregistered trigger.

### uncontrolled open

Base UI runs the blocks from here to `dismissal` three times: contained, detached and multiple detached triggers. Every tooltip test here uses a contained trigger.

4. `tt-4` **should open when the trigger is hovered** (browser; covered)
   brain: "opens above the trigger after the delay and describes it". e2e: "opens on the ${side} with its arrow pointing at the trigger".
5. `tt-5` **does not open when a touch pointer hovers the trigger** (browser; gap)
   Missing: `pointerenter` with `pointerType: 'touch'` does not open it. Ran: it stays closed.
6. `tt-6` **should close when the trigger is unhovered** (browser; covered)
   brain: "closes when the pointer leaves". e2e: "has no accessibility violations while open, and closes when the pointer leaves".
7. `tt-7` **should open when the trigger is focused** (browser; covered)
   brain: "opens at once on keyboard focus and closes on blur, without moving focus". e2e: "opens on keyboard focus and closes when the trigger is pressed". Both use the Tab key; Base UI calls `focus()`.
8. `tt-8` **should close when the trigger is blurred** (browser; covered)
   brain: "opens at once on keyboard focus and closes on blur, without moving focus".

### controlled open

9. `tt-9` **should call onOpenChange when the open state changes** (browser; gap)
   Missing: a controlled tooltip (`[open]` with `(openChange)`): hover asks to open, leave asks to close, each request made while the old value is still in place. Popover trace root-9 proves this for presses only.
10. `tt-10` **does not call onOpenChange again when the trigger is re-hovered while open** (browser; gap)
    Missing: a second `pointerenter` on the trigger of an open tooltip; `openChange` fired once in total.

### prop: defaultOpen

11. `tt-11` **closes when the trigger is unhovered after opening by default** (browser; gap)
    Missing: `defaultOpen`, then the pointer leaves the trigger. Ran: ours stays open, because an open that no hover started ignores `hover-leave`. Ran also: after `defaultOpen` without `defaultTriggerId` the trigger has neither `aria-describedby` nor `data-popup-open`.

### prop: delay

12. `tt-12` **should open after rest delay** (browser; covered)
    brain: "opens above the trigger after the delay and describes it". The restart of the delay on pointer movement is popover trace root-18.

### prop: closeDelay

13. `tt-13` **should close after delay** (model; shared root-19)
    The tooltip trigger passes its `closeDelay` to the engine's `hover-leave`. No tooltip test sets a close delay.

### preventUnmountOnClose()

14. `tt-14` **does not prevent unmounting on later closes** (browser; missing feature)
    No `preventUnmountOnClose()` on the change details; the engine has `hold` and `unmount` events that no directive sends.

### prop: actionsRef

15. `tt-15` **unmounts the tooltip when the `unmount` method is called** (browser; missing feature)
    No `unmount()` action. Needs `preventUnmountOnClose()`.
16. `tt-16` **closes the tooltip when the `close` method is called** (model; shared root-56)
    `brnTooltip`'s `api.close()` is the popover's. Browser half: popover trace conformance-13.

### animations

17. `tt-17` **toggles instant animations for adjacent tooltips only while opening** (browser; missing feature)
    No `data-instant="delay"` on a tooltip that opens while the group is warm.
18. `tt-18` **unmounts an exiting tooltip when another tooltip opens** (browser; gap)
    Missing: tooltip one is in its exit animation, tooltip two opens, tooltip one is removed at once. Reading: `BrnTooltipGroup` only answers "is the group warm"; it never closes or cuts short another tooltip.
19. `tt-19` **inline opacity: 0 is removed before user CSS transitions run** (browser; gap)
    Missing: content with `transition: opacity` and `opacity: 1`; no opacity transition runs when it opens. The e2e side tests wait for `getAnimations()` to be empty, which does not show this.

### prop: disabled

20. `tt-20` **should not open when disabled** (browser; covered)
    brain: "does not open while disabled, and closes when it becomes disabled". Hover only; Base UI also focuses the trigger.
21. `tt-21` **should not open on focus when the trigger is disabled** (browser; gap)
    Missing: `[disabled]` on `brnTooltipTrigger` itself (no test sets it), then keyboard focus; nothing opens.
22. `tt-22` **should close if open when becoming disabled** (browser; covered)
    brain: "does not open while disabled, and closes when it becomes disabled". Ours is opened by hover, Base UI's by `defaultOpen`. Ran: the `defaultOpen` case closes too, with reason `imperative-action`.
23. `tt-23` **reopens when re-enabled if the disabled close was canceled** (browser; gap)
    Missing: `cancel()` on the close that `disabled` asked for, then enable again; the tooltip is open. Reading: `BrnTooltip.ngOnChanges` calls `api.close()` once, the reason is `imperative-action` and not `disabled`, and nothing looks at `disabled` again while it stays true.
24. `tt-24` **does not report the open completion again when it toggles on a kept-mounted open tooltip** (browser; gap)
    Missing: `[open]="true"` with `keepMounted`, `disabled` on and off; `openChangeComplete` does not fire again.
25. `tt-25` **does not throw error when combined with defaultOpen** (browser; gap)
    Missing: `defaultOpen` with `disabled`. Ran: no error, but ours renders the tooltip open; Base UI keeps it closed. `ngOnChanges` of `brnTooltip` calls `close()` before the default open has happened.
26. `tt-26` **marks the trigger as disabled when the root is disabled** (browser; covered)
    brain: "does not open while disabled, and closes when it becomes disabled".
27. `tt-27` **keeps the tooltip disabled when the root is disabled and the trigger opts back in** (browser; gap)
    Missing: `disabled` on `brnTooltip` and `[disabled]="false"` on the trigger; still marked and still closed, and `openChange` never fires.

### prop: disableHoverablePopup

28. `tt-28` **applies pointer-events: none to the positioner when `disableHoverablePopup = true`** (browser; missing feature)
    No `disableHoverablePopup`: the tooltip can always be hovered.
29. `tt-29` **does not apply pointer-events: none to the positioner when `disableHoverablePopup = false`** (browser; missing feature)
    As the line above; without the input there is nothing to switch.

### prop: trackCursorAxis

30. `tt-30` **makes the positioner inert when tracking both axes** (browser; missing feature)
    No `trackCursorAxis`: the tooltip is always placed against the trigger or the anchor.
31. `tt-31` **keeps the positioner hoverable when tracking a single axis** (browser; missing feature)
    No `trackCursorAxis`: the tooltip is always placed against the trigger or the anchor.

### instant animations

32. `tt-32` **marks the popup as instant when opened by focus, but not when opened by hover** (browser; missing feature)
    No `data-instant`, and no focus reason. Ran: a focus open is reported as `trigger-hover`.

### BaseUIChangeEventDetails

33. `tt-33` **allowPropagation() prevents stopPropagation on Escape while still closing** (browser; missing feature)
    No `allowPropagation()` on the change details.

### dismissal

34. `tt-34` **should close when Escape is pressed** (browser; covered)
    brain: "closes on Escape". Ours is opened by hover, Base UI's by `defaultOpen`.
35. `tt-35` **should not open when the trigger was clicked before delay duration** (browser; covered)
    brain: "cancels a pending open when the trigger is pressed first".
36. `tt-36` **should not open when the trigger receives pointerdown before delay duration** (browser; gap)
    Missing: `pointerdown` during the delay. The brain test sends `click` only; both events run the same handler.
37. `tt-37` **should open when the trigger was clicked before delay duration and closeOnClick is false** (browser; gap)
    Missing: `[closeOnClick]="false"`, a click during the delay, and the tooltip still opens. The brain test clicks an open tooltip.
38. `tt-38` **should close when the trigger is clicked after delay duration** (browser; covered)
    e2e: "opens on keyboard focus and closes when the trigger is pressed". The click there comes from Enter on a tooltip opened by focus. The brain test "closes when the trigger is pressed" sends `pointerdown`, not `click`.
39. `tt-39` **should not close when the trigger is clicked after delay duration and closeOnClick is false** (browser; covered)
    brain: "stays open on a press when closeOnClick is off".
40. `tt-40` **reopens on hover after the trigger is clicked closed** (browser; gap)
    Missing: hover open, click, then a new `pointerenter` opens it again after the delay. Base UI re-enters with mouse events only; ours needs a `pointerenter`. Ran: the click close is reported as `trigger-hover`, Base UI reports `trigger-press`.

### preventUnmountOnClose() with a handle

41. `tt-41` **unmounts on a normal close after a prevented close and initially open remount** (browser; missing feature)
    Needs `preventUnmountOnClose()`.

### cursor tracking

42. `tt-42` **tracks the cursor on the first delayed hover when trackCursorAxis is x** (browser; missing feature)
    No `trackCursorAxis`: the tooltip is always placed against the trigger or the anchor.
43. `tt-43` **stops tracking the cursor after trackCursorAxis is disabled while closed** (browser; missing feature)
    No `trackCursorAxis`: the tooltip is always placed against the trigger or the anchor.
44. `tt-44` **updates the tracked cursor position after closing and reopening** (browser; missing feature)
    No `trackCursorAxis`: the tooltip is always placed against the trigger or the anchor.
45. `tt-45` **anchors a reopen without a pointer to the last cursor position** (browser; missing feature)
    No `trackCursorAxis`: the tooltip is always placed against the trigger or the anchor.
46. `tt-46` **keeps following the cursor while a kept-mounted tooltip is closed** (browser; missing feature)
    No `trackCursorAxis`: the tooltip is always placed against the trigger or the anchor.

### hoverable popup

47. `tt-47` **survives the trip from the trigger to the popup, then closes after leaving it** (browser; gap)
    The first half is the brain test "stays open while the pointer is on the tooltip". Missing: the pointer then leaves the tooltip for the page and it closes. The e2e hover card test does both halves for the hover card.
48. `tt-48` **closes on that same trip when `disableHoverablePopup` is set** (browser; missing feature)
    No `disableHoverablePopup`.

### several tooltips

49. `tt-49` **keeps the tooltip open when moving across spaced triggers without a closeDelay** (browser; gap)
    Missing: three triggers of one handle with a gap between them, the pointer moves along them, the tooltip is visible on each. Reading, not run: ours may close in the gap and open again on the next trigger, since the close delay is 0.
50. `tt-50` **closes a tooltip that is still open when another tooltip in the group opens** (browser; gap)
    Missing: tooltip one has a long close delay, the pointer goes to tooltip two, tooltip one closes with reason `none`. Ran: both stay open; nothing in `BrnTooltipGroup` closes the other tooltip.

### close requests

51. `tt-51` **reports the active trigger for an Escape close** (browser; gap)
    Missing: `defaultOpen` with one trigger, Escape, the change details name that trigger. Ran: ours reports `null`, because `defaultOpen` without `defaultTriggerId` has no owner trigger. For a hover open the engine reports the trigger (popover trace detached-conformance-3).

### hover changes

52. `tt-52` **reopens immediately when re-hovering the trigger during its close transition** (model + browser; shared root-20)
    Both the model test and the browser test of the popover carry root-20. No tooltip test has an exit animation.

### nested tooltips

A tooltip whose trigger sits inside the trigger of another tooltip. Base UI lets only the innermost hovered trigger open, and opens the outer one again when the pointer goes back to its own area. We have none of that; the lines marked gap are the ones that need no such logic.

53. `tt-53` **should not open the outer tooltip when hovering over a nested tooltip trigger** (browser; missing feature)
    No handling of a trigger inside another trigger. Ran: hovering the inner trigger opens both tooltips, because `pointerenter` reaches both triggers.
54. `tt-54` **should not open the outer tooltip when moving between sibling nested triggers** (browser; missing feature)
55. `tt-55` **should not open ancestor tooltips when hovering over a third-level nested trigger** (browser; missing feature)
56. `tt-56` **should open the outer tooltip when moving from a nested trigger to the parent area with zero delay** (browser; missing feature)
57. `tt-57` **should not open a disabled outer tooltip when moving from a nested trigger to the parent area with zero delay** (browser; gap)
    Missing: a disabled outer tooltip stays closed while the pointer moves between the inner trigger and the outer area.
58. `tt-58` **should reopen the delayed outer tooltip when moving from a nested trigger to the parent area** (browser; missing feature)
59. `tt-59` **should not re-announce an open outer tooltip when the pending reopen fires** (browser; missing feature)
60. `tt-60` **should support nested triggers inside a detached parent trigger** (browser; missing feature)
61. `tt-61` **should not reopen the outer tooltip when rapidly moving back to a nested trigger** (browser; missing feature)
62. `tt-62` **should not reopen the outer tooltip when hovering the nested tooltip popup** (browser; missing feature)
63. `tt-63` **should cancel the pending parent reopen when the pointer leaves the parent trigger** (browser; missing feature)
64. `tt-64` **should not open the outer tooltip when the pointer moves onto a nested trigger before the delay expires** (browser; missing feature)
65. `tt-65` **should restart the parent delay when moving from a nested trigger to the parent area** (browser; missing feature)
66. `tt-66` **should close the outer tooltip when the pointer moves from outer area onto a nested trigger** (browser; missing feature)
67. `tt-67` **should keep a focus-opened outer tooltip open when hovering over a nested trigger** (browser; missing feature)
68. `tt-68` **should keep a controlled-open outer tooltip open when hovering over a nested trigger** (browser; gap)
    Missing: the outer tooltip has `[open]="true"`; hovering the inner trigger opens the inner one and the outer one stays.
69. `tt-69` **should not open the outer tooltip when focusing a nested tooltip trigger** (browser; gap)
    Missing: keyboard focus on the inner trigger opens only the inner tooltip. Ran: that is what ours does, `focus` does not reach the outer trigger.
70. `tt-70` **should close a focus-opened inner tooltip when the inner trigger loses focus** (browser; gap)
    Missing: focus moves from the inner trigger to another button inside the outer trigger; the inner tooltip closes.
71. `tt-71` **should allow the parent tooltip to open when a nested trigger is disabled** (browser; gap)
    Missing: the inner trigger is disabled; hovering it opens the outer tooltip only.
72. `tt-72` **should not open the outer tooltip when hovering over a nested trigger inside a shadow root** (browser; missing feature)
73. `tt-73` **falls back to the event target when the composed path is empty** (browser; missing feature)
74. `tt-74` **should open the outer tooltip when hovering over the non-nested area** (browser; gap)
    Missing: the pointer enters the outer trigger outside the inner one; only the outer tooltip opens.
75. `tt-75` **should not reopen the outer tooltip via the local reopen path for touch pointers** (browser; missing feature)
76. `tt-76` **should allow mouse hover after leaving a touch interaction** (browser; missing feature)
77. `tt-77` **should not open the outer tooltip when moving from the outer popup to a nested trigger** (browser; missing feature)
78. `tt-78` **should suppress the safePolygon-driven open while a nested trigger is hovered** (browser; missing feature)
79. `tt-79` **should support nested triggers with a Provider delay={0}** (browser; missing feature)
    All lines marked missing feature in this block: the rule that the innermost hovered trigger wins.

## TooltipRoot.detached-triggers.test.tsx

### does not re-render inactive triggers

Base UI counts React renders of a third trigger. The Angular counterpart is that the third trigger's attributes never change. No tooltip test has a third trigger.

1. `tt-80` **when opened and closed imperatively** (browser; gap)
   Missing: `handle.open(id)` and `handle.close()` twice; the trigger gets and loses `data-popup-open`, the bystander's attributes do not change.
2. `tt-81` **when the popup moves to another trigger** (browser; gap)
   Missing: `handle.open('trigger-1')` then `handle.open('trigger-2')` moves `data-popup-open`; bystander unchanged.
3. `tt-82` **when focus opens and closes the popup** (browser; gap)
   Missing: focus and blur on a detached trigger, twice; bystander unchanged.
4. `tt-83` **when hover opens and closes the popup** (browser; gap)
   Missing: hover trigger 1, move to trigger 2, leave; bystander unchanged.

### cursor tracking

5. `tt-84` **closes a cursor-tracking tooltip when an inactive trigger is pressed** (browser; missing feature)
   No `trackCursorAxis`: the tooltip is always placed against the trigger or the anchor. Reading: a press on a trigger only sends `hover-leave`, which does not close a tooltip opened by `handle.open()`.

### multiple triggers within Root

6. `tt-85` **hands off open state and payload to a trigger with its own DOM id while open** (browser; gap)
   Missing: two triggers with payloads inside one tooltip, focus the first, then the second; the content shows the second payload and the second trigger has `data-popup-open`. Ran: on the focus move ours closes and does not open for the second trigger (changes: open, close). Ran also: the payload of a trigger inside the tooltip never reaches the content, the portal reads the payload from a handle only.
7. `tt-86` **should close when the active trigger unmounts** (browser; gap)
   Missing: `defaultOpen` with `defaultTriggerId`, that trigger is removed, the tooltip closes and no other trigger is marked. Ran: ours stays open and reports nothing; the trigger's `ngOnDestroy` sends `hover-leave`, which an open that no hover started ignores.
8. `tt-87` **should remain open when the active trigger unmount close is canceled** (browser; gap)
   Missing: the same, with `cancel()` on the close request; the tooltip stays open with the old payload. Base UI reports reason `none`; ours would report `trigger-hover`, and only after a hover open.

### multiple detached triggers

9. `tt-88` **should close when focusing a disabled trigger while another trigger is open** (browser; gap)
   Missing: focus open on trigger 1, focus moves to a disabled trigger 2; the tooltip closes and trigger 2 is not marked. Reading: the blur of trigger 1 closes it.
10. `tt-89` **should close when the active detached trigger unmounts** (browser; gap)
    As "should close when the active trigger unmounts", with triggers outside the tooltip. Ran with a handle: ours stays open.
11. `tt-90` **should close when hovering a disabled trigger while another trigger is open** (browser; gap)
    Missing: hover trigger 1, move to a disabled trigger 2; the tooltip closes. Ran: it closes once the pointer has moved outside trigger 1 and the tooltip.
12. `tt-91` **should switch to a rendered disabled button trigger when trigger hover is enabled** (browser; gap)
    Missing: trigger 2 is a `<button disabled>` whose tooltip trigger is not disabled; hovering it shows its payload. Not checked whether the browser sends our `pointerenter` to a disabled button.

## TooltipProvider.test.tsx

Base UI's Provider is a component around a group of tooltips. Ours is `provideBrnTooltipConfig({ delay, closeDelay, timeout })`, read once through injection, with one `BrnTooltipGroup` for the whole application.

### prop: delay

1. `tt-92` **waits for the delay before showing the tooltip** (browser; gap)
   Missing: `provideBrnTooltipConfig({ delay })` and a trigger without `[delay]`; it opens after that delay and not before. Every tooltip test sets the delay on the trigger.
2. `tt-93` **respects delay=0** (browser; gap)
   Missing: `provideBrnTooltipConfig({ delay: 0 })`; the tooltip opens at once.
3. `tt-94` **respects trigger delay prop over provider delay prop** (browser; gap)
   Missing: a configured delay of 10 and `[delay]="100"` on the trigger; the trigger wins.

### prop: closeDelay

4. `tt-95` **waits for the closeDelay before hiding the tooltip** (browser; gap)
   Missing: `provideBrnTooltipConfig({ closeDelay })`; the tooltip is still there before the delay ends and gone after.
5. `tt-96` **uses the latest closeDelay after the prop updates** (browser; missing feature)
   The configuration is a plain object read at injection; it cannot change afterwards.

### prop: timeout

6. `tt-97` **opens an adjacent tooltip instantly while the group is active** (browser; covered)
   brain: "opens the next tooltip at once after one has just closed, and waits again later".
7. `tt-98` **respects a trigger delay over delay=0 outside the instant phase** (browser; gap)
   Missing: configured delay 0 and `[delay]="100"` on the triggers; the first hover waits 100ms, the neighbour opens at once, and after the timeout the wait is back.
8. `tt-99` **requires the full delay again once the timeout elapses** (browser; covered)
   brain: "opens the next tooltip at once after one has just closed, and waits again later".

## TooltipTrigger.test.tsx

1. `tt-100` **throws a descriptive error when rendered without a root or a handle** (browser; gap)
   Missing: a lone `brnTooltipTrigger` throws "brnTooltipTrigger must be placed inside an element with brnTooltip, or given a handle". The tooltip has its own check; popover trace trigger-2 tests the popover's.
2. `tt-101` **removes `data-popup-open` as soon as `open` becomes false** (browser; gap)
   Base UI keeps the popup with `preventUnmountOnClose()`; an exit animation does the same for us. Missing: with an exit animation, the trigger loses `data-popup-open` and `aria-describedby` when the close starts. No tooltip test reads `data-popup-open` at all.
3. `tt-102` **opens when the rendered trigger element has its own id** (browser; covered)
   e2e: "opens on the ${side} with its arrow pointing at the trigger". The story triggers have their own `id`. `data-popup-open` is not checked there.
4. `tt-103` **opens on delayed hover when rendered as a disabled toolbar button** (browser; gap)
   Missing: a trigger with `aria-disabled="true"` still opens its tooltip on hover.

### once the tooltip has unmounted

5. `tt-104` **stays closed when focus returns to the trigger after leaving the window** (browser; gap)
   Missing: focus open, Escape, blur and focus events as on a window switch; the tooltip stays closed. Ran: ours opens again, because every `focus` event on a `:focus-visible` trigger opens it.
6. `tt-105` **does not request an open when its previously active trigger is hovered while the tooltip is open without a trigger** (browser; gap)
   Missing: the parent sets `[open]` with no trigger, the pointer rests on a trigger; `openChange` does not fire.

## TooltipPopup.test.tsx

1. `tt-106` **should render the children** (browser; gap)
   Missing: any test that reads the text of the tooltip. The tests check that the element is there, its role and its attributes.

## TooltipPositioner.test.tsx

We have no Positioner part: `brnTooltipContent` positions itself, and `side` is an input of `brnTooltip`.

1. `tt-107` **uses the side prop over the default** (browser; covered)
   helm: "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap". e2e: "opens on the ${side} with its arrow pointing at the trigger".
2. `tt-108` **throws a descriptive error when rendered outside <Tooltip.Root>** (browser; gap)
   Missing: a lone `brnTooltipContent` throws "brnTooltipContent must be placed inside an element with brnTooltip".

## TooltipArrow.test.tsx

1. `tt-109` **is hidden from assistive technology and mirrors the resolved side** (browser; gap)
   The helm test checks `data-side` on the arrow. Missing: `aria-hidden="true"` on `brnTooltipArrow`. Reading: the arrow gets no `data-open`. The popover test "sits under the trigger centre, hidden from screen readers, and follows the side" claims no trace.
2. `tt-110` **is marked uncentered when it cannot point at the anchor** (browser; gap)
   Missing: a tooltip shifted so far that the arrow cannot reach the trigger centre has `data-uncentered`. Base UI forces it with `arrowPadding`, which we do not have. The engine test "marks the arrow uncentered when the popup shifts too far for it to reach the anchor centre" claims no trace.
3. `tt-111` **is not marked uncentered when it can point at the anchor** (browser; gap)
   Missing: no `data-uncentered` on a centred arrow. The e2e side tests measure that the arrow is centred on the trigger and do not read the attribute.

## TooltipPortal.test.tsx

1. `tt-112` **renders the closed popup as hidden instead of unmounting it** (browser; gap)
   Missing: a `keepMounted` tooltip that was never opened is in the document and hidden. Popover trace conformance-31 checks `hidden` only after an open and a close.
2. `tt-113` **unmounts the closed popup by default** (browser; covered)
   brain: "opens above the trigger after the delay and describes it".

## TooltipViewport.test.tsx

1. `tt-114` **anchors the positioner from the far edge while it transitions** (browser; missing feature)
   No Viewport part.
2. `tt-115` **should mirror the instant animation type of the tooltip** (browser; missing feature)
   No Viewport part. No `data-instant` either.

## Shared suite: popupConformanceTests

Called from TooltipRoot.test.tsx with hover triggers and no popup role, so the suite's ARIA block does not run.

1. `tt-116` **dismisses after a composition is dropped without compositionend** (tree; shared conformance-1)
2. `tt-117` **preserves the popup for an IME Escape identified by isComposing or keyCode 229** (tree; shared conformance-2-3)
3. `tt-118` **opens the popup with the `open` prop** (model; shared conformance-4)
4. `tt-119` **reports every close request while `open={true}` keeps the popup open** (model; shared conformance-5)
5. `tt-120` **opens initially and remains uncontrolled** (model; shared conformance-6)
6. `tt-121` **is ignored when `open={false}` is passed** (browser; gap)
   Ours throws instead: "use either [open] (controlled) or defaultOpen (uncontrolled), not both". Missing: a test of that error on a tooltip. Popover trace conformance-7 has no test.
7. `tt-122` **is ignored when `open={true}` is passed, so Escape cannot close** (browser; gap)
   As the line above; popover trace conformance-8 has no test.
8. `tt-123` **is called with the new open state and the change details** (browser; covered)
   brain: "closes on Escape". It checks the reasons `trigger-hover` then `escape-key`. The trigger in the details is not checked there; popover trace conformance-9 checks it in the engine.
9. `tt-124` **keeps the popup closed when the open change is canceled** (browser; gap)
   Missing: `cancel()` on the hover open request keeps the tooltip closed and the trigger without `aria-describedby`. Popover trace conformance-10 has no test.
10. `tt-125` **is not called when the `close` action is called while closed** (model; shared conformance-11)
11. `tt-126` **is not called when the `close` action is called after the `open` prop opened and closed the popup** (model; shared conformance-12)
12. `tt-127` **is called when the `close` action is called while open** (model; shared conformance-13)
13. `tt-128` **cancels a pending hover open when the `close` action is called** (model; shared root-82)
14. `tt-129` **cancels a pending hover open when the `close` action is called while the popup is still mounted** (browser; missing feature)
    Needs `preventUnmountOnClose()`.
15. `tt-130` **reopens a popup that is still mounted once the hover delay ends without a `close` action** (browser; missing feature)
    Needs `preventUnmountOnClose()`.
16. `tt-131` **is not called when the pointer leaves the trigger before the hover delay ends** (browser; gap)
    Missing: enter, leave before the delay ends, wait; nothing opens and `openChange` never fires. The hover card has this test (pc-75), the tooltip only cancels with a press.
17. `tt-132` **opens once the hover delay ends without a `close` action** (browser; covered)
    brain: "opens above the trigger after the delay and describes it".
18. `tt-133` **closes normally after a canceled close that asked to keep the popup mounted** (browser; missing feature)
    Needs `preventUnmountOnClose()`.
19. `tt-134` **keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name** (browser; missing feature)
    Three variants. Needs `preventUnmountOnClose()`.
20. `tt-135` **onOpenChangeComplete is not called on mount when closed** (model; shared conformance-24)
21. `tt-136` **onOpenChangeComplete is called on open when there is no enter animation** (model; shared conformance-25)
22. `tt-137` **onOpenChangeComplete is called on close when there is no exit animation** (model; shared conformance-26)
23. `tt-138` **onOpenChangeComplete is not called on close when onOpenChange prevents unmounting after an await** (browser; missing feature)
    Needs `preventUnmountOnClose()`.
24. `tt-139` **onOpenChangeComplete is called on open once the enter animation finishes** (browser; shared conformance-28)
25. `tt-140` **onOpenChangeComplete is called on close once the exit animation finishes** (browser; shared conformance-29)
26. `tt-141` **removes the popup when there is no exit animation defined** (browser; covered)
    brain: "closes when the pointer leaves". brain: "closes on Escape".
27. `tt-142` **hides the kept-mounted popup once the exit animation finishes** (browser; shared conformance-31)

## Shared suite: detachedTriggersConformanceTests

Called from TooltipRoot.detached-triggers.test.tsx with hover and focus as the ways to open, no `aria-expanded`, and a throw for an unknown trigger id. The first block runs twice: triggers inside the root and triggers outside it. No tooltip test has more than one trigger per tooltip, a payload or a handle.

1. `tt-143` **opens with any trigger on $interaction and marks only that trigger as active** (browser; gap)
   Two variants: hover and focus. Missing: several triggers of one tooltip, each opened by hover and by keyboard focus; only that one has `data-popup-open` and `aria-describedby`.
2. `tt-144` **sets the payload of the active trigger and renders content based on it** (browser; gap)
   Missing: `createBrnTooltipHandle`, triggers with `[payload]`, and the content shows the payload of the hovered trigger. Popover trace detached-conformance-2 proves the engine side with presses.
3. `tt-145` **reports the trigger the popup was opened from for an Escape close** (model; shared detached-conformance-3)
4. `tt-146` **reports no trigger for a close once the trigger the popup was opened from has unmounted** (browser; gap)
   Missing: what the close details name after the opening trigger is removed. The tooltip closes a hover open when its trigger goes, so this differs from the popover's detached-conformance-4.
5. `tt-147` **reuses the popup DOM nodes when switching triggers** (browser; gap)
   Missing: the content element is the same node before and after a switch. Ran: on a switch by focus ours closes, so there is no node left to compare.
6. `tt-148` **marks the trigger matching a controlled `triggerId` as active** (browser; gap)
   Missing: `[open]` with `[triggerId]` puts `data-popup-open` and `aria-describedby` on that tooltip trigger. The attributes are the tooltip trigger's own code; popover trace detached-conformance-6 proves the engine side.
7. `tt-149` **opens initially with the payload of a non-first `defaultTriggerId`** (model + browser; shared detached-conformance-7)
8. `tt-150` **allows controlling the open state and active trigger programmatically** (model + browser; shared detached-conformance-8)
9. `tt-151` **keeps the trigger a controlled `triggerId` moved the popup to while it closes** (model; shared detached-conformance-9)
10. `tt-152` **does not leave an inline scale style on the popup after switching triggers** (browser; missing feature)
    No Viewport part.

### detached triggers only

11. `tt-153` **opens by trigger id with its payload and closes** (model + browser; shared detached-conformance-11)
    `createBrnTooltipHandle` is the popover's handle.
12. `tt-154` **throws when opened with an unregistered trigger id** (browser; shared detached-conformance-12)
13. `tt-155` **ignores imperative calls while no root is attached and follows the root across remounts** (model + browser; shared detached-conformance-14)
14. `tt-156` **drops a hover open pending when the root mounts and opens on the next hover** (browser; gap)
    Missing: hover a handle trigger before any tooltip uses the handle, create the tooltip, nothing opens; the next hover opens it.
15. `tt-157` **registers a detached trigger declared after the root** (browser; gap)
    Missing: a `brnTooltipTrigger` created after its tooltip opens it. Registration is the tooltip trigger's own code; popover trace detached-conformance-15 tests the popover trigger.
16. `tt-158` **keeps a detached trigger working $name** (browser; gap)
    Four variants. Two move the trigger in and out of wrappers. Missing: the trigger moves in and out of `@if` wrappers and still opens and closes the tooltip. The other two recreate the handle as React Fast Refresh does; our handle cannot change once set.

## Shared suite: viewportConformanceTests

Called from TooltipViewport.test.tsx. The Viewport part animates the content between triggers. We have no such part.

1. `tt-159` **renders children in the `current` container by default** (browser; missing feature)
2. `tt-160` **remounts the `current` container when the active trigger changes** (browser; missing feature)
3. `tt-161` **does not restart a transition when the active trigger remounts while closed and retained (strict: $strict)** (browser; missing feature)
4. `tt-162` **anchors the popup for side=$side in $direction mode** (browser; missing feature)
5. `tt-163` **creates morphing containers during transitions** (browser; missing feature)
6. `tt-164` **sets `data-activation-direction` from the previous to the new trigger** (browser; missing feature)
7. `tt-165` **creates morphing containers after a kept-mounted popup closes and reopens** (browser; missing feature)
8. `tt-166` **shows the latest content after rapid trigger changes** (browser; missing feature)
9. `tt-167` **keeps the latest transition active during rapid trigger changes** (browser; missing feature)
10. `tt-168` **cleans up the transition when a lagging payload remounts the current container** (browser; missing feature)
    All ten: the Viewport part.

## Shared suite: positionerConformanceTests

Called from TooltipPositioner.test.tsx with a Viewport, `top` as the default side and `popup` as the default collision avoidance.

1. `tt-169` **sideOffset: offsets the positioner when a number is specified** (browser; covered)
   helm: "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap". The 4px come from `hlm-tooltip`; no test binds `[sideOffset]`.
2. `tt-170` **alignOffset: offsets the positioner when a number is specified** (browser; gap)
   Missing: a tooltip with `[alignOffset]`. The engine test "moves away by sideOffset and along by alignOffset" in `positioning/brn-float.spec.ts` proves the maths and claims no trace.
3. `tt-171` **sideOffset and alignOffset: offsets the positioner when a function is specified** (browser; missing feature)
   Offsets are numbers only.
4. `tt-172` **reads $description inside the function** (browser; missing feature)
   Offset functions, and the logical sides `inline-start` and `inline-end`.
5. `tt-173` **rests exactly at collisionPadding from the colliding edge** (browser; gap)
   Missing: a tooltip near an edge with `[collisionPadding]`. The engine test "shifts inside the collision padding, unless alignment collisions are off" claims no trace.
6. `tt-174` **places the popup on the default side when it fits** (browser; covered)
   brain: "opens above the trigger after the delay and describes it". e2e: "opens on the ${side} with its arrow pointing at the trigger".
7. `tt-175` **uses the popup default when the prop is not set** (browser; gap)
   Missing: a tooltip that fits neither above nor below. Base UI moves it to the side. The hover card inventory says ours only flips to the opposite side; I did not check that again.
8. `tt-176` **uses the prop over the default** (browser; missing feature)
   No collision input on the tooltip; `sideCollision` and `alignCollision` come from `provideBrnPopoverConfig` only.
9. `tt-177` **uses top/left positioning with Viewport** (browser; missing feature)
   No Viewport part.
10. `tt-178` **updates positioning when Viewport mounts and unmounts** (browser; missing feature)
    No Viewport part.

# ng-primitives tooltip tests

## tooltip-primitive.test.ts

### roles & attributes

1. `ngtt-1` **should expose role="tooltip" on the tooltip element** (browser; covered)
   brain: "opens above the trigger after the delay and describes it". helm: "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap". e2e: "opens on the ${side} with its arrow pointing at the trigger".
2. `ngtt-2` **should set the data-placement attribute on the tooltip element** (browser; covered)
   brain: "opens above the trigger after the delay and describes it". We use Base UI's name, `data-side`.
3. `ngtt-3` **should set data-open on the trigger while the tooltip is open** (browser; gap)
   Ours is `data-popup-open`. Missing: the trigger has it while the tooltip is open and not before; no tooltip test reads it.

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

ng-primitives has one `disabled` input, on the trigger. We have one on `brnTooltip` and one on `brnTooltipTrigger`; only the first has a test.

16. `ngtt-16` **should not show tooltip on mouseenter when disabled** (browser; covered)
    brain: "does not open while disabled, and closes when it becomes disabled".
17. `ngtt-17` **should not show tooltip on focus when disabled** (browser; gap)
    Missing: keyboard focus on the trigger of a disabled tooltip opens nothing.
18. `ngtt-18` **should allow programmatic show() when disabled** (browser; gap)
    Missing: `api.open()` on a disabled tooltip. Not checked what ours does; Base UI keeps a disabled tooltip closed.
19. `ngtt-19` **should allow programmatic hide() when disabled** (browser; gap)
    Missing: `api.close()` on a disabled tooltip that was opened by code.
20. `ngtt-20` **should not hide tooltip on mouseleave when disabled (if shown programmatically)** (browser; gap)
    Missing: opened by code, the pointer leaves the trigger, still open. Reading: an open that no hover started ignores `hover-leave`.
21. `ngtt-21` **should not hide tooltip on blur when disabled (if shown programmatically)** (browser; gap)
    Missing: opened by code, the trigger loses focus, still open. Reading: blur sends the same `hover-leave`.
22. `ngtt-22` **should show when the pointer already rests on the trigger** (browser; gap)
    Missing: the pointer rests on a disabled trigger, the tooltip is enabled, it opens. Reading: ours stays closed until the pointer leaves and enters again; nothing looks at `:hover` when `disabled` goes off.
23. `ngtt-23` **should show when the trigger already has keyboard focus** (browser; gap)
    Missing: the same with keyboard focus. Reading: ours stays closed.
24. `ngtt-24` **should not show when the trigger has focus from a click and the pointer has left** (browser; gap)
    Missing: enabled while the trigger holds focus from a click; stays closed.
25. `ngtt-25` **should not show when neither the pointer nor focus is on the trigger** (browser; gap)
    Missing: enabled with nothing on the trigger; stays closed.
26. `ngtt-26` **should hide when the pointer leaves after the tooltip showed** (browser; gap)
    Missing: after the open of "should show when the pointer already rests on the trigger", the pointer leaves and it closes.

### interactive hover behavior

27. `ngtt-27` **should keep tooltip open when moving from trigger to content when hoverableContent=true** (browser; covered)
    brain: "stays open while the pointer is on the tooltip".
28. `ngtt-28` **should close when hoverableContent=false even if pointer enters tooltip content** (browser; missing feature)
    No `hoverableContent` switch: the tooltip can always be hovered. ng-primitives' default is off.
29. `ngtt-29` **should keep open while pointer stays in polygon bridge and close when leaving it** (browser; gap)
    Missing: with close delay 0, leave the trigger towards the tooltip and send pointer moves inside the gap; it stays open, and a move outside closes it. The brain test hands the pointer straight to the tooltip. The popover test "stays open while the pointer crosses the gap into the popup, and closes when it leaves the popup" does this for the popover and claims no trace.
30. `ngtt-30` **should close if pointer leaves trigger and does not move** (browser; missing feature)
    No idle timeout: after leaving the trigger, ours closes only on a later pointer move outside the box around trigger and tooltip.
31. `ngtt-31` **should close on blur even while hovering tooltip content** (browser; gap)
    Missing: focus open, the pointer enters the tooltip, the trigger loses focus; it closes.
32. `ngtt-32` **should use provider defaults and allow input override for hoverableContent** (browser; missing feature)
    No `hoverableContent`, in the configuration or as an input.

### useTextContent

33. `ngtt-33` **should show tooltip with trigger element text content when useTextContent is enabled** (browser; missing feature)
34. `ngtt-34` **should not show tooltip when useTextContent is enabled but trigger has no text content** (browser; missing feature)
35. `ngtt-35` **should prioritize tooltip template over useTextContent when both are provided** (browser; missing feature)
36. `ngtt-36` **should use global config for useTextContent when not specified on element** (browser; missing feature)
37. `ngtt-37` **should override global config when useTextContent is explicitly set to false** (browser; missing feature)
38. `ngtt-38` **should trim whitespace from text content** (browser; missing feature)
    All six: No `useTextContent`: the tooltip text is always the template.

### showOnOverflow

39. `ngtt-39` **should not show tooltip when showOnOverflow is true and element is not overflowing** (browser; missing feature)
40. `ngtt-40` **should show tooltip when showOnOverflow is true and element is overflowing** (browser; missing feature)
41. `ngtt-41` **should not show tooltip when showOnOverflow is true, not overflowing, and triggered via focus** (browser; missing feature)
42. `ngtt-42` **should show tooltip when showOnOverflow is true, overflowing, and triggered via focus** (browser; missing feature)
43. `ngtt-43` **should not show the tooltip via show() when showOnOverflow is true and the element is not overflowing** (browser; missing feature)
44. `ngtt-44` **should show the tooltip via show() when showOnOverflow is true and the element is overflowing** (browser; missing feature)
45. `ngtt-45` **should re-evaluate overflow on every show attempt instead of relying on a stale measurement** (browser; missing feature)
46. `ngtt-46` **should report the measurement taken at the last show attempt** (browser; missing feature)
47. `ngtt-47` **should stay false while showOnOverflow is disabled, even when overflowing** (browser; missing feature)
    All nine: No `showOnOverflow`.

### cooldown

48. `ngtt-48` **should show a second tooltip instantly (data-instant) while another tooltip is active** (browser; gap)
    Missing: tooltip A is still open when the pointer enters B; B opens without its delay. The brain group test enters B after A has closed. ng-primitives does this by default, ours needs `provideBrnTooltipConfig`. We have no `data-instant`.

### container

49. `ngtt-49` **should attach the tooltip to a custom container when provided** (browser; missing feature)
    No container option; the tooltip is always appended to `<body>`.
50. `ngtt-50` **should render tooltip into updated container when [ngpTooltipTriggerContainer] changes between opens** (browser; missing feature)
    No container option.

### offset / flip / shift config

51. `ngtt-51` **should accept the offset input** (browser; gap)
    Missing: a tooltip with `[sideOffset]` bound. The helm test measures the 4px that `hlm-tooltip` sets in code.
52. `ngtt-52` **should accept the flip input** (browser; missing feature)
    No collision input on the tooltip; `sideCollision` comes from `provideBrnPopoverConfig` only.
53. `ngtt-53` **should accept the shift input** (browser; missing feature)
    As the line above, for `alignCollision`.

### nested tooltips

54. `ngtt-54` **should not error when tooltip triggers are nested** (browser; gap)
    Missing: a trigger inside another trigger, both disabled, the inner tooltip opened by code; one tooltip shows and nothing throws.
55. `ngtt-55` **should allow both nested tooltips to show independently** (browser; gap)
    Missing: the same, opening the outer and then the inner by code; two tooltips show.

### placements

56. `ngtt-56` **should support all 12 placements open simultaneously** (browser; gap)
    Missing: twelve tooltips, one per side and alignment, all open at once. The e2e side tests open the four sides one at a time; no tooltip test sets `align`.

### exit animation re-entry (issue #681)

57. `ngtt-57` **should cancel exit animation and reuse tooltip when hovering back during exit** (model + browser; shared root-20)
58. `ngtt-58` **should still hide normally after a cancelled exit animation** (browser; gap)
    Missing: after the re-entry of the line above, the pointer leaves again and the tooltip goes away once its exit animation ends.
59. `ngtt-59` **should show tooltip again after normal hide completes** (browser; gap)
    Missing: with an exit animation, hover, leave, wait for the removal, hover again; it opens. No tooltip test has an exit animation.

### anchor

60. `ngtt-60` **should position tooltip relative to anchor element when provided** (browser; shared ngp-37)
    `anchor` is an input of `brnTooltip`, passed straight to the popover.
61. `ngtt-61` **should fall back to trigger element when anchor is null** (browser; shared ngp-38)
62. `ngtt-62` **should accept anchor element input** (browser; shared ngp-37)
63. `ngtt-63` **should move a showing tooltip to a rebound anchor** (browser; shared ngp-39)

### position

64. `ngtt-64` **should accept position input for programmatic positioning** (browser; missing feature)
65. `ngtt-65` **should allow null position to use trigger element positioning** (browser; missing feature)
66. `ngtt-66` **should work with trackPosition for smooth updates** (browser; missing feature)
67. `ngtt-67` **should position tooltip at specified coordinates** (browser; missing feature)

### trackPosition

68. `ngtt-68` **should accept trackPosition attribute** (browser; missing feature)
69. `ngtt-69` **should use global config for trackPosition when not specified on element** (browser; missing feature)
    All six in `position` and `trackPosition`: No `position` input for fixed coordinates, and no `trackPosition`.

### scrollBehavior

70. `ngtt-70` **should not close tooltip on scroll when scrollBehavior is reposition** (browser; gap)
    Missing: an open tooltip stays open when a container scrolls. That is the default; the popover test "stays open when the page scrolls by default" claims no trace.
71. `ngtt-71` **should close tooltip on scroll when scrollBehavior is close** (browser; missing feature)
    `brnTooltip` does not pass the popover's `scrollBehavior` input on (popover trace ngp-60).
72. `ngtt-72` **should use global config for scrollBehavior** (browser; gap)
    Missing: `provideBrnPopoverConfig({ scrollBehavior: 'close' })` around a tooltip; a scroll closes it. Not checked that the tooltip reads the popover configuration. The popover test "closes on scroll when only the config asks for it" claims no trace.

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
2. `ngtt-80` **should accept the padding input** (browser; missing feature)
   No padding input on `brnTooltipArrow`.

## tooltip-config.test.ts

1. `ngtt-81` **should include interactive tooltip defaults** (browser; missing feature)
   The test reads `hoverableContent` from the configuration; we have no such setting.
2. `ngtt-82` **should merge interactive tooltip values from provider config** (browser; missing feature)
   As the line above. `provideBrnTooltipConfig` merges `delay`, `closeDelay` and `timeout`; see the Base UI Provider lines for those.

## tooltip-focus.test.ts

One button is a tooltip trigger and also opens a dialog, a popover or a menu. When that overlay closes, focus comes back to the button and the tooltip must stay closed. Ran: after an Escape close, a `focus` event on the still focused trigger opens ours again; every `focus` on a `:focus-visible` trigger does.

1. `ngtt-83` **opens when the user tabs onto the trigger** (browser; covered)
   brain: "opens at once on keyboard focus and closes on blur, without moving focus". e2e: "opens on keyboard focus and closes when the trigger is pressed".
2. `ngtt-84` **stays closed when a dialog closed with Escape hands focus back** (browser; gap)
   Missing: a button with `brnTooltipTrigger` that opens a dialog; Escape closes the dialog, focus returns, no tooltip.
3. `ngtt-85` **stays closed when a dialog closed with its close button hands focus back** (browser; gap)
   Missing: the same with the dialog's close button and the pointer moved away.
4. `ngtt-86` **stays closed when a popover closed with Escape hands focus back** (browser; gap)
   Missing: the same with a popover.
5. `ngtt-87` **stays closed when a menu closed with Escape hands focus back** (browser; gap)
   Missing: the same with a menu.
6. `ngtt-88` **stays closed when a mouse pick from a menu hands focus back** (browser; gap)
   Missing: the menu is opened by keyboard and an item is clicked.
7. `ngtt-89` **stays closed when a popover whose content is cleared hands focus back** (browser; gap)
   Missing: the popover content is removed while it holds focus.
8. `ngtt-90` **opens on programmatic focus, as when a screen reader moves focus with no keydown** (browser; gap)
   Missing: `trigger.focus()` with no key press opens the tooltip. Ran: it opens (the trigger matches `:focus-visible`).
9. `ngtt-91` **stays closed when re-enabled on focus a popover handed back while it was disabled** (browser; gap)
   Missing: the tooltip is disabled, a popover hands focus back to the trigger, the tooltip is enabled; nothing opens.
10. `ngtt-92` **opens when re-enabled on focus the user tabbed to while it was disabled** (browser; gap)
    Missing: the user tabs to the trigger of a disabled tooltip, it is enabled, it opens. Reading: ours stays closed.

## tooltip-overflow-scale.test.ts

1. `ngtt-93` **should not force a layout read per trigger while rendering** (browser; missing feature)
   No `showOnOverflow`.
2. `ngtt-94` **should not construct a ResizeObserver or MutationObserver while rendering** (browser; missing feature)
   No `showOnOverflow`.

## tooltip-wrapper.test.ts

A wrapper directive that has the trigger as a host directive and configures it in its constructor. `hlm-tooltip` does that with `injectBrnPopover({ sideOffset: () => 4 })`.

1. `ngtt-95` **should keep positioning set through the state in the wrapper constructor** (browser; covered)
   helm: "opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap". It checks the side passed through the wrapper and the gap the wrapper sets.
2. `ngtt-96` **should honour a tooltip config provided by the wrapper directive** (browser; gap)
   Missing: a wrapper directive that provides `provideBrnPopoverConfig({ scrollBehavior: 'close' })`; a scroll closes its tooltip.
3. `ngtt-97` **should expose the transform origin as a CSS variable on the tooltip** (browser; gap)
   Missing: `--transform-origin` on the tooltip names the edge facing the trigger. The engine test "writes the anchor size and grows the animation from the anchor" claims no trace.
4. `ngtt-98` **should remove the tooltip without its exit animation when the overlay is hidden immediately** (browser; missing feature)
   No way to close without the exit animation.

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
13. `tt-191` **throws a descriptive error when rendered outside <Tooltip.Positioner>** (TooltipPopup.test.tsx: we have no Positioner part, the content positions itself)
14. `tt-192` **throws a descriptive error when rendered outside <Tooltip.Portal>** (TooltipPositioner.test.tsx: we have no Positioner part)
15. `tt-193` **keeps the same trigger node from the first commit through open and close** (react-only: popupConformanceTests, React replacing a DOM node between renders)
16. `tt-194` **keeps the same trigger node when the `id` prop changes** (react-only: popupConformanceTests, React replacing a DOM node between renders)
17. `tt-195` **onOpenChangeComplete is called on open in the commit that mounts the popup** (react-only: popupConformanceTests, React commits)
18. `tt-196` **resolves a trigger still registered to the previous root during a transient overlap** (react-only: detachedTriggersConformanceTests, React mount order)
19. `tt-197` **passes the same state object while nothing it holds changes** (react-only: positionerConformanceTests, the state argument of a render prop)
20. `tt-198` **uses transform positioning without Viewport** (positionerConformanceTests: we always write `top` and `left`)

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

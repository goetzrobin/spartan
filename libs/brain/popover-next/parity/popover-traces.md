# Popover traces

Source: Base UI `packages/react/src/popover`, commit 37df60d (v1.10.0). Each Base UI test is listed once, with its layer:

- **model**: events into `next()`, expected state and commands out
- **tree**: the overlay tree (nesting, press paths, Escape)
- **browser**: needs real DOM, focus, layout or animation, on a test page
- **react-only**: tests React itself; out of the parity score, with the reason

Ids by source, read by `tools/parity` to split the score by library (any other prefix, such as `ng-<n>`, is our own):

- Base UI: ids `root-<n>`, `detached-<n>`, `trigger-<n>`, `popup-<n>`, `close-<n>`, `backdrop-<n>`, `title-<n>`, `transition-<n>`, `positioner-<n>`, `conformance-<n>`, `detached-conformance-<n>`, `viewport-conformance-<n>`, `description-<n>`, `positioner-conformance-<n>`, `dismiss-conformance-<n>`, `focus-conformance-<n>`, `portal-conformance-<n>`, and from `packages/react/src/utils/popups/focus` (commit c89b313) `ffm-<n>`.
- ng-primitives: ids `ngp-<n>`.
- 1.x tests of the popover, commit 2e76e127. Ids `old-pop-<n>`.

Notation: `state —event→ state [commands]`. `T`, `T2` are triggers. Times in ms come from the injected clock.
Tests inside `describe.for` run for contained, detached and multiple detached triggers; the trace is written once and runs for each.

## PopoverRoot.test.tsx

### closing before the popup attaches

1. `root-1` **waits for the closing animation once the popup attaches** (browser + model)
   controlled, `open` true at start, then the parent sets false before the first render finishes.
   `open{program, entering}` —open-input(false)→ `closing{program}` (no `emit-change-complete` yet) —exit-finished→ `closed` [emit-change-complete(false), unmount-view].
   Browser half: the popup carries `data-ending-style` and the exit animation runs before removal.
2. `root-2` **unmounts the popup when a layout effect closes it on mount** (model + browser)
   Same, with no animation: exit-finished arrives on the next frame. Angular form: the parent sets `open` false in its own `ngOnInit`.
3. `root-3` **unmounts the popup when a layout effect closes it right after a press opens it** (model)
   controlled: `closed` —trigger-press(T, mouse)→ `closed{openRequested T}` [request-change(open)] —open-input(true)→ `open{T press}` —open-input(false)→ `closing{program}` —exit-finished→ `closed` [emit-change-complete(false), unmount-view].

### hover intent across opens

4. `root-4` **closes a later hover open on leave after a press inside an earlier one** (model)
   `closed` —trigger-pointer-enter(T)→ [start-timer(hover-open, 0)] —timer(hover-open)→ `open{T hover}` —popup-press→ `open{stuck}` —trigger-pointer-leave(T)→ still open —escape→ `closing{escape}` —exit-finished→ `closed`
   then —trigger-pointer-enter(T)→ … —timer→ `open{T hover}` —trigger-pointer-leave(T)→ [start-timer(hover-close, 0)] —timer(hover-close)→ `closing{hover-leave}`.
   Point: being stuck does not carry over to the next open.
   **Model gap: `popup-press` event** (a press inside the popup makes a hover-open stick).
1. `root-88` **closes on leave when hovering another trigger takes over a click-opened popup** (browser; covered)
   brn-popover-hover-takeover.spec.ts: the same title.
   New upstream since 315eba7. (with multiple triggers)
1. `root-89` **does not move back to a clicked trigger when its pending hover delay elapses after another trigger takes over** (browser; gap)
   New upstream since 315eba7. (with multiple triggers)
1. `root-90` **keeps a click-opened popup open when the pointer leaves its trigger** (browser; covered)
   brn-popover-hover-takeover.spec.ts: the same title.
   New upstream since 315eba7. (with multiple triggers)

### shared popup conformance suite

5. `popupConformanceTests(...)`: shared Base UI suite, read separately (see below).

### when using contained / detached / multiple detached triggers

6. `root-6` **should render the children** (browser)
7. `root-7` **should close when the anchor is clicked twice** (model)
   `closed` —trigger-press(T)→ `open{T press}` —trigger-press(T)→ `closing{trigger-press}`.
8. `root-8` **rewires dismiss interactions after closing and reopening** (model + tree)
   non-modal: press opens, escape closes, press opens again, outside-press closes. The tree must re-register the popover on every open (enter-tree / leave-tree commands).
9. `root-9` **controlled: should call onChange when the open state changes** (model)
   Two requests, each reporting the current value first: request-change(open) while closed, request-change(close) while open.
10. `root-10` **unmounts on a normal close after preventUnmountOnClose and external reopen** (model)
    `open{T press}` —trigger-press(T)→ request-change(close), consumer holds removal → `closing{trigger-press, exit: hold}`; trigger loses `data-popup-open`, content stays —program-open→ `open{program}` —trigger-press(T)→ `closing` —exit-finished→ `closed` [unmount-view]. Holding applies to one close only.
11. `root-11` **does not close after hovering out of a popup opened externally** (model)
    `open{program}` —popup-pointer-enter, popup-pointer-leave→ still open. Only a hover-open closes on leave.
12. `root-12` **closes after hovering out of a popup opened by its trigger** (model)
    `open{T hover}` —popup-pointer-enter→ —popup-pointer-leave→ `closing{hover-leave}` (closeDelay 0).
13. `root-13` **cleans up the safe polygon handler after a hover-opened popup becomes click-sticky** (model + browser)
    `open{T hover impatient}` —hover-cross(from T)→ `open{T hover crossing}` [track-hover-exit] —trigger-press(T)→ `open{stuck}` [stop-hover-exit-tracking].
    The model owns the tracking: leaving a trigger or popup toward the popup is a `hover-cross` event, the model answers with `track-hover-exit`, and records it in the open mode: the hovering `crossing` phase (which keeps its patience: `impatient`, `held` or `patient`), or `exit: 'tracked'` on a pinned mode. The crossing phase also holds Base UI's `safePolygon` aim (`brn-popover-aim.ts`): `hover-aim` events from the glue say whether the pointer is in the trough between trigger and popup or in the triangle beside it; the triangle starts the 40 ms `hover-intent` timer, the trough or a new move cancels or restarts it, and a pointer slower than 0.1 px/ms in the triangle closes at once. Every step that leaves a tracked state ends with `stop-hover-exit-tracking`, a close by Escape from a pinned popup included; the pointer reaching the popup or a trigger (`hover-enter`) or leaving the corridor (`hover-leave`) untracks first. The hover glue never stops the tracking on its own. Browser half: the document `pointermove` listener is removed when the press makes the popup sticky, and the glue keeps it until the model says stop.

### nested menu interactions

14. `root-14` **keeps the popover open when a nested menu opens via Enter using a shared container** (browser)
15. `root-15` **keeps the popover open when a nested menu opens via pointer using a shared container** (browser)
    A menu-next menu inside the popover, both moved into the same `<dialog open>` with `container` on `*brnPopoverPortal` and on `*brnMenuPortal` (Base UI's `Menu.Portal` has `container` too; `brnMenuPortalContainer` forwards to the popover portal's input). Pressing inside the menu is inside a child in the overlay tree, not outside. The spec lives in helm popover-next (`hlm-popover-menu.spec.ts`), which may import both brain entries; a spec in brain popover-next importing menu-next would be an import cycle.
16. `root-91` **keeps the popover content tabbable after closing a nested menu with $name using a shared container** (browser; covered)
    helm (`hlm-popover-families.spec.ts`): the same title.
    New upstream since 315eba7.

### prop: defaultOpen

16. `root-16` **remains uncontrolled, so a trigger click closes it** (model)
    start `open{program}` from `defaultOpen` —trigger-press(T)→ `closing{trigger-press}`.
17. `root-17` **does not close after hovering out of a popup opened without trigger hover** (model)
    start `open{program}` —popup-pointer-enter, popup-pointer-leave→ still open.

### prop: delay / closeDelay

18. `root-18` **should open after delay with rest type by default** (model)
    —trigger-pointer-enter(T)→ [start-timer(hover-open, 100)] at 99 ms still `closed` —timer(hover-open)→ `open{T hover}`. "Rest": the timer restarts on pointer movement over the trigger.
    **Model gap: `trigger-pointer-move` restarts the open timer.**
19. `root-19` **should close after delay** (model)
    `open{T hover}` —trigger-pointer-leave→ [start-timer(hover-close, 100)] at 50 ms still open —timer(hover-close)→ `closing{hover-leave}`.

### hover close transitions

20. `root-20` **reopens immediately when re-hovering the trigger during a hover close transition** (model + browser)
    `closing{hover-leave}` —trigger-pointer-enter(T)→ `open{T hover}` at once, no open delay; the popup shows `data-open`, never `data-closed`.

### change event details

21. `root-21` **cancel() prevents closing from a close press without changing the trigger** (model)
    `open{T press}` —close-press→ request-change(close, reason close-press, trigger T), cancelled → state unchanged, owner still T.
22. `root-22` **unmounts on a later normal close after a preventUnmountOnClose cycle and reopen** (model)
    Uncontrolled version of 10: held close, trigger-press reopens, next close unmounts.

### focus management

23. `root-23` **focuses the trigger after the popover is closed but not unmounted** (model + browser)
    keepMounted: `open{T press}` —close-press→ `closing` [focus(trigger)] —exit-finished→ `closed` [hide-view].
24. `root-24` **restores temporarily disabled focus before focusing a reopened keepMounted popover** (model + browser)
    After a tab-out close, the kept view is hidden and inert. Reopen: `show-view` must come before `focus(popup-initial)` in the command list, or focus lands nowhere.
    **Model: command order is part of the contract.** Rename `mount-view` to cover "show a kept view".
25. `root-25` **does not move focus to the popover when opened with hover** (model)
    —timer(hover-open)→ `open{T hover}` with no focus command.
26. `root-26` **does not change focus when opened with hover and closed** (model + browser)
    hover open, hover leave, close: no focus command at either step.

#### popup right after the only trigger

27. `root-27` **tabbing forward from the open popup moves focus to the element after the trigger** (model + browser)
    `open` —focus-guard(after-popup)→ `closing{focus-out}` [focus(after-trigger)].
28. `root-28` **closes a nested combobox popup when tabbing out of the popover** (tree + browser; waits for the combobox rewrite)
29. `root-29` **closes a nested combobox popup when tabbing backward to the trigger** (tree + browser; waits for the combobox rewrite)
30. `root-30` **tabbing backward from the popup moves focus to the trigger, then Tab goes back into the popup** (model + browser)
    `open` —focus-guard(before-popup)→ still open [focus(trigger)] —focus-guard(after-trigger)→ [focus(popup-initial)].
    **Model gap: guards on both sides of the trigger**, so `focus-guard` takes `before-trigger | after-trigger | before-popup | after-popup`.

#### focusable elements between the trigger and the popup

31. `root-31` **closes and moves focus before the trigger when tabbing backward from the focused trigger** (model + browser)
    `open` —focus-guard(before-trigger)→ `closing{focus-out}` [focus(before-trigger)].
32. `root-32` **moves focus to the element following the trigger when tabbing forward from the open popup** (model + browser): as 27.
33. `root-33` **tabbing backward from the popup reaches the trigger, Tab goes back into the popup** (model + browser): as 30.
34. `root-34` **tabbing backward from the trigger while open reaches the element before it** (model + browser): 30 then 31.

#### popup right before the only trigger

35. `root-35` **tabbing forward from the open popup moves focus after the trigger, skipping the popup** (browser): same traces as 27, different DOM order.
36. `root-36` **tabbing backward from the popup reaches the trigger, then Tab goes back into the popup** (browser): as 30.

### outside press with backdrops

37. `root-37` **user backdrop, mouse: closes on click, not on mousedown** (tree)
38. `root-38` **internal backdrop (`modal`): closes on click, not on mousedown** (tree)
    The tree sends `outside-press` on the click that completes a press, not on mousedown.
39. `root-39` **outside press inside the same shadow root closes, reporting the active trigger** (tree)
40. `root-40` **outside press outside the shadow root closes, reporting the active trigger** (tree)
    request-change carries reason `outside-press` and trigger T.
    `root-39` and `root-40` were removed upstream by 03fb4c0 (#6488); their successor is popupDismissConformanceTests "closes on a press on $name when rendered in a shadow root", which PopoverRoot.test.tsx calls.

### non-modal focus transitions

41. `root-41` **closes as soon as focus leaves the popup on pointer down outside** (model + browser)
    non-modal `open` —focus-out(to outside)→ `closing{focus-out}`, no focus command.
    The overlay tree reports focus that leaves on a pointer down at once, as Base UI does. It used to ignore focus moves during a press and wait for the click, which made such a close an outside press; a press on the popover's own trigger or inside a nested popup still moves focus within the popover's family and reports nothing. As in Base UI's FloatingFocusManager, focus that a press on any popover or dialog trigger moves there is not reported either. The tree finds those triggers by a dedicated marker, `data-brn-click-trigger`, set only by `brnPopoverTrigger` (and so by dialog-next's trigger), as Base UI's private `data-base-ui-click-trigger` is set only by its PopoverTrigger and DialogTrigger; other elements with `aria-haspopup="dialog"` do not count, so pressing another popover's trigger is still an outside press (ngp-45). Overlays that must stay open set `closeOnFocusOut` off, as Base UI's Dialog does with `disablePointerDismissal`. A press on a focusable element outside now closes with `focus-out`, as Base UI does in a browser; the outside-press tests press a non-focusable element, as Base UI's press the body.
42. `root-42` **tabbing out of a nested menu inside the popover moves focus to the next element** (tree + browser; waits for the menu rewrite)
    The menu closes, the popover stays open.
43. `root-43` **during the exit animation, tabbing forward from the trigger skips the closing popup** (model + browser)
    `closing` —focus-guard(after-trigger)→ [focus(after-trigger)], not into the popup.
44. `root-44` **no tabbable element elsewhere: tabbing out of the popup does not loop between guards** (browser)
45. `root-45` **no tabbable element elsewhere: shift-tabbing out of the trigger does not loop between guards** (browser)
    Both end closed with focus on the trigger, each guard focused at most once.
46. `root-92` **closes as soon as focus leaves the popup on pointer down outside after a nested trigger was pressed** (browser; covered)
    brn-popover-open-lifetime.spec.ts: the same title.
    New upstream since 315eba7.

### pointerdown removal

46. `root-46` **moves focus to the popup when a focused child is removed on pointerdown, and outside press still closes** (browser + model)
    `modal: 'trap-focus'`. The removed child's focus falls back to the popup; then `outside-press` → `closing{outside-press}`.

### actions: close() and unmount()

47. `root-47` **unmounts when `unmount` is called after a held close** (model)
    `closing{exit: hold}` —program-unmount→ `closed` [unmount-view, emit-change-complete(false)].
48. `root-48` **does not repeat completion when `unmount` is called after the automatic unmount** (model)
    `closed` —program-unmount→ no state change, no commands.
49. `root-49` **keeps the hold when a controlled close is applied in a React transition** (react-only: `startTransition`; the model side is 47)
50. `root-50` **ignores `unmount` while open** (model)
    `open` —program-unmount→ unchanged; no `entering` again, no completion.
51. `root-51` **`close` then `unmount` together** (model): `open` —program-close→ `closing{program, exit: hold}` —program-unmount→ `closed` [unmount-view, emit-change-complete(false)] once.
52. `root-52` **the same while controlled** (model): program-close → request-change(close) → open-input(false) with hold → `closing{exit: hold}` —program-unmount→ `closed`.
53. `root-53` **after `unmount` while open, a later close still unmounts** (model): 50 then a normal close; no leftover flag.
54. `root-54` **after `unmount` and a reopen in one batch, a later close still unmounts** (model)
    `closing{exit: hold}` —program-unmount→ `closed` [complete(false)]; consumer reopens → `open{program}` —trigger-press→ `closing` —exit-finished→ `closed` [complete(false)], two completions in total.
55. `root-55` **`unmount` twice completes once** (model): as 47 then 48.
56. `root-56` **`close` closes the popover** (model): `open` —program-close→ `closing{program}`.
57. `root-57` **clears the active trigger when `unmount` follows a controlled close** (model)
    `open{T1 press}` —open-input(false)→ `closing` —program-unmount→ `closed` —open-input(true), no request→ `open{program}`; T1 has `aria-expanded="false"`.
58. `root-58` **clears the active trigger when a part calls `unmount` while a controlled close renders, with a stuck animation** (react-only render timing; the model side is 57 during `closing`)
59. `root-93` **completes closing once when a popup descendant calls `unmount` in the commit that applies a pending `unmount`** (browser; react-only: packages/react/src/popover/root/PopoverRoot.test.tsx:2348, a layout effect of a popup descendant calls `unmount` in the React commit that applies a pending `unmount`. In Angular the view of the popup is destroyed at once, so nothing inside it is left to call it)
    New upstream since 315eba7. React-only by the owner's decision.
    New upstream since 315eba7.
60. `root-94` **completes closing once when a popup descendant calls `unmount` on a controlled close** (browser; covered)
    brn-popover-open-lifetime.spec.ts: the same title. A directive in the popup calls `unmount()` in `ngOnChanges`, the counterpart of the upstream layout effect.
    New upstream since 315eba7.
61. `root-95` **drops `unmount` when a controlled close is declined** (browser; covered)
    brn-popover-open-lifetime.spec.ts: the same title.
    New upstream since 315eba7.

### prop: modal

59. `root-59` **renders an internal backdrop when `true`** (browser)
    Title changed upstream in v1.10.0: "renders an internal backdrop when `true` and opened by $name".
60. `root-60` **with a Close part, focus guards sit only inside the popup** (browser + derived)
    Trapping is derived: `modal === true` and a Close part is registered.
61. `root-61` **without a Close part, the trigger keeps its guards and tabbing out closes** (model + browser)
    modal, no Close registered: `open` —focus-guard(after-popup)→ `closing{focus-out}` [focus(after-trigger)].
62. `root-62` **no internal backdrop when `false`** (browser)
63. `root-63` **a hover-open becomes modal once clicked** (model + derived)
    `open{T hover}` [start-timer(patient-click, 500)] —trigger-press at 499 ms→ `open{stuck}`; backdrop and scroll lock are derived from `modal` and `via` not being hover.
64. `root-64` **after an impatient click and a close press, hover reopens** (model)
    `open{stuck}` —close-press→ `closing` —exit-finished→ `closed` —trigger-pointer-enter→ [start-timer(hover-open, 100)] —timer→ `open{T hover}`.
    The patient-click rule: a press after the timer fires closes a hover-open; before it, the popup sticks.

### scroll locking (touch)

65. `root-65-66` **applies scroll lock when a touch-opened modal popup covers the viewport width** (browser; runs unmounted and kept mounted)
66. `root-67-68` **does not apply scroll lock when a touch-opened modal popup is narrower than the viewport** (browser; both variants)
    `lock-scroll` carries the input type; the runner decides from the popup's width for touch.

### nested popups

69. `root-69` **returns focus through nested programmatic popovers in close order** (model + browser)
    The tree only records the openers (`ngp-16`); which element gets focus is the popover's focus command, so the second half is a browser test.
    child opened by code from a button inside the parent: `open{program}` remembers the focused element; —close-press→ [focus(before-open)] = that button; then the parent's close-press → [focus(trigger)] = the parent trigger.
70. `root-70` **keeps the parent open when a press starts in the child and ends outside** (tree)
71. `root-71` **does not close when scrolling a nested combobox popup on touch** (tree + browser; waits for the combobox rewrite)
72. `root-72` **closes the child when clicking the parent popup** (tree): a press in the parent is outside for the child.
73. `root-73` **keeps the popover open when Escape closes a nested dialog after a backdrop press** (tree; waits for the dialog rewrite)
74. `root-74-75` **stays open when pressing inside, or submitting a form inside, a modal dialog opened after it** (tree; both variants; waits for the dialog rewrite)
    An overlay opened later counts as on top: presses inside it are not outside for earlier ones, even when it is not a child in the component tree.
75. `root-76` **closes when pressing inside a modal dialog opened before it** (tree)
    The earlier dialog is underneath: a press there is `outside-press` for the popover.

### preventUnmountOnClose()

77. `root-77` **does not leak from a cancelled close into a second close** (model)
    `open` —program-close→ request-change(close) held and cancelled → still `open`; second program-close without hold → `closing` —exit-finished→ `closed` [unmount-view]. A hold belongs to the change it was given for.
78. `root-78` **after a held close, destroying and recreating the root opened** (model)
    `closing{exit: hold}` —destroyed→ `destroyed` [unmount-view]; a new instance with defaultOpen starts `open{program}` and closes normally.
79. `root-96` **does not close again on focus out after the popup closed** (browser; covered)
    brn-popover-open-lifetime.spec.ts: the same title.
    New upstream since 315eba7.

### close requests

79. `root-79` **reports the active trigger for an outside press close** (model + browser)
    The tree only routes the press (`root-39`, `root-40`); the trigger in the change details comes from the popover, so the second half is a browser test.
    `open{T2 press}` —outside-press→ request-change(close, outside-press, trigger T2).
80. `root-80` **marks a close without a reason as a dismissal** (not applicable)
    Base UI's test calls the internal `store.setOpen` with an `undefined` reason through a cast. Every close in Spartan carries a reason (the handle's and the API's `close()` report `imperative-action`, which has no instant in Base UI's Popover either), so a reasonless close cannot be produced.

### data-instant with a controlled `open` prop

Base UI's Popover uses the press-popup rule (`getPressPopupInstantType`, plus `focus` for `focus-out`) and drops the instant when the `open` prop changes on its own. The model records how a close came (`by: request` with the pressing input, or `by: prop`), and `brnPopoverInstant(state, 'press-popup')` reads it. Base UI also sets `data-instant` on the Positioner and the Viewport. Here the portal creates the positioner (`[data-brn-popover-positioner]`) for anchored popups, and it carries the content's `data-instant` too.

85. `root-85` **keeps the instant type of a close request the parent accepts** (model + browser)
    controlled: keyboard press, accepted → `open` (`click`); escape → request; open-input(false) → `closing{escape, by request}` (`dismiss`).
86. `root-86` **drops the instant type of the open request when the prop closes the popup** (model + browser)
    `open{T keyboard}` (`click`) —open-input(false) with no request→ `closing{none, by prop}`: no `data-instant`.
87. `root-87` **drops the instant type of a dismissal when the prop reopens the popup** (model + browser)
    `closed{escape}` (`dismiss`) —open-input(true)→ `open{program}`: no `data-instant`.

### hover open after a dismissal

81. `root-81` **renders the open popup without the dismissal instant type** (model, derived)
    escape → `closed{lastReason escape}` (`data-instant="dismiss"`) —hover open→ `open{T hover}`: no `data-instant`. The last reason only shows while closed.
82. `root-82` **cancels a pending hover open when `close` is called** (model)
    `closed{hoverPending T}` —program-close→ `closed{hoverPending null}` [cancel-timer(hover-open)], no request-change.

### after a close from a trigger

83. `root-83` **closes when that trigger is pressed after a controlled open without a trigger** (model)
    controlled: T press opens and closes; then open-input(true) with no request → `open{program}` —trigger-press(T)→ request-change(close).
84. `root-84` **returns focus to that trigger when a later open started from the body** (model)
    T opened and closed it; later `open{program}` while focus is on the body; —escape→ [focus(T)].
    **Model gap: `closed` remembers the last trigger for this fallback**, separately from ownership (57 shows ownership must clear).

### dismissal across open sessions

1. `root-97` **ignores a mouse press from before a close and reopen through $name** (browser; covered)
   brn-popover-press-sessions.spec.ts: the same title.
   New upstream since 315eba7.
1. `root-98` **keeps a mouse press across an open call while already open** (browser; covered)
   brn-popover-press-sessions.spec.ts: the same title.
   New upstream since 315eba7.

### focus after an outside press

1. `root-99` **$name when the browser supports focus({ preventScroll }): $supported** (browser; gap)
   New upstream since 315eba7.

### nested popups from other families

1. `root-100` **closes on Escape after a nested menu that switched triggers has closed** (browser; covered)
   helm (`hlm-popover-families.spec.ts`): the same title.
   New upstream since 315eba7.
1. `root-101` **closes only a tooltip open inside it on the first Escape, and itself on the next** (browser; covered)
   helm (`hlm-popover-families.spec.ts`): the same title.
   New upstream since 315eba7.
1. `root-102` **currently closes a hover-opened popover when the pointer leaves it for a select popup opened inside it** (browser; covered)
   libs/helm/popover-next: helm-popover-select-hover.spec.ts: "currently closes a hover-opened popover when the pointer leaves it for a select popup opened inside it". Recorded difference, by the owner's decision ("ours stays open"): Base UI closes both, the title says so; ours keeps the popover open while the pointer is on the select or its backdrop, modal or not, opened by a press, a key or a click. The pointer on a nested overlay is a state of its own (`hovering`, phase `nested`, event `hover-nested`). The popover closes, and the select with it, once the pointer is on the page or leaves the window. After the select is dismissed it closes when the pointer moves on the page. It follows that a popover waits for an inner overlay to close (`useHoverPopupInteraction.mjs:61-80`) only when hover opened that one: with a select, or a popover opened by a key, the pointer on the page starts the close delay. brn-popover-nested-return.spec.ts: "known difference from Base UI (useHoverPopupInteraction.mjs:61-65 waits for any open one), decided with root-102: …".
   New upstream since 315eba7.
1. `root-103` **currently closes a hover-opened popover when the pointer leaves it for a tooltip popup opened inside it** (browser; covered)
   helm (`hlm-popover-hover-families.spec.ts`): the same title. Recorded difference, by the owner's decision: Base UI closes the popover (packages/react/src/popover/root/PopoverRoot.test.tsx:3756) and its test calls that current behaviour, not the desired one. It stays open: the tooltip popup counts as part of the popover it was opened in.
   New upstream since 315eba7.
1. `root-104` **currently closes the popover along with a hover-opened preview card inside it on Escape from the popover** (browser; covered)
   helm (`hlm-popover-hover-families.spec.ts`): the same title. Recorded difference, by the owner's decision: Base UI closes the popover (packages/react/src/popover/root/PopoverRoot.test.tsx:3707) and its test calls that current behaviour, not the desired one. The first Escape closes only the hover card, the next one the popover.
   New upstream since 315eba7.
1. `root-105` **keeps the popover open while pressing between the triggers of a nested menu** (browser; covered)
   helm (`hlm-popover-families.spec.ts`): the same title.
   New upstream since 315eba7.

### popup tree membership

1. `root-106` **closes a hover-opened popover on leave while a kept-mounted popover nested in it is closed** (browser; covered)
   brn-popover-nested-kept.spec.ts: the same title.
   New upstream since 315eba7.
1. `root-107` **closes on Escape after a nested popover closes once its portal unmounted while open** (browser; covered)
   brn-popover-nested-kept.spec.ts: the same title.
   New upstream since 315eba7.
1. `root-108` **closes on Escape and on an outside press while a kept-mounted popover nested in it is closed** (browser; covered)
   brn-popover-nested-kept.spec.ts: the same title.
   New upstream since 315eba7.
1. `root-109` **closes only a kept-mounted nested popover on Escape from the parent while it is open, then the parent** (browser; gap)
   New upstream since 315eba7.
1. `root-110` **keeps a hover-opened popover open when the pointer leaves it for an open popover nested in it** (browser; covered)
   brn-popover-nested-kept.spec.ts: the same title.
   New upstream since 315eba7.
1. `root-111` **knows its tree, node and parent from the first render, and registers its node under that id** (browser; react-only: packages/react/src/popover/root/PopoverRoot.test.tsx:3925, reads the tree ids from the React store during the first render)
   New upstream since 315eba7. Out of the total by the owner's decision.

### Summary for this file

Counted once per test, before the three-way `describe.for`:
83 tests plus the shared conformance suite. By first layer: model 53, tree 16, browser 12, react-only 2. Seven of them wait for the menu, combobox or dialog rewrite.

Model gaps found in the root file, now to add:

1. `popup-press` event (a press inside the popup makes a hover-open stick).
2. `trigger-pointer-move` restarts the open timer (rest delay).
3. commands to start and stop tracking the pointer's path from trigger to popup.
4. focus guards on both sides of the trigger: `before-trigger | after-trigger | before-popup | after-popup`.
5. `show-view` must come before focus moves in the command list.
6. `closed` keeps the last trigger for focus fallback, apart from ownership.
7. the `patient-click` timer decides whether a press on a hover-open closes it or makes it stick.
8. `open{program}` remembers the element focused before it opened.

## PopoverRoot.detached-triggers.test.tsx

Triggers outside the popover, linked through a handle, as `brnPopoverTriggerFor` does today.

1. `detached-1` **opens by trigger from a child's effect during the first render** (browser)
   Angular form: a child inside the popover calls `handle.open(T)` in its `ngOnInit`. The popover attaches its handle in its own `ngOnInit`, which runs before its children's, so the open reaches it: no warning, open, owned by T. The `*brnPopoverPortal` is created after that child, so its registration is reported as `portal-registered`, and an open popover answers with `mount-view` (mounting is idempotent, so a portal that already shows the view is unchanged); closed and closing popovers ignore it. The focus to return to is remembered once, by the `remember-focus` command of the opening step, not when the view mounts.
2. `detached-2` **hands off hover between detached triggers when a component keeps a stale ref** (react-only: React refs)
3. `detached-3` **keeps the registration when a stale-ref component swaps its element** (react-only: React refs)
4. `detached-4` **does not detach the consumer's ref when the handle attaches** (react-only: React refs)
5. `detachedTriggersConformanceTests(...)`: shared Base UI suite, read separately.

### does not re-render inactive triggers

Base UI counts React renders of a third trigger. That count is React-only. Each test also checks behavior, kept here as traces; the Angular counterpart of the render count is a browser test that the inactive trigger's attributes never change.

6. `detached-6` **a click opens and closes** (model): `closed` —trigger-press(T1)→ `open{T1}` —trigger-press(T1)→ `closing`; T3 untouched.
7. `detached-7` **a touch press opens and closes** (model): the same with input touch.
8. `detached-8` **a modal popup closes from the Close part** (model): `open{T1}` —close-press→ `closing`.
9. `detached-9` **the popup moves to another trigger** (model + browser)
   `open{T1 press}` —trigger-press(T2)→ `open{T2 press, switched from T1}`: T1 loses `aria-expanded="true"` and `data-pressed`; focus guards move from T1 to T2. —trigger-press(T2)→ `closing`.
10. `detached-10` **a hover opens the popup** (model): hover open, after the patient-click time a leave plus `handle.close()` closes it.
11. `detached-11` **a press takes over a hover-opened popup** (model): `open{T1 hover}` —trigger-press(T1)→ `open{stuck}` with `data-pressed`.

### after a prop-only reopen

12. `detached-12` **keeps the popup open when the last hovered trigger is pressed** (model)
    controlled: hover open on T1, patient window over, the parent closes it through `open` (`closing{by prop, keeps T1 hover}`), the parent reopens it → `open{T1 hover, held}` (its own phase: no patient-click timer runs, and it stays held until the next press), then a press on T1 sticks it (`pinned early-click`). Base UI's rule (PopoverStore, useClick): a close by the `open` prop alone does not clear the last open event, and the sticky flag is reset when the popup unmounts and only timed again by a hover open, so the reopened popup is still "opened by hover" and a press keeps it. A close the popover asked for (`by request`) clears it, as `dispatchOpenChange` does; a popup opened by a press closes on the press as usual.
13. `detached-13` **a virtual outside click closes a keyboard-reopened popup after a touch session** (tree)
    The input type from an earlier touch press must not stick: a keyboard-made click outside (detail 0) is an outside press.

### multiple triggers within Root

14. `detached-14` **returns focus to the active trigger when opened by code from body focus** (model)
    controlled with `triggerId` T2: open-input(true) → `open{program, trigger T2}` with focus on the body —close-press→ [focus(T2)].
15. `detached-15` **returns focus to the previous element when the trigger is removed while open** (model)
    The trigger is removed as it opens; the popup **stays open**: —trigger-removed(T)→ owner trigger cleared, still `open`. —close-press→ [focus(before-open)].
    **Model correction: removing the owning trigger does not close the popover.** `trigger-removed` comes out of `CloseReason`.

### multiple detached triggers: the trigger-change instant

After a hover moves the popup from one trigger to another, `data-instant="trigger-change"` stays on while it is open, so CSS can skip the move animation. These pin down when it must be gone:

16. `detached-16` **not on a hover close after switching** (model, derived)
17. `detached-17` **not on a Close-part close after switching** (model, derived)
18. `detached-18` **not after switching back to the first trigger and closing** (model, derived)
19. `detached-19` **not restored after a reopen on the same trigger** (model + browser)
20. `detached-20` **not on a parent-driven close after a switch, and not on the next open** (model, derived)
21. `detached-21` **not restored when a controlled close is applied late** (model + browser): while the close request waits for the parent, it is still `trigger-change`; once closing, it is gone.
22. `detached-22` **not restored after a hover close has started, even when the move animation ends later** (browser)
    Base UI restores `trigger-change` from a timer when the move animation ends, so a late restore can race a close. Here the instant is derived from the state: only `open` carries `switchedFrom`, and `closing` has no field it could come back from, so the race cannot happen. The test samples the attribute through the whole exit.
    **Model correction:** `open` keeps `switchedFrom: TriggerId | null` until it closes, for `data-instant`; the viewport's own animation is a separate, shorter flag.

### focus guards and positioning

23. `detached-23` **focus guards surround the active detached trigger, and the close reports it** (model + browser): request-change(close, trigger T2); guards gone after close.
24. `detached-24` **positioning stays on the trigger when other triggers are removed and the tree is rebuilt** (browser)

## PopoverTrigger.test.tsx

1. `describeConformance(...)`: Base UI's shared part checks (ref type, render prop). React-only except the button semantics, which become a browser check.
2. `trigger-2` **throws a clear error when used without a popover or a handle** (browser): the fail-early rule.
3. `trigger-3` **disabled: no open on click, not tabbable, `disabled` and `data-disabled`** (model + browser): `closed` —trigger-press(T, disabled)→ unchanged.
4. `trigger-4` **disabled custom element: `aria-disabled`, not tabbable** (browser)
5. `trigger-5` **disabled: no open on hover** (model): —trigger-pointer-enter(T, disabled)→ no timer.

### openOnHover opened by touch

6. `trigger-6` **keeps ownership on the tapped trigger when a sibling is hovered** (model)
   `open{T1 press touch}` —trigger-pointer-enter(T2)→ unchanged; T2 `aria-expanded="false"`.
7. `trigger-7` **hands ownership to a hovered sibling when opened by mouse** (model)
   `open{T1 press mouse}` —trigger-pointer-enter(T2)→ `open{T2 hover, switched from T1}`; payload becomes T2's.

### style hooks

8. `trigger-8` **click open: `data-popup-open` and `data-pressed`** (model, derived)
9. `trigger-9` **hover open: `data-popup-open`, no `data-pressed`** (model, derived)
10. `trigger-10` **hover then click, delay 0: `data-popup-open`** (model, derived)
11. `trigger-11` **hover then click before the hover delay: `data-popup-open` and `data-pressed`** (model, derived): the press opens it.

### impatient clicks with openOnHover

12. `trigger-12` **a patient click closes** (model): `open{T hover}` at 500 ms —trigger-press→ `closing{trigger-press}`; leaving changes nothing.
13. `trigger-13` **an impatient click sticks** (model): at 499 ms —trigger-press→ `open{stuck}`; leaving does not close.
14. `trigger-14` **a click before the hover delay sticks** (model): `closed{hoverPending T}` —trigger-press→ `open{T press}` [cancel-timer(hover-open)]; leaving does not close.
15. `trigger-15` **re-hovering then clicking within the threshold keeps it open** (model)
    `open{T hover}` after 500 ms —leave→ [start-timer(hover-close, 0)] —enter before it fires→ [cancel-timer(hover-close), start-timer(patient-click, 500)] —trigger-press→ `open{stuck}`.
    **Model: re-entering the trigger restarts the patient-click timer.**

### opened by hover: tab order

16. `trigger-16-17` **Tab and Shift+Tab from the trigger follow the page order** (model + browser): with `via` hover the guards do not pull focus into the popup; it stays open.
17. `trigger-18-19` **Tab reaches a tabbable trigger, and skips one with `tabIndex=-1`** (browser)
18. `trigger-20` **a `<div>` trigger toggles with Enter and Space** (browser + model): keyboard activation is a `trigger-press` with input keyboard.

### React 17 id fallback (PopoverTrigger.react17.test.tsx)

1. `trigger-21` **keeps the server-rendered trigger and opens the popup on hover after hydration** (browser; react-only: packages/react/src/popover/trigger/PopoverTrigger.react17.test.tsx:50, removes React.useId to test the React 17 id fallback after hydration)
   New upstream since 315eba7. Out of the total by the owner's decision.
1. `trigger-22` **opens on hover** (browser; react-only: packages/react/src/popover/trigger/PopoverTrigger.react17.test.tsx:36, removes React.useId to test the React 17 id fallback)
   New upstream since 315eba7. Out of the total by the owner's decision.

## PopoverPopup.test.tsx

1. `describeConformance(...)`: shared part checks (react-only, apart from rendering a `div`).
2. `popup-2` **throws outside the popover** (browser) and 3. **throws outside the positioner** (browser): fail early.
3. `popup-4` **renders the children** (browser)
4. `popupFocusPropsTests(...)`: shared suite for `initialFocus` and `finalFocus`, read separately.
5. `popup-6` **focuses the popup when the focused element becomes `display: none`** (browser)
6. `popup-7` **returns focus to the trigger after a click opened it before the hover delay** (model): `open{T press}` —close-press→ [focus(trigger)].
7. `popup-8` **inside a toolbar, arrow keys in the popup do not reach the toolbar** (browser; waits for the toolbar rewrite)
   Title changed upstream in v1.10.0: "does not relay composite keys from the popup to the toolbar when $name".
8. `popup-9` **inside a toolbar, arrow keys still work inside an input in the popup** (browser; waits for the toolbar rewrite)

9. `popup-10` **keeps the generated id when undefined** (browser; covered)
   brn-popover-part-ids.spec.ts: the same title.
   New upstream since 315eba7. (prop: id)
10. `popup-11` **shows the focus ring of the trigger after a keyboard close when a keepMounted popup reopens before focus returns** (browser; gap)
    New upstream since 315eba7. (focus return)
11. `popup-12` **skips the content of a closed keepMounted popup** (browser; covered)
    brn-popover-kept-content.spec.ts: the same title.
    New upstream since 315eba7. (Tab order)
12. `popup-13` **$name** (browser; gap)
    New upstream since 315eba7. (Tab order › inside an iframe)

## PopoverClose.test.tsx

1. `describeConformance(...)` (react-only, apart from button semantics)
2. `close-2` **renders while the popover is closed** (browser)
3. `close-3` **closes the popover when clicked** (model): `open` —close-press→ `closing{close-press}`.
4. `close-4` **a Close part that is also a tooltip trigger still reports the popover's trigger** (model; waits for the tooltip rewrite)
5. `close-5` **falls back to the active trigger element when the active trigger id is not registered** (model): request-change(close, trigger = the element that opened it).
   The directive reports the new `triggerId` as a tagged target: `{ kind: 'none' }`, `{ kind: 'mounted', trigger }` or `{ kind: 'unmounted', trigger }`. For an unmounted one the open popup stays with the trigger it is anchored to, keeps the requested id as `pendingTrigger`, and the close reports the anchored trigger; when that trigger registers (`trigger-mounted`), ownership moves to it, as in Base UI (popupRoot.test.tsx, "ownership moves to a trigger that has not registered yet"). A closing popover keeps its owner for an unmounted id too.
6. `close-6` **reports no trigger when no trigger is mounted** (model): request-change(close, trigger null).
7. `close-7-8` **`modal` `true` and `'trap-focus'` with a Close part make the rest of the page inert** (browser + derived)
8. `close-9` **without a Close part, nothing outside becomes inert** (browser + derived)

## PopoverBackdrop.test.tsx

1. `describeConformance(...)` (react-only)
2. `backdrop-2-3` **no entry animation when open from the start, controlled or not** (model): the first state is `open` with `entering` false.
3. `backdrop-4` **`pointer-events: none` after a hover open** (model, derived)
4. `backdrop-5` **normal pointer events after a click open** (model, derived)

## PopoverTitle.test.tsx and PopoverDescription.test.tsx

1. `describeConformance(...)` for each (react-only)
2. `title-2` **the Title's id labels the popup** (browser + registration): `aria-labelledby`.
3. `title-3` **the Description's id describes the popup** (browser + registration): `aria-describedby`.

### PopoverTitle.test.tsx

1. `title-4` **keeps the generated id when undefined** (browser; covered)
   brn-popover-part-ids.spec.ts: the same title.
   New upstream since 315eba7. (prop: id)
1. `title-5` **labels the popup element with a custom id** (browser; covered)
   brn-popover-part-ids.spec.ts: the same title.
   New upstream since 315eba7. (prop: id)
1. `title-6` **does not reference a missing id when the render element removes it** (browser; not applicable; packages/react/src/popover/title/PopoverTitle.test.tsx:102, sets the `render` prop of the part. Ours is a directive on the element the template names, so there is no `render` prop)
   New upstream since 315eba7. (prop: render). Out of the total by the owner's decision.
1. `title-7` **labels the popup with the id of the render element** (browser; not applicable; packages/react/src/popover/title/PopoverTitle.test.tsx:84, sets the `render` prop of the part. Ours is a directive on the element the template names, so there is no `render` prop)
   New upstream since 315eba7. (prop: render). Out of the total by the owner's decision.
1. `title-8` **does not let an older title that unmounts clear the newer title** (browser; covered)
   brn-popover-part-ids.spec.ts: the same title. The last part in page order labels the popup.
   New upstream since 315eba7. (with two titles)
1. `title-9` **does not let an older title without an id clear the newer title** (browser; covered)
   brn-popover-part-ids.spec.ts: the same title. The last part in page order labels the popup.
   New upstream since 315eba7. (with two titles)

### PopoverDescription.test.tsx

1. `description-1` **describes the popup element with a custom id** (browser; covered)
   brn-popover-part-ids.spec.ts: the same title.
   New upstream since 315eba7. (prop: id)
1. `description-2` **keeps the generated id when undefined** (browser; covered)
   brn-popover-part-ids.spec.ts: the same title.
   New upstream since 315eba7. (prop: id)
1. `description-3` **describes the popup with the id of the render element** (browser; not applicable; packages/react/src/popover/description/PopoverDescription.test.tsx:84, sets the `render` prop of the part. Ours is a directive on the element the template names, so there is no `render` prop)
   New upstream since 315eba7. (prop: render). Out of the total by the owner's decision.
1. `description-4` **does not reference a missing id when the render element removes it** (browser; not applicable; packages/react/src/popover/description/PopoverDescription.test.tsx:102, sets the `render` prop of the part. Ours is a directive on the element the template names, so there is no `render` prop)
   New upstream since 315eba7. (prop: render). Out of the total by the owner's decision.
1. `description-5` **does not let an older description that unmounts clear the newer description** (browser; covered)
   brn-popover-part-ids.spec.ts: the same title. The last part in page order labels the popup.
   New upstream since 315eba7. (with two descriptions)
1. `description-6` **does not let an older description without an id clear the newer description** (browser; covered)
   brn-popover-part-ids.spec.ts: the same title. The last part in page order labels the popup.
   New upstream since 315eba7. (with two descriptions)

## PopoverViewport.test.tsx

1. `describeConformance(...)` (react-only)
2. `viewportConformanceTests(...)`: shared suite, read separately.

## PopoverPopupTransitionState.test.tsx

1. `transition-1` **with keepMounted, each opening starts its enter animation once, and the same element is reused** (browser + model): `closed` (kept) —trigger-press→ `open{entering}` —enter-started→ `open`; escape → `closing` —exit-finished→ `closed` [hide-view]; reopening shows the same view.

## PopoverPositioner.test.tsx

Positioning is geometry, so these are browser tests. Popover-next imports `@floating-ui/dom` for it.

Base UI's Positioner is a plain block `div`. Ours is `display: grid` while the popup is shown, so an inline popup such as shadcn's `inline-flex` tooltip is blockified and the positioner is exactly the popup's box: in a block positioner a popup shorter than the inherited line height sits on a line box, and the positioner is taller than the popup (a 16 px popup under a 24 px line height: positioner 24 px, popup 5 px down, gap to the trigger 7 px instead of 4). Geometry is otherwise unchanged; `brn-popover-positioner.spec.ts` pins both the blockified popup and the `hidden` kept-mounted positioner.

1. `positioner-1` **throws outside the portal** (browser; covered)
   parent: "content inside its popover but outside its portal throws" and "content inside the portal of another popover throws". The portal creates the positioner, so the check sits on the popup: `brnPopoverPopup` (and every family's content) throws unless the nearest `*brnPopoverPortal` is its own popover's. dialog-next's service renders its content inside `*brnDialogPortal`, so nothing relies on content outside a portal any more.
2. `positionerConformanceTests(...)`: shared suite (browser), read separately.
3. `positioner-3-4` **stays anchored with keepMounted off and on** (browser)
4. `positioner-5` **does not follow the anchor when an ancestor scrolls** (browser)
   `disableAnchorTracking` turns off Floating UI's ancestor-scroll, resize and layout-shift updates, as Base UI's prop does.
5. `positioner-6` **observes a custom anchor for keepMounted updates** (browser)
6. `positioner-7` **stays anchored to the trigger while closing from a tooltip-trigger Close part** (browser; waits for the tooltip rewrite)
7. `positioner-8-22` **`--transform-origin`** (browser): center, start and end alignment, start and end in right-to-left, horizontal sides, side offset (bottom and top), align offset, a narrow anchor with a virtual arrow, a flipped alignment, a 1 px shift, shifts on the cross axis (start, end, horizontal), with an arrow, and a popup shifted over the anchor. 15 tests.
   Table-driven against `brn-float` (`brn-float-origin.spec.ts`), with Base UI's sizes. As in Base UI, an aligned arrowless popup grows from its aligned edge until a shift of more than 1 px; otherwise from a virtual arrow (no padding, so it cannot displace the popup); the side coordinate is `calc(100% + offset)` on top and left. `sideCollision: 'shift'` is added for the last case. Direction: Base UI reads the floating element's direction; the positioner here is portalled to the body, so a right-to-left anchor also counts.

## FloatingFocusManager.test.tsx

Base UI `packages/react/src/utils/popups/focus/FloatingFocusManager.test.tsx`, commit c89b313. Only the focus-out rule the overlay tree implements: an overlay is told about focus that leaves an element it holds (its popup, its triggers, the overlays opened from inside its popup) for one it does not hold and that is not an ancestor's popup or trigger. An overlay that never held focus is not told.

1. `ffm-1` **focus leaving the reference closes the floating element while it is open** (tree)
   prop: closeOnFocusOut. Reference focused, Tab to the next button: `onOpenChange(false, 'focus-out')` once.
   Removed upstream in v1.10.0 by 03fb4c0 (#6488) with FloatingFocusManager.test.tsx. No conformance suite took the focus-out close; PopoverRoot.test.tsx "non-modal focus transitions" tests it for the popover.

## Shared suite: popupConformanceTests (run for the popover with click triggers)

The suite's five hover-only tests are skipped for the popover by the suite itself, so they are not listed.

3. `conformance-4` **controlled `open` opens it** (model): open-input(true) → `open{program}`.
4. `conformance-5` **with `open` held true, every close request is reported and it stays open** (model): escape twice → two request-change(close, escape), state unchanged.
5. `conformance-6` **`defaultOpen` opens and stays uncontrolled** (model)
6. `conformance-7` **`defaultOpen` is ignored when `open` is false** (model): controlled wins at start. Setting both used to throw; now `defaultOpen` is ignored, as in Base UI, for every overlay built on the popover. A popup that is open at creation, by `defaultOpen` or by `open`, shows without `data-starting-style` and completes its open once (event `open-input-initial`), as Base UI: `useTransitionStatus` starts `mounted` with `open` and no `'starting'` (`internals/useTransitionStatus.mjs:20` of the published @base-ui/react 1.10.0). A CSS keyframe entry still plays. A menu inside a parent that is entering still enters with it (`menu/root/MenuRoot.mjs:104`).
   The `suspended` input follows Base UI's disabled tooltip root: nothing is shown and no open is taken while it is on, and when it ends the popover opens again if its controlled `open` is still true (`open = !disabled && openState`, `utils/popups/popupRoot.mjs:71`, of the same published package). An uncontrolled popover stays closed: brn-popover-suspended.spec.ts.
7. `conformance-8` **`defaultOpen` is ignored when `open` is true, so Escape cannot close** (model)
8. `conformance-9` **the change event carries the new state, the reason and the trigger** (model): open by press → request-change(open, trigger-press, T); escape → request-change(close, escape-key, T).
9. `conformance-10` **cancelling an open keeps it closed, without `data-popup-open`** (model)
10. `conformance-11` **`close()` while closed reports nothing** (model)
11. `conformance-12` **`close()` after the `open` input opened and closed it reports nothing** (model)
12. `conformance-13` **`close()` while open reports reason `imperative-action`** (model)
    The request names the trigger the popover is open from. Base UI's `close()` creates the details without a trigger, and `setOpen` then fills in the active trigger while it is still in the document (`utils/popups/store.ts:461-466`, pinned by `store.test.ts:426` "reports the active trigger for a close request that carries none by default" and `:444` for a trigger that has left). `brn-popover-reasons.spec.ts` "program-close" pins both.
13. `conformance-14` **a cancelled close that asked to stay mounted, then a second close, closes normally** (model): as 77 in the root file.
14. `conformance-15-17` **a controlled close can hold removal after an `await`** (model + browser; three variants: one close, a second close during the wait, a synchronous hold plus a second close)
    The hold can arrive after the close has started: `closing` —hold→ `closing{exit: hold}`; exit-finished then leaves it mounted, with no completion.
    The `hold` event names the close it belongs to (`brn-popover-hold.spec.ts`). `brn-popover-hold-await.spec.ts` ports the three variants: `openChangeDetails` waits 50 ms, then calls `preventUnmountOnClose()` and sets `open` to false; the popup stays and no `openChangeComplete(false)` comes.
15. `conformance-18` **the popup has role `dialog`** (browser)
16. `conformance-19` **the trigger has `aria-controls` pointing at the popup** (browser)
17. `conformance-20` **a click opens it and sets `aria-expanded`** (model + browser)
18. `conformance-21` **the trigger has `aria-haspopup="dialog"`, open or closed** (browser)
19. `conformance-22` **a custom popup `id` is used, and `aria-controls` follows it** (browser + registration)
20. `conformance-23` **with no animation, completion fires in the same render that mounts the popup** (react-only: render commits)
21. `conformance-24` **completion is not reported on mount while closed** (model)
22. `conformance-25` **completion on open with no enter animation** (model + browser): [emit-change-complete(true)] once.
23. `conformance-26` **completion on close with no exit animation** (model + browser)
24. `conformance-27` **no close completion when the hold came after an `await`** (model + browser): as 15. The browser test is uncontrolled with a 200 ms exit animation and holds after `await Promise.resolve()`, as Base UI's.
25. `conformance-28` **completion on open waits for the enter animation** (browser)
26. `conformance-29` **completion on close waits for the exit animation** (browser)
27. `conformance-30` **without an exit animation the popup is removed** (browser)
28. `conformance-31` **a kept-mounted popup is hidden once the exit animation finishes** (browser)

**Model correction: use Base UI's reason names exactly**: `trigger-press`, `trigger-hover`, `outside-press`, `escape-key`, `close-press`, `focus-out`, `imperative-action`, `none`. My draft names (`escape`, `program`, `hover-leave`) change to these.

1. `conformance-32` **opens on a tap on the trigger** (browser; covered)
   brn-popover-tap-conformance.spec.ts: the same title.
   New upstream since 315eba7. (touch)
1. `conformance-33` **closes on another tap on the trigger** (browser; covered)
   brn-popover-tap-conformance.spec.ts: the same title.
   New upstream since 315eba7. (touch)
1. `conformance-34` **covers the page with a backdrop when a tap opens it** (browser; skipped upstream: packages/react/test/popupConformanceTests.tsx:553, registered only when the popup is modal by default)
   New upstream since 315eba7. (touch). Out of the total by the owner's decision.
1. `conformance-35` **keeps the same node from the first commit through open and close** (browser; covered)
   brn-popover-tap-conformance.spec.ts: the same title.
   New upstream since 315eba7. (trigger DOM node).
1. `conformance-36` **keeps the same node when the `id` prop changes** (browser; covered)
   brn-popover-tap-conformance.spec.ts: the same title.
   New upstream since 315eba7. (trigger DOM node)

## Shared suite: popupFocusPropsTests

Renamed upstream in v1.10.0 (#6488) to popupFocusConformanceTests, listed with ids below. This summary had no ids.

`initialFocus` (6 tests): the first focusable element by default; a given element; a function returning an element, `true` or `null` (three variants); `false` leaves focus alone; the function receives the input type (mouse, touch, keyboard) and does nothing when it returns undefined; it is not called again on close.
`finalFocus` (7 tests): the trigger by default; a given element; a function returning an element, `true` or `null` (three variants); `false` leaves focus where it is; the function receives how it was closed (e.g. keyboard) and can choose per type.
All 13 are model + browser: the `focus` command carries the input type so the runner can call the consumer's function; the browser test checks where focus lands.

## Shared suite: detachedTriggersConformanceTests (runs twice: contained and detached triggers)

1. `detached-conformance-1` **any of three triggers opens it on click, and only that trigger is active** (model + browser)
2. `detached-conformance-2` **the active trigger's payload reaches the content, and switching triggers changes it** (model + browser)
3. `detached-conformance-3` **an Escape close reports the trigger it was opened from** (model): request-change(close, escape-key, T2).
4. `detached-conformance-4` **after the opening trigger is removed, a close reports no trigger** (model): trigger-removed(T2) keeps it open; then escape → request-change(close, trigger null).
5. `detached-conformance-5` **switching triggers reuses the popup and positioner elements** (browser)
6. `detached-conformance-6` **a controlled `triggerId` marks that trigger active** (model)
7. `detached-conformance-7` **`defaultTriggerId` opens with that trigger's payload** (model)
8. `detached-conformance-8` **open state and active trigger can be set by code** (model + browser)
   open-input(true) with triggerId T1, then triggerId T2 while open → `open{program, trigger T2, switched from T1}`; close-press → [focus(before-open)], here the button that set it.
   **Model gap: a `triggerId` input event** (the parent moves the open popup to another trigger).
   Focus rule from 14 above and this test: return focus to the element focused before opening, unless that was the page body; then to the trigger.
9. `detached-conformance-9` **while closing, it stays on the trigger a controlled `triggerId` moved it to** (model): `closing` keeps the owner from the last switch.
10. `detached-conformance-10` **no inline `scale` style left on the popup after switching** (browser)
    Base UI runs it only for popups with a Viewport, whose auto-resize sets `scale: 1` while it measures. `brn-popover-switch-scale.spec.ts` switches contained and detached triggers of a popup with `brnPopoverViewport` and a morph animation, and checks that `openChange` never reports a close and that the popup has no inline `scale` during and after the switch.

### detached triggers only (handle actions)

11. `detached-conformance-11` **`handle.open(id)` opens with that trigger's payload; `handle.close()` closes** (model)
12. `detached-conformance-12` **`handle.open` with an unknown trigger id throws** (browser): Base UI's popover throws here, matching the fail-early rule. The handle checks the id against its registered triggers before any event reaches the model, so this is a test of the handle, not of `next()`. The test also checks that the popover stays closed and no trigger is expanded after the throw.
13. `detached-conformance-13` **opening with an unknown id warns and opens without a trigger** (not applicable)
    Base UI runs this test only for Dialog and AlertDialog: the popover passes `throwOnMissingTrigger: true` and runs `detached-conformance-12` in its place.
14. `detached-conformance-14` **calls with no popover attached do nothing and warn; the handle follows the popover across removal and re-creation** (browser): the handle drops the calls before any event exists, so there is no model half. The test checks `open()` and `close()` before any popover attaches and after removal, and that a re-created popover starts closed, with no active trigger and no payload, and reopens from the handle.
15. `detached-conformance-15` **a trigger declared after the popover registers** (browser)
16. `detached-conformance-16` **a trigger still registered to an old popover resolves during a brief overlap** (react-only: React mount ordering)
17. `detached-conformance-17-20` **reparenting: opens and closes when wrappers are removed or added, and when the handle is re-created** (17–18 browser; 19–20 react-only: Fast Refresh)

18. `detached-conformance-18` **keeps focus in the popup when a controlled `triggerId` moves it to another trigger** (browser; covered)
    brn-popover-kept-content.spec.ts: the same title.
    New upstream since 315eba7. ($mode triggers › multiple triggers)

## Shared suite: viewportConformanceTests

1. `viewport-conformance-1` **content renders in the `current` container, with no `data-previous`, `data-transitioning` or `data-activation-direction`** (browser)
2. `viewport-conformance-2` **switching the active trigger remounts the `current` container** (browser)
   Both are ported in `brn-popover-viewport-conformance.spec.ts`, with a shared popup, detached triggers and a payload per trigger, as the Base UI suite sets it up.
3. `viewport-conformance-3-4` **closing while a switch animates leaves no `data-previous` or `data-transitioning`** (browser; StrictMode on and off, React-only for the StrictMode variant)
4. `viewport-conformance-5` **positioning styles of the containers** (browser; one test per case in the suite)
   Base UI anchors the popup inside its positioner so that a size change grows away from the anchor: `position: absolute; bottom: 0; left: 0` for the top side, `position: absolute; top: 0; right: 0` for the physical left side, nothing for bottom and right. `brnPopoverPopupAnchoring` derives the same styles from the resolved side whenever a viewport is registered, and `BrnPopoverPopupBase` binds them. The test runs every case of the suite: `top`, `bottom`, `left`, `right`, `inline-start` and `inline-end`, each in `ltr` and `rtl`.
5. `viewport-conformance-6-11` **morphing containers** (browser): created during a switch; `data-activation-direction` from the previous to the new trigger; again after a kept-mounted close and reopen; the latest content after rapid switches; the latest transition stays active; cleanup when a late payload remounts the current container
   One test per Base UI case in `brn-popover-viewport-conformance.spec.ts`. The brain test setup switches every animation off with `!important`, so the test styles carry `!important` too; without it the morph ends in the frame it starts.

6. `viewport-conformance-7` **anchors a transitioning fixed positioner with $name** (browser; gap)
   New upstream since 315eba7.

## Shared suite: positionerConformanceTests (browser, geometry)

Offsets as a number and as a function, the data passed to the function, resting exactly at `collisionPadding`, the default side when it fits, the `collisionAvoidance` default and an explicit value, transform positioning without a Viewport, top/left with one, and switching when the Viewport mounts and unmounts. All browser tests against Floating UI.

1. `positioner-conformance-1` **marks the anchor hidden while a scrolling ancestor clips it** (browser; covered)
   brn-popover-kept-content.spec.ts: the same title.
   New upstream since 315eba7.

## Shared suite: popupDismissConformanceTests

Called from PopoverRoot.test.tsx since v1.10.0 (#6488 moved these tests out of `useDismiss` and popupConformanceTests), with `outsidePressEvent: { mouse: 'intentional', touch: 'sloppy' }` and `ignoresElementsAddedWhileOpen: true`. Blocks the suite does not register for this config are left out.

### Escape key

1. `dismiss-conformance-1` **prevents the default action of the Escape key that closes it** (browser; covered)
   New for the popover in v1.10.0.
2. `dismiss-conformance-2` **passes the Escape keydown to onOpenChange** (browser; covered)
   New for the popover in v1.10.0.
3. `dismiss-conformance-3` **keeps the default action of an Escape key whose close is canceled** (browser; covered)
   New for the popover in v1.10.0.

4. `dismiss-conformance-4` **closes only the later of two instances opened in $order on Escape, and the earlier on the next** (browser; covered)
   New for the popover in v1.10.0.

### IME composition

1. `conformance-1` **Escape still closes after a composition ended without `compositionend`** (tree)
   Moved upstream in v1.10.0 (#6488) from popupConformanceTests › IME dismissal to popupDismissConformanceTests › IME composition.
2. `dismiss-conformance-5` **dismisses on an Escape after the composition ends** (browser; covered)
   New for the popover in v1.10.0.
3. `conformance-2-3` **an IME Escape (`isComposing`, or keyCode 229) does not close** (tree): the tree drops these before they become `escape`.
   Moved upstream in v1.10.0 (#6488) from popupConformanceTests › IME dismissal to popupDismissConformanceTests › IME composition.
4. `dismiss-conformance-6` **$name** (browser; gap)
   New for the popover in v1.10.0.

### outside press

1. `dismiss-conformance-7` **closes on an outside click** (browser; covered)
   New for the popover in v1.10.0.
2. `dismiss-conformance-8` **stays open on a click inside the popup** (browser; covered)
   New for the popover in v1.10.0.
3. `dismiss-conformance-9` **closes on an outside press that a listener on its target stops** (browser; covered)
   New for the popover in v1.10.0.
4. `dismiss-conformance-10` **stays open on a click inside after an outside click is stopped before its target** (browser; gap)
   New for the popover in v1.10.0.
5. `dismiss-conformance-11` **$name on a press on $on of a scrolling outside element** (browser; covered)
   brn-popover-dismiss-conformance.spec.ts: the same title.
   Recorded difference: ours counts only the strip that the scrollbar occupies. Base UI (`useDismiss.ts:440-474`) also ignores presses on the border of a scrolling element, on `html` when the page is scrolled on both axes, and on the first pixel column in RTL; ours closes there (brn-overlay-scrollbar.dom.spec.ts). Base UI also measures a click where it ends; ours judges it by where its press began, so a press on content that is released over a scrollbar closes.
   New for the popover in v1.10.0.
6. `dismiss-conformance-12` **closes on a press on $name when rendered in a shadow root** (browser; covered)
   New for the popover in v1.10.0.
7. `dismiss-conformance-13` **registers its document touch listeners as passive** (browser; covered)
   brn-popover-dismiss-conformance.spec.ts: the same title.
   New for the popover in v1.10.0.
8. `dismiss-conformance-14` **does not cancel the default action of an outside touchmove** (browser; covered)
   New for the popover in v1.10.0.
9. `dismiss-conformance-15` **stays open on a click on an element added to the page while open** (browser; covered)
   brn-popover-dismiss-conformance.spec.ts: the same title.
   New for the popover in v1.10.0.
10. `dismiss-conformance-16` **$name on a press inside the $pressed of two instances opened in $order** (browser; covered)
    New for the popover in v1.10.0.

### outside press › touch ownership in a shared portal container

1. `dismiss-conformance-17` **$name on a $phase inside the $pressed of two instances opened in $order** (browser; gap)
   New for the popover in v1.10.0.

### outside press

1. `dismiss-conformance-18` **closes on the click of an outside $pointerType press, not on the press** (browser; covered)
   New for the popover in v1.10.0.
2. `dismiss-conformance-19` **stays open when a press starts inside and is released outside** (browser; covered)
   New for the popover in v1.10.0.
3. `dismiss-conformance-20` **stays open when a press starts outside and is released inside** (browser; covered)
   brn-popover-dismiss-release.spec.ts: "stays open when a press starts outside and is released inside".
   New for the popover in v1.10.0.
4. `dismiss-conformance-21` **ignores only the first outside click after a press is dragged out** (browser; covered)
   brn-popover-dismiss-release.spec.ts: "ignores only the first outside click after a press is dragged out".
   New for the popover in v1.10.0.
5. `dismiss-conformance-22` **closes on an outside click after a right-click inside the popup** (browser; covered)
   New for the popover in v1.10.0.
6. `dismiss-conformance-23` **stays open on the rest of the press that opened it** (browser; covered)
   New for the popover in v1.10.0.
7. `dismiss-conformance-24` **closes on $name outside click without a press** (browser; covered)
   New for the popover in v1.10.0.
8. `dismiss-conformance-25` **closes on an outside click whose press had only a pointerdown** (browser; covered)
   New for the popover in v1.10.0.

### outside press › after a press inside whose default is prevented

1. `dismiss-conformance-26` **ignores only an outside click right after the press is $name outside** (browser; covered)
   brn-popover-dismiss-release.spec.ts: "ignores only an outside click right after the press is $name outside".
   New for the popover in v1.10.0.
2. `dismiss-conformance-27` **closes on the next outside click when no click follows the release** (browser; covered)
   New for the popover in v1.10.0.

### outside press

1. `dismiss-conformance-28` **stays open on an outside click after $name while open** (browser; covered)
   brn-popover-dismiss-release.spec.ts: "stays open on an outside click after $name while open".
   New for the popover in v1.10.0.
2. `dismiss-conformance-29` **closes as soon as an outside touch moves more than 10px** (browser; covered)
   New for the popover in v1.10.0.
3. `dismiss-conformance-30` **$name when an outside touch that moved $distance px ends** (browser; gap)
   New for the popover in v1.10.0.
4. `dismiss-conformance-31` **ignores a touch that began before the popup reopened and moves $distance px** (browser; covered)
   New for the popover in v1.10.0.
5. `dismiss-conformance-32` **closes on the mouse event that follows an outside tap, not on its pointerdown** (browser; gap)
   New for the popover in v1.10.0.
6. `dismiss-conformance-33` **$name on a mouse event $heldFor ms into an outside touch that has not ended** (browser; gap)
   New for the popover in v1.10.0.
7. `dismiss-conformance-34` **stays open when a touch that starts inside the popup moves away** (browser; covered)
   brn-popover-dismiss-press.spec.ts: the same title.
   New for the popover in v1.10.0.

## Shared suite: popupFocusConformanceTests

Called from PopoverPopup.test.tsx for a non-modal and a modal popover (`focusTrap` follows `modal`), with `restoreFocus: 'popup'` and `immediateScreenReaderFocus: false`. A test registered by either call is one line.

1. `focus-conformance-1` **moves focus into the popup right away when a screen reader press opens it** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:103, switched off for the popover in PopoverPopup.test.tsx:109)
   New for the popover in v1.10.0. Out of the total by the owner's decision.

### prop: initialFocus

1. `focus-conformance-2` **focuses the first focusable element by default** (browser; covered)
   New for the popover in v1.10.0.
2. `focus-conformance-3` **focuses the checked radio of a named group by default** (browser; covered)
   brn-popover-focus-radio.spec.ts: "focuses the checked radio of a named group by default".
   New for the popover in v1.10.0.
3. `focus-conformance-4` **focuses an element with autoFocus by default** (browser; covered)
   brn-popover-focus-props.spec.ts: the same title.
   New for the popover in v1.10.0.
4. `focus-conformance-5` **moves focus into the popup one frame after a mouse press opens it** (browser; covered)
   brn-popover-focus-frames.spec.ts: "moves focus into the popup one frame after a mouse press opens it". Recorded difference, by the owner's decision (proposal 14, "b"): Base UI moves the initial focus one frame after the press (packages/react/test/popupFocusConformanceTests.tsx:181-193, enqueueFocus in FloatingFocusManager.tsx:751); ours moves it synchronously when the popup renders, so the test keeps the upstream scenario (frames held) and asserts focus is already inside before any frame runs. No user can see the one-frame difference.
   New for the popover in v1.10.0.
5. `focus-conformance-6` **focuses the popup instead of its first input when a tap opens it** (browser; covered)
   brn-popover-focus-props.spec.ts: the same title.
   New for the popover in v1.10.0.
6. `focus-conformance-7` **focuses the element of a ref** (browser; covered)
   brn-popover-initial-focus.spec.ts: "focuses the element of a ref". The element is given as a template reference.
   New for the popover in v1.10.0.
7. `focus-conformance-8` **focuses the right element when a function returns $name** (browser; covered)
   brn-popover-initial-focus.spec.ts: "focuses the right element when a function returns $name".
   New for the popover in v1.10.0.
8. `focus-conformance-9` **does not move focus when `false`** (browser; covered)
   brn-popover-initial-focus.spec.ts: "does not move focus when false".
   New for the popover in v1.10.0.
9. `focus-conformance-10` **passes the interaction type to a function, and does nothing when it returns undefined** (browser; covered)
   brn-popover-initial-focus.spec.ts: "passes the interaction type to a function, and does nothing when it returns undefined". Ours passes null for an open from code.
   New for the popover in v1.10.0.
10. `focus-conformance-11` **is not called again when the popup closes** (browser; covered)
    brn-popover-initial-focus.spec.ts: "is not called again when the popup closes".
    New for the popover in v1.10.0.

### prop: finalFocus

1. `focus-conformance-12` **uses the latest finalFocus target without moving focus while open** (browser; covered)
   brn-popover-focus-props.spec.ts: the same title.
   New for the popover in v1.10.0.
2. `focus-conformance-13` **clears the keyboard close type before a programmatic close in the next keepMounted session** (browser; covered)
   brn-popover-focus-props.spec.ts: the same title.
   New for the popover in v1.10.0.
3. `focus-conformance-14` **focuses the trigger by default** (browser; covered)
   New for the popover in v1.10.0.
4. `focus-conformance-15` **focuses the element of a ref** (browser; covered)
   brn-popover-focus-props.spec.ts: the same title.
   New for the popover in v1.10.0.
5. `focus-conformance-16` **focuses the right element when a function returns $name** (browser; covered)
   brn-popover-focus-props.spec.ts: the same title.
   New for the popover in v1.10.0.
6. `focus-conformance-17` **focuses the first tabbable element inside a target that is not focusable** (browser; covered)
   brn-popover-focus-frames.spec.ts: "focuses the first tabbable element inside a target that is not focusable".
   New for the popover in v1.10.0.
7. `focus-conformance-18` **does not move focus when a function returns $name** (browser; covered)
   brn-popover-focus-props.spec.ts: the same title.
   New for the popover in v1.10.0.
8. `focus-conformance-19` **calls a function while the refs inside the popup are still set** (browser; covered)
   brn-popover-focus-props.spec.ts: the same title.
   New for the popover in v1.10.0.
9. `focus-conformance-20` **$name the focus ring of the trigger it returns to after a $closeWith close** (browser; covered)
   brn-popover-focus-frames.spec.ts: "$name the focus ring of the trigger it returns to after a $closeWith close".
   New for the popover in v1.10.0.
10. `focus-conformance-21` **does not scroll the page to the trigger it returns focus to** (browser; covered)
    brn-popover-focus-frames.spec.ts: "does not scroll the page to the trigger it returns focus to".
    New for the popover in v1.10.0.
11. `focus-conformance-22` **does not move focus when `false`** (browser; covered)
    brn-popover-focus-props.spec.ts: the same title.
    New for the popover in v1.10.0.
12. `focus-conformance-23` **passes the close type of a click without a pointer type and $name** (browser; gap)
    New for the popover in v1.10.0.
13. `focus-conformance-24` **passes the close type to a function** (browser; gap)
    New for the popover in v1.10.0.

### Tab order

1. `focus-conformance-25` **wraps focus within the popup on Tab and Shift+Tab** (browser; covered)
   New for the popover in v1.10.0.
2. `focus-conformance-26` **hides the content outside the popup from assistive technology while open** (browser; covered)
   New for the popover in v1.10.0.
3. `focus-conformance-27` **keeps live regions outside the popup exposed to assistive technology while open** (browser; covered)
   New for the popover in v1.10.0.
4. `focus-conformance-28` **keeps the content outside the popup exposed to assistive technology while open** (browser; covered)
   New for the popover in v1.10.0.
5. `focus-conformance-29` **keeps the popup content exposed to assistive technology while open** (browser; covered)
   New for the popover in v1.10.0.
6. `focus-conformance-30` **moves focus from the trigger into the popup on Tab** (browser; covered)
   New for the popover in v1.10.0.
7. `focus-conformance-31` **moves focus from the start of the popup back to the trigger on Shift+Tab** (browser; covered)
   New for the popover in v1.10.0.
8. `focus-conformance-32` **closes and moves focus from the end of the popup to the element after the trigger on Tab** (browser; covered)
   New for the popover in v1.10.0.

### focus recovery

1. `focus-conformance-33` **$name** (browser; covered)
   brn-popover-focus-frames.spec.ts: "$name". The re-check runs one frame after the focus loss, and a close or a teardown cancels it (the `cancel-focus-frame` command), so it cannot move focus in a popover that has opened again since: "drops the focus re-check of a popover that closed before its frame, also when it reopens".
   New for the popover in v1.10.0.
2. `focus-conformance-34` **moves focus to the popup when the focused element inside it is removed** (browser; covered)
   brn-popover-focus-frames.spec.ts: "moves focus to the popup when the focused element inside it is removed". That is the default `focusRecovery: 'popup'`, which Base UI's Popover, Dialog and Drawer pass as `restoreFocus: "popup"`. An overlay whose behavior says `'tabbable'` moves focus to the element that last had it if that is still tabbable, else to the last tabbable element, else to the popup, as Base UI's Menu and Select (`restoreFocus: true`, `utils/popups/focus/FloatingFocusManager.mjs:306-311` of the published @base-ui/react 1.10.0): brn-popover-focus-recovery.spec.ts.
   New for the popover in v1.10.0.

## Shared suite: portalConformanceTests

Called from PopoverPortal.test.tsx since v1.10.0 (#6488), without `exhaustive`.

### prop: container

1. `portal-conformance-1` **renders the popup inside an element** (browser; covered)
   New for the popover in v1.10.0.
2. `portal-conformance-2` **renders the popup inside the element of a ref** (browser; covered)
   New for the popover in v1.10.0.
3. `portal-conformance-3` **renders the popup inside a container that is set after the first render** (browser; covered)
   New for the popover in v1.10.0.
4. `portal-conformance-4` **moves the popup when the container changes** (browser; covered)
   New for the popover in v1.10.0.
5. `portal-conformance-5` **mounts only inside the ref of $name attached in the same commit (strict: $strict)** (browser; covered)
   New for the popover in v1.10.0.

### event propagation

1. `portal-conformance-6` **dispatches a nested popup click once per ancestor (stopPropagation: $stopPropagation)** (browser; react-only: packages/react/test/portalConformanceTests.tsx:248, counts onClick calls on JSX ancestors and on portal props across nested portals. React synthetic events bubble along the React tree, through portals, to JSX ancestors. Angular listeners follow the DOM only, so no listener sits on a component ancestor of a portaled popup)
   New for the popover in v1.10.0. Out of the total by the owner's decision.
2. `portal-conformance-7` **dispatches a bubbling event from the popup to React ancestors once** (browser; react-only: packages/react/test/portalConformanceTests.tsx:278, counts onClick calls on a JSX ancestor of the portal. React synthetic events bubble along the React tree, through portals, to JSX ancestors. Angular listeners follow the DOM only, so no listener sits on a component ancestor of a portaled popup)
   New for the popover in v1.10.0. Out of the total by the owner's decision.
3. `portal-conformance-8` **dispatches a bubbling event from the popup to the portal element once** (browser; covered)
   New for the popover in v1.10.0.

# ng-primitives popover tests

Source: ng-primitives `packages/ng-primitives/popover`, clone of 2026-11-11, 3,564 lines across 13 files. About two thirds repeat a Base UI case above (open, close, Escape, outside click, `aria-expanded`, disabled trigger, focus into the popup and back, nesting). Only the cases Base UI does not cover are listed; they count separately from the Base UI score.

## Accessible name

1. `ngp-1` **with no Title, the popover is labelled by its trigger** (model, derived): `aria-labelledby` is the Title's id when one is registered, otherwise the owning trigger's id. Base UI leaves the dialog unnamed in that case; Spartan's current popover has the same gap.
2. `ngp-2` **a trigger id the consumer set is kept** (browser)
3. `ngp-3-5` **a static or bound `aria-label`, or a bound `aria-labelledby`, from the consumer is never overridden** (browser)

## Escape claims (tree)

6. `ngp-6` **a control inside that claims Escape keeps the popover open**
7. `ngp-7` **a control that declines leaves Escape to the popover**
8. `ngp-8` **an Escape the control does not handle closes the popover**

## Focus after close

9. `ngp-9` **the trigger is gone: focus goes to the element focused before opening** (model): `focus(before-open)` when the owner trigger no longer exists.
10. `ngp-10` **trigger removed while open, with `finalFocus` set: focus goes to `finalFocus`** (model + browser)
11. `ngp-11` **`finalFocus` element on close** (model + browser)
12. `ngp-12` **a `finalFocus` function receives how it was closed** (model + browser)
13. `ngp-13` **an outside press on a focusable control keeps focus there, over `finalFocus`** (model + tree): an outside press on a control closes with `{ type: 'focus', target: 'pressed-control', control }`, never the final focus; the focus mover leaves focus on the control.
14. `ngp-14` **`finalFocus` false: no focus move** (model)
15. `ngp-15` **an outside click closes a nested tree: focus returns to the outermost trigger** (tree)
16. `ngp-16` **the tree closes while focus is in a nested popover: focus returns to the outermost trigger** (tree)
17. `ngp-17` **a press on the page root returns focus to the trigger** (model + browser)
18. `ngp-18` **content cleared while it holds focus: focus returns to the trigger** (browser)
19. `ngp-19` **Safari: a clicked trigger the browser did not focus still gets focus back** (browser)
20. `ngp-20` **shadow DOM: an outside click inside a control's shadow content focuses that control** (tree + browser)
21. `ngp-21` **shadow DOM: a slotted label's click focuses the shadow button it belongs to, not the outer host** (tree + browser)
    The tree only reports the first focusable element on the press's composed path as a fact: `outside-press { pressed: { kind: 'control', element } }` (else `{ kind: 'none' }`). The model closes with a `focus` command whose target is `'pressed-control'` instead of the final focus, and the runner's focus mover runs it after the next render, focusing the control only when focus would otherwise be lost (on `<body>`, or inside this popover's content) and is not on the control already, as ng-primitives does for clicks that move no focus (Safari, synthetic events). So several overlays closing on one press agree, and focus another overlay moved on purpose is left alone. The element travels with the close it caused: a controlled popover keeps it in its close request (`closeRequested.focus = { target: 'pressed-control', control }`) until the parent applies the close, so a later press does not change which control gets focus. The tree keeps no record of pressed controls.

## Lifecycle and destruction

22. `ngp-22` **opening by code while already open does nothing and reports nothing** (model): `open` —program-open→ unchanged.
23. `ngp-23` **several opens by code while an open is pending report one change** (model)
    Here the pending open is a hover open waiting for its delay: the first `program-open` opens now and cancels the timer, the second does nothing.
24. `ngp-24` **destroyed while open: torn down without emitting a change** (model): `open` —destroyed→ `destroyed` [unmount-view], no request-change. Emitting from a destroyed directive is Angular's NG0953 error.
25. `ngp-25` **destroyed while closed: nothing emitted** (model)
26. `ngp-26` **removing the trigger's directive destroys the popover** (browser)
27. `ngp-27` **without keepMounted, the content is destroyed and created again on every close and reopen** (browser)
28. `ngp-28-29` **with keepMounted, the content component instance and its live DOM state survive close and reopen** (browser)
29. `ngp-30` **a kept-mounted popover traps focus again when reopened** (model + browser)
30. `ngp-31` **kept content still exiting is not inserted twice** (model): `closing` —trigger-press→ `open` reuses the view; no second `show-view`.
31. `ngp-32` **kept content is discarded when the content template changes while hidden** (browser)
32. `ngp-33-34` **destroying the trigger destroys the kept view, also mid-close** (browser)
33. `ngp-35` **a kept-mounted popover destroyed mid-close is not revived by a later open** (model): `destroyed` ignores program-open.

## Anchor, container, content

36. `ngp-36` **the positioning CSS variables update when it repositions** (browser)
37. `ngp-37` **positions against a given anchor element** (browser)
    An anchor source on the popover's own element (`BRN_POPOVER_ANCHOR_SOURCE`, `brn-popover-anchor-source.ts`) comes before the `anchor` input: one source per popover, looked up with `self: true`; the tooltip is one, and while it tracks the cursor its cursor anchor overrides the `anchor` input. brain (`brn-popover-anchor-source.spec.ts`): "positions against the anchor source before the anchor input", "falls back to the anchor input, then the trigger, while the source gives no anchor".
38. `ngp-38` **falls back to the trigger when the anchor is null** (browser)
39. `ngp-39` **an open popover moves to a newly bound anchor, and presses on it count as inside** (tree + browser)
40. `ngp-40` **the container can change between opens** (browser)
41. `ngp-41` **a new content template while closed is used on the next open** (browser)
42. `ngp-42` **content cleared while open: it closes and reports closed** (model): a new event, `content-removed`, closes with reason `none`.
43. `ngp-43` **outside click still closes after the content was swapped** (tree)
44. `ngp-44` **content swapped while open: the visible popover changes** (browser)

## Siblings and nesting (tree)

45. `ngp-45` **pressing popover B's trigger closes popover A**
46. `ngp-46-47` **the same when a tooltip sits on either trigger** (waits for the tooltip rewrite)
47. `ngp-48` **opening a nested popover keeps the outer one open**
48. `ngp-49` **after the nested one closes, the outer one is the active overlay again**
49. `ngp-50` **a tooltip opening inside the popover does not close it** (waits for the tooltip rewrite)

## Angular

51. `ngp-51-54` **forms: the popover's content does not pick up an outer form** (browser): `ngModel` and `formControlName` in a template inside a `<form>`, and in child components.
    `BrnPopoverPortal` provides `ControlContainer: null` on its template node, so every overlay built on it is isolated (owner's decision, 2026-12-08; ng-primitives puts the same provider on its popover element). A form inside the content still wins. `*brnJoinForm="f"` rejoins an outer `NgForm` explicitly, `[formGroup]` a reactive one. Breaking for 1.x, which leaked the outer form: migration row `popover-1x:form-isolation`.
52. `ngp-55` **signal forms: a field inside the moved content binds** (browser)
53. `ngp-56` **positions when rendered by a child component of the template** (browser)
54. `ngp-57` **positions when applied through `hostDirectives`** (browser)
55. `ngp-58` **positions when a component class is the content** (browser)
56. `ngp-59` **a kept-mounted popover keeps positioning after reopening** (browser)

## Scroll and visibility

60. `ngp-60` **closes on ancestor scroll when scroll behavior is `close`** (model + browser): the `scroll` event.
    The listener starts one frame after the open, so a scroll in the same task as the open, before or after it, does
    not close; the next one does. brn-popover-scroll-at-open.spec.ts pins that as it is today. The commit that added
    the wait (d08cadf5d) gives no reason. A guess: scrolling caused by the opening itself must not close the popup.
61. `ngp-61` **an input value overrides the configured default** (browser): DI config versus input.
62. `ngp-62` **flags the popover while its trigger is scrolled out of view** (browser): `data-anchor-hidden`.

## Not applicable

ng-primitives' writable state API (13 tests of `setPopover`, `setPlacement`, `setDisabled` and similar setters, plus a warning on direct writes) has no counterpart: Spartan sets these through inputs. Three attribute tests use ng-primitives' names (`data-placement`, `data-overlay`, `aria-describedby` from trigger to popover) where we follow Base UI's.

**Model additions from this file:** `content-removed` event; the accessible-name fallback to the trigger; `destroyed` emits nothing and ignores opens.

# Angular-specific traces

From our own design discussion. None of these exist in Base UI or ng-primitives in this form. Every browser test here runs twice: zone.js with a Default host, and zoneless with an OnPush host.

## Change detection

1. `ng-1` **every browser trace above passes in both modes** (browser): any difference between the two runs is a bug.
   brn-popover-modes.spec.ts reads every popover-next spec and checks that each one that renders a component runs under `describe.each(brnChangeDetectionModes)`; the e2e pages run in both builds.
2. `ng-2` **a zone.js app does not run change detection on pointer moves over the page while a hover popover waits** (browser): listeners run outside the zone and only signal changes trigger checks.
3. `ng-3` **the consumer sets `open` and a user event closes it in the same tick** (model + browser): one defined result, no "expression changed after checked" error in dev mode.
4. `ng-4` **no output fires after destroy** (browser): the NG0953 case; covered by trace 24 of the ng-primitives list in the model.

## Lifecycle

5. `ng-5` **`defaultOpen` with a Title that injects the popover renders without NG0200** (browser): content is created in `ngOnInit`, never in a constructor.
6. `ng-6` **focus moves into the popup only after it is rendered** (browser): `afterNextRender`.
7. `ng-7` **the popover uses no `effect()`** (lint): enforced by a rule, not a test.

## Templates and structural directives

8. `ng-8` **a binding written next to `*brnPopoverPortal` throws a clear error in dev mode** (browser)
   angular: "a portal input written as a static attribute next to *brnPopoverPortal throws in dev mode". A bound portal input written there is Angular's own build error NG8002; a static attribute with a portal input's name (`container`, `handle`, `context`) lands on the content, so `BrnPopoverPortal` throws in dev mode when it places a content root carrying one, and names the `*brnPopoverPortal="let ctx; container: '…'"` form.
9. `ng-9` **more than one top-level element in the portal template throws in dev mode** (browser)
10. `ng-10` **parts work whatever order the consumer's `imports` lists them in** (browser): the same template with two import orders.
11. `ng-11` **the trigger inside an `@if` that flips while open** (model + browser): `trigger-removed`, still open, focus fallback on close.
12. `ng-12` **Title and Description inside `@if`, `@for` or a child component register and unregister** (browser): `aria-labelledby` follows.

## Dependency injection

13. `ng-13` **a select inside a popover's content finds its own popover, not the outer one** (browser): to check against today's 1.x code first; if it fails there, it is a 1.x bug for its own issue.
    hlm-popover-select.spec.ts: the 1.x select injects the 1.x `BrnPopover` class, which popover-next never provides, so it finds its own. Choosing an option is still an outside press for popover-next, because the 1.x select's CDK overlay is not in the overlay tree; that waits for the select rewrite.
14. `ng-14` **`provideBrnPopoverConfig` at app, route and component level** (browser): the nearest one wins.
15. `ng-15` **content declared in a template gets services from where it was declared** (browser)

## Inputs (fail early)

16. `ng-16` **unknown `side`, `align` or modal value throws, naming the allowed values** (unit)
17. `ng-17` **an empty id or one with whitespace throws** (unit)
18. `ng-18` **NaN, Infinity or a negative delay throws; NaN or Infinity as an offset throws** (unit)
19. `ng-19` **an offset function returning NaN throws when positioning calls it** (unit)
    Not done here: the tooltip branch replaces the offset handling in brn-float.ts (`brnResolveOffset`), which throws on a non-finite result; the test goes with that change.
20. `ng-20` **an unknown trigger id passed to the handle throws** (unit)

## Server rendering

21. `ng-21` **`defaultOpen` renders the content on the server** (server; deliberate difference; not applicable)
    A deliberate difference, because Base UI wins: its `FloatingPortal` creates the portal node in an effect, so nothing of a popup is in the server HTML and the browser shows it after hydration. `BrnPopoverPortal` does the same: on the server its mount is the explicit `server` state and mounts nothing, while the model stays open (the trigger is rendered with `aria-expanded="true"` and `aria-controls`). `brn-popover.server.spec.ts` pins it (ng-23). No migration row: 1.x rendered its CDK overlay only in the browser.
22. `ng-22` **ids match between server and browser, so `aria-controls` survives hydration** (server + browser)
    Server half: `brn-popover-hydration.server.spec.ts`: the trigger's `aria-controls` names the content id, and a second render repeats every id (a counter per root injector, in creation order). Browser half: `popover-next.hydration.spec.ts` on the `default-open` test page, served by SSR with `provideClientHydration()`: the hydrated trigger keeps the server's `id` and `aria-controls`, and the popup the browser then shows has that id.
23. `ng-23` **`defaultOpen` content moved to the end of `<body>` hydrates without errors or flicker** (server + browser)
    Answered as Base UI does: the content is not rendered on the server, so there is nothing to move or hydrate. Server: `brn-popover.server.spec.ts` and `brn-popover-hydration.server.spec.ts` (no popup, no positioner, the trigger open, the hydration state present). Browser: `popover-next.hydration.spec.ts`: the `default-open` page hydrates without an NG0 error, then shows the popup, and Close closes it. Before the change the page never became ready (`Expecting instance of DOM Element` from `validateSiblingNodeExists`, because the portal's view was serialized as a dehydrated view of its anchor while its node sat at the end of `<body>`).
24. `ng-24` **nothing touches `document` or `window` while the directives are created** (server)

## Overlay tree, per app

25. `ng-25` **two Angular apps on one page each have their own tree** (browser; deliberate difference; not applicable): Escape in one app does not close the other app's popover.
    A deliberate difference from this trace, because Base UI wins: each app's root injector has its own tree (nesting and the top overlay are per app), but every tree listens on the shared `document`, so one Escape closes the top popover of each app. Base UI does the same: every open popup's dismiss hook listens on the document, whatever React root it is in. `brn-popover-two-apps.spec.ts` pins that: two bootstrapped apps, two trees, one Escape from inside app A closes A's nested popover and B's popover and leaves A's outer one open. No migration row: 1.x used the CDK keyboard dispatcher, one per root injector on the shared body, which also closes the top overlay of each app.
26. `ng-26` **the tree adds its document listeners with the first open overlay and removes them with the last** (browser)

## Popup size

The engine owns one size state per popup (`model/brn-popover-size.ts`), after Base UI's `usePopupAutoResize`. A popup has it only while a viewport is registered.

27. `ng-27` **the size model lists one outcome for every kind and every event** (model): `brn-popover-size-transition-table.spec.ts`, with meta tests for every kind, every event type, every context value and every pair.
28. `ng-28` **on open the positioner gets the measured size and the popup stays `auto`; without a viewport nothing is written** (browser): `--positioner-width` and `--positioner-height` on the positioner, `--popup-width` and `--popup-height` on the popup, as in Base UI.
29. `ng-29` **a content change goes from the old size to the new one** (browser): the popup variables hold the old size, then the new one a frame later, then `auto` once the popup's animations end; the positioner has the new size at once. Sampled frame by frame: the width and height only grow, pass through sizes in between, and a popup above its trigger keeps its bottom edge.
30. `ng-30` **off the browser a frame wait is refused and nothing measures** (server): `brnTimeStart` is the rule; `BrnTimeExecutor` used to call `requestAnimationFrame` there and throw.
31. `ng-31` **removing the viewport removes the size variables** (browser; deliberate difference)
    Base UI leaves `--popup-*` and `--positioner-*` on the elements when the Viewport unmounts while the popup stays open: its effect only restores the anchoring styles. We remove them, because a positioner with a fixed size and nothing left to update it keeps the size of content that is gone. Affects only a popup whose viewport is removed while it is open. No migration row: 1.x has no viewport.
32. `ng-32` **the logical sides `inline-start` and `inline-end` follow the text direction** (browser)
    `side` takes Base UI's two logical sides. `brnPhysicalSide` turns them into `left` or `right` when the popup is placed, by the direction of the anchor, and again when the direction changes. As in Base UI (`getLogicalSide` in `useAnchorPositioning.ts`), `data-side` on the positioner, popup and arrow, `placement().side` and the side an offset function reads name the placed side logically when a logical side was asked for: a flipped `inline-start` reports `inline-end`, and a fallback to the other axis reports `top` or `bottom`. A physical side is reported as itself in either direction. `placement().physicalSide` holds the physical side, which the popup's anchoring, the transform origin and the arrow geometry use (`brn-popover-logical-side.spec.ts`, `brn-placement.spec.ts`).

## 1.x

### libs/brain/popover/src/lib/brn-popover.spec.ts

1. `old-pop-1` **restores focus to the trigger by default** (browser; covered)
   brain (`brn-popover.spec.ts`): "opens on a trigger press, in the body, and closes on the second press with focus back on the trigger".
2. `old-pop-2` **does not restore focus when disabled through provideBrnPopoverDefaultOptions** (browser; breaking popover-1x:sym-default-options)
   The app-wide option is gone. Each popover still takes `finalFocus`, and `finalFocus` false keeps focus where it is.

### libs/helm/popover/src/lib/hlm-popover.spec.ts

1. `old-pop-3` **passes the ambient rtl direction to the opened overlay** (browser; covered)
   brain (`positioning/brn-float.spec.ts`): "lines up the end edges for end, and mirrors start when the trigger is in right-to-left text". The direction now comes from the text direction of the trigger, not from the `Directionality` service.
2. `old-pop-4` **passes ltr to the overlay by default** (browser; covered)
   brain (`positioning/brn-float.spec.ts`): the same test, whose first half places an end-aligned popup with the default left-to-right direction.

### libs/helm/popover/src/lib/hlm-popover-nested.spec.ts

1. `old-pop-5` **closes only the nested content and keeps the parent content open** (tree; covered)
   `overlay-tree/brn-overlay-tree.spec.ts`: "opening a nested popover from inside keeps the outer one: its trigger and popup count as inside". A press on the nested trigger is not outside for the parent.

### libs/helm/popover/src/lib/hlm-popover-animation.spec.ts

1. `old-pop-6` **keeps the panel mounted while the exit animation runs, then disposes it** (browser; covered)
   brain (`brn-popover-animations.spec.ts`): "keeps the popup with data-ending-style until the exit transition ends, then removes it".
2. `old-pop-7` **pins the exit animation to its final frame so it cannot snap back before disposal** (browser; covered)
   brain (`brn-popover-animations.spec.ts`): "holds the last exit keyframe while closing and restores the fill mode on reopen".
3. `old-pop-8` **cancels the pending teardown when reopened mid-animation** (browser; covered)
   brain (`brn-popover-animations.spec.ts`): "keeps the popup open when it is reopened during the exit transition".
4. `old-pop-9` **disposes the panel promptly when there is no exit animation** (browser; covered)
   brain (`brn-popover-content-swap.spec.ts`): "completes the open and the close at once without animations, and removes the popup".

### libs/helm/popover/src/lib/hlm-popover-focus.spec.ts

1. `old-pop-10` **moves focus to the first tabbable element in the content on open** (browser; covered)
   e2e (`popover-next.spec.ts`): "Enter opens it, focus moves inside, Escape closes it". The first field of the story gets focus.
2. `old-pop-11` **restores focus to the trigger when dismissed with Escape** (browser; covered)
   e2e (`popover-next.spec.ts`): the same test.
3. `old-pop-12` **leaves focus on the trigger when the content has no tabbable element** (browser; breaking popover-1x:root-auto-focus)
   With nothing tabbable inside, the popup itself takes focus.
4. `old-pop-13` **keeps the parent open while the nested child is the topmost overlay** (browser; covered)
   brain (`brn-popover.spec.ts`): "keeps the parent open when pressing inside a nested popover".
5. `old-pop-14` **dismisses the topmost (child) overlay first on an outside pointer event** (browser; breaking popover-1x:behaviour-outside-press-nested)
   1.x kept the parent open. The rewrite closes the child and then the parent, as Base UI and ng-primitives do (`ngp-15`). No migration row says so yet.

### libs/helm/popover/src/lib/hlm-popover-overlay.spec.ts

1. `old-pop-15` **is non-modal: opens without a backdrop (issue #3)** (browser; covered)
   brain (`brn-popover-modal.spec.ts`): "renders no internal backdrop when modal is %s".
2. `old-pop-16` **does not move focus into the content when autoFocus is disabled** (browser; breaking popover-1x:root-auto-focus)
3. `old-pop-17` **does not dismiss on outside pointer events when closeOnOutsidePointerEvents is false** (browser; breaking popover-1x:root-close-on-outside)
4. `old-pop-18` **dismisses on a true outside pointer event** (browser; covered)
   brain (`brn-popover.spec.ts`): "closes on a press outside, with the reason".
5. `old-pop-19` **closes without re-opening when an open trigger is clicked (no outside-dismiss race)** (browser; covered)
   brain (`brn-popover.spec.ts`): "opens on a trigger press, in the body, and closes on the second press with focus back on the trigger".
6. `old-pop-20` **assigns a unique overlay id per instance (no duplicate-id collision)** (browser; covered)
   e2e (`popover-next.spec.ts`): "two popovers open at once have different ids, each named by its trigger's aria-controls".
7. `old-pop-21` **does not emit on the closed output after the host is destroyed (NG0953 guard)** (browser; covered)
   brain (`brn-popover-angular.spec.ts`): "no output fires after destroy, even mid-close".

### apps/ui-e2e/src/popover/popover.manual.spec.ts

1. `old-pop-22` **keeps content at its own width rather than squeezing it into the space left** (browser; covered)
   e2e (`popover-next.scroll.spec.ts`): the same title.
2. `old-pop-23` **follows a trigger that scrolls out of view instead of holding itself against the edge** (browser; covered)
   e2e (`popover-next.scroll.spec.ts`): the same title.
3. `old-pop-24` **honours the scroll strategy the wrapper now forwards** (browser; covered)
   e2e (`popover-next.scroll.spec.ts`): "closes when the page scrolls".
4. `old-pop-25` **keeps the panel on its trigger when the enclosing container scrolls** (browser; covered)
   e2e (`popover-next.scroll.spec.ts`): the same title.

### apps/ui-e2e/src/popover/popover.spec.ts

1. `old-pop-26` **click on trigger should open, click on close should close, click outside should close** (browser; covered)
   e2e (`popover-next.spec.ts`): "a non-modal popup takes focus with tabindex -1 and no aria-modal; Close, then a press outside, close it", with the axe scan and `aria-haspopup` in "opens from the trigger, is labelled by its title, and returns focus when closed". 1.x also checked that the popup had no `aria-labelledby`; the rewrite labels it by its Title as in Base UI; the trigger fallback follows ng-primitives (`ngp-1`).
2. `old-pop-27` **clicking an outside button should close the popover and activate the button** (browser; covered)
   e2e (`popover-next.spec.ts`): "a press outside closes it and still reaches the button underneath".
3. `old-pop-28` **tab and enter on trigger should open, escape should close** (browser; covered)
   e2e (`popover-next.spec.ts`): "Tab to the trigger and Enter opens it non-modal; Escape closes it back to the trigger".
4. `old-pop-29` **tab and space on trigger should open, tab through content, escape should close** (browser; covered)
   e2e (`popover-next.spec.ts`): "Space opens it, Tab moves through the content, Escape closes it, and Space opens it again". The test tabs inside the content only: a Tab past the last element of a non-modal popup closes it and moves on, as in Base UI (`root-27`).

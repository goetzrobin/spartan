# Dialog traces

Sources, each test listed once:

- Base UI `packages/react/src/dialog`, commit 37df60d (v1.10.0), with the shared suites its tests call (`packages/react/test`). Ids `dlg-<n>`.
- The Base UI alert dialog tests are in `libs/brain/alert-dialog-next/parity/alert-dialog-traces.md`.
- ng-primitives `packages/ng-primitives/dialog`, commit 9c4c57d. Ids `ngdlg-<n>`.
- 1.x tests of the dialog, commit 2e76e127. Ids `old-dlg-<n>`.

The dialog is a thin layer over the popover engine (`libs/brain/popover-next`): every part is a popover part applied through `hostDirectives`. `BrnDialog` adds one provider, `BRN_POPOVER_SURFACE`, which changes four things in the engine: `modal` defaults to true, the dialog counts as having a Close part, the backdrop covers the trigger and waits for its exit animation, and nothing is positioned. Each note holds the layer and one status:

- **covered**: a dialog test proves it. The spec and test title follow; the test carries the id as a tag.
- **shared**: the dialog runs the same engine code, and the popover trace named after the word already has a test (`libs/brain/popover-next/parity/popover-traces.md`). Those tests run a popover, so without the four changes above.
- **gap**: we have the behaviour, or should, and no test proves it. The missing test follows. "waits for" names a primitive that is not on the new engine yet.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the test is about React, or about an API of the other library that has no counterpart here. These are in the last section.

Layers: **model** (events into `next()`), **tree** (the overlay tree), **browser** (real DOM). A dialog test file is always a browser test.

Spec files: `brain` is `libs/brain/dialog-next/src/lib/brn-dialog.spec.ts`, `service` is `libs/brain/dialog-next/src/lib/brn-dialog.service.spec.ts`, `helm` is `libs/helm/dialog-next/src/lib/hlm-dialog.spec.ts`, `e2e` is `apps/ui-e2e/src/dialog-next/dialog-next.spec.ts`.

A note that names a file, such as `brn-dialog-options.spec.ts`, means the spec of that name in `libs/brain/dialog-next/src/lib`.

A family (`describe.for`, `it.each`) is one line.

"Reading" below means I read our code and no test was run for it. "Ran a probe" means I ran a throwaway browser test against the dialog and deleted it afterwards.

# Base UI dialog tests

## DialogRoot.test.tsx

The file also calls `popupConformanceTests`, `popupDismissConformanceTests` (since v1.10.0) and `dialogRootSharedTests`, listed further down. The blocks from `rewires dismiss interactions` to `prop: onOpenChangeComplete` sit in a `describe.for` and run three times: contained, detached and multiple detached triggers.

1. `dlg-1` **ignores a native click whose pointerdown opened the dialog** (browser; covered)
   brn-dialog-options.spec.ts: "ignores the click of the press that opened it, and closes on the next press outside". The overlay tree skips an overlay that registered after the press started.
2. `dlg-2` **keeps trigger ownership when another trigger mounts while open** (browser; covered)
   brn-dialog-handles.spec.ts: "leaves the open trigger marked when another trigger is created while the dialog is open".
3. `dlg-3` **rewires dismiss interactions after closing and reopening** (browser; covered)
   brn-dialog-conformance.spec.ts: "dismisses on Escape and on an outside press again after closing and opening once more". A non-modal dialog, as in Base UI.
4. `dlg-4` **ARIA attributes** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts". helm: "opens a labelled modal dialog with a styled backdrop and its own close button". Base UI runs it non-modal; ours is modal. The ids are the same code either way.
5. `dlg-5` **keeps accessible names and descriptions in sync when label parts change** (browser; covered)
   brn-dialog-labels.spec.ts: "swaps the title and description for new ones, then drops both attributes when none is left and no trigger opened it". A dialog without a title that a trigger opened is labelled by that trigger; Base UI leaves it without a name.

### prop: onOpenChange

6. `dlg-6` **reports no trigger when closing with an initial trigger id that is not mounted** (browser; covered)
   brn-dialog-handles.spec.ts: "reports the id it was given when it closes". `openChangeDetails.triggerId` is the id passed to `handle.open(id)`.
7. `dlg-7` **calls onOpenChange with the reason for change when user clicks backdrop while the modal dialog is open** (browser; covered)
   brain: "closes on a press on the backdrop".
8. `dlg-8` **calls onOpenChange with the reason for change when user clicks outside while the non-modal dialog is open** (browser; covered)
   brn-dialog-conformance.spec.ts: "reports an outside press, and the trigger that opened it, when a non-modal dialog closes". The press lands on a non-focusable element, as Base UI's lands on the body: a press on a focusable element moves focus first and closes with `focus-out` (popover root-41).
9. `dlg-9` **detects clicks on user backdrop** (browser; covered)
   brain: "closes on a press on the backdrop". Ours has no Backdrop part: the engine creates the element and `provideBrnDialogBackdrop` styles it.
10. `dlg-10` **does not change open state on non-main button clicks** (browser; covered)
    brn-dialog-requests.spec.ts: "does not close on a press of the right mouse button on the backdrop".
11. `dlg-11` **emits a single internal openchange when closing on Escape** (browser; covered)
    brain: "closes on Escape and gives focus back to the trigger". The test compares the whole list of reported changes, so a second report on Escape would fail it. Base UI checks its internal store event; ours is the output.
12. `dlg-12` **does not emit internal openchange when an Escape close is canceled** (browser; covered)
    brain: "stays open when the close request is cancelled". Proves the dialog stays open. The internal event has no counterpart here.

### prop: disablePointerDismissal

13. `dlg-13` **$outcome the dialog when clicking outside if disablePointerDismissal=$disablePointerDismissal** (browser; covered)
    brn-dialog-options.spec.ts: "with modal $modal and disablePointerDismissal $disabled a press outside leaves it open: $stays". Base UI's name, `disablePointerDismissal`, on `BrnDialog` and as a `BrnDialogService` option. A refused press is not reported through `openChangeDetails`.

### outside press event with backdrops

14. `dlg-14` **uses intentional outside press with user backdrop (mouse): closes on click, not on mousedown** (tree; shared root-37)
15. `dlg-15` **uses intentional outside press with internal backdrop (modal=true): closes on click, not on mousedown** (tree; shared root-38)
    Removed upstream in v1.10.0 (03fb4c0). Its successor is popupDismissConformanceTests "closes on the click of an outside $pointerType press, not on the press" (#6488), which the dialog runs with the internal backdrop as the outside target; that is `dlg-229`.
16. `dlg-16` **closing via intentional outside press with user backdrop (modal=true): works when portaled into a shadow DOM** (browser; covered)
    brn-dialog-shadow.spec.ts: "closes on a press on its backdrop when it is portaled into an open shadow root". The container may be a `ShadowRoot`; the backdrop goes next to the content inside it, and the host stays usable.
17. `dlg-17` **closing via outside press: works when clicking another element inside the same shadow root** (tree; shared root-39)
    The tree half. Rendering the dialog inside a shadow root needs a portal container, which we do not have.
18. `dlg-18` **closes when the outside press targets the document** (browser; covered)
    brn-dialog-requests.spec.ts: "closes with the reason outside-press on a click whose target is the document".
19. `dlg-19` **suppresses only the click of a press that starts inside and ends on the document** (tree; shared root-70)
20. `dlg-20` **closing via outside press: works when clicking outside the shadow root** (tree; shared root-40)
21. `dlg-21` **closing via outside press: works for a modal dialog when clicking outside the shadow root** (tree; shared root-40)
    As the trace before, with `modal` true.

### exit transition

22. `dlg-22` **waits for the exit transition to finish before unmounting** (browser; shared conformance-29)
    brain "gives the backdrop the provided class and lets it finish its exit animation" adds the backdrop half, which only the dialog has.

### prop: modal

23. `dlg-23` **makes other interactive elements on the page inert when a modal dialog is open** (browser; covered)
    brain: "makes the rest of the page inert, locks scrolling and covers the trigger with a backdrop". e2e: "keeps Tab inside and the page behind it out of reach".
24. `dlg-24` **does not make other interactive elements on the page inert when a non-modal dialog is open** (browser; covered)
    brain: "does not block the page when modal is off". Like the Base UI test, ours checks that there is no backdrop; it does not look for `inert`.
25. `dlg-25` **should render an internal backdrop when `true`** (browser; covered)
    brain: "makes the rest of the page inert, locks scrolling and covers the trigger with a backdrop".
26. `dlg-26` **should not render an internal backdrop when `false`** (browser; covered)
    brain: "does not block the page when modal is off".

### several dialogs

27. `dlg-27` **does not dismiss previous modal dialog when clicking new modal dialog** (browser; covered)
    e2e: "its close button leaves the first dialog open and usable". Ours nests the second dialog in the first one's template; Base UI opens three siblings. The tree half is popover trace root-74-75.
28. `dlg-28` **dismisses non-nested dialogs one by one** (browser; covered)
    e2e: "a press on the backdrop closes one dialog at a time".

### nested popups

29. `dlg-29` **should not dismiss the dialog when dismissing outside a nested modal menu** (browser; covered)
    brn-dialog-menu-inside.spec.ts: "closes only a modal menu on a press outside it, then the dialog on the next press". The menu is modal, the default, so the press in the page corner lands on its backdrop, over the dialog's.
30. `dlg-30` **should not dismiss the dialog when dismissing outside a nested select popup** (browser; gap, waits for the select rewrite)
    Missing: the same with a select.
31. `dlg-31` **should not close the parent menu when Escape is pressed in a nested dialog** (browser; covered)
    brn-dialog-menu-inside.spec.ts: "closes only the dialog on Escape and leaves the menu open". The dialog trigger is a menu item with `closeOnClick` false, and the dialog is declared in the menu content.

### pointerdown removal

32. `dlg-32` **moves focus to the popup when a focused child is removed on pointerdown and outside press still dismisses** (browser; shared root-46)
33. `dlg-33` **dismisses on first outside click after NumberField scrub interaction (pointer lock path)** (browser; gap, waits for the number field rewrite)
    Missing: a press that starts inside and never ends in a click, then one outside click closes. Reading: the tree keeps the start of a press until the next `click`, so a press with no click leaves it set; see the report.

### prop: onOpenChangeComplete

34. `dlg-34` **waits for a restarted enter animation to finish** (browser; covered)
    brn-dialog-exit.spec.ts: "waits for an enter animation that was swapped for another while it ran". The first animation would end before the second; `openChangeComplete` fires once, after the second.
35. `dlg-35` **does not get called on open when dismissed during the enter animation** (browser; covered)
    brn-dialog-requests.spec.ts: "reports one completed change, the close, when it is dismissed during its enter animation".

### presses and Escape across dialogs

36. `dlg-36` **does not close on a right-button outside press** (browser; covered)
    brn-dialog-options.spec.ts: "does not close on a press of the right mouse button outside". Was a tree trace; the dialog test runs the tree in a browser.
37. `dlg-37` **closes one sibling dialog per Escape press when several open together** (browser; covered)
    service: "opens a second dialog over the first and closes them one at a time". e2e: "a dialog opened from inside another one closes first". Two dialogs from `BrnDialogService`; Base UI opens three by `defaultOpen`.
38. `dlg-38` **closes the newest sibling dialog on Escape after an older one remounts its popup** (browser; covered)
    brn-dialog-escape-order.spec.ts: "closes the newer sibling dialog on Escape after the older one creates its content again". The older dialog's content sits in a keyed `@for` inside the portal element.
39. `dlg-39` **closes a popover opened during a nested dialog, not the parent, on Escape after the nested dialog closes** (browser; covered)
    brn-dialog-escape-order.spec.ts: "closes a popover opened while a nested dialog was open, not the parent, on Escape once the nested dialog has closed". Our popover has no `initialFocus` input and takes focus when it opens, so focus is in the popover, not on `<body>`, when Escape is pressed.

### closed shadow root

40. `dlg-40` **keeps the parent open on close (outer: $outer, nested: $nested)** (browser; covered)
    brn-dialog-shadow.spec.ts: "keeps the parent open when the nested $nested closes in a closed shadow root (outer: $outer, nested: $inner)", all fifteen cases. The overlay tree listens on every shadow root that holds open popup content, so presses and focus inside a closed root are seen with their real target. A nested portal without a container goes into the container of the portal it sits in, as Base UI's nested `FloatingPortal` uses its parent's portal node; the test checks it by a style that only the shadow root's stylesheet gives.
41. `dlg-41` **still dismisses on a press outside the popup** (browser; covered)
    brn-dialog-shadow.spec.ts: "still dismisses on a press outside the popup in a closed shadow root".

### touch outside press

42. `dlg-42` **closes a non-modal dialog without a backdrop** (browser; covered)
    brn-dialog-requests.spec.ts: "with modal %s and so no backdrop, a touch tap outside closes it". The dialog closes on the click that follows the tap, not on touchstart.
43. `dlg-43` **closes a trap-focus dialog without a backdrop** (browser; covered)
    brn-dialog-requests.spec.ts: "with modal %s and so no backdrop, a touch tap outside closes it". The dialog closes on the click that follows the tap, not on touchstart.
44. `dlg-44` **does not close when another touch is still active on touchend** (browser; covered)
    brn-dialog-touch.spec.ts: "stays open when one of two fingers is lifted while the other is still down". Real touches through the Chrome DevTools protocol; a one-finger tap in the same file closes it.
45. `dlg-45` **does not close when two touches are lifted simultaneously on touchend** (browser; covered)
    brn-dialog-touch.spec.ts: "stays open when two fingers are lifted together".
46. `dlg-46` **does not close when multiple touches move past the drag dismissal threshold** (browser; covered)
    brn-dialog-touch.spec.ts: "stays open when two fingers drag past the dismissal distance".
47. `dlg-47` **closes as soon as a single touch moves past the drag dismissal threshold** (browser; covered)
    brn-dialog-touch.spec.ts: "closes as soon as one finger drags past the dismissal distance, as an outside press". Real touches through the Chrome DevTools protocol. As Base UI's touch outside press, the overlay tree takes one finger that started outside an open overlay without a backdrop and moved more than 10px as an outside press of that overlay; two fingers never count (`dlg-46`). A modal dialog's backdrop catches the touch, so it is not dismissed by a drag, as in Base UI.

### external scroll lock handoff

48. `dlg-48` **keeps the page locked until it takes over, and unlocks on close** (browser; covered)
    brn-dialog-scroll-handoff.spec.ts: "keeps the page locked until it takes over, and unlocks on close", for the three third-party lockers. As in Base UI's scroll locker, a dialog that opens while the page is already locked by someone else waits, watching the attributes of `<html>` and `<body>`, until that lock is gone, then locks `<html>` itself; it saves and restores the `overflow-x` and `overflow-y` longhands, so a lock released meanwhile does not come back on close.
49. `dlg-49` **locks immediately when an external <body> lock cannot affect the page** (browser; covered)
    brn-dialog-scroll-handoff.spec.ts: "locks immediately when an external <body> lock cannot affect the page". Whether the page is locked is read from the element that scrolls the viewport (`<html>` when it has an `overflow` of its own, else `<body>`), as in Base UI. The test also checks that the `overflow-y` of `<html>` is given back on close.

### focus return

50. `dlg-50` **returns focus to the menu trigger when a detached dialog trigger unmounts** (browser; covered)
    brn-dialog-menu-focus.spec.ts: "returns focus to the menu trigger when a detached dialog trigger unmounts". The dialog's opener, the menu item, is gone; the way back recorded when it registered leads to the menu trigger.
51. `dlg-51` **does not return focus when unmounting the popup also replaces a focused outside element with $name** (browser; covered)
    brn-dialog-focus-return.spec.ts: "does not give focus back when its content goes away together with a focused outside element, replaced by $name". Two variants. A non-modal dialog kept open by `cancel()` while focus is outside; the content leaves the page in the same pass that swaps the focused element. Angular honours `autofocus` only on page load, so the first variant uses an element that focuses itself on init.
52. `dlg-52` **does not return focus when the popup unmounts together with an unrelated popover that has focus, mounting $name** (browser; covered)
    brn-dialog-focus-return.spec.ts: "does not give focus back when its content goes away together with a popover that has focus, mounting $name". Two variants. Base UI uses `disablePointerDismissal` to keep the dialog open; ours needs `cancel()`, because a non-modal dialog also closes when focus leaves it.
53. `dlg-53` **returns focus when an autofocused input has focus** (browser; covered)
    brn-dialog-menu-focus.spec.ts: "returns focus when an autofocused input has focus", for both variants. The menu leaves the overlay tree when it closes; the tree keeps the way back of a popup that left, so an opener inside it still leads to the menu trigger (`BrnOverlayTree.originOf`).
54. `dlg-54` **returns focus when the dialog closes together with $name** (browser; covered)
    brn-dialog-menu-focus.spec.ts: "returns focus when the dialog closes together with $name", both variants, each run twice.
55. `dlg-55` **returns focus after a nested popover that stays mounted closed first** (browser; covered)
    brn-dialog-menu-focus.spec.ts: "returns focus after a nested popover that stays mounted closed first", run twice.
56. `dlg-56` **returns focus when the dialog closes from a nested popover opened by hover** (browser; covered)
    brn-dialog-menu-focus.spec.ts: "returns focus when the dialog closes from a nested popover opened by hover", run twice.
57. `dlg-57` **keeps focus trapped when dialog content contains a non-scrollable scroll area** (browser; covered)
    brn-dialog-requests.spec.ts: "keeps Tab and Shift+Tab inside a trap-focus dialog that has nothing to tab to".
58. `dlg-58` **returns focus into the dialog when a close confirmation opened by an outside press closes** (browser; covered)
    brn-dialog-confirm-close.spec.ts: "returns focus into the dialog when a close confirmation opened by an outside press closes". As in Base UI's shared focus stack, the overlay tree remembers the last element focused in each open overlay that holds focus (modal or `trap-focus`). A dialog that opens while focus has fallen to `<body>` takes that element as the one to give focus back to. A non-modal overlay is not remembered, so `dlg-59` still holds.
59. `dlg-59` **does not leak a non-modal popup field into an unrelated dialog return focus** (browser; covered)
    brn-dialog-focus-return.spec.ts: "does not give focus to a field of a non-modal dialog when an unrelated dialog closes". The confirmation gives focus back to what had it when it opened, `<body>`.

### prop: disablePointerDismissal, added in v1.10.0

Added upstream in v1.10.0 (#6488, 03fb4c0), inside the `describe.for` that runs three times. Not in the delta of the re-pin plan: its title spans several lines.

60. `dlg-285` **$outcome a non-modal dialog when Tab moves focus out of it if disablePointerDismissal=$disablePointerDismissal** (browser; gap)
    Two variants. Missing: a test of a non-modal dialog where Tab from its Close part moves focus to a button after it: with `disablePointerDismissal` the dialog stays open, without it the dialog closes. Ours closes a non-modal dialog on `focus-out`; whether `disablePointerDismissal` keeps it open is not checked (reading).

## DialogRoot.detached-triggers.test.tsx

The file also calls `detachedTriggersConformanceTests`, listed further down. `createBrnDialogHandle` is the popover's handle under another name. No dialog test here uses a handle, a payload or a trigger outside the dialog.

### does not re-render inactive triggers

Base UI counts React renders of a third trigger. The Angular counterpart is that the third trigger's attributes never change.

1. `dlg-60` **when the popup opens and closes** (browser; covered)
   brn-dialog-handles.spec.ts: "does not touch an inactive trigger while another opens and closes the dialog".
2. `dlg-61` **when the popup moves to another trigger** (browser; covered)
   brn-dialog-handles.spec.ts: "does not touch an inactive trigger while the dialog moves between two others". `handle.open(id)` while the dialog is open moves it to that trigger (model step `moveByProgram`); a hover-opened popover and the same trigger are left alone.

### handle-backed dialogs and nesting

3. `dlg-62` **closes a nonmodal dialog on Escape from an inactive trigger inside a popover on every open** (browser; covered)
   brn-dialog-escape-order.spec.ts: "closes a non-modal dialog on Escape from its other trigger inside a popover, every time, and leaves the popover open".
4. `dlg-63` **opens a handle-backed dialog as topmost over a dialog that opened while it was closed** (browser; covered)
   brn-dialog-stack.spec.ts: "a dialog declared first and opened from inside a later one is on top: Escape and a backdrop press close it alone".
5. `dlg-64` **resets nested state recorded while open when a handle-backed dialog closes** (browser; covered)
   brn-dialog-nested-handles.spec.ts: "resets nested state recorded while open when a handle-backed dialog closes", zone and zoneless. Nesting is a model of its own (`model/brn-dialog-nesting-model.ts`): a dialog records the nested dialogs that open while it is open, from their open and close announcements, and forgets them once it is hidden, as Base UI's counts. A nested dialog that stays open while its parent closes and opens again is not counted.
6. `dlg-65` **updates the parent nested state each time a handle-backed nested dialog opens and closes** (browser; covered)
   brn-dialog-nested-handles.spec.ts: "updates the parent each time a nested dialog on a handle opens and closes". Nesting follows where the root is declared, here in the parent's content, whatever handle it uses.
7. `dlg-66` **keeps the parent nested state when a closed handle-backed nested dialog mounts** (browser; covered)
   brn-dialog-nested-handles.spec.ts: "keeps the parent nested state when a closed handle-backed nested dialog mounts", zone and zoneless. A closed dialog on a handle announces nothing, so the parent keeps its count. The press is dispatched straight onto the parent's backdrop, as Base UI's user-event does; a dialog with an open nested dialog is not the topmost and does not close on an outside press, as Base UI's `isTopmost`.

### handle-backed root ownership

8. `dlg-67` **opens from a descendant layout effect on initial mount** (browser; covered)
   brn-dialog-handle-payload.spec.ts: "opens from a child on the first render". `handle.open(null)` opens without a trigger. A child's `ngOnInit` stands in for React's descendant layout effect: the dialog is already attached to the handle, so no warning.
9. `dlg-68` **opens with a payload from a descendant layout effect on initial mount** (browser; covered)
   brn-dialog-handle-payload.spec.ts: "opens with a payload from a child on the first render". `handle.openWithPayload(payload)` opens without a trigger and gives the payload to the dialog that is attached to the handle.
10. `dlg-69` **closes from a descendant layout effect on an initially open root** (browser; covered)
    brn-dialog-options.spec.ts: "stays closed when a child closes it through the handle in its ngOnInit". The child closes through the handle in `ngOnInit`; a child constructor runs before the dialog has attached to its handle.
11. `dlg-70` **does not warn for a detached payload open in production** (browser; covered)
    brn-dialog-handle-payload.spec.ts: "does not warn for a detached payload open in production". Production is `ngDevMode` set to false, which `isDevMode()` reads, for the length of the test, as Base UI sets `NODE_ENV`.
12. `dlg-71` **ignores openWithPayload() after the root unmounts and keeps the remounted root without payload** (browser; covered)
    brn-dialog-handle-payload.spec.ts: "ignores openWithPayload() after the root unmounts and keeps the remounted root without payload". The payload is kept for the dialog it was given to, so a dialog created again has none.
13. `dlg-72` **associates the requested trigger when opened by id in the same commit a root attaches** (browser; covered)
    brn-dialog-handles.spec.ts: "marks the trigger a child opened by id in its ngOnInit, while the dialog is being created".

### multiple roots sharing one handle

14. `dlg-73` **does not warn when one root replaces another during a route transition** (browser; covered)
    brn-dialog-escape-order.spec.ts: "warns about nothing when one dialog on a handle replaces another, and the handle opens the new one".
15. `dlg-74` **keeps the newer root attached after the older root unmounts** (browser; covered)
    brn-dialog-handles.spec.ts: "drives the newer of two dialogs on one handle, and the older one again once the newer is gone".
16. `dlg-75` **restores control to the previous root when a newer overlapping root detaches** (browser; covered)
    brn-dialog-handles.spec.ts: "drives the newer of two dialogs on one handle, and the older one again once the newer is gone".

### multiple triggers within Root

17. `dlg-76` **keeps the payload reactive** (browser; covered)
    brn-dialog-handles.spec.ts: "shows the new payload when the payload of the active trigger changes".

### multiple detached triggers

18. `dlg-77` **attaches fresh root state when the root remounts after being unmounted while open** (browser; covered)
    brn-dialog-handles.spec.ts: "starts closed when it is created again after it was destroyed while open, and every trigger opens it".
19. `dlg-78` **resets stale payload when a handle-backed root remounts** (browser; covered)
    brn-dialog-handle-payload.spec.ts: "resets stale payload when a handle-backed root remounts".
20. `dlg-79` **notifies persistent detached triggers after attaching fresh root state on remount** (browser; covered)
    brn-dialog-handles.spec.ts: "starts closed when it is created again after it was destroyed while open, and every trigger opens it".
21. `dlg-80` **resets stale controlled open state when a handle-backed root remounts uncontrolled** (browser; covered)
    brn-dialog-handles.spec.ts: "starts closed when a dialog held open by [open] is created again without it".
22. `dlg-81` **keeps the payload reactive** (browser; covered)
    brn-dialog-handles.spec.ts: "shows the new payload when the payload of the active trigger changes".
23. `dlg-82` **closes a non-modal dialog with Escape from an inactive detached trigger** (browser; covered)
    brn-dialog-handles.spec.ts: "closes on Escape while focus is on a trigger that did not open it".

### imperative actions on the handle

24. `dlg-83` **associates an imperative open-by-id with a persistent detached trigger after the root remounts** (browser; covered)
    brn-dialog-handles.spec.ts: "opens by id with that trigger marked and its payload, after the dialog was created again".
25. `dlg-84` **does not associate the only rendered trigger when opened with a payload** (browser; covered)
    brn-dialog-handle-payload.spec.ts: "does not associate the only rendered trigger when opened with a payload".
26. `dlg-85` **does not let a trigger that mounts while open replace the programmatic payload** (browser; covered)
    brn-dialog-handle-payload.spec.ts: "does not let a trigger that mounts while open replace the programmatic payload".
27. `dlg-86` **keeps the programmatic payload when a controlled dialog declines a close request** (browser; covered)
    brn-dialog-handle-payload.spec.ts: "keeps the programmatic payload when a controlled dialog declines a close request".

## DialogPopup.test.tsx

The file also calls `popupFocusConformanceTests` twice, modal and non-modal, listed further down. It replaced `popupFocusPropsTests` in v1.10.0.

1. `dlg-87` **throws a descriptive error when rendered outside <Dialog.Root>** (browser; shared popup-2)
   The same check through `hostDirectives`, so the message names `brnPopoverPopup` and `brnPopover`, not the dialog parts.

### prop: keepMounted

2. `dlg-88` **should keep the dialog mounted when keepMounted=true** (browser; covered)
   brn-dialog-requests.spec.ts: "mounts a kept dialog hidden before its first open". A dialog created with `keepMounted` is in the document, hidden and marked `data-closed`, before it first opens, as in Base UI.
3. `dlg-89` **should not keep the dialog mounted when keepMounted=$name** (browser; covered)
   brn-dialog-requests.spec.ts: "has no content in the page before its first open without keepMounted". Nothing of the dialog is in the document before it opens, or after it closes.

### prop: id

4. `dlg-90` **keeps the generated id when undefined ($name)** (browser; shared conformance-19)
   Two variants, Dialog and AlertDialog; the second needs the alert dialog.

### prop: initialFocus

5. `dlg-91` **focuses the popup itself rather than inner content when opened by touch** (browser; covered)
   brn-dialog-requests.spec.ts: "focuses the content itself, not a field, after a touch press on the trigger". Removed upstream in v1.10.0 (03fb4c0). Its successor is popupFocusConformanceTests "focuses the popup instead of its first input when a tap opens it" (#6488), traced as `dlg-287`.

### prop: finalFocus

6. `dlg-92` **respects finalFocus when initialFocus points outside the popup** (browser; covered)
   brn-dialog-final-focus.spec.ts: "gives focus to finalFocus". Ours differs before the close: a modal dialog makes the page `inert`, so an `initialFocus` outside the popup cannot take focus, where Base UI focuses it. The test pins that, then the final focus the title is about.
7. `dlg-93` **moves final focus to trigger if initialFocus points outside the popup and finalFocus is not specified** (browser; covered)
   brn-dialog-final-focus.spec.ts: "gives focus to the trigger when finalFocus is not set". As the trace before.

### return focus when opened from a popup item

8. `dlg-94` **returns focus to the $name trigger** (browser; gap, waits for the select rewrite)
   Four variants. Missing: a controlled dialog opened from a select or menu item; after Escape, focus is on that select or menu trigger. Upstream keeps the menu mounted, so the item is still there but hidden. The same flow with a menu that unmounts is `dlg-53`, covered; the select variants wait for the select rewrite.
9. `dlg-95` **does not return focus to the trigger of a popover that opened by default** (browser; covered)
   brn-dialog-focus-return.spec.ts: "does not give focus to the trigger of a popover that opened by default".

### nested dialog count

10. `dlg-96` **provides the number of open nested dialogs as a CSS variable** (browser; covered)
    brn-dialog-nested.spec.ts: "counts the open dialogs nested in it in --nested-dialogs".
11. `dlg-97` **decrements the count when an open nested dialog is unmounted** (browser; covered)
    brn-dialog-nested.spec.ts: "lowers the count when an open nested dialog is removed".
12. `dlg-98` **does not change the count when a closed nested dialog is unmounted** (browser; covered)
    brn-dialog-nested.spec.ts: "keeps the count when a closed nested dialog is removed".
13. `dlg-99` **increments for nested alert dialog and decrements on close (cross-type)** (browser; covered)
    brn-dialog-nested.spec.ts: "counts and marks across kinds: any root that carries BrnDialogNesting, as the alert dialog does". The nesting is `BrnDialogNesting`, a host directive of the dialog and of the alert dialog root. This test nests the dialog with another root that carries it; brn-alert-dialog.spec.ts "counts nested dialogs of both kinds and marks them" does it with the real alert dialog.

### style hooks

14. `dlg-100` **adds the `nested` and `nested-dialog-open` style hooks if a dialog has a parent dialog** (browser; covered)
    brn-dialog-nested.spec.ts: "marks a nested dialog with data-nested and its parent with data-nested-dialog-open".
15. `dlg-101` **adds the `nested` and `nested-dialog-open` style hooks if a dialog has a parent alert dialog** (browser; covered)
    brn-dialog-nested.spec.ts: "counts and marks across kinds: any root that carries BrnDialogNesting, as the alert dialog does". As the trace before.

### Tab order of the popup content after focus leaves it

Added upstream in v1.10.0 (03fb4c0), for a non-modal dialog. They replace two FloatingPortal tests that this file did not trace.

16. `dlg-211` **restores it when focus returns without a related target** (browser; missing feature)
    Base UI takes the tabbable elements of a non-modal popup out of the Tab order (`tabindex="-1"`) when focus leaves it, and gives them back when focus returns, also from a `focusin` without a related target. Ours does not change the Tab order of the content; a non-modal dialog closes when focus leaves it.
17. `dlg-212` **keeps it when focus leaves without a related target** (browser; gap)
    Missing: a non-modal dialog test that sends a `focusout` without a related target from a button in the content and checks the button has no `tabindex` afterwards. Ours never changes the Tab order of the content, so it should hold.

### initial focus

18. `dlg-213` **focuses the popup and keeps focus on it on Tab when it has nothing tabbable** (browser; gap)
    Missing: a test of a modal dialog (the default) with nothing tabbable in it: focus goes to the content on open and stays there on Tab and Shift+Tab. `dlg-57` checks the same with `modal: 'trap-focus'`, not with a modal dialog.

## DialogBackdrop.test.tsx

Ours has no Backdrop part. The engine creates one backdrop element per modal dialog and `provideBrnDialogBackdrop` gives it a class.

1. `dlg-102` **has role="presentation"** (browser; covered)
   brn-dialog-requests.spec.ts: "has a backdrop with the role presentation".

### prop: forceRender

2. `dlg-103` **renders only the root backdrop by default** (browser; covered)
   brn-dialog-backdrop.spec.ts: "renders only the root backdrop by default". Ours has no Backdrop part: the engine creates one backdrop element per modal dialog, which catches presses as Base UI's internal backdrop does, and `provideBrnDialogBackdrop(class)` styles it. A dialog declared inside another dialog or alert dialog (`BrnDialogNesting`) leaves its backdrop unstyled unless `{ forceRender: true }` is passed, so the page is dimmed once. The test counts styled backdrops; the unstyled one is still in the page. Migration row dialog-1x:nested-backdrop.
3. `dlg-104` **always renders by default when not nested** (browser; covered)
   brain: "makes the rest of the page inert, locks scrolling and covers the trigger with a backdrop". brn-dialog-backdrop.spec.ts: "always renders by default when not nested".
4. `dlg-105` **renders only the root backdrop with multiple nesting levels** (browser; covered)
   brn-dialog-backdrop.spec.ts: "renders only the root backdrop with multiple nesting levels". As the first trace of this block.
5. `dlg-106` **always renders when true** (browser; covered)
   brn-dialog-backdrop.spec.ts: "always renders when true". `provideBrnDialogBackdrop(class, { forceRender: true })` styles the backdrop of every level.

## DialogClose.test.tsx

### prop: disabled

1. `dlg-107` **disables the button** (browser; covered)
   brn-dialog-options.spec.ts: "a disabled Close part is a disabled button and does not close".
2. `dlg-108` **custom element** (browser; covered)
   brn-dialog-options.spec.ts: "a disabled Close part on another element gets aria-disabled and does not close". On an element that is not a button the part gets `aria-disabled`, not `disabled`.

3. `dlg-109` **closes the dialog when undefined is passed to the `onClick` prop** (browser; covered)
   service: "closes with no result on Escape, on the close part and from the ref". e2e: "closes on Escape, on the backdrop, and from its close buttons, and gives focus back". The React half, an `onClick` of undefined, does not exist here; what is left is that the Close part closes.
4. `dlg-110` **does not request another close when clicked after the dialog has closed** (browser; covered)
   brn-dialog-requests.spec.ts: "reports nothing when the Close part of a closed, kept dialog is clicked".

## DialogDescription.test.tsx

### prop: render

1. `dlg-111` **describes the popup with the id of the render element** (browser; covered)
   brn-dialog-labels.spec.ts: "follows a title and a description whose id changes after they were created".

### with two descriptions

2. `dlg-112` **does not let an older description that unmounts clear the newer description** (browser; covered)
   brn-dialog-labels.spec.ts: "keeps the newer title and description when the older ones are removed".

## DialogTitle.test.tsx

### prop: render

1. `dlg-113` **labels the popup with the id of the render element** (browser; covered)
   brn-dialog-labels.spec.ts: "follows a title and a description whose id changes after they were created".

### with two titles

2. `dlg-114` **does not let an older title that unmounts clear the newer title** (browser; covered)
   brn-dialog-labels.spec.ts: "keeps the newer title and description when the older ones are removed".

## DialogTrigger.test.tsx

1. `dlg-115` **throws a descriptive error without a root or handle** (browser; shared trigger-2)
   The same check through `hostDirectives`, so the message names `brnPopoverTrigger` and `brnPopover`.

### prop: disabled

2. `dlg-116` **disables the dialog** (browser; covered)
   brn-dialog-options.spec.ts: "a disabled trigger button is disabled, cannot be reached with Tab and does not open". A disabled trigger that is a `<button>` now gets the `disabled` attribute; before, it only had `aria-disabled` and stayed in the Tab order.
3. `dlg-117` **custom element** (browser; shared trigger-4)

## DialogPortal.test.tsx

1. `dlg-203` **throws a descriptive error when a portaled part is rendered without <Dialog.Portal>** (browser; covered)
   brn-dialog-viewport.spec.ts: "throws a descriptive error". Base UI renders a Viewport outside a Portal; `brnDialogViewport` throws when it is not inside the `*brnDialogPortal` template.

Since v1.10.0 the file also calls `portalConformanceTests`, listed further down. The other tests of this file are under Not applicable.

## DialogViewport.test.tsx

1. `dlg-118` **renders only when the dialog is mounted by default** (browser; covered)
   brn-dialog-viewport.spec.ts: "renders only when the dialog is mounted by default, around the popup". The Viewport part is `brnDialogViewport`, the top-level element of the portal template.
2. `dlg-119` **stays mounted when used within a keepMounted portal** (browser; covered)
   brn-dialog-viewport.spec.ts: "stays mounted when the dialog keeps its content mounted, hidden while closed". Our `keepMounted` is on the root.

## Shared suite: popupConformanceTests

Called from DialogRoot.test.tsx with click triggers and the popup role `dialog`, so the suite's hover block does not run.

1. `dlg-120` **dismisses after a composition is dropped without compositionend** (tree; shared conformance-1)
   Moved upstream in v1.10.0 to popupDismissConformanceTests, same title (#6488, 03fb4c0), which DialogRoot.test.tsx calls.
2. `dlg-121` **preserves the popup for an IME Escape identified by $name** (tree; shared conformance-2-3)
   Moved upstream in v1.10.0 to popupDismissConformanceTests, same title (#6488, 03fb4c0), which DialogRoot.test.tsx calls.
3. `dlg-122` **opens the popup with the `open` prop** (model; shared conformance-4)
4. `dlg-123` **reports every close request while `open={true}` keeps the popup open** (model; shared conformance-5)
5. `dlg-124` **opens initially and remains uncontrolled** (model; shared conformance-6)
6. `dlg-125` **is ignored when `open={false}` is passed** (browser; covered)
   brn-dialog-requests.spec.ts: "ignores defaultOpen when [open]=%s is set". As in Base UI, the controlled `open` wins and `defaultOpen` is ignored (it used to throw).
7. `dlg-126` **is ignored when `open={true}` is passed, so Escape cannot close** (browser; covered)
   brn-dialog-requests.spec.ts: "ignores defaultOpen when [open]=%s is set". Escape only asks the parent to close, so the dialog stays open.
8. `dlg-127` **is called with the new open state and the change details** (browser; covered)
   brain: "closes on Escape and gives focus back to the trigger". Checks the reasons `trigger-press` then `escape-key`. The trigger in the details is not checked there; popover trace conformance-9 checks it in the engine.
9. `dlg-128` **keeps the popup closed when the open change is canceled** (browser; covered)
   brn-dialog-requests.spec.ts: "stays closed when the open request is cancelled, and the trigger is not marked open".
10. `dlg-129` **is not called when the `close` action is called while closed** (model; shared conformance-11)
11. `dlg-130` **is not called when the `close` action is called after the `open` prop opened and closed the popup** (model; shared conformance-12)
12. `dlg-131` **is called when the `close` action is called while open** (browser; covered)
    brn-dialog-conformance.spec.ts: "closes with reason imperative-action when api.close() is called while open". The change details name the trigger the dialog was opened from, as Base UI's `setOpen` fills in the active trigger for a close that carries none (`utils/popups/store.ts:461-466`, `store.test.ts:426`).
13. `dlg-132` **closes normally after a canceled close that asked to keep the popup mounted** (browser; covered)
    brn-dialog-unmount.spec.ts: "closes normally after a canceled close that asked to keep the popup mounted". `preventUnmountOnClose()` on `openChangeDetails`, from the popover engine; a cancelled close does not carry it over to the next close.
14. `dlg-133` **keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name** (browser; covered)
    brn-dialog-unmount.spec.ts: "keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name". Three variants. Also checks the content is marked `data-closed`, so it did close.
15. `dlg-134` **has the dialog role on the popup** (browser; covered)
    brain: "opens as a modal dialog that is labelled and described by its parts".
16. `dlg-135` **has the `aria-controls` attribute on the trigger** (browser; shared conformance-19)
17. `dlg-136` **opens on trigger click and sets `aria-expanded` on the trigger** (browser; covered)
    brain: "opens as a modal dialog that is labelled and described by its parts".
18. `dlg-137` **has the `aria-haspopup` attribute on the trigger** (browser; covered)
    brain: "opens as a modal dialog that is labelled and described by its parts". Checked before the dialog opens; Base UI checks it open and closed.
19. `dlg-138` **allows a custom `id` prop** (browser; shared conformance-22)
20. `dlg-139` **onOpenChangeComplete is not called on mount when closed** (model; shared conformance-24)
21. `dlg-140` **onOpenChangeComplete is called on open when there is no enter animation** (browser; covered)
    brn-dialog-conformance.spec.ts: "reports completion once on open and once on close when nothing animates".
22. `dlg-141` **onOpenChangeComplete is called on close when there is no exit animation** (browser; covered)
    brn-dialog-conformance.spec.ts: "reports completion once on open and once on close when nothing animates". `BrnDialogService` depends on it: `closed$` emits from `openChangeComplete`.
23. `dlg-142` **onOpenChangeComplete is not called on close when onOpenChange prevents unmounting after an await** (browser; covered)
    brn-dialog-unmount.spec.ts: "does not report a finished close when the handler prevents unmounting after an await".
24. `dlg-143` **onOpenChangeComplete is called on open once the enter animation finishes** (browser; shared conformance-28)
25. `dlg-144` **onOpenChangeComplete is called on close once the exit animation finishes** (browser; shared conformance-29)
26. `dlg-145` **removes the popup when there is no exit animation defined** (browser; covered)
    brain: "closes on Escape and gives focus back to the trigger".
27. `dlg-146` **hides the kept-mounted popup once the exit animation finishes** (browser; shared conformance-31)

### touch

Added upstream in v1.10.0 (03fb4c0). The block runs for click triggers; the dialog is modal, so all three run.

28. `dlg-214` **opens on a tap on the trigger** (browser; gap)
    Missing: a test that taps the trigger (touch `pointerdown`, `pointerup`, then the click) and checks the dialog opens with the reason `trigger-press`.
29. `dlg-215` **closes on another tap on the trigger** (browser; gap)
    Missing: a test that opens the dialog with a tap on the trigger and closes it with a second tap on the trigger. Upstream sends the events to the trigger itself; in a real browser the backdrop of our modal dialog covers the trigger, so the test has to send them the same way.
30. `dlg-216` **covers the page with a backdrop when a tap opens it** (browser; gap)
    Missing: a test that opens the dialog with a tap and checks there is a `role="presentation"` backdrop with `position: fixed`. brain "makes the rest of the page inert, locks scrolling and covers the trigger with a backdrop" opens it with a click, not a tap.

## Shared suite: popupDismissConformanceTests

Added upstream in v1.10.0 (#6488, 03fb4c0), called from DialogRoot.test.tsx with `outsidePressEvent: { mouse: 'intentional', touch: 'intentional' }`, the internal backdrop as the outside target and `stacksWithOtherInstances: false`. So the blocks for a sloppy press, the scrollbar and shadow root presses on the default outside element, elements added while open, presses inside the earlier of two instances and touch ownership in a shared container do not run. The suite also holds three tests that were traced elsewhere before: `dlg-120` and `dlg-121` (moved from popupConformanceTests) and the successor of `dlg-15`.

### Escape key

1. `dlg-217` **prevents the default action of the Escape key that closes it** (browser; gap)
   Missing: a dialog test that checks the Escape keydown that closes it has `defaultPrevented`. The overlay tree does it (`old-dlg-9`, for a dialog opened through the service), but no test of a declared dialog checks it.
2. `dlg-218` **passes the Escape keydown to onOpenChange** (browser; gap)
   Missing: a test that the `event` of `openChangeDetails` on an Escape close is the keydown that was dispatched.
3. `dlg-219` **keeps the default action of an Escape key whose close is canceled** (browser; gap)
   Missing: a test that an Escape whose close is cancelled with `cancel()` is not `defaultPrevented` and the dialog stays open.
4. `dlg-220` **closes only the later of two instances opened in $order on Escape, and the earlier on the next** (browser; gap)
   Two variants: declaration order and reverse. Missing: a test with two non-nested dialogs opened one after the other, in both orders: the first Escape closes the one opened last, the next Escape the other.

### IME composition

5. `dlg-221` **dismisses on an Escape after the composition ends** (browser; gap)
   Missing: a test that an Escape sent with `isComposing` during a composition leaves the dialog open, and an Escape after `compositionend` (and its short grace period) closes it.
6. `dlg-222` **$name** (browser; gap)
   Two variants: "preserves a reopened popup when the composition ends right before the Escape" and "dismisses a reopened popup when the composition ended while it was closed". Missing: a test that closes and reopens the dialog while a composition is open, and checks the Escape after it in both orders.

### outside press

7. `dlg-223` **closes on an outside click** (browser; gap)
   Missing: a test of this suite's shape: a click on the backdrop closes with the reason `outside-press` and reports one change. brain "closes on a press on the backdrop" checks the close.
8. `dlg-224` **stays open on a click inside the popup** (browser; gap)
   Missing: a test that a full mouse press and click on the content reports no change.
9. `dlg-225` **closes on an outside press that a listener on its target stops** (browser; gap)
   Missing: a test where the backdrop stops the propagation of `pointerdown`, `mousedown` and `click`, and a click on it still closes with `outside-press`.
10. `dlg-226` **stays open on a click inside after an outside click is stopped before its target** (browser; gap)
    Missing: a test where a capture listener on the document stops an outside click before its target, and a later click on the content does not close the dialog.
11. `dlg-227` **registers its document touch listeners as passive** (browser; gap)
    Missing: a test that every `touchstart`, `touchmove` and `touchend` listener the open dialog adds to the document is passive. The overlay tree adds `touchstart` and `touchmove` as passive (reading); `touchend` is not checked.
12. `dlg-228` **does not cancel the default action of an outside touchmove** (browser; gap)
    Missing: a test that a `touchmove` on the backdrop is not `defaultPrevented`.
13. `dlg-229` **closes on the click of an outside $pointerType press, not on the press** (browser; gap)
    Two variants: mouse and pen. Missing: a test that a mouse or pen press on the backdrop does not close, and the click after it does, with that click as the `event`. `dlg-15` stands for the mouse case through the popover engine (shared root-38); the pen case and the `event` are not checked.
14. `dlg-230` **stays open when a press starts inside and is released outside** (browser; gap)
    Missing: a test that a press on the content released on the backdrop, with its click on the body, does not close, and the next click on the backdrop does.
15. `dlg-231` **stays open when a press starts outside and is released inside** (browser; gap)
    Missing: as the trace before, with the press on the backdrop and the release on the content.
16. `dlg-232` **ignores only the first outside click after a press is dragged out** (browser; gap)
    Missing: a test that after a press dragged from the content to the backdrop, a click on the content and the first click on the backdrop do not close, and the second click on the backdrop does.
17. `dlg-233` **closes on an outside click after a right-click inside the popup** (browser; gap)
    Missing: a test that a right-button press and `contextmenu` on the content leave the dialog open, and a click on the backdrop after it closes.
18. `dlg-234` **stays open on the rest of the press that opened it** (browser; gap)
    Missing: a test where a `pointerdown` on another button opens the dialog and the compatibility `mousedown`, `mouseup` and click of that press do not close it. `dlg-1` covers the same with a real CDP click; this one sends the events by hand and then checks the next backdrop click closes.
19. `dlg-235` **closes on $name outside click without a press** (browser; gap)
    Three variants: keyboard, assistive technology, scripted. Missing: a test that a click on the backdrop with no press before it (`detail: 0`, with and without a `pointerType`, and after a click inside) closes with `outside-press`.
20. `dlg-236` **closes on an outside click whose press had only a pointerdown** (browser; gap)
    Missing: a test that a `pointerdown` without `mousedown` followed by a click on the backdrop closes.
21. `dlg-237` **ignores only an outside click right after the press is $name outside** (browser; gap)
    Two variants: released and canceled. Missing: a test where a press on the content has its default prevented and ends on the backdrop: the click right after is ignored, the next one closes.
22. `dlg-238` **closes on the next outside click when no click follows the release** (browser; gap)
    Missing: as the trace before, with no click after the release: the next click on the backdrop closes.
23. `dlg-239` **stays open on an outside click after $name while open** (browser; gap)
    Three variants: no press, a secondary-button press, a canceled press. Missing: a test that such a click on the backdrop does not close, and a full click after it does.
24. `dlg-240` **closes on the click after an outside tap, not on its touch or compatibility mouse events** (browser; gap)
    Missing: a test that a tap on the backdrop (touch pointer and touch events, then compatibility mouse events) closes only on its click.
25. `dlg-241` **stays open when an outside touch $name, then dismisses on a fresh tap** (browser; gap)
    Two variants: scrolls (moves 12px) and is canceled. Missing: a test that an outside touch that ends in `pointercancel` and `touchcancel` leaves the dialog open, and a fresh tap after it closes. Ours closes on a single finger that drags past the dismissal distance (`dlg-47`); this test cancels the touch instead.

## Shared suite: detachedTriggersConformanceTests

Called from DialogRoot.detached-triggers.test.tsx with click as the way to open, `aria-expanded` on the triggers, no Viewport, and a warning instead of a throw for an unknown trigger id. The first block runs twice: triggers inside the root and triggers outside it.

1. `dlg-147` **opens with any trigger on $interaction and marks only that trigger as active** (model + browser; shared detached-conformance-1)
2. `dlg-148` **sets the payload of the active trigger and renders content based on it** (model + browser; shared detached-conformance-2)
   The dialog renames the portal input to `brnDialogPortalHandle`; no dialog test uses it.
3. `dlg-149` **reports the trigger the popup was opened from for an Escape close** (model; shared detached-conformance-3)
4. `dlg-150` **reports no trigger for a close once the trigger the popup was opened from has unmounted** (model; shared detached-conformance-4)
5. `dlg-151` **reuses the popup DOM nodes when switching triggers** (browser; shared detached-conformance-5)
6. `dlg-152` **marks the trigger matching a controlled `triggerId` as active** (model + browser; shared detached-conformance-6)
7. `dlg-153` **opens initially with the payload of a non-first `defaultTriggerId`** (model + browser; shared detached-conformance-7)
8. `dlg-154` **allows controlling the open state and active trigger programmatically** (model + browser; shared detached-conformance-8)
9. `dlg-155` **keeps the trigger a controlled `triggerId` moved the popup to while it closes** (model; shared detached-conformance-9)

### detached triggers only

10. `dlg-156` **opens by trigger id with its payload and closes** (model + browser; shared detached-conformance-11)
11. `dlg-157` **opens unassociated with a warning when opened with an unregistered trigger id** (browser; covered)
    brn-dialog-handles.spec.ts: "throws when opened with an id that no trigger uses". `handle.open` with an id no trigger has throws.
12. `dlg-158` **ignores imperative calls while no root is attached and follows the root across remounts** (browser; covered)
    brn-dialog-conformance.spec.ts: "ignores calls while no dialog uses the handle, and follows the dialog across removal and re-creation". The handle warns in dev mode and does nothing.
13. `dlg-159` **registers a detached trigger declared after the root** (browser; shared detached-conformance-15)
14. `dlg-160` **keeps a detached trigger working $name** (browser; covered)
    brn-dialog-handles.spec.ts: "keeps a trigger working after it moved into another wrapper and back".

### triggers inside and outside the root, added in v1.10.0

Added upstream in v1.10.0 (#6488, 03fb4c0) to the first block, so it runs twice. It runs because the dialog passes a Close part. Not in the delta of the re-pin plan.

15. `dlg-286` **keeps focus in the popup when a controlled `triggerId` moves it to another trigger** (browser; gap)
    Missing: a test of an open dialog with a controlled trigger id and focus on its Close part: changing the trigger id to another trigger keeps the dialog open and focus on the Close part, with no focus given back to the first trigger.

## Shared suite: dialogRootSharedTests

Called from DialogRoot.test.tsx and, with the alert dialog parts, from AlertDialogRoot.test.tsx.

### prop: onOpenChange

1. `dlg-161` **reports the trigger and reason when opened by a trigger and closed by a close button** (model; shared conformance-9)
   No dialog test reads the reason `close-press`.
2. `dlg-162` **reports the trigger the popup was opened from for an Escape close** (model; shared detached-conformance-3)

### prop: actionsRef

3. `dlg-163` **unmounts the popup when the `unmount` method is called** (browser; covered)
   brn-dialog-unmount.spec.ts: "unmounts the popup when the `unmount` method is called". `BrnDialog.api.unmount()` is the action. The second trigger press is a programmatic `click()`: the backdrop of the modal dialog covers the trigger, where Base UI's user-event clicks through it.
4. `dlg-164` **clears manual unmount state after the `unmount` method is called** (browser; covered)
   brn-dialog-unmount.spec.ts: "clears manual unmount state after the `unmount` method is called".
5. `dlg-165` **closes the popup when the `close` method is called** (browser; covered)
   brn-dialog-conformance.spec.ts: "closes with reason imperative-action when api.close() is called while open". `BrnDialog` exposes `api.close()`.

### imperative actions on the handle

6. `dlg-166` **opens with a payload set programmatically** (browser; covered)
   brn-dialog-handle-payload.spec.ts: "opens with a payload set programmatically".

## Shared suite: popupFocusConformanceTests

Called twice from DialogPopup.test.tsx: for a modal and for a non-modal dialog, with `restoreFocus: 'popup'`. In v1.10.0 it replaced `popupFocusPropsTests` (#6488, 03fb4c0); traces `dlg-167` to `dlg-177` moved to it with the same titles and ids.

### prop: initialFocus

Ours has no `initialFocus` input. Focus goes to an element with the `autofocus` attribute, else the first tabbable element, else the content; after a touch press, to the content.

1. `dlg-167` **focuses the first focusable element by default** (browser; covered)
   brain: "moves focus into the dialog and keeps Tab inside it".
2. `dlg-168` **focuses the element of a ref** (browser; covered)
   brn-dialog-options.spec.ts: "focuses the element given as initialFocus".
3. `dlg-169` **focuses the right element when a function returns $name** (browser; covered)
   brn-dialog-options.spec.ts: "focuses the right element when the initialFocus function returns $name".
4. `dlg-170` **does not move focus when `false`** (browser; covered)
   brn-dialog-options.spec.ts: "does not move focus when initialFocus is false".
5. `dlg-171` **passes the interaction type to a function, and does nothing when it returns undefined** (browser; covered)
   brn-dialog-options.spec.ts: "passes the input type to the initialFocus function, moves no focus when it returns undefined, and does not call it on close". Ours passes the input of the press that opened it: `mouse`, `touch`, `pen`, `keyboard`, or null for an open from code.
6. `dlg-172` **is not called again when the popup closes** (browser; covered)
   brn-dialog-options.spec.ts: "passes the input type to the initialFocus function, moves no focus when it returns undefined, and does not call it on close".

### prop: finalFocus

7. `dlg-173` **focuses the trigger by default** (browser; covered)
   helm: "opens a labelled modal dialog with a styled backdrop and its own close button". e2e: "closes on Escape, on the backdrop, and from its close buttons, and gives focus back". Both close with a real press on a Close part, as Base UI does.
8. `dlg-174` **focuses the element of a ref** (browser; covered)
   service: "gives focus back to the element that had it before the dialog opened". `BrnDialogService` passes the element that had focus as `finalFocus`. The engine half is popover trace ngp-11.
9. `dlg-175` **focuses the right element when a function returns $name** (browser; covered)
   brn-dialog-options.spec.ts: "focuses the right element when the finalFocus function returns $name". A function that returns `null` or `true` means the trigger, as in Base UI; `undefined` and `false` move no focus. A plain `null` input still means no focus.
10. `dlg-176` **does not move focus when `false`** (browser; shared ngp-14)
11. `dlg-177` **passes the close type to a function** (browser; shared ngp-12)
    Ours passes the reason, such as `escape-key` or `close-press`, not the input type.

### prop: initialFocus, added in v1.10.0

The suite skips "moves focus into the popup right away when a screen reader press opens it" for the dialog (`immediateScreenReaderFocus: false`), so it is not listed. "focuses the popup instead of its first input when a tap opens it" is `dlg-287`; `dlg-91` traces the test it replaced.

12. `dlg-287` **focuses the popup instead of its first input when a tap opens it** (browser; gap)
    Runs for the modal and the non-modal dialog. brn-dialog-requests.spec.ts "focuses the content itself, not a field, after a touch press on the trigger" (`dlg-91`) checks one setup and opens with a synthetic pointerdown and click. Missing: the same check for both modal settings.
13. `dlg-263` **focuses the checked radio of a named group by default** (browser; gap)
    Missing: a test with two radios of one named group, the second checked: focus goes to the checked one on open.
14. `dlg-264` **focuses an element with autoFocus by default** (browser; gap)
    Missing: a test that on open focus goes to the element with the `autofocus` attribute, not to the first field. The note above says ours does it; no dialog test checks it.
15. `dlg-265` **moves focus into the popup one frame after a mouse press opens it** (browser; gap)
    Missing: a test that holds animation frames, opens with a mouse press, and checks the first field is not focused until the frame runs.

### prop: finalFocus, added in v1.10.0

16. `dlg-266` **uses the latest finalFocus target without moving focus while open** (browser; gap)
    Missing: a test that changes `finalFocus` while open, checks focus stays where it is, and after the close focus goes to the new target.
17. `dlg-267` **clears the keyboard close type before a programmatic close in the next keepMounted session** (browser; gap)
    Missing: a test with a kept dialog closed by Escape, opened again from code and closed from code: the `finalFocus` function must not get the Escape close again. Ours passes the reason, not the input type, so the test checks `imperative-action` where upstream checks an empty close type.
18. `dlg-268` **focuses the first tabbable element inside a target that is not focusable** (browser; gap)
    Missing: a test with `finalFocus` set to a wrapper element that is not focusable and holds a button: focus goes to the button on close.
19. `dlg-269` **does not move focus when a function returns $name** (browser; gap)
    Two variants: false and undefined. Missing: a test that a `finalFocus` function returning `false` or `undefined` leaves focus off the trigger after the close. `dlg-175`'s note says ours does it; brn-dialog-options.spec.ts tests the cases that move focus.
20. `dlg-270` **calls a function while the refs inside the popup are still set** (browser; gap)
    Missing: a test whose `finalFocus` function reads an element of the content on close and still finds it.
21. `dlg-271` **$name the focus ring of the trigger it returns to after a $closeWith close** (browser; missing feature)
    Two variants: shows after a keyboard close, leaves it to the browser after a pointer close. Ours does not pass `focusVisible` to `focus()` when it gives focus back.
22. `dlg-272` **does not scroll the page to the trigger it returns focus to** (browser; gap)
    Missing: a test that spies on the trigger's `focus` and checks it is called with `preventScroll: true` on an Escape close. The focus mover passes it (reading).
23. `dlg-273` **passes the close type of a click without a pointer type and $name** (browser; missing feature)
    Three variants. Ours passes the reason of the close to a `finalFocus` function, not the input type (`dlg-177`), so there is no close type to work out from the press before the click.

### Tab order

Added in v1.10.0. The first three run for the modal dialog, the other five for the non-modal one.

24. `dlg-274` **wraps focus within the popup on Tab and Shift+Tab** (browser; gap)
    Missing: a test with `initialFocus` false that focuses the Close part, then checks Tab goes to the first field and Shift+Tab back to the Close part. brain "moves focus into the dialog and keeps Tab inside it" checks Tab from inside, not this wrap.
25. `dlg-275` **hides the content outside the popup from assistive technology while open** (browser; gap)
    Missing: a test that an element after the dialog is inside `inert` or `aria-hidden="true"` while the modal dialog is open and not after it closes. brain "makes the rest of the page inert, locks scrolling and covers the trigger with a backdrop" checks the open half.
26. `dlg-276` **keeps live regions outside the popup exposed to assistive technology while open** (browser; gap)
    Missing: a test that an `aria-live` element outside a modal dialog is not inert or hidden while it is open. The page state keeps `[aria-live]` elements (reading).
27. `dlg-277` **keeps the content outside the popup exposed to assistive technology while open** (browser; gap)
    Missing: a test that nothing outside an open non-modal dialog is inert or hidden.
28. `dlg-278` **keeps the popup content exposed to assistive technology while open** (browser; gap)
    Missing: a test that the content, a field in it and the Close part of a non-modal dialog are not inert or hidden.
29. `dlg-279` **moves focus from the trigger into the popup on Tab** (browser; gap)
    Missing: a test of a non-modal dialog opened with `initialFocus` false: Tab from the trigger goes to the first field.
30. `dlg-280` **moves focus from the start of the popup back to the trigger on Shift+Tab** (browser; gap)
    Missing: as the trace before, Shift+Tab from the first field goes to the trigger.
31. `dlg-281` **closes and moves focus from the end of the popup to the element after the trigger on Tab** (browser; gap)
    Missing: a test that Tab from the last control of a non-modal dialog goes to the element after it in the page and the dialog closes.

### focus recovery

Added in v1.10.0 (`restoreFocus: 'popup'`).

32. `dlg-282` **$name** (browser; gap)
    Two variants: "keeps focus that moved elsewhere before the next frame" and "moves focus to the popup again when it is lost again before the next frame". Missing: a test that removes the focused button of the content, checks the content has focus at once, moves or drops focus, and checks the result after the next frame.
33. `dlg-283` **moves focus to the popup when the focused element inside it is removed** (browser; gap)
    Missing: a test that clicks a button of the content that removes itself, and checks the content takes focus. The focus keeper does it (reading).

## Shared suite: portalConformanceTests

Added upstream in v1.10.0 (#6488, 03fb4c0), called from DialogPortal.test.tsx with `exhaustive: true`, so every block runs. Ours: `*brnDialogPortal` takes a `container` (an element, a `ShadowRoot`, a selector, or null for the body) and puts the content itself there. There is no portal element and no `render` input, and an event in the content bubbles through the DOM from where the content is mounted. Many of these tests are about React commits, refs, Strict Mode and view transitions; they are counted for now, and moving any out of the total needs the owner's OK.

### prop: container

1. `dlg-242` **renders the popup inside an element** (browser; covered)
   brn-dialog-container.spec.ts: "renders a declared dialog in the container from its input".
2. `dlg-243` **renders the popup inside the element of a ref** (browser; gap)
   A ref is a `viewChild` signal bound to the `container` input here. Missing: a test whose container is an element of the host template, read through `viewChild`.
3. `dlg-244` **renders the popup inside a container that is set after the first render** (browser; gap)
   Missing: a test whose container input is null or unset at first and set to an element after the first change detection, before the dialog opens.
4. `dlg-245` **moves the popup when the container changes** (browser; gap)
   Missing: a test that changes the container input of an open dialog and checks the content moves into the new one. Not checked whether ours moves an open dialog (reading).
5. `dlg-246` **mounts only inside the ref of $name attached in the same commit (strict: $strict)** (browser; gap)
   Four variants: an ancestor or a later sibling, with and without Strict Mode. Missing: a test whose container element is created in the same change detection as the open dialog, before or after it in the template, and checks the content is never put in the body first.

### event propagation

6. `dlg-247` **dispatches a nested popup click once per ancestor (stopPropagation: $stopPropagation)** (browser; missing feature)
   Two variants. Upstream counts the click on the inner and outer portal elements and a React ancestor. Ours has no portal element, and the click bubbles through the DOM from where the content is mounted.
7. `dlg-248` **dispatches a bubbling event from the popup to React ancestors once** (browser; missing feature)
   A click in the content does not reach the elements around the place where `*brnDialogPortal` is declared: Angular events follow the DOM, and the content is moved to the container.
8. `dlg-249` **dispatches a bubbling event from the popup to the portal element once** (browser; missing feature)
   Ours has no portal element.

### container resolution

9. `dlg-250` **mounts inside an ancestor ref before the next paint** (browser; gap)
   Missing: a test that the content is in a container element of the host template before the next animation frame after it is created.
10. `dlg-251` **mounts the popup once in a connected container when later updates replace its ref** (browser; gap)
    Missing: a test that replaces the container element several times in one change detection, and checks the content is created once and ends in the connected container.
11. `dlg-252` **$name a container that replaces a ref before it attaches** (browser; gap)
    Two variants: "moves the popup to" and "does not mount the popup in the default container for". Missing: a test that swaps or clears the container before it is in the page, and checks the content is never put in the body.
12. `dlg-253` **renders the popup in the default container when a ref stays empty** (browser; gap)
    Missing: a test whose container stays unset (a `viewChild` that matches nothing): the content goes to the body. brn-dialog-container.spec.ts checks a null container input, not one that stays empty.
13. `dlg-254` **mounts a popup $name inside the portal it is rendered in** (browser; gap)
    Two variants: without a container and with an empty ref. A nested portal without a container goes into the container of the portal it sits in (`dlg-40` note, checked by brn-dialog-shadow.spec.ts in a closed shadow root). Missing: a test of exactly this in the page, also with an empty container.
14. `dlg-255` **mounts deeply nested popups inside the refs of their ancestors** (browser; gap)
    Missing: a test with three levels of nested dialogs, each with a container element inside the level above.
15. `dlg-256` **mounts sibling popups in their ancestor refs without a commit for each** (browser; gap)
    Missing: a test that sibling dialogs with containers in an open dialog mount in one change detection, not one each.
16. `dlg-257` **keeps the popup connected when an exit animation removes its container in the same checkpoint** (browser; gap)
    Missing: a test where an exit animation removes the container element in the same microtask checkpoint as the content would move, and the content stays in the page.
17. `dlg-258` **$name without canceling the transition** (browser; gap)
    Four variants under a view transition: ancestor ref, later sibling ref, a ref replaced by cascading updates, a cleared container. Missing: a test that opens the dialog inside `document.startViewTransition` and checks it mounts once without cancelling the transition.
18. `dlg-259` **does not cancel a transition that reveals a hidden pending popup** (browser; gap)
    Upstream uses `React.Activity`. Missing: a test that reveals a hidden dialog content inside a view transition without cancelling it.

### prop: render

A matrix over nine kinds of `render` value: elements with and without children, functions that add children, wrap or portal the element, and components that spread, need one child, clone it or drop it.

19. `dlg-260` **renders the popup after the own children of the portal element** (browser; missing feature)
    Ours has no portal element and no `render` input.
20. `dlg-261` **dispatches a bubbling event from the popup to React ancestors once** (browser; missing feature)
    Runs for the three kinds that nest the popup in the portal element. As `dlg-248`, and there is no portal element.
21. `dlg-262` **dispatches a bubbling event from the popup to the portal element once** (browser; missing feature)
    Ours has no portal element.
22. `dlg-284` **mounts the popup content in the document when the portal element is replaced** (browser; missing feature)
    Ours has no portal element to replace.

# ng-primitives dialog tests

ng-primitives opens every dialog through `NgpDialogManager`; its trigger opens a new dialog on each press. Ours has a declarative dialog, which one trigger toggles, and `BrnDialogService` for dialogs opened from code.

## dialog-primitive.test.ts

### roles & attributes

1. `ngdlg-1` **should set role="dialog" on the dialog element** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
2. `ngdlg-2` **should set role="alertdialog" via the ngpDialogRole input** (browser; covered)
   brn-dialog-options.spec.ts: "takes the role alertdialog from dialogRole and stays a dialog that a press outside closes". The input is `dialogRole`. It only changes the role; `libs/brain/alert-dialog-next` is the primitive that also refuses outside presses.
3. `ngdlg-3` **should honour the config.role option passed to open()** (browser; covered)
   brn-dialog.service-lifecycle.spec.ts: "gives the content the role from the options". The option is `dialogRole`.
4. `ngdlg-4` **should set aria-modal="true" by default** (browser; covered)
   helm: "opens a labelled modal dialog with a styled backdrop and its own close button". service: "opens the component in a modal dialog that its title and description label". helm sets no `modal` input; the service passes its default.
5. `ngdlg-5` **should set tabindex="-1" on the dialog** (browser; covered)
   brn-dialog-requests.spec.ts: "gives the content tabindex -1".

### aria-labelledby / aria-describedby

6. `ngdlg-6` **should set aria-labelledby to the title id** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
7. `ngdlg-7` **should set aria-describedby to the description id** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
8. `ngdlg-8` **should omit aria-labelledby when there is no title** (browser; covered)
   brn-dialog-labels.spec.ts: "swaps the title and description for new ones, then drops both attributes when none is left and no trigger opened it". With a trigger the content is labelled by the trigger instead, popover trace ngp-1; this dialog opens by default, so it has none.
9. `ngdlg-9` **should omit aria-describedby when there is no description** (browser; covered)
   brn-dialog-labels.spec.ts: "swaps the title and description for new ones, then drops both attributes when none is left and no trigger opened it".

### unique ids

10. `ngdlg-10` **should generate a unique dialog id** (browser; covered)
    brn-dialog-requests.spec.ts: "gives every dialog, title and description its own id".
11. `ngdlg-11` **should generate a unique title id** (browser; covered)
    brn-dialog-requests.spec.ts: "gives every dialog, title and description its own id".
12. `ngdlg-12` **should generate a unique description id** (browser; covered)
    brn-dialog-requests.spec.ts: "gives every dialog, title and description its own id".

### open / close

13. `ngdlg-13` **should open a dialog and track it** (browser; covered)
    brn-dialog.service-lifecycle.spec.ts: "lists the open dialogs and drops each one when it has closed".
14. `ngdlg-14` **should close the dialog programmatically with a result** (browser; covered)
    service: "gives the component its context and hands the result to closed$".
15. `ngdlg-15` **should close the dialog when the close context callback is invoked** (browser; covered)
    service: "closes with a result through the close function on the context". service: "opens a template with the context as its implicit value".
16. `ngdlg-16` **should close all dialogs with closeAll** (browser; covered)
    brn-dialog.service-lifecycle.spec.ts: "closes every open dialog with closeAll() and then emits afterAllClosed once".

### backdrop / overlay click close

17. `ngdlg-17` **should close when pointerdown and click both occur on the overlay** (browser; covered)
    brain: "closes on a press on the backdrop". e2e: "closes on Escape, on the backdrop, and from its close buttons, and gives focus back".
18. `ngdlg-18` **should NOT close when the dialog itself is clicked** (browser; covered)
    brn-dialog-options.spec.ts: "does not close on a press inside the dialog, and the click still reaches a listener on the document".
19. `ngdlg-19` **should NOT close when pointerdown starts inside the dialog and click ends on the overlay** (tree; shared root-70)
20. `ngdlg-20` **should NOT close on overlay click when closeOnClick is false** (browser; covered)
    brn-dialog-options.spec.ts: "with modal $modal and disablePointerDismissal $disabled a press outside leaves it open: $stays". One input, `disablePointerDismissal`, stands for ng-primitives' `closeOnClick`, `closeOnOutsideClick` and the press half of `disableClose`.
21. `ngdlg-21` **should NOT close on overlay click when closeOnOutsideClick is false** (browser; covered)
    brn-dialog-options.spec.ts: "with modal $modal and disablePointerDismissal $disabled a press outside leaves it open: $stays".
22. `ngdlg-22` **should NOT close on overlay click when disableClose is true** (browser; covered)
    brn-dialog-options.spec.ts: "with modal $modal and disablePointerDismissal $disabled a press outside leaves it open: $stays". `disableClose` is `disablePointerDismissal` together with `[closeOnEscape]="false"`.

### document click propagation

23. `ngdlg-23` **should not prevent a click inside the dialog panel from reaching a document click listener** (browser; covered)
    brn-dialog-options.spec.ts: "does not close on a press inside the dialog, and the click still reaches a listener on the document".
24. `ngdlg-24` **should close a menu opened inside the dialog panel on an outside click, without closing the dialog** (browser; covered)
    brn-dialog-menu-inside.spec.ts: "closes a menu on a press on the dialog outside it, and the dialog stays open". A non-modal menu, so the press reaches the dialog's own text.

### escape key close

25. `ngdlg-25` **should close on Escape via the overlay registry** (browser; covered)
    brain: "closes on Escape and gives focus back to the trigger". service: "closes with no result on Escape, on the close part and from the ref".
26. `ngdlg-26` **should NOT close on Escape when closeOnEscape is false** (browser; covered)
    brn-dialog-options.spec.ts: "does not close on Escape when closeOnEscape is false, and still closes on a press outside".
27. `ngdlg-27` **should NOT close on Escape when disableClose is true** (browser; covered)
    brn-dialog-options.spec.ts: "does not close on Escape when closeOnEscape is false, and still closes on a press outside". `disableClose` is `disablePointerDismissal` together with `[closeOnEscape]="false"`.

### dismiss guards

28. `ngdlg-28` **should not close when a sync closeOnOutsideClick guard returns false** (browser; covered)
    brn-dialog-requests.spec.ts: "stays open when a close request from a press outside is cancelled".
29. `ngdlg-29` **should not close when an async closeOnOutsideClick guard resolves false** (browser; covered)
    brn-dialog-async-guard.spec.ts: "stays open when the guard of a press outside answers no". As in Base UI there is no guard input: the consumer cancels the change in `openChangeDetails` and closes later through `[open]`.
30. `ngdlg-30` **should close when an async closeOnOutsideClick guard resolves true** (browser; covered)
    brn-dialog-async-guard.spec.ts: "closes when the guard of a press outside answers yes". The same pattern.
31. `ngdlg-31` **should not close when a closeOnEscape guard returns false** (browser; covered)
    brain: "stays open when the close request is cancelled". Ours is `cancel()` on the change details.

### focus trap

32. `ngdlg-32` **should move focus into the dialog when opened** (browser; covered)
    brain: "moves focus into the dialog and keeps Tab inside it". service: "opens the component in a modal dialog that its title and description label".
33. `ngdlg-33` **should focus the first tabbable element when nothing has autofocus** (browser; covered)
    brain: "moves focus into the dialog and keeps Tab inside it".
34. `ngdlg-34` **should focus the element with the autofocus attribute when opened** (browser; covered)
    brn-dialog-requests.spec.ts: "focuses the element with the autofocus attribute".

### overlay integration

35. `ngdlg-35` **should keep the dialog open after the menu closes when opened from a menu item** (browser; covered)
    e2e: "a menu item opens the dialog, and the dialog outlives the menu".
36. `ngdlg-36` **should keep a menu open when a dialog opened from it is clicked** (browser; covered)
    brn-dialog-conformance.spec.ts: "keeps the menu open when a press lands in a dialog opened after it". The overlay tree counts an overlay opened later as on top.

## dialog-component.test.ts

1. `ngdlg-37` **should render the dialog** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
2. `ngdlg-38` **should expose the correct dialog roles and attributes** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
3. `ngdlg-39` **should wire aria-labelledby to the title id and aria-describedby to the description** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
4. `ngdlg-40` **should render the projected content and header** (browser; covered)
   helm: "opens a labelled modal dialog with a styled backdrop and its own close button". The helm content projects its children; the test finds the projected heading and field in it.
5. `ngdlg-41` **should close when the close button is clicked** (browser; covered)
   helm: "opens a labelled modal dialog with a styled backdrop and its own close button". e2e: "closes on Escape, on the backdrop, and from its close buttons, and gives focus back".
6. `ngdlg-42` **should close on Escape** (browser; covered)
   brain: "closes on Escape and gives focus back to the trigger".
7. `ngdlg-43` **should close on backdrop (overlay) click** (browser; covered)
   brain: "closes on a press on the backdrop".
8. `ngdlg-44` **should NOT close when the dialog body is clicked** (browser; covered)
   brn-dialog-options.spec.ts: "does not close on a press inside the dialog, and the click still reaches a listener on the document".
9. `ngdlg-45` **should move focus into the dialog when opened** (browser; covered)
   brain: "moves focus into the dialog and keeps Tab inside it".

## dialog-service.test.ts

### NgpDialogManager

1. `ngdlg-46` **should open a dialog without data** (browser; covered)
   brn-dialog-stack.spec.ts: "opens without options, and closed$ carries the typed result".
2. `ngdlg-47` **should open a dialog with data** (browser; covered)
   service: "gives the component its context and hands the result to closed$". Ours hands the data to the component as its context; the ref does not carry it.
3. `ngdlg-48` **should emit result through the closed subject** (browser; covered)
   service: "gives the component its context and hands the result to closed$".
4. `ngdlg-49` **should respect config options** (browser; covered)
   brn-dialog.service-lifecycle.spec.ts: "passes the dismissal options to the dialog". The options are `modal`, `disablePointerDismissal`, `closeOnEscape`, `initialFocus`, `finalFocus`, `role`.
5. `ngdlg-50` **should track open dialogs** (browser; covered)
   brn-dialog.service-lifecycle.spec.ts: "lists the open dialogs and drops each one when it has closed".
6. `ngdlg-51` **should open a dialog with a result type but no data** (browser; covered)
   brn-dialog-stack.spec.ts: "opens without options, and closed$ carries the typed result".
7. `ngdlg-52` **should open a dialog with a result type and config but no data** (browser; covered)
   brn-dialog.service-lifecycle.spec.ts: "passes the dismissal options to the dialog".

### NgpDialogManager router integration

8. `ngdlg-53` **should close the dialog on route navigation** (browser; covered)
   brn-dialog-config.spec.ts: "closes a dialog when the route changes". `BrnDialogService` closes on a URL change seen by `Location`, a router navigation or the history; `closeOnNavigation` is true by default, as in ng-primitives and the CDK.
9. `ngdlg-54` **should not close the dialog when closeOnNavigation is false** (browser; covered)
   brn-dialog-config.spec.ts: "keeps a dialog open across a route change with closeOnNavigation false".
10. `ngdlg-55` **should only close dialogs with closeOnNavigation enabled** (browser; covered)
    brn-dialog-config.spec.ts: "closes only the dialogs that close on navigation".

### NgpDialogManager container

ng-primitives hides the rest of the page with `aria-hidden`; ours sets `inert` on every other child of `<body>`.

11. `ngdlg-56` **should render the dialog in the body by default** (browser; covered)
    brn-dialog-stack.spec.ts: "opens in the body, and of two stacked dialogs only the top one is usable".
12. `ngdlg-57` **should render the dialog in a container element** (browser; covered)
    brn-dialog-container.spec.ts: "renders the dialog in a container element". `BrnDialogServiceOptions.container`, `brnDialogPortalContainer` and `BrnDialogConfig.container` set where the content goes.
13. `ngdlg-58` **should render the dialog in a container resolved from a selector** (browser; covered)
    brn-dialog-container.spec.ts: "renders the dialog in a container resolved from a selector".
14. `ngdlg-59` **should fall back to the body when the container selector does not match** (browser; covered)
    brn-dialog-container.spec.ts: "falls back to the body when the container selector does not match".
15. `ngdlg-60` **should render the dialog in the body when the container is null** (browser; covered)
    brn-dialog-container.spec.ts: "renders the dialog in the body when the container is null".
16. `ngdlg-61` **should render the dialog in the container from the global configuration** (browser; covered)
    brn-dialog-container.spec.ts: "renders a dialog opened through the service in the configured container".
17. `ngdlg-62` **should use the global container when the container option is undefined** (browser; covered)
    brn-dialog-container.spec.ts: "uses the configured container when the container option is undefined".
18. `ngdlg-63` **should render into the body when the container option is null, despite a global container** (browser; covered)
    brn-dialog-container.spec.ts: "renders into the body when the container option is null, despite the configured one".
19. `ngdlg-64` **should not hide the container from assistive technology** (browser; covered)
    brn-dialog-container.spec.ts: "does not make the container inert, and makes the page beside it inert until it closes". Ours uses `inert`, not `aria-hidden`.
20. `ngdlg-65` **should not hide live regions from assistive technology** (browser; covered)
    brn-dialog-page.spec.ts: "leaves a live region usable while a modal dialog is open". Ours uses `inert`, not `aria-hidden`. Elements with `aria-live` and their ancestors are left out; their siblings become inert.
21. `ngdlg-66` **should not hide a toast shown while a dialog is open** (browser; covered)
    brn-dialog-page.spec.ts: "stays open when focus moves to an element added to the body after it opened". A modal dialog no longer closes with reason `focus-out`; everything that was on the page when it opened is inert, so focus can only move to something added later.
22. `ngdlg-67` **should keep both dialogs accessible when they open into sibling containers** (browser; covered)
    brn-dialog-container.spec.ts: "keeps the top dialog usable when it opens into a container the dialog below made inert". The dialog below becomes inert while the top one is open, as for stacked dialogs in the body (ngdlg-68).
23. `ngdlg-68` **should keep stacked dialogs in the body accessible** (browser; covered)
    brn-dialog-stack.spec.ts: "opens in the body, and of two stacked dialogs only the top one is usable".
24. `ngdlg-69` **should restore existing aria-hidden values after several dialogs close** (browser; covered)
    brn-dialog-page.spec.ts: "keeps the page blocked under the second dialog when the first closes first, and frees it when both are gone". Scroll lock and `inert` are counted per document in `brn-popover-page-state.ts`.
25. `ngdlg-70` **should not hide a nested dialog while it is closing** (browser; covered)
    brn-dialog-page.spec.ts: "frees the lower dialog and keeps the page blocked when the upper dialog closes".
26. `ngdlg-71` **should not hide a closing dialog when another closing dialog finishes first** (browser; covered)
    brn-dialog-exit.spec.ts: "keeps a closing dialog usable while a dialog above it finishes closing first". Ours marks covered dialogs `inert`, not `aria-hidden`; the test checks both.
27. `ngdlg-72` **should release a closing dialog once it has detached** (browser; covered)
    brn-dialog-page.spec.ts: "frees the lower dialog and keeps the page blocked when the upper dialog closes".
28. `ngdlg-73` **should hide content added to the body when another dialog opens** (browser; covered)
    brn-dialog-page.spec.ts: "makes an element added to the body while one dialog is open inert when the next dialog opens".

## dialog-non-modal.test.ts

A non-modal dialog here is the popover's behaviour: it closes when focus leaves it, as Base UI's does. ng-primitives keeps a non-modal dialog open while focus is elsewhere, which several of these tests rely on.

1. `ngdlg-74` **stays open when its trigger is clicked again and it cannot be closed** (browser; covered)
   brn-dialog-conformance.spec.ts: "stays open when its trigger is pressed again and every close is refused". Ours has no `disableClose`: `cancel()` on `openChangeDetails` refuses the close, the trigger press included.
2. `ngdlg-75` **returns focus to the trigger when it closes with focus in a popover opened from it** (browser; covered)
   brn-dialog-stack.spec.ts: "gives focus back to the dialog trigger when it is closed by code while focus is in a popover inside it".
3. `ngdlg-76` **leaves focus in a dialog opened from it that stays open** (browser; covered)
   brn-dialog-focus-return.spec.ts: "leaves focus in a dialog opened from a non-modal one when that one closes". Both from `BrnDialogService`.
4. `ngdlg-77` **does not take focus when it closes before it renders** (browser; covered)
   brn-dialog.service-lifecycle.spec.ts: "emits closed$ when the ref is closed before the dialog has rendered". The host finishes the ref after its first render when it never opened.
5. `ngdlg-78` **leaves the page readable and scrollable** (browser; covered)
   brain: "does not block the page when modal is off". Checks no backdrop, no scroll lock and no `aria-modal`; ng-primitives sets `aria-modal="false"`. Neither test looks for `inert`.
6. `ngdlg-79` **moves focus into the dialog on open and back to the trigger on close** (browser; shared ng-6)
   The return to the trigger is popover trace conformance-20.
7. `ngdlg-80` **keeps the focus an element inside the dialog took on open** (browser; covered)
   brn-dialog-requests.spec.ts: "leaves focus on a control that focused itself when it was created". Initial focus is not moved when focus is already inside the content.
8. `ngdlg-81` **lets focus leave the dialog** (browser; covered)
   brn-dialog-stack.spec.ts: "a non-modal dialog closes when focus moves to the page, and focus stays where it went".
9. `ngdlg-82` **closes on a second click on the trigger** (model; shared root-7)
10. `ngdlg-83` **leaves focus on the page when it closes after the user moved there** (browser; covered)
    brn-dialog-stack.spec.ts: "a non-modal dialog closes when focus moves to the page, and focus stays where it went".
11. `ngdlg-84` **keeps the focus trap of a modal dialog it was opened from** (browser; covered)
    brn-dialog-stack.spec.ts: "a non-modal dialog opened from a modal one is usable, and the page behind both stays out of reach".
12. `ngdlg-85` **lets Escape close the modal dialog below it while focus is there** (tree; covered)
    overlay-tree/brn-dialog-escape-tree.spec.ts: "gives Escape to the non-modal dialog opened last, while focus is in the modal dialog below it". Ours differs from ng-primitives, as Base UI does: Escape goes to the overlay opened last, wherever focus is. Base UI numbers each popup as it opens and the newest one that does not let Escape bubble handles a document Escape (`utils/popups/interactions/useDismiss.ts`, `escapeLayers`), so focus in the dialog below does not route Escape to it. Not a 1.x behaviour, so no migration row.
13. `ngdlg-86` **closes on Escape only while focus is inside it** (browser; covered)
    brn-dialog-handles.spec.ts: "closes on Escape while focus is on a trigger that did not open it". Escape goes to the top overlay of the tree.
14. `ngdlg-87` **still asks the Escape guard while focus is inside it** (browser; covered)
    brn-dialog-dismissal.spec.ts: "asks about an Escape press while focus is inside a non-modal dialog, and stays open when refused". The guard is `cancel()` on `openChangeDetails`, synchronous, as upstream's guard here.
15. `ngdlg-88` **closes on Escape when no Escape option is given** (model; shared detached-conformance-3)
16. `ngdlg-89` **hides the page and the drawer behind a modal dialog opened over it** (browser; covered)
    brn-dialog-stack.spec.ts: "a modal dialog over a non-modal one makes the page and that dialog inert and locks scrolling, until it closes". Lower dialogs are `inert`, ng-primitives leaves them reachable.
17. `ngdlg-90` **keeps a non-modal dialog opened over a modal dialog exposed** (browser; covered)
    brn-dialog-stack.spec.ts: "a non-modal dialog opened from a modal one is usable, and the page behind both stays out of reach".
18. `ngdlg-91` **hides a non-modal dialog between two modal dialogs** (browser; covered)
    brn-dialog-stack.spec.ts: "a non-modal dialog between two modal ones is inert until the top one closes". Lower dialogs are `inert` under a modal one whatever their own `modal` value.
19. `ngdlg-92` **keeps a non-modal dialog over a modal dialog exposed while it animates out** (browser; covered)
    brn-dialog-exit.spec.ts: "keeps a non-modal dialog over a modal one usable while it animates out and another opens".
20. `ngdlg-93` **keeps a non-modal dialog between two modal dialogs hidden while it animates out** (browser; covered)
    brn-dialog-exit.spec.ts: "keeps a non-modal dialog between two modal ones out of reach while it animates out and another opens".
21. `ngdlg-94` **opens non-modal from the global configuration** (browser; covered)
    brn-dialog-config.spec.ts: "opens non-modal from the global configuration". `provideBrnDialogConfig` sets the defaults of `modal`, `closeOnEscape`, `disablePointerDismissal`, the role and `closeOnNavigation`.
22. `ngdlg-95` **falls back to the global configuration when open() is given an undefined modal** (browser; covered)
    brn-dialog-config.spec.ts: "falls back to the global configuration when open() is given an undefined modal".
23. `ngdlg-96` **opens a modal dialog from a trigger inside it** (browser; covered)
    brn-dialog-stack.spec.ts: "a modal dialog over a non-modal one makes the page and that dialog inert and locks scrolling, until it closes".
24. `ngdlg-97` **opens non-modal from a configuration provided by a component** (browser; covered)
    brn-dialog-config.spec.ts: "opens non-modal from a configuration provided by a component".
25. `ngdlg-98` **opens a dialog from inside it with the configuration it was opened from** (browser; covered)
    brn-dialog-config.spec.ts: "opens a dialog from inside it with the configuration it was opened from". The inner dialog is declared in the content of the outer one, so it reads the same configuration.
26. `ngdlg-99` **releases the scroll block when the last modal dialog closes through a nested manager** (browser; covered)
    brn-dialog-page.spec.ts: "keeps the page blocked under the second dialog when the first closes first, and frees it when both are gone".
27. `ngdlg-100` **blocks scrolling through the root manager when a nested manager opens the first modal** (browser; covered)
    brn-dialog-stack.spec.ts: "locks scrolling for a dialog opened from code and unlocks when it has closed".
28. `ngdlg-101` **stays modal by default** (browser; covered)
    helm: "opens a labelled modal dialog with a styled backdrop and its own close button". helm sets no `modal` input and gets `aria-modal="true"`. The brain host binds `modal` itself.

## dialog-child-overlays.test.ts

### NgpDialogManager overlays opened from a dialog

1. `ngdlg-102` **should keep a popover opened from a dialog accessible while a nested dialog is open** (browser; covered)
   brn-dialog-stack.spec.ts: "a popover opened in a dialog is inert under a nested modal dialog and usable again after it closes".
2. `ngdlg-103` **should keep a popover opened from a dialog accessible after a nested dialog closes** (browser; covered)
   brn-dialog-stack.spec.ts: "a popover opened in a dialog is inert under a nested modal dialog and usable again after it closes".
3. `ngdlg-104` **should keep a submenu opened from a dialog accessible when another dialog opens and closes** (browser; covered)
   brn-dialog-menu-inside.spec.ts: "puts a menu and submenu out of reach with their dialog under another modal dialog, and gives them back when it closes". Ours differs while the second dialog is open: lower dialogs and what they opened are `inert` (as `ngdlg-89`), ng-primitives leaves them reachable. After it closes, both menus are usable again and the page stays out of reach.
4. `ngdlg-105` **should still hide a popover opened from the page when a dialog opens** (browser; covered)
   brn-dialog-stack.spec.ts: "a popover open on the page is inert while a modal dialog is open, and usable after".

### NgpDialogOverlay backdrop click with an overlay open in the dialog

5. `ngdlg-106` **should close only the popover, then the dialog on the next click** (browser; covered)
   brn-dialog-stack.spec.ts: "a press on the backdrop closes the dialog and a popover open inside it together". Ours differs from ng-primitives, as Base UI does: Base UI's `useDismiss` lets an outside press bubble to the parent popup by default (`bubbles` unset, so `outsidePressBubbles` is true, and neither `PopoverRoot` nor `useDialogRoot` sets it), so one press on the backdrop closes a popover open in the dialog and the dialog. A modal menu still closes alone (ngdlg-107).
6. `ngdlg-107` **should close only the menu** (browser; covered)
   brn-dialog-menu-inside.spec.ts: "closes only a modal menu on a press outside it, then the dialog on the next press". The menu is modal, the default, so the press closes it alone, unlike the popover of the trace before.
7. `ngdlg-108` **should return focus from a mouse-opened menu to its trigger, inside the dialog** (browser; covered)
   brn-dialog-menu-inside.spec.ts: "gives focus back to the trigger of a mouse-opened menu inside the dialog on a press outside".
8. `ngdlg-109` **should return focus to the menu trigger from a control in a shadow root inside the menu** (browser; covered)
   brn-dialog-menu-inside.spec.ts: "gives focus back to the menu trigger from a field in a shadow root inside the menu".
9. `ngdlg-110` **should return focus to the menu trigger from an overlay that closes along with the menu** (browser; covered)
   brn-dialog-menu-inside.spec.ts: "gives focus back to the menu trigger from an overlay that closes along with the menu". The overlay that ignores outside presses is a non-modal dialog with `disablePointerDismissal`, declared in the menu content; a popover has no such option.
10. `ngdlg-111` **should return focus to the trigger of a context menu, which does not restore focus itself** (browser; covered)
    brn-dialog-menu-inside.spec.ts: "gives focus back to the context menu trigger on a press outside, and the dialog stays open".
11. `ngdlg-112` **should leave focus in a popover whose %s guard keeps it open** (browser; covered)
    brn-dialog-guards.spec.ts: "closes the dialog and the popover on a backdrop press though the popover $name guard keeps it open". Ours differs from ng-primitives, as Base UI does (see `ngdlg-106`): the outside press bubbles to the dialog, so the dialog closes, and the popover with it, whatever the popover's own handler decides. Focus goes to the dialog trigger. Not a 1.x behaviour, so no migration row.
12. `ngdlg-113` **should return focus to the popover trigger when an async guard lets the popover close** (browser; covered)
    brn-dialog-guards.spec.ts: "closes the dialog with the popover on a backdrop press when an async guard lets the popover close". Ours differs as `ngdlg-112`: the dialog closes on the same press, so focus goes to the dialog trigger, not to the popover trigger.
13. `ngdlg-114` **should close the dialog when the open overlay does not close on outside click** (browser; covered)
    brn-dialog-dismissal.spec.ts: "closes the dialog on a backdrop press while an overlay in it that ignores outside presses is open". The overlay is a popover whose `openChangeDetails` handler cancels the outside press, as upstream's popover with `closeOnOutsideClick` off. A nested dialog would not do: an open nested dialog keeps its parent from closing on an outside press, as Base UI (`dlg-64`, `dlg-66`).
14. `ngdlg-115` **should close the dialog when only a tooltip is open in it** (browser; covered)
    brn-dialog-exit.spec.ts: "closes on a backdrop press while only a tooltip is open in it".

## dialog-from-overlay.test.ts

1. `ngdlg-116` **should keep focus in a dialog opened from a menu item as the menu closes** (browser; covered)
   e2e: "a menu item opens the dialog, and the dialog outlives the menu". A context menu on the old engine opens the dialog by `[open]`.
2. `ngdlg-117` **should keep the page scroll blocked after the menu closes** (browser; covered)
   brn-dialog-menu.spec.ts: "keeps the page scroll locked from the menu to the dialog, and frees it when the dialog closes".
3. `ngdlg-118` **should focus the menu trigger when a dialog opened from a menu item closes** (browser; covered)
   brn-dialog-from-overlay.spec.ts: "gives focus to the menu trigger when a dialog opened from a menu item closes".
4. `ngdlg-119` **should focus the menu trigger when a dialog opened with open() from a menu item closes** (browser; covered)
   brn-dialog-from-overlay.spec.ts: "gives focus to the menu trigger when a dialog opened with open() from a menu item closes". `BrnDialogService.open()` records the way back from the focused element while the menu is still open (`BrnOverlayTree.originOf`) and gives focus to the first element on it that is still in the page.
5. `ngdlg-120` **should focus the item that opened the dialog while its menu is still open** (browser; covered)
   brn-dialog-menu.spec.ts: "gives focus to the item that opened the dialog while its menu stays open".
6. `ngdlg-121` **should focus the root menu trigger when a dialog opened from a submenu item closes** (browser; covered)
   brn-dialog-from-overlay.spec.ts: "gives focus to the root menu trigger when a dialog opened from a submenu item closes".
7. `ngdlg-122` **should focus the popover trigger when the popover closed before the dialog** (browser; covered)
   brn-dialog-from-overlay.spec.ts: "gives focus to the popover trigger when the popover closed before the dialog". The popover is closed through its `[open]` input: a modal dialog makes the page inert, so its trigger cannot be pressed, where ng-primitives fires a synthetic click.
8. `ngdlg-123` **should not focus a trigger outside the dialog the opener sat in** (browser; covered)
   brn-dialog-focus-return.spec.ts: "does not give focus to a trigger outside the dialog its opener sat in". As upstream, the test checks only that the outer trigger never takes focus. Focus lands on `<body>`: ours has no focus trap that pulls it back into the outer dialog until the next Tab.

## dialog-destroy.test.ts

1. `ngdlg-124` **should close the open dialogs** (browser; covered)
   brn-dialog.service-lifecycle.spec.ts: "emits closed$ for every open dialog when the application is destroyed".
2. `ngdlg-125` **should emit afterAllClosed** (browser; covered)
   brn-dialog.service-lifecycle.spec.ts: "closes every open dialog with closeAll() and then emits afterAllClosed once".

## dialog-trigger-aria.test.ts

1. `ngdlg-126` **should set aria-expanded="false" while the dialog is closed** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
2. `ngdlg-127` **should set aria-expanded="true" while the dialog is open** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
3. `ngdlg-128` **should set aria-expanded="false" as soon as closing starts, before the exit animation ends** (browser; covered)
   brn-dialog-requests.spec.ts: "marks the trigger closed as soon as the close starts, while the content is still animating out".

## dialog-trigger-container.test.ts

1. `ngdlg-129` **should render the dialog in the container from the input** (browser; covered)
   brn-dialog-container.spec.ts: "renders a declared dialog in the container from its input". The input is on the portal: `*brnDialogPortal="let ctx; container: box"`.
2. `ngdlg-130` **should render the dialog in the container from the global configuration** (browser; covered)
   brn-dialog-container.spec.ts: "renders a declared dialog without a container input in the configured container".
3. `ngdlg-131` **should prefer the input over the global configuration** (browser; covered)
   brn-dialog-container.spec.ts: "prefers the container input over the configured one".
4. `ngdlg-132` **should fall back to the global configuration when the input is undefined** (browser; covered)
   brn-dialog-container.spec.ts: "renders a declared dialog without a container input in the configured container". Ours differs from ng-primitives: the container input does not take `undefined`; an input left unbound uses the configured container, and `null` means `<body>`.
5. `ngdlg-133` **should fall back to a component-level configuration when the input is undefined** (browser; covered)
   brn-dialog-container.spec.ts: "uses a container configured on a component when the input is not bound". Ours differs from ng-primitives as in ngdlg-132: unbound, not `undefined`.
6. `ngdlg-134` **should render into the body when the input is null, despite a global container** (browser; covered)
   brn-dialog-container.spec.ts: "renders into the body when the input is null, despite the configured container".

## dialog-trigger-injector.test.ts

1. `ngdlg-135` **resolves DI-dependent content from the trigger component injector, not the root injector** (browser; shared ng-15)
   For `BrnDialogService` the content gets the root injector unless `injector` is passed; no test covers that option.

## dialog-trigger-lifetime.test.ts

1. `ngdlg-136` **should keep the dialog open when its trigger is removed by default** (browser; covered)
   brn-dialog-conformance.spec.ts: "stays open when the trigger that opened it is removed, and focus lands on an element still in the page on close".
2. `ngdlg-137` **should close the dialog when its trigger is removed** (browser; covered)
   brn-dialog-trigger-removed.spec.ts: "closes the dialog when its trigger is removed". ng-primitives' `lifetime: 'trigger'` is `triggerRemoved: 'close'`, on `BrnDialog` or in `BrnDialogConfig`. The default is `'keep'`, as in Base UI and ng-primitives.
3. `ngdlg-138` **should not emit closed on a trigger that is being removed** (browser; covered)
   brn-dialog-trigger-removed.spec.ts: "reports one close from the dialog, with the id of the removed trigger, and no NG0953 warning". Ours differs from ng-primitives: there is no `closed` output on the trigger to stay silent; the dialog reports one close with reason `none`, and its `trigger` is the id of the removed trigger, which is no longer in the page. No NG0953 warning is logged, as in ng-primitives.
4. `ngdlg-139` **should stop following the trigger once the dialog has closed** (browser; covered)
   brn-dialog-trigger-removed.spec.ts: "does nothing when the trigger is removed after the dialog closed".
5. `ngdlg-140` **should keep a dialog opened from a menu item open after the menu closes** (browser; covered)
   e2e: "a menu item opens the dialog, and the dialog outlives the menu". brn-dialog-trigger-lifetime.spec.ts: "should keep a dialog opened from a menu item open after the menu closes", with `triggerRemoved: 'close'` as upstream.
6. `ngdlg-141` **should close a dialog opened from a menu item when the menu trigger is removed** (browser; covered)
   brn-dialog-trigger-lifetime.spec.ts: "should close a dialog opened from a menu item when the menu trigger is removed", zone and zoneless. `triggerRemoved: 'close'` follows the trigger outside every menu and popover: when the dialog opens, the engine takes the way back from its trigger through the overlay tree (`BrnOverlayTree.lifetimeAnchor`) up to the first opener outside every popup or inside a dialog, and watches it while the dialog is open (`follow-origin`, `origin-removed`). The dialog maps `'close'` to the engine's `'follow-origin'`.
7. `ngdlg-142` **should follow the menu trigger when the item is a component host** (browser; covered)
   brn-dialog-trigger-lifetime.spec.ts: "should follow the menu trigger when the item is a component host", zone and zoneless. `triggerRemoved: 'close'` follows the trigger outside every menu and popover: when the dialog opens, the engine takes the way back from its trigger through the overlay tree (`BrnOverlayTree.lifetimeAnchor`) up to the first opener outside every popup or inside a dialog, and watches it while the dialog is open (`follow-origin`, `origin-removed`). The dialog maps `'close'` to the engine's `'follow-origin'`.
8. `ngdlg-143` **should follow the root menu trigger from a submenu item** (browser; covered)
   brn-dialog-trigger-lifetime.spec.ts: "should follow the root menu trigger from a submenu item", zone and zoneless. `triggerRemoved: 'close'` follows the trigger outside every menu and popover: when the dialog opens, the engine takes the way back from its trigger through the overlay tree (`BrnOverlayTree.lifetimeAnchor`) up to the first opener outside every popup or inside a dialog, and watches it while the dialog is open (`follow-origin`, `origin-removed`). The dialog maps `'close'` to the engine's `'follow-origin'`.
9. `ngdlg-144` **should follow the popover trigger from inside a popover** (browser; covered)
   brn-dialog-trigger-lifetime.spec.ts: "should follow the popover trigger from inside a popover", zone and zoneless. `triggerRemoved: 'close'` follows the trigger outside every menu and popover: when the dialog opens, the engine takes the way back from its trigger through the overlay tree (`BrnOverlayTree.lifetimeAnchor`) up to the first opener outside every popup or inside a dialog, and watches it while the dialog is open (`follow-origin`, `origin-removed`). The dialog maps `'close'` to the engine's `'follow-origin'`.
10. `ngdlg-145` **should not follow a trigger past the dialog it sits in** (browser; covered)
    brn-dialog-trigger-lifetime.spec.ts: "should not follow a trigger past the dialog it sits in", zone and zoneless. `triggerRemoved: 'close'` follows the trigger outside every menu and popover: when the dialog opens, the engine takes the way back from its trigger through the overlay tree (`BrnOverlayTree.lifetimeAnchor`) up to the first opener outside every popup or inside a dialog, and watches it while the dialog is open (`follow-origin`, `origin-removed`). The dialog maps `'close'` to the engine's `'follow-origin'`.

## dialog-overlay-focus.test.ts

A press on the backdrop takes focus out of the dialog. ng-primitives puts it back whenever the dialog stays open.

1. `ngdlg-146` **should return focus to the dialog when the backdrop cannot close it** (browser; covered)
   brn-dialog-page.spec.ts: "gives focus back to the field when a press on the backdrop does not close the dialog".
2. `ngdlg-147` **should close the dialog on a backdrop press by default** (browser; covered)
   brain: "closes on a press on the backdrop". e2e: "closes on Escape, on the backdrop, and from its close buttons, and gives focus back".
3. `ngdlg-148` **should return focus to the dialog when the press is cancelled** (browser; covered)
   brn-dialog-page.spec.ts: "gives focus back to the field when a press on the backdrop is cancelled".
4. `ngdlg-149` **should return focus to the field when a second press lands while an async guard is pending** (browser; covered)
   brn-dialog-guards.spec.ts: "returns focus to the field when a second press lands while an async guard is pending". Ours has no guard option: as in Base UI, the guard is a handler on `openChangeDetails` that calls `cancel()` at once and, when its own async question says yes, closes with `api.close()`. Each press asks again; focus goes back to the field after each cancelled press.
5. `ngdlg-150` **should return focus to a field inside a shadow root** (browser; covered)
   brn-dialog-requests.spec.ts: "gives focus back to a field in shadow content after a backdrop press that did not close it".
6. `ngdlg-151` **should return focus to the dialog when the dialog has close disabled** (browser; covered)
   brn-dialog-options.spec.ts: "gives focus back to the field after a backdrop press that cannot close the dialog".
7. `ngdlg-152` **should blur before a sync guard runs and return focus when it keeps the dialog open** (browser; covered)
   brn-dialog-guards.spec.ts: "blurs before a sync guard runs and returns focus when it keeps the dialog open". The guard is a `cancel()` on `openChangeDetails`; the press on the backdrop has already blurred the field.
8. `ngdlg-153` **should blur before an async guard runs and return focus when it keeps the dialog open** (browser; covered)
   brn-dialog-guards.spec.ts: "blurs before an async guard runs and returns focus when it keeps the dialog open". As `ngdlg-149`: the handler cancels at once and decides later.
9. `ngdlg-154` **should blur before a guard that closes the dialog runs** (browser; covered)
   brn-dialog-guards.spec.ts: "blurs before a guard that closes the dialog runs".
10. `ngdlg-155` **should return focus to the dialog when the guard throws** (browser; covered)
    brn-dialog-guards.spec.ts: "closes when the guard throws, and reports the error to the ErrorHandler". Ours differs from ng-primitives and Base UI, where a throwing guard or `onOpenChange` keeps the popup open: Angular calls output listeners inside its own error handling (`executeListenerWithErrorHandling`, `OutputEmitterRef.emit`), which reports the error to the `ErrorHandler` and returns normally, so the dialog cannot tell a throwing `openChangeDetails` handler from one that did not cancel. Not a 1.x behaviour, so no migration row.
11. `ngdlg-156` **should return focus to the dialog when the guard rejects** (browser; covered)
    brn-dialog-guards.spec.ts: "returns focus to the dialog when the guard rejects". The handler cancelled at once; the rejection only means it never closes.
12. `ngdlg-157` **should leave focus where the guard moved it** (browser; covered)
    brn-dialog-guards.spec.ts: "leaves focus where the guard moved it".

## Not applicable

Base UI dialog:

1. `dlg-178` **reports nested drawer counts before passive effects** (react-only: DialogRoot.test.tsx, the order of layout and passive effects in `DialogInteractions`)
2. `dlg-179` **hydrates a detached trigger from the stable fallback store** (react-only: DialogRoot.detached-triggers.test.tsx, `useSyncExternalStore` hydration)
3. `dlg-180` **keeps the server snapshot stable when the root closes before a delayed trigger hydrates** (react-only: DialogRoot.detached-triggers.test.tsx, `useSyncExternalStore` hydration)
4. `dlg-181` **does not attach a replacement root store from an abandoned transition render** (react-only: DialogRoot.detached-triggers.test.tsx, a render React throws away)
5. `dlg-182` **attaches a fresh root store when the handle prop changes to a previously dirtied handle** (DialogRoot.detached-triggers.test.tsx: our `handle` input cannot change once set, it throws)
6. `dlg-183` **keeps a handle-backed dialog open and controllable across handle swaps on a live root** (DialogRoot.detached-triggers.test.tsx: our `handle` input cannot change once set)
7. `dlg-184` **attaches and detaches a handle when the prop toggles on a live root** (DialogRoot.detached-triggers.test.tsx: our `handle` input cannot change once set)
8. `dlg-185` **keeps the root attached through Strict Mode effect replay** (react-only: DialogRoot.detached-triggers.test.tsx, Strict Mode)
9. `dlg-186` **does not warn when a handle-backed root remounts controlled after being uncontrolled** (react-only: DialogRoot.detached-triggers.test.tsx, React's controlled and uncontrolled warning)
10. `dlg-187` **keeps ARIA controls in sync when a detached handle is recreated while open** (DialogRoot.detached-triggers.test.tsx: our `handle` input cannot change once set)
11. `dlg-188` **stops resolving a handle-A trigger after the root switches to handle B** (DialogRoot.detached-triggers.test.tsx: our `handle` input cannot change once set)
12. `dlg-189` **describeConformance in DialogPopup.test.tsx** (react-only: ref type and render prop)
13. `dlg-190` **keeps initial focus working when the popup is wrapped by a display: contents ancestor** (DialogPopup.test.tsx: the `*brnDialogPortal` template takes one top-level element, the content, so nothing can wrap it)
14. `dlg-191` **keeps trap-focus tab cycling inside the popup when wrapped by a display: contents ancestor** (DialogPopup.test.tsx: as the trace before)
15. `dlg-192` **describeConformance in DialogBackdrop.test.tsx** (react-only: ref type and render prop)
16. `dlg-193` **describeConformance in DialogClose.test.tsx** (react-only: ref type and render prop)
17. `dlg-194` **does not close the dialog when the Base UI click handler is prevented** (react-only: DialogClose.test.tsx, `event.preventBaseUIHandler`)
18. `dlg-195` **describeConformance in DialogDescription.test.tsx** (react-only: ref type and render prop)
19. `dlg-196` **does not reference a missing id when the render element removes it** (DialogDescription.test.tsx: a render element without an id; our Description always has one)
20. `dlg-197` **does not let an older description without an id clear the newer description** (DialogDescription.test.tsx: as the trace before, our Description always has an id)
21. `dlg-198` **describeConformance in DialogTitle.test.tsx** (react-only: ref type and render prop)
22. `dlg-199` **does not reference a missing id when the render element removes it** (DialogTitle.test.tsx: a render element without an id; our Title always has one)
23. `dlg-200` **does not let an older title without an id clear the newer title** (DialogTitle.test.tsx: as the trace before, our Title always has an id)
24. `dlg-201` **describeConformance in DialogTrigger.test.tsx** (react-only: ref type and render prop)
25. `dlg-202` **describeConformance in DialogPortal.test.tsx** (react-only: ref type and render prop)
26. `dlg-204` **should not throw "Maximum update depth exceeded" when Suspense boundary is outside Portal** (react-only: DialogPortal.test.tsx, Suspense)
27. `dlg-205` **describeConformance in DialogViewport.test.tsx** (react-only: ref type and render prop)
28. `dlg-206` **type checks in DialogRoot.spec.tsx** (react-only: TypeScript checks of the payload type on `Dialog.Root` children and triggers, and of `handle.open` with undefined; the file has no test)
29. `dlg-207` **keeps the same node from the first commit through open and close** (react-only: popupConformanceTests, React replacing a DOM node between renders)
30. `dlg-208` **keeps the same node when the `id` prop changes** (react-only: popupConformanceTests, React replacing a DOM node between renders)
31. `dlg-209` **onOpenChangeComplete is called on open in the commit that mounts the popup** (react-only: popupConformanceTests, React commits)
32. `dlg-210` **resolves a trigger still registered to the previous root during a transient overlap** (react-only: detachedTriggersConformanceTests, React mount order)

ng-primitives, its own API:

34. `ngdlg-158` **should register a dialog opened from within another dialog as its child** (dialog-primitive.test.ts: reads parent ids in ng-primitives' overlay registry; ours orders overlays by when they opened)
35. `ngdlg-159` **should register a dialog opened from a popover as its child, opted out of cascade close** (dialog-primitive.test.ts: as the trace before)
36. `ngdlg-160` **should resolve the parent overlay from the trigger element, not the focused element** (dialog-primitive.test.ts: as the trace before)
37. `ngdlg-161` **should parent a popover opened inside a dialog to the dialog, not the menu it came from** (dialog-primitive.test.ts: as the trace before)
38. `ngdlg-162` **should share aria-hidden bookkeeping with a nested dialog manager** (dialog-service.test.ts: a second `NgpDialogManager` provided by a component; `BrnDialogService` is one root service)
39. `ngdlg-163` **opens another modal dialog on a second click on its trigger** (dialog-non-modal.test.ts: ng-primitives' trigger opens a new dialog on each press; ours toggles its one dialog, and the page behind a modal dialog is inert)
40. `ngdlg-164` **should close only the custom overlay, leaving the dialog open** (dialog-child-overlays.test.ts: an overlay built with ng-primitives' own `createOverlay`)
41. `ngdlg-165` **should return focus to the trigger when an async guard lets a child that does not restore focus close** (dialog-child-overlays.test.ts: as the trace before)
42. `ngdlg-166` **should keep the dialog open for presses during a delayed close, and close it on the next press** (dialog-child-overlays.test.ts: as the trace before)

## 1.x

### libs/brain/dialog/src/lib/brn-dialog-description.spec.ts

1. `old-dlg-1` **sets the dialog aria-describedby to its own id while present** (browser; covered)
   brn-dialog.spec.ts: "opens as a modal dialog that is labelled and described by its parts".
2. `old-dlg-2` **clears the dialog aria-describedby when it is destroyed** (browser; covered)
   brn-dialog-labels.spec.ts: "swaps the title and description for new ones, then drops both attributes when none is left and no trigger opened it".
3. `old-dlg-3` **does not override an explicitly provided aria-describedby** (browser; breaking dialog-1x:describedby-on-content)
   1.x put `aria-describedby` on the `brnDialog` root, where it now does nothing. On the content it wins over the description's id, as Base UI lets the prop on its Popup win: brn-dialog-labels.spec.ts "keeps the aria-describedby written on the content over its description", and "follows a bound aria-describedby, and falls back to its description when it is null". The same holds through helm: hlm-dialog-described-by.spec.ts "keeps a static aria-describedby over its description", "follows a bound aria-describedby, and falls back to its description when it is null" and "keeps a bound aria-describedby while its description changes" (and the same three in hlm-alert-dialog-described-by.spec.ts). `[attr.aria-describedby]` bypasses the input and loses to the content's own binding when the description changes; the migration row says to use `[aria-describedby]`.
4. `old-dlg-4` **retains the remaining description id when one of several descriptions is destroyed** (browser; breaking dialog-1x:description-newest)
   The half that keeps the remaining description is in brn-dialog-labels.spec.ts: "goes back to the older title and description when the newer ones are removed". 1.x listed every description id at once.

### libs/brain/dialog/src/lib/brn-dialog-id.spec.ts

1. `old-dlg-5` **generates distinct ids for dialogs opened via the service and declaratively** (browser; covered)
   brn-dialog-service-stack.spec.ts: "gives a dialog opened through the service and a declared dialog different ids".

### libs/brain/dialog/src/lib/brn-dialog.service.spec.ts

1. `old-dlg-6` **closes a dialog when its backdrop is clicked** (browser; covered)
   dialog-next.spec.ts: "opens the component, closes from the close button and the backdrop, and gives focus back".
2. `old-dlg-7` **closes only the top dialog when the backdrop of a stacked dialog is clicked** (browser; covered)
   brn-dialog-service-stack.spec.ts: "closes only the top dialog when the backdrop of a stacked dialog is pressed".
3. `old-dlg-8` **keeps the lower dialog open after clicking the top backdrop (select open: %s)** (browser; covered)
   brn-dialog-service-stack.spec.ts: "keeps the lower dialog open after a press on the top backdrop, with a popup open in the top one: $open". The popup is a -next popover: a 1.x select inside a -next dialog is a 1.x overlay outside the overlay tree.
4. `old-dlg-9` **closes a dialog on Escape and marks the event as handled** (browser; covered)
   brn-dialog.service.spec.ts: "closes a dialog on Escape and marks the event as handled". The overlay tree calls `preventDefault` on an Escape that closes the overlay on top, as Base UI's useDismiss does, and not on one that is claimed, ignored or cancelled (brn-overlay-tree.spec.ts, brn-popover.spec.ts).
5. `old-dlg-10` **stays open on an Escape that was already handled inside it** (browser; breaking dialog-1x:escape-claim)
   The claim is tested for the tree alone in `libs/brain/popover-next/src/lib/overlay-tree/brn-overlay-tree.spec.ts`. A dialog test would claim Escape from a field in the dialog and check it stays open.

### libs/helm/dialog/src/lib/hlm-dialog-animation.spec.ts

1. `old-dlg-11` **keeps the panel mounted while the exit animation runs, then disposes it** (browser; covered)
   brn-dialog-requests.spec.ts: "marks the trigger closed as soon as the close starts, while the content is still animating out".
2. `old-dlg-12` **pins the exit animation to its final frame so it cannot snap back before disposal** (browser; covered)
   brn-dialog-exit.spec.ts: "holds the last exit keyframe until the closed dialog is removed".
3. `old-dlg-13` **disposes the panel promptly when there is no exit animation** (browser; covered)
   brn-dialog.spec.ts: "closes on Escape and gives focus back to the trigger".

### libs/helm/dialog/src/lib/hlm-dialog-combobox.spec.ts

1. `old-dlg-14` **clears the combobox on the first Escape and closes the dialog on the second** (browser; gap; waits for the combobox rewrite)
   A 1.x combobox inside a -next dialog no longer keeps it open on Escape (dialog-1x:escape-claim). The combobox rewrite joins the overlay tree and claims Escape; then a test puts a combobox with a value in the dialog, presses Escape once and checks the value is cleared and the dialog is open, then presses it again and checks the dialog closed.

### libs/helm/dialog/src/lib/hlm-dialog-content.spec.ts

1. `old-dlg-15` **links the dialog to its HlmDialogDescription via aria-describedby** (browser; covered)
   hlm-dialog.spec.ts: "opens a labelled modal dialog with a styled backdrop and its own close button" checks `aria-describedby` names the `hlmDialogDescription`.
2. `old-dlg-16` **labels the close button "Close" by default** (browser; covered)
   hlm-dialog.spec.ts: "opens a labelled modal dialog with a styled backdrop and its own close button".
3. `old-dlg-17` **labels the close button with a custom closeLabel** (browser; covered)
   hlm-dialog.service.spec.ts: "leaves the close button out, or labels it, when asked". The service passes `closeLabel` to `hlm-dialog-content`.
4. `old-dlg-18` **sizes its width by the viewport (w-[calc(100vw-2rem)]), not w-full, which collapses in the overlay pane** (browser; covered)
   dialog-next.spec.ts: "takes the width its max-width allows, not its content width, on a narrow and a wide page". The content is fixed to the viewport, not in an overlay pane, so `w-full` with the theme's `max-w-*` is the width 1.x wanted.

### libs/helm/dialog/src/lib/hlm-dialog.service.spec.ts

1. `old-dlg-19` **returns a BrnDialogRef whose result type follows open<TResult>()** (browser; covered)
   hlm-dialog.service.spec.ts: "opens the component in styled dialog content with a close button, and returns the result".
2. `old-dlg-20` **does not throw NG0100 when the opened content registers a description and change detection runs** (browser; covered)
   hlm-dialog.service.spec.ts: "runs change detection without NG0100 after the opened content registers its description".

### apps/ui-e2e/src/dialog/dialog.spec.ts

1. `old-dlg-21` **click on trigger should open, click on close should close, click outside should close** (browser; covered)
   dialog-next.spec.ts: "closes on Escape, on the backdrop, and from its close buttons, and gives focus back" and "opens the component, closes from the close button and the backdrop, and gives focus back". brn-dialog.spec.ts: "opens as a modal dialog that is labelled and described by its parts". brn-dialog-requests.spec.ts: "gives the content tabindex -1".
2. `old-dlg-22` **tab and enter on trigger should open, enter on close should close, escape should close** (browser; covered)
   dialog-next.spec.ts: "Enter on the trigger opens it, Enter on Close closes it and gives focus back".
3. `old-dlg-23` **tab and space on trigger should open, tabs should wrap, space on close should close** (browser; covered)
   dialog-next.spec.ts: "Space on the trigger opens it, Space on Close closes it and gives focus back", which also presses Tab inside the open dialog.
4. `old-dlg-24` **click on trigger should open the first dialog, click on button inside first dialog should open a nested dialog, click on button inside nested dialog closes nested dialog** (browser; covered)
   dialog-next.spec.ts: "after the nested dialog closes, a press on the backdrop closes the first one and gives focus to its trigger".
5. `old-dlg-25` **opens and renders dialog content when launched from a context menu item** (browser; covered)
   dialog-next.spec.ts: "a menu item opens the dialog, and the dialog outlives the menu".
6. `old-dlg-26` **click on button should open dynamic component, click on close should close, click outside should close** (browser; covered)
   dialog-next.spec.ts: "opens the component, closes from the close button and the backdrop, and gives focus back". brn-dialog-requests.spec.ts: "gives the content tabindex -1".
7. `old-dlg-27` **click on teams button should open dynamic component without close button** (browser; covered)
   dialog-next.spec.ts: "can leave the close button out".
8. `old-dlg-28` **click on trigger should open the first dialog, click on button inside first dialog should open a nested dialog, click on button inside nested dialog closes nested dialog** (browser; covered)
   dialog-next.spec.ts: "the close button of a dialog opened from inside another one leaves one backdrop, and a press on it closes the first".

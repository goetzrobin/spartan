# Dialog traces

Sources, each test listed once:

- Base UI `packages/react/src/dialog`, commit c89b313, with the shared suites its tests call (`packages/react/test`). Ids `dlg-<n>`.
- Base UI `packages/react/src/alert-dialog`, same commit. Ids `adlg-<n>`. The three shared suites it runs again are one line each there.
- ng-primitives `packages/ng-primitives/dialog`, commit 9c4c57d. Ids `ngdlg-<n>`.

The dialog is a thin layer over the popover engine (`libs/brain/popover-next`): every part is a popover part applied through `hostDirectives`. `BrnDialog` adds one provider, `BRN_POPOVER_SURFACE`, which changes four things in the engine: `modal` defaults to true, the dialog counts as having a Close part, the backdrop covers the trigger and waits for its exit animation, and nothing is positioned. Each note holds the layer and one status:

- **covered**: a dialog test proves it. The spec and test title follow; the test carries the id as a tag.
- **shared**: the dialog runs the same engine code, and the popover trace named after the word already has a test (`libs/brain/popover-next/parity/popover-traces.md`). Those tests run a popover, so without the four changes above.
- **gap**: we have the behaviour, or should, and no test proves it. The missing test follows. "waits for" names a primitive that is not on the new engine yet.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the test is about React, or about an API of the other library that has no counterpart here. These are in the last section.

Layers: **model** (events into `next()`), **tree** (the overlay tree), **browser** (real DOM). A dialog test file is always a browser test.

Spec files: `brain` is `libs/brain/dialog-next/src/lib/brn-dialog.spec.ts`, `service` is `libs/brain/dialog-next/src/lib/brn-dialog.service.spec.ts`, `helm` is `libs/helm/dialog-next/src/lib/hlm-dialog.spec.ts`, `e2e` is `apps/ui-e2e/src/dialog-next/dialog-next.spec.ts`.

A family (`describe.for`, `it.each`) is one line.

"Reading" below means I read our code and no test was run for it. "Ran a probe" means I ran a throwaway browser test against the dialog and deleted it afterwards.

# Base UI dialog tests

## DialogRoot.test.tsx

The file also calls `popupConformanceTests` and `dialogRootSharedTests`, listed further down. The blocks from `rewires dismiss interactions` to `prop: onOpenChangeComplete` sit in a `describe.for` and run three times: contained, detached and multiple detached triggers.

1. `dlg-1` **ignores a native click whose pointerdown opened the dialog** (browser; gap)
   Missing: a controlled dialog opened from `pointerdown` on a button outside it stays open when the click of that same press arrives. Reading: the tree only starts listening once an overlay is open, so it has no record of where that press started and treats the click as an outside press.
2. `dlg-2` **keeps trigger ownership when another trigger mounts while open** (browser; gap)
   Missing: a second `brnDialogTrigger` created while the dialog is open leaves `aria-expanded` and `aria-controls` on the first and gets neither.
3. `dlg-3` **rewires dismiss interactions after closing and reopening** (model; shared root-8)
4. `dlg-4` **ARIA attributes** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts". helm: "opens a labelled modal dialog with a styled backdrop and its own close button". Base UI runs it non-modal; ours is modal. The ids are the same code either way.
5. `dlg-5` **keeps accessible names and descriptions in sync when label parts change** (browser; gap)
   Missing: swap the Title and the Description for new ones, then remove both. Popover trace ng-12 covers a Title inside one `@if`; no test has a Description that comes and goes. See the two-titles traces in DialogTitle.test.tsx for what goes wrong while two exist.

### prop: onOpenChange

6. `dlg-6` **reports no trigger when closing with an initial trigger id that is not mounted** (model; gap)
   Missing: `defaultOpen` with a `defaultTriggerId` no trigger uses, then `close()`. Reading: our change details would name that id; Base UI reports no trigger.
7. `dlg-7` **calls onOpenChange with the reason for change when user clicks backdrop while the modal dialog is open** (browser; covered)
   brain: "closes on a press on the backdrop".
8. `dlg-8` **calls onOpenChange with the reason for change when user clicks outside while the non-modal dialog is open** (model; shared root-79)
9. `dlg-9` **detects clicks on user backdrop** (browser; covered)
   brain: "closes on a press on the backdrop". Ours has no Backdrop part: the engine creates the element and `provideBrnDialogBackdrop` styles it.
10. `dlg-10` **does not change open state on non-main button clicks** (browser; gap)
    Missing: a right-button press on the backdrop leaves the dialog open. Reading: the tree closes on `click` only, which a right button does not fire.
11. `dlg-11` **emits a single internal openchange when closing on Escape** (browser; covered)
    brain: "closes on Escape and gives focus back to the trigger". The test compares the whole list of reported changes, so a second report on Escape would fail it. Base UI checks its internal store event; ours is the output.
12. `dlg-12` **does not emit internal openchange when an Escape close is canceled** (browser; covered)
    brain: "stays open when the close request is cancelled". Proves the dialog stays open. The internal event has no counterpart here.

### prop: disablePointerDismissal

13. `dlg-13` **$outcome the dialog when clicking outside if disablePointerDismissal=$disablePointerDismissal** (browser; missing feature)
    Three variants. No `disablePointerDismissal` input; the consumer has to `cancel()` the `outside-press` request. The two `closes` variants are what brain "closes on a press on the backdrop" proves.

### outside press event with backdrops

14. `dlg-14` **uses intentional outside press with user backdrop (mouse): closes on click, not on mousedown** (tree; shared root-37)
15. `dlg-15` **uses intentional outside press with internal backdrop (modal=true): closes on click, not on mousedown** (tree; shared root-38)
16. `dlg-16` **closing via intentional outside press with user backdrop (modal=true): works when portaled into a shadow DOM** (browser; missing feature)
    No `container` option: the content always moves to the end of `<body>`.
17. `dlg-17` **closing via outside press: works when clicking another element inside the same shadow root** (tree; shared root-39)
    The tree half. Rendering the dialog inside a shadow root needs a portal container, which we do not have.
18. `dlg-18` **closes when the outside press targets the document** (tree; gap)
    Missing: a click whose target is `document` closes a modal dialog with reason `outside-press`.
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

29. `dlg-29` **should not dismiss the dialog when dismissing outside a nested modal menu** (browser; gap, waits for the menu rewrite)
    Missing: a modal menu inside the dialog; a press on the menu's backdrop closes the menu only.
30. `dlg-30` **should not dismiss the dialog when dismissing outside a nested select popup** (browser; gap, waits for the select rewrite)
    Missing: the same with a select.
31. `dlg-31` **should not close the parent menu when Escape is pressed in a nested dialog** (browser; gap, waits for the menu rewrite)
    Missing: a dialog opened from a menu item that keeps its menu open; Escape closes the dialog only. e2e "a menu item opens the dialog, and the dialog outlives the menu" uses a menu that closes on select.

### pointerdown removal

32. `dlg-32` **moves focus to the popup when a focused child is removed on pointerdown and outside press still dismisses** (browser; shared root-46)
33. `dlg-33` **dismisses on first outside click after NumberField scrub interaction (pointer lock path)** (browser; gap, waits for the number field rewrite)
    Missing: a press that starts inside and never ends in a click, then one outside click closes. Reading: the tree keeps the start of a press until the next `click`, so a press with no click leaves it set; see the report.

### prop: onOpenChangeComplete

34. `dlg-34` **waits for a restarted enter animation to finish** (browser; gap)
    Missing: the enter animation is swapped for another one while it runs; `openChangeComplete` fires once, after the second.
35. `dlg-35` **does not get called on open when dismissed during the enter animation** (browser; gap)
    Missing: an outside press during the enter transition; `openChangeComplete` fires once, with false.

### presses and Escape across dialogs

36. `dlg-36` **does not close on a right-button outside press** (tree; gap)
    Missing: `pointerdown` with button 2 outside a `trap-focus` dialog leaves it open.
37. `dlg-37` **closes one sibling dialog per Escape press when several open together** (browser; covered)
    service: "opens a second dialog over the first and closes them one at a time". e2e: "a dialog opened from inside another one closes first". Two dialogs from `BrnDialogService`; Base UI opens three by `defaultOpen`.
38. `dlg-38` **closes the newest sibling dialog on Escape after an older one remounts its popup** (browser; gap)
    Missing: two open dialogs, the older one's content is destroyed and created again; Escape still closes the newer one.
39. `dlg-39` **closes a popover opened during a nested dialog, not the parent, on Escape after the nested dialog closes** (browser; gap)
    Missing: parent dialog, nested dialog, then a popover; the nested dialog closes by input; Escape closes the popover and leaves the parent.

### closed shadow root

40. `dlg-40` **keeps the parent open on close (outer: $outer, nested: $nested)** (browser; missing feature)
    A `describe.for` over three nested kinds (modal dialog, non-modal dialog, alert dialog) times five portal setups. No `container` option: the content always moves to the end of `<body>`.
41. `dlg-41` **still dismisses on a press outside the popup** (browser; missing feature)
    No `container` option: the content always moves to the end of `<body>`.

### touch outside press

42. `dlg-42` **closes a non-modal dialog without a backdrop** (browser; gap)
    Missing: a touch tap outside closes with reason `outside-press`. Ours waits for the `click` the browser sends after a tap; Base UI closes on `touchend`.
43. `dlg-43` **closes a trap-focus dialog without a backdrop** (browser; gap)
    As the trace before, with `modal="trap-focus"`.
44. `dlg-44` **does not close when another touch is still active on touchend** (browser; gap)
    Missing: two fingers down, one lifted; the dialog stays open.
45. `dlg-45` **does not close when two touches are lifted simultaneously on touchend** (browser; gap)
    Missing: a two-finger tap leaves the dialog open.
46. `dlg-46` **does not close when multiple touches move past the drag dismissal threshold** (browser; gap)
    Missing: a two-finger drag outside leaves the dialog open.
47. `dlg-47` **closes as soon as a single touch moves past the drag dismissal threshold** (browser; missing feature)
    No close on a drag that starts outside; ours closes on `click` only.

### external scroll lock handoff

48. `dlg-48` **keeps the page locked until it takes over, and unlocks on close** (browser; gap)
    A `describe.for` over three third-party lockers. Missing: another library's scroll lock is released 200ms after our dialog opens; the page stays locked until our dialog closes, then scrolls again. Reading: `BrnPageBlock` saves the inline `overflow` of `<html>` on open and writes it back on close, so a lock another library removes meanwhile comes back and stays.
49. `dlg-49` **locks immediately when an external <body> lock cannot affect the page** (browser; gap)
    Missing: `overflow: hidden` on `<body>` while `<html>` scrolls; opening the dialog still locks `<html>`.

### focus return

50. `dlg-50` **returns focus to the menu trigger when a detached dialog trigger unmounts** (browser; gap, waits for the menu rewrite)
    Missing: the dialog trigger is a menu item that goes away with its menu; after Escape, focus is on the menu trigger. e2e "a menu item opens the dialog, and the dialog outlives the menu" does not check focus after the close.
51. `dlg-51` **does not return focus when unmounting the popup also replaces a focused outside element with $name** (browser; gap)
    Two variants. Missing: a non-modal dialog kept open by `cancel()` while focus is outside; the content is removed in the same pass that swaps the focused element; focus is not pulled back to the trigger.
52. `dlg-52` **does not return focus when the popup unmounts together with an unrelated popover that has focus, mounting $name** (browser; gap)
    Two variants. Missing: the same with a popover holding focus. Base UI uses `disablePointerDismissal` to keep the dialog open; ours needs `cancel()`.
53. `dlg-53` **returns focus when an autofocused input has focus** (browser; gap, waits for the menu rewrite)
    Runs twice: a controlled dialog opened from a menu item, and a detached trigger in a menu. Missing: after Escape, focus is on the menu trigger.
54. `dlg-54` **returns focus when the dialog closes together with $name** (browser; gap, waits for the menu rewrite)
    Two variants, each run twice. Missing: a Close part inside a nested popover closes both; focus is on the menu trigger.
55. `dlg-55` **returns focus after a nested popover that stays mounted closed first** (browser; gap, waits for the menu rewrite)
    Runs twice.
56. `dlg-56` **returns focus when the dialog closes from a nested popover opened by hover** (browser; gap, waits for the menu rewrite)
    Runs twice.
57. `dlg-57` **keeps focus trapped when dialog content contains a non-scrollable scroll area** (browser; gap)
    Missing: a `trap-focus` dialog whose content has nothing tabbable; Tab and Shift+Tab leave focus inside. The scroll area itself waits for its rewrite.
58. `dlg-58` **returns focus into the dialog when a close confirmation opened by an outside press closes** (browser; gap)
    Missing: a backdrop press is cancelled and opens a confirmation dialog; when that closes, focus is back on the field that had it. Ran a probe: after a cancelled backdrop press focus is on `<body>`, so the confirmation has nothing to give back.
59. `dlg-59` **does not leak a non-modal popup field into an unrelated dialog return focus** (browser; gap)
    Missing: a non-modal dialog loses focus to the page, a second dialog opens and closes; focus does not jump into the non-modal one.

## DialogRoot.detached-triggers.test.tsx

The file also calls `detachedTriggersConformanceTests`, listed further down. `createBrnDialogHandle` is the popover's handle under another name. No dialog test here uses a handle, a payload or a trigger outside the dialog.

### does not re-render inactive triggers

Base UI counts React renders of a third trigger. The Angular counterpart is that the third trigger's attributes never change.

1. `dlg-60` **when the popup opens and closes** (browser; gap)
   Missing: three triggers on one handle; open from the first and press Escape, twice; the third trigger's attributes do not change.
2. `dlg-61` **when the popup moves to another trigger** (browser; gap)
   Missing: `handle.open('trigger-1')`, `handle.open('trigger-2')`, `handle.close()`; `aria-expanded` moves, the third trigger is untouched.

### handle-backed dialogs and nesting

3. `dlg-62` **closes a nonmodal dialog on Escape from an inactive trigger inside a popover on every open** (browser; gap)
   Missing: a non-modal dialog inside a popover, two triggers; open from the first, focus the second, Escape; the dialog closes and the popover stays, three times over.
4. `dlg-63` **opens a handle-backed dialog as topmost over a dialog that opened while it was closed** (browser; gap)
   Missing: dialog A declared first and closed, dialog B opens, then A opens from a trigger inside B; Escape and a backdrop press close A and leave B. Reading: the tree orders overlays by when they opened. The `data-nested-dialog-open` half is a missing feature.
5. `dlg-64` **resets nested state recorded while open when a handle-backed dialog closes** (browser; missing feature)
   No `data-nested`, `data-nested-dialog-open` or `--nested-dialogs` on `brnDialogContent`.
6. `dlg-65` **updates the parent nested state each time a handle-backed nested dialog opens and closes** (browser; missing feature)
   No `data-nested`, `data-nested-dialog-open` or `--nested-dialogs` on `brnDialogContent`.
7. `dlg-66` **keeps the parent nested state when a closed handle-backed nested dialog mounts** (browser; missing feature)
   No `data-nested`, `data-nested-dialog-open` or `--nested-dialogs` on `brnDialogContent`.

### handle-backed root ownership

8. `dlg-67` **opens from a descendant layout effect on initial mount** (browser; missing feature)
   Uses `handle.open(null)`. Our `handle.open()` needs a trigger id; only `api.open()` on the directive opens without one.
9. `dlg-68` **opens with a payload from a descendant layout effect on initial mount** (browser; missing feature)
   No `openWithPayload()` on the handle, and `handle.open()` needs a trigger id.
10. `dlg-69` **closes from a descendant layout effect on an initially open root** (browser; gap)
    Missing: a child of a `defaultOpen` dialog calls `handle.close()` while it is created; the dialog ends closed. Reading: `defaultOpen` opens in a microtask after `ngOnInit`, so a close before that does nothing and the dialog opens anyway.
11. `dlg-70` **does not warn for a detached payload open in production** (browser; missing feature)
    No `openWithPayload()` on the handle, and `handle.open()` needs a trigger id.
12. `dlg-71` **ignores openWithPayload() after the root unmounts and keeps the remounted root without payload** (browser; missing feature)
    No `openWithPayload()` on the handle, and `handle.open()` needs a trigger id.
13. `dlg-72` **associates the requested trigger when opened by id in the same commit a root attaches** (browser; gap)
    Missing: `handle.open(id)` in the same change detection pass that creates the dialog marks that trigger active.

### multiple roots sharing one handle

14. `dlg-73` **does not warn when one root replaces another during a route transition** (browser; gap)
    Missing: two dialogs on one handle overlap for a moment; nothing is logged. Popover trace detached-conformance-16 has no test either.
15. `dlg-74` **keeps the newer root attached after the older root unmounts** (browser; gap)
    Missing: after the older dialog is destroyed, the handle still drives the newer one.
16. `dlg-75` **restores control to the previous root when a newer overlapping root detaches** (browser; gap)
    Missing: after the newer dialog is destroyed, the handle drives the older one again.

### multiple triggers within Root

17. `dlg-76` **keeps the payload reactive** (browser; gap)
    Missing: the active trigger's `[payload]` changes while the dialog is open; the content shows the new value.

### multiple detached triggers

18. `dlg-77` **attaches fresh root state when the root remounts after being unmounted while open** (browser; gap)
    Missing: the dialog is destroyed while open and created again; it starts closed and both triggers open it. Popover trace detached-conformance-14 stops at the destroy.
19. `dlg-78` **resets stale payload when a handle-backed root remounts** (browser; missing feature)
    No `openWithPayload()` on the handle, and `handle.open()` needs a trigger id.
20. `dlg-79` **notifies persistent detached triggers after attaching fresh root state on remount** (browser; gap)
    Missing: triggers that outlive a destroyed dialog show `aria-expanded` of the new one.
21. `dlg-80` **resets stale controlled open state when a handle-backed root remounts uncontrolled** (browser; gap)
    Missing: a dialog with `[open]` true is destroyed and created again without `[open]`; it starts closed.
22. `dlg-81` **keeps the payload reactive** (browser; gap)
    As the trace under multiple triggers within Root, with the triggers outside the dialog.
23. `dlg-82` **closes a non-modal dialog with Escape from an inactive detached trigger** (browser; gap)
    Missing: open from trigger 1, focus trigger 2, Escape closes. Reading: the tree gives Escape to the top overlay wherever focus is.

### imperative actions on the handle

24. `dlg-83` **associates an imperative open-by-id with a persistent detached trigger after the root remounts** (browser; gap)
    Missing: `handle.open(id)` after the dialog was destroyed and created again sets `aria-expanded`, `aria-controls` and the payload of that trigger.
25. `dlg-84` **does not associate the only rendered trigger when opened with a payload** (browser; missing feature)
    No `openWithPayload()` on the handle, and `handle.open()` needs a trigger id.
26. `dlg-85` **does not let a trigger that mounts while open replace the programmatic payload** (browser; missing feature)
    No `openWithPayload()` on the handle, and `handle.open()` needs a trigger id.
27. `dlg-86` **keeps the programmatic payload when a controlled dialog declines a close request** (browser; missing feature)
    No `openWithPayload()` on the handle, and `handle.open()` needs a trigger id.

## DialogPopup.test.tsx

The file also calls `popupFocusPropsTests` twice, modal and non-modal, listed further down.

1. `dlg-87` **throws a descriptive error when rendered outside <Dialog.Root>** (browser; shared popup-2)
   The same check through `hostDirectives`, so the message names `brnPopoverContent` and `brnPopover`, not the dialog parts.

### prop: keepMounted

2. `dlg-88` **should keep the dialog mounted when keepMounted=true** (browser; gap)
   Missing: a dialog with `keepMounted` that was never opened. Reading: ours creates the content on the first open, so before that there is nothing in the DOM; Base UI renders it hidden from the start.
3. `dlg-89` **should not keep the dialog mounted when keepMounted=$name** (browser; gap)
   Two variants. Missing: a closed dialog has no content in the DOM before its first open. Our tests check that only after a close.

### prop: id

4. `dlg-90` **keeps the generated id when undefined ($name)** (browser; shared conformance-19)
   Two variants, Dialog and AlertDialog; the second needs the alert dialog.

### prop: initialFocus

5. `dlg-91` **focuses the popup itself rather than inner content when opened by touch** (browser; gap)
   Missing: a touch press on the trigger focuses the content element, not the first field. The popover has "focuses the popup itself after a touch press, so no on-screen keyboard opens", which claims no trace.

### prop: finalFocus

6. `dlg-92` **respects finalFocus when initialFocus points outside the popup** (browser; missing feature)
   No `initialFocus` input.
7. `dlg-93` **moves final focus to trigger if initialFocus points outside the popup and finalFocus is not specified** (browser; missing feature)
   No `initialFocus` input.

### return focus when opened from a popup item

8. `dlg-94` **returns focus to the $name trigger** (browser; gap, waits for the select and menu rewrites)
   Four variants. Missing: a controlled dialog opened from a select or menu item; after Escape, focus is on that select or menu trigger.
9. `dlg-95` **does not return focus to the trigger of a popover that opened by default** (browser; gap)
   Missing: a `defaultOpen` popover is closed, focus is blurred, a controlled dialog opens and closes; the popover trigger does not get focus.

### nested dialog count

10. `dlg-96` **provides the number of open nested dialogs as a CSS variable** (browser; missing feature)
    No `data-nested`, `data-nested-dialog-open` or `--nested-dialogs` on `brnDialogContent`.
11. `dlg-97` **decrements the count when an open nested dialog is unmounted** (browser; missing feature)
    No `data-nested`, `data-nested-dialog-open` or `--nested-dialogs` on `brnDialogContent`.
12. `dlg-98` **does not change the count when a closed nested dialog is unmounted** (browser; missing feature)
    No `data-nested`, `data-nested-dialog-open` or `--nested-dialogs` on `brnDialogContent`.
13. `dlg-99` **increments for nested alert dialog and decrements on close (cross-type)** (browser; missing feature)
    No `data-nested`, `data-nested-dialog-open` or `--nested-dialogs` on `brnDialogContent`.

### style hooks

14. `dlg-100` **adds the `nested` and `nested-dialog-open` style hooks if a dialog has a parent dialog** (browser; missing feature)
    No `data-nested`, `data-nested-dialog-open` or `--nested-dialogs` on `brnDialogContent`.
15. `dlg-101` **adds the `nested` and `nested-dialog-open` style hooks if a dialog has a parent alert dialog** (browser; missing feature)
    No `data-nested`, `data-nested-dialog-open` or `--nested-dialogs` on `brnDialogContent`.

## DialogBackdrop.test.tsx

Ours has no Backdrop part. The engine creates one backdrop element per modal dialog and `provideBrnDialogBackdrop` gives it a class.

1. `dlg-102` **has role="presentation"** (browser; gap)
   Missing: the dialog's backdrop has `role="presentation"`. The popover test for root-59 checks it on a popover backdrop; the dialog takes another branch in `showBackdrop`.

### prop: forceRender

2. `dlg-103` **renders only the root backdrop by default** (browser; missing feature)
   Ours gives every nested modal dialog its own backdrop, so two dialogs dim the page twice.
3. `dlg-104` **always renders by default when not nested** (browser; covered)
   brain: "makes the rest of the page inert, locks scrolling and covers the trigger with a backdrop".
4. `dlg-105` **renders only the root backdrop with multiple nesting levels** (browser; missing feature)
   As the first trace of this block.
5. `dlg-106` **always renders when true** (browser; covered)
   e2e: "opens over the first dialog, takes focus and puts the first dialog out of reach". What Base UI does with `forceRender` is what ours always does: the test counts two backdrops for two dialogs.

## DialogClose.test.tsx

### prop: disabled

1. `dlg-107` **disables the button** (browser; missing feature)
   No `disabled` input on `brnDialogClose`, so no `data-disabled`. A native `disabled` attribute on a `<button>` still stops the click.
2. `dlg-108` **custom element** (browser; missing feature)
   No `disabled` input, so no `aria-disabled`. A Close part that is not a button also gets no role, tab stop or key handling.

3. `dlg-109` **closes the dialog when undefined is passed to the `onClick` prop** (browser; covered)
   service: "closes with no result on Escape, on the close part and from the ref". e2e: "closes on Escape, on the backdrop, and from its close buttons, and gives focus back". The React half, an `onClick` of undefined, does not exist here; what is left is that the Close part closes.
4. `dlg-110` **does not request another close when clicked after the dialog has closed** (model; gap)
   Missing: a kept-mounted, closed dialog; a click on its Close part reports no change.

## DialogDescription.test.tsx

### prop: render

1. `dlg-111` **describes the popup with the id of the render element** (browser; gap)
   Missing: a Description with its own `id`; the content's `aria-describedby` is that id. Ran a probe for the Title: an id that changes after creation is not followed, `aria-describedby` keeps the old one. The Description registers the same way.

### with two descriptions

2. `dlg-112` **does not let an older description that unmounts clear the newer description** (browser; gap)
   Missing: two Descriptions, the older one is removed; the content stays described by the newer. Reading: same registry code as the Title, where a probe shows the removed part clears the id.

## DialogTitle.test.tsx

### prop: render

1. `dlg-113` **labels the popup with the id of the render element** (browser; gap)
   Missing: a Title with its own `id`; the content's `aria-labelledby` is that id. Ran a probe for the Title: an id that changes after creation is not followed, `aria-labelledby` keeps the old one.

### with two titles

2. `dlg-114` **does not let an older title that unmounts clear the newer title** (browser; gap)
   Missing: two Titles, the older one is removed; the content stays labelled by the newer. Ran a probe: it fails. The registry holds one id, the removed Title clears it, and `aria-labelledby` falls back to the trigger id.

## DialogTrigger.test.tsx

1. `dlg-115` **throws a descriptive error without a root or handle** (browser; shared trigger-2)
   The same check through `hostDirectives`, so the message names `brnPopoverTrigger` and `brnPopover`.

### prop: disabled

2. `dlg-116` **disables the dialog** (browser; gap)
   Missing: a disabled `<button brnDialogTrigger>` does not open and Tab skips it. Reading: ours sets `aria-disabled` and `data-disabled` but not the native `disabled`, so Tab still reaches a native button. Popover trace trigger-3 is tested on a custom element and in the model.
3. `dlg-117` **custom element** (browser; shared trigger-4)

## DialogPortal.test.tsx

Both tests of this file are under Not applicable.

## DialogViewport.test.tsx

1. `dlg-118` **renders only when the dialog is mounted by default** (browser; missing feature)
   No Viewport part.
2. `dlg-119` **stays mounted when used within a keepMounted portal** (browser; missing feature)
   No Viewport part.

## Shared suite: popupConformanceTests

Called from DialogRoot.test.tsx with click triggers and the popup role `dialog`, so the suite's hover block does not run.

1. `dlg-120` **dismisses after a composition is dropped without compositionend** (tree; shared conformance-1)
2. `dlg-121` **preserves the popup for an IME Escape identified by $name** (tree; shared conformance-2-3)
3. `dlg-122` **opens the popup with the `open` prop** (model; shared conformance-4)
4. `dlg-123` **reports every close request while `open={true}` keeps the popup open** (model; shared conformance-5)
5. `dlg-124` **opens initially and remains uncontrolled** (model; shared conformance-6)
6. `dlg-125` **is ignored when `open={false}` is passed** (browser; gap)
   Ours throws instead: "use either [open] (controlled) or defaultOpen (uncontrolled), not both". Missing: a test of that error on a dialog. Popover trace conformance-7 has no test.
7. `dlg-126` **is ignored when `open={true}` is passed, so Escape cannot close** (browser; gap)
   As the trace before; popover trace conformance-8 has no test.
8. `dlg-127` **is called with the new open state and the change details** (browser; covered)
   brain: "closes on Escape and gives focus back to the trigger". Checks the reasons `trigger-press` then `escape-key`. The trigger in the details is not checked there; popover trace conformance-9 checks it in the engine.
9. `dlg-128` **keeps the popup closed when the open change is canceled** (browser; gap)
   Missing: `cancel()` on the open request keeps the dialog closed and the trigger without `data-popup-open`. brain "stays open when the close request is cancelled" cancels a close only. Popover trace conformance-10 has no test.
10. `dlg-129` **is not called when the `close` action is called while closed** (model; shared conformance-11)
11. `dlg-130` **is not called when the `close` action is called after the `open` prop opened and closed the popup** (model; shared conformance-12)
12. `dlg-131` **is called when the `close` action is called while open** (browser; shared conformance-13)
13. `dlg-132` **closes normally after a canceled close that asked to keep the popup mounted** (browser; missing feature)
    Needs `preventUnmountOnClose()` and the `unmount` action: the engine has the `hold` and `unmount` events, the dialog exposes neither.
14. `dlg-133` **keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name** (browser; missing feature)
    Three variants. Needs `preventUnmountOnClose()` and the `unmount` action: the engine has the `hold` and `unmount` events, the dialog exposes neither.
15. `dlg-134` **has the dialog role on the popup** (browser; covered)
    brain: "opens as a modal dialog that is labelled and described by its parts".
16. `dlg-135` **has the `aria-controls` attribute on the trigger** (browser; shared conformance-19)
17. `dlg-136` **opens on trigger click and sets `aria-expanded` on the trigger** (browser; covered)
    brain: "opens as a modal dialog that is labelled and described by its parts".
18. `dlg-137` **has the `aria-haspopup` attribute on the trigger** (browser; covered)
    brain: "opens as a modal dialog that is labelled and described by its parts". Checked before the dialog opens; Base UI checks it open and closed.
19. `dlg-138` **allows a custom `id` prop** (browser; shared conformance-22)
20. `dlg-139` **onOpenChangeComplete is not called on mount when closed** (model; shared conformance-24)
21. `dlg-140` **onOpenChangeComplete is called on open when there is no enter animation** (model; shared conformance-25)
22. `dlg-141` **onOpenChangeComplete is called on close when there is no exit animation** (model; shared conformance-26)
    `BrnDialogService` depends on it: `closed$` emits from `openChangeComplete`.
23. `dlg-142` **onOpenChangeComplete is not called on close when onOpenChange prevents unmounting after an await** (browser; missing feature)
    Needs `preventUnmountOnClose()` and the `unmount` action: the engine has the `hold` and `unmount` events, the dialog exposes neither.
24. `dlg-143` **onOpenChangeComplete is called on open once the enter animation finishes** (browser; shared conformance-28)
25. `dlg-144` **onOpenChangeComplete is called on close once the exit animation finishes** (browser; shared conformance-29)
26. `dlg-145` **removes the popup when there is no exit animation defined** (browser; covered)
    brain: "closes on Escape and gives focus back to the trigger".
27. `dlg-146` **hides the kept-mounted popup once the exit animation finishes** (browser; shared conformance-31)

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
11. `dlg-157` **opens unassociated with a warning when opened with an unregistered trigger id** (browser; gap)
    Ours throws: `no trigger uses the id "missing"`, popover trace detached-conformance-12. Base UI's dialog warns and opens with no trigger. Missing: a decision, and a dialog test of it.
12. `dlg-158` **ignores imperative calls while no root is attached and follows the root across remounts** (model + browser; shared detached-conformance-14)
13. `dlg-159` **registers a detached trigger declared after the root** (browser; shared detached-conformance-15)
14. `dlg-160` **keeps a detached trigger working $name** (browser; gap)
    Four variants. Missing: the trigger moves in and out of `@if` wrappers and still opens and closes the dialog. The two Fast Refresh variants do not apply: our handle cannot change once set.

## Shared suite: dialogRootSharedTests

Called from DialogRoot.test.tsx and, with the alert dialog parts, from AlertDialogRoot.test.tsx.

### prop: onOpenChange

1. `dlg-161` **reports the trigger and reason when opened by a trigger and closed by a close button** (model; shared conformance-9)
   No dialog test reads the reason `close-press`.
2. `dlg-162` **reports the trigger the popup was opened from for an Escape close** (model; shared detached-conformance-3)

### prop: actionsRef

3. `dlg-163` **unmounts the popup when the `unmount` method is called** (browser; missing feature)
   Needs `preventUnmountOnClose()` and the `unmount` action: the engine has the `hold` and `unmount` events, the dialog exposes neither.
4. `dlg-164` **clears manual unmount state after the `unmount` method is called** (browser; missing feature)
   Needs `preventUnmountOnClose()` and the `unmount` action: the engine has the `hold` and `unmount` events, the dialog exposes neither.
5. `dlg-165` **closes the popup when the `close` method is called** (browser; shared conformance-13)
   `BrnDialog` exposes `api.close()`; no dialog test calls it. service "closes with no result on Escape, on the close part and from the ref" closes through the ref, which sets `[open]`.

### imperative actions on the handle

6. `dlg-166` **opens with a payload set programmatically** (browser; missing feature)
   No `openWithPayload()` on the handle, and `handle.open()` needs a trigger id.

## Shared suite: popupFocusPropsTests

Called twice from DialogPopup.test.tsx: for a modal and for a non-modal dialog.

### prop: initialFocus

Ours has no `initialFocus` input. Focus goes to an element with the `autofocus` attribute, else the first tabbable element, else the content; after a touch press, to the content.

1. `dlg-167` **focuses the first focusable element by default** (browser; covered)
   brain: "moves focus into the dialog and keeps Tab inside it".
2. `dlg-168` **focuses the element of a ref** (browser; missing feature)
   No `initialFocus` input.
3. `dlg-169` **focuses the right element when a function returns $name** (browser; missing feature)
   Three variants. No `initialFocus` input.
4. `dlg-170` **does not move focus when `false`** (browser; missing feature)
   No `initialFocus` input.
5. `dlg-171` **passes the interaction type to a function, and does nothing when it returns undefined** (browser; missing feature)
   No `initialFocus` input.
6. `dlg-172` **is not called again when the popup closes** (browser; missing feature)
   No `initialFocus` input.

### prop: finalFocus

7. `dlg-173` **focuses the trigger by default** (browser; covered)
   helm: "opens a labelled modal dialog with a styled backdrop and its own close button". e2e: "closes on Escape, on the backdrop, and from its close buttons, and gives focus back". Both close with a real press on a Close part, as Base UI does.
8. `dlg-174` **focuses the element of a ref** (browser; covered)
   service: "gives focus back to the element that had it before the dialog opened". `BrnDialogService` passes the element that had focus as `finalFocus`. The engine half is popover trace ngp-11.
9. `dlg-175` **focuses the right element when a function returns $name** (browser; gap)
   Three variants. Popover trace ngp-12 proves the element. `true` has a popover test that claims no trace. `null` differs: Base UI falls back to the trigger, ours moves no focus. Missing: a decision on `null` and a test of all three.
10. `dlg-176` **does not move focus when `false`** (browser; shared ngp-14)
11. `dlg-177` **passes the close type to a function** (browser; shared ngp-12)
    Ours passes the reason, such as `escape-key` or `close-press`, not the input type.

# Base UI alert dialog tests

There is no alert dialog on the new engine. What a test needs from the alert dialog alone is a missing feature: the role `alertdialog`, no close on an outside press, always modal. What it shares with the dialog is marked by what the dialog proves.

## AlertDialogRoot.test.tsx

### shared suites run with the alert dialog parts

Each suite is one line here. Its tests are listed once, under the dialog.

1. `adlg-1` **popupConformanceTests with the role `alertdialog`** (browser; missing feature)
   No alert dialog. The engine half of every test is what the dialog's run of the suite shows.
2. `adlg-2` **dialogRootSharedTests with the alert dialog parts** (browser; missing feature)
   No alert dialog.
3. `adlg-3` **detachedTriggersConformanceTests with the alert dialog parts** (browser; missing feature)
   No alert dialog.

4. `adlg-4` **ARIA attributes** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts". Title and Description label and describe the content. The role `alertdialog` itself is missing.
5. `adlg-5` **synchronizes trigger ARIA attributes when initially open with a handle** (browser; shared detached-conformance-7)
   `aria-controls` is popover trace conformance-19.
6. `adlg-6` **synchronizes detached trigger ARIA attributes when initially open with a handle** (browser; shared detached-conformance-7)
7. `adlg-7` **does not re-render inactive detached triggers when the popup opens and closes** (browser; gap)
   As the dialog trace of the same name: a second trigger's attributes do not change while the first opens and closes it.
8. `adlg-8` **renders a viewport** (browser; missing feature)
   No Viewport part.

### prop: onOpenChange

9. `adlg-9` **does not close when the backdrop is clicked** (browser; missing feature)
   No alert dialog: nothing turns the outside press off.
10. `adlg-10` **keeps the trigger data-popup-open attribute and handle.isOpen when a controlled close is vetoed** (model; shared conformance-5)
    brain "stays open when the close request is cancelled" shows the same on the content for a cancelled close.

### handle-backed roots

11. `adlg-11` **rewires the trigger and keeps pointer dismissal disabled after the root remounts while open** (browser; missing feature)
    No alert dialog.
12. `adlg-12` **enforces alert dialog state for handle-backed roots** (browser; missing feature)
    No alert dialog.

### modality

13. `adlg-13` **makes other interactive elements on the page inert when a modal dialog is open** (browser; covered)
    brain: "makes the rest of the page inert, locks scrolling and covers the trigger with a backdrop".

# ng-primitives dialog tests

ng-primitives opens every dialog through `NgpDialogManager`; its trigger opens a new dialog on each press. Ours has a declarative dialog, which one trigger toggles, and `BrnDialogService` for dialogs opened from code.

## dialog-primitive.test.ts

### roles & attributes

1. `ngdlg-1` **should set role="dialog" on the dialog element** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
2. `ngdlg-2` **should set role="alertdialog" via the ngpDialogRole input** (browser; missing feature)
   No `role` input; the content is always `role="dialog"`.
3. `ngdlg-3` **should honour the config.role option passed to open()** (browser; missing feature)
   No `role` option on `BrnDialogService`.
4. `ngdlg-4` **should set aria-modal="true" by default** (browser; covered)
   helm: "opens a labelled modal dialog with a styled backdrop and its own close button". service: "opens the component in a modal dialog that its title and description label". helm sets no `modal` input; the service passes its default.
5. `ngdlg-5` **should set tabindex="-1" on the dialog** (browser; gap)
   Missing: the content has `tabindex="-1"`.

### aria-labelledby / aria-describedby

6. `ngdlg-6` **should set aria-labelledby to the title id** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
7. `ngdlg-7` **should set aria-describedby to the description id** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
8. `ngdlg-8` **should omit aria-labelledby when there is no title** (browser; gap)
   Missing: a dialog without a Title. Ours then labels the content by its trigger, popover trace ngp-1; a dialog from `BrnDialogService` has no trigger and gets no label.
9. `ngdlg-9` **should omit aria-describedby when there is no description** (browser; gap)
   Missing: a dialog without a Description has no `aria-describedby`.

### unique ids

10. `ngdlg-10` **should generate a unique dialog id** (browser; gap)
    Missing: two dialogs on one page have different content ids.
11. `ngdlg-11` **should generate a unique title id** (browser; gap)
    Missing: the same for Title ids.
12. `ngdlg-12` **should generate a unique description id** (browser; gap)
    Missing: the same for Description ids.

### open / close

13. `ngdlg-13` **should open a dialog and track it** (browser; missing feature)
    No list of open dialogs on `BrnDialogService`.
14. `ngdlg-14` **should close the dialog programmatically with a result** (browser; covered)
    service: "gives the component its context and hands the result to closed$".
15. `ngdlg-15` **should close the dialog when the close context callback is invoked** (browser; covered)
    service: "closes with a result through the close function on the context". service: "opens a template with the context as its implicit value".
16. `ngdlg-16` **should close all dialogs with closeAll** (browser; missing feature)
    No `closeAll()`.

### backdrop / overlay click close

17. `ngdlg-17` **should close when pointerdown and click both occur on the overlay** (browser; covered)
    brain: "closes on a press on the backdrop". e2e: "closes on Escape, on the backdrop, and from its close buttons, and gives focus back".
18. `ngdlg-18` **should NOT close when the dialog itself is clicked** (browser; gap)
    Missing: a press on the content, away from any control, leaves the dialog open. The tree test "reports a press outside, and not a press on the popup or its trigger" claims no trace.
19. `ngdlg-19` **should NOT close when pointerdown starts inside the dialog and click ends on the overlay** (tree; shared root-70)
20. `ngdlg-20` **should NOT close on overlay click when closeOnClick is false** (browser; missing feature)
    No such option; the consumer has to `cancel()` the `outside-press` request, and `BrnDialogService` offers no way to.
21. `ngdlg-21` **should NOT close on overlay click when closeOnOutsideClick is false** (browser; missing feature)
    As the trace before.
22. `ngdlg-22` **should NOT close on overlay click when disableClose is true** (browser; missing feature)
    No `disableClose`.

### document click propagation

23. `ngdlg-23` **should not prevent a click inside the dialog panel from reaching a document click listener** (browser; gap)
    Missing: a click inside the content reaches a listener on `document`.
24. `ngdlg-24` **should close a menu opened inside the dialog panel on an outside click, without closing the dialog** (browser; gap, waits for the menu rewrite)
    Missing: a menu opened in the dialog closes on a press elsewhere in the dialog, and the dialog stays.

### escape key close

25. `ngdlg-25` **should close on Escape via the overlay registry** (browser; covered)
    brain: "closes on Escape and gives focus back to the trigger". service: "closes with no result on Escape, on the close part and from the ref".
26. `ngdlg-26` **should NOT close on Escape when closeOnEscape is false** (browser; missing feature)
    No such option; see the guards below.
27. `ngdlg-27` **should NOT close on Escape when disableClose is true** (browser; missing feature)
    No `disableClose`.

### dismiss guards

28. `ngdlg-28` **should not close when a sync closeOnOutsideClick guard returns false** (browser; gap)
    Missing: `cancel()` on a request with reason `outside-press` keeps the dialog open. brain "stays open when the close request is cancelled" cancels Escape only.
29. `ngdlg-29` **should not close when an async closeOnOutsideClick guard resolves false** (browser; missing feature)
    No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.
30. `ngdlg-30` **should close when an async closeOnOutsideClick guard resolves true** (browser; missing feature)
    No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.
31. `ngdlg-31` **should not close when a closeOnEscape guard returns false** (browser; covered)
    brain: "stays open when the close request is cancelled". Ours is `cancel()` on the change details.

### focus trap

32. `ngdlg-32` **should move focus into the dialog when opened** (browser; covered)
    brain: "moves focus into the dialog and keeps Tab inside it". service: "opens the component in a modal dialog that its title and description label".
33. `ngdlg-33` **should focus the first tabbable element when nothing has autofocus** (browser; covered)
    brain: "moves focus into the dialog and keeps Tab inside it".
34. `ngdlg-34` **should focus the element with the autofocus attribute when opened** (browser; gap)
    Missing: a control with `autofocus` that is not the first one gets focus. Reading: the focus mover looks for `[autofocus]` first.

### overlay integration

35. `ngdlg-35` **should keep the dialog open after the menu closes when opened from a menu item** (browser; covered)
    e2e: "a menu item opens the dialog, and the dialog outlives the menu".
36. `ngdlg-36` **should keep a menu open when a dialog opened from it is clicked** (tree; shared root-74-75)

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
8. `ngdlg-44` **should NOT close when the dialog body is clicked** (browser; gap)
   As the trace of the same kind in dialog-primitive.test.ts.
9. `ngdlg-45` **should move focus into the dialog when opened** (browser; covered)
   brain: "moves focus into the dialog and keeps Tab inside it".

## dialog-service.test.ts

### NgpDialogManager

1. `ngdlg-46` **should open a dialog without data** (browser; gap)
   Missing: `open(Component)` with no options. Every service test here passes a context.
2. `ngdlg-47` **should open a dialog with data** (browser; covered)
   service: "gives the component its context and hands the result to closed$". Ours hands the data to the component as its context; the ref does not carry it.
3. `ngdlg-48` **should emit result through the closed subject** (browser; covered)
   service: "gives the component its context and hands the result to closed$".
4. `ngdlg-49` **should respect config options** (browser; missing feature)
   The option tested is `closeOnEscape`, which we do not have.
5. `ngdlg-50` **should track open dialogs** (browser; missing feature)
   No list of open dialogs.
6. `ngdlg-51` **should open a dialog with a result type but no data** (browser; gap)
   As the first trace of this block.
7. `ngdlg-52` **should open a dialog with a result type and config but no data** (browser; missing feature)
   The option tested is `closeOnEscape`.

### NgpDialogManager router integration

8. `ngdlg-53` **should close the dialog on route navigation** (browser; missing feature)
   No `closeOnNavigation`: a dialog from `BrnDialogService` stays open across a navigation.
9. `ngdlg-54` **should not close the dialog when closeOnNavigation is false** (browser; missing feature)
   As the trace before.
10. `ngdlg-55` **should only close dialogs with closeOnNavigation enabled** (browser; missing feature)
    As the trace before.

### NgpDialogManager container

ng-primitives hides the rest of the page with `aria-hidden`; ours sets `inert` on every other child of `<body>`.

11. `ngdlg-56` **should render the dialog in the body by default** (browser; gap)
    Missing: the content of a dialog from `BrnDialogService` is a child of `<body>`. Popover trace conformance-20 proves it for the portal; the service adds a host element of its own, which no test looks at.
12. `ngdlg-57` **should render the dialog in a container element** (browser; missing feature)
    No `container` option: the content always moves to the end of `<body>`.
13. `ngdlg-58` **should render the dialog in a container resolved from a selector** (browser; missing feature)
    No `container` option: the content always moves to the end of `<body>`.
14. `ngdlg-59` **should fall back to the body when the container selector does not match** (browser; missing feature)
    No `container` option: the content always moves to the end of `<body>`.
15. `ngdlg-60` **should render the dialog in the body when the container is null** (browser; missing feature)
    No `container` option: the content always moves to the end of `<body>`.
16. `ngdlg-61` **should render the dialog in the container from the global configuration** (browser; missing feature)
    No `container` option: the content always moves to the end of `<body>`.
17. `ngdlg-62` **should use the global container when the container option is undefined** (browser; missing feature)
    No `container` option: the content always moves to the end of `<body>`.
18. `ngdlg-63` **should render into the body when the container option is null, despite a global container** (browser; missing feature)
    No `container` option: the content always moves to the end of `<body>`.
19. `ngdlg-64` **should not hide the container from assistive technology** (browser; missing feature)
    No `container` option: the content always moves to the end of `<body>`.
20. `ngdlg-65` **should not hide live regions from assistive technology** (browser; gap)
    Missing: an `aria-live` region in `<body>` stays usable while a modal dialog is open. Reading: `makeOutsideInert` sets `inert` on every other child of `<body>`, live regions and toast containers included.
21. `ngdlg-66` **should not hide a toast shown while a dialog is open** (browser; gap)
    Missing: a toast container added while a dialog is open stays usable when a second dialog opens and closes. Ran a probe on a related case: moving focus to an element added after the dialog opened closes the modal dialog, reason `focus-out`.
22. `ngdlg-67` **should keep both dialogs accessible when they open into sibling containers** (browser; missing feature)
    No `container` option: the content always moves to the end of `<body>`.
23. `ngdlg-68` **should keep stacked dialogs in the body accessible** (browser; gap)
    Ours differs on purpose: the lower dialog becomes inert, which e2e "opens over the first dialog, takes focus and puts the first dialog out of reach" checks. Missing: the top dialog of a stack opened by `BrnDialogService` is not inert.
24. `ngdlg-69` **should restore existing aria-hidden values after several dialogs close** (browser; gap)
    Missing: an element that was `inert` before stays `inert` after two dialogs open and close. Ran a probe on the order: closing the lower dialog first makes the page usable under the upper one, and leaves `overflow: hidden` on `<html>` after both are gone.
25. `ngdlg-70` **should not hide a nested dialog while it is closing** (browser; gap)
    Missing: a dialog in its exit animation is not `inert` while the one below it becomes usable again.
26. `ngdlg-71` **should not hide a closing dialog when another closing dialog finishes first** (browser; gap)
    Missing: two dialogs closing at once with exit animations of different length.
27. `ngdlg-72` **should release a closing dialog once it has detached** (browser; gap)
    Missing: after an exit animation no element keeps `inert` and nothing of the dialog is left in `<body>`.
28. `ngdlg-73` **should hide content added to the body when another dialog opens** (browser; gap)
    Missing: an element added to `<body>` while dialog A is open becomes `inert` when dialog B opens.

## dialog-non-modal.test.ts

A non-modal dialog here is the popover's behaviour: it closes when focus leaves it, as Base UI's does. ng-primitives keeps a non-modal dialog open while focus is elsewhere, which several of these tests rely on.

1. `ngdlg-74` **stays open when its trigger is clicked again and it cannot be closed** (browser; missing feature)
   No `disableClose`.
2. `ngdlg-75` **returns focus to the trigger when it closes with focus in a popover opened from it** (browser; gap)
   Missing: a non-modal dialog closed by code while focus is in a popover inside it; focus lands on the dialog's trigger.
3. `ngdlg-76` **leaves focus in a dialog opened from it that stays open** (browser; gap)
   Missing: dialog B opened from non-modal dialog A; A closes by code; focus stays in B.
4. `ngdlg-77` **does not take focus when it closes before it renders** (browser; gap)
   Missing: `open()` then `ref.close()` at once. Ran a probe: the content is never created, `closed$` never emits or completes, and the host element stays in `<body>`.
5. `ngdlg-78` **leaves the page readable and scrollable** (browser; covered)
   brain: "does not block the page when modal is off". Checks no backdrop, no scroll lock and no `aria-modal`; ng-primitives sets `aria-modal="false"`. Neither test looks for `inert`.
6. `ngdlg-79` **moves focus into the dialog on open and back to the trigger on close** (browser; shared ng-6)
   The return to the trigger is popover trace conformance-20.
7. `ngdlg-80` **keeps the focus an element inside the dialog took on open** (browser; gap)
   Missing: a control that focuses itself when it is created keeps focus. Reading: ours moves focus to the first tabbable element after the render, whatever has focus by then.
8. `ngdlg-81` **lets focus leave the dialog** (browser; gap)
   Ours differs: focus moving to the page closes a non-modal dialog, popover trace root-41. Missing: a decision for dialogs, and a test.
9. `ngdlg-82` **closes on a second click on the trigger** (model; shared root-7)
10. `ngdlg-83` **leaves focus on the page when it closes after the user moved there** (browser; gap)
    Follows from the trace two above: ours has closed by then, and popover trace root-41 leaves focus where it went.
11. `ngdlg-84` **keeps the focus trap of a modal dialog it was opened from** (browser; gap)
    Missing: a non-modal dialog opened from a modal one; focus cannot reach the page behind both.
12. `ngdlg-85` **lets Escape close the modal dialog below it while focus is there** (tree; gap)
    Ours differs: Escape goes to the overlay opened last, wherever focus is. Missing: a decision and a test.
13. `ngdlg-86` **closes on Escape only while focus is inside it** (tree; gap)
    Ours differs, and Base UI agrees with ours: see closes a non-modal dialog with Escape from an inactive detached trigger.
14. `ngdlg-87` **still asks the Escape guard while focus is inside it** (browser; missing feature)
    No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.
15. `ngdlg-88` **closes on Escape when no Escape option is given** (model; shared detached-conformance-3)
16. `ngdlg-89` **hides the page and the drawer behind a modal dialog opened over it** (browser; gap)
    Missing: a modal dialog over a non-modal one makes the page and the non-modal dialog inert and locks scrolling; closing it restores both.
17. `ngdlg-90` **keeps a non-modal dialog opened over a modal dialog exposed** (browser; gap)
    Missing: a non-modal dialog opened over a modal one is not inert.
18. `ngdlg-91` **hides a non-modal dialog between two modal dialogs** (browser; gap)
    Missing: modal, non-modal, modal; the middle one is inert until the top one closes.
19. `ngdlg-92` **keeps a non-modal dialog over a modal dialog exposed while it animates out** (browser; gap)
    Missing: the same during an exit animation.
20. `ngdlg-93` **keeps a non-modal dialog between two modal dialogs hidden while it animates out** (browser; gap)
    Missing: the same during an exit animation.
21. `ngdlg-94` **opens non-modal from the global configuration** (browser; missing feature)
    No dialog configuration: `provideBrnPopoverConfig` holds placement settings only.
22. `ngdlg-95` **falls back to the global configuration when open() is given an undefined modal** (browser; missing feature)
    No dialog configuration.
23. `ngdlg-96` **opens a modal dialog from a trigger inside it** (browser; gap)
    Missing: a modal dialog opened from inside a non-modal one is modal: page inert, scroll locked.
24. `ngdlg-97` **opens non-modal from a configuration provided by a component** (browser; missing feature)
    No dialog configuration.
25. `ngdlg-98` **opens a dialog from inside it with the configuration it was opened from** (browser; missing feature)
    No dialog configuration.
26. `ngdlg-99` **releases the scroll block when the last modal dialog closes through a nested manager** (browser; gap)
    Missing: two modal dialogs, the lower one closes first; scrolling stays locked until the second closes, then unlocks. Ran a probe: ours unlocks when the first closes and stays locked for good after the second.
27. `ngdlg-100` **blocks scrolling through the root manager when a nested manager opens the first modal** (browser; gap)
    Missing: a dialog from `BrnDialogService` locks scrolling and unlocks on close. brain "makes the rest of the page inert, locks scrolling and covers the trigger with a backdrop" checks the declarative dialog.
28. `ngdlg-101` **stays modal by default** (browser; covered)
    helm: "opens a labelled modal dialog with a styled backdrop and its own close button". helm sets no `modal` input and gets `aria-modal="true"`. The brain host binds `modal` itself.

## dialog-child-overlays.test.ts

### NgpDialogManager overlays opened from a dialog

1. `ngdlg-102` **should keep a popover opened from a dialog accessible while a nested dialog is open** (browser; gap)
   Ours differs: a nested modal dialog makes everything else inert, the first dialog and its popover included. Missing: a decision and a test.
2. `ngdlg-103` **should keep a popover opened from a dialog accessible after a nested dialog closes** (browser; gap)
   Missing: a popover opened in dialog A is usable again after nested dialog B closes. The popover test "leaves a nested popover usable" claims no trace.
3. `ngdlg-104` **should keep a submenu opened from a dialog accessible when another dialog opens and closes** (browser; gap, waits for the menu rewrite)
   Missing: the same with a menu and its submenu.
4. `ngdlg-105` **should still hide a popover opened from the page when a dialog opens** (browser; gap)
   Missing: a popover open on the page is inert while a modal dialog is open, and usable after.

### NgpDialogOverlay backdrop click with an overlay open in the dialog

5. `ngdlg-106` **should close only the popover, then the dialog on the next click** (tree; gap)
   Ours differs. Reading: a press on the dialog's backdrop is outside both the dialog and a popover opened in it, so the tree closes both in one press. Missing: a decision and a test.
6. `ngdlg-107` **should close only the menu** (browser; gap, waits for the menu rewrite)
   As the trace before, with a menu.
7. `ngdlg-108` **should return focus from a mouse-opened menu to its trigger, inside the dialog** (browser; gap, waits for the menu rewrite)
   Missing: after that press, focus is on the menu trigger inside the dialog.
8. `ngdlg-109` **should return focus to the menu trigger from a control in a shadow root inside the menu** (browser; gap, waits for the menu rewrite)
   Missing: the same from a control in shadow content.
9. `ngdlg-110` **should return focus to the menu trigger from an overlay that closes along with the menu** (browser; gap, waits for the menu rewrite)
   Missing: the same with a second overlay open in the menu.
10. `ngdlg-111` **should return focus to the trigger of a context menu, which does not restore focus itself** (browser; gap, waits for the context menu rewrite)
    Missing: the same with a context menu.
11. `ngdlg-112` **should leave focus in a popover whose %s guard keeps it open** (browser; missing feature)
    Two variants. No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.
12. `ngdlg-113` **should return focus to the popover trigger when an async guard lets the popover close** (browser; missing feature)
    No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.
13. `ngdlg-114` **should close the dialog when the open overlay does not close on outside click** (browser; missing feature)
    No option that turns the outside press off for a popover.
14. `ngdlg-115` **should close the dialog when only a tooltip is open in it** (browser; gap)
    Missing: with a tooltip open on a control in the dialog, a backdrop press closes the dialog.

## dialog-from-overlay.test.ts

1. `ngdlg-116` **should keep focus in a dialog opened from a menu item as the menu closes** (browser; covered)
   e2e: "a menu item opens the dialog, and the dialog outlives the menu". A context menu on the old engine opens the dialog by `[open]`.
2. `ngdlg-117` **should keep the page scroll blocked after the menu closes** (browser; gap, waits for the menu rewrite)
   Missing: the menu's scroll lock and the dialog's overlap; scrolling stays locked until the dialog closes.
3. `ngdlg-118` **should focus the menu trigger when a dialog opened from a menu item closes** (browser; gap, waits for the menu rewrite)
   Missing: focus after the dialog closes. e2e "a menu item opens the dialog, and the dialog outlives the menu" does not check it.
4. `ngdlg-119` **should focus the menu trigger when a dialog opened with open() from a menu item closes** (browser; gap, waits for the menu rewrite)
   Missing: the same through `BrnDialogService`. Reading: the service records the focused element on `open()`, here a menu item that is gone by the time the dialog closes.
5. `ngdlg-120` **should focus the item that opened the dialog while its menu is still open** (browser; gap, waits for the menu rewrite)
   Missing: with the menu kept open, focus returns to the item.
6. `ngdlg-121` **should focus the root menu trigger when a dialog opened from a submenu item closes** (browser; gap, waits for the menu rewrite)
   Missing: the same from a submenu.
7. `ngdlg-122` **should focus the popover trigger when the popover closed before the dialog** (browser; gap)
   Missing: a dialog opened from a control in a popover; the popover closes first; when the dialog closes, focus is on the popover trigger.
8. `ngdlg-123` **should not focus a trigger outside the dialog the opener sat in** (browser; gap)
   Missing: the opener and its popover are removed while a nested dialog is open; closing it does not move focus out of the outer dialog.

## dialog-destroy.test.ts

1. `ngdlg-124` **should close the open dialogs** (browser; gap)
   Missing: destroying the application with dialogs from `BrnDialogService` open. Reading: the popover is torn down without `openChangeComplete`, so `closed$` never emits.
2. `ngdlg-125` **should emit afterAllClosed** (browser; missing feature)
   No `afterAllClosed`.

## dialog-trigger-aria.test.ts

1. `ngdlg-126` **should set aria-expanded="false" while the dialog is closed** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
2. `ngdlg-127` **should set aria-expanded="true" while the dialog is open** (browser; covered)
   brain: "opens as a modal dialog that is labelled and described by its parts".
3. `ngdlg-128` **should set aria-expanded="false" as soon as closing starts, before the exit animation ends** (browser; gap)
   Missing: a dialog with an exit animation; the trigger shows `aria-expanded="false"` while the content is still there with `data-ending-style`.

## dialog-trigger-container.test.ts

1. `ngdlg-129` **should render the dialog in the container from the input** (browser; missing feature)
   No `container` option: the content always moves to the end of `<body>`.
2. `ngdlg-130` **should render the dialog in the container from the global configuration** (browser; missing feature)
   No `container` option: the content always moves to the end of `<body>`.
3. `ngdlg-131` **should prefer the input over the global configuration** (browser; missing feature)
   No `container` option: the content always moves to the end of `<body>`.
4. `ngdlg-132` **should fall back to the global configuration when the input is undefined** (browser; missing feature)
   No `container` option: the content always moves to the end of `<body>`.
5. `ngdlg-133` **should fall back to a component-level configuration when the input is undefined** (browser; missing feature)
   No `container` option: the content always moves to the end of `<body>`.
6. `ngdlg-134` **should render into the body when the input is null, despite a global container** (browser; missing feature)
   No `container` option: the content always moves to the end of `<body>`.

## dialog-trigger-injector.test.ts

1. `ngdlg-135` **resolves DI-dependent content from the trigger component injector, not the root injector** (browser; shared ng-15)
   For `BrnDialogService` the content gets the root injector unless `injector` is passed; no test covers that option.

## dialog-trigger-lifetime.test.ts

1. `ngdlg-136` **should keep the dialog open when its trigger is removed by default** (browser; shared ng-11)
2. `ngdlg-137` **should close the dialog when its trigger is removed** (browser; missing feature)
   No option that closes a dialog when its trigger is removed.
3. `ngdlg-138` **should not emit closed on a trigger that is being removed** (browser; missing feature)
   No option that closes a dialog when its trigger is removed.
4. `ngdlg-139` **should stop following the trigger once the dialog has closed** (browser; missing feature)
   No option that closes a dialog when its trigger is removed.
5. `ngdlg-140` **should keep a dialog opened from a menu item open after the menu closes** (browser; covered)
   e2e: "a menu item opens the dialog, and the dialog outlives the menu".
6. `ngdlg-141` **should close a dialog opened from a menu item when the menu trigger is removed** (browser; missing feature)
   No option that closes a dialog when its trigger is removed.
7. `ngdlg-142` **should follow the menu trigger when the item is a component host** (browser; missing feature)
   No option that closes a dialog when its trigger is removed.
8. `ngdlg-143` **should follow the root menu trigger from a submenu item** (browser; missing feature)
   No option that closes a dialog when its trigger is removed.
9. `ngdlg-144` **should follow the popover trigger from inside a popover** (browser; missing feature)
   No option that closes a dialog when its trigger is removed.
10. `ngdlg-145` **should not follow a trigger past the dialog it sits in** (browser; missing feature)
    No option that closes a dialog when its trigger is removed.

## dialog-overlay-focus.test.ts

A press on the backdrop takes focus out of the dialog. ng-primitives puts it back whenever the dialog stays open.

1. `ngdlg-146` **should return focus to the dialog when the backdrop cannot close it** (browser; gap)
   Missing: a backdrop press whose close is cancelled leaves focus on the field that had it. Ran a probe: focus ends on `<body>`.
2. `ngdlg-147` **should close the dialog on a backdrop press by default** (browser; covered)
   brain: "closes on a press on the backdrop". e2e: "closes on Escape, on the backdrop, and from its close buttons, and gives focus back".
3. `ngdlg-148` **should return focus to the dialog when the press is cancelled** (browser; gap)
   Missing: `pointerdown` on the backdrop, then `pointercancel`; focus is back in the dialog.
4. `ngdlg-149` **should return focus to the field when a second press lands while an async guard is pending** (browser; missing feature)
   No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.
5. `ngdlg-150` **should return focus to a field inside a shadow root** (browser; gap)
   As the first trace of this file, with the field in shadow content.
6. `ngdlg-151` **should return focus to the dialog when the dialog has close disabled** (browser; missing feature)
   No `disableClose`.
7. `ngdlg-152` **should blur before a sync guard runs and return focus when it keeps the dialog open** (browser; missing feature)
   No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.
8. `ngdlg-153` **should blur before an async guard runs and return focus when it keeps the dialog open** (browser; missing feature)
   No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.
9. `ngdlg-154` **should blur before a guard that closes the dialog runs** (browser; missing feature)
   No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.
10. `ngdlg-155` **should return focus to the dialog when the guard throws** (browser; missing feature)
    No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.
11. `ngdlg-156` **should return focus to the dialog when the guard rejects** (browser; missing feature)
    No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.
12. `ngdlg-157` **should leave focus where the guard moved it** (browser; missing feature)
    No close guards. `cancel()` on `openChangeDetails` is synchronous, and `BrnDialogService` has no way to refuse a close.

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
26. `dlg-203` **throws a descriptive error when a portaled part is rendered without <Dialog.Portal>** (DialogPortal.test.tsx: the test renders a Viewport outside a Portal; we have no Viewport, and our content is only ever created by `*brnDialogPortal`)
27. `dlg-204` **should not throw "Maximum update depth exceeded" when Suspense boundary is outside Portal** (react-only: DialogPortal.test.tsx, Suspense)
28. `dlg-205` **describeConformance in DialogViewport.test.tsx** (react-only: ref type and render prop)
29. `dlg-206` **type checks in DialogRoot.spec.tsx** (react-only: TypeScript checks of the payload type on `Dialog.Root` children and triggers, and of `handle.open` with undefined; the file has no test)
30. `dlg-207` **keeps the same node from the first commit through open and close** (react-only: popupConformanceTests, React replacing a DOM node between renders)
31. `dlg-208` **keeps the same node when the `id` prop changes** (react-only: popupConformanceTests, React replacing a DOM node between renders)
32. `dlg-209` **onOpenChangeComplete is called on open in the commit that mounts the popup** (react-only: popupConformanceTests, React commits)
33. `dlg-210` **resolves a trigger still registered to the previous root during a transient overlap** (react-only: detachedTriggersConformanceTests, React mount order)

Base UI alert dialog:

34. `adlg-14` **type checks in AlertDialogRoot.spec.tsx** (react-only: TypeScript checks of payload types, and that a dialog handle is refused by an alert dialog; the file has no test)

ng-primitives, its own API:

35. `ngdlg-158` **should register a dialog opened from within another dialog as its child** (dialog-primitive.test.ts: reads parent ids in ng-primitives' overlay registry; ours orders overlays by when they opened)
36. `ngdlg-159` **should register a dialog opened from a popover as its child, opted out of cascade close** (dialog-primitive.test.ts: as the trace before)
37. `ngdlg-160` **should resolve the parent overlay from the trigger element, not the focused element** (dialog-primitive.test.ts: as the trace before)
38. `ngdlg-161` **should parent a popover opened inside a dialog to the dialog, not the menu it came from** (dialog-primitive.test.ts: as the trace before)
39. `ngdlg-162` **should share aria-hidden bookkeeping with a nested dialog manager** (dialog-service.test.ts: a second `NgpDialogManager` provided by a component; `BrnDialogService` is one root service)
40. `ngdlg-163` **opens another modal dialog on a second click on its trigger** (dialog-non-modal.test.ts: ng-primitives' trigger opens a new dialog on each press; ours toggles its one dialog, and the page behind a modal dialog is inert)
41. `ngdlg-164` **should close only the custom overlay, leaving the dialog open** (dialog-child-overlays.test.ts: an overlay built with ng-primitives' own `createOverlay`)
42. `ngdlg-165` **should return focus to the trigger when an async guard lets a child that does not restore focus close** (dialog-child-overlays.test.ts: as the trace before)
43. `ngdlg-166` **should keep the dialog open for presses during a delayed close, and close it on the next press** (dialog-child-overlays.test.ts: as the trace before)

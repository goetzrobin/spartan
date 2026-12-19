# Hover card traces

Sources, each test listed once:

- Base UI `packages/react/src/preview-card`, commit 37df60d (v1.10.0), with the shared suites its tests call (`packages/react/test`). Ids `pc-<n>`.
- ng-primitives `packages/ng-primitives/preview-card`, commit 9c4c57d. Ids `ngpc-<n>`.
- 1.x tests of the hover card, commit 2e76e127. Ids `old-hc-<n>`.

The hover card is a thin layer over the popover engine (`libs/brain/popover-next`), so many traces are already proven there. Each note holds the layer and one status:

- **covered**: a hover card test proves it. The spec and test title follow; the test carries the id as a tag.
- **shared**: the hover card runs the same engine code, and the popover trace named after the word already has a test (`libs/brain/popover-next/parity/popover-traces.md`).
- **gap**: we have the behaviour, or should, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.

Layers: **model** (events into `next()`), **tree** (the overlay tree), **browser** (real DOM). A hover card test file is always a browser test.

Spec files: `brain` is `libs/brain/hover-card-next/src/lib/brn-hover-card.spec.ts`, `helm` is `libs/helm/hover-card-next/src/lib/hlm-hover-card.spec.ts`, `e2e` is `apps/ui-e2e/src/hover-card-next/hover-card-next.spec.ts`. Other brain specs sit next to `brain` and are named by their last word: `nested` is `brn-hover-card-nested.spec.ts`, `triggers` is `brn-hover-card-triggers.spec.ts`, `open` is `brn-hover-card-open.spec.ts`, `focus` is `brn-hover-card-focus.spec.ts`, `pointer` is `brn-hover-card-pointer.spec.ts`, `parts` is `brn-hover-card-parts.spec.ts`, `features` is `brn-hover-card-features.spec.ts`, `backdrop` is `brn-hover-card-backdrop.spec.ts`, `viewport` is `brn-hover-card-viewport.spec.ts`, `portal` is `brn-hover-card-portal.spec.ts`, `direction` is `brn-hover-card-direction.spec.ts`, `inline` is `brn-hover-card-inline.spec.ts`.

A family (`describe.for`, `it.each`) is one line. Base UI runs the `uncontrolled open` to `prop: actionsRef` blocks three times: contained, detached and multiple detached triggers.

"Reading" below means I read our code or ran the pure model functions by hand; no browser test was run for it.

# Base UI preview card tests

## PreviewCardRoot.test.tsx

1. `pc-1` **keeps the payload while a controlled reopen moves to another trigger** (browser; covered)
   open: "never shows an empty payload when it reopens on another trigger".

### data-instant

2. `pc-2` **is focus when the card opens from trigger focus** (browser; covered)
   features: "is "focus" when focus on the trigger opens the card, and the reason is trigger-focus, also for the close on blur". `brnHoverCardPopup` renders `data-instant`; a focus open and the close that follows a blur report `trigger-focus`.
3. `pc-3` **is dismiss when Escape closes the card** (browser; covered)
   features: "is "dismiss" after Escape closed the card".

### uncontrolled open

4. `pc-4` **should open when the trigger is hovered** (browser; covered)
   brain: "opens after the delay when the pointer rests on the trigger, and not before". e2e: "opens when the pointer rests on the link, stays open over the card, and closes after leaving".
5. `pc-5` **should close when the trigger is unhovered** (browser; covered)
   brain: "closes after the close delay once the pointer leaves the trigger". e2e: same test as 4.
6. `pc-6` **should open when the trigger is focused** (browser; covered)
   brain: "opens on keyboard focus and closes when focus leaves". e2e: "opens on keyboard focus without taking focus, and closes on Escape".
7. `pc-7` **should close when the trigger is blurred** (browser; covered)
   brain: "opens on keyboard focus and closes when focus leaves".

### prop: onOpenChange

8. `pc-8` **should call onOpenChange when the open state changes** (browser; covered)
   open: "asks the parent on hover and on leave, and changes nothing itself".
9. `pc-9` **does not close after hovering out of a popup opened externally** (browser; covered)
   open: "stays open, and asks nothing, when the pointer enters and leaves a card the parent opened".
10. `pc-10` **closes after hovering out of a popup opened by its trigger** (browser; covered)
    brain: "stays open while the pointer is on the card". Ours is uncontrolled; Base UI's is controlled.
11. `pc-11` **does not call onOpenChange again when the trigger is re-hovered while open** (browser; covered)
    triggers: "asks to open once when the pointer leaves and returns before the close delay ends".

### prop: defaultOpen

12. `pc-12` **closes when the trigger is unhovered after opening by default** (browser; covered)
    open: "closes when the pointer leaves the trigger". Was a bug: an open that no hover started ignored every leave. A leave from the trigger now closes it; a leave from the card does not.
13. `pc-13` **does not close after hovering out of a popup opened without trigger hover** (browser; covered)
    open: "stays open when the pointer enters and leaves the card", and "stays open when the pointer leaves the trigger for the card and then leaves the card".

### prop: delay / closeDelay

14. `pc-14` **should open after delay with rest type by default** (browser; covered)
    brain: "opens after the delay when the pointer rests on the trigger, and not before". e2e: "opens at once with no delay and waits when the delay is long". The restart on pointer movement is popover trace root-18.
15. `pc-15` **should close after delay** (model; shared root-19)
    The hover card trigger passes its `closeDelay` to the engine's `hover-leave`. No hover card test checks that it is still open before the delay ends.

### dismissal

16. `pc-16` **reopens on hover after Escape closes it** (browser; covered)
    triggers: "opens after the delay when the pointer comes back during the exit animation of an Escape close". Was a bug: an enter during that exit was ignored. The closing state now holds the pending hover (popover model test "a hover during another kind of close waits for the delay, then reopens").

### prop: actionsRef

17. `pc-17` **unmounts the preview card when the `unmount` method is called** (browser; covered)
    brain (`brn-hover-card-unmount.spec.ts`): "unmounts a card held mounted when code calls unmount()".
18. `pc-18` **closes the preview card when the `close` method is called** (model; shared root-56)
    `brnHoverCard`'s `api.close()` is the popover's. Browser half: popover trace conformance-13.

### nested preview card interactions

19. `pc-19` **keeps the parent preview card open when clicking nested trigger** (browser; covered)
    nested: "keeps the outer card open after a click on the inner trigger".
20. `pc-20` **keeps the parent preview card open when press starts in nested popup and ends outside** (tree; shared root-70)
21. `pc-21` **keeps the parent preview card open when hovering nested trigger** (browser; covered)
    nested: "keeps the outer card open while the pointer is on the inner trigger".
22. `pc-22` **keeps the parent open and re-opens the child when re-entering after partial close** (browser; covered)
    nested: "keeps the outer card when the pointer comes back to it before its close delay ends, and the inner one opens again". Was a bug: the outer card took a move into the inner card for a leave. Hover now asks the overlay tree (`BrnOverlayTree.within`).
23. `pc-23` **parent popup closes as soon as the child popup closes** (browser; covered)
    nested: "keeps both open while the pointer is in the inner card, and closes both when it leaves for the page". Each card runs its own close delay; with equal delays they close together.

### close requests

24. `pc-24` **reports the active trigger for an Escape close** (browser; covered)
    open: "marks its only trigger and names it in an Escape close". Was a bug: ours reported `null`. An open without a trigger id now belongs to the only trigger when there is exactly one.

### popup tree membership

25. `pc-25` **closes a nested preview card and its parent when the pointer leaves both** (browser; covered)
    nested: same test as pc-23.
26. `pc-26` **closes on leave after a nested preview card closes once its portal unmounted while open** (browser; covered)
    nested: "closes the outer card on leave after the inner card lost its content while open".
27. `pc-27` **closes on leave while a kept-mounted preview card nested in it is closed** (browser; covered)
    nested: "closes the outer card on leave while a kept-mounted inner card is closed".

## PreviewCardRoot.detached-triggers.test.tsx

### does not re-render inactive triggers

Base UI counts React renders of a third trigger. The Angular counterpart is that the third trigger's attributes never change. No hover card test has a third trigger.

1. `pc-28` **when opened and closed imperatively** (browser; covered)
   triggers: "leaves a third trigger untouched while the handle opens, moves and closes the card". A MutationObserver on the third trigger sees no change.
2. `pc-29` **when the popup moves to another trigger** (browser; covered)
   triggers: same test as pc-28. Was a bug: `handle.open(id)` on an open card did nothing; it now moves the card (popover model test "open(id) moves an open popup to that trigger").
3. `pc-30` **when focus opens and closes the popup** (browser; covered)
   triggers: "leaves a third trigger untouched while focus opens and closes the card".
4. `pc-31` **when hover opens and closes the popup** (browser; covered)
   triggers: "leaves a third trigger untouched while hover opens, moves and closes the card".

### multiple triggers within Root

5. `pc-32` **should open the preview card immediately when hovering another trigger** (browser; covered)
   triggers: "moves to another trigger at once on hover, whatever its delay". Was a bug: ours waited for the second delay. Also "moves to a trigger the pointer reaches across the page before the close delay ends".
6. `pc-33` **should open again after escape when focusing another trigger** (browser; covered)
   triggers: "opens again from another trigger on focus after Escape".
7. `pc-34` **should switch immediately when focusing another trigger while open** (browser; covered)
   triggers: "moves to another trigger at once on keyboard focus, whatever its delay". Was a bug: the blur closed the card and the second delay outlived the close delay.
8. `pc-35` **should close when the active trigger unmounts** (browser; covered)
   open: "closes, and marks no other trigger". Was a bug: after `defaultOpen` ours stayed open. The close has reason `none`.
9. `pc-36` **should remain open when the active trigger unmount close is canceled** (browser; covered)
   open: "stays open with what it showed when that close is cancelled". Reason `none`, as in Base UI; the handle keeps the payload of the removed trigger.

### multiple detached triggers

10. `pc-37` **should reposition to a different trigger when reopened with keepMounted=true** (browser; covered)
    parts: "lines a kept-mounted card up with the trigger it reopens from".
11. `pc-38` **should close when the active detached trigger unmounts** (browser; covered)
    open: "closes when the removed trigger sits outside the hover card, and the close names no trigger".
12. `pc-39` **opens immediately when entering trigger B during trigger A close transition** (browser; covered)
    triggers: "opens for trigger B at once when the pointer reaches it while the card closes from A". Was a bug: the enter on B was ignored while closing.
13. `pc-40` **still respects trigger B open delay after trigger A close transition finishes** (browser; covered)
    triggers: "waits for trigger B its own delay once the close from A has finished".
14. `pc-41` **reopens immediately when re-hovering trigger A during its close transition** (model + browser; shared root-20)
15. `pc-42` **respects open delay on later same-trigger hovers after close lifecycle finishes** (browser; covered)
    triggers: "waits for the delay again on the next hover after a reopen during the close and a full close".

## PreviewCardTrigger.test.tsx

1. `pc-43` **throws without PreviewCard.Root or a handle** (browser; covered)
   parts: "a trigger with no hover card around it and no handle throws".
2. `pc-44` **stays closed when focus returns to the trigger after leaving the window, once the card has unmounted** (browser; covered)
   focus: "stays closed after Escape when focus comes back to the trigger with the window". Was a bug: every focus event on a `:focus-visible` trigger opened the card. The trigger now skips the focus that follows a blur during which it stayed the active element.

## PreviewCardPopup.test.tsx

1. `pc-45` **throws a descriptive error when rendered outside <PreviewCard.Root>** (browser; covered)
   parts: "content with no hover card around it throws".
2. `pc-132` **throws a descriptive error when rendered outside <PreviewCard.Positioner>** (browser; covered)
   parts: "content outside its own portal throws". The portal creates the positioner, so content outside the portal is content outside the positioner.
3. `pc-133` **throws a descriptive error when rendered outside <PreviewCard.Portal>** (browser; covered)
   parts: "content outside its own portal throws".
4. `pc-46` **should render the children** (browser; covered)
   brain: "shows the payload of the trigger the pointer is on".

## PreviewCardBackdrop.test.tsx

1. `pc-47` **sets `pointer-events: none` style** (browser; covered)
   backdrop: "lets the pointer through, and shows only while the card is in the page". `brnHoverCardBackdrop` sits inside `brnHoverCard`, not in the portal template, which holds only the content.

## PreviewCardViewport.test.tsx

1. `pc-48` **throws a descriptive error when rendered outside <PreviewCard.Positioner>** (browser; covered)
   viewport: "throws when it is not inside brnHoverCardPopup". The portal creates the positioner around the content; the content is the popup.

## PreviewCardPositioner.test.tsx

### multiline inline trigger

Base UI anchors the card to the line of a wrapped inline link that the pointer is on (its `inline` middleware). Here the popover engine does the same: `BrnPopoverInline` keeps the aimed line as a tagged-union model (`off`, `unaimed`, `aimed`) and hands the positioning a virtual anchor built from the trigger's `getClientRects()`. The hovered line wins; with no aim (controlled open, focus) the rect on the popup's side is used; two disjoint lines with the point on neither use the bounding box. An aim taken during the close transition survives the end of that close; any other close, or focus, clears it.

1. `pc-49` **positions the popup relative to the hovered line of a multiline trigger** (browser; covered)
   inline: "positions the popup relative to the hovered line of a multiline trigger".
2. `pc-50` **uses the latest hovered line** (browser; covered)
   inline: "uses the latest hovered line".
3. `pc-51` **keeps the popup aligned after page scroll** (browser; covered)
   inline: "keeps the popup aligned after page scroll".
4. `pc-52` **stays anchored to the opened line while already open** (browser; covered)
   inline: "stays anchored to the opened line while already open".
5. `pc-53` **re-anchors to a newly entered line while reopening during close transition** (browser; covered)
   inline: "re-anchors to a newly entered line while reopening during close transition".
6. `pc-54` **positions the popup relative to the side-aligned rect when open is controlled** (browser; covered)
   inline: "positions the popup relative to the side-aligned rect when open is controlled".
7. `pc-55` **clears hovered-line coords after close before controlled reopen of the same trigger** (browser; covered)
   inline: "clears hovered-line coords after close before controlled reopen of the same trigger".
8. `pc-56` **ignores stale hovered coords when a controlled trigger switch reuses the popup** (browser; covered)
   inline: "ignores stale hovered coords when a controlled trigger switch reuses the popup".
9. `pc-57` **uses the hovered line with a custom anchor in a clipped keepMounted portal** (browser; covered)
   inline: "uses the hovered line with a custom anchor in a clipped keepMounted portal". The card is kept mounted in a portal container, anchored to the trigger through `anchor`, and flips to the top from the hovered second line. Base UI clips with a `collisionBoundary` rect of 300 by 120; the hover card has no collision boundary input, so the test places the mocked line rects at the bottom of the viewport, which clips the same way.
10. `pc-58` **positions the popup relative to the side-aligned rect when opened via focus** (browser; covered)
    inline: "positions the popup relative to the side-aligned rect when opened via focus".
11. `pc-59` **clears hovered-line coords when opened via focus** (browser; covered)
    inline: "clears hovered-line coords when opened via focus".

## Shared suite: popupConformanceTests

Called from PreviewCardRoot.test.tsx with hover triggers and no popup role, so the suite's ARIA block does not run.

1. `pc-60` **dismisses after a composition is dropped without compositionend** (tree; shared conformance-1)
   Moved upstream in v1.10.0 to popupDismissConformanceTests, `IME composition` (#6488, 03fb4c0).
2. `pc-61` **preserves the popup for an IME Escape identified by isComposing or keyCode 229** (tree; shared conformance-2-3)
   Moved upstream in v1.10.0 to popupDismissConformanceTests, `IME composition` (#6488, 03fb4c0).
3. `pc-62` **opens the popup with the `open` prop** (model; shared conformance-4)
4. `pc-63` **reports every close request while `open={true}` keeps the popup open** (model; shared conformance-5)
5. `pc-64` **opens initially and remains uncontrolled** (model; shared conformance-6)
6. `pc-65` **is ignored when `open={false}` is passed** (browser; covered)
   brn-hover-card-open.spec.ts: "ignores defaultOpen when [open]=%s is set". As in Base UI, the controlled `open` wins and `defaultOpen` is ignored (it used to throw).
7. `pc-66` **is ignored when `open={true}` is passed, so Escape cannot close** (browser; covered)
   brn-hover-card-open.spec.ts: the same test with `[open]="true"`; Escape only asks the parent to close.
8. `pc-67` **is called with the new open state and the change details** (browser; covered)
   brain: "closes on Escape and keeps focus where it was", which checks the reasons `trigger-hover` then `escape-key`. The trigger in the details is not checked there; popover trace conformance-9 checks it in the engine.
9. `pc-68` **keeps the popup closed when the open change is canceled** (browser; covered)
   open: "stays closed when the open request is cancelled".
10. `pc-69` **is not called when the `close` action is called while closed** (model; shared conformance-11)
11. `pc-70` **is not called when the `close` action is called after the `open` prop opened and closed the popup** (model; shared conformance-12)
12. `pc-71` **is called when the `close` action is called while open** (model; shared conformance-13)
13. `pc-72` **cancels a pending hover open when the `close` action is called** (model; shared root-82)
14. `pc-73` **cancels a pending hover open when the `close` action is called while the popup is still mounted** (browser; covered)
    brain (`brn-hover-card-unmount.spec.ts`): "cancels a pending hover open when code closes it while it is still mounted".
15. `pc-74` **reopens a popup that is still mounted once the hover delay ends without a `close` action** (browser; covered)
    brain (`brn-hover-card-unmount.spec.ts`): "opens again in place once the hover delay ends while it is still mounted".
16. `pc-75` **is not called when the pointer leaves the trigger before the hover delay ends** (browser; covered)
    brain: "does not open when the pointer leaves before the delay is over".
17. `pc-76` **opens once the hover delay ends without a `close` action** (browser; covered)
    brain: "opens after the delay when the pointer rests on the trigger, and not before".
18. `pc-77` **closes normally after a canceled close that asked to keep the popup mounted** (browser; covered)
    brain (`brn-hover-card-unmount.spec.ts`): "closes and completes normally after a cancelled close that asked to stay mounted".
19. `pc-78` **keeps a controlled popup from finishing its close when it prevents unmounting after an await** (browser; covered)
    brain (`brn-hover-card-unmount.spec.ts`): "keeps a controlled card from finishing its close with $name", all three variants.
20. `pc-79` **onOpenChangeComplete is not called on mount when closed** (model; shared conformance-24)
21. `pc-80` **onOpenChangeComplete is called on open when there is no enter animation** (model; shared conformance-25)
22. `pc-81` **onOpenChangeComplete is called on close when there is no exit animation** (model; shared conformance-26)
23. `pc-82` **onOpenChangeComplete is not called on close when onOpenChange prevents unmounting after an await** (browser; covered)
    brain (`brn-hover-card-unmount.spec.ts`): "reports no close completion when the hold came after an await".
24. `pc-83` **onOpenChangeComplete is called on open once the enter animation finishes** (browser; shared conformance-28)
25. `pc-84` **onOpenChangeComplete is called on close once the exit animation finishes** (browser; shared conformance-29)
26. `pc-85` **removes the popup when there is no exit animation defined** (browser; covered)
    brain: "closes on Escape and keeps focus where it was".
27. `pc-86` **hides the kept-mounted popup once the exit animation finishes** (browser; shared conformance-31)

## Shared suite: popupDismissConformanceTests

Added in v1.10.0 (#6488, 03fb4c0). Called from PreviewCardRoot.test.tsx with the popupConformanceTests component and outside presses that dismiss on the press for mouse and touch (`sloppy`). Its IME tests "dismisses after a composition is dropped without compositionend" and "preserves the popup for an IME Escape identified by $name" moved here from popupConformanceTests and keep their ids, pc-60 and pc-61, above.

1. `pc-141` **prevents the default action of the Escape key that closes it** (browser; gap)
   Missing test: the Escape keydown that closes the card has `defaultPrevented`, and the close reason is `escape-key`.
2. `pc-142` **passes the Escape keydown to onOpenChange** (browser; gap)
   Missing test: the close details of an Escape close carry the keydown event itself.
3. `pc-143` **keeps the default action of an Escape key whose close is canceled** (browser; gap)
   Missing test: when the close is cancelled, the Escape keydown is not `defaultPrevented` and the card stays open.
4. `pc-144` **closes only the later of two instances opened in $order on Escape, and the earlier on the next** (browser; gap)
   Missing test: two hover cards open, one after the other, in declaration order and in reverse; the first Escape closes only the later one, the next closes the earlier one.
5. `pc-145` **dismisses on an Escape after the composition ends** (browser; gap)
   Missing test: an Escape with `isComposing` during a composition is ignored; once the composition has ended (and its 5ms grace has passed) the next Escape closes.
6. `pc-146` **$name** (browser; gap)
   The family "preserves a reopened popup when the composition ends right before the Escape" and "dismisses a reopened popup when the composition ended while it was closed". Missing test: a composition starts while the card is open; it closes and opens again; an Escape right after `compositionend` is ignored when the composition ended after the reopen, and closes when it ended while the card was closed.
7. `pc-147` **closes on an outside click** (browser; gap)
   Missing test: a click on an element outside the open card closes it with the reason `outside-press`.
8. `pc-148` **stays open on a click inside the popup** (browser; gap)
   Missing test: a full press and click inside the card reports nothing and keeps it open.
9. `pc-149` **closes on an outside press that a listener on its target stops** (browser; gap)
   Missing test: an outside element whose `pointerdown`, `mousedown` and `click` listeners call `stopPropagation()` still closes the card when pressed.
10. `pc-150` **$name on a press on $on of a scrolling outside element** (browser; gap)
    Missing test: a press on the scrollbar of a scrolling outside element (vertical, left vertical in right-to-left, horizontal) keeps the card open; a press on the content beside it closes it.
11. `pc-151` **closes on a press on $name when rendered in a shadow root** (browser; gap)
    Missing test: with the card portalled into a shadow root, a press on another element of that shadow root, and one on the page outside it, closes it and the details name the trigger.
12. `pc-152` **registers its document touch listeners as passive** (browser; gap)
    Missing test: the document listeners for `touchstart`, `touchmove` and `touchend` that an open card adds are all passive.
13. `pc-153` **does not cancel the default action of an outside touchmove** (browser; gap)
    Missing test: a cancelable `touchmove` outside the open card is not `defaultPrevented`.
14. `pc-154` **$name on a press inside the $pressed of two instances opened in $order** (browser; gap)
    Missing test: with two hover cards open, a press inside the later one keeps both open; a press inside the earlier one closes only the later one; in both opening orders.
15. `pc-155` **$name on a $phase inside the $pressed of two instances opened in $order** (browser; gap)
    Base UI's `touch ownership in a shared portal container` block. Missing test: two hover cards portalled into one shared container; a touch that moves 12px, or ends after 6px, inside the later one keeps both open, and inside the earlier one closes only the later one; in both opening orders.
16. `pc-156` **closes on the outside $pointerType press, before its click** (browser; gap)
    Missing test: a mouse or pen `pointerdown` plus `mousedown` outside closes the card before any click.
17. `pc-157` **closes as soon as an outside touch moves more than 10px** (browser; gap)
    Missing test: an outside touch that moves 6px keeps the card open; at 12px it closes.
18. `pc-158` **$name when an outside touch that moved $distance px ends** (browser; gap)
    Missing test: an outside touch that ends after moving 6px closes the card; one that moved 4px keeps it open.
19. `pc-159` **ignores a touch that began before the popup reopened and moves $distance px** (browser; gap)
    Missing test: a touch that started before the card closed and opened again does not close it when it moves 6px or 12px and ends; a fresh touch that moves 12px does.
20. `pc-160` **closes on the mouse event that follows an outside tap, not on its pointerdown** (browser; gap)
    Missing test: a touch `pointerdown` and `touchstart` outside keep the card open; the compatibility `mousedown` after `touchend` closes it.
21. `pc-161` **$name on a mouse event $heldFor ms into an outside touch that has not ended** (browser; gap)
    Missing test: a `mousedown` 999ms into an outside touch that has not ended closes the card; one at 1000ms does not.
22. `pc-162` **stays open when a touch that starts inside the popup moves away** (browser; gap)
    Missing test: a touch that starts inside the card and moves 12px reports nothing.

## Shared suite: portalConformanceTests

Added in v1.10.0 (#6488, 03fb4c0). Called from PreviewCardPortal.test.tsx with an open card and without `exhaustive`, so only the `prop: container` and `event propagation` blocks run. Ours is the `container` of `*brnHoverCardPortal` (an element, a shadow root, a selector or `null`); the existing container test (`portal`, ngpc-23) passes a selector. Some of these tests are about React refs and the React tree; they are listed as Base UI has them, and moving any out of the total needs the owner's written OK.

1. `pc-163` **renders the popup inside an element** (browser; gap)
   Missing test: an open card given an element as its container renders inside it. ngpc-23 passes a selector.
2. `pc-164` **renders the popup inside the element of a ref** (browser; missing feature)
   The container takes an element, a shadow root or a selector, not a ref object (`ElementRef`) that is filled later.
3. `pc-165` **renders the popup inside a container that is set after the first render** (browser; gap)
   Missing test: an open card whose container input goes from `null` to an element created after the first render moves into it.
4. `pc-166` **moves the popup when the container changes** (browser; gap)
   Missing test: an open card moves into a container given while it is open, and back to the default container when the container is cleared, without closing.
5. `pc-167` **mounts only inside the ref of $name attached in the same commit (strict: $strict)** (browser; missing feature)
   No ref container (see pc-164). The Angular counterpart would be a container element declared in the same template, around or after the card, that the portal never mounts outside of, even for a moment.
6. `pc-168` **dispatches a nested popup click once per ancestor (stopPropagation: $stopPropagation)** (browser; missing feature)
   React events from a portalled popup bubble through the React tree to the portal and its ancestors. Ours are DOM events, which bubble from where the popup is mounted, not through the template that declared it.
7. `pc-169` **dispatches a bubbling event from the popup to React ancestors once** (browser; missing feature)
   React tree bubbling, as pc-168.
8. `pc-170` **dispatches a bubbling event from the popup to the portal element once** (browser; gap)
   Missing test: a click on the card reaches a listener on the positioner element the portal creates exactly once.

## Shared suite: detachedTriggersConformanceTests

Called from PreviewCardRoot.detached-triggers.test.tsx with hover and focus as the ways to open, no `aria-expanded`, and a throw for an unknown trigger id. The first block runs twice: triggers inside the root and triggers outside it.

1. `pc-87` **opens with any trigger on hover and marks only that trigger as active** (browser; covered)
   brain: "shows the payload of the trigger the pointer is on". Two triggers outside the hover card; Base UI uses three, inside and outside.
2. `pc-88` **opens with any trigger on focus and marks only that trigger as active** (browser; covered)
   triggers: "opens from any trigger on keyboard focus and marks only that one".
3. `pc-89` **sets the payload of the active trigger and renders content based on it** (browser; covered)
   brain: "shows the payload of the trigger the pointer is on".
4. `pc-90` **reports the trigger the popup was opened from for an Escape close** (model; shared detached-conformance-3)
5. `pc-91` **reports no trigger for a close once the trigger the popup was opened from has unmounted** (browser; covered)
   open: same test as pc-38. The hover card closes when its trigger goes; that close names no trigger, as in Base UI.
6. `pc-92` **reuses the popup DOM nodes when switching triggers** (browser; covered)
   triggers: "keeps the same card element when it moves to another trigger".
7. `pc-93` **marks the trigger matching a controlled `triggerId` as active** (browser; covered)
   open: "marks the trigger named by [triggerId]".
8. `pc-94` **opens initially with the payload of a non-first `defaultTriggerId`** (model + browser; shared detached-conformance-7)
9. `pc-95` **allows controlling the open state and active trigger programmatically** (model + browser; shared detached-conformance-8)
10. `pc-96` **keeps the trigger a controlled `triggerId` moved the popup to while it closes** (model; shared detached-conformance-9)
11. `pc-97` **does not leave an inline scale style on the popup after switching triggers** (browser; covered)
    viewport: "leaves no inline scale on the card after a trigger switch".

### detached triggers only

12. `pc-98` **opens by trigger id with its payload and closes** (model + browser; shared detached-conformance-11)
    `createBrnHoverCardHandle` is the popover's handle.
13. `pc-99` **throws when opened with an unregistered trigger id** (browser; covered)
    portal: "throws when the handle opens a trigger id that no trigger uses, and opens a known one". Was shared with the popover's detached-conformance-12, whose model half is still open there; the hover card's test is a browser test of the same handle.
14. `pc-100` **ignores imperative calls while no root is attached and follows the root across remounts** (browser; covered)
    portal: "does nothing and warns while no hover card uses the handle, and follows the card that does". Was shared with the popover's detached-conformance-14, whose model half is still open there; the hover card has no model of its own for the handle, so its part is the browser test.
15. `pc-101` **drops a hover open pending when the root mounts and opens on the next hover** (browser; covered)
    parts: "forgets a hover made before a hover card used the handle, and opens on the next one".
16. `pc-102` **registers a detached trigger declared after the root** (browser; covered)
    parts: "opens from a trigger created after its hover card".
17. `pc-103` **keeps a detached trigger working when wrappers are removed or added** (browser; covered)
    parts: "keeps a trigger working when an element is put around it and taken away again".

## Shared suite: viewportConformanceTests

Called from PreviewCardViewport.test.tsx. The Viewport part animates the content between triggers. `brnHoverCardViewport` is a thin directive whose only job is to put the shared `brnPopoverViewport` (`libs/brain/popover-next/src/lib/brn-popover-viewport.ts`) on its element as a host directive, so the popover and the tooltip can adopt the same part the same way. The content goes in an `<ng-template brnHoverCardViewportContent>`, so every switch renders new nodes from the template, as Base UI's keyed container does. The decisions are the pure model `popover-next/src/lib/model/brn-popover-viewport.ts` and `brn-popover-viewport-steps.ts`, with a transition table in its spec. The test styles carry `!important`, as the brain test setup turns animations off.

How it works, and the choices on purpose:

- The popover engine's step emits an `owner-changed` command (moved, renamed, unowned-open, closing, closed), always as the last command of the step, and its runner hands it to the registered viewport. It runs in the same call that changes the state and before the view renders again, so the viewport clones its current container while it still shows the previous content, with the popup's size and both trigger centres. When the open trigger is destroyed and the popup stays open without an owner (`unowned-open`), the popup still shows that trigger's content, so the viewport keeps it as the shown content and the next trigger morphs from it.
- The viewport waits for a painted frame and for the current container's animations through the engine's one time executor (`BrnTimeExecutor`), which hands the model's own command back with an outcome and does nothing once the viewport is destroyed. When an awaited animation is cancelled, the model gets `animations-interrupted` and waits again only while that run is still ending.
- A late payload is guessed from identity: when the trigger changes and its payload is the same value as the previous trigger's, the model marks it pending; the first different value it sees bumps the content key once and settles it (Base UI's `usePopupContentKey`). A payload change is an event: the trigger reports it from `ngOnChanges` (not on the first change) through the registration its handle returned, which sends `payload-changed` to the popover; the engine turns it into a `payload-changed` command only while that trigger owns the open popup, and its runner hands it to the registered viewport, which reads the trigger's current payload. The viewport does no check on change detection. When the previous trigger is gone, its payload is `unknown`, not `null`, so a `null` payload is compared like any other value and an unknown one never waits. The wait belongs to the shown trigger (the `hidden` / `showing` state): when the card shows the same trigger again, the wait is settled against the payload it carries now, so a payload that arrived while the card was closed does not remount the content later. Any new content key during a morph starts the entry again with the same previous content.
- The frames that hold the current and previous containers are a component created in the content template's own container inside the viewport element, with its template, previous snapshot, phase and key as inputs, so no node is moved and the server renders the same structure (`brn-popover.server.spec.ts`). No hydration test is needed: as in Base UI, no popup content is rendered on the server (popover traces ng-21, ng-23), so the viewport is created in the browser only.
- `data-instant` on the popup and on the viewport comes from `brnPopoverInstant(state, rule)` with the hover card's `hover-popup` rule, so only a dismiss or a focus change reports it, as in Base UI's preview card.
- The morph ends when the current container's animations finish, as in Base UI; the previous container's own animations are not waited for. Closing during a morph keeps the previous content until then; only the closed (or unmounted) popup drops it. One previous container is kept for the whole morph and gets the newest snapshot, as Base UI's `key="previous"` element does.
- The snapshot is a DOM clone, as in Base UI. Ids are removed from it, so `getElementById` and `aria-labelledby` find the live content only. The `name` of its form fields is removed too, so a cloned radio does not uncheck the live one of the same group. Content that a clone cannot copy is lost in the snapshot: an open shadow root of a component (it clones empty), the current value of form fields, and canvas pixels.

1. `pc-104` **renders children in the `current` container by default** (browser; covered)
   viewport: "renders the content in the current container and nothing else".
2. `pc-105` **remounts the `current` container when the active trigger changes** (browser; covered)
   viewport: "remounts the current container when the active trigger changes" and "starts every switch with a new user element in the current container".
3. `pc-106` **does not restart a transition when the active trigger remounts while closed and retained** (browser; covered)
   viewport: "does not start a transition when the open trigger is created again while the card is closed and kept". `keepMounted` stands in for `preventUnmountOnClose()`; strict mode is React-only.
4. `pc-107` **anchors the popup for each side in ltr and rtl mode** (browser; covered)
   anchoring (`brn-hover-card-anchoring.spec.ts`): "anchors the card for side=$side in $dir mode", all twelve cases. The popover engine anchors a popup with a viewport inside its positioner from the far edge (popover `viewport-conformance-5`); `inline-start` and `inline-end` resolve by direction (popover `ng-32`).
5. `pc-108` **creates morphing containers during transitions** (browser; covered)
   viewport: "shows the previous content in a frozen container while the new content comes in".
6. `pc-109` **sets `data-activation-direction` from the previous to the new trigger** (browser; covered)
   viewport: "names the direction from the previous trigger to the new one". The trigger centres are measured when the owner changes, carried on the `trigger-shown` event, and the model works out the direction with a 5px tolerance (`BrnPx`) when it starts a morph.
7. `pc-110` **creates morphing containers after a kept-mounted popup closes and reopens** (browser; covered)
   viewport: "morphs again after a kept-mounted card closes and opens".
8. `pc-111` **shows the latest content after rapid trigger changes** (browser; covered)
   viewport: "shows the latest content after quick trigger changes".
9. `pc-112` **keeps the latest transition active during rapid trigger changes** (browser; covered)
   viewport: "keeps the latest morph running through quick trigger changes" and "keeps one previous container through quick trigger changes".
10. `pc-113` **cleans up the transition when a lagging payload remounts the current container** (browser; covered)
    viewport: "restarts the entry when a late payload remounts the current container, and keeps the exit" and "remounts once for a late payload and not again when it changes back".
11. `pc-171` **anchors a transitioning fixed positioner with $name** (browser; gap)
    Added in v1.10.0. Missing test: a card with a viewport and a fixed positioner, mid transition, keeps its edge on the trigger with a smaller visual viewport (side top) and inside a transformed portal (side left).

## Shared suite: positionerConformanceTests

Called from PreviewCardPositioner.test.tsx with a Viewport and `popup` as the default collision avoidance.

1. `pc-114` **sideOffset: offsets the positioner when a number is specified** (browser; covered)
   brain: "places the card on the side it was given". e2e: "keeps the gap it was given".
2. `pc-115` **alignOffset: offsets the positioner when a number is specified** (browser; covered)
   parts: "moves along the trigger by alignOffset".
3. `pc-116` **sideOffset and alignOffset: offsets the positioner when a function is specified** (browser; covered)
   offsets (`brn-hover-card-offsets.spec.ts`): "$prop offsets the positioner when a function is specified", for both props, with Base UI's anchor, popup and expected positions.
4. `pc-117` **reads the latest side, align and logical side inside the offset function** (browser; covered)
   offsets (`brn-hover-card-offsets.spec.ts`): "$prop reads $description inside the offset function", the four variants for both props. A logical side reaches the function and `data-side` by its logical name, after a flip too (popover `ng-32`).
5. `pc-118` **rests exactly at collisionPadding from the colliding edge** (browser; covered)
   parts: "rests at collisionPadding from the edge it would cross".
6. `pc-119` **places the popup on the default side when it fits** (browser; covered)
   e2e: "keeps the gap it was given", which sets no side and finds the card below the link.
7. `pc-120` **uses the popup collision default when the prop is not set** (browser; covered)
   parts: "stays above or below a trigger when it fits on neither side, and does not go beside it". Differs from Base UI, which moves the card beside the trigger: the engine default is `sideCollision: flip`, which only tries the opposite side. The test pins ours; nobody has decided that the difference should stay.
8. `pc-121` **uses the collisionAvoidance prop over the default** (browser; covered)
   features: "flips to the other side by default and stays put with sideCollision none". The inputs are `sideCollision` (`flip`, `none`) and `alignCollision` (`flip`, `shift`, `none`), not Base UI's `collisionAvoidance` object.
9. `pc-122` **uses top/left positioning with Viewport** (browser; covered)
   viewport: "places the card with top and left, centred for the size of its viewport".
10. `pc-123` **updates positioning when Viewport mounts and unmounts** (browser; covered)
    viewport: "places by a transform without a viewport and by top and left with one, centred again each time". As in Base UI, the portal's positioner is placed with a transform when there is no viewport and switches to `left`/`top` when one mounts, and back.
11. `pc-172` **marks the anchor hidden while a scrolling ancestor clips it** (browser; gap)
    Added in v1.10.0. Missing test: a card whose trigger is scrolled out of a scrolling ancestor gets `data-anchor-hidden` on its positioner, and loses it when the trigger is scrolled back. The popover engine sets the attribute (`brn-float.ts`); no hover card test checks it.

# ng-primitives preview card tests

## preview-card-primitive.test.ts

### opening and closing

1. `ngpc-1` **should show the preview card when the pointer enters the trigger** (browser; covered)
   brain: "opens after the delay when the pointer rests on the trigger, and not before".
2. `ngpc-2` **should hide the preview card when the pointer leaves the trigger** (browser; covered)
   brain: "closes after the close delay once the pointer leaves the trigger".
3. `ngpc-3` **should not error when the pointer leaves before a card has ever opened** (browser; covered)
   brain: "does not open when the pointer leaves before the delay is over".

### touch

4. `ngpc-4` **should not open on a touch pointer entering the trigger** (browser; covered)
   pointer: "does not open for a touch pointer on the trigger".
5. `ngpc-5` **should ignore a touch pointer leaving the trigger** (browser; covered)
   pointer: "stays open when a touch pointer leaves the trigger".

### traversal from trigger to card

6. `ngpc-6` **should keep the card open when the pointer moves from the trigger into it** (browser; covered)
   brain: "stays open while the pointer is on the card". e2e: "opens when the pointer rests on the link, stays open over the card, and closes after leaving".
7. `ngpc-7` **should close the card when the pointer leaves it** (browser; covered)
   Same two tests.

### the hover corridor

8. `ngpc-8` **should hold the card open while the pointer crosses the gap** (browser; covered)
   pointer: "holds the card open while the pointer crosses the gap between trigger and card, with no close delay". The corridor is Base UI's safe polygon (`brnAimZone`): the trough between trigger and card, and the triangle from the exit point to the near edge of the card; the empty corners of their bounding box do not hold it open ("closes when the pointer goes to an empty corner of the box around trigger and card").
9. `ngpc-9` **should close once the pointer stops progressing toward the card** (browser; covered)
   Deliberate difference. ng-primitives closes the card once the pointer stops for 150 ms on its way. Base UI uses `safePolygon`: a pointer resting in the trough between trigger and card keeps it open, a pointer that stops in the triangle beside the trough closes it 40 ms after its last move, and a slow or outward pointer closes it. Ours follows Base UI, in the shared hover model of popover-next (`brn-popover-aim.ts`). Affected: a card whose pointer rests in the trough stays open, where ng-primitives closes it. Tested as ngpc-9, brain (`brn-hover-card-safe-polygon.spec.ts`): "stays open while the pointer rests where it left the trigger, in the trough toward the card", "closes 40 ms after the pointer stops in the triangle beside the trough".
10. `ngpc-10` **should close immediately when a corridor cannot be built** (browser; covered)
    pointer: "drops a pending open when the pointer leaves the trigger while a kept-mounted card is hidden". Was a bug: a hidden card has an empty rect, so the corridor reached the page origin.

### focus

11. `ngpc-11` **should open when the trigger receives keyboard focus** (browser; covered)
    brain: "opens on keyboard focus and closes when focus leaves". e2e: "opens on keyboard focus without taking focus, and closes on Escape".
12. `ngpc-12` **should not open when the trigger is focused by a pointer** (browser; covered)
    focus: "does not open when a script focuses the trigger after a mouse press elsewhere". The trigger is not `:focus-visible` then.
13. `ngpc-13` **should close when focus leaves the trigger entirely** (browser; covered)
    brain: "opens on keyboard focus and closes when focus leaves".
14. `ngpc-14` **should not error when focus leaves before a card has ever opened** (browser; covered)
    focus: "takes a blur on a trigger that never opened anything".
15. `ngpc-15` **should stay open when focus moves to a node inside the trigger itself** (browser; covered)
    focus: "stays open while focus moves to an element inside the trigger, and closes when it leaves from there". Was a bug: the blur towards the child closed it. The trigger now listens to `focusin` and `focusout`.
16. `ngpc-16` **should stay open when focus moves from the trigger into the card** (browser; covered)
    focus: "stays open when focus moves from the trigger into the card, and closes when it leaves the card".
17. `ngpc-17` **should close when focus leaves the card** (browser; covered)
    focus: same test as ngpc-16. Was a bug: nothing closed the card. On purpose: it stays open while the pointer is on the card ("stays open when focus leaves the card while the pointer is on it").

### dismissal

18. `ngpc-18` **should close when Escape is pressed** (browser; covered)
    brain: "closes on Escape and keeps focus where it was". e2e: "opens on keyboard focus without taking focus, and closes on Escape".
19. `ngpc-19` **should close when clicking outside the card** (browser; covered)
    brain: "closes on a press outside".

### disabled

20. `ngpc-20` **should not open on pointer enter while disabled** (browser; covered)
    features: "does not open from the pointer or from focus while its trigger is disabled, and opens once it is enabled". Also "closes when its trigger becomes disabled while open".
21. `ngpc-21` **should mark the trigger as disabled for styling** (browser; covered)
    features: "marks a disabled trigger with data-disabled".

### container

22. `ngpc-23` **should attach the preview card to the element passed to setContainer** (browser; covered)
    portal: "puts the card into the element given as its container". `*brnHoverCardPortal="let card; container: …"` takes an element or a selector, as the popover portal does.

### card pointer handling

23. `ngpc-24` **should ignore touch pointers entering and leaving the card** (browser; covered)
    pointer: "ignores a touch pointer entering and leaving the card". Was a bug: the enter was not filtered by pointer type.

### imperative api and open change

24. `ngpc-25` **should open and close via show() and hide()** (model + browser; shared detached-conformance-11)
    Through the handle, or `api.open()` and `api.close()` on `brnHoverCard`. The close is also popover trace root-56.
25. `ngpc-26` **should emit the open state as it changes** (browser; covered)
    brain: "closes on Escape and keeps focus where it was" (open and close, with reasons). helm: "opens on hover with the slots, the inputs of the brain hover card and a 4px gap" (`openChange` true).

### teardown

26. `ngpc-27` **should remove the preview card when the trigger is destroyed** (model; shared ngp-24)
    Browser half: popover trace ng-4.

### accessibility contract

27. `ngpc-28` **should not assign any role to the preview card** (browser; covered)
    brain: "gives the card no dialog role and does not move focus into it".
28. `ngpc-29` **should not link the trigger to the preview card via ARIA** (browser; covered)
    parts: "links the trigger to the card with no ARIA attribute, and marks it only while open".
29. `ngpc-30` **should keep the preview card root out of the tab sequence** (browser; covered)
    parts: "keeps the card itself out of the tab order and leaves what is inside it alone".
30. `ngpc-31` **should leave focusable content inside the card reachable** (browser; covered)
    parts: same test as ngpc-30.
31. `ngpc-32` **should expose state as data attributes for styling** (browser; covered)
    brain: "opens after the delay when the pointer rests on the trigger, and not before" (`data-open` on the card, `data-popup-open` on the trigger). We use Base UI's names, not `data-overlay` and `data-placement`; `data-side` is checked in "places the card on the side it was given".
32. `ngpc-33` **should not set data-open on the trigger while closed** (browser; covered)
    parts: same test as ngpc-29.

## preview-card-arrow.test.ts

1. `ngpc-34` **should reflect the resolved placement so the arrow can be styled per side** (browser; covered)
   parts: "tells the arrow the side the card ended on and centres it on the trigger".
2. `ngpc-35` **should position the arrow against the trigger** (browser; covered)
   parts: same test as ngpc-34.

## preview-card-config.test.ts

1. `ngpc-38` **should merge provided values over the defaults** (browser; covered)
   features: "lays provided values over the defaults". `provideBrnHoverCardConfig({ delay, closeDelay })`; the defaults are 600 and 300.
2. `ngpc-39` **should wait out the configured show delay before opening** (browser; covered)
   brain: "opens after the delay when the pointer rests on the trigger, and not before". e2e: "opens at once with no delay and waits when the delay is long". Both set the delay through the input.
3. `ngpc-40` **should apply the configured delays from the global config** (browser; covered)
   features: "opens and closes after the provided delays".
4. `ngpc-41` **should let an input override the global config** (browser; covered)
   features: "lets an input on the trigger win over the provided delay".
5. `ngpc-42` **should skip the show delay when moving straight to another card** (browser; covered)
   Deliberate difference. ng-primitives shares a cooldown between separate preview cards, so moving straight from one card's trigger to another card's trigger skips the show delay. Base UI has no cooldown between preview cards; the move is instant only between triggers of one card (a handle with several triggers, pc-32). Ours follows Base UI. Affected: two separate hover cards each wait for their own delay; give them one card with several triggers to switch at once. Tested as ngpc-42, triggers: "moves to another trigger at once on hover, whatever its delay".

## Not applicable

Base UI, React itself:

1. `pc-124` **describeConformance in PreviewCardTrigger.test.tsx** (react-only: ref type and render prop)
2. `pc-125` **describeConformance in PreviewCardPopup.test.tsx** (react-only: ref type and render prop)
3. `pc-126` **describeConformance in PreviewCardArrow.test.tsx** (react-only: ref type and render prop; the file has no other test)
4. `pc-127` **describeConformance in PreviewCardPortal.test.tsx** (react-only: ref type and render prop; the file has no other test)
5. `pc-128` **describeConformance in PreviewCardBackdrop.test.tsx** (react-only: ref type and render prop)
6. `pc-129` **describeConformance in PreviewCardViewport.test.tsx** (react-only: ref type and render prop)
7. `pc-130` **describeConformance in PreviewCardPositioner.test.tsx** (react-only: ref type and render prop)
8. `pc-131` **keeps a default-open root open while a detached trigger migrates after the initial commit** (react-only: PreviewCardRoot.detached-triggers.test.tsx, the order of a microtask and a passive effect subscription)
9. `pc-134` **keeps the same trigger node from the first commit through open and close** (react-only: popupConformanceTests, React replacing a DOM node between renders)
10. `pc-135` **keeps the same trigger node when the `id` prop changes** (react-only: popupConformanceTests, React replacing a DOM node between renders)
11. `pc-136` **onOpenChangeComplete is called on open in the commit that mounts the popup** (react-only: popupConformanceTests, React commits)
12. `pc-137` **resolves a trigger still registered to the previous root during a transient overlap** (react-only: detachedTriggersConformanceTests, React mount order)
13. `pc-138` **keeps a detached trigger working during Fast Refresh-like handle recreation** (react-only: detachedTriggersConformanceTests, two variants; our handle cannot change once set)
14. `pc-139` **passes the same state object while nothing it holds changes** (react-only: positionerConformanceTests, the state argument of a render prop)
15. `pc-140` **uses transform positioning without Viewport** (positionerConformanceTests: we always write `top` and `left`)

ng-primitives, its own API:

18. `ngpc-22` **should log an error and stay closed when no preview card content is provided** (preview-card-primitive.test.ts: the content is an input there; ours is a structural directive in the template)
19. `ngpc-36` **should update the padding imperatively via setPadding()** (preview-card-arrow.test.ts: ng-primitives' writable state API)
20. `ngpc-37` **should render a component set through setPreviewCard** (preview-card-component.test.ts: ng-primitives' writable state API; the file has no other test)

## 1.x

### libs/brain/hover-card/src/lib/brn-hover-card.spec.ts

1. `old-hc-1` **creates the overlay with the ambient rtl direction** (browser; shared popover:old-pop-3)
   The hover card is placed by the popover engine, which reads the text direction of the trigger, not the `Directionality` service.
2. `old-hc-2` **creates the overlay with ltr by default** (browser; shared popover:old-pop-4)
3. `old-hc-3` **updates the open overlay direction when the ambient direction changes** (browser; covered)
   direction: "places the open card again when the text direction changes". The popover engine now places an open popup again when a `dir` attribute changes anywhere in the document; before, a card aligned to `start` stayed on the old side until something resized. It watches the `dir` attribute only: a direction set only by CSS (`direction: rtl` in a style sheet) is not seen until something else places the card again.

<!-- prettier-ignore -->
### libs/helm/hover-card/src/lib/__tests__/hlm-hover-card-nested.spec.ts

1. `old-hc-4` **closes only the nested content and keeps the parent content open** (browser; covered)
   nested: "closes the outer card on leave while a kept-mounted inner card is closed". Its first half moves the pointer from the inner trigger onto the outer card: the inner card closes and the outer one stays open.

# Hover card traces

Sources, each test listed once:

- Base UI `packages/react/src/preview-card`, commit c89b313, with the shared suites its tests call (`packages/react/test`). Ids `pc-<n>`.
- ng-primitives `packages/ng-primitives/preview-card`, commit 9c4c57d. Ids `ngpc-<n>`.

The hover card is a thin layer over the popover engine (`libs/brain/popover-next`), so many traces are already proven there. Each note holds the layer and one status:

- **covered**: a hover card test proves it. The spec and test title follow; the test carries the id as a tag.
- **shared**: the hover card runs the same engine code, and the popover trace named after the word already has a test (`libs/brain/popover-next/parity/popover-traces.md`).
- **gap**: we have the behaviour, or should, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.

Layers: **model** (events into `next()`), **tree** (the overlay tree), **browser** (real DOM). A hover card test file is always a browser test.

Spec files: `brain` is `libs/brain/hover-card-next/src/lib/brn-hover-card.spec.ts`, `helm` is `libs/helm/hover-card-next/src/lib/hlm-hover-card.spec.ts`, `e2e` is `apps/ui-e2e/src/hover-card-next/hover-card-next.spec.ts`. Other brain specs sit next to `brain` and are named by their last word: `nested` is `brn-hover-card-nested.spec.ts`, `triggers` is `brn-hover-card-triggers.spec.ts`.

A family (`describe.for`, `it.each`) is one line. Base UI runs the `uncontrolled open` to `prop: actionsRef` blocks three times: contained, detached and multiple detached triggers.

"Reading" below means I read our code or ran the pure model functions by hand; no browser test was run for it.

# Base UI preview card tests

## PreviewCardRoot.test.tsx

1. `pc-1` **keeps the payload while a controlled reopen moves to another trigger** (browser; gap)
   Missing: `[open]` and `[triggerId]` set together, closed, then reopened on the second trigger; the content shows the second payload and never an empty one.

### data-instant

2. `pc-2` **is focus when the card opens from trigger focus** (browser; missing feature)
   No `data-instant` attribute on `brnHoverCardContent`, and no focus reason: a focus open is reported as `trigger-hover`.
3. `pc-3` **is dismiss when Escape closes the card** (browser; missing feature)
   The engine derives `dismiss` (popover trace root-80), but the hover card content does not render `data-instant`.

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

8. `pc-8` **should call onOpenChange when the open state changes** (browser; gap)
   Missing: a controlled hover card (`[open]` with `(openChange)`): hover asks to open, leave asks to close, each request made while the old value is still in place. Popover trace root-9 proves this for presses only.
9. `pc-9` **does not close after hovering out of a popup opened externally** (browser; gap)
   Missing: the parent sets `[open]`, the pointer enters and leaves the card, it stays open. Popover trace root-11 has no test either.
10. `pc-10` **closes after hovering out of a popup opened by its trigger** (browser; covered)
    brain: "stays open while the pointer is on the card". Ours is uncontrolled; Base UI's is controlled.
11. `pc-11` **does not call onOpenChange again when the trigger is re-hovered while open** (browser; covered)
    triggers: "asks to open once when the pointer leaves and returns before the close delay ends".

### prop: defaultOpen

12. `pc-12` **closes when the trigger is unhovered after opening by default** (browser; gap)
    Missing: `defaultOpen`, then the pointer leaves the trigger. Reading: ours stays open, because an open that no hover started ignores `hover-leave`.
13. `pc-13` **does not close after hovering out of a popup opened without trigger hover** (browser; gap)
    Missing: `defaultOpen`, pointer enters and leaves the card, still open. Popover trace root-17 has no test either.

### prop: delay / closeDelay

14. `pc-14` **should open after delay with rest type by default** (browser; covered)
    brain: "opens after the delay when the pointer rests on the trigger, and not before". e2e: "opens at once with no delay and waits when the delay is long". The restart on pointer movement is popover trace root-18.
15. `pc-15` **should close after delay** (model; shared root-19)
    The hover card trigger passes its `closeDelay` to the engine's `hover-leave`. No hover card test checks that it is still open before the delay ends.

### dismissal

16. `pc-16` **reopens on hover after Escape closes it** (browser; covered)
    triggers: "opens after the delay when the pointer comes back during the exit animation of an Escape close". Was a bug: an enter during that exit was ignored. The closing state now holds the pending hover (popover model test "a hover during another kind of close waits for the delay, then reopens").

### prop: actionsRef

17. `pc-17` **unmounts the preview card when the `unmount` method is called** (browser; missing feature)
    No `preventUnmountOnClose()` on the change details and no `unmount()` action; the engine has `hold` and `unmount` events that no directive sends.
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

24. `pc-24` **reports the active trigger for an Escape close** (browser; gap)
    Missing: `defaultOpen` with one trigger, Escape, the change details name that trigger. Reading: ours reports `null`, because `defaultOpen` without `defaultTriggerId` has no owner trigger. For a hover open the engine reports the trigger (popover trace detached-conformance-3).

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
8. `pc-35` **should close when the active trigger unmounts** (browser; gap)
   Missing: `defaultOpen` with `defaultTriggerId`, that trigger is removed, the card closes and no other trigger is marked. The brain test "closes when its trigger is removed" covers a hover open only. Reading: after `defaultOpen` ours stays open.
9. `pc-36` **should remain open when the active trigger unmount close is canceled** (browser; gap)
   Missing: the same, with `cancel()` on the close request; the card stays open with the old payload. Base UI reports reason `none`; ours would report `trigger-hover`, and only after a hover open.

### multiple detached triggers

10. `pc-37` **should reposition to a different trigger when reopened with keepMounted=true** (browser; gap)
    Missing: `keepMounted`, open on trigger 1, close, open on trigger 2; the card lines up with trigger 2. Popover trace ngp-59 covers one trigger only.
11. `pc-38` **should close when the active detached trigger unmounts** (browser; gap)
    As 8, with triggers outside the hover card.
12. `pc-39` **opens immediately when entering trigger B during trigger A close transition** (browser; covered)
    triggers: "opens for trigger B at once when the pointer reaches it while the card closes from A". Was a bug: the enter on B was ignored while closing.
13. `pc-40` **still respects trigger B open delay after trigger A close transition finishes** (browser; covered)
    triggers: "waits for trigger B its own delay once the close from A has finished".
14. `pc-41` **reopens immediately when re-hovering trigger A during its close transition** (model + browser; shared root-20)
15. `pc-42` **respects open delay on later same-trigger hovers after close lifecycle finishes** (browser; covered)
    triggers: "waits for the delay again on the next hover after a reopen during the close and a full close".

## PreviewCardTrigger.test.tsx

1. `pc-43` **throws without PreviewCard.Root or a handle** (browser; gap)
   Missing: a lone `brnHoverCardTrigger` throws "must be placed inside an element with brnHoverCard, or given a handle". The hover card has its own check; popover trace trigger-2 tests the popover's.
2. `pc-44` **stays closed when focus returns to the trigger after leaving the window, once the card has unmounted** (browser; gap)
   Missing: focus open, Escape, blur and focus events as on a window switch; the card stays closed. Reading: ours opens again, because every `focus` event on a `:focus-visible` trigger starts the open timer.

## PreviewCardPopup.test.tsx

1. `pc-45` **throws a descriptive error when rendered outside <PreviewCard.Root>** (browser; gap)
   Missing: a lone `brnHoverCardContent` throws "brnHoverCardContent must be placed inside an element with brnHoverCard".
2. `pc-46` **should render the children** (browser; covered)
   brain: "shows the payload of the trigger the pointer is on".

## PreviewCardBackdrop.test.tsx

1. `pc-47` **sets `pointer-events: none` style** (browser; missing feature)
   No Backdrop part for the hover card.

## PreviewCardViewport.test.tsx

1. `pc-48` **throws a descriptive error when rendered outside <PreviewCard.Positioner>** (browser; missing feature)
   No Viewport part.

## PreviewCardPositioner.test.tsx

### multiline inline trigger

Base UI anchors the card to the line of a wrapped inline link that the pointer is on. Ours anchors to the trigger's bounding box.

1. `pc-49` **positions the popup relative to the hovered line of a multiline trigger** (browser; missing feature)
2. `pc-50` **uses the latest hovered line** (browser; missing feature)
3. `pc-51` **keeps the popup aligned after page scroll** (browser; missing feature)
4. `pc-52` **stays anchored to the opened line while already open** (browser; missing feature)
5. `pc-53` **re-anchors to a newly entered line while reopening during close transition** (browser; missing feature)
6. `pc-54` **positions the popup relative to the side-aligned rect when open is controlled** (browser; missing feature)
7. `pc-55` **clears hovered-line coords after close before controlled reopen of the same trigger** (browser; missing feature)
8. `pc-56` **ignores stale hovered coords when a controlled trigger switch reuses the popup** (browser; missing feature)
9. `pc-57` **uses the hovered line with a custom anchor in a clipped keepMounted portal** (browser; missing feature)
10. `pc-58` **positions the popup relative to the side-aligned rect when opened via focus** (browser; missing feature)
11. `pc-59` **clears hovered-line coords when opened via focus** (browser; missing feature)
    All eleven: hovered-line anchoring for a link that wraps over several lines.

## Shared suite: popupConformanceTests

Called from PreviewCardRoot.test.tsx with hover triggers and no popup role, so the suite's ARIA block does not run.

1. `pc-60` **dismisses after a composition is dropped without compositionend** (tree; shared conformance-1)
2. `pc-61` **preserves the popup for an IME Escape identified by isComposing or keyCode 229** (tree; shared conformance-2-3)
3. `pc-62` **opens the popup with the `open` prop** (model; shared conformance-4)
4. `pc-63` **reports every close request while `open={true}` keeps the popup open** (model; shared conformance-5)
5. `pc-64` **opens initially and remains uncontrolled** (model; shared conformance-6)
6. `pc-65` **is ignored when `open={false}` is passed** (browser; gap)
   Ours throws instead: "use either [open] (controlled) or defaultOpen (uncontrolled), not both". Missing: a test of that error on a hover card. Popover trace conformance-7 has no test.
7. `pc-66` **is ignored when `open={true}` is passed, so Escape cannot close** (browser; gap)
   As 6; popover trace conformance-8 has no test.
8. `pc-67` **is called with the new open state and the change details** (browser; covered)
   brain: "closes on Escape and keeps focus where it was", which checks the reasons `trigger-hover` then `escape-key`. The trigger in the details is not checked there; popover trace conformance-9 checks it in the engine.
9. `pc-68` **keeps the popup closed when the open change is canceled** (browser; gap)
   Missing: `cancel()` on the hover open request keeps the card closed and the trigger without `data-popup-open`. Popover trace conformance-10 has no test.
10. `pc-69` **is not called when the `close` action is called while closed** (model; shared conformance-11)
11. `pc-70` **is not called when the `close` action is called after the `open` prop opened and closed the popup** (model; shared conformance-12)
12. `pc-71` **is called when the `close` action is called while open** (model; shared conformance-13)
13. `pc-72` **cancels a pending hover open when the `close` action is called** (model; shared root-82)
14. `pc-73` **cancels a pending hover open when the `close` action is called while the popup is still mounted** (browser; missing feature)
    Needs `preventUnmountOnClose()`.
15. `pc-74` **reopens a popup that is still mounted once the hover delay ends without a `close` action** (browser; missing feature)
    Needs `preventUnmountOnClose()`.
16. `pc-75` **is not called when the pointer leaves the trigger before the hover delay ends** (browser; covered)
    brain: "does not open when the pointer leaves before the delay is over".
17. `pc-76` **opens once the hover delay ends without a `close` action** (browser; covered)
    brain: "opens after the delay when the pointer rests on the trigger, and not before".
18. `pc-77` **closes normally after a canceled close that asked to keep the popup mounted** (browser; missing feature)
    Needs `preventUnmountOnClose()`.
19. `pc-78` **keeps a controlled popup from finishing its close when it prevents unmounting after an await** (browser; missing feature)
    Three variants. Needs `preventUnmountOnClose()`.
20. `pc-79` **onOpenChangeComplete is not called on mount when closed** (model; shared conformance-24)
21. `pc-80` **onOpenChangeComplete is called on open when there is no enter animation** (model; shared conformance-25)
22. `pc-81` **onOpenChangeComplete is called on close when there is no exit animation** (model; shared conformance-26)
23. `pc-82` **onOpenChangeComplete is not called on close when onOpenChange prevents unmounting after an await** (browser; missing feature)
    Needs `preventUnmountOnClose()`.
24. `pc-83` **onOpenChangeComplete is called on open once the enter animation finishes** (browser; shared conformance-28)
25. `pc-84` **onOpenChangeComplete is called on close once the exit animation finishes** (browser; shared conformance-29)
26. `pc-85` **removes the popup when there is no exit animation defined** (browser; covered)
    brain: "closes on Escape and keeps focus where it was".
27. `pc-86` **hides the kept-mounted popup once the exit animation finishes** (browser; shared conformance-31)

## Shared suite: detachedTriggersConformanceTests

Called from PreviewCardRoot.detached-triggers.test.tsx with hover and focus as the ways to open, no `aria-expanded`, and a throw for an unknown trigger id. The first block runs twice: triggers inside the root and triggers outside it.

1. `pc-87` **opens with any trigger on hover and marks only that trigger as active** (browser; covered)
   brain: "shows the payload of the trigger the pointer is on". Two triggers outside the hover card; Base UI uses three, inside and outside.
2. `pc-88` **opens with any trigger on focus and marks only that trigger as active** (browser; covered)
   triggers: "opens from any trigger on keyboard focus and marks only that one".
3. `pc-89` **sets the payload of the active trigger and renders content based on it** (browser; covered)
   brain: "shows the payload of the trigger the pointer is on".
4. `pc-90` **reports the trigger the popup was opened from for an Escape close** (model; shared detached-conformance-3)
5. `pc-91` **reports no trigger for a close once the trigger the popup was opened from has unmounted** (browser; gap)
   Missing: what the close details name after the opening trigger is removed. The hover card closes a hover open when its trigger goes, so this differs from the popover's detached-conformance-4.
6. `pc-92` **reuses the popup DOM nodes when switching triggers** (browser; covered)
   triggers: "keeps the same card element when it moves to another trigger".
7. `pc-93` **marks the trigger matching a controlled `triggerId` as active** (browser; gap)
   Missing: `[open]` with `[triggerId]` puts `data-popup-open` on that hover card trigger. The attribute is the hover card's own code; popover trace detached-conformance-6 proves the engine side.
8. `pc-94` **opens initially with the payload of a non-first `defaultTriggerId`** (model + browser; shared detached-conformance-7)
9. `pc-95` **allows controlling the open state and active trigger programmatically** (model + browser; shared detached-conformance-8)
10. `pc-96` **keeps the trigger a controlled `triggerId` moved the popup to while it closes** (model; shared detached-conformance-9)
11. `pc-97` **does not leave an inline scale style on the popup after switching triggers** (browser; missing feature)
    No Viewport part.

### detached triggers only

12. `pc-98` **opens by trigger id with its payload and closes** (model + browser; shared detached-conformance-11)
    `createBrnHoverCardHandle` is the popover's handle.
13. `pc-99` **throws when opened with an unregistered trigger id** (browser; shared detached-conformance-12)
14. `pc-100` **ignores imperative calls while no root is attached and follows the root across remounts** (model + browser; shared detached-conformance-14)
15. `pc-101` **drops a hover open pending when the root mounts and opens on the next hover** (browser; gap)
    Missing: hover a handle trigger before any hover card uses the handle, create the hover card, nothing opens; the next hover opens it.
16. `pc-102` **registers a detached trigger declared after the root** (browser; gap)
    Missing: a `brnHoverCardTrigger` created after its hover card opens it. Registration is the hover card trigger's own code; popover trace detached-conformance-15 tests the popover trigger.
17. `pc-103` **keeps a detached trigger working when wrappers are removed or added** (browser; gap)
    Missing: the trigger moves in and out of `@if` wrappers and still opens and closes the card.

## Shared suite: viewportConformanceTests

Called from PreviewCardViewport.test.tsx. The Viewport part animates the content between triggers. We have no such part.

1. `pc-104` **renders children in the `current` container by default** (browser; missing feature)
2. `pc-105` **remounts the `current` container when the active trigger changes** (browser; missing feature)
3. `pc-106` **does not restart a transition when the active trigger remounts while closed and retained** (browser; missing feature)
4. `pc-107` **anchors the popup for each side in ltr and rtl mode** (browser; missing feature)
5. `pc-108` **creates morphing containers during transitions** (browser; missing feature)
6. `pc-109` **sets `data-activation-direction` from the previous to the new trigger** (browser; missing feature)
7. `pc-110` **creates morphing containers after a kept-mounted popup closes and reopens** (browser; missing feature)
8. `pc-111` **shows the latest content after rapid trigger changes** (browser; missing feature)
9. `pc-112` **keeps the latest transition active during rapid trigger changes** (browser; missing feature)
10. `pc-113` **cleans up the transition when a lagging payload remounts the current container** (browser; missing feature)
    All ten: the Viewport part.

## Shared suite: positionerConformanceTests

Called from PreviewCardPositioner.test.tsx with a Viewport and `popup` as the default collision avoidance.

1. `pc-114` **sideOffset: offsets the positioner when a number is specified** (browser; covered)
   brain: "places the card on the side it was given". e2e: "keeps the gap it was given".
2. `pc-115` **alignOffset: offsets the positioner when a number is specified** (browser; gap)
   Missing: a hover card with `[alignOffset]`. The engine test "moves away by sideOffset and along by alignOffset" in `positioning/brn-float.spec.ts` proves the maths and claims no trace.
3. `pc-116` **sideOffset and alignOffset: offsets the positioner when a function is specified** (browser; missing feature)
   Offsets are numbers only.
4. `pc-117` **reads the latest side, align and logical side inside the offset function** (browser; missing feature)
   Offset functions, and the logical sides `inline-start` and `inline-end`.
5. `pc-118` **rests exactly at collisionPadding from the colliding edge** (browser; gap)
   Missing: a hover card near an edge with `[collisionPadding]`. The engine test "shifts inside the collision padding, unless alignment collisions are off" claims no trace.
6. `pc-119` **places the popup on the default side when it fits** (browser; covered)
   e2e: "keeps the gap it was given", which sets no side and finds the card below the link.
7. `pc-120` **uses the popup collision default when the prop is not set** (browser; gap)
   Missing: a card that fits neither above nor below. Base UI moves it to the side; ours only flips to the opposite side, so the result differs.
8. `pc-121` **uses the collisionAvoidance prop over the default** (browser; missing feature)
   No collision input on the hover card; `sideCollision` and `alignCollision` come from `provideBrnPopoverConfig` only.
9. `pc-122` **uses top/left positioning with Viewport** (browser; missing feature)
   No Viewport part.
10. `pc-123` **updates positioning when Viewport mounts and unmounts** (browser; missing feature)
    No Viewport part.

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

4. `ngpc-4` **should not open on a touch pointer entering the trigger** (browser; gap)
   Missing: `pointerenter` with `pointerType: 'touch'` does not open it.
5. `ngpc-5` **should ignore a touch pointer leaving the trigger** (browser; gap)
   Missing: open by mouse, a touch `pointerleave` leaves it open.

### traversal from trigger to card

6. `ngpc-6` **should keep the card open when the pointer moves from the trigger into it** (browser; covered)
   brain: "stays open while the pointer is on the card". e2e: "opens when the pointer rests on the link, stays open over the card, and closes after leaving".
7. `ngpc-7` **should close the card when the pointer leaves it** (browser; covered)
   Same two tests.

### the hover corridor

8. `ngpc-8` **should hold the card open while the pointer crosses the gap** (browser; gap)
   Missing: with close delay 0, leave the trigger towards the card and send pointer moves inside the gap; the card stays open. The brain test hands the pointer straight to the card. The popover test "stays open while the pointer crosses the gap into the popup, and closes when it leaves the popup" does this for the popover and claims no trace (root-13).
9. `ngpc-9` **should close once the pointer stops progressing toward the card** (browser; missing feature)
   No idle timeout: after leaving the trigger, ours closes only on a later pointer move outside the box around trigger and card.
10. `ngpc-10` **should close immediately when a corridor cannot be built** (browser; gap)
    Missing: the card has no layout box when the pointer leaves the trigger; it still closes.

### focus

11. `ngpc-11` **should open when the trigger receives keyboard focus** (browser; covered)
    brain: "opens on keyboard focus and closes when focus leaves". e2e: "opens on keyboard focus without taking focus, and closes on Escape".
12. `ngpc-12` **should not open when the trigger is focused by a pointer** (browser; gap)
    Missing: a mouse press that focuses the link does not open the card (the `:focus-visible` check).
13. `ngpc-13` **should close when focus leaves the trigger entirely** (browser; covered)
    brain: "opens on keyboard focus and closes when focus leaves".
14. `ngpc-14` **should not error when focus leaves before a card has ever opened** (browser; gap)
    Missing: a blur on a trigger that never opened anything.
15. `ngpc-15` **should stay open when focus moves to a node inside the trigger itself** (browser; gap)
    Missing: focus moves to a focusable child of the trigger. Reading: ours closes, the blur handler only looks for the card.
16. `ngpc-16` **should stay open when focus moves from the trigger into the card** (browser; gap)
    Missing: focus open, then focus a link inside the card; it stays open.
17. `ngpc-17` **should close when focus leaves the card** (browser; gap)
    Missing: after 16, focus moves to the page; the card closes. Reading: ours stays open, nothing listens for focus leaving the card and the engine ignores `focus-out` for a hover open.

### dismissal

18. `ngpc-18` **should close when Escape is pressed** (browser; covered)
    brain: "closes on Escape and keeps focus where it was". e2e: "opens on keyboard focus without taking focus, and closes on Escape".
19. `ngpc-19` **should close when clicking outside the card** (browser; covered)
    brain: "closes on a press outside".

### disabled

20. `ngpc-20` **should not open on pointer enter while disabled** (browser; missing feature)
    No `disabled` input on `brnHoverCardTrigger`; it registers itself as never disabled.
21. `ngpc-21` **should mark the trigger as disabled for styling** (browser; missing feature)
    No `disabled` input, so no `data-disabled`.

### container

22. `ngpc-23` **should attach the preview card to the element passed to setContainer** (browser; missing feature)
    No container option; the card is always appended to `<body>`.

### card pointer handling

23. `ngpc-24` **should ignore touch pointers entering and leaving the card** (browser; gap)
    Missing: touch `pointerenter` and `pointerleave` on the card change nothing. Reading: the leave is filtered by pointer type, the enter is not.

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
28. `ngpc-29` **should not link the trigger to the preview card via ARIA** (browser; gap)
    Missing: while the card is open, the trigger has no `aria-describedby`, `aria-controls`, `aria-expanded` or `aria-haspopup`. The brain test "does not open on a click, and leaves the link alone" checks a closed card and not `aria-controls`.
29. `ngpc-30` **should keep the preview card root out of the tab sequence** (browser; gap)
    Missing: the content has `tabindex="-1"`.
30. `ngpc-31` **should leave focusable content inside the card reachable** (browser; gap)
    Missing: a link inside the card gets no `tabindex`.
31. `ngpc-32` **should expose state as data attributes for styling** (browser; covered)
    brain: "opens after the delay when the pointer rests on the trigger, and not before" (`data-open` on the card, `data-popup-open` on the trigger). We use Base UI's names, not `data-overlay` and `data-placement`; `data-side` is checked in "places the card on the side it was given".
32. `ngpc-33` **should not set data-open on the trigger while closed** (browser; gap)
    Missing: the trigger has no `data-popup-open` before the first open and after a close.

## preview-card-arrow.test.ts

1. `ngpc-34` **should reflect the resolved placement so the arrow can be styled per side** (browser; gap)
   Missing: any test with `brnHoverCardArrow`. The popover arrow tests (`brn-popover-arrow.spec.ts`, `positioning/brn-float.spec.ts`) claim no trace.
2. `ngpc-35` **should position the arrow against the trigger** (browser; gap)
   As 1.

## preview-card-config.test.ts

1. `ngpc-38` **should merge provided values over the defaults** (browser; missing feature)
   No configuration for the hover card's delays; `provideBrnPopoverConfig` holds placement settings only.
2. `ngpc-39` **should wait out the configured show delay before opening** (browser; covered)
   brain: "opens after the delay when the pointer rests on the trigger, and not before". e2e: "opens at once with no delay and waits when the delay is long". Both set the delay through the input.
3. `ngpc-40` **should apply the configured delays from the global config** (browser; missing feature)
   No global `delay` or `closeDelay`.
4. `ngpc-41` **should let an input override the global config** (browser; missing feature)
   No global `delay` or `closeDelay` to override.
5. `ngpc-42` **should skip the show delay when moving straight to another card** (browser; missing feature)
   No cooldown shared between separate hover cards.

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
9. `pc-132` **throws a descriptive error when rendered outside <PreviewCard.Positioner>** (PreviewCardPopup.test.tsx: we have no Positioner part, the content positions itself)
10. `pc-133` **throws a descriptive error when rendered outside <PreviewCard.Portal>** (PreviewCardPositioner.test.tsx: we have no Positioner part)
11. `pc-134` **keeps the same trigger node from the first commit through open and close** (react-only: popupConformanceTests, React replacing a DOM node between renders)
12. `pc-135` **keeps the same trigger node when the `id` prop changes** (react-only: popupConformanceTests, React replacing a DOM node between renders)
13. `pc-136` **onOpenChangeComplete is called on open in the commit that mounts the popup** (react-only: popupConformanceTests, React commits)
14. `pc-137` **resolves a trigger still registered to the previous root during a transient overlap** (react-only: detachedTriggersConformanceTests, React mount order)
15. `pc-138` **keeps a detached trigger working during Fast Refresh-like handle recreation** (react-only: detachedTriggersConformanceTests, two variants; our handle cannot change once set)
16. `pc-139` **passes the same state object while nothing it holds changes** (react-only: positionerConformanceTests, the state argument of a render prop)
17. `pc-140` **uses transform positioning without Viewport** (positionerConformanceTests: we always write `top` and `left`)

ng-primitives, its own API:

18. `ngpc-22` **should log an error and stay closed when no preview card content is provided** (preview-card-primitive.test.ts: the content is an input there; ours is a structural directive in the template)
19. `ngpc-36` **should update the padding imperatively via setPadding()** (preview-card-arrow.test.ts: ng-primitives' writable state API)
20. `ngpc-37` **should render a component set through setPreviewCard** (preview-card-component.test.ts: ng-primitives' writable state API; the file has no other test)

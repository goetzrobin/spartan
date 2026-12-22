# Drawer traces

Sources, each test listed once:

- Base UI `packages/react/src/drawer`, commit 37df60d (v1.10.0), with the shared suite its tests call (`packages/react/test`). Ids `drw-<n>`. Since v1.10.0 DrawerPopup.test.tsx calls `dialogPopupKeyTests`, listed under DrawerPopup.test.tsx; `describeConformance` is one line per file, under Not applicable.
- ng-primitives, commit 9c4c57d, has no drawer and nothing drawer-like. Its only swipe is the toast's swipe to dismiss, which is a toast trace. No ids.
- shadcn's drawer is built on vaul. Vaul is not checked out, so its tests are not listed here.
- 1.x tests of the drawer, commit 1018df53. Ids `old-drw-<n>`, in the last part.

The `-next` drawer lives in `libs/brain/drawer-next`, with its styled form in `libs/helm/drawer-next` and its browser tests in `apps/ui-e2e/src/drawer-next`. It has the root, Trigger, Portal, Backdrop, Viewport, Popup, Content, Title, Description, Close, Provider, Indent and Indent Background parts, and a nested drawer reports its height and its swipe to its parent. It has a swipe area and a virtual keyboard provider. The legacy drawer (`libs/brain/drawer`, `libs/helm/drawer`) will be replaced, so its tests carry no tags. The legacy drawer has a `direction` input and a handle that closes on a drag; it has no snap points.

Base UI's drawer is its dialog plus swipes: it runs on the dialog store, with the same trigger, handle, Close, Title, Description, Backdrop and Portal parts. Each note holds the layer and one status:

- **shared**: the note reads `shared dialog:dlg-<n>`. The drawer test checks a dialog behaviour that the dialog inventory (`libs/brain/dialog-next/parity/dialog-traces.md`) already has. A drawer built on `BrnDialog` runs the same code, so the trace counts as done when the dialog trace is done.
- **missing feature**: no spartan primitive has it. Most of these are swipes, snap points and the parts around them. A trace that a dialog test covers for dialogs, but that the drawer does differently, is here too, with a note.
- **not applicable**: the test is about React, or about a Base UI name that a new spartan drawer would not keep. These are in the last section.

Layers: **model** (events into `next()`), **tree** (the overlay tree), **browser** (real DOM). Almost every drawer test is a browser test: a swipe needs real pointer and touch events, layout and scrolling. The snap point composition is a pure step from heights to offsets, so it is a model trace.

A family (`it.each`, `describe.for`) is one line.

Five rules of a drag that no upstream test covers follow Base UI, each with a test in
`brn-drawer-threshold-release.spec.ts` (model and browser):

- A horizontal drawer with snap points stays open when the drag turned back, if the first move that took the axis was
  10px or more ahead of the travel since the turn, until the drag moves forward past the threshold again
  (`useSwipeDismiss.ts:100-124`, `669-702`). A left drawer closes all the same, unless the drag is a touch that a scroller yielded: its
  first move, without travel, already counts as one to the left (`useSwipeDismiss.ts:682-689`).
- A down or up drawer whose snap points are all invalid dismisses in both directions (`DrawerViewport.tsx:146-149`).
- A drag of such a drawer that never took its axis dismisses past 40px (`useSwipeDismiss.ts:34`, `185-188`, `446-452`).
- That threshold is fixed at the press and again when the drag takes its axis, so a popup resized during the drag does
  not move it (`useSwipeDismiss.ts:446-452`, `690`). An owned drag without snap points is measured against the size at the
  release (`DrawerViewport.tsx:433`).
- Only a down drawer resists an overdrag past its fully open edge (`DrawerViewport.tsx:300`).

None of them has a migration row: the 1.x drawer has no snap points and one distance of its own, `closeThreshold`
(`libs/brain/drawer/src/lib/brn-drawer.ts`, `brn-drawer-handle.ts`). This command replays 300,000 random drags through the
model and through Base UI's own helpers and prints the number of mismatches, 0 when it was written, with a few examples.
It leaves out fast flicks, the release of a vertical drawer with valid snap points and a popup resized during a drag:

```bash
pnpm exec esbuild .agents/handoff/helper36-engine-tests/drawer-drag-replay.ts.txt --bundle --platform=node \
  --loader:.txt=ts --tsconfig=tsconfig.base.json --log-level=error | node
```

# Base UI drawer tests

## DrawerRoot.test.tsx

Swipes and snap points are Base UI drawer features that no spartan primitive has. The handle and trigger tests are the dialog's, so they point at the dialog trace.

1. `drw-1` **exposes the attributes rendered by borrowed trigger and close parts** (browser)
   A disabled trigger and a disabled Close part get `data-disabled`; an open trigger gets `data-popup-open`. The dialog parts set the same attributes, but no drawer test can claim it until the drawer has parts.
2. `drw-2` **uses a size-based swipe threshold** (browser)
   A swipe closes the drawer once it passes a distance that depends on the popup size.
3. `drw-3` **supports detached triggers with handles** (browser; same as dialog dlg-147)
4. `drw-4` **does not re-render inactive detached triggers when the popup opens and closes** (browser; same as dialog dlg-60)
5. `drw-5` **supports imperative actions with handles** (browser; same as dialog dlg-156)
6. `drw-6` **attaches fresh root state when a handle-backed root remounts** (browser; same as dialog dlg-77)
7. `drw-7` **synchronizes trigger aria-controls with the popup id** (browser; same as dialog dlg-135)
8. `drw-8` **resets the active snap point when closing** (browser)
9. `drw-9` **resets to the default snap point when provided** (browser)
10. `drw-10` **provides event details when snap point changes** (browser)
11. `drw-11` **does not reset snap point when a close is canceled** (browser)
12. `drw-12` **honors canceled snap point changes and falls back from invalid uncontrolled values** (browser)
13. `drw-13` **normalizes invalid nested swipe progress without notifying for duplicate values** (browser)
    Ported in `brn-drawer-base-ui-nested-progress.spec.ts`: a nested drawer reports through `relayedSwipeProgress`, where upstream calls `onNestedSwipeProgressChange`; a notification is a changed input of a probe.
14. `drw-14` **throws a descriptive error when the root context is missing** (browser; same as dialog dlg-87)

### swipe to dismiss and snap points

1. `drw-15` **clears swipe-dismiss styles when swipe close is canceled** (browser)
2. `drw-16` **does not dismiss a controlled drawer via swipe when open is always true** (browser)
3. `drw-17` **does not restore snap point when a controlled swipe close is accepted by the parent** (browser)
4. `drw-18` **restores snap point and swipe offsets when swipe close is canceled** (browser)
5. `drw-19` **damps active snap point overshoot after the swipe direction is established** (browser)
6. `drw-20` **allows dragging past a snap point when snapToSequentialPoints is enabled** (browser)
7. `drw-21` **advances on a short flick with a trailing stationary sample: %s** (browser)
   Two variants.
8. `drw-22` **stays on the current snap point after repeated stationary samples** (browser)
9. `drw-23` **advances to the next snap point on fast flicks when snapToSequentialPoints is enabled** (browser)
10. `drw-24` **keeps the drawer open on low-velocity swipes near a snap point** (browser)
11. `drw-25` **keeps the drawer open when the release velocity reverses during an upward swipe** (browser)
12. `drw-26` **chooses the nearest sequential snap point on a slow drag** (browser)
13. `drw-27` **advances a sequential snap point toward dismissal** (browser)
14. `drw-28` **dismisses past the final sequential snap point** (browser)
15. `drw-29` **dismisses when a slow snap-point drag ends closer to closed** (browser)
16. `drw-30` **dismisses from upward snap points using upward velocity** (browser)
17. `drw-31` **opens from a controlled null snap point** (browser)
18. `drw-32` **dismisses from a controlled null snap point** (browser)
19. `drw-33` **keeps the first sequential snap point on a fast opening flick** (browser)
20. `drw-34` **keeps the current snap point after a sub-threshold drag** (browser)
21. `drw-35` **dismisses a non-sequential snap point when closed is nearest** (browser)
22. `drw-36` **finishes a controlled accepted dismissal while kept mounted** (browser)
23. `drw-37` **restores a snap point when a controlled parent rejects dismissal** (browser)
24. `drw-38` **closes an uncontrolled drawer after a slow long drag** (browser)

### CloseWatcher

A close request from the browser's `CloseWatcher` (the Android back gesture) closes the drawer. No spartan overlay listens to `CloseWatcher`.

1. `drw-39` **closes when the watcher requests a close** (browser)
   The popover engine owns the watcher (`BrnPopoverCloseWatch`); the drawer asks for it on Android only, as Base UI does (`root/DrawerRoot.tsx:432-446`).
2. `drw-40` **keeps the same watcher active when a cancelable close request is canceled** (browser)
3. `drw-41` **closes on a close request that cannot be prevented even if onOpenChange cancels it** (browser)
4. `drw-42` **steps through content on back presses until one cannot be prevented (controlled: %s)** (browser)
   Two variants.
5. `drw-43` **destroys the watcher on unmount** (browser)

## DrawerSnapPoints.test.tsx

Base UI reads the resolved snap points from a hook. Resolving them is a pure step from heights to offsets, so these are model traces.

1. `drw-44` **resolves supported units, filters invalid values, clamps heights, and keeps the last duplicate** (model)
2. `drw-45` **compares a height only with the later snap points that were kept** (model)
3. `drw-46` **uses fractional and pixel snap points and resolves null or invalid active values as closed** (model)
4. `drw-47` **produces no resolved snap point when the list is empty** (model)
5. `drw-48` **resolves a single snap point without a deduplication pass** (model)

## useDrawerSnapPoints.test.ts

The unit tests of the two snap point helpers: the damping of a drag past the open edge, and the closest snap point. Both are pure, so these are model traces.

### getSnapPointSwipeMovement

1. `drw-282` **returns the raw movement when the drag does not overshoot the open edge** (model)
2. `drw-283` **returns the raw movement at the open edge (nextOffset === 0)** (model)
3. `drw-284` **damps the movement with a square root once the drag overshoots the open edge** (model)

### closestSnapPointIndex

1. `drw-285` **returns the closest value and keeps the first value on ties** (model)
2. `drw-286` **returns -1 when there are no values** (model)

## DrawerProvider.test.tsx

The provider tracks every open drawer so that `Drawer.Indent` and `Drawer.IndentBackground` can scale the page behind them. Spartan has none of the three parts.

1. `drw-49` **stays active until every open drawer is closed or removed** (browser)
2. `drw-50` **ignores redundant registry updates without disturbing active state** (browser)
3. `drw-51` **releases closed drawers once they are removed** (browser)
   Base UI forces garbage collection, so it runs only in jsdom. Ported twice: the nesting model keeps no reference to a removed drawer, and in the browser `brn-drawer-base-ui-provider-release.spec.ts` forces garbage collection over CDP and finds every drawer collected.
4. `drw-52` **synchronizes and restores visual state on Drawer.Indent** (browser)
5. `drw-53` **allows indent parts to render without a provider** (browser)

## DrawerPopup.test.tsx

1. `drw-54` **warns in development when not rendered within a viewport** (browser)
2. `drw-55` **defaults initial focus to the popup element** (browser)
   The drawer focuses its popup, not the first tabbable element as the dialog does. `[initialFocus]="true"` restores the 1.x focus (migration row `drawer-1x:initial-focus-popup`).
3. `drw-56` **leaves focus on the trigger when initial focus is disabled** (browser; same as dialog dlg-170)

### composite key propagation (dialogPopupKeyTests), added in v1.10.0

Added upstream in v1.10.0 (64e6cdf, #6426): `packages/react/test/dialogPopupKeyTests.tsx`, called from DrawerPopup.test.tsx and DialogPopup.test.tsx.

1. `drw-287` **lets document listeners receive navigation keys when $name** (browser)
   Two variants: standalone, and under a Menu.Root with no open menu (menu-next's `brnMenu`).
2. `drw-288` **keeps focus in a popup portaled $name the toolbar** (browser)
   Two variants: portaled outside and inside a toolbar, a `composite-next` root here. `BrnDialogPopup`, which the drawer
   popup hosts, stops the composite keys inside a composite root (`dialog/popup/useDialogPopupKeyDown.ts:8-21`).
3. `drw-289` **keeps the parent submenu open when ArrowLeft is pressed in the popup** (browser)

### prop: id

1. `drw-58` **sets a custom id that the trigger controls** (browser; same as dialog dlg-138)
2. `drw-59` **keeps the generated id when undefined** (browser; same as dialog dlg-90)

### size and nested drawers

1. `drw-60` **applies a negative snap point offset to upward drawers** (browser)
2. `drw-61` **keeps the last measured popup height while nested content stretches it** (browser)
3. `drw-62` **ignores a queued measurement after the popup unmounts** (browser)
   A measurement queued before the popup unmounted is ignored, so the drawer keeps the popup unmounted; Base UI checks only that it does not throw.
4. `drw-63` **includes border size in frontmost height CSS variable for nested drawers** (browser)
5. `drw-64` **keeps the parent nested state when a closed handle-backed nested drawer mounts** (browser)
   The drawer counts nested drawers only. The dialog trace dlg-66 is the same case for dialogs.
6. `drw-65` **does not treat dialogs inside nested drawers as nested drawers** (browser)
7. `drw-66` **does not treat alert dialogs inside nested drawers as nested drawers** (browser)
8. `drw-67` **clears parent nested drawer state as soon as a nested drawer closes** (browser)
9. `drw-68` **clears parent nested drawer state when a nested drawer starts closing before unmount** (browser)
10. `drw-69` **keeps a fixed height applied while a nested drawer closes** (browser)
11. `drw-70` **restores a fixed height before nested state when reopening a nested drawer** (browser)

## DrawerContent.test.tsx

1. `drw-71` **does not add public swipe-ignore attributes** (browser)
   `Drawer.Content` marks text that a mouse can select without starting a swipe, without the public ignore attribute.

## DrawerIndent.test.tsx

1. `drw-72` **sets data-active when any drawer is open** (browser)

## DrawerIndentBackground.test.tsx

1. `drw-73` **sets data-active when any drawer is open** (browser)

## DrawerSwipeArea.test.tsx

The swipe area is an element at the edge of the page that opens the drawer when swiped.

How a swipe is tracked follows Base UI. The tests are in `brn-drawer-swipe-area-tracking.spec.ts`,
`brn-drawer-swipe-area-sharing.spec.ts`, `brn-drawer-swipe-area-cancel.spec.ts` and the transition table of the swipe area:

- The swipe opens at 1px (`DrawerSwipeArea.tsx:339`) and takes its direction from the longer axis, looked at again on
  every move until it is the opening one (`useSwipeDismiss.ts:680-691`).
- A touch that starts over a cross-axis scroller, or over an ignore marker for that axis, waits: from 6px along the swipe
  axis it is a swipe, and from 6px across it, leading by more than 2px, it is the browser's for good
  (`useSwipeDismiss.ts:509-542`, `1197-1229`). A touch over a scroller of the swipe axis waits for its edge
  (`useSwipeDismiss.ts:550-599`). Until then the area is not swiping (`useSwipeDismiss.ts:1185-1190`).
- A second finger restarts the swipe (`useSwipeDismiss.ts:601-633`, `DrawerSwipeArea.tsx:316-323`), and the end of any
  finger ends it (`useSwipeDismiss.ts:756`, `1046-1047`), so the drawer that the first finger opened stays open. Where the
  second finger would have to wait, the running swipe goes on instead and is decided as usual.
- A press that still waits ends when something else opens the drawer, also when the drawer closes again before the next
  move (`DrawerSwipeArea.tsx:138`, `388-397`).
- A move with two fingers does not swipe, but the scroll edge is judged from where it ended (`useSwipeDismiss.ts:960-963`).
- Every area of a drawer has a gesture of its own, as every area of Base UI has its own `useSwipeDismiss`. The area that
  moved the popup last shows where it is.
- The popup follows a swipe from 1px on and stays where it was before that (`DrawerSwipeArea.tsx`, `onProgress`).
- A press on a button, link, field or label inside the area waits until the point is beside it (`useSwipeDismiss.ts:41`,
  `418-421`, `619-632`, `882-930`). A touch then keeps the travel since the press, a mouse swipe starts where it left the
  control and captures the pointer only then. A prevented move ends the wait of a mouse (`useSwipeDismiss.ts:883-889`).
- A release and a cancel are decided from the last move (`useSwipeDismiss.ts:761-764`). A move without a held button is
  a move and then a release (`useSwipeDismiss.ts:869-879`, `937-943`), so a short one opens the drawer and closes it.
- Any finger of an area drives its touch swipe, as in Base UI.

Recorded difference: a mouse and a pen are told apart by their id, where Base UI takes the move and the end of either
(`useSwipeDismiss.ts:756`, `844`). The test is in `brn-drawer-swipe-area-sharing.spec.ts`.

These commands replay random gestures through Base UI's own `DrawerSwipeArea` and through the model, with 0 mismatches for
one finger, two fingers on one area or on two, a finger outside the area, an area disabled meanwhile and a control inside
the area when they were written. `BASE_UI_DIR` is a checkout of Base UI at the pinned commit. Not covered: three fingers.
Known to differ: a drawer that something else opens and closes during a running swipe, and a parent that refuses the
opening of a swipe whose only move no longer holds the button. With a touch and a mouse swiping two areas at once, the
end of one shows the popup where the other has it, where Base UI lets it settle open until the other one moves again
(`DrawerSwipeArea.tsx`, `clearSwipeStyles`).

```bash
export BASE_UI_DIR=../base-ui OUT=/tmp/swipe-area-replay.mjs
node --input-type=module < .agents/handoff/helper36-engine-tests/swipe-area-replay/build.mjs.txt
OPT='{"n":200000,"two":true,"ctl":true}' node $OUT
```

1. `drw-74` **opens the drawer when swiped in the open direction** (browser)
2. `drw-75` **does not open when the swipe direction never locks to the open direction** (browser)
3. `drw-76` **prevents default pointer down for non-touch swipes** (browser)
4. `drw-77` **does not open the drawer when disabled** (browser)
5. `drw-78` **respects custom swipeDirection** (browser)
6. `drw-79` **synchronizes overshoot styles across the popup, backdrop, and provider indent** (browser)
7. `drw-80` **opens from the rendered transform distance in either horizontal direction** (browser)
8. `drw-81` **omits frontmost height when an opening drawer has no measured height** (browser)
9. `drw-82` **does not apply or close swipe state when a controlled parent rejects opening** (browser)
10. `drw-83` **cancels an active opening gesture when the swipe area becomes disabled** (browser)
11. `drw-84` **keeps the drawer open when the release click follows a mid-gesture disable** (browser)
12. `drw-85` **does not prevent a non-cancelable pointer start** (browser)
13. `drw-86` **ignores compatibility touch pointer gestures with real displacement** (browser)
14. `drw-87` **follows a swipe area id change** (browser)
15. `drw-88` **opens the drawer when swiped with touch events** (browser)
16. `drw-89` **applies data-swiping during an active swipe gesture** (browser)
17. `drw-90` **re-enables outside press dismissal after opening by swipe** (browser)
18. `drw-91` **re-enables outside press dismissal for a touch outside press after opening by swipe** (browser)
19. `drw-92` **does not dismiss from the $pointerType/$input click synthesized by the swipe-open release** (browser)
    Three variants: mouse, pen and touch.
20. `drw-93` **suppresses a trusted release click that arrives without a preceding pointerdown** (browser)
21. `drw-94` **allows a later click-only activation to dismiss after a swipe** (browser)
22. `drw-95` **allows a later pointerless virtual click to dismiss when the release has no click** (browser)
23. `drw-96` **re-enables outside press dismissal after an interrupted swipe-open gesture** (browser)
24. `drw-97` **re-enables outside press dismissal after a context menu interrupts swipe-open** (browser)
25. `drw-98` **uses a size-based swipe threshold by default** (browser)
26. `drw-99` **keeps the swipe-area movement on the popup when re-grabbed during close** (browser)
27. `drw-100` **opens on a quick flick whose only move is already released (buttons: 0)** (browser)
28. `drw-101` **commits a released-move quick flick exactly once when a real pointerup trails it** (browser)
29. `drw-102` **opens on a quick flick that lands its whole travel in a single touch move** (browser)
30. `drw-103` **does not open on an in-place press-release without movement** (browser)
31. `drw-104` **does not open a horizontal drawer on a stationary pointer move** (browser)

### added in v1.10.0

1. `drw-290` **opens on a single $name touch move flick inside a cross-axis scroll container** (browser)
   Two variants: cancelable and non-cancelable. Added upstream in v1.10.0 (7f8b45f, #6461).
2. `drw-291` **keeps the velocity of a single touch move flick inside $name** (browser)
   Two variants: a cross-axis scroll container and a scroll container at its edge. Added upstream in v1.10.0 (6dbf158, #6548).
3. `drw-292` **$name on a flick in a scroll container with dir="$dir"** (browser)
   Eleven variants: right-to-left, fractional and reversed-row scroll edges. Added upstream in v1.10.0 (b6f173d, #6559). A touch on a swipe-axis scroller opens only once a move toward the open direction finds the scroller at its start edge; the edge test is shared with the viewport.

## DrawerViewport.test.tsx

The viewport takes the pointer and touch input of a swipe to dismiss: where a swipe may start, when it yields to scrolling, and what it leaves behind. `data-base-ui-swipe-ignore` is Base UI's attribute; ours would have its own name.

### starting a swipe

1. `drw-105` **registers the non-passive document touchmove listener only while open** (browser)
   Recorded difference: the one listener is on the window, in the capture phase, which runs before the document's. zone.js merges the capture listeners of one target into one native listener, and the overlay tree's passive capture listener on the document would make it passive.
2. `drw-106` **clears text selection on swipe start** (browser)
3. `drw-107` **preserves text selection outside the popup when a swipe starts** (browser)
4. `drw-108` **does not clear text selection on touch swipe start** (browser)
5. `drw-109` **starts touch swipes from interactive elements** (browser)
   Like Base UI, `data-swiping` is set when the swipe starts (the touchstart or press), before any move; a touch on a cross-axis target starts at the move that claims the drawer axis.
6. `drw-110` **uses shadow-root hit testing for touch swipe targets** (browser)
7. `drw-111` **starts a swipe inside a shadow root using real hit testing** (browser)
8. `drw-112` **clears the backdrop data-swiping attribute when the drawer unmounts mid-swipe** (browser)
   Angular does not run host bindings on a destroyed view, so no model value can clear the attribute. The backdrop removes `data-swiping` in its `DestroyRef`, as Base UI's unmount cleanup does; the owner allowed this one cleanup over the earlier explicit-state review. The port removes the drawer with an `@if`.
9. `drw-113` **uses the event target for non-keyboard touch scroll arbitration** (browser)
10. `drw-114` **scrolls instead of swiping when a touch drag starts on an SVG inside scrolled content** (browser)
11. `drw-115` **does not start a mouse drag swipe from an SVG inside scrollable content** (browser)
12. `drw-116` **dismisses with a touch swipe down that starts on an SVG inside a top-edge scroll container** (browser)
13. `drw-117` **allows clicks on non-interactive elements without data-base-ui-swipe-ignore** (browser)
14. `drw-118` **does not start touch swipes from elements with data-base-ui-swipe-ignore** (browser)

### data-base-ui-swipe-ignore axis values

1. `drw-119` **ignores %s touch swipes from elements with the drawer axis value "%s"** (browser)
   Two variants: down and right.
2. `drw-120` **hands cross-axis drags in %s drawers to elements with the value "%s"** (browser)
   Two variants.
3. `drw-121` **does not swipe or settle snap points while a %s cross-axis target handles the drag** (browser)
   Two variants: marked and scrollable.
4. `drw-122` **still swipes %s drawers from elements with the cross-axis value "%s"** (browser)
   Two variants.
5. `drw-123` **keeps an ancestor that ignores all directions in effect over a nested axis value** (browser)

### scrolling and swiping

1. `drw-124` **does not prevent native touch scrolling in portaled descendants** (browser)
   Ours portals a popover-next popup out of the drawer content. A DOM portal keeps its touches away from the viewport, where Base UI's React portal bubbles them to it and checks the target; with the popup rendered inline the move is prevented and the test fails.
2. `drw-125` **allows touch gestures on a portaled combobox popup without starting drawer swipe** (browser)
   Ported with combobox-next (`brn-drawer-base-ui-viewport-combobox.spec.ts`). Upstream sends pointer events only and looks after the release; the port repeats the gesture as touch events and also looks before the release, because the drawer swipes on touch events.
3. `drw-126` **does not start non-touch swipes from Drawer.Content** (browser)
4. `drw-127` **does not jump when touch starts outside the popup and then enters it** (browser)
   Like Base UI, a touch that starts outside the popup re-tests the start guard on each move and starts at the first point inside it. Its scroll containers come from the touchstart target outside the popup, so the swipe starts with no scroller, as Base UI's touch gesture has no scroll target there; a text selection keeps it from starting.
5. `drw-128` **dismisses when touch starts outside the popup, then continues swiping down inside it** (browser)
6. `drw-129` **treats pen interactions on Drawer.Content as non-touch swipes** (browser)
   As in Base UI, the touchstart that follows a pen press in the viewport is ignored.
7. `drw-130` **does not mark nested drawers as swiping until movement passes the threshold** (browser)
8. `drw-131` **clears nested swiping when a nested drawer swipe is reversed before release** (browser)
9. `drw-132` **prevents touchmove at scroll top when swiping down on scrollable content** (browser)
10. `drw-133` **prevents touchmove at scroll bottom when swiping up on scrollable content** (browser)
11. `drw-134` **prevents touchmove when a scrollable ancestor wraps the popup at the top** (browser)
12. `drw-135` **starts a swipe away from the page scroll edge when the body is a scroll container** (browser)
13. `drw-136` **prevents touchmove when there is no scroll container** (browser)
14. `drw-137` **does not block touchmove on native range inputs** (browser)
15. `drw-138` **does not block touchmove on slider thumb range inputs** (browser)
16. `drw-139` **does not start swiping when adjusting input selection handles** (browser)
17. `drw-140` **does not start swiping when adjusting textarea selection handles** (browser)
18. `drw-141` **does not start swiping when adjusting contenteditable selection handles** (browser)
19. `drw-142` **does not start swiping when adjusting regular text selection handles** (browser)
20. `drw-143` **allows touchmove when scrolling down from scroll top** (browser)
21. `drw-144` **does not start an opposite-direction swipe from scroll bottom for down drawers with snap points** (browser)
22. `drw-145` **keeps damped snap-point styles when a duplicate-coordinate pointermove arrives** (browser)
23. `drw-146` **does not start an opposite-direction swipe from scroll right edge for right drawers** (browser)
24. `drw-147` **starts swipe-to-dismiss after a scrollable container reaches the dismiss edge** (browser)
25. `drw-148` **dismisses from a top-edge scroll container with a touch swipe down** (browser)
26. `drw-149` **dismisses from a bottom-edge scroll container with a touch swipe up** (browser)
27. `drw-150` **dismisses from a left-edge horizontal scroll container with a touch swipe right** (browser)
28. `drw-151` **dismisses from a right-edge horizontal scroll container with a touch swipe left** (browser)
29. `drw-152` **expands a collapsed sheet when the first move from a %s leaves the popup** (browser)
    Three variants at v1.10.0: an HTML scroller, an SVG scroller and a cross-axis ignore marker.
30. `drw-153` **allows horizontal swipe dismiss from a vertical scroll container** (browser)
31. `drw-154` **does not prevent a sub-slop first touchmove over cross-axis scrollable content** (browser)
32. `drw-155` **claims the gesture once the drawer axis passes the slop over cross-axis scrollable content** (browser)
33. `drw-156` **yields the gesture when the browser commits to a native cross-axis scroll** (browser)
34. `drw-157` **keeps tracking the finger when a claimed drag returns inside the slop** (browser)
35. `drw-158` **keeps driving a claimed drag through a non-cancelable touchmove** (browser)
36. `drw-159` **does not lock vertical swipe after minor cross-axis jitter in down drawers** (browser)
37. `drw-160` **does not hijack cross-axis gestures from mixed-axis scroll containers** (browser)
38. `drw-161` **does not block vertical scrolling in right drawers when only vertical overflow exists** (browser)
39. `drw-162` **does not block vertical scrolling in left drawers when only vertical overflow exists** (browser)
40. `drw-163` **does not block horizontal scrolling in down drawers when only horizontal overflow exists** (browser)
41. `drw-164` **does not block horizontal scrolling in up drawers when only horizontal overflow exists** (browser)
42. `drw-165` **toggles data-swiping on the backdrop while swiping** (browser)
43. `drw-166` **cancels pointer drags and ignores compatibility touch pointer cancellation** (browser)
44. `drw-167` **ignores touchstart when there is no active touch** (browser)

### snap points

1. `drw-168` **uses regular horizontal dismissal when snap points are configured** (browser)
2. `drw-169` **does not dismiss from a fast swipe that was never attributed to the snap point axis** (browser)
3. `drw-170` **navigates snap points from a drag that was never attributed to the swipe axis** (browser)
4. `drw-171` **clears nested swipe state after an unattributed snap point gesture** (browser)
5. `drw-172` **clears nested swipe state after an attributed drag settles on a snap point** (browser)
6. `drw-173` **does not dismiss from an unattributed fast swipe with snapToSequentialPoints** (browser)
7. `drw-174` **does not start swipe dismissal when closing the snap point is canceled** (browser)
8. `drw-175` **settles on the nearest snap point when an unattributed drag ends past the last snap point** (browser)
9. `drw-176` **settles on the nearest snap point when an unattributed drag ends past the last snap point with snapToSequentialPoints** (browser)
10. `drw-177` **keeps the resting snap point progress when a press never starts a swipe** (browser)
11. `drw-178` **does not resolve snap points before the popup has a measurable height** (browser)
12. `drw-179` **falls back to regular dismissal when all snap points are invalid** (browser)

### ending and cleaning up a swipe

1. `drw-180` **ends swipe drag when the primary mouse button is released mid-gesture** (browser)
2. `drw-181` **ignores swipe input until a popup is mounted** (browser)
3. `drw-182` **cleans up when the popup unmounts during an active swipe** (browser)
4. `drw-183` **does not start pointer swipes while a closed drawer remains mounted** (browser)
5. `drw-184` **clears a selection whose endpoints are popup elements** (browser)
6. `drw-185` **preserves an expanded touch selection whose focus endpoint is in the popup** (browser)
7. `drw-186` **falls back to the viewport when a touch event has no element target** (browser)
8. `drw-187` **ignores compatibility touch pointer gestures with real displacement** (browser)
9. `drw-188` **publishes and clears swipe progress through Drawer.Provider** (browser)
10. `drw-189` **leaves pinch-zoom touchmove to the browser** (browser)
    Upstream does not stub the hit test, so its touch at (0, 100) lands outside the unstyled popup and starts no swipe. The port keeps the real hit test and starts at (0, 250), below its 200px popup, for the same reason; a touch on the popup would start a swipe and set `data-swiping`, as `drw-109` shows.
11. `drw-190` **prevents page scrolling for a non-overflowing touch scroll container** (browser)
12. `drw-191` **keeps a claimed scroll-edge swipe moving through non-cancelable events** (browser)
13. `drw-192` **does not claim a stationary touch in overflowing content** (browser)

### added in v1.10.0

1. `drw-293` **does not start a $pointerType swipe when dragging from a portaled descendant onto the drawer** (browser)
   Two variants: mouse and pen. Added upstream in v1.10.0 (c696101, #6450). As in `drw-124`, ours portals a popover-next popup out of the drawer content: a DOM portal keeps its pointerdown away from the viewport, where Base UI's React portal bubbles it there. With the popup moved inside the drawer popup the swipe starts and the test fails.
2. `drw-294` **does not ignore a touch swipe on the drawer after a pen pointerdown in a portaled descendant** (browser)
   Added upstream in v1.10.0 (c696101, #6450). Upstream's portaled node is a React portal, whose pointerdown bubbles to the viewport through the React tree; a DOM node outside the drawer never reaches the viewport, so the port presses a plain element in `body` and asserts that the touchstart on the popup starts the swipe.
3. `drw-295` **dismisses from a top-edge scroll container on a fast flick after a held press** (browser)
   Added upstream in v1.10.0 (6dbf158, #6548).

## DrawerVirtualKeyboardProvider.test.tsx

The virtual keyboard provider keeps a focused field in a drawer visible above the software keyboard on phones. Every test runs in a real browser with a mocked visual viewport. Ours is `brnDrawerVirtualKeyboardProvider` with its own model (`model/brn-drawer-keyboard*.ts`); Base UI's `platform.os.android` mock is a stubbed `navigator.userAgent`.

### keyboard inset and scroll slack

1. `drw-193` **compensates for keyboard overlap without adding extra spacing and centers the focused input** (browser)
2. `drw-194` **tops the scroll container padding up to the visibility margin below the overlap** (browser)
3. `drw-195` **adds scroll slack to a light-DOM scroller for an input inside a shadow root** (browser)
4. `drw-196` **adds keyboard scroll slack to a potential scroll ancestor for textareas** (browser)
5. `drw-197` **adds keyboard scroll slack to the scroll container, not an overflowing textarea** (browser)
6. `drw-198` **sets the keyboard inset CSS variable for a focused input without a scroll target** (browser)
7. `drw-199` **captures focusin targets through a shadow root** (browser)
8. `drw-200` **keeps the keyboard inset when focus moves directly to another keyboard input** (browser)
9. `drw-201` **does not add keyboard scroll slack by default** (browser)
10. `drw-202` **restores keyboard scroll slack when the drawer closes** (browser)
11. `drw-203` **releases keyboard inset and scroll slack after focus leaves the field (pointerdown: %s)** (browser)
    Two variants.
12. `drw-204` **activates an item on the first tap while the keyboard is open** (browser)
13. `drw-205` **does not add keyboard scroll slack while pinch-zoomed** (browser)

### taps on fields

1. `drw-206` **focuses an unfocused keyboard input on touchend without page scroll** (browser)
2. `drw-207` **preserves native taps on picker inputs** (browser)
3. `drw-208` **preserves native taps that lift over a neighboring interactive element** (browser)
4. `drw-209` **resolves the lift point through the shadow root when the drawer renders in one** (browser)
5. `drw-210` **preserves native taps on disabled inputs** (browser)
6. `drw-211` **preserves native taps on disabled textareas** (browser)
7. `drw-212` **preserves native taps on a disabled labelled control** (browser)
8. `drw-213` **focuses a keyboard input with data-base-ui-swipe-ignore without starting drawer swipe** (browser)
9. `drw-214` **does not focus a keyboard input on touchend without touchstart** (browser)
10. `drw-215` **does not focus a keyboard input after touchcancel** (browser)
11. `drw-216` **does not focus a keyboard input while a nested drawer is open** (browser)
12. `drw-217` **preserves native taps on an already-focused keyboard input** (browser)
13. `drw-218` **refocuses an already-focused keyboard input when the keyboard viewport is closed** (browser)
14. `drw-219` **preserves native taps on an already-focused keyboard input on Android when no keyboard is detected** (browser)
15. `drw-220` **refocuses a tapped input after focus moves from another input while the keyboard is closed** (browser)

### aligning the focused field

1. `drw-221` **overrides the incoming field geometry when focus moves without a tap while the keyboard is open** (browser)
2. `drw-222` **centers a field focused without a tap inside the scrollable body** (browser)
3. `drw-223` **does not restart a progressing or settled reduced-motion alignment scroll** (browser)
4. `drw-224` **re-issues the alignment scroll when a delayed realign pass finds it stalled** (browser)
5. `drw-225` **stops pending realignment once the user starts scrolling while geometry is changing** (browser)
6. `drw-226` **clears keyboard state when a tapped input redirects focus away** (browser)
7. `drw-227` **clears keyboard state when a tapped input blurs itself** (browser)
8. `drw-228` **defers the alignment scroll until the destination stops moving** (browser)
9. `drw-229` **eventually aligns when geometry never settles** (browser)
10. `drw-230` **realigns a tapped field in the scrollable body when the keyboard is already open for a field outside it** (browser)
11. `drw-231` **does not blur and re-focus for focus changes while the keyboard is closed** (browser)
12. `drw-232` **restores the page scroll position when a modal drawer page scrolls while the keyboard is open** (browser)
13. `drw-233` **does not restore the page scroll position for a non-modal drawer** (browser)
14. `drw-234` **does not treat a small visual viewport reduction as the software keyboard** (browser)
15. `drw-235` **computes the keyboard inset from a non-zero visual viewport offset** (browser)
16. `drw-236` **preserves preventScroll after activating an %s label with no input focused** (browser)
    Two variants: explicit and implicit label.
17. `drw-237` **preserves a focus change from a label click handler** (browser)
18. `drw-238` **focuses a contentEditable element on touchend** (browser)
19. `drw-239` **focuses the editing host when tapping a nested element inside a contentEditable** (browser)
20. `drw-240` **probes nearby points to resolve a keyboard input retargeted on touchend** (browser)
21. `drw-241` **does not focus a keyboard input when the touch moves past the tap threshold** (browser)
22. `drw-242` **restores the previous scroll slack when focus moves to a different scroll container** (browser)
23. `drw-243` **does not steal a tap that lands on an interactive element near a keyboard input** (browser)
24. `drw-244` **preserves native taps on keyboard inputs while pinch-zoomed** (browser)
25. `drw-245` **restores slack from a removed scroll container before adjusting a new one** (browser)
26. `drw-246` **clears inset and slack when the focused field is removed** (browser)
27. `drw-247` **captures an initially focused input without attempting an unnecessary page restore** (browser)
28. `drw-248` **ignores a directly captured touch target while a closed drawer remains mounted** (browser)
29. `drw-249` **does not focus a lift-point target outside the drawer** (browser)
30. `drw-250` **falls back to the touch target when point lookup misses** (browser)
31. `drw-251` **uses the remaining touch and MouseEvent fallback for keyboard taps** (browser)
32. `drw-252` **ignores a keyboard tap whose native target is not an element** (browser)
33. `drw-253` **ignores touchend without a lift coordinate** (browser)
34. `drw-254` **does not align inputs when visualViewport is unavailable** (browser)

### layout viewport resized for the keyboard (Chrome on iOS)

1. `drw-255` **applies no keyboard inset or slack when the small viewport follows the keyboard** (browser)
2. `drw-256` **aligns the focused field once the layout viewport has shrunk to the visual viewport** (browser)
3. `drw-257` **scrolls the focused field once the layout viewport reaches the visual viewport** (browser)
4. `drw-258` **waits for the layout viewport to grow to a shorter keyboard before scrolling** (browser)
5. `drw-259` **does not treat a plain resize of both viewports as the software keyboard** (browser)
6. `drw-260` **clears the keyboard inset and slack once the layout viewport catches up with the visual viewport** (browser)
7. `drw-261` **preserves native taps while the keyboard is open and refocuses once it closes** (browser)

### alignment on Android

1. `drw-262` **$name: where a visible or covered field ends up** (browser)
   Six variants: on Android a field is left in place or revealed by the least distance; elsewhere it is centered.
2. `drw-263` **re-issues a canceled alignment scroll within a few frames** (browser)
3. `drw-264` **$name: a keyboard that shrinks the layout viewport** (browser)
   Two variants: revealed on Android, not taken for the keyboard elsewhere.
4. `drw-265` **$name: scroll slack for a small overlap** (browser)
   Two variants: none below a pixel, some above.
5. `drw-266` **does not treat a rotation as the keyboard on Android** (browser)

## Not applicable

1. `drw-267` **reports and unregisters $label before passive effects** (react-only: DrawerRoot.test.tsx, three variants that check the order of React layout and passive effects, in Strict Mode and with the React 17 `useId` fallback)
2. `drw-268` **describeConformance in DrawerPopup.test.tsx** (react-only: DrawerPopup.test.tsx, ref type and render prop)
3. `drw-269` **warns without relying on React owner-stack support** (react-only: DrawerPopup.test.tsx, React owner stacks)
4. `drw-270` **does not throw when a popup render function produces no element** (react-only: DrawerPopup.test.tsx, render prop)
5. `drw-271` **reports nested presence and frontmost height before passive effects** (react-only: DrawerPopup.test.tsx, the order of React layout and passive effects)
6. `drw-272` **describeConformance in DrawerContent.test.tsx** (react-only: DrawerContent.test.tsx, ref type and render prop)
7. `drw-273` **describeConformance in DrawerSwipeArea.test.tsx** (react-only: DrawerSwipeArea.test.tsx, ref type and render prop)
8. `drw-274` **works before a generated swipe area id is available** (react-only: DrawerSwipeArea.test.tsx, the React 17 `useId` fallback, which has no id on the first render)
9. `drw-275` **registers the swipe area once a generated id becomes available** (react-only: DrawerSwipeArea.test.tsx, as the trace before)
10. `drw-276` **describeConformance in DrawerViewport.test.tsx** (react-only: DrawerViewport.test.tsx, ref type and render prop)
11. `drw-277` **still allows touch swipes from elements with legacy data-swipe-ignore** (not applicable: DrawerViewport.test.tsx, an older Base UI attribute name kept for Base UI users; a new spartan drawer has no old name to keep)
12. `drw-278` **publishes resting snap progress before descendant layout effects** (react-only: DrawerViewport.test.tsx, the order of React layout and passive effects)
13. `drw-279` **clears kept-mounted swipe state before descendant layout effects on reopen** (react-only: DrawerViewport.test.tsx, the order of React layout and passive effects)
14. `drw-280` **clears nested progress before descendant layout effects when the child closes** (react-only: DrawerViewport.test.tsx, the order of React layout and passive effects)
15. `drw-281` **clears provider and backdrop swipe state during layout teardown** (react-only: DrawerViewport.test.tsx, the order of React layout and passive effects on unmount)

## 1.x

Every 1.x test of the drawer, once, under its spec file, with its title word for word. The drawer is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

<!-- prettier-ignore -->
### libs/helm/drawer/src/lib/__tests__/hlm-drawer.spec.ts

1. `old-drw-1` **opens with content and a (modal) backdrop, and closes via the close button** (browser)
2. `old-drw-2` **closes on Escape** (browser)
3. `old-drw-3` **anchors to the bottom edge by default** (browser)
4. `old-drw-4` **anchors to the right edge when direction="right"** (browser)
5. `old-drw-5` **anchors to the left edge when direction="left"** (browser)
6. `old-drw-6` **anchors to the top edge when direction="top"** (browser)
7. `old-drw-7` **uses the nested drawer direction instead of the parent drawer direction** (browser)

# Message scroller traces

The inventory of `message-scroller-next`, the rewrite of the message scroller
(`libs/brain/message-scroller-next`, `libs/helm/message-scroller-next`). The 1.x message scroller
(`libs/brain/message-scroller`, `libs/helm/message-scroller`) stays unchanged. It is scored against:

- shadcn third-party lib @shadcn/react, ids `msc-<n>`: repository `shadcn-ui/ui`, path
  `packages/react/src/message-scroller`, commit b37b8de86abf8da35698ac8a0249118959330ed6 (b37b8de). Every port is
  taken from this commit.
- 1.x tests of the message scroller, commit af317737. Ids `old-msc-<n>`, in the last part.
- Our own traces of behaviour shadcn has without a test. Ids `ng-msc-<n>`, under Own.

Base UI (v1.10.0, commit 37df60d) and ng-primitives (commit 9c4c57d) have no message scroller, so no Base UI or
ng-primitives tests are listed. The 1.x message scroller is a port of the shadcn React package; its geometry spec is
the shadcn `geometry.test.ts` plus its own cases, and its README names `@shadcn/react/message-scroller` as the source.
shadcn's own message scroller is the upstream here, so its tests score in the `shadcn third-party lib` column.

Layers: a **model** trace needs a test under `src/lib/model/` (the pure update and the geometry on a measurement);
a **browser** trace needs a test of the directives in Chromium; a **server** trace needs a `.server.spec.ts`.
The shadcn `geometry.test.ts` cases read stubbed client rects; in the rewrite the same arithmetic runs on a
measurement in the model, so they are model traces. The five 1.x geometry cases that are about reading the DOM
(the spacer is left out, client rects become content offsets, gap and padding come from computed style) are browser
traces of the measurement, and so is the shadcn case `msc-8`, which is the same test as `old-msc-19`.

`data-pending-scroll` is built as shadcn has it, although 1.x never had it: Root and Viewport carry it while the opening
position of an `end` or `last-anchor` transcript is pending, also in the server HTML, and lose it once the position
applies, on `scrollToMessage`, or when the transcript mounts empty (`msc-20` to `msc-26`, `msc-60`, `msc-61`).

The room below an anchored turn drains once the reader has scrolled away from it, as in shadcn's
`drainReleasedSpacer` (`use-message-scroller-controller.ts`): `msc-34`, `msc-35`, `msc-74`. 1.x kept the room and
followed again at its bottom; `releasedRoom="keep"` restores that (migration row
`message-scroller-1x.json` `released-room-drains`). `msc-74` holds only while the scroll to the end from the opening still
counts as automatic (180 ms), as in shadcn, so its port stops that timer. `msc-34` and `msc-35` need that time to be
over once the reader reaches the real bottom, so their ports hold the timer and end it before the turn arrives (shadcn's
clock ends it around the reader's first scroll). `msc-37` lets the follow scroll start just before that time ends and
reads `data-autoscrolling` after it, as shadcn's clock does, so only the follow scroll, which starts its own 180 ms, can
keep the attribute on.

The performance tests (`msc-88` to `msc-93`) keep shadcn's sizes and limits. Its `getMessageScrollerScrollable` is our
measurement plus the edges computed from it. Its React commit is a change detection pass; the scroller answers a growing
reply in an animation frame, so `msc-91` adds the time of the frame callbacks to the commit.

Status: `react-only` is about React's StrictMode or memo.

## shadcn message scroller tests

### geometry.test.ts

1. `msc-1` **aligns to start by subtracting content padding and margin** (model)
   packages/react/src/message-scroller/geometry.test.ts:155 (describe "getElementScrollTop").
2. `msc-2` **centers the element within the padded inset** (model)
   packages/react/src/message-scroller/geometry.test.ts:177 (describe "getElementScrollTop").
3. `msc-3` **aligns to end against the viewport bottom** (model)
   packages/react/src/message-scroller/geometry.test.ts:200 (describe "getElementScrollTop").
4. `msc-4` **returns the current scrollTop when nearest and already visible** (model)
   packages/react/src/message-scroller/geometry.test.ts:223 (describe "getElementScrollTop").
5. `msc-5` **scrolls up to reveal an element above the viewport when nearest** (model)
   packages/react/src/message-scroller/geometry.test.ts:247 (describe "getElementScrollTop").
6. `msc-6` **returns padding sum when there are no items** (model)
   packages/react/src/message-scroller/geometry.test.ts:273 (describe "getContentBottom").
7. `msc-7` **measures from the lowest item bottom plus end padding** (model)
   packages/react/src/message-scroller/geometry.test.ts:286 (describe "getContentBottom").
8. `msc-8` **excludes the spacer from the measurement** (browser)
   packages/react/src/message-scroller/geometry.test.ts:305 (describe "getContentBottom").
9. `msc-9` **finds the first anchor at or after the previous item count** (model)
   packages/react/src/message-scroller/geometry.test.ts:323 (describe "getNewScrollAnchor / getLastScrollAnchor").
10. `msc-10` **returns null when no anchor exists after the boundary** (model)
    packages/react/src/message-scroller/geometry.test.ts:335 (describe "getNewScrollAnchor / getLastScrollAnchor").
11. `msc-11` **finds the last anchor scanning from the end** (model)
    packages/react/src/message-scroller/geometry.test.ts:345 (describe "getNewScrollAnchor / getLastScrollAnchor").
12. `msc-12` **returns null when there are no anchors** (model)
    packages/react/src/message-scroller/geometry.test.ts:355 (describe "getNewScrollAnchor / getLastScrollAnchor").
13. `msc-13` **returns the first anchor that has not been handled yet** (model)
    packages/react/src/message-scroller/geometry.test.ts:363 (describe "getUnanchoredScrollAnchor").
14. `msc-14` **returns null when every anchor has already been handled** (model)
    packages/react/src/message-scroller/geometry.test.ts:377 (describe "getUnanchoredScrollAnchor").
15. `msc-15` **cannot scroll toward either edge when viewport or content is missing** (model)
    packages/react/src/message-scroller/geometry.test.ts:386 (describe "getMessageScrollerScrollable").
16. `msc-16` **treats sub-threshold gaps at both edges as not scrollable** (model)
    packages/react/src/message-scroller/geometry.test.ts:400 (describe "getMessageScrollerScrollable").
17. `msc-17` **can scroll toward both edges past the threshold** (model)
    packages/react/src/message-scroller/geometry.test.ts:426 (describe "getMessageScrollerScrollable").

### message-scroller.test.tsx

1. `msc-18` **exposes derived state, a labelled viewport, and button state** (browser)
   packages/react/src/message-scroller/message-scroller.test.tsx:282 (describe "MessageScroller").
2. `msc-19` **allows content live-region semantics to be overridden** (browser)
   packages/react/src/message-scroller/message-scroller.test.tsx:308 (describe "MessageScroller").
3. `msc-20` **opens at the end by default** (browser)
   packages/react/src/message-scroller/message-scroller.test.tsx:323 (describe "MessageScroller").
4. `msc-21` **emits data-pending-scroll on the server when opening at the end** (server)
   packages/react/src/message-scroller/message-scroller.test.tsx:343 (describe "MessageScroller").
5. `msc-22` **emits data-pending-scroll on the server when opening at last-anchor** (server)
   packages/react/src/message-scroller/message-scroller.test.tsx:349 (describe "MessageScroller").
6. `msc-23` **does not emit data-pending-scroll on the server when opening at the start** (server)
   packages/react/src/message-scroller/message-scroller.test.tsx:357 (describe "MessageScroller").
7. `msc-24` **drops data-pending-scroll when the transcript is empty** (browser)
   packages/react/src/message-scroller/message-scroller.test.tsx:365 (describe "MessageScroller").
8. `msc-25` **clears data-pending-scroll on hydration without errors** (browser)
   packages/react/src/message-scroller/message-scroller.test.tsx:374 (describe "MessageScroller").
9. `msc-26` **converges after a pre-hydration script removes data-pending-scroll** (browser)
   packages/react/src/message-scroller/message-scroller.test.tsx:389 (describe "MessageScroller").
10. `msc-27` **opens at the end when autoScroll starts engaged** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:413 (describe "MessageScroller").
11. `msc-28` **opens at the start with defaultScrollPosition** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:433 (describe "MessageScroller").
12. `msc-29` **does not follow later appends while resting at the end without autoScroll** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:450 (describe "MessageScroller").
13. `msc-30` **follows later appends while resting at the end with autoScroll** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:476 (describe "MessageScroller").
14. `msc-31` **places bulk appended anchors near the top without autoScroll** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:506 (describe "MessageScroller").
15. `msc-32` **holds a newly appended anchor at the reading line while the reply streams with autoScroll** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:535 (describe "MessageScroller").
16. `msc-33` **hands off from the anchor hold to following once the streamed reply fills the viewport** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:570 (describe "MessageScroller").
17. `msc-34` **drains a released tail spacer after a manual scroll during an anchored stream** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:631 (describe "MessageScroller").
18. `msc-35` **drains a stranded tail spacer on scroll when the stream ends mid-drain** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:715 (describe "MessageScroller").
19. `msc-36` **applies the default end target after async messages mount** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:776 (describe "MessageScroller").
20. `msc-37` **follows content growth while autoScroll remains engaged** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:796 (describe "MessageScroller").
21. `msc-38` **follows late content resize while autoScroll remains engaged** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:823 (describe "MessageScroller").
22. `msc-39` **does not follow viewport resize while resting at the end without autoScroll** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:846 (describe "MessageScroller").
23. `msc-40` **releases autoScroll after user scroll intent** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:868 (describe "MessageScroller").
24. `msc-41` **does not follow appends after user scroll intent without autoScroll** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:902 (describe "MessageScroller").
25. `msc-42` **releases follow-bottom on a bare scroll-away so later appends do not snap back** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:932 (describe "MessageScroller").
26. `msc-43` **releases follow-bottom on a bare scroll-away so later resizes do not snap back** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:970 (describe "MessageScroller").
27. `msc-44` **keeps following when a state commit sees growth before the coalesced resize handler** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:999 (describe "MessageScroller").
28. `msc-45` **places appended scroll anchors near the top with previous peek** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1036 (describe "MessageScroller").
29. `msc-46` **anchors a replaced row when item count stays the same** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1055 (describe "MessageScroller").
30. `msc-47` **does not reconcile scroll position when only the parent re-renders** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1073 (describe "MessageScroller").
31. `msc-48` **does not show the end button for spacer-only overflow** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1089 (describe "MessageScroller").
32. `msc-49` **opens "last-anchor" with the last overflowing anchor near the top** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1109 (describe "MessageScroller").
33. `msc-50` **falls back to the end for "last-anchor" when there is no anchor** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1127 (describe "MessageScroller").
34. `msc-51` **falls back to the end for "last-anchor" when the last turn fits** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1144 (describe "MessageScroller").
35. `msc-52` **applies "last-anchor" after async messages mount** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1165 (describe "MessageScroller").
36. `msc-53` **keys "last-anchor" on the last scrollAnchor item** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1183 (describe "MessageScroller").
37. `msc-54` **does not let "last-anchor" with autoScroll yank content to the bottom** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1199 (describe "MessageScroller").
38. `msc-55` **scrolls to mounted messages without re-arming autoScroll** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1249 (describe "MessageScroller").
39. `msc-56` **lets a user gesture during a programmatic jump re-arm follow-bottom at the bottom** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1282 (describe "MessageScroller").
40. `msc-57` **supports scrollToMessage alignment options** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1319 (describe "MessageScroller").
41. `msc-58` **applies scrollMargin to scrollToMessage jumps** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1355 (describe "MessageScroller").
42. `msc-59` **keeps scrollToMessage targets inside content padding** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1375 (describe "MessageScroller").
43. `msc-60` **lets an explicit mount restore win over defaultScrollPosition** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1393 (describe "MessageScroller").
44. `msc-61` **restores to a queued message target after async messages mount** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1410 (describe "MessageScroller").
45. `msc-62` **returns false when scrollToMessage cannot find a mounted message** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1430 (describe "MessageScroller").
46. `msc-63` **keeps duplicate message ids identity-safe during unmount** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1438 (describe "MessageScroller").
47. `msc-64` **preserves the first visible message when older messages are prepended** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1455 (describe "MessageScroller").
48. `msc-65` **exposes visible ids and the current anchor only when subscribed** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1480 (describe "MessageScroller").
49. `msc-66` **uses IntersectionObserver for subscribed visibility when available** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1510 (describe "MessageScroller").
50. `msc-67` **reports the anchor within the peek zone as current, not the one above it** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1555 (describe "MessageScroller").
51. `msc-68` **does not rerender state subscribers when derived state is unchanged** (browser)
    packages/react/src/message-scroller/message-scroller.test.tsx:1580 (describe "MessageScroller").

### message-scroller.browser.test.tsx

1. `msc-69` **keeps the visible message in place when older messages are prepended** (browser)
   packages/react/src/message-scroller/message-scroller.browser.test.tsx:227.
2. `msc-70` **opens at the bottom by default** (browser)
   packages/react/src/message-scroller/message-scroller.browser.test.tsx:256.
3. `msc-71` **keeps auto-scroll pinned when the final message grows** (browser)
   packages/react/src/message-scroller/message-scroller.browser.test.tsx:262.
4. `msc-72` **keeps the end pinned when bulk appending anchored turns with autoScroll** (browser)
   packages/react/src/message-scroller/message-scroller.browser.test.tsx:286.
5. `msc-73` **does not yank an anchored turn to the bottom on placement with autoScroll** (browser)
   packages/react/src/message-scroller/message-scroller.browser.test.tsx:314.
6. `msc-74` **drains a released spacer after a manual scroll during an anchored stream** (browser)
   packages/react/src/message-scroller/message-scroller.browser.test.tsx:352.
7. `msc-75` **does not keep the end pinned when appending after the default bottom open** (browser)
   packages/react/src/message-scroller/message-scroller.browser.test.tsx:411.
8. `msc-76` **scroll button moves the viewport to the end** (browser)
   packages/react/src/message-scroller/message-scroller.browser.test.tsx:430.
9. `msc-77` **restores the last scroll anchor when the final turn overflows** (browser)
   packages/react/src/message-scroller/message-scroller.browser.test.tsx:450.
10. `msc-78` **falls back to the end when the last anchored turn fits** (browser)
    packages/react/src/message-scroller/message-scroller.browser.test.tsx:468.
11. `msc-79` **scrolls to a mounted message by id** (browser)
    packages/react/src/message-scroller/message-scroller.browser.test.tsx:482.
12. `msc-80` **preserves a scrolled-to turn across a prepend (command-path anchor)** (browser)
    packages/react/src/message-scroller/message-scroller.browser.test.tsx:499.
13. `msc-81` **user scroll intent cancels follow-bottom** (browser)
    packages/react/src/message-scroller/message-scroller.browser.test.tsx:536.
14. `msc-82` **tracks the current anchor as it scrolls above the viewport** (browser)
    packages/react/src/message-scroller/message-scroller.browser.test.tsx:563.
15. `msc-83` **keeps the anchor at the reading line current over lower visible anchors** (browser)
    packages/react/src/message-scroller/message-scroller.browser.test.tsx:599.
16. `msc-84` **visibility populates under StrictMode (frame ref + lifecycle survive remount)** (react-only)
    packages/react/src/message-scroller/message-scroller.browser.test.tsx:626.
17. `msc-85` **tracks visibility through memoized item components** (react-only)
    packages/react/src/message-scroller/message-scroller.browser.test.tsx:668.
18. `msc-86` **an anchored turn holds at the top when content below it collapses** (browser)
    packages/react/src/message-scroller/message-scroller.browser.test.tsx:704.
19. `msc-87` **auto-scroll and content updates survive a StrictMode remount** (react-only)
    packages/react/src/message-scroller/message-scroller.browser.test.tsx:760.

### message-scroller.perf.browser.test.tsx

1. `msc-88` **Layer 1 — getContentBottom scan stays sub-frame as message count grows** (browser)
   packages/react/src/message-scroller/message-scroller.perf.browser.test.tsx:149.
2. `msc-89` **Layer 2 — real top-to-bottom scroll on 1000 messages holds frame budget** (browser)
   packages/react/src/message-scroller/message-scroller.perf.browser.test.tsx:227.
3. `msc-90` **Regression guard — one scroll commit does O(items) layout reads, not O(items^2)** (browser)
   packages/react/src/message-scroller/message-scroller.perf.browser.test.tsx:299.
4. `msc-91` **Layer 3 — streaming a heavy reply: scroller overhead vs plain baseline** (browser)
   packages/react/src/message-scroller/message-scroller.perf.browser.test.tsx:519.
5. `msc-92` **Layer 1 (heavy markdown) — commit cost over full markdown subtrees** (browser)
   packages/react/src/message-scroller/message-scroller.perf.browser.test.tsx:710.
6. `msc-93` **Layer 2 (heavy markdown) — real scroll over 300 markdown turns** (browser)
   packages/react/src/message-scroller/message-scroller.perf.browser.test.tsx:786.

## 1.x

### libs/brain/message-scroller/src/lib/brn-message-scroller.spec.ts

1. `old-msc-1` **scrollToEnd moves the viewport to max scroll and updates scrollable edges** (browser)
   brn-message-scroller.spec.ts:210 (describe "BrnMessageScroller").
2. `old-msc-2` **scrollToStart resets scrollTop to zero** (browser)
   brn-message-scroller.spec.ts:221 (describe "BrnMessageScroller").
3. `old-msc-3` **scrollToMessage targets a registered item** (browser)
   brn-message-scroller.spec.ts:232 (describe "BrnMessageScroller").
4. `old-msc-4` **exposes a default aria-label on jump buttons** (browser)
   brn-message-scroller.spec.ts:239 (describe "BrnMessageScroller").
5. `old-msc-5` **mirrors direction on jump buttons** (browser)
   brn-message-scroller.spec.ts:246 (describe "BrnMessageScroller").
6. `old-msc-6` **marks the end button inactive at the bottom and scrolls on click when active** (browser)
   brn-message-scroller.spec.ts:253 (describe "BrnMessageScroller").
7. `old-msc-7` **userScrollIntent releases follow-bottom so append reconcile does not force the end** (browser)
   brn-message-scroller.spec.ts:276 (describe "BrnMessageScroller").
8. `old-msc-8` **rebuilds the visibility observer when scrollMargin or peek changes** (browser)
   brn-message-scroller.spec.ts:299 (describe "BrnMessageScroller").
9. `old-msc-9` **recommits scrollable when scrollEdgeThreshold changes** (browser)
   brn-message-scroller.spec.ts:340 (describe "BrnMessageScroller").
10. `old-msc-10` **ignores public commands after destroy** (browser)
    brn-message-scroller.spec.ts:355 (describe "BrnMessageScroller").
11. `old-msc-11` **preserveScrollOnPrepend restores scroll when earlier rows are inserted** (browser)
    brn-message-scroller.spec.ts:370 (describe "BrnMessageScroller").

### libs/brain/message-scroller/src/lib/brn-message-scroller.geometry.spec.ts

1. `old-msc-12` **aligns to start by subtracting content padding and margin** (model)
   brn-message-scroller.geometry.spec.ts:178 (describe "getElementScrollTop").
2. `old-msc-13` **centers the element within the padded inset** (model)
   brn-message-scroller.geometry.spec.ts:202 (describe "getElementScrollTop").
3. `old-msc-14` **aligns to end against the viewport bottom** (model)
   brn-message-scroller.geometry.spec.ts:227 (describe "getElementScrollTop").
4. `old-msc-15` **returns the current scrollTop when nearest and already visible** (model)
   brn-message-scroller.geometry.spec.ts:252 (describe "getElementScrollTop").
5. `old-msc-16` **scrolls up to reveal an element above the viewport when nearest** (model)
   brn-message-scroller.geometry.spec.ts:278 (describe "getElementScrollTop").
6. `old-msc-17` **returns padding sum when there are no items** (model)
   brn-message-scroller.geometry.spec.ts:306 (describe "getContentBottom").
7. `old-msc-18` **measures from the lowest item bottom plus end padding** (model)
   brn-message-scroller.geometry.spec.ts:319 (describe "getContentBottom").
8. `old-msc-19` **excludes the spacer from the measurement** (browser)
   brn-message-scroller.geometry.spec.ts:338 (describe "getContentBottom").
9. `old-msc-20` **finds the first anchor at or after the previous item count** (model)
   brn-message-scroller.geometry.spec.ts:356 (describe "getNewScrollAnchor / getLastScrollAnchor").
10. `old-msc-21` **returns null when no anchor exists after the boundary** (model)
    brn-message-scroller.geometry.spec.ts:368 (describe "getNewScrollAnchor / getLastScrollAnchor").
11. `old-msc-22` **finds the last anchor scanning from the end** (model)
    brn-message-scroller.geometry.spec.ts:374 (describe "getNewScrollAnchor / getLastScrollAnchor").
12. `old-msc-23` **returns null when there are no anchors** (model)
    brn-message-scroller.geometry.spec.ts:380 (describe "getNewScrollAnchor / getLastScrollAnchor").
13. `old-msc-24` **returns the first anchor that has not been handled yet** (model)
    brn-message-scroller.geometry.spec.ts:388 (describe "getUnanchoredScrollAnchor").
14. `old-msc-25` **returns null when every anchor has already been handled** (model)
    brn-message-scroller.geometry.spec.ts:402 (describe "getUnanchoredScrollAnchor").
15. `old-msc-26` **cannot scroll toward either edge when viewport or content is missing** (model)
    brn-message-scroller.geometry.spec.ts:411 (describe "getMessageScrollerScrollable").
16. `old-msc-27` **treats sub-threshold gaps at both edges as not scrollable** (model)
    brn-message-scroller.geometry.spec.ts:425 (describe "getMessageScrollerScrollable").
17. `old-msc-28` **can scroll toward both edges past the threshold** (model)
    brn-message-scroller.geometry.spec.ts:451 (describe "getMessageScrollerScrollable").
18. `old-msc-29` **returns scrollHeight minus clientHeight, clamped at zero** (model)
    brn-message-scroller.geometry.spec.ts:479 (describe "getMaxScrollTop").
19. `old-msc-30` **returns content children excluding the spacer** (browser)
    brn-message-scroller.geometry.spec.ts:492 (describe "getMessageScrollerItems").
20. `old-msc-31` **is false for a single new anchor and true for two** (model)
    brn-message-scroller.geometry.spec.ts:507 (describe "hasMultipleNewScrollAnchors").
21. `old-msc-32` **converts client rects into content-space and viewport-relative tops** (browser)
    brn-message-scroller.geometry.spec.ts:522 (describe "getElementTop / getElementViewportTop").
22. `old-msc-33` **returns the gap from content bottom to the viewport bottom at scrollTop** (model)
    brn-message-scroller.geometry.spec.ts:538 (describe "getTailSpacerHeight").
23. `old-msc-34` **reads flex gap from computed style** (browser)
    brn-message-scroller.geometry.spec.ts:555 (describe "getFlexGap / getContentBlockPadding").
24. `old-msc-35` **reads content block padding via the spacer parent** (browser)
    brn-message-scroller.geometry.spec.ts:574 (describe "getFlexGap / getContentBlockPadding").
25. `old-msc-36` **returns the first message row intersecting the viewport** (model)
    brn-message-scroller.geometry.spec.ts:589 (describe "getFirstVisibleMessageItem").
26. `old-msc-37` **skips rows without a messageId** (model)
    brn-message-scroller.geometry.spec.ts:605 (describe "getFirstVisibleMessageItem").
27. `old-msc-38` **returns empty state when content or viewport is missing** (model)
    brn-message-scroller.geometry.spec.ts:619 (describe "getMessageScrollerVisibilityState").
28. `old-msc-39` **uses layout fallback when IntersectionObserver is unavailable** (model)
    brn-message-scroller.geometry.spec.ts:635 (describe "getMessageScrollerVisibilityState").
29. `old-msc-40` **uses the observer set for non-anchor visibility when IO is available** (model)
    brn-message-scroller.geometry.spec.ts:670 (describe "getMessageScrollerVisibilityState").

## Own

1. `ng-msc-1` **keeps tracking visibility until every requester has released it** (browser, model)
   shadcn counts the subscribers of its visibility store and stops observing on the last unsubscribe
   (`packages/react/src/message-scroller/stores.ts:30-48` at b37b8de); no shadcn test covers the count. Owner
   decision 174: each `observeVisibility()` needs its `unobserveVisibility()`; 1.x stopped tracking on the first
   `unobserveVisibility()` (migration row `message-scroller-1x.json` `visibility-requesters`).

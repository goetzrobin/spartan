# Scroll area traces

Sources, each test listed once:

- Base UI `packages/react/src/scroll-area`, commit 37df60d (v1.10.0). Ids `sa-<n>`. Each `describeConformance` call is one line, under Not applicable.
- ng-primitives has no scroll area, so no ng-primitives tests are listed.
- Our own traces of the 1.x helm scroll area. Ids `ng-sa-<n>`.
- 1.x tests of the scroll area: there are none. `libs/helm/scroll-area` has no spec, and there is no e2e test, so this file has no 1.x part.

The rewrite is `scroll-area-next` (`libs/brain/scroll-area-next`, `libs/helm/scroll-area-next`). The 1.x scroll area
is helm only (`HlmScrollArea` on the `ng-scrollbar` component of ngx-scrollbar) and stays unchanged.
`parity/specs.json` adds `libs/helm/scroll-area/src`, so a 1.x helm test could carry ids.

The brain has six parts named after Base UI's: `BrnScrollArea` (root), `BrnScrollAreaViewport`,
`BrnScrollAreaContent`, `BrnScrollAreaScrollbar` (`orientation`, `keepMounted`), `BrnScrollAreaThumb` and
`BrnScrollAreaCorner`. The root takes `overflowEdgeThreshold`. The state is one model
(`src/lib/model/brn-scroll-area-model.ts`): `idle` or `dragging` (with the pointer capture of the drag), with the registered parts, the measured layout
(hidden axes, thumb sizes, the corner as `unsized` or `sized`, overflow distances, thumb placements), hover, the
scrolling activity of each axis, who scrolls (`programmatic`, `user`, `touch`, `touch-user`), and the suspended scroll snap. Every traced
test here is a **browser** test, and every trace below without a status has a tagged test. `brn-scroll-area.server.spec.ts`
carries no trace: it proves that a server render measures nothing and starts no wait. The viewport's hover probe and its
animation wait start on `viewport-mounted`, which the viewport sends after its first browser render, where Base UI uses a
layout effect that never runs on the server. Five traces are open (`gap`):
`sa-4` to `sa-8` need a WebKit runner. `ng-sa-1` and
`ng-sa-2` are intended changes, recorded as tests and in `scroll-area-1x.json`.

## Differences

Where Base UI and 1.x disagree, Base UI wins. These are the places where the rewrite does not do what Base UI does.

1. **Hidden parts stay in the DOM** (`sa-20`, `sa-21`). Base UI removes a scrollbar whose axis does not overflow
   (unless `keepMounted`) and the corner while either axis fits. An Angular directive cannot remove its own host,
   so these hosts get `hidden` and an inline `display: none`; the ported tests assert that instead of a missing
   element. They are out of the layout and the accessibility tree as before.
2. **Direction comes from CSS.** Base UI reads its `DirectionProvider`. We read the computed `direction` of the
   viewport at every measurement, which is what decides the sign of `scrollLeft`. A change of direction is
   picked up at the next scroll or resize (`sa-27`).
3. **No dedupe of the first resize callbacks.** Base UI skips the first `ResizeObserver` callback of the viewport
   and of the content when nothing changed since its own mount measurement. We measure on every callback. The
   result is the same; only the number of measurements differs.
4. **`overflowEdgeThreshold` must be finite.** Base UI turns `NaN` into 0 and accepts `Infinity`. We throw a
   `RangeError` that names the edge, because the model keeps pixels as `BrnPx`. A negative edge is clamped
   to 0, as Base UI does (`root/ScrollAreaRoot.tsx:409`, `Math.max(0, ...)`); Base UI wins over failing early
   here, and `brn-scroll-area-inputs.spec.ts` pins it.
5. **Pointer capture on an inactive pointer.** `setPointerCapture` throws `NotFoundError` for a pointer id the
   browser does not know (a synthetic second pointer). Base UI lets it throw; the runner ignores that one error.
6. **Class names.** The viewport carries `brn-disable-scrollbar` and the content `brn-scroll-area-content`
   (Base UI: `base-ui-disable-scrollbar`, `base-ui-scroll-area-content`). The stylesheet is the same, installed
   once per document as `<style data-brn-scroll-area-styles>` with the `CSP_NONCE`.
7. **`aria-hidden` and `tabindex` overrides.** Base UI merges props. Here a consumer binding
   `[attr.aria-hidden]="null"` on the scrollbar or the corner removes the attribute (`sa-39`, `sa-13`), and the
   viewport has a `tabindex` input that replaces the computed one (`sa-92`).
8. **Pointer capture is model state** (`sa-79`, `sa-87`). Base UI asks the thumb's `hasPointerCapture` at every
   press and release. Here the `dragging` state carries `capture` (`not-requested`, `requested`, `held`,
   `lost`), set by the `gotpointercapture` and `lostpointercapture` events of the thumb. A press on the thumb
   or the track also asks the dragged thumb's `hasPointerCapture` first, as Base UI does
   (`root/ScrollAreaRoot.tsx:129-138`), and sends the answer as `capture-read`, so a capture that was dropped
   without an event is seen too (owner's decision, 22 Dec: no information may be lost). Base UI does not ask
   at a press of another button than the primary one; here the answer is sent for every button, which changes
   nothing one can see. When the dragged thumb is removed or moves to the other axis, the capture counts as
   `lost`. A second pointer is ignored only while the capture is `held`. A release does not ask: it sends
   `release-pointer` only while the capture is `held`; a press that replaces a drag whose capture is
   `requested` or `lost` sends it for the old pointer first. `sa-79` mocks `setPointerCapture`, so no browser
   confirms the capture; its port dispatches the `gotpointercapture` a browser sends after a granted capture.
9. **Helm.** The helm area follows shadcn's Base UI scroll area: the scrollbars are always visible while their
   axis overflows (1.x showed them on hover, `ng-sa-1`; the brain test builds that on `data-hovering`), and the
   thumb and track take shadcn's classes instead of ngx-scrollbar's CSS variables (`ng-sa-2`). The
   `hlm-scroll-area` element selector renders an inline host (shadcn's root is a block `div`), so a height
   set on the element does not apply; the helm spec shows it. Whether to drop the element selector or keep
   it is open for the owner; `<div hlmScrollArea>` is the form the migration row names.

# Base UI scroll area tests

## content/ScrollAreaContent.test.tsx

1. `sa-2` **throws a descriptive error when rendered outside `ScrollArea.Viewport`** (browser)
2. `sa-3` **renders the overflow CSS variable reset that WebKit applies to the content** (browser)
3. `sa-9` **recomputes overflow when observed content resizes** (browser)

### overflow CSS variables in WebKit

1. `sa-4` **keeps the viewport overflow CSS variables out of the content subtree** (browser; gap)
   Open: needs a WebKit browser. Upstream runs it only under `describe.skipIf(!platform.engine.webkit)` (`content/ScrollAreaContent.test.tsx:65`); our browser runner has Chromium only. One approved attempt, `pnpm exec playwright install webkit` with the pinned Playwright 1.65.1, downloaded `webkit-2388` but cannot launch it: "Host system is missing dependencies to run browsers" (libavif16, libwayland-server0, libmanette-0.2-0, libenchant-2-2, libsecret-1-0, libgles2 and more). The code ships Base UI's stylesheet (`sa-3`) and skips `CSS.registerProperty` where `@supports (-webkit-backdrop-filter:none)` matches, as Base UI does.
2. `sa-5` **keeps a mask fade with var() fallbacks in nested viewports before hydration** (browser; gap)
   Open: needs a WebKit browser. Upstream runs it only under `describe.skipIf(!platform.engine.webkit)` (`content/ScrollAreaContent.test.tsx:65`); our browser runner has Chromium only. One approved attempt, `pnpm exec playwright install webkit` with the pinned Playwright 1.65.1, downloaded `webkit-2388` but cannot launch it: "Host system is missing dependencies to run browsers" (libavif16, libwayland-server0, libmanette-0.2-0, libenchant-2-2, libsecret-1-0, libgles2 and more). The code ships Base UI's stylesheet (`sa-3`) and skips `CSS.registerProperty` where `@supports (-webkit-backdrop-filter:none)` matches, as Base UI does.
3. `sa-6` **lets a stylesheet opt the content back in** (browser; gap)
   Open: needs a WebKit browser. Upstream runs it only under `describe.skipIf(!platform.engine.webkit)` (`content/ScrollAreaContent.test.tsx:65`); our browser runner has Chromium only. One approved attempt, `pnpm exec playwright install webkit` with the pinned Playwright 1.65.1, downloaded `webkit-2388` but cannot launch it: "Host system is missing dependencies to run browsers" (libavif16, libwayland-server0, libmanette-0.2-0, libenchant-2-2, libsecret-1-0, libgles2 and more). The code ships Base UI's stylesheet (`sa-3`) and skips `CSS.registerProperty` where `@supports (-webkit-backdrop-filter:none)` matches, as Base UI does.
4. `sa-7` **follows an inline opt-in as it is added and removed** (browser; gap)
   Open: needs a WebKit browser. Upstream runs it only under `describe.skipIf(!platform.engine.webkit)` (`content/ScrollAreaContent.test.tsx:65`); our browser runner has Chromium only. One approved attempt, `pnpm exec playwright install webkit` with the pinned Playwright 1.65.1, downloaded `webkit-2388` but cannot launch it: "Host system is missing dependencies to run browsers" (libavif16, libwayland-server0, libmanette-0.2-0, libenchant-2-2, libsecret-1-0, libgles2 and more). The code ships Base UI's stylesheet (`sa-3`) and skips `CSS.registerProperty` where `@supports (-webkit-backdrop-filter:none)` matches, as Base UI does.
5. `sa-8` **keeps the reset when the rendered element changes** (browser; gap)
   Open: needs a WebKit browser. Upstream runs it only under `describe.skipIf(!platform.engine.webkit)` (`content/ScrollAreaContent.test.tsx:65`); our browser runner has Chromium only. One approved attempt, `pnpm exec playwright install webkit` with the pinned Playwright 1.65.1, downloaded `webkit-2388` but cannot launch it: "Host system is missing dependencies to run browsers" (libavif16, libwayland-server0, libmanette-0.2-0, libenchant-2-2, libsecret-1-0, libgles2 and more). The code ships Base UI's stylesheet (`sa-3`) and skips `CSS.registerProperty` where `@supports (-webkit-backdrop-filter:none)` matches, as Base UI does.

## corner/ScrollAreaCorner.test.tsx

1. `sa-12` **is hidden from the accessibility tree by default** (browser)
2. `sa-13` **allows overriding aria-hidden** (browser)

### interactions

1. `sa-14` **should apply correct corner size when both scrollbars are present** (browser)

## root/ScrollAreaRoot.test.tsx

### data-scrolling attribute

1. `sa-16` **adds [data-scrolling] attribute when viewport is scrolled** (browser)

### sizing

1. `sa-17` **recomputes thumb size when becoming visible without requiring scroll** (browser)
2. `sa-18` **shows scrollbars after mount compute before the first ResizeObserver measurement** (browser)
3. `sa-19` **shows keepMounted scrollbar track and thumb after mount compute** (browser)
4. `sa-20` **recomputes corner size when content starts overflowing** (browser)
5. `sa-21` **clears corner, overflow attributes, and metrics when content stops overflowing** (browser)
6. `sa-22` **should correctly set thumb height and width based on scrollable content** (browser)
7. `sa-23` **should not add padding for overlay scrollbars** (browser)
8. `sa-24` **accounts for scrollbar padding** (browser)
9. `sa-25` **accounts for scrollbar margin** (browser)
10. `sa-26` **accounts for thumb margin** (browser)

### overflow data attributes

1. `sa-27` **recomputes horizontal overflow edges when direction changes** (browser)
2. `sa-28` **measures content mounted after the viewport initial measurement** (browser)
3. `sa-29` **applies data attributes on root, viewport and scrollbars based on overflow and edges** (browser)
4. `sa-30` **treats near-edge scroll offsets as fully scrolled** (browser)
5. `sa-31` **respects overflowEdgeThreshold and exposes scroll metrics** (browser)
6. `sa-32` **applies numeric overflowEdgeThreshold to every edge** (browser)
7. `sa-33` **recomputes overflow edges when overflowEdgeThreshold changes** (browser)
8. `sa-34` **does not add state attributes when content does not overflow** (browser)
9. `sa-35` **correctly handles RTL** (browser)

## scrollbar/ScrollAreaScrollbar.test.tsx

1. `sa-38` **is hidden from the accessibility tree by default** (browser)
2. `sa-39` **allows overriding aria-hidden** (browser)
3. `sa-40` **sets the orientation data attribute** (browser)

### data-scrolling attribute

1. `sa-42` **adds [data-scrolling] attribute when viewport is scrolled in the correct direction** (browser)

### data-hovering attribute

1. `sa-43` **detects a viewport that is already hovered on mount** (browser)
2. `sa-44` **does not enter hover state for touch pointers** (browser)

### track pointer down

1. `sa-46` **ignores non-primary pointer presses** (browser)
2. `sa-47` **handles a track press when no viewport is mounted** (browser)
3. `sa-48` **does not start a track gesture without a thumb** (browser)
4. `sa-49` **ignores thumb clicks when the native path differs from the synthetic target** (browser)
5. `sa-50` **marks the scroll area as scrolling when pressing the track** (browser)
6. `sa-51` **clears track drag state on pointer cancel** (browser)

### track mouse down

1. `sa-52` **cancels a $name press on the track so focus stays on the active element** (browser)
2. `sa-53` **cancels the press on the thumb so focus stays on the active element** (browser)

### track click by axis

1. `sa-54` **scrolls down when clicking below the thumb on a vertical track** (browser)
2. `sa-55` **scrolls right when clicking the end of a horizontal LTR track** (browser)
3. `sa-56` **scrolls into the negative RTL range when clicking a horizontal RTL track** (browser)

### scroll snap on track press

1. `sa-57` **does not snap the initial jump-to-click position** (browser)

### non-positive thumb offset

1. `sa-58` **does not jump the scroll when dragging a thumb that fills the track** (browser)
2. `sa-59` **does not jump the scroll when dragging a thumb taller than the track** (browser)
3. `sa-60` **does not jump the scroll when clicking a track whose thumb fills the track** (browser)
4. `sa-61` **does not jump the scroll when clicking a track whose thumb is taller than the track** (browser)

### wheel

1. `sa-62` **allows horizontal scrolling away from the RTL start edge** (browser)
2. `sa-63` **clamps horizontal LTR wheel scrolling at both edges** (browser)
3. `sa-64` **clamps horizontal RTL wheel scrolling at both edges** (browser)
4. `sa-65` **clamps vertical wheel scrolling at both edges** (browser)
5. `sa-66` **preventDefaults only when it consumes the scroll, allowing chaining at edges** (browser)
6. `sa-67` **ignores zero-delta wheel events** (browser)
7. `sa-68` **does not intercept browser zoom gestures** (browser)
8. `sa-69` **marks the scroll area as scrolling when wheeling over the scrollbar** (browser)
9. `sa-70` **marks the scroll area as scrolling when wheeling over the horizontal scrollbar** (browser)
10. `sa-71` **does not mark the scroll area as scrolling when chaining at an edge** (browser)
11. `sa-72` **registers after the horizontal scrollbar becomes visible** (browser)

### data overflow attributes (scrollbars)

1. `sa-73` **applies data attributes on vertical and horizontal scrollbars** (browser)

## thumb/ScrollAreaThumb.test.tsx

1. `sa-75` **throws a descriptive error when rendered outside `ScrollArea.Scrollbar`** (browser)
2. `sa-76` **handles a thumb gesture when no viewport is mounted** (browser)
3. `sa-77` **handles the scrollbar unmounting from a user pointer-move callback** (browser)
4. `sa-78` **handles the viewport unmounting from a user pointer-up callback** (browser)
5. `sa-81` **clears scrolling state on pointer cancel without releasing stale capture** (browser)
6. `sa-82` **ends a drag whose release was missed instead of scrolling on hover** (browser)
7. `sa-83` **clears horizontal scrolling state on pointer cancel** (browser)

### horizontal dragging

1. `sa-79` **updates LTR scroll position and pointer capture state** (browser)
2. `sa-80` **uses the negative RTL range and clears scrolling on pointer cancel** (browser)

### scroll snap

1. `sa-84` **disables viewport scroll snap while dragging and restores it on release** (browser)
2. `sa-85` **restores viewport scroll snap on pointer cancel** (browser)
3. `sa-86` **ignores a second pointer while a drag is active** (browser)
4. `sa-87` **lets a new pointer take over when capture was silently dropped** (browser)
   The port dispatches the `gotpointercapture` a browser sends after a granted capture, so the drag counts
   as captured and only the question at the second press can find the drop.
5. `sa-88` **ignores non-primary pointer presses** (browser)

### data-scrolling attribute

1. `sa-89` **adds [data-scrolling] attribute when viewport is scrolled in the correct direction** (browser)

## viewport/ScrollAreaViewport.test.tsx

1. `sa-113` **registers its CSS properties before layout effects in the same commit run** (browser)
   New in v1.10.0 (Base UI #6486). Upstream (`viewport/ScrollAreaViewport.test.tsx:32-64`) loads a fresh module with `CSS.registerProperty` stubbed and asserts the four overflow properties are registered before a sibling's layout effect runs. `brn-scroll-area-register.spec.ts` is its own file, so its document has no scroll area style yet (the fresh module), stubs `CSS.registerProperty`, and reads the count from a sibling's `afterNextRender` in the `earlyRead` phase, the first render hook a sibling has: 4. It fails when the root registers in its own `afterNextRender` instead of its constructor.
2. `sa-91` **only hides scrollbars with ::-webkit-scrollbar where scrollbar-width is unsupported** (browser)
3. `sa-92` **does not use a presentational role on the focusable viewport** (browser)
4. `sa-93` **handles a user scroll callback unmounting the viewport** (browser)
5. `sa-112` **throws a descriptive error when rendered outside `ScrollArea.Root`** (browser)

### without the Web Animations API

1. `sa-94` **does not throw after mount** (browser)

### subtree animations

1. `sa-95` **releases a completed animation target while another animation is paused** (browser)
   A different assertion than upstream's (owner's decision, 22 Dec). Upstream (`viewport/ScrollAreaViewport.test.tsx:150-201`) forces a garbage collection over CDP (`:198`) and asserts that the removed target is collected (`:200`). That cannot be observed here: under the Angular vite plugin that compiles our specs even a plain detached `<div>` without any reference is never collected (control case, no scroll area). The port runs the same steps and then walks over CDP from what the wait keeps alive: the time executor, the state of the model, the promises passed to and returned by `Promise.all`, and the callbacks waiting for the paused animation. It asserts that no field, private field, getter, map entry, promise value or closure variable on the way leads to the finished `Animation`, its effect or its target (`brn-scroll-area-references.test.ts`), and that the same walk does find the viewport, which the wait has to hold. Not followed: DOM nodes, the host of the executor, zone.js, variables of a module (the ratchet allows no module state here), the `this` of an arrow function, callbacks on other native promises, callbacks that only the browser holds (an event listener, a pending timer or frame), and the locals of a suspended async function. A second test plants a reference in each place that is followed and expects all of them to be found. The port asserts like upstream that the other animation is still paused (`:201`).
2. `sa-96` **recomputes overflow after a subtree animation finishes with %s** (browser)
3. `sa-97` **ignores an animation finishing after its viewport unmounts** (browser)

### data-scrolling attribute

1. `sa-98` **adds [data-scrolling] attribute when viewport is scrolled** (browser)
2. `sa-99` **ignores data-scrolling during programmatic scroll** (browser)
3. `sa-100` **adds [data-scrolling] in touch modality even when the gesture delivers no events** (browser)
4. `sa-101` **keeps ignoring programmatic scrolls in mouse modality** (browser)
5. `sa-102` **restores programmatic scroll suppression after modality flips back to mouse** (browser)
6. `sa-103` **removes [data-scrolling] after timeout** (browser)

### overflow data attributes (viewport)

1. `sa-104` **applies data attributes on viewport** (browser)

### viewport hidden at mount

1. `sa-114` **reads no viewport layout inside a content-visibility: hidden parent and measures once it is revealed** (browser)
   New in v1.10.0 (Base UI #6485). While the viewport's `checkVisibility()` is false the root reads no layout and sends an `unrendered` reading, which the model ignores; the viewport's resize observer measures once the parent is revealed. Base UI skips only before the first measurement (`computeThumbPosition`); after it, a hidden viewport here keeps its last geometry where Base UI reads zero sizes and returns early, so neither changes the layout. The hidden scrollbar keeps its `hidden` attribute where upstream asserts no element (difference 1).

### overscroll feedback

1. `sa-105` **shrinks and pins the thumb to the start edge while overscrolling past the top** (browser)
2. `sa-106` **shrinks and pins the thumb to the end edge while overscrolling past the bottom** (browser)
3. `sa-107` **restores the resting thumb size once the viewport settles back into range** (browser)
4. `sa-108` **shrinks and pins the horizontal thumb to the inline start while overscrolling (LTR)** (browser)
5. `sa-109` **shrinks and pins the horizontal thumb to the inline end while overscrolling (LTR)** (browser)
6. `sa-110` **shrinks and pins the horizontal thumb to the inline start while overscrolling (RTL)** (browser)
7. `sa-111` **shrinks and pins the horizontal thumb to the inline end while overscrolling (RTL)** (browser)

# Our own traces

## Helm

1. `ng-sa-1` **shows the scrollbars only while the pointer is over the scroll area** (browser)
   Recorded difference 9, as a test (owner decision of 21 December): helm follows shadcn, a scrollbar shows whenever its
   axis overflows, with no pointer. 1.x: `libs/helm/scroll-area`, migration row `scroll-area-1x:scrollbars-on-hover`.
2. `ng-sa-2` **styles the thumb and track through the ngx-scrollbar CSS variables** (browser)
   Recorded difference 9, as a test (owner decision of 21 December): no part reads those variables, the thumb and the
   track carry shadcn's classes. Migration row `scroll-area-1x:thumb-track-variables`.

## Not applicable

1. `sa-1` **describeConformance in ScrollAreaContent.test.tsx** (react-only: ScrollAreaContent.test.tsx, ref type and render prop)
2. `sa-10` **supports a custom content renderer that does not forward its ref** (react-only: ScrollAreaContent.test.tsx, the `render` prop and React refs)
3. `sa-11` **describeConformance in ScrollAreaCorner.test.tsx** (react-only: ScrollAreaCorner.test.tsx, ref type and render prop)
4. `sa-15` **describeConformance in ScrollAreaRoot.test.tsx** (react-only: ScrollAreaRoot.test.tsx, ref type and render prop)
5. `sa-36` **does not re-render parts on scroll when the corner size is unchanged** (react-only: ScrollAreaRoot.test.tsx, React context and re-renders)
6. `sa-37` **describeConformance in ScrollAreaScrollbar.test.tsx** (react-only: ScrollAreaScrollbar.test.tsx, ref type and render prop)
7. `sa-41` **supports a custom scrollbar renderer that does not forward its ref** (react-only: ScrollAreaScrollbar.test.tsx, the `render` prop and React refs)
8. `sa-45` **adds [data-hovering] when the synthetic pointer target differs from the native path** (react-only: ScrollAreaScrollbar.test.tsx, React synthetic events)
9. `sa-74` **describeConformance in ScrollAreaThumb.test.tsx** (react-only: ScrollAreaThumb.test.tsx, ref type and render prop)
10. `sa-90` **describeConformance in ScrollAreaViewport.test.tsx** (react-only: ScrollAreaViewport.test.tsx, ref type and render prop)

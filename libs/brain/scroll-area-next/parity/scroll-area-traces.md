# Scroll area traces

Sources, each test listed once:

- Base UI `packages/react/src/scroll-area`, commit 37df60d (v1.10.0). Ids `sa-<n>`. Each `describeConformance` call is one line, under Not applicable.
- ng-primitives has no scroll area, so no ng-primitives tests are listed.
- Our own traces of the 1.x helm scroll area. Ids `ng-sa-<n>`.
- 1.x tests of the scroll area: there are none. `libs/helm/scroll-area` has no spec, and there is no e2e test, so this file has no 1.x part.

There is no brain scroll area. The 1.x scroll area is helm only: `HlmScrollArea` (`libs/helm/scroll-area`) is a directive on the `ng-scrollbar` component of the third-party library ngx-scrollbar (19.1.5). It sets `visibility: 'hover'`, `data-slot="scroll-area"` and the thumb and track CSS variables. Everything else comes from ngx-scrollbar. This folder holds the inventory for the rewrite, `scroll-area-next`. `parity/specs.json` adds `libs/helm/scroll-area/src`, so a 1.x helm test could carry ids.

What ngx-scrollbar does, which the notes below call "we have":

- It hides the native scrollbars and draws its own track and thumb for each axis that overflows. It sets `verticalUsed`, `horizontalUsed`, `isVerticallyScrollable`, `isHorizontallyScrollable`, `dir` and `dragging` attributes on its host.
- It sizes and moves the thumb from the scroll position, and recomputes when the viewport or the content resizes (a `ResizeObserver`).
- Dragging the thumb scrolls, in LTR and RTL. Pressing the track scrolls towards the pointer, step by step, while the pointer stays down.
- With `visibility: 'hover'` the scrollbars show while the pointer is over the scroll area.
- The scrollbars sit inside the native scroll container, so the browser handles the wheel over them.

How it differs from Base UI:

- There are no separate parts: no root, viewport, content, scrollbar, thumb or corner directives. ngx-scrollbar renders them inside its own template.
- There is no corner, no `data-scrolling`, no `data-hovering`, no overflow attributes (`data-has-overflow-x`, `data-overflow-x-start` and the rest), no overflow CSS variables, no `overflowEdgeThreshold`, no `keepMounted` and no overscroll feedback.
- The scrollbars have no `aria-hidden` and no `data-orientation`.
- The track and thumb react to every pointer button, never cancel the press, and do not handle `pointercancel` or scroll snap.

Each note holds the layer and one status:

- **gap**: we have the behaviour, and no test proves it. The missing test follows.
- **missing feature**: Base UI has an API or behaviour we do not have.
- **not applicable**: the test is about React. These are in the last section.

Layers: every test here is a **browser** test.

No test covers any trace yet.

# Base UI scroll area tests

## content/ScrollAreaContent.test.tsx

1. `sa-2` **throws a descriptive error when rendered outside `ScrollArea.Viewport`** (browser; missing feature)
   No content part.
2. `sa-3` **renders the overflow CSS variable reset that WebKit applies to the content** (browser; missing feature)
   No overflow CSS variables.
3. `sa-9` **recomputes overflow when observed content resizes** (browser; gap)
   ngx-scrollbar observes the content. Missing test: content that grows shows the scrollbar.

### overflow CSS variables in WebKit

1. `sa-4` **keeps the viewport overflow CSS variables out of the content subtree** (browser; missing feature)
   No overflow CSS variables.
2. `sa-5` **keeps a mask fade with var() fallbacks in nested viewports before hydration** (browser; missing feature)
   No overflow CSS variables.
3. `sa-6` **lets a stylesheet opt the content back in** (browser; missing feature)
   No overflow CSS variables.
4. `sa-7` **follows an inline opt-in as it is added and removed** (browser; missing feature)
   No overflow CSS variables.
5. `sa-8` **keeps the reset when the rendered element changes** (browser; missing feature)
   No overflow CSS variables.

## corner/ScrollAreaCorner.test.tsx

1. `sa-12` **is hidden from the accessibility tree by default** (browser; missing feature)
   No corner.
2. `sa-13` **allows overriding aria-hidden** (browser; missing feature)
   No corner.

### interactions

1. `sa-14` **should apply correct corner size when both scrollbars are present** (browser; missing feature)
   No corner.

## root/ScrollAreaRoot.test.tsx

### data-scrolling attribute

1. `sa-16` **adds [data-scrolling] attribute when viewport is scrolled** (browser; missing feature)
   No `data-scrolling`.

### sizing

1. `sa-17` **recomputes thumb size when becoming visible without requiring scroll** (browser; gap)
   The resize observer recomputes. Missing test.
2. `sa-18` **shows scrollbars after mount compute before the first ResizeObserver measurement** (browser; gap)
   Not sure ngx-scrollbar shows them before its first measurement. Missing test.
3. `sa-19` **shows keepMounted scrollbar track and thumb after mount compute** (browser; missing feature)
   No `keepMounted`.
4. `sa-20` **recomputes corner size when content starts overflowing** (browser; missing feature)
   No corner.
5. `sa-21` **clears corner, overflow attributes, and metrics when content stops overflowing** (browser; missing feature)
   No corner and no overflow attributes. ngx-scrollbar removes the scrollbar when the content stops overflowing.
6. `sa-22` **should correctly set thumb height and width based on scrollable content** (browser; gap)
   Missing test.
7. `sa-23` **should not add padding for overlay scrollbars** (browser; gap)
   Not sure: whether ngx-scrollbar reserves space depends on its `appearance`. Missing test.
8. `sa-24` **accounts for scrollbar padding** (browser; gap)
   Not sure ngx-scrollbar subtracts the track padding from the thumb size. Missing test.
9. `sa-25` **accounts for scrollbar margin** (browser; gap)
   Not sure ngx-scrollbar subtracts the track margin from the thumb size. Missing test.
10. `sa-26` **accounts for thumb margin** (browser; gap)
    Not sure ngx-scrollbar subtracts the thumb margin. Missing test.

### overflow data attributes

1. `sa-27` **recomputes horizontal overflow edges when direction changes** (browser; missing feature)
   No overflow attributes.
2. `sa-28` **measures content mounted after the viewport initial measurement** (browser; missing feature)
   No overflow attributes. The scrollbars follow late content (`sa-9`).
3. `sa-29` **applies data attributes on root, viewport and scrollbars based on overflow and edges** (browser; missing feature)
   No overflow attributes.
4. `sa-30` **treats near-edge scroll offsets as fully scrolled** (browser; missing feature)
   No overflow attributes.
5. `sa-31` **respects overflowEdgeThreshold and exposes scroll metrics** (browser; missing feature)
   No `overflowEdgeThreshold` and no scroll metrics.
6. `sa-32` **applies numeric overflowEdgeThreshold to every edge** (browser; missing feature)
   No `overflowEdgeThreshold`.
7. `sa-33` **recomputes overflow edges when overflowEdgeThreshold changes** (browser; missing feature)
   No `overflowEdgeThreshold`.
8. `sa-34` **does not add state attributes when content does not overflow** (browser; missing feature)
   No overflow attributes.
9. `sa-35` **correctly handles RTL** (browser; missing feature)
   No overflow attributes. ngx-scrollbar handles RTL scrolling (`sa-56`, `sa-79`).

## scrollbar/ScrollAreaScrollbar.test.tsx

1. `sa-38` **is hidden from the accessibility tree by default** (browser; missing feature)
   The scrollbars have no `aria-hidden`.
2. `sa-39` **allows overriding aria-hidden** (browser; missing feature)
   No scrollbar part to set it on.
3. `sa-40` **sets the orientation data attribute** (browser; missing feature)
   No `data-orientation` on the scrollbars.

### data-scrolling attribute

1. `sa-42` **adds [data-scrolling] attribute when viewport is scrolled in the correct direction** (browser; missing feature)
   No `data-scrolling`.

### data-hovering attribute

1. `sa-43` **detects a viewport that is already hovered on mount** (browser; missing feature)
   No `data-hovering`. The scrollbars show on hover through CSS (`ng-sa-1`).
2. `sa-44` **does not enter hover state for touch pointers** (browser; missing feature)
   No `data-hovering`.

### track pointer down

1. `sa-46` **ignores non-primary pointer presses** (browser; missing feature)
   The track reacts to every pointer button.
2. `sa-47` **handles a track press when no viewport is mounted** (browser; missing feature)
   No separate viewport part.
3. `sa-48` **does not start a track gesture without a thumb** (browser; missing feature)
   No separate thumb part.
4. `sa-50` **marks the scroll area as scrolling when pressing the track** (browser; missing feature)
   No `data-scrolling`.
5. `sa-51` **clears track drag state on pointer cancel** (browser; missing feature)
   No `pointercancel` handling.

### track mouse down

1. `sa-52` **cancels a $name press on the track so focus stays on the active element** (browser; missing feature)
   The track does not cancel the press.
2. `sa-53` **cancels the press on the thumb so focus stays on the active element** (browser; missing feature)
   The thumb does not cancel the press.

### track click by axis

1. `sa-54` **scrolls down when clicking below the thumb on a vertical track** (browser; gap)
   Missing test.
2. `sa-55` **scrolls right when clicking the end of a horizontal LTR track** (browser; gap)
   Missing test.
3. `sa-56` **scrolls into the negative RTL range when clicking a horizontal RTL track** (browser; gap)
   Missing test.

### scroll snap on track press

1. `sa-57` **does not snap the initial jump-to-click position** (browser; missing feature)
   No scroll snap handling; the track steps instead of jumping.

### non-positive thumb offset

1. `sa-58` **does not jump the scroll when dragging a thumb that fills the track** (browser; gap)
   Not sure how ngx-scrollbar behaves here. Missing test.
2. `sa-59` **does not jump the scroll when dragging a thumb taller than the track** (browser; gap)
   Not sure how ngx-scrollbar behaves here. Missing test.
3. `sa-60` **does not jump the scroll when clicking a track whose thumb fills the track** (browser; gap)
   Not sure how ngx-scrollbar behaves here. Missing test.
4. `sa-61` **does not jump the scroll when clicking a track whose thumb is taller than the track** (browser; gap)
   Not sure how ngx-scrollbar behaves here. Missing test.

### wheel

1. `sa-62` **allows horizontal scrolling away from the RTL start edge** (browser; gap)
   The browser scrolls under the wheel. Missing test.
2. `sa-63` **clamps horizontal LTR wheel scrolling at both edges** (browser; gap)
   The browser clamps. Missing test.
3. `sa-64` **clamps horizontal RTL wheel scrolling at both edges** (browser; gap)
   The browser clamps. Missing test.
4. `sa-65` **clamps vertical wheel scrolling at both edges** (browser; gap)
   The browser clamps. Missing test.
5. `sa-66` **preventDefaults only when it consumes the scroll, allowing chaining at edges** (browser; gap)
   The browser chains the scroll at the edges. Missing test.
6. `sa-67` **ignores zero-delta wheel events** (browser; gap)
   Missing test.
7. `sa-68` **does not intercept browser zoom gestures** (browser; gap)
   Nothing handles the wheel. Missing test.
8. `sa-69` **marks the scroll area as scrolling when wheeling over the scrollbar** (browser; missing feature)
   No `data-scrolling`.
9. `sa-70` **marks the scroll area as scrolling when wheeling over the horizontal scrollbar** (browser; missing feature)
   No `data-scrolling`.
10. `sa-71` **does not mark the scroll area as scrolling when chaining at an edge** (browser; missing feature)
    No `data-scrolling`.
11. `sa-72` **registers after the horizontal scrollbar becomes visible** (browser; gap)
    The browser scrolls under the wheel once the horizontal scrollbar shows. Missing test.

### data overflow attributes (scrollbars)

1. `sa-73` **applies data attributes on vertical and horizontal scrollbars** (browser; missing feature)
   No overflow attributes.

## thumb/ScrollAreaThumb.test.tsx

1. `sa-75` **throws a descriptive error when rendered outside `ScrollArea.Scrollbar`** (browser; missing feature)
   No thumb part.
2. `sa-76` **handles a thumb gesture when no viewport is mounted** (browser; missing feature)
   No separate viewport part.
3. `sa-77` **handles the scrollbar unmounting from a user pointer-move callback** (browser; missing feature)
   No scrollbar part with pointer outputs.
4. `sa-78` **handles the viewport unmounting from a user pointer-up callback** (browser; missing feature)
   No thumb part with pointer outputs.
5. `sa-81` **clears scrolling state on pointer cancel without releasing stale capture** (browser; missing feature)
   No `data-scrolling` and no `pointercancel` handling.
6. `sa-82` **ends a drag whose release was missed instead of scrolling on hover** (browser; gap)
   Not sure: the drag ends on the next `pointerup` on the document. Missing test.
7. `sa-83` **clears horizontal scrolling state on pointer cancel** (browser; missing feature)
   No `data-scrolling` and no `pointercancel` handling.

### horizontal dragging

1. `sa-79` **updates LTR scroll position and pointer capture state** (browser; gap)
   Dragging scrolls; ngx-scrollbar listens on the document instead of capturing the pointer. Missing test.
2. `sa-80` **uses the negative RTL range and clears scrolling on pointer cancel** (browser; missing feature)
   RTL dragging works, but there is no `data-scrolling` and no `pointercancel` handling.

### scroll snap

1. `sa-84` **disables viewport scroll snap while dragging and restores it on release** (browser; missing feature)
   No scroll snap handling.
2. `sa-85` **restores viewport scroll snap on pointer cancel** (browser; missing feature)
   No scroll snap handling.
3. `sa-86` **ignores a second pointer while a drag is active** (browser; missing feature)
   A second `pointerdown` on the thumb starts a new drag.
4. `sa-87` **lets a new pointer take over when capture was silently dropped** (browser; gap)
   A new `pointerdown` starts a new drag. Missing test.
5. `sa-88` **ignores non-primary pointer presses** (browser; missing feature)
   The thumb reacts to every pointer button.

### data-scrolling attribute

1. `sa-89` **adds [data-scrolling] attribute when viewport is scrolled in the correct direction** (browser; missing feature)
   No `data-scrolling`.

## viewport/ScrollAreaViewport.test.tsx

1. `sa-91` **only hides scrollbars with ::-webkit-scrollbar where scrollbar-width is unsupported** (browser; gap)
   ngx-scrollbar hides the native scrollbars. Not sure which CSS it uses. Missing test.
2. `sa-92` **does not use a presentational role on the focusable viewport** (browser; missing feature)
   The viewport is inside the `ng-scrollbar` template; a consumer cannot make it focusable.
3. `sa-93` **handles a user scroll callback unmounting the viewport** (browser; missing feature)
   No separate viewport part.
4. `sa-112` **throws a descriptive error when rendered outside `ScrollArea.Root`** (browser; missing feature)
   No viewport part.
5. `sa-113` **registers its CSS properties before layout effects in the same commit run** (browser; gap)
   New upstream since c89b313.

### without the Web Animations API

1. `sa-94` **does not throw after mount** (browser; gap)
   ngx-scrollbar does not use the Web Animations API. Missing test.

### subtree animations

1. `sa-95` **releases a completed animation target while another animation is paused** (browser; missing feature)
   No subtree animation tracking.
2. `sa-96` **recomputes overflow after a subtree animation finishes with %s** (browser; missing feature)
   No subtree animation tracking. The resize observer sees a size change at the end.
3. `sa-97` **ignores an animation finishing after its viewport unmounts** (browser; missing feature)
   No subtree animation tracking.

### data-scrolling attribute

1. `sa-98` **adds [data-scrolling] attribute when viewport is scrolled** (browser; missing feature)
   No `data-scrolling`.
2. `sa-99` **ignores data-scrolling during programmatic scroll** (browser; missing feature)
   No `data-scrolling`.
3. `sa-100` **adds [data-scrolling] in touch modality even when the gesture delivers no events** (browser; missing feature)
   No `data-scrolling`.
4. `sa-101` **keeps ignoring programmatic scrolls in mouse modality** (browser; missing feature)
   No `data-scrolling`.
5. `sa-102` **restores programmatic scroll suppression after modality flips back to mouse** (browser; missing feature)
   No `data-scrolling`.
6. `sa-103` **removes [data-scrolling] after timeout** (browser; missing feature)
   No `data-scrolling`.

### overflow data attributes (viewport)

1. `sa-104` **applies data attributes on viewport** (browser; missing feature)
   No overflow attributes.

### overscroll feedback

1. `sa-105` **shrinks and pins the thumb to the start edge while overscrolling past the top** (browser; missing feature)
   No overscroll feedback.
2. `sa-106` **shrinks and pins the thumb to the end edge while overscrolling past the bottom** (browser; missing feature)
   No overscroll feedback.
3. `sa-107` **restores the resting thumb size once the viewport settles back into range** (browser; missing feature)
   No overscroll feedback.
4. `sa-108` **shrinks and pins the horizontal thumb to the inline start while overscrolling (LTR)** (browser; missing feature)
   No overscroll feedback.
5. `sa-109` **shrinks and pins the horizontal thumb to the inline end while overscrolling (LTR)** (browser; missing feature)
   No overscroll feedback.
6. `sa-110` **shrinks and pins the horizontal thumb to the inline start while overscrolling (RTL)** (browser; missing feature)
   No overscroll feedback.
7. `sa-111` **shrinks and pins the horizontal thumb to the inline end while overscrolling (RTL)** (browser; missing feature)
   No overscroll feedback.

### viewport hidden at mount

1. `sa-114` **reads no viewport layout inside a content-visibility: hidden parent and measures once it is revealed** (browser; gap)
   New upstream since c89b313.

# Our own traces

## Helm

1. `ng-sa-1` **shows the scrollbars only while the pointer is over the scroll area** (browser; gap)
   `HlmScrollArea` sets `visibility: 'hover'`. Missing test.
2. `ng-sa-2` **styles the thumb and track through the ngx-scrollbar CSS variables** (browser; gap)
   Missing test: the thumb color is `var(--border)`, the track is transparent and `0.625rem` thick.

## Not applicable

1. `sa-1` **describeConformance in ScrollAreaContent.test.tsx** (react-only: ScrollAreaContent.test.tsx, ref type and render prop)
2. `sa-10` **supports a custom content renderer that does not forward its ref** (react-only: ScrollAreaContent.test.tsx, the `render` prop and React refs)
3. `sa-11` **describeConformance in ScrollAreaCorner.test.tsx** (react-only: ScrollAreaCorner.test.tsx, ref type and render prop)
4. `sa-15` **describeConformance in ScrollAreaRoot.test.tsx** (react-only: ScrollAreaRoot.test.tsx, ref type and render prop)
5. `sa-36` **does not re-render parts on scroll when the corner size is unchanged** (react-only: ScrollAreaRoot.test.tsx, React context and re-renders)
6. `sa-37` **describeConformance in ScrollAreaScrollbar.test.tsx** (react-only: ScrollAreaScrollbar.test.tsx, ref type and render prop)
7. `sa-41` **supports a custom scrollbar renderer that does not forward its ref** (react-only: ScrollAreaScrollbar.test.tsx, the `render` prop and React refs)
8. `sa-45` **adds [data-hovering] when the synthetic pointer target differs from the native path** (react-only: ScrollAreaScrollbar.test.tsx, React synthetic events)
9. `sa-49` **ignores thumb clicks when the native path differs from the synthetic target** (react-only: ScrollAreaScrollbar.test.tsx, React synthetic events)
10. `sa-74` **describeConformance in ScrollAreaThumb.test.tsx** (react-only: ScrollAreaThumb.test.tsx, ref type and render prop)
11. `sa-90` **describeConformance in ScrollAreaViewport.test.tsx** (react-only: ScrollAreaViewport.test.tsx, ref type and render prop)

# Carousel traces

Neither upstream library has a carousel:

- Base UI, commit 37df60d (v1.10.0), has no carousel.
- ng-primitives, commit 9c4c57d, has no carousel.
- Not inventoried: `embla-carousel`, which shadcn builds on. It is not checked out here.
- shadcn's carousel (shadcn-ui/ui, commit b37b8de, `apps/v4/registry/bases/radix/ui/carousel.tsx`, the
  same file in `bases/base`) is the reference for the API and the classes of the rewrite. Its parts and
  behaviour are listed as our own traces below.
- 1.x tests of the carousel, commit 1018df53. Ids `old-car-<n>`, in the last part.

The carousel is helm only, by the owner's decision ("a": a styled helm wrapper around Embla, no brain
library and no model). The 1.x carousel is `libs/helm/carousel`, on `embla-carousel-angular`. The
rewrite is `libs/helm/carousel-next`; it talks to `embla-carousel` directly. There is no brain carousel,
so this folder holds only the inventory. Its tests are found in `libs/helm/carousel/src`,
`apps/ui-e2e/src/carousel` (the 1.x tests) and, through `specs.json`, in `libs/helm/carousel-next/src`
and `apps/ui-e2e/src/carousel-next` (the rewrite). This file lists our own behaviour, ids `car-<n>`.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour and no test proves it. The missing test follows.

Every test here runs in a browser, so the layer is always `browser`.

## shadcn's API

`Carousel` (`orientation`, `opts`, `plugins`, `setApi`), `CarouselContent`, `CarouselItem`,
`CarouselPrevious`, `CarouselNext` and the type `CarouselApi`. The root is a `region` with
`aria-roledescription="carousel"` and handles ArrowLeft and ArrowRight (capture phase); each item is a
`group` with `aria-roledescription="slide"`; the buttons are outline `icon-sm` buttons, disabled while
Embla's `canScrollPrev()` / `canScrollNext()` is false, read on `select` and `reInit`. `orientation`
sets Embla's `axis` over `opts.axis`. Every part has a `data-slot`.

# Our own traces

## Carousel

1. `car-1` **the root is a region with the role description carousel** (browser; covered)
   carousel.spec.ts: "should have correct aria attributes on the root element".
2. `car-2` **each item is a group with the role description slide** (browser; covered)
   carousel.spec.ts: "should have correct aria attributes on the item elements".
3. `car-3` **Embla follows the layout direction, left to right by default** (browser; covered)
   hlm-carousel.spec.ts: "defaults embla direction to ltr". hlm-carousel.spec.ts: "follows the ambient layout direction (rtl) so the carousel scrolls right-to-left".
4. `car-4` **ArrowLeft and ArrowRight on the root scroll to the previous and next slide** (browser; covered)
   hlm-carousel-navigation.spec.ts: "scrolls to the next and previous slide with ArrowRight and ArrowLeft on the root", "leaves other keys alone".
5. `car-5` **the previous and next buttons scroll, and are disabled when Embla cannot scroll that way** (browser; covered)
   hlm-carousel-navigation.spec.ts: "scrolls with the buttons and disables each at its end", "keeps the buttons in step when two scrolls land in the same frame".
6. `car-6` **orientation vertical scrolls on the y axis** (browser; covered)
   hlm-carousel-navigation.spec.ts: "scrolls on the y axis with the vertical classes when orientation is vertical".
7. `car-7` **the slide display shows the current slide and the count** (browser; covered)
   hlm-carousel-navigation.spec.ts: "shows the current slide and the count".
8. `car-8` **`opts` reach Embla, and `orientation` sets the axis over `opts.axis`** (browser; covered)
   hlm-carousel.spec.ts: "hands opts to Embla and sets the axis from the orientation over opts.axis".
9. `car-9` **changing `opts` or `plugins` re-initialises Embla with them** (browser; covered)
   hlm-carousel.spec.ts: "re-initialises Embla when opts change", "re-initialises Embla with plugins given after it started". Embla takes them through `reInit`, called from `ngOnChanges`.
10. `car-10` **the Embla API is handed out once Embla starts (`setApi`)** (browser; covered)
    hlm-carousel.spec.ts: "hands the Embla API out once, through setApi and api()".
11. `car-11` **the previous and next buttons are named "Previous slide" and "Next slide"** (browser; covered)
    hlm-carousel-navigation.spec.ts: "names the buttons Previous slide and Next slide".
12. `car-12` **every part carries its shadcn `data-slot`** (browser; covered)
    hlm-carousel.spec.ts: "gives every part its shadcn data-slot and classes".
13. `car-13` **the carousel renders on the server without touching the DOM; Embla starts only in the browser** (browser; covered)
    hlm-carousel-server.spec.ts: "renders the parts without starting Embla or touching the live document".
14. `car-14` **dragging the slides with the pointer scrolls to the next slide and updates the buttons** (browser; covered)
    carousel-next.spec.ts: "scrolls to the next slide when the slides are dragged with the pointer", "scrolls and drags on the y axis when vertical", "scrolls right to left inside dir=\"rtl\"".

## 1.x

Every 1.x test of the carousel, once, under its spec file, with its title word for word. Each is done when a test of the rewrite (`libs/helm/carousel-next`, `apps/ui-e2e/src/carousel-next`) carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/helm/carousel/src/lib/hlm-carousel.spec.ts

1. `old-car-1` **defaults embla direction to ltr** (browser)
2. `old-car-2` **follows the ambient layout direction (rtl) so the carousel scrolls right-to-left** (browser)

### apps/ui-e2e/src/carousel/carousel.spec.ts

1. `old-car-3` **should have correct aria attributes on the root element** (browser)
2. `old-car-4` **should have correct aria attributes on the item elements** (browser)

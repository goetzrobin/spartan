# Carousel traces

Neither upstream library has a carousel:

- Base UI, commit 37df60d (v1.10.0), has no carousel.
- ng-primitives, commit 9c4c57d, has no carousel.
- Not inventoried: `embla-carousel`, which shadcn uses and ours wraps through `embla-carousel-angular`. It is not checked out here.
- 1.x tests of the carousel, commit 1018df53. Ids `old-car-<n>`, in the last part.

Our carousel is helm only (`libs/helm/carousel`): `hlm-carousel` wraps an Embla carousel and adds ARIA roles, arrow keys and the previous and next buttons. There is no brain carousel, so this folder holds only the inventory; its tests are found in `libs/helm/carousel/src` and `apps/ui-e2e/src/carousel`, the default places for `carousel`. This file lists our own behaviour, ids `car-<n>`.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour and no test proves it. The missing test follows.

Every test here runs in a browser, so the layer is always `browser`.

# Our own traces

## Carousel

1. `car-1` **the root is a region with the role description carousel** (browser; covered)
   carousel.spec.ts: "should have correct aria attributes on the root element".
2. `car-2` **each item is a group with the role description slide** (browser; covered)
   carousel.spec.ts: "should have correct aria attributes on the item elements".
3. `car-3` **Embla follows the layout direction, left to right by default** (browser; covered)
   hlm-carousel.spec.ts: "defaults embla direction to ltr". hlm-carousel.spec.ts: "follows the ambient layout direction (rtl) so the carousel scrolls right-to-left".
4. `car-4` **ArrowLeft and ArrowRight on the root scroll to the previous and next slide** (browser; gap)
   `onKeydown` on `hlm-carousel`. No test.
5. `car-5` **the previous and next buttons scroll, and are disabled when Embla cannot scroll that way** (browser; gap)
   No test.
6. `car-6` **orientation vertical scrolls on the y axis** (browser; gap)
   No test.
7. `car-7` **the slide display shows the current slide and the count** (browser; gap)
   `hlm-carousel-slide-display`. No test.

## 1.x

Every 1.x test of the carousel, once, under its spec file, with its title word for word. The carousel is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/helm/carousel/src/lib/hlm-carousel.spec.ts

1. `old-car-1` **defaults embla direction to ltr** (browser)
2. `old-car-2` **follows the ambient layout direction (rtl) so the carousel scrolls right-to-left** (browser)

### apps/ui-e2e/src/carousel/carousel.spec.ts

1. `old-car-3` **should have correct aria attributes on the root element** (browser)
2. `old-car-4` **should have correct aria attributes on the item elements** (browser)

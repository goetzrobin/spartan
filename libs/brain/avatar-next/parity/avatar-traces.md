# Avatar traces

The inventory of `avatar-next`, the rewrite of the avatar on the explicit-state architecture
(`libs/brain/avatar-next`, `libs/helm/avatar-next`). The 1.x avatar (`libs/brain/avatar`, `libs/helm/avatar`) is untouched.

Sources, each test listed once:

- Base UI `packages/react/src/avatar`, commit 37df60d (v1.10.0). Ids `av-<n>`.
- ng-primitives `packages/ng-primitives/avatar`, commit 9c4c57d. Ids `ngav-<n>`.
- Our own Angular traces. Ids `ng-av-<n>`.
- 1.x tests of the avatar, commit 1018df53. Ids `old-av-<n>`, in the last part.

## The model

The image loading status is the model (`libs/brain/avatar-next/src/lib/model/brn-avatar-model.ts`), as Base UI's `imageLoadingStatus`:

- State: `idle` (no image, or an image that was not read yet), `loading`, `loaded` (with `entrance: 'starting' | 'settled'`), `error`. Every kind but `idle` holds the image the status belongs to.
- Events, all sent by `BrnAvatarImage` about its own `img`: `image-mounted` and `image-source-changed` (each with a reading of the element: `pending`, `decoded` or `broken`), `image-loaded`, `image-failed`, `image-removed`; and `entrance-rendered` and `entrance-frame-elapsed` from the runner.
- Commands: `report-status` (the `loadingStatusChange` output of the image), `await-entrance-render` (the render that writes `data-starting-style`), then `await-entrance-frame` and `cancel-entrance-frame` (a frame through `BrnTimeExecutor`).
- An avatar with two images follows the one that reported last, as Base UI's root does, and ignores the removal of the other (`ng-av-9`). Each image shows only the status that is its own.

The fallback delay is a second, small model (`brn-avatar-fallback-model.ts`): `unset`, `waiting`, `elapsed`; events `delay-input-changed` and `delay-elapsed`; commands `start-delay` (a `BrnMs` through `BrnTimeExecutor`) and `cancel-delay`.

Both have a transition table with the whole outcome for every pair (`brn-avatar-transition-table.spec.ts`, `brn-avatar-fallback-transition-table.spec.ts`).

## The directives

- `BrnAvatar` holds the program and writes the status to `data-status`.
- `BrnAvatarImage` goes on the user's own `img`. It reads the element after the first render (`complete`, `naturalWidth`), again whenever `src`, `srcset`, `sizes`, `crossorigin` or `referrerpolicy` of the element changes (a `MutationObserver`, so a binding, `NgOptimizedImage` and a change from outside Angular are all seen), and listens to `load` and `error`. It has the `loadingStatusChange` output.
- `BrnAvatarFallback` has the `delay` input.

## Differences from Base UI, all for one reason

Base UI's image has two modes. By default it is not rendered until a detached `new Image()` probe has loaded the source, and it is removed again (after an exit animation) when the status leaves `loaded`. With `keepMounted` the `img` is always in the DOM and loads in place.

An Angular attribute directive cannot add or remove its own host element, and the 1.x API is an attribute directive on the user's own `img` (which is also what lets `NgOptimizedImage` share the element). So `keepMounted` is our only mode: the image is always in the DOM and is hidden until it has loaded. A structural form would change every 1.x template. This is who is affected: nobody who comes from 1.x; a user who ports a Base UI avatar gets `keepMounted` behaviour without asking for it.

What follows from it:

- The image is hidden with `visibility: hidden` (as 1.x) and `aria-hidden="true"` (as Base UI) until it has loaded, and has `data-loading` and `data-error`. Base UI leaves the visual hiding of a `keepMounted` image to the user's CSS; we keep the 1.x inline style so a 1.x avatar does not start showing a broken-image icon.
- The fallback is hidden with `visibility: hidden` while the image is loaded or its delay has not elapsed. Base UI and ng-primitives remove it or set `display: none`. Hidden with `visibility` is also hidden from assistive technology. A hidden fallback is our form of "not rendered", as in 1.x.
- There is no detached preload (`av-15`) and no exit animation of the image (`av-41`, `av-42`): those belong to the default mode. They are listed under "Not applicable" with this reason.
- `data-starting-style` is on the image for one frame when it becomes `loaded` through an event (not when it was already complete when first read, `av-44`). Because the element already exists, a fade-in also needs the hidden state styled: `[data-loading], [data-error], [data-starting-style] { opacity: 0 }` with a transition on the image.

Known limits, the same as upstream:

- An image is read as `decoded` when `complete` and `naturalWidth > 0`, as Base UI and ng-primitives read it. An image that a browser reports with `naturalWidth` 0 (an SVG without an intrinsic size in some browsers) and that is already complete when first read is `error`.
- After a source change the element is read in the `MutationObserver` callback and relies on the browser having cleared `complete` by then, as Base UI's reset relies on it synchronously. Chromium does. This is only tested in Chromium.
- Only an `aria-hidden` written as a plain attribute is kept (`av-34`); one bound with `[attr.aria-hidden]` competes with the directive's own binding.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **react-only**, **not applicable**: the test is about React, or about the mode we cannot have. These are in the "Not applicable" section, with the reason.

Layers: `model` is a test of the pure model, `server` a server-rendering test, `browser` a directive or Playwright test.

Spec files: `brain` is `libs/brain/avatar-next/src/lib/brn-avatar.spec.ts`, `image` is `brn-avatar-image.spec.ts`, `sources` is `brn-avatar-image-sources.spec.ts`, `fallback` is `brn-avatar-fallback.spec.ts`, `server` is `brn-avatar.server.spec.ts`, `hydration` is `brn-avatar.hydration.spec.ts`, `table` and `fallback table` are the two transition tables under `model/`, `helm` is `libs/helm/avatar-next/src/lib/hlm-avatar.spec.ts`, `e2e` is `apps/ui-e2e/src/avatar-next/avatar-next.spec.ts`.

# Base UI avatar tests

## AvatarFallback.test.tsx

1. `av-2` **should not render the children if the image loaded** (browser; covered)
   brain: "should show the image and hide the fallback once the image loads". helm: "should hide the fallback when the image loads". e2e too. Our fallback is hidden, not removed.
2. `av-3` **should render the fallback if the image fails to load** (browser; covered)
   brain: "should keep the fallback visible when the image fails to load".
3. `av-4` **shows the fallback when a loaded image is unmounted** (browser; covered)
   brain: "should reset the status to idle when a loaded image is removed, and show the fallback again". e2e too.

### prop: delay

1. `av-5` **shows the fallback when the delay has elapsed** (model + browser; covered)
   fallback table: "shows the fallback when the delay has elapsed". fallback: the same title. helm and e2e too.
2. `av-6` **shows the fallback immediately when delay is 0** (model + browser; covered)
   fallback table and fallback: the same title. No timer is started.
3. `av-7` **shows the fallback when delay changes to 0** (model + browser; covered)
   fallback table and fallback: the same title.
4. `av-8` **keeps the fallback visible when delay changes from undefined to a number** (model + browser; covered)
   fallback table and fallback: the same title. `elapsed` ignores a later delay.
5. `av-9` **keeps the fallback visible across a number -> undefined -> number delay change** (model + browser; covered)
   fallback table and fallback: the same title.

### loading

1. `av-10` **keeps fallback mounted and image unmounted while the image is loading** (browser; covered)
   brain: "keeps fallback visible and image hidden while the image is loading". Our image stays in the DOM, hidden.

### regression

1. `av-11` **keeps only one of image or fallback mounted when switching to image** (browser; covered)
   brain: "should show the image and hide the fallback once the image loads". Only one of the two is visible.

## AvatarImage.test.tsx

1. `av-13` **passes native image props to the rendered image** (browser; covered)
   image: "leaves the native image attributes and the role of the image alone". The `img` is the user's own element; the directive claims none of its attributes as inputs.
2. `av-14` **shows the image when only srcSet is provided** (browser; covered)
   sources: "shows the image when only srcset is provided".

### prop: onLoadingStatusChange

Our output is `loadingStatusChange` on `BrnAvatarImage` (and on `HlmAvatarImage`).

1. `av-16` **fires when the image loads** (browser; covered)
   image: "fires loadingStatusChange when the image loads, and calls the user load handler". helm too.
2. `av-17` **fires when the image errors** (browser; covered)
   image: "fires loadingStatusChange when the image errors, and calls the user error handler".
3. `av-18` **fires for cached image errors without emitting idle** (model + browser; covered)
   table: "a cached image that is decoded when it mounts reports loaded only, never loading". image: "fires for cached image errors without emitting idle or loading".

### prop: keepMounted

Our image is always mounted, so this group is our only mode.

1. `av-19` **mounts the image while loading without preloading it** (browser; covered)
   image: the same title. No `Image` is constructed.
2. `av-20` **derives the status from the rendered element load event** (browser; covered)
   brain: "should show the image and hide the fallback once the image loads". e2e too.
3. `av-21` **keeps the image mounted when it fails to load** (browser; covered)
   brain: "should keep the fallback visible when the image fails to load".
4. `av-22` **calls the user onError handler** (browser; covered)
   image: "fires loadingStatusChange when the image errors, and calls the user error handler".
5. `av-23` **calls the user onLoad handler** (browser; covered)
   image: "fires loadingStatusChange when the image loads, and calls the user load handler".
6. `av-25` **resets the status when a rendered image changes source** (browser; covered)
   image: "resets the status when the source of the rendered image is changed from outside the directive".
7. `av-26` **resets the status when the src prop changes** (browser; covered)
   image: "resets the status when the src binding changes, and resolves again from the new load". e2e too.
8. `av-27` **renders the image in the server HTML and resolves cached images on hydration** (server + browser; covered)
   server: "renders the image in the server HTML, hidden from assistive technology, with the fallback visible". hydration: "shows the fallback and hides the image until hydration" and "resolves an image that loaded before hydration as loaded, on the first render, without a fallback flash or an enter animation". The hydration spec hydrates the page the server spec renders.
9. `av-28` **loads the image without a detached preload** (browser; covered)
   sources: the same title.
10. `av-29` **reports an error when there is no source** (browser; covered)
    sources: the same title. A change from 1.x (`avatar-1x:no-source-status`).
11. `av-30` **preserves loaded status when the render element changes** (browser; covered)
    image: "preserves loaded status when another attribute of the image changes". Only the five source attributes are observed.
12. `av-31` **hides the image from assistive technology until it loads** (browser; covered)
    image: the same title.
13. `av-32` **keeps the image hidden from assistive technology after an error** (browser; covered)
    image: the same title. e2e too.
14. `av-33` **hides the image from assistive technology again when the source changes** (browser; covered)
    image: the same title. e2e too.
15. `av-34` **preserves an explicitly provided aria-hidden value** (browser; covered)
    sources: the same title. An `aria-hidden` attribute written on the `img` in the template is read once and kept.
16. `av-35` **marks the not-loaded states with data attributes** (browser; covered)
    image: the same title.
17. `av-39` **resets the status when the source changes to an unloaded one** (browser; covered)
    image: the same title, with a real load and a real 404. e2e too.

### animations

1. `av-40` **triggers enter animation via data-starting-style when mounting** (model + browser; covered)
   table: "the entrance waits for the render that writes the starting style, then for one frame". sources: "triggers the enter animation via data-starting-style when the image loads" (a real CSS transition runs and ends) and "keeps data-starting-style on the image until the browser has painted it".
2. `av-43` **does not apply data-ending-style with keepMounted** (browser; covered)
   image: "does not apply data-ending-style when a loaded image goes back to loading".
3. `av-44` **does not replay the enter animation for a cached image on hydration** (browser; covered)
   hydration: "resolves an image that loaded before hydration as loaded, on the first render, without a fallback flash or an enter animation".

### cached images

1. `av-45` **does not flash fallback for a cached image during SSR hydration** (server + browser; covered)
   As `av-27`.
2. `av-46` **shows the image immediately for a cached src** (browser; covered)
   image: the same title.

# ng-primitives avatar tests

## avatar-component.test.ts

1. `ngav-1` **renders the fallback text** (browser; covered)
   brain: "should render the fallback when no image is provided".
2. `ngav-2` **shows the fallback when no image is provided** (browser; covered)
   brain: "should render the fallback when no image is provided".
3. `ngav-3` **renders the image with the provided source and alt text** (browser; covered)
   helm: "renders the image with the provided source and alt text, and reports its loading status". The helm avatar is our reusable component; its `img` is written in the template.
4. `ngav-4` **hides the fallback and reports loaded once a valid image loads** (browser; covered)
   helm: "should hide the fallback when the image loads". e2e too.

## avatar-fallback.test.ts

### roles & attributes

1. `ngav-5` **should apply the ngpAvatarFallback directive** (browser; covered)
   brain: "should render the fallback when no image is provided".
2. `ngav-6` **should be exportable as a template reference** (browser; covered)
   brain: "should render the fallback when no image is provided" has `#fallback="brnAvatarFallback"`.
3. `ngav-7` **should render with a numeric delay attribute** (browser; covered)
   fallback: "should render with a numeric delay attribute, and wait for it". Our input is `delay`.

### show/hide timing

1. `ngav-8` **should be visible once the delay elapses when the avatar is not loaded** (browser; covered)
   brain: "should render the fallback when no image is provided". Without a delay it is visible at once.
2. `ngav-9` **should stay hidden until a custom delay elapses** (browser; covered)
   fallback: "shows the fallback when the delay has elapsed". e2e too.
3. `ngav-10` **should be hidden once the image reports loaded** (browser; covered)
   brain: "should show the image and hide the fallback once the image loads".
4. `ngav-11` **should remain visible when the image reports an error** (browser; covered)
   brain: "should keep the fallback visible when the image fails to load".
5. `ngav-12` **should follow avatar status changes: hide on loaded, show again on error** (browser; covered)
   brain: the same title. The status is driven by `load` and `error` events of the image; there is no `setStatus`.

## avatar-image.test.ts

### roles & attributes

1. `ngav-13` **should apply the ngpAvatarImage directive to an img element** (browser; covered)
   image: "leaves the native image attributes and the role of the image alone".
2. `ngav-14` **should preserve the alt text on the image** (browser; covered)
   image: "leaves the native image attributes and the role of the image alone".
3. `ngav-15` **should be exportable as a template reference** (browser; covered)
   image: "should return false when image has no src" reads `canShow()` through `#bad="brnAvatarImage"`.

### image load/error state

1. `ngav-16` **should report loaded to the avatar when the image loads successfully** (browser; covered)
   brain: "should show the image and hide the fallback once the image loads". e2e too.
2. `ngav-17` **should report error to the avatar when the image fails to load** (browser; covered)
   brain: "should keep the fallback visible when the image fails to load". e2e too.
3. `ngav-18` **should report error to the avatar when the image has no src** (browser; covered)
   brain: "should render the fallback when the image has no src".
4. `ngav-19` **should transition between error and loaded across repeated events** (browser; covered)
   image: the same title.
5. `ngav-20` **should report loaded for an image that is already complete at construction** (browser; covered)
   image: "shows the image immediately for a cached src". hydration too.

## avatar-primitive.test.ts

### roles & attributes

1. `ngav-21` **should apply the ngpAvatar directive** (browser; covered)
   brain: "should render custom content".
2. `ngav-22` **should initially have idle status** (browser; covered)
   brain: "should initially have idle status, readable through a template reference".
3. `ngav-23` **should be exportable as a template reference** (browser; covered)
   brain: "should initially have idle status, readable through a template reference".
4. `ngav-24` **should render projected children** (browser; covered)
   brain: "should render custom content".

### status

1. `ngav-25` **should reflect status changes to the data-status attribute** (browser; covered)
   brain: the same title: `idle`, `loading`, `loaded`, `error`.

# Angular traces

## Angular

1. `ng-av-1` **works with NgOptimizedImage** (browser; covered)
   brain: "should support NgOptimizedImage".
2. `ng-av-2` **resets the status to idle when a loading or errored image is removed** (model + browser; covered)
   table: "removing the image goes back to idle without a report". brain: "should reset the status to idle when a loading image is removed" and "should reset the status to idle when an errored image is removed".
3. `ng-av-3` **sets no display style on the root, so classes decide it** (browser; covered)
   brain and helm: "should not set a display style on the host so caller classes can control visibility".
4. `ng-av-4` **reports an error when the source is removed while loading** (browser; covered)
   image: the same title.
5. `ng-av-5` **restarts the wait when the delay changes to another number before it elapsed** (browser; covered)
   fallback: the same title.
6. `ng-av-6` **a fallback stays hidden after its delay when the image has loaded meanwhile** (browser; covered)
   fallback: "stays hidden after the delay when the image has loaded meanwhile".
7. `ng-av-7` **a fallback that waits for its delay is hidden in the server HTML and across hydration** (server + browser; covered)
   server: "renders a fallback that waits for its delay as hidden". hydration: "keeps a delayed fallback hidden across hydration".
8. `ng-av-8` **lays out a group with a badge and a count** (browser; covered)
   e2e: the same title.
9. `ng-av-9` **an avatar with two images follows the one that reported last and ignores the removal of the other** (model + browser; covered)
   table: "removing an image the status does not belong to changes nothing" and "the status follows the image that reported last, and the report goes to that image". brain: "follows the image that reported last when an avatar holds two, and ignores the removal of the other".
10. `ng-av-10` **a delay that is not a finite number, or is below zero, is no delay** (browser; covered)
    fallback: "reads a delay that is not a finite number of milliseconds, or is below zero, as no delay".

## Not applicable

1. `av-1` **describeConformance in AvatarFallback.test.tsx** (react-only: ref type and render prop)
2. `av-12` **describeConformance in AvatarImage.test.tsx** (react-only: ref type and render prop)
3. `av-47` **describeConformance in AvatarRoot.test.tsx** (react-only: ref type and render prop; the file has no other test)
4. `av-15` **passes responsive image props to the loading probe** (not applicable: AvatarImage.test.tsx. Upstream's default mode loads the source in a detached `new Image()` and copies `sizes`, `srcset` and `src` to it. We have no probe: the user's `img` is always in the DOM and loads itself, so there is nothing to copy to. See "Differences from Base UI". `av-19` and `av-28` prove that no `Image` is constructed)
5. `av-24` **lets a user handler prevent the status update** (react-only: AvatarImage.test.tsx, `event.preventBaseUIHandler()`. An Angular host listener cannot be skipped by a consumer's listener on the same element)
6. `av-36` **does not override source props in a render callback** (react-only: AvatarImage.test.tsx, the `render` prop)
7. `av-37` **applies the source props after the ones configuring the request** (react-only: AvatarImage.test.tsx, the key order of render prop props)
8. `av-38` **keeps the status reported by an element that does not forward a ref** (react-only: AvatarImage.test.tsx, React refs)
9. `av-41` **applies data-ending-style before unmount** (not applicable: AvatarImage.test.tsx. Upstream's default mode keeps the `img` for an exit animation and then removes it when the status leaves `loaded`. Our directive cannot remove its host `img`, so the image never leaves on its own; `av-43` is the behaviour of the mode we have. A user who removes the `img` with `@if` animates that with Angular's `animate.leave`)
10. `av-42` **does not apply the not-loaded state attributes without keepMounted** (not applicable: AvatarImage.test.tsx. It is about the default mode, where the element exists only while loaded. Ours is always mounted, so it always has the not-loaded attributes, `av-35`)

## 1.x

Every 1.x test of the avatar, once, under its spec file, with its title word for word. A trace is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration (`libs/cli/src/generators/healthcheck/migrations/avatar-1x.json`). The tests of the rewrite keep the 1.x titles, in `brn-avatar.spec.ts`, `brn-avatar-image.spec.ts`, `brn-avatar-fallback.spec.ts`, `util/*.spec.ts` and the three helm specs of `libs/helm/avatar-next`.

### libs/brain/avatar/src/lib/brn-avatar.spec.ts

1. `old-av-1` **should compile** (browser)
2. `old-av-2` **should render custom content** (browser)
3. `old-av-3` **should render the fallback when no image is provided** (browser)
4. `old-av-4` **should not set a display style on the host so caller classes can control visibility** (browser)
5. `old-av-5` **should render the fallback when the image has no src** (browser; breaking avatar-1x:no-source-status)
   The fallback still renders and the image is still hidden; brain: "should render the fallback when the image has no src". The 1.x test also read `data-status="loading"`; the status is now `error`, as Base UI (`av-29`) and ng-primitives (`ngav-18`).
6. `old-av-6` **should show the image and hide the fallback once the image loads** (browser)
7. `old-av-7` **should keep the fallback visible when the image fails to load** (browser)
8. `old-av-8` **should support NgOptimizedImage** (browser)
9. `old-av-9` **should reset the status to idle when a loading image is removed** (browser)
10. `old-av-10` **should reset the status to idle when an errored image is removed** (browser)
11. `old-av-11` **should reset the status to idle when a loaded image is removed** (browser)

### libs/brain/avatar/src/lib/fallback/brn-avatar-fallback.spec.ts

1. `old-av-12` **should compile** (browser)

### libs/brain/avatar/src/lib/image/brn-avatar-image.spec.ts

1. `old-av-13` **should compile** (browser)
2. `old-av-14` **should return false when image has no src** (browser)
3. `old-av-15` **should return false while the image is waiting for a src** (browser)
4. `old-av-16` **should return true when the image is loaded without error** (browser)
5. `old-av-17` **should return true when a src is added after creation** (browser)

### libs/brain/avatar/src/lib/util/hex-color-for.spec.ts

1. `old-av-18` **should return a text color of white and a pink-ish background for John Doe** (browser)
2. `old-av-19` **should return a text color of white and a blue-ish background for Jane Doe** (browser)
3. `old-av-20` **should return different colors for different names** (browser)
4. `old-av-21` **should return the same style when given the same name** (browser)

### libs/brain/avatar/src/lib/util/initials.pipe.spec.ts

1. `old-av-22` **should compile** (browser)
2. `old-av-23` **should return an empty string, when an empty string is provided** (browser)
3. `old-av-24` **should return the uppercased initials of a provided name** (browser)
   Skipped in 1.x (`it.skip`). It runs, and passes, in the rewrite.
4. `old-av-25` **should not capitalize the initials, when the capitalize flag is set to false** (browser)
5. `old-av-26` **should return all initials when the firstAndLastOnly flag is set to false** (browser)
6. `old-av-27` **should split the name by the provided delimiter** (browser)

### libs/brain/avatar/src/lib/util/is-bright.spec.ts

1. `old-av-28` **should return true for white hex code** (browser)
2. `old-av-29` **should return false for black hex code** (browser)
3. `old-av-30` **should return true for a light hex code** (browser)
4. `old-av-31` **should return false for a dark hex code** (browser)
5. `old-av-32` **should support hex color shorthand, with our without hash & ignore capitalization** (browser)

### libs/helm/avatar/src/lib/hlm-avatar-fallback.spec.ts

1. `old-av-33` **should compile** (browser)
2. `old-av-34` **should contain the default classes if no inputs are provided** (browser)
3. `old-av-35` **should add any user defined classes** (browser)
4. `old-av-36` **should merge bg-destructive correctly when set as user defined class, therefore removing bg-muted** (browser)

### libs/helm/avatar/src/lib/hlm-avatar-image.spec.ts

1. `old-av-37` **should compile** (browser)
2. `old-av-38` **should add the default classes if no inputs are provided** (browser)
3. `old-av-39` **should add any user defined classes** (browser)
   The 1.x test asserted inside a `setTimeout` that nothing awaited, so it never checked anything. The test of the rewrite asserts directly.

### libs/helm/avatar/src/lib/hlm-avatar.spec.ts

1. `old-av-40` **should compile** (browser)
2. `old-av-41` **should add the default classes if no inputs are provided** (browser)
3. `old-av-42` **should not set a display style on the host so caller classes can control visibility** (browser)
4. `old-av-43` **should add any user defined classes** (browser)
5. `old-av-44` **should support the size input** (browser)
6. `old-av-45` **should support brn directives** (browser)
7. `old-av-46` **should hide the fallback when the image loads** (browser)

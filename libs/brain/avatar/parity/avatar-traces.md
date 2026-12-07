# Avatar traces

Sources, each test listed once:

- Base UI `packages/react/src/avatar`, commit c89b313. Ids `av-<n>`.
- ng-primitives `packages/ng-primitives/avatar`, commit 9c4c57d. Ids `ngav-<n>`.
- Our own Angular traces. Ids `ng-av-<n>`.

The avatar (`libs/brain/avatar`) has three directives:

- `BrnAvatar` holds the status (`idle`, `loading`, `loaded`, `error`) and writes it to `data-status`.
- `BrnAvatarImage` goes on the user's own `img`. It reads the status from that element's `load` and `error` events. The image is never removed: it is hidden with `visibility: hidden` until it has loaded. Base UI calls this mode `keepMounted`; it is our only mode. There is no detached preload.
- `BrnAvatarFallback` is hidden with `visibility: hidden` while the status is `loaded`. Base UI and ng-primitives remove the fallback instead; a hidden fallback is our form of "not rendered".

Hidden with `visibility` also means hidden from assistive technology, so we never write `aria-hidden`.

What we do not have: a fallback `delay`, an output for status changes, a status reset when the `src` changes, an `error` status for an image without a source, data attributes on the image, and enter or exit animation attributes.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the test is about React, or about an API with no counterpart here. These are in the last section.

Layers: every test here is a **browser** test.

Spec files: `brain` is `libs/brain/avatar/src/lib/brn-avatar.spec.ts`, `brain image` is `libs/brain/avatar/src/lib/image/brn-avatar-image.spec.ts`, `helm` is `libs/helm/avatar/src/lib/hlm-avatar.spec.ts`.

# Base UI avatar tests

## AvatarFallback.test.tsx

1. `av-2` **should not render the children if the image loaded** (browser; covered)
   brain: "should show the image and hide the fallback once the image loads". helm: "should hide the fallback when the image loads". Our fallback is hidden, not removed.
2. `av-3` **should render the fallback if the image fails to load** (browser; covered)
   brain: "should keep the fallback visible when the image fails to load".
3. `av-4` **shows the fallback when a loaded image is unmounted** (browser; covered)
   brain: "should reset the status to idle when a loaded image is removed". The fallback is hidden only while the status is `loaded`, so `idle` shows it.

### prop: delay

1. `av-5` **shows the fallback when the delay has elapsed** (browser; missing feature)
   `BrnAvatarFallback` has no `delay` input.
2. `av-6` **shows the fallback immediately when delay is 0** (browser; missing feature)
   No `delay` input.
3. `av-7` **shows the fallback when delay changes to 0** (browser; missing feature)
   No `delay` input.
4. `av-8` **keeps the fallback visible when delay changes from undefined to a number** (browser; missing feature)
   No `delay` input.
5. `av-9` **keeps the fallback visible across a number -> undefined -> number delay change** (browser; missing feature)
   No `delay` input.

### loading

1. `av-10` **keeps fallback mounted and image unmounted while the image is loading** (browser; covered)
   brain: "should render the fallback when the image has no src". The status is `loading`, the image is hidden and the fallback is visible. Our image stays in the DOM.

### regression

1. `av-11` **keeps only one of image or fallback mounted when switching to image** (browser; covered)
   brain: "should show the image and hide the fallback once the image loads". Only one of the two is visible.

## AvatarImage.test.tsx

1. `av-14` **shows the image when only srcSet is provided** (browser; gap)
   An `img` with only `srcset` fires `load` like any other. Missing test: an image with `srcset` and no `src` loads and hides the fallback.

### prop: onLoadingStatusChange

1. `av-16` **fires when the image loads** (browser; missing feature)
   No output for status changes. The status is readable as `BrnAvatar.status()` and `data-status`.
2. `av-17` **fires when the image errors** (browser; missing feature)
   No output for status changes.
3. `av-18` **fires for cached image errors without emitting idle** (browser; missing feature)
   No output for status changes.

### prop: keepMounted

Our image is always mounted, so this group is our only mode.

1. `av-19` **mounts the image while loading without preloading it** (browser; gap)
   We never create a detached `Image`. Missing test: while an image with a `src` loads, it is in the DOM with its `src`, the fallback is visible, and no `Image` was constructed.
2. `av-20` **derives the status from the rendered element load event** (browser; covered)
   brain: "should show the image and hide the fallback once the image loads".
3. `av-21` **keeps the image mounted when it fails to load** (browser; covered)
   brain: "should keep the fallback visible when the image fails to load". Our image is never removed.
4. `av-22` **calls the user onError handler** (browser; gap)
   Missing test: a `(error)` listener on the `img` still runs next to ours.
5. `av-23` **calls the user onLoad handler** (browser; gap)
   Missing test: a `(load)` listener on the `img` still runs next to ours.
6. `av-25` **resets the status when a rendered image changes source** (browser; missing feature)
   The status stays `loaded` until the new source fires `load` or `error`; it does not go back to `loading`.
7. `av-26` **resets the status when the src prop changes** (browser; missing feature)
   As `av-25`.
8. `av-27` **renders the image in the server HTML and resolves cached images on hydration** (browser; gap)
   `BrnAvatarImage` checks `complete` and `naturalWidth` when it is created. Missing test: a server-rendered avatar with a cached image hydrates as `loaded` without showing the fallback.
9. `av-28` **loads the image without a detached preload** (browser; gap)
   Missing test: no `Image` is constructed while the avatar loads.
10. `av-29` **reports an error when there is no source** (browser; missing feature)
    An image without a source stays `loading`; brain "should render the fallback when the image has no src" checks exactly that.
11. `av-31` **hides the image from assistive technology until it loads** (browser; covered)
    brain: "should render the fallback when the image has no src" (hidden while loading) and "should show the image and hide the fallback once the image loads" (visible once loaded). We hide with `visibility`, not `aria-hidden`.
12. `av-32` **keeps the image hidden from assistive technology after an error** (browser; gap)
    Missing test: after `error` the image still has `visibility: hidden`.
13. `av-33` **hides the image from assistive technology again when the source changes** (browser; missing feature)
    No status reset on a new source (see `av-25`).
14. `av-35` **marks the not-loaded states with data attributes** (browser; missing feature)
    The image has no `data-loading` or `data-error`. The root has `data-status`.
15. `av-39` **resets the status when the source changes to an unloaded one** (browser; missing feature)
    As `av-25`.

### animations

1. `av-40` **triggers enter animation via data-starting-style when mounting** (browser; missing feature)
   The image has no `data-starting-style`.
2. `av-44` **does not replay the enter animation for a cached image on hydration** (browser; missing feature)
   No enter animation attributes.

### cached images

1. `av-45` **does not flash fallback for a cached image during SSR hydration** (browser; gap)
   As `av-27`, in the default mode.
2. `av-46` **shows the image immediately for a cached src** (browser; gap)
   Missing test: an image that is already `complete` when the directive is created is `loaded` at once.

# ng-primitives avatar tests

## avatar-component.test.ts

1. `ngav-1` **renders the fallback text** (browser; covered)
   brain: "should render the fallback when no image is provided".
2. `ngav-2` **shows the fallback when no image is provided** (browser; covered)
   brain: "should render the fallback when no image is provided".
3. `ngav-4` **hides the fallback and reports loaded once a valid image loads** (browser; covered)
   helm: "should hide the fallback when the image loads". The helm avatar is our reusable component.

## avatar-fallback.test.ts

### roles & attributes

1. `ngav-5` **should apply the ngpAvatarFallback directive** (browser; covered)
   brain: "should render the fallback when no image is provided".
2. `ngav-6` **should be exportable as a template reference** (browser; gap)
   `BrnAvatarFallback` is exported as `brnAvatarFallback`. Missing test: a template reference to it.
3. `ngav-7` **should render with a numeric delay attribute** (browser; missing feature)
   No `delay` input.

### show/hide timing

1. `ngav-8` **should be visible once the delay elapses when the avatar is not loaded** (browser; covered)
   brain: "should render the fallback when no image is provided". Without a delay it is visible at once.
2. `ngav-9` **should stay hidden until a custom delay elapses** (browser; missing feature)
   No `delay` input.
3. `ngav-10` **should be hidden once the image reports loaded** (browser; covered)
   brain: "should show the image and hide the fallback once the image loads".
4. `ngav-11` **should remain visible when the image reports an error** (browser; covered)
   brain: "should keep the fallback visible when the image fails to load".
5. `ngav-12` **should follow avatar status changes: hide on loaded, show again on error** (browser; gap)
   Missing test: one avatar goes from `loaded` to `error`, and the fallback is hidden, then visible again.

## avatar-image.test.ts

### roles & attributes

1. `ngav-13` **should apply the ngpAvatarImage directive to an img element** (browser; gap)
   Missing test: the image is in the document with the role `img`.
2. `ngav-14` **should preserve the alt text on the image** (browser; gap)
   We never touch `alt`. Missing test: the `alt` of the template is still on the image.
3. `ngav-15` **should be exportable as a template reference** (browser; covered)
   brain image: "should return false when image has no src" reads `canShow()` through `#bad="brnAvatarImage"`.

### image load/error state

1. `ngav-16` **should report loaded to the avatar when the image loads successfully** (browser; covered)
   brain: "should show the image and hide the fallback once the image loads".
2. `ngav-17` **should report error to the avatar when the image fails to load** (browser; covered)
   brain: "should keep the fallback visible when the image fails to load".
3. `ngav-18` **should report error to the avatar when the image has no src** (browser; missing feature)
   An image without a source stays `loading` (see `av-29`).
4. `ngav-19` **should transition between error and loaded across repeated events** (browser; gap)
   Each `load` and `error` event sets the status. Missing test: error, load, error on one image.
5. `ngav-20` **should report loaded for an image that is already complete at construction** (browser; gap)
   As `av-46`.

## avatar-primitive.test.ts

### roles & attributes

1. `ngav-21` **should apply the ngpAvatar directive** (browser; covered)
   brain: "should render custom content".
2. `ngav-22` **should initially have idle status** (browser; gap)
   Missing test: an avatar without an image has `data-status="idle"`.
3. `ngav-23` **should be exportable as a template reference** (browser; gap)
   `BrnAvatar` is exported as `brnAvatar`. Missing test: a template reference to it.
4. `ngav-24` **should render projected children** (browser; covered)
   brain: "should render custom content".

### status

1. `ngav-25` **should reflect status changes to the data-status attribute** (browser; covered)
   brain: "should reset the status to idle when a loaded image is removed" sees `loading`, `loaded` and `idle` on `data-status`.

# Angular traces

## Angular

1. `ng-av-1` **works with NgOptimizedImage** (browser; covered)
   brain: "should support NgOptimizedImage".
2. `ng-av-2` **resets the status to idle when a loading or errored image is removed** (browser; covered)
   brain: "should reset the status to idle when a loading image is removed" and "should reset the status to idle when an errored image is removed".
3. `ng-av-3` **sets no display style on the root, so classes decide it** (browser; covered)
   brain and helm: "should not set a display style on the host so caller classes can control visibility".

## Not applicable

1. `av-1` **describeConformance in AvatarFallback.test.tsx** (react-only: ref type and render prop)
2. `av-12` **describeConformance in AvatarImage.test.tsx** (react-only: ref type and render prop)
3. `av-47` **describeConformance in AvatarRoot.test.tsx** (react-only: ref type and render prop; the file has no other test)
4. `av-13` **passes native image props to the rendered image** (react-only: AvatarImage.test.tsx, prop forwarding; our `img` is the user's own element)
5. `av-15` **passes responsive image props to the loading probe** (AvatarImage.test.tsx: we have no loading probe, the rendered `img` loads itself)
6. `av-24` **lets a user handler prevent the status update** (AvatarImage.test.tsx: Base UI's `preventBaseUIHandler` event API, which spartan does not offer)
7. `av-30` **preserves loaded status when the render element changes** (react-only: AvatarImage.test.tsx, the `render` prop)
8. `av-34` **preserves an explicitly provided aria-hidden value** (AvatarImage.test.tsx: we never write `aria-hidden`, so there is nothing to preserve)
9. `av-36` **does not override source props in a render callback** (react-only: AvatarImage.test.tsx, the `render` prop)
10. `av-37` **applies the source props after the ones configuring the request** (react-only: AvatarImage.test.tsx, the key order of render prop props)
11. `av-38` **keeps the status reported by an element that does not forward a ref** (react-only: AvatarImage.test.tsx, React refs)
12. `av-41` **applies data-ending-style before unmount** (AvatarImage.test.tsx: our image is never removed, only the keepMounted mode exists)
13. `av-42` **does not apply the not-loaded state attributes without keepMounted** (AvatarImage.test.tsx: only the keepMounted mode exists)
14. `av-43` **does not apply data-ending-style with keepMounted** (AvatarImage.test.tsx: we have no animation attributes at all; see `av-40`)
15. `ngav-3` **renders the image with the provided source and alt text** (avatar-component.test.ts: our helm avatar has no `src` or `alt` input; the `img` is written in the template)

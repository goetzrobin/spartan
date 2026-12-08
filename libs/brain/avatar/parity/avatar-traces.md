# Avatar traces

Sources, each test listed once:

- Base UI `packages/react/src/avatar`, commit c89b313. Ids `av-<n>`.
- ng-primitives `packages/ng-primitives/avatar`, commit 9c4c57d. Ids `ngav-<n>`.
- Our own Angular traces. Ids `ng-av-<n>`.
- 1.x tests of the avatar, commit 1018df53. Ids `old-av-<n>`, in the last part.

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

## 1.x

Every 1.x test of the avatar, once, under its spec file, with its title word for word. The avatar is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/avatar/src/lib/brn-avatar.spec.ts

1. `old-av-1` **should compile** (browser)
2. `old-av-2` **should render custom content** (browser)
3. `old-av-3` **should render the fallback when no image is provided** (browser)
4. `old-av-4` **should not set a display style on the host so caller classes can control visibility** (browser)
5. `old-av-5` **should render the fallback when the image has no src** (browser)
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
   Skipped in 1.x (`it.skip`): it does not run today.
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

### libs/helm/avatar/src/lib/hlm-avatar.spec.ts

1. `old-av-40` **should compile** (browser)
2. `old-av-41` **should add the default classes if no inputs are provided** (browser)
3. `old-av-42` **should not set a display style on the host so caller classes can control visibility** (browser)
4. `old-av-43` **should add any user defined classes** (browser)
5. `old-av-44` **should support the size input** (browser)
6. `old-av-45` **should support brn directives** (browser)
7. `old-av-46` **should hide the fallback when the image loads** (browser)

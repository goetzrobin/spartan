# Sonner traces

Sources, each test listed once:

- Base UI `packages/react/src/toast`, commit 37df60d (v1.10.0). Ids `toast-<n>`. Each `describeConformance` call is one line.
- ng-primitives `packages/ng-primitives/toast`, commit 9c4c57d. Ids `ngtoast-<n>`.
- Our own Angular-specific traces: ids `ng-toast-<n>`, in the last part.
- shadcn third-party lib sonner 2.0.8, commit 8e4662b (github.com/emilkowalski/sonner). Ids `sonner-<n>`: its 49 Playwright tests in `test/tests/basic.spec.ts`, run against the page in `test/src/app`. It is the scored reference of the Sonner row.

The Base UI and ng-primitives toast traces live in the toast-next inventory (`libs/brain/toast-next/parity/toast-traces.md`) and are scored on the Toast row of the parity map, not on the Sonner row: toast-next follows Base UI, and this port stays as the 1.x sonner. The 25 of them that the sonner specs tag stay here as `shared toast:<id>` pointers, because a tag must name a trace of an inventory that scans those specs; a pointer is done only when toast-next proves its trace.

- 1.x tests of the sonner toaster, commit 1018df53. Ids `old-son-<n>`, in the last part.

Our sonner (`libs/brain/sonner`) is a port of `sonner`: a global `toast()` function writes to one signal state, and `brn-sonner-toaster` renders it. So the API differs from both upstream libraries. A toast is added and updated with `toast(message, options)` (a second call with the same `id` updates it), closed with `toast.dismiss(id)`, and follows a promise with `toast.promise`. There is no provider, no anchored toast and no F6: the toaster takes focus with a hotkey (Alt+T by default). Swipe is vertical only, toward the toaster's edge. Hover and a pointer down expand the toaster and pause the timers; focus and window focus do not.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable** and **react-only**: the test is about React, or about a part of the other design that ours does not have. The reason follows.

Every test here runs in a browser, so the layer is always `browser`.

Spec file: `brn-toaster.spec.ts` in `libs/brain/sonner/src/lib`. The helm toaster has no tests, and there are no e2e tests.

A family (`it.each`) is one line. On a third-party trace, **covered** names the test of ours that proves it, but that test does not carry the id as a tag yet: the inventory was added without touching any test. Until someone adds the tag, the tool counts the trace open and prints a drift warning for it. "Reading" means I read our code and ran nothing.

# Base UI and ng-primitives toast tests

These traces moved to the toast-next inventory (`libs/brain/toast-next/parity/toast-traces.md`) and are scored there, on the Toast row. The tests of this sonner port still carry the tags below, so each stays here as a pointer to its trace in toast-next: it is done when toast-next proves it, never by a sonner test.

## ToastAction.test.tsx

1. `toast-3` **forwards actionProps to the button** (browser; shared toast:toast-3)
2. `toast-5` **renders content passed through the render prop** (browser; shared toast:toast-5)
3. `toast-7` **renders the toast action content through a childless render prop** (browser; shared toast:toast-7)

## createToastManager.test.tsx

1. `toast-16` **adds a toast** (browser; shared toast:toast-16)
2. `toast-17` **returns a toast id** (browser; shared toast:toast-17)
3. `toast-18` **upserts a toast when adding with an existing id** (browser; shared toast:toast-18)
4. `toast-19` **adds a toast with the loading state that is updated with the success state** (browser; shared toast:toast-19)
5. `toast-23` **updates a toast** (browser; shared toast:toast-23)
6. `toast-25` **resets the auto-dismiss timer when updating with the same timeout value** (browser; shared toast:toast-25)

## store.test.ts

1. `toast-100` **uses the loading id to update an existing toast while the promise is pending** (browser; shared toast:toast-100)

## useToastManager.test.tsx

1. `toast-122` **dismisses the toast after the specified timeout** (browser; shared toast:toast-122)
2. `toast-123` **renders the title** (browser; shared toast:toast-123)
3. `toast-129` **applies correct ARIA attributes for high priority toasts** (browser; shared toast:toast-129)
4. `toast-130` **displays success state as description after promise resolves** (browser; shared toast:toast-130)
5. `toast-132` **passes data when success is a function** (browser; shared toast:toast-132)
6. `toast-145` **updates the toast** (browser; shared toast:toast-145)

## ToastViewport.test.tsx

1. `toast-182` **gets focused when F6 is pressed** (browser; shared toast:toast-182)

## toast-component.test.ts

1. `ngtoast-1` **renders the toast content into a placement container** (browser; shared toast:ngtoast-1)
2. `ngtoast-3` **exposes the container as a polite live region by default** (browser; shared toast:ngtoast-3)

## toast-manager-behaviour.test.ts

1. `ngtoast-46` **adds a container for every placement before the first toast** (browser; shared toast:ngtoast-46)
2. `ngtoast-47` **shows a toast in the container created ahead of it, whatever its placement** (browser; shared toast:ngtoast-47)
3. `ngtoast-54` **lets a per-call duration override the configured duration** (browser; shared toast:ngtoast-54)

## toast-primitive.test.ts

1. `ngtoast-82` **dismisses the toast after the duration elapses** (browser; shared toast:ngtoast-82)

## toast-update.test.ts

1. `ngtoast-107` **restarts the timer when only the context changes** (browser; shared toast:ngtoast-107)
2. `ngtoast-108` **restarts the timer with the new duration** (browser; shared toast:ngtoast-108)

# sonner library tests

The tests of the sonner library 2.0.8 (`test/tests/basic.spec.ts`), in file order. Every one is a Playwright test of the demo page, so the layer is `browser`.

## test/tests/basic.spec.ts

### Basic functionality

1. `sonner-1` **toast is rendered and disappears after the default timeout** (browser; gap)
   Reading: brn-toast.ts startTimer deletes the toast after the toaster duration (default toastLifetime 4000 in brn-toaster.token.ts). Our tests prove a custom duration only, not the default. No test.
2. `sonner-2` **various toast types are rendered correctly** (browser; gap)
   Reading: toast.success/error and action are in state.ts and rendered by brn-toast.ts with data-type; specs render a success toast and an action, but none checks several types in turn. No test.
3. `sonner-3` **show correct toast content based on promise state** (browser; covered)
   libs/brain/sonner/src/lib/brn-toaster.spec.ts: "should show correct toast content based on promise state [toast-19, toast-100, toast-130, toast-132]".
4. `sonner-4` **handle toast promise rejections** (unit; missing feature)
   toast.promise returns the toast id, not an object with unwrap() that rejects with the original error.
5. `sonner-5` **promise toast with extended configuration** (browser; missing feature)
   success in toast.promise cannot return an extended object ({message, description, ...}); only a string or component, and the loading call description stays after success.
6. `sonner-6` **promise toast with extended error configuration** (browser; missing feature)
   error in toast.promise cannot return an extended object with an action (Retry) and other toast options; only a message.
7. `sonner-7` **promise toast with Error object rejection** (browser; gap)
   Reading: state.ts promise() passes the caught error to data.error when it is a function and shows its result as an error toast. No test.
8. `sonner-8` **render custom jsx in toast** (browser; gap)
   Reading: toast.custom(component) in state.ts renders the component through ngComponentOutlet in brn-toast.ts. No test.
9. `sonner-9` **toast is removed after swiping down** (browser; gap)
   Reading: brn-toast.ts onPointerMove/onPointerUp dismiss after a vertical swipe past swipeThreshold toward the bottom edge. No test.
10. `sonner-10` **dismissible toast is not removed when dragged** (browser; gap)
    Reading: brn-toast.ts ignores pointer moves and pointer up when dismissible is false. No test.
11. `sonner-11` **toast is removed after swiping up** (browser; gap)
    Reading: for top positions brn-toast.ts clamps the swipe upward and dismisses past the threshold. No test.
12. `sonner-12` **toast is not removed when hovered** (browser; gap)
    Reading: hover sets _expanded in brn-toaster.ts and brn-toast.ts pauses its timer while expanded. No test.
13. `sonner-13` **toast is not removed if duration is set to infinity** (browser; gap)
    Reading: brn-toast.ts skips the timer when duration is Number.POSITIVE_INFINITY. No test.
14. `sonner-14` **toast is not removed when event prevented in action** (browser; gap)
    Reading: brn-toast.ts onActionClick does not delete the toast when event.defaultPrevented. No test.
15. `sonner-15` **toast's auto close callback gets executed correctly** (browser; gap)
    Reading: brn-toast.ts startTimer calls toast.onAutoClose before deleting. No test.
16. `sonner-16` **toast's dismiss callback gets executed correctly** (browser; gap)
    Reading: brn-toast.ts onPointerUp calls onDismiss when a swipe passes the threshold. No test.
17. `sonner-17` **toaster's theme should be light** (browser; gap)
    Reading: theme defaults to light and is bound as data-theme (not data-sonner-theme) on the toaster list. No test of the light default.
18. `sonner-18` **toaster's theme should be dark** (browser; covered)
    libs/brain/sonner/src/lib/brn-toaster.spec.ts: "should reflect toaster dark theme correctly [ng-toast-5]". Ours uses data-theme instead of data-sonner-theme.
19. `sonner-19` **toaster's theme should be changed** (browser; gap)
    Reading: _actualTheme in brn-toaster.ts is a linkedSignal on the theme input, so changing it updates data-theme. No test.
20. `sonner-20` **return focus to the previous focused element** (browser; gap)
    Reading: brn-toaster.ts handleFocus stores the previously focused element and handleBlur restores focus to it. No test.
21. `sonner-21` **toaster's dir prop is reflected correctly** (browser; missing feature)
    The toaster has no dir input; direction comes only from CDK Directionality.
22. `sonner-22` **toaster respects the HTML's dir attribute** (browser; gap)
    Reading: dir is bound from CDK Directionality, which reads the document dir when it is created, so a dir set on html later may not be picked up. No test.
23. `sonner-23` **toaster respects its own dir attribute over HTML's** (browser; missing feature)
    No dir input on the toaster to override the document direction (only an ancestor CDK dir directive).
24. `sonner-24` **show correct toast content when updating** (browser; covered)
    libs/brain/sonner/src/lib/brn-toaster.spec.ts: "should reset duration on a toast update [toast-17, toast-18, toast-23, toast-25, toast-145, ngtoast-107]".
25. `sonner-25` **should update toast content and duration after 3 seconds** (browser; covered)
    libs/brain/sonner/src/lib/brn-toaster.spec.ts: "should allow duration updates on toast update [ngtoast-108]". Ours checks a longer new duration, not a shorter one closing early.
26. `sonner-26` **cancel button is rendered with custom styles** (browser; covered)
    libs/brain/sonner/src/lib/brn-toaster.spec.ts: "should render cancel button custom styles [ng-toast-3]".
27. `sonner-27` **cancel button dismisses the custom toast with empty id** (browser; gap)
    Reading: a custom component gets no toast object or id, and state.ts custom() returns the empty id while create() assigns a counter id, so toast.dismiss of the returned id misses. No test.
28. `sonner-28` **action button is rendered with custom styles** (browser; covered)
    libs/brain/sonner/src/lib/brn-toaster.spec.ts: "should render action button custom styles [toast-3, ng-toast-4]".
29. `sonner-29` **string description is rendered** (browser; gap)
    Reading: brn-toast.ts renders a string description in [data-description]. The axe test passes one but does not assert it. No test.
30. `sonner-30` **ReactNode description is rendered** (browser; gap)
    Reading: brn-toast.ts renders a component description through ngComponentOutlet. No test.
31. `sonner-31` **aria labels are custom** (browser; missing feature)
    No containerAriaLabel or closeButtonAriaLabel; the section label and the "Close toast" label are hard-coded.
32. `sonner-32` **toast with toasterId only appears in the correct Toaster** (browser; missing feature)
    No toasterId: one global toast state, and toasts are split across lists only by position.
33. `sonner-33` **toast without toasterId only appears in the global Toaster** (browser; missing feature)
    No toasterId, so there is no notion of a global versus a named toaster.
34. `sonner-34` **toast with testId renders data-testid attribute correctly** (browser; gap)
    Reading: brn-toast.ts binds attr.data-testid to toast().testId. No test.
35. `sonner-35` **toast without testId does not have data-testid attribute** (browser; gap)
    Reading: attr.data-testid is null when testId is unset, so the attribute is absent. No test.
36. `sonner-36` **promise toast with testId maintains testId through state changes** (browser; gap)
    Reading: promise updates merge into the existing toast in state.ts create(), keeping testId. No test.
37. `sonner-37` **classNames.default is only applied to toasts without a type** (browser; gap)
    Reading: brn-toast.ts adds classes[type] for the toast type, so classes.default applies only to default toasts. No test.
38. `sonner-38` **custom icon is only rendered once in a promise toast** (browser; missing feature)
    A promise success callback cannot return {message, icon}; a custom icon per promise result is not possible.
39. `sonner-39` **icons are hidden from assistive technology** (browser; missing feature)
    Icons in brn-icon.ts and the close button svg in brn-toast.ts have no aria-hidden.
40. `sonner-40` **toast created before the Toaster mounts is still shown** (browser; missing feature)
    The toaster constructor calls toastState.reset(), so toasts created before it mounts are cleared.
41. `sonner-41` **a new toast reusing the id of a dismissed toast does not inherit its props** (browser; gap)
    Reading: dismissal filters the toast out of state, so a new toast with the same id is created fresh in state.ts create(). No test.
42. `sonner-42` **dismissed toasts do not pile up in the history** (unit; missing feature)
    No toast.getHistory(); there is no toast history at all.
43. `sonner-43` **toast is not dismissed by a fast swipe in a direction that is not allowed** (browser; gap)
    Reading: no swipeDirections input; brn-toast.ts onPointerMove cancels the gesture on horizontal movement, so a sideways flick never dismisses. No test.
44. `sonner-44` **toast() clears the loading state of a toast with the same id** (browser; gap)
    Reading: state.ts create() sets type to default on an update without type, which hides the loader. No test.
45. `sonner-45` **toast.custom() clears the loading state of a toast with the same id** (browser; gap)
    Reading: toast.custom with an existing id goes through create() and resets type to default. No test.
46. `sonner-46` **toast recreated right after being dismissed stays on screen** (browser; gap)
    Reading: toast.dismiss removes the toast from state at once, so a recreated toast with the same id is added fresh. No test.
47. `sonner-47` **description fills the width of the toast** (browser; gap)
    Reading: brn-toaster.css makes [data-content] a flex column with flex 1, so the description can fill the width. No test.
48. `sonner-48` **action button stays right aligned** (browser; gap)
    Reading: brn-toaster.css places [data-button] after the flex 1 content with margin-left, keeping it at the end. No test.
49. `sonner-49` **toast is dismissed by a fast swipe in an allowed direction** (browser; missing feature)
    No swipeDirections and no horizontal swipe; swipe is vertical only toward the toaster edge.

# Our own traces

## Angular-specific

1. `ng-toast-1` **a toast with a description and an action has no accessibility violations** (browser; covered)
   brn-toaster.spec.ts: "should not have accessibility violations".
2. `ng-toast-2` **classes from the toast options reach the toast** (browser; covered)
   brn-toaster.spec.ts: "should render toast with custom class".
3. `ng-toast-3` **cancelButtonStyle styles the cancel button** (browser; covered)
   brn-toaster.spec.ts: "should render cancel button custom styles".
4. `ng-toast-4` **actionButtonStyle reaches the action button** (browser; covered)
   brn-toaster.spec.ts: "should render action button custom styles".
5. `ng-toast-5` **the toaster theme is on the list as data-theme** (browser; covered)
   brn-toaster.spec.ts: "should reflect toaster dark theme correctly".
6. `ng-toast-6` **closeButton on the toaster adds a close button, and a toast can override it either way** (browser; covered)
   brn-toaster.spec.ts: "should show close button correctly". brn-toaster.spec.ts: "should not show close button if the toast has closeButton false". brn-toaster.spec.ts: "should show close button if the toast has closeButton true".
7. `ng-toast-7` **an icon template on the toaster replaces the default icon of its type** (browser; covered)
   brn-toaster.spec.ts: "should render the custom icon when provided".
8. `ng-toast-8` **the system theme listener is removed from the media query list it was added to** (browser; covered)
   brn-toaster.spec.ts: "should remove the theme preference listener from the media query list it was added to".
9. `ng-toast-9` **an update keeps the toast open for its full duration** (browser; covered)
   brn-toaster.spec.ts: "should not immediately close the toast when reset".

## 1.x

Every 1.x test of the sonner toaster, once, under its spec file, with its title word for word. The sonner toaster is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/sonner/src/lib/brn-toaster.spec.ts

1. `old-son-1` **should render a toast** (browser)
2. `old-son-2` **should render each toast as a list item inside the toaster list** (browser)
3. `old-son-3` **should render the polite live region before the first toast** (browser)
4. `old-son-4` **should announce important toasts assertively** (browser)
5. `old-son-5` **should not have accessibility violations** (browser)
6. `old-son-6` **should show a toast with custom duration** (browser)
7. `old-son-7` **should reset duration on a toast update** (browser)
8. `old-son-8` **should allow duration updates on toast update** (browser)
9. `old-son-9` **should show correct toast content based on promise state** (browser)
10. `old-son-10` **should focus the toast when hotkey is pressed** (browser)
11. `old-son-11` **should not immediately close the toast when reset** (browser)
12. `old-son-12` **should render toast with custom class** (browser)
13. `old-son-13` **should render cancel button custom styles** (browser)
14. `old-son-14` **should render action button custom styles** (browser)
15. `old-son-15` **should reflect toaster dark theme correctly** (browser)
16. `old-son-16` **should show close button correctly** (browser)
17. `old-son-17` **should not show close button if the toast has closeButton false** (browser)
18. `old-son-18` **should show close button if the toast has closeButton true** (browser)
19. `old-son-19` **should render the custom icon when provided** (browser)
20. `old-son-20` **should remove the theme preference listener from the media query list it was added to** (browser)
21. `old-son-21` **should render the custom action when provided** (browser)

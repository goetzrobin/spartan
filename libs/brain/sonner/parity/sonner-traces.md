# Sonner traces

Sources, each test listed once:

- Base UI `packages/react/src/toast`, commit 37df60d (v1.10.0). Ids `toast-<n>`. Each `describeConformance` call is one line.
- ng-primitives `packages/ng-primitives/toast`, commit 9c4c57d. Ids `ngtoast-<n>`.
- Our own Angular-specific traces: ids `ng-toast-<n>`, in the last part.
- shadcn third-party lib sonner 2.0.8, commit 8e4662b (github.com/emilkowalski/sonner). Ids `sonner-<n>`: its 49 Playwright tests in `test/tests/basic.spec.ts`, run against the page in `test/src/app`. It is the scored reference of the Sonner row.

The Base UI and ng-primitives toast traces are scored on the Toast row of the parity map, not on the Sonner row: a future toast-next follows Base UI, and this port stays as the 1.x sonner. They stay in this file because the sonner specs carry their tags, and a tag must name a trace of an inventory that scans those specs.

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

# Base UI toast tests

## ToastAction.test.tsx

1. `toast-1` **describeConformance in ToastAction.test.tsx** (react-only: ref type and render prop)
2. `toast-2` **performs an action when clicked** (browser; gap)
   The action button calls `action.onClick`, then closes the toast unless the click was prevented. No test.
3. `toast-3` **forwards actionProps to the button** (browser; covered)
   brn-toaster.spec.ts: "should render action button custom styles". Ours takes a style (`actionButtonStyle`) and classes (`classes.actionButton`), not any button prop.
4. `toast-4` **does not render if it has no children** (browser; gap)
   Without `action` no button is rendered. No test.
5. `toast-5` **renders content passed through the render prop** (browser; covered)
   brn-toaster.spec.ts: "should render the custom action when provided". The Angular form is a `brnToastAction` template with the action and the toast as context.
6. `toast-6` **does not render a childless render prop when there is no action content** (browser; gap)
   The template is only rendered when the toast has an `action`. No test.
7. `toast-7` **renders the toast action content through a childless render prop** (browser; covered)
   brn-toaster.spec.ts: "should render the custom action when provided". As `toast-5`.

## ToastArrow.test.tsx

1. `toast-8` **describeConformance in ToastArrow.test.tsx** (react-only: ref type and render prop)
2. `toast-9` **mirrors the resolved side of its positioner** (browser; missing feature)
   No anchored toasts, so no positioner and no arrow.
3. `toast-10` **throws a descriptive error when rendered outside <Toast.Positioner>** (browser; missing feature)
   As `toast-9`.

## ToastClose.test.tsx

1. `toast-11` **describeConformance in ToastClose.test.tsx** (react-only: ref type and render prop)
2. `toast-12` **closes the toast when clicked** (browser; gap)
   The close button closes the toast and calls `onDismiss`. No test.

## ToastContent.test.tsx

1. `toast-13` **describeConformance in ToastContent.test.tsx** (react-only: ref type and render prop)
2. `toast-14` **marks content behind the frontmost toast with data-behind** (browser; gap)
   Ours marks the front toast with `data-front`. No test.
3. `toast-15` **reflects the expanded state when the viewport is hovered** (browser; gap)
   Each toast has `data-expanded` while the toaster is hovered. No test.

## createToastManager.test.tsx

### add

1. `toast-16` **adds a toast** (browser; covered)
   brn-toaster.spec.ts: "should render a toast".
2. `toast-17` **returns a toast id** (browser; covered)
   brn-toaster.spec.ts: "should reset duration on a toast update". `toast()` returns the id; a second call with that id replaces the toast in place.
3. `toast-18` **upserts a toast when adding with an existing id** (browser; covered)
   brn-toaster.spec.ts: "should reset duration on a toast update". As `toast-17`.

### promise

1. `toast-19` **adds a toast with the loading state that is updated with the success state** (browser; covered)
   brn-toaster.spec.ts: "should show correct toast content based on promise state".
2. `toast-20` **does not inherit a loading timeout when success does not specify one** (browser; missing feature)
   Reading: the success toast keeps the `duration` passed with the loading options.
3. `toast-21` **adds a toast with the loading state that is updated with the error state** (browser; gap)
   A rejected promise shows `error`. No test.
4. `toast-22` **does not reopen a dismissed promise toast when it resolves** (browser; missing feature)
   Reading: resolving after the toast was dismissed adds it again.

### update

1. `toast-23` **updates a toast** (browser; covered)
   brn-toaster.spec.ts: "should reset duration on a toast update". Ours updates by calling `toast()` with the same id.
2. `toast-24` **derives the update from the current toast when given a function** (browser; missing feature)
   No updater function.
3. `toast-25` **resets the auto-dismiss timer when updating with the same timeout value** (browser; covered)
   brn-toaster.spec.ts: "should reset duration on a toast update".
4. `toast-26` **resets the auto-dismiss timer when updating from 0 to a timeout, then updating with the same timeout again** (browser; gap)
   Ours has no timeout 0; `duration: Infinity` keeps a toast, and an update with a number starts its timer. No test.
5. `toast-27` **auto-dismisses when updating timeout from 0 to a positive value** (browser; gap)
   As `toast-26`.
6. `toast-28` **schedules a timer when updating a loading toast to a non-loading type** (browser; gap)
   A promise toast has no timer while loading; the success or error update starts it. No test.
7. `toast-29` **does not clear the auto-dismiss timer when updated twice before a re-render** (browser; gap)
   No test.

### close

1. `toast-30` **closes a toast** (browser; gap)
   `toast.dismiss(id)`. No test.
2. `toast-31` **closes all toasts** (browser; gap)
   `toast.dismiss()`. No test.
3. `toast-32` **does not call onClose when closing toasts that are already ending** (browser; gap)
   Reading: the close button does not check whether the toast is already closing, so `onDismiss` may run twice. Unsure.

## ToastDescription.test.tsx

1. `toast-33` **describeConformance in ToastDescription.test.tsx** (react-only: ref type and render prop)

## ToastPortal.test.tsx

1. `toast-34` **describeConformance in ToastPortal.test.tsx** (react-only: ref type and render prop)

## ToastPositioner.test.tsx

1. `toast-35` **describeConformance in ToastPositioner.test.tsx** (react-only: ref type and render prop)
2. `toast-36` **positions an anchored toast against its anchor element** (browser; missing feature)
   No anchored toasts.
3. `toast-37` **falls back to the viewport when no anchor is provided** (browser; missing feature)
   As `toast-36`.
4. `toast-38` **lets positioner props override the ones carried on the toast** (browser; missing feature)
   As `toast-36`.

### --toast-index

1. `toast-39` **keeps the DOM index while a toast animates out** (browser; gap)
   A closing toast stays in the list with its `--index` until it unmounts. No test.

### top level

1. `toast-40` **throws a descriptive error when rendered outside <Toast.Provider>** (not applicable)
   Toasts are one global state; the toaster is not a provider, so nothing is outside one.

## ToastProvider.test.tsx

1. `toast-41` **syncs a changed timeout before descendant layout effects** (react-only: React render and layout effect timing)
2. `toast-42` **syncs a changed limit before descendant layout effects** (react-only: React render and layout effect timing)
3. `toast-43` **does not sync provider props from an abandoned render** (react-only: React render and layout effect timing)

### React.Activity

1. `toast-44` **pauses the auto-dismiss timer while hidden and resumes it with the remaining time once revealed** (react-only: `React.Activity`)
2. `toast-45` **keeps the timer paused after reveal while the viewport is still hovered** (react-only: `React.Activity`)
3. `toast-46` **does not start the timer of a toast updated while hidden until it is revealed** (react-only: `React.Activity`)

## ToastRoot.test.tsx

1. `toast-47` **describeConformance in ToastRoot.test.tsx** (react-only: ref type and render prop)
2. `toast-48` **maps the active swipe direction to its data attribute** (browser; missing feature)
   No swipe direction attribute; ours has `data-swiping` and `data-swipe-out`.
3. `toast-49` **sets the vertical offset CSS variable** (browser; gap)
   Each toast has an `--offset` variable. No test.
4. `toast-50` **keeps dynamic title and description ids synchronized with mounted label parts** (browser; missing feature)
   The toast is not labelled or described by its title and description.
5. `toast-51` **recalculates height when content mutates** (browser; missing feature)
   Reading: the height is measured once, after the first render.
6. `toast-52` **clears the starting state and restores the height when re-adding an ending toast** (browser; missing feature)
   Reading: a toast added again with the id of a closing toast is updated, but the closing toast still unmounts.
7. `toast-53` **registers an active toast after its root remounts** (react-only: a remount of the same React root)
8. `toast-54` **keeps stacking intact when re-adding an ending toast among other toasts** (browser; missing feature)
   As `toast-52`.
9. `toast-55` **clears swipe state when re-adding a swipe-dismissed toast** (browser; missing feature)
   As `toast-54`.
10. `toast-56` **clears swipe state when a retained root is reused for another toast** (react-only: a React root reused for another toast)
11. `toast-57` **moves focus to the next toast when closing in an index-keyed list** (browser; missing feature)
    No focus move when a toast closes.
12. `toast-58` **closes when pressing escape** (browser; missing feature)
    Escape in the toaster collapses it; it closes no toast.
13. `toast-59` **ignores Escape when focus is in portaled content** (browser; missing feature)
    As `toast-58`.

### swipe behavior

1. `toast-60` **dismisses with a real %s pointer swipe** (browser; gap)
   A vertical swipe past the threshold closes the toast. No test. A family: one line.
2. `toast-61` **closes toast when swiping in the specified direction beyond threshold** (browser; gap)
   As `toast-60`.
3. `toast-62` **locks to a single axis on the first move of a two-axis swipe** (browser; missing feature)
   The swipe direction is fixed to the toaster's vertical edge; a sideways start cancels the swipe.
4. `toast-63` **does not close toast when swiping in the specified direction below threshold** (browser; gap)
   No test.
5. `toast-64` **does not close toast when swiping in a non-specified direction** (browser; gap)
   As `toast-63`.

### swipe behavior › supports multiple swipe directions

1. `toast-65` **up + right** (browser; missing feature)
   One fixed swipe direction.
2. `toast-66` **right + left** (browser; missing feature)
   As `toast-65`.
3. `toast-67` **up + down** (browser; missing feature)
   As `toast-65`.

### swipe behavior

1. `toast-68` **cancels a vertical swipe when the pointer changes its mind** (browser; gap)
   Release counts the distance at release, so moving back under the threshold keeps the toast. No test.
2. `toast-69` **cancels a horizontal swipe when the pointer changes its mind** (browser; missing feature)
   No horizontal swipe.
3. `toast-70` **locks the gesture to the horizontal axis when it starts sideways** (browser; missing feature)
   As `toast-69`.
4. `toast-71` **locks the gesture to the vertical axis when it starts upright** (browser; gap)
   Ours only swipes vertically. No test.
5. `toast-72` **does not start a swipe from a non-primary pointer button** (browser; missing feature)
   Reading: any pointer button starts a swipe.
6. `toast-73` **applies [data-swiping] attribute when swiping** (browser; gap)
   `data-swiping`. No test.
7. `toast-74` **dismisses toast when swiped down with downward swipe direction** (browser; gap)
   The default bottom toaster swipes down. No test.
8. `toast-75` **dismisses toast when swiped left with leftward swipe direction** (browser; missing feature)
   No horizontal or multi-direction swipe.
9. `toast-76` **dismisses toast when swiped right with rightward swipe direction** (browser; missing feature)
   As `toast-75`.
10. `toast-77` **allows swiping in multiple directions when specified** (browser; missing feature)
    As `toast-75`.
11. `toast-78` **does not dismiss when swiped in non-specified direction** (browser; gap)
    No test.
12. `toast-79` **does not dismiss when swipe distance is below threshold** (browser; gap)
    As `toast-78`.
13. `toast-80` **prevents native touchmove only during an active touch swipe** (browser; missing feature)
    Reading: no touchmove handling.
14. `toast-81` **does not start swiping from elements with the data-base-ui-swipe-ignore attribute** (browser; missing feature)
    Only a button target skips the swipe; there is no ignore attribute.
15. `toast-82` **does not start swiping from elements with the legacy data-swipe-ignore attribute** (browser; missing feature)
    As `toast-81`.
16. `toast-83` **ignores swipe gestures when toast is anchored** (browser; missing feature)
    No anchored toasts.

### drag behavior regression

1. `toast-84` **resets drag state after releasing a far swipe even when the release lands on the document** (browser; gap)
   The toast captures the pointer, so the release lands on it. No test.
2. `toast-85` **resets drag state after a document pointercancel** (browser; missing feature)
   Reading: no `pointercancel` handler.

### object identity

1. `toast-86` **works correctly when toast objects are recreated (not referentially equal)** (not applicable)
   React object identity; Angular tracks toasts by id.
2. `toast-87` **correctly calculates indices for multiple toasts with recreated objects** (not applicable)
   As `toast-86`.

## store.test.ts

1. `toast-88` **keeps toast metadata synchronized after mutations** (browser; gap)
   Our `toastState` signals. No test.
2. `toast-89` **ignores height recalculations while a toast is transitioning out** (browser; gap)
   As `toast-88`.
3. `toast-90` **ignores mutations that target an unknown toast** (browser; gap)
   As `toast-88`.
4. `toast-91` **replaces custom data wholesale when updating a toast** (browser; missing feature)
   No custom `data` field; a component toast takes `componentProps`.
5. `toast-92` **derives the update from the current toast when given a function** (browser; missing feature)
   No updater function and no custom `data` field.
6. `toast-93` **passes a toast without custom data to the updater** (browser; missing feature)
   As `toast-92`.
7. `toast-94` **stores a function passed as custom data instead of calling it** (browser; missing feature)
   As `toast-92`.
8. `toast-95` **does not call the updater for a missing or ending toast** (browser; missing feature)
   As `toast-92`.
9. `toast-96` **keeps a toast added from inside an updater** (browser; missing feature)
   As `toast-92`.
10. `toast-97` **keeps a toast closed from inside its updater closed** (browser; missing feature)
    As `toast-92`.
11. `toast-98` **stores a function as the value when re-adding a toast under an existing id** (browser; missing feature)
    As `toast-92`.
12. `toast-99` **replaces custom data when re-adding a toast under an existing id** (browser; missing feature)
    As `toast-92`.
13. `toast-100` **uses the loading id to update an existing toast while the promise is pending** (browser; covered)
    brn-toaster.spec.ts: "should show correct toast content based on promise state". The loading toast is replaced under its id.
14. `toast-101` **stores a function passed as custom data on a promise toast** (browser; missing feature)
    No custom `data` field.
15. `toast-102` **does not invoke onRemove for a toast that is no longer in the store** (browser; missing feature)
    No `onRemove`.

### limit

1. `toast-103` **recomputes limited flags when the limit changes** (browser; gap)
   `visibleToasts` sets `data-visible`. No test.

### timer pausing

1. `toast-104` **re-pauses timers after the last toast is closed and a new one is added** (browser; gap)
   Reading: an emptied toaster re-expands on the next mouse move, which pauses the new timers. No test. Unsure.
2. `toast-105` **re-pauses timers after all toasts are closed and a new one is added** (browser; gap)
   As `toast-104`.
3. `toast-106` **re-pauses timers after the last active toast closes while ending toasts remain** (browser; gap)
   As `toast-104`.
4. `toast-107` **re-pauses timers after the last timed toast closes while untimed toasts remain** (browser; gap)
   As `toast-104`.
5. `toast-108` **keeps a rescheduled timer paused while expanded, and runs it once collapsed** (browser; missing feature)
   Reading: an update starts the timer even while the toaster is expanded.
6. `toast-109` **does not extend the remaining time across repeated pause/resume cycles** (browser; gap)
   No test.
7. `toast-110` **restarts the full delay when the clock jumped past the timeout before pausing** (browser; gap)
   No test. Unsure.
8. `toast-111` **re-pauses timers after the last timed toast becomes untimed** (browser; gap)
   As `toast-110`.
9. `toast-112` **does not consume the remaining time twice when paused while the provider effect is torn down** (react-only: provider effect teardown)
10. `toast-113` **accumulates active time across hover cycles so the toast still dismisses** (browser; gap)
    The remaining time is kept across pauses. No test.

## ToastTitle.test.tsx

1. `toast-114` **describeConformance in ToastTitle.test.tsx** (react-only: ref type and render prop)

## useToastManager.test.tsx

### add

1. `toast-115` **adds a toast to the viewport that auto-dismisses after 5s by default** (browser; gap)
   Ours closes after 4 seconds by default (`toastLifetime`). No test of the default.
2. `toast-116` **keeps multiple providers isolated when one provider updates** (not applicable)
   Toasts are one global state; spartan has no provider to isolate.
3. `toast-117` **replaces a closing toast when adding again with the same id** (browser; missing feature)
   As `toast-52`; there is no `onRemove`.
4. `toast-118` **does not call onRemove when replacing an ending toast** (browser; missing feature)
   As `toast-117`.
5. `toast-119` **calls onRemove once after replacing an ending toast and later removing the replacement** (browser; missing feature)
   As `toast-117`.
6. `toast-120` **ignores transitionStatus when upserting an existing toast** (not applicable)
   Base UI fields (`transitionStatus`, `updateKey`) with no counterpart.
7. `toast-121` **increments updateKey when adding again with the same id** (not applicable)
   As `toast-120`.

### add › option: timeout

1. `toast-122` **dismisses the toast after the specified timeout** (browser; covered)
   brn-toaster.spec.ts: "should show a toast with custom duration".

### add › option: title

1. `toast-123` **renders the title** (browser; covered)
   brn-toaster.spec.ts: "should render a toast".

### add › option: description

1. `toast-124` **renders the description** (browser; gap)
   `description`. No assertion on it.

### add › option: type

1. `toast-125` **renders the type** (browser; gap)
   The toast has `data-type`. No test.

### add › option: onClose

1. `toast-126` **calls onClose when the toast is closed** (browser; gap)
   `onDismiss` runs for the close button and a swipe. No test.
2. `toast-127` **calls onClose when the toast auto-dismisses** (browser; gap)
   `onAutoClose`. No test.

### add › option: onRemove

1. `toast-128` **calls onRemove when the toast is removed** (browser; missing feature)
   No `onRemove`.

### add › option: priority

1. `toast-129` **applies correct ARIA attributes for high priority toasts** (browser; covered)
   brn-toaster.spec.ts: "should announce important toasts assertively". `important: true` makes the toast `aria-live="assertive"`.

### promise

1. `toast-130` **displays success state as description after promise resolves** (browser; covered)
   brn-toaster.spec.ts: "should show correct toast content based on promise state". Ours shows the success text as the title.
2. `toast-131` **displays error state as description after promise rejects** (browser; gap)
   No test.
3. `toast-132` **passes data when success is a function** (browser; covered)
   brn-toaster.spec.ts: "should show correct toast content based on promise state".
4. `toast-133` **accepts a function that returns full options for the success state** (browser; missing feature)
   `success` returns a text or a component, not options.
5. `toast-134` **passes data when error is a function** (browser; gap)
   No test.
6. `toast-135` **supports custom options** (browser; gap)
   As `toast-134`.
7. `toast-136` **does not reopen a dismissed promise toast when it resolves** (browser; missing feature)
   As `toast-22`.

### promise › timeout handling

1. `toast-137` **auto-dismisses success toast after default timeout when promise resolves** (browser; gap)
   No test.
2. `toast-138` **auto-dismisses error toast after default timeout when promise rejects** (browser; gap)
   As `toast-137`.
3. `toast-139` **uses custom timeout from success options when promise resolves** (browser; missing feature)
   `success` and `error` carry no options.
4. `toast-140` **uses custom timeout from error options when promise rejects** (browser; missing feature)
   As `toast-139`.
5. `toast-141` **uses provider timeout when no custom timeout is specified** (browser; gap)
   The toaster `duration`. No test.
6. `toast-142` **does not inherit a loading timeout when success does not specify one** (browser; missing feature)
   As `toast-20`.
7. `toast-143` **does not auto-dismiss when timeout is set to 0** (browser; missing feature)
   `success` carries no options, so no duration for it.
8. `toast-144` **pauses timers when hovering over toast** (browser; gap)
   Hover expands the toaster, which pauses the timers. No test.

### update

1. `toast-145` **updates the toast** (browser; covered)
   brn-toaster.spec.ts: "should reset duration on a toast update".
2. `toast-146` **increments updateKey when updating a toast** (not applicable)
   `updateKey` is a Base UI field.
3. `toast-147` **auto-dismisses when timeout changes from 0 to a positive value** (browser; gap)
   As `toast-26`.
4. `toast-148` **schedules a timer when updating a loading toast to a non-loading type** (browser; gap)
   As `toast-147`.

### close

1. `toast-149` **closes a toast** (browser; gap)
   `toast.dismiss`. No test.
2. `toast-150` **closes all toasts** (browser; gap)
   As `toast-149`.

### prop: timeout

1. `toast-151` **applies a changed timeout to toasts added afterwards** (browser; gap)
   The toaster `duration` input. No test.

### prop: limit

1. `toast-152` **marks toasts as limited when the limit is exceeded** (browser; gap)
   `visibleToasts` and `data-visible`. No test.
2. `toast-153` **unmarks toasts as limited when the limit is not exceeded** (browser; gap)
   As `toast-152`.
3. `toast-154` **preserves limited state when upserting a limited toast** (browser; gap)
   As `toast-152`.
4. `toast-155` **recomputes limited toasts when the limit prop changes** (browser; gap)
   As `toast-152`.

### in dialog

1. `toast-156` **toasts in dialogs are accessible and not aria-hidden** (browser; gap)
   No test with a dialog. Unsure what a modal dialog does to the toaster.
2. `toast-157` **high priority toasts in dialogs have correct accessibility structure** (browser; gap)
   As `toast-156`.

## isRenderableNode.test.ts

1. `toast-158` **treats renderable primitives as content** (react-only: React node checks)
2. `toast-159` **treats non-rendering values as empty** (react-only: React node checks)
3. `toast-160` **recurses into arrays** (react-only: React node checks)
4. `toast-161` **requires an element whose children are renderable** (react-only: React node checks)

## useToastLabelPart.test.tsx

### <$name />

1. `toast-162` **throws a descriptive error when rendered outside <Toast.Root>** (not applicable)
   Title and description are fields of the toast, not parts.
2. `toast-163` **renders the toast ${field} by default** (browser; gap)
   Title and description render; only the title has an assertion.
3. `toast-164` **adds ${attribute} to the root element** (browser; missing feature)
   As `toast-50`.
4. `toast-165` **does not render if it has no children** (browser; gap)
   No description, no element. No test.
5. `toast-166` **renders a numeric zero child** (not applicable)
   A React numeric node; ours takes a text or a component.

### <$name /> › prop: render

1. `toast-167` **renders content passed through the render prop** (browser; gap)
   A title or description can be a component. No test.
2. `toast-168` **renders content passed through a render function** (react-only: render function)
3. `toast-169` **wires ${attribute} to a part rendered through the render prop** (browser; missing feature)
   As `toast-50`.
4. `toast-170` **wires ${attribute} to the id of the render element** (browser; missing feature)
   As `toast-169`.
5. `toast-171` **does not add ${attribute} when the render element removes the id** (browser; missing feature)
   As `toast-169`.
6. `toast-172` **renders the toast ${field} through a childless render prop** (react-only: render prop)
7. `toast-173` **does not render a childless render prop when there is no content** (react-only: render prop)
8. `toast-174` **does not render when a render function returns no element** (react-only: render prop)

### <$name />

1. `toast-175` **clears ${attribute} from the root when the content is removed** (browser; missing feature)
   As `toast-50`.
2. `toast-176` **does not let an older part cleanup clear a newer part** (react-only: React effect cleanup order)
3. `toast-177` **does not let an older part without an id clear a newer part** (react-only: React effect cleanup order)

## ToastViewport.test.tsx

1. `toast-178` **describeConformance in ToastViewport.test.tsx** (react-only: ref type and render prop)
2. `toast-179` **sets the measured frontmost toast height CSS variable** (browser; gap)
   `--front-toast-height` on the list. No test.
3. `toast-180` **rebinds owner-document listeners once across empty store cycles** (browser; gap)
   One keydown listener per toaster, added after render. No test.
4. `toast-181` **throws a descriptive error when rendered outside <Toast.Provider>** (not applicable)
   As `toast-40`.
5. `toast-182` **gets focused when F6 is pressed** (browser; covered)
   brn-toaster.spec.ts: "should focus the toast when hotkey is pressed". Ours uses a hotkey, Alt+T by default (`hotKey` input), not F6.
6. `toast-183` **focuses first toast upon tab after viewport is focused** (browser; gap)
   Each toast has `tabindex="0"`. No test.
7. `toast-184` **returns focus to previous element when pressing shift+Tab on first toast** (browser; gap)
   Reading: when focus leaves the list, the toaster gives it back to the element focused before. No test.
8. `toast-185` **returns focus to previous element when pressing shift+Tab on last toast** (browser; gap)
   As `toast-184`.
9. `toast-186` **returns focus to previous element when F6 is pressed from inside the viewport** (browser; missing feature)
   The hotkey always focuses the list; a second press does not go back, and it is never left to the browser.
10. `toast-187` **keeps focus where the viewport moves it on F6 and returns it to the F6 origin** (browser; missing feature)
    As `toast-186`.
11. `toast-188` **returns focus to the F6 origin when focusing the viewport closes the last toast** (browser; missing feature)
    As `toast-186`.
12. `toast-189` **does not restore focus on an F6 press prevented by the consumer** (browser; missing feature)
    As `toast-186`.
13. `toast-190` **leaves F6 to the browser when the viewport was entered without F6** (browser; missing feature)
    As `toast-186`.
14. `toast-191` **leaves F6 to the browser when the viewport was entered without F6 after an earlier F6 visit** (browser; missing feature)
    As `toast-186`.
15. `toast-192` **leaves F6 to the browser when the element focused before F6 was removed** (browser; missing feature)
    As `toast-186`.
16. `toast-193` **ignores F6 while the viewport is empty** (browser; gap)
    Without toasts there is no list and the hotkey does nothing. No test.
17. `toast-194` **handles F6 in the focused viewport $name before other providers** (not applicable)
    One global toast state; several toasters show the same toasts. A family: one line.
18. `toast-195` **returns focus to the body on F6 when nothing had focus before entering** (browser; missing feature)
    As `toast-186`.
19. `toast-196` **leaves shift+Tab to the browser on a viewport focused without F6 after an earlier F6 visit** (browser; missing feature)
    As `toast-195`.
20. `toast-197` **returns focus to the page on $name after F6 with two providers** (not applicable)
    As `toast-194`. A family: one line.
21. `toast-198` **removes expanded on mouseleave when focus-visible not inside** (browser; gap)
    Mouse leave collapses the toaster unless a pointer is down. No test.
22. `toast-199` **collapses when the pointer moves away after the hovered toast was closed** (browser; gap)
    No test.
23. `toast-200` **keeps expanded on mouseleave when focus-visible is inside** (browser; missing feature)
    Focus inside does not keep it expanded.
24. `toast-201` **keeps expanded during an active touch swipe even if mouseleave fires** (browser; gap)
    A pointer down keeps it expanded. No test.
25. `toast-202` **keeps expanded when a touch swipe is canceled without leaving the viewport** (browser; gap)
    As `toast-201`.
26. `toast-203` **collapses after a touch swipe is canceled if mouseleave already fired** (browser; missing feature)
    Reading: pointer up does not collapse after an earlier mouse leave.

### timers

1. `toast-204` **pauses timers when hovering** (browser; gap)
   Expanded pauses, collapsed resumes. No test.
2. `toast-205` **resumes timers when not hovering** (browser; gap)
   As `toast-204`.
3. `toast-206` **pauses timers when the viewport is focused** (browser; missing feature)
   Focus does not pause the timers.
4. `toast-207` **runs timers when onFocus redirects focus outside the viewport** (browser; missing feature)
   As `toast-206`.
5. `toast-208` **runs new toast timers after onFocus closes the last toast** (browser; missing feature)
   As `toast-206`.
6. `toast-209` **keeps timers paused while still %s after the other interaction ends** (browser; missing feature)
   As `toast-206`. A family: one line.
7. `toast-210` **restores focus and resumes timers on shift+Tab out of the focused viewport** (browser; missing feature)
   As `toast-206`.
8. `toast-211` **keeps the viewport focused when Tab is pressed without shift** (browser; gap)
   Tab moves from the list to the first toast. No test.
9. `toast-212` **collapses and resumes timers on a touch outside the viewport** (browser; missing feature)
   No outside-touch handling.
10. `toast-213` **stays expanded on a touch inside the viewport** (browser; gap)
    No test.
11. `toast-214` **ignores a mouse pointerdown outside the viewport** (browser; gap)
    As `toast-213`.
12. `toast-215` **keeps a toast added while the window is blurred paused until the window regains focus** (browser; missing feature)
    The timers ignore window focus.
13. `toast-216` **keeps timers paused when the window blurs again before its focus settles** (browser; missing feature)
    As `toast-215`.
14. `toast-217` **runs the timer of a toast added after the window regained focus while empty** (browser; missing feature)
    As `toast-215`.
15. `toast-218` **runs the timer of a toast added by a window focus listener after the window blurred while empty** (browser; missing feature)
    As `toast-215`.
16. `toast-219` **resumes timers when the viewport is blurred** (browser; missing feature)
    Focus and window focus do not pause the timers.
17. `toast-220` **keeps timers paused on F6 after the outer focus guard returned focus to the page** (browser; missing feature)
    As `toast-219`.
18. `toast-221` **resumes timers after tabbing past the last toast when the F6 origin was disabled** (browser; missing feature)
    As `toast-219`.
19. `toast-222` **resumes timers when the window regains focus** (browser; missing feature)
    As `toast-219`.
20. `toast-223` **keeps timers paused on mouseleave while the window is blurred** (browser; missing feature)
    As `toast-219`.
21. `toast-224` **keeps timers paused on viewport blur while the window is blurred** (browser; missing feature)
    As `toast-219`.
22. `toast-225` **collapses a deferred mouseleave after a closing toast is removed while blurred** (browser; missing feature)
    As `toast-219`.

### focus management

1. `toast-226` **skips toasts animating out when tabbing into the viewport** (browser; missing feature)
   No focus move when a toast closes; a closing toast keeps its tabindex.
2. `toast-227` **returns focus when no toast can receive focus** (browser; missing feature)
   As `toast-226`.
3. `toast-228` **returns focus to the trigger when every toast is closed** (browser; missing feature)
   As `toast-226`.
4. `toast-229` **moves focus past toasts animating out when one is closed** (browser; missing feature)
   As `toast-226`.
5. `toast-230` **leaves focus alone when it is outside the viewport** (browser; gap)
   Ours never moves focus when a toast closes. No test.

### real browser input

1. `toast-231` **returns focus to the origin when onClose adds an unmounted replacement toast** (browser; missing feature)
   As `toast-226` and `toast-186`.
2. `toast-232` **leaves F6 to the browser when its origin becomes $name** (browser; missing feature)
   As `toast-231`. A family: one line.
3. `toast-233` **keeps timers paused when a hovered toast is clicked while nothing had focus** (browser; gap)
   The toaster stays expanded under the pointer after the click. No test.
4. `toast-234` **keeps timers paused when the window regains focus while a toast is hovered** (browser; missing feature)
   Window focus and focus moves on close.
5. `toast-235` **moves focus to a visible toast when the next one was limited** (browser; missing feature)
   As `toast-234`.
6. `toast-236` **moves focus to a toast that stays open when onClose closes another** (browser; missing feature)
   As `toast-234`.
7. `toast-237` **moves focus to the next toast when the closed toast adds one in onClose** (browser; missing feature)
   As `toast-234`.

### closing with the pointer

1. `toast-238` **returns focus to the previously focused element** (browser; gap)
   New upstream since c89b313.
2. `toast-239` **returns focus to the previously focused element after every close** (browser; gap)
   New upstream since c89b313.
3. `toast-240` **returns focus to the element focused before the toast was first pressed** (browser; gap)
   New upstream since c89b313.
4. `toast-241` **keeps focus in a pressed toast while another toast closes** (browser; gap)
   New upstream since c89b313.
5. `toast-242` **returns focus to the previously focused element when all toasts close** (browser; gap)
   New upstream since c89b313.
6. `toast-243` **returns focus to the F6 origin when a toast reached with F6 is closed with the pointer** (browser; gap)
   New upstream since c89b313.

# ng-primitives toast tests

## toast-component.test.ts

### Toast (reusable component) › rendering

1. `ngtoast-1` **renders the toast content into a placement container** (browser; covered)
   brn-toaster.spec.ts: "should render each toast as a list item inside the toaster list".
2. `ngtoast-2` **applies the placement to the container data attribute and the toast position attributes** (browser; gap)
   `data-y-position` and `data-x-position` on the list and each toast. No test.

### Toast (reusable component) › live region (ARIA)

1. `ngtoast-3` **exposes the container as a polite live region by default** (browser; covered)
   brn-toaster.spec.ts: "should render the polite live region before the first toast".
2. `ngtoast-4` **honours an assertive aria-live configuration and pairs it with role="alert"** (browser; missing feature)
   No toaster-wide assertive setting and no `role="alert"`; a toast with `important` is assertive (`toast-129`).
3. `ngtoast-5` **pairs a polite live region with role="status"** (browser; missing feature)
   The live region has no `role="status"`.

### Toast (reusable component) › stacking

1. `ngtoast-6` **marks the most recent toast as the front toast** (browser; gap)
   `data-front`. No test.

### Toast (reusable component) › dismiss

1. `ngtoast-7` **removes the toast from the live region when dismissed via its button** (browser; gap)
   The close button. No test.
2. `ngtoast-8` **removes the toast from the live region when dismissed via the manager ref** (browser; gap)
   `toast.dismiss(id)`. No test.

### Toast (reusable component) › pause on hover

1. `ngtoast-9` **expands the toast (pausing its timer) while the container is hovered** (browser; gap)
   No test.

## toast-keyboard.test.ts

### NgpToastManager keyboard access

1. `ngtoast-10` **moves focus to the toasts on F6 and back on F6 again** (browser; missing feature)
   The hotkey focuses the toasts; a second press does not go back.
2. `ngtoast-11` **does nothing on F6 once every toast is dismissed** (browser; gap)
   Without toasts the hotkey does nothing. No test.
3. `ngtoast-12` **lets F6 through when the toasts were reached with Tab** (browser; missing feature)
   The hotkey is always handled.
4. `ngtoast-13` **forgets the saved element once focus leaves the toasts another way** (browser; missing feature)
   Reading: when focus leaves the list another way, the toaster still moves it back to the saved element.

### NgpToastManager keyboard access › when nothing had focus before F6

1. `ngtoast-14` **leaves the toasts on F6 again** (browser; missing feature)
   Escape only collapses; focus is not given back when the last toast goes, and the window focus is ignored.
2. `ngtoast-15` **leaves the toasts on Escape** (browser; missing feature)
   As `ngtoast-14`.
3. `ngtoast-16` **leaves the toasts when the last toast leaves the focused region** (browser; missing feature)
   As `ngtoast-14`.

### NgpToastManager keyboard access

1. `ngtoast-17` **forgets where a clicked toast was entered from once focus leaves the toasts** (browser; missing feature)
   As `ngtoast-14`.
2. `ngtoast-18` **forgets the saved element when focus moves to the page while the window is in the background** (browser; missing feature)
   As `ngtoast-14`.
3. `ngtoast-19` **keeps the saved element when the window loses focus** (browser; missing feature)
   As `ngtoast-14`.

### NgpToastManager keyboard access › when the focused toast is dismissed

1. `ngtoast-20` **returns focus to where F6 came from** (browser; missing feature)
   As `ngtoast-14`.
2. `ngtoast-21` **returns focus even where removing an element fires no focusout** (browser; missing feature)
   As `ngtoast-14`.

### NgpToastManager keyboard access

1. `ngtoast-22` **closes a toast when no element is active** (browser; gap)
   No test.

### NgpToastManager keyboard access › when a toast reached with Tab closes

1. `ngtoast-23` **moves focus to the next older toast** (browser; missing feature)
   No focus move when a toast closes.
2. `ngtoast-24` **moves focus to the newer toast when the oldest closes** (browser; missing feature)
   As `ngtoast-23`.
3. `ngtoast-25` **returns focus to where Tab came from once no toast is left** (browser; missing feature)
   As `ngtoast-23`.
4. `ngtoast-26` **keeps F6 and Escape to an F6 round trip after moving to the next toast** (browser; missing feature)
   As `ngtoast-23`.
5. `ngtoast-27` **moves focus from a toast in the middle to the next older one** (browser; missing feature)
   As `ngtoast-23`.
6. `ngtoast-28` **skips a neighbour that is closing at the same time** (browser; missing feature)
   As `ngtoast-23`.
7. `ngtoast-29` **does not move focus to a toast at another placement** (browser; missing feature)
   As `ngtoast-23`.
8. `ngtoast-30` **keeps the tabindex while the window, not the page, takes focus away** (browser; missing feature)
   As `ngtoast-23`.
9. `ngtoast-31` **takes back the tabindex it gave a toast once that toast loses focus** (browser; missing feature)
   As `ngtoast-23`.
10. `ngtoast-32` **moves focus on as the toast starts to close, before an animate.leave removes it** (browser; missing feature)
    As `ngtoast-23`.
11. `ngtoast-33` **returns focus to the page when the last toast leaves a region that holds focus** (browser; missing feature)
    As `ngtoast-23`.
12. `ngtoast-34` **keeps focus on a region that still shows toasts** (browser; missing feature)
    As `ngtoast-23`.
13. `ngtoast-35` **returns focus to the page once the last toast closes in another region** (browser; missing feature)
    As `ngtoast-23`.
14. `ngtoast-36` **returns focus to the page after a swipe, even from keyboard focus** (browser; missing feature)
    As `ngtoast-23`.
15. `ngtoast-37` **returns focus to the page after a pointer close rather than to the next toast** (browser; missing feature)
    As `ngtoast-23`.

### NgpToastManager keyboard access

1. `ngtoast-38` **leaves Escape to an input method that is composing** (browser; missing feature)
   Reading: the Escape handler does not check `isComposing`.
2. `ngtoast-39` **moves to the newest toast's region from an emptied one** (browser; missing feature)
   As `ngtoast-23`.

### NgpToastManager keyboard access › with a dialog open

1. `ngtoast-40` **lets F6 move focus out of the focus trap to the toasts** (browser; gap)
   No test with a modal dialog. Unsure.
2. `ngtoast-41` **returns focus into the dialog on Escape without closing it** (browser; missing feature)
   Escape gives no focus back.
3. `ngtoast-42` **keeps the dialog open when a toast is clicked** (browser; gap)
   No test with a modal dialog. Unsure whether a press on a toast closes it.
4. `ngtoast-43` **returns focus into the dialog when a clicked toast dismisses itself** (browser; missing feature)
   No focus move when a toast closes.

## toast-manager-behaviour.test.ts

### NgpToastManager behaviour › config providers

1. `ngtoast-44` **uses the configured placement when show() does not specify one** (browser; gap)
   The toaster `position` input. No test.
2. `ngtoast-45` **positions the container from the configured offsets and exposes the configured gap** (browser; gap)
   The `offset` input and the `--gap` variable. No test.

### NgpToastManager behaviour › live regions

1. `ngtoast-46` **adds a container for every placement before the first toast** (browser; covered)
   brn-toaster.spec.ts: "should render the polite live region before the first toast". Ours has one live region for every position, rendered before the first toast.
2. `ngtoast-47` **shows a toast in the container created ahead of it, whatever its placement** (browser; covered)
   brn-toaster.spec.ts: "should render the polite live region before the first toast". As `ngtoast-46`.
3. `ngtoast-48` **removes the containers when the manager is destroyed** (browser; gap)
   The region goes with the toaster. No test.

### NgpToastManager behaviour › live regions › with a component-provided manager

1. `ngtoast-49` **destroys the open toasts when the manager is destroyed** (not applicable)
   Toasts are one global state; there is no manager provided by a component.
2. `ngtoast-50` **destroys a closing toast right away when the manager is destroyed** (not applicable)
   As `ngtoast-49`.

### NgpToastManager behaviour › live regions

1. `ngtoast-51` **waits for the first toast to add the containers when the document has no body yet** (not applicable)
   The toaster is a component in a template, not added to the body.
2. `ngtoast-52` **does not add the containers on the server** (not applicable)
   As `ngtoast-51`.

### NgpToastManager behaviour › auto-dismiss

1. `ngtoast-53` **removes the toast after the configured duration** (browser; gap)
   The toaster `duration`. No test.
2. `ngtoast-54` **lets a per-call duration override the configured duration** (browser; covered)
   brn-toaster.spec.ts: "should show a toast with custom duration".
3. `ngtoast-55` **does not auto-dismiss while the container is hovered and resumes on leave** (browser; gap)
   No test.

### NgpToastManager behaviour › stacking

1. `ngtoast-56` **marks toasts beyond maxToasts as not visible** (browser; gap)
   `data-visible`. No test.
2. `ngtoast-57` **exposes the stack index, offset and front toast height as custom properties** (browser; gap)
   `--index`, `--offset` and `--front-toast-height`. No test.
3. `ngtoast-58` **collapses the placement once its last toast is dismissed while hovered** (browser; gap)
   No test.

### NgpToastManager behaviour › enter and exit animation

1. `ngtoast-59` **marks a shown toast with data-enter** (browser; gap)
   `data-mounted`. No test.
2. `ngtoast-60` **keeps the toast mounted with data-exit until its exit animation ends, then resolves dismiss** (browser; missing feature)
   A closing toast is removed after a fixed delay, not when its exit animation ends, and `dismiss` returns no promise.

### NgpToastManager behaviour › swipe

1. `ngtoast-61` **exposes the raw swipe distance and direction while swiping left** (browser; missing feature)
   Ours sets `--swipe-amount` for a vertical swipe only; no direction.
2. `ngtoast-62` **disables swiping when show() passes dismissible: false** (browser; gap)
   `dismissible: false`. No test.
3. `ngtoast-63` **does not start a swipe when the pointer goes down on an interactive child** (browser; gap)
   A button target does not start a swipe. No test.

## toast-manager-injector.test.ts

### NgpToastManager injector option

1. `ngtoast-64` **resolves DI-dependent content from the caller injector, not the root injector** (browser; missing feature)
   A component toast is created in the toaster's injector.

## toast-primitive.test.ts

### NgpToast › roles & attributes

1. `ngtoast-65` **reflects a top-end placement as data-position-x/y** (browser; gap)
   `data-y-position` and `data-x-position`. No test.
2. `ngtoast-66` **reflects a bottom-start placement as data-position-x/y** (browser; gap)
   As `ngtoast-65`.
3. `ngtoast-67` **reflects a center placement with a default x of end** (not applicable)
   Ours names the center x position `center`.
4. `ngtoast-68` **is visible by default** (browser; gap)
   `data-visible`, `data-swiping`, `data-expanded`. No test.
5. `ngtoast-69` **is not swiping by default** (browser; gap)
   As `ngtoast-68`.
6. `ngtoast-70` **reflects the expanded signal via data-expanded** (browser; gap)
   As `ngtoast-68`.
7. `ngtoast-71` **exposes the duration as a custom property** (browser; missing feature)
   No duration variable, no `data-paused` and no sequential mode.
8. `ngtoast-72` **sets data-paused while expanded** (browser; missing feature)
   As `ngtoast-71`.
9. `ngtoast-73` **sets data-paused on persistent toasts** (browser; missing feature)
   As `ngtoast-71`.
10. `ngtoast-74` **sets data-paused on background toasts in sequential mode** (browser; missing feature)
    As `ngtoast-71`.
11. `ngtoast-75` **exposes the configured gap as a custom property** (browser; gap)
    `--gap` on the list. No test.

### NgpToast › swipe to dismiss

1. `ngtoast-76` **updates the swipe amount while dragging** (browser; gap)
   `--swipe-amount`. No test.
2. `ngtoast-77` **locks the swipe direction to the dominant axis** (browser; gap)
   Ours swipes vertically; a sideways start cancels. No test.
3. `ngtoast-78` **does not respond to pointermove before a pointerdown** (browser; gap)
   No test.
4. `ngtoast-79` **ignores right-click as a swipe start** (browser; missing feature)
   Reading: any pointer button starts a swipe.
5. `ngtoast-80` **does not swipe when the toast is not dismissible** (browser; gap)
   No test.
6. `ngtoast-81` **dismisses the toast once swiped past the threshold** (browser; gap)
   As `ngtoast-80`.

### NgpToast › auto-dismiss timer

1. `ngtoast-82` **dismisses the toast after the duration elapses** (browser; covered)
   brn-toaster.spec.ts: "should show a toast with custom duration".
2. `ngtoast-83` **does not auto-dismiss when persistent** (browser; gap)
   `duration: Infinity`. No test.
3. `ngtoast-84` **pauses the timer while expanded and resumes when collapsed** (browser; gap)
   No test.
4. `ngtoast-85` **reports the time remaining** (browser; missing feature)
   No remaining-time API.
5. `ngtoast-86` **pauses the timer while the user is interacting via pointer** (browser; gap)
   A pointer down pauses. No test.

## toast-timer.test.ts

### toastTimer

1. `ngtoast-87` **should call callback after duration** (not applicable)
   The ng-primitives timer helper; ours has no timer of its own. Its behaviour is in `ngtoast-82` to `ngtoast-86`.
2. `ngtoast-88` **should not call callback before duration** (not applicable)
   As `ngtoast-87`.
3. `ngtoast-89` **should pause and resume timer** (not applicable)
   As `ngtoast-87`.
4. `ngtoast-90` **should stop and reset timer** (not applicable)
   As `ngtoast-87`.
5. `ngtoast-91` **should not start if already running** (not applicable)
   As `ngtoast-87`.
6. `ngtoast-92` **should not pause if not running** (not applicable)
   As `ngtoast-87`.
7. `ngtoast-93` **should handle multiple pause/resume cycles** (not applicable)
   As `ngtoast-87`.
8. `ngtoast-94` **should report the time remaining, frozen while paused** (not applicable)
   As `ngtoast-87`.
9. `ngtoast-95` **should not report negative time when paused after the deadline** (not applicable)
   As `ngtoast-87`.
10. `ngtoast-96` **should not call callback when persistent** (not applicable)
    As `ngtoast-87`.
11. `ngtoast-97` **should remain inert across pause/start cycles when persistent** (not applicable)
    As `ngtoast-87`.
12. `ngtoast-98` **should not call callback after stop when persistent** (not applicable)
    As `ngtoast-87`.
13. `ngtoast-99` **should run the new duration in full after reset** (not applicable)
    As `ngtoast-87`.
14. `ngtoast-100` **should become inert after a reset to persistent, and run again after a reset back** (not applicable)
    As `ngtoast-87`.

## toast-update.test.ts

### NgpToastRef.update() › content

1. `ngtoast-101` **shows the new context in the same toast, without adding or removing elements** (browser; gap)
   An update keeps the same element. No test of that.
2. `ngtoast-102` **updates a template toast that reads the context with let-context** (browser; missing feature)
   No template toasts and no injected toast context.
3. `ngtoast-103` **keeps the value passed to show() in injectToastContext()** (browser; missing feature)
   As `ngtoast-102`.
4. `ngtoast-104` **keeps the context when an update passes none** (browser; gap)
   An update keeps the fields it does not name, the place and the element. No test.

### NgpToastRef.update() › position and animation

1. `ngtoast-105` **keeps the toast at its place in the pile** (browser; gap)
   As `ngtoast-104`.
2. `ngtoast-106` **does not replay the enter animation** (browser; gap)
   As `ngtoast-104`.

### NgpToastRef.update() › timer

1. `ngtoast-107` **restarts the timer when only the context changes** (browser; covered)
   brn-toaster.spec.ts: "should reset duration on a toast update".
2. `ngtoast-108` **restarts the timer with the new duration** (browser; covered)
   brn-toaster.spec.ts: "should allow duration updates on toast update".
3. `ngtoast-109` **stops the timer when the toast becomes persistent, and starts it when it stops being** (browser; missing feature)
   Reading: an update to `duration: Infinity` restarts the timer with that value, so the toast closes at once.
4. `ngtoast-110` **stays paused while hovered, then runs the new duration in full** (browser; missing feature)
   As `toast-108`.
5. `ngtoast-111` **keeps a toast behind the front one paused with sequential** (browser; missing feature)
   No sequential mode and no restart count.
6. `ngtoast-112` **counts each restart in restarts()** (browser; missing feature)
   As `ngtoast-111`.

### NgpToastRef.update() › inside an effect

1. `ngtoast-113` **does not make an effect that calls update() follow the toasts** (browser; missing feature)
   Reading: `toast()` reads the toast list, so an effect that calls it follows the toasts.
2. `ngtoast-114` **does not make an effect that calls show() follow the context of the toast** (browser; missing feature)
   As `ngtoast-113`.

### NgpToastRef.update()

1. `ngtoast-115` **does nothing once the toast is being dismissed** (browser; missing feature)
   As `toast-22`: the update adds the toast again.
2. `ngtoast-116` **does nothing once the toast is being swiped away** (browser; missing feature)
   As `ngtoast-115`.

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

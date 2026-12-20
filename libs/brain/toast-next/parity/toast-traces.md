# Toast traces

Sources, each test listed once:

- Base UI `packages/react/src/toast`, commit 37df60d (v1.10.0). Ids `toast-<n>`. Each `describeConformance` call is one line.
- ng-primitives `packages/ng-primitives/toast`, commit 9c4c57d. Ids `ngtoast-<n>`.

These traces came from the sonner inventory (`libs/brain/sonner/parity/sonner-traces.md`), with their ids unchanged. toast-next follows Base UI and starts from its own tests: every trace is open until a test of toast-next carries its id. The notes the sonner port had (covered by a sonner test, gap, missing feature) described the sonner port, not toast-next, and are not carried over.

The layer is `model` for the tests of Base UI's store (`store.test.ts`) and ng-primitives' timer (`toast-timer.test.ts`), which test plain data and time without a page; every other test renders, so its layer is `browser`.

A trace the sonner inventory marked react-only or not applicable is open here, with the sonner reason below it as a candidate: whether it is out for toast-next is the owner's decision.

toast-next has no 1.x: the 1.x toast is the sonner port, whose 1.x tests stay in the sonner inventory.

## Differences

Where Base UI and toast-next disagree, Base UI wins. These are the places where toast-next cannot do what
Base UI does, each with the reason.

1. **An empty part stays in the DOM, hidden** (`toast-165`, `toast-4`, `toast-6`). Base UI renders nothing for a Title or
   Description without content. Angular cannot remove an element it has already created from inside the
   part, so `brn-toast-title` and `brn-toast-description` stay in the DOM with `hidden`, no `id`, and do not
   register with the root: the root gets no `aria-labelledby` / `aria-describedby`, as in Base UI. The
   elements render the toast's own title and description when nothing is projected, and projected content
   wins, as in Base UI. The attribute forms (`[brnToastTitle]`, `[brnToastDescription]`) always label the
   root: their content is the consumer's.
   The action is the same: `brn-toast-action` renders the toast's `actionProps.children`, which win over
   projected content as in Base UI, and without either it stays in the DOM with `hidden` where Base UI
   renders nothing. A component in brain takes an element selector, so `brn-toast-action` is a button the
   way Base UI's `nativeButton={false}` is one: `role="button"`, a tab stop, Enter and Space activate it, and
   disabled is `aria-disabled` with `tabindex="-1"`. The native form, `button[brnToastAction]`, forwards the
   id, disabled and onClick of `actionProps` too, but keeps its consumer's content: it is hidden only when
   `actionProps.children` is empty.

2. **A label part's id is its own, and the newest part that renders labels the root** (`toast-170`, `toast-176`,
   `toast-177`). As in Base UI (`utils/useToastLabelPart.ts`), each title and description part has its own id:
   the consumer's `id` attribute, or a generated one. The root takes the id of the newest mounted part that
   renders, and an older part that goes away, or stops rendering, does not clear a newer one. Base UI's root
   keeps one id per kind in state (`root/ToastRoot.tsx:82-83`), set by the part that rendered last; when that
   newest part goes away while an older one is still mounted, Base UI clears the id and toast-next falls back to
   the older part. No Base UI test covers that case. A part rendered through a render element without an id
   (`toast-171`) has no Angular counterpart: a part always has an id.
3. **F6 keeps its origin until it returns there** (`ngtoast-13`). Base UI clears the F6 origin only when it
   restores focus to it (`store.ts:410-423`, `restoreFocusToPrevElement`). If focus leaves the toasts another
   way and comes back, F6 inside the viewport still returns to the origin. ng-primitives forgets the origin.
4. **Escape closes only a toast that holds focus** (`ngtoast-15`, `ngtoast-38`, and `ngtoast-41`, ported with F6).
   Base UI's root closes on Escape when focus is inside it (`root/ToastRoot.tsx:366-373`); the viewport does not
   handle Escape. On a focused viewport, Escape does nothing and focus stays there. ng-primitives returns focus
   to the page.
5. **Closing a toast moves visible focus to the next toast** (`ngtoast-25`, `ngtoast-29`, `ngtoast-34`,
   `ngtoast-35`, `ngtoast-36`, `ngtoast-39`). Base UI's `handleFocusManagement` (`store.ts:499-555`) moves
   keyboard focus from the viewport or a closing toast to the next toast of the same provider. With none left,
   it returns to the F6 origin, or leaves focus to fall to the page when there is none. A swipe closes the same
   way. Each provider has its own viewport and its own toasts: there is no placement (see 8), so the ng-primitives
   tests about placements are ported with two providers. ng-primitives keeps focus on the region and returns to
   where Tab came from.
6. **Every toast is a tab stop** (`ngtoast-30`, `ngtoast-31`). Base UI's root always has `tabIndex: 0`
   (`root/ToastRoot.tsx:402`). ng-primitives gives a toast a tabindex only while focus moves to it.
7. **The live region is polite, with the region role** (`ngtoast-4`, `ngtoast-5`). Base UI's viewport is
   `role="region"` with `aria-live="polite"` (`viewport/ToastViewport.tsx:246-248`), and there is no assertive
   setting: a high priority toast is an `alertdialog` announced through a `role="alert"` element
   (`viewport/ToastViewport.tsx:58`, `300`). ng-primitives pairs the live region with `status` or `alert`.
8. **There are no placements** (`ngtoast-2`, `ngtoast-44` to `ngtoast-48`, `ngtoast-51`, `ngtoast-52`,
   `ngtoast-65` to `ngtoast-67`). Base UI's viewport is an element in the consumer's template,
   placed by the consumer's CSS. It has no placement, offset or gap option, and creates no container per
   placement (`viewport/ToastViewport.tsx`; `ToastManagerAddOptions` has no placement). Nothing is added to the
   body, before the first toast or on the server. These traces stay open for the owner: no test of toast-next
   can carry them.
9. **A press on a toast pauses its timer until the pointer leaves the viewport** (`ngtoast-86`). Base UI's root
   sets `hovering` on a press that can start a swipe (`root/ToastRoot.tsx:251`), and hovering lasts until the
   pointer leaves the viewport. Releasing the press does not resume the timer. ng-primitives resumes on release.
10. **An update keeps the timer unless it changes the timeout** (`ngtoast-107`). Base UI's
    `updateToastInternal` (`store.ts:244-275`) restarts a timer only when the toast must newly have one; an
    update of the content keeps the time left. ng-primitives restarts the timer on any update.
11. **An update replaces the data** (`ngtoast-103`). Base UI merges the update into the toast object
    (`store.ts:259-265`), so new `data` replaces the old. There is no separate context kept from `add()`.
12. **Swiping is disabled per root** (`ngtoast-62`). Base UI turns swiping off with an empty `swipeDirection` on
    the root (`root/ToastRoot.tsx:59-71`); `add()` has no `dismissible` option.
13. **No duration, gap or paused attributes, and no sequential mode** (`ngtoast-71` to `ngtoast-75`,
    `ngtoast-111`). Base UI exposes `data-expanded` on the root while the timers pause, and none of
    `--toast-duration`, a gap property, `data-paused` or a sequential mode. These traces stay open for the owner.
14. **The portal has no element of its own** (`toast-34`). Base UI's `Toast.Portal` renders a `div` that takes
    props. `*brnToastPortal` is a structural directive that moves its template's nodes; there is no host element to
    forward attributes, style or class to. This trace stays open for the owner.

# Base UI toast tests

## ToastAction.test.tsx

1. `toast-1` **describeConformance in ToastAction.test.tsx** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: ref type and render prop.
   Ported: the conformance helper's prop forwarding, className and ref checks on the host element; the render prop is the attribute form on another element (`brn-toast-conformance.spec.ts`). The non-native button is `brn-toast-action`.
2. `toast-2` **performs an action when clicked** (browser)
3. `toast-3` **forwards actionProps to the button** (browser)
4. `toast-4` **does not render if it has no children** (browser)
   The button is hidden instead of removed, see difference 1.
5. `toast-5` **renders content passed through the render prop** (browser)
   Ported with `button[brnToastAction]`, which keeps its consumer's content.
6. `toast-6` **does not render a childless render prop when there is no action content** (browser)
   The button is hidden instead of removed, see difference 1.
7. `toast-7` **renders the toast action content through a childless render prop** (browser)

## ToastArrow.test.tsx

1. `toast-8` **describeConformance in ToastArrow.test.tsx** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: ref type and render prop.
   Ported: the conformance helper's prop forwarding, className and ref checks on the host element; the render prop is the attribute form on another element (`brn-toast-conformance.spec.ts`).
2. `toast-9` **mirrors the resolved side of its positioner** (browser)
3. `toast-10` **throws a descriptive error when rendered outside <Toast.Positioner>** (browser)

## ToastClose.test.tsx

1. `toast-11` **describeConformance in ToastClose.test.tsx** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: ref type and render prop.
   Ported: the conformance helper's prop forwarding, className and ref checks on the host element; the render prop is the attribute form on another element (`brn-toast-conformance.spec.ts`).
2. `toast-12` **closes the toast when clicked** (browser)

## ToastContent.test.tsx

1. `toast-13` **describeConformance in ToastContent.test.tsx** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: ref type and render prop.
   Ported: the conformance helper's prop forwarding, className and ref checks on the host element; the render prop is the attribute form on another element (`brn-toast-conformance.spec.ts`).
2. `toast-14` **marks content behind the frontmost toast with data-behind** (browser)
3. `toast-15` **reflects the expanded state when the viewport is hovered** (browser)

## createToastManager.test.tsx

### add

1. `toast-16` **adds a toast** (browser)
2. `toast-17` **returns a toast id** (browser)
3. `toast-18` **upserts a toast when adding with an existing id** (browser)

### promise

1. `toast-19` **adds a toast with the loading state that is updated with the success state** (browser)
2. `toast-20` **does not inherit a loading timeout when success does not specify one** (browser)
3. `toast-21` **adds a toast with the loading state that is updated with the error state** (browser)
4. `toast-22` **does not reopen a dismissed promise toast when it resolves** (browser)

### update

1. `toast-23` **updates a toast** (browser)
2. `toast-24` **derives the update from the current toast when given a function** (browser)
3. `toast-25` **resets the auto-dismiss timer when updating with the same timeout value** (browser)
4. `toast-26` **resets the auto-dismiss timer when updating from 0 to a timeout, then updating with the same timeout again** (browser)
5. `toast-27` **auto-dismisses when updating timeout from 0 to a positive value** (browser)
6. `toast-28` **schedules a timer when updating a loading toast to a non-loading type** (browser)
7. `toast-29` **does not clear the auto-dismiss timer when updated twice before a re-render** (browser)

### close

1. `toast-30` **closes a toast** (browser)
2. `toast-31` **closes all toasts** (browser)
3. `toast-32` **does not call onClose when closing toasts that are already ending** (browser)

## ToastDescription.test.tsx

1. `toast-33` **describeConformance in ToastDescription.test.tsx** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: ref type and render prop.
   Ported: the conformance helper's prop forwarding, className and ref checks on the host element; the render prop is the attribute form on another element (`brn-toast-conformance.spec.ts`).

## ToastPortal.test.tsx

1. `toast-34` **describeConformance in ToastPortal.test.tsx** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: ref type and render prop.

## ToastPositioner.test.tsx

1. `toast-35` **describeConformance in ToastPositioner.test.tsx** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: ref type and render prop.
   Ported: the conformance helper's prop forwarding, className and ref checks on the host element; the render prop is the attribute form on another element (`brn-toast-conformance.spec.ts`).
2. `toast-36` **positions an anchored toast against its anchor element** (browser)
3. `toast-37` **falls back to the viewport when no anchor is provided** (browser)
4. `toast-38` **lets positioner props override the ones carried on the toast** (browser)

### --toast-index

1. `toast-39` **keeps the DOM index while a toast animates out** (browser)

### top level

1. `toast-40` **throws a descriptive error when rendered outside <Toast.Provider>** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. Toasts are one global state; the toaster is not a provider, so nothing is outside one.

## ToastProvider.test.tsx

1. `toast-41` **syncs a changed timeout before descendant layout effects** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: React render and layout effect timing.
2. `toast-42` **syncs a changed limit before descendant layout effects** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: React render and layout effect timing.
3. `toast-43` **does not sync provider props from an abandoned render** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: React render and layout effect timing.

### React.Activity

1. `toast-44` **pauses the auto-dismiss timer while hidden and resumes it with the remaining time once revealed** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: `React.Activity`.
2. `toast-45` **keeps the timer paused after reveal while the viewport is still hovered** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: `React.Activity`.
3. `toast-46` **does not start the timer of a toast updated while hidden until it is revealed** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: `React.Activity`.

## ToastRoot.test.tsx

1. `toast-47` **describeConformance in ToastRoot.test.tsx** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: ref type and render prop.
   Ported: the conformance helper's prop forwarding, className and ref checks on the host element; the render prop is the attribute form on another element (`brn-toast-conformance.spec.ts`).
2. `toast-48` **maps the active swipe direction to its data attribute** (browser)
3. `toast-49` **sets the vertical offset CSS variable** (browser)
4. `toast-50` **keeps dynamic title and description ids synchronized with mounted label parts** (browser)
5. `toast-51` **recalculates height when content mutates** (browser)
6. `toast-52` **clears the starting state and restores the height when re-adding an ending toast** (browser)
7. `toast-53` **registers an active toast after its root remounts** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: a remount of the same React root.
8. `toast-54` **keeps stacking intact when re-adding an ending toast among other toasts** (browser)
9. `toast-55` **clears swipe state when re-adding a swipe-dismissed toast** (browser)
10. `toast-56` **clears swipe state when a retained root is reused for another toast** (browser)
    Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: a React root reused for another toast.
11. `toast-57` **moves focus to the next toast when closing in an index-keyed list** (browser)
12. `toast-58` **closes when pressing escape** (browser)
13. `toast-59` **ignores Escape when focus is in portaled content** (browser)

### swipe behavior

1. `toast-60` **dismisses with a real %s pointer swipe** (browser)
2. `toast-61` **closes toast when swiping in the specified direction beyond threshold** (browser)
3. `toast-62` **locks to a single axis on the first move of a two-axis swipe** (browser)
4. `toast-63` **does not close toast when swiping in the specified direction below threshold** (browser)
5. `toast-64` **does not close toast when swiping in a non-specified direction** (browser)

### swipe behavior › supports multiple swipe directions

1. `toast-65` **up + right** (browser)
2. `toast-66` **right + left** (browser)
3. `toast-67` **up + down** (browser)

### swipe behavior

1. `toast-68` **cancels a vertical swipe when the pointer changes its mind** (browser)
2. `toast-69` **cancels a horizontal swipe when the pointer changes its mind** (browser)
3. `toast-70` **locks the gesture to the horizontal axis when it starts sideways** (browser)
4. `toast-71` **locks the gesture to the vertical axis when it starts upright** (browser)
5. `toast-72` **does not start a swipe from a non-primary pointer button** (browser)
6. `toast-73` **applies [data-swiping] attribute when swiping** (browser)
7. `toast-74` **dismisses toast when swiped down with downward swipe direction** (browser)
8. `toast-75` **dismisses toast when swiped left with leftward swipe direction** (browser)
9. `toast-76` **dismisses toast when swiped right with rightward swipe direction** (browser)
10. `toast-77` **allows swiping in multiple directions when specified** (browser)
11. `toast-78` **does not dismiss when swiped in non-specified direction** (browser)
12. `toast-79` **does not dismiss when swipe distance is below threshold** (browser)
13. `toast-80` **prevents native touchmove only during an active touch swipe** (browser)
14. `toast-81` **does not start swiping from elements with the data-base-ui-swipe-ignore attribute** (browser)
15. `toast-82` **does not start swiping from elements with the legacy data-swipe-ignore attribute** (browser)
16. `toast-83` **ignores swipe gestures when toast is anchored** (browser)

### drag behavior regression

1. `toast-84` **resets drag state after releasing a far swipe even when the release lands on the document** (browser)
2. `toast-85` **resets drag state after a document pointercancel** (browser)

### object identity

1. `toast-86` **works correctly when toast objects are recreated (not referentially equal)** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. React object identity; Angular tracks toasts by id.
   Ported with `[toast]` bound to a copy of the entry made on every change detection.
2. `toast-87` **correctly calculates indices for multiple toasts with recreated objects** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. As `toast-86`.
   Ported with `[toast]` bound to a copy of the entry made on every change detection.

## store.test.ts

1. `toast-88` **keeps toast metadata synchronized after mutations** (model)
2. `toast-89` **ignores height recalculations while a toast is transitioning out** (model)
3. `toast-90` **ignores mutations that target an unknown toast** (model)
4. `toast-91` **replaces custom data wholesale when updating a toast** (model)
5. `toast-92` **derives the update from the current toast when given a function** (model)
6. `toast-93` **passes a toast without custom data to the updater** (model)
7. `toast-94` **stores a function passed as custom data instead of calling it** (model)
8. `toast-95` **does not call the updater for a missing or ending toast** (model)
9. `toast-96` **keeps a toast added from inside an updater** (model)
10. `toast-97` **keeps a toast closed from inside its updater closed** (model)
11. `toast-98` **stores a function as the value when re-adding a toast under an existing id** (model)
12. `toast-99` **replaces custom data when re-adding a toast under an existing id** (model)
13. `toast-100` **uses the loading id to update an existing toast while the promise is pending** (model)
14. `toast-101` **stores a function passed as custom data on a promise toast** (model)
15. `toast-102` **does not invoke onRemove for a toast that is no longer in the store** (model)

### limit

1. `toast-103` **recomputes limited flags when the limit changes** (model)

### timer pausing

1. `toast-104` **re-pauses timers after the last toast is closed and a new one is added** (model)
2. `toast-105` **re-pauses timers after all toasts are closed and a new one is added** (model)
3. `toast-106` **re-pauses timers after the last active toast closes while ending toasts remain** (model)
4. `toast-107` **re-pauses timers after the last timed toast closes while untimed toasts remain** (model)
5. `toast-108` **keeps a rescheduled timer paused while expanded, and runs it once collapsed** (model)
6. `toast-109` **does not extend the remaining time across repeated pause/resume cycles** (model)
7. `toast-110` **restarts the full delay when the clock jumped past the timeout before pausing** (model)
8. `toast-111` **re-pauses timers after the last timed toast becomes untimed** (model)
9. `toast-112` **does not consume the remaining time twice when paused while the provider effect is torn down** (model)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: provider effect teardown.
10. `toast-113` **accumulates active time across hover cycles so the toast still dismisses** (model)

## ToastTitle.test.tsx

1. `toast-114` **describeConformance in ToastTitle.test.tsx** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: ref type and render prop.
   Ported: the conformance helper's prop forwarding, className and ref checks on the host element; the render prop is the attribute form on another element (`brn-toast-conformance.spec.ts`).

## useToastManager.test.tsx

### add

1. `toast-115` **adds a toast to the viewport that auto-dismisses after 5s by default** (browser)
2. `toast-116` **keeps multiple providers isolated when one provider updates** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. Toasts are one global state; spartan has no provider to isolate.
3. `toast-117` **replaces a closing toast when adding again with the same id** (browser)
4. `toast-118` **does not call onRemove when replacing an ending toast** (browser)
5. `toast-119` **calls onRemove once after replacing an ending toast and later removing the replacement** (browser)
6. `toast-120` **ignores transitionStatus when upserting an existing toast** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. Base UI fields (`transitionStatus`, `updateKey`) with no counterpart.
7. `toast-121` **increments updateKey when adding again with the same id** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. As `toast-120`.

### add › option: timeout

1. `toast-122` **dismisses the toast after the specified timeout** (browser)

### add › option: title

1. `toast-123` **renders the title** (browser)

### add › option: description

1. `toast-124` **renders the description** (browser)

### add › option: type

1. `toast-125` **renders the type** (browser)

### add › option: onClose

1. `toast-126` **calls onClose when the toast is closed** (browser)
2. `toast-127` **calls onClose when the toast auto-dismisses** (browser)

### add › option: onRemove

1. `toast-128` **calls onRemove when the toast is removed** (browser)

### add › option: priority

1. `toast-129` **applies correct ARIA attributes for high priority toasts** (browser)

### promise

1. `toast-130` **displays success state as description after promise resolves** (browser)
2. `toast-131` **displays error state as description after promise rejects** (browser)
3. `toast-132` **passes data when success is a function** (browser)
4. `toast-133` **accepts a function that returns full options for the success state** (browser)
5. `toast-134` **passes data when error is a function** (browser)
6. `toast-135` **supports custom options** (browser)
7. `toast-136` **does not reopen a dismissed promise toast when it resolves** (browser)

### promise › timeout handling

1. `toast-137` **auto-dismisses success toast after default timeout when promise resolves** (browser)
2. `toast-138` **auto-dismisses error toast after default timeout when promise rejects** (browser)
3. `toast-139` **uses custom timeout from success options when promise resolves** (browser)
4. `toast-140` **uses custom timeout from error options when promise rejects** (browser)
5. `toast-141` **uses provider timeout when no custom timeout is specified** (browser)
6. `toast-142` **does not inherit a loading timeout when success does not specify one** (browser)
7. `toast-143` **does not auto-dismiss when timeout is set to 0** (browser)
8. `toast-144` **pauses timers when hovering over toast** (browser)

### update

1. `toast-145` **updates the toast** (browser)
2. `toast-146` **increments updateKey when updating a toast** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. `updateKey` is a Base UI field.
3. `toast-147` **auto-dismisses when timeout changes from 0 to a positive value** (browser)
4. `toast-148` **schedules a timer when updating a loading toast to a non-loading type** (browser)

### close

1. `toast-149` **closes a toast** (browser)
2. `toast-150` **closes all toasts** (browser)

### prop: timeout

1. `toast-151` **applies a changed timeout to toasts added afterwards** (browser)

### prop: limit

1. `toast-152` **marks toasts as limited when the limit is exceeded** (browser)
2. `toast-153` **unmarks toasts as limited when the limit is not exceeded** (browser)
3. `toast-154` **preserves limited state when upserting a limited toast** (browser)
4. `toast-155` **recomputes limited toasts when the limit prop changes** (browser)

### in dialog

1. `toast-156` **toasts in dialogs are accessible and not aria-hidden** (browser)
2. `toast-157` **high priority toasts in dialogs have correct accessibility structure** (browser)

## isRenderableNode.test.ts

1. `toast-158` **treats renderable primitives as content** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: React node checks.
2. `toast-159` **treats non-rendering values as empty** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: React node checks.
3. `toast-160` **recurses into arrays** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: React node checks.
4. `toast-161` **requires an element whose children are renderable** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: React node checks.

## useToastLabelPart.test.tsx

### <$name />

1. `toast-162` **throws a descriptive error when rendered outside <Toast.Root>** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. Title and description are fields of the toast, not parts.
2. `toast-163` **renders the toast ${field} by default** (browser)
3. `toast-164` **adds ${attribute} to the root element** (browser)
4. `toast-165` **does not render if it has no children** (browser)
   The part is hidden instead of removed, see difference 1.
5. `toast-166` **renders a numeric zero child** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. A React numeric node; ours takes a text or a component.

### <$name /> › prop: render

1. `toast-167` **renders content passed through the render prop** (browser)
   Ported with the attribute form on a `div`, Angular's render element.
2. `toast-168` **renders content passed through a render function** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: render function.
3. `toast-169` **wires ${attribute} to a part rendered through the render prop** (browser)
   Ported with the attribute form on a `div`, Angular's render element.
4. `toast-170` **wires ${attribute} to the id of the render element** (browser)
   Ported with the attribute form on a `div` with its own `id`, see difference 2.
5. `toast-171` **does not add ${attribute} when the render element removes the id** (browser)
6. `toast-172` **renders the toast ${field} through a childless render prop** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: render prop.
   Ported with the element form, see difference 1.
7. `toast-173` **does not render a childless render prop when there is no content** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: render prop.
   Ported with the element form, which stays in the DOM hidden, see difference 1.
8. `toast-174` **does not render when a render function returns no element** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: render prop.

### <$name />

1. `toast-175` **clears ${attribute} from the root when the content is removed** (browser)
2. `toast-176` **does not let an older part cleanup clear a newer part** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: React effect cleanup order.
   See difference 2.
3. `toast-177` **does not let an older part without an id clear a newer part** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: React effect cleanup order.
   Ported with an older element part that stops rendering when the toast loses its text, see difference 2.

## ToastViewport.test.tsx

1. `toast-178` **describeConformance in ToastViewport.test.tsx** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: ref type and render prop.
   Ported: the conformance helper's prop forwarding, className and ref checks on the host element; the render prop is the attribute form on another element (`brn-toast-conformance.spec.ts`).
2. `toast-179` **sets the measured frontmost toast height CSS variable** (browser)
3. `toast-180` **rebinds owner-document listeners once across empty store cycles** (browser)
4. `toast-181` **throws a descriptive error when rendered outside <Toast.Provider>** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. As `toast-40`.
5. `toast-182` **gets focused when F6 is pressed** (browser)
6. `toast-183` **focuses first toast upon tab after viewport is focused** (browser)
7. `toast-184` **returns focus to previous element when pressing shift+Tab on first toast** (browser)
8. `toast-185` **returns focus to previous element when pressing shift+Tab on last toast** (browser)
9. `toast-186` **returns focus to previous element when F6 is pressed from inside the viewport** (browser)
10. `toast-187` **keeps focus where the viewport moves it on F6 and returns it to the F6 origin** (browser)
11. `toast-188` **returns focus to the F6 origin when focusing the viewport closes the last toast** (browser)
12. `toast-189` **does not restore focus on an F6 press prevented by the consumer** (browser)
13. `toast-190` **leaves F6 to the browser when the viewport was entered without F6** (browser)
14. `toast-191` **leaves F6 to the browser when the viewport was entered without F6 after an earlier F6 visit** (browser)
15. `toast-192` **leaves F6 to the browser when the element focused before F6 was removed** (browser)
16. `toast-193` **ignores F6 while the viewport is empty** (browser)
17. `toast-194` **handles F6 in the focused viewport $name before other providers** (browser)
    Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. One global toast state; several toasters show the same toasts. A family: one line.
18. `toast-195` **returns focus to the body on F6 when nothing had focus before entering** (browser)
19. `toast-196` **leaves shift+Tab to the browser on a viewport focused without F6 after an earlier F6 visit** (browser)
20. `toast-197` **returns focus to the page on $name after F6 with two providers** (browser)
    Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. As `toast-194`. A family: one line.
21. `toast-198` **removes expanded on mouseleave when focus-visible not inside** (browser)
22. `toast-199` **collapses when the pointer moves away after the hovered toast was closed** (browser)
23. `toast-200` **keeps expanded on mouseleave when focus-visible is inside** (browser)
24. `toast-201` **keeps expanded during an active touch swipe even if mouseleave fires** (browser)
25. `toast-202` **keeps expanded when a touch swipe is canceled without leaving the viewport** (browser)
26. `toast-203` **collapses after a touch swipe is canceled if mouseleave already fired** (browser)

### closing with the pointer

New in v1.10.0 (Base UI pull 6352, abb553d): a toast pressed with the pointer remembers the element focused before it and restores it when the toast closes. toast-next keeps this pointer origin beside the F6 origin in `model/brn-toast-focus.ts` (`viewport-pressed`, `pointer-origin-taken`).

1. `toast-238` **returns focus to the previously focused element** (browser)
2. `toast-239` **returns focus to the previously focused element after every close** (browser)
3. `toast-240` **returns focus to the element focused before the toast was first pressed** (browser)
4. `toast-241` **keeps focus in a pressed toast while another toast closes** (browser)
5. `toast-242` **returns focus to the previously focused element when all toasts close** (browser)
6. `toast-243` **returns focus to the F6 origin when a toast reached with F6 is closed with the pointer** (browser)

### timers

1. `toast-204` **pauses timers when hovering** (browser)
2. `toast-205` **resumes timers when not hovering** (browser)
3. `toast-206` **pauses timers when the viewport is focused** (browser)
4. `toast-207` **runs timers when onFocus redirects focus outside the viewport** (browser)
5. `toast-208` **runs new toast timers after onFocus closes the last toast** (browser)
6. `toast-209` **keeps timers paused while still %s after the other interaction ends** (browser)
7. `toast-210` **restores focus and resumes timers on shift+Tab out of the focused viewport** (browser)
8. `toast-211` **keeps the viewport focused when Tab is pressed without shift** (browser)
9. `toast-212` **collapses and resumes timers on a touch outside the viewport** (browser)
10. `toast-213` **stays expanded on a touch inside the viewport** (browser)
11. `toast-214` **ignores a mouse pointerdown outside the viewport** (browser)
12. `toast-215` **keeps a toast added while the window is blurred paused until the window regains focus** (browser)
13. `toast-216` **keeps timers paused when the window blurs again before its focus settles** (browser)
14. `toast-217` **runs the timer of a toast added after the window regained focus while empty** (browser)
15. `toast-218` **runs the timer of a toast added by a window focus listener after the window blurred while empty** (browser)
16. `toast-219` **resumes timers when the viewport is blurred** (browser)
17. `toast-220` **keeps timers paused on F6 after the outer focus guard returned focus to the page** (browser)
18. `toast-221` **resumes timers after tabbing past the last toast when the F6 origin was disabled** (browser)
19. `toast-222` **resumes timers when the window regains focus** (browser)
20. `toast-223` **keeps timers paused on mouseleave while the window is blurred** (browser)
21. `toast-224` **keeps timers paused on viewport blur while the window is blurred** (browser)
22. `toast-225` **collapses a deferred mouseleave after a closing toast is removed while blurred** (browser)

### focus management

1. `toast-226` **skips toasts animating out when tabbing into the viewport** (browser)
2. `toast-227` **returns focus when no toast can receive focus** (browser)
3. `toast-228` **returns focus to the trigger when every toast is closed** (browser)
4. `toast-229` **moves focus past toasts animating out when one is closed** (browser)
5. `toast-230` **leaves focus alone when it is outside the viewport** (browser)

### real browser input

1. `toast-231` **returns focus to the origin when onClose adds an unmounted replacement toast** (browser)
2. `toast-232` **leaves F6 to the browser when its origin becomes $name** (browser)
3. `toast-233` **keeps timers paused when a hovered toast is clicked while nothing had focus** (browser)
4. `toast-234` **keeps timers paused when the window regains focus while a toast is hovered** (browser)
5. `toast-235` **moves focus to a visible toast when the next one was limited** (browser)
6. `toast-236` **moves focus to a toast that stays open when onClose closes another** (browser)
7. `toast-237` **moves focus to the next toast when the closed toast adds one in onClose** (browser)

# ng-primitives toast tests

## toast-component.test.ts

### Toast (reusable component) › rendering

1. `ngtoast-1` **renders the toast content into a placement container** (browser)
2. `ngtoast-2` **applies the placement to the container data attribute and the toast position attributes** (browser)

### Toast (reusable component) › live region (ARIA)

1. `ngtoast-3` **exposes the container as a polite live region by default** (browser)
2. `ngtoast-4` **honours an assertive aria-live configuration and pairs it with role="alert"** (browser)
   Ported with Base UI's announcer and polite region, see difference 7.
3. `ngtoast-5` **pairs a polite live region with role="status"** (browser)
   Ported with Base UI's region role, see difference 7.

### Toast (reusable component) › stacking

1. `ngtoast-6` **marks the most recent toast as the front toast** (browser)
   Ported with Base UI's attributes: the front toast's content has no `data-behind`, the one behind it has it (`brn-toast-ngp-parts.spec.ts`).

### Toast (reusable component) › dismiss

1. `ngtoast-7` **removes the toast from the live region when dismissed via its button** (browser)
2. `ngtoast-8` **removes the toast from the live region when dismissed via the manager ref** (browser)

### Toast (reusable component) › pause on hover

1. `ngtoast-9` **expands the toast (pausing its timer) while the container is hovered** (browser)

## toast-keyboard.test.ts

### NgpToastManager keyboard access

1. `ngtoast-10` **moves focus to the toasts on F6 and back on F6 again** (browser)
2. `ngtoast-11` **does nothing on F6 once every toast is dismissed** (browser)
3. `ngtoast-12` **lets F6 through when the toasts were reached with Tab** (browser)
4. `ngtoast-13` **forgets the saved element once focus leaves the toasts another way** (browser)
   Ported with F6 where ng-primitives presses Escape, and Base UI's kept origin, see difference 3.

### NgpToastManager keyboard access › when nothing had focus before F6

1. `ngtoast-14` **leaves the toasts on F6 again** (browser)
2. `ngtoast-15` **leaves the toasts on Escape** (browser)
   Ported with Base UI's Escape, which leaves a focused viewport alone, see difference 4.
3. `ngtoast-16` **leaves the toasts when the last toast leaves the focused region** (browser)

### NgpToastManager keyboard access

1. `ngtoast-17` **forgets where a clicked toast was entered from once focus leaves the toasts** (browser)
2. `ngtoast-18` **forgets the saved element when focus moves to the page while the window is in the background** (browser)
3. `ngtoast-19` **keeps the saved element when the window loses focus** (browser)
   Ported with F6 where ng-primitives presses Escape: in Base UI Escape closes the focused toast.

### NgpToastManager keyboard access › when the focused toast is dismissed

1. `ngtoast-20` **returns focus to where F6 came from** (browser)
   The check that the origin is forgotten presses F6 where ng-primitives presses Escape: in Base UI Escape closes the focused toast.
2. `ngtoast-21` **returns focus even where removing an element fires no focusout** (browser)
   The check that the origin is forgotten presses F6 where ng-primitives presses Escape: in Base UI Escape closes the focused toast.

### NgpToastManager keyboard access

1. `ngtoast-22` **closes a toast when no element is active** (browser)

### NgpToastManager keyboard access › when a toast reached with Tab closes

1. `ngtoast-23` **moves focus to the next older toast** (browser)
2. `ngtoast-24` **moves focus to the newer toast when the oldest closes** (browser)
3. `ngtoast-25` **returns focus to where Tab came from once no toast is left** (browser)
   Ported with Base UI's focus on close: with no toast and no F6 origin left, focus falls to the page, see difference 5.
4. `ngtoast-26` **keeps F6 and Escape to an F6 round trip after moving to the next toast** (browser)
   Ported with F6 only: in Base UI Escape closes the focused toast, see difference 4.
5. `ngtoast-27` **moves focus from a toast in the middle to the next older one** (browser)
6. `ngtoast-28` **skips a neighbour that is closing at the same time** (browser)
7. `ngtoast-29` **does not move focus to a toast at another placement** (browser)
   Ported with two providers for the two placements, see difference 5.
8. `ngtoast-30` **keeps the tabindex while the window, not the page, takes focus away** (browser)
   Ported with Base UI's tab stop on every root, see difference 6.
9. `ngtoast-31` **takes back the tabindex it gave a toast once that toast loses focus** (browser)
   Ported with Base UI's tab stop on every root, see difference 6.
10. `ngtoast-32` **moves focus on as the toast starts to close, before an animate.leave removes it** (browser)
    Ported with Base UI's exit: the closed toast stays mounted with `data-ending-style` for a frame instead of an `animate.leave` (`brn-toast-ngp-keyboard.spec.ts`).
11. `ngtoast-33` **returns focus to the page when the last toast leaves a region that holds focus** (browser)
12. `ngtoast-34` **keeps focus on a region that still shows toasts** (browser)
    Ported with Base UI's focus on close, which moves to the next toast, see difference 5.
13. `ngtoast-35` **returns focus to the page once the last toast closes in another region** (browser)
    Ported with two providers; focus returns to the page when the entered viewport empties, see difference 5.
14. `ngtoast-36` **returns focus to the page after a swipe, even from keyboard focus** (browser)
    Ported with Base UI's focus on close, which moves keyboard focus to the next toast, see difference 5.
15. `ngtoast-37` **returns focus to the page after a pointer close rather than to the next toast** (browser)

### NgpToastManager keyboard access

1. `ngtoast-38` **leaves Escape to an input method that is composing** (browser)
   Ported with Base UI's Escape, which leaves a focused viewport alone, see difference 4.
2. `ngtoast-39` **moves to the newest toast's region from an emptied one** (browser)
   Ported with two providers; focus returns to the page when the entered viewport empties, see difference 5.

### NgpToastManager keyboard access › with a dialog open

1. `ngtoast-40` **lets F6 move focus out of the focus trap to the toasts** (browser)
   Ported with a modal dialog-next dialog.
2. `ngtoast-41` **returns focus into the dialog on Escape without closing it** (browser)
   Ported with a modal dialog-next dialog and F6 where ng-primitives presses Escape, see difference 4.
3. `ngtoast-42` **keeps the dialog open when a toast is clicked** (browser)
   Ported with a modal dialog-next dialog.
4. `ngtoast-43` **returns focus into the dialog when a clicked toast dismisses itself** (browser)
   Ported with a modal dialog-next dialog; the click is a pointerdown and a focus without focus-visible.

## toast-manager-behaviour.test.ts

### NgpToastManager behaviour › config providers

1. `ngtoast-44` **uses the configured placement when show() does not specify one** (browser)
2. `ngtoast-45` **positions the container from the configured offsets and exposes the configured gap** (browser)

### NgpToastManager behaviour › live regions

1. `ngtoast-46` **adds a container for every placement before the first toast** (browser)
2. `ngtoast-47` **shows a toast in the container created ahead of it, whatever its placement** (browser)
3. `ngtoast-48` **removes the containers when the manager is destroyed** (browser)

### NgpToastManager behaviour › live regions › with a component-provided manager

1. `ngtoast-49` **destroys the open toasts when the manager is destroyed** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. Toasts are one global state; there is no manager provided by a component.
   Ported with the provider destroyed through `@if`.
2. `ngtoast-50` **destroys a closing toast right away when the manager is destroyed** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. As `ngtoast-49`.
   Ported with the provider destroyed through `@if` while the exit animation is pending.

### NgpToastManager behaviour › live regions

1. `ngtoast-51` **waits for the first toast to add the containers when the document has no body yet** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. The toaster is a component in a template, not added to the body.
2. `ngtoast-52` **does not add the containers on the server** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. As `ngtoast-51`.

### NgpToastManager behaviour › auto-dismiss

1. `ngtoast-53` **removes the toast after the configured duration** (browser)
2. `ngtoast-54` **lets a per-call duration override the configured duration** (browser)
3. `ngtoast-55` **does not auto-dismiss while the container is hovered and resumes on leave** (browser)

### NgpToastManager behaviour › stacking

1. `ngtoast-56` **marks toasts beyond maxToasts as not visible** (browser)
2. `ngtoast-57` **exposes the stack index, offset and front toast height as custom properties** (browser)
   Ported with Base UI's custom properties `--toast-index`, `--toast-offset-y` and the viewport's `--toast-frontmost-height` (`brn-toast-ngp-manager.spec.ts`).
3. `ngtoast-58` **collapses the placement once its last toast is dismissed while hovered** (browser)

### NgpToastManager behaviour › enter and exit animation

1. `ngtoast-59` **marks a shown toast with data-enter** (browser)
2. `ngtoast-60` **keeps the toast mounted with data-exit until its exit animation ends, then resolves dismiss** (browser)
   Ported with Base UI's `data-ending-style` for `data-exit`, and `onRemove` for the resolved dismiss.

### NgpToastManager behaviour › swipe

1. `ngtoast-61` **exposes the raw swipe distance and direction while swiping left** (browser)
   Ported with a first move at the press point: Base UI re-anchors the drag start on the first pointermove (`brn-toast-ngp-manager.spec.ts`).
2. `ngtoast-62` **disables swiping when show() passes dismissible: false** (browser)
   Ported with an empty `swipeDirection` on the root, see difference 12.
3. `ngtoast-63` **does not start a swipe when the pointer goes down on an interactive child** (browser)

## toast-manager-injector.test.ts

### NgpToastManager injector option

1. `ngtoast-64` **resolves DI-dependent content from the caller injector, not the root injector** (browser)

## toast-primitive.test.ts

### NgpToast › roles & attributes

1. `ngtoast-65` **reflects a top-end placement as data-position-x/y** (browser)
2. `ngtoast-66` **reflects a bottom-start placement as data-position-x/y** (browser)
3. `ngtoast-67` **reflects a center placement with a default x of end** (browser)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. Ours names the center x position `center`.
4. `ngtoast-68` **is visible by default** (browser)
   Ported with Base UI's `data-limited`: a new toast is neither limited nor inert (`brn-toast-ngp-parts.spec.ts`).
5. `ngtoast-69` **is not swiping by default** (browser)
6. `ngtoast-70` **reflects the expanded signal via data-expanded** (browser)
   Ported with Base UI's presence attribute and its expanded state, which hovering the viewport sets: `data-expanded` is absent, then present (`brn-toast-ngp-parts.spec.ts`).
7. `ngtoast-71` **exposes the duration as a custom property** (browser)
8. `ngtoast-72` **sets data-paused while expanded** (browser)
9. `ngtoast-73` **sets data-paused on persistent toasts** (browser)
10. `ngtoast-74` **sets data-paused on background toasts in sequential mode** (browser)
11. `ngtoast-75` **exposes the configured gap as a custom property** (browser)

### NgpToast › swipe to dismiss

1. `ngtoast-76` **updates the swipe amount while dragging** (browser)
   Ported with a first 1px move: Base UI re-anchors the drag start on the first pointermove (`brn-toast-ngp-parts.spec.ts`).
2. `ngtoast-77` **locks the swipe direction to the dominant axis** (browser)
   Ported with a first 1px move and the default directions down and right: Base UI re-anchors the drag start on the first pointermove, where a zero delta aims at `left` when that direction is allowed (`brn-toast-ngp-parts.spec.ts`).
3. `ngtoast-78` **does not respond to pointermove before a pointerdown** (browser)
4. `ngtoast-79` **ignores right-click as a swipe start** (browser)
5. `ngtoast-80` **does not swipe when the toast is not dismissible** (browser)
6. `ngtoast-81` **dismisses the toast once swiped past the threshold** (browser)
   Ported with a first 1px move: Base UI re-anchors the drag start on the first pointermove (`brn-toast-ngp-parts.spec.ts`).

### NgpToast › auto-dismiss timer

1. `ngtoast-82` **dismisses the toast after the duration elapses** (browser)
2. `ngtoast-83` **does not auto-dismiss when persistent** (browser)
3. `ngtoast-84` **pauses the timer while expanded and resumes when collapsed** (browser)
4. `ngtoast-85` **reports the time remaining** (browser)
   Ported with the toast's timer read through the model's `brnToastRemaining`, in the browser and in the model (`brn-toast-timer-rules.spec.ts`).
5. `ngtoast-86` **pauses the timer while the user is interacting via pointer** (browser)
   Ported with Base UI's press, which pauses until the pointer leaves the viewport, see difference 9.

## toast-timer.test.ts

### toastTimer

1. `ngtoast-87` **should call callback after duration** (model)
   Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`); the sonner inventory had marked it not applicable.
2. `ngtoast-88` **should not call callback before duration** (model)
   Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`); the sonner inventory had marked it not applicable.
3. `ngtoast-89` **should pause and resume timer** (model)
   Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`); the sonner inventory had marked it not applicable.
4. `ngtoast-90` **should stop and reset timer** (model)
   Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`): stop is a pause, the reset an update of the timeout; the sonner inventory had marked it not applicable.
5. `ngtoast-91` **should not start if already running** (model)
   Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`): start is the pointer leaving a viewport it was not in; the sonner inventory had marked it not applicable.
6. `ngtoast-92` **should not pause if not running** (model)
   Candidate for react-only or not applicable, for the owner to decide. The sonner inventory had: not applicable. As `ngtoast-87`.
   Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`): the pause is the pointer entering the viewport before the toast is added.
7. `ngtoast-93` **should handle multiple pause/resume cycles** (model)
   Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`); the sonner inventory had marked it not applicable.
8. `ngtoast-94` **should report the time remaining, frozen while paused** (model)
   Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`); the sonner inventory had marked it not applicable.
9. `ngtoast-95` **should not report negative time when paused after the deadline** (model)
   Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`); the sonner inventory had marked it not applicable.
10. `ngtoast-96` **should not call callback when persistent** (model)
    Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`); the sonner inventory had marked it not applicable.
11. `ngtoast-97` **should remain inert across pause/start cycles when persistent** (model)
    Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`); the sonner inventory had marked it not applicable.
12. `ngtoast-98` **should not call callback after stop when persistent** (model)
    Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`); the sonner inventory had marked it not applicable.
13. `ngtoast-99` **should run the new duration in full after reset** (model)
    Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`); the sonner inventory had marked it not applicable.
14. `ngtoast-100` **should become inert after a reset to persistent, and run again after a reset back** (model)
    Ported to the toast timer of the model (`brn-toast-timer-rules.spec.ts`); the sonner inventory had marked it not applicable.

## toast-update.test.ts

### NgpToastRef.update() › content

1. `ngtoast-101` **shows the new context in the same toast, without adding or removing elements** (browser)
2. `ngtoast-102` **updates a template toast that reads the context with let-context** (browser)
3. `ngtoast-103` **keeps the value passed to show() in injectToastContext()** (browser)
   Ported with Base UI's update, which replaces the data, see difference 11.
4. `ngtoast-104` **keeps the context when an update passes none** (browser)
   Ported without a duration custom property: the new timeout is read from the toast's content (`brn-toast-ngp-update.spec.ts`).

### NgpToastRef.update() › position and animation

1. `ngtoast-105` **keeps the toast at its place in the pile** (browser)
2. `ngtoast-106` **does not replay the enter animation** (browser)
   Ported with Base UI's `data-starting-style`, which ends with the enter frame and does not come back on an update (`brn-toast-ngp-update.spec.ts`).

### NgpToastRef.update() › timer

1. `ngtoast-107` **restarts the timer when only the context changes** (browser)
   Ported with Base UI's update, which keeps the running timer, see difference 10.
2. `ngtoast-108` **restarts the timer with the new duration** (browser)
3. `ngtoast-109` **stops the timer when the toast becomes persistent, and starts it when it stops being** (browser)
4. `ngtoast-110` **stays paused while hovered, then runs the new duration in full** (browser)
5. `ngtoast-111` **keeps a toast behind the front one paused with sequential** (browser)
6. `ngtoast-112` **counts each restart in restarts()** (browser)
   A test of Base UI's `updateKey`, which counts updates (`store.ts:261`), is in `brn-toast-ngp-lifecycle.spec.ts` without this id: whether it is the counterpart of `restarts()` is the owner's decision.

### NgpToastRef.update() › inside an effect

1. `ngtoast-113` **does not make an effect that calls update() follow the toasts** (browser)
2. `ngtoast-114` **does not make an effect that calls show() follow the context of the toast** (browser)

### NgpToastRef.update()

1. `ngtoast-115` **does nothing once the toast is being dismissed** (browser)
2. `ngtoast-116` **does nothing once the toast is being swiped away** (browser)

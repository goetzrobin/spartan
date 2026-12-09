# Button traces

Sources, each test listed once:

- Base UI `packages/react/src/button`, commit c89b313, with the shared suite `describeConformance` that `Button.test.tsx` runs. Ids `btn-<n>`. `Button.spec.tsx` holds type checks only, no tests.
- ng-primitives `packages/ng-primitives/button`, commit 9c4c57d. Ids `ngbtn-<n>`.
- Our own Angular traces. Ids `ng-btn-<n>`.
- 1.x tests of the button, commit 9004e488. Ids `old-btn-<n>`, in the last part.

The button (`libs/brain/button`) is one directive, `BrnButton`, on a native `button` or an `a`. Its only input is `disabled`. It sets:

- On a `button`: the native `disabled` attribute, `tabindex="-1"` and `data-disabled` while disabled.
- On an `a`: `tabindex="-1"` and `data-disabled` while disabled, and it cancels every click (`preventDefault` and `stopImmediatePropagation`). There is no native `disabled` on an anchor.

The helm `HlmButton` uses `BrnButton` as a host directive, forwards `disabled`, and adds the `variant` and `size` classes. `provideBrnButtonConfig` sets the default `variant` and `size`.

How it differs from upstream:

- There is no non-native host: the selector is `a[brnButton], button[brnButton]`. A `span` or `div` cannot be a button, so there is no `role="button"` and no Enter or Space handling.
- There is no `aria-disabled`, not even on a disabled anchor.
- There is no focusable disabled state (Base UI `focusableWhenDisabled`, ng-primitives soft disabled).
- There is no `data-hover`, `data-press`, `data-focus` or `data-focus-visible`. The helm button styles hover and focus with CSS.
- There is no pending state, no disabled sources and no announcer.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the test is about React. These are in the last section.

Layers: every test here is a **browser** test.

Spec files: `brain` is `libs/brain/button/src/lib/brn-button.spec.ts`. Its host is an `a[brnButton]`. The helm button has no spec, and there is no e2e test.

# Base UI button tests

## Button.test.tsx

### prop: nativeButton

1. `btn-2` **custom link element: Space activates the link without scrolling the page** (browser; missing feature)
   `a[brnButton]` stays a link. It gets no `role="button"` and no Space handling.
2. `btn-3` **custom element: applies button semantics and dispatches real clicks from keyboard activation** (browser; missing feature)
   No non-native host.
3. `btn-4` **custom element: keyboard activation clicks carry modifier key state** (browser; missing feature)
   No non-native host.

### prop: disabled

1. `btn-5` **native button: uses the disabled attribute and is not focusable** (browser; gap)
   A disabled `button[brnButton]` gets `disabled` and `data-disabled` and no `aria-disabled`. Missing test: the brain spec only uses an anchor.
2. `btn-6` **custom element: applies aria-disabled and is not focusable** (browser; missing feature)
   No non-native host. A disabled anchor gets `tabindex="-1"` and `data-disabled` and blocks clicks (`ng-btn-1`, `ng-btn-2`), but no `aria-disabled`.

### prop: focusableWhenDisabled

1. `btn-7` **native button: prevents interactions but remains focusable** (browser; missing feature)
   No focusable disabled state.
2. `btn-8` **native button: allows hover handlers while blocking activation** (browser; missing feature)
   No focusable disabled state.
3. `btn-9` **keeps focus and suppresses interactions after becoming disabled** (browser; missing feature)
   No focusable disabled state. A native `button` loses focus when it becomes disabled.
4. `btn-10` **custom element: prevents interactions but remains focusable** (browser; missing feature)
   No focusable disabled state and no non-native host.

# ng-primitives button tests

## button-component.test.ts

1. `ngbtn-1` **adds data-hover on pointer enter and removes it on pointer leave** (browser; missing feature)
   No `data-hover`.
2. `ngbtn-2` **adds data-press on pointer down and removes it on pointer up** (browser; missing feature)
   No `data-press`.
3. `ngbtn-3` **does not add data-hover when disabled** (browser; missing feature)
   No `data-hover`.
4. `ngbtn-4` **does not add data-press when disabled** (browser; missing feature)
   No `data-press`.

## button-primitive.test.ts

### NgpButton

1. `ngbtn-5` **should set the disabled attribute when disabled** (browser; gap)
   Missing test on a `button[brnButton]`.
2. `ngbtn-6` **should not set the disabled attribute when not disabled** (browser; gap)
   Missing test on a `button[brnButton]`.
3. `ngbtn-7` **should not set the disabled attribute when not a button** (browser; gap)
   A disabled anchor gets no `disabled`. Missing test: the brain spec does not check that attribute.
4. `ngbtn-8` **should set aria-disabled but not the native disabled attribute when soft disabled** (browser; missing feature)
   No soft disabled state and no `aria-disabled`.
5. `ngbtn-9` **should not set aria-disabled when not disabled** (browser; gap)
   We never set `aria-disabled`. Missing test.
6. `ngbtn-10` **should not set aria-disabled when fully disabled on a native button** (browser; gap)
   We never set `aria-disabled`. Missing test.
7. `ngbtn-11` **should set aria-disabled when fully disabled on a non-native host** (browser; missing feature)
   No `aria-disabled` on a disabled anchor.
8. `ngbtn-12` **should set aria-disabled when soft disabled on a non-native host** (browser; missing feature)
   No soft disabled state.
9. `ngbtn-13` **should keep a soft-disabled button in the tab order** (browser; missing feature)
   No soft disabled state.
10. `ngbtn-14` **should set the data-disabled attribute when disabled** (browser; covered)
    brain: "should reflect disabled state: tabindex -1, class added, and prevent click".
11. `ngbtn-15` **should set data-disabled="soft" when soft disabled** (browser; missing feature)
    No soft disabled state.
12. `ngbtn-16` **should not set the data-disabled attribute when not disabled** (browser; covered)
    brain: "should toggle disabled dynamically and update attributes/classes accordingly".
13. `ngbtn-17` **should update the data-disabled attribute when disabled changes** (browser; covered)
    brain: "should toggle disabled dynamically and update attributes/classes accordingly".
14. `ngbtn-18` **should add the data-hover attribute when hovered** (browser; missing feature)
    No `data-hover`.
15. `ngbtn-19` **should remove the data-hover attribute when not hovered** (browser; missing feature)
    No `data-hover`.
16. `ngbtn-20` **should add the data-focus attribute when focused** (browser; missing feature)
    No `data-focus`.
17. `ngbtn-21` **should remove the data-focus attribute when not focused** (browser; missing feature)
    No `data-focus`.
18. `ngbtn-22` **should add the data-press attribute when pressed** (browser; missing feature)
    No `data-press`.
19. `ngbtn-23` **should remove the data-press attribute when not pressed** (browser; missing feature)
    No `data-press`.
20. `ngbtn-24` **should not add the data-press attribute when disabled** (browser; missing feature)
    No `data-press`.
21. `ngbtn-25` **should not add the data-focus-visible attribute when disabled** (browser; missing feature)
    No `data-focus-visible`.
22. `ngbtn-26` **should not add the data-hover attribute when disabled** (browser; missing feature)
    No `data-hover`.
23. `ngbtn-27` **should not add the data-hover attribute when soft disabled** (browser; missing feature)
    No `data-hover` and no soft disabled state.
24. `ngbtn-28` **should not add the data-press attribute when soft disabled** (browser; missing feature)
    No `data-press` and no soft disabled state.
25. `ngbtn-29` **should still add the data-focus-visible attribute when soft disabled** (browser; missing feature)
    No `data-focus-visible` and no soft disabled state.

### NgpButton disabled sources

1. `ngbtn-30` **disables the button while a registered source is true** (browser; missing feature)
   No disabled sources.
2. `ngbtn-31` **keeps the button disabled by its own input when every source is false** (browser; missing feature)
   No disabled sources.
3. `ngbtn-32` **stays disabled while a source is true, whatever the input does** (browser; missing feature)
   No disabled sources.
4. `ngbtn-33` **upgrades a soft-disabled button to fully disabled while a source is true** (browser; missing feature)
   No disabled sources and no soft disabled state.
5. `ngbtn-34` **stops following a source once it is unregistered** (browser; missing feature)
   No disabled sources.

### NgpButton aria-disabled sources

1. `ngbtn-35` **sets aria-disabled while a registered source is true** (browser; missing feature)
   No aria-disabled sources.
2. `ngbtn-36` **leaves the button focusable and without data-disabled** (browser; missing feature)
   No aria-disabled sources.
3. `ngbtn-37` **does not set aria-disabled on a fully disabled native button** (browser; missing feature)
   No aria-disabled sources.
4. `ngbtn-38` **sets data-disabled too for a source registered as announced-and-styled** (browser; missing feature)
   No aria-disabled sources.
5. `ngbtn-39` **keeps a disabled source registered with the same signal** (browser; missing feature)
   No disabled sources.
6. `ngbtn-40` **keeps an aria-disabled source when a disabled source with the same signal is unregistered** (browser; missing feature)
   No disabled sources.
7. `ngbtn-41` **stops following a source once it is unregistered** (browser; missing feature)
   No aria-disabled sources.

### NgpButton pending

1. `ngbtn-42` **sets data-pending and aria-disabled without the native disabled attribute** (browser; missing feature)
   No pending state.
2. `ngbtn-43` **clears data-pending and aria-disabled when pending ends** (browser; missing feature)
   No pending state.
3. `ngbtn-44` **sets aria-disabled on a pending non-native host** (browser; missing feature)
   No pending state.
4. `ngbtn-45` **lets a full disable take over a pending button** (browser; missing feature)
   No pending state.
5. `ngbtn-46` **keeps focus on the button when pending starts** (browser; missing feature)
   No pending state.
6. `ngbtn-47` **runs click handlers and submits the form when not pending** (browser; gap)
   An enabled button lets clicks through (`ng-btn-3` proves it on an anchor). Missing test: a `button[brnButton]` submits its form.
7. `ngbtn-48` **ignores clicks while pending** (browser; missing feature)
   No pending state.
8. `ngbtn-49` **does not submit its form on Enter or Space while pending** (browser; missing feature)
   No pending state.
9. `ngbtn-50` **does not submit its form on Enter in a field while pending** (browser; missing feature)
   No pending state.
10. `ngbtn-51` **ignores clicks on a pending soft-disabled button** (browser; missing feature)
    No pending state.
11. `ngbtn-52` **does not follow the link of a pending anchor** (browser; missing feature)
    No pending state.
12. `ngbtn-53` **cancels a middle click on a pending anchor** (browser; missing feature)
    No pending state. A disabled anchor cancels `click` only, not `auxclick`.
13. `ngbtn-54` **blocks the host click listener of a component using NgpButton as a host directive** (browser; missing feature)
    No pending state.
14. `ngbtn-55` **does not add hover or press states while pending** (browser; missing feature)
    No pending state.
15. `ngbtn-56` **adds the hover state back when pending ends under a resting pointer** (browser; missing feature)
    No pending state and no `data-hover`.
16. `ngbtn-57` **keeps focus-visible while pending** (browser; missing feature)
    No pending state.
17. `ngbtn-58` **can be set through the state** (browser; missing feature)
    No pending state.
18. `ngbtn-59` **announces the button name when pending starts and ends while focused** (browser; missing feature)
    No pending state and no announcer.
19. `ngbtn-60` **keeps an existing id when announcing** (browser; missing feature)
    No announcer.
20. `ngbtn-61` **does not announce when the button does not have focus** (browser; missing feature)
    No announcer.
21. `ngbtn-62` **does not announce the initial pending state** (browser; missing feature)
    No announcer.
22. `ngbtn-63` **cancels the click before a listener added earlier on the same element** (browser; missing feature)
    No pending state.

### NgpButtonAnnouncer

1. `ngbtn-64` **removes an announcement once it has been read** (browser; missing feature)
   No announcer.
2. `ngbtn-65` **skips the announcement when the element left the DOM before it was added** (browser; missing feature)
   No announcer.
3. `ngbtn-66` **keeps announcements in order while a new region is being registered** (browser; missing feature)
   No announcer.
4. `ngbtn-67` **labels the announcement by what names an element named by aria-labelledby** (browser; missing feature)
   No announcer.
5. `ngbtn-68` **labels the announcement by the element when its aria-labelledby names nothing in the page** (browser; missing feature)
   No announcer.
6. `ngbtn-69` **runs its timers outside the Angular zone** (browser; missing feature)
   No announcer.

# Our own Angular traces

## Anchor

1. `ng-btn-1` **sets tabindex="-1" on a disabled anchor** (browser; covered)
   brain: "should reflect disabled state: tabindex -1, class added, and prevent click"; brain: "should not allow click when is disabled".
2. `ng-btn-2` **cancels clicks on a disabled anchor** (browser; covered)
   brain: "should not allow click when is disabled".
3. `ng-btn-3` **leaves an enabled anchor without tabindex and lets clicks through** (browser; covered)
   brain: "should render and have default tabindex=0 and not have disabled class"; brain: "should allow click when not disabled".
4. `ng-btn-4` **removes tabindex and data-disabled when the anchor is enabled again** (browser; covered)
   brain: "should toggle disabled dynamically and update attributes/classes accordingly".

## Helm

1. `ng-btn-5` **forwards disabled from HlmButton to BrnButton** (browser; gap)
   Missing test: `<button hlmBtn disabled>` gets `disabled` and `data-disabled`.
2. `ng-btn-6` **takes the default variant and size from provideBrnButtonConfig** (browser; gap)
   Missing test.
3. `ng-btn-7` **lets the variant and size inputs override the config** (browser; gap)
   Missing test.

## Not applicable

1. `btn-1` **describeConformance in Button.test.tsx** (react-only: Button.test.tsx, ref type and render prop)

## 1.x

Every 1.x test of the button, once, under its spec file, with its title word for word. The button is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration. The helm button has no tests.

### libs/brain/button/src/lib/brn-button.spec.ts

1. `old-btn-1` **should render and have default tabindex=0 and not have disabled class** (browser)
2. `old-btn-2` **should reflect disabled state: tabindex -1, class added, and prevent click** (browser)
3. `old-btn-3` **should allow click when not disabled** (browser)
4. `old-btn-4` **should not allow click when is disabled** (browser)
5. `old-btn-5` **should toggle disabled dynamically and update attributes/classes accordingly** (browser)

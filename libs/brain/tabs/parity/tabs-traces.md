# Tabs traces

Sources, each test listed once:

- Base UI `packages/react/src/tabs`, commit 37df60d (v1.10.0). Ids `tab-<n>`.
- ng-primitives `packages/ng-primitives/tabs`, commit 9c4c57d. Ids `ngtab-<n>`.
- Our own Angular traces. Ids `ng-tab-<n>`.
- 1.x tests of the tabs, commit 1018df53. Ids `old-tab-<n>`, in the last part.

The tabs (`libs/brain/tabs`) have these parts: `BrnTabs` (the value, as the two-way `brnTabs` model; `orientation`; `activationMode`, `automatic` or `manual`; the `tabActivated` output), `BrnTabsList` (the role `tablist`, keyboard through the CDK `FocusKeyManager`), `BrnTabsPaginatedList` (the same list with scroll buttons), `BrnTabsTrigger` (only on a `button`, the role `tab`) and `BrnTabsContent` (the role `tabpanel`). `BrnTabsContentLazy` renders its template the first time its tab is selected. How it differs from upstream:

- A value is a string key. The ids are made from it: `brn-tabs-label-<key>` for the trigger, `brn-tabs-content-<key>` for the content. They cannot be set.
- Nothing is selected until the value is set. There is no automatic first tab, no fallback when the selected tab is disabled or removed, and no tab stop while nothing is selected.
- The tab stop is always the selected tab (`tabindex="0"`); the others have -1.
- A disabled trigger is a disabled native button, so it is not focusable, and the arrow keys skip it. Base UI keeps a disabled tab focusable.
- `automatic` (the default, as `activateOnFocus` true in Base UI) selects a tab when an arrow key, Home or End moves focus to it. Focus that arrives another way does not select.
- `tabActivated` emits on every activation, a click on the selected tab included. The `brnTabsChange` of the model emits only when the value changes.
- The arrow keys always wrap. The list always has `aria-orientation`, `horizontal` included.
- The content is always in the DOM, hidden with `hidden` while inactive, and focusable with `tabindex="0"`.
- There is no indicator part, no `data-activation-direction`, no `data-index`, no animation attributes and no way to cancel a change.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the test is about React, or about an API with no counterpart here. These are in the last section.

Layers: every test here is a **browser** test.

Spec files: `brain` is `libs/brain/tabs/src/lib/brn-tabs.spec.ts`, `helm` is `libs/helm/tabs/src/lib/__tests__/hlm-tabs-paginated-list.spec.ts`. The e2e specs are in `apps/ui-e2e/src/tabs`: `e2e default` is `tabs--default.spec.ts`, `e2e manual` is `tabs--default--manual.spec.ts`, `e2e vertical` is `tabs--vertical.spec.ts`, `e2e disabled` is `tabs--disabled.spec.ts`, `e2e brain` is `tabs--brnonly.spec.ts`. In each, "the click test" is "click interactions should render with first tab selected and change to second tab when second tab is clicked", and "the arrow test" is the test whose title starts with "tab and arrow interactions".

# Base UI tabs tests

## TabsIndicator.test.tsx

We have no indicator part. Every test of it is a missing feature.

1. `tab-2` **exposes null active tab state when the selected value has no matching tab** (browser; missing feature)
   No indicator.

### rendering

1. `tab-3` **should not render when no tab is active** (browser; missing feature)
   No indicator.
2. `tab-4` **should set CSS variables corresponding to the active tab** (browser; missing feature)
   No indicator.
3. `tab-5` **should update the position and movement variables when the active tab changes** (browser; missing feature)
   No indicator.
4. `tab-6` **should update the position variables when the tab list is resized** (browser; missing feature)
   No indicator.
5. `tab-7` **should account for scroll and border when the tab list is transformed** (browser; missing feature)
   No indicator.
6. `tab-8` **accounts for a scrolled container between the tab list and the active tab** (browser; missing feature)
   No indicator.
7. `tab-9` **overlays the active tab when an ancestor has a 2D rotation** (browser; missing feature)
   No indicator.
8. `tab-10` **overlays the active tab when an ancestor has a size-preserving flip** (browser; missing feature)
   No indicator.
9. `tab-11` **sets transformed offsets relative to the tab list when the list is not the offset parent** (browser; missing feature)
   No indicator.
10. `tab-12` **overlays the active tab when an ancestor uses the rotate longhand** (browser; missing feature)
    No indicator.
11. `tab-13` **overlays the active tab when an ancestor uses a flipping scale longhand** (browser; missing feature)
    No indicator.
12. `tab-14` **overlays the active tab when an ancestor has a 3D rotation (#4837)** (browser; missing feature)
    No indicator.
13. `tab-15` **follows the active tab when it has its own transform translation** (browser; missing feature)
    No indicator.
14. `tab-16` **follows the active tab when it uses the translate longhand** (browser; missing feature)
    No indicator.
15. `tab-17` **follows the active tab when the translate longhand uses percentages** (browser; missing feature)
    No indicator.
16. `tab-18` **updates position when a different tab resizes** (browser; missing feature)
    No indicator.
17. `tab-19` **keeps observing a tab whose rendered element type changes** (browser; missing feature)
    No indicator.
18. `tab-20` **falls back to offset positions when the tab list is scaled to zero** (browser; missing feature)
    No indicator.
19. `tab-21` **updates position when a new tab is inserted and then resized** (browser; missing feature)
    No indicator.
20. `tab-22` **updates all indicators when a different tab resizes** (browser; missing feature)
    No indicator.

### pre-hydration rendering

1. `tab-24` **renders the inline pre-hydration script during server-side rendering** (browser; missing feature)
   No indicator.
2. `tab-25` **inlines the script contents during server-side rendering** (browser; missing feature)
   No indicator.
3. `tab-26` **applies the CSP nonce to the pre-hydration script** (browser; missing feature)
   No indicator.
4. `tab-27` **keeps the script during hydration and removes it afterwards** (browser; missing feature)
   No indicator.

### pre-hydration script execution

1. `tab-28` **positions the indicator once a hidden streamed segment becomes visible** (browser; missing feature)
   No indicator.
2. `tab-29` **does not resurrect the indicator when the captured tab is no longer active** (browser; missing feature)
   No indicator.
3. `tab-30` **stops once hydration has revealed the indicator** (browser; missing feature)
   No indicator.
4. `tab-31` **keeps observing until the active tab is fully measurable** (browser; missing feature)
   No indicator.

## TabsList.test.tsx

### accessibility attributes

1. `tab-33` **sets the aria-selected attribute on the active tab** (browser; covered)
   e2e default: the click test.

### prop: loopFocus

1. `tab-34` **does not wrap focus past the first tab when `loopFocus` is false** (browser; missing feature)
   The arrow keys always wrap.
2. `tab-35` **does not wrap focus past the last tab when `loopFocus` is false** (browser; missing feature)
   The arrow keys always wrap.

### keyboard navigation

1. `tab-36` **moves focus to a tab disabled with the `disabled` prop** (browser; missing feature)
   A disabled trigger is a disabled button and is skipped.
2. `tab-37` **skips a natively disabled tab in a single keypress** (browser; gap)
   Missing test: an arrow key goes past a disabled trigger to the next one in one press.

### roving focus after tab removal

1. `tab-38` **moves the tab stop off a hidden successor when the highlighted tab is removed** (browser; missing feature)
   The tab stop is the selected tab; nothing moves it when a trigger is removed.
2. `tab-39` **can fall back to a tab that is focusable when disabled** (browser; missing feature)
   A disabled trigger is not focusable.
3. `tab-40` **keeps the tab stop on the selected tab when focus is inside the list** (browser; gap)
   The tab stop is always the selected tab. Missing test: removing the focused trigger leaves `tabindex="0"` on the selected one.
4. `tab-41` **keeps tracking a successor through subsequent removals** (browser; missing feature)
   As `tab-38`.

### naming

1. `tab-42` **can be named via `aria-label`** (browser; covered)
   e2e default: the click test checks the `aria-label` of the tab list.
2. `tab-43` **can be named via `aria-labelledby`** (browser; gap)
   Missing test: `aria-labelledby` on the list names it.

## TabsPanel.test.tsx

1. `tab-45` **throws a descriptive error when rendered outside <Tabs.Root>** (browser; gap)
   The content outside `brnTabs` fails with Angular's `NullInjectorError`, which names `BrnTabs`. Missing test.
2. `tab-46` **keeps the surviving registration when a shadowed panel unmounts** (browser; gap)
   Two contents with one key share one registry entry. Missing test: removing one of them keeps the other linked to the trigger.
3. `tab-47` **sets the panel index data attribute** (browser; missing feature)
   No `data-index`.

### animations

1. `tab-49` **triggers enter animation via data-starting-style when mounting** (browser; missing feature)
   No animation attributes.
2. `tab-50` **applies data-ending-style before unmount** (browser; missing feature)
   No animation attributes; the content is never removed.

## TabsRoot.test.tsx

### prop: children

1. `tab-53` **should support empty children** (browser; gap)
   Missing test: a `brnTabs` with no list and no content renders.
2. `tab-54` **puts the selected child in tab order** (browser; covered)
   e2e default: the arrow test. Tab lands on the selected trigger, and Shift+Tab from the panel comes back to it.
3. `tab-55` **sets the aria-labelledby attribute on tab panels to the corresponding tab id** (browser; covered)
   e2e default: the click test.
4. `tab-56` **sets the aria-controls attribute on tabs to the corresponding tab panel id** (browser; covered)
   e2e default: the click test.
5. `tab-57` **sets aria-controls on the first tab when no value is provided** (browser; gap)
   `aria-controls` comes from the key, with or without a value. Missing test.

### prop: value

1. `tab-60` **should pass selected prop to children** (browser; covered)
   e2e default: the click test.
2. `tab-61` **should support values of different types** (browser; missing feature)
   A value is a string.
3. `tab-62` **should support a function as the default value** (browser; missing feature)
   A value is a string.

### disabled tabs

1. `tab-63` **should select the second tab when the first one is disabled** (browser; missing feature)
   No automatic first tab.
2. `tab-64` **should select the third tab when first two tabs are disabled** (browser; missing feature)
   No automatic first tab.
3. `tab-65` **should still honor explicit defaultValue even if it points to a disabled tab** (browser; gap)
   We never change the value on our own. Missing test.
4. `tab-66` **continues honoring an initially disabled explicit defaultValue after defaultValue changes** (browser; gap)
   Missing test.
5. `tab-67` **should still honor explicit value prop even if it points to a disabled tab** (browser; gap)
   Missing test.
6. `tab-68` **does not set tabIndex=0 on disabled tabs when they are programmatically selected** (browser; covered)
   brain: "should have tabindex -1 when it is disabled". The trigger there is the selected one.
7. `tab-69` **does not select any tab when all tabs are disabled** (browser; gap)
   Nothing is selected without a value. Missing test.

### prop: onValueChange

1. `tab-70` **when `activateOnFocus = true` should call onValueChange on pointerdown** (browser; missing feature)
   A tab is selected on `click`, not on `pointerdown`.
2. `tab-71` **should call onValueChange when clicking** (browser; gap)
   Missing test: a click on another tab emits `brnTabsChange` and `tabActivated` with its key.
3. `tab-72` **should not call onValueChange on non-main button clicks** (browser; gap)
   Only `click` selects. Missing test: a right click selects nothing.
4. `tab-73` **should not call onValueChange when already active** (browser; gap)
   `brnTabsChange` does not emit; `tabActivated` does, on purpose (see `ng-tab-5`). Missing test for the first half.
5. `tab-74` **when `activateOnFocus = true` should call onValueChange if an unactive tab gets focused** (browser; covered)
   brain: "should emit tabActivated once per arrow key".
6. `tab-75` **when `activateOnFocus = false` should not call onValueChange if an unactive tab gets focused** (browser; covered)
   brain: "should follow focus, not the selected tab, in manual activation mode".
7. `tab-76` **calls onValueChange when auto-selecting the first tab on mount** (browser; missing feature)
   No automatic first tab.
8. `tab-77` **calls onValueChange with the selected value when the implicit default matches a later tab** (browser; missing feature)
   No automatic first tab.
9. `tab-78` **calls onValueChange when the implicit first tab is disabled** (browser; missing feature)
   No automatic first tab.
10. `tab-79` **does not cancel automatic value changes** (browser; missing feature)
    No automatic value changes, and no way to cancel.
11. `tab-80` **does not move an uncontrolled selection when a user-initiated change is canceled** (browser; missing feature)
    No way to cancel a change.
12. `tab-81` **calls onValueChange with null when all tabs are initially disabled** (browser; missing feature)
    No automatic value changes.
13. `tab-82` **does not emit missing when an enabled tab appears after all tabs were disabled** (browser; missing feature)
    No automatic value changes.
14. `tab-83` **does not call onValueChange on initial render when defaultValue is provided** (browser; gap)
    The first value of the model does not emit. Missing test.
15. `tab-84` **does not call onValueChange on initial render when defaultValue is null** (browser; gap)
    Missing test.
16. `tab-85` **treats defaultValue={undefined} as an implicit default when the first tab is disabled** (browser; missing feature)
    No automatic first tab.
17. `tab-86` **calls onValueChange when the selected tab becomes disabled** (browser; missing feature)
    No fallback when the selected tab is disabled.
18. `tab-87` **calls onValueChange when an explicit disabled default becomes disabled again** (browser; missing feature)
    No fallback when the selected tab is disabled.
19. `tab-88` **calls onValueChange when the selected tab becomes disabled with keepMounted panels** (browser; missing feature)
    No fallback when the selected tab is disabled.
20. `tab-89` **calls onValueChange when the selected tab is removed** (browser; missing feature)
    No fallback when the selected tab is removed. brain "should preserve active tab when trigger is destroyed" checks that we keep the value.
21. `tab-90` **calls onValueChange with null when the selected tab is removed and no tabs remain** (browser; missing feature)
    No fallback when the selected tab is removed.
22. `tab-91` **calls onValueChange with null when a populated tab list is replaced by an empty one** (browser; missing feature)
    No fallback when the tabs are removed.
23. `tab-92` **calls onValueChange when an explicit defaultValue points at a tab that is never present** (browser; missing feature)
    No fallback for an unknown value.
24. `tab-93` **does not emit a second change when the fallback resolves to the current value** (browser; missing feature)
    No fallback.
25. `tab-94` **does not call onValueChange when a controlled selected tab becomes disabled** (browser; gap)
    We never change the value on our own. Missing test.
26. `tab-95` **keeps a roving focus entry point when a controlled selected tab is removed** (browser; missing feature)
    Without the selected trigger no trigger has `tabindex="0"`.

### prop: orientation

1. `tab-97` **adds the proper aria-orientation when vertical** (browser; covered)
   e2e vertical: the click test.

### pointer navigation

1. `tab-98` **selects the clicked tab** (browser; covered)
   e2e default: the click test.
2. `tab-99` **does not select the clicked disabled tab** (browser; gap)
   A disabled trigger is a disabled button. Missing test: a click on it selects nothing.

### keyboard navigation when focus is on a tab

Every test here is a family over three tab lists: horizontal left to right, horizontal right to left, and vertical.

1. `tab-100` **previous key, `activateOnFocus = false`: moves focus to the last tab without activating it if focus is on the first tab** (browser; gap)
   Missing test: in `manual` mode the previous key on the first trigger focuses the last one and selects nothing.
2. `tab-101` **previous key, `activateOnFocus = false`: moves focus to the previous tab without activating it** (browser; covered)
   e2e manual: the arrow test (ArrowLeft, then Enter).
3. `tab-102` **previous key, `activateOnFocus = false`: moves focus to a disabled tab without activating it** (browser; missing feature)
   A disabled trigger is skipped.
4. `tab-103` **previous key, `activateOnFocus = true`: moves focus to the last tab while activating it if focus is on the first tab** (browser; gap)
   Missing test: the previous key on the first trigger selects the last one.
5. `tab-104` **previous key, `activateOnFocus = true`: moves focus to the previous tab while activating it** (browser; covered)
   e2e default and e2e vertical: the arrow test.
6. `tab-105` **previous key: moves focus to a disabled tab without activating it** (browser; missing feature)
   A disabled trigger is skipped.
7. `tab-106` **next key, `activateOnFocus = false`: moves focus to the first tab without activating it if focus is on the last tab** (browser; gap)
   e2e manual presses ArrowRight on the last trigger but checks only after Enter. Missing test: nothing is selected before Enter.
8. `tab-107` **next key, `activateOnFocus = false`: moves focus to the next tab without activating it** (browser; covered)
   brain: "should follow focus, not the selected tab, in manual activation mode". e2e manual: the arrow test.
9. `tab-108` **next key, `activateOnFocus = false`: moves focus to a disabled tab without activating it** (browser; missing feature)
   A disabled trigger is skipped.
10. `tab-109` **next key, `activateOnFocus = true`: moves focus to the first tab while activating it if focus is on the last tab** (browser; covered)
    e2e default and e2e vertical: the arrow test (End, then the next key). brain: "should continue from a tab clicked after keyboard navigation".
11. `tab-110` **next key, `activateOnFocus = true`: moves focus to the next tab while activating it** (browser; covered)
    e2e default and e2e vertical: the arrow test.
12. `tab-111` **next key: moves focus to a disabled tab without activating it** (browser; missing feature)
    A disabled trigger is skipped.
13. `tab-112` **does not move focus when modifier key: $modifierKey is pressed** (browser; gap)
    The key manager ignores arrow keys with a modifier. Missing test.

### Home and End

1. `tab-113` **Home, `activateOnFocus = false`: moves focus to the first tab without activating it** (browser; gap)
   Missing test: Home in `manual` mode focuses the first trigger and selects nothing.
2. `tab-114` **Home, `activateOnFocus = true`: moves focus to the first tab while activating it** (browser; covered)
   brain: "should emit tabActivated once for End and Home" (the paginated list).
3. `tab-115` **Home, `activateOnFocus = $activateOnFocus`: moves focus to a disabled tab without activating it** (browser; missing feature)
   A family of two. A disabled trigger is skipped.
4. `tab-116` **End, `activateOnFocus = false`: moves focus to the last tab without activating it** (browser; gap)
   e2e manual presses End and then Space. Missing test: nothing is selected before Space.
5. `tab-117` **End, `activateOnFocus = true`: moves focus to the last tab while activating it** (browser; covered)
   e2e default and e2e vertical: the arrow test. brain: "should emit tabActivated once for End and Home".
6. `tab-118` **End, `activateOnFocus = $activateOnFocus`: moves focus to a disabled tab without activating it** (browser; missing feature)
   A family of two. A disabled trigger is skipped.
7. `tab-119` **should allow to focus first tab when there are no active tabs** (browser; gap)
   The selected first trigger has `tabindex="0"`, the others -1. Missing test.

### activation direction

1. `tab-120` **should set the `data-activation-direction` attribute on the tabs root with orientation=horizontal** (browser; missing feature)
   No `data-activation-direction`.
2. `tab-121` **should set the `data-activation-direction` attribute on the tabs root with orientation=vertical** (browser; missing feature)
   No `data-activation-direction`.
3. `tab-122` **should update `data-activation-direction` on programmatic value changes with orientation=horizontal** (browser; missing feature)
   No `data-activation-direction`.
4. `tab-123` **should update `data-activation-direction` on programmatic value changes with orientation=vertical** (browser; missing feature)
   No `data-activation-direction`.
5. `tab-124` **keeps activation direction none after automatic disabled fallback** (browser; missing feature)
   No `data-activation-direction`.
6. `tab-125` **resets `data-activation-direction` when the selection is cleared and restored** (browser; missing feature)
   No `data-activation-direction`.
7. `tab-126` **should update `data-activation-direction` on programmatic change after a canceled click** (browser; missing feature)
   No `data-activation-direction`.
8. `tab-127` **should update `data-activation-direction` on programmatic change after a controlled parent ignores click** (browser; missing feature)
   No `data-activation-direction`.
9. `tab-128` **should compute correct direction when adding and selecting a new tab in one controlled update** (browser; missing feature)
   No `data-activation-direction`.
10. `tab-129` **should compute correct direction on final render when adding and selecting a new tab in one controlled update with out of order string values** (browser; missing feature)
    No `data-activation-direction`.

### nested tabs

1. `tab-130` **keeps a nested root independent from the one hosting its panel** (browser; gap)
   Each part injects the nearest `BrnTabs`. Missing test: tabs inside a content keep their own value and keys.

### popups

1. `tab-131` **works inside Popover** (browser; gap)
   Missing test: tabs inside a popover select and navigate.
2. `tab-132` **works inside Dialog** (browser; gap)
   Missing test: tabs inside a dialog select and navigate.

### highlight synchronization on external value change relative to focus

1. `tab-133` **keeps controlled async activation and focus aligned with activateOnFocus=%s** (browser; gap)
   A family of two. Missing test: when the parent sets the value a microtask after `brnTabsChange`, focus and selection stay on the same trigger.
2. `tab-134` **when focus is outside the tablist, highlight follows the new active tab (tabIndex=0 moves)** (browser; covered)
   brain: "should continue from the selected tab after a programmatic change". `tabindex="0"` follows the selected tab by its binding.
3. `tab-135` **when focus is inside the tablist, highlight stays put on external change and arrow keys continue from the focused tab** (browser; covered)
   brain: "should follow focus, not the selected tab, in manual activation mode".

## TabsTab.test.tsx

1. `tab-140` **throws a descriptive error when rendered outside <Tabs.List>** (browser; missing feature)
   The trigger needs `brnTabs`, not a list; nothing checks that it sits in a list.

### pointer interaction

1. `tab-141` **does not re-commit the value when the active tab is pressed** (browser; gap)
   As `tab-73`.
2. `tab-142` **does not activate a disabled tab that is pressed and focused** (browser; gap)
   A disabled trigger can be neither pressed nor focused. Missing test.
3. `tab-143` **does not activate a tab focused by a held secondary-button press** (browser; gap)
   Focus from the pointer never selects. Missing test.
4. `tab-144` **activates on focus again once a secondary-button press has ended** (browser; missing feature)
   Only the arrow keys, Home and End select on focus.
5. `tab-145` **activates on focus again once a secondary-button press is cancelled** (browser; missing feature)
   Only the arrow keys, Home and End select on focus.

### keyboard activation

1. `tab-146` **activates the focused tab with %s when `activateOnFocus` is false** (browser; covered)
   A family: Enter and Space. helm: "should activate the focused tab on Enter" and "should activate the focused tab on Space". e2e manual: the arrow test.

# ng-primitives tabs tests

## tabs-component.test.ts

1. `ngtab-1` **should render a tab per projected tab and a matching panel** (browser; covered)
   e2e default: the click test.
2. `ngtab-2` **should select the first tab by default** (browser; missing feature)
   No automatic first tab; the stories set the value.
3. `ngtab-3` **should select a tab on click** (browser; covered)
   e2e default: the click test.
4. `ngtab-4` **should reflect the two-way bound value from the host** (browser; covered)
   brain: "should continue from the selected tab after a programmatic change" binds `[(brnTabs)]`.
5. `ngtab-5` **should show only the active panel content** (browser; covered)
   e2e default: the click test.
6. `ngtab-6` **should navigate tabs with the arrow keys** (browser; covered)
   e2e default: the arrow test.
7. `ngtab-7` **should wire aria-controls/aria-labelledby between tab and panel** (browser; covered)
   e2e default: the click test.

## tabs-host-directive.test.ts

1. `ngtab-9` **should report the focused tab, not the selected one, as the roving tab stop** (browser; missing feature)
   The tab stop is always the selected tab.
2. `ngtab-11` **should expose data-orientation on the tab list and tab buttons and update it** (browser; gap)
   Missing test: changing `orientation` updates `data-orientation` on the list and the triggers.
3. `ngtab-12` **should skip a tab disabled at runtime during keyboard navigation** (browser; gap)
   The key manager reads `disabled` on each key. Missing test.
4. `ngtab-13` **should link a single panel bound to the selected value to the active tab** (browser; gap)
   Missing test: one content with `[brnTabsContent]="value"` is linked to the selected trigger after each change.

## tabs-primitive.test.ts

### roles & attributes

1. `ngtab-14` **should set role="tablist" on the tab list** (browser; covered)
   e2e default: the click test.
2. `ngtab-15` **should set role="tab" on each tab button** (browser; covered)
   e2e default: the click test.
3. `ngtab-16` **should set role="tabpanel" on the active panel** (browser; covered)
   e2e default: the click test.
4. `ngtab-17` **should apply a generated id by default** (browser; covered)
   e2e default: the click test. Our ids are made from the key.
5. `ngtab-18` **should reflect a custom id** (browser; missing feature)
   The ids cannot be set.
6. `ngtab-19` **should mirror the tabset orientation onto the tab list via aria-orientation** (browser; covered)
   e2e default and e2e vertical: the click test.

### selection

1. `ngtab-20` **should select the first tab by default** (browser; missing feature)
   No automatic first tab.
2. `ngtab-21` **should select the tab named by the value input** (browser; covered)
   e2e default: the click test (the story sets the value).
3. `ngtab-22` **should select a tab when clicked and emit valueChange** (browser; gap)
   The selection is covered (e2e default: the click test); the output is not. Missing test, as `tab-71`.
4. `ngtab-23` **should not re-emit when the already-selected tab is clicked** (browser; gap)
   As `tab-73`.
5. `ngtab-24` **should reflect a two-way bound value that changes from the host** (browser; covered)
   brain: "should continue from the selected tab after a programmatic change".
6. `ngtab-25` **should select the tab button even when there are no tab panels** (browser; gap)
   Missing test: a click selects a trigger that has no content.

### aria-selected & panel wiring

1. `ngtab-26` **should expose aria-selected reflecting the active state** (browser; covered)
   e2e default: the click test.
2. `ngtab-27` **should update aria-selected & data-active when selection changes** (browser; covered)
   e2e default: the click test. Our name for `data-active` is `data-state="active"`; the test checks `aria-selected`.
3. `ngtab-28` **should point each tab aria-controls at its panel id** (browser; covered)
   e2e default: the click test.
4. `ngtab-29` **should point each panel aria-labelledby at its tab id** (browser; covered)
   e2e default: the click test.
5. `ngtab-30` **should only expose the active panel and hide the inactive ones** (browser; covered)
   e2e default: the click test. Only one `tabpanel` is visible.
6. `ngtab-31` **should move tabindex/aria-hidden between panels when switching tabs** (browser; covered)
   e2e default: the click test. We hide with `hidden`; the visible content has `tabindex="0"`.

### roving focus (tabindex)

1. `ngtab-32` **should place tabindex="0" on one tab and "-1" on the others** (browser; gap)
   Missing test: one trigger has `tabindex="0"` and the others -1.
2. `ngtab-33` **should move the tabbable tab as focus roves with the arrow keys** (browser; covered)
   e2e default: the arrow test. After the arrow keys, Shift+Tab from the panel lands on the new tab.
3. `ngtab-34` **should make the selected tab the tab stop (ARIA APG)** (browser; covered)
   e2e default: the arrow test.
4. `ngtab-35` **should make the first tab the tab stop when none is selected** (browser; missing feature)
   Without a value no trigger has `tabindex="0"`.
5. `ngtab-36` **should move the tab stop when the selection changes programmatically (focus outside)** (browser; covered)
   brain: "should continue from the selected tab after a programmatic change".

### keyboard navigation

1. `ngtab-37` **should move focus & activate with ArrowRight/ArrowLeft (horizontal)** (browser; covered)
   e2e default: the arrow test.
2. `ngtab-38` **should move focus & activate with ArrowDown/ArrowUp (vertical)** (browser; covered)
   e2e vertical: the arrow test.
3. `ngtab-39` **should jump to the first and last tabs with Home and End** (browser; covered)
   brain: "should emit tabActivated once for End and Home". e2e default: the arrow test (End).
4. `ngtab-40` **should ignore vertical keys in horizontal orientation** (browser; covered)
   e2e default: the arrow test.
5. `ngtab-41` **should ignore horizontal keys in vertical orientation** (browser; covered)
   e2e vertical: the arrow test.
6. `ngtab-42` **should wrap arrow navigation around the tab list (config wrap defaults to true)** (browser; covered)
   e2e default: the arrow test.
7. `ngtab-43` **should not wrap when ngpTabsetWrap is false** (browser; missing feature)
   The arrow keys always wrap.

### orientation

1. `ngtab-44` **should default to horizontal** (browser; covered)
   e2e default: the click test.
2. `ngtab-45` **should honour the vertical orientation input** (browser; covered)
   e2e vertical: the click test.
3. `ngtab-46` **should update orientation dynamically** (browser; gap)
   As `ngtab-11`.

### activation mode

1. `ngtab-47` **should activate on focus by default (automatic activation)** (browser; covered)
   e2e default: the arrow test.
2. `ngtab-48` **should not activate on focus in manual mode; click activates** (browser; covered)
   e2e manual: the click test and the arrow test.
3. `ngtab-49` **should rove focus without activating in manual mode** (browser; covered)
   brain: "should follow focus, not the selected tab, in manual activation mode".

### disabled tabs

1. `ngtab-50` **should expose disabled/data-disabled and block click selection** (browser; covered)
   e2e disabled: "should default to disabled with aria tags". The trigger is a disabled button with `aria-disabled`; a disabled button cannot be clicked.
2. `ngtab-51` **should skip disabled tabs during keyboard navigation** (browser; gap)
   As `tab-37`.
3. `ngtab-52` **should default selection to the first non-disabled tab** (browser; missing feature)
   No automatic first tab.

### direction (RTL)

1. `ngtab-53` **should move to the NEXT tab on ArrowLeft in horizontal RTL** (browser; gap)
   The key manager takes the direction when the list starts. Missing test.
2. `ngtab-54` **should move to the PREVIOUS tab on ArrowRight in horizontal RTL** (browser; gap)
   Missing test.
3. `ngtab-55` **should keep Home=first / End=last (not flipped) in RTL** (browser; gap)
   Missing test.

### nested tabsets

1. `ngtab-56` **should keep outer and inner tabset state independent** (browser; gap)
   As `tab-130`.

### roving focus groups inside a tab panel

1. `ngtab-57` **should keep arrow keys within a toggle group in the panel** (browser; gap)
   The list handles only the keys pressed inside it. Missing test with a toggle group in the content.
2. `ngtab-58` **should give the tab list and a toggle group in the panel their own tab stops** (browser; gap)
   Missing test.
3. `ngtab-59` **should keep arrow keys within the tabs when a toggle group is in the panel** (browser; gap)
   Missing test.
4. `ngtab-60` **should keep arrow keys within a radio group in the panel** (browser; gap)
   Missing test with a radio group in the content.
5. `ngtab-61` **should give the tab list and a radio group in the panel their own tab stops** (browser; gap)
   Missing test.
6. `ngtab-63` **should keep arrow keys within a toggle group that appears in the panel later** (browser; gap)
   Missing test.
7. `ngtab-64` **should keep arrow keys within a tabset nested in the panel** (browser; gap)
   As `tab-130`, with the keyboard.

### tab buttons declared in another component

1. `ngtab-65` **should move between a tab button from another template and a regular tab button** (browser; missing feature)
   The list finds its triggers as content children; a trigger from another component's template is not one.

### edge cases

1. `ngtab-66` **should render an empty tab list gracefully** (browser; gap)
   As `tab-53`.
2. `ngtab-67` **should fall back to the first tab for an unknown initial value** (browser; missing feature)
   No fallback for an unknown value.

### directive API

1. `ngtab-68` **should select a tab via the select() method** (browser; gap)
   Our method is `BrnTabs.setActiveTab(key)`. Missing test.

# Angular traces

## Angular

1. `ng-tab-1` **renders lazy content the first time its tab is selected, and keeps it** (browser; covered)
   brain: the seven tests under "BrnTabsContentLazy" and "BrnTabsContentLazy with no default tab".
2. `ng-tab-2` **keeps the registry of triggers and contents right as they come and go** (browser; covered)
   brain: "should register trigger and content on init", "should unregister only the trigger when it is removed", "should unregister only the content when it is removed", "should remove the entire tab entry when both trigger and content are gone", "should preserve active tab when trigger is destroyed" and "should not emit brnTabsChange with undefined when trigger is destroyed".
3. `ng-tab-3` **the keyboard follows triggers added, removed or reordered after start** (browser; covered)
   brain: "should move focus to a trigger added after initialization", "should skip a trigger removed after initialization" and "should follow the DOM order when triggers are reordered after initialization", for the list and the paginated list.
4. `ng-tab-4` **the keyboard continues from a clicked tab** (browser; covered)
   brain: "should continue from a tab clicked after keyboard navigation".
5. `ng-tab-5` **tabActivated emits once per activation, a click on the selected tab included** (browser; covered)
   brain: "should emit tabActivated once per arrow key" (list and paginated list), "should not emit tabActivated when focus lands on the already active tab" and "should still emit tabActivated when the active tab is clicked".
6. `ng-tab-6` **the paginated list selects the first tab, and keeps focus and selection apart in manual mode** (browser; covered)
   brain: "should move the key manager when the first tab is selected after another tab" and "should continue from the focused tab after a programmatic first-tab selection". helm: "should emit selectFocusedIndex when activating the first tab with no selection".
7. `ng-tab-7` **Tab moves from the selected trigger into its content** (browser; covered)
   e2e default, e2e manual, e2e vertical: the arrow test. e2e brain: the arrow test.
8. `ng-tab-8` **a disabled trigger leaves the tab order, and is enabled again at runtime** (browser; covered)
   e2e disabled: "should toggle to active with no disabled attributes or classes".

## Not applicable

1. `tab-1` **describeConformance in TabsIndicator.test.tsx** (react-only: ref type and render prop)
2. `tab-23` **perf: single tab resize does not fan out excessive indicator rerenders** (react-only: TabsIndicator.test.tsx, counts React renders)
3. `tab-32` **describeConformance in TabsList.test.tsx** (react-only: ref type and render prop)
4. `tab-44` **describeConformance in TabsPanel.test.tsx** (react-only: ref type and render prop)
5. `tab-48` **renders a panel that suspends when opened with the boundary outside the root** (react-only: TabsPanel.test.tsx, React Suspense)
6. `tab-51` **describeConformance in TabsRoot.test.tsx** (react-only: ref type and render prop)
7. `tab-52` **should accept a null child** (react-only: TabsRoot.test.tsx, a `null` React child)
8. `tab-58` **syncs aria-controls to the mounted tab panel when keepMounted is false** (TabsRoot.test.tsx: our contents are always in the DOM, so every trigger keeps `aria-controls`)
9. `tab-59` **cleans and replaces panel registrations in Strict Mode** (react-only: TabsRoot.test.tsx, React Strict Mode)
10. `tab-96` **does not add aria-orientation by default** (TabsRoot.test.tsx: we set `aria-orientation` on purpose, `horizontal` included; both are valid ARIA)
11. `tab-136` **describeConformance in TabsTab.test.tsx** (react-only: ref type and render prop)
12. `tab-137` **renders as an anchor and toggles selection when `nativeButton` is false** (TabsTab.test.tsx: our trigger is always a native `button`)
13. `tab-138` **renders a react-router Link** (react-only: TabsTab.test.tsx, react-router)
14. `tab-139` **settles when the rendered component recreates its merged ref** (react-only: TabsTab.test.tsx, React refs)
15. `tab-147` **exposes tab activation direction through the render prop** (react-only: TabsTab.test.tsx, the `render` prop)
16. `tab-148` **labels the panel with the id of the render element** (react-only: TabsTab.test.tsx, the `render` prop)
17. `tab-149` **does not reference a missing id when the render element removes it** (react-only: TabsTab.test.tsx, the `render` prop)
18. `ngtab-8` **should apply manual activation set through the injected state** (tabs-host-directive.test.ts: ng-primitives' writable state API; ours is the `activationMode` input)
19. `ngtab-10` **should move between tabs when another element forwards its keydown to the group state** (tabs-host-directive.test.ts: ng-primitives' writable state API)
20. `ngtab-62` **should share one group between a toolbar in the panel and a toggle group inside it** (tabs-primitive.test.ts: ng-primitives' shared roving focus group between its own toolbar and toggle group)
21. `ngtab-69` **should update orientation via the setOrientation() method** (tabs-primitive.test.ts: ng-primitives' imperative API; our orientation is only an input)

## 1.x

Every 1.x test of the tabs, once, under its spec file, with its title word for word. The tabs is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/tabs/src/lib/brn-tabs.spec.ts

1. `old-tab-1` **should register trigger and content on init** (browser)
2. `old-tab-2` **should unregister only the trigger when it is removed** (browser)
3. `old-tab-3` **should unregister only the content when it is removed** (browser)
4. `old-tab-4` **should remove the entire tab entry when both trigger and content are gone** (browser)
5. `old-tab-5` **should preserve active tab when trigger is destroyed** (browser)
6. `old-tab-6` **should not emit brnTabsChange with undefined when trigger is destroyed** (browser)
7. `old-tab-7` **should have tabindex -1 when it is disabled** (browser)
8. `old-tab-8` **should render lazy content for the initially active tab** (browser)
9. `old-tab-9` **should NOT render lazy content for an inactive tab** (browser)
10. `old-tab-10` **should render lazy content when switching to an inactive tab** (browser)
11. `old-tab-11` **should preserve previously-rendered lazy content when switching away** (browser)
12. `old-tab-12` **should only instantiate lazy content once across multiple tab switches** (browser)
13. `old-tab-13` **should not render any lazy content when no tab is active** (browser)
14. `old-tab-14` **should render lazy content when a tab is activated** (browser)
15. `old-tab-15` **should emit tabActivated once per arrow key** (browser)
    In `BrnTabsList automatic activation`, line 358.
16. `old-tab-16` **should not emit tabActivated when focus lands on the already active tab** (browser)
17. `old-tab-17` **should still emit tabActivated when the active tab is clicked** (browser)
18. `old-tab-18` **should emit tabActivated once per arrow key** (browser)
    In `BrnTabsPaginatedList automatic activation`, line 390.
19. `old-tab-19` **should emit tabActivated once for End and Home** (browser)
20. `old-tab-20` **should move focus to a trigger added after initialization** (browser)
    In `BrnTabsList keyboard navigation with triggers that change at runtime`, line 419.
21. `old-tab-21` **should skip a trigger removed after initialization** (browser)
    In `BrnTabsList keyboard navigation with triggers that change at runtime`, line 432.
22. `old-tab-22` **should follow the DOM order when triggers are reordered after initialization** (browser)
    In `BrnTabsList keyboard navigation with triggers that change at runtime`, line 447.
23. `old-tab-23` **should move focus to a trigger added after initialization** (browser)
    In `BrnTabsPaginatedList keyboard navigation with triggers that change at runtime`, line 463.
24. `old-tab-24` **should skip a trigger removed after initialization** (browser)
    In `BrnTabsPaginatedList keyboard navigation with triggers that change at runtime`, line 477.
25. `old-tab-25` **should follow the DOM order when triggers are reordered after initialization** (browser)
    In `BrnTabsPaginatedList keyboard navigation with triggers that change at runtime`, line 492.
26. `old-tab-26` **should continue from a tab clicked after keyboard navigation** (browser)
27. `old-tab-27` **should continue from the selected tab after a programmatic change** (browser)
28. `old-tab-28` **should follow focus, not the selected tab, in manual activation mode** (browser)
29. `old-tab-29` **should move the key manager when the first tab is selected after another tab** (browser)
30. `old-tab-30` **should continue from the focused tab after a programmatic first-tab selection** (browser)

<!-- prettier-ignore -->
### libs/helm/tabs/src/lib/__tests__/hlm-tabs-paginated-list.spec.ts

1. `old-tab-31` **should activate the focused tab on Enter** (browser)
2. `old-tab-32` **should activate the focused tab on Space** (browser)
3. `old-tab-33` **should emit selectFocusedIndex when activating the first tab with no selection** (browser)

### apps/ui-e2e/src/tabs/tabs--brnonly.spec.ts

1. `old-tab-34` **click interactions should render with first tab selected and change to second tab when second tab is clicked** (browser)
2. `old-tab-35` **tab and arrow interactions should render with first tab selected and change to second tab when second tab is focused with arrow right, return to first tab with arrow left and do nothing on arrow up or down** (browser)

### apps/ui-e2e/src/tabs/tabs--default--manual.spec.ts

1. `old-tab-36` **click interactions should render with first tab selected and change to second tab when second tab is clicked** (browser)
2. `old-tab-37` **tab and arrow interactions should render with first tab selected and change to second tab when second tab is focused and confirmed with enter with arrow right, return to first tab with arrow left and do nothing on arrow up or down** (browser)

### apps/ui-e2e/src/tabs/tabs--default.spec.ts

1. `old-tab-38` **click interactions should render with first tab selected and change to second tab when second tab is clicked** (browser)
2. `old-tab-39` **tab and arrow interactions should render with first tab selected and change to second tab when second tab is focused with arrow right, return to first tab with arrow left and do nothing on arrow up or down** (browser)

### apps/ui-e2e/src/tabs/tabs--disabled.spec.ts

1. `old-tab-40` **click interactions should render with first tab selected and change to second tab when second tab is clicked** (browser)
2. `old-tab-41` **should default to disabled with aria tags** (browser)
3. `old-tab-42` **should toggle to active with no disabled attributes or classes** (browser)

### apps/ui-e2e/src/tabs/tabs--vertical.spec.ts

1. `old-tab-43` **click interactions should render with first tab selected and change to second tab when second tab is clicked** (browser)
2. `old-tab-44` **tab and arrow interactions should render with first tab selected and change to second tab when second tab is focused with arrow right, return to first tab with arrow left and do nothing on arrow up or down** (browser)

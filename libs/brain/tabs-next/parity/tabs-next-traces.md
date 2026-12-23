# Tabs (next) traces

The inventory of `tabs-next`, the rewrite of the tabs on the explicit-state architecture
(`libs/brain/tabs-next`, `libs/helm/tabs-next`). Sources, each test listed once:

- Base UI `packages/react/src/tabs`, commit 37df60d (v1.10.0). Ids `tab-<n>`.
- ng-primitives `packages/ng-primitives/tabs`, commit 9c4c57d. Ids `ngtab-<n>`.
- Our own Angular traces. Ids `ng-tab-<n>`.
- 1.x tests of the tabs, commit 1018df53. Ids `old-tab-<n>`, in the last part.

This file is named `tabs-next-traces.md` because `libs/brain/tabs/parity/tabs-traces.md` holds the inventory
of the 1.x tabs and an inventory is found by its file name.

## The parts

`BrnTabs` (`[brnTabs]`) owns one model (`src/lib/model`): the selected value (controlled by the bound
`value`, or its own with `defaultValue`), the cancellable change, the automatic fallback, the
orientation, the activation mode, the activation direction, the registry of tabs, panels and presences,
the mounted / starting / ending state of every panel, and the measured box of the indicator.
`BrnTabsList` (`[brnTabsList]`) is the `tablist` and composes `BrnCompositeRoot` of composite-next for the
roving focus. `BrnTabsTrigger` (`[brnTabsTrigger]`) composes `BrnCompositeItem`. `BrnTabsPanel`
(`[brnTabsPanel]`) is the panel; `BrnTabsPresence` (`ng-template[brnTabsPresence]`) renders its panel
only while its tab is selected; `BrnTabsPanelLazy` renders once its tab was selected. `BrnTabsIndicator`
(`[brnTabsIndicator]`) carries the `--active-tab-*` variables. `BrnTabsPaginatedList`
(`[brnTabsPaginatedList]`, with its own model for the scroll position) is the 1.x scrolling list.

## Recorded differences from Base UI

Each is deliberate, and named again at the traces it touches.

1. **A bare panel stays in the DOM.** Base UI: `Tabs.Panel` is unmounted while not selected unless
   `keepMounted`. Ours: an Angular directive cannot remove its own host element, so `[brnTabsPanel]`
   written bare is hidden with `hidden` (Base UI's `keepMounted`), as 1.x. The unmounting form is the
   structural `ng-template[brnTabsPresence]` (or `*brnTabsPresence`), with `brnTabsPresenceKeepMounted`.
   Who: users who rely on inactive content not being instantiated use the presence or the lazy template.
2. **The indicator stays in the DOM without a selection.** Base UI renders none; ours is `hidden`, for
   the same reason. Who: CSS or tests that count indicator elements.
3. **Names.** The value is the input `value` (1.x `brnTabs`, helm `tab`), the change output `valueChange` (1.x
   `brnTabsChange`, helm `tabChange`), with `valueChangeDetails` for Base UI's `eventDetails`; `tabActivated` is
   kept from 1.x. Base UI: `value`, `onValueChange`. The 1.x `activationMode` of the root is gone: the list has
   `activateOnFocus`, false by default, as in Base UI. The migration writes it on the list (`activation-mode-default`).
4. **A natively disabled tab** is `[attr.disabled]`, because a static `disabled` attribute is the
   `disabled` input in Angular and is removed from the element.
5. **A trigger stamped from a template declared outside the list** (`ngTemplateOutlet`) needs the list's
   injector (`ngTemplateOutletInjector`): Angular resolves a directive's parents where the template is
   declared. A trigger inside another component that sits in the list works as is (`ngtab-65`).

6. **The implicit first selection is placed at rest.** When uncontrolled tabs have no `defaultValue` and
   their values are not numbers, the first enabled tab is selected with reason `initial` and its panel is
   shown without `data-starting-style`, the same as with an explicit `defaultValue`. Base UI mounts that
   panel through the starting style in the browser (and selects nothing on the server). Ours differs so
   that the server render and the first client render agree and no frame is needed to finish the first
   render. Who: a mount animation keyed on `data-starting-style` does not run for the first panel.
7. **Keys are handled by the tab.** Enter and Space on a tab are observed as keys and the browser's click
   for them is prevented, so a scripted `element.click()` is not taken for a key (migration row
   `keyboard-no-click`). Base UI relies on the native button click.

8. **A bound value counts as a choice.** Tabs that start with a bound value and later become unbound
   announce nothing (or reason `missing` when the value has no tab). In Base UI the first-selection
   notice stays armed while controlled and would fire with reason `initial` at that later moment; React
   warns about such a switch, here it is supported, so the late `initial` would be a surprise.

Where ng-primitives differs from Base UI, Base UI wins; the notes at `ngtab-12`, `ngtab-17`, `ngtab-19`,
`ngtab-22`, `ngtab-30`, `ngtab-37`, `ngtab-47`, `ngtab-50` and `ngtab-67` say how.

Each note holds the layer; every test here is a **browser** test, except the server render of the
pre-hydration script (**server**).

# Base UI tabs tests

## TabsIndicator.test.tsx

1. `tab-2` **exposes null active tab state when the selected value has no matching tab** (browser)
   Recorded difference (indicator element): Base UI renders no indicator while no tab is selected. An Angular directive cannot remove its own host, so ours stays in the DOM with `hidden` and no variables. The test asserts that.

### rendering

1. `tab-3` **should not render when no tab is active** (browser)
   As `tab-2`: the indicator is `hidden`, not absent.
2. `tab-4` **should set CSS variables corresponding to the active tab** (browser)
3. `tab-5` **should update the position and movement variables when the active tab changes** (browser)
4. `tab-6` **should update the position variables when the tab list is resized** (browser)
5. `tab-7` **should account for scroll and border when the tab list is transformed** (browser)
6. `tab-8` **accounts for a scrolled container between the tab list and the active tab** (browser)
7. `tab-9` **overlays the active tab when an ancestor has a 2D rotation** (browser)
8. `tab-10` **overlays the active tab when an ancestor has a size-preserving flip** (browser)
9. `tab-11` **sets transformed offsets relative to the tab list when the list is not the offset parent** (browser)
10. `tab-12` **overlays the active tab when an ancestor uses the rotate longhand** (browser)
11. `tab-13` **overlays the active tab when an ancestor uses a flipping scale longhand** (browser)
12. `tab-14` **overlays the active tab when an ancestor has a 3D rotation (#4837)** (browser)
13. `tab-15` **follows the active tab when it has its own transform translation** (browser)
14. `tab-16` **follows the active tab when it uses the translate longhand** (browser)
15. `tab-17` **follows the active tab when the translate longhand uses percentages** (browser)
16. `tab-18` **updates position when a different tab resizes** (browser)
17. `tab-19` **keeps observing a tab whose rendered element type changes** (browser)
18. `tab-20` **falls back to offset positions when the tab list is scaled to zero** (browser)
19. `tab-21` **updates position when a new tab is inserted and then resized** (browser)
20. `tab-22` **updates all indicators when a different tab resizes** (browser)

### pre-hydration rendering

1. `tab-24` **renders the inline pre-hydration script during server-side rendering** (server)
2. `tab-25` **inlines the script contents during server-side rendering** (server)
3. `tab-26` **applies the CSP nonce to the pre-hydration script** (server)
4. `tab-27` **keeps the script during hydration and removes it afterwards** (browser)
   Recorded difference (removal moment): React keeps the script element through hydration and unmounts it afterwards. Ours is removed when hydration reaches the indicator (its constructor), because Angular's hydration walks `nextSibling` and a script left after the indicator fails the next node with NG0500. The script has run at parse time either way; the client never creates or runs it.

### pre-hydration script execution

1. `tab-28` **positions the indicator once a hidden streamed segment becomes visible** (browser)
2. `tab-29` **does not resurrect the indicator when the captured tab is no longer active** (browser)
3. `tab-30` **stops once hydration has revealed the indicator** (browser)
4. `tab-31` **keeps observing until the active tab is fully measurable** (browser)

## TabsList.test.tsx

### accessibility attributes

1. `tab-33` **sets the aria-selected attribute on the active tab** (browser)

### prop: loopFocus

1. `tab-34` **does not wrap focus past the first tab when `loopFocus` is false** (browser)
2. `tab-35` **does not wrap focus past the last tab when `loopFocus` is false** (browser)

### keyboard navigation

1. `tab-36` **moves focus to a tab disabled with the `disabled` prop** (browser)
2. `tab-37` **skips a natively disabled tab in a single keypress** (browser)
   A static `disabled` attribute is our `disabled` input in Angular, so a natively disabled tab is written `[attr.disabled]="''"`.

### roving focus after tab removal

1. `tab-38` **moves the tab stop off a hidden successor when the highlighted tab is removed** (browser)
2. `tab-39` **can fall back to a tab that is focusable when disabled** (browser)
3. `tab-40` **keeps the tab stop on the selected tab when focus is inside the list** (browser)
4. `tab-41` **keeps tracking a successor through subsequent removals** (browser)

### naming

1. `tab-42` **can be named via `aria-label`** (browser)
2. `tab-43` **can be named via `aria-labelledby`** (browser)

## TabsPanel.test.tsx

1. `tab-45` **throws a descriptive error when rendered outside <Tabs.Root>** (browser)
   Our error is thrown by `brnTabsParent`: "the tabs panel must be placed inside an element with brnTabs".
2. `tab-46` **keeps the surviving registration when a shadowed panel unmounts** (browser)
3. `tab-47` **sets the panel index data attribute** (browser)

### animations

1. `tab-49` **triggers enter animation via data-starting-style when mounting** (browser)
   The unmounting panel is the presence form (`ng-template[brnTabsPresence]`).
2. `tab-50` **applies data-ending-style before unmount** (browser)
   As `tab-49`.

## TabsRoot.test.tsx

### prop: children

1. `tab-53` **should support empty children** (browser)
2. `tab-54` **puts the selected child in tab order** (browser)
3. `tab-55` **sets the aria-labelledby attribute on tab panels to the corresponding tab id** (browser)
4. `tab-56` **sets the aria-controls attribute on tabs to the corresponding tab panel id** (browser)
5. `tab-57` **sets aria-controls on the first tab when no value is provided** (browser)

### prop: value

1. `tab-60` **should pass selected prop to children** (browser)
2. `tab-61` **should support values of different types** (browser)
3. `tab-62` **should support a function as the default value** (browser)

### disabled tabs

1. `tab-63` **should select the second tab when the first one is disabled** (browser)
2. `tab-64` **should select the third tab when first two tabs are disabled** (browser)
3. `tab-65` **should still honor explicit defaultValue even if it points to a disabled tab** (browser)
4. `tab-66` **continues honoring an initially disabled explicit defaultValue after defaultValue changes** (browser)
   Our dev-mode error has its own wording (`BRN_TABS_DEFAULT_VALUE_CHANGED`).
5. `tab-67` **should still honor explicit value prop even if it points to a disabled tab** (browser)
6. `tab-68` **does not set tabIndex=0 on disabled tabs when they are programmatically selected** (browser)
7. `tab-69` **does not select any tab when all tabs are disabled** (browser)

### prop: onValueChange

1. `tab-70` **when `activateOnFocus = true` should call onValueChange on pointerdown** (browser)
   `valueChangeDetails` and `valueChange` stand for `onValueChange`.
2. `tab-71` **should call onValueChange when clicking** (browser)
3. `tab-72` **should not call onValueChange on non-main button clicks** (browser)
4. `tab-73` **should not call onValueChange when already active** (browser)
5. `tab-74` **when `activateOnFocus = true` should call onValueChange if an unactive tab gets focused** (browser)
6. `tab-75` **when `activateOnFocus = false` should not call onValueChange if an unactive tab gets focused** (browser)
7. `tab-76` **calls onValueChange when auto-selecting the first tab on mount** (browser)
8. `tab-77` **calls onValueChange with the selected value when the implicit default matches a later tab** (browser)
9. `tab-78` **calls onValueChange when the implicit first tab is disabled** (browser)
10. `tab-79` **does not cancel automatic value changes** (browser)
    The synthetic event of an automatic change has the type `brn`, as every event the library creates, where Base UI's is `base-ui`.
11. `tab-80` **does not move an uncontrolled selection when a user-initiated change is canceled** (browser)
12. `tab-81` **calls onValueChange with null when all tabs are initially disabled** (browser)
13. `tab-82` **does not emit missing when an enabled tab appears after all tabs were disabled** (browser)
14. `tab-83` **does not call onValueChange on initial render when defaultValue is provided** (browser)
15. `tab-84` **does not call onValueChange on initial render when defaultValue is null** (browser)
16. `tab-85` **treats defaultValue={undefined} as an implicit default when the first tab is disabled** (browser)
17. `tab-86` **calls onValueChange when the selected tab becomes disabled** (browser)
18. `tab-87` **calls onValueChange when an explicit disabled default becomes disabled again** (browser)
19. `tab-88` **calls onValueChange when the selected tab becomes disabled with keepMounted panels** (browser)
20. `tab-89` **calls onValueChange when the selected tab is removed** (browser)
21. `tab-90` **calls onValueChange with null when the selected tab is removed and no tabs remain** (browser)
22. `tab-91` **calls onValueChange with null when a populated tab list is replaced by an empty one** (browser)
23. `tab-92` **calls onValueChange when an explicit defaultValue points at a tab that is never present** (browser)
24. `tab-93` **does not emit a second change when the fallback resolves to the current value** (browser)
25. `tab-94` **does not call onValueChange when a controlled selected tab becomes disabled** (browser)
26. `tab-95` **keeps a roving focus entry point when a controlled selected tab is removed** (browser)

### prop: orientation

1. `tab-97` **adds the proper aria-orientation when vertical** (browser)

### pointer navigation

1. `tab-98` **selects the clicked tab** (browser)
2. `tab-99` **does not select the clicked disabled tab** (browser)

### keyboard navigation when focus is on a tab

Every test here is a family over three tab lists: horizontal left to right, horizontal right to left, and vertical.

1. `tab-100` **previous key, `activateOnFocus = false`: moves focus to the last tab without activating it if focus is on the first tab** (browser)
2. `tab-101` **previous key, `activateOnFocus = false`: moves focus to the previous tab without activating it** (browser)
3. `tab-102` **previous key, `activateOnFocus = false`: moves focus to a disabled tab without activating it** (browser)
4. `tab-103` **previous key, `activateOnFocus = true`: moves focus to the last tab while activating it if focus is on the first tab** (browser)
5. `tab-104` **previous key, `activateOnFocus = true`: moves focus to the previous tab while activating it** (browser)
6. `tab-105` **previous key: moves focus to a disabled tab without activating it** (browser)
7. `tab-106` **next key, `activateOnFocus = false`: moves focus to the first tab without activating it if focus is on the last tab** (browser)
8. `tab-107` **next key, `activateOnFocus = false`: moves focus to the next tab without activating it** (browser)
9. `tab-108` **next key, `activateOnFocus = false`: moves focus to a disabled tab without activating it** (browser)
10. `tab-109` **next key, `activateOnFocus = true`: moves focus to the first tab while activating it if focus is on the last tab** (browser)
11. `tab-110` **next key, `activateOnFocus = true`: moves focus to the next tab while activating it** (browser)
12. `tab-111` **next key: moves focus to a disabled tab without activating it** (browser)
13. `tab-112` **does not move focus when modifier key: $modifierKey is pressed** (browser)

### Home and End

1. `tab-113` **Home, `activateOnFocus = false`: moves focus to the first tab without activating it** (browser)
2. `tab-114` **Home, `activateOnFocus = true`: moves focus to the first tab while activating it** (browser)
3. `tab-115` **Home, `activateOnFocus = $activateOnFocus`: moves focus to a disabled tab without activating it** (browser)
4. `tab-116` **End, `activateOnFocus = false`: moves focus to the last tab without activating it** (browser)
5. `tab-117` **End, `activateOnFocus = true`: moves focus to the last tab while activating it** (browser)
6. `tab-118` **End, `activateOnFocus = $activateOnFocus`: moves focus to a disabled tab without activating it** (browser)
7. `tab-119` **should allow to focus first tab when there are no active tabs** (browser)

### activation direction

1. `tab-120` **should set the `data-activation-direction` attribute on the tabs root with orientation=horizontal** (browser)
2. `tab-121` **should set the `data-activation-direction` attribute on the tabs root with orientation=vertical** (browser)
3. `tab-122` **should update `data-activation-direction` on programmatic value changes with orientation=horizontal** (browser)
4. `tab-123` **should update `data-activation-direction` on programmatic value changes with orientation=vertical** (browser)
5. `tab-124` **keeps activation direction none after automatic disabled fallback** (browser)
6. `tab-125` **resets `data-activation-direction` when the selection is cleared and restored** (browser)
   As `tab-2` for the indicator while the selection is cleared.
7. `tab-126` **should update `data-activation-direction` on programmatic change after a canceled click** (browser)
8. `tab-127` **should update `data-activation-direction` on programmatic change after a controlled parent ignores click** (browser)
9. `tab-128` **should compute correct direction when adding and selecting a new tab in one controlled update** (browser)
10. `tab-129` **should compute correct direction on final render when adding and selecting a new tab in one controlled update with out of order string values** (browser)

### nested tabs

1. `tab-130` **keeps a nested root independent from the one hosting its panel** (browser)

### popups

1. `tab-131` **works inside Popover** (browser)
2. `tab-132` **works inside Dialog** (browser)

### highlight synchronization on external value change relative to focus

1. `tab-133` **keeps controlled async activation and focus aligned with activateOnFocus=%s** (browser)
2. `tab-134` **when focus is outside the tablist, highlight follows the new active tab (tabIndex=0 moves)** (browser)
3. `tab-135` **when focus is inside the tablist, highlight stays put on external change and arrow keys continue from the focused tab** (browser)

## TabsTab.test.tsx

1. `tab-140` **throws a descriptive error when rendered outside <Tabs.List>** (browser)
   Our error is thrown by `brnTabsListParent`: "the tabs trigger must be placed inside an element with brnTabsList". 1.x allowed a trigger outside a list (tabs-1x:trigger-inside-list).

### pointer interaction

1. `tab-141` **does not re-commit the value when the active tab is pressed** (browser)
2. `tab-142` **does not activate a disabled tab that is pressed and focused** (browser)
3. `tab-143` **does not activate a tab focused by a held secondary-button press** (browser)
4. `tab-144` **activates on focus again once a secondary-button press has ended** (browser)
5. `tab-145` **activates on focus again once a secondary-button press is cancelled** (browser)

### keyboard activation

1. `tab-146` **activates the focused tab with %s when `activateOnFocus` is false** (browser)

# ng-primitives tabs tests

## tabs-component.test.ts

1. `ngtab-1` **should render a tab per projected tab and a matching panel** (browser)
2. `ngtab-2` **should select the first tab by default** (browser)
3. `ngtab-3` **should select a tab on click** (browser)
4. `ngtab-4` **should reflect the two-way bound value from the host** (browser)
5. `ngtab-5` **should show only the active panel content** (browser)
6. `ngtab-6` **should navigate tabs with the arrow keys** (browser)
   As `ngtab-37`.
7. `ngtab-7` **should wire aria-controls/aria-labelledby between tab and panel** (browser)

## tabs-host-directive.test.ts

1. `ngtab-9` **should report the focused tab, not the selected one, as the roving tab stop** (browser)
2. `ngtab-11` **should expose data-orientation on the tab list and tab buttons and update it** (browser)
3. `ngtab-12` **should skip a tab disabled at runtime during keyboard navigation** (browser)
   Recorded difference (Base UI wins): ng-primitives skips a tab disabled at runtime; ours stays focusable, the arrow keys land on it and it is not selected.
4. `ngtab-13` **should link a single panel bound to the selected value to the active tab** (browser)

## tabs-primitive.test.ts

### roles & attributes

1. `ngtab-14` **should set role="tablist" on the tab list** (browser)
2. `ngtab-15` **should set role="tab" on each tab button** (browser)
3. `ngtab-16` **should set role="tabpanel" on the active panel** (browser)
4. `ngtab-17` **should apply a generated id by default** (browser)
   Recorded difference (Base UI wins): the root has no generated id; triggers and contents do.
5. `ngtab-18` **should reflect a custom id** (browser)
6. `ngtab-19` **should mirror the tabset orientation onto the tab list via aria-orientation** (browser)
   Recorded difference (Base UI wins): `aria-orientation` only when vertical; ng-primitives always sets it.

### selection

1. `ngtab-20` **should select the first tab by default** (browser)
2. `ngtab-21` **should select the tab named by the value input** (browser)
3. `ngtab-22` **should select a tab when clicked and emit valueChange** (browser)
   Recorded difference (Base UI wins): uncontrolled tabs also emit the automatic first selection (reason `initial`), which ng-primitives does not.
4. `ngtab-23` **should not re-emit when the already-selected tab is clicked** (browser)
5. `ngtab-24` **should reflect a two-way bound value that changes from the host** (browser)
6. `ngtab-25` **should select the tab button even when there are no tab panels** (browser)

### aria-selected & panel wiring

1. `ngtab-26` **should expose aria-selected reflecting the active state** (browser)
2. `ngtab-27` **should update aria-selected & data-active when selection changes** (browser)
3. `ngtab-28` **should point each tab aria-controls at its panel id** (browser)
4. `ngtab-29` **should point each panel aria-labelledby at its tab id** (browser)
5. `ngtab-30` **should only expose the active panel and hide the inactive ones** (browser)
   Recorded difference (Base UI wins): inactive contents have `hidden`, `data-hidden`, `inert` and `tabindex="-1"`, where ng-primitives uses `aria-hidden` and `data-active`.
6. `ngtab-31` **should move tabindex/aria-hidden between panels when switching tabs** (browser)
   As `ngtab-30`.

### roving focus (tabindex)

1. `ngtab-32` **should place tabindex="0" on one tab and "-1" on the others** (browser)
2. `ngtab-33` **should move the tabbable tab as focus roves with the arrow keys** (browser)
3. `ngtab-34` **should make the selected tab the tab stop (ARIA APG)** (browser)
4. `ngtab-35` **should make the first tab the tab stop when none is selected** (browser)
5. `ngtab-36` **should move the tab stop when the selection changes programmatically (focus outside)** (browser)

### keyboard navigation

1. `ngtab-37` **should move focus & activate with ArrowRight/ArrowLeft (horizontal)** (browser)
   Recorded difference (Base UI wins): ng-primitives selects on focus by default; ours only moves focus, as Base UI's `activateOnFocus = false`. The test sets `activateOnFocus`, the mode the upstream test runs in.
2. `ngtab-38` **should move focus & activate with ArrowDown/ArrowUp (vertical)** (browser)
   As `ngtab-37`.
3. `ngtab-39` **should jump to the first and last tabs with Home and End** (browser)
   As `ngtab-37`.
4. `ngtab-40` **should ignore vertical keys in horizontal orientation** (browser)
5. `ngtab-41` **should ignore horizontal keys in vertical orientation** (browser)
6. `ngtab-42` **should wrap arrow navigation around the tab list (config wrap defaults to true)** (browser)
7. `ngtab-43` **should not wrap when ngpTabsetWrap is false** (browser)
   As `ngtab-37`.
   ng-primitives' `ngpTabsetWrap` is `loopFocus` on the list.

### orientation

1. `ngtab-44` **should default to horizontal** (browser)
2. `ngtab-45` **should honour the vertical orientation input** (browser)
3. `ngtab-46` **should update orientation dynamically** (browser)

### activation mode

1. `ngtab-47` **should activate on focus by default (automatic activation)** (browser)
   Recorded difference (Base UI wins): activation on focus is off by default. The test asserts that focus selects nothing by default, and selects with `activateOnFocus`.
2. `ngtab-48` **should not activate on focus in manual mode; click activates** (browser)
3. `ngtab-49` **should rove focus without activating in manual mode** (browser)

### disabled tabs

1. `ngtab-50` **should expose disabled/data-disabled and block click selection** (browser)
   Recorded difference (Base UI wins): ng-primitives sets the native `disabled`; ours sets `aria-disabled="true"` and `data-disabled`.
2. `ngtab-51` **should skip disabled tabs during keyboard navigation** (browser)
   As `ngtab-12`. The arrow key that follows selects the next enabled tab because the test sets `activateOnFocus` (`ngtab-37`).
3. `ngtab-52` **should default selection to the first non-disabled tab** (browser)

### direction (RTL)

1. `ngtab-53` **should move to the NEXT tab on ArrowLeft in horizontal RTL** (browser)
2. `ngtab-54` **should move to the PREVIOUS tab on ArrowRight in horizontal RTL** (browser)
3. `ngtab-55` **should keep Home=first / End=last (not flipped) in RTL** (browser)

### nested tabsets

1. `ngtab-56` **should keep outer and inner tabset state independent** (browser)

### roving focus groups inside a tab panel

1. `ngtab-57` **should keep arrow keys within a toggle group in the panel** (browser)
2. `ngtab-58` **should give the tab list and a toggle group in the panel their own tab stops** (browser)
3. `ngtab-59` **should keep arrow keys within the tabs when a toggle group is in the panel** (browser)
4. `ngtab-60` **should keep arrow keys within a radio group in the panel** (browser)
5. `ngtab-61` **should give the tab list and a radio group in the panel their own tab stops** (browser)
6. `ngtab-63` **should keep arrow keys within a toggle group that appears in the panel later** (browser)
7. `ngtab-64` **should keep arrow keys within a tabset nested in the panel** (browser)

### tab buttons declared in another component

1. `ngtab-65` **should move between a tab button from another template and a regular tab button** (browser)

### edge cases

1. `ngtab-66` **should render an empty tab list gracefully** (browser)
2. `ngtab-67` **should fall back to the first tab for an unknown initial value** (browser)
   Recorded difference (Base UI wins): the fallback for an unknown value happens only when uncontrolled (`defaultValue`); a controlled unknown value selects nothing.

### directive API

1. `ngtab-68` **should select a tab via the select() method** (browser)
   `BrnTabs.select(value)`.

# Angular traces

## Angular

1. `ng-tab-1` **renders lazy content the first time its tab is selected, and keeps it** (browser)
   The tests of `BrnTabsPanelLazy` (old-tab-8 to old-tab-14). Content that throws while it is created is not tried
   again. A presence is tried again on the next selection, but only after it was closed completely, so not one that is
   kept mounted. When a change creates a panel, `valueChange` is emitted before it: in the same call,
   or once the new value comes back when `value` is controlled.
2. `ng-tab-2` **keeps the registry of triggers and contents right as they come and go** (browser)
   The registry is `BrnTabs.machine()` (`tabs`, `panels`), not `$tabs` (tabs-1x:registry-api).
3. `ng-tab-3` **the keyboard follows triggers added, removed or reordered after start** (browser)
4. `ng-tab-4` **the keyboard continues from a clicked tab** (browser)
5. `ng-tab-5` **tabActivated emits once per activation, a click on the selected tab included** (browser)
   A click on the selected tab still emits `tabActivated`; a real click on another tab emits it once (the focus that activates and the click that follows are one activation).
6. `ng-tab-6` **the paginated list selects the first tab, and keeps focus and selection apart in manual mode** (browser)
7. `ng-tab-7` **Tab moves from the selected trigger into its content** (browser)
8. `ng-tab-8` **a disabled trigger is enabled again at runtime** (browser)

## Upstream tests the 1.x inventory left out

These were listed as not applicable to the 1.x tabs. The rewrite has the feature, so they count.

1. `tab-58` **syncs aria-controls to the mounted tab panel when keepMounted is false** (browser)
   The panel that is not kept mounted is the presence form; a bare `brnTabsPanel` is always in the DOM (Base UI `keepMounted`).
2. `tab-96` **does not add aria-orientation by default** (browser)
3. `tab-137` **renders as an anchor and toggles selection when `nativeButton` is false** (browser)
   `[brnTabsTrigger]` goes on any element; Enter and Space activate a non-button.
4. `ngtab-8` **should apply manual activation set through the injected state** (browser)
   ng-primitives sets the activation through its injected state; ours is `[activateOnFocus]="false"` on the list in the composing component's template.
5. `ngtab-10` **should move between tabs when another element forwards its keydown to the group state** (browser)
   The forwarded keydown goes to `BrnCompositeRootRef.relayKeyboardEvent` of the list's composite root.
6. `ngtab-62` **should share one group between a toolbar in the panel and a toggle group inside it** (browser)
   There is no toggle group rewrite yet; the inner group is a plain `role="group"` of `brnToggle` items inside one `brnCompositeRoot` toolbar.
7. `ngtab-69` **should update orientation via the setOrientation() method** (browser)
   ng-primitives' `setOrientation()` is our `orientation` input.

## Not applicable

1. `tab-1` **describeConformance in TabsIndicator.test.tsx** (react-only: ref type and render prop)
2. `tab-23` **perf: single tab resize does not fan out excessive indicator rerenders** (react-only: TabsIndicator.test.tsx, counts React renders)
3. `tab-32` **describeConformance in TabsList.test.tsx** (react-only: ref type and render prop)
4. `tab-44` **describeConformance in TabsPanel.test.tsx** (react-only: ref type and render prop)
5. `tab-48` **renders a panel that suspends when opened with the boundary outside the root** (react-only: TabsPanel.test.tsx, React Suspense)
6. `tab-51` **describeConformance in TabsRoot.test.tsx** (react-only: ref type and render prop)
7. `tab-52` **should accept a null child** (react-only: TabsRoot.test.tsx, a `null` React child)
8. `tab-59` **cleans and replaces panel registrations in Strict Mode** (react-only: TabsRoot.test.tsx, React Strict Mode)
9. `tab-136` **describeConformance in TabsTab.test.tsx** (react-only: ref type and render prop)
10. `tab-138` **renders a react-router Link** (react-only: TabsTab.test.tsx, react-router)
11. `tab-139` **settles when the rendered component recreates its merged ref** (react-only: TabsTab.test.tsx, React refs)
12. `tab-147` **exposes tab activation direction through the render prop** (react-only: TabsTab.test.tsx, the `render` prop)
13. `tab-148` **labels the panel with the id of the render element** (react-only: TabsTab.test.tsx, the `render` prop)
14. `tab-149` **does not reference a missing id when the render element removes it** (react-only: TabsTab.test.tsx, the `render` prop)

## 1.x

Every 1.x test of the tabs, once, under its spec file, with its title word for word. Each is covered by a test of the rewrite that carries its id (`libs/brain/tabs-next/src/lib/brn-tabs-1x.spec.ts`, `libs/helm/tabs-next/src/lib/hlm-tabs.spec.ts`, `apps/ui-e2e/src/tabs-next/tabs-next.spec.ts`), or is an intended change with a row in `libs/cli/src/generators/healthcheck/migrations/tabs-1x.json`.

The 1.x tabs selected on focus by default and the rewrite does not (`activation-mode-default`, which the `migrate-tabs-activation` generator applies). The 1.x fixtures in `brn-tabs.spec.ts` bind `activationMode` themselves, so their ports bind `activateOnFocus` on the list; the stories that said nothing are the two breaking traces below, and `old-tab-39` runs on the story that says `automatic`.

### libs/brain/tabs/src/lib/brn-tabs.spec.ts

1. `old-tab-1` **should register trigger and content on init** (browser)
   Asserted on `BrnTabs.machine()` (tabs-1x:registry-api); the trigger sits in a `brnTabsList` (tabs-1x:trigger-inside-list).
2. `old-tab-2` **should unregister only the trigger when it is removed** (browser)
3. `old-tab-3` **should unregister only the content when it is removed** (browser)
4. `old-tab-4` **should remove the entire tab entry when both trigger and content are gone** (browser)
5. `old-tab-5` **should preserve active tab when trigger is destroyed** (browser)
6. `old-tab-6` **should not emit brnTabsChange with undefined when trigger is destroyed** (browser)
   The 2.x output is `valueChange` (tabs-1x:value-controlled). The test checks that it does not emit when the trigger is destroyed, and that a click does emit it.
7. `old-tab-7` **should have tabindex -1 when it is disabled** (browser; breaking tabs-1x:disabled-tab-focusable)
   A disabled trigger keeps `tabindex="0"` when it is the tab stop, as Base UI. The port asserts that: "keeps a disabled trigger focusable, where 1.x gave it tabindex -1".
8. `old-tab-8` **should render lazy content for the initially active tab** (browser)
   The fixture uses `defaultValue` where 1.x wrote `brnTabs="tab1"` (tabs-1x:value-controlled).
9. `old-tab-9` **should NOT render lazy content for an inactive tab** (browser)
10. `old-tab-10` **should render lazy content when switching to an inactive tab** (browser)
11. `old-tab-11` **should preserve previously-rendered lazy content when switching away** (browser)
12. `old-tab-12` **should only instantiate lazy content once across multiple tab switches** (browser)
13. `old-tab-13` **should not render any lazy content when no tab is active** (browser)
    "No tab is active" is `[defaultValue]="null"`; without a value the first tab is selected now (tabs-1x:automatic-first-tab).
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
   "No selection" is a bound `null` (tabs-1x:automatic-first-tab).

### apps/ui-e2e/src/tabs/tabs--brnonly.spec.ts

1. `old-tab-34` **click interactions should render with first tab selected and change to second tab when second tab is clicked** (browser)
   One spec file, `apps/ui-e2e/src/tabs-next/tabs-next.spec.ts`. Ids are read from the elements (tabs-1x:generated-ids) and `aria-orientation` is absent when horizontal (tabs-1x:aria-orientation-vertical-only).
2. `old-tab-35` **tab and arrow interactions should render with first tab selected and change to second tab when second tab is focused with arrow right, return to first tab with arrow left and do nothing on arrow up or down** (browser; breaking tabs-1x:activation-mode-default)
   The story says nothing about activation, so the arrow keys only move focus now. The port asserts that: "the arrow keys move focus without selecting, Enter and Space select, and Tab moves into the content". The migration writes `activateOnFocus` on the list of such tabs.

### apps/ui-e2e/src/tabs/tabs--default--manual.spec.ts

1. `old-tab-36` **click interactions should render with first tab selected and change to second tab when second tab is clicked** (browser)
   1.x passed `activationMode:manual` to the default story; the default story of the rewrite is manual without it.
2. `old-tab-37` **tab and arrow interactions should render with first tab selected and change to second tab when second tab is focused and confirmed with enter with arrow right, return to first tab with arrow left and do nothing on arrow up or down** (browser)

### apps/ui-e2e/src/tabs/tabs--default.spec.ts

1. `old-tab-38` **click interactions should render with first tab selected and change to second tab when second tab is clicked** (browser)
2. `old-tab-39` **tab and arrow interactions should render with first tab selected and change to second tab when second tab is focused with arrow right, return to first tab with arrow left and do nothing on arrow up or down** (browser)
   Runs on the `Automatic` story, which sets `activateOnFocus` on the list as the migration writes it (tabs-1x:activation-mode-default); the default story no longer selects on focus.

### apps/ui-e2e/src/tabs/tabs--disabled.spec.ts

1. `old-tab-40` **click interactions should render with first tab selected and change to second tab when second tab is clicked** (browser)
2. `old-tab-41` **should default to disabled with aria tags** (browser)
   The triggers are `aria-disabled`, not natively disabled (tabs-1x:disabled-tab-focusable).
3. `old-tab-42` **should toggle to active with no disabled attributes or classes** (browser)
   An enabled trigger has no `aria-disabled` (tabs-1x:aria-disabled-absent).

### apps/ui-e2e/src/tabs/tabs--vertical.spec.ts

1. `old-tab-43` **click interactions should render with first tab selected and change to second tab when second tab is clicked** (browser)
2. `old-tab-44` **tab and arrow interactions should render with first tab selected and change to second tab when second tab is focused with arrow right, return to first tab with arrow left and do nothing on arrow up or down** (browser; breaking tabs-1x:activation-mode-default)
   As `old-tab-35`, vertical. The port asserts: "the arrow keys and End move focus without selecting when vertical, and Enter selects".

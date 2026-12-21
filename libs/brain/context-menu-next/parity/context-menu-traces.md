# Context menu traces

Sources, each test listed once:

- Base UI `packages/react/src/context-menu`, commit 37df60d (v1.10.0). Ids `ctx-<n>`.
- ng-primitives `packages/ng-primitives/context-menu`, commit 9c4c57d. Ids `ngctx-<n>`.
- 1.x tests of the context menu, commit 2e76e127. Ids `old-ctx-<n>`.

The context menu (`libs/brain/context-menu-next`) is the menu of `libs/brain/menu-next` opened from an area at the pointer. Everything inside the menu is listed in `libs/brain/menu-next/parity/menu-traces.md`; a `shared menu-<n>` or `shared ngmenu-<n>` status points there.

Spec files: `brain` is `libs/brain/context-menu-next/src/lib/brn-context-menu.spec.ts`; `release` is `libs/brain/context-menu-next/src/lib/brn-context-menu-release.spec.ts`; `focus` is `libs/brain/context-menu-next/src/lib/brn-context-menu-focus.spec.ts`; `controlled` is `libs/brain/context-menu-next/src/lib/brn-context-menu-focus-controlled.spec.ts`; `helm` is `libs/helm/context-menu-next/src/lib/hlm-context-menu.spec.ts`; `e2e` is `apps/ui-e2e/src/context-menu-next/context-menu-next.spec.ts`.

Each note holds the layer and one status:

- **covered**: a test here proves it. The spec and test title follow; the test carries the id as a tag.
- **shared**: the same engine code runs, and the popover trace named after the word already has a test (`libs/brain/popover-next/parity/popover-traces.md`), or a menu trace when the id starts with `menu-`.
- **gap**: we have the behaviour, or should, and no test proves it.
- **missing feature**: upstream has an API or behaviour we do not have.

Layers: **model** (events into `next()`), **tree** (the overlay tree), **unit** (pure functions), **browser** (real DOM).

A family (`describe.for`, `it.each`) is one line.

# Base UI context menu tests

## ContextMenuRoot.test.tsx

### interactions

1. `ctx-1` **closes nested submenus when releasing the context menu pointer over an item** (browser; covered)
   release: "closes nested submenus when releasing the context menu pointer over an item". An item press sends `item-press` to the root and `parent-item-press` to every open submenu (`BrnMenuState.pressItem`), so both report the `item-press` reason.
2. `ctx-2` **does not activate a submenu trigger when releasing the context menu pointer over it** (browser; covered)
   release: "does not open a submenu trigger it is released over".
3. `ctx-3` **ignores mouseup directly under the cursor when the context menu spawns there** (browser; covered)
   release: "ignores the release at the point it opened at when the menu spawns under the cursor".
4. `ctx-4` **ignores mouseup directly under the cursor when alignOffset is negative** (browser; covered)
   release: "ignores the release at the point it opened at under a negative alignOffset".
5. `ctx-5` **allows mouseup after leaving the initial cursor point** (browser; covered)
   release: "selects the item once the release has left the point it opened at".
6. `ctx-6` **does not open when disabled** (browser; covered)
   brain: "does not open when disabled, and leaves the native menu alone".

7. `ctx-7` **returns focus to the focused surface when closing with Shift+Tab** (browser; covered)
   brain: "closes on %s and returns focus to the area".
8. `ctx-8` **returns focus to the focused surface when closing with Tab** (browser; covered)
   brain: "closes on %s and returns focus to the area".

### horizontal arrow keys ($direction)

9. `ctx-9` **stays open when pressing ${closeKey} on a top-level item** (browser; covered)
   brain: "stays open when pressing ${closeKey} on a top-level item", ltr and rtl.
10. `ctx-10` **closes only the submenu when pressing ${closeKey} inside it** (browser; covered)
    brain: "closes only the submenu when pressing ${closeKey} inside it", ltr and rtl.

### prop: collisionAvoidance

11. `ctx-11` **flips to the opposite side when side: flip is set and there is no space** (browser; covered)
    brain: "flips above the point when there is no space below it" (flip is the default collision side).

## ContextMenuRoot.non-mac.test.tsx

### interactions

1. `ctx-12` **ignores context menu mouseup on non-Mac platforms** (browser; covered)
   release: "ignores the release on platforms other than macOS, where it ends the right click".

## ContextMenuTrigger.test.tsx

1. `ctx-13` **throws when rendered outside ContextMenu.Root** (browser; covered)
   brain: "throws when the area is placed outside a context menu" (Angular DI error naming BrnMenuState).
2. `ctx-14` **should open menu on right click (context menu event)** (browser; covered)
   brain: "opens at the pointer on a right click and blocks the native menu".
3. `ctx-15` **adds open state attributes** (browser; covered)
   brain: "marks the area while the menu is open" (opened with a right click; there is no defaultOpen).
4. `ctx-16` **should call onOpenChange when menu is opened via right click** (browser; covered)
   brain: "closes on Escape and returns focus to the area it was opened from".
5. `ctx-17` **does not cancel opening menu on mouseup after mousedown outside before 500ms** (browser; covered)
   release: "stays open when the right click is released outside before 500ms".
6. `ctx-18` **cancels opening menu on mouseup after mousedown outside after 500ms** (browser; covered)
   release: "closes when the right click is held for 500ms and released outside". The context menu opens its popover with an area press that carries the release delay (BRN_RELEASE_CANCEL_MS, Base UI LONG_PRESS_DELAY) and reports where the right click was released; the popover's area owner closes on a release outside once the delay has passed, with the reason `cancel-open`, as Base UI ContextMenuTrigger.tsx:84-117.
7. `ctx-19` **keeps the menu open when the context-menu gesture ends inside its positioner** (browser; covered)
   release: "stays open when the held right click is released inside the menu".
8. `ctx-20` **keeps the root menu open when the context-menu gesture ends in a portaled submenu** (browser; covered)
   release: "keeps the menu open when the held right click is released in an open submenu".
9. `ctx-21` **aborts the pending document mouseup listener when the trigger unmounts** (browser; covered)
   release: "stops waiting for the release when the area is removed".

### a menu inside it

10. `ctx-36` **opens on ArrowDown on its trigger** (browser; covered)
    brn-context-menu-nested-menu.spec.ts: "opens on ArrowDown on its trigger".
    New upstream in v1.10.0 (ContextMenuTrigger.test.tsx). A dropdown menu trigger placed inside the area opens its own menu on ArrowDown, and the context menu stays closed.

### prop: disabled

11. `ctx-22` **does not open on right-click when disabled** (browser; covered)
    brain: "does not open when disabled, and leaves the native menu alone".
12. `ctx-23` **does not block the native context menu when disabled** (browser; covered)
    brain: "does not open when disabled, and leaves the native menu alone".

13. `ctx-24` **blocks native context menus on both internal and external backdrops** (browser; covered)
    brain: "blocks the native menu on the backdrop outside the area and stays where it is".
14. `ctx-25` **blocks native context menus in a portal mounted inside the trigger DOM subtree** (browser; covered)
    container (`brn-context-menu-container.spec.ts`): "blocks native context menus in a menu mounted inside the area, and leaves the menu where it is". `container` on `*brnMenuPortal` puts the menu inside the area; a right click in the menu is prevented and does not move the menu.
15. `ctx-26` **blocks the native context menu when onContextMenu skips the Base UI handler** (react-only: preventBaseUIHandler skips the library handler from a React prop; an Angular host listener cannot be skipped by the consumer, and the trigger always prevents the native menu)

### long press

16. `ctx-27` **should open menu on long press on touchscreen devices** (browser; covered)
    brain: "opens after a long press on a touch screen".
17. `ctx-28` **should cancel long press when touch moves beyond threshold** (browser; covered)
    brain: "keeps a long press pending through a small move and drops it after a large one".
18. `ctx-29` **keeps a pending long press when touch movement stays within the threshold** (browser; covered)
    brain: "keeps a long press pending through a small move and drops it after a large one".
19. `ctx-30` **cancels a pending long press when the touch ends** (browser; covered)
    brain: "drops a long press when the touch ends or a second finger joins".
20. `ctx-31` **cancels a pending long press when the gesture becomes multi-touch** (browser; covered)
    brain: "drops a long press when the touch ends or a second finger joins".
21. `ctx-32` **delays outside-press dismissal after opening from a long press** (browser; covered)
    brain: "delays outside-press dismissal after opening from a long press"; controlled: "holds back an outside press for 500 ms after the parent opens the menu". The guard is the context menu's own model (`model/brn-context-menu-guard.ts`), as in Base UI's MenuRoot: every open starts the window, a close ends it, and an open from a right-click or the keyboard is not held back; it feeds the popover's `closeOnOutsidePress`.
22. `ctx-33` **does not open on long press when disabled** (browser; covered)
    brain: "does not open on a long press when disabled".

23. `ctx-34` **should handle nested context menus correctly** (browser; covered)
    brain: "opens only the innermost context menu and the outer one on its own area".

# ng-primitives context menu tests

## context-menu-item-standalone.test.ts

1. `ngctx-1` **renders as a menu item, marks disabled items and skips them with arrow keys** (browser; not applicable)
   The person decided on 2026-12-15 that a menu item outside a menu throws, as in Base UI, which wins on behaviour: `packages/react/src/menu/item/MenuItem.test.tsx:24-34` and 2.x trace `menu-397`.
2. `ngctx-2` **runs click handlers without an enclosing menu to close** (browser; not applicable)
   The person decided on 2026-12-15 that a menu item outside a menu throws, as in Base UI, which wins on behaviour: `packages/react/src/menu/item/MenuItem.test.tsx:24-34` and 2.x trace `menu-397`.

## context-menu-accessible-name.test.ts

1. `ngctx-3` **should not be labelled by the area it opens from** (browser; covered)
   brain: "is a menu without a trigger name, focused itself, with nothing highlighted".

## context-menu-component.test.ts

1. `ngctx-4` **opens on right-click with role="menu"** (browser; covered)
   brain: "opens at the pointer on a right click and blocks the native menu".
2. `ngctx-5` **renders items with role="menuitem"** (browser; covered)
   brain: "gives its items the menu roles and states".
3. `ngctx-6` **prevents the native context menu** (browser; covered)
   brain: "opens at the pointer on a right click and blocks the native menu".
4. `ngctx-7` **traps focus in the menu and marks the trigger open** (browser; not applicable)
   The person decided on 2026-12-12 that the menu traps no focus: Tab closes it and moves on, as in Base UI and 1.x.
5. `ngctx-8` **closes when an item is selected** (browser; covered)
   e2e: "an item click and a press outside close the menu".
6. `ngctx-9` **closes on Escape** (browser; covered)
   brain: "closes on Escape and returns focus to the area it was opened from".
7. `ngctx-10` **closes on outside click** (browser; covered)
   brain: "closes on a press outside and on a left click on the area".

## context-menu-focus.test.ts

1. `ngctx-11` **shows the focus ring on the first item when opened with the keyboard** (browser; covered)
   brain: "marks the first item highlighted, the focus ring, when opened with the keyboard" (data-highlighted, as Base UI).
2. `ngctx-12` **shows no focus ring when opened with a right-click** (browser; covered)
   brain: "marks no item highlighted when opened with a right click".
3. `ngctx-13` **returns focus to the area on Escape** (browser; covered)
   brain: "closes on Escape and returns focus to the area it was opened from".
4. `ngctx-14` **returns focus to the area when an item is selected with the keyboard** (browser; covered)
   brain: "activates the highlighted item with Enter, closes and returns focus to the area".
5. `ngctx-15` **returns focus to the focusable area it was right-clicked on** (browser; covered)
   brain: "gives focus back to the focusable area it was right-clicked on".
6. `ngctx-16` **leaves focus on the control an outside click lands on** (browser; covered)
   brain: "leaves focus on the control an outside click lands on" (modal false; a modal menu covers the page).
7. `ngctx-17` **moves no focus after a mouse close when nothing was focused before** (browser; covered)
   brain: "moves no focus after a mouse close when nothing was focused before".
8. `ngctx-18` **returns focus to the area a second right-click opened it from** (browser; covered)
   focus: "returns focus to the area a second right-click opened it from", "returns focus to the area a second real right-click opened it from"; controlled: "returns focus to the area a second real right-click opened it from". Each open sends `anchor-pressed` with the control the press landed on; when the press took focus out of the open menu, the engine puts it back.
9. `ngctx-19` **returns no focus to the first area after a right-click on one that cannot take focus** (browser; covered)
   focus: "returns no focus to the first area after a right-click on one that cannot take focus", "returns no focus to the first area after a real right-click on one that cannot take focus"; controlled: the same real right-click test.
10. `ngctx-20` **returns focus to the control inside the area that was right-clicked** (browser; covered)
    brain: "returns focus to the control inside the area that was focused".
11. `ngctx-21` **returns focus to the area a long press opened it from** (browser; covered)
    focus: "returns focus to the area a long press opened it from"; controlled: "returns focus to the area a long press opened it from". A controlled open keeps the press in the closed state until the parent opens the menu.
12. `ngctx-22` **leaves focus alone when ngpContextMenuFinalFocus is false** (browser; covered)
    brain: "leaves focus alone when finalFocus is false".

## context-menu-primitive.test.ts

### NgpContextMenuTrigger

1. `ngctx-23` **should open a menu on right-click** (browser; covered)
   brain: "opens at the pointer on a right click and blocks the native menu".
2. `ngctx-24` **should prevent native context menu** (browser; covered)
   brain: "opens at the pointer on a right click and blocks the native menu".
3. `ngctx-25` **should close menu on Escape** (browser; covered)
   brain: "closes on Escape and returns focus to the area it was opened from".
4. `ngctx-26` **should close menu on click outside** (browser; covered)
   brain: "closes on a press outside and on a left click on the area".
5. `ngctx-27` **should not close menu on right-click mouseup** (browser; covered)
   brain: "stays open on the mouseup of the right click".
6. `ngctx-28` **should not open when disabled** (browser; covered)
   brain: "does not open when disabled, and leaves the native menu alone".
7. `ngctx-29` **should close menu when a menu item is clicked** (browser; covered)
   e2e: "an item click and a press outside close the menu".
8. `ngctx-30` **should close menu when left-clicking on trigger area** (browser; covered)
   brain: "closes on a press outside and on a left click on the area".
9. `ngctx-31` **should support submenu** (browser; covered)
   brain: "keeps the menu behaviour: arrow keys, checkbox items and submenus".

### NgpContextMenuTrigger › ARIA attributes

10. `ngctx-32` **should render context menu with role="menu"** (browser; covered)
    brain: "is a menu without a trigger name, focused itself, with nothing highlighted".
11. `ngctx-33` **should render menu items with role="menuitem"** (browser; covered)
    brain: "gives its items the menu roles and states".
12. `ngctx-34` **should set role="menuitemcheckbox" and aria-checked on checkbox items** (browser; covered)
    brain: "gives its items the menu roles and states".
13. `ngctx-35` **should set role="menuitemradio" and aria-checked on radio items** (browser; covered)
    brain: "gives radio items their role and checked state inside a group".
14. `ngctx-36` **should render radio group with role="group"** (browser; covered)
    brain: "gives radio items their role and checked state inside a group".
15. `ngctx-37` **should have data-focus-trap on context menu** (browser; not applicable)
    The person decided on 2026-12-12 that the menu traps no focus, so it has no data-focus-trap: Tab closes it, as in Base UI and 1.x.
16. `ngctx-38` **should set data-open on trigger when menu is open** (browser; covered)
    brain: "marks the area while the menu is open". The attribute is data-popup-open, the Base UI name, not ngp data-open.
17. `ngctx-39` **should set aria-haspopup on submenu trigger** (browser; covered)
    brain: "gives its items the menu roles and states".
18. `ngctx-40` **should set aria-expanded on submenu trigger** (browser; covered)
    brain: "gives its items the menu roles and states".

### NgpContextMenuTrigger › Keyboard navigation

19. `ngctx-41` **should focus first menu item when context menu opens** (browser; covered)
    focus: "focuses and highlights the first item on a right click when pointerInitialFocus is first-item". The test sets `pointerInitialFocus="first-item"`, the ng-primitives and 1.x behaviour, by the person's decision of 2026-12-12; the default `menu` keeps Base UI's: the menu takes focus with no item highlighted (ngctx-12).
20. `ngctx-42` **should move focus down with ArrowDown** (browser; covered)
    brain: "moves through the items with the arrow keys, Home and End, and wraps".
21. `ngctx-43` **should move focus up with ArrowUp** (browser; covered)
    brain: "moves through the items with the arrow keys, Home and End, and wraps".
22. `ngctx-44` **should wrap focus at the end** (browser; covered)
    brain: "moves through the items with the arrow keys, Home and End, and wraps".
23. `ngctx-45` **should skip disabled items during keyboard navigation** (browser; covered)
    brn-context-menu-skip-disabled.spec.ts: "should skip disabled items during keyboard navigation". The test sets the `skipDisabled` input; by default disabled items stay focusable in arrow navigation, as Base UI does.
24. `ngctx-46` **should activate item and close menu on Enter key** (browser; covered)
    brain: "activates the highlighted item with Enter, closes and returns focus to the area".
25. `ngctx-47` **should move focus to first item on Home key** (browser; covered)
    brain: "moves through the items with the arrow keys, Home and End, and wraps".
26. `ngctx-48` **should move focus to last item on End key** (browser; covered)
    brain: "moves through the items with the arrow keys, Home and End, and wraps".
27. `ngctx-49` **should open submenu with ArrowRight** (browser; covered)
    brain: "keeps the menu behaviour: arrow keys, checkbox items and submenus".
28. `ngctx-50` **should close submenu with ArrowLeft** (browser; covered)
    brain: "keeps the menu behaviour: arrow keys, checkbox items and submenus".

### NgpContextMenuTrigger › Checkbox items

29. `ngctx-51` **should toggle checkbox item on click** (browser; covered)
    brain: "toggles a checkbox item on a click and stays open".
30. `ngctx-52` **should not close menu when checkbox item is clicked** (browser; covered)
    brain: "toggles a checkbox item on a click and stays open".
31. `ngctx-53` **should show indicator with data-checked when checkbox is checked** (browser; covered)
    brain: "shows the checkbox indicator with data-checked once checked".

### NgpContextMenuTrigger › Radio items

32. `ngctx-54` **should select radio item on click and update group value** (browser; covered)
    brain: "selects a radio item on a click, stays open and moves the indicator".
33. `ngctx-55` **should not close menu when radio item is clicked** (browser; covered)
    brain: "selects a radio item on a click, stays open and moves the indicator".
34. `ngctx-56` **should show indicator with data-checked for selected radio** (browser; covered)
    brain: "selects a radio item on a click, stays open and moves the indicator".

### NgpContextMenuTrigger › Disabled items

35. `ngctx-57` **should have data-disabled on disabled menu item** (browser; covered)
    brain: "marks a disabled item with data-disabled".
36. `ngctx-58` **should not toggle disabled checkbox item** (browser; covered)
    brain: "does not toggle a disabled checkbox item".
37. `ngctx-59` **should not select disabled radio item** (browser; covered)
    brain: "does not select a disabled radio item".

### NgpContextMenuTrigger › Context-menu-specific behavior

38. `ngctx-60` **should reposition menu on second right-click while already open** (browser; covered)
    brain: "moves to the new point on a second right click, on the area or on the backdrop over it".
39. `ngctx-61` **should not restore focus to trigger area on close** (browser; covered)
    brain: "does not give focus to an area that cannot take focus on close".

### NgpContextMenuTrigger › container

40. `ngctx-62` **should expose container on the injected state so it can be set programmatically** (browser; not applicable)
    The person decided on 2026-12-12 that the container is set by the `BRN_POPOVER_CONTAINER` token or the portal's `container` input, not on the injected state.
41. `ngctx-63` **should render context menu into updated container when [ngpContextMenuTriggerContainer] changes between opens** (browser; covered)
    container: "renders the menu into the updated container when the container changes between opens". The container is the `container` of `*brnMenuPortal`.

### NgpContextMenuTrigger dynamic content

42. `ngctx-64` **should swap the open menu when the reference changes** (browser; covered)
    container: "swaps the open menu when its content template changes". The reference is the `*brnMenuPortal` template, swapped with `@if`.

## Not applicable

Base UI, React itself:

1. `ctx-35` **describeConformance in ContextMenuTrigger.test.tsx** (react-only: ContextMenuTrigger.test.tsx, ref type and render prop)

## 1.x

### apps/ui-e2e/src/menu/context-menu.spec.ts

1. `old-ctx-1` **right click on area should open, hover over sub menu should open submenu, and click on open button again should close** (browser; covered)
   e2e: "a submenu opens on hover and an item in it closes the whole menu".

# Menubar traces

Sources, each test listed once:

- Base UI `packages/react/src/menubar`, commit 37df60d (v1.10.0). Ids `mb-<n>`.

ng-primitives (commit 9c4c57d) has no menubar: `packages/ng-primitives` holds a menu, a context menu and a navigation menu, and the only mentions of a menubar are comments in the navigation menu. There is nothing to list for it.

The menubar (`libs/brain/menubar-next`) is a row of menus of `libs/brain/menu-next`, each opened from a trigger in the bar. Everything inside a menu is listed in `libs/brain/menu-next/parity/menu-traces.md`.

Spec files: `brain` is `libs/brain/menubar-next/src/lib/brn-menubar.spec.ts`; `helm` is `libs/helm/menubar-next/src/lib/hlm-menubar.spec.ts`; `e2e` is `apps/ui-e2e/src/menubar-next/menubar-next.spec.ts`.

Each note holds the layer and one status:

- **covered**: a test here proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it.
- **missing feature**: upstream has an API or behaviour we do not have.

Layers: **browser** (real DOM).

A family (`describe.for`, `it.each`) is one line. Base UI runs the block `when using $name` three times: triggers inside their menu, detached triggers, and several triggers for one menu. Only the first form exists here, so a covered line of that block is proven for triggers inside their menu.

Where we differ from Base UI on purpose:

- Base UI opens a menu when its trigger receives focus while another menu is open. Here focus alone opens nothing: the arrow keys and the pointer open the neighbouring menu themselves. After such a move focus sits on the menu with no item highlighted, where Base UI leaves it on the trigger.
- 1.x tests of the menubar, commit 2e76e127. Ids `old-mbar-<n>`.
- `modal` is an input of each menu (`brnMenubarMenu`), not of the bar.

# Base UI menubar tests

## Menubar.test.tsx

1. `mb-1` **throws when the menubar context is missing** (browser; covered)
   brain: "throws when a menu is placed outside a menubar".
   Removed upstream in v1.10.0 by a56f1c5 (#6550), with no successor: `MenubarContext` became an optional provider value and nothing throws for a missing one. Our test still proves our own throw.
2. `mb-2` **ignores a delayed touch click immediately after focus opens another menu** (browser; not applicable)
   The person decided on 2026-12-12 that focus alone opens no menu, so no guard against a late touch click is necessary.
3. `mb-3` **keeps a controlled menu open on a delayed touch click it ignores, until the cooldown ends** (browser; not applicable)
   The person decided on 2026-12-12 that focus alone opens no menu, so no guard against a late touch click is necessary.
4. `mb-4` **closes on a touch item click immediately after focus opens another menu** (browser; not applicable)
   The person decided on 2026-12-12 that focus alone opens no menu, so no guard against a late touch click is necessary.
5. `mb-5` **keeps focus on an outside target when a triggerless menubar menu closes** (browser; covered)
   brn-menubar-touch.spec.ts: "closes on a press outside and leaves focus on what was pressed". The menu is not modal there: Base UI's user-event press reaches the outside button under the backdrop, a real browser press does not. The modal case, where the backdrop takes the press, is not tested.

### when using $name › click interactions

6. `mb-6` **should open the menu after clicking on its trigger and close it when clicking again** (browser; covered)
   brain: "opens on a click, marks the bar, and closes on a second click".

### when using $name › hover behavior

7. `mb-7` **should not open submenus on hover when no submenu is already open** (browser; covered)
   brain: "does not open a menu on hover while no menu is open".
8. `mb-8` **should open submenus on hover when another submenu is already open** (browser; covered)
   brain: "opens the hovered menu and closes the other once one menu is open".
9. `mb-9` **should open nested submenus on hover when parent menu is open** (browser; covered)
   brain: "opens a submenu on hover inside a menu of the bar".
10. `mb-10` **should open another menu on hover when a nested submenu is open** (browser; covered)
    brain: "closes a menu with its open submenu when another trigger is hovered".

### when using $name › focus behavior

11. `mb-11` **focuses a menubar item without immediately opening the menu** (browser; covered)
    brain: "has one tab stop, and Tab focuses the first trigger without opening its menu".

### when using $name › closeOnClick on nested items behavior

12. `mb-12` **should respect closeOnClick on nested items when the menu was opened on click** (browser; covered)
    brain: "keeps a submenu open after a click on an item with closeOnClick off, in a menu opened by %s".
13. `mb-13` **should respect closeOnClick on nested items when the menu was opened on hover** (browser; covered)
    brain: "keeps a submenu open after a click on an item with closeOnClick off, in a menu opened by %s".

### when using $name › keyboard interactions

14. `mb-14` **should navigate between menubar items with arrow keys** (browser; covered)
    brain: "moves focus and the tab stop with ArrowRight and ArrowLeft, and opens nothing".
15. `mb-15` **moves focus to the first and last triggers with Home and End** (browser; covered)
    brain: "jumps to the last trigger with End and to the first with Home".
16. `mb-16` **should open the menu with Space key** (browser; covered)
    brain: "opens with the "%s" key and highlights the first item".
17. `mb-17` **should navigate within the menu using arrow keys** (browser; covered)
    brain: "moves through the items of the open menu with ArrowDown and ArrowUp".
18. `mb-18` **should open the submenu with right arrow key** (browser; covered)
    brain: "opens a submenu with ArrowRight and closes it with ArrowLeft, back on its trigger".
19. `mb-19` **should close the menu with Escape key** (browser; covered)
    brain: "closes on Escape and returns focus to the trigger".
20. `mb-20` **should close submenu with left arrow key and return focus to submenu trigger** (browser; covered)
    brain: "opens a submenu with ArrowRight and closes it with ArrowLeft, back on its trigger".
21. `mb-21` **closes open submenus when navigating to the next menubar item with ArrowRight** (browser; covered)
    brain: "closes the menu and its submenu and opens the next menu on ArrowRight inside the submenu".
22. `mb-22` **should navigate between menus using left/right arrow keys when menus are open** (browser; covered)
    brain: "moves to the neighbouring menu with ArrowRight and ArrowLeft, on the menu with no item highlighted".

### when using $name › mixed mouse and keyboard interactions

23. `mb-23` **should allow keyboard navigation after opening a menu with mouse click** (browser; covered)
    brain: "lets the arrow keys take over after a click opened the menu".
24. `mb-24` **should allow clicking a menu trigger then navigating to another menu with keyboard** (browser; covered)
    brain: "moves to the next menu with ArrowRight after a click opened the first".

### when using $name › touch interactions

25. `mb-25` **closes the entire tree on a single outside press after opening a submenu** (browser; covered)
    brain: "closes the menu and its submenu on one press outside". The test presses with a mouse, not with touch.

### when using $name › scroll locking

26. `mb-26` **applies scroll lock when a touch-opened submenu $name covers the viewport width** (browser; covered)
    brn-menubar-touch.spec.ts: "locks page scroll when a touch-opened menu $name is at most 20px narrower than the viewport". The popover engine uses Base UI's rule (`useAnchoredPopupScrollLock`, c89b313): a touch-opened modal popup locks when it is at most `BRN_COVERING_GUTTER_PX` (20px) narrower than the page. As in Base UI's test, a top-level menu 10px narrower than the page is opened; no submenu is.
27. `mb-27` **does not apply scroll lock when a touch-opened submenu is narrower than the viewport** (browser; covered)
    brn-menubar-touch.spec.ts: "does not lock page scroll when a touch-opened menu is narrower than the viewport". It opens a top-level menu, as Base UI's test does; no submenu is tested.
28. `mb-28` **updates scroll lock when handing off between top-level touch-opened menus** (browser; covered)
    brn-menubar-touch.spec.ts: "updates the scroll lock when a touch hands over from a wide menu to a narrow one". It hands over between top-level menus only.

### when using $name › prop: loopFocus

29. `mb-29` **should loop around to the first item after the last one** (browser; covered)
    brain: "wraps around from the last trigger to the first and back".
30. `mb-30` **should loop around to the last item after the first one** (browser; covered)
    brain: "wraps around from the last trigger to the first and back".
31. `mb-31` **should stay on the last item when navigating beyond it** (browser; covered)
    brain: "stops at both ends when loopFocus is off".
32. `mb-32` **should stay on the first item when navigating before it** (browser; covered)
    brain: "stops at both ends when loopFocus is off".

### when using $name › prop: disabled

33. `mb-33` **disables child menus when menubar is disabled** (browser; covered)
    brain: "disables every trigger of a disabled bar: no tab stop, no opening on click".

### when using $name

34. `mb-34` **correctly opens new menu on hover after clicking on its trigger and entering from hover (#2222)** (browser; covered)
    brain: "closes a menu opened by hover on a click of its trigger, and hover opens again after the next click".

### when using $name › role

35. `mb-35` **sets role="menubar" on the root element** (browser; covered)
    brain: "gives the bar the menubar role and says which way it runs".
36. `mb-36` **sets aria-orientation on the root element** (browser; covered)
    brain: "gives the bar the menubar role and says which way it runs".
37. `mb-37` **moves between triggers with the main-axis arrow keys when vertical** (browser; covered)
    brain: "moves with ArrowDown and ArrowUp in a vertical bar, and opens nothing".
38. `mb-38` **opens a menu of a vertical $direction menubar with $openKey** (browser; covered)
    brain: "opens a menu of a vertical $dir bar with $openKey, beside its trigger, and closes it with the opposite key".
39. `mb-39` **sets role="menuitem" on menu triggers** (browser; covered)
    brain: "makes every trigger a menu item that announces its closed menu".

### portal ownership and instant type

40. `mb-40` **renders contained top-level portal ownership as an allowed menubar child** (browser; covered)
    brn-menubar-portal.spec.ts: "renders contained top-level portal ownership as an allowed menubar child". `brnMenubarMenu` provides `provideBrnPopoverPortalOwner('group')`, so the portal puts a hidden `span role="group"` next to its anchor in the bar, with `aria-owns` set to the id of the positioner, the element the portal appends to the body. Base UI's portal element is a wrapper around its positioner; ours is the positioner itself. The span sits inside the `brnMenubarMenu` element, where the portal anchor is, so it is a direct child of the bar only when that element is; Base UI's `Menu.Root` renders no element, so there it always is.
41. `mb-41` **renders detached top-level portal ownership without an accessibility role** (browser; missing feature)
    No detached triggers, and no `aria-owns` element.
42. `mb-42` **keeps the group instant type when a contained menu is opened with an arrow key** (browser; covered)
    brain: the `menubar-popup` instant rule gives `group` to a press with the `list-navigation` or `switch` action, and to a close by focus-out, trigger focus, trigger hover or a sibling, as Base UI `menu/store/MenuStore.ts:347-358`. The open reason stays `trigger-press`; Base UI reports `list-navigation` (`utils/popups/interactions/useListNavigation.ts:806-812`).

### disabled state

43. `mb-43` **keeps the menubar reachable when the first trigger is disabled** (browser; covered)
    brain: "skips a disabled first trigger and keeps the bar reachable with Tab".
44. `mb-44` **disables menu items while the menubar is disabled** (browser; covered)
    brn-menubar-disabled.spec.ts: "disables the items of a menu held open while the bar is disabled". The menu state gets a `disabled` option; the bar passes its own, and a submenu asks its parent menu.

### filterable menubar menus

45. `mb-45` **preserves %s trigger navigation** (browser; missing feature)
    No filterable menu.

## Not applicable

1. `mb-46` **describeConformance in Menubar.test.tsx** (react-only: Menubar.test.tsx, ref type and render prop)

## 1.x

### apps/ui-e2e/src/menu/menubar.manual.spec.ts

1. `old-mbar-1` **arrowdown on file should open menu and arrow left/right around should open/close appropriate menus** (browser; covered)
   e2e: "is a menubar of menu items with one tab stop, and passes the accessibility check closed and open", "Enter and ArrowDown open on the first item, ArrowUp on the last, and Escape returns focus to the trigger", "ArrowRight and ArrowLeft in an open menu move to the neighbouring menu and wrap", "a submenu opens with ArrowRight and closes with ArrowLeft, and ArrowRight on its item opens the next menu" and "the arrow keys move between the triggers without opening, wrap, and Home and End jump to the ends".

### apps/ui-e2e/src/menu/menubar.spec.ts

1. `old-mbar-2` **click on file should open menu and hovering around should open/close appropriate menus** (browser; covered)
   The click, the hover switches and the submenu on hover are proven by e2e: "once a menu is open, hovering another trigger opens its menu and closes the first" and "a submenu opens on hover, and hovering another trigger closes the menu with its submenu". The last step, e2e: "a click on another trigger while a menu is open closes every menu". Base UI agrees with 1.x: the pointer on the way opens that trigger's menu by hover, and in a menubar a click on the trigger of the open menu toggles it closed (`stickIfOpen` is off in a menubar).

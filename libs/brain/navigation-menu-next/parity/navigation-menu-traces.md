# Navigation menu traces

Sources, each test listed once:

- Base UI `packages/react/src/navigation-menu`, commit 37df60d (v1.10.0). Ids `nav-<n>`.
- Base UI source, commit c89b313: behaviour of `NavigationMenuContent`, `NavigationMenuPositioner` and `useTransitionStatus` that no Base UI test asserts. Ids `navsrc-<n>`, in their own part after the tests.
- ng-primitives `packages/ng-primitives/navigation-menu`, commit 9c4c57d. Ids `ngnav-<n>`.
- 1.x tests of the navigation menu, commit 2e76e127. Ids `old-nav-<n>`.

The navigation menu (`libs/brain/navigation-menu-next`) is one popover of `libs/brain/popover-next` with a trigger per item. The popup is shared: it shows the content of the item whose trigger opened it.

Spec files: `brain` is `libs/brain/navigation-menu-next/src/lib/brn-navigation-menu.spec.ts`; `actions` is `libs/brain/navigation-menu-next/src/lib/brn-navigation-menu-actions.spec.ts`; `parity` is `libs/brain/navigation-menu-next/src/lib/brn-navigation-menu-parity.spec.ts`; `features` is `libs/brain/navigation-menu-next/src/lib/brn-navigation-menu-features.spec.ts`; `nested` is `libs/brain/navigation-menu-next/src/lib/brn-navigation-menu-nested.spec.ts`; `server` is `libs/brain/navigation-menu-next/src/lib/brn-navigation-menu.server.spec.ts`; `size` is `libs/brain/navigation-menu-next/src/lib/brn-navigation-menu-size.spec.ts`; `lock` is `libs/brain/navigation-menu-next/src/lib/brn-navigation-menu-pointer-lock.spec.ts`; `exit` is `libs/brain/navigation-menu-next/src/lib/brn-navigation-menu-exit.spec.ts`; `transitions` is `libs/brain/navigation-menu-next/src/lib/brn-navigation-menu-transitions.spec.ts`; `helm` is `libs/helm/navigation-menu-next/src/lib/hlm-navigation-menu.spec.ts`; `e2e` is `apps/ui-e2e/src/navigation-menu-next/navigation-menu-next.spec.ts`; `switch` is `apps/ui-e2e/src/navigation-menu-next/navigation-menu-next.switch.spec.ts`.

Each note holds the layer and one status:

- **covered**: a test here proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: spartan does not offer the behaviour on purpose; the reason follows. Not in the total.

Layers: **browser** (real DOM), **server** (Angular's server platform in Node).

A family (`describe.for`, `it.each`) is one line.

Where the two libraries differ, and what was chosen:

- Semantics. ng-primitives builds a menu: the list is `role="menubar"`, the trigger has `aria-haspopup="menu"`, the content is `role="menu"` and its items are `role="menuitem"`. Base UI builds a navigation landmark with plain buttons and links and no menu roles. The Base UI model is used: site navigation is not an application menu, and menu roles change how a screen reader reads the links.
- Arrow keys in the list. ng-primitives wraps from the last trigger to the first by default; Base UI does not. Not wrapping is the default here, and `loopFocus` on the list turns it on.
- `data-instant`. ng-primitives sets it when another trigger takes over within its cooldown. Base UI sets it on the positioner only until a 0ms timeout after a positioner mounted open, and while the window resizes (until it has not resized for 100ms), listening for resizes only while open. The Base UI behaviour is the one here, from the menu's own model (an instant state with a 0ms mount timeout and a 100ms resize timeout as commands). Base UI's popup has no `data-instant`; the portal's positioner here carries the content's own instant (the popover's rule), so the menu's attribute stays on the popup. Before, the popup's `data-instant` came from the popover's own instant reasons (a click, a dismissal, focus or a trigger change); the menu no longer reads those. Base UI's comment speaks of a menu that is open initially, but its portal unmounts while closed, so a positioner mounts open, and is instant until the 0ms timeout, on every open unless the portal is kept mounted; that is what is done here.
- Focus on open. Base UI leaves focus on the trigger when the keyboard opens the content. ng-primitives moves focus to the first item. The Base UI behaviour is the one here: a keyboard open keeps focus on the trigger, and ArrowDown or Tab on the open trigger then enters the panel. Opening on hover never moves focus in either library, nor here.
- Focus on close. Base UI's root returns focus to the trigger after a close unless the reason is a hover close, a press outside or focus leaving the menu (`blockedReturnFocusReasons`), and only when focus is on the body or inside the popup. That is the rule here: the menu gives the popover a `finalFocus` of kind `trigger` with the blocked reasons (`blockedBy`) and `when: 'lost'`. One difference: the engine also closes with `trigger-focus` when a hover that focus opened ends; Base UI has no such reason, and it is blocked here with the hover close.
- An inline menu, a viewport without a popup. In Base UI a press on its open trigger, a press elsewhere or in its content, Escape, the pointer leaving it and focus leaving it do not close it: `useDismiss` and `useClick` are off while a value is set and no positioner is registered (`navigation-menu/list/NavigationMenuList.tsx:40,49-51`, `navigation-menu/trigger/NavigationMenuTrigger.tsx:99,205-209`), and the blur handler acts only with a positioner (`navigation-menu/utils/useFocusOutClose.ts:23-31`). The Base UI behaviour is the one here: the menu declares the close reasons it does not take (`model/brn-navigation-menu-refuses-close.ts`) and the engine decides in `brnCloseTaken`. An open inline menu closes through its `value` or a link in it. An app that wants a second press on the trigger to close it sets `value`. Tab goes from the open trigger into the panel, from its end to the element after the trigger, and from the last one past the panel, out of the menu, which stays open; Shift+Tab goes the same way back. The model `model/brn-navigation-menu-inline-tab.ts` holds whether Tab passed the panel. Two differences: Base UI makes the inline viewport inert once the focus left it, for any cause (`navigation-menu/viewport/NavigationMenuViewport.tsx:103-116`), which also takes the pointer from it, and here it is inert only from the Tab that passed it until the focus is back on its trigger or out of the menu, so the pointer can use an open panel and Shift+Tab from an element after the menu enters it; and Base UI's trigger guard closes an outermost inline menu when Tab leaves it for an element outside (`NavigationMenuTrigger.tsx:404-406`), here it stays open. Tests: `brn-navigation-menu-inline-dismiss.spec.ts` and `brn-navigation-menu-inline-interactions.spec.ts`.
- Value. Both libraries let the consumer set the open item. Here `value` and `defaultValue` are inputs of the root and `valueChange` reports the changes the user makes; a change of the `value` input is not reported back. Binding `value`, even to null, makes the root controlled and `defaultValue` is then ignored; user interaction still opens and closes the popup, because the engine's controlled mode is set only by the popover's own `open` input, which the root cannot pass (engine change needed in popover-next). `close()` on the root is the Base UI `actionsRef` close action, and `api.unmount()` its unmount action (nav-60 to nav-67).

Where we differ from both on purpose:

- There is one popup element for the whole menu, inside the positioner the portal creates; the positioner is placed by `left`/`top` (Base UI's adaptive origin), not by a transform. Base UI splits it into positioner, popup and viewport, and ng-primitives renders one content panel per item.

# Base UI navigation menu tests

## NavigationMenuArrow.test.tsx

1. `nav-1` **throws a descriptive error when rendered outside <NavigationMenu.Positioner>** (browser; covered)
   features: "an arrow outside the popup throws an error that names both".

## NavigationMenuContent.test.tsx

### server-side rendering

1. `nav-2` **keeps the content mounted (hidden) in the DOM when keepMounted is true** (server; covered)
   server: "renders content with keepMounted hidden in the closed menu".
2. `nav-3` **does not keep the content mounted in the DOM when keepMounted is false** (server; covered)
   server: "renders no content without keepMounted in the closed menu".

3. `nav-4` **keeps the content mounted (hidden) post-hydration when keepMounted is true** (browser; covered)
   brain: "removes the popup when closed, and keeps it hidden in the DOM with keepMounted".
4. `nav-5` **does not keep the content mounted post-hydration when keepMounted is false** (browser; covered)
   brain: "removes the popup when closed, and keeps it hidden in the DOM with keepMounted".
5. `nav-6` **moves content into the popup and keeps it there when switching triggers** (browser; covered)
   brain: "keeps one popup and renders the content of the open item inside it when the trigger changes".
6. `nav-7` **keeps content mounted inside the popup when closed if the portal is kept mounted** (browser; covered)
   features: "keeps kept content hidden inside the popup after it closes when the popup is kept mounted".
7. `nav-144` **does not move focus to the next trigger with arrow keys pressed inside the content** (browser; covered)
   brn-navigation-menu-content-keys.spec.ts: "does not move focus to the next trigger with arrow keys pressed inside the content".
   New upstream in v1.10.0. With a single link in the content, ArrowRight on that link leaves focus on it and does not reach the list's triggers.

## NavigationMenuIcon.test.tsx

1. `nav-8` **throws a descriptive error when rendered outside <NavigationMenu.Item>** (browser; covered)
   brain: "a part outside the part it needs throws an error that names both".

## NavigationMenuLink.test.tsx

### prop: closeOnClick

1. `nav-9` **closes the menu when clicking a link when true** (browser; covered)
   brain: "a link with closeOnClick closes the menu, another link leaves it open". e2e: "a link with closeOnClick closes the menu, another link keeps it open, and a press outside closes it".
2. `nav-10` **does not close the menu when clicking a link when false** (browser; covered)
   brain: "a link with closeOnClick closes the menu, another link leaves it open". e2e: "a link with closeOnClick closes the menu, another link keeps it open, and a press outside closes it".

### prop: active

3. `nav-11` **when `true`, renders with aria-current="page"** (browser; covered)
   brain: "an active link has aria-current="page" and data-active, another link has neither".
4. `nav-12` **when `false`, does not render with aria-current="page"** (browser; covered)
   brain: "an active link has aria-current="page" and data-active, another link has neither".

5. `nav-13` **keeps the menu open when a link loses focus without a related target** (browser; covered)
   parity: "stays open when a link loses focus without a related target".

## NavigationMenuList.test.tsx

1. `nav-14` **throws a descriptive error when rendered outside <NavigationMenu.Root>** (browser; covered)
   brain: "a part outside the part it needs throws an error that names both".
2. `nav-15` **stops vertical navigation keys from escaping the list** (browser; covered)
   parity: "keeps the arrow keys it handles inside the list, and lets other keys through".

### item removal

3. `nav-16` **navigates from the focused trigger after an earlier item is removed** (browser; covered)
   parity: "moves from the focused trigger after an earlier item is removed".

## NavigationMenuPopup.test.tsx

### size transitions

1. `nav-145` **transitions from the previous panel size when switching items by hover** (browser; covered)
   brn-navigation-menu-size-transitions.spec.ts: "transitions from the previous panel size when switching items by hover". The writes are read with a MutationObserver on the style attribute, so a value set and restored inside one measurement does not count as a write.
   New upstream in v1.10.0. After a hover switch from a wide to a narrow item, the first `--popup-width` written is the wide size, then `auto`. size: "does not apply the size of a previously hovered trigger after a later switch" asserts the new size and the release to `auto`, not that the first write is the previous size.
2. `nav-146` **transitions from the previous panel size when the controlled value switches** (browser; covered)
   brn-navigation-menu-size-transitions.spec.ts: "transitions from the previous panel size when the controlled value switches".
   New upstream in v1.10.0. The same as `nav-145`, with the switch made by the controlled value.
3. `nav-147` **does not start from the closed panel size when reopening a kept-mounted popup** (browser; covered)
   brn-navigation-menu-size-transitions.spec.ts: "does not start from the closed panel size when reopening a kept-mounted popup".
   New upstream in v1.10.0. Closing a kept-mounted popup by value and opening another item by value never writes the size of the item open before the close. size: "keeps the last size of a kept-mounted popup after it closes instead of collapsing to zero" covers the close, not the reopen.

## NavigationMenuPositioner.test.tsx

1. `nav-17` **uses the layout viewport** (browser; covered)
   positioning-inputs: "uses the layout viewport": the menu provides `BRN_POPOVER_ROOT_BOUNDARY` as `'layoutViewport'`, and the engine hands it to the shift middleware as its root boundary (popover-next float: "hands the root boundary it is given to the shift middleware, the visual viewport by default").
2. `nav-18` **throws a descriptive error when rendered outside <NavigationMenu.Portal>** (browser; covered)
   features: "a popup outside the portal throws an error that names both".

## NavigationMenuRoot.test.tsx

1. `nav-19` **does not apply aria-orientation to the top-level list or root element** (browser; covered)
   brain: "is a navigation landmark whose triggers are plain buttons, without menu roles or aria-orientation". e2e: "is a navigation landmark with button triggers and no menu roles, and passes the accessibility check closed and open".
2. `nav-20` **does not apply aria-orientation to nested lists or root elements** (browser; covered)
   nested: "the nested root is no landmark and neither it nor its list carries aria-orientation".
3. `nav-116` **suppresses the positioner transition for the first frame while initially open** (browser; covered)
   transitions: "is set on a popup that mounts open until a 0ms timeout".

### interactions

4. `nav-21` **opens on hover with mouse input** (browser; covered)
   brain: "opens on hover with the mouse after the delay and closes after the pointer leaves". e2e: "opens on hover, switches when another trigger is hovered, stays open over the popup and closes when the pointer leaves".
5. `nav-22` **blocks pointer events on the list while traversing from a top-level trigger to the popup** (browser; covered)
   lock: "blocks pointer events on the list while traversing from a top-level trigger to the popup".
6. `nav-23` **reapplies top-level safePolygon pointer events after returning from the popup and switching triggers** (browser; covered)
   lock: "reapplies top-level safePolygon pointer events after returning from the popup and switching triggers".
7. `nav-24` **keeps top-level safePolygon pointer events active when switching directly to a different trigger** (browser; covered)
   lock: "keeps top-level safePolygon pointer events active when switching directly to a different trigger".
8. `nav-25` **clears top-level safePolygon pointer events on trigger pointerdown** (browser; covered)
   lock: "clears top-level safePolygon pointer events on trigger pointerdown".
9. `nav-26` **scopes safePolygon pointer events to the document for a custom list element** (browser; covered)
   lock: "scopes safePolygon pointer events to the document for a custom list element".
10. `nav-27` **blocks pointer events on sibling top-level triggers when opened through real hover** (browser; covered)
    lock: "blocks pointer events on sibling top-level triggers when opened through real hover".
11. `nav-28` **opens on click with mouse input** (browser; covered)
    brain: "opens on click, shows the content of that item and closes on a second click". e2e: "opens on click below its trigger, switches on a click on another trigger, and closes on a second click".
12. `nav-29` **does not open on hover with touch input** (browser; covered)
    parity: "does not open when a touch pointer enters a trigger".
13. `nav-30` **reports %s activation direction when switching in either direction** (browser; covered)
    brain: "reports the direction of a switch on the popup". transitions: "puts the activation direction on each content, the leaving one too".
14. `nav-31` **opens on click with touch input** (browser; covered)
    parity: "opens on a touch press".
15. `nav-32` **restores hover open after a touch click closes outside** (browser; covered)
    parity: "opens on hover again after a touch press opened it and a press outside closed it".
16. `nav-33` **restores hover open after touching a nested submenu trigger and closing outside** (browser; covered)
    nested: "opens on hover again after a touch press on a nested trigger and a press outside".
17. `nav-34` **restores hover open after a quick click then trigger switch** (browser; covered)
    parity: "opens on hover again after a quick click, a hover switch and a leave".
18. `nav-35` **closes after pointerdown on a link in a hover-open popup when pointer leaves** (browser; covered)
    parity: "closes when the pointer leaves after a press on a link in a hover-opened popup". The root sets the popover behaviour `popupPress: 'keeps-hover'`, so a press inside the popup no longer pins a hover-opened menu, as in Base UI; other popovers still pin.
19. `nav-36` **does not close menu when clicking a different trigger with mouse** (browser; covered)
    brain: "a click on another trigger switches the content without closing". e2e: "opens on click below its trigger, switches on a click on another trigger, and closes on a second click".
20. `nav-37` **does not close menu when clicking a different trigger on touch** (browser; covered)
    parity: "a touch press on another trigger switches the content without closing".
21. `nav-38` **returns focus to trigger when closing menu** (browser; covered)
    brain: "Escape closes it and returns focus to the trigger". e2e: "the arrow keys move along the list without wrapping, Enter opens with focus on the trigger, ArrowDown moves it inside, Escape returns it to the trigger".
22. `nav-39` **respects focus outside when clicking menu** (browser; covered)
    parity: "a press outside on a focusable element closes it and leaves focus there".
23. `nav-40` **does not restore focus to the trigger when closed via hover** (browser; covered)
    brain: "does not move focus when it opens on hover, and does not return focus to the trigger when it closes".
24. `nav-41` **does not restore focus to the trigger when focus moves outside** (browser; covered)
    brain: "closes without returning focus to the trigger when focus moves outside".

### patient click threshold

25. `nav-42` **stays open if hovered then clicked within the patient threshold** (browser; covered)
    brain: "a click right after hover opened it keeps it open, a later click closes it".
26. `nav-43` **closes if hovered then clicked after the patient threshold** (browser; covered)
    brain: "a click right after hover opened it keeps it open, a later click closes it".

### prop: defaultValue

27. `nav-44` **should respect defaultValue** (browser; covered)
    features: "opens the item of defaultValue without moving focus or emitting valueChange".
28. `nav-45` **disables popup and arrow transitions while a kept portal opens** (browser; covered)
    transitions: "turns off the popup and arrow transitions while a kept popup starts to open".

### prop: onValueChange

29. `nav-46` **should call onValueChange when value changes** (browser; covered)
    brain: "emits valueChange with the value of the open item, and null when it closes".
30. `nav-47` **does not open when onValueChange cancels the interaction** (browser; covered)
    parity: "does not open when openChangeDetails cancels the change".
31. `nav-48` **does not emit a duplicate onValueChange when switching items via keyboard** (browser; covered)
    parity: "moving to another trigger with the keyboard does not emit, opening it emits once".
32. `nav-49` **treats a falsy item value (%s) as a valid open value** (browser; covered)
    parity: "treats a falsy item value (%s) as a valid open value".
33. `nav-50` **should be controlled by value prop** (browser; missing feature)
    Engine change. Base UI only calls `onValueChange` when the user presses, hovers or dismisses a controlled root; here those gestures still open and close the popup and then emit `valueChange`. The popover engine takes controlled mode only from its own `open` input, so a root with a `value` input needs the engine to treat it as controlled and to drive opens and trigger switches through that input. The `value` input itself opens and switches the menu (brain: "opens and switches with the value input while the pointer moves between triggers").
34. `nav-51` **preserves popup size when controlled value closes externally** (browser; covered)
    size: "keeps the open size while the value input closes it".
35. `nav-52` **preserves popup size when controlled value closes externally with keepMounted portal** (browser; covered)
    size: "keeps the open size while the value input closes a kept-mounted popup".
36. `nav-53` **clears activation direction when controlled value closes externally after switching triggers** (browser; covered)
    features: "clears the activation direction when the value input closes it after a switch". transitions: "marks the content ending, without an activation direction, when the value input closes it after a switch".

### prop: delay

37. `nav-54` **respects custom delay value** (browser; covered)
    brain: "respects delay and closeDelay".

### prop: closeDelay

38. `nav-55` **respects custom closeDelay value** (browser; covered)
    brain: "respects delay and closeDelay".

### prop: disabled

39. `nav-56` **does not open on hover when the trigger is disabled** (browser; covered)
    brain: "a disabled trigger does not open on click, hover or the keyboard". e2e: "a disabled trigger opens nothing and is skipped by the arrow keys".
40. `nav-57` **does not open on click when the trigger is disabled** (browser; covered)
    brain: "a disabled trigger does not open on click, hover or the keyboard". e2e: "a disabled trigger opens nothing and is skipped by the arrow keys".
41. `nav-58` **does not open on touch when the trigger is disabled** (browser; covered)
    parity: "a disabled trigger does not open on a touch press".
42. `nav-59` **does not open via keyboard when the trigger is disabled** (browser; covered)
    brain: "a disabled trigger does not open on click, hover or the keyboard".

### prop: actionsRef

43. `nav-60` **automatically unmounts with an actions ref and completes closing once** (browser; covered)
    actions: "unmounts by itself on a controlled close and completes the close once, also after unmount()". The root exposes the popover actions as `api` (`api.unmount()`), and `openChangeDetails` offers `preventUnmountOnClose()`.
44. `nav-61` **keeps the popup mounted until the unmount action completes closing** (browser; covered)
    actions: "keeps a held popup mounted after close until unmount() completes the close". The root exposes the popover actions as `api` (`api.unmount()`), and `openChangeDetails` offers `preventUnmountOnClose()`.
45. `nav-62` **closes through the `close` action so `onValueChange` can opt out** (browser; covered)
    features: "close() closes with the reason imperative-action and emits valueChange null", "close() can be cancelled through openChangeDetails, and then emits nothing".
46. `nav-63` **keeps the opt-out when the `close` action is called again while closed** (browser; covered)
    actions: "keeps the hold when close() is called again while closed". The root exposes the popover actions as `api` (`api.unmount()`), and `openChangeDetails` offers `preventUnmountOnClose()`.
47. `nav-64` **keeps the opt-out when focus leaves the trigger during a manual exit** (browser; covered)
    actions: "keeps the hold when focus leaves the trigger after close()". The root exposes the popover actions as `api` (`api.unmount()`), and `openChangeDetails` offers `preventUnmountOnClose()`.
48. `nav-65` **ignores `unmount` while the popup is open** (browser; covered)
    actions: "ignores unmount() while the popup is open". The root exposes the popover actions as `api` (`api.unmount()`), and `openChangeDetails` offers `preventUnmountOnClose()`.
49. `nav-66` **still unmounts on a later close after `unmount` was called while open** (browser; covered)
    actions: "still unmounts on a later close after unmount() was called while open". The root exposes the popover actions as `api` (`api.unmount()`), and `openChangeDetails` offers `preventUnmountOnClose()`.
50. `nav-67` **unmounts immediately when called while the popup is closing** (browser; covered)
    actions: "removes a closing popup at once when unmount() is called during its exit animation". The root exposes the popover actions as `api` (`api.unmount()`), and `openChangeDetails` offers `preventUnmountOnClose()`.

### prop: side

51. `nav-68` **pins the popup to the right edge when side is %s so it grows leftward** (browser; covered)
    size: "pins the popup to its right edge when the side is ... so it grows leftward", for `left`, `inline-start` in ltr and `inline-end` in rtl. The popup's viewport registers with the popover's size model, and the engine anchors a sized popup on the left side with `position: absolute; top: 0; right: 0`. The popup's `data-side` is the side as asked for (`inline-start`, `inline-end`), as Base UI's; the engine anchors by the physical side it resolved (popover `ng-32`).

### tabbing

52. `nav-69` **moves focus through the menu correctly** (browser; covered)
    brain: "Tab from the open trigger goes into the content, past its end moves to the next trigger with the menu open, and closes it once focus leaves the menu". e2e: "Tab goes from the open trigger through the links, past the last one to the next trigger with the menu open, and closes it once focus leaves the menu".
53. `nav-70` **closes the menu when tabbing forward out** (browser; covered)
    brain: "Tab from the open trigger goes into the content, past its end moves to the next trigger with the menu open, and closes it once focus leaves the menu". e2e: "Tab goes from the open trigger through the links, past the last one to the next trigger with the menu open, and closes it once focus leaves the menu".
54. `nav-71` **closes after tabbing out of arbitrary tabbable content** (browser; covered)
    parity: "closes after tabbing out of content that holds other tabbable elements than links".
55. `nav-72` **returns focus to the trigger when no viewport focus guard is rendered** (browser; covered)
    Deliberate difference. Base UI renders no content without a viewport, so its focus guard after the trigger sends focus back to the trigger and the menu stays open. Ours renders the popup through the popover engine, whose initial focus falls back to the popup itself when it holds nothing tabbable, so Tab moves focus there and the next Tab leaves the menu and closes it. Focus never stays caught on the trigger. parity: "moves focus to the popup itself and keeps the menu open when Tab finds nothing to focus in it".
56. `nav-73` **returns to the last submenu item when shift+tabbing after tabbing out of it** (browser; covered)
    brain: "Tab from the open trigger goes into the content, past its end moves to the next trigger with the menu open, and closes it once focus leaves the menu". Tab from the last item of the panel moves to the next top-level trigger and keeps the menu open; Shift+Tab from that trigger returns to the last item. The order comes from the menu's own tab model (`brnNavigationMenuTabTarget`), now used by the root triggers and the portal popup too, not only by inline nested menus.
57. `nav-74` **closes the menu when tabbing back out** (browser; covered)
    brain: "Shift+Tab from the first link returns to the trigger and closes the menu".

### inside another popup

58. `nav-75` **renders a navigation landmark with working links inside $name** (browser; covered)
    parity: "renders a navigation landmark with working links inside a popover".

### nested popups

59. `nav-76` **keeps a hover-open menu open when pointerdown happens on a nested dialog trigger** (browser; covered)
    parity: "stays open when a press on a dialog trigger in a hover-opened popup opens the dialog".
60. `nav-77` **keeps the menu open when interacting with a nested dialog** (browser; covered)
    parity: "stays open while a dialog opened from its content is used".
61. `nav-78` **keeps the menu open when interacting with a nested popover** (browser; covered)
    parity: "stays open while a popover opened from its content is used".

### nested menus

62. `nav-79` **renders a nested menu as a div and keeps it open on hover** (browser; covered)
    nested: "renders the nested root as a div and keeps both open on hover".
63. `nav-80` **handles inline nested menu without positioner/popup correctly** (browser; covered)
    nested: "shows the nested content in the inline viewport without a popup of its own".
64. `nav-81` **keeps parent menu open when hovering inline nested triggers without defaultValue** (browser; covered)
    nested: "keeps the parent open while the nested triggers are hovered without a default value".
65. `nav-82` **closes the parent menu after a nested submenu closes on delayed hover-out** (browser; covered)
    nested: "closes the parent after the nested popup closes when the pointer leaves both".
66. `nav-83` **closes the parent menu when a nested link with closeOnClick is clicked** (browser; covered)
    nested: "closes the parent and reports a null value when a nested link that closes on click is pressed".
67. `nav-84` **calls onValueChange on the parent root when nested closeOnClick link is clicked** (browser; covered)
    nested: "closes the parent and reports a null value when a nested link that closes on click is pressed".
68. `nav-85` **closes all levels when a deeply nested link with closeOnClick is clicked** (browser; covered)
    nested: "closes every level when a link of the deepest level that closes on click is pressed".

### nested menus › inline nested viewport

69. `nav-86` **renders viewport content correctly for inline nested menu** (browser; covered)
    nested: "shows the nested content in the inline viewport without a popup of its own".
70. `nav-87` **switches content in viewport when hovering different nested triggers** (browser; covered)
    nested: "switches the inline viewport content when other nested triggers are hovered".
71. `nav-88` **scopes inline safePolygon pointer events to the submenu list while traversing to the viewport** (browser; covered)
    lock: "scopes inline safePolygon pointer events to the submenu list while traversing to the viewport".
72. `nav-89` **keeps an inline submenu open while traversing toward a viewport on the %s** (browser; covered)
    lock: "keeps an inline submenu open while traversing toward a viewport on the %s". The four sides are laid out with flex-direction row, row-reverse, column and column-reverse instead of mocked rects.
73. `nav-90` **clears inline safePolygon pointer events when the pointer leaves the traversal path** (browser; covered)
    lock: "clears inline safePolygon pointer events when the pointer leaves the traversal path".
74. `nav-91` **keeps inline safePolygon pointer events when returning to the original trigger before traversing again** (browser; covered)
    lock: "keeps inline safePolygon pointer events when returning to the original trigger before traversing again".
75. `nav-92` **closes inline nested viewport when parent menu closes** (browser; covered)
    nested: "removes the inline nested content when the parent closes".
76. `nav-93` **maintains inline viewport state when hovering between triggers and content** (browser; covered)
    nested: "keeps the nested content open while the pointer moves from a nested trigger into it".
77. `nav-94` **handles click interactions on inline nested menu triggers** (browser; covered)
    nested: "a press on a nested trigger opens its content, a second one keeps it, from $start".
78. `nav-95` **adds popup-open data attributes to the active icon** (browser; covered)
    brain: "the popup is a group with data-open, and the icon of the open item carries data-popup-open".
79. `nav-96` **treats a falsy value (%s) as open for inline nested trigger interactions** (browser; covered)
    nested: "treats the falsy value 0, "" or false as open for nested trigger presses".
80. `nav-97` **propagates a nested close with a falsy open value to the parent root** (browser; covered)
    nested: "a nested link that closes on click closes the root while the nested value is falsy".
81. `nav-98` **allows arrow key navigation to submenu triggers** (browser; covered)
    nested: "moves through the links and the nested triggers of the content with the arrow keys".
82. `nav-99` **allows arrow key navigation with 3+ levels of nesting** (browser; covered)
    nested: "moves with the arrow keys within each level of content".
83. `nav-100` **updates popup sizing when inline nested content is inserted while active** (browser; covered)
    size: "follows content inserted while the popup is open". A regression guard: it also held before the size model was added.
84. `nav-101` **does not animate popup sizing when nested default content mounts during opening** (browser; covered)
    size: "takes the size with the nested default content at once, without a smaller step first". A regression guard: it also held before the size model was added.
85. `nav-102` **does not animate popup sizing when kept nested default content first moves into the portal** (browser; covered)
    size: "takes the size with kept nested default content at once, without a smaller step first".
86. `nav-103` **updates popup sizing when switching kept inline nested content** (browser; covered)
    size: "follows a switch between kept nested contents".
87. `nav-104` **updates popup sizing when a kept nested content hidden attribute changes** (browser; covered)
    size: "follows a change of the hidden attribute of kept nested content".
88. `nav-105` **keeps inline mutation resize interruptible when content updates again mid-transition** (browser; covered)
    size: "follows a second content change that comes while the first one still animates". The popup's size is the popover engine's size model now (`model/brn-popover-size.ts`): a content change fixes the popup at the size on screen, gives the positioner the new size at once, moves the popup to it a frame later and releases it to `auto` when its animations end. A change that comes meanwhile starts again from the size on screen.
89. `nav-106` **preserves the current size when an interrupted mutation temporarily measures zero** (browser; covered)
    size: "keeps the current size while a content change measures zero, then takes the new size".
90. `nav-107` **updates popup sizing when the window is resized while the popup is open** (browser; covered)
    transitions: "is set while the window resizes and cleared once it has not resized for a while". The size variables follow a window resize through the viewport's ResizeObserver, as they follow any other size change (size).
91. `nav-108` **updates popup sizing immediately when switching to a keepMounted trigger** (browser; covered)
    size: "takes the size of kept content as soon as its trigger takes over".
92. `nav-109` **ignores the initial open size reset once a trigger switch has started** (browser; covered)
    size: "keeps the size of a switch that starts while the popup still opens, and releases it when both have ended": the popup stays fixed at the new size while the open animation still runs, and goes to `auto` only when no animation is left.
93. `nav-110` **seeds the popup width from the exiting panel when reopening after hovering a top-level link** (browser; covered)
    exit: "seeds the popup width from the exiting panel when reopening after hovering a top-level link". The recorded `--popup-width` values hold the exiting 675px before the reopening 500px, with no `auto` in between.
94. `nav-111` **closes on the short exit path after switching content** (browser; covered)
    exit: "closes on the short exit path after switching content". `openChangeComplete(false)` comes within 325ms of Escape, after the 150ms exit, not the 350ms size transition.
95. `nav-112` **does not collapse auto-sized popup to zero on close if measurement temporarily returns 0** (browser; covered)
    size: "keeps the last size of a kept-mounted popup after it closes instead of collapsing to zero".
96. `nav-113` **tabs from the last link of the last nested panel to the next top-level trigger** (browser; covered)
    nested: "tabs from the last link of the last nested panel to the next top-level trigger".
97. `nav-114` **tabs between nested triggers and links without opening inactive panels** (browser; covered)
    nested: "tabs between nested triggers and links without opening inactive panels".
98. `nav-115` **returns to the last inline submenu item when shift+tabbing after leaving it** (browser; covered)
    nested: "returns to the last link of the open nested panel when shift+tabbing after leaving it".

## NavigationMenuRoot.webkit.test.tsx

1. `nav-117` **blocks top-level pointer events for hover-open menus** (browser; covered)
   lock: "blocks the list for a hover-open menu, with no engine branch for WebKit". The Base UI test mocks a WebKit engine; the lock here has no engine branch, so the same assertions hold in Chromium.
2. `nav-118` **keeps nested safePolygon pointer events scoped on WebKit** (browser; covered)
   lock: "keeps nested safePolygon pointer events scoped, with no engine branch for WebKit". The Base UI test mocks a WebKit engine; the lock here has no engine branch, so the same assertions hold in Chromium.

## NavigationMenuTrigger.test.tsx

1. `nav-121` **applies the data-disabled style hook only when disabled** (browser; covered)
   brain: "a disabled trigger does not open on click, hover or the keyboard".
2. `nav-122` **opens a vertical menu with the mirrored arrow key in RTL mode** (browser; covered)
   brain: "in a vertical right-to-left menu ArrowLeft opens".
3. `nav-123` **keeps focus on the trigger when opened with %s** (browser; covered)
   brain: "Enter, Space and ArrowDown open the content and keep focus on the trigger". As in Base UI, Enter, Space and the open arrow key open the content with focus left on the trigger. ng-primitives moves focus into the content (ngnav-16 to ngnav-19). 1.x did not open on these keys from a closed trigger; its arrow-key entry into an open panel is kept (old-nav-10 to old-nav-13).
4. `nav-124` **handles focus and positioner height** (browser; covered)
   features: "follows the height of the open content and keeps the focus flow between trigger and content".
5. `nav-125` **handles positioner width correctly** (browser; covered)
   features: "takes the width of the content after the pointer passes a trigger without content".
6. `nav-126` **repositions the positioner when switching triggers via hover** (browser; covered)
   features: "moves the popup to the trigger it switches to on hover".
7. `nav-127` **does not let a previously hovered trigger reapply popup sizes after a later switch** (browser; covered)
   size: "does not apply the size of a previously hovered trigger after a later switch". A regression guard: it also held before the size model was added.
8. `nav-128` **does not let interrupted mutation resizing reapply popup sizes after a later switch** (browser; covered)
   size: "does not apply the size of a content change of the previous trigger after a later switch". A regression guard: it also held before the size model was added.
9. `nav-129` **releases the pointer-events lock on the list when the open trigger unmounts** (browser; covered)
   lock: "releases the pointer-events lock on the list when the open trigger unmounts".
10. `nav-130` **releases the pointer-events lock when the pointer sweeps across a trigger without the menu opening** (browser; covered)
    lock: "releases the pointer-events lock when the pointer sweeps across a trigger without the menu opening".

# Base UI navigation menu source

Behaviour of the content and the positioner that Base UI has in its source and no Base UI test asserts. It is what the content switch looks like: the leaving content stays until its transitions end while the entering one starts from `data-starting-style`.

## NavigationMenuContent.tsx

1. `navsrc-1` **keeps the leaving content mounted with data-ending-style until its animations and transitions finish, then unmounts it** (browser; covered)
   transitions: "keeps the previous content mounted and ending until its transition ends, then removes it", "keeps a content switched away from during its enter transition until the shortened reverse ends". switch: "switching triggers keeps the old content while it fades out and fades the new content in".
2. `navsrc-2` **gives the entering content data-starting-style for its first frame** (browser; covered)
   transitions: "gives the new content data-starting-style for its first frame only". switch: "switching triggers keeps the old content while it fades out and fades the new content in".
3. `navsrc-3` **puts the activation direction on every content, the leaving one included** (browser; covered)
   transitions: "puts the activation direction on each content, the leaving one too".
4. `navsrc-4` **takes the leaving content out of the flow (absolute at the top left) and makes it inert unless focus is inside it** (browser; covered)
   transitions: "keeps the previous content mounted and ending until its transition ends, then removes it", "keeps a leaving content focusable while focus is inside it", "makes a leaving content inert again once focus that was inside it went away with the node".
5. `navsrc-5` **lets a content whose exit the popup's unmount cut short enter again with data-starting-style** (browser; covered)
   transitions: "a content whose exit the closing popup cut short enters again with data-starting-style".
6. `navsrc-6` **keeps a content shown again before its exit ends mounted, with data-ending-style for one more frame and no data-starting-style** (browser; covered)
   transitions: "a content shown again before its exit ends stays mounted, ending for one more frame, then shown".
7. `navsrc-7` **marks the content of the open item data-open and every other content data-closed** (browser; covered)
   transitions: "marks the content of the open item data-open and every other content data-closed".
8. `navsrc-10` **mounts a content that is open on the first render without data-starting-style** (browser; covered)
   transitions: "mounts a content that is open on the first render without data-starting-style". `useTransitionStatus` starts with `mounted = open`, so a `defaultValue` content does not fade in on page load.

## NavigationMenuPositioner.tsx

1. `navsrc-8` **sets data-instant only until a 0ms timeout after a positioner mounted open and while the window resizes (listening only while open), never on a trigger switch, press, focus or dismissal** (browser; covered)
   transitions: "is not set by a trigger switch, a click, focus or a dismissal".

## NavigationMenuPopup.tsx

1. `navsrc-9` **turns off every transition of the popup and the arrow while they carry data-starting-style** (browser; covered)
   transitions: "turns off the popup and arrow transitions while a kept popup starts to open". Base UI sets `transition: none` on the popup and the arrow for the starting frame of every open (`getDisabledMountTransitionStyles`); here both read the popover's starting state.

# ng-primitives navigation menu tests

## navigation-menu-primitive.test.ts

### Basic Rendering & ARIA Attributes

1. `ngnav-1` **should render navigation menu with role="navigation"** (browser; covered)
   features: "a root that is not a nav element gets the navigation role".
2. `ngnav-2` **should have data-orientation attribute on root menu** (browser; covered)
   brain: "puts data-orientation on the root and the list and follows the input".
3. `ngnav-3` **should render list with role="menubar" and aria-orientation** (browser; not applicable)
   Spartan does not offer this on purpose: it follows the Base UI model, a navigation landmark with plain buttons and links, because menu roles change how a screen reader reads the links and site navigation is not an application menu. No menu roles exist to test.
4. `ngnav-4` **should update list aria-orientation when menu orientation changes** (browser; not applicable)
   Spartan does not offer this on purpose: it follows the Base UI model, a navigation landmark with plain buttons and links, because menu roles change how a screen reader reads the links and site navigation is not an application menu. No menu roles exist to test.
5. `ngnav-5` **should render trigger with proper ARIA attributes** (browser; covered)
   features: "a button trigger is a closed, non-submitting button with no menu popup role". It checks `aria-expanded="false"` and `type="button"` (a `type` the consumer sets is kept). `aria-haspopup="menu"` is left out on purpose (navigation landmark with plain buttons, as in Base UI), and the test asserts it is absent.
6. `ngnav-6` **should update trigger aria-expanded when open** (browser; covered)
   brain: "the trigger says whether its content is open and names the popup it controls".
7. `ngnav-7` **should render link with aria-current when active** (browser; covered)
   brain: "an active link has aria-current="page" and data-active, another link has neither".
8. `ngnav-8` **should render link with aria-disabled when disabled** (browser; covered)
   features: "is marked disabled and its click is cancelled".

### Trigger Interactions

9. `ngnav-9` **should open content on click** (browser; covered)
   brain: "opens on click, shows the content of that item and closes on a second click".
10. `ngnav-10` **should close content on second click (toggle)** (browser; covered)
    brain: "opens on click, shows the content of that item and closes on a second click".
11. `ngnav-11` **should not open when trigger is disabled** (browser; covered)
    brain: "a disabled trigger does not open on click, hover or the keyboard".
12. `ngnav-12` **should show data-open attribute when content is open** (browser; covered)
    brain: "the trigger says whether its content is open and names the popup it controls".
13. `ngnav-13` **should open on hover after showDelay** (browser; covered)
    brain: "opens on hover with the mouse after the delay and closes after the pointer leaves".
14. `ngnav-14` **should close on pointer leave after hideDelay** (browser; covered)
    brain: "opens on hover with the mouse after the delay and closes after the pointer leaves".
15. `ngnav-15` **should open immediately when showDelay is 0** (browser; covered)
    parity: "opens at once when the delay is 0".

### Keyboard Navigation - Horizontal Menu

16. `ngnav-16` **should open content with ArrowDown and focus first item** (browser; covered)
    brain: "Enter, Space and ArrowDown open the content and keep focus on the trigger". The libraries disagree and Base UI was chosen: the key opens the content and focus stays on the trigger; ArrowDown or Tab on the open trigger then moves to the first link (brain: "ArrowDown or Tab on the open trigger then moves focus to the first link").
17. `ngnav-17` **should move focus into the content when opened with ArrowDown** (browser; covered)
    brain: "Enter, Space and ArrowDown open the content and keep focus on the trigger". The libraries disagree and Base UI was chosen: the key opens the content and focus stays on the trigger; ArrowDown or Tab on the open trigger then moves to the first link (brain: "ArrowDown or Tab on the open trigger then moves focus to the first link").
18. `ngnav-18` **should open content with Enter and focus first item** (browser; covered)
    brain: "Enter, Space and ArrowDown open the content and keep focus on the trigger". The libraries disagree and Base UI was chosen: the key opens the content and focus stays on the trigger; ArrowDown or Tab on the open trigger then moves to the first link (brain: "ArrowDown or Tab on the open trigger then moves focus to the first link").
19. `ngnav-19` **should open content with Space and focus first item** (browser; covered)
    brain: "Enter, Space and ArrowDown open the content and keep focus on the trigger". The libraries disagree and Base UI was chosen: the key opens the content and focus stays on the trigger; ArrowDown or Tab on the open trigger then moves to the first link (brain: "ArrowDown or Tab on the open trigger then moves focus to the first link").
20. `ngnav-20` **should close content with Escape** (browser; covered)
    brain: "Escape closes it and returns focus to the trigger".
21. `ngnav-21` **should not open content with ArrowDown when disabled** (browser; covered)
    brain: "a disabled trigger does not open on click, hover or the keyboard".

### Keyboard Navigation - Vertical Menu

22. `ngnav-22` **should open content with ArrowRight in vertical menu** (browser; covered)
    brain: "in a vertical menu ArrowDown moves and ArrowRight opens".
23. `ngnav-23` **should not open with ArrowDown in vertical menu (ArrowDown navigates)** (browser; covered)
    brain: "in a vertical menu ArrowDown moves and ArrowRight opens".

### Navigation Menu Item State

24. `ngnav-24` **should track active item in parent menu** (browser; covered)
    brain: "emits valueChange with the value of the open item, and null when it closes".
25. `ngnav-25` **should close previous item when opening new item** (browser; covered)
    brain: "a click on another trigger switches the content without closing".
26. `ngnav-26` **should emit valueChange when item changes** (browser; covered)
    brain: "emits valueChange with the value of the open item, and null when it closes".

### Link Behavior

27. `ngnav-27` **should have data-active when active** (browser; covered)
    brain: "an active link has aria-current="page" and data-active, another link has neither".
28. `ngnav-28` **should have data-disabled when disabled** (browser; covered)
    features: "is marked disabled and its click is cancelled".
29. `ngnav-29` **should prevent click when disabled** (browser; covered)
    features: "is marked disabled and its click is cancelled".
30. `ngnav-30` **should not prevent click when enabled** (browser; covered)
    parity: "a click on a link is not cancelled".

### Disabled States

31. `ngnav-31` **should show disabled state on trigger** (browser; covered)
    brain: "a disabled trigger does not open on click, hover or the keyboard".
32. `ngnav-32` **should not respond to hover when disabled** (browser; covered)
    brain: "a disabled trigger does not open on click, hover or the keyboard".
33. `ngnav-33` **should not respond to keyboard when disabled** (browser; covered)
    brain: "a disabled trigger does not open on click, hover or the keyboard".

### Configuration

34. `ngnav-34` **should use default config values** (browser; covered)
    features: "defaults to a horizontal menu with 50ms delays".
35. `ngnav-35` **should allow custom config via provideNavigationMenuConfig** (browser; covered)
    features: "takes its orientation and delays from provideBrnNavigationMenuConfig".

### Content Panel

36. `ngnav-36` **should have role="menu" on content** (browser; not applicable)
    Spartan does not offer this on purpose: it follows the Base UI model, a navigation landmark with plain buttons and links, because menu roles change how a screen reader reads the links and site navigation is not an application menu. No menu roles exist to test.
37. `ngnav-37` **should have aria-labelledby pointing to trigger** (browser; covered)
    features: "is labelled by the trigger of the open item".
38. `ngnav-38` **should update trigger aria-controls with content id** (browser; covered)
    brain: "the trigger says whether its content is open and names the popup it controls".
39. `ngnav-39` **should have data-open attribute on content** (browser; covered)
    brain: "the popup is a group with data-open, and the icon of the open item carries data-popup-open".

### Content Item

40. `ngnav-40` **should have role="menuitem" on content items** (browser; not applicable)
    Spartan does not offer this on purpose: it follows the Base UI model, a navigation landmark with plain buttons and links, because menu roles change how a screen reader reads the links and site navigation is not an application menu. No menu roles exist to test.
41. `ngnav-41` **should have data-disabled when item is disabled** (browser; covered)
    features: "a disabled link in the content is marked, its click is cancelled and the arrow keys skip a disabled link".

### Focus Management

42. `ngnav-42` **should close on Escape from content and restore focus to trigger** (browser; covered)
    brain: "Escape closes it and returns focus to the trigger".

### Content Positioning

43. `ngnav-43` **should have data-overlay attribute on content** (browser; missing feature)
    By design: the popup carries the attributes of the popover engine (data-open, data-side and so on); `data-overlay` would have to be added by the engine for every overlay, so it is an engine change needed in popover-next, not a navigation menu one.

### Hide Timeout Cancellation

44. `ngnav-44` **should cancel hide timeout when pointer enters trigger again** (browser; covered)
    parity: "entering the trigger again while the close delay runs keeps it open".
45. `ngnav-45` **should cancel show timeout on pointer leave** (browser; covered)
    brain: "leaving before the delay ends does not open it".

### Initial Value

46. `ngnav-46` **should respect initial value by setting it programmatically** (browser; covered)
    features: "opens, switches and closes with the value input, without emitting valueChange".

47. `ngnav-47` **should use wrap configuration from list** (browser; covered)
    brain: "wraps when the list has loopFocus".
48. `ngnav-48` **should set content orientation** (browser; covered)
    brain: "the popup is a group with data-open, and the icon of the open item carries data-popup-open".
49. `ngnav-49` **should update content orientation when changed** (browser; covered)
    parity: "follows a change of orientation while open".
50. `ngnav-50` **should set data-instant attribute when switching within cooldown period** (browser; not applicable)
    The two libraries disagree and Base UI was chosen: a trigger switch does not set `data-instant`, so the popup moves and resizes with its transitions (navsrc-8).
51. `ngnav-51` **should expose container on the injected state so it can be set programmatically** (browser; covered)
    The libraries disagree and Base UI was chosen: the container belongs to the portal (Base UI `NavigationMenu.Portal` `container`), not to a trigger. `*brnNavigationMenuPortal="let ctx; container: ..."` passes it to the engine's portal, which reads it each time the popup mounts. container: "renders the content into the container the portal names".
52. `ngnav-52` **should render content into updated container when [ngpNavigationMenuTriggerContainer] changes between opens** (browser; covered)
    The libraries disagree and Base UI was chosen: the container belongs to the portal (Base UI `NavigationMenu.Portal` `container`), not to a trigger. `*brnNavigationMenuPortal="let ctx; container: ..."` passes it to the engine's portal, which reads it each time the popup mounts. container: "renders the content into the updated container when the container changes between opens".
53. `ngnav-53` **should swap the open content when the reference changes** (browser; covered)
    parity: "shows the new content when the content of the open item is replaced".

## navigation-menu-reference-hidden.test.ts

1. `ngnav-54` **flags the content while its trigger is scrolled out of view** (browser; covered)
   parity: "flags the popup while its trigger is scrolled out of view".

## Not applicable

1. `nav-119` **sets a development display name** (react-only: display name of a React context)
2. `nav-120` **omits the display name in production** (react-only: display name of a React context)
3. `nav-131` **describeConformance in NavigationMenuArrow.test.tsx** (react-only: NavigationMenuArrow.test.tsx, ref type and render prop)
4. `nav-132` **describeConformance in NavigationMenuBackdrop.test.tsx** (react-only: NavigationMenuBackdrop.test.tsx, ref type and render prop)
5. `nav-133` **describeConformance in NavigationMenuContent.test.tsx** (react-only: NavigationMenuContent.test.tsx, ref type and render prop)
6. `nav-134` **describeConformance in NavigationMenuIcon.test.tsx** (react-only: NavigationMenuIcon.test.tsx, ref type and render prop)
7. `nav-135` **describeConformance in NavigationMenuItem.test.tsx** (react-only: NavigationMenuItem.test.tsx, ref type and render prop)
8. `nav-136` **describeConformance in NavigationMenuLink.test.tsx** (react-only: NavigationMenuLink.test.tsx, ref type and render prop)
9. `nav-137` **describeConformance in NavigationMenuList.test.tsx** (react-only: NavigationMenuList.test.tsx, ref type and render prop)
10. `nav-138` **describeConformance in NavigationMenuPopup.test.tsx** (react-only: NavigationMenuPopup.test.tsx, ref type and render prop)
11. `nav-139` **describeConformance in NavigationMenuPortal.test.tsx** (react-only: NavigationMenuPortal.test.tsx, ref type and render prop)
12. `nav-140` **describeConformance in NavigationMenuPositioner.test.tsx** (react-only: NavigationMenuPositioner.test.tsx, ref type and render prop)
13. `nav-141` **describeConformance in NavigationMenuRoot.test.tsx** (react-only: NavigationMenuRoot.test.tsx, ref type and render prop)
14. `nav-142` **describeConformance in NavigationMenuTrigger.test.tsx** (react-only: NavigationMenuTrigger.test.tsx, ref type and render prop)
15. `nav-143` **describeConformance in NavigationMenuViewport.test.tsx** (react-only: NavigationMenuViewport.test.tsx, ref type and render prop)

## 1.x

### libs/brain/navigation-menu/src/lib/brn-navigation-menu.spec.ts

1. `old-nav-1` **does not reference a content panel while closed** (browser; covered)
   brain: "the trigger says whether its content is open and names the popup it controls".
2. `old-nav-2` **references the rendered content while open and labels it by the trigger** (browser; covered)
   brain: "the trigger says whether its content is open and names the popup it controls". features: "is labelled by the trigger of the open item". The trigger points at the shared popup, which is labelled by the trigger.
3. `old-nav-3` **exposes orientation and a navigation label on the root** (browser; breaking navigation-menu-1x:root-aria-label)
   Intended change: the root no longer sets `aria-label="Main"`; the consumer names the landmark. The orientation half is proven by brain: "puts data-orientation on the root and the list and follows the input".
4. `old-nav-4` **toggles the panel on trigger click** (browser; covered)
   brain: "opens on click, shows the content of that item and closes on a second click".
5. `old-nav-5` **closes on Escape and returns focus to the trigger** (browser; covered)
   brain: "Escape closes it and returns focus to the trigger".
6. `old-nav-6` **marks Escape as handled when it closes the menu from the trigger** (browser; covered)
   brain: "Escape on the open trigger closes the menu and marks the event handled".
7. `old-nav-7` **closes the open item on Escape from another trigger** (browser; covered)
   brain: "Escape on another trigger closes the open item and marks the event handled".
8. `old-nav-8` **leaves Escape to outer handlers when the menu is closed** (browser; covered)
   brain: "Escape while the menu is closed is left to outer handlers".
9. `old-nav-9` **moves focus into the panel when tabbing from the trigger** (browser; covered)
   brain: "Tab from the open trigger goes into the content, past its end moves to the next trigger with the menu open, and closes it once focus leaves the menu".
10. `old-nav-10` **enters the panel with ArrowDown in a horizontal menu** (browser; covered)
    brain: "ArrowDown or Tab on the open trigger then moves focus to the first link". As in 1.x, the arrow key on the open trigger enters the panel. 1.x had no keyboard open from a closed trigger, so opening with the key and keeping focus on the trigger (nav-123) is not a 1.x change.
11. `old-nav-11` **enters the panel with ArrowRight in a vertical menu** (browser; covered)
    brain: "in a vertical menu ArrowRight on the open trigger moves focus to the first link".
12. `old-nav-12` **does not fall through to the key manager when ArrowDown carries a keyCode** (browser; covered)
    brain: "ArrowDown or Tab on the open trigger then moves focus to the first link". As in 1.x, the arrow key on the open trigger enters the panel. 1.x had no keyboard open from a closed trigger, so opening with the key and keeping focus on the trigger (nav-123) is not a 1.x change.
13. `old-nav-13` **does not fall through to the key manager when ArrowRight carries a keyCode (vertical)** (browser; covered)
    brain: "in a vertical menu ArrowRight on the open trigger moves focus to the first link".
14. `old-nav-14` **walks forward to the next item** (browser; covered)
    brain: "Tab from the open trigger goes into the content, past its end moves to the next trigger with the menu open, and closes it once focus leaves the menu" walks from the first link to the second with Tab, as 1.x did. Only the step past the last item changed (old-nav-17).
15. `old-nav-15` **walks backward to the previous item** (browser; covered)
    nested: "tabs between nested triggers and links without opening inactive panels" moves back with Shift+Tab inside the content.
16. `old-nav-16` **returns focus to the trigger on Shift+Tab from the first item** (browser; covered)
    brain: "Shift+Tab from the first link returns to the trigger and closes the menu".
17. `old-nav-17` **moves focus to the next top-level trigger after the last item** (browser; breaking navigation-menu-1x:tab-out-keeps-open)
    Follows Base UI on purpose: Tab past the last item still lands on the next top-level trigger, but the menu stays open until focus leaves it (nav-73). 1.x closed the panel at once. brain: "Tab from the open trigger goes into the content, past its end moves to the next trigger with the menu open, and closes it once focus leaves the menu". The `tab-out-keeps-open` row in `navigation-menu-1x.json` records the change.
18. `old-nav-18` **skips a disabled sibling when tabbing out** (browser; covered)
    brain: "Tab past the end of the content skips a disabled next trigger".
19. `old-nav-19` **reveals the nested menu when the root panel opens** (browser; covered)
    nested: "shows the nested content in the inline viewport without a popup of its own".
20. `old-nav-20` **opens a nested panel and keeps the root panel open** (browser; covered)
    nested: "a press on a nested trigger opens its content, a second one keeps it, from $start".
21. `old-nav-21` **tabs out of a nested panel to the next nested trigger (issue #1484)** (browser; covered)
    nested: "tabs between nested triggers and links without opening inactive panels".

### apps/ui-e2e/src/navigation-menu/navigation-menu.manual.spec.ts

1. `old-nav-22` **has no a11y violations and wires aria-expanded/controls only while open** (browser; covered)
   e2e: "is a navigation landmark with button triggers and no menu roles, and passes the accessibility check closed and open". brain: "the trigger says whether its content is open and names the popup it controls" checks that `aria-controls` is absent while closed.
2. `old-nav-23` **enters the panel with ArrowDown** (browser; breaking navigation-menu-1x:arrow-down-hover-open)
   Follows Base UI on purpose: ArrowDown on the trigger of a hover-opened menu keeps focus on the trigger. The `arrow-down-hover-open` row in `navigation-menu-1x.json` records the change.
3. `old-nav-24` **enters the panel when tabbing from the trigger** (browser; covered)
   e2e: "Tab goes from the open trigger through the links, past the last one to the next trigger with the menu open, and closes it once focus leaves the menu".
4. `old-nav-25` **walks through the panel items with Tab / Shift+Tab** (browser; covered)
   e2e: "Tab goes from the open trigger through the links, past the last one to the next trigger with the menu open, and closes it once focus leaves the menu" walks forward. nested: "tabs between nested triggers and links without opening inactive panels" walks back.
5. `old-nav-26` **keeps focus in the menu when tabbing past the last item (issue #1484)** (browser; breaking navigation-menu-1x:tab-out-keeps-open)
   Follows Base UI on purpose: Tab past the last item still lands on the next top-level trigger, but the menu stays open until focus leaves it (nav-73). 1.x closed the panel at once. e2e: "Tab goes from the open trigger through the links, past the last one to the next trigger with the menu open, and closes it once focus leaves the menu". The `tab-out-keeps-open` row in `navigation-menu-1x.json` records the change.
6. `old-nav-27` **returns focus to the trigger on Shift+Tab from the first item** (browser; covered)
   brain: "Shift+Tab from the first link returns to the trigger and closes the menu".
7. `old-nav-28` **closes on Escape and restores focus to the trigger** (browser; covered)
   brain: "Escape after a hover open closes it and returns focus from the content to the trigger". Base UI blocks the return of focus only when the close comes from hover, an outside press or focus moving out (`blockedReturnFocusReasons` in `NavigationMenuRoot`), so `nav-40` (closed by hover) does not contradict it.

### apps/ui-e2e/src/navigation-menu/navigation-menu.spec.ts

1. `old-nav-29` **renders a single chevron per trigger** (browser; breaking navigation-menu-1x:trigger-icon)
   Intended change: the trigger no longer renders its own chevron. The consumer places the icon with `hlmNavigationMenuTriggerIcon`, so there is nothing to render twice.
2. `old-nav-30` **opens on click and toggles closed on a second click** (browser; covered)
   e2e: "opens on click below its trigger, switches on a click on another trigger, and closes on a second click".

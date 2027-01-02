# Menu traces

Sources, each test listed once:

- Base UI `packages/react/src/menu`, commit 37df60d (v1.10.0), with the shared suites its tests call (`packages/react/test`). Ids `menu-<n>`.
- ng-primitives `packages/ng-primitives/menu`, commit 9c4c57d. Ids `ngmenu-<n>`.
- 1.x tests of the dropdown menu, commit 2e76e127. Ids `old-menu-<n>`.

The menu (`libs/brain/menu-next`) sits on the popover engine (`libs/brain/popover-next`). The dropdown menu is this menu with a button trigger; the context menu has its own file, `libs/brain/context-menu-next/parity/context-menu-traces.md`.

Spec files: `nav`, `typeahead`, `polygon` are the pure specs in `libs/brain/menu-next/src/lib/model`; `brain` is `libs/brain/menu-next/src/lib/brn-menu.spec.ts`, `submenu` is `brn-submenu.spec.ts` next to it, `list`, `arrow`, `composition`, `errors`, `hover`, `shortcut` and `parts` are `brn-menu-list.spec.ts`, `brn-menu-arrow-open.spec.ts`, `brn-menu-composition.spec.ts`, `brn-menu-errors.spec.ts`, `brn-menu-hover.spec.ts`, `brn-menu-shortcut.spec.ts` and `brn-menu-parts.spec.ts`; `popup`, `popup conformance`, `positioner`, `anchor` and `portal` are `brn-menu-popup.spec.ts`, `brn-menu-popup-conformance.spec.ts`, `brn-menu-positioner-conformance.spec.ts`, `brn-menu-anchor.spec.ts` and `brn-menu-portal-container.spec.ts`; `submenu collision` is `brn-menu-submenu-collision.spec.ts`; `helm` is `libs/helm/dropdown-menu-next/src/lib/hlm-dropdown-menu.spec.ts` and `helm shortcut` is `hlm-dropdown-menu-shortcut.spec.ts` next to it; `e2e` is `apps/ui-e2e/src/dropdown-menu-next/dropdown-menu-next.spec.ts`. A note that starts with a file name (`brn-menu-root-a-focus.spec.ts`) names that spec in `libs/brain/menu-next/src/lib`.

Each note holds the layer and one status:

- **covered**: a test here proves it. The spec and test title follow; the test carries the id as a tag.
- **shared**: the same engine code runs, and the popover trace named after the word already has a test (`libs/brain/popover-next/parity/popover-traces.md`), or a menu trace when the id starts with `menu-`.
- **gap**: we have the behaviour, or should, and no test proves it.
- **missing feature**: upstream has an API or behaviour we do not have.
- **skipped upstream**: Base UI itself never runs the test for this component: a skip that is always true in its own CI, or a shared-suite test it does not register for the component. The note names the file and line of that skip at the pinned commit. Out of the total, and counted in its own column of `PARITY.md` (`tools/parity/README.md`).

Layers: **model** (events into `next()`), **tree** (the overlay tree), **unit** (pure functions), **browser** (real DOM).

A family (`describe.for`, `it.each`) is one line.

# Base UI menu tests

## MenuRoot.test.tsx

1. `menu-1` **returns focus on Escape after a controlled root ignores a Shift+Tab close** (browser; covered)
   brn-menu-root-a-focus.spec.ts: "returns focus on Escape after a controlled root ignores a Shift+Tab close".
2. `menu-2` **keeps focus in the menu when a Shift+Tab close is canceled** (browser; covered)
   brn-menu-root-a-focus.spec.ts: "keeps focus in the menu when a Shift+Tab close is canceled".

### hover opening

3. `menu-3` **stays open while the pointer crosses the gap from the trigger to the popup** (browser; covered)
   brn-menu-trigger-hover.spec.ts: "stays open while the pointer crosses the gap from the trigger to the popup".

### opening

4. `menu-4` **highlights the first item when the items render a microtask after a keyboard opening** (browser; covered)
   brn-menu-root-a-opening.spec.ts: "highlights the first item when the items render a microtask after a keyboard opening".
5. `menu-5` **moves focus to the first item after a screen reader $name** (browser; covered)
   brn-menu-root-a-opening.spec.ts: "moves focus to the first item after a screen reader $name".
6. `menu-6` **returns focus to the trigger from an alert dialog opened by an item after a screen reader press** (browser; covered)
   brn-menu-root-a-dialog.spec.ts: "returns focus to the trigger from an alert dialog opened by an item after a screen reader press".
7. `menu-7` **keeps focus in the popup when a screen reader press moves it to another trigger** (browser; covered)
   brn-menu-root-a-opening.spec.ts: "keeps focus in the popup when a screen reader press moves it to another trigger".

8. `menu-8` **warns that nested menus ignore the modal prop** (browser; gap)
   Missing: `brnSubmenu` has no `modal` input, but a `brnMenu` placed inside another menu's content could warn in dev mode that it is not a submenu; there is no such warning yet.

### contained and detached triggers

9. `menu-9` **sets aria-orientation on a horizontal popup** (browser; covered)
   brain: "sets aria-orientation on a horizontal menu only".
10. `menu-10` **does not render aria-orientation on a vertical popup** (browser; covered)
    brain: "gives the menu its role and the name of its trigger".

### contained and detached triggers › keyboard navigation

11. `menu-11` **changes the highlighted item using the arrow keys** (browser; covered)
    brain: "moves the highlight with the arrow keys, disabled items included".
12. `menu-12` **navigates across grouped items with arrow keys and text** (browser; covered)
    brain: "moves across grouped items with the arrow keys and with typing".
13. `menu-13` **closes with a `detail === 0` click event on keyboard item activation** (browser; covered)
    brn-menu-root-a-opening.spec.ts: "closes with a `detail === 0` click event on keyboard item activation".
14. `menu-14` **changes the highlighted item using the Home and End keys** (browser; covered)
    brain: "jumps with Home and End".
15. `menu-15` **includes disabled items during keyboard navigation** (browser; covered)
    brain: "moves the highlight with the arrow keys, disabled items included".
16. `menu-16` **skips items hidden with CSS during keyboard navigation** (browser; covered)
    brain: "skips items hidden with CSS".

### contained and detached triggers › keyboard navigation › text navigation

17. `menu-17` **changes the highlighted item** (browser; covered)
    brain: "highlights the item that starts with the typed text".
18. `menu-18` **skips items hidden with CSS in text navigation** (browser; covered)
    brain: "does not find an item hidden with CSS by typing, and stays put when nothing matches".
19. `menu-19` **skips natively disabled items in text navigation** (browser; covered)
    list: "skips natively disabled items when typing" (disabled items with `focusableWhenDisabled` off). Gap: a `fieldset[disabled]` ancestor needs a reactive source and is not detected.
20. `menu-20` **changes the highlighted item using text navigation on label prop** (browser; covered)
    brain: "uses the label input instead of the text".
21. `menu-21` **skips the non-stringifiable items** (unit; covered)
    typeahead: "skips items without a label".
22. `menu-22` **navigate to options with diacritic characters** (unit; covered)
    typeahead: "matches letters with diacritics as typed".
23. `menu-23` **navigate to next options that begin with diacritic characters** (browser; covered)
    brn-menu-root-a-typeahead.spec.ts: "navigate to next options that begin with diacritic characters".
24. `menu-24` **does not trigger the onClick event when Space is pressed during text navigation** (browser; covered)
    brain: "takes a space as text while typing, without activating the item".
25. `menu-25` **does not open a submenu when pressing Space during a typeahead session** (browser; covered)
    submenu: "highlights a submenu trigger by its first letter without opening it, and Space while typing does not open it either".
26. `menu-26` **opens a focused submenu trigger with Space when not typing** (browser; covered)
    submenu: "opens with the %s key and highlights the first item".
27. `menu-27` **matches "Item 2" after "Item " currently matches "Item 1"** (unit; covered)
    typeahead: "keeps a space inside the typed text, so "Item 2" is found after "Item " matched "Item 1"".
28. `menu-28` **matches a submenu trigger label after a space + numeric suffix** (browser; covered)
    brn-menu-root-a-typeahead.spec.ts: "matches a submenu trigger label after a space + numeric suffix".

### contained and detached triggers › nested menus

29. `menu-29` **closes only a hover-opened submenu on Escape while focus stays on its trigger** (browser; covered)
    submenu: "closes only a submenu the pointer opened on Escape, focus still on its trigger".
30. `menu-30` **opens a nested menu of a $orientation $direction menu with $openKey key and closes it with $closeKey** (browser; covered)
    submenu: "opens with ArrowRight and highlights the first item, closes with ArrowLeft and returns to the trigger".
31. `menu-31` **opens submenu on click when openOnHover is false** (browser; covered)
    submenu: "opens on a click, and only on a click when openOnHover is off".
32. `menu-32` **renders root menu portal ownership without an accessibility role** (browser; covered)
    brn-menu-root-a-nested.spec.ts: "renders root menu portal ownership without an accessibility role".
33. `menu-33` **renders submenu portal ownership as an allowed menu child** (browser; covered)
    brn-menu-root-a-nested.spec.ts: "renders submenu portal ownership as an allowed menu child".
34. `menu-34` **keeps the root menu open when a submenu opens and the trigger `render` element has a custom id** (browser; covered)
    brn-menu-root-a-nested.spec.ts: "keeps the root menu open when a submenu opens and the trigger `render` element has a custom id".
35. `menu-35` **closes submenus when focus is lost by shift-tabbing from a nested menu** (browser; covered)
    submenu: "closes only the submenu on Shift+Tab from it and focuses the submenu trigger".
36. `menu-36` **closes the entire tree when clicking outside the deepest submenu** (browser; covered)
    submenu: "closes every level on a press outside the deepest submenu".
37. `menu-37` **calls onOpenChange with false exactly once per menu when a submenu item is clicked** (browser; covered)
    submenu: "closes every level once when an item in the deepest submenu is clicked, and focuses the root trigger".
38. `menu-38` **returns focus to submenu triggers when closing nested menus** (browser; covered)
    submenu: "opens with ArrowRight and highlights the first item, closes with ArrowLeft and returns to the trigger".

### contained and detached triggers › nested popups

39. `menu-39` **keeps the menu and dialog open when pressing Shift+Tab inside a nested dialog** (browser; covered)
    brn-menu-root-a-dialog.spec.ts: "keeps the menu and dialog open when pressing Shift+Tab inside a nested dialog".
40. `menu-40` **keeps focus in a nested alert dialog popup when the pointer leaves the triggering menu item** (browser; covered)
    brn-menu-root-a-dialog.spec.ts: "keeps focus in a nested alert dialog popup when the pointer leaves the triggering menu item".
41. `menu-41` **keeps pending focus in a nested dialog when the pointer leaves the triggering menu item** (browser; covered)
    brn-menu-root-a-dialog.spec.ts: "keeps pending focus in a nested dialog when the pointer leaves the triggering menu item".

### contained and detached triggers › focus management

42. `menu-42` **focuses the first item after the menu is opened by keyboard** (browser; covered)
    brain: "opens with the %s key and highlights the first item".
43. `menu-43` **focuses the first item when down arrow key opens the menu** (browser; covered)
    brain: "opens with the %s key and highlights the first item".
44. `menu-44` **focuses the last item when up arrow key opens the menu** (browser; covered)
    brain: "opens with ArrowUp and highlights the last item".
45. `menu-45` **focuses the trigger after the menu is closed** (browser; covered)
    brain: "runs the click handler, closes and returns focus to the trigger on a click".
46. `menu-46` **focuses the trigger after Escape when the closing menu receives mouseleave** (browser; covered)
    brn-menu-root-a-focus.spec.ts: "focuses the trigger after Escape when the closing menu receives mouseleave".
47. `menu-47` **focuses the trigger after the menu is closed but not unmounted** (browser; covered)
    brain: "highlights the first item when a key opens it, on the first and on a later opening".

### contained and detached triggers › focus guards

48. `menu-48` **closes the menu and moves focus to the next element when tabbing forward from the open menu** (browser; covered)
    brain: "closes on Tab and moves focus to the element after the trigger".
49. `menu-49` **closes the menu and moves focus to the trigger when shift-tabbing from the open menu** (browser; covered)
    brain: "closes on Shift+Tab and moves focus to the trigger".

### contained and detached triggers › prop: closeParentOnEsc

50. `menu-50` **does not close the parent menu when the Escape key is pressed by default** (browser; covered)
    submenu: "closes only the submenu on Escape and returns focus to its trigger".
51. `menu-51` **does not close the parent menu when the Escape key is pressed while focus is outside the menus** (browser; covered)
    brn-menu-root-a-focus.spec.ts: "does not close the parent menu when the Escape key is pressed while focus is outside the menus".
52. `menu-52` **closes the parent menu when the Escape key is pressed if `closeParentOnEsc=true`** (browser; covered)
    submenu: "closes the parent too on Escape with closeParentOnEsc".

### contained and detached triggers › prop: modal

53. `menu-53` **should render an internal backdrop when `true`** (browser; covered)
    brain: "covers the page with a backdrop and locks scrolling by default".
54. `menu-54` **should not render an internal backdrop when `false`** (browser; covered)
    brain: "has no backdrop and no scroll lock when modal is off".

### contained and detached triggers › hover close

55. `menu-55` **does not close after hovering out of a popup opened without trigger hover** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "does not close after hovering out of a popup opened without trigger hover".

### contained and detached triggers › controlled open interactions

56. `menu-56` **returns focus to the opener when a menu is opened programmatically** (browser; covered)
    brn-menu-root-a-programmatic.spec.ts: "returns focus to the opener when a menu is opened programmatically".
57. `menu-57` **does not close after hovering out of a popup opened externally** (browser; covered)
    brn-menu-root-a-controlled.spec.ts: "does not close after hovering out of a popup opened externally".
58. `menu-58` **closes after hovering out of a popup opened by its trigger** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "closes after hovering out of a popup opened by its trigger".
59. `menu-59` **keeps the trigger that reopens the menu before its exit animation completes** (browser; covered)
    brn-menu-root-a-controlled.spec.ts: "keeps the trigger that reopens the menu before its exit animation completes".
60. `menu-60` **clears the active trigger when a controlled close completes without a reopen** (browser; covered)
    brn-menu-root-a-controlled.spec.ts: "clears the active trigger when a controlled close completes without a reopen".

### contained and detached triggers › scroll locking › interaction type tracking (openMethod)

61. `menu-61` **should not apply scroll lock when opened via touch** (browser; covered)
    brn-menu-root-a-scroll.spec.ts: "should not apply scroll lock when opened via touch".
62. `menu-62` **should apply scroll lock when opened via mouse** (browser; covered)
    brn-menu-root-a-scroll.spec.ts: "should apply scroll lock when opened via mouse".

### contained and detached triggers › scroll locking › touch scroll lock

63. `menu-63` **should apply scroll lock when a touch-opened popup $name covers the viewport width** (browser; shared popover:root-65-66)
    The menu is a modal popover; the trigger passes the touch input and the engine's page block decides the scroll lock.
64. `menu-64` **should not apply scroll lock when a touch-opened popup $name is narrower than the viewport** (browser; shared popover:root-67-68)
    The menu is a modal popover; the trigger passes the touch input and the engine's page block decides the scroll lock.

### contained and detached triggers › prop: actionsRef

65. `menu-65` **unmounts the menu when the `unmount` method is called** (browser; missing feature)
    Needs `preventUnmountOnClose()` / `actionsRef`.

### contained and detached triggers › prop: openOnHover

66. `menu-66` **keeps a hover-opened menu open while the pointer moves into its open submenu** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "keeps a hover-opened menu open while the pointer moves into its open submenu".
67. `menu-67` **opens when the trigger is hovered and closes when it is no longer hovered** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "opens when the trigger is hovered and closes when it is no longer hovered".
68. `menu-68` **cancels a pending hover open when the `close` action is called** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "cancels a pending hover open when the `close` action is called".
69. `menu-69` **opens the submenu on hover with zero delay** (browser; covered)
    submenu: "opens at once on hover when the delay is zero".
70. `menu-70` **does not clear body pointer-events styles when closing a scoped submenu** (browser; covered)
    brn-menu-root-a-hover.spec.ts: "does not clear body pointer-events styles when closing a scoped submenu".
71. `menu-71` **scopes submenu safePolygon pointer events to the parent menu with keepMounted portal** (browser; gap)
    Missing: the grace corridor of a submenu is a model (`brn-menu-grace.ts`) and sets no `pointer-events` on the parent popup or the submenu positioner, where Base UI's safePolygon does. Owner decision, with the corridor timing.
72. `menu-72` **should not close when submenu is hovered after root menu is hovered** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "should not close when submenu is hovered after root menu is hovered".
73. `menu-73` **keeps the parent submenu open after a third-level submenu closes due to sibling hover** (browser; covered)
    submenu: "closes a third level on a sibling hover and keeps the second level open".
74. `menu-790` **does not focus the trigger when it closes because the pointer left** (browser; covered)
    brn-menu-root-a-hover.spec.ts: "does not focus the trigger when it closes because the pointer left".
    New upstream in v1.10.0 (#6488, from FloatingFocusManager's hover tests). A hover-opened menu that closes because the pointer left does not move focus to its trigger.

### contained and detached triggers › prop: openOnHover › modal behavior

74. `menu-74` **reopens on hover after an impatient click closes via item press** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "reopens on hover after an impatient click closes via item press".
75. `menu-75` **treats hover-opened menus as modal after a click** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "treats hover-opened menus as modal after a click".

### contained and detached triggers › prop: closeDelay

76. `menu-76` **should close after delay** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "should close after delay".
77. `menu-77` **should close submenu after delay when hovering a sibling item** (browser; covered)
    submenu: "closes the submenu when the pointer moves on to a sibling item".
78. `menu-78` **should not restart closeDelay on repeated mousemove over sibling items** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "should not restart closeDelay on repeated mousemove over sibling items".

### contained and detached triggers › submenu hover open

79. `menu-79` **opens a submenu after a plain delay without waiting for the pointer to rest** (browser; covered)
    submenu: "opens after the delay while the pointer is on the trigger, and leaves focus on it".
80. `menu-80` **cancels a pending submenu hover-open when the pointer leaves via mouseout** (browser; covered)
    submenu: "does not open when the pointer leaves before the delay is over".
81. `menu-81` **keeps a pending submenu hover-open when mouseout stays within the trigger** (browser; covered)
    brn-menu-root-b-submenu.spec.ts: "still opens on hover when the pointer moves between parts of its trigger".

### contained and detached triggers › mouse interaction

82. `menu-82` **triggers a menu item and closes the menu on click, drag, release** (browser; missing feature)
    The menu opens on click, not on mousedown, so there is no press, drag, release selection.
83. `menu-83` **continues arrow navigation from a checkbox item selected by drag release** (browser; missing feature)
    The menu opens on click, not on mousedown, so there is no press, drag, release selection.
84. `menu-84` **focuses a disabled item on drag release without activating it** (browser; missing feature)
    The menu opens on click, not on mousedown, so there is no press, drag, release selection.
85. `menu-85` **closes the menu on click, drag outside, release** (browser; missing feature)
    The menu opens on click, not on mousedown, so there is no press, drag, release selection.

### contained and detached triggers › BaseUIChangeEventDetails

86. `menu-86` **unmounts on a later normal close after a preventUnmountOnClose cycle and reopen** (browser; missing feature)
    Needs `preventUnmountOnClose()` / `actionsRef`.

87. `menu-87` **does not leave a tabbable item after tabbing out of a keepMounted menu before close** (browser; covered)
    brn-menu-root-b-items.spec.ts: "leaves no tabbable item behind after a tab out of a kept-mounted menu".

### when a submenu opens in the same update as its root

88. `menu-88` **requests the submenu dismissal on Escape from the body** (browser; covered)
    brn-menu-root-b-same-update.spec.ts: "requests the submenu dismissal on Escape from the body". Difference in the setup: Base UI waits for focus on the submenu trigger before it blurs it; here focus lands on the root popup when both open in one update, and the test blurs that. The Escape assertions are the same.
89. `menu-89` **closes the submenu on Escape from the body when the root cancels its dismissal** (browser; covered)
    brn-menu-root-b-same-update.spec.ts: "closes the submenu on Escape from the body when the root cancels its dismissal". Same setup difference as `menu-88`.

### opening a dialog from an item

90. `menu-90` **keeps the dialog open after a press-drag-release activation** (browser; missing feature)
    The menu opens on click, not on mousedown, so there is no press, drag, release selection.

### prop: highlightItemOnHover

91. `menu-91` **highlights an item on mouse move by default** (browser; covered)
    brain: "highlights the item under the pointer and clears it when the pointer leaves the menu".
92. `menu-92` **does not highlight items from mouse movement when disabled** (browser; covered)
    brain: "leaves the highlight alone under the pointer when highlightItemOnHover is off".
93. `menu-93` **does not highlight submenu triggers from mouse enter when disabled** (browser; covered)
    brn-menu-root-b-submenu.spec.ts: "does not highlight or focus a submenu trigger on hover when hover highlighting is off".

### prop: disabled

94. `menu-94` **marks items as disabled when controlled open** (browser; covered)
    parts: "marks items as disabled when controlled open".
95. `menu-95` **does not highlight items with text navigation when controlled open** (browser; covered)
    parts: "does not highlight items with text navigation when controlled open".
96. `menu-96` **does not close or activate items when controlled open** (browser; covered)
    parts: "does not close or activate items when controlled open".
97. `menu-97` **disables submenu triggers when controlled open** (browser; covered)
    parts: "disables submenu triggers when controlled open".
98. `menu-791` **enables the trigger before a parent $name runs** (browser; react-only: packages/react/src/menu/root/MenuRoot.test.tsx:3816, the order of a child commit against a parent useEffect or useIsoLayoutEffect in one React commit. Angular has no such effect order to assert)
    New upstream in v1.10.0 (#6465). When the root is re-enabled, the trigger is enabled before an effect of the parent runs. React effect order. Closed as react-only, by the owner's decision.

### dynamic items

98. `menu-98` **skips null items when navigating** (browser; covered)
    brn-menu-root-b-items.spec.ts: "skips items removed while the menu is open when navigating".

### when the trigger is removed together with its open popup

99. `menu-99` **$name** (browser; covered)
    brn-menu-root-b-items.spec.ts: "$name when the trigger is removed with its open menu".

### prop: onItemHighlighted

100. `menu-100` **passes the keydown event for keyboard highlights** (browser; covered)
     brn-menu-item-highlighted.spec.ts: "passes the keydown event for keyboard highlights". `brnMenu` emits `itemHighlighted` with the item, the reason, the DOM event and the label whenever the menu model's highlighted item changes; the store compares the highlight before and after each send and takes the reason from the event (`brnMenuHighlightReason`).
101. `menu-101` **passes the keydown event for typeahead highlights** (browser; covered)
     brn-menu-item-highlighted.spec.ts: "passes the keydown event for typeahead highlights".
102. `menu-102` **passes native mouse and pointer events for pointer highlights** (browser; covered)
     brn-menu-item-highlighted.spec.ts: "passes the pointer events for pointer highlights". Difference recorded: the menu model decides that a pointer move focuses the item, and the highlight changes when the item reports that focus (`item-focused` by pointer), so the event reported for a pointer highlight is the item's FocusEvent, where Base UI reports the mousemove; clearing the highlight on leave reports the pointerleave, as Base UI reports the pointerout. Reporting the pointermove instead would take the item's own focus call inside the pointer-moved send (so the store sees the change with the move as its cause), which reorders the focus events against an open sibling submenu and closes it as focus-out (see the pinning test in brn-menu-triggerless-siblings.spec.ts), or a model that holds the DOM event, which the pure-model rule forbids.
103. `menu-103` **passes the mouse event when a submenu trigger is hovered** (browser; covered)
     brn-menu-item-highlighted.spec.ts: "passes the pointer event when a submenu trigger is hovered". The reason is pointer; the event is the submenu trigger's FocusEvent, the same difference as `menu-102`.

### prop: onItemHighlighted › reporting after the callback or the list changes

104. `menu-104` **does not report a stale highlight reason for a later list change** (browser; covered)
     brn-menu-item-highlighted.spec.ts: "does not report a stale highlight reason for a later list change [menu-104]". A recorded difference from Base UI, decided by the owner: inserting an item before the highlighted one reports nothing, because the highlighted element did not change; Base UI reports reason none for the index shift (MenuRoot.test.tsx:4192). Base UI keys its highlight by index and reports through a callback that can be removed and added back (packages/react/src/menu/root/MenuRoot.tsx:391-432); ours keys the highlight by the item element, so it follows the `@for` track key (documented on the `itemHighlighted` output), and the test subscribes and unsubscribes in code because a template output stays bound.
105. `menu-105` **reports highlights correctly after onItemHighlighted is removed and added back** (browser; covered)
     brn-menu-item-highlighted.spec.ts: "reports highlights correctly after onItemHighlighted is removed and added back [menu-105]". A recorded difference from Base UI, decided by the owner: after an unsubscribe and a new subscription a keyboard move reports `keyboard` (MenuRoot.test.tsx:4214). Base UI keys its highlight by index and reports through a callback that can be removed and added back (packages/react/src/menu/root/MenuRoot.tsx:391-432); ours keys the highlight by the item element, so it follows the `@for` track key (documented on the `itemHighlighted` output), and the test subscribes and unsubscribes in code because a template output stays bound.
106. `menu-106` **reports clearing a highlight made before onItemHighlighted was added** (browser; covered)
     brn-menu-item-highlighted.spec.ts: "reports clearing a highlight made before onItemHighlighted was added [menu-106]". A recorded difference from Base UI, decided by the owner: a subscription made after a pointer highlight reports its clearing, with reason pointer (MenuRoot.test.tsx:4241). Base UI keys its highlight by index and reports through a callback that can be removed and added back (packages/react/src/menu/root/MenuRoot.tsx:391-432); ours keys the highlight by the item element, so it follows the `@for` track key (documented on the `itemHighlighted` output), and the test subscribes and unsubscribes in code because a template output stays bound.

### submenu parent store subscription

107. `menu-107` **releases the subscriptions a submenu adds to its parent store when it unmounts** (browser; covered)
     submenu: "is no longer told about its parent once it is destroyed".

### sibling submenus

108. `menu-108` **keeps a pending hover open on a closed, kept-mounted submenu when a sibling opens** (browser; covered)
     brn-menu-root-b-submenu.spec.ts: "keeps a pending hover open on a closed, kept-mounted submenu when a sibling opens".

### data-instant with a controlled `open` prop

109. `menu-109` **keeps the instant type of a close request the parent accepts** (browser; covered)
     brn-menu-instant-controlled.spec.ts: "keeps the instant type of a close request the parent accepts".
110. `menu-110` **drops the instant type of the open request when the prop closes the popup** (browser; covered)
     brn-menu-instant-controlled.spec.ts: "drops the instant type of the open request when the input closes the popup".
111. `menu-111` **drops the instant type of a dismissal when the prop reopens the popup** (browser; covered)
     brn-menu-instant-controlled.spec.ts: "drops the instant type of a dismissal when the input reopens the popup".

### open change requests

112. `menu-112` **reports a close after the parent declined a hover open without canceling it** (browser; covered)
     brn-menu-trigger-hover.spec.ts: "reports no close after the parent declined a hover open without canceling it, unlike Base UI [menu-112]". A recorded difference from Base UI, decided by the owner: a controlled root whose parent declines a hover open stays closed, so leaving the trigger reports nothing; Base UI reports a close because its store cannot tell a declined open from one applied after React's deferred commit (MenuRoot.test.tsx:4565-4566).
113. `menu-113` **does not report a close after the parent canceled a hover open** (browser; covered)
     brn-menu-trigger-hover.spec.ts: "does not report a close after the parent canceled a hover open".
114. `menu-114` **reports two identical requests made in one tick twice** (browser; covered)
     brn-menu-root-b-handle-requests.spec.ts: "reports two identical requests made in one tick once, unlike Base UI [menu-114]". A recorded difference from Base UI, decided by the owner: the first `handle.open('trigger-b')` commits at once, so the second equals the committed state and is not reported (as the covered menu-117 requires); Base UI reports both because React has not committed the first (MenuRoot.test.tsx:4646-4650).
115. `menu-115` **ignores a request made before the root has mounted** (browser; covered)
     brn-menu-root-b-handle-requests.spec.ts: "ignores a request made before the root has mounted". A directive inside the root calls `handle.open()` from its constructor, before `brnMenu` attaches to the handle.
116. `menu-116` **accepts a request made after the root has mounted in the same commit** (browser; covered)
     brn-menu-root-b-requests.spec.ts: "opens a menu asked to open right after it was created".
117. `menu-117` **ignores a request identical to the open state the root committed** (browser; covered)
     brn-menu-root-b-requests.spec.ts: "does not report an open request while the menu is already open".
118. `menu-118` **ignores a close request while the menu is already closed** (browser; covered)
     brn-menu-root-b-requests.spec.ts: "does not report a close request while the menu is already closed".
119. `menu-119` **drops a request made after the root unmounts** (browser; covered)
     brn-menu-root-b-requests.spec.ts: "drops a request made after the menu was removed".
120. `menu-120` **reports the committed active trigger for a close that carries no trigger** (browser; covered)
     brn-menu-root-b-requests.spec.ts: "reports the trigger that opened the menu for a close that names no trigger".
121. `menu-121` **resets allowMouseEnter once the menu unmounts after closing** (react-only: MenuRoot.test.tsx:4792, sets and reads a store field)
     Two readers agree: the test sets `allowMouseEnter` with `store.set` and reads the field after unmount; it asserts no DOM, focus or event. The menu has the same fact as model state: the pointer motion of a browsing menu (`BrnMenuPointerMotion`: unmoved, entry-deferred, moved), which starts unmoved each time the menu starts browsing, so it is reset by the next open rather than read after unmount. What the flag does for a user, a delayed submenu trigger that waits for pointer movement, belongs to the hover traces.
122. `menu-122` **marks a close without a reason as a dismissal** (browser; react-only: packages/react/src/menu/root/MenuRoot.test.tsx:4921, decided by the owner)
     The test closes through Base UI's internal `handle.store.setOpen` with an undefined reason and expects `data-instant="dismiss"`. No public close in Base UI or ours closes without a reason.
123. `menu-123` **commits a hover open after the hover event has been dispatched** (browser; covered)
     brn-menu-root-b-hover-commit.spec.ts: "commits a hover open while the hover event is dispatched, unlike Base UI [menu-123]". A recorded difference from Base UI, decided by the owner: with `delay` 0 ours opens and mounts the popup inside the `pointerenter` handler, so a later listener of the same event already sees it; Base UI commits after the event because React schedules the commit (MenuRoot.test.tsx:4953-4955).
124. `menu-124` **reopens immediately when re-hovering the trigger during its close transition** (browser; covered)
     brn-menu-root-b-hover-commit.spec.ts: "reopens immediately when re-hovering the trigger during its close transition".
125. `menu-125` **leaves focus outside the menu when a keepMounted submenu reopens on hover** (browser; covered)
     brn-menu-root-b-hover-commit.spec.ts: "leaves focus outside the menu when a keepMounted submenu reopens on hover".

## MenuBackdrop.test.tsx

1. `menu-126` **does not start an entry phase when initially open (controlled=%s)** (browser; covered)
   brn-menu-backdrop.spec.ts: "does not start an entry phase when initially open (controlled=%s)". `brnMenuBackdrop` is the Backdrop part: `role="presentation"`, placed inside the menu beside its trigger, hidden while the menu is not present, and the open, closed, starting and ending attributes of the menu's popover, which opens a menu that is open on the first render without entering.
2. `menu-127` **sets `pointer-events: none` style on backdrop if opened by hover** (browser; covered)
   brn-menu-backdrop.spec.ts: "sets pointer-events: none on the backdrop of a menu opened by hover". The backdrop reads `brnPopoverChangedByHover`, the popover form of Base UI's `lastOpenChangeReason === 'trigger-hover'` (MenuBackdrop.tsx): open with a pointer-hover owner, or closing with the reason `trigger-hover`.
3. `menu-128` **does not set `pointer-events: none` style on backdrop if opened by click** (browser; covered)
   brn-menu-backdrop.spec.ts: "does not set pointer-events: none on the backdrop of a menu opened by a click".

## MenuCheckboxItemIndicator.test.tsx

1. `menu-129` **throws when rendered outside Menu.CheckboxItem** (browser; covered)
   errors: "throws for a checkbox item indicator outside a checkbox item".
2. `menu-130` **should remove the indicator when there is no exit animation defined** (browser; covered)
   brn-menu-item-indicators.spec.ts: "should remove the indicator when there is no exit animation defined".
3. `menu-131` **should remove the indicator when the animation finishes** (browser; covered)
   brn-menu-item-indicators.spec.ts: "should remove the indicator when the animation finishes".
4. `menu-132` **keeps the indicator mounted to play its exit animation when unchecked without keepMounted** (browser; covered)
   brn-menu-item-indicators.spec.ts: "keeps the indicator mounted to play its exit animation when unchecked without keepMounted".

## MenuCheckboxItem.test.tsx

1. `menu-133` **perf: does not rerender menu items unnecessarily** (browser; covered)
   brn-menu-item-render.spec.ts: "perf: does not rerender menu items unnecessarily".

### state management

2. `menu-134` **adds the state and ARIA attributes when checked=$checked** (browser; covered)
   brain: "gives a checkbox item its role and state".
3. `menu-135` **toggles the checked state when clicked** (browser; covered)
   brain: "toggles a checkbox item on a click and keeps the menu open".
4. `menu-136` **toggles the checked state when Space is pressed** (browser; covered)
   brain: "toggles the highlighted checkbox item with the %s key".
5. `menu-137` **toggles with Space after closing during typeahead and reopening** (browser; covered)
   composition: "toggles with Space after closing during typeahead and reopening".
6. `menu-138` **does not toggle when Space is pressed during an active typeahead session** (browser; covered)
   composition: "does not select a radio item or toggle a checkbox item with Space while typing".
7. `menu-139` **toggles the checked state when Enter is pressed** (browser; covered)
   brain: "toggles the highlighted checkbox item with the %s key".
8. `menu-140` **calls `onCheckedChange` when the item is clicked** (browser; covered)
   brain: "toggles a checkbox item on a click and keeps the menu open".
9. `menu-141` **does not toggle when `onCheckedChange` cancels the event** (browser; covered)
   brn-menu-item-events.spec.ts: "does not toggle when `onCheckedChange` cancels the event".
10. `menu-142` **keeps the state when closed and reopened** (browser; covered)
    brain: "starts from the default, toggles on each click and keeps the state across close and reopen".

### prop: closeOnClick

11. `menu-143` **when `closeOnClick=true`, closes the menu when the item is clicked** (browser; covered)
    brain: "closes after toggling when the checkbox item has closeOnClick".
12. `menu-144` **does not close the menu when the item is clicked by default** (browser; covered)
    brain: "toggles a checkbox item on a click and keeps the menu open".

### prop: focusableWhenDisabled

13. `menu-145` **can be focused but not interacted with when disabled** (browser; covered)
    brain: "does not toggle a disabled checkbox item".

## MenuFilterGroup.test.tsx

1. `menu-146` **hides a radio group, label included, when the query filters out all of its items** (browser; covered)
   brn-menu-filter-items.spec.ts: "hides a group, label included, once the query filters out all of its items".
2. `menu-147` **hides a group whose kept-mounted filterable submenu has its own groups** (browser; covered)
   brn-submenu-filter-kept.spec.ts: "keeps its groups out of the query of the menu, which hides its own group".

## MenuFilterParts.test.tsx

1. `menu-148` **excludes Clear from the tab order and accessibility tree** (browser; covered)
   brn-menu-filter-changes.spec.ts: "is out of the tab order and the accessibility tree".
2. `menu-149` **throws when Trigger is rendered without a root or handle** (browser; covered)
   brn-menu-errors.spec.ts: "throws for a trigger outside a menu".
3. `menu-150` **throws when <Menu.%s> is rendered without a filter provider** (browser; covered)
   brn-menu-filter-setups.spec.ts: "is required by ...".

## MenuFilterPopup.test.tsx

1. `menu-151` **returns focus with the %s %s close key** (browser; covered)
   brn-menu-filter-close-key.spec.ts: "gives the focus back to the input: ..., ..., ...".

## MenuFilterRoot.initialHighlight.test.tsx

1. `menu-152` **highlights the first enabled action and keeps the input in the arrow loop** (browser; covered)
   brn-menu-filter-focus.spec.ts: "highlights the first enabled action and keeps the input in the arrow loop".
2. `menu-153` **highlights the $position enabled action when $key opens the menu** (browser; covered)
   brn-menu-filter-focus.spec.ts: "highlights the $position enabled action when $key opens the menu".
3. `menu-154` **clears the initial highlight when typing and permits an empty result** (browser; covered)
   brn-menu-filter-focus.spec.ts: "clears the initial highlight when typing and permits an empty result".
4. `menu-155` **focuses a submenu input when a screen reader press opens the submenu** (browser; covered)
   brn-submenu-filter-press.spec.ts: "focuses the input after the press of a screen reader".
5. `menu-156` **does not focus the input when an item is tapped after a touch open** (browser; covered)
   brn-menu-filter-focus.spec.ts: "does not focus the input when an item is tapped after a touch open".
6. `menu-157` **does not focus the input when opened on hover** (browser; covered)
   brn-menu-filter-focus.spec.ts: "does not focus the input when opened on hover".
7. `menu-158` **highlights the first action again when reopening** (browser; covered)
   brn-menu-filter-focus.spec.ts: "highlights the first action again when reopening".

## MenuFilterRoot.scoping.test.tsx

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>

1. `menu-159` **makes the menu filterable** (browser; covered)
   brn-menu-filter-setups.spec.ts: "is a dialog with an input and a menu, announced by its trigger".
2. `menu-160` **filters items by text and shows the empty state** (browser; covered)
   brn-menu-filter.spec.ts: "filters items by text and shows the empty state". A recorded difference: an item the query filters out stays in the DOM with `hidden` (brn-menu-filter-setups.spec.ts: "keeps an item the query filters out in the DOM, hidden, where Base UI removes it"); Base UI removes it.
3. `menu-161` **navigates the list from the input with aria-activedescendant** (browser; covered)
   brn-menu-filter.spec.ts: "navigates the list from the input with aria-activedescendant".
4. `menu-162` **supports a controlled query** (browser; covered)
   brn-menu-filter.spec.ts: "supports a controlled query".
5. `menu-163` **leaves a plain menu untouched** (browser; covered)
   brn-menu-filter-setups.spec.ts: "leaves a plain menu untouched".
6. `menu-164` **throws when a filter part is rendered in a plain menu** (browser; covered)
   brn-menu-filter.spec.ts: "throws when a filter part is rendered in a plain menu".
7. `menu-165` **throws when a filter part is rendered in a plain submenu of a filterable menu** (browser; covered)
   brn-submenu-filter-parts.spec.ts: "need a provider on the submenu itself".
8. `menu-166` **does not extend to a plain submenu inside the filterable menu** (browser; covered)
   brn-submenu-filter-parts.spec.ts: "leave a plain submenu a plain menu".
9. `menu-167` **filters a submenu that uses FilterSubmenuRoot** (browser; covered)
   brn-submenu-filter-pointer.spec.ts: "is kept apart from the query of a submenu".
10. `menu-168` **filters a submenu of a plain menu** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "is a dialog named by its trigger".
11. `menu-169` **announces a dialog from a detached trigger attached to a filterable root** (browser; covered)
    brn-menu-filter-parts.spec.ts: "announces a dialog and opens the menu with the focus on its input".
12. `menu-170` **enters and leaves a plain submenu with the cross-axis keys from the input** (browser; covered)
    brn-submenu-filter-keyboard.spec.ts: "is entered and left with the arrow keys from the input".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › leaving a plain submenu while it animates out

13. `menu-171` **highlights the trigger as soon as %s closes the submenu** (browser; covered)
    brn-submenu-filter-keyboard.spec.ts: "gives the highlight back as soon as ... closes it, before its exit ends".
14. `menu-172` **keeps focus off the input while an item press closes the whole menu** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "closes the whole menu without giving the focus to the input".
15. `menu-173` **returns focus to the input as soon as the pointer closes the submenu** (browser; covered)
    brn-submenu-filter-pointer.spec.ts: "gives the focus back as soon as it closes a plain submenu, before its exit ends".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › trigger key relay

16. `menu-174` **moves ArrowDown from the trigger into the input and highlights the first item** (browser; covered)
    brn-menu-filter-trigger-keys.spec.ts: "moves the focus into the input and highlights the first item with ArrowDown".
17. `menu-175` **moves a typed character from the trigger into the input** (browser; covered)
    brn-menu-filter-trigger-keys.spec.ts: "moves a typed character into the input".
18. `menu-176` **keeps focus on the trigger for modified keys and cross-axis arrows** (browser; covered)
    brn-menu-filter-trigger-keys.spec.ts: "stays on the trigger with a modifier, or when it points across the list".
19. `menu-177` **lets a consumer onKeyDown cancel the relay** (browser; covered)
    brn-menu-filter-trigger-keys.spec.ts: "stays on the trigger when the app prevents it". Base UI has `preventBaseUIHandler`; here `preventDefault` in a listener that runs first cancels it.

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › development warnings

20. `menu-178` **warns when a filterable menu opens without an input** (browser; covered)
    brn-menu-filter-missing-input.spec.ts: "warns when it opens".
21. `menu-179` **does not warn for a filterable menu with an input and a detached trigger** (browser; covered)
    brn-menu-filter-missing-input.spec.ts: "does not warn with an input and a detached trigger".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › prop: onItemHighlighted

22. `menu-180` **reports keyboard highlights while the input keeps focus** (browser; covered)
    brn-menu-filter-focus.spec.ts: "reports keyboard highlights while the input keeps focus".
23. `menu-181` **reports the auto-highlighted item as a programmatic change** (browser; covered)
    brn-menu-filter-focus.spec.ts: "reports the auto-highlighted item as a programmatic change".
24. `menu-182` **does not report the item that takes the highlighted index when an item is inserted** (browser; covered)
    brn-menu-filter-focus.spec.ts: "does not report the item that takes the highlighted index when an item is inserted".
25. `menu-183` **keeps the highlight when an item the query filters out is appended** (browser; covered)
    brn-menu-filter-focus.spec.ts: "keeps the highlight when an item the query filters out is appended".
26. `menu-184` **keeps the highlight when an item is appended after reopening from a filtered session** (browser; covered)
    brn-menu-filter-focus.spec.ts: "keeps the highlight when an item is appended after reopening from a filtered session".

### independent menu focus inside a filterable menu

27. `menu-185` **returns to its own trigger on Shift+Tab** (browser; covered)
    brn-submenu-filter-parts.spec.ts: "gives the focus back to its own trigger on Shift+Tab".

### independent menu focus inside a filterable menu › focus navigation

28. `menu-186` **does not trap a hover-opened popup** (browser; covered)
    brn-menu-filter-tab.spec.ts: "does not trap the focus of a modal popup the pointer opened on hover".
29. `menu-187` **does not trap a popup opened by an assistive technology click** (browser; covered)
    brn-menu-filter-tab.spec.ts: "does not trap the focus of a modal popup a screen reader opened".
30. `menu-188` **lets Tab leave a modal filterable popup and closes it** (browser; covered)
    brn-menu-filter-tab.spec.ts: "leaves a modal popup and closes it".
31. `menu-189` **skips Clear when tabbing out of the popup** (browser; covered)
    brn-menu-filter-tab.spec.ts: "skips the clear button".
32. `menu-190` **closes the popup with Escape and returns focus to the trigger** (browser; covered)
    brn-menu-filter-tab.spec.ts: "returns the focus to the trigger on Escape".
33. `menu-191` **lets Tab leave the popup with modal={false}** (browser; covered)
    brn-menu-filter-tab.spec.ts: "leaves a popup that is not modal".
34. `menu-192` **does not trap a menu opened by touch** (browser; covered)
    brn-menu-filter-tab.spec.ts: "does not trap a menu opened by touch".
35. `menu-193` **leaves a filterable submenu accessible inside its parent** (browser; covered)
    brn-submenu-filter-parts.spec.ts: "keep a filterable submenu in the accessibility tree".

## MenuFilterRoot.test.tsx

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>

1. `menu-194` **keeps input focus after selecting an item by drag release** (browser; missing feature)
   A filterable menu does not hand the focus of a pointer or touch press back to its input yet.

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › opening with a query

2. `menu-195` **keeps the matching items mounted** (browser; covered)
   brn-menu-filter-changes.spec.ts: "keeps the nodes of the items that match a default query".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › filtering

3. `menu-196` **highlights the first item while keeping input focus when opened with the keyboard** (browser; covered)
   brn-menu-filter-focus.spec.ts: "highlights the first enabled action and keeps the input in the arrow loop".
4. `menu-197` **marks the input focus-visible when the menu is opened with a pointer** (browser; covered)
   brn-menu-filter-focus.spec.ts: "shows the focus ring of the input when a pointer opens the menu".
5. `menu-198` **keeps the input highlighted on a pointer open after keyboard interaction** (browser; covered)
   brn-menu-filter-changes.spec.ts: "shows the ring of the input again after a keyboard session and a pointer open".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › filtering › prop: autoHighlight

6. `menu-199` **automatically highlights the first match after the user types** (browser; covered)
   brn-menu-filter-highlight.spec.ts: "automatically highlights the first match after the user types".
7. `menu-200` **updates the active descendant when filtering replaces a custom-id item** (browser; covered)
   brn-menu-filter-highlight.spec.ts: "updates the active descendant when filtering replaces the item".
8. `menu-201` **always highlights the first item when autoHighlight is "always"** (browser; covered)
   brn-menu-filter-highlight.spec.ts: "always highlights the first item when autoHighlight is "always"".
9. `menu-202` **keeps a highlight when typing does not change the trimmed query with autoHighlight=%s** (browser; covered)
   brn-menu-filter-highlight.spec.ts: "keeps a highlight when typing does not change the trimmed query with autoHighlight=%s".
10. `menu-203` **does not allow arrow navigation to escape when autoHighlight is %s** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "does not allow arrow navigation to escape when autoHighlight is %s".
11. `menu-204` **always highlights the first item when mounted inside an opened dialog** (browser; covered)
    brn-menu-filter-setups.spec.ts: "highlights its first item always when it is mounted in an opened dialog".
12. `menu-205` **clears the automatic highlight when a typed query is cleared** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "clears the automatic highlight when a typed query is cleared".
13. `menu-206` **clears a navigated highlight when Clear is pressed** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "clears a navigated highlight when Clear is pressed".
14. `menu-207` **restores the first item when an always-highlighted query is cleared** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "restores the first item when an always-highlighted query is cleared".
15. `menu-208` **clears the highlight when no items match** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "clears the highlight when no items match".
16. `menu-209` **continues keyboard navigation from the automatic highlight and activates it** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "continues keyboard navigation from the automatic highlight and activates it".
17. `menu-210` **preserves navigation with an inline filter and a highlighted-item preview** (browser; covered)
    brn-menu-filter-setups.spec.ts: "navigates in a viewport with an inline filter and a preview of the item".
18. `menu-211` **preserves a pointer highlight when autoHighlight is "always"** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "preserves a pointer highlight when autoHighlight is "always"".
19. `menu-212` **keeps the highlight when an item's text changes with autoHighlight="always"** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "keeps the highlight when an item's text changes with autoHighlight="always"".
20. `menu-213` **supports a controlled query** (browser; covered)
    brn-menu-filter-changes.spec.ts: "highlights the first match of a query the app controls and accepts".
21. `menu-214` **supports persistent always highlighting inside a filterable submenu** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "always highlights an item with autoHighlight always".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › filtering

22. `menu-215` **does not highlight the first item while closing from the trigger with a pointer** (browser; covered)
    brn-menu-filter-conformance.spec.ts: "highlights nothing when a press on the trigger closes it".
23. `menu-216` **moves focus past the menu when tabbing from the input** (browser; covered)
    brn-menu-filter-closing.spec.ts: "moves focus past the menu when tabbing from the input".
24. `menu-217` **uses the configured locale for default matching** (browser; covered)
    brn-menu-filter-query.spec.ts: "uses the configured locale for default matching".
25. `menu-218` **keeps Home and End as caret keys until an item is highlighted** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "keeps Home and End as caret keys until an item is highlighted".
26. `menu-219` **keeps Home and End as caret keys while the input is empty** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "keeps Home and End as caret keys while the input is empty".
27. `menu-220` **keeps the caret keys while a query is highlighted automatically** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "keeps the caret keys while a query is highlighted automatically".
28. `menu-221` **keeps the caret keys after navigating to an item while the query is not empty** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "keeps the caret keys after navigating to an item while the query is not empty".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › filtering › cross-axis arrow keys with a query

29. `menu-222` **opens the highlighted submenu with ArrowRight only from the end of the text** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "open a submenu only from the end of the query".
30. `menu-223` **closes the submenu with ArrowLeft only from the start of the text** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "close a submenu only from the start of its query".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › filtering

31. `menu-224` **uses Home and End for list navigation after an item is highlighted** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "uses Home and End for list navigation after an item is highlighted".
32. `menu-225` **hides a group, label included, when the query filters out all of its items** (browser; covered)
    brn-menu-filter-items.spec.ts: "hides a group, label included, once the query filters out all of its items".
33. `menu-226` **closes a filterable submenu and moves focus to the next element when tabbing forward** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "leave the whole menu with Tab from a submenu".
34. `menu-227` **closes a pointer-opened filterable submenu and moves focus forward when tabbing** (browser; covered)
    brn-submenu-filter-press.spec.ts: "closes with the menu when Tab leaves it".
35. `menu-228` **focuses a click-opened filterable submenu input so typing filters the submenu** (browser; covered)
    brn-submenu-filter-press.spec.ts: "filters what is typed next, and the menu does not".
36. `menu-229` **uses dialog semantics for a filterable submenu** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "is a dialog named by its trigger".
37. `menu-230` **lets the ordinary parent menu own its main-axis navigation keys** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "leaves the arrow keys along the list to the menu".
38. `menu-231` **keeps disabled parent items reachable during main-axis navigation** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "is followed by a disabled item the arrow keys reach".
39. `menu-232` **wraps parent navigation when loopFocus is enabled** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "as the last item, with loopFocus ..., gives the focus on to ...".
40. `menu-233` **stops parent navigation at the boundary when loopFocus is disabled** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "as the last item, with loopFocus ..., gives the focus on to ...".
41. `menu-234` **resets the input value once when the popup closes** (browser; covered)
    brn-menu-filter-closing.spec.ts: "resets the input value once when the popup closes".
42. `menu-235` **keeps submenu filtering updated during the exit transition** (browser; covered)
    brn-submenu-filter-query.spec.ts: "filters items that come while the submenu animates out, and starts empty again".
43. `menu-236` **leaves the uncontrolled query and visible items unchanged when a change is canceled** (browser; covered)
    brn-menu-filter-changes.spec.ts: "leaves the query, the items and the highlight alone when a change is canceled".
44. `menu-237` **clears a positional highlight when a controlled query replaces the visible item** (browser; covered)
    brn-menu-filter-changes.spec.ts: "clears the highlight when a controlled query replaces the visible item".
45. `menu-238` **supports a detached trigger in a filterable menu** (browser; covered)
    brn-menu-filter-parts.spec.ts: "names the popup and the list, and shows Empty once nothing matches".
46. `menu-239` **uses the id from a custom trigger render element for popup labelling** (browser; covered)
    brn-menu-filter-parts.spec.ts: "labels the popup and the list with the id the app gave the trigger".
47. `menu-240` **releases a popup id override when the prop is removed** (browser; covered)
    brn-menu-filter-parts.spec.ts: "returns to the generated ids when the app takes its own away".
48. `menu-241` **focuses the input when a filterable submenu opens with the keyboard** (browser; covered)
    brn-submenu-filter-keyboard.spec.ts: "takes the focus into its input when a key opens it".
49. `menu-242` **opens a virtually focused submenu with the keyboard** (browser; covered)
    brn-submenu-filter-keyboard.spec.ts: "opens with the open key and hands the focus to its input".
50. `menu-243` **keeps cross-axis keys as caret keys while the submenu query is not empty (autoHighlight: %s)** (browser; covered)
    brn-submenu-filter-keyboard.spec.ts: "keeps the close key for the caret while its query is not empty (autoHighlight: ...)".
51. `menu-244` **uses RTL cross-axis keys to enter and leave a filterable submenu** (browser; covered)
    brn-submenu-filter-keyboard.spec.ts: "opens and closes with the opposite keys from right to left".
52. `menu-245` **returns virtual focus to the parent input on Escape and resumes filtering** (browser; covered)
    brn-submenu-filter-keyboard.spec.ts: "gives the focus back on Escape, and the input filters again".
53. `menu-246` **does not reclaim focus when a controlled submenu closes after focus moves outside** (browser; covered)
    brn-submenu-filter-keyboard.spec.ts: "leaves the focus outside when the app closes it after the focus went there".
54. `menu-247` **opens a submenu from a filterable submenu input** (browser; covered)
    brn-submenu-filter-keyboard.spec.ts: "opens a submenu of its own from its input".
55. `menu-248` **opens a virtually focused submenu with Enter from the input** (browser; covered)
    brn-submenu-filter-keyboard.spec.ts: "opens with Enter from the input".
56. `menu-249` **does not reopen a stale submenu with a cross-axis key** (browser; covered)
    brn-submenu-filter-keyboard.spec.ts: "opens only the submenu of the highlighted item".
57. `menu-250` **moves focus into the submenu input once the pointer enters it** (browser; covered)
    brn-submenu-filter-pointer.spec.ts: "moves the focus into the input of the submenu once it enters that input".
58. `menu-251` **closes a hover-opened submenu from a virtually focused parent** (browser; covered)
    brn-submenu-filter-pointer.spec.ts: "leaves a submenu it opened to the close key".
59. `menu-252` **focuses the first item when entering a hover-opened submenu from a filterable menu** (browser; covered)
    brn-submenu-filter-pointer.spec.ts: "leaves a plain submenu it opened to the open key, which focuses the first item".
60. `menu-253` **filters items and selects the active item while focus remains on the input** (browser; covered)
    brn-menu-filter-focus.spec.ts: "filters items and runs the highlighted one while focus stays on the input".
61. `menu-254` **does not activate the highlighted item when Enter commits an IME composition** (browser; covered)
    brn-menu-filter-query.spec.ts: "does not activate the highlighted item when Enter commits an IME composition".
62. `menu-255` **does not forward submenu navigation keys while composing text** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "open nothing while they compose text or with a modifier".
63. `menu-256` **disables filter controls when the root is disabled** (browser; covered)
    brn-menu-filter-query.spec.ts: "disables filter controls when the root is disabled".
64. `menu-257` **uses an updated custom filter function** (browser; covered)
    brn-menu-filter-query.spec.ts: "uses an updated custom filter function".
65. `menu-258` **filters a non-filterable submenu trigger from a filterable parent** (browser; covered)
    brn-submenu-filter-pointer.spec.ts: "filters the triggers of its submenus like items".
66. `menu-259` **keeps a submenu trigger visible when the query matches its label** (browser; covered)
    brn-submenu-filter-pointer.spec.ts: "filters the triggers of its submenus like items".
67. `menu-260` **matches a submenu trigger on its label** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "is what the query matches".
68. `menu-261` **filters a Menu.SubmenuTrigger used inside a plain submenu root** (browser; covered)
    brn-submenu-filter-pointer.spec.ts: "filters the triggers of its submenus like items".
69. `menu-262` **keeps plain menu items and submenu triggers out of the tab order in a filterable list** (browser; covered)
    brn-menu-filter-setups.spec.ts: "keeps plain items and submenu triggers out of the tab order".
70. `menu-263` **retains the parent highlight when a submenu opens from a pointer** (browser; covered)
    brn-submenu-filter-pointer.spec.ts: "opens a submenu, keeps its trigger highlighted and leaves the focus in the input".
71. `menu-264` **closes the submenu when the query filters out its trigger** (browser; covered)
    brn-submenu-filter-pointer.spec.ts: "closes a submenu when it filters its trigger out".
72. `menu-265` **keeps an open submenu trigger mounted when its filter close is canceled** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "keeps its trigger when the query filters it out".
73. `menu-266` **filters each menu item variant without changing its role** (browser; covered)
    brn-menu-filter-items.spec.ts: "filters each kind of item without changing its role".
74. `menu-267` **preserves uncontrolled checkbox state while the item is filtered out** (browser; covered)
    brn-menu-filter-items.spec.ts: "keeps the state of an uncontrolled checkbox while it is filtered out".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › keyboard navigation

75. `menu-268` **does not rerender unaffected items when the highlight moves** (browser; missing feature)
    Not decided yet: the test is about rendering in React.
76. `menu-269` **walks the list with the arrow keys and releases the highlight at the end** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "walks the list with the arrow keys and releases the highlight at the end".
77. `menu-270` **starts navigation from the top again after closing and reopening** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "starts navigation from the top again after closing and reopening".
78. `menu-271` **keeps the highlight index in step with the highlighted item after the input is refocused** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "keeps the highlight in step with the item after the input is refocused".
79. `menu-272` **resets the highlight when the query changes and rebuilds it from the first match** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "resets the highlight when the query changes and rebuilds it from the first match".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › typeahead

80. `menu-273` **does not move the highlight while typing into the input** (browser; covered)
    brn-menu-filter-highlight.spec.ts: "does not move the highlight while typing into the input".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>

81. `menu-274` **keeps component-rendered item text after the item is filtered out** (browser; covered)
    brn-menu-filter-items.spec.ts: "shows an item again after it was filtered out".
82. `menu-275` **preserves input focus on item presses** (browser; covered)
    brn-menu-filter-items.spec.ts: "preserves input focus on item presses".
83. `menu-276` **returns focus to the input with the RTL submenu close key** (browser; covered)
    brn-menu-filter-close-key.spec.ts: "gives the focus back to the input: ..., ..., ...".
84. `menu-277` **releases the highlight when the query is cleared** (browser; covered)
    brn-menu-filter-changes.spec.ts: "releases the highlight when it is cleared".
85. `menu-278` **keeps the query when the popup-close reset is canceled** (browser; covered)
    brn-menu-filter-closing.spec.ts: "keeps the query when the popup-close reset is canceled".
86. `menu-279` **renders Empty when no items are registered at all** (browser; covered)
    brn-menu-filter-items.spec.ts: "renders Empty when no items are registered at all".
87. `menu-280` **keeps a group with no registered items visible while filtering** (browser; covered)
    brn-menu-filter-items.spec.ts: "keeps a group with no registered items visible while filtering".
88. `menu-281` **re-filters an item whose rendered text changes while it is hidden** (browser; covered)
    brn-menu-filter-items.spec.ts: "re-filters an item whose rendered text changes while it is hidden".
89. `menu-282` **preserves modifiers when the input activates a link item** (browser; covered)
    brn-menu-filter-items.spec.ts: "preserves modifiers when the input activates a link item".
90. `menu-283` **leaves modified editing keys to the input while an item is highlighted** (browser; covered)
    brn-menu-filter-items.spec.ts: "leaves modified editing keys to the input while an item is highlighted".
91. `menu-284` **does not open a highlighted submenu with a modified cross-axis key from the input** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "open nothing while they compose text or with a modifier".
92. `menu-285` **calls onOpenChangeComplete when the menu opens and closes** (browser; covered)
    brn-menu-filter-changes.spec.ts: "reports the end of its opening and of its closing".
93. `menu-286` **does not seed a highlight when the trigger regains focus while open** (browser; covered)
    brn-menu-filter-items.spec.ts: "does not seed a highlight when the trigger regains focus while open".
94. `menu-287` **renders the trigger as often as a plain menu on mount** (browser; missing feature)
    Not decided yet: the test is about rendering in React.
95. `menu-288` **uses the id passed to Menu.Input** (browser; covered)
    brn-menu-filter-items.spec.ts: "uses the id passed to the input".
96. `menu-289` **prefers the label prop over rendered text for matching** (browser; covered)
    brn-menu-filter-items.spec.ts: "prefers the label over the rendered text".
97. `menu-290` **removes Empty once the query matches again** (browser; covered)
    brn-menu-filter-items.spec.ts: "removes Empty once the query matches again".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › server-side rendering

98. `menu-291` **shows the empty state after hydration when no items are rendered** (browser; missing feature)
    Not decided yet: the test is about rendering in React.

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>

99. `menu-292` **does not set aria-selected on highlighted items outside WebKit** (browser; covered)
    brn-menu-filter-changes.spec.ts: "does not set aria-selected on a highlighted item outside WebKit".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › hover-opened submenu ownership

100. `menu-293` **closes when the pointer sweeps off the trigger** (browser; covered)
     brn-submenu-filter-pointer.spec.ts: "closes the submenu when it moves to another item".
101. `menu-294` **closes when the pointer leaves the submenu popup** (browser; covered)
     brn-submenu-filter-pointer.spec.ts: "closes the submenu when it leaves its popup for another item".
102. `menu-295` **closes and resets after a query was typed into the hover-opened submenu** (browser; covered)
     brn-submenu-filter-pointer.spec.ts: "empties the query of a submenu it left".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › prop: filter

103. `menu-296` **applies a custom filter to item text** (browser; covered)
     brn-menu-filter-changes.spec.ts: "gives a custom filter the text of each item and the query".
104. `menu-297` **keeps every item visible when filtering is turned off with null** (browser; covered)
     brn-menu-filter-query.spec.ts: "keeps every item visible when filtering is turned off with null".
105. `menu-298` **keeps externally filtered items while the popup animates out after $name** (browser; covered)
     brn-menu-filter-setups.spec.ts: "keeps the items the app matched while the popup animates out after ...".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › closing with a query

106. `menu-299` **keeps an item rendered from the controlled query while the popup animates out** (browser; covered)
     brn-menu-filter-closing.spec.ts: "keeps an item rendered from the controlled query while the popup animates out".
107. `menu-300` **resets the query when the popup reopens before its exit transition completes** (browser; covered)
     brn-menu-filter-closing.spec.ts: "resets the query when the popup reopens before its exit transition completes".
108. `menu-301` **keeps the query until a popup that prevented unmounting is unmounted** (browser; covered)
     brn-menu-filter-closing.spec.ts: "keeps the query until a popup that prevented unmounting is unmounted".
109. `menu-302` **resets the query when the menu is removed as its exit transition completes** (browser; covered)
     brn-menu-filter-closing.spec.ts: "resets the query when the menu is removed while it closes".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › canceling changes

110. `menu-303` **stays closed when onOpenChange is canceled** (browser; covered)
     brn-menu-filter-changes.spec.ts: "stays closed when the open is canceled".
111. `menu-304` **leaves a checkbox item unchecked when onCheckedChange is canceled** (browser; covered)
     brn-menu-filter-changes.spec.ts: "leaves a checkbox item unchecked when its change is canceled".
112. `menu-305` **tracks a controlled checkbox item** (browser; covered)
     brn-menu-filter-changes.spec.ts: "tracks a controlled checkbox item".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>

113. `menu-306` **never mounts the Empty children while items match** (browser; covered)
     brn-menu-filter-changes.spec.ts: "creates the content of Empty with the menu, and puts it in the page only while nothing matches". A difference from Base UI: its Empty never mounts its children while items match (packages/react/src/menu/filter-root/MenuFilterRoot.test.tsx:4932). Angular creates projected content with the component that declares it, so the content exists from the start and is only put in the page when nothing matches.

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › IME composition

114. `menu-307` **filters on the committed text, not the composition in progress** (browser; covered)
     brn-menu-filter-query.spec.ts: "filters on the committed text, not the composition in progress".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › input value change reasons

115. `menu-308` **reports input-change while typing** (browser; covered)
     brn-menu-filter-query.spec.ts: "reports input-change while typing".
116. `menu-309` **reports input-clear when the field is emptied** (browser; covered)
     brn-menu-filter-query.spec.ts: "reports input-clear when the field is emptied".
117. `menu-310` **reports clear-press when the clear button is used** (browser; covered)
     brn-menu-filter-query.spec.ts: "reports clear-press when the clear button is used".
118. `menu-311` **reports popup-close when a controlled close discards the query** (browser; covered)
     brn-menu-filter-query.spec.ts: "reports popup-close when a controlled close discards the query".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › accessible names

119. `menu-312` **does not point the popup or list at a trigger that never rendered** (browser; covered)
     brn-menu-filter-items.spec.ts: "does not point the popup or list at a trigger that never rendered".
120. `menu-313` **labels the list with the trigger when no label is given** (browser; covered)
     brn-menu-filter-items.spec.ts: "labels the list with the trigger when no label is given".
121. `menu-314` **omits aria-controls when the list renders with an explicitly empty id** (browser; covered)
     brn-menu-filter-items.spec.ts: "omits aria-controls when the list has an explicitly empty id".
122. `menu-315` **points aria-controls at the id of a server-created render element** (browser; missing feature)
     Not decided yet: the test is about rendering in React.
123. `menu-316` **omits the list label when the trigger renders with an explicitly empty id** (browser; covered)
     brn-menu-filter-parts.spec.ts: "rejects a trigger with an empty id, where Base UI leaves the popup and the list without a label". A recorded difference from Base UI, decided by the lead: Base UI omits the label (packages/react/src/menu/filter-root/MenuFilterRoot.test.tsx:5208); ours throws. An empty id is a programming error, and an unlabelled popup that nobody notices would be the implicit outcome.

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › handle

124. `menu-317` **opens from a trigger rendered outside the root** (browser; covered)
     brn-menu-filter-parts.spec.ts: "announces a dialog and opens the menu with the focus on its input".
125. `menu-318` **does not highlight an item when another detached trigger receives focus** (browser; covered)
     brn-menu-filter-parts.spec.ts: "does not highlight an item when another one receives focus".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › consumer props

126. `menu-319` **runs a consumer handler once per interaction on each composed part** (browser; covered)
     brn-menu-filter-changes.spec.ts: "runs a handler of the app once per interaction on each part".
127. `menu-320` **lets a consumer key handler on the input opt out of list navigation and activation** (browser; covered)
     brn-menu-filter-setups.spec.ts: "lets a key listener of the app opt out of navigation and activation".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › focus ownership inside the popup

128. `menu-321` **leaves focus on another control in the popup when the pointer moves** (browser; covered)
     brn-submenu-filter-pointer.spec.ts: "leaves the focus on another control in the popup".
129. `menu-322` **returns focus to the parent input when the pointer moves back over the parent popup** (browser; covered)
     brn-submenu-filter-pointer.spec.ts: "gives the focus back when it returns from the clicked input to the trigger". The focus the mouse took into a submenu stays there while the mouse is on the edge of the menu; Base UI takes it back at once (packages/react/src/filter-dropdown/popup/useFilterDropdownPopup.ts:62-98). On the trigger both take it back.
130. `menu-323` **returns focus to the parent input when a mouse enters the trigger after a tap** (browser; covered)
     brn-submenu-filter-pointer.spec.ts: "gives the focus back when a mouse enters the trigger after a tap in the submenu".
131. `menu-324` **restores the parent input highlight when the pointer returns from a plain submenu** (browser; covered)
     brn-submenu-filter-pointer.spec.ts: "gives the focus and the highlight back when it returns from a plain submenu".
132. `menu-325` **returns focus to the parent input once a pointer-opened submenu unmounts** (browser; covered)
     brn-submenu-filter-pointer.spec.ts: "leaves the focus in the input once a submenu it opened is gone".
133. `menu-326` **opens a hovered submenu without moving focus until the pointer enters it** (browser; covered)
     brn-submenu-filter-pointer.spec.ts: "moves the focus into the input of a submenu once it is over its popup".
134. `menu-327` **moves focus back to the parent input while the pointer moves between submenu triggers** (browser; covered)
     brn-submenu-filter-pointer.spec.ts: "takes the focus along between two filterable submenus".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › leaving the menu

135. `menu-328` **closes on Escape even with a query typed** (browser; covered)
     brn-menu-filter-closing.spec.ts: "closes on Escape even with a query typed".
136. `menu-329` **closes and returns focus to the trigger on Shift+Tab from the input** (browser; covered)
     brn-menu-filter-closing.spec.ts: "closes and returns focus to the trigger on Shift+Tab from the input".
137. `menu-330` **keeps input focus when a Shift+Tab close is canceled** (browser; covered)
     brn-menu-filter-changes.spec.ts: "keeps the focus on the input when a close by Shift+Tab is canceled".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › prop: keepMounted

138. `menu-331` **resets the query and highlight across a close and reopen** (browser; covered)
     brn-menu-filter-changes.spec.ts: "is reset with the highlight across a close and a reopen".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › with a Viewport

139. `menu-332` **keeps real focus on the input while the cursor moves through the list** (browser; covered)
     brn-menu-filter-setups.spec.ts: "navigates in a viewport with an inline filter and a preview of the item".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › prop: autoHighlight

140. `menu-333` **clears a pointer highlight on pointer leave by default** (browser; covered)
     brn-menu-filter-highlight.spec.ts: "clears a pointer highlight on pointer leave by default".

### <Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> › prop: onItemHighlighted

141. `menu-334` **passes the keydown event to onItemHighlighted in a %s menu** (browser; covered)
     brn-menu-filter-focus.spec.ts: "passes the keydown to itemHighlighted in a ... menu".
142. `menu-335` **passes the keydown events when entering and leaving a filterable submenu** (browser; covered)
     brn-submenu-filter-navigation.spec.ts: "are reported as the reason the highlight left and came back".
143. `menu-336` **reports no keyboard reason when Enter opens a filterable submenu** (browser; covered)
     brn-submenu-filter-navigation.spec.ts: "are not reported as the reason when Enter opens a submenu".

### filterable menu navigation regressions › with a filtered submenu: %s

144. `menu-337` **restores input focus after opening with %s and closing with %s** (browser; covered)
     brn-submenu-filter-navigation.spec.ts: "open it with ... and give the focus back to the input with ...".

### filterable menu navigation regressions

145. `menu-338` **does not repeat matching when navigating past hidden component labels** (browser; covered)
     brn-menu-filter-setups.spec.ts: "does not match again when the highlight moves past hidden items".

## MenuFilterRoot.webkit.test.tsx

1. `menu-339` **marks only the highlighted item while its input is focused in WebKit** (browser; covered)
   brn-menu-filter-webkit.spec.ts: "marks only the highlighted item, while the input has the focus".
2. `menu-340` **keeps selection state for an auto-focused input in Strict Mode** (browser; missing feature)
   The input of a filterable menu has no WebKit handling of the marked items yet.
3. `menu-341` **keeps selection state when a focused input is replaced** (browser; covered)
   brn-menu-filter-webkit.spec.ts: "marks the item again once an input that replaced the focused one has the focus".
4. `menu-342` **keeps selection in sync when a focused input is replaced without autofocus** (browser; covered)
   brn-menu-filter-webkit.spec.ts: "marks nothing while an input that replaced the focused one has no focus".
5. `menu-343` **clears selection when the focused input unmounts while the menu stays open** (browser; covered)
   brn-menu-filter-webkit.spec.ts: "marks nothing once the input is gone".
6. `menu-344` **does not restore selection after a focused input unmounts and the menu reopens on hover** (browser; covered)
   brn-menu-filter-webkit.spec.ts: "marks nothing when hover opens it again and the input has no focus".
7. `menu-345` **preserves checked state on checkbox and radio items in WebKit** (browser; covered)
   brn-menu-filter-webkit.spec.ts: "keeps what a checkbox and a radio item say about being checked".
8. `menu-346` **marks highlighted links and submenu triggers while their input is focused in WebKit** (browser; covered)
   brn-menu-filter-webkit.spec.ts: "marks links and submenu triggers".
9. `menu-347` **marks items inside an opened submenu while its input is focused** (browser; covered)
   brn-menu-filter-webkit.spec.ts: "marks the items of a submenu while its input has the focus".
10. `menu-348` **leaves plain menu items alone, which navigate with real focus** (browser; covered)
    brn-menu-filter-webkit.spec.ts: "leaves the items of a plain menu alone".

## useMenuFilterItem.test.tsx

1. `menu-349` **keeps focus on the input when items are pressed** (browser; covered)
   brn-menu-filter-items.spec.ts: "keeps the focus on the input when an item of any kind is pressed".

### item text resolution

2. `menu-350` **matches text that a descendant rendered after the item registered** (browser; covered)
   brn-menu-filter-items.spec.ts: "matches text that changed after the item registered, and no longer the old one".
3. `menu-351` **stops matching text that a descendant no longer renders** (browser; covered)
   brn-menu-filter-items.spec.ts: "matches text that changed after the item registered, and no longer the old one".
4. `menu-352` **matches an item whose children are an array while it is filtered out** (browser; covered)
   brn-menu-filter-items.spec.ts: "shows an item again after it was filtered out".
5. `menu-353` **keeps the rendered text of a hidden item whose children render different text** (browser; covered)
   brn-menu-filter-items.spec.ts: "shows an item again after it was filtered out".
6. `menu-354` **matches the new children of an item that changed while it was filtered out** (browser; covered)
   brn-menu-filter-items.spec.ts: "re-filters an item whose rendered text changes while it is hidden".
7. `menu-355` **matches the updated text of an item rendered through its render element** (browser; covered)
   brn-menu-filter-items.spec.ts: "matches text that changed after the item registered, and no longer the old one".
8. `menu-356` **matches a render element whose text changed while the item was filtered out** (browser; covered)
   brn-menu-filter-items.spec.ts: "re-filters an item whose rendered text changes while it is hidden".

### disabled items

9. `menu-357` **keeps a disabled item reachable with the arrow keys** (browser; covered)
   brn-menu-filter-items.spec.ts: "keeps a disabled item reachable with the arrow keys but does not activate it".
10. `menu-358` **does not activate a highlighted disabled item with Enter** (browser; covered)
    brn-menu-filter-items.spec.ts: "keeps a disabled item reachable with the arrow keys but does not activate it".

## useMenuFilterSubmenuTrigger.test.tsx

1. `menu-359` **keeps real focus on the parent input until the submenu opens** (browser; covered)
   brn-submenu-filter-press.spec.ts: "takes the focus from the input of the menu, which had it until then".

### accessible semantics of a plain submenu

2. `menu-360` **reports a menu popup on a trigger whose submenu has no filter** (browser; covered)
   brn-submenu-filter-parts.spec.ts: "leave a plain submenu a plain menu".
3. `menu-361` **lets a consumer override aria-haspopup** (browser; covered)
   brn-submenu-filter-parts.spec.ts: "leave aria-haspopup to the app when it sets one".
4. `menu-362` **lets a consumer override aria-haspopup on the root trigger** (browser; covered)
   brn-submenu-filter-parts.spec.ts: "leave aria-haspopup to the app when it sets one".

## MenuFilterSubmenuRoot.pointerFocus.test.tsx

1. `menu-363` **handles a %s press without hover opening** (browser; covered)
   brn-submenu-filter-press.spec.ts: "focuses the input of the submenu after a ... press: ...".
2. `menu-364` **does not focus the input after a touch press with hover opening enabled** (browser; covered)
   brn-submenu-filter-press.spec.ts: "leaves the input alone after a touch press with hover opening on".
3. `menu-365` **does not focus a hover-opened input on a %s press** (browser; covered)
   brn-submenu-filter-press.spec.ts: "leaves the input alone after a ... press when hover opened the submenu".
4. `menu-366` **lets keyboard activation enter a hover-opened submenu** (browser; covered)
   brn-submenu-filter-press.spec.ts: "enters a submenu hover opened when it is activated without a pointer".

## MenuFilterSubmenuRoot.test.tsx

### <Menu.FilterProvider><Menu.SubmenuRoot/></Menu.FilterProvider> › prop: value

1. `menu-367` **renders the controlled query and reports changes** (browser; covered)
   brn-submenu-filter-query.spec.ts: "shows what the app sets and reports what the user does".
2. `menu-368` **keeps the uncontrolled query when the change is canceled** (browser; covered)
   brn-submenu-filter-query.spec.ts: "stays as it is when the app cancels a change".
3. `menu-369` **resets the controlled query when an item press closes the whole menu** (browser; covered)
   brn-submenu-filter-query.spec.ts: "is emptied once when an item closes the whole menu".

### <Menu.FilterProvider><Menu.SubmenuRoot/></Menu.FilterProvider> › prop: filter

4. `menu-370` **keeps externally filtered items while the submenu animates out** (browser; covered)
   brn-submenu-filter-query.spec.ts: "keeps the items the app filtered until the exit of the submenu ends".

### <Menu.FilterProvider><Menu.SubmenuRoot/></Menu.FilterProvider> › inside a plain parent menu

5. `menu-371` **closes with Escape and returns focus to the highlighted trigger** (browser; covered)
   brn-submenu-filter-keyboard.spec.ts: "gives the focus back to its trigger on ...".
6. `menu-372` **opens with the cross-axis key and focuses the submenu input** (browser; covered)
   brn-submenu-filter-keyboard.spec.ts: "takes the focus into its input when a key opens it".
7. `menu-373` **closes with the cross-axis close key and returns focus to the trigger** (browser; covered)
   brn-submenu-filter-keyboard.spec.ts: "gives the focus back to its trigger on ...".
8. `menu-374` **hands the cursor back to the submenu input when the open key repeats** (browser; covered)
   brn-submenu-filter-navigation.spec.ts: "takes the focus back when the open key repeats".
9. `menu-375` **keeps the automatic highlight when the keyboard enters a hover-opened submenu** (browser; covered)
   brn-submenu-filter-navigation.spec.ts: "keeps its automatic highlight when a key enters it after the pointer opened it".
10. `menu-376` **moves along the parent list with the main-axis keys** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "leaves the arrow keys along the list to the menu".
11. `menu-377` **closes when the close key arrives while the trigger holds focus** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "closes with the close key on its trigger".
12. `menu-378` **keeps focus in the submenu input when the pointer crosses the trigger again** (browser; covered)
    brn-submenu-filter-pointer.spec.ts: "leaves the focus in the submenu input when it crosses the trigger again".
13. `menu-379` **leaves a key that is neither an axis nor an activation key to the parent** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "leaves Home to the menu".

### filtered submenu trigger navigation

14. `menu-380` **prevents native scrolling when moving along the parent menu** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "takes the native scrolling from those keys".

### closing a filtered submenu from the keyboard

15. `menu-381` **ignores a close key that composes text in the submenu input** (browser; covered)
    brn-submenu-filter-navigation.spec.ts: "stays open for a close key that composes text".
16. `menu-382` **moves a horizontal parent on when a vertical submenu closes on its main-axis key (filterable parent: $parentFilterable, filterable submenu: $submenuFilterable)** (browser; covered)
    brn-submenu-filter-orientation.spec.ts: "closes with the key along the menu, which moves on from its trigger: ...".
17. `menu-383` **does not wrap a filterable parent when closing from its first item (filterable submenu: %s)** (browser; covered)
    brn-submenu-filter-orientation.spec.ts: "leaves the highlight on its trigger when that is the first item: ... submenu".
18. `menu-384` **moves a filterable parent on when a submenu portaled into a shadow root closes** (browser; covered)
    brn-submenu-filter-parts.spec.ts: "closes with the key along a horizontal menu, which moves on".

## MenuGroupLabel.test.tsx

1. `menu-385` **throws when rendered outside Menu.Group or Menu.RadioGroup** (browser; covered)
   brn-menu-errors.spec.ts: "throws when rendered outside Menu.Group or Menu.RadioGroup".

### a11y attributes

2. `menu-386` **is hidden from the accessibility tree by default** (browser; covered)
   parts: "hides a group label from the accessibility tree by default".
3. `menu-387` **allows overriding aria-hidden** (browser; covered)
   parts: "lets a consumer remove aria-hidden from a group label".
4. `menu-388` **should reference the generated id in Group's `aria-labelledby`** (browser; covered)
   brain: "gives items, groups and separators their roles".
5. `menu-389` **should reference the provided id in Group's `aria-labelledby`** (browser; covered)
   parts: "references the provided id in the group's aria-labelledby".
6. `menu-390` **should reference the generated id in RadioGroup's `aria-labelledby`** (browser; covered)
   brain: "gives radio items their role and state inside a labelled group".
7. `menu-391` **should reference the provided id in RadioGroup's `aria-labelledby`** (browser; covered)
   parts: "references the provided id in the radio group's aria-labelledby".
8. `menu-392` **should support GroupLabel when RadioGroup is rendered as Group** (browser; covered)
   parts: "labels a radio group, which is a group, with the generated id of its label".
9. `menu-393` **does not let an older label cleanup clear a newer label** (browser; covered)
   parts: "does not let an older label clear a newer label when it goes".

### prop: render

10. `menu-394` **labels the group with the id of the render element** (browser; covered)
    parts: "labels the group with the id bound on the label host and follows it".
11. `menu-395` **does not reference a missing id when the render element removes it** (browser; covered)
    brn-menu-parts.spec.ts: "does not reference a missing id when the render element removes it". A label with an empty or unset id falls back to its generated id, and a removed label removes the group's `aria-labelledby`.

## MenuGroup.test.tsx

1. `menu-396` **renders a div with the `group` role** (browser; covered)
   brain: "gives items, groups and separators their roles".

## MenuItem.test.tsx

1. `menu-397` **throws when rendered outside Menu.Root** (browser; covered)
   errors: "throws for an item outside a menu".
2. `menu-398` **calls the onClick handler when clicked** (browser; covered)
   brain: "runs the click handler, closes and returns focus to the trigger on a click".
3. `menu-399` **native press focuses a $name item before mouseup and click without hover focus** (browser; covered)
   brn-menu-item-events.spec.ts: "native press focuses a %s before mouseup and click without hover focus".
4. `menu-400` **preserves focus moved by onClick after $press activation** (browser; covered)
   brn-menu-item-events.spec.ts: "preserves focus moved by onClick after %s activation".
5. `menu-401` **does not close the menu when onClick prevents Base UI handler** (browser; covered)
   brn-menu-item-activate.spec.ts: "does not close the menu when onClick prevents Base UI handler". The Angular form of `preventBaseUIHandler` is the item's `activateDetails` output: `cancel()` keeps the menu open.
6. `menu-402` **allows onMouseDown to call preventBaseUIHandler** (react-only: MenuItem.test.tsx:169, calls a method React adds to its synthetic event)
   Two readers agree, and the owner accepted it: the test only asserts that `fireEvent.mouseDown` does not throw when a React `onMouseDown` handler calls `event.preventBaseUIHandler()`; it asserts no DOM, focus or open state. The method exists on Base UI's React event wrapper, which Angular does not have, and the item has no pointer-down handler to prevent.
7. `menu-403` **perf: does not rerender menu items unnecessarily** (browser; covered)
   brn-menu-item-render.spec.ts: "perf: does not rerender menu items unnecessarily".

### prop: closeOnClick

8. `menu-404` **closes the menu when the item is clicked by default** (browser; covered)
   brain: "runs the click handler, closes and returns focus to the trigger on a click".
9. `menu-405` **when `closeOnClick=false` does not close the menu when the item is clicked** (browser; covered)
   brain: "stays open when the item has closeOnClick off".
10. `menu-788` **returns focus to the item when a dialog opened in Strict Mode closes** (browser; react-only: packages/react/src/menu/item/MenuItem.test.tsx:290, renders in React Strict Mode, whose replay mounts, cleans up and remounts the dialog effect. Angular runs no Strict Mode replay. Focus returning to the item from a dialog opened by it is a separate behaviour)
    New upstream in v1.10.0 (#6435). The focus return to the item after a dialog opened from it closes is ours to test; the Strict Mode replay is React's. Closed as react-only, by the owner's decision.
11. `menu-789` **returns focus to the item when a Strict Mode replay focuses a different dialog element** (browser; react-only: packages/react/src/menu/item/MenuItem.test.tsx:331, a React Strict Mode replay of a focus trap effect focuses a different dialog element. Angular runs no Strict Mode replay)
    New upstream in v1.10.0 (#6435). A React Strict Mode replay. Closed as react-only, by the owner's decision.

### disabled state

10. `menu-406` **can be focused but not interacted with when disabled** (browser; covered)
    brain: "can highlight a disabled item but not activate it".
11. `menu-407` **skips a natively disabled item during keyboard navigation** (browser; covered)
    list: "skips a natively disabled item with the arrow keys"; list: "skips a natively disabled last item when ArrowUp wraps" (disabled items with `focusableWhenDisabled` off). Gap: a `fieldset[disabled]` ancestor needs a reactive source and is not detected.

## MenuLinkItem.test.tsx

### rendering links

1. `menu-408` **react-router <Link> activates with Enter and Space** (browser; covered)
   brn-menu-link.spec.ts: "react-router <Link> activates with Enter and Space".
2. `menu-409` **does not navigate when Space is pressed during an active typeahead session** (browser; covered)
   brn-menu-link.spec.ts: "does not navigate when Space is pressed during an active typeahead session".

## MenuList.test.tsx

### <Menu.List />

1. `menu-410` **replays keys from an item that holds real focus and activates on Enter** (browser; covered)
   brn-menu-filter-focus.spec.ts: "replays keys from an item that holds real focus and activates on Enter".
2. `menu-411` **clears the highlight when focus returns to the input from an item** (browser; covered)
   brn-menu-filter-focus.spec.ts: "clears the highlight when focus returns to the input from an item".
3. `menu-412` **keeps the highlight when focus returns to the input with autoHighlight="always"** (browser; covered)
   brn-menu-filter-focus.spec.ts: "keeps the highlight when focus returns to the input with autoHighlight="always"".
4. `menu-413` **keeps virtual focus on the input without making the list tabbable** (browser; covered)
   brn-menu-filter-focus.spec.ts: "keeps virtual focus on the input without making the list tabbable".

### <Menu.List /> › keys on a focused list

5. `menu-414` **replays navigation keys on the input instead of scrolling** (browser; covered)
   brn-menu-filter-focus.spec.ts: "replays navigation keys on the input instead of scrolling".
6. `menu-415` **commits the highlighted item when Enter lands on the list** (browser; covered)
   brn-menu-filter-focus.spec.ts: "commits the highlighted item when Enter lands on the list".
7. `menu-416` **still closes the menu with Escape** (browser; covered)
   brn-menu-filter-focus.spec.ts: "still closes the menu with Escape".
8. `menu-417` **hands typing keys back to the input** (browser; covered)
   brn-menu-filter-focus.spec.ts: "hands typing keys back to the input".

### filterable menu list semantics

9. `menu-418` **reads an item id when navigating to it** (browser; covered)
   brn-menu-filter-item-changes.spec.ts: "points at an item by the id it has when a key gets there".
10. `menu-419` **exposes horizontal navigation on the menu instead of the dialog** (browser; covered)
    brn-menu-filter-focus.spec.ts: "exposes horizontal navigation on the menu instead of the dialog".

### filterable menu list semantics › horizontal list without autoHighlight

11. `menu-420` **enters the results with the vertical arrows after typing** (browser; covered)
    brn-menu-filter-focus.spec.ts: "enters the results with the vertical arrows after typing".
12. `menu-421` **enters the results from the end with ArrowUp** (browser; covered)
    brn-menu-filter-focus.spec.ts: "enters the results from the end with ArrowUp".
13. `menu-422` **highlights the first item when opened from the trigger with ArrowDown** (browser; covered)
    brn-menu-filter-focus.spec.ts: "highlights the first item when opened from the trigger with ArrowDown".

### <Menu.List /> in a plain menu

14. `menu-423` **takes the menu role and label from the popup** (browser; covered)
    brn-menu-list-part.spec.ts: "takes the menu role and label from the popup".
15. `menu-424` **updates the trigger when the open list changes its id** (browser; covered)
    brn-menu-list-part.spec.ts: "updates the trigger when the open list changes its id".
16. `menu-425` **renders the orientation on the list** (browser; covered)
    brn-menu-list-part.spec.ts: "renders the orientation on the list".
17. `menu-426` **navigates the items with the keyboard** (browser; covered)
    brn-menu-list-part.spec.ts: "navigates the items with the keyboard".
18. `menu-427` **focuses the list rather than the presentational popup on a pointer open** (browser; covered)
    brn-menu-list-part.spec.ts: "focuses the list rather than the presentational popup on a pointer open".
19. `menu-428` **does not point an inactive trigger at the list** (browser; covered)
    brn-menu-list-part.spec.ts: "does not point an inactive trigger at the list".
20. `menu-429` **enters the list from the end with ArrowUp after a pointer open without looping** (browser; covered)
    brn-menu-list-part.spec.ts: "enters the list from the end with ArrowUp after a pointer open without looping".

## MenuPopup.test.tsx

1. `menu-430` **throws when rendered outside Menu.Positioner** (browser; covered)
   brn-menu-transition-popup.spec.ts: "throws when rendered outside its portal".
2. `menu-431` **uses an aria-label instead of the trigger label** (browser; covered)
   popup: "uses an aria-label instead of the trigger label".
   A static `aria-label` on `brnMenuPopup` drops the trigger label. Not covered: a bound `[attr.aria-label]`;
   the content reads static attributes only.
3. `menu-432` **uses aria-labelledby from a render element** (browser; covered)
   popup: "uses aria-labelledby from a render element".
   A static `aria-labelledby` on `brnMenuPopup` wins over the trigger label. Not covered: a bound
   `[attr.aria-labelledby]`; the content reads static attributes only.
4. `menu-433` **stops toolbar navigation keys without blocking ordinary key events** (browser; gap)
   Missing: no menu test for this yet.
   Removed upstream in v1.10.0 by 0b6efb0 (#6070); its successor is MenuTrigger.test.tsx "does not move toolbar focus with arrow keys pressed inside the menu but lets other keys through when $name" (`menu-798`).
5. `menu-434` **enters the items at the list boundary when an arrow key leaves custom popup content** (browser; covered)
   popup: "enters the items at the list boundary when an arrow key leaves custom popup content".
6. `menu-435` **moves focus into the items when the boundary item is already highlighted** (browser; covered)
   popup: "moves focus into the items when the boundary item is already highlighted".
7. `menu-436` **moves focus into the items when the last item is already highlighted** (browser; covered)
   popup: "moves focus into the items when the last item is already highlighted".
8. `menu-437` **does not move focus behind a modal dialog to $name when an item hides the menu trigger** (browser; covered)
   brn-menu-transition-popup.spec.ts: "does not move focus behind a modal dialog to its trigger (live region %s) when an item hides the menu trigger".
9. `menu-438` **keeps focus on an input that autofocuses when the trigger is hidden as the menu closes** (browser; covered)
   popup: "keeps focus on an input that autofocuses when the trigger is hidden as the menu closes".

### prop: finalFocus

10. `menu-439` **receives the interaction type of the item press that closed the menu** (browser; gap)
    Missing: no menu test for this yet.
11. `menu-440` **receives the mouse interaction type after a drag-release item selection** (browser; missing feature)
    The menu opens on click, not on mousedown, so there is no press, drag, release selection.

### data-instant

12. `menu-441` **is absent when the menu is opened with a mouse click** (browser; covered)
    popup: "is absent when the menu is opened with a mouse click".
13. `menu-442` **is "click" when the menu is opened with an arrow key** (browser; covered)
    popup: 'is "click" when the menu is opened with an arrow key'.
14. `menu-443` **is "click" when a submenu is opened with an arrow key** (browser; covered)
    popup: 'is "click" when a submenu is opened with an arrow key'.
15. `menu-444` **is "dismiss" when a submenu is closed with an arrow key** (browser; covered)
    brn-menu-instant-close.spec.ts: "is "dismiss" when a submenu is closed with an arrow key".
    ArrowLeft closes a submenu with a close-press of reason `list-navigation`, which the press-popup rule
    maps to `dismiss`, as Base UI's getPressPopupInstantType does.

## MenuPopupEnterTransition.test.tsx

1. `menu-445` **plays the enter transition for a submenu that is open when its parent opens** (browser; covered)
   brn-menu-initial-open.spec.ts: "plays the enter transition for a submenu that is open when its parent opens". The overlay tree no longer reports focus that lands on an ancestor's popup or trigger as a focus-out (Base UI's FloatingFocusManager ancestor check), and the submenu's popover opens with `parts-settled-entering` while its parent enters.
2. `menu-446` **plays the enter transition for a controlled-open submenu when its parent opens** (browser; covered)
   brn-menu-transition-enter.spec.ts: "plays the enter transition for a controlled-open submenu when its parent opens".
3. `menu-447` **does not play the enter transition for a menu that is open on the first render** (browser; covered)
   brn-menu-initial-open.spec.ts: "does not play the enter transition for a menu that is open on the first render". A defaultOpen popover opens on `parts-settled` without entering, as Base UI's `useTransitionStatus` starts with `mounted = open`.
4. `menu-448` **does not play the enter transition for a submenu inside a menu that is open on the first render** (browser; covered)
   brn-menu-initial-open.spec.ts: "does not play the enter transition for a submenu inside a menu that is open on the first render".
5. `menu-449` **does not play the enter transition for a submenu when the parent popup is kept mounted** (browser; covered)
   brn-menu-initial-open.spec.ts: "does not play the enter transition for a submenu when the parent popup is kept mounted". As in Base UI the submenu is open from page load; its trigger has no box, so the positioner gets `data-anchor-hidden`, as in Base UI (its hide middleware treats an all-zero anchor rect as hidden; floating-ui's `hide()` already does for it here). The submenu opens without entering because its parent is not entering when it is created. The unstyled popup still sits at (0,0); the test hides `[data-anchor-hidden]` as the helm layer does, because its click hit-tests where user-event does not.
6. `menu-450` **plays the enter transition for a submenu opened by the user** (browser; covered)
   brn-menu-transition-enter.spec.ts: "plays the enter transition for a submenu opened by the user".
7. `menu-451` **plays the enter transition for a submenu whose parent opened instantly** (browser; covered)
   brn-menu-transition-enter.spec.ts: "plays the enter transition for a submenu whose parent opened instantly". A menu's initial focus is its popup, as Base UI's `initialFocus` returns the list element and never the first tabbable; before, the keyboard open focused the open submenu's trigger (its `tabindex` is 0) on the way to the first item, and that move closed the submenu with `focus-out`.
8. `menu-452` **marks an initially open submenu as instant when its parent opened instantly** (browser; covered)
   brn-menu-transition-enter.spec.ts: "marks an initially open submenu as instant when its parent opened instantly".
9. `menu-453` **marks a submenu that mounts with `open` set as instant when its parent opened instantly** (browser; covered)
   brn-menu-transition-enter.spec.ts: "marks a submenu that mounts with `open` set as instant when its parent opened instantly".
10. `menu-454` **clears the inherited instant type after the initial open** (browser; covered)
    brn-menu-transition-enter.spec.ts: "clears the inherited instant type after the initial open".
11. `menu-455` **clears the inherited instant type when a controlled close interrupts the entry** (browser; covered)
    brn-menu-transition-enter.spec.ts: "clears the inherited instant type when a controlled close interrupts the entry".
12. `menu-456` **clears the inherited instant type when the popup is not initially rendered** (browser; covered)
    brn-menu-transition-enter.spec.ts: "clears the inherited instant type when the popup is not initially rendered".
13. `menu-457` **does not mark a closed submenu as instant when it is later opened programmatically** (browser; covered)
    brn-menu-transition-enter.spec.ts: "does not mark a closed submenu as instant when it is later opened programmatically".

## MenuPopupTransitionState.test.tsx

1. `menu-458` **starts each opening once (controlled=$controlled, keepMounted=$keepMounted, defaultOpen=$defaultOpen, ancestorContainer=$ancestorContainer)** (browser; covered)
   brn-menu-transition-cycles.spec.ts: "starts each opening once" (16 cases).

## MenuPortal.test.tsx

### prop: container

1. `menu-459` **mounts and focuses an initially open menu inside an ancestor ref (controlled=$controlled, keepMounted=$keepMounted)** (browser; covered)
   portal: "mounts and focuses an initially open menu inside an ancestor ref (controlled=$controlled, keepMounted=$keepMounted)".
2. `menu-460` **keeps a closed menu inside an ancestor ref when opening** (browser; covered)
   portal: "keeps a closed menu inside an ancestor ref when opening".

### prop: id

1. `menu-792` **points the aria-owns relationship at the portal with that id** (browser; gap)
   New upstream in v1.10.0 (#6488, from FloatingPortal). A portal with an `id` is the element the trigger's `aria-owns` names.

### prop: render

1. `menu-793` **points aria-owns only at an id that the rendered portal $name** (browser; gap)
   New upstream in v1.10.0 (#6488). `aria-owns` names an id only when the rendered portal element has it. Spartan has no render prop for the portal: a missing-feature candidate for the owner, in the total until then.

## MenuPositioner.test.tsx

1. `menu-461` **throws when rendered outside Menu.Portal** (browser; covered)
   brn-menu-position-outlet.spec.ts: "throws when rendered outside Menu.Portal".
2. `menu-462` **enables lazy flipping for a filter menu** (browser; gap)
   Missing: no menu test for this yet.

### collision avoidance

3. `menu-463` **uses the dropdown default for a context menu** (browser; covered)
   brn-menu-position-collision.spec.ts: "uses the dropdown default for a context menu".
4. `menu-464` **uses the dropdown default for a menubar menu** (browser; covered)
   brn-menu-position-collision.spec.ts: "uses the dropdown default for a menubar menu".
5. `menu-465` **uses the popup default for a submenu** (browser; covered)
   submenu collision: "uses the popup default for a submenu".
   Base UI spies on its positioning hook; the menu test checks the effect: a submenu too wide for both
   inline sides falls back to `bottom`. `brnSubmenu` defaults `fallbackAxisSide` to `end`.
6. `menu-466` **uses the collisionAvoidance prop over the default** (browser; covered)
   submenu collision: "uses the collisionAvoidance prop over the default".
   `sideCollision`, `alignCollision` and `fallbackAxisSide` are inputs of `brnMenu` and `brnSubmenu`:
   Base UI's `collisionAvoidance` object, split as in the popover.

7. `menu-467` **leaves lazy flipping off for a plain menu** (browser; covered)
   brn-menu-position-collision.spec.ts: "leaves lazy flipping off for a plain menu".

### layout viewport

8. `menu-468` **uses the layout viewport for a root context menu** (browser; gap)
   Missing: no menu test for this yet.
9. `menu-469` **disables cross-axis shifting when side collision avoidance is flip** (browser; gap)
   Missing: no menu test for this yet.
10. `menu-470` **preserves explicit context-menu placement and offsets** (browser; covered)
    brn-menu-position-collision.spec.ts: "preserves explicit context-menu placement and offsets".
11. `menu-471` **uses the visual viewport for a context menu submenu** (browser; gap)
    Missing: no menu test for this yet.

12. `menu-472` **closes an open submenu with a sibling reason when its controlled parent closes** (browser; covered)
    brn-menu-parent-close.spec.ts: "closes an open submenu with a sibling reason when its controlled parent closes". A parent tells the children it releases whether its close was asked or made unasked by its open input (`parent-released.release`); a pinned child released by an unasked close closes as `sibling-open`, as Base UI `MenuPositioner` `onParentClose` does (`details.reason ?? REASONS.siblingOpen`). Difference recorded: after an asked close Base UI hands the parent's reason to the child; spartan keeps `none` there (popover-next nesting tests expect it), and a hover-opened child still closes as `trigger-hover`.

### prop: anchor

13. `menu-473` **should be placed near the specified element when a ref is passed** (browser; covered)
    anchor: "should be placed near the specified element when a ref is passed".
14. `menu-474` **should be placed near the specified element when an element is passed** (browser; covered)
    anchor: "should be placed near the specified element when an element is passed".
15. `menu-475` **should be placed near the specified element when a function returning an element is passed** (browser; gap)
    Missing: no menu test for this yet.
16. `menu-476` **should be placed at the specified position** (browser; covered)
    anchor: "should be placed at the specified position".
17. `menu-477` **should accept a non-memoized function as an anchor** (browser; gap)
    Missing: no menu test for this yet.
18. `menu-478` **should react to the anchor changing from a ref to undefined and back** (browser; covered)
    anchor: "should react to the anchor changing from a ref to undefined and back".

### prop: keepMounted

19. `menu-479` **when keepMounted=true, should keep the content mounted when closed** (browser; covered)
    brain: "stays in the page while closed".
20. `menu-480` **when keepMounted=false, should unmount the content when closed** (browser; covered)
    brain: "starts without a highlight when the pointer reopens it after Escape, and is removed while closed".

### Menubar parent

21. `menu-481` **uses bottom as the default side when the menubar is horizontal** (browser; covered)
    brn-menu-position-collision.spec.ts: "uses bottom as the default side when the menubar is horizontal".
22. `menu-482` **uses inline-end as the default side when the menubar is vertical** (browser; shared menubar:mb-38)
    The menu of a vertical menubar asks the engine for `inline-end`, as Base UI's `MenuPositioner` does, and reports `data-side="inline-end"`; submenus default to it too. menubar: "opens a menu of a vertical $dir bar with $openKey, beside its trigger, and closes it with the opposite key" checks the side and that the menu is on the right in LTR and on the left in RTL.

### nodeOpenChange across popup families

23. `menu-483` **fires while the positioner is mounted for a menu nested in a popover** (browser; gap)
    Missing: no menu test for this yet.
24. `menu-484` **fires while the positioner is mounted for a menu with a popover nested in it** (browser; gap)
    Missing: no menu test for this yet.

25. `menu-485` **closes an open submenu with imperativeAction when the parent closes through actionsRef** (browser; missing feature)
    Needs `preventUnmountOnClose()` / `actionsRef`.

## MenuRadioGroup.test.tsx

1. `menu-486` **renders a div with the `group` role** (browser; covered)
   parts: "renders a radio group as a group".

## MenuRadioItemIndicator.test.tsx

1. `menu-487` **throws when rendered outside Menu.RadioItem** (browser; covered)
   errors: "throws for a radio item indicator outside a radio item".
2. `menu-488` **should remove the indicator when there is no exit animation defined** (browser; covered)
   brn-menu-item-indicators.spec.ts: "should remove the indicator when there is no exit animation defined".
3. `menu-489` **should remove the indicator when the animation finishes** (browser; covered)
   brn-menu-item-indicators.spec.ts: "should remove the indicator when the animation finishes".
4. `menu-490` **keeps the indicator mounted to play its exit animation when unchecked without keepMounted** (browser; covered)
   brn-menu-item-indicators.spec.ts: "keeps the indicator mounted to play its exit animation when unchecked without keepMounted".

## MenuRadioItem.test.tsx

1. `menu-491` **throws when rendered outside Menu.RadioGroup** (browser; covered)
   errors: "throws for a radio item outside a radio group".
2. `menu-492` **perf: does not rerender menu items unnecessarily** (browser; covered)
   brn-menu-item-render.spec.ts: "perf: does not rerender menu items unnecessarily".

### state management

3. `menu-493` **adds the state and ARIA attributes when selected** (browser; covered)
   brain: "gives radio items their role and state inside a labelled group".
4. `menu-494` **selects the item when $key is pressed** (browser; covered)
   composition: "selects the highlighted radio item with %s and keeps the menu open".
5. `menu-495` **does not select when Space is pressed during an active typeahead session** (browser; covered)
   composition: "does not select a radio item or toggle a checkbox item with Space while typing".
6. `menu-496` **calls `onValueChange` when the item is clicked** (browser; covered)
   brain: "selects a radio item on a click and keeps the menu open".
7. `menu-497` **does not select when `onValueChange` cancels the event** (browser; covered)
   brn-menu-item-events.spec.ts: "does not select when `onValueChange` cancels the event".
8. `menu-498` **keeps the state when closed and reopened** (browser; covered)
   brain: "starts from the default, toggles on each click and keeps the state across close and reopen".

### prop: closeOnClick

9. `menu-499` **when `closeOnClick=true`, closes the menu when the item is clicked** (browser; covered)
   composition: "closes the menu when a radio item with closeOnClick is clicked".
10. `menu-500` **does not close the menu when the item is clicked by default** (browser; covered)
    brain: "selects a radio item on a click and keeps the menu open".

### prop: focusableWhenDisabled

11. `menu-501` **can be focused but not interacted with when a radio group is disabled** (browser; covered)
    brain: "does not select a disabled radio item, or any item of a disabled group".

12. `menu-502` **can be focused but not interacted with when individual items are disabled** (browser; covered)
    brain: "does not select a disabled radio item, or any item of a disabled group".

## MenuRoot.detached-triggers.test.tsx

### multiple detached triggers

1. `menu-503` **does not apply the trigger-change instant to a hover close after switching triggers** (browser; covered)
   brn-menu-handle-instant.spec.ts: "does not apply the trigger-change instant to a hover close after switching triggers".
2. `menu-504` **does not restore the trigger-change instant when a controlled close commits late** (browser; covered)
   brn-menu-handle-instant.spec.ts: "does not restore the trigger-change instant when a controlled close commits late".
3. `menu-505` **does not restore the trigger-change instant after a hover close has started** (browser; covered)
   brn-menu-handle-instant.spec.ts: "does not restore the trigger-change instant after a hover close has started".

### prop: disabled

1. `menu-794` **reads its own root, not an enclosing Menu.Root** (browser; covered)
   brn-menu-handle-triggers.spec.ts: "reads its own root, not an enclosing BrnMenu".
   New upstream in v1.10.0 (#6465). A detached trigger of a menu nested in another menu reads the disabled state of its own root.

### nested menus › with $mode triggers

4. `menu-506` **supports keyboard navigation regardless of which trigger opened the menu** (browser; covered)
   brn-menu-handle-nested.spec.ts: "supports keyboard navigation regardless of which trigger opened the menu", for contained and detached triggers.
5. `menu-507` **opens a submenu on click when hover is disabled** (browser; covered)
   brn-menu-handle-nested.spec.ts: "opens a submenu on click when hover is disabled", for contained and detached triggers.
6. `menu-508` **closes every level when clicking outside the deepest submenu** (browser; covered)
   brn-menu-handle-nested.spec.ts: "closes every level when clicking outside the deepest submenu", for contained and detached triggers.
7. `menu-509` **selects nested items with click, drag, release** (browser; missing feature)
   Menu triggers sit inside the menu; no handle for triggers outside it yet.

### controlled open and triggerId fed from the change details, while StoreInspector serializes the store

8. `menu-510` **opens from each trigger, an item, and both external buttons** (browser; missing feature)
   Menu triggers sit inside the menu; no handle for triggers outside it yet.

### triggers in different popovers

9. `menu-511` **places the menu under the node of the popover that holds its active trigger** (browser; missing feature)
   Menu triggers sit inside the menu; no handle for triggers outside it yet.
10. `menu-512` **closes the whole menu from a submenu item after the menu moved to another popover** (browser; missing feature)
    Menu triggers sit inside the menu; no handle for triggers outside it yet.

## MenuRoot.triggerless.test.tsx

### %s

1. `menu-513` **keeps nested Escape and focus local, keepMounted=%s** (browser; covered)
   brn-menu-triggerless.spec.ts: "keeps a nested Escape and focus inside the menu, with keepMounted %s".

2. `menu-514` **supports an external anchor across reopen, keepMounted=%s** (browser; covered)
   brn-menu-triggerless.spec.ts: "opens at an external anchor, closes from a nested item and opens again, with keepMounted %s".
3. `menu-515` **closes a sibling submenu without closing the root on %s** (browser; covered)
   brn-menu-triggerless-siblings.spec.ts: "closes a sibling submenu without closing the root on %s". It asserts the one reason `sibling-open` on click and on hover, where upstream also accepts `trigger-hover` on hover. The menu model records the item under the last free pointer move (`motion.over`); when that item takes the highlight, `items-unhighlighted` carries the cause `pointer-on-sibling` (else `moved-away`) on to `trigger-unhighlighted`, so the reason is decided once. As in Base UI `MenuPositioner` `onItemHover`, an open sibling closes as `sibling-open`: at once with a close delay of 0, otherwise after the close delay (the `hover-close` timer of the leaving phase), and a close already under way is not restarted and keeps its reason (a hover close stays `trigger-hover`). A pinned submenu leaving for a sibling remembers its pin (`pinned-by-press` or `pinned-by-program`) and is pinned again when the pointer comes back before the delay ends, as Base UI clears the pending close. Difference recorded: the cause travels with the highlight, so an item the pointer moves onto that takes no focus (natively disabled without `focusableWhenDisabled`) does not close an open sibling, where Base UI's `onMouseMove` reports every item. A submenu trigger turns its close delay into the release timing with `brnReleaseTimingOf` (0 is a release now), for a sibling close and for a plain lost highlight alike, so a hover-opened submenu that loses the highlight with a close delay of 0 now closes at once instead of after a 0 ms timer.
4. `menu-516` **keeps an initially open submenu attached to the root** (browser; covered)
   brn-menu-triggerless.spec.ts: "keeps an initially open submenu attached to the root".
5. `menu-517` **keeps one tree node for the menu when a real trigger renders $name** (browser; gap)
   Missing: a menu opened with `[open]` and an `[anchor]`, without a trigger.

## MenuSubmenuTrigger.screenReaderPress.test.tsx

1. `menu-518` **toggles the submenu on repeated screen reader activation with the default `openOnHover`** (browser; covered)
   brn-submenu-trigger-press.spec.ts: "toggles the submenu on repeated screen reader activation with the default openOnHover".
2. `menu-519` **does not close the submenu on the trailing click of a screen reader press with `openOnHover={false}`** (browser; covered)
   brn-submenu-trigger-press.spec.ts: "does not close the submenu on the trailing click of a screen reader press with openOnHover off [menu-519]". As Base UI's useClick (useClick.ts:128-200): the submenu trigger handles a screen reader press at its pointerdown, and the trigger cell marks the press so the click that follows it is consumed.
3. `menu-520` **opens on a screen reader press without waiting a frame** (browser; covered)
   brn-submenu-trigger-press.spec.ts: "opens on a screen reader press without waiting a frame [menu-520]". The submenu opens in the pointerdown handler, synchronously, after focusing its trigger.
4. `menu-521` **reports the trigger, not a pressed descendant, as the opener** (browser; covered)
   brn-submenu-trigger-press.spec.ts: "names the submenu trigger, not the pressed icon inside it, as the opener of a screen reader press".
5. `menu-522` **ignores an ordinary mouse press with the default `openOnHover`** (browser; covered)
   brn-submenu-trigger-press.spec.ts: "ignores an ordinary mouse press with the default openOnHover". A submenu trigger that opens on hover ignores a mouse or pen press, open or closed, as Base UI `MenuSubmenuTrigger` passes `ignoreMouse: openOnHover` and `stickIfOpen: openOnHover` to `useClick` (MenuSubmenuTrigger.tsx:176-187); it no longer reports the click as a hover with no delay. Touch, keyboard and screen reader presses still toggle.
6. `menu-523` **opens a filterable submenu from a filterable parent and focuses its input** (browser; covered)
   brn-submenu-filter-press.spec.ts: "focuses the input after the press of a screen reader".
7. `menu-524` **keeps focus in a kept-mounted filterable submenu opened by a screen reader press** (browser; covered)
   brn-submenu-filter-kept.spec.ts: "keeps the focus after the press of a screen reader opened it".

## MenuSubmenuTrigger.test.tsx

1. `menu-525` **keeps a hover-opened submenu open when pressing %s** (browser; covered)
   brn-submenu-trigger-press.spec.ts: "keeps a submenu that the pointer opened open when %s is pressed on its trigger".
2. `menu-526` **closes a touch-opened submenu on a second tap** (browser; covered)
   brn-submenu-trigger-press.spec.ts: "closes a submenu that a tap opened on a second tap and keeps its menu open".
3. `menu-527` **keeps a submenu open on direct trigger focus but closes it on guard return** (browser; covered)
   submenu: Base UI returns through its inside focus guard; this port returns with Shift+Tab, as spartan has no guards.
4. `menu-528` **closes a submenu when its focus guard is in a shadow-root portal** (browser; gap)
   Missing: no menu test for this yet.
5. `menu-529` **follows a submenu trigger id change** (browser; covered)
   brn-submenu-trigger-press.spec.ts: "moves the registration of the submenu trigger to its new id".
6. `menu-530` **throws when rendered outside Menu.SubmenuRoot** (browser; covered)
   errors: "throws for a submenu trigger outside a submenu".
7. `menu-531` **throws when Menu.SubmenuRoot is rendered outside a menu** (browser; covered)
   errors: "throws for a submenu outside a menu".
8. `menu-532` **opens the submenu with $openKey and highlights a single item in $direction direction** (browser; covered)
   submenu: "opens the submenu in %s with %s and highlights a single item".
9. `menu-533` **sets tabIndex to 0 on the submenu trigger after opening the submenu with a keydown event** (browser; covered)
   brn-submenu-trigger-press.spec.ts: "puts the submenu trigger in the tab order once ArrowRight opened its submenu".
10. `menu-534` **uses the label prop for text navigation** (browser; covered)
    submenu: "uses the label input of a submenu trigger for text navigation".

11. `menu-795` **does not open under a pointer resting over it after a keyboard open, until the pointer moves** (browser; covered)
    brn-submenu-trigger-rest.spec.ts: "does not open under a pointer resting over it after a keyboard open, until the pointer moves".
    New upstream in v1.10.0 (#6488, from FloatingFocusManager). A submenu trigger under a resting pointer does not open the submenu after the parent was opened with the keyboard, until the pointer moves.

### prop: disabled

11. `menu-535` **should render with disabled attributes when disabled prop is set** (browser; covered)
    parts: "renders a disabled submenu trigger with the disabled attributes".
12. `menu-536` **does not open on hover when disabled** (browser; covered)
    submenu: "does not open from a disabled trigger".
13. `menu-537` **should warn when a disabled element is detected via render prop with JSX element** (browser; gap)
    Not ported: spartan has no render prop, but a `brnMenuItem` placed on a natively disabled element could warn in the same way; there is no such warning or test yet.
14. `menu-538` **warns without an owner stack when React cannot provide one** (browser; not applicable)
    Not applicable: about React's owner stack in a development warning.

## MenuSubmenuTrigger.voiceOver.test.tsx

1. `menu-539` **omits the expanded state when the submenu is opened with ArrowRight** (browser; covered)
   brn-submenu-voice-over.spec.ts: "is left out on a Mac when ArrowRight opens the submenu, so VoiceOver reads the item".
2. `menu-540` **omits the expanded state when the submenu is opened with Enter** (browser; covered)
   brn-submenu-voice-over.spec.ts: "is left out on an iPhone when Enter opens the submenu".
3. `menu-541` **keeps the expanded state when the submenu is opened with a pointer** (browser; covered)
   brn-submenu-voice-over.spec.ts: "stays on a Mac when a pointer opens the submenu".

## MenuTrigger.test.tsx

1. `menu-542` **throws without Menu.Root or a handle** (browser; covered)
   errors: "throws for a trigger outside a menu".

### tabbing backward from the open trigger

2. `menu-543` **focuses the preceding element when modal=%s** (browser; covered)
   brn-menu-trigger-keys.spec.ts: "moves focus to the element before the open trigger on Shift+Tab and closes, modal=%s".

### prop: disabled

3. `menu-544` **should render a disabled button** (browser; covered)
   parts: "renders a disabled trigger as a disabled button".
4. `menu-545` **should not open the menu when clicked** (browser; covered)
   brain: "does not open from a disabled trigger".

5. `menu-546` **removes the hover mouseup listener when unmounted before mouseup** (browser; covered)
   brn-menu-trigger-destroyed.spec.ts: "stops listening for the mouseup of its page once it is gone".
6. `menu-547` **a hover-opened menu in a shadow root $name** (browser; covered)
   brn-menu-trigger-shadow-release.spec.ts: "a hover-opened menu in a shadow root $name".
   The trigger that opened the menu by hover sends press-released-outside for a document mouseup outside
   it and outside the menu tree (composedPath), which closes with cancel-open as Base UI does
   (MenuTrigger.tsx:120-150 and 152-164 at v1.10.0: armed by the hover open, no press origin).

### keyboard navigation

7. `menu-548` **opens the menu when pressing $key on a $buttonType button** (browser; covered)
   brn-menu-trigger-keys.spec.ts: "opens the menu when $key is pressed on a $buttonType trigger".

### style hooks

8. `menu-549` **should have the data-popup-open and data-pressed attributes when open** (browser; covered)
   brn-menu-trigger-state.spec.ts: "marks the trigger with data-popup-open and data-pressed while open".
9. `menu-550` **keeps the data-popup-open attribute and handle.isOpen when a controlled close is vetoed** (browser; covered)
   brn-menu-trigger-state.spec.ts: "stays open, with data-popup-open on the trigger, when a controlled close is refused".

### impatient clicks with `openOnHover=true`

10. `menu-551` **does not close the menu if the user clicks too quickly** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "does not close the menu if the user clicks too quickly".
11. `menu-552` **closes the menu if the user clicks patiently** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "closes the menu if the user clicks patiently".
12. `menu-553` **sticks if the user clicks impatiently** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "sticks if the user clicks impatiently".
13. `menu-554` **sticks when clicked before the hover delay completes** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "sticks when clicked before the hover delay completes".
14. `menu-555` **should keep the menu open when re-hovered and clicked within the patient threshold** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "should keep the menu open when re-hovered and clicked within the patient threshold".

15. `menu-556` **keeps a hover-opened menu open when mouseup lands outside the trigger DOM but within its bounds** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "keeps a hover-opened menu open when mouseup lands outside the trigger DOM but within its bounds".

### preventBaseUIHandler

16. `menu-557` **prevents opening the menu with a mouse when `preventBaseUIHandler` is called in onMouseDown** (browser; covered)
    brn-menu-open-reason.spec.ts: "does not open from a mouse click when the open is refused".
17. `menu-558` **prevents opening the menu with keyboard when `preventBaseUIHandler` is called in onClick** (browser; covered)
    brn-menu-trigger-state.spec.ts: "does not open from the keyboard when a click handler refuses the open".

18. `menu-559` **does not have role prop inside a Popover** (browser; covered)
    brn-menu-trigger-state.spec.ts: "has no role on a native button inside a popover".
19. `menu-560` **has a role prop inside a Popover when not a native button** (browser; covered)
    brn-menu-trigger-state.spec.ts: "has the button role inside a popover when it is not a native button".
20. `menu-796` **allows a composed menubar trigger to prevent a press without losing its tab stop** (browser; gap)
    New upstream in v1.10.0 (#6550). A menubar trigger whose press is prevented keeps its roving tab stop.
21. `menu-797` **does not move toggle group focus with arrow keys pressed inside the menu** (browser; covered)
    brn-menu-trigger-toggle-group.spec.ts: "does not move toggle group focus with arrow keys pressed inside the menu".
    New upstream in v1.10.0 (#6070). A trigger inside a toggle group: arrow keys pressed in the open menu do not reach the group's roving focus.
22. `menu-798` **does not move toolbar focus with arrow keys pressed inside the menu but lets other keys through when $name** (browser; covered)
    brn-menu-trigger-toolbar.spec.ts: "keeps the arrow keys of a menu portaled ... it from moving its focus". With the popup outside the toolbar no key reaches the parent at all, because the page has no React tree to pass it on; Base UI passes F1.

## Shared suite: popupConformanceTests

Called from MenuRoot.test.tsx with click triggers and `role="menu"`.

### controlled mode

3. `menu-563` **opens the popup with the `open` prop** (model; shared conformance-4)
4. `menu-564` **reports every close request while `open={true}` keeps the popup open** (model; shared conformance-5)

### prop: defaultOpen

5. `menu-565` **opens initially and remains uncontrolled** (model; shared conformance-6)
6. `menu-566` **is ignored when `open={false}` is passed** (browser; covered)
   popup conformance: "is ignored when `open={false}` is passed".
7. `menu-567` **is ignored when `open={true}` is passed, so Escape cannot close** (browser; covered)
   popup conformance: "is ignored when `open={true}` is passed, so Escape cannot close".

### prop: onOpenChange

8. `menu-568` **is called with the new open state and the change details** (browser; shared popover:conformance-9)
   `openChange` and `openChangeDetails` are the outputs of the popover the menu hosts.
9. `menu-569` **keeps the popup closed when the open change is canceled** (browser; covered)
   popup conformance: "keeps the popup closed when the open change is canceled".
10. `menu-570` **is not called when the `close` action is called while closed** (model; shared conformance-11)
11. `menu-571` **is not called when the `close` action is called after the `open` prop opened and closed the popup** (model; shared conformance-12)
12. `menu-572` **is called when the `close` action is called while open** (model; shared conformance-13)
13. `menu-573` **cancels a pending hover open when the `close` action is called** (model; shared root-82)
14. `menu-574` **cancels a pending hover open when the `close` action is called while the popup is still mounted** (browser; covered)
    brn-menu-unmount.spec.ts: "cancels a pending hover open when the `close` action is called while the popup is still mounted". The engine keeps a closed popup mounted through preventUnmountOnClose() on the open change details.
15. `menu-575` **reopens a popup that is still mounted once the hover delay ends without a `close` action** (browser; covered)
    brn-menu-unmount.spec.ts: "reopens a popup that is still mounted once the hover delay ends without a `close` action". The engine keeps a closed popup mounted through preventUnmountOnClose() on the open change details.
16. `menu-576` **is not called when the pointer leaves the trigger before the hover delay ends** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "is not called when the pointer leaves the trigger before the hover delay ends".
17. `menu-577` **opens once the hover delay ends without a `close` action** (browser; covered)
    brn-menu-trigger-hover.spec.ts: "opens once the hover delay ends without a `close` action".
18. `menu-578` **closes normally after a canceled close that asked to keep the popup mounted** (browser; covered)
    popup conformance: "closes normally after a canceled close that asked to keep the popup mounted".
19. `menu-579` **keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name** (browser; covered)
    popup conformance: "keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name".

### trigger DOM node

20. `menu-580` **keeps the same node from the first commit through open and close** (browser; covered)
    list: "keeps the same trigger node from the first render through open and close".
21. `menu-581` **keeps the same node when the `id` prop changes** (browser; covered)
    popup conformance: "keeps the same node when the `id` prop changes".
    `brnMenuTrigger` renames its registration when `id` changes, as the popover trigger does.

### trigger DOM node › ARIA attributes

22. `menu-582` **has the ${expectedPopupRole} role on the popup** (browser; covered)
    brain: "gives the menu its role and the name of its trigger".
23. `menu-583` **has the `aria-controls` attribute on the trigger** (browser; covered)
    brain: "marks the trigger as a menu button and points it at the open menu".
24. `menu-584` **opens on trigger click and sets `aria-expanded` on the trigger** (browser; covered)
    brain: "marks the trigger as a menu button and points it at the open menu".
25. `menu-585` **has the `aria-haspopup` attribute on the trigger** (browser; covered)
    brain: "marks the trigger as a menu button and points it at the open menu".
26. `menu-586` **allows a custom `id` prop** (browser; covered)
    popup conformance: "allows a custom `id` prop".

### prop: onOpenChangeComplete

27. `menu-587` **is not called on mount when closed** (browser; shared popover:conformance-24)
    `openChangeComplete` is the output of the popover the menu hosts; the menu content registers through the same parts.
28. `menu-588` **is called on open when there is no enter animation** (browser; covered)
    popup conformance: "is called on open when there is no enter animation".
29. `menu-589` **is called on close when there is no exit animation** (browser; covered)
    popup conformance: "is called on close when there is no exit animation".
30. `menu-590` **is not called on close when onOpenChange prevents unmounting after an await** (browser; covered)
    popup conformance: "is not called on close when onOpenChange prevents unmounting after an await".
31. `menu-591` **is called on open once the enter animation finishes** (browser; shared popover:conformance-28)
    `openChangeComplete` is the output of the popover the menu hosts; the menu content registers through the same parts.
32. `menu-592` **is called on close once the exit animation finishes** (browser; shared popover:conformance-29)
    `openChangeComplete` is the output of the popover the menu hosts; the menu content registers through the same parts.

### animations

33. `menu-593` **removes the popup when there is no exit animation defined** (browser; covered)
    popup conformance: "removes the popup when there is no exit animation defined".
34. `menu-594` **hides the kept-mounted popup once the exit animation finishes** (browser; shared conformance-31)

### touch

1. `menu-799` **opens on a tap on the trigger** (browser; covered)
   brn-menu-popup-touch.spec.ts: "opens on a tap on the trigger".
   New upstream in v1.10.0 in popupConformanceTests.
1. `menu-800` **closes on another tap on the trigger** (browser; covered)
   brn-menu-popup-touch.spec.ts: "closes on another tap on the trigger".
   New upstream in v1.10.0 in popupConformanceTests.
1. `menu-801` **covers the page with a backdrop when a tap opens it** (browser; covered)
   brn-menu-popup-touch.spec.ts: "covers the page with a backdrop when a tap opens it".
   New upstream in v1.10.0 in popupConformanceTests; runs because the menu is modal.

## Shared suite: popupListConformanceTests

Called from MenuRoot.test.tsx: the list behaviour the menu shares with the select and the combobox.

### pointer

1. `menu-595` **highlights and focuses the hovered item** (browser; covered)
   brain: "highlights the item under the pointer and clears it when the pointer leaves the menu".
2. `menu-596` **clears the highlight when the pointer leaves the list without leaving focus on an item** (browser; covered)
   brain: "highlights the item under the pointer and clears it when the pointer leaves the menu".
3. `menu-597` **continues keyboard navigation from the hovered item** (browser; covered)
   brain: "lets the pointer take the highlight after the keyboard, and the arrow keys go on from there".
4. `menu-598` **activates the hovered item with Enter** (browser; covered)
   list: "activates the hovered item with Enter".
5. `menu-599` **lets the pointer take the highlight back after keyboard navigation** (browser; covered)
   brain: "lets the pointer take the highlight after the keyboard, and the arrow keys go on from there".
6. `menu-600` **keeps the highlight when a touch scroll starts on the highlighted item** (browser; covered)
   list: "keeps the highlight when a touch scroll starts on the highlighted item".
7. `menu-601` **keeps the highlight when the pointer moves straight onto content inside another item** (browser; covered)
   list: "keeps the highlight when the pointer moves straight onto content inside another item".
8. `menu-602` **clears the highlight when the pointer leaves an item to outside the document** (browser; covered)
   list: "clears the highlight when the pointer leaves an item to outside the document".
9. `menu-603` **does not activate a disabled item** (browser; covered)
   brain: "can highlight a disabled item but not activate it".
10. `menu-604` **ignores right clicks on the trigger and on items** (browser; covered)
    brain: "ignores a right click on the trigger and on an item".
11. `menu-605` **keeps the keyboard highlight while the list scrolls under a resting pointer** (browser; covered)
    list: "keeps the keyboard highlight while the list scrolls under a resting pointer". The menu ignores a pointer move to the point it holds (model/brn-menu-pointer.ts). A recorded difference: a WebKit list scrolling under a pointer that never moved since the menu opened holds no point, so that first stationary move counts; Base UI drops it by platform (isStationaryWebKitPointer, utils/popups/event.ts:65-70).
12. `menu-606` **does not scroll the list when hovering a partially visible item at either edge** (browser; covered)
    list: "does not scroll the list when hovering a partially visible item at either edge".

### opening

13. `menu-607` **starts without a highlight after a pointer opening** (browser; covered)
    brain: "opens on a click, focuses the menu itself and highlights nothing".
14. `menu-608` **opens on the first item with ArrowDown** (browser; covered)
    brain: "opens with the %s key and highlights the first item".
15. `menu-609` **opens on the last item with ArrowUp** (browser; covered)
    brain: "opens with ArrowUp and highlights the last item".
16. `menu-610` **scrolls the last item into view when opening with ArrowUp** (browser; covered)
    list: "scrolls the last item into view when opening with ArrowUp".
17. `menu-611` **opens past a disabled first item** (browser; covered)
    list: "opens past a disabled first item".
18. `menu-612` **opens with %s without activating an item** (browser; covered)
    list: "opens with %s without activating an item".
19. `menu-613` **starts fresh when reopened after Escape** (browser; covered)
    brain: "starts without a highlight when the pointer reopens it after Escape, and is removed while closed".
20. `menu-614` **opens on the selected item with %s** (browser; not applicable)
    Not applicable: popupListConformanceTests runs this only for selectable lists; Base UI's menu calls it without `selectable`, so it never runs for a menu.
21. `menu-615` **marks only the selected item as selected** (browser; not applicable)
    Not applicable: popupListConformanceTests runs this only for selectable lists; Base UI's menu calls it without `selectable`, so it never runs for a menu.
22. `menu-616` **reveals and highlights the selected item when opening** (browser; not applicable)
    Not applicable: popupListConformanceTests runs this only for selectable lists; Base UI's menu calls it without `selectable`, so it never runs for a menu.

### keyboard

23. `menu-617` **moves the highlight one item at a time with the arrow keys** (browser; covered)
    brain: "moves the highlight with the arrow keys, disabled items included".
24. `menu-618` **moves focus along with the highlight** (browser; covered)
    brain: "moves the highlight with the arrow keys, disabled items included".
25. `menu-619` **activates the highlighted item once with %s** (browser; covered)
    brain: "activates a native button item once per key press".
26. `menu-620` **does not submit a surrounding form** (browser; covered)
    list: "does not submit a surrounding form".
27. `menu-621` **stops on a disabled item while navigating** (browser; covered)
    brain: "moves the highlight with the arrow keys, disabled items included".
28. `menu-622` **moves the highlight to the last and first items with End and Home** (browser; covered)
    brain: "jumps with Home and End".
29. `menu-623` **scrolls the last and first items into view with End and Home** (browser; covered)
    list: "scrolls the last and first items into view with End and Home".
30. `menu-624` **moves to disabled ends with End and Home** (browser; covered)
    list: "moves to disabled ends with End and Home".
31. `menu-625` **scrolls the highlighted item into view in both directions, only as far as needed** (browser; covered)
    list: "scrolls the highlighted item into view in both directions, only as far as needed". Arrow moves and typeahead matches focus with preventScroll and scroll the popup list to the nearest edge (focus-item `reveal`), as Base UI does (useListNavigation.ts:316-351: focus with preventScroll, then scrollIntoView block and inline nearest outside pointer modality); a plain focus() scrolled 60px in Firefox. A recorded difference: Base UI's scrollIntoView also scrolls the ancestors of the popup, while brnRevealInList scrolls only the popup list, which is the scroll container.
32. `menu-626` **reveals an item reached by typing its label** (browser; covered)
    list: "reveals an item reached by typing its label".
33. `menu-627` **starts a new typeahead search after a pause** (unit; covered)
    typeahead: "starts a new search once the reset time has passed".
34. `menu-628` **prevents the default scrolling of navigation keys** (browser; covered)
    brain: "cancels the default action of the navigation keys and of a typed letter, but not of a letter with Ctrl".

### list boundaries

35. `menu-629` **${pastEndVerb} past the first item** (browser; covered)
    brain: "wraps around at the ends". brain: "stops at the ends when loopFocus is off".
36. `menu-630` **${pastEndVerb} past the last item** (browser; covered)
    brain: "wraps around at the ends". brain: "stops at the ends when loopFocus is off".
37. `menu-631` **scrolls the first item into view when wrapping past the last item** (browser; covered)
    list: "scrolls the first item into view when wrapping past the last item".
38. `menu-632` **keeps a single item reachable** (browser; covered)
    list: "keeps a single item reachable".
39. `menu-633` **opens and handles keys without losing focus when the list is empty** (browser; covered)
    list: "opens and handles keys without losing focus when the list is empty".
40. `menu-634` **does not activate anything when every item is disabled** (browser; covered)
    list: "does not activate anything when every item is disabled".

### dismissal

41. `menu-635` **closes on Escape without committing, and keeps focus on the trigger** (browser; covered)
    brain: "closes on Escape and returns focus to the trigger".
42. `menu-636` **closes on Tab without committing, and moves focus past the trigger** (browser; covered)
    brain: "closes on Tab and moves focus to the element after the trigger".
43. `menu-637` **closes on Shift+Tab without committing, and moves focus to the element before the popup** (browser; covered)
    list: "closes on Shift+Tab without committing, and moves focus to the trigger".
44. `menu-638` **closes on an outside press without committing** (browser; covered)
    brain: "closes on a press outside". The press lands on a non-focusable element, as Base UI's lands on the body; a press on a focusable one closes with `focus-out` (popover root-41).
45. `menu-639` **closes on a real outside click ${modal ? 'that the page underneath does not receive' : 'that reaches the page underneath'}** (browser; covered)
    list: "closes on a real outside click that the page underneath does not receive".
46. `menu-640` **closes when the trigger is clicked again** (browser; covered)
    brain: "closes again on a second click of the trigger".
47. `menu-641` **closes only itself on Escape inside a dialog** (browser; covered)
    e2e: "Escape and an item click close the menu and leave the dialog open".

## Shared suite: detachedTriggersConformanceTests

Called from MenuRoot.detached-triggers.test.tsx.

### $mode triggers › multiple triggers

1. `menu-642` **opens with any trigger on $interaction and marks only that trigger as active** (browser; covered)
   brn-menu-handle-triggers.spec.ts: "opens with any trigger on click and marks only that trigger as active".
2. `menu-643` **sets the payload of the active trigger and renders content based on it** (browser; covered)
   brn-menu-handle-triggers.spec.ts: "sets the payload of the active trigger and renders content based on it".
3. `menu-644` **reports the trigger the popup was opened from for an Escape close** (browser; covered)
   brn-menu-handle-triggers.spec.ts: "reports the trigger the popup was opened from for an Escape close".
4. `menu-645` **reports no trigger for a close once the trigger the popup was opened from has unmounted** (browser; covered)
   brn-menu-handle-triggers.spec.ts: "reports no trigger for a close once the trigger the popup was opened from has unmounted".
5. `menu-646` **reuses the popup DOM nodes when switching triggers** (browser; covered)
   brn-menu-handle-triggers.spec.ts: "reuses the popup DOM nodes when switching triggers".
6. `menu-647` **marks the trigger matching a controlled `triggerId` as active** (browser; covered)
   brn-menu-handle-triggers.spec.ts: "marks the trigger matching a controlled `triggerId` as active".
7. `menu-648` **opens initially with the payload of a non-first `defaultTriggerId`** (browser; covered)
   brn-menu-handle-triggers.spec.ts: "opens initially with the payload of a non-first `defaultTriggerId`".
8. `menu-649` **allows controlling the open state and active trigger programmatically** (browser; covered)
   brn-menu-handle-triggers.spec.ts: "allows controlling the open state and active trigger programmatically".
9. `menu-650` **keeps the trigger a controlled `triggerId` moved the popup to while it closes** (browser; missing feature)
   The handle exists. A controlled `triggerId` set to null while a held close runs clears the owner (`triggerIdWhileClosing` in popover-next), so the closing popup loses trigger 2 and its payload; Base UI keeps them. Engine decision for the owner.
10. `menu-651` **does not leave an inline scale style on the popup after switching triggers** (browser; covered)
    brn-menu-viewport-switch.spec.ts: "does not leave an inline scale style on the popup after switching $mode triggers". For contained and detached triggers, with the `brnMenuViewport` part.

### detached triggers › imperative actions on the handle

11. `menu-652` **opens by trigger id with its payload and closes** (browser; covered)
    brn-menu-handle.spec.ts: "opens by trigger id with its payload and closes".
12. `menu-653` **throws when opened with an unregistered trigger id** (browser; covered)
    brn-menu-handle.spec.ts: "throws when opened with an unregistered trigger id".
13. `menu-654` **opens unassociated with a warning when opened with an unregistered trigger id** (browser; missing feature)
    No handle for menu triggers outside the menu yet.

### detached triggers › root ownership

14. `menu-655` **ignores imperative calls while no root is attached and follows the root across remounts** (browser; covered)
    brn-menu-handle.spec.ts: "ignores imperative calls while no root is attached and follows the root across remounts".
15. `menu-656` **drops a hover open pending when the root mounts and opens on the next hover** (browser; covered)
    brn-menu-handle.spec.ts: "drops a hover open pending when the root mounts and opens on the next hover".
16. `menu-657` **registers a detached trigger declared after the root** (browser; covered)
    brn-menu-handle.spec.ts: "registers a detached trigger declared after the root".
17. `menu-658` **resolves a trigger still registered to the previous root during a transient overlap** (browser; missing feature)
    The handle exists; the overlap of two roots on one handle has no test yet.

### detached triggers › reparenting

18. `menu-659` **keeps a detached trigger working $name** (browser; missing feature)
    The handle exists; reparenting a detached trigger has no test yet.

1. `menu-802` **keeps focus in the popup when a controlled `triggerId` moves it to another trigger** (browser; skipped upstream: packages/react/test/detachedTriggersConformanceTests.tsx:354, skipIf !Close, and the menu passes no Close at packages/react/src/menu/root/MenuRoot.detached-triggers.test.tsx:19)
   New upstream in v1.10.0 in detachedTriggersConformanceTests › $mode triggers › multiple triggers. Upstream skips it for the menu (`skipIf(!Close)`: Base UI's menu has no Close part). Out of the total as skipped upstream, by the owner's decision.

## Shared suite: viewportConformanceTests

Called from MenuViewport.test.tsx.

1. `menu-660` **renders children in the `current` container by default** (browser; covered)
   brn-menu-viewport-anchoring.spec.ts: "renders children in the `current` container by default". `brnMenuViewport` and `brnMenuViewportContent` are the popover viewport parts under the menu names.
2. `menu-661` **remounts the `current` container when the active trigger changes** (browser; covered)
   brn-menu-viewport-conformance.spec.ts: "remounts the `current` container when the active trigger changes".
3. `menu-662` **does not restart a transition when the active trigger remounts while closed and retained (strict: $strict)** (browser; missing feature)
   No Viewport part.
4. `menu-663` **anchors the popup for side=$side in $direction mode** (browser; covered)
   brn-menu-viewport-anchoring.spec.ts: "anchors the popup for side=$side in $dir mode". Every case of the suite: top, bottom, left, right, inline-start and inline-end, in ltr and rtl.

### morphing containers

5. `menu-664` **creates morphing containers during transitions** (browser; covered)
   brn-menu-viewport-conformance.spec.ts: "creates morphing containers during transitions".
6. `menu-665` **sets `data-activation-direction` from the previous to the new trigger** (browser; covered)
   brn-menu-viewport-conformance.spec.ts: "sets `data-activation-direction` from the previous to the new trigger".
7. `menu-666` **creates morphing containers after a kept-mounted popup closes and reopens** (browser; covered)
   brn-menu-viewport-conformance.spec.ts: "creates morphing containers after a kept-mounted popup closes and reopens".
8. `menu-667` **shows the latest content after rapid trigger changes** (browser; covered)
   brn-menu-viewport-conformance.spec.ts: "shows the latest content after rapid trigger changes".
9. `menu-668` **keeps the latest transition active during rapid trigger changes** (browser; covered)
   brn-menu-viewport-conformance.spec.ts: "keeps the latest transition active during rapid trigger changes".
10. `menu-669` **cleans up the transition when a lagging payload remounts the current container** (browser; covered)
    brn-menu-viewport-conformance.spec.ts: "cleans up the transition when a lagging payload remounts the current container".

11. `menu-803` **anchors a transitioning fixed positioner with $name** (browser; gap)
    New upstream in v1.10.0 in viewportConformanceTests.

## Shared suite: positionerConformanceTests

Called from MenuPositioner.test.tsx.

### prop: $prop

1. `menu-670` **offsets the positioner when a number is specified** (browser; covered)
   positioner: "$prop offsets the positioner when a number is specified".
2. `menu-671` **offsets the positioner when a function is specified** (browser; covered)
   positioner: "$prop offsets the positioner when a function is specified".
3. `menu-672` **reads $description inside the function** (browser; covered)
   positioner: "$prop reads $description inside the function".

4. `menu-673` **rests exactly at collisionPadding from the colliding edge** (browser; covered)
   positioner: "rests exactly at collisionPadding from the colliding edge".
5. `menu-674` **places the popup on the default side when it fits** (browser; covered)
   positioner: "places the popup on the default side when it fits".

### prop: collisionAvoidance

6. `menu-675` **uses the ${defaultCollisionAvoidance} default when the prop is not set** (browser; covered)
   positioner: "uses the dropdown default when the prop is not set".
7. `menu-676` **uses the prop over the default** (browser; covered)
   positioner: "uses the prop over the default".

8. `menu-677` **uses transform positioning without Viewport** (browser; covered)
   positioner: "uses transform positioning without Viewport".
9. `menu-678` **uses top/left positioning with Viewport** (browser; covered)
   brn-menu-viewport-positioning.spec.ts: "uses top/left positioning with Viewport".
10. `menu-679` **updates positioning when Viewport mounts and unmounts** (browser; covered)
    brn-menu-viewport-positioning.spec.ts: "updates positioning when Viewport mounts and unmounts".

11. `menu-804` **marks the anchor hidden while a scrolling ancestor clips it** (browser; covered)
    brn-menu-anchor-hidden.spec.ts: "marks the anchor hidden while a scrolling ancestor clips it".
    New upstream in v1.10.0 in positionerConformanceTests.

## Shared suite: filterablePopupConformanceTests

Called from MenuFilterRoot.test.tsx.

### input focus on open

1. `menu-680` **focuses the input only for a mouse open: $pointerType** (browser; covered)
   brn-menu-filter-conformance.spec.ts: "... the input for a ... open".
2. `menu-681` **focuses the input when a screen reader touch press opens** (browser; covered)
   brn-menu-filter-conformance.spec.ts: "focuses the input when a screen reader touch press opens".

### labels

3. `menu-682` **uses an explicit label from the $name** (browser; covered)
   brn-menu-filter-conformance.spec.ts: "uses an explicit label from the popup and from the list".

4. `menu-683` **does not highlight an item when a controlled open follows a keyboard open** (browser; covered)
   brn-menu-filter-conformance.spec.ts: "does not highlight an item after a keyboard open".
5. `menu-684` **does not submit a surrounding form with Enter while nothing is highlighted** (browser; covered)
   brn-menu-filter-conformance.spec.ts: "does not submit it with Enter while nothing is highlighted".
6. `menu-685` **names the input "search" and leaves it out of a surrounding form** (browser; covered)
   brn-menu-filter-conformance.spec.ts: "names the input "search" and leaves it out of the form".
7. `menu-686` **keeps the automatic highlight when typing moves it out from under the pointer** (browser; covered)
   brn-menu-filter-conformance.spec.ts: "keeps the automatic highlight when typing moves it out from under the pointer".

### Space in the input

8. `menu-687` **activates the highlighted item while the input is empty** (browser; covered)
   brn-menu-filter-conformance.spec.ts: "activates the highlighted item while the input is empty".
9. `menu-688` **does nothing while the input is empty and no item is highlighted** (browser; covered)
   brn-menu-filter-conformance.spec.ts: "does nothing while the input is empty and no item is highlighted".
10. `menu-689` **types into a non-empty input with a highlighted item** (browser; covered)
    brn-menu-filter-conformance.spec.ts: "types into a non-empty input with a highlighted item".

11. `menu-690` **does not highlight an item when a controlled open follows an ignored keyboard open** (browser; covered)
    brn-menu-filter-conformance.spec.ts: "does not highlight an item after a keyboard open the app ignored".

### list focus

12. `menu-691` **returns focus to the input when a press focuses the list** (browser; covered)
    brn-menu-filter-list-press.spec.ts: "stays in the input for a press on a label in the list".
13. `menu-692` **returns focus to the input when a touch press focuses the list after the touch ends** (browser; covered)
    brn-menu-filter-list-press.spec.ts: "stays in the input for a touch, whose mousedown comes after the finger is up".
14. `menu-693` **keeps focus on the list when a screen reader moves it there from the input** (browser; covered)
    brn-menu-filter-list-press.spec.ts: "goes to the list when a screen reader moves it there".
15. `menu-694` **leaves focus on the list when the input did not have it** (browser; covered)
    brn-menu-filter-list-press.spec.ts: "stays on the list when the input did not have it".

### while the popup animates out

16. `menu-695` **ignores %s in the input** (browser; covered)
    brn-menu-filter-conformance.spec.ts: "ignores ... in the input". Ours returns the focus to the trigger when the close starts, so the test puts it back in the input first; Base UI keeps it there until the exit ends.
17. `menu-696` **ignores text typed in the input with $name** (browser; covered)
    brn-menu-filter-conformance.spec.ts: "ignores text typed in the input with ...". Ours returns the focus to the trigger when the close starts, so the test puts it back in the input first; Base UI keeps it there until the exit ends.

### trigger relay

18. `menu-697` **moves focus to the input and highlights once for an arrow key on the trigger** (browser; covered)
    brn-menu-filter-trigger-keys.spec.ts: "highlights one item with one arrow key".
19. `menu-698` **moves typing on the trigger into the input** (browser; covered)
    brn-menu-filter-trigger-keys.spec.ts: "filters the items with what is typed".

## Shared suite: popupDismissConformanceTests

Called from MenuRoot.test.tsx since v1.10.0 (#6488 moved these tests out of `useDismiss` and popupConformanceTests), with the popup conformance config plus `outsidePressEvent: { mouse: 'sloppy', touch: 'sloppy' }` and `ignoresElementsAddedWhileOpen: true`.

### Escape key

1. `menu-805` **prevents the default action of the Escape key that closes it** (browser; covered)
   brn-menu-dismiss-conformance.spec.ts: "prevents the default action of the Escape key that closes it".
   New for the menu in v1.10.0.
2. `menu-806` **passes the Escape keydown to onOpenChange** (browser; covered)
   brn-menu-dismiss-conformance.spec.ts: "passes the Escape keydown to onOpenChange".
   New for the menu in v1.10.0.
3. `menu-807` **keeps the default action of an Escape key whose close is canceled** (browser; covered)
   brn-menu-dismiss-conformance.spec.ts: "keeps the default action of an Escape key whose close is canceled".
   New for the menu in v1.10.0.

4. `menu-808` **closes only the later of two instances opened in $order on Escape, and the earlier on the next** (browser; covered)
   brn-menu-dismiss-conformance.spec.ts: "closes only the later of the two on Escape, and the earlier on the next".
   New for the menu in v1.10.0.

### IME composition

1. `menu-561` **dismisses after a composition is dropped without compositionend** (tree; shared conformance-1)
   Moved upstream in v1.10.0 (#6488) from popupConformanceTests › IME dismissal to popupDismissConformanceTests › IME composition.
2. `menu-809` **dismisses on an Escape after the composition ends** (browser; covered)
   brn-menu-dismiss-conformance.spec.ts: "dismisses on an Escape after the composition ends".
   New for the menu in v1.10.0.
3. `menu-562` **preserves the popup for an IME Escape identified by $name** (browser; shared popover:conformance-2-3)
   Escape is the popover engine's: the menu content does not handle it, and the engine reads `isComposing` and keyCode 229.
   Moved upstream in v1.10.0 (#6488) from popupConformanceTests › IME dismissal to popupDismissConformanceTests › IME composition.
4. `menu-810` **$name** (browser; gap)
   New for the menu in v1.10.0.

### outside press

1. `menu-811` **stays open on an outside click** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:271, registered only when outsidePressEvent is false, and the menu passes an object at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`outsidePressEvent === false`). Out of the total as skipped upstream, by the owner's decision.
2. `menu-812` **closes on an outside click** (browser; covered)
   brn-menu-dismiss-conformance.spec.ts: "closes on an outside click".
   New for the menu in v1.10.0.
3. `menu-813` **stays open on a click inside the popup** (browser; covered)
   brn-menu-dismiss-conformance.spec.ts: "stays open on a click inside the popup".
   New for the menu in v1.10.0.
4. `menu-814` **closes on an outside press that a listener on its target stops** (browser; covered)
   brn-menu-dismiss-conformance.spec.ts: "closes on an outside press that a listener on its target stops".
   New for the menu in v1.10.0.
5. `menu-815` **stays open on a click inside after an outside click is stopped before its target** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:335, skipIf mouse is not intentional, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`skipIf(mouse !== 'intentional')`). Out of the total as skipped upstream, by the owner's decision.
6. `menu-816` **$name on a press on $on of a scrolling outside element** (browser; gap)
   Needs an engine change: Base UI passes `outsidePressEvent: { mouse: 'sloppy', touch: 'sloppy' }` for the menu (MenuRoot.test.tsx:220) and skips a press on a scrollbar; popover-next closes on the click and has no scrollbar rule.
   New for the menu in v1.10.0.
7. `menu-817` **closes on a press on $name when rendered in a shadow root** (browser; covered)
   brn-menu-dismiss-touch.spec.ts: "closes on a press on $name when rendered in a shadow root".
   New for the menu in v1.10.0.
8. `menu-818` **registers its document touch listeners as passive** (browser; gap)
   Needs an engine change: the overlay tree listens to touchstart and touchmove only; Base UI also ends a touch on touchend.
   New for the menu in v1.10.0.
9. `menu-819` **does not cancel the default action of an outside touchmove** (browser; covered)
   brn-menu-dismiss-touch.spec.ts: "does not cancel the default action of an outside touchmove".
   New for the menu in v1.10.0.
10. `menu-820` **stays open on a click on an element added to the page while open** (browser; covered)
    brn-menu-dismiss-conformance.spec.ts: "stays open on a click on an element added to the page while open".
    New for the menu in v1.10.0.
11. `menu-821` **$name on a press inside the $pressed of two instances opened in $order** (browser; covered)
    brn-menu-dismiss-conformance.spec.ts: "$name on a press inside the $pressed of the two".
    New for the menu in v1.10.0.

### outside press › touch ownership in a shared portal container

1. `menu-822` **$name on a $phase inside the $pressed of two instances opened in $order** (browser; gap)
   New for the menu in v1.10.0.

### outside press

1. `menu-823` **closes on the outside $pointerType press, before its click** (browser; gap)
   Needs an engine change: the overlay tree closes on the click, Base UI's menu on the press.
   New for the menu in v1.10.0.
2. `menu-824` **closes on the click of an outside $pointerType press, not on the press** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:613, the else branch of if mouse is sloppy, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`!(mouse === 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.
3. `menu-825` **stays open when a press starts inside and is released outside** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:613, the else branch of if mouse is sloppy, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`!(mouse === 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.
4. `menu-826` **stays open when a press starts outside and is released inside** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:613, the else branch of if mouse is sloppy, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`!(mouse === 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.
5. `menu-827` **ignores only the first outside click after a press is dragged out** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:613, the else branch of if mouse is sloppy, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`!(mouse === 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.
6. `menu-828` **closes on an outside click after a right-click inside the popup** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:613, the else branch of if mouse is sloppy, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`!(mouse === 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.
7. `menu-829` **stays open on the rest of the press that opened it** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:613, the else branch of if mouse is sloppy, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`!(mouse === 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.
8. `menu-830` **closes on $name outside click without a press** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:613, the else branch of if mouse is sloppy, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`!(mouse === 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.
9. `menu-831` **closes on an outside click whose press had only a pointerdown** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:613, the else branch of if mouse is sloppy, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`!(mouse === 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.

### outside press › after a press inside whose default is prevented

1. `menu-832` **ignores only an outside click right after the press is $name outside** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:613, the else branch of if mouse is sloppy, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`!(mouse === 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.
2. `menu-833` **closes on the next outside click when no click follows the release** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:613, the else branch of if mouse is sloppy, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`!(mouse === 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.

### outside press

1. `menu-834` **stays open on an outside click after $name while open** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:613, the else branch of if mouse is sloppy, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`!(mouse === 'sloppy')`). Out of the total as skipped upstream, by the owner's decision.
2. `menu-835` **closes on the click after an outside tap, not on its touch or compatibility mouse events** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:837, registered only when touch is intentional, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`touch === 'intentional'`). Out of the total as skipped upstream, by the owner's decision.
3. `menu-836` **stays open when an outside touch $name, then dismisses on a fresh tap** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:837, registered only when touch is intentional, and the menu passes sloppy at packages/react/src/menu/root/MenuRoot.test.tsx:220)
   New for the menu in v1.10.0. Upstream skips it for the menu (`touch === 'intentional'`). Out of the total as skipped upstream, by the owner's decision.
4. `menu-837` **closes as soon as an outside touch moves more than 10px** (browser; gap)
   Needs an engine change: a modal menu has a backdrop, and `brnDraggedOutside` (popover-next `overlay-tree/brn-overlay-press.ts`) leaves an overlay with a backdrop out.
   New for the menu in v1.10.0.
5. `menu-838` **$name when an outside touch that moved $distance px ends** (browser; gap)
   Needs the same engine change as `menu-837`, and a touchend.
   New for the menu in v1.10.0.
6. `menu-839` **ignores a touch that began before the popup reopened and moves $distance px** (browser; gap)
   Needs the same engine change as `menu-837`.
   New for the menu in v1.10.0.
7. `menu-840` **closes on the mouse event that follows an outside tap, not on its pointerdown** (browser; gap)
   Needs an engine change: a mousedown after a tap closes Base UI's menu; popover-next waits for the click.
   New for the menu in v1.10.0.
8. `menu-841` **$name on a mouse event $heldFor ms into an outside touch that has not ended** (browser; gap)
   Needs the same engine change as `menu-840`, with Base UI's one second limit on a held touch.
   New for the menu in v1.10.0.
9. `menu-842` **stays open when a touch that starts inside the popup moves away** (browser; gap)
   Holds today only because a modal menu ignores every outside touch drag, so a test cannot fail before the engine change of `menu-837`.
   New for the menu in v1.10.0.

## Shared suite: popupFocusConformanceTests

Called from MenuPopup.test.tsx since v1.10.0 (#6488, in place of popupFocusPropsTests), with `initialFocus: false` and `restoreFocus: 'tabbable'`.

1. `menu-843` **moves focus into the popup right away when a screen reader press opens it** (browser; covered)
   brn-menu-screen-reader-focus.spec.ts: "moves focus into the popup right away when a screen reader press opens it".
   New for the menu in v1.10.0.

### prop: initialFocus

1. `menu-844` **focuses the first focusable element by default** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:119, registered only when initialFocus is true, and the menu passes false at packages/react/src/menu/popup/MenuPopup.test.tsx:284)
   New for the menu in v1.10.0. Upstream skips it for the menu (`testInitialFocus`). Out of the total as skipped upstream, by the owner's decision.
2. `menu-845` **focuses the checked radio of a named group by default** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:119, registered only when initialFocus is true, and the menu passes false at packages/react/src/menu/popup/MenuPopup.test.tsx:284)
   New for the menu in v1.10.0. Upstream skips it for the menu (`testInitialFocus`). Out of the total as skipped upstream, by the owner's decision.
3. `menu-846` **focuses an element with autoFocus by default** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:119, registered only when initialFocus is true, and the menu passes false at packages/react/src/menu/popup/MenuPopup.test.tsx:284)
   New for the menu in v1.10.0. Upstream skips it for the menu (`testInitialFocus`). Out of the total as skipped upstream, by the owner's decision.
4. `menu-847` **moves focus into the popup one frame after a mouse press opens it** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:119, registered only when initialFocus is true, and the menu passes false at packages/react/src/menu/popup/MenuPopup.test.tsx:284)
   New for the menu in v1.10.0. Upstream skips it for the menu (`testInitialFocus`). Out of the total as skipped upstream, by the owner's decision.
5. `menu-848` **focuses the popup instead of its first input when a tap opens it** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:119, registered only when initialFocus is true, and the menu passes false at packages/react/src/menu/popup/MenuPopup.test.tsx:284)
   New for the menu in v1.10.0. Upstream skips it for the menu (`testInitialFocus`). Out of the total as skipped upstream, by the owner's decision.
6. `menu-849` **focuses the element of a ref** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:119, registered only when initialFocus is true, and the menu passes false at packages/react/src/menu/popup/MenuPopup.test.tsx:284)
   New for the menu in v1.10.0. Upstream skips it for the menu (`testInitialFocus`). Out of the total as skipped upstream, by the owner's decision.
7. `menu-850` **focuses the right element when a function returns $name** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:119, registered only when initialFocus is true, and the menu passes false at packages/react/src/menu/popup/MenuPopup.test.tsx:284)
   New for the menu in v1.10.0. Upstream skips it for the menu (`testInitialFocus`). Out of the total as skipped upstream, by the owner's decision.
8. `menu-851` **does not move focus when `false`** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:119, registered only when initialFocus is true, and the menu passes false at packages/react/src/menu/popup/MenuPopup.test.tsx:284)
   New for the menu in v1.10.0. Upstream skips it for the menu (`testInitialFocus`). Out of the total as skipped upstream, by the owner's decision.
9. `menu-852` **passes the interaction type to a function, and does nothing when it returns undefined** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:119, registered only when initialFocus is true, and the menu passes false at packages/react/src/menu/popup/MenuPopup.test.tsx:284)
   New for the menu in v1.10.0. Upstream skips it for the menu (`testInitialFocus`). Out of the total as skipped upstream, by the owner's decision.
10. `menu-853` **is not called again when the popup closes** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:119, registered only when initialFocus is true, and the menu passes false at packages/react/src/menu/popup/MenuPopup.test.tsx:284)
    New for the menu in v1.10.0. Upstream skips it for the menu (`testInitialFocus`). Out of the total as skipped upstream, by the owner's decision.

### prop: finalFocus

1. `menu-854` **uses the latest finalFocus target without moving focus while open** (browser; covered)
   brn-menu-final-focus-conformance.spec.ts: "uses the latest finalFocus target without moving focus while open".
   New for the menu in v1.10.0.
2. `menu-855` **clears the keyboard close type before a programmatic close in the next keepMounted session** (browser; covered)
   brn-menu-final-focus-close-type.spec.ts: "clears the keyboard close type before a programmatic close in the next keepMounted session".
   New for the menu in v1.10.0.
3. `menu-856` **focuses the trigger by default** (browser; covered)
   brn-menu-final-focus-conformance.spec.ts: "focuses the trigger by default".
   New for the menu in v1.10.0.
4. `menu-857` **focuses the element of a ref** (browser; covered)
   brn-menu-final-focus-conformance.spec.ts: "focuses the element of a ref".
   New for the menu in v1.10.0.
5. `menu-858` **focuses the right element when a function returns $name** (browser; covered)
   brn-menu-final-focus-conformance.spec.ts: "focuses the right element when a function returns $name".
   New for the menu in v1.10.0.
6. `menu-859` **focuses the first tabbable element inside a target that is not focusable** (browser; covered)
   brn-menu-final-focus-close-type.spec.ts: "focuses the first tabbable element inside a target that is not focusable".
   New for the menu in v1.10.0.
7. `menu-860` **does not move focus when a function returns $name** (browser; covered)
   brn-menu-final-focus-conformance.spec.ts: "does not move focus when a function returns $name".
   New for the menu in v1.10.0.
8. `menu-861` **calls a function while the refs inside the popup are still set** (browser; covered)
   brn-menu-final-focus-conformance.spec.ts: "calls a function while the refs inside the popup are still set".
   New for the menu in v1.10.0.
9. `menu-862` **$name the focus ring of the trigger it returns to after a $closeWith close** (browser; covered)
   brn-menu-final-focus-close-type.spec.ts: "$name the focus ring of the trigger it returns to after a $closeWith close".
   New for the menu in v1.10.0.
10. `menu-863` **does not scroll the page to the trigger it returns focus to** (browser; covered)
    brn-menu-final-focus-close-type.spec.ts: "does not scroll the page to the trigger it returns focus to".
    New for the menu in v1.10.0.
11. `menu-864` **does not move focus when `false`** (browser; covered)
    brn-menu-final-focus-conformance.spec.ts: "does not move focus when `false`".
    New for the menu in v1.10.0.
12. `menu-865` **passes the close type of a click without a pointer type and $name** (browser; gap)
    Needs an engine change: `item-press` carries no press type, so `finalFocus` gets an empty close type (popover-next `model/brn-popover-close-type.ts`).
    New for the menu in v1.10.0.
13. `menu-866` **passes the close type to a function** (browser; gap)
    Needs the same engine change as `menu-865`.
    New for the menu in v1.10.0.

### Tab order

1. `menu-867` **wraps focus within the popup on Tab and Shift+Tab** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:690, registered only when focusTrap is set, and the menu leaves it out at packages/react/src/menu/popup/MenuPopup.test.tsx:282)
   New for the menu in v1.10.0. Upstream skips it for the menu (`focusTrap !== undefined && focusTrap`). Out of the total as skipped upstream, by the owner's decision.
2. `menu-868` **hides the content outside the popup from assistive technology while open** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:690, registered only when focusTrap is set, and the menu leaves it out at packages/react/src/menu/popup/MenuPopup.test.tsx:282)
   New for the menu in v1.10.0. Upstream skips it for the menu (`focusTrap !== undefined && focusTrap`). Out of the total as skipped upstream, by the owner's decision.
3. `menu-869` **keeps live regions outside the popup exposed to assistive technology while open** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:690, registered only when focusTrap is set, and the menu leaves it out at packages/react/src/menu/popup/MenuPopup.test.tsx:282)
   New for the menu in v1.10.0. Upstream skips it for the menu (`focusTrap !== undefined && focusTrap`). Out of the total as skipped upstream, by the owner's decision.
4. `menu-870` **keeps the content outside the popup exposed to assistive technology while open** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:690, registered only when focusTrap is set, and the menu leaves it out at packages/react/src/menu/popup/MenuPopup.test.tsx:282)
   New for the menu in v1.10.0. Upstream skips it for the menu (`focusTrap !== undefined && !(focusTrap)`). Out of the total as skipped upstream, by the owner's decision.
5. `menu-871` **keeps the popup content exposed to assistive technology while open** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:690, registered only when focusTrap is set, and the menu leaves it out at packages/react/src/menu/popup/MenuPopup.test.tsx:282)
   New for the menu in v1.10.0. Upstream skips it for the menu (`focusTrap !== undefined && !(focusTrap)`). Out of the total as skipped upstream, by the owner's decision.
6. `menu-872` **moves focus from the trigger into the popup on Tab** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:690, registered only when focusTrap is set, and the menu leaves it out at packages/react/src/menu/popup/MenuPopup.test.tsx:282)
   New for the menu in v1.10.0. Upstream skips it for the menu (`focusTrap !== undefined && !(focusTrap)`). Out of the total as skipped upstream, by the owner's decision.
7. `menu-873` **moves focus from the start of the popup back to the trigger on Shift+Tab** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:690, registered only when focusTrap is set, and the menu leaves it out at packages/react/src/menu/popup/MenuPopup.test.tsx:282)
   New for the menu in v1.10.0. Upstream skips it for the menu (`focusTrap !== undefined && !(focusTrap)`). Out of the total as skipped upstream, by the owner's decision.
8. `menu-874` **closes and moves focus from the end of the popup to the element after the trigger on Tab** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:690, registered only when focusTrap is set, and the menu leaves it out at packages/react/src/menu/popup/MenuPopup.test.tsx:282)
   New for the menu in v1.10.0. Upstream skips it for the menu (`focusTrap !== undefined && !(focusTrap)`). Out of the total as skipped upstream, by the owner's decision.

### focus recovery to a tabbable element

1. `menu-875` **moves focus to the last tabbable element in the popup when the focused element inside it is removed** (browser; gap)
   Needs an engine change: the focus keeper moves focus to the popup; Base UI's menu recovers to a tabbable element (`restoreFocus`, MenuPopup.tsx:200).
   New for the menu in v1.10.0.
2. `menu-876` **moves focus back to the tabbable element focused before a removed element that is not tabbable** (browser; gap)
   Needs the same engine change as `menu-875`.
   New for the menu in v1.10.0.

### focus recovery

1. `menu-877` **$name** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:849, registered only when restoreFocus is popup, and the menu passes tabbable at packages/react/src/menu/popup/MenuPopup.test.tsx:285)
   New for the menu in v1.10.0. Upstream skips it for the menu (`restoreFocus === 'popup' && skipIf(isJSDOM)`). Out of the total as skipped upstream, by the owner's decision.
2. `menu-878` **moves focus to the popup when the focused element inside it is removed** (browser; skipped upstream: packages/react/test/popupFocusConformanceTests.tsx:849, registered only when restoreFocus is popup, and the menu passes tabbable at packages/react/src/menu/popup/MenuPopup.test.tsx:285)
   New for the menu in v1.10.0. Upstream skips it for the menu (`restoreFocus === 'popup' && skipIf(isJSDOM)`). Out of the total as skipped upstream, by the owner's decision.

## Shared suite: portalConformanceTests

Called from MenuPortal.test.tsx since v1.10.0 (#6488), without `exhaustive`.

### prop: container

1. `menu-879` **renders the popup inside an element** (browser; covered)
   brn-menu-portal-conformance.spec.ts: "renders the popup inside an element".
   New for the menu in v1.10.0.
2. `menu-880` **renders the popup inside the element of a ref** (browser; covered)
   brn-menu-portal-conformance.spec.ts: "renders the popup inside the element of a template reference on $name".
   New for the menu in v1.10.0.
3. `menu-881` **renders the popup inside a container that is set after the first render** (browser; covered)
   brn-menu-portal-conformance.spec.ts: "renders the popup inside a container that is set after the first render".
   New for the menu in v1.10.0.
4. `menu-882` **moves the popup when the container changes** (browser; covered)
   brn-menu-portal-conformance.spec.ts: "moves the popup when the container changes".
   New for the menu in v1.10.0.
5. `menu-883` **mounts only inside the ref of $name attached in the same commit (strict: $strict)** (browser; covered)
   brn-menu-portal-conformance.spec.ts: "mounts only inside the template reference of $name created in the same pass".
   New for the menu in v1.10.0.

### event propagation

1. `menu-884` **dispatches a nested popup click once per ancestor (stopPropagation: $stopPropagation)** (browser; react-only: packages/react/test/portalConformanceTests.tsx:248, decided by the owner; counts onClick calls on JSX ancestors and on portal props across nested portals. React synthetic events bubble along the React tree, through portals, to JSX ancestors. Angular listeners follow the DOM only, so no listener sits on a component ancestor of a portaled popup)
   New for the menu in v1.10.0.
2. `menu-885` **dispatches a bubbling event from the popup to React ancestors once** (browser; react-only: packages/react/test/portalConformanceTests.tsx:278, decided by the owner; counts onClick calls on a JSX ancestor of the portal. React synthetic events bubble along the React tree, through portals, to JSX ancestors. Angular listeners follow the DOM only, so no listener sits on a component ancestor of a portaled popup)
   New for the menu in v1.10.0.
3. `menu-886` **dispatches a bubbling event from the popup to the portal element once** (browser; covered)
   brn-menu-portal-conformance.spec.ts: "dispatches a bubbling event from the popup to the portal element once".
   New for the menu in v1.10.0.

### container resolution

1. `menu-887` **mounts inside an ancestor ref before the next paint** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive`). Out of the total as skipped upstream, by the owner's decision.
2. `menu-888` **mounts the popup once in a connected container when later updates replace its ref** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive`). Out of the total as skipped upstream, by the owner's decision.
3. `menu-889` **$name a container that replaces a ref before it attaches** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive`). Out of the total as skipped upstream, by the owner's decision.
4. `menu-890` **renders the popup in the default container when a ref stays empty** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive`). Out of the total as skipped upstream, by the owner's decision.
5. `menu-891` **mounts a popup $name inside the portal it is rendered in** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive`). Out of the total as skipped upstream, by the owner's decision.
6. `menu-892` **mounts deeply nested popups inside the refs of their ancestors** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive`). Out of the total as skipped upstream, by the owner's decision.
7. `menu-893` **mounts sibling popups in their ancestor refs without a commit for each** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive`). Out of the total as skipped upstream, by the owner's decision.
8. `menu-894` **keeps the popup connected when an exit animation removes its container in the same checkpoint** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive && skipIf(isJSDOM)`). Out of the total as skipped upstream, by the owner's decision.

### container resolution › during a view transition

1. `menu-895` **$name without canceling the transition** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive && skipIf(isJSDOM || !React.ViewTransition || typeof document.startViewTransition !== 'function')`). Out of the total as skipped upstream, by the owner's decision.
2. `menu-896` **does not cancel a transition that reveals a hidden pending popup** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive && skipIf(isJSDOM || !React.ViewTransition || typeof document.startViewTransition !== 'function') && skipIf(!React.Activity)`). Out of the total as skipped upstream, by the owner's decision.

### prop: render › $name

1. `menu-897` **renders the popup after the own children of the portal element** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive`). Out of the total as skipped upstream, by the owner's decision.
2. `menu-898` **dispatches a bubbling event from the popup to React ancestors once** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive && skipIf(!nested)`). Out of the total as skipped upstream, by the owner's decision.
3. `menu-899` **dispatches a bubbling event from the popup to the portal element once** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive`). Out of the total as skipped upstream, by the owner's decision.
4. `menu-900` **mounts the popup content in the document when the portal element is replaced** (browser; skipped upstream: packages/react/test/portalConformanceTests.tsx:297, registered only when exhaustive, and the menu leaves it out at packages/react/src/menu/portal/MenuPortal.test.tsx:17)
   New for the menu in v1.10.0. Upstream skips it for the menu (`exhaustive`). Out of the total as skipped upstream, by the owner's decision.

# ng-primitives menu tests

## menu-trigger-group-cooldown.test.ts

The trigger group is the menubar: `cooldown` is an input of `brnMenubarTrigger` and the window lives in the menubar's `BrnPopoverGroup`. Menubar menus open on a press, so menu A is closed by a press outside rather than by the pointer leaving. The window is as long as the cooldown of the trigger whose menu closed; ng-primitives measures it with the cooldown of the trigger being hovered.

1. `ngmenu-1` **drops the exiting menu when its replacement opens within the cooldown** (browser; covered)
   brn-menu-trigger-group-cooldown.spec.ts: "drops the exiting menu when its replacement opens within the cooldown".
2. `ngmenu-2` **marks the incoming menu as an instant transition** (browser; covered)
   brn-menu-trigger-group-cooldown.spec.ts: "marks the incoming menu as an instant transition". The menu shows `data-instant="group"`; `data-open` stands for `data-enter`.
3. `ngmenu-3` **keeps an instantly-shown menu instant until it is actually exiting** (browser; covered)
   brn-menu-trigger-group-cooldown.spec.ts: "keeps an instantly-shown menu instant until it is actually exiting". `data-open` stands for `data-enter`, `data-ending-style` for `data-exit`.
4. `ngmenu-4` **leaves the exiting menu to finish when no cooldown is configured** (browser; covered)
   brn-menu-trigger-group-cooldown.spec.ts: "leaves the exiting menu to finish when no cooldown is configured". Without a cooldown a hovered menubar trigger opens nothing while no menu is open, so menu B is opened by a press.

## menu-trigger-group.test.ts

1. `ngmenu-5` **leaves the sibling row hit-testable when sibling tracking is off** (browser; missing feature)
   No trigger group; it is the menubar's job.
2. `ngmenu-6` **opens a sibling immediately when sibling tracking is off** (browser; missing feature)
   No trigger group; it is the menubar's job.
3. `ngmenu-7` **does not open a sibling root trigger while the pointer transits validly toward the open menu** (browser; missing feature)
   No trigger group; it is the menubar's job.
4. `ngmenu-8` **opens the sibling root trigger normally once the corridor is abandoned** (browser; missing feature)
   No trigger group; it is the menubar's job.
5. `ngmenu-9` **does not suppress the open menu panel itself, only the sibling row** (browser; missing feature)
   No trigger group; it is the menubar's job.
6. `ngmenu-10` **keeps the open trigger itself hit-testable, so returning to it does not close the menu** (browser; missing feature)
   No trigger group; it is the menubar's job.
7. `ngmenu-11` **lets a press reach the exempted trigger, which sits inside the inert container** (browser; missing feature)
   No trigger group; it is the menubar's job.
8. `ngmenu-12` **does not open a sibling when one fast sample jumps straight from the trigger onto it** (browser; missing feature)
   No trigger group; it is the menubar's job.
9. `ngmenu-13` **still opens the sibling the pointer actually landed on once the corridor ends** (browser; missing feature)
   No trigger group; it is the menubar's job.
10. `ngmenu-14` **documents scope: without a wrapping NgpMenuTriggerGroup, a sibling still opens mid-transit** (browser; missing feature)
    No trigger group; it is the menubar's job.

### inert space between siblings

11. `ngmenu-15` **keeps the menu open while the pointer rests in the gap between two siblings** (browser; missing feature)
    No trigger group; it is the menubar's job.
12. `ngmenu-16` **does not flicker as the pointer drifts across the gap boundary** (browser; missing feature)
    No trigger group; it is the menubar's job.
13. `ngmenu-17` **closes when the pointer parks on the rail well below the items** (browser; missing feature)
    No trigger group; it is the menubar's job.
14. `ngmenu-18` **opens the sibling the pointer came to rest on while the corridor held it inert** (browser; missing feature)
    No trigger group; it is the menubar's job.
15. `ngmenu-19` **announces nothing when the corridor ends with the pointer outside the group** (browser; missing feature)
    No trigger group; it is the menubar's job.
16. `ngmenu-20` **still hands the hover over when the pointer settles on the sibling itself** (browser; missing feature)
    No trigger group; it is the menubar's job.

## menu-accessible-name.test.ts

1. `ngmenu-21` **should be labelled by its trigger by default** (browser; covered)
   brain: "gives the menu its role and the name of its trigger".
2. `ngmenu-22` **should label a submenu by its submenu trigger** (browser; covered)
   submenu: "describes the submenu on its trigger".
3. `ngmenu-23` **should not override a static aria-label** (browser; covered)
   brn-menu-misc-focus.spec.ts: "keeps its own aria-label instead of being labelled by the trigger".

## menu-anchor.test.ts

### Menu anchor claimed during a press

1. `ngmenu-24` **should keep the menu open when the anchor is claimed on %s** (browser; covered)
   anchor: "should keep the menu open when the anchor is claimed on %s".
   The anchor tests set `[modal]="false"`: the ng-primitives menu is not modal, and a modal menu covers the
   page with a backdrop. They press with real clicks where ng-primitives sends a lone `mouseup`.
2. `ngmenu-25` **should dismiss the menu when a template-bound anchor is claimed within a single frame** (browser; covered)
   anchor: "should dismiss the menu when a template-bound anchor is claimed within a single frame".
3. `ngmenu-26` **should keep the menu open when setAnchor claims the anchor within a single frame** (browser; gap)
   Missing: no menu test for this yet.
4. `ngmenu-27` **should dismiss the menu when the anchor is only claimed on click** (browser; covered)
   anchor: "should dismiss the menu when the anchor is only claimed on click".

### Menu moving anchor

5. `ngmenu-28` **should move an open menu to the new anchor** (browser; shared popover:ngp-39)
   `anchor` is an input of the popover the menu hosts; the engine moves an open popup to a newly bound anchor.
6. `ngmenu-29` **should treat the new anchor as inside once it is bound** (browser; covered)
   anchor: "should treat the new anchor as inside once it is bound".
7. `ngmenu-30` **should treat the previous anchor as outside once the anchor moves** (browser; covered)
   anchor: "should treat the previous anchor as outside once the anchor moves".
8. `ngmenu-31` **should fall back to the trigger when the anchor is unset while open** (browser; covered)
   anchor: "should fall back to the trigger when the anchor is unset while open".

### Menu anchor element

9. `ngmenu-32` **should position the menu against the anchor element when provided** (browser; shared popover:ngp-37)
   `anchor` is an input of the popover the menu hosts; positioning is the engine's.
10. `ngmenu-33` **should fall back to the trigger element when the anchor is null** (browser; shared popover:ngp-38)
    `anchor` is an input of the popover the menu hosts; positioning is the engine's.
11. `ngmenu-34` **should not dismiss the menu when the anchor element is clicked** (browser; covered)
    anchor: "should not dismiss the menu when the anchor element is clicked".
12. `ngmenu-35` **should still dismiss the menu when an unrelated element is clicked** (browser; covered)
    anchor: "should still dismiss the menu when an unrelated element is clicked".

## menu-arrow-open.test.ts

1. `ngmenu-36` **opens a menu below the trigger on its last item on Up Arrow** (browser; covered)
   arrow: "opens a menu below the trigger on its last item on Up Arrow".
2. `ngmenu-37` **opens a menu below the trigger on its first item on Down Arrow** (browser; covered)
   arrow: "opens a menu below the trigger on its first item on Down Arrow".
3. `ngmenu-38` **opens a menu above the trigger on its first item on Down Arrow** (browser; covered)
   arrow: "opens a menu above the trigger on its first item on Down Arrow".
4. `ngmenu-39` **opens a menu above the trigger on its last item on Up Arrow** (browser; covered)
   arrow: "opens a menu above the trigger on its last item on Up Arrow".
5. `ngmenu-40` **keeps the arrow that opens the menu from scrolling the page** (browser; covered)
   arrow: "keeps the arrow that opens the menu from scrolling the page".
6. `ngmenu-41` **skips a disabled last item** (browser; covered)
   arrow: "skips a disabled last item".
7. `ngmenu-42` **keeps Up and Down closed for a menu to the side** (browser; covered)
   arrow: "keeps Up and Down closed for a menu to the side".
8. `ngmenu-43` **opens a menu to the right on its first item on Right Arrow** (browser; covered)
   arrow: "opens a menu to the right on its first item on Right Arrow".
9. `ngmenu-44` **opens a menu to the left on its first item on Left Arrow** (browser; covered)
   arrow: "opens a menu to the left on its first item on Left Arrow".
10. `ngmenu-45` **opens a menu to the right on Left Arrow in RTL** (browser; covered)
    arrow: "opens a menu to the right on Left Arrow in RTL".
11. `ngmenu-46` **opens a menu to the left on Right Arrow in RTL** (browser; covered)
    arrow: "opens a menu to the left on Right Arrow in RTL".
12. `ngmenu-47` **opens on the first item again after a menu opened on its last** (browser; covered)
    arrow: "opens on the first item again after a menu opened on its last".
13. `ngmenu-48` **moves focus straight to the last item** (browser; gap)
    Missing: the popover first focuses its default target and the menu then moves focus to the last item after render. Landing straight on it needs the open event to carry the highlight, which waits for a popover engine change.
14. `ngmenu-49` **does not scroll the page to reach the last item** (browser; covered)
    arrow: "does not scroll the page to reach the last item".
15. `ngmenu-50` **lets an autofocus element in the menu take focus** (browser; gap)
    Missing: the popover focuses the `autofocus` element, then the menu moves focus to its entry item after render. Letting the autofocus element keep it means the entry item has to be the popover's initial focus, the engine change ngmenu-48 waits for.
16. `ngmenu-51` **focuses the first item when the last one cannot take focus** (browser; covered)
    arrow: "focuses the first item when the last one cannot take focus".
17. `ngmenu-52` **opens a menu with no enabled item without focusing a disabled one** (browser; covered)
    arrow: "opens a menu with no enabled item without focusing a disabled one".
18. `ngmenu-53` **keeps focus in a last item that delegates it to its shadow root** (browser; covered)
    arrow: "keeps focus in a last item that delegates it to its shadow root".

## menu-component.test.ts

1. `ngmenu-54` **opens the menu on trigger click with role="menu"** (browser; covered)
   brain: "gives the menu its role and the name of its trigger".
2. `ngmenu-55` **renders items with role="menuitem"** (browser; covered)
   brain: "gives items, groups and separators their roles".
3. `ngmenu-56` **exposes aria-haspopup and reflects aria-expanded on the trigger** (browser; covered)
   brain: "marks the trigger as a menu button and points it at the open menu".
4. `ngmenu-57` **traps focus in the menu per WAI-ARIA** (browser; not applicable)
   Not applicable: on 2026-12-18 the person confirmed that the ruling for `ngmenu-186` and `ngmenu-187` covers this case: menu-next does not build ng-primitives' `data-focus-trap` marker attribute. The menu has no focus trap: brn-menu.spec.ts: "closes on Tab and moves focus to the element after the trigger".
5. `ngmenu-58` **closes the menu when an item is selected** (browser; covered)
   brain: "runs the click handler, closes and returns focus to the trigger on a click".
6. `ngmenu-59` **closes the menu on Escape** (browser; covered)
   brain: "closes on Escape and returns focus to the trigger".

## menu-dialog-focus.test.ts

1. `ngmenu-60` **leaves focus in the dialog, which stays open** (browser; covered)
   e2e: "Escape and an item click close the menu and leave the dialog open".
2. `ngmenu-61` **leaves focus in an overlay that opted out of closing with it** (browser; gap)
   Missing: no menu test for this yet.

## menu-final-focus.test.ts

1. `ngmenu-62` **focuses the finalFocus element after a pick** (browser; shared popover:ngp-11)
   `finalFocus` is an input of the popover the menu hosts; the engine moves focus on every close, an item press included.

## menu-focus-restore.test.ts

1. `ngmenu-63` **returns focus to the trigger after a mouse pick** (browser; covered)
   brain: "runs the click handler, closes and returns focus to the trigger on a click".
2. `ngmenu-64` **returns focus to the trigger on Escape after a mouse open** (browser; covered)
   brain: "returns focus to the trigger on Escape after the pointer opened it".
3. `ngmenu-65` **returns focus to the trigger on an outside click on empty space** (browser; covered)
   brn-menu-modal.spec.ts: "returns focus to the trigger on an outside click on empty space".
4. `ngmenu-66` **returns focus to a clicked trigger the browser did not focus, as Safari does** (browser; covered)
   brn-menu-modal.spec.ts: "returns focus to a clicked trigger the browser did not focus, as Safari does".
5. `ngmenu-67` **returns focus to a trigger clicked while another menu was open** (browser; covered)
   brn-menu-modal.spec.ts: "returns focus to a trigger clicked while another menu was open".
6. `ngmenu-68` **keeps a trigger press that joins an open already scheduled by a hover** (browser; covered)
   brn-menu-hover-reopen.spec.ts: "keeps a trigger press that joins an open already scheduled by a hover".
7. `ngmenu-69` **leaves focus on a control the outside click landed on** (browser; covered)
   brn-menu-modal.spec.ts: "leaves focus on a control the outside click landed on".

## menu-hover-bridge-nested-independence.test.ts

1. `ngmenu-70` **a nested corridor suppresses its own sibling without leaving the root group inert** (browser; covered)
   brn-menu-bridge-root.spec.ts: "a nested corridor suppresses its own sibling without leaving the root group inert".

## menu-hover-bridge-sibling-triggers.test.ts

1. `ngmenu-71` **does not open a sibling submenu-trigger while the pointer transits validly toward the open submenu** (browser; covered)
   brn-menu-bridge-siblings.spec.ts: "does not open a sibling submenu trigger while the pointer transits toward the open submenu".
2. `ngmenu-72` **leaves the crossed sibling row itself inert while the corridor is active (real elementFromPoint hit-test)** (browser; covered)
   brn-menu-bridge-root.spec.ts: "leaves the crossed sibling row hit-testable but closed and unfocused while the corridor is active, unlike ng-primitives". Recorded difference: ng-primitives sets `pointer-events: none` on the parent menu during the corridor, so the crossed row cannot be hit (menu-hover-bridge-sibling-triggers.test.ts, same title; `internal/src/hover-bridge/hover-bridge-controller.ts`, suppressSiblingPointerEvents). Ours leaves the row hit-testable and holds the corridor in the model: the test asserts that the row is hit and neither opens nor takes focus.
3. `ngmenu-73` **does not open a sibling submenu when one fast sample jumps straight onto it** (browser; covered)
   brn-menu-bridge-siblings.spec.ts: "does not open a sibling submenu when one fast sample jumps straight onto it".
4. `ngmenu-74` **still opens the submenu the pointer actually landed on once the corridor ends** (browser; covered)
   brn-menu-bridge-siblings.spec.ts: "still opens the submenu the pointer landed on once the corridor ends".
5. `ngmenu-75` **opens the sibling submenu-trigger normally once the corridor is abandoned** (browser; covered)
   brn-menu-bridge-siblings.spec.ts: "opens the sibling submenu trigger normally once the corridor is abandoned".
6. `ngmenu-76` **keeps the open submenu trigger hit-testable inside the suppressed parent menu** (browser; covered)
   brn-menu-bridge-siblings.spec.ts: "keeps the open submenu trigger hit-testable inside the parent menu".
7. `ngmenu-77` **lets a press reach the exempted submenu trigger, which sits inside the inert panel** (browser; covered)
   brn-menu-bridge-siblings.spec.ts: "lets a press reach the open submenu trigger after the pointer left it".
8. `ngmenu-78` **does not suppress the open submenu panel itself, only the sibling row** (browser; covered)
   brn-menu-bridge-siblings.spec.ts: "keeps the open submenu itself usable while the sibling row is passed".

## menu-hover-bridge.test.ts

1. `ngmenu-79` **keeps the menu open while the pointer stays inside the corridor and closes when it leaves** (browser; covered)
   brn-menu-trigger-bridge.spec.ts: "keeps the menu open while the pointer stays inside the corridor and closes when it leaves". Real geometry (popup below the trigger) instead of mocked rects; the corridor is the popover's trough.
2. `ngmenu-80` **closes the menu when the pointer leaves the trigger and never reaches the panel** (browser; covered)
   brn-menu-trigger-hover.spec.ts: "closes the menu when the pointer leaves the trigger and never reaches the panel".
3. `ngmenu-81` **keeps an open submenu open while the pointer crosses sibling items inside the corridor** (browser; covered)
   submenu: "keeps the submenu open while the pointer crosses a sibling item on its way to the submenu" and "closes the submenu when the pointer leaves the path to it".
4. `ngmenu-82` **keeps the menu open once the pointer reaches the panel (FEII-580 crossing)** (browser; covered)
   brn-menu-bridge-root.spec.ts: "keeps the menu open once the pointer reaches the panel (FEII-580 crossing)".
5. `ngmenu-83` **keeps the menu open and drops the bridge when the pointer returns to the trigger** (browser; covered)
   brn-menu-trigger-hover.spec.ts: "keeps the menu open and drops the bridge when the pointer returns to the trigger".
6. `ngmenu-84` **keeps the submenu open once the pointer reaches the submenu panel** (browser; covered)
   submenu: "keeps the submenu open while the pointer crosses a sibling item on its way to the submenu".
7. `ngmenu-85` **closes the submenu on a sibling hover when no corridor is active** (browser; covered)
   submenu: "closes the submenu when the pointer moves on to a sibling item".
8. `ngmenu-86` **closes the submenu via the idle fallback when the pointer leaves and stops** (browser; covered)
   brn-menu-bridge-corridor.spec.ts: "closes the submenu via the idle fallback when the pointer leaves and stops".
9. `ngmenu-87` **closes the submenu on the next hover cycle after being closed with the pointer inside it** (browser; covered)
   brn-menu-bridge-corridor.spec.ts: "closes the submenu on the next hover cycle after being closed with the pointer inside it".
10. `ngmenu-88` **closes the menu when the pointer reverses away while still inside the corridor** (browser; missing feature)
    The root menu trigger opens on hover (`openOnHover`); no menu test for this yet.
11. `ngmenu-89` **closes the submenu once the pointer settles over a sibling row** (browser; covered)
    brn-menu-bridge-corridor.spec.ts: "closes the submenu once the pointer settles over a sibling row".
12. `ngmenu-90` **keeps the submenu open while the pointer crosses the sibling rows toward the panel** (browser; covered)
    submenu: "keeps the submenu open while the pointer crosses a sibling item on its way to the submenu".
13. `ngmenu-91` **keeps the submenu open while the pointer rests on the padding beside a row** (browser; covered)
    brn-menu-bridge-corridor.spec.ts: "keeps the submenu open while the pointer rests on the padding beside a row".
14. `ngmenu-92` **closes once the pointer parks on the panel well clear of its rows** (browser; covered)
    brn-menu-bridge-corridor.spec.ts: "closes once the pointer parks on the panel well clear of its rows".

## menu-hover-focus.test.ts

1. `ngmenu-93` **leaves focus where it was when the pointer moves away** (browser; covered)
   brn-menu-hover-focus.spec.ts: "leaves focus where it was when the pointer moves away".
2. `ngmenu-94` **does not focus the trigger when nothing had focus before the hover** (browser; covered)
   brn-menu-hover-focus.spec.ts: "does not focus the trigger when nothing had focus before the hover".
3. `ngmenu-95` **leaves focus where it was across a trigger group handoff** (browser; covered)
   brn-menu-bridge-root.spec.ts: "leaves focus where it was across a trigger group handoff". The upstream trigger group with one menu is one `brnMenu` with two triggers here.
4. `ngmenu-96` **leaves focus where it was when another menu replaces one that still holds focus** (browser; covered)
   brn-menu-hover-focus.spec.ts: "leaves focus where it was when another menu opens before the first one has closed". The test asserts the end ng-primitives checks: focus back on the element that had it. On the step in between, for the owner: ng-primitives waits for focus on menu A's item (menu-hover-focus.test.ts:133); Base UI moves focus into a hover-opened root menu's list, since a hover open sets no open method (useOpenInteractionType.ts:13-25) yet the initial-focus effect runs on every open (FloatingFocusManager.tsx:694-716) and resolves to the list element (MenuPopup.tsx:80-91); spartan leaves focus where it was. Whether spartan follows Base UI here is open.

## menu-item-checkbox.test.ts

### NgpMenuItemCheckbox

1. `ngmenu-97` **should have role="menuitemcheckbox"** (browser; covered)
   brain: "gives a checkbox item its role and state".
2. `ngmenu-98` **should have aria-checked="false" when unchecked** (browser; covered)
   brain: "gives a checkbox item its role and state".
3. `ngmenu-99` **should toggle checked state on click** (browser; covered)
   brain: "toggles a checkbox item on a click and keeps the menu open".
4. `ngmenu-100` **should toggle back to unchecked on second click** (browser; covered)
   brain: "starts from the default, toggles on each click and keeps the state across close and reopen".
5. `ngmenu-101` **should NOT close the menu on click** (browser; covered)
   brain: "toggles a checkbox item on a click and keeps the menu open".
6. `ngmenu-102` **should close the menu when regular item is clicked** (browser; covered)
   brain: "runs the click handler, closes and returns focus to the trigger on a click".
7. `ngmenu-103` **should not toggle when disabled** (browser; covered)
   brain: "does not toggle a disabled checkbox item".
8. `ngmenu-104` **should show indicator with data-checked when checked** (browser; covered)
   composition: "marks the indicator checked once the checkbox item is checked".

### NgpMenuItemCheckbox in submenu

9. `ngmenu-105` **should NOT close the menu when checkbox in submenu is clicked** (browser; covered)
   composition: "toggles a checkbox item in a submenu on a click and keeps both menus open".
10. `ngmenu-106` **should toggle checkbox state without closing submenu** (browser; covered)
    composition: "toggles a checkbox item in a submenu on a click and keeps both menus open".
11. `ngmenu-107` **should close all menus when regular item in submenu is clicked** (browser; covered)
    submenu: "closes every level once when an item in the deepest submenu is clicked, and focuses the root trigger".
12. `ngmenu-108` **should NOT close the menu when checkbox in submenu is activated via Enter key** (browser; covered)
    composition: "toggles a checkbox item in a submenu with Enter and keeps both menus open".
13. `ngmenu-109` **should close all menus when regular item in submenu is activated via Enter key** (browser; covered)
    composition: "closes every menu when an ordinary item in a submenu is activated with Enter".
14. `ngmenu-110` **should close all menus when Escape is pressed on checkbox in submenu** (browser; covered)
    brn-menu-nested.spec.ts: "should close all menus when Escape is pressed on checkbox in submenu". Base UI closes only the submenu on Escape (`menu-50`), so the chain closes with `closeParentOnEsc` on each submenu, as for `ngmenu-196`.
15. `ngmenu-111` **should close only the submenu on Left Arrow from checkbox item** (browser; covered)
    composition: "closes only the submenu on ArrowLeft from a checkbox item".
16. `ngmenu-112` **should emit checkedChange on click but not update the DOM when controlled without round-trip** (browser; covered)
    composition: "emits a change but keeps the checkbox and radio items as bound when the owner does not write it back".
17. `ngmenu-113` **should start checked from ngpMenuItemCheckboxDefaultChecked and toggle uncontrolled** (browser; covered)
    brain: "starts from the default, toggles on each click and keeps the state across close and reopen".

## menu-item-hover.test.ts

1. `ngmenu-114` **focuses the hovered item without a focus ring** (browser; covered)
   hover: "focuses the hovered item without a focus ring".
2. `ngmenu-115` **moves the arrow keys on from the hovered item** (browser; covered)
   brain: "lets the pointer take the highlight after the keyboard, and the arrow keys go on from there".
3. `ngmenu-116` **follows the mouse again after the keyboard was used** (browser; covered)
   brain: "lets the pointer take the highlight after the keyboard, and the arrow keys go on from there".
4. `ngmenu-117` **does not focus an item under a pointer that has not moved** (browser; covered)
   hover: "focuses an item on the first pointer move after a keyboard open, even without movement [old-menu-9, ngmenu-117]". A recorded difference (Base UI wins), decided by the owner. ng-primitives drops any pointermove with zero movement. Base UI drops one only on WebKit (useListNavigation.ts:682-689 and 778-782, isStationaryWebKitPointer in utils/popups/event.ts:65-70, mui/base-ui#4002) and takes every other move, so a first move with no earlier point counts: Firefox and WebKit report zero movement for the first move after the pointer enters the document (old-menu-9). The menu holds the last point instead and ignores a move to it ("keeps the keyboard highlight on a second move to the point the pointer rests on [menu-605]").
5. `ngmenu-118` **leaves focus in the text field %s of the menu** (browser; covered)
   hover: "leaves focus in the text field %s of the menu".
6. `ngmenu-119` **takes focus from a control of the menu that is not a text field** (browser; covered)
   hover: "takes focus from a control of the menu that is not a text field".
7. `ngmenu-120` **leaves focus in a submenu while the pointer crosses a sibling toward it** (browser; covered)
   hover: "leaves focus in a submenu while the pointer crosses a sibling toward it".
8. `ngmenu-121` **does not focus a disabled item** (browser; covered)
   list: "does not focus a natively disabled item under the pointer" (a disabled item with `focusableWhenDisabled` off). An item that stays focusable when disabled is still highlighted by the pointer, as Base UI does (menu-603).
9. `ngmenu-122` **does not focus an item a touch passes over** (browser; covered)
   hover: "does not focus an item a touch passes over".
10. `ngmenu-123` **keeps focus in an open submenu when the pointer goes back over its trigger** (browser; covered)
    hover: "keeps focus in an open submenu when the pointer goes back over its trigger". Base UI wins and the difference is recorded: ng-primitives keeps focus on the submenu item the pointer left (menu-item-hover.test.ts:216-227); Base UI resets the highlight when the pointer leaves an item for something outside the list and moves focus to the popup (useListNavigation.ts:692-723, resetOnPointerLeave defaults to true in MenuRoot.tsx:62), so focus stays in the open submenu, on its popup, and the trigger does not take it.
11. `ngmenu-124` **focuses the hovered item of a context menu** (browser; covered)
    brn-menu-misc-focus.spec.ts: "focuses the item the pointer moves over".

## menu-item-radio.test.ts

### NgpMenuItemRadio

1. `ngmenu-125` **should have role="menuitemradio"** (browser; covered)
   brain: "gives radio items their role and state inside a labelled group".
2. `ngmenu-126` **should have aria-checked="true" for the selected item** (browser; covered)
   brain: "gives radio items their role and state inside a labelled group".
3. `ngmenu-127` **should select radio item on click** (browser; covered)
   brain: "selects a radio item on a click and keeps the menu open".
4. `ngmenu-128` **should NOT close the menu on click** (browser; covered)
   brain: "selects a radio item on a click and keeps the menu open".
5. `ngmenu-129` **should close the menu when regular item is clicked** (browser; covered)
   composition: "closes every menu on a click on an ordinary item, next to radio items that keep it open".
6. `ngmenu-130` **should not select when disabled** (browser; covered)
   brain: "does not select a disabled radio item, or any item of a disabled group".
7. `ngmenu-131` **should show indicator with data-checked for selected item** (browser; covered)
   composition: "marks only the indicator of the selected radio item".

### NgpMenuItemRadioGroup

8. `ngmenu-132` **should have role="group"** (browser; covered)
   brain: "gives radio items their role and state inside a labelled group".
9. `ngmenu-133` **should not re-emit when selecting already selected value** (browser; covered)
   brain: "does not emit again when the selected radio item is picked a second time".
10. `ngmenu-134` **should emit valueChange on select but not update the DOM when controlled without round-trip** (browser; covered)
    composition: "emits a change but keeps the checkbox and radio items as bound when the owner does not write it back".
11. `ngmenu-135` **should start from ngpMenuItemRadioGroupDefaultValue and select uncontrolled** (browser; covered)
    brain: "starts from the default, toggles on each click and keeps the state across close and reopen".

## menu-item-shortcut.test.ts

1. `ngmenu-136` **describes nothing without an id** (browser; covered)
   brn-menu-shortcut-placement.spec.ts: "describes nothing without an id".
2. `ngmenu-137` **describes its item and leaves the item named by its label** (browser; covered)
   shortcut: "describes its item and leaves the item named by its label".
3. `ngmenu-138` **sets the keys on the item as aria-keyshortcuts** (browser; covered)
   shortcut: "sets the keys on the item as aria-keyshortcuts".
4. `ngmenu-139` **follows a change of keys and drops them with the shortcut** (browser; covered)
   shortcut: "follows a change of keys and drops them with the shortcut".
5. `ngmenu-140` **drops each of the alternative keys a shortcut no longer has** (browser; covered)
   shortcut: "drops each of the alternative keys a shortcut no longer has".
6. `ngmenu-141` **keeps keys set on the item when a shortcut with the same keys changes** (browser; covered)
   shortcut: "keeps keys set on the item when a shortcut with the same keys changes".
7. `ngmenu-142` **keeps an aria-keyshortcuts set on the item** (browser; covered)
   shortcut: "keeps an aria-keyshortcuts set on the item".
8. `ngmenu-143` **keeps the keys of the shortcut that remains when another one goes** (browser; covered)
   shortcut: "keeps the keys of the shortcut that remains when another one goes".
9. `ngmenu-144` **leaves the aria attributes a consumer binds on an item without a shortcut** (browser; covered)
   shortcut: "leaves the aria attributes a consumer binds on an item without a shortcut".
10. `ngmenu-145` **leaves the value set on an item without a shortcut exactly as written** (browser; covered)
    shortcut: "leaves the value set on an item without a shortcut exactly as written".
11. `ngmenu-146` **adds the shortcut to an aria-describedby the consumer binds** (browser; covered)
    shortcut: "adds the shortcut to an aria-describedby the consumer binds".
12. `ngmenu-147` **keeps the shortcut when the aria-describedby the consumer binds changes** (browser; covered)
    shortcut: "keeps the shortcut when the aria-describedby the consumer binds changes".
13. `ngmenu-148` **lists keys two shortcuts share once and keeps them when one goes** (browser; covered)
    shortcut: "lists keys two shortcuts share once and keeps them when one goes".
14. `ngmenu-149` **keeps an aria-describedby set on the item** (browser; covered)
    shortcut: "keeps an aria-describedby set on the item".
15. `ngmenu-150` **works in checkbox and radio items** (browser; covered)
    shortcut: "works in checkbox and radio items".
16. `ngmenu-151` **describes its own item in a submenu** (browser; covered)
    shortcut: "describes its own item in a submenu".
17. `ngmenu-152` **sets the keys of a submenu item on that item** (browser; covered)
    shortcut: "sets the keys of a submenu item on that item".
18. `ngmenu-153` **sets the keys of a submenu checkbox item on that item** (browser; covered)
    shortcut: "sets the keys of a submenu checkbox item on that item".
19. `ngmenu-154` **works in a context menu item** (browser; covered)
    helm shortcut: "works in a context menu item".
20. `ngmenu-155` **sets the keys of a context submenu item on that item** (browser; covered)
    helm shortcut: "sets the keys of a context submenu item on that item".

## menu-keyboard-interaction.test.ts

### NgpMenu keyboard interaction

1. `ngmenu-156` **opens from the trigger with %s and focuses the first item** (browser; covered)
   brain: "opens with the %s key and highlights the first item".
2. `ngmenu-157` **skips disabled items with ArrowDown and wraps to the last enabled item with ArrowUp** (browser; covered)
   list: "skips a natively disabled item with the arrow keys"; list: "skips a natively disabled last item when ArrowUp wraps" (disabled items with `focusableWhenDisabled` off). An item that stays focusable when disabled takes part in keyboard navigation, as in Base UI (menu-15).
3. `ngmenu-158` **activates the focused item with Enter, closes, and returns focus to the trigger** (browser; covered)
   brain: "activates the highlighted item with the %s key".

### NgpMenuItemRadio keyboard and submenu composition

4. `ngmenu-159` **moves focus with arrow keys without selecting** (browser; covered)
   brain: "moves the highlight with the arrow keys, disabled items included".
5. `ngmenu-160` **selects the focused radio with %s and keeps the menu open** (browser; covered)
   composition: "selects the highlighted radio item with %s and keeps the menu open".
6. `ngmenu-161` **marks only the radio row that is also a submenu trigger as having a popup** (browser; not applicable)
   Not applicable: on 2026-12-12 the person decided that a menu-next radio item is not also a submenu trigger.
7. `ngmenu-162` **opens the submenu of a radio row on hover without selecting it** (browser; not applicable)
   Not applicable: on 2026-12-12 the person decided that a menu-next radio item is not also a submenu trigger.
8. `ngmenu-163` **opens the submenu of a radio row with ArrowRight without selecting it** (browser; not applicable)
   Not applicable: on 2026-12-12 the person decided that a menu-next radio item is not also a submenu trigger.
9. `ngmenu-164` **selects a radio row that is also a submenu trigger on click, opening its submenu and keeping the menu open** (browser; not applicable)
   Not applicable: on 2026-12-12 the person decided that a menu-next radio item is not also a submenu trigger.
10. `ngmenu-165` **checks a radio row that is also a submenu trigger once it is selected** (browser; not applicable)
    Not applicable: on 2026-12-12 the person decided that a menu-next radio item is not also a submenu trigger.
11. `ngmenu-166` **selects a radio inside a submenu while both panels stay open** (browser; covered)
    composition: "selects the highlighted radio item with %s and keeps the menu open".

## menu-modal.test.ts

1. `ngmenu-167` **makes the rest of the page inert, but not the trigger** (browser; covered)
   brn-menu-modal.spec.ts: "makes the rest of the page inert, but not the trigger". The menu blocks the page with a backdrop that leaves the trigger uncovered, as Base UI does, not with `inert`: the test checks what the pointer reaches.
2. `ngmenu-168` **closes on a click outside without letting the click through** (browser; covered)
   brn-menu-modal.spec.ts: "closes on a click outside without letting the click through".
3. `ngmenu-169` **returns focus to the trigger after a click outside** (browser; covered)
   brn-menu-modal.spec.ts: "returns focus to the trigger after a click outside".
4. `ngmenu-170` **lets the click through when it is not modal** (browser; covered)
   brn-menu-modal.spec.ts: "lets the click through when it is not modal".
5. `ngmenu-171` **keeps a submenu usable** (browser; covered)
   brn-menu-modal.spec.ts: "keeps a submenu usable". The menu blocks the page with a backdrop that leaves the trigger uncovered, as Base UI does, not with `inert`: the test checks what the pointer reaches.
6. `ngmenu-172` **closes the menu and its submenu together on a click outside both** (browser; covered)
   submenu: "closes every level on a press outside the deepest submenu".
7. `ngmenu-173` **closes only the submenu on a click in the root menu** (browser; covered)
   brn-menu-modal.spec.ts: "closes only the submenu on a click in the root menu". The menu blocks the page with a backdrop that leaves the trigger uncovered, as Base UI does, not with `inert`: the test checks what the pointer reaches.
8. `ngmenu-174` **is never modal when it opens on hover** (browser; covered)
   brn-menu-modal-hover.spec.ts: "is never modal when it opens on hover".
9. `ngmenu-175` **is modal when a menu that also opens on hover is opened by a click** (browser; covered)
   brn-menu-modal-hover.spec.ts: "is modal when a menu that also opens on hover is opened by a click".
10. `ngmenu-176` **is never modal in a trigger group** (browser; covered)
    brn-menu-trigger-group-modal.spec.ts: "is modal by default, as Base UI makes a menubar menu modal when its menubar is". Base UI wins and the difference is recorded: ng-primitives never makes a menu in a trigger group modal (menu-modal.test.ts:185-206); Base UI makes a menubar menu modal when the menubar is, and the menubar is modal by default (MenuPositioner.tsx:209-212, Menubar.tsx:42). The test asserts the backdrop and the scroll lock, and that the page is not made inert (a Base UI modal menu blocks pointer input, it does not trap focus).

### during its exit animation

11. `ngmenu-177` **makes the page inert again when it reopens** (browser; covered)
    brn-menu-modal.spec.ts: "makes the page inert again when it reopens". The menu blocks the page with a backdrop that leaves the trigger uncovered, as Base UI does, not with `inert`: the test checks what the pointer reaches.
12. `ngmenu-178` **is not modal when the pointer brings it back on hover** (browser; covered)
    brn-menu-modal-hover.spec.ts: "is not modal when the pointer brings it back on hover".

13. `ngmenu-179` **can be made modal from the config** (browser; gap)
    Missing: no menu test for this yet.

## menu-positioning.test.ts

1. `ngmenu-180` **should position the [ngpMenu] element for template-based menus** (browser; covered)
   brn-menu-position-outlet.spec.ts: "should position the [ngpMenu] element for template-based menus".
2. `ngmenu-181` **should position the host element for hostDirective-based menus** (browser; covered)
   brn-menu-position-outlet.spec.ts: "should position the host element for hostDirective-based menus".
3. `ngmenu-182` **should position the inner [ngpMenu] element for wrapped component menus** (browser; covered)
   brn-menu-position-outlet.spec.ts: "should position the inner [ngpMenu] element for wrapped component menus".
4. `ngmenu-183` **should position the inner [ngpMenu] element when a component class is passed directly** (browser; covered)
   brn-menu-position-outlet.spec.ts: "should position the inner [ngpMenu] element when a component class is passed directly".
5. `ngmenu-184` **should set data-placement on the [ngpMenu] element for wrapped menus** (browser; covered)
   brn-menu-position-outlet.spec.ts: "should set data-placement on the [ngpMenu] element for wrapped menus".
6. `ngmenu-185` **should update transform origin from the flipped placement** (browser; covered)
   brn-menu-position-outlet.spec.ts: "should update transform origin from the flipped placement".

## menu-primitive.test.ts

### NgpMenu › Focus Trap (WAI-ARIA compliance)

1. `ngmenu-186` **should have data-focus-trap attribute when opened via mouse click** (browser; not applicable)
   Not applicable: on 2026-12-12 the person decided that menu-next does not build ng-primitives' `data-focus-trap` marker attribute. The menu has no focus trap: brn-menu.spec.ts: "closes on Tab and moves focus to the element after the trigger".
2. `ngmenu-187` **should have data-focus-trap attribute when opened via keyboard** (browser; not applicable)
   Not applicable: on 2026-12-12 the person decided that menu-next does not build ng-primitives' `data-focus-trap` marker attribute. The menu has no focus trap: brn-menu.spec.ts: "closes on Tab and moves focus to the element after the trigger".
3. `ngmenu-188` **should have tabindex="-1" on menu for focus management** (browser; covered)
   brain: "gives the menu its role and the name of its trigger".

### NgpMenu › Basic Rendering

4. `ngmenu-189` **should render menu with role="menu"** (browser; covered)
   brain: "gives the menu its role and the name of its trigger".
5. `ngmenu-190` **should have data-overlay attribute on menu** (browser; not applicable)
   Not applicable: on 2026-12-12 the person decided that menu-next does not build ng-primitives' `data-overlay` marker attribute.

### NgpMenu › keyboard navigation

6. `ngmenu-191` **should NOT close menu on ArrowUp for bottom-placed menu** (browser; covered)
   composition: "does not close a menu below the trigger on ArrowUp".
7. `ngmenu-192` **should NOT close menu on ArrowDown for top-placed menu** (browser; covered)
   composition: "does not close a menu above the trigger on ArrowDown".
8. `ngmenu-193` **should close menu on Escape** (browser; covered)
   brain: "closes on Escape and returns focus to the trigger".

### NgpMenu › closeAllMenus

9. `ngmenu-194` **should close all nested menus when submenu item is clicked** (browser; covered)
   submenu: "closes every level once when an item in the deepest submenu is clicked, and focuses the root trigger".
10. `ngmenu-195` **should close both menu and submenu when clicking outside with submenu open** (browser; covered)
    submenu: "closes every level on a press outside the deepest submenu".
11. `ngmenu-196` **should close all menus when Escape is pressed in submenu** (browser; covered)
    submenu: "closes the parent too on Escape with closeParentOnEsc". Escape closes one level by default, as in Base UI (menu-50); `closeParentOnEsc` gives this behaviour.
12. `ngmenu-197` **should restore focus to root trigger when Escape is pressed in submenu (keyboard opened)** (browser; covered)
    submenu: "closes the parent too on Escape with closeParentOnEsc". Escape closes one level by default, as in Base UI (menu-50); `closeParentOnEsc` gives this behaviour.
13. `ngmenu-198` **should restore focus to root trigger when Enter is pressed on submenu item (keyboard opened)** (browser; covered)
    composition: "closes every menu when an ordinary item in a submenu is activated with Enter".

### NgpMenuTrigger › ARIA attributes

14. `ngmenu-199` **should have aria-haspopup="true"** (browser; covered)
    brain: "marks the trigger as a menu button and points it at the open menu". The value differs by design: spartan sets `aria-haspopup="menu"` as Base UI does (menu-583), which ARIA reads the same as `true`.
15. `ngmenu-200` **should have aria-expanded="false" when menu is closed** (browser; covered)
    brain: "marks the trigger as a menu button and points it at the open menu".
16. `ngmenu-201` **should have aria-expanded="true" when menu is open** (browser; covered)
    brain: "marks the trigger as a menu button and points it at the open menu".
17. `ngmenu-202` **should set aria-expanded="false" as soon as closing starts, before the exit animation ends** (browser; covered)
    brn-menu-nested.spec.ts: "should set aria-expanded="false" as soon as closing starts, before the exit animation ends".

### NgpMenuTrigger › toggle behavior

18. `ngmenu-203` **should open menu on first click** (browser; covered)
    brain: "opens on a click, focuses the menu itself and highlights nothing".
19. `ngmenu-204` **should close menu on second click** (browser; covered)
    brain: "closes again on a second click of the trigger".

### NgpMenuTrigger › disabled state

20. `ngmenu-205` **should not open menu when trigger is disabled** (browser; covered)
    brain: "does not open from a disabled trigger".

### NgpMenuTrigger › hover behavior with pointer tracking

21. `ngmenu-206` **should reset pointer tracking state when menu closes via item click** (browser; covered)
    brn-menu-hover-reopen.spec.ts: "resets the pointer tracking when the menu closes through an item click".

### NgpMenuItem disabled state

22. `ngmenu-207` **should have data-disabled attribute when disabled** (browser; covered)
    brain: "gives items, groups and separators their roles".
23. `ngmenu-208` **should NOT close the menu when a disabled item is clicked (item is inert)** (browser; covered)
    brain: "can highlight a disabled item but not activate it".

### NgpSubmenuTrigger › ARIA attributes

24. `ngmenu-209` **should have aria-haspopup attribute** (browser; covered)
    submenu: "describes the submenu on its trigger".
25. `ngmenu-210` **should have aria-expanded="false" when closed** (browser; covered)
    submenu: "describes the submenu on its trigger".
26. `ngmenu-211` **should have aria-expanded="true" when open** (browser; covered)
    submenu: "describes the submenu on its trigger".

### NgpSubmenuTrigger › Left Arrow navigation

27. `ngmenu-212` **should close submenu and focus the submenu trigger on Left Arrow** (browser; covered)
    submenu: "opens with ArrowRight and highlights the first item, closes with ArrowLeft and returns to the trigger".

### NgpSubmenuTrigger › disabled state

28. `ngmenu-213` **should not open submenu when disabled via click** (browser; covered)
    submenu: "does not open from a disabled trigger".

### NgpSubmenuTrigger › click behavior

29. `ngmenu-214` **should toggle submenu on click** (browser; covered)
    brn-submenu.spec.ts: "should toggle submenu on click".

### NgpMenuItem › closeAllMenus on selection

30. `ngmenu-215` **should call closeAllMenus when item is clicked** (browser; covered)
    brain: "runs the click handler, closes and returns focus to the trigger on a click".
31. `ngmenu-216` **should NOT call closeAllMenus when item is a submenu trigger** (browser; covered)
    submenu: "opens on a click, and only on a click when openOnHover is off".

### NgpMenuItem › Left Arrow navigation in submenu

32. `ngmenu-217` **should hide parent submenu trigger on Left Arrow** (browser; covered)
    submenu: "opens with ArrowRight and highlights the first item, closes with ArrowLeft and returns to the trigger".
33. `ngmenu-218` **should focus parent submenu trigger after hiding** (browser; covered)
    submenu: "opens with ArrowRight and highlights the first item, closes with ArrowLeft and returns to the trigger".

### NgpMenuItem › role attribute

34. `ngmenu-219` **should have role="menuitem"** (browser; covered)
    brain: "gives items, groups and separators their roles".

### NgpMenuItem closeOnSelect in submenu

35. `ngmenu-220` **should NOT close menus when clicking item with closeOnSelect=false (mouse)** (browser; covered)
    brain: "stays open when the item has closeOnClick off".
36. `ngmenu-221` **should NOT close menus when activating item with closeOnSelect=false via keyboard** (browser; covered)
    composition: "keeps the menus open when an item with closeOnClick off is activated with Enter".
37. `ngmenu-222` **should close all menus when clicking regular item in same submenu** (browser; covered)
    submenu: "closes every level once when an item in the deepest submenu is clicked, and focuses the root trigger".
38. `ngmenu-223` **should still close all menus on Escape even with closeOnSelect=false items** (browser; covered)
    brn-menu-nested.spec.ts: "should still close all menus on Escape even with closeOnSelect=false items". Base UI closes only the submenu on Escape (`menu-50`), so the chain closes with `closeParentOnEsc` on each submenu, as for `ngmenu-196`.

## menu-reference-hidden.test.ts

1. `ngmenu-224` **flags the menu while its trigger is scrolled out of view** (browser; covered)
   portal: "flags the menu while its trigger is scrolled out of view".

## menu-trigger-options.test.ts

### config provided on the trigger element

1. `ngmenu-225` **applies the configured placement** (browser; covered)
   brn-menu-options-trigger.spec.ts: "applies the configured placement".
2. `ngmenu-226` **closes the menu when a scrollable ancestor scrolls** (browser; covered)
   brn-menu-options-trigger.spec.ts: "closes the menu when a scrollable ancestor scrolls".
3. `ngmenu-227` **stays open when a scroll event fires inside the menu content** (browser; covered)
   brn-menu-options-trigger.spec.ts: "stays open when a scroll event fires inside the menu content".

### offset

4. `ngmenu-228` **applies an object offset on both the main and cross axis** (browser; covered)
   brn-menu-options-trigger.spec.ts: "applies an offset on both the main and cross axis".
5. `ngmenu-229` **applies a numeric submenu offset along the main axis** (browser; covered)
   brn-menu-options-trigger.spec.ts: "applies a numeric submenu offset along the main axis".

### open triggers

6. `ngmenu-230` **waits for the show delay before opening on hover** (browser; covered)
   brn-menu-options-trigger.spec.ts: "waits for the show delay before opening on hover".
7. `ngmenu-231` **does not open on click when only hover is enabled** (browser; gap)
   Missing: no menu test for this yet.
8. `ngmenu-232` **opens on Down Arrow when the arrowkey trigger is enabled and focuses the first item** (browser; covered)
   brn-menu-options-trigger.spec.ts: "opens on Down Arrow and focuses the first item, but not on Left Arrow".
9. `ngmenu-233` **toggles on Enter when the enter trigger is enabled** (browser; covered)
   brn-menu-options-trigger.spec.ts: "toggles on Enter".

## menu-trigger-programmatic.test.ts

1. `ngmenu-234` **opens and closes through show() and hide() while the trigger is disabled** (browser; covered)
   brn-menu-options-programmatic.spec.ts: "opens and closes from code while the trigger is disabled".
2. `ngmenu-235` **applies a placement set through setPlacement() to the trigger and the menu** (browser; gap)
   Missing: no menu test for this yet.
3. `ngmenu-236` **passes the context to the template variable and to content injecting the trigger state** (browser; covered)
   brn-menu-options-programmatic.spec.ts: "passes the payload to the template variable and to content injecting the menu".
4. `ngmenu-237` **reflects context updated while the menu is open** (browser; covered)
   brn-menu-options-programmatic.spec.ts: "reflects a payload updated while the menu is open".
5. `ngmenu-238` **closes when content calls hide() on the injected trigger state** (browser; covered)
   brn-menu-options-programmatic.spec.ts: "closes when content calls close() on the injected menu".
6. `ngmenu-239` **ignores clicks when no open triggers are enabled but still opens through show()** (browser; gap)
   Missing: no menu test for this yet.
7. `ngmenu-240` **opens content supplied through setMenu()** (browser; gap)
   Missing: no menu test for this yet.
8. `ngmenu-241` **exposes the flipped placement to content that injects the overlay** (browser; covered)
   brn-menu-options-programmatic.spec.ts: "exposes the flipped placement to content that injects the menu".

## menu-trigger.test.ts

1. `ngmenu-242` **should open a menu on click** (browser; covered)
   brain: "opens on a click, focuses the menu itself and highlights nothing".
2. `ngmenu-243` **should close previous menu when combining tooltip with menu on buttons (fixes #728)** (browser; covered)
   brn-menu-misc-content.spec.ts: "closes the first menu when the second button opens its own".

### container

3. `ngmenu-244` **should attach the menu to a custom container when provided via the input** (browser; covered)
   brn-menu-portal-container-change.spec.ts: "holds the menu".
4. `ngmenu-245` **should expose container on the injected state so it can be set programmatically (fixes #782)** (browser; covered)
   brn-menu-portal-container-change.spec.ts: "can be set from code, for a menu and for its submenu". Upstream calls `setContainer()` on the state; here code sets the value the `container` of the portal is bound to.
5. `ngmenu-246` **should honour setContainer() called after the menu has already been opened (fixes #928)** (browser; covered)
   brn-menu-portal-container-change.spec.ts: "is the new one at the next opening, after the menu was open in another". Upstream calls `setContainer()`; here the bound value changes.
6. `ngmenu-247` **should render menu into updated container when [ngpMenuTriggerContainer] changes between opens** (browser; covered)
   brn-menu-portal-container-change.spec.ts: "is the new one at the next opening, after the menu was open in another".

### dynamic content

7. `ngmenu-248` **should render the new template when the reference changes while closed** (browser; covered)
   brn-menu-misc-content.spec.ts: "shows the new content when it changes while the menu is closed".
8. `ngmenu-249` **should swap the open menu when the reference changes while open** (browser; covered)
   brn-menu-misc-content.spec.ts: "swaps the open menu to the new content when it changes while open".

## menu-typeahead.test.ts

1. `ngmenu-250` **moves focus to the next item that starts with the typed character** (browser; covered)
   brain: "highlights the item that starts with the typed text".
2. `ngmenu-251` **matches the characters typed in quick succession as one prefix** (unit; covered)
   typeahead: "narrows the match as more letters are typed".
3. `ngmenu-252` **cycles through the items that start with a repeated character** (unit; covered)
   typeahead: "cycles through the items of one letter when it is typed again".
4. `ngmenu-253` **wraps around to the first items** (unit; covered)
   typeahead: "starts after the highlighted item and wraps around".
5. `ngmenu-254` **ignores case** (unit; covered)
   typeahead: "finds the first item that starts with the typed letter, whatever its case".
6. `ngmenu-255` **skips disabled items** (browser; covered)
   list: "skips natively disabled items when typing" (disabled items with `focusableWhenDisabled` off). Typing still finds an item that stays focusable when disabled, as in Base UI (menu-17).
7. `ngmenu-256` **starts a new search after a pause** (unit; covered)
   typeahead: "starts a new search once the reset time has passed".
8. `ngmenu-257` **leaves focus where it is when nothing matches** (browser; covered)
   brain: "does not find an item hidden with CSS by typing, and stays put when nothing matches".
9. `ngmenu-258` **cancels the default action of a character it handles** (browser; covered)
   brain: "cancels the default action of the navigation keys and of a typed letter, but not of a letter with Ctrl".
10. `ngmenu-259` **lets Space activate the focused item once a search is over** (browser; covered)
    brn-menu-typeahead.spec.ts: "lets Space activate the focused item once a search is over".
11. `ngmenu-260` **leaves a character typed with %s alone** (browser; covered)
    brain: "cancels the default action of the navigation keys and of a typed letter, but not of a letter with Ctrl".
12. `ngmenu-261` **continues a search with Space** (browser; covered)
    brain: "takes a space as text while typing, without activating the item".
13. `ngmenu-262` **leaves typing in a field inside an item alone** (browser; covered)
    brn-menu-typeahead.spec.ts: "leaves typing in a field inside an item alone".
14. `ngmenu-263` **types a character entered with AltGr** (browser; covered)
    brn-menu-typeahead.spec.ts: "types a character entered with AltGr".
15. `ngmenu-264` **leaves keys that type no character alone** (unit; covered)
    typeahead: "takes single characters only, and none with a modifier".
16. `ngmenu-265` **focuses a submenu trigger without opening its submenu** (browser; covered)
    submenu: "highlights a submenu trigger by its first letter without opening it, and Space while typing does not open it either".
17. `ngmenu-266` **works in a context menu** (browser; covered)
    brn-menu-misc-focus.spec.ts: "moves focus to the item whose label starts with the typed letter".

## nested-submenu.test.ts

1. `ngmenu-267` **keeps a nested submenu open once the pointer reaches its panel** (browser; covered)
   brn-menu-nested.spec.ts: "keeps a nested submenu open once the pointer reaches its panel".
2. `ngmenu-268` **keeps the level-1 submenu open while the pointer moves within its panel** (browser; covered)
   brn-menu-nested.spec.ts: "keeps the level-1 submenu open while the pointer moves within its panel".
3. `ngmenu-269` **closes the whole chain when the root menu closes** (browser; covered)
   composition: "closes the whole chain when the root trigger is clicked again".
4. `ngmenu-270` **closes the whole chain when an item in the nested submenu is selected** (browser; covered)
   submenu: "closes every level once when an item in the deepest submenu is clicked, and focuses the root trigger".
5. `ngmenu-271` **closes the whole chain when Escape is pressed inside the nested submenu** (browser; covered)
   brn-menu-nested.spec.ts: "closes the whole chain when Escape is pressed inside the nested submenu". Base UI closes only the submenu on Escape (`menu-50`), so the chain closes with `closeParentOnEsc` on each submenu, as for `ngmenu-196`.
6. `ngmenu-272` **closes the nested submenu when a sibling item in the level-1 panel is hovered** (browser; covered)
   submenu: "closes a third level on a sibling hover and keeps the second level open".

## submenu-custom-content.test.ts

1. `ngmenu-273` **stays open after the pointer leaves the trigger once the content reports the pointer over it** (browser; covered)
   brn-menu-position-click.spec.ts: "stays open once the pointer reports it is over the submenu, however long it rests".

## submenu-trigger.test.ts

### NgpSubmenuTrigger viewport awareness › data-placement attribute

1. `ngmenu-274` **should set data-placement on the submenu when opened** (browser; covered)
   submenu: "places the submenu beside its trigger, aligned with its top". spartan names the placement `data-side` (and `data-align`), not `data-placement`.

### NgpSubmenuTrigger viewport awareness › flip configuration

2. `ngmenu-275` **should pass flip=true to the submenu overlay when flip is enabled by default** (browser; covered)
   brn-menu-position-submenu.spec.ts: "should flip submenu placement before shift when positioned near viewport edge".
3. `ngmenu-276` **should pass flip=false to the submenu overlay when flip is disabled** (browser; covered)
   brn-menu-position-submenu.spec.ts: "should not flip when flip is disabled even near viewport edge".

### NgpSubmenuTrigger viewport awareness › viewport-aware flip behavior

4. `ngmenu-277` **should flip submenu placement before shift when positioned near viewport edge** (browser; covered)
   brn-menu-position-submenu.spec.ts: "should flip submenu placement before shift when positioned near viewport edge".
5. `ngmenu-278` **should not flip when flip is disabled even near viewport edge** (browser; covered)
   brn-menu-position-submenu.spec.ts: "should not flip when flip is disabled even near viewport edge".

### NgpSubmenuTrigger viewport awareness › custom placement

6. `ngmenu-279` **should use left-start placement when specified** (browser; covered)
   brn-menu-position-submenu.spec.ts: "should use left-start placement when specified".
7. `ngmenu-280` **should apply custom placement when specified** (browser; covered)
   brn-menu-position-submenu.spec.ts: "should apply custom placement when specified".

### NgpSubmenuTrigger viewport awareness › container

8. `ngmenu-281` **should attach the submenu to a custom container when provided via the input (fixes #792)** (browser; covered)
   brn-menu-position-submenu.spec.ts: "should attach the submenu to a custom container when provided via the input (fixes #792)".
9. `ngmenu-282` **should expose container on the injected state so it can be set programmatically (fixes #792)** (browser; covered)
   brn-menu-portal-container-change.spec.ts: "can be set from code, for a menu and for its submenu". Upstream calls `setContainer()` on the state; here code sets the value the `container` of the portal is bound to.
10. `ngmenu-283` **should render submenu into updated container when [ngpSubmenuTriggerContainer] changes between opens** (browser; covered)
    brn-menu-position-submenu.spec.ts: "should render submenu into updated container when [ngpSubmenuTriggerContainer] changes between opens".

### NgpSubmenuTrigger dynamic content

11. `ngmenu-284` **should swap the open submenu when the reference changes** (browser; covered)
    brn-menu-position-submenu.spec.ts: "should swap the open submenu when the reference changes".

### NgpSubmenuTrigger click activation

12. `ngmenu-285` **should keep a hover-opened submenu open when its trigger is clicked with a mouse** (browser; covered)
    brn-menu-position-click.spec.ts: "should keep a hover-opened submenu open when its trigger is clicked with a mouse".
13. `ngmenu-286` **should open the submenu on a mouse click and keep it open on a second click** (browser; covered)
    brn-menu-position-click.spec.ts: "opens the submenu on a mouse click with hover opening off, and closes it on a second click, as Base UI useClick toggles" and "keeps a submenu the pointer opened open through two mouse clicks on its trigger". Base UI wins and the difference is recorded: ng-primitives opens a submenu on a mouse click and keeps it open on a second one (submenu-trigger.test.ts:697); Base UI's submenu trigger ignores a mouse press while it opens on hover and keeps a hover-opened submenu open, and with hover opening off a repeated click toggles it closed (MenuSubmenuTrigger.tsx:176-187, useClick `toggle`, `ignoreMouse` and `stickIfOpen`). A click with no hover before it leaves the submenu closed (`menu-522`). 1.x (CdkMenuTrigger `_handleClick` toggles) opened and closed a submenu on every click; the migration row `submenu-trigger-click` (tools/migration/menu-rows.json, in the maps of all three menus) records the change.
14. `ngmenu-287` **should open the submenu on a touch tap and close it on a second tap** (browser; covered)
    brn-menu-position-click.spec.ts: "should open the submenu on a touch tap and close it on a second tap".
15. `ngmenu-288` **should toggle on a click without a pointerdown after a mouse press that %s** (browser; gap)
    Missing: no menu test for this yet.
16. `ngmenu-289` **should toggle on a click after a secondary-button press** (browser; gap)
    Missing: no menu test for this yet.
17. `ngmenu-290` **should still toggle the submenu on keyboard activation** (browser; covered)
    brn-menu-position-click.spec.ts: "should still toggle the submenu on keyboard activation".

### NgpSubmenuTrigger focus after a click on a hover-opened submenu, %s listening first

18. `ngmenu-291` **should move focus into the submenu on a mouse click** (browser; covered)
    brn-submenu-trigger-press.spec.ts: "keeps a submenu the pointer opened open, with focus on its trigger, when the trigger is clicked". Base UI wins and the difference is recorded: ng-primitives moves focus into the submenu on the click (submenu-trigger.test.ts:863-868); Base UI ignores a mouse press on a submenu trigger that opens on hover and keeps the submenu open (MenuSubmenuTrigger.tsx:176-187), so the submenu stays open and focus stays on its trigger.
19. `ngmenu-292` **should return focus to the menu trigger on Escape** (browser; covered)
    brn-submenu-trigger-press.spec.ts: "closes only the submenu on Escape after a click on a submenu the pointer opened". Base UI wins and the difference is recorded: ng-primitives closes the whole menu and focuses the root trigger (submenu-trigger.test.ts:870-879); with focus on the submenu trigger, Base UI closes only the hover-opened submenu and keeps the parent open (MenuRoot.test.tsx:1177-1195, `menu-29`), so focus stays on the submenu trigger.
20. `ngmenu-293` **should move focus into the open submenu on ArrowRight** (browser; covered)
    submenu: "moves focus into a submenu the pointer opened with ArrowRight".
21. `ngmenu-294` **should move focus into the open submenu on ArrowLeft in RTL** (browser; covered)
    brn-menu-position-click.spec.ts: "should move focus into the open submenu on ArrowLeft in RTL".

## MenuRoot.test.tsx

### Moved from Not applicable

1. `menu-699` **unmounts the popup when a layout effect closes it on mount** (browser; gap)
   Missing: a menu that its owner closes in the same tick it opens should not leave its content mounted; no test yet.
2. `menu-700` **unmounts the popup when a layout effect closes it right after a press opens it** (browser; covered)
   brn-menu-root-b-mount.spec.ts: "unmounts the menu when its owner closes it right after a press opened it".
3. `menu-702` **completes initial opening once when a later update replaces the container ref** (browser; covered)
   brn-menu-root-b-mount.spec.ts: "reports the first opening once when the portal container is replaced while it opens".

## MenuStore.test.ts

### Moved from Not applicable

1. `menu-740` **keeps the event of a click open when a hover open follows** (browser; gap)
   Missing: the popover keeps the reason of the click that opened the menu when a hover open follows (`api.reason()`); no menu test yet.
2. `menu-741` **clears the event when the menu closes** (browser; gap)
   Missing: the popover clears the open reason when the menu closes; no menu test yet.
3. `menu-742` **records the event of the latest open change** (react-only: MenuStore.test.ts:51, internal store field)
   Two readers agree: `lastOpenChangeEvent` is a store field nothing public reports; `api.reason()` keeps the reason of the open, which is `menu-740`. Its one upstream use, the outside press of a context menu, belongs to a context-menu trace.
4. `menu-748` **places a submenu in its parent menu's tree and follows that tree** (browser; covered)
   brn-submenu-trigger-tree.spec.ts: "counts a press inside the submenu as inside the popover and the menu, and an outside press closes all three".
5. `menu-744` **moves the same node to the active trigger's location and back when the trigger is gone** (browser; missing feature)
   Missing: spartan has no detached triggers, so a menu never moves between trigger locations (see the detached-trigger traces).
6. `menu-745` **keeps the trigger's missing parent instead of the Root's** (browser; missing feature)
   Missing: needs detached triggers, which spartan does not have.
7. `menu-746` **stays in its own tree while the active trigger sits outside any tree** (browser; missing feature)
   Missing: needs detached triggers, which spartan does not have.
8. `menu-747` **updates the parent in place when the active trigger moves within the same tree** (browser; missing feature)
   Missing: needs detached triggers, which spartan does not have.
9. `menu-749` **removes the node and stops following the location once unregistered** (browser; covered)
   submenu: "is no longer told about its parent once it is destroyed".

## MenuTrigger.react17.test.tsx

### Moved from Not applicable

1. `menu-752` **opens on hover** (browser; missing feature)
   Duplicates menu-67 (a root trigger that opens on hover); parity only shares across inventories, so it is marked like menu-67.
2. `menu-753` **keeps the server-rendered trigger and opens the popup on hover after hydration** (browser; missing feature)
   Like menu-752: a root trigger that opens on hover (menu-67) is not offered; hydration keeping the trigger node is not tested either.

## menuTreeEvents.test.ts

### Moved from Not applicable

1. `menu-755` **returns the same events for the same popup tree** (react-only: menuTreeEvents.test.ts:6, internal emitter)
   Two readers agree: the test reads the event bus Base UI keeps per tree in a `WeakMap`; a consumer cannot reach it.
2. `menu-756` **keeps the events of different popup trees apart** (react-only: menuTreeEvents.test.ts:16, internal emitter)
   Two readers agree: the same internal emitter as `menu-755`. What a user sees, a press on an item of one menu leaves a separate open menu open, belongs to a trace of its own.

## MenuFilterRoot.react17.test.tsx

### Moved from Not applicable

1. `menu-726` **omits partial ids during SSR and wires relationships after hydration** (browser; gap)
   Missing: with Angular SSR, the menu ids and the relations between its parts should be wired after hydration; no test yet.

## FilterDropdownRoot.test.tsx

### <FilterDropdown.Root />

1. `menu-760` **renders the expected markup and ARIA relationships** (browser; covered)
   brn-menu-filter-parts.spec.ts: "renders the expected markup and relationships".
2. `menu-761` **keeps focus on the input when the list or popup background is clicked** (browser; covered)
   brn-menu-filter-list-press.spec.ts: "stays in the input for a press on the list and on the edge of the popup".
3. `menu-762` **focuses the input when the pointer enters or the popup itself receives focus** (browser; covered)
   brn-menu-filter-list-press.spec.ts: "goes to the input when the mouse enters the popup, or the popup itself gets it".
4. `menu-763` **does not focus a parent input when the pointer enters a portalled nested popup** (browser; covered)
   brn-submenu-filter-pointer.spec.ts: "moves the focus into the input of a submenu once it is over its popup".
5. `menu-764` **does not focus a parent input when the pointer enters an inline nested popup** (browser; covered)
   brn-submenu-filter-kept.spec.ts: "takes the focus into a submenu whose popup is inside that of the menu".
6. `menu-765` **updates relationships when id props change** (browser; covered)
   brn-menu-filter-parts.spec.ts: "keeps the relationships when the ids change".
7. `menu-766` **releases id overrides when their props are removed** (browser; covered)
   brn-menu-filter-parts.spec.ts: "returns to the generated ids when the app takes its own away".
8. `menu-767` **keeps the live region in sync with a changing Empty message** (browser; covered)
   brn-menu-filter-changes.spec.ts: "keeps Empty in step with a message that changes".

### <FilterDropdown.Root /> › prop: filter with null

9. `menu-768` **clears a stale highlight when the item set changes** (browser; covered)
   brn-menu-filter-changes.spec.ts: "clear a stale highlight when they change".
10. `menu-769` **keeps autoHighlight seeding the first item** (browser; covered)
    brn-menu-filter-changes.spec.ts: "keep the first one highlighted with autoHighlight".

### <FilterDropdown.Root />

11. `menu-770` **clears a stale highlight when items change with an empty query** (browser; covered)
    brn-menu-filter-changes.spec.ts: "clear a stale highlight when they change with an empty query".
12. `menu-771` **resets keyboard modality on reopen without flashing on close** (browser; covered)
    brn-menu-filter-changes.spec.ts: "shows the ring again when the app reopens the menu, and not while it closes".

## FilterDropdownClear.test.tsx

### <FilterDropdown.Clear />

1. `menu-772` **describeConformance in FilterDropdownClear.test.tsx** (browser; missing feature)
   `brnMenuClear` is a directive on a `button`; upstream checks the ref type and the render prop of `Menu.Clear`.
2. `menu-773` **does not render when the filter value is empty** (browser; covered)
   brn-menu-filter-changes.spec.ts: "is not shown while the query is empty".
3. `menu-774` **clears the filter value and focuses the input when clicked** (browser; covered)
   brn-menu-filter-changes.spec.ts: "clears the query, focuses the input and goes away". A difference from Base UI: ours focuses the input before the app hears about the cleared query, so an app that throws there does not lose the focus; Base UI focuses it after (packages/react/src/filter-dropdown/clear/FilterDropdownClear.tsx:57-58). Test: "focuses the input before the app hears about it, where Base UI does it after".
4. `menu-775` **does nothing when disabled** (browser; covered)
   brn-menu-filter-changes.spec.ts: "does nothing while %s is disabled".
5. `menu-776` **ignores a click on a disabled non-native button** (browser; missing feature)
   `brnMenuClear` only matches a `button`; upstream renders `Menu.Clear` as a disabled non-button.

## FilterDropdownInput.webkit.test.tsx

### FilterDropdownInput (WebKit)

1. `menu-777` **$name: passes focus through the popup when an arrow key returns to the input** (browser; covered)
   brn-menu-filter-webkit.spec.ts: "passes the focus through the popup when an arrow key returns to the input".

## getFilterKeyAction.test.ts

### getFilterKeyAction

1. `menu-778` **vertical: %s** (unit; covered)
   filter-keys.spec.ts (core/pure): "vertical: %s [menu-778]". The same cases with the same expected actions as Base UI filter-dropdown/utils/getFilterKeyAction.test.ts; the key mapping and its spec live in core/pure (filter-keys.ts), where the menu model can use it.
2. `menu-779` **vertical with a query (RTL: $rtl): $key with the caret at the $caret (submenu trigger: $submenu)** (unit; covered)
   filter-keys.spec.ts (core/pure): "vertical with a query (RTL: $rtl): $key with the caret at the $caret (submenu trigger: $submenu) [menu-779]". The same cases with the same expected actions as Base UI filter-dropdown/utils/getFilterKeyAction.test.ts; the key mapping and its spec live in core/pure (filter-keys.ts), where the menu model can use it.
3. `menu-780` **horizontal: %s** (unit; covered)
   filter-keys.spec.ts (core/pure): "horizontal: %s [menu-780]". The same cases with the same expected actions as Base UI filter-dropdown/utils/getFilterKeyAction.test.ts; the key mapping and its spec live in core/pure (filter-keys.ts), where the menu model can use it.
4. `menu-781` **vertical without caret info (select): %s** (unit; covered)
   filter-keys.spec.ts (core/pure): "vertical without caret info (select): %s [menu-781]". The same cases with the same expected actions as Base UI filter-dropdown/utils/getFilterKeyAction.test.ts; the key mapping and its spec live in core/pure (filter-keys.ts), where the menu model can use it.

## internals/filter.test.ts

### getFilter

1. `menu-782` **caches different locales separately** (model; covered)
   brn-menu-locale.spec.ts: "gives each locale its own matches, also when it changes back". Upstream compares two cached filters; here the matches change with the `locale` input, which brn-menu-filter-item-changes.spec.ts shows in the page.
2. `menu-783` **caches equivalent locale inputs** (model; missing feature)
   Not decided yet: upstream checks the cache behind `getFilter`; our `locale` input builds its filter in a `computed`.
3. `menu-784` **matches locale-aware substrings without accent sensitivity** (unit; covered)
   filter-match.spec.ts (core/pure): "matches locale-aware substrings without accent sensitivity [menu-784]". It asserts what Base UI internals/filter.test.ts:19-23 asserts ("Résumé" contains "resume"); the match lives in core/pure (filter-match.ts).

## internals/useItemRegistry.test.tsx

### useItemRegistry

1. `menu-785` **publishes one immutable snapshot for all registrations in a commit** (browser; missing feature)
   Not decided yet: upstream checks its React registry, which publishes a snapshot per commit.
2. `menu-786` **publishes every registration under StrictMode double effects** (browser; missing feature)
   Not decided yet: upstream checks its React registry, which publishes a snapshot per commit.
3. `menu-787` **publishes an empty snapshot once the last item unregisters** (browser; covered)
   brn-menu-filter-item-changes.spec.ts: "leaves an empty menu once the last item goes away". Upstream reads its registry; here the menu shows its empty text and no key highlights anything.

## Not applicable

Base UI, React itself:

3. `menu-701` **does not emit the nested modal warning in production** (react-only: MenuRoot.test.tsx, React rendering; a development warning's production build, as menu-751)
4. `menu-703` **does not re-render the trigger while navigating the list** (react-only: MenuRoot.test.tsx, React rendering)
5. `menu-704` **releases them under StrictMode** (react-only: MenuRoot.test.tsx, React rendering)
6. `menu-705` **notifies submenu subscribers when shared parent state changes under StrictMode** (react-only: MenuRoot.test.tsx, React rendering)
7. `menu-706` **describeConformance in MenuArrow.test.tsx** (react-only: MenuArrow.test.tsx, ref type and render prop)
8. `menu-707` **describeConformance in MenuBackdrop.test.tsx** (react-only: MenuBackdrop.test.tsx, ref type and render prop)
9. `menu-708` **describeConformance in MenuCheckboxItemIndicator.test.tsx** (react-only: MenuCheckboxItemIndicator.test.tsx, ref type and render prop)
10. `menu-709` **describeConformance in MenuCheckboxItem.test.tsx** (react-only: MenuCheckboxItem.test.tsx, ref type and render prop)
11. `menu-710` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
12. `menu-711` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
13. `menu-712` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
14. `menu-713` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
15. `menu-714` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
16. `menu-715` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
17. `menu-716` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
18. `menu-717` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
19. `menu-718` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
20. `menu-719` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
21. `menu-720` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
22. `menu-721` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
23. `menu-722` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
24. `menu-723` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
25. `menu-724` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
26. `menu-725` **describeConformance in MenuFilterParts.test.tsx** (react-only: MenuFilterParts.test.tsx, ref type and render prop)
27. `menu-727` **registers a submenu trigger after fallback ids resolve** (react-only: MenuFilterRoot.react17.test.tsx, React 17 rendering)
28. `menu-728` **describeConformance in MenuGroupLabel.test.tsx** (react-only: MenuGroupLabel.test.tsx, ref type and render prop)
29. `menu-729` **describeConformance in MenuGroup.test.tsx** (react-only: MenuGroup.test.tsx, ref type and render prop)
30. `menu-730` **describeConformance in MenuItem.test.tsx** (react-only: MenuItem.test.tsx, ref type and render prop)
31. `menu-731` **describeConformance in MenuLinkItem.test.tsx** (react-only: MenuLinkItem.test.tsx, ref type and render prop)
32. `menu-732` **describeConformance in MenuList.test.tsx** (react-only: MenuList.test.tsx, ref type and render prop)
33. `menu-733` **does not re-render an inactive trigger when the list mounts** (react-only: MenuList.test.tsx, React rendering)
34. `menu-734` **describeConformance in MenuPopup.test.tsx** (react-only: MenuPopup.test.tsx, ref type and render prop)
35. `menu-735` **describeConformance in MenuPortal.test.tsx** (react-only: MenuPortal.test.tsx, ref type and render prop)
36. `menu-736` **describeConformance in MenuPositioner.test.tsx** (react-only: MenuPositioner.test.tsx, ref type and render prop)
37. `menu-737` **describeConformance in MenuRadioGroup.test.tsx** (react-only: MenuRadioGroup.test.tsx, ref type and render prop)
38. `menu-738` **describeConformance in MenuRadioItemIndicator.test.tsx** (react-only: MenuRadioItemIndicator.test.tsx, ref type and render prop)
39. `menu-739` **describeConformance in MenuRadioItem.test.tsx** (react-only: MenuRadioItem.test.tsx, ref type and render prop)
40. `menu-743` **registers one node in the menu's own tree, under the node the Root renders in** (react-only: MenuStore.test.ts, Base UI's store and its floating tree nodes)
    submenu: "is no longer told about its parent once it is destroyed".
41. `menu-750` **describeConformance in MenuSubmenuTrigger.test.tsx** (react-only: MenuSubmenuTrigger.test.tsx, ref type and render prop)
42. `menu-751` **does not inspect rendered disabled elements in production** (react-only: MenuSubmenuTrigger.test.tsx, React rendering)
43. `menu-754` **describeConformance in MenuTrigger.test.tsx** (react-only: MenuTrigger.test.tsx, ref type and render prop)
44. `menu-757` **describeConformance in MenuViewport.test.tsx** (react-only: MenuViewport.test.tsx, ref type and render prop)
45. `menu-758` **is called on open in the commit that mounts the popup** (react-only: Shared suite: popupConformanceTests, React rendering)
46. `menu-759` **passes the same state object while nothing it holds changes** (react-only: Shared suite: positionerConformanceTests, React rendering)

## 1.x

### libs/helm/dropdown-menu/src/lib/hlm-dropdown-menu.spec.ts

1. `old-menu-1` **derives a vertical data-side for a vertically placed menu** (browser; covered)
   helm: "opens below the trigger, aligned to its start with a 4px gap, with the slots and classes on every part".
2. `old-menu-2` **derives a horizontal data-side from the trigger side** (browser; covered)
   arrow: "opens a menu to the right on its first item on Right Arrow".
3. `old-menu-3` **repositions a reused overlay when side changes between opens** (browser; covered)
   brain: "places the kept menu on the new side when the side changes between openings" (a kept-mounted menu opened below, closed, set to `side="top"` and opened above its trigger; the styled dropdown menu has no `side` input, so the test is on `brnMenu`).

### apps/ui-e2e/src/menu/dropdown-menu-data-side.spec.ts

1. `old-menu-4` **derives data-side for the root menu and submenu from the resolved position** (browser; covered)
   e2e: "opens on click below the start of the trigger, with the menu roles and no item highlighted" checks the root menu, and "a submenu opens on hover beside its trigger, stays open on the way to it and closes with the whole menu on an item click" the submenu.

### apps/ui-e2e/src/menu/dropdown-menu.manual.spec.ts

1. `old-menu-5` **down on open button should open, up and down should navigate, right over sub menu should open submenu, and left on sub should close it, and escape open should close dropdown completely** (browser; covered)
   e2e: "opens with Enter on the first item and with ArrowUp on the last, and Escape returns focus to the trigger" opens with ArrowDown and returns focus on Escape; "ArrowRight opens a submenu on its first item, ArrowLeft closes it, and Escape closes one level" moves, opens and closes the submenu.

### apps/ui-e2e/src/menu/dropdown-menu.spec.ts

1. `old-menu-6` **click on open button should open, menu item GitHub that has [disabled]="false" should not be disabled. Support that has [disabled]="true" should be disabled** (browser; breaking dropdown-menu-1x:item-disabled)
   Intended change: a disabled item that is a native button gets `aria-disabled="true"` and stays focusable, where 1.x set the native `disabled` attribute (brain: "can highlight a disabled item that is a native button"). The rest, helm: "leaves an item bound to [disabled]="false" enabled, and marks one bound to true with aria-disabled".
2. `old-menu-7` **click on open button should open, hover over sub menu should open submenu, and click on open button again should close** (browser; covered)
   e2e: "a submenu opens on hover beside its trigger, stays open on the way to it and closes with the whole menu on an item click". composition: "closes the whole chain when the root trigger is clicked again".
3. `old-menu-8` **hovering from an open submenu to a sibling item closes only the submenu, not the dropdown** (browser; covered)
   e2e: "a sibling item closes the submenu when the pointer moves onto it".
4. `old-menu-9` **opening a submenu with the keyboard then moving the mouse keeps the dropdown open** (browser; covered)
   e2e: "a submenu opened with ArrowRight closes, and the menu stays open, when the pointer moves onto a sibling item" (issue #1333).

# Angular cases

## Submenu outputs

1. `ng-1` **a hover-opened submenu emits openChange(false) when an item closes the whole tree** (browser; covered)
   brn-submenu-trigger-tree.spec.ts: "emits openChange(false) from a submenu the pointer opened when an item in it closes the menu".

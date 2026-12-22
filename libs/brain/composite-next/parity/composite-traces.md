# Composite traces

The inventory of `composite-next` (`libs/brain/composite-next`): the roving focus that Base UI calls Composite. One
root holds the highlighted index, its items get a roving `tabindex`, and the arrow keys, Home and End move
focus between them. Tabs, radio group, toggle group, accordion, toolbar and later the menus build on it. There
is no 1.x composite: 1.x used `FocusKeyManager` and `Directionality` from `@angular/cdk` in each primitive.

It is scored against:

- Base UI `packages/react/src/internals/composite`, and the tests of `tabs`, `radio-group`, `toggle-group` and `toolbar` that exercise the navigation and not the component, commit 37df60d (v1.10.0). Ids `cmp-<n>`.
- ng-primitives `packages/ng-primitives/roving-focus`, commit 9c4c57d. Ids `ngp-rf-<n>`.
- Our own Angular traces. Ids `ng-cmp-<n>`.

## How to read it

Every upstream test is one trace, in file order, under its file and describe block. An `it.each` or
`describe.each` is one trace. Each note holds the layers and at most one status:

- **model**: a pure function of the model proves it (a test under `src/lib/model/`).
- **browser**: a directive test proves it, in Chromium.
- **server**: a server render proves it.
- **react-only**: a test of React itself (render order guesses, ref callbacks, Strict Mode, Suspense). Not in the total.
- **not applicable**: the reason follows. Not in the total.
- **deliberate difference**: the libraries disagree or Angular cannot do it; what upstream does, what we do and why follows.
- **waits for**: depends on a primitive that has no rewrite yet.

## How ours differs in shape

- Base UI marks a disabled item with `aria-disabled` in the DOM and reads it back; here an item says so with its
  `disabled` input (`[disabled]="true"`), with `focusableWhenDisabled` to stay reachable. `disabledIndices` on the
  root replaces that rule, as in Base UI. A natively disabled or hidden element is always skipped: that is read
  from the DOM after the first render, when an element is added, removed or moved, when a key is pressed and in
  `syncTabStop()`. What was read moves a default tab stop at once; a tab stop that something pointed at moves off a
  hidden or natively disabled item only when focus leaves it or `syncTabStop()` is called.
- Base UI marks the item that should hold the tab stop with `data-composite-item-active`; here it is the `active`
  input of the item (or `changeInputs({ active })` from a composing directive).
- `onLoop(event, prevIndex, nextIndex, elementsRef)` is the `loopTarget` input: a function of
  `{ key, previousIndex, nextIndex }` that returns the index to go to. The items are `root.items()`.
- `grid={gridNavigation({ cols, dense, itemSizes })}` is the three inputs `cols`, `dense` and `itemSizes`; more
  than one column turns grid navigation on. Rows are counted by `cols`; reading `role="row"` elements for
  uneven rows belongs to the combobox grid and is not built here (no composite test covers it).
- `onMapChange` and `labelsRef` are the signal `root.items()` (each item has `index()` and `metadata()`) and
  `root.labels()`.
- When `loopTarget` is set, a key that loops is always cancelled, also when the answer keeps the highlight where it
  is; Base UI cancels only when the highlight moved.
- Focus moves in the same task as the key press. Base UI waits a microtask for its focus manager.
- A bound `[dir]` on the root is also written to the element as its `dir` attribute.
- When the highlighted item is removed, the item that takes its index holds the tab stop and is followed from
  then on, as Base UI tracks the replacement element (cmp-103); if it cannot hold it, the active or first item does.
- A key that a listener inside the root already cancelled (`defaultPrevented`) is left alone (ng-cmp-18): that is how
  an inner composite with `stopEventPropagation` off, or a consumer, keeps a key from the outer root.
- An initial `highlightedIndex` loses to an item that is `active` (cmp-14: Base UI's first sync moves a controlled
  index to the active item too). A later change of the input points the highlight.
- A root destroyed while its element stays in the page (a root-level component, a leave animation) can still report
  the tab stop moving as its `@for` items are destroyed before it; a root removed from the page with them does not.
- A change of an item's `active`, `disabled` or `focusableWhenDisabled` re-syncs the tab stop to the active item unless
  focus is on an item. Base UI leaves that call (`syncTabStop`) to each component; here every composing primitive gets it.
- With explicit indexes, a slot that has no item is skipped by the keys and cannot hold the tab stop. Base UI treats
  a missing element as enabled (a virtual list scrolls it in). A virtual list on top of this must do that itself.
- Until something points at an item (focus, a key, a click, the `highlightedIndex` input), the tab stop is the
  active item, or the item at the default index, recomputed whenever the items change. Base UI does the same on
  mount and on the first later change, then follows that element; ours keeps following the position until
  something points. No upstream test tells the two apart.

# Base UI composite tests

## composite.test.ts

### scrollIntoViewIfNeeded

1. `cmp-1` **$name** (model, browser)
   All 14 cases of the `it.each` against the pure `brnCompositeScrollPosition`, and the DOM reading against a real scroll container.

## listIndex.test.ts

2. `cmp-2` **treats hidden visibility styles as hidden** (browser)
3. `cmp-3` **uses CSS visibility fallbacks when checkVisibility is unavailable** (browser)
4. `cmp-4` **always treats natively disabled elements as disabled, unlike aria-disabled ones** (model, browser)

### getNextListIndex

5. `cmp-5` **steps to the adjacent index** (model)
6. `cmp-6` **wraps at either end when looping** (model)
7. `cmp-7` **stays at either end without looping** (model)
8. `cmp-8` **leaves the list at either end when escaping is allowed** (model)
   `brnCompositeNextIndex` with `allowEscape`; the root does not use it, the menus and the combobox will.
9. `cmp-9` **enters the list at the far end from outside it** (model)
10. `cmp-10` **skips disabled indices** (model)

## root/CompositeRoot.test.tsx

### list

11. `cmp-11` **does not add aria-orientation when orientation is set** (browser)
12. `cmp-12` **controlled mode** (browser)
    `[highlightedIndex]` with `(highlightedIndexChange)`. The input points the highlight; the root also moves on its own and reports it, as an Angular two-way binding does.
13. `cmp-13` **uncontrolled mode** (browser)
14. `cmp-14` **uses an active item explicit index as the initial highlighted index** (browser)
15. `cmp-148` **ignores focus and arrow keys from children portaled outside the root** (browser)
    New upstream in v1.10.0 (#6070). An input rendered by the root but portaled to `document.body` keeps its caret on ArrowRight and the tab stop does not move. Ported in `brn-composite-base-ui-root.spec.ts` with an input the host moves to `document.body`: Angular's events follow the DOM, so the root never sees them.
16. `cmp-15` **keeps native input behavior when the native target differs from the synthetic target** (browser)
17. `cmp-16` **sets default prevention to $prevented for $key with $orientation orientation** (browser)
18. `cmp-17` **updates the order of items** (browser)
19. `cmp-18` **updates the order of items when their containers are reordered** (browser)
20. `cmp-149` **scrolls the active item into view on mount when the root is not positioned** (browser)
    New upstream in v1.10.0 (#6526). The scroll root is not positioned and the items sit in a positioned wrapper, so the item's `offsetParent` is the wrapper, not the root. Ported in `brn-composite-base-ui-root.spec.ts`. The offset is measured as Base UI's `getLayoutOffset` does (`internals/composite/composite.ts:112-131`): both `offsetParent` chains, borders included, less what the scrollers in between have scrolled.

### list › Home and End keys

19. `cmp-19` **Home key moves focus to the first item** (browser)
20. `cmp-20` **End key moves focus to the last item** (browser)

### list › looping

21. `cmp-21` **calls onLoop and uses its return value** (browser)
22. `cmp-22` **does not loop or call onLoop when loopFocus is disabled** (browser)

### list › rtl

23. `cmp-23` **horizontal orientation** (browser)
24. `cmp-24` **both horizontal and vertical orientation** (browser)

### grid

25. `cmp-25` **prevents default for grid navigation outside the configured orientation** (browser)
26. `cmp-26` **uniform 1x1 items** (browser)
27. `cmp-27` **calls onLoop while navigating through grid cells** (browser)
28. `cmp-28` **calls onLoop when looping vertically between rows** (browser)
29. `cmp-29` **stays on the current item when onLoop returns prevIndex** (browser)
30. `cmp-30` **does not loop or call onLoop when loopFocus is disabled** (browser)
31. `cmp-31` **skips disabled indices** (browser)
32. `cmp-32` **packs items into earlier gaps when dense** (browser)

### grid › rtl

33. `cmp-33` **horizontal orientation** (browser)
34. `cmp-34` **both horizontal and vertical orientation** (browser)
35. `cmp-35` **uses the forward edge when navigating from a spanning item** (browser)

### prop: disabledIndices

36. `cmp-36` **moves the initial tab stop to the first enabled item when the default item is disabled** (browser)
37. `cmp-37` **keeps the initial tab stop when all items are disabled** (browser)
38. `cmp-38` **disables navigating item when their index is included** (browser)
39. `cmp-39` **allows navigating items disabled in the DOM when their index is excluded** (browser)

### tab stop

40. `cmp-40` **keeps the tab stop on an item focused $name** (browser)
    Upstream focuses in a mount effect and with `autoFocus`. Ours focuses while the view is created (`ngAfterViewInit`) and after the first render.
41. `cmp-41` **moves the initial tab stop from a disabled active item to the first enabled item** (browser)
42. `cmp-42` **keeps the initial tab stop on a disabled active item when every item is disabled** (browser)
43. `cmp-43` **resolves the initial tab stop by explicit index when the $active item is active** (browser)
44. `cmp-44` **finds a focusable item for the initial tab stop when the root has no box** (browser)
45. `cmp-45` **skips disabled and `hidden` items for the initial tab stop while an ancestor hides the composite** (browser)
46. `cmp-46` **moves the tab stop to an item that mounts later with autoFocus** (browser)

### item removal

47. `cmp-47` **keeps the tab stop on the highlighted item when an earlier item is removed** (browser)
48. `cmp-48` **moves the tab stop back into range when the highlighted item is removed** (browser)
49. `cmp-49` **moves the tab stop to the active item when the highlighted item is removed** (browser)
50. `cmp-50` **skips items that cannot hold the tab stop** (browser)
51. `cmp-51` **keeps the tab stop in range when no item can hold it** (browser)

### prop: modifierKeys

52. `cmp-52` **prevents arrow key navigation when any modifier key is pressed by default** (browser)
53. `cmp-53` **specifies allowed modifier keys that do not prevent arrow key navigation when pressed** (browser)

### nested Composite items

54. `cmp-54` **keeps outer metadata and focus navigation when items share a DOM node** (deliberate difference; not applicable)
    Base UI lets two `CompositeItem`s render one element (an item whose `render` prop is another item) and gives the outer one the registration. Angular refuses the same directive twice on one element (NG0309), whether it comes from the template or from `hostDirectives`, so one element is always exactly one item here. A primitive that composes `BrnCompositeItem` exposes its inputs through `hostDirectives` (ng-cmp-9). Nobody is affected: the case cannot be written.
55. `cmp-55` **keeps the outer registration when only the inner item updates** (deliberate difference; not applicable)
    The same: one element cannot be two items in Angular, so there is no inner registration that could take over.

## list/CompositeList.test.tsx

### prop: elementsRef

56. `cmp-56` **cleans up refs on unmount** (browser)
57. `cmp-57` **keeps refs populated for items whose guessed index is already correct** (react-only)
    The index guess is a React render optimisation. An Angular item reads its index from a signal of the root.
58. `cmp-58` **only publishes maps that are aligned with the element registry** (browser)
59. `cmp-59` **registers explicitly indexed items in their index-addressed slots** (model, browser)
60. `cmp-60` **reserves explicit slots when assigning automatic indexes** (model)
61. `cmp-61` **does not consume an index guess for an explicitly indexed item** (react-only)
    The index guess again.
62. `cmp-62` **syncs replacement refs without publishing an unchanged map** (react-only)
    Replacing the ref objects a hook was given. The list lives in the model's state here.
63. `cmp-63` **registers a replacement render target** (browser)
64. `cmp-64` **does not register negative explicit indexes** (model)
65. `cmp-65` **updates refs when an item mounts from a nested state update** (browser)
66. `cmp-66` **updates refs when an item unmounts from a nested state update** (browser)
67. `cmp-67` **keeps syncing refs after replacing items under Strict Mode** (react-only)
    React Strict Mode replaying effects.
68. `cmp-68` **assigns correct guessed indexes during the first render** (browser)
    Ours: the indexes and the tab stop are right after the first change detection, before any render hook ran.
69. `cmp-69` **re-registers an item when its explicit index changes or is removed** (model, browser)
70. `cmp-70` **resolves an automatic index when the equivalent explicit index is removed** (model)
71. `cmp-71` **does not detach item refs when an index shifts** (react-only)
    React ref callbacks.
72. `cmp-72` **excludes items detached outside React from the registry** (browser)
73. `cmp-73` **skips detached items while verifying order after a move** (browser)
74. `cmp-74` **updates the registry when a mounted item stops rendering an element** (react-only)
    A React component that stays mounted and renders `null`. An Angular directive cannot outlive its element; removing the element is cmp-66.
75. `cmp-75` **updates indexes when a leaf item moves outside React** (browser)
76. `cmp-76` **observes each shared mutation root once** (browser)
    Ours observes the subtree of the root, once.
77. `cmp-77` **keeps the observer when a re-registration leaves the order unchanged** (browser)
78. `cmp-78` **does not re-render an item whose index is unchanged when it has pending work** (react-only)
    React render bail-out.
79. `cmp-79` **updates indexes when keyed groups reorder** (browser)
80. `cmp-80` **observes reorders after the list grows from one item** (browser)
81. `cmp-81` **updates indexes when grouped items reorder alongside unrelated mutations** (browser)
82. `cmp-82` **ignores mutations for unrelated leaf nodes** (browser)
83. `cmp-83` **registers items that sit across a shadow boundary** (browser)

### prop: labelsRef

84. `cmp-84` **resolves each label source** (browser)
85. `cmp-85` **drops label slots for items that unmount** (browser)
86. `cmp-86` **updates the label of a mounted item** (browser)

### prop: onMapChange

87. `cmp-87` **publishes item metadata alongside the index** (browser)

### Suspense integration

88. `cmp-88` **does not publish an empty registry when an outer boundary repeatedly suspends** (react-only)
    React Suspense.

### server-side rendering

89. `cmp-89` **hydrates a server-rendered list without a mismatch under Strict Mode** (server)
    Ours: the server render already has the tab stop on the right item, so hydration has nothing to correct.

### useCompositeList

90. `cmp-90` **lets a consumer provide the context itself** (browser)
    Ours: another directive brings the root in with `hostDirectives` and configures it with `provideBrnCompositeConfig`.

### subscribeMapChange

91. `cmp-91` **notifies subscribers before onMapChange** (react-only)
    The order of two React callbacks. Ours has one signal.

### CompositeListModel

92. `cmp-92` **lets an owner drive the list and items register without a provider** (model)
    Ours: the pure model, driven with events and no directive.
93. `cmp-93` **publishes an empty list once and settles it on later flushes** (model)
94. `cmp-94` **empties a replacement ref that arrives with content while the list is empty** (react-only)
    Ref objects again.

### without a parent list

95. `cmp-95` **keeps items that are not wrapped in a list inert** (browser)

# Base UI navigation tests of the components built on Composite

Only the tests that exercise the navigation are listed; the rest of each file is the component's own inventory
(`libs/brain/tabs/parity`, `radio-group`, `toggle-group`). A tab that Base UI keeps focusable while disabled is an
item with `disabled` and `focusableWhenDisabled` here. The `activateOnFocus = true` twins of the tabs keyboard
tests move focus the same way and then select, which is the tabs' part. `accordion/root/AccordionRoot.test.tsx` has
no arrow key test (its keyboard tests are Enter and Space on the trigger), so nothing of it is listed.

## tabs/list/TabsList.test.tsx

### prop: loopFocus

96. `cmp-96` **does not wrap focus past the first tab when `loopFocus` is false** (browser)
97. `cmp-97` **does not wrap focus past the last tab when `loopFocus` is false** (browser)

### keyboard navigation

98. `cmp-98` **moves focus to a tab disabled with the `disabled` prop** (browser)
99. `cmp-99` **skips a natively disabled tab in a single keypress** (browser)

### roving focus after tab removal

100. `cmp-100` **moves the tab stop off a hidden successor when the highlighted tab is removed** (browser)
101. `cmp-101` **can fall back to a tab that is focusable when disabled** (browser)
102. `cmp-102` **keeps the tab stop on the selected tab when focus is inside the list** (browser)
103. `cmp-103` **keeps tracking a successor through subsequent removals** (browser)

## tabs/root/TabsRoot.test.tsx

### prop: onValueChange

104. `cmp-104` **keeps a roving focus entry point when a controlled selected tab is removed** (browser)

### keyboard navigation when focus is on a tab › previous item key, `activateOnFocus = false`

105. `cmp-105` **moves focus to the last tab without activating it if focus is on the first tab** (browser)
     For a horizontal ltr, a horizontal rtl and a vertical list, as the `describe.each`.
106. `cmp-106` **moves focus to the previous tab without activating it** (browser)
107. `cmp-107` **moves focus to a disabled tab without activating it** (browser)

### keyboard navigation when focus is on a tab › next item key, `activateOnFocus = false`

108. `cmp-108` **moves focus to the first tab without activating it if focus is on the last tab** (browser)
109. `cmp-109` **moves focus to the next tab without activating it** (browser)
110. `cmp-110` **moves focus to a disabled tab without activating it** (browser)

### keyboard navigation when focus is on a tab › modifier keys

111. `cmp-111` **does not move focus when modifier key: $modifierKey is pressed** (browser)

### keyboard navigation when focus is on a tab › Home

112. `cmp-112` **when `activateOnFocus = false`, moves focus to the first tab without activating it** (browser)
113. `cmp-113` **when `activateOnFocus = $activateOnFocus`, moves focus to a disabled tab without activating it** (browser)

### keyboard navigation when focus is on a tab › End

114. `cmp-114` **when `activateOnFocus = false`, moves focus to the last tab without activating it** (browser)
115. `cmp-115` **when `activateOnFocus = $activateOnFocus`, moves focus to a disabled tab without activating it** (browser)

### keyboard navigation when focus is on a tab

116. `cmp-116` **should allow to focus first tab when there are no active tabs** (browser)

### highlight synchronization on external value change relative to focus

117. `cmp-117` **when focus is outside the tablist, highlight follows the new active tab (tabIndex=0 moves)** (browser)
118. `cmp-118` **when focus is inside the tablist, highlight stays put on external change and arrow keys continue from the focused tab** (browser)

### prop: children

119. `cmp-119` **puts the selected child in tab order** (browser)

## radio-group/RadioGroup.test.tsx

### prop: disabled

120. `cmp-121` **is not a tab stop when the whole group is disabled** (browser)
     The `disabled` input of the root.

### should manage arrow key navigation

121. `cmp-122` **moves focus with arrow keys and Tab** (browser)
     For ltr and rtl, with a real Tab key.
122. `cmp-123` **when Shift is pressed arrow keys move focus normally** (browser)
     `modifierKeys` with Shift.

### item removal

123. `cmp-124` **moves the tab stop to the checked radio when the highlighted radio is removed** (browser)

### prop: value

124. `cmp-125` **moves the tab stop to the checked radio when the value changes from outside the group** (browser)
125. `cmp-126` **moves the tab stop to a newly mounted checked radio that replaces the $name radio** (browser)
126. `cmp-127` **keeps the tab stop on the focused radio when the value changes** (browser)

### RadioGroup

127. `cmp-128` **sets tabIndex=0 to the correct element initially** (browser)

## toggle-group/ToggleGroup.test.tsx

### keyboard interactions

128. `cmp-129` **$direction, orientation: $orientation moves focus with arrow keys** (browser)
129. `cmp-130` **Home key moves focus to the first item** (browser)
130. `cmp-131` **End key moves focus to the last item** (browser)

## toolbar/root/ToolbarRoot.test.tsx

### keyboard navigation

131. `cmp-132` **$direction, orientation: $orientation** (browser)
     A button, a link, two buttons in a group and a text field.
132. `cmp-133` **does not wrap focus when loopFocus is false** (browser)

### prop: focusableWhenDisabled

133. `cmp-134` **toolbar items can be focused when disabled by default** (browser)
     In Base UI the toolbar button defaults `focusableWhenDisabled` to true. A composite item defaults it to false, as Base UI's own `CompositeItem` skips an `aria-disabled` element; a toolbar on top sets it.
134. `cmp-135` **toolbar items can individually disable focusableWhenDisabled** (browser)
135. `cmp-136` **moves the initial tab stop off a disabled, non-focusable first item** (browser)
136. `cmp-137` **keeps an enabled item with focusableWhenDisabled={false} navigable** (browser)
137. `cmp-138` **skips a disabled Toolbar.Input with focusableWhenDisabled={false}** (browser)

## toolbar/input/ToolbarInput.test.tsx

### keyboard navigation

138. `cmp-139` **respects caret and selection boundaries in horizontal %s toolbars** (browser)
139. `cmp-140` **orientation: $orientation** (browser)
     With real key presses, so the caret moves as in a browser.

### disabled

140. `cmp-141` **does not trap keyboard focus when disabled** (browser)
141. `cmp-142` **does not block vertical roving focus when disabled** (browser)

## toolbar/button/ToolbarButton.test.tsx

### rendering other Base UI components › Dialog

142. `cmp-143` **prevents composite keydowns from escaping** (browser)
     In React a key pressed in a portalled dialog bubbles through the component tree to the toolbar. A DOM event does not, so ours proves that a key pressed outside the root's element leaves the toolbar alone.

### rendering other Base UI components › AlertDialog

143. `cmp-144` **prevents composite keydowns from escaping** (browser)
     As cmp-143.

### rendering other Base UI components › Toggle and ToggleGroup

144. `cmp-147` **navigates and selects direct ToggleGroup > Toggle children** (browser)
     The navigation: items inside a group element are items of the toolbar. Selecting is the toggle group's part.
145. `cmp-145` **skips disabled direct ToggleGroup > Toggle children** (browser)
146. `cmp-146` **skips a direct Toggle that becomes disabled at runtime** (browser)

# ng-primitives roving focus tests

ng-primitives defaults differ from Base UI and Base UI wins: the orientation is `both` (ng-primitives:
`vertical`), Home and End are off until `enableHomeAndEndKeys` (ng-primitives: on). The tests set what they need.

## roving-focus-group/tests/roving-focus-group.test.ts

147. `ngp-rf-1` **should initialise correctly** (browser)
148. `ngp-rf-2` **should set tabindex="0" on the first item and "-1" on others** (browser)
149. `ngp-rf-3` **does not move focus on a typed character unless typeahead is on** (browser)
     There is no typeahead in the composite; `root.labels()` is what a typeahead of a menu or a listbox reads.

### vertical orientation (default)

150. `ngp-rf-4` **should move focus with ArrowDown** (browser)
151. `ngp-rf-5` **should move focus with ArrowUp** (browser)

### horizontal orientation

152. `ngp-rf-6` **should move focus with ArrowRight** (browser)
153. `ngp-rf-7` **should move focus with ArrowLeft** (browser)

### wrap behavior

154. `ngp-rf-8` **should wrap from last to first when wrap is enabled (default)** (browser)
155. `ngp-rf-9` **should not wrap when wrap is disabled** (browser)

### Home/End keys

156. `ngp-rf-10` **should navigate to first item with Home key** (browser)
157. `ngp-rf-11` **should navigate to last item with End key** (browser)

### disabled items

158. `ngp-rf-12` **should skip disabled items during navigation** (browser)

### click activation

159. `ngp-rf-13` **should activate item on click** (browser)
     A click makes the item the tab stop. It does not call `focus()`: the browser does, where it focuses a pressed button.
160. `ngp-rf-14` **should not move the tab stop when an item is clicked while the group is disabled** (browser)

### programmatic focus

161. `ngp-rf-15` **should make an item the tab stop when it receives focus programmatically** (browser)
162. `ngp-rf-16` **should navigate from a programmatically focused item** (browser)
163. `ngp-rf-17` **should not make a disabled item the tab stop when it receives focus** (deliberate difference; not applicable)
     ng-primitives ignores focus that lands on a disabled item and leaves the tab stop where it was. Base UI gives the tab stop to whatever item has focus, disabled or not (`useCompositeItem` `onFocus`, and `syncTabStop`: a focused item keeps the tab stop either way), so that Shift+Tab and Tab return to where the user was. Base UI wins; ng-cmp-5 proves ours. Affected: someone who focuses an item with `disabled` and without `focusableWhenDisabled` by script or by pointer; the arrow keys never land there.
164. `ngp-rf-18` **should not move the tab stop when an item is focused while the group is disabled** (browser)

### nested groups

165. `ngp-rf-19` **should share the parent group by default** (deliberate difference; not applicable)
     In ng-primitives a group inside a group joins the outer one unless the outer one is marked isolated, so the inner items rove with the outer items. In Base UI every `CompositeRoot` is its own list (`TabsRoot.test.tsx` keeps a nested root independent). Base UI wins: a nested `brnCompositeRoot` always has its own items and its own tab stop. To make inner elements part of the outer list, do not put a second root around them (cmp-147: a group element inside a toolbar). Affected: nobody in 1.x, which had no shared groups.
166. `ngp-rf-20` **should create its own group below an isolated parent group** (browser)
     Every nested root is its own group here.
167. `ngp-rf-21` **should create its own group without inheriting below an isolated parent group** (browser)

## roving-focus-group/tests/roving-focus-dynamic.test.ts

168. `ngp-rf-22` **should switch navigation keys when the orientation is set through the state** (browser)
     Ours: the `orientation` input changes.
169. `ngp-rf-23` **should navigate in DOM order after the items are reordered** (browser)
     Without waiting: the root reads the order again when the key is pressed.
170. `ngp-rf-24` **should navigate in DOM order to an item inserted before the existing ones** (browser)
171. `ngp-rf-25` **should move the tab stop to a remaining item when the tab stop is removed** (browser)

## focus-trap/tests/focus-trap-roving-focus.test.ts

172. `ngp-rf-26` **should focus the tab stop on mount, rove with arrows and keep Tab inside** (waits for a focus trap primitive)
     The test composes `NgpFocusTrap` with the roving focus group on one host. Brain has no focus trap primitive yet (the dialog traps focus itself); the roving half is ng-cmp-6.

# Angular traces

## Angular

173. `ng-cmp-1` **an item that is focusable when disabled can take the highlight, a disabled one cannot** (model)
174. `ng-cmp-2` **Home and End are left to the browser unless they are enabled** (browser)
175. `ng-cmp-3` **without `dense` a gap stays empty and the next item sits below the wide one** (browser)
176. `ng-cmp-4` **the tab stop moves off an item whose index is added to `disabledIndices` later** (browser)
177. `ng-cmp-5` **a disabled item that receives focus keeps the tab stop** (browser)
     The Base UI side of ngp-rf-17.
178. `ng-cmp-6` **a directive composes the root with `hostDirectives` and configures it with `provideBrnCompositeConfig`** (browser)
179. `ng-cmp-7` **the options of the composing directive are read each time a key is pressed** (browser)
180. `ng-cmp-8` **the tab stop follows the active item a composing directive reports with `changeInputs`, unless focus is inside** (browser)
181. `ng-cmp-9` **an input of the composed item passes through `hostDirectives`** (browser)
182. `ng-cmp-10` **the text direction comes from `provideBrnTextDirection`** (browser)
183. `ng-cmp-11` **the text direction comes from the page when no input and no provider sets it** (browser)
184. `ng-cmp-12` **`highlightItemOnHover` focuses the item under the pointer, and not a disabled one** (browser)
     A disabled item with `focusableWhenDisabled` is focused on hover, as the keys reach it; Base UI's hover skips every disabled element.
185. `ng-cmp-13` **hover leaves focus alone unless `highlightItemOnHover` is set** (browser)
186. `ng-cmp-14` **the tab stop and the order update without zone.js** (browser)
187. `ng-cmp-15` **`relayKeyboardEvent` moves the highlight for a key pressed outside the root** (browser)
188. `ng-cmp-16` **`highlight(index)` moves the tab stop without moving focus, and reports it** (browser)
189. `ng-cmp-17` **`syncTabStop()` moves the tab stop off an item that was hidden with CSS** (browser)
190. `ng-cmp-18` **a key that a listener on the item cancelled is left alone** (browser)
191. `ng-cmp-19` **a handled key does not bubble unless `stopEventPropagation` is off** (browser)
192. `ng-cmp-20` **nothing is emitted after the root is destroyed** (browser)
193. `ng-cmp-21` **the root scrolls to the item the keys move to** (browser)
194. `ng-cmp-22` **an item exposes its index and whether it is highlighted as signals** (browser)
195. `ng-cmp-23` **items are ordered by where they are in the document, detached ones last** (browser)
196. `ng-cmp-24` **the innermost item that holds an event target is the one that is focused or pressed** (browser)
197. `ng-cmp-25` **the caret of a text field is read, and none from a disabled field** (browser)
198. `ng-cmp-26` **a server render has the tab stop on the active item** (server)
199. `ng-cmp-27` **a click on a disabled item does not move the tab stop** (browser)
200. `ng-cmp-28` **the toolbar story roves with the arrow keys, Home and End, in the zone build and without zone.js** (browser)
     Playwright, `apps/ui-e2e/src/composite-next`.
201. `ng-cmp-29` **the toolbar story has one tab stop: Tab enters at the remembered item and leaves the toolbar** (browser)
     Playwright.
202. `ng-cmp-30` **the vertical and the right-to-left stories use the keys of their axis and direction** (browser)
     Playwright.
203. `ng-cmp-31` **the grid story moves by row and column and skips the disabled cell** (browser)
     Playwright.
204. `ng-cmp-33` **the tab stop moves off an item that was disabled while it had focus, once focus leaves** (model)
     Base UI leaves it there; a natively disabled button would then take the composite out of the tab order.
205. `ng-cmp-34` **a key that loops asks for the loop target with a command and moves when the answer arrives** (model)
     The model does not call `loopTarget`. It returns `ask-loop-target`, the runner calls the consumer and sends `loop-target-resolved`.
206. `ng-cmp-35` **nothing is asked without a `loopTarget`, or when the key does not loop** (model)
207. `ng-cmp-36` **the first look at the page scrolls to the active item, once** (model)
208. `ng-cmp-37` **an item that leaves a root which is no longer in the page is removed without a report** (model)
209. `ng-cmp-38` **a root removed together with its `@for` items reports no highlight change** (browser)
210. `ng-cmp-39` **an overflowing list scrolls to its active item when it first renders** (browser)
     Base UI does this on mount.
211. `ng-cmp-40` **an item passes on only the inputs that changed, so what a composing directive reported stays** (browser)
212. `ng-cmp-41` **a default tab stop does not stay on an empty slot when the list shrinks** (model)
     It follows the item it was on, or falls back to the active or first item.
213. `ng-cmp-42` **a slot without an item never holds the tab stop and is never where a key lands** (model)
     Base UI treats a missing element as enabled, for lists that render only part of their items.
214. `ng-cmp-43` **an index past the last item keeps waiting for its item, and a negative index is ignored** (model)
215. `ng-cmp-44` **the highlight keeps following an item whose explicit index is swapped with another** (model)
     Two items that ask for one slot both stay listed: the second takes the next free slot. In Base UI the last one wins the slot.
216. `ng-cmp-45` **a press and hover use the same rule for what can take the highlight as the keys** (model)
217. `ng-cmp-32` **the stories have no accessibility violations** (browser)
     Playwright with axe.

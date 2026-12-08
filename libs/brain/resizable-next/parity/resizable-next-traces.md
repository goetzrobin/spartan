# Resizable (next) traces

The inventory of `resizable-next`, the rewrite of the resizable on the explicit-state architecture
(`libs/brain/resizable-next`, `libs/helm/resizable-next`). It is scored against:

- shadcn third-party lib react-resizable-panels 4.5.8, commit 119437b (github.com/bvaughn/react-resizable-panels). Ids `rrp-<n>` for its tests and `rrp-api-<n>` for its public API.
- 1.x tests of the resizable, commit 1018df53. Ids `old-rsz-<n>`.

This file is named `resizable-next-traces.md`, not `resizable-traces.md` like the other rewrites, because
`libs/brain/resizable/parity/resizable-traces.md` already holds the inventory of the 1.x resizable and an
inventory is found by its file name.

## Which react-resizable-panels

shadcn's Resizable (`apps/v4/registry/new-york-v4/ui/resizable.tsx` and the `bases/*/ui/resizable.tsx`
files in shadcn-ui/ui, commit c666d3cf) imports `Group`, `Panel` and `Separator` from
`react-resizable-panels`. The registry entry asks for `react-resizable-panels@^4` and the lockfile resolves
4.5.8, so the inventory is that tag. Its tests are vitest unit tests under `lib/` and Playwright tests under
`integrations/tests/tests/`. Every test is one trace, in file order, under its file and describe block. A
`test.each` is one trace. The tests of `adjustLayoutByDelta.test.ts` are all titled by their layout shape
(`[1++,2]`), so their titles here add the first case of each: the delta, the layout before and after, and
the constraints. 343 tests in all.

Each note holds the layer and one status:

- **model**: a pure function of the model proves it (a test under `src/lib/model/`).
- **browser**: a directive test proves it.
- **missing feature**: upstream has it and we do not; the reason follows.
- **react-only**: a test of React itself; not in the total.
- **not applicable**: the reason follows; not in the total.

Sizes: in react-resizable-panels a number is pixels and a string without a unit is a percentage. In the
1.x resizable a number is a percentage. The rewrite keeps the 1.x reading (a number is a percentage) and
takes strings with a unit, so `"200px"` is 200 pixels in both.

# react-resizable-panels tests

## integrations/tests/tests/cursor.spec.tsx

### cursor

1. `rrp-1` **horizontal** (browser)
2. `rrp-2` **vertical** (browser)
3. `rrp-3` **intersecting** (browser; missing feature)
   Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
4. `rrp-4` **edge case** (browser; missing feature)
   Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
5. `rrp-5` **disabled** (browser)

## integrations/tests/tests/default-layout.spec.tsx

### default layouts

6. `rrp-6` **should not cause layout shift for client components** (browser)
   Our equivalent: panels paint at their default layout on the first frame.
7. `rrp-7` **should not cause layout shift for server-rendered client components** (server)
   Our equivalent: a server render already carries the default layout.
8. `rrp-8` **should not cause layout shift for server components** (browser; react-only)
   React Server Components.

## integrations/tests/tests/default-sizes.spec.tsx

### default panel sizes

9. `rrp-9` **percentages** (browser)
10. `rrp-10` **pixels** (browser)
11. `rrp-11` **rems** (browser)
12. `rrp-12` **vw** (browser)

## integrations/tests/tests/fixed-size-elements.spec.tsx

### fixed size elements

13. `rrp-13` **should not be interactive directly** (browser)
14. `rrp-14` **should work without an explicit separator** (browser; missing feature)
    Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
15. `rrp-15` **should work with an explicit separator** (browser; missing feature)
    Its second drag starts on a panel edge without a separator. Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
16. `rrp-16` **should work with two explicit separators** (browser)

## integrations/tests/tests/imperative-api-hooks.spec.tsx

### imperative API hooks

17. `rrp-17` **should work** (browser)
18. `rrp-18` **should work** (browser)

## integrations/tests/tests/keyboard-interactions.spec.tsx

### keyboard interactions: window splitter api

19. `rrp-19` **horizontal: arrow keys** (browser)
20. `rrp-20` **vertical: arrow keys** (browser)
21. `rrp-21` **enter key and collapsible panel** (browser)
22. `rrp-22` **enter key and non-collapsible panel** (browser)
23. `rrp-23` **home and end keys** (browser)
24. `rrp-24` **f6 key cycles through separators** (browser)
25. `rrp-25` **should respect when parent Group has been disabled** (browser)

## integrations/tests/tests/pointer-interactions.spec.tsx

### pointer interactions

26. `rrp-26` **drag separator to resize group** (browser)
27. `rrp-27` **should not handle or call preventDefault for right-click events** (browser)
28. `rrp-28` **should only call preventDefault for pointerup events that were handled by this library** (browser)
29. `rrp-29` **drag panel boundary to resize group** (browser; missing feature)
    Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
30. `rrp-30` **should not resize when disabled** (browser)
31. `rrp-31` **dragging a handle should resize multiple panels** (browser)
32. `rrp-32` **initial position should be the anchor while a drag is in progress** (browser)
33. `rrp-33` **drag should measure delta using the available group size (minus flex gap)** (browser)
34. `rrp-34` **should disable pointer-events while resize is active** (browser)
35. `rrp-35` **does not notify on-changed handler until pointer resize finishes** (browser)
36. `rrp-36` **double-clicking a separator resets primary panel to default size** (browser)
37. `rrp-37` **double-clicking a separator resets secondary panel to default size** (browser)

### pointer interactions › focus

38. `rrp-38` **should update focus to the nearest separator** (browser; missing feature)
    Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
39. `rrp-39` **should activate the closest separator in the event that there is two** (browser; missing feature)
    Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.

### pointer interactions

40. `rrp-40` **should update separator state when the cursor mouses over an iframe** (browser)

## integrations/tests/tests/resize-events.spec.tsx

### resize events

41. `rrp-41` **resizing the window should revalidate group layout constraints** (browser)
42. `rrp-42` **resizing the window should revalidate group layout constraints alt** (browser)
43. `rrp-43` **resizing the window should notify Panel resize handlers** (browser)

## integrations/tests/tests/stacking-order.spec.tsx

### stacking order

44. `rrp-44` **should ignore pointer events that target overlapping higher z-index targets** (browser)
45. `rrp-45` **should allow pointer events that target nearby but not overlapping higher z-index targets** (browser; missing feature)
    Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
46. `rrp-46` **should allow resizes that originate outside of an overlapping element and then move beneath it** (browser)

## integrations/tests/tests/visibility.spec.tsx

### visibility

47. `rrp-47` **Activity API should defer default layout calculation until visible** (browser; react-only)
    The React `<Activity>` API.
48. `rrp-48` **display:hidden should defer default layout calculation until visible** (browser)

## lib/components/group/Group.test.tsx

### Group

49. `rrp-49` **changes to defaultProps or disableCursor should not cause Group to remount** (browser; react-only)
    React remounting on prop changes.
50. `rrp-50` **should support updates to either Group or Panel ids** (browser)

### Group › defaultLayout

51. `rrp-51` **should be ignored if it does not match Panel ids** (browser)
52. `rrp-52` **should be ignored if it does not match Panel ids (mounted within hidden subtree)** (browser)
53. `rrp-53` **should note require multiple render passes** (browser; react-only)
    React render passes.

### Group › groupRef

54. `rrp-54` **should work with an empty Group** (browser)
55. `rrp-55` **should work within a hidden subtree** (browser)
56. `rrp-56` **should allow layout to be read or written on mount** (browser)

### Group › onLayoutChange and onLayoutChanged

57. `rrp-57` **should not be called before layout has been initialized** (browser)
58. `rrp-58` **should be called with default layout** (browser)
59. `rrp-59` **should be called when panels change** (browser)
60. `rrp-60` **should be called once per layout change** (browser)

### Group › invariants

61. `rrp-61` **duplicate panel ids** (browser)
62. `rrp-62` **duplicate separator ids** (browser)

### Group › HTML attributes

63. `rrp-63` **should expose explicit id and testid** (browser)
64. `rrp-64` **should pass through ...rest attributes** (browser; not applicable)
    A directive sits on the consumer element, so every attribute the consumer writes is already on it; there is no props spread to test.
65. `rrp-65` **problematic styles should be suppressed** (browser; not applicable)
    Angular gives a style written in the template precedence over a directive's host style binding, so the group cannot override a consumer's `display` or `flex-direction` without writing to the DOM by hand. The group binds `display: flex`, the flex direction of its orientation and `flex-wrap: nowrap` (rrp-api-12).

## lib/components/group/sortByElementOffset.test.ts

### sortByElementOffset › orientation: horizontal

66. `rrp-66` **should handle empty elements array** (model; missing feature)
    Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
67. `rrp-67` **should sort horizontal elements** (model; missing feature)
    Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
68. `rrp-68` **should prioritize smaller elements if offsets are the same** (model; missing feature)
    Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.

### sortByElementOffset › orientation: vertical

69. `rrp-69` **should sort vertical elements** (model; missing feature)
    Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
70. `rrp-70` **should prioritize smaller elements if offsets are the same** (model; missing feature)
    Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.

## lib/components/group/useDefaultLayout.test.tsx

### useDefaultLayout › modern onLayoutChanged prop

71. `rrp-71` **should read/write from the provided Storage API** (browser)
72. `rrp-72` **should ignore debounce param when using onLayoutChanged** (browser; not applicable)
    We have no `debounceSaveMs`; the layout is saved once a change is complete (rrp-71).

### useDefaultLayout › modern onLayoutChanged prop › should ignore temporarily invalid layouts

73. `rrp-73` **on mount (ids mismatch)** (browser)
74. `rrp-74` **on mount (num panels mismatch)** (browser)
75. `rrp-75` **after update (num panels mismatch)** (browser; not applicable)
    Intended difference: when a panel is removed, upstream recomputes the default layout of the new panel set (50/50 here), while we keep the proportions of the panels that remain, as 1.x does (old-rsz-9). The stale default layout is ignored in both.

### useDefaultLayout › modern onLayoutChanged prop

76. `rrp-76` **should save separate layouts per panel group when panelIds param is present** (browser)
77. `rrp-77` **should ignore invalid layouts (panel ids mismatch)** (browser)

### useDefaultLayout › legacy onLayoutChange prop

78. `rrp-78` **should read/write from the provided Storage API** (browser; not applicable)
    The deprecated `onLayoutChange` path of `useDefaultLayout`. We have one path that saves once a change is complete (rrp-71).
79. `rrp-79` **should support debounced write** (browser; not applicable)
    The debounced write of the deprecated `onLayoutChange` path of `useDefaultLayout` (`debounceSaveMs`, deprecated upstream). We save once the layout has changed, which is the path upstream recommends.
80. `rrp-80` **should override pending debounce with newer value** (browser; not applicable)
    The debounced write of the deprecated `onLayoutChange` path of `useDefaultLayout` (`debounceSaveMs`, deprecated upstream). We save once the layout has changed, which is the path upstream recommends.
81. `rrp-81` **should cancel pending debounced write on unmount** (browser; not applicable)
    The debounced write of the deprecated `onLayoutChange` path of `useDefaultLayout` (`debounceSaveMs`, deprecated upstream). We save once the layout has changed, which is the path upstream recommends.

### useDefaultLayout › legacy onLayoutChange prop › should ignore temporarily invalid layouts

82. `rrp-82` **on mount (ids mismatch)** (browser)
83. `rrp-83` **on mount (num panels mismatch)** (browser)
84. `rrp-84` **after update (num panels mismatch)** (browser; not applicable)
    Intended difference, as rrp-75: we keep the proportions of the panels that remain (old-rsz-9).

### useDefaultLayout › legacy onLayoutChange prop

85. `rrp-85` **should save separate layouts per panel group when panelIds param is present** (browser; not applicable)
    The deprecated `onLayoutChange` path of `useDefaultLayout`. Separate layouts per panel set are rrp-76.
86. `rrp-86` **should ignore invalid layouts (panel ids mismatch)** (browser)

### useDefaultLayout

87. `rrp-87` **should only write once if both onLayoutChange and onLayoutChanged props are used** (browser)

## lib/components/panel/Panel.test.tsx

### Panel

88. `rrp-88` **should throw if rendered outside of a Group** (browser)

### Panel › memoization

89. `rrp-89` **Panels contents should not re-render on Group layout change** (browser; react-only)
    React memoization of panel children.

### Panel › HTML attributes

90. `rrp-90` **should expose id as testid** (browser)
91. `rrp-91` **should pass through ...rest attributes** (browser; not applicable)
    A directive sits on the consumer element, so every attribute the consumer writes is already on it; there is no props spread to test.
92. `rrp-92` **problematic styles should be suppressed** (browser; not applicable)
    Upstream renders an inner element for the panel content, so it can reset the outer element's styles. Our panel is a directive on the consumer's element, whose template styles take precedence over host bindings. The panel binds flex basis 0, overflow hidden and the min and max sizes (rrp-api-18).

### Panel › HTML attributes › ARIA attributes

93. `rrp-93` **should pass through explicit id prop** (browser)
94. `rrp-94` **should assign an id prop to support the ARIA separator** (browser)

## lib/components/separator/Separator.test.tsx

### Separator › HTML attributes

95. `rrp-95` **should expose id and data-testid** (browser)
96. `rrp-96` **should pass through ...rest attributes** (browser; not applicable)
    A directive sits on the consumer element, so every attribute the consumer writes is already on it; there is no props spread to test.

### Separator › HTML attributes › ARIA attributes

97. `rrp-97` **should identify its primary panel if and only if it has an explicit id** (browser)

## lib/global/cursor/getCursorStyle.test.ts

### getCursorStyle › advanced cursor style support › state: inactive

98. `rrp-98` **should return null** (model)

### getCursorStyle › advanced cursor style support › state: hover

99. `rrp-99` **horizontal** (model)
100. `rrp-100` **vertical** (model)
101. `rrp-101` **horizontal and vertical** (model)
102. `rrp-102` **cursor flags should be ignored** (model)
103. `rrp-103` **disabled groups** (model)

### getCursorStyle › advanced cursor style support › state: active

104. `rrp-104` **horizontal** (model)
105. `rrp-105` **vertical** (model)
106. `rrp-106` **horizontal and vertical** (model)
107. `rrp-107` **cursor flags: %i -> %s** (model)
108. `rrp-108` **disabled groups** (model)

### getCursorStyle › basic cursor style support › state: inactive

109. `rrp-109` **should return null** (model)

### getCursorStyle › basic cursor style support › state: hover

110. `rrp-110` **horizontal** (model)
111. `rrp-111` **vertical** (model)
112. `rrp-112` **horizontal and vertical** (model)
113. `rrp-113` **cursor flags should be ignored** (model)
114. `rrp-114` **disabled groups** (model)

### getCursorStyle › basic cursor style support › state: active

115. `rrp-115` **horizontal** (model)
116. `rrp-116` **vertical** (model)
117. `rrp-117` **horizontal and vertical** (model)
118. `rrp-118` **cursor flags: %i -> %s** (model)
119. `rrp-119` **disabled groups** (model)

## lib/global/dom/calculateAvailableGroupSize.test.ts

### calculateAvailableGroupSize

120. `rrp-120` **panel widths** (browser)
121. `rrp-121` **panel widths, excluding separators** (browser)
122. `rrp-122` **panel widths, excluding other DOM elements** (browser)
123. `rrp-123` **panel widths, excluding flex padding, gap, or margins** (browser)

## lib/global/dom/calculateHitRegions.test.ts

### calculateHitRegions

124. `rrp-124` **empty panels** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
125. `rrp-125` **one panel** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
126. `rrp-126` **two panels** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
127. `rrp-127` **three panels** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
128. `rrp-128` **panels and explicit separators** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
129. `rrp-129` **panels and some explicit separators** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
130. `rrp-130` **mixed panels and non-panel children** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
131. `rrp-131` **CSS styles (e.g. padding and flex gap)** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
132. `rrp-132` **out of order children (e.g. dynamic rendering)** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
133. `rrp-133` **should sort elements and separators by offset** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.

## lib/global/styles/parseSizeAndUnit.test.ts

### parseSizeAndUnit › implicit units

134. `rrp-134` **% units** (model)
135. `rrp-135` **px units** (model; not applicable)
     Intended difference: upstream reads a bare number as pixels; we read it as a percentage, as 1.x does. Pixels take a `px` string (rrp-10).

### parseSizeAndUnit › explicit units

136. `rrp-136` **% units** (model)
137. `rrp-137` **px units** (model)
138. `rrp-138` **rem units** (model)
139. `rrp-139` **em units** (model)
140. `rrp-140` **vh units** (model)
141. `rrp-141` **vw units** (model)

## lib/global/styles/sizeStyleToPixels.test.ts

### sizeStyleToPixels › implicit units

142. `rrp-142` **% units** (model)
143. `rrp-143` **px units** (model; not applicable)
     Intended difference, as rrp-135: a bare number is a percentage.

### sizeStyleToPixels › explicit units

144. `rrp-144` **% units** (model)
145. `rrp-145` **px units** (model)
146. `rrp-146` **rem units** (model)
147. `rrp-147` **em units** (model)
148. `rrp-148` **vh units** (model)
149. `rrp-149` **vw units** (model)

## lib/global/utils/adjustLayoutByDelta.test.ts

### adjustLayoutByDelta

150. `rrp-150` **[1++,2]: delta 1 on [50, 50] gives [51, 49]** (model)
151. `rrp-151` **[1++,2]: delta 25 on [50, 50] gives [75, 25] (+1 more)** (model)
152. `rrp-152` **[1++,2]: delta 50 on [50, 50] gives [60, 40]; constraints { minSize: 20, maxSize: 60 }, { minSize: 10, maxSize: 90 }** (model)
153. `rrp-153` **[1++,2]: delta 25 on [50, 50] gives [75, 25]; constraints {}, { collapsedSize: 5, collapsible: true, minSize: 25 }** (model)
154. `rrp-154` **[1++,2]: delta 40 on [50, 50] gives [95, 5]; constraints {}, { collapsedSize: 5, collapsible: true, minSize: 25 }** (model)
155. `rrp-155` **[1++,2]: delta 5 on [10, 90] gives [10, 90]; constraints { collapsedSize: 10, collapsible: true, minSize: 25 }, {}** (model)
156. `rrp-156` **[1++,2]: delta 5 on [10, 90] gives [25, 75], keyboard; constraints { collapsedSize: 10, collapsible: true, minSize: 25 }, {}** (model)
157. `rrp-157` **[1++,2]: delta 5 on [75, 25] gives [100, 0], keyboard; constraints {}, { collapsible: true, minSize: 25 }** (model)
158. `rrp-158` **[1++,2]: delta 1 on [4, 96] gives [4, 96]; constraints { collapsedSize: 4, collapsible: true, defaultSize: 15, maxSize: 15, minSize: 6 }, { minSize: 5 }** (model)
159. `rrp-159` **[1++,2]: delta 1 on [4, 96] gives [6, 94], keyboard; constraints { collapsedSize: 4, collapsible: true, defaultSize: 15, maxSize: 15, minSize: 6 }, { minSize: 5 }** (model)
160. `rrp-160` **[1++,2]: delta 25 on [4, 96] gives [15, 85]; constraints { collapsedSize: 4, collapsible: true, defaultSize: 15, maxSize: 15, minSize: 6 }, { minSize: 5 }** (model)
161. `rrp-161` **[1++,2]: delta 30 on [5, 95] gives [35, 65]; constraints { collapsedSize: 5, collapsible: true, maxSize: 50, minSize: 25 }, { minSize: 50 }** (model)
162. `rrp-162` **[1++,2]: delta 30 on [5, 95] gives [35, 65], keyboard; constraints { collapsedSize: 5, collapsible: true, maxSize: 50, minSize: 25 }, { minSize: 50 }** (model)
163. `rrp-163` **[1++,2]: delta 30 on [0, 100] gives [30, 70], keyboard; constraints { collapsedSize: 0, collapsible: true, maxSize: 50, minSize: 0 }, {}** (model)
164. `rrp-164` **[1--,2]: delta -1 on [50, 50] gives [49, 51]** (model)
165. `rrp-165` **[1--,2]: delta -25 on [50, 50] gives [25, 75]** (model)
166. `rrp-166` **[1--,2]: delta -50 on [50, 50] gives [0, 100]** (model)
167. `rrp-167` **[1--,2]: delta -50 on [50, 50] gives [20, 80]; constraints { minSize: 20, maxSize: 60 }, { minSize: 10, maxSize: 90 }** (model)
168. `rrp-168` **[1--,2]: delta -25 on [50, 50] gives [25, 75]; constraints { collapsedSize: 5, collapsible: true, minSize: 25 }, {}** (model)
169. `rrp-169` **[1--,2]: delta -30 on [50, 50] gives [25, 75]; constraints { collapsedSize: 5, collapsible: true, minSize: 25 }, {} (+1 more)** (model)
170. `rrp-170` **[1--,2]: delta -30 on [50, 50] gives [25, 75]; constraints { collapsedSize: 5, collapsible: true, minSize: 25 }, { maxSize: 80 }** (model)
171. `rrp-171` **[1--,2]: delta -5 on [90, 10] gives [75, 25], keyboard; constraints {}, { collapsedSize: 10, collapsible: true, minSize: 25 }** (model)
172. `rrp-172` **[1++,2]: delta -5 on [25, 75] gives [10, 90], keyboard; constraints { collapsedSize: 10, collapsible: true, minSize: 25 }, {}** (model)
173. `rrp-173` **[1++,2,3]: delta 1 on [25, 50, 25] gives [26, 49, 25]; constraints {}, {}, {}** (model)
174. `rrp-174` **[1++,2,3]: delta 25 on [25, 50, 25] gives [50, 25, 25]; constraints {}, {}, {}** (model)
175. `rrp-175` **[1++,2,3]: delta 50 on [25, 50, 25] gives [75, 0, 25]; constraints {}, {}, {}** (model)
176. `rrp-176` **[1++,2,3]: delta 75 on [25, 50, 25] gives [100, 0, 0]; constraints {}, {}, {}** (model)
177. `rrp-177` **[1++,2,3]: delta 25 on [25, 50, 25] gives [35, 40, 25]; constraints { maxSize: 35 }, { minSize: 25 }, {}** (model)
178. `rrp-178` **[1++,2,3]: delta 25 on [25, 50, 25] gives [35, 40, 25]; constraints { maxSize: 35 }, { minSize: 25 }, {}** (model)
179. `rrp-179` **[1++,2,3]: delta 5 on [25, 40, 35] gives [30, 35, 35]; constraints {}, { collapsedSize: 5, collapsible: true, minSize: 25 }, { minSize: 25 }** (model)
180. `rrp-180` **[1++,2,3]: delta 26 on [25, 40, 35] gives [60, 5, 35]; constraints {}, { collapsedSize: 5, collapsible: true, minSize: 25 }, { minSize: 25 }** (model)
181. `rrp-181` **[1++,2,3]: delta 80 on [25, 40, 35] gives [70, 5, 25]; constraints {}, { collapsedSize: 5, collapsible: true, minSize: 25 }, { minSize: 25 }** (model)
182. `rrp-182` **[1--,2,3]: delta -1 on [25, 50, 25] gives [24, 51, 25]; constraints {}, {}, {}** (model)
183. `rrp-183` **[1--,2,3]: delta -25 on [25, 50, 25] gives [0, 75, 25]; constraints {}, {}, {}** (model)
184. `rrp-184` **[1--,2,3]: delta -1 on [25, 50, 25] gives [24, 51, 25]; constraints { minSize: 20 }, {}, {}** (model)
185. `rrp-185` **[1--,2,3]: delta -10 on [25, 50, 25] gives [20, 55, 25]; constraints { minSize: 20 }, {}, {}** (model)
186. `rrp-186` **[1--,2,3]: delta -5 on [25, 50, 25] gives [20, 55, 25]; constraints { // Implied min size 10 }, { maxSize: 70 }, { maxSize: 20 }** (model)
187. `rrp-187` **[1--,2,3]: delta -20 on [25, 50, 25] gives [10, 65, 25]; constraints { // Implied min size 10 }, { maxSize: 70 }, { maxSize: 20 }** (model)
188. `rrp-188` **[1--,2,3]: delta -10 on [25, 50, 25] gives [15, 60, 25]; constraints { collapsedSize: 5, collapsible: true, minSize: 15 }, {}, {}** (model)
189. `rrp-189` **[1--,2,3]: delta -20 on [25, 50, 25] gives [5, 70, 25]; constraints { collapsedSize: 5, collapsible: true, minSize: 15 }, {}, {}** (model)
190. `rrp-190` **[1--,2,3]: delta -20 on [45, 50, 5] gives [25, 50, 25]; constraints {}, { maxSize: 50 }, { collapsedSize: 5, collapsible: true, minSize: 15 }** (model)
191. `rrp-191` **[1,2++,3]: delta -1 on [25, 50, 25] gives [25, 49, 26], pivots [1, 2]; constraints {}, {}, {}** (model)
192. `rrp-192` **[1,2++,3]: delta -25 on [25, 50, 25] gives [25, 25, 50], pivots [1, 2]; constraints {}, {}, {}** (model)
193. `rrp-193` **[1,2++,3]: delta -50 on [25, 50, 25] gives [25, 0, 75], pivots [1, 2]; constraints {}, {}, {}** (model)
194. `rrp-194` **[1,2++,3]: delta -75 on [25, 50, 25] gives [0, 0, 100], pivots [1, 2]; constraints {}, {}, {}** (model)
195. `rrp-195` **[1,2++,3]: delta 5 on [25, 50, 25] gives [25, 55, 20], pivots [1, 2]; constraints {}, {}, { minSize: 15 }** (model)
196. `rrp-196` **[1,2++,3]: delta 20 on [25, 50, 25] gives [25, 60, 15], pivots [1, 2]; constraints {}, {}, { minSize: 15 }** (model)
197. `rrp-197` **[1,2++,3]: delta 5 on [25, 50, 25] gives [25, 55, 20], pivots [1, 2]; constraints {}, {}, { collapsible: true, minSize: 20 }** (model)
198. `rrp-198` **[1,2++,3]: delta 10 on [25, 50, 25] gives [25, 55, 20], pivots [1, 2]; constraints {}, {}, { collapsible: true, minSize: 20 } (+1 more)** (model)
199. `rrp-199` **[1,2--,3]: delta 1 on [25, 50, 25] gives [25, 51, 24], pivots [1, 2]; constraints {}, {}, {}** (model)
200. `rrp-200` **[1,2--,3]: delta 25 on [25, 50, 25] gives [25, 75, 0], pivots [1, 2]; constraints {}, {}, {}** (model)
201. `rrp-201` **[1,2--,3]: delta -20 on [25, 50, 25] gives [15, 40, 45], pivots [1, 2]; constraints {}, { minSize: 40 }, {}** (model)
202. `rrp-202` **[1,2--,3]: delta -10 on [25, 50, 25] gives [25, 45, 30], pivots [1, 2]; constraints {}, {}, { maxSize: 30 }** (model)
203. `rrp-203` **[1,2--,3]: delta -35 on [25, 50, 25] gives [20, 20, 60], pivots [1, 2]; constraints {}, { collapsedSize: 5, collapsible: true, minSize: 20 }, {} (+1 more)** (model)
204. `rrp-204` **[1,2--,3]: delta -10 on [25, 0, 75] gives [20, 0, 80], pivots [1, 2]; constraints { collapsedSize: 5, collapsible: true, minSize: 20 }, {}, {} (+1 more)** (model)
205. `rrp-205` **[1,2--,3]: delta -100 on [100 / 3, 100 / 3, 100 / 3] gives [0, 0, 100], pivots [1, 2], mouse-or-touch; constraints {}, {}, {}** (model)
206. `rrp-206` **[1++,2,3,4]: delta 1 on [25, 25, 25, 25] gives [26, 24, 25, 25]; constraints {}, {}, {}, {}** (model)
207. `rrp-207` **[1++,2,3,4]: delta 25 on [25, 25, 25, 25] gives [50, 0, 25, 25]; constraints {}, {}, {}, {}** (model)
208. `rrp-208` **[1++,2,3,4]: delta 50 on [25, 25, 25, 25] gives [75, 0, 0, 25]; constraints {}, {}, {}, {}** (model)
209. `rrp-209` **[1++,2,3,4]: delta 75 on [25, 25, 25, 25] gives [100, 0, 0, 0]; constraints {}, {}, {}, {}** (model)
210. `rrp-210` **[1++,2,3,4]: delta 25 on [25, 25, 25, 25] gives [35, 15, 25, 25]; constraints { maxSize: 35 }, {}, {}, {}** (model)
211. `rrp-211` **[1++,2,3,4]: delta 100 on [25, 25, 25, 25] gives [70, 10, 10, 10]; constraints {}, { minSize: 10 }, { minSize: 10 }, { minSize: 10 }** (model)
212. `rrp-212` **[1++,2,3,4]: delta 10 on [25, 25, 25, 25] gives [35, 20, 20, 25]; constraints {}, { collapsedSize: 5, collapsible: true, minSize: 20 }, { collapsedSize: 5, collapsible: true, minSize: 20 }, { collapsedSize: 5, collapsible: true, minSize: 20 } (+1 more)** (model)
213. `rrp-213` **[1++,2,3,4]: delta 40 on [25, 25, 25, 25] gives [65, 5, 5, 25]; constraints {}, { collapsedSize: 5, collapsible: true, minSize: 20 }, { collapsedSize: 5, collapsible: true, minSize: 20 }, { collapsedSize: 5, collapsible: true, minSize: 20 }** (model)
214. `rrp-214` **[1++,2,3,4]: delta 100 on [25, 25, 25, 25] gives [85, 5, 5, 5]; constraints {}, { collapsedSize: 5, collapsible: true, minSize: 20 }, { collapsedSize: 5, collapsible: true, minSize: 20 }, { collapsedSize: 5, collapsible: true, minSize: 20 }** (model)
215. `rrp-215` **[1--,2,3,4]: delta -1 on [25, 25, 25, 25] gives [24, 26, 25, 25]; constraints {}, {}, {}, {}** (model)
216. `rrp-216` **[1--,2,3,4]: delta -25 on [25, 25, 25, 25] gives [0, 50, 25, 25]; constraints {}, {}, {}, {}** (model)
217. `rrp-217` **[1--,2,3,4]: delta -10 on [25, 25, 25, 25] gives [20, 30, 25, 25]; constraints { minSize: 20 }, {}, {}, {}** (model)
218. `rrp-218` **[1--,2,3,4]: delta -25 on [25, 25, 25, 25] gives [0, 35, 40, 25]; constraints {}, { maxSize: 35 }, {}, {}** (model)
219. `rrp-219` **[1--,2,3,4]: delta -10 on [25, 25, 25, 25] gives [20, 30, 25, 25]; constraints { collapsedSize: 5, collapsible: true, minSize: 20 }, {}, {}, {} (+1 more)** (model)
220. `rrp-220` **[1--,2,3,4]: delta -10 on [25, 25, 25, 25] gives [20, 30, 25, 25]; constraints { collapsedSize: 5, collapsible: true, minSize: 20 }, { maxSize: 35 }, {}, {} (+1 more)** (model)
221. `rrp-221` **[1--,2,3,4]: delta -10 on [25, 25, 25, 25] gives [20, 30, 25, 25]; constraints { collapsedSize: 5, collapsible: true, minSize: 20 }, { maxSize: 30 }, {}, {}** (model)
222. `rrp-222` **[1--,2,3,4]: delta -10 on [25, 25, 25, 25] gives [20, 30, 25, 25]; constraints { collapsedSize: 5, collapsible: true, minSize: 20 }, { maxSize: 30 }, { maxSize: 35 }, {}** (model)
223. `rrp-223` **[1--,2,3,4]: delta -10 on [25, 25, 25, 25] gives [20, 30, 25, 25]; constraints { collapsedSize: 5, collapsible: true, minSize: 20 }, { maxSize: 35 }, { maxSize: 35 }, { maxSize: 35 } (+1 more)** (model)
224. `rrp-224` **[1,2++,3,4]: delta 10 on [25, 25, 25, 25] gives [25, 35, 15, 25], pivots [1, 2]; constraints {}, {}, {}, {}** (model)
225. `rrp-225` **[1,2++,3,4]: delta 30 on [25, 25, 25, 25] gives [25, 55, 0, 20], pivots [1, 2]; constraints {}, {}, {}, {}** (model)
226. `rrp-226` **[1,2++,3,4]: delta 50 on [25, 25, 25, 25] gives [25, 75, 0, 0], pivots [1, 2]; constraints {}, {}, {}, {}** (model)
227. `rrp-227` **[1,2++,3,4]: delta 50 on [25, 25, 25, 25] gives [65, 35, 0, 0], pivots [1, 2]; constraints {}, { maxSize: 35 }, {}, {}** (model)
228. `rrp-228` **[1,2++,3,4]: delta 50 on [25, 25, 25, 25] gives [25, 55, 20, 0], pivots [1, 2]; constraints {}, {}, { minSize: 20 }, {}** (model)
229. `rrp-229` **[1,2++,3,4]: delta 10 on [25, 25, 25, 25] gives [25, 35, 15, 25], pivots [1, 2]; constraints {}, {}, {}, { collapsedSize: 5, collapsible: true, minSize: 10 }** (model)
230. `rrp-230` **[1,2++,3,4]: delta 30 on [25, 25, 25, 25] gives [25, 55, 5, 15], pivots [1, 2]; constraints {}, {}, { collapsedSize: 5, collapsible: true, minSize: 10 }, {}** (model)
231. `rrp-231` **[1,2++,3,4]: delta 50 on [25, 25, 25, 25] gives [25, 60, 5, 10], pivots [1, 2]; constraints {}, {}, { collapsedSize: 5, collapsible: true, minSize: 10 }, { minSize: 10 }** (model)
232. `rrp-232` **[1,2--,3,4]: delta -25 on [25, 25, 25, 25] gives [25, 0, 50, 25], pivots [1, 2]; constraints {}, {}, {}, {}** (model)
233. `rrp-233` **[1,2--,3,4]: delta -50 on [25, 25, 25, 25] gives [0, 0, 75, 25], pivots [1, 2]; constraints {}, {}, {}, {}** (model)
234. `rrp-234` **[1,2--,3,4]: delta -50 on [25, 25, 25, 25] gives [0, 20, 55, 25], pivots [1, 2]; constraints {}, { minSize: 20 }, {}, {}** (model)
235. `rrp-235` **[1,2--,3,4]: delta -50 on [25, 25, 25, 25] gives [20, 0, 55, 25], pivots [1, 2]; constraints { minSize: 20 }, {}, {}, {}** (model)
236. `rrp-236` **[1,2--,3,4]: delta -50 on [25, 25, 25, 25] gives [20, 20, 35, 25], pivots [1, 2]; constraints { minSize: 20 }, { minSize: 20 }, {}, {}** (model)
237. `rrp-237` **[1,2--,3,4]: delta -5 on [25, 25, 25, 25] gives [25, 20, 30, 25], pivots [1, 2]; constraints { collapsedSize: 5, collapsible: true, minSize: 20 }, {}, {}, {}** (model)
238. `rrp-238` **[1,2--,3,4]: delta -50 on [25, 25, 25, 25] gives [5, 0, 70, 25], pivots [1, 2]; constraints { collapsedSize: 5, collapsible: true, minSize: 20 }, {}, {}, {}** (model)
239. `rrp-239` **[1,2--,3,4]: delta -50 on [25, 25, 25, 25] gives [0, 5, 70, 25], pivots [1, 2]; constraints {}, { collapsedSize: 5, collapsible: true, minSize: 20 }, {}, {}** (model)
240. `rrp-240` **[1,2,3++,4]: delta 10 on [25, 25, 25, 25] gives [25, 25, 35, 15], pivots [2, 3]; constraints {}, {}, {}, {}** (model)
241. `rrp-241` **[1,2,3++,4]: delta 30 on [25, 25, 25, 25] gives [25, 25, 50, 0], pivots [2, 3]; constraints {}, {}, {}, {}** (model)
242. `rrp-242` **[1,2,3++,4]: delta 30 on [25, 25, 25, 25] gives [25, 35, 40, 0], pivots [2, 3]; constraints {}, {}, { maxSize: 40 }, {}** (model)
243. `rrp-243` **[1,2,3++,4]: delta 30 on [25, 25, 25, 25] gives [25, 25, 40, 10], pivots [2, 3]; constraints {}, {}, {}, { minSize: 10 }** (model)
244. `rrp-244` **[1,2,3++,4]: delta 5 on [25, 25, 25, 25] gives [25, 25, 30, 20], pivots [2, 3]; constraints {}, {}, {}, { collapsedSize: 5, collapsible: true, minSize: 20 }** (model)
245. `rrp-245` **[1,2,3++,4]: delta 50 on [25, 25, 25, 25] gives [25, 25, 45, 5], pivots [2, 3]; constraints {}, {}, {}, { collapsedSize: 5, collapsible: true, minSize: 20 }** (model)
246. `rrp-246` **[1,2,3--,4]: delta -10 on [25, 25, 25, 25] gives [25, 25, 15, 35], pivots [2, 3]; constraints {}, {}, {}, {}** (model)
247. `rrp-247` **[1,2,3--,4]: delta -40 on [25, 25, 25, 25] gives [25, 10, 0, 65], pivots [2, 3]; constraints {}, {}, {}, {}** (model)
248. `rrp-248` **[1,2,3--,4]: delta -100 on [25, 25, 25, 25] gives [0, 0, 0, 100], pivots [2, 3]; constraints {}, {}, {}, {}** (model)
249. `rrp-249` **[1,2,3--,4]: delta -50 on [25, 25, 25, 25] gives [10, 10, 10, 70], pivots [2, 3]; constraints { minSize: 10 }, { minSize: 10 }, { minSize: 10 }, {}** (model)
250. `rrp-250` **[1,2,3--,4]: delta -50 on [25, 25, 25, 25] gives [25, 25, 10, 40], pivots [2, 3]; constraints {}, {}, {}, { maxSize: 40 }** (model)
251. `rrp-251` **[1,2,3--,4]: delta -50 on [25, 25, 25, 25] gives [20, 5, 0, 75], pivots [2, 3]; constraints {}, { minSize: 5 }, {}, {}** (model)
252. `rrp-252` **[1,2,3--,4]: delta -100 on [25, 25, 25, 25] gives [5, 5, 5, 85], pivots [2, 3]; constraints { collapsedSize: 5, collapsible: true, minSize: 20 }, { collapsedSize: 5, collapsible: true, minSize: 20 }, { collapsedSize: 5, collapsible: true, minSize: 20 }, {}** (model)
253. `rrp-253` **[1,2,3--,4]: delta -100 on [25, 25, 25, 25] gives [20, 5, 20, 55], pivots [2, 3]; constraints { minSize: 20 }, { collapsedSize: 5, collapsible: true, minSize: 20 }, { minSize: 20 }, {}** (model)

### adjustLayoutByDelta › invalid layouts

254. `rrp-254` **should ignore changes that violate max or min size constraints** (model)

### adjustLayoutByDelta

255. `rrp-255` **should fallback to the previous layout if an intermediate layout is invalid** (model)
256. `rrp-256` **should (re)collapse an already-collapsed panel that's been expanded and (re)collapsed as part of a single drag** (model)

### adjustLayoutByDelta › collapsible panel thresholds › ${panelId} panel with collapsedSize:0

257. `rrp-257` **remain open if delta is less than minimum threshold** (model)
258. `rrp-258` **close if delta is greater than minimum threshold** (model)
259. `rrp-259` **re-open if delta is less than minimum threshold** (model)
260. `rrp-260` **remain closed if delta is more than minimum threshold** (model)
261. `rrp-261` **remain closed if delta is less than minimum threshold** (model)
262. `rrp-262` **open if delta is greater than minimum threshold** (model; not applicable)
     Skipped upstream (`test.skip`, issues/650 and discussions/643): upstream does not have this behaviour either.
263. `rrp-263` **close if delta is less than minimum threshold** (model; not applicable)
     Skipped upstream (`test.skip`, issues/650 and discussions/643): upstream does not have this behaviour either.
264. `rrp-264` **remain open if delta is more than minimum threshold** (model)

### adjustLayoutByDelta › collapsible panel thresholds › ${panelId} panel with collapsedSize:5

265. `rrp-265` **remain open if delta is less than minimum threshold** (model)
266. `rrp-266` **close if delta is greater than minimum threshold** (model)
267. `rrp-267` **re-open if delta is less than minimum threshold** (model)
268. `rrp-268` **remain closed if delta is more than minimum threshold** (model)
269. `rrp-269` **remain closed if delta is less than minimum threshold** (model)
270. `rrp-270` **open if delta is greater than minimum threshold** (model; not applicable)
     Skipped upstream (`test.skip`, issues/650 and discussions/643): upstream does not have this behaviour either.
271. `rrp-271` **close if delta is less than minimum threshold** (model; not applicable)
     Skipped upstream (`test.skip`, issues/650 and discussions/643): upstream does not have this behaviour either.
272. `rrp-272` **remain open if delta is more than minimum threshold** (model)

### adjustLayoutByDelta › collapsible panel thresholds › 3-panel layouts

273. `rrp-273` **expand left when there are multiple panels** (model)
274. `rrp-274` **expand right when there are multiple panels** (model)
275. `rrp-275` **edge case issues/639** (model)
276. `rrp-276` **edge case discussions/643** (model; not applicable)
     Skipped upstream (`test.skip`, issues/650 and discussions/643): upstream does not have this behaviour either.

## lib/global/utils/calculateDefaultLayout.test.ts

### calculateDefaultLayout

277. `rrp-277` **inferred** (model)
278. `rrp-278` **explicit** (model)
279. `rrp-279` **mix of explicit and inferred** (model)

## lib/global/utils/calculateSeparatorAriaValues.test.ts

### calculateSeparatorAriaValues

280. `rrp-280` **should calculate the correct min/max/now values for collapsible panels** (model)
281. `rrp-281` **should consider other panel constraints when computing min/max values** (model)
282. `rrp-282` **should assign aria-controls if an explicit id was passed as a prop** (model)

## lib/global/utils/compareLayoutNumbers.test.ts

### compareLayoutNumbers

283. `rrp-283` **compare: %i, %i -> %i** (model)

## lib/global/utils/doRectsIntersect.test.ts

### doRectsIntersect

284. `rrp-284` **should handle empty rects** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
285. `rrp-285` **should support fully overlapping rects** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
286. `rrp-286` **should support partially overlapping rects: %o** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
287. `rrp-287` **should support non-overlapping rects: %o** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
288. `rrp-288` **should support all negative coordinates** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.

## lib/global/utils/findMatchingHitRegions.test.ts

### findMatchingHitRegions

289. `rrp-289` **empty groups** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
290. `rrp-290` **group with no separator** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
291. `rrp-291` **group with separator** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
292. `rrp-292` **nested groups** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
293. `rrp-293` **should skip disabled groups** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.

## lib/global/utils/formatLayoutNumber.test.ts

### formatLayoutNumber

294. `rrp-294` **format: %i -> %i** (model)

## lib/global/utils/getDistanceBetweenPointAndRect.test.ts

### getDistanceBetweenPointAndRect

295. `rrp-295` **should report the distance between the nearest border and an external point** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
296. `rrp-296` **should report the distance between the nearest border and an external point alt** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
297. `rrp-297` **should report the distance between the nearest border and an internal point** (model; missing feature)
     Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.

## lib/global/utils/getImperativeGroupMethods.test.ts

### getImperativeGroupMethods › getLayout

298. `rrp-298` **throws if group not mounted** (browser; not applicable)
     An Angular template reference or `viewChild` only exists while the directive is mounted, so there is no API object to call on an unmounted group.
299. `rrp-299` **returns the current group layout** (model)

### getImperativeGroupMethods › setLayout

300. `rrp-300` **throws if group not mounted** (browser; not applicable)
     An Angular template reference or `viewChild` only exists while the directive is mounted, so there is no API object to call on an unmounted group.
301. `rrp-301` **ignores a no-op layout update** (model)
302. `rrp-302` **ignores an invalid layout update** (model)
303. `rrp-303` **validates and updates the group layout** (model)

## lib/global/utils/getImperativePanelMethods.test.ts

### getImperativePanelMethods

304. `rrp-304` **method %o: throws if group or panel not mounted** (browser; not applicable)
     An Angular template reference or `viewChild` only exists while the directive is mounted, so there is no API object to call on an unmounted panel.

### getImperativePanelMethods › mounted › collapse

305. `rrp-305` **does nothing if panel is not collapsible** (model)
306. `rrp-306` **does nothing if panel is already collapsed** (model)
307. `rrp-307` **resizes panel to collapsed size** (model)

### getImperativePanelMethods › mounted › expand

308. `rrp-308` **does nothing if panel is not collapsible** (model)
309. `rrp-309` **does nothing if panel is not collapsed** (model)
310. `rrp-310` **expands the panel to the previous pre-collapse size** (model)
311. `rrp-311` **expands panel to the minimum size as a fallback** (model)
312. `rrp-312` **edge case: expands panel to a non-zero size if minSize is 0** (model)

### getImperativePanelMethods › mounted › getSize

313. `rrp-313` **returns the current panel size** (model)

### getImperativePanelMethods › mounted › isCollapsed

314. `rrp-314` **returns true if collapsible and collapsed** (model)
315. `rrp-315` **returns false if collapsible and expanded** (model)
316. `rrp-316` **returns false if not collapsible** (model)

### getImperativePanelMethods › mounted › resize

317. `rrp-317` **ignores a no-op size update** (model)
318. `rrp-318` **ignores an invalid size update** (model)
319. `rrp-319` **validates and updates the panel size** (model)

## lib/global/utils/layoutNumbersEqual.test.ts

### layoutNumbersEqual

320. `rrp-320` **compare: %i, %i -> %o** (model)

## lib/global/utils/layoutsEqual.test.ts

### layoutsEqual

321. `rrp-321` **layoutsEqual: %o, %o -> %o** (model)

## lib/global/utils/objectsEqual.test.ts

### objectsEqual

322. `rrp-322` **objectsEqual: %o, %o -> %o** (model)

## lib/global/utils/validatePanelGroupLayout.test.ts

### validatePanelGroupLayout

323. `rrp-323` **should accept requested layout if there are no constraints provided** (model)
324. `rrp-324` **should normalize layouts that do not total 100%** (model)
325. `rrp-325` **should reject layouts that do not match the number of panels** (model)

### validatePanelGroupLayout › minimum size constraints

326. `rrp-326` **should adjust the layout to account for minimum percentage sizes** (model)
327. `rrp-327` **should account for multiple panels with minimum size constraints** (model)

### validatePanelGroupLayout › maximum size constraints

328. `rrp-328` **should adjust the layout to account for maximum percentage sizes** (model)
329. `rrp-329` **should account for multiple panels with maximum size constraints** (model)

### validatePanelGroupLayout › collapsible panels

330. `rrp-330` **should not collapse a panel that's at or above the minimum size** (model)
331. `rrp-331` **should collapse a panel once it drops below the halfway point between collapsed and minimum percentage sizes** (model)

## lib/hooks/useId.test.ts

### useId

332. `rrp-332` **should prefer explicit id** (browser)
333. `rrp-333` **should fallback ot React useId** (browser)

## lib/hooks/useMergedRefs.test.tsx

### useMergedRefs

334. `rrp-334` **should support ref objects and callback refs** (model; react-only)
     A React hook (`useMergedRefs`, `useStableCallback`).
335. `rrp-335` **should gracefully ignore undefined refs** (model; react-only)
     A React hook (`useMergedRefs`, `useStableCallback`).

## lib/hooks/useStableCallback.test.tsx

### useStableCallback

336. `rrp-336` **should not execute the callback** (model; react-only)
     A React hook (`useMergedRefs`, `useStableCallback`).
337. `rrp-337` **should call the callback when the event is triggered** (model; react-only)
     A React hook (`useMergedRefs`, `useStableCallback`).

## lib/utils/isArrayEqual.test.ts

### isArrayEqual

338. `rrp-338` **should work** (model)

## lib/utils/parseNumericStyleValue.test.ts

### parseNumericStyleValue

339. `rrp-339` **should handle undefined styles** (model)
340. `rrp-340` **should return numeric styles** (model)
341. `rrp-341` **should parse string pixels styles** (model)
342. `rrp-342` **should ignore string percentage styles** (model)
343. `rrp-343` **should ignore string relative styles** (model)

## react-resizable-panels API

Every prop, imperative method, callback and data attribute of `Group`, `Panel` and `Separator` in
`lib/components/*/types.ts` and their render output, compared with ours. A trace is open until the rewrite
has it and a test proves it.

### Group

1. `rrp-api-1` **`orientation` input, `horizontal` or `vertical` (1.x calls it `direction`)** (browser)
2. `rrp-api-2` **`defaultLayout` input: a map of panel id to percentage, ignored when its ids do not match the panels** (browser)
3. `rrp-api-3` **`disabled` input: no pointer or keyboard resizing** (browser)
4. `rrp-api-4` **`disableCursor` input: no resize cursor for the group's separators** (browser)
5. `rrp-api-5` **`id` input, written to `id` and `data-group`** (browser)
6. `rrp-api-6` **`onLayoutChange` output: every layout change, also each pointer move of a drag** (browser)
7. `rrp-api-7` **`onLayoutChanged` output: a layout change once it is complete (after the pointer is released)** (browser)
8. `rrp-api-8` **`resizeTargetMinimumSize` input: a minimum hit target for coarse and fine pointers** (browser; missing feature)
   Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.
9. `rrp-api-9` **imperative `getLayout()`: the layout as a map of panel id to percentage** (browser)
10. `rrp-api-10` **imperative `setLayout(layout)`: validates, applies and returns the applied layout** (browser)
11. `rrp-api-11` **`useDefaultLayout({ id, storage, panelIds })`: saves and restores a layout per group id and panel id set** (browser)
12. `rrp-api-12` **group host styles: flex, the flex direction of the orientation, no wrap, overflow hidden** (browser)

### Panel

13. `rrp-api-13` **`defaultSize`, `minSize`, `maxSize` and `collapsedSize` accept `%`, `px`, `em`, `rem`, `vh` and `vw`** (browser)
    Difference: a bare number is a percentage here and pixels upstream (rrp-135).
14. `rrp-api-14` **`collapsedSize` input: the size of a collapsed panel (default 0%)** (browser)
15. `rrp-api-15` **`collapsible` input: the panel collapses when it is resized below half of its minimum size** (browser)
16. `rrp-api-16` **`onResize(size, id, previousSize)` output, sizes as `{ asPercentage, inPixels }`** (browser)
17. `rrp-api-17` **imperative `collapse()`, `expand()`, `getSize()`, `isCollapsed()` and `resize(size)`** (browser)
18. `rrp-api-18` **panel host: `data-panel`, `id`, flex basis 0, overflow hidden, pointer events off while a resize is active** (browser)

### Separator

19. `rrp-api-19` **role `separator`, `tabindex` 0 and `aria-orientation` across the group orientation** (browser)
20. `rrp-api-20` **`aria-valuenow`, `aria-valuemin`, `aria-valuemax` of the panel before it, and `aria-controls` with its id** (browser)
21. `rrp-api-21` **`data-separator` reads `inactive`, `hover` or `active`** (browser)
22. `rrp-api-22` **`id` input, written to `id`** (browser)
23. `rrp-api-23` **separator host styles: no flex grow or shrink** (browser)

### Exports

24. `rrp-api-24` **`useGroupRef`, `usePanelRef` and their callback forms: typed handles to the imperative API (ours: `exportAs` and `viewChild`)** (browser)
25. `rrp-api-25` **`isCoarsePointer()`: whether the primary pointer is coarse** (browser; missing feature)
    Only used to size hit targets, which we do not have. Hit regions: upstream resolves a press from document pointer events against computed hit regions (panel edges without a separator, an enlarged target around each separator, intersecting separators of nested groups). We resize only from a handle element that receives the press.

## 1.x

### libs/brain/resizable/src/lib/brn-resizable-group.spec.ts

1. `old-rsz-1` **grows the first panel when dragging the handle right in LTR** (browser)
2. `old-rsz-2` **shrinks the first panel when dragging right in RTL (delta mirrored)** (browser)
3. `old-rsz-3` **detaches document listeners and restores the cursor when destroyed mid-drag** (browser)
4. `old-rsz-4` **ends the drag and restores the cursor when a touch is cancelled (touchcancel)** (browser)
5. `old-rsz-5` **initializes a panel added after the group has rendered** (browser)
6. `old-rsz-6` **keeps default sizes ahead of the initial layout values** (browser)
7. `old-rsz-7` **uses an equal share for a panel inserted at the beginning without a default size** (browser)
8. `old-rsz-8` **uses an equal share for a panel inserted in the middle without a default size** (browser)
9. `old-rsz-9` **preserves surviving panel sizes when a dynamic panel is removed** (browser)
10. `old-rsz-10` **preserves resized panel proportions when a new panel is added** (browser)
11. `old-rsz-11` **honors a complete external layout supplied with a panel insertion** (browser)
12. `old-rsz-12` **renders panels at their default sizes on the first paint (no 50/50 flash)** (browser)
13. `old-rsz-13` **is idempotent when re-applying the already-applied fractional layout (no NG0103 feedback)** (browser)
14. `old-rsz-14` **applies an external layout update without a panel membership change** (browser)

# Accordion traces

Sources, each test listed once:

- Base UI `packages/react/src/accordion`, commit 37df60d (v1.10.0). Ids `acc-<n>`.
- ng-primitives `packages/ng-primitives/accordion`, commit 9c4c57d. Ids `ngacc-<n>`.
- Our own Angular traces. Ids `ng-acc-<n>`.
- 1.x tests of the accordion, commit 1018df53. Ids `old-acc-<n>`, in the last part.

The accordion (`libs/brain/accordion`) has five parts: `BrnAccordion` (with `type`, `single` or `multiple`, and `orientation`), `BrnAccordionItem`, `BrnAccordionHeader`, `BrnAccordionTrigger` (only on a `button` inside a heading) and `BrnAccordionContent` (the role `region`). `BrnAccordionContentLazy` renders its template the first time the item opens. How it differs from upstream:

- There is no value on the accordion. Each item opens through its own `isOpened` input and reports through its `openedChange` and `stateChange` outputs. Items have no value of their own, and there is no two-way binding.
- There is no `disabled` on the accordion, only on an item. A disabled item makes its trigger a disabled button with `aria-disabled`; the item, header and content get no attribute.
- In `single` mode an open item always closes again on its trigger. There is no option that keeps one item open.
- The state is `data-state` (`open` or `closed`) on the accordion, each item, trigger and content. Upstream uses `data-open`, `data-closed` and, on the Base UI trigger, `data-panel-open`.
- The content is always in the DOM. While closed it is `inert`, and the helm content shrinks it to height 0. It publishes its measured size as `--brn-accordion-content-height` and `--brn-accordion-content-width`, open or closed.
- The trigger and content ids are generated and cannot be set (`brn-accordion-trigger-<n>`, `brn-accordion-content-<n>`).
- The arrow keys, Home, End, PageUp and PageDown move focus between the triggers, and wrap. Keys typed into a field inside the content, or pressed with Ctrl, Meta or Alt, are left alone.
- There are no change details, no way to cancel a change, no `hiddenUntilFound`, no `data-index` and no enter or exit attributes.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the test is about React, or about an API with no counterpart here. These are in the last section.

Layers: every test here is a **browser** test.

Spec files: `brain` is `libs/brain/accordion/src/lib/brn-accordion.spec.ts`, `content` is `libs/brain/accordion/src/lib/brn-accordion-content.spec.ts`, `lazy` is `libs/brain/accordion/src/lib/brn-accordion-content-lazy.spec.ts`, `e2e` is `apps/ui-e2e/src/accordion/accordion.manual.spec.ts`. `apps/ui-e2e/src/accordion/accordion.spec.ts` is empty, and the helm accordion has no spec.

# Base UI accordion tests

## AccordionHeader.test.tsx

1. `acc-1` **throws when rendered outside an Accordion.Item** (browser; missing feature)
   The header needs an accordion, not an item; nothing checks that it sits in an item.

## AccordionItem.test.tsx

1. `acc-3` **throws when rendered outside an Accordion.Root** (browser; gap)
   The item throws outside an accordion. Missing test.

## AccordionPanel.test.tsx

1. `acc-7` **warns when a panel enables hiddenUntilFound and disables keepMounted** (browser; missing feature)
   No `hiddenUntilFound`.

### server-side rendering

1. `acc-8` **suppresses the initial keyframe animation from inline styles when rendered open** (browser; missing feature)
   No animation handling; the helm content animates its height with a CSS transition.

### keepMounted and hiddenUntilFound

1. `acc-9` **passes root keepMounted to closed panels** (browser; covered)
   e2e: "starts closed and is vertical by default". Every closed content is still in the document with `data-state="closed"`; there is no mode that removes it.
2. `acc-10` **passes root hiddenUntilFound to closed panels and allows panel overrides** (browser; missing feature)
   No `hiddenUntilFound`.

### CSS transitions

1. `acc-11` **keeps the closing panel visible until its exit transition completes when switching items** (browser; gap)
   The content is never removed, so a closing content stays visible while the helm height transition runs. Missing test: switching items in `single` mode leaves the closing content visible until its transition ends.

## AccordionRoot.test.tsx

1. `acc-14` **warns when hiddenUntilFound overrides keepMounted={false}** (browser; missing feature)
   No `hiddenUntilFound`.

### ARIA attributes

1. `acc-15` **renders correct ARIA attributes** (browser; covered)
   e2e: "buttons act as headers with proper ARIA attributes" (`aria-controls` names the content) and "panel uses role="region" with aria-labelledby when open" (the content is a region labelled by the trigger).
2. `acc-16` **references manual panel id in trigger aria-controls** (browser; missing feature)
   The content id is generated and cannot be set.
3. `acc-17` **references manual trigger id in panel aria-labelledby** (browser; missing feature)
   The trigger id is generated and cannot be set.
4. `acc-18` **updates panel labeling when a manual trigger id is added or changed** (browser; missing feature)
   The trigger id cannot be set.
5. `acc-19` **restores panel labeling when a manual trigger id is removed** (browser; missing feature)
   The trigger id cannot be set.
6. `acc-20` **unregisters generated part ids when the trigger or panel unmounts** (browser; missing feature)
   The ids are fixed per item; `aria-controls` and `aria-labelledby` stay when the other part is removed.
7. `acc-21` **preserves generated part associations during hydration** (browser; gap)
   The ids come from a counter per item. Missing test: after hydration each trigger and content still name each other.

### uncontrolled

1. `acc-22` **open state** (browser; covered)
   e2e: "only one open at a time (click)".
2. `acc-23` **custom item value** (browser; missing feature)
   `defaultValue` with item values. Items have no value; `isOpened` on the item is our way to start open.

### controlled

1. `acc-24` **open state** (browser; covered)
   e2e: "should have the first item open by default, toggle all 3 items by pressing on them, close third item on button click, open third item on button click, close third item on click on its own trigger". The story drives the third item through `[isOpened]` and `(openedChange)`.
2. `acc-25` **custom item value** (browser; missing feature)
   A controlled `value` with item values. Items have no value.

### prop: disabled

1. `acc-26` **can disable the whole accordion** (browser; missing feature)
   No `disabled` on the accordion.
2. `acc-27` **can disable one accordion item** (browser; missing feature)
   Only the trigger shows it (`disabled`, `aria-disabled`); the item, header and content get no attribute.
3. `acc-28` **does not toggle or fire callbacks when the %s is disabled** (browser; gap)
   A family: root and item. The item half we have; the root half needs `disabled` on the accordion (see `acc-26`). Missing test: a disabled item does not open on a click, Space or Enter, and emits nothing.

### keyboard interactions

1. `acc-30` **key: $key toggles the Accordion open state with $triggerKind triggers** (browser; covered)
   e2e: "Space/Enter toggles like a button". The family also runs a trigger that is not a `button`; ours is always a `button`.
2. `acc-31` **opens and closes on Space keyup when rendering $triggerKind triggers** (browser; gap)
   We toggle on `keyup` and stop the `keydown` default. Missing test: pressing Space down does nothing, and letting it go toggles.

### BaseUIChangeEventDetails

1. `acc-32` **onOpenChange cancel() prevents opening while uncontrolled** (browser; missing feature)
   No way to cancel a change.
2. `acc-33` **onValueChange cancel() prevents opening while uncontrolled** (browser; missing feature)
   No accordion value and no way to cancel.
3. `acc-34` **onValueChange cancel() prevents closing while uncontrolled** (browser; missing feature)
   No accordion value and no way to cancel.
4. `acc-35` **onOpenChange cancel() prevents onValueChange while controlled** (browser; missing feature)
   No accordion value and no way to cancel.
5. `acc-36` **onValueChange cancel() prevents opening while controlled** (browser; missing feature)
   No accordion value and no way to cancel.
6. `acc-37` **onValueChange cancel() prevents opening while multiple** (browser; missing feature)
   No accordion value and no way to cancel.
7. `acc-38` **onValueChange cancel() prevents closing while multiple** (browser; missing feature)
   No accordion value and no way to cancel.
8. `acc-39` **keeps an array item value intact while multiple** (browser; missing feature)
   Items have no value.

### prop: multiple

1. `acc-40` **multiple items can be open when `multiple = true`** (browser; covered)
   e2e: "allows multiple items to remain open". Our form is `type="multiple"`.
2. `acc-41` **when false only one item can be open** (browser; covered)
   e2e: "only one open at a time (click)".

### prop: onValueChange

1. `acc-42` **default item value** (browser; missing feature)
   No accordion value output; each item has `openedChange`.
2. `acc-43` **custom item value** (browser; missing feature)
   No accordion value output.
3. `acc-44` **`multiple` is false** (browser; missing feature)
   No accordion value output.

## AccordionTrigger.test.tsx

1. `acc-46` **renders the disabled attribute when disabled** (browser; gap)
   The trigger of a disabled item is a disabled button. It also gets `aria-disabled`, which Base UI leaves off. Missing test.
2. `acc-47` **adds data-disabled when only the trigger is disabled** (browser; missing feature)
   The trigger has no `disabled` of its own.
3. `acc-51` **renders data-index on every trigger including the first** (browser; missing feature)
   No `data-index`.
4. `acc-52` **keeps data-panel-open instead of data-open** (browser; covered)
   e2e: "only one open at a time (click)". The open trigger has `data-state="open"`, our one name for this.

# ng-primitives accordion tests

## accordion-component.test.ts

1. `ngacc-1` **renders with all items collapsed initially** (browser; covered)
   e2e: "starts closed and is vertical by default".
2. `ngacc-2` **expands an item on click** (browser; covered)
   e2e: "only one open at a time (click)".
3. `ngacc-3` **collapses the active item when another is expanded (single type)** (browser; covered)
   e2e: "only one open at a time (click)".
4. `ngacc-4` **collapses an item on a second click in collapsible mode** (browser; covered)
   e2e: "only one open at a time (click)". Our `single` mode always lets the open item close.
5. `ngacc-5` **does not collapse an item on a second click when not collapsible** (browser; missing feature)
   No option that keeps one item open.

## accordion-primitive.test.ts

1. `ngacc-6` **should set the orientation to vertical** (browser; covered)
   e2e: "starts closed and is vertical by default".
2. `ngacc-7` **should set the orientation to horizontal** (browser; gap)
   Missing test: with `orientation="horizontal"` the accordion, headers and triggers have `data-orientation="horizontal"`.
3. `ngacc-8` **should have collapsed panels by default** (browser; covered)
   e2e: "starts closed and is vertical by default".
4. `ngacc-9` **should expand the panel when a value is set** (browser; covered)
   e2e: "should have the first item open by default, toggle all 3 items by pressing on them, close third item on button click, open third item on button click, close third item on click on its own trigger". Our form is `isOpened` on the item.
5. `ngacc-10` **should toggle the item when a trigger is clicked** (browser; covered)
   e2e: "only one open at a time (click)".
6. `ngacc-11` **should not toggle the item when the item is disabled** (browser; gap)
   As `acc-28`.
7. `ngacc-12` **should not toggle the item when the accordion is disabled** (browser; missing feature)
   No `disabled` on the accordion.
8. `ngacc-13` **should collapse the panel when the trigger is clicked again** (browser; covered)
   e2e: "only one open at a time (click)".
9. `ngacc-14` **should not collapse the panel when the trigger is clicked again and the accordion is not collapsible** (browser; missing feature)
   No option that keeps one item open.
10. `ngacc-15` **should expand multiple items when the type is multiple** (browser; covered)
    e2e: "allows multiple items to remain open".
11. `ngacc-16` **should collapse multiple items when the type is multiple** (browser; covered)
    e2e: "allows multiple items to remain open".
12. `ngacc-17` **should set a unique id for each trigger** (browser; gap)
    Missing test: every trigger has its own id.
13. `ngacc-18` **should set the data-open attributes on the trigger elements** (browser; covered)
    e2e: "only one open at a time (click)". Our name is `data-state`.
14. `ngacc-19` **should set the data-open attributes on the item elements** (browser; covered)
    e2e: "only one open at a time (click)". Our name is `data-state`.
15. `ngacc-20` **should set the data-open attributes on the content elements** (browser; covered)
    e2e: "only one open at a time (click)". Our name is `data-state`.
16. `ngacc-21` **should set the data-disabled attribute on the trigger elements** (browser; gap)
    Our name is the `disabled` attribute. Missing test: the trigger of a disabled item is disabled.
17. `ngacc-22` **should set aria-disabled on the trigger of a disabled item** (browser; gap)
    Missing test: the trigger of a disabled item has `aria-disabled="true"`.
18. `ngacc-23` **should set aria-disabled on every trigger when the accordion is disabled** (browser; missing feature)
    No `disabled` on the accordion.
19. `ngacc-24` **should set aria-disabled on the open trigger when the accordion is not collapsible** (browser; missing feature)
    No option that keeps one item open.
20. `ngacc-25` **should not set aria-disabled on the open trigger when %s** (browser; gap)
    A family. We never lock the open trigger. Missing test: an open trigger has no `aria-disabled`, in `single` and in `multiple` mode.
21. `ngacc-26` **should keep the open item open when its locked trigger is clicked** (browser; missing feature)
    No option that keeps one item open.
22. `ngacc-27` **should keep the open item open when %s is pressed on its locked trigger** (browser; missing feature)
    A family. No option that keeps one item open.
23. `ngacc-28` **should keep the locked trigger focusable** (browser; missing feature)
    No option that keeps one item open.
24. `ngacc-33` **should set the data-disabled attribute on the item elements** (browser; missing feature)
    The item of a disabled item gets no attribute.
25. `ngacc-34` **should set a unique id for each content element** (browser; gap)
    Missing test: every content has its own id.
26. `ngacc-35` **should set the aria-labelledby attribute on the content elements** (browser; covered)
    e2e: "panel uses role="region" with aria-labelledby when open".
27. `ngacc-36` **should set the aria-controls attribute on the trigger elements** (browser; covered)
    e2e: "buttons act as headers with proper ARIA attributes".
28. `ngacc-37` **should set the aria-expanded attribute on the trigger elements** (browser; covered)
    e2e: "buttons act as headers with proper ARIA attributes".

### data-enter and data-exit attributes

1. `ngacc-38` **should not set data-enter or data-exit on initial render** (browser; missing feature)
   No `data-enter` or `data-exit`.
2. `ngacc-39` **should set data-enter when item opens via user interaction** (browser; missing feature)
   No `data-enter`.
3. `ngacc-40` **should set data-exit when item closes via user interaction** (browser; missing feature)
   No `data-exit`.

### content height CSS variable

1. `ngacc-41` **should set --ngp-accordion-content-height when item is open** (browser; covered)
   content: "measures the natural content height of an open item". Our name is `--brn-accordion-content-height`.
2. `ngacc-42` **should not set --ngp-accordion-content-height for closed items** (browser; missing feature)
   We set it on closed items too; the helm content uses it only while open.
3. `ngacc-43` **should not set --ngp-accordion-content-height when item is in a hidden container** (browser; missing feature)
   We set whatever we measure, 0 in a hidden container.

### content width CSS variable

1. `ngacc-44` **should set --ngp-accordion-content-width when item is open** (browser; gap)
   Missing test: `--brn-accordion-content-width` holds the content width.
2. `ngacc-45` **should not set --ngp-accordion-content-width for closed items** (browser; missing feature)
   We set it on closed items too.

### keyboard interaction

1. `ngacc-46` **should toggle the item when Enter is pressed on a focused trigger** (browser; covered)
   e2e: "Space/Enter toggles like a button".
2. `ngacc-47` **should toggle the item when Space is pressed on a focused trigger** (browser; covered)
   e2e: "Space/Enter toggles like a button".

### find-in-page (hidden until-found + beforematch)

1. `ngacc-48` **should mark a collapsed panel as hidden="until-found"** (browser; missing feature)
   No `hiddenUntilFound`.
2. `ngacc-49` **should open the item when the browser fires beforematch on its content** (browser; missing feature)
   No `hiddenUntilFound`.
3. `ngacc-50` **should not open a disabled item on beforematch** (browser; missing feature)
   No `hiddenUntilFound`.
4. `ngacc-51` **should not open an item on beforematch when the accordion is disabled** (browser; missing feature)
   No `hiddenUntilFound`, and no `disabled` on the accordion.

### content role

1. `ngacc-52` **should set role="region" on the content elements** (browser; covered)
   e2e: "panel uses role="region" with aria-labelledby when open".

### controlled and uncontrolled value

1. `ngacc-53` **should round-trip a two-way [(ngpAccordionValue)] binding on click** (browser; missing feature)
   No accordion value, and `isOpened` with `openedChange` is not a two-way pair.
2. `ngacc-54` **should open and close on click when value is uncontrolled** (browser; covered)
   e2e: "only one open at a time (click)".

# Angular traces

## Angular

1. `ng-acc-1` **renders lazy content the first time its item opens** (browser; covered)
   lazy: "should render lazy content for an initially opened item", "should NOT render lazy content for a closed item", "should render lazy content when an item is opened", "should not render any lazy content when no item is opened" and "should render lazy content when the item is opened".
2. `ng-acc-2` **keeps lazy content once rendered, and creates it only once** (browser; covered)
   lazy: "should preserve previously-rendered lazy content when the item is closed again" and "should only instantiate lazy content once across multiple open/close toggles".
3. `ng-acc-3` **leaves keys alone in a field inside the content, and with Ctrl, Meta or Alt** (browser; covered)
   e2e: "typing in an input does not toggle accordion", "textarea accepts newlines and accordion stays open", "select changes with arrows and does not toggle", "contenteditable text edits do not toggle" and "modifier combos (Ctrl/Meta/Alt) do not toggle".
4. `ng-acc-4` **a closed content is inert, so Tab skips what is inside it** (browser; covered)
   e2e: "button should not be focusable when panel is closed (inert)".
5. `ng-acc-5` **ArrowDown and ArrowUp move focus between the triggers and wrap** (browser; covered)
   e2e: "ArrowDown/ArrowUp move focus between headers (vertical)". Base UI has no test for this at commit 37df60d (v1.10.0).
6. `ng-acc-6` **Home and End move focus to the first and the last trigger** (browser; covered)
   e2e: "Home to first; End to last".
7. `ng-acc-7` **Tab and Shift+Tab follow the page order through an open content** (browser; covered)
   e2e: "Tab/Shift+Tab include inner focusables in page order".
8. `ng-acc-8` **the trigger must sit in a heading** (browser; covered)
   e2e: "header button is wrapped in semantic heading". The trigger throws otherwise.
9. `ng-acc-9` **does not throw NG0600 when focus moves during change detection** (browser; covered)
   brain: "does not throw NG0600 when the focus monitor emits during change detection" and "does not throw NG0600 when a trigger receives focus during change detection".
10. `ng-acc-10` **re-measures the content when it grows, text nodes included** (browser; covered)
    content: "re-measures when content is added while open" and "includes a leading text node in the measured height".
11. `ng-acc-11` **every story passes the axe check** (browser; covered)
    e2e: "should have no accessibility violations in ${story} story".

## Not applicable

1. `acc-2` **describeConformance in AccordionHeader.test.tsx** (react-only: ref type and render prop)
2. `acc-4` **describeConformance in AccordionItem.test.tsx** (react-only: ref type and render prop)
3. `acc-5` **does not report hidden=true after the item has started opening** (react-only: AccordionItem.test.tsx, the state argument of a render prop)
4. `acc-6` **describeConformance in AccordionPanel.test.tsx** (react-only: ref type and render prop)
5. `acc-12` **does not replay open keyframe animations from inline styles when revealing a panel opened by the user** (react-only: AccordionPanel.test.tsx, `React.Activity`)
6. `acc-13` **describeConformance in AccordionRoot.test.tsx** (react-only: ref type and render prop)
7. `acc-29` **allows onMouseUp to call preventBaseUIHandler on the trigger** (AccordionRoot.test.tsx: Base UI's `preventBaseUIHandler` event API, which spartan does not offer)
8. `acc-45` **describeConformance in AccordionTrigger.test.tsx** (react-only: ref type and render prop)
9. `acc-48` **removes a disabled non-native trigger from the tab order** (AccordionTrigger.test.tsx: our trigger is always a native `button`)
10. `acc-49` **keeps a non-native trigger tabbable** (AccordionTrigger.test.tsx: our trigger is always a native `button`)
11. `acc-50` **does not render the root value as data-value** (AccordionTrigger.test.tsx: we have no accordion value; see `acc-23`)
12. `acc-53` **labels the panel with the id of the render element** (react-only: AccordionTrigger.test.tsx, the `render` prop)
13. `acc-54` **does not reference a missing id when the render element removes it** (react-only: AccordionTrigger.test.tsx, the `render` prop)
14. `ngacc-29` **with NgpButton: should set aria-disabled on the open trigger when the accordion is not collapsible** (accordion-primitive.test.ts, a family run with and without `NgpButton`: ng-primitives' own button primitive on the trigger)
15. `ngacc-30` **with NgpButton: should set aria-disabled and data-disabled on the trigger of a disabled item** (accordion-primitive.test.ts, the `NgpButton` family: ng-primitives' own button primitive; see `ngacc-21` and `ngacc-22`)
16. `ngacc-31` **with NgpButton: should set aria-disabled and data-disabled on every trigger when the accordion is disabled** (accordion-primitive.test.ts, the `NgpButton` family: ng-primitives' own button primitive; see `ngacc-23`)
17. `ngacc-32` **with NgpButton: should clear aria-disabled and data-disabled when the accordion is enabled again** (accordion-primitive.test.ts, the `NgpButton` family: ng-primitives' own button primitive)

## 1.x

Every 1.x test of the accordion, once, under its spec file, with its title word for word. The accordion is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/accordion/src/lib/brn-accordion-content-lazy.spec.ts

1. `old-acc-1` **should render lazy content for an initially opened item** (browser)
2. `old-acc-2` **should NOT render lazy content for a closed item** (browser)
3. `old-acc-3` **should render lazy content when an item is opened** (browser)
4. `old-acc-4` **should preserve previously-rendered lazy content when the item is closed again** (browser)
5. `old-acc-5` **should only instantiate lazy content once across multiple open/close toggles** (browser)
6. `old-acc-6` **should not render any lazy content when no item is opened** (browser)
7. `old-acc-7` **should render lazy content when the item is opened** (browser)

### libs/brain/accordion/src/lib/brn-accordion-content.spec.ts

1. `old-acc-8` **measures the natural content height of an open item** (browser)
2. `old-acc-9` **re-measures when content is added while open** (browser)
3. `old-acc-10` **includes a leading text node in the measured height** (browser)

### libs/brain/accordion/src/lib/brn-accordion.spec.ts

1. `old-acc-11` **does not throw NG0600 when the focus monitor emits during change detection** (browser)
2. `old-acc-12` **does not throw NG0600 when a trigger receives focus during change detection** (browser)

### apps/ui-e2e/src/accordion/accordion.manual.spec.ts

1. `old-acc-13` **buttons act as headers with proper ARIA attributes** (browser)
2. `old-acc-14` **header button is wrapped in semantic heading** (browser)
3. `old-acc-15` **panel uses role="region" with aria-labelledby when open** (browser)
4. `old-acc-16` **starts closed and is vertical by default** (browser)
5. `old-acc-17` **only one open at a time (click)** (browser)
6. `old-acc-18` **Space/Enter toggles like a button** (browser)
7. `old-acc-19` **allows multiple items to remain open** (browser)
8. `old-acc-20` **ArrowDown/ArrowUp move focus between headers (vertical)** (browser)
9. `old-acc-21` **Home to first; End to last** (browser)
10. `old-acc-22` **Tab/Shift+Tab include inner focusables in page order** (browser)
11. `old-acc-23` **typing in an input does not toggle accordion** (browser)
12. `old-acc-24` **textarea accepts newlines and accordion stays open** (browser)
13. `old-acc-25` **select changes with arrows and does not toggle** (browser)
14. `old-acc-26` **contenteditable text edits do not toggle** (browser)
15. `old-acc-27` **modifier combos (Ctrl/Meta/Alt) do not toggle** (browser)
16. `old-acc-28` **button should not be focusable when panel is closed (inert)** (browser)
17. `old-acc-29` **should have the first item open by default, toggle all 3 items by pressing on them, close third item on button click, open third item on button click, close third item on click on its own trigger** (browser)
18. `old-acc-30` **should have no accessibility violations in ${story} story** (browser)
    Written once in a loop: one line for every case.

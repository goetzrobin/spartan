# Collapsible traces

Sources, each test listed once:

- Base UI `packages/react/src/collapsible`, commit 37df60d (v1.10.0). Ids `col-<n>`.
- ng-primitives `packages/ng-primitives/collapsible`, commit 9c4c57d. Ids `ngcol-<n>`.
- Our own Angular traces. Ids `ng-col-<n>`.
- 1.x tests of the collapsible, commit 1018df53. Ids `old-col-<n>`, in the last part.

The collapsible (`libs/brain/collapsible`) has three parts: `BrnCollapsible` (the root, with the two-way `expanded` model and `disabled`), `BrnCollapsibleTrigger` (only on a `button`) and `BrnCollapsibleContent`. How it differs from upstream:

- The content is always in the DOM. While closed it is `inert` and has `data-state="closed"`; the helm content hides it with a class. There is no mode that removes it, so Base UI's `keepMounted` is our only mode.
- The state is `data-state` (`open` or `closed`) on all three parts. Disabled is the `disabled` attribute on the root and the trigger. Upstream uses `data-open`, `data-closed` and `data-disabled`.
- The trigger is a native `button`. Disabled makes it a disabled button, as in Base UI; ng-primitives instead keeps it focusable with `aria-disabled`.
- `expanded` is an Angular `model`: a click changes it even when the parent binds it one way. There is no controlled mode that waits for the parent.
- `expandedChange` emits a boolean. There are no change details, no reason and no way to cancel a change.
- The content publishes its measured size as `--brn-collapsible-content-height` and `--brn-collapsible-content-width`, always, open or closed. There are no transition or animation attributes (`data-starting-style`, `data-ending-style`, `data-enter`, `data-exit`), no `hiddenUntilFound` and no `orientation`.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the test is about React, or about an API with no counterpart here. These are in the last section.

Layers: every test here is a **browser** test.

Spec files: `brain` is `libs/brain/collapsible/src/lib/brn-collapsible.spec.ts`, `content` is `libs/brain/collapsible/src/lib/brn-collapsible-content.spec.ts`. The helm collapsible has no spec, and there is no e2e test.

# Base UI collapsible tests

## CollapsiblePanel.test.tsx

1. `col-2` **warns when hiddenUntilFound overrides keepMounted={false}** (browser; missing feature)
   No `hiddenUntilFound`.

### prop: keepMounted

1. `col-3` **does not unmount the panel when true** (browser; covered)
   brain: "mouse click on element toggles collapsible". The content is still in the document after it closes.
2. `col-4` **hides the panel after external controlled close when true and no animations are applied** (browser; gap)
   Missing test: setting `expanded` to false from the parent gives the content `data-state="closed"` and `inert`.

### unmounting

1. `col-5` **unmounts a panel that mounts after the close has already entered the ending phase** (browser; missing feature)
   The content is never removed, and there is no ending phase.

### CSS transitions

1. `col-6` **applies data-starting-style while opening** (browser; missing feature)
   No transition attributes.
2. `col-7` **restores a measured height before applying closing transition styles** (browser; missing feature)
   No closing transition handling; we only publish the measured size.
3. `col-8` **unmounts a zero-size panel without waiting for unrelated transitions** (browser; missing feature)
   The content is never removed.
4. `col-10` **preserves inline alignment styles while measuring an opening panel** (browser; missing feature)
   No opening transition handling. Our measurement swaps only the inline `height` for one synchronous read.
5. `col-11` **keeps exit transitions working after a close is interrupted by reopening** (browser; missing feature)
   No transition handling.
6. `col-12` **keeps the measured size when an open animation finishes during a close commit** (browser; missing feature)
   No transition handling.
7. `col-13` **does not restart the entrance transition when a close animation finishes after reopening** (browser; missing feature)
   No transition handling.

### CSS animations

1. `col-14` **does not run the mount animation when initially open** (browser; missing feature)
   No animation handling.
2. `col-15` **animates on reopen after an initially open panel is removed by the render function** (browser; missing feature)
   No animation handling.
3. `col-16` **still animates on close and reopen after being initially open** (browser; missing feature)
   No animation handling.
4. `col-17` **restores measured dimensions before applying a closing keyframe animation** (browser; missing feature)
   No animation handling.
5. `col-18` **still animates on reopen after being initially open when only open keyframes are defined** (browser; missing feature)
   No animation handling.

### server-side rendering

1. `col-19` **suppresses the initial keyframe animation when rendered open** (browser; missing feature)
   No animation handling.
2. `col-20` **suppresses the initial keyframe animation from inline styles when rendered open** (browser; missing feature)
   No animation handling.

### interrupted beforematch opens

1. `col-26` **keeps the temporary zero animation duration until the panel closes** (browser; missing feature)
   No `hiddenUntilFound`.
2. `col-27` **restores the transition duration before the first close after a beforematch open** (browser; missing feature)
   No `hiddenUntilFound`.
3. `col-28` **does not suppress a later animated open after a no-motion beforematch open** (browser; missing feature)
   No `hiddenUntilFound`.
4. `col-29` **restores the inline transition duration when an instant open is interrupted** (browser; missing feature)
   No `hiddenUntilFound`.
5. `col-30` **does not keep a hidden transition running after a hiddenUntilFound panel closes** (browser; missing feature)
   No `hiddenUntilFound`.

### prop: hiddenUntilFound

1. `col-31` **does not open or suppress the next trigger open when beforematch is canceled** (browser; missing feature)
   No `hiddenUntilFound`.
2. `col-32` **expands the panel while beforematch is being dispatched** (browser; missing feature)
   No `hiddenUntilFound`.
3. `col-33` **re-collapses the panel when the open state never arrives** (browser; missing feature)
   No `hiddenUntilFound`.
4. `col-34` **re-collapses a keyframe panel when the open state never arrives** (browser; missing feature)
   No `hiddenUntilFound`.
5. `col-35` **uses `hidden="until-found" to hide panel when true** (browser; missing feature)
No `hiddenUntilFound`.

## CollapsibleRoot.test.tsx

### ARIA attributes

1. `col-37` **sets ARIA attributes** (browser; covered)
   brain: "not given id on content should create id and set it to aria-described. by default collapsible is closed" and "mouse click on element toggles collapsible".
2. `col-38` **references manual panel id in trigger aria-controls** (browser; covered)
   brain: "given id on content should use id and set it to aria-described. by default collapsible is closed".
3. `col-39` **unregisters and restores the generated panel id when the panel remounts** (browser; missing feature)
   The trigger keeps `aria-controls` when the content is removed, and a custom id is not given back.

### collapsible status

1. `col-40` **disabled status** (browser; covered)
   brain: "disabled adds correct aria attributes and prevents toggle". Our name is the `disabled` attribute, not `data-disabled`.
2. `col-41` **does not toggle or call onOpenChange when clicked while disabled** (browser; covered)
   brain: "disabled adds correct aria attributes and prevents toggle". It checks the state; `expandedChange` is not watched.

### BaseUIChangeEventDetails

1. `col-42` **calls onOpenChange with eventDetails** (browser; missing feature)
   `expandedChange` emits a boolean, with no details.
2. `col-43` **eventDetails.cancel() prevents opening while uncontrolled** (browser; missing feature)
   No way to cancel a change.
3. `col-44` **eventDetails.cancel() prevents closing while uncontrolled** (browser; missing feature)
   No way to cancel a change.

### open state

1. `col-45` **controlled trigger presses request open and close state changes** (browser; gap)
   Missing test: each trigger press emits `expandedChange` with the new value.
2. `col-46` **does not change controlled open state without an external update** (browser; missing feature)
   `expanded` is a `model`; a press changes it without the parent.
3. `col-47` **controlled mode** (browser; gap)
   Missing test: the parent opens and closes the collapsible through `[expanded]`.
4. `col-48` **uncontrolled mode** (browser; covered)
   brain: "mouse click on element toggles collapsible".

### keyboard interactions

1. `col-50` **key: $key does not toggle or call onOpenChange when disabled** (browser; covered)
   brain: "disabled adds correct aria attributes and prevents toggle". A family of two: Enter and Space.
2. `col-51` **key: $key should toggle the Collapsible** (browser; covered)
   brain: "focus with tab and enter toggles collapsible" and "focus with tab and space toggles collapsible".

## CollapsibleTrigger.test.tsx

1. `col-52` **throws when rendered outside a Collapsible.Root** (browser; gap)
   The trigger and the content throw outside a collapsible. Missing test.
2. `col-54` **renders the disabled attribute when disabled** (browser; covered)
   brain: "disabled adds correct aria attributes and prevents toggle".
3. `col-55` **stays disabled when the root is disabled and `disabled={false}` is passed** (browser; missing feature)
   The trigger has no `disabled` input of its own; it always follows the root.
4. `col-56` **adds data-disabled when only the trigger is disabled** (browser; missing feature)
   The trigger has no `disabled` input of its own.

# ng-primitives collapsible tests

## collapsible-primitive.test.ts

1. `ngcol-1` **should be closed by default** (browser; covered)
   brain: "not given id on content should create id and set it to aria-described. by default collapsible is closed".
2. `ngcol-2` **should be open when defaultOpen is set (uncontrolled)** (browser; gap)
   Our form is `[expanded]="true"`. Missing test: a collapsible that starts open.
3. `ngcol-3` **should stay uncontrolled when the open binding is explicitly undefined** (browser; gap)
   Missing test: with `[expanded]="undefined"` it is closed and a click opens it.

### trigger

1. `ngcol-4` **should set type="button" on a button host** (browser; gap)
   The trigger's `type` input defaults to `button`. Missing test.
2. `ngcol-6` **should set aria-controls to the content id** (browser; covered)
   brain: "not given id on content should create id and set it to aria-described. by default collapsible is closed".
3. `ngcol-7` **should reflect open state via aria-expanded** (browser; covered)
   brain: "mouse click on element toggles collapsible".

### toggling

1. `ngcol-8` **should open and close on click (uncontrolled)** (browser; covered)
   brain: "mouse click on element toggles collapsible".
2. `ngcol-9` **should toggle when Enter is pressed on the focused trigger** (browser; covered)
   brain: "focus with tab and enter toggles collapsible".
3. `ngcol-10` **should toggle when Space is pressed on the focused trigger** (browser; covered)
   brain: "focus with tab and space toggles collapsible".

### disabled

1. `ngcol-11` **should not toggle on click when disabled** (browser; covered)
   brain: "disabled adds correct aria attributes and prevents toggle".
2. `ngcol-12` **should set data-disabled on the root, trigger and content** (browser; missing feature)
   The root and the trigger get `disabled`; the content gets nothing.

### controlled

1. `ngcol-23` **should not change on click when open is controlled** (browser; missing feature)
   `expanded` is a `model`; a click changes it without the parent.
2. `ngcol-24` **should round-trip a two-way [(ngpCollapsibleOpen)] binding** (browser; gap)
   Our form is `[(expanded)]`. Missing test: a click updates the parent's value, and the parent's value opens and closes it.

### data attributes

1. `ngcol-25` **should set data-open / data-closed on all parts** (browser; covered)
   brain: "mouse click on element toggles collapsible". Our name is `data-state`, on the root, the trigger and the content.
2. `ngcol-26` **should reflect orientation on all parts** (browser; missing feature)
   No `orientation`.

### content role

1. `ngcol-27` **should not put a role on the content (standalone disclosure)** (browser; gap)
   The content has no role. Missing test.

### find-in-page (hidden until-found + beforematch)

1. `ngcol-28` **should mark collapsed content as hidden="until-found"** (browser; missing feature)
   No `hiddenUntilFound`.
2. `ngcol-29` **should open on beforematch** (browser; missing feature)
   No `hiddenUntilFound`.
3. `ngcol-30` **should not open on beforematch when disabled** (browser; missing feature)
   No `hiddenUntilFound`.

### content dimension CSS variables

1. `ngcol-31` **should set --ngp-collapsible-content-height when open** (browser; covered)
   content: "measures the natural content height". Our name is `--brn-collapsible-content-height`; it is set while closed too.
2. `ngcol-32` **should set --ngp-collapsible-content-width when open** (browser; gap)
   Missing test: `--brn-collapsible-content-width` holds the content width.
3. `ngcol-33` **should shrink the height variable when the content gets smaller** (browser; covered)
   content: "shrinks the measured height when content is removed while clamped".
4. `ngcol-34` **should not set the height variable when closed** (browser; missing feature)
   We set the variables while closed too.

### data-enter and data-exit attributes

1. `ngcol-35` **should not set data-enter or data-exit on initial render** (browser; missing feature)
   No `data-enter` or `data-exit`.
2. `ngcol-36` **should set data-enter when it opens via user interaction** (browser; missing feature)
   No `data-enter`.
3. `ngcol-37` **should set data-exit when it closes via user interaction** (browser; missing feature)
   No `data-exit`.

# Angular traces

## Angular

1. `ng-col-1` **re-measures the content when it grows** (browser; covered)
   content: "re-measures when content is added".
2. `ng-col-2` **measures content that starts with a text node** (browser; covered)
   content: "does not crash when the projected content starts with a text node".

## Not applicable

1. `col-1` **describeConformance in CollapsiblePanel.test.tsx** (react-only: ref type and render prop)
2. `col-9` **finishes closing when the render function removes the panel element** (react-only: CollapsiblePanel.test.tsx, the `render` function)
3. `col-21` **does not replay open transitions when revealing an initially open panel** (react-only: CollapsiblePanel.test.tsx, `React.Activity`)
4. `col-22` **does not replay open transitions when revealing a panel opened by the user** (react-only: CollapsiblePanel.test.tsx, `React.Activity`)
5. `col-23` **does not replay open keyframe animations when revealing an initially open panel** (react-only: CollapsiblePanel.test.tsx, `React.Activity`)
6. `col-24` **does not replay open keyframe animations when revealing a panel opened by the user** (react-only: CollapsiblePanel.test.tsx, `React.Activity`)
7. `col-25` **does not replay open keyframe animations from inline styles when revealing a panel opened by the user** (react-only: CollapsiblePanel.test.tsx, `React.Activity`)
8. `col-36` **describeConformance in CollapsibleRoot.test.tsx** (react-only: ref type and render prop)
9. `col-49` **passes state to className and style callbacks** (react-only: CollapsibleRoot.test.tsx, `className` and `style` as functions)
10. `col-53` **describeConformance in CollapsibleTrigger.test.tsx** (react-only: ref type and render prop)
11. `col-57` **removes a disabled non-native trigger from the tab order** (CollapsibleTrigger.test.tsx: our trigger is always a native `button`)
12. `col-58` **forwards the id prop** (react-only: CollapsibleTrigger.test.tsx, prop forwarding; an `id` on our trigger is the element's own attribute)
13. `ngcol-5` **should not set type on a non-button host** (collapsible-primitive.test.ts: our trigger is always a native `button`)
14. `ngcol-13` **should set aria-disabled on the trigger when disabled** (collapsible-primitive.test.ts: we follow Base UI, a disabled native button without `aria-disabled`; see `col-54`)
15. `ngcol-14` **should not set aria-disabled on the trigger when enabled** (collapsible-primitive.test.ts: we never set `aria-disabled`; see `ngcol-13`)
16. `ngcol-15` **should update aria-disabled on the trigger when disabled changes** (collapsible-primitive.test.ts: no `aria-disabled`; see `ngcol-13`)
17. `ngcol-16` **should keep the disabled trigger focusable** (collapsible-primitive.test.ts: a disabled native button is not focusable, as in Base UI; see `ngcol-13`)
18. `ngcol-17` **with NgpButton: should set aria-disabled on the trigger when disabled** (collapsible-primitive.test.ts, a family run with and without `NgpButton`: ng-primitives' own button primitive on the trigger, and `aria-disabled`; see `ngcol-13`)
19. `ngcol-18` **with NgpButton: should set data-disabled on the trigger when disabled** (collapsible-primitive.test.ts, the `NgpButton` family: ng-primitives' own button primitive)
20. `ngcol-19` **with NgpButton: should update data-disabled on the trigger when disabled changes** (collapsible-primitive.test.ts, the `NgpButton` family: ng-primitives' own button primitive)
21. `ngcol-20` **with NgpButton: should keep data-disabled on the disabled trigger when the button is enabled again** (collapsible-primitive.test.ts, the `NgpButton` family: ng-primitives' own button primitive)
22. `ngcol-21` **with NgpButton: should keep the disabled trigger focusable** (collapsible-primitive.test.ts, the `NgpButton` family: see `ngcol-16`)
23. `ngcol-22` **with NgpButton: should update aria-disabled on the trigger when disabled changes** (collapsible-primitive.test.ts, the `NgpButton` family: see `ngcol-13`)

## 1.x

Every 1.x test of the collapsible, once, under its spec file, with its title word for word. The collapsible is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/collapsible/src/lib/brn-collapsible-content.spec.ts

1. `old-col-1` **measures the natural content height** (browser)
2. `old-col-2` **re-measures when content is added** (browser)
3. `old-col-3` **does not crash when the projected content starts with a text node** (browser)
4. `old-col-4` **shrinks the measured height when content is removed while clamped** (browser)

### libs/brain/collapsible/src/lib/brn-collapsible.spec.ts

1. `old-col-5` **not given id on content should create id and set it to aria-described. by default collapsible is closed** (browser)
2. `old-col-6` **given id on content should use id and set it to aria-described. by default collapsible is closed** (browser)
3. `old-col-7` **mouse click on element toggles collapsible** (browser)
4. `old-col-8` **focus with tab and enter toggles collapsible** (browser)
5. `old-col-9` **focus with tab and space toggles collapsible** (browser)
6. `old-col-10` **disabled adds correct aria attributes and prevents toggle** (browser)

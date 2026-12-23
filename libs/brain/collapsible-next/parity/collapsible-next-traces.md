# Collapsible (next) traces

The inventory of `collapsible-next`, the rewrite of the collapsible on the explicit-state architecture
(`libs/brain/collapsible-next`, `libs/helm/collapsible-next`). It is scored against:

- Base UI `packages/react/src/collapsible`, commit 37df60d (v1.10.0). Ids `col-<n>`.
- ng-primitives `packages/ng-primitives/collapsible`, commit 9c4c57d. Ids `ngcol-<n>`.
- Our own Angular traces. Ids `ng-col-<n>`.
- 1.x tests of the collapsible, commit 1018df53. Ids `old-col-<n>`, in the last part.

This file is named `collapsible-next-traces.md`, not `collapsible-traces.md`, because
`libs/brain/collapsible/parity/collapsible-traces.md` still holds the inventory of the 1.x collapsible and an
inventory is found by its file name. The ids and titles are the same in both.

The rewrite has four parts: `BrnCollapsible` (the root), `BrnCollapsibleTrigger` (only on a `button`),
`BrnCollapsiblePanel` (the panel element) and `BrnCollapsiblePresence` (`*brnCollapsiblePresence`, which
renders the panel only while it is open or closing). The state is one model
(`src/lib/model/brn-collapsible-model.ts`): `closed`, `opening`, `entering`, `settling`, `open`, `closing`,
`leaving`, `ending`.

A panel whose content throws while it is created is tried again on the next open, but only after it was closed
completely, so not one that is kept mounted. `openChange` is emitted before
the panel is created: in the same call, or once the new value comes back when `open` is
controlled.

## Differences

Where Base UI, ng-primitives and 1.x disagree, Base UI wins. These are the places where the rewrite does
not do what an upstream library does, each with the reason.

1. **Unmounting is a second directive.** Base UI removes the panel while it is closed unless `keepMounted`
   is set. An Angular directive cannot remove its own host element, so `brnCollapsiblePanel` on an element
   is always in the DOM (hidden with `hidden`): that form is `keepMounted`. Put it in
   `*brnCollapsiblePresence` to get Base UI's default. `*brnCollapsiblePresence="let x; keepMounted: true"`
   keeps the template rendered. Who it affects: nobody coming from 1.x, where the content was always in the
   DOM; someone coming from Base UI has to add the presence directive to get unmounting.
2. **The `hiddenUntilFound` warning comes at the first mount** (`col-2`). Base UI warns on the first render
   and keeps the panel mounted from the start. With `*brnCollapsiblePresence` the content, and its
   `hiddenUntilFound` input, does not exist until the template renders, so the warning and the "stays mounted"
   start at the first open. Without the presence directive there is nothing to warn about.
3. **Names.** The inputs and outputs take Base UI's names: `open` and `defaultOpen`; 1.x called them `expanded`
   and `defaultExpanded`. Base UI's one `onOpenChange` callback is two outputs: `openChangeDetails` first (it can
   cancel), then `openChange` (1.x `expandedChange`).
4. **Change details** (`col-42`). They hold `open`, `reason` (`trigger-press` or `none`), `event` and
   `cancel()`. There is no `isCanceled` (the model holds the proposal, `cancel()` is an event to it) and no
   `allowPropagation` (nothing in a collapsible stops propagation).
5. **`aria-controls` only while open** (`ngcol-6`, `old-col-5`, `old-col-6`). Base UI sets it only while the
   panel is open and a panel is registered. ng-primitives and 1.x set it always. Base UI wins; the 1.x change
   is the migration row `aria-controls-while-open`.
6. **`hidden="until-found"` is opt-in** (`ngcol-28`). ng-primitives always hides a collapsed panel this way.
   Base UI does it with `hiddenUntilFound`, and so do we.
7. **Disabled blocks a find-in-page reveal** (`ngcol-30`). ng-primitives does not open a disabled collapsible
   on `beforematch` and has a test for it. Base UI's handler has no disabled check and no test either way. We
   follow the test: a disabled collapsible stays closed, and the reveal the browser already made is undone
   the same way a cancelled one is.
8. **Two pairs of size variables** (`ngcol-31` to `ngcol-34`, `old-col-1` to `old-col-4`). Base UI's
   `--collapsible-panel-height` and `--collapsible-panel-width` are `auto` at rest and pixels only while the
   panel animates. 1.x and ng-primitives publish the measured natural size while open, and re-measure it. Both
   are here: the Base UI pair under its own name, and the measured pair under its 1.x name
   (`--brn-collapsible-content-height`, `--brn-collapsible-content-width`), unset until the panel has been
   open once.
9. **`data-enter` and `data-exit`** (`ngcol-35` to `ngcol-37`). ng-primitives sets them on every open and
   close and clears them on `animationend`. Here they follow the model: `data-enter` from the open until the
   panel's animations have finished, `data-exit` from the close until the panel is hidden. A close with no CSS
   transition or animation has no exit phase, so `data-exit` is never rendered then.
10. **Root and trigger follow the panel's status.** Base UI puts `data-starting-style` and
    `data-ending-style` on the root and the trigger from the root's own status, which stays `starting` for one
    more frame when the panel opens without motion. Ours follow the one status the model has.
11. **A zero-size close ends at the measurement** (`col-8`), in the same paint, where Base UI ends it one
    commit later. An initially open panel does not wait for its animations (`col-12`); only an open that
    happened does.
12. **The root has `data-disabled` and no `disabled` attribute** (`old-col-10`, migration
    `collapsible-1x:root-disabled`), as in Base UI. `data-state` is gone too (migration `collapsible-1x:data-state`).
13. **The trigger has `data-panel-open`, `data-disabled`, `data-starting-style` and `data-ending-style`**
    (`ngcol-25`, `ngcol-26`), as Base UI's `Collapsible.Trigger`. The source of the last two is
    `CollapsibleTrigger.tsx`, whose state attributes include `transitionStatusMapping`; its
    `CollapsibleTriggerDataAttributes.ts` does not list them. It has no `data-open`, `data-closed` or `data-orientation`. ng-primitives also sets its open, closed and orientation attributes on the trigger.

Each note holds the layer and one status:

- **browser**: a directive test proves it.
- **server**: a server-render test proves it (`brn-collapsible.server.spec.ts`).
- **react-only** and **not applicable**: the reason follows; not in the total.

Spec files, all in `libs/brain/collapsible-next/src/lib`: `root` is `brn-collapsible.spec.ts`, `content` is
`brn-collapsible-panel.spec.ts`, `transitions` is `brn-collapsible-transitions.spec.ts`, `animations` is
`brn-collapsible-animations.spec.ts`, `found` is `brn-collapsible-found.spec.ts`. The model has its own table,
`model/brn-collapsible-transition-table.spec.ts`: one outcome for every state kind and event type.

# Base UI collapsible tests

## CollapsiblePanel.test.tsx

1. `col-2` **warns when hiddenUntilFound overrides keepMounted={false}** (browser)
   content: the warning comes when a content with `hiddenUntilFound` mounts inside a `*brnCollapsiblePresence` template for the first time, and the panel stays in the DOM from then on. Before that first open the template is not rendered, so the directive cannot know about the input; see "Differences" 2.

### prop: keepMounted

1. `col-3` **does not unmount the panel when true** (browser)
   content. The element form of the content is the `keepMounted` mode.
2. `col-4` **hides the panel after external controlled close when true and no animations are applied** (browser)
   content.

### unmounting

1. `col-5` **unmounts a panel that mounts after the close has already entered the ending phase** (browser)
   content: the content sits in an `@if` that renders it only while open or in the ending phase. The close still passes through `ending` and ends unmounted.

### CSS transitions

1. `col-6` **applies data-starting-style while opening** (browser)
   transitions.
2. `col-7` **restores a measured height before applying closing transition styles** (browser)
   transitions.
3. `col-8` **unmounts a zero-size panel without waiting for unrelated transitions** (browser)
   transitions. The close ends at the measurement, in the same paint, instead of one commit later.
4. `col-10` **preserves inline alignment styles while measuring an opening panel** (browser)
   transitions. The warning text names `BrnCollapsiblePanel`. The inline styles come back with their own priority.
5. `col-11` **keeps exit transitions working after a close is interrupted by reopening** (browser)
   transitions.
6. `col-12` **keeps the measured size when an open animation finishes during a close commit** (browser)
   transitions: the panel is opened by a press, because an initially open panel does not wait for animations here.
7. `col-13` **does not restart the entrance transition when a close animation finishes after reopening** (browser)
   transitions.

### CSS animations

1. `col-14` **does not run the mount animation when initially open** (browser)
   animations.
2. `col-15` **animates on reopen after an initially open panel is removed by the render function** (browser)
   animations: the panel is unmounted by `*brnCollapsiblePresence`.
3. `col-16` **still animates on close and reopen after being initially open** (browser)
   animations.
4. `col-17` **restores measured dimensions before applying a closing keyframe animation** (browser)
   animations.
5. `col-18` **still animates on reopen after being initially open when only open keyframes are defined** (browser)
   animations.

### server-side rendering

1. `col-19` **suppresses the initial keyframe animation when rendered open** (server)
   server spec: the server HTML carries `animation-name: none` inline.
2. `col-20` **suppresses the initial keyframe animation from inline styles when rendered open** (server)
   server spec.

### interrupted beforematch opens

1. `col-26` **keeps the temporary zero animation duration until the panel closes** (browser)
   found.
2. `col-27` **restores the transition duration before the first close after a beforematch open** (browser)
   found.
3. `col-28` **does not suppress a later animated open after a no-motion beforematch open** (browser)
   found.
4. `col-29` **restores the inline transition duration when an instant open is interrupted** (browser)
   found: upstream interrupts the instant open with `React.Activity`, which Angular does not have; here a close interrupts it, and the inline duration is back at once.
5. `col-30` **does not keep a hidden transition running after a hiddenUntilFound panel closes** (browser)
   found.

### prop: hiddenUntilFound

1. `col-31` **does not open or suppress the next trigger open when beforematch is canceled** (browser)
   found.
2. `col-32` **expands the panel while beforematch is being dispatched** (browser)
   found.
3. `col-33` **re-collapses the panel when the open state never arrives** (browser)
   found.
4. `col-34` **re-collapses a keyframe panel when the open state never arrives** (browser)
   found.
5. `col-35` **uses `hidden="until-found" to hide panel when true** (browser)
   found.

## CollapsibleRoot.test.tsx

### ARIA attributes

1. `col-37` **sets ARIA attributes** (browser)
   root.
2. `col-38` **references manual panel id in trigger aria-controls** (browser)
   root.
3. `col-39` **unregisters and restores the generated panel id when the panel remounts** (browser)
   root.

### collapsible status

1. `col-40` **disabled status** (browser)
   root.
2. `col-41` **does not toggle or call onOpenChange when clicked while disabled** (browser)
   root.

### BaseUIChangeEventDetails

1. `col-42` **calls onOpenChange with eventDetails** (browser)
   root. The details hold `open`, `reason`, `event` and `cancel()`; see "Differences" 4 for `isCanceled` and `allowPropagation`.
2. `col-43` **eventDetails.cancel() prevents opening while uncontrolled** (browser)
   root.
3. `col-44` **eventDetails.cancel() prevents closing while uncontrolled** (browser)
   root.

### open state

1. `col-45` **controlled trigger presses request open and close state changes** (browser)
   root: `[(open)]`.
2. `col-46` **does not change controlled open state without an external update** (browser)
   root.
3. `col-47` **controlled mode** (browser)
   root.
4. `col-48` **uncontrolled mode** (browser)
   root.

### keyboard interactions

1. `col-50` **key: $key does not toggle or call onOpenChange when disabled** (browser)
   root. A family of two: Enter and Space.
2. `col-51` **key: $key should toggle the Collapsible** (browser)
   root. A family of two: Enter and Space.

## CollapsibleTrigger.test.tsx

1. `col-52` **throws when rendered outside a Collapsible.Root** (browser)
   root: the trigger and the content each throw.
2. `col-54` **renders the disabled attribute when disabled** (browser)
   root.
3. `col-55` **stays disabled when the root is disabled and `disabled={false}` is passed** (browser)
   root.
4. `col-56` **adds data-disabled when only the trigger is disabled** (browser)
   root.

# ng-primitives collapsible tests

## collapsible-primitive.test.ts

1. `ngcol-1` **should be closed by default** (browser)
   root.
2. `ngcol-2` **should be open when defaultOpen is set (uncontrolled)** (browser)
   root: `defaultOpen`.
3. `ngcol-3` **should stay uncontrolled when the open binding is explicitly undefined** (browser)
   root.

### trigger

1. `ngcol-4` **should set type="button" on a button host** (browser)
   root.
2. `ngcol-6` **should set aria-controls to the content id** (browser)
   root: the trigger has `aria-controls` only while open, as in Base UI (`col-3`, `col-48`); ng-primitives keeps it while closed. See "Differences" 5.
3. `ngcol-7` **should reflect open state via aria-expanded** (browser)
   root.

### toggling

1. `ngcol-8` **should open and close on click (uncontrolled)** (browser)
   root.
2. `ngcol-9` **should toggle when Enter is pressed on the focused trigger** (browser)
   root.
3. `ngcol-10` **should toggle when Space is pressed on the focused trigger** (browser)
   root.

### disabled

1. `ngcol-11` **should not toggle on click when disabled** (browser)
   root.
2. `ngcol-12` **should set data-disabled on the root, trigger and content** (browser)
   root.

### controlled

1. `ngcol-23` **should not change on click when open is controlled** (browser)
   root.
2. `ngcol-24` **should round-trip a two-way [(ngpCollapsibleOpen)] binding** (browser)
   root.

### data attributes

1. `ngcol-25` **should set data-open / data-closed on all parts** (browser)
   root. There is no `data-state`, as in Base UI. The trigger has `data-panel-open` instead. See "Differences" 13.
2. `ngcol-26` **should reflect orientation on all parts** (browser)
   root. Not on the trigger; see "Differences" 13.

### content role

1. `ngcol-27` **should not put a role on the content (standalone disclosure)** (browser)
   root.

### find-in-page (hidden until-found + beforematch)

1. `ngcol-28` **should mark collapsed content as hidden="until-found"** (browser)
   found: with the `hiddenUntilFound` input, as in Base UI; ng-primitives always hides this way. See "Differences" 6.
2. `ngcol-29` **should open on beforematch** (browser)
   found.
3. `ngcol-30` **should not open on beforematch when disabled** (browser)
   found. The reveal the browser made is undone as well. See "Differences" 7.

### content dimension CSS variables

1. `ngcol-31` **should set --ngp-collapsible-content-height when open** (browser)
   content. Our name is `--brn-collapsible-content-height`; see "Differences" 8.
2. `ngcol-32` **should set --ngp-collapsible-content-width when open** (browser)
   content. Our name is `--brn-collapsible-content-width`.
3. `ngcol-33` **should shrink the height variable when the content gets smaller** (browser)
   content.
4. `ngcol-34` **should not set the height variable when closed** (browser)
   content: unset until the panel has been open once.

### data-enter and data-exit attributes

1. `ngcol-35` **should not set data-enter or data-exit on initial render** (browser)
   content.
2. `ngcol-36` **should set data-enter when it opens via user interaction** (browser)
   content. See "Differences" 9.
3. `ngcol-37` **should set data-exit when it closes via user interaction** (browser)
   transitions: with a transition, because a close without CSS motion has no exit phase. See "Differences" 9.

# Angular traces

## Angular

1. `ng-col-1` **re-measures the content when it grows** (browser)
   content.
2. `ng-col-2` **measures content that starts with a text node** (browser)
   content.
3. `ng-col-3` **a disabled trigger does not toggle, also through its toggle() method** (browser)
   A press (`trigger-pressed`) and the trigger's `toggle()` (`trigger-toggle`) tell the model whether the
   trigger that sent them is disabled (`triggerDisabled`), so the check does not rest on the native button
   alone. The root's `toggle()` is `program-toggle`, which has no trigger.
4. `ng-col-4` **does not publish a natural size while the open panel is not rendered** (browser)
   content. An open panel inside a `display: none` container has no size to measure: the runner reports
   `natural-unavailable`, the model keeps what it has, and
   `--brn-collapsible-content-height` and `--brn-collapsible-content-width` stay unset until it is rendered. The
   accordion's ng-primitives test for a hidden container (`ngacc-43`) rests on this.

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

Every 1.x test of the collapsible, once, under its spec file, with its title word for word. A trace is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in `libs/cli/src/generators/healthcheck/migrations/collapsible-1x.json`. `old-col-5` and `old-col-6` assert `aria-controls` on a closed collapsible, which is the intended change ("Differences" 5); the generated and the custom content id they also check are covered by `col-37` and `col-38`. `old-col-7` to `old-col-10` are covered by tests that check `aria-controls` while open.

### libs/brain/collapsible/src/lib/brn-collapsible-content.spec.ts

1. `old-col-1` **measures the natural content height** (browser)
2. `old-col-2` **re-measures when content is added** (browser)
3. `old-col-3` **does not crash when the projected content starts with a text node** (browser)
4. `old-col-4` **shrinks the measured height when content is removed while clamped** (browser)

### libs/brain/collapsible/src/lib/brn-collapsible.spec.ts

1. `old-col-5` **not given id on content should create id and set it to aria-described. by default collapsible is closed** (browser; breaking collapsible-1x:aria-controls-while-open)
2. `old-col-6` **given id on content should use id and set it to aria-described. by default collapsible is closed** (browser; breaking collapsible-1x:aria-controls-while-open)
3. `old-col-7` **mouse click on element toggles collapsible** (browser)
4. `old-col-8` **focus with tab and enter toggles collapsible** (browser)
5. `old-col-9` **focus with tab and space toggles collapsible** (browser)
6. `old-col-10` **disabled adds correct aria attributes and prevents toggle** (browser)

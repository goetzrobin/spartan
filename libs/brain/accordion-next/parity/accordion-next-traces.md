# Accordion (next) traces

The inventory of `accordion-next`, the rewrite of the accordion on the explicit-state architecture
(`libs/brain/accordion-next`, `libs/helm/accordion-next`). It is scored against:

- Base UI `packages/react/src/accordion`, commit 37df60d (v1.10.0). Ids `acc-<n>`.
- ng-primitives `packages/ng-primitives/accordion`, commit 9c4c57d. Ids `ngacc-<n>`.
- Our own Angular traces. Ids `ng-acc-<n>`.
- 1.x tests of the accordion, commit 1018df53. Ids `old-acc-<n>`, in the last part.

This file is named `accordion-next-traces.md`, not `accordion-traces.md`, because
`libs/brain/accordion/parity/accordion-traces.md` still holds the inventory of the 1.x accordion and an
inventory is found by its file name. The ids and titles of the upstream and 1.x tests are the same in both.

The rewrite has seven parts: `BrnAccordion` (the root), `BrnAccordionItem`, `BrnAccordionHeader`,
`BrnAccordionTrigger` (only on a `button`), `BrnAccordionPanel` (the panel, a `region`),
`BrnAccordionPresence` (`*brnAccordionPresence`, which renders the panel only while its item is open or
closing) and `BrnAccordionPanelLazy` (a template rendered the first time its item opens, and kept).

The state is one model (`src/lib/model/brn-accordion-model.ts`), `settled`, `proposing` or `destroyed`. It
holds the values of the open items, the accordion's defaults and one entry per item; each entry holds the
state of that item's panel, which is the collapsible's model (`@spartan-ng/brain/collapsible-next`: `closed`,
`opening`, `entering`, `settling`, `open`, `closing`, `leaving`, `ending`). The accordion steps every panel
with the collapsible's own `update`, handed to it by the root directive, so opening one item and closing
another is one transition of one model. The collapsible's runner executes the panel commands.

## Differences

Where Base UI, ng-primitives and 1.x disagree, Base UI wins. These are the places where the rewrite does
not do what an upstream library or 1.x does, each with the reason.

1. **No arrow keys unless asked for** (`old-acc-20`, `old-acc-21`, `ng-acc-5`, `ng-acc-6`, `ng-acc-18` to
   `ng-acc-30`). 1.x moved focus between the triggers with the arrow keys, Home, End, PageUp and PageDown.
   Base UI did too, and removed it at mui/base-ui#4965 ("Align keyboard navigation with APG"), after the APG
   dropped roving focus from the accordion pattern: at commit 37df60d (v1.10.0) its `loopFocus` prop is deprecated and "no
   longer affects keyboard focus behavior", its trigger has no key handler, and its tests for it are gone.
   ng-primitives has none either. Base UI wins, so by default these keys do nothing here and every trigger is a
   tab stop. Who it affects: a keyboard user of a 1.x accordion who used the arrow keys now uses Tab. It is the
   migration row `arrow-keys`.
   `arrowKeyNavigation` on the accordion is ours, not Base UI's: it is the 1.x behaviour for one accordion,
   and the migration writes it once on the accordions of a workspace that comes from 1.x
   (`migrate-accordion-arrow-keys`, the `Accordion arrow keys` health check). With it ArrowDown and ArrowUp
   (ArrowRight and ArrowLeft when horizontal, turned around when the text runs right to left) move focus to the
   next and the previous enabled trigger and wrap, Home and End move to the first and the last, PageUp and
   PageDown move ten triggers and stop at the ends. A disabled item or trigger is skipped. The default of a key
   it handles is prevented. A key with Alt, Ctrl, Meta or Shift, and a key another handler has prevented, is
   left alone. It is focus movement only: every trigger stays a tab stop, there is no roving tab index. That is
   why `composite-next` is not used: its item writes `tabindex`, which would take the other triggers out of
   the tab order. The keys are a `trigger-key-pressed` event of the accordion's own model
   (`src/lib/model/brn-accordion-keys.ts`), which answers with a `focus-trigger` command. One difference from
   1.x: the trigger listens, not the accordion, so a key pressed on a button or a link inside a panel does
   nothing, where 1.x moved focus away from it to a trigger (1.x left only fields and ARIA widgets alone).
2. **Unmounting is a second directive** (`acc-9`, `acc-22`). Base UI removes a panel while it is closed
   unless `keepMounted` is set. An Angular directive cannot remove its own host element, so
   `brnAccordionPanel` on an element is always in the DOM (hidden with `hidden`): that form is `keepMounted`,
   and it is what 1.x did. Put it in `*brnAccordionPresence` to get Base UI's default.
   `*brnAccordionPresence="let panel; keepMounted: true"` keeps the template rendered, and `keepMounted` on the
   accordion is the default for every presence that does not say. Who it affects: nobody coming from 1.x;
   someone coming from Base UI adds the presence directive to get unmounting.
3. **The panel's `hiddenUntilFound` warning comes at the first mount** (`acc-7`). Base UI warns on the first
   render when a panel sets `hiddenUntilFound` and `keepMounted={false}`, and keeps it mounted from the start.
   Here the content, and its `hiddenUntilFound` input, does not exist until its presence renders it, so with an
   explicit `keepMounted: false` the warning and the "stays mounted" start at the first open. `hiddenUntilFound`
   on the accordion is known from the start: it keeps every presence that does not say `keepMounted: false`
   rendered while closed, and the accordion's own warning (`acc-14`) comes at once.
4. **Names.** The 1.x `type` is gone; `multiple` is Base UI's input (migration `accordion-1x:type-input`). `stateChange` stays
   on the item and `openedChange` is `openChange`, as on the collapsible; `isOpened` is gone (note 6);
   `open()` and `close()` are one `toggle()`, as on the collapsible; `openAll()` and `closeAll()` stay. Base
   UI's `value`, `defaultValue`, `disabled`, `orientation`, `hiddenUntilFound` and `keepMounted` are inputs of
   the same name. Its one callback is two outputs, the cancellable one first:
   `valueChangeDetails` then `valueChange` on the accordion, `openChangeDetails` then `openChange` on the item
   (Base UI's `onValueChange` and `onOpenChange`). The item's details come before the accordion's, as in
   Base UI; the plain outputs emit only once neither was cancelled.
5. **Change details.** They hold the value (`value` or `open`), `reason` (`trigger-press` or `none`),
   `event` and `cancel()`. There is no `isCanceled` (the model holds the proposal, `cancel()` is an event to
   it) and no `allowPropagation`. The item and the accordion get separate details objects with the same
   reason and event.
6. **No open input on an item** (`old-acc-29`). Base UI's item has no open prop; its accordion is driven by
   `value` alone, and so is this one. 1.x's `isOpened` is gone: `[(value)]` or `defaultValue` on the accordion,
   with the item's `value`, opens an item from outside, without asking and without emitting on the item. A
   press emits `openChange` on the item and `valueChange` on the accordion, so a bound value follows it, a
   sibling closed by the press included. `toggle()` asks and emits like a press, and an item that may not
   collapse stays open. The accordion's `value` is not held by that lock: on the last open item of an
   accordion with `collapsible` false, a bound value set to `[]` closes it.
7. **`collapsible`** (`ngacc-5`, `ngacc-14`, `ngacc-24` to `ngacc-28`). ng-primitives can keep one item of a
   single accordion open (`collapsible="false"`); Base UI cannot. It is built, with ng-primitives' default
   turned around: `collapsible` is `true` unless set, which is Base UI's only behaviour and 1.x's. The open
   trigger of such an accordion is locked: `aria-disabled="true"`, focusable, not `disabled`.
8. **A disabled trigger has `disabled`, not `aria-disabled`** (`acc-46`, `ngacc-22`, `ngacc-23`). ng-primitives
   and 1.x set `aria-disabled="true"` on the trigger of a disabled item or accordion; Base UI's native button
   has `disabled` alone and its test rules `aria-disabled` out. Base UI wins; it is the migration row
   `trigger-aria-disabled`.
9. **`aria-controls` only while open** (`acc-15`, `acc-20`, `ngacc-36`, `old-acc-13`). Base UI sets it only
   while the item is open and a panel is registered. ng-primitives and 1.x set it always. Base UI wins; it is
   the migration row `aria-controls-while-open`.
10. **`data-panel-open` on the trigger** (`acc-52`, `ngacc-18`). ng-primitives puts `data-open` on the trigger;
    Base UI puts `data-panel-open` there and its test rules `data-open` out. Base UI wins. Items, headers and
    contents have `data-open` and `data-closed`. `data-state` is gone from every part, as in Base UI (migration
    `accordion-1x:data-state`).
11. **`hidden="until-found"` is opt-in** (`ngacc-48`). ng-primitives always hides a collapsed panel this way.
    Base UI does it with `hiddenUntilFound`, and so do we.
12. **Disabled blocks a find-in-page reveal** (`ngacc-50`, `ngacc-51`). As in the collapsible: ng-primitives
    has tests for it, Base UI has no check and no test either way. A disabled item stays closed and the reveal
    the browser already made is undone.
13. **Two pairs of size variables** (`ngacc-41` to `ngacc-45`, `old-acc-8` to `old-acc-10`). Base UI's
    `--accordion-panel-height` and `--accordion-panel-width` are `auto` at rest and pixels only while the panel
    animates. 1.x and ng-primitives publish the measured natural size while open. Both are here: the Base UI
    pair under its own name, and the measured pair under its 1.x name (`--brn-accordion-content-height`,
    `--brn-accordion-content-width`), unset until the panel has been open once and while it is not rendered.
14. **`data-enter` and `data-exit`** (`ngacc-38` to `ngacc-40`). As in the collapsible, they follow the model:
    `data-enter` from the open until the panel's animations have finished, `data-exit` from the close until the
    panel is hidden. A close with no CSS transition or animation has no exit phase.
15. **A change raised inside another change's handler is dropped.** While the accordion is announcing a value
    change (`proposing`), a second one that an output handler raises is not announced on the accordion and does
    not apply: it was worked out from a value that is about to change. The form control does the same.
16. **The trigger does not check for a heading** (`ng-acc-8`). 1.x threw unless the trigger's parent was a
    heading. Base UI's trigger can sit anywhere in its item, and its conformance tests render it without a
    header. The helm trigger renders the `h3` itself.
17. **The value is kept as given.** As in Base UI, the value can hold values that no item has (an item
    that was removed, or whose `value` changed), and they stay in it and in the next `valueChange`. A single
    accordion that is handed several values shows them all open until a press: opening an item then leaves
    only that one, closing one leaves none. Changing `multiple`, `collapsible` or `disabled` moves nothing by
    itself; the model reads them at the next event.
18. **Each panel is a collapsible state inside the accordion's state.** The open values are the truth
    (`data-open`, `data-closed`, `aria-expanded`); each entry's panel state holds the phase of that panel (`hidden`, the
    style hooks, the sizes). The accordion's `update` keeps them in step by sending the panel the
    collapsible's own `expanded-input-changed`, `panel-input-changed` and `presence-input-changed`: to the
    panel, the accordion is the owner whose inputs changed. A presence that did not say `keepMounted` is told
    the truth: kept while its panel is hidden until found. `closeAll()` leaves a locked item (difference 7)
    open, as `close()` on it does. `openAll()` and `closeAll()` are one change of the accordion, so they
    announce `valueChangeDetails` once and no `openChangeDetails`; each item that changed emits
    `openChange`.
19. **Lazy content stays** (`old-acc-1` to `old-acc-7`). `brnAccordionPanelLazy` is 1.x's, with no Base UI
    counterpart: its template renders the first time the item is open and then stays, where a presence renders
    and removes the whole panel. If its content throws while it is created, it is not tried again. A presence is
    tried again on the next open, but only after it was closed completely, so not one that is kept mounted. `valueChange` is
    emitted before what an item creates: in the same call, or once the new value comes back when `value` is controlled.

Each note holds the layer and one status:

- **browser**: a directive test, a helm test or a Playwright test proves it.
- **server**: a server-render test proves it (`brn-accordion.server.spec.ts`).
- **react-only** and **not applicable**: the reason follows; not in the total.

Spec files: `root` is `libs/brain/accordion-next/src/lib/brn-accordion.spec.ts`, `parts` is
`brn-accordion-parts.spec.ts`, `primitive` is `brn-accordion-primitive.spec.ts`, `legacy` is
`brn-accordion-legacy.spec.ts`, `server` is `brn-accordion.server.spec.ts`, `hydration` is
`brn-accordion.hydration.spec.ts`, all in the same directory; `e2e` is
`apps/ui-e2e/src/accordion-next/accordion-next.spec.ts`. The model's transition table is
`src/lib/model/brn-accordion-transition-table.spec.ts`, and the helm spec is
`libs/helm/accordion-next/src/lib/hlm-accordion.spec.ts`.

# Base UI accordion tests

## AccordionHeader.test.tsx

1. `acc-1` **throws when rendered outside an Accordion.Item** (browser)
   parts.

## AccordionItem.test.tsx

1. `acc-3` **throws when rendered outside an Accordion.Root** (browser)
   parts.

## AccordionPanel.test.tsx

1. `acc-7` **warns when a panel enables hiddenUntilFound and disables keepMounted** (browser)
   parts: at the first mount, see difference 3.

### server-side rendering

1. `acc-8` **suppresses the initial keyframe animation from inline styles when rendered open** (server)
   server.

### keepMounted and hiddenUntilFound

1. `acc-9` **passes root keepMounted to closed panels** (browser)
   parts.
2. `acc-10` **passes root hiddenUntilFound to closed panels and allows panel overrides** (browser)
   parts.

### CSS transitions

1. `acc-11` **keeps the closing panel visible until its exit transition completes when switching items** (browser)
   parts.

## AccordionRoot.test.tsx

1. `acc-14` **warns when hiddenUntilFound overrides keepMounted={false}** (browser)
   root.

### ARIA attributes

1. `acc-15` **renders correct ARIA attributes** (browser)
   root.
2. `acc-16` **references manual panel id in trigger aria-controls** (browser)
   root.
3. `acc-17` **references manual trigger id in panel aria-labelledby** (browser)
   root.
4. `acc-18` **updates panel labeling when a manual trigger id is added or changed** (browser)
   root.
5. `acc-19` **restores panel labeling when a manual trigger id is removed** (browser)
   root.
6. `acc-20` **unregisters generated part ids when the trigger or panel unmounts** (browser)
   root.
7. `acc-21` **preserves generated part associations during hydration** (browser, server)
   server renders the page and checks the associations in the markup; hydration hydrates that page in a browser.

### uncontrolled

1. `acc-22` **open state** (browser)
   root.
2. `acc-23` **custom item value** (browser)
   root.

### controlled

1. `acc-24` **open state** (browser)
   root.
2. `acc-25` **custom item value** (browser)
   root.

### prop: disabled

1. `acc-26` **can disable the whole accordion** (browser)
   root.
2. `acc-27` **can disable one accordion item** (browser)
   root.
3. `acc-28` **does not toggle or fire callbacks when the %s is disabled** (browser)
   root: one test for the root and one for the item.

### keyboard interactions

1. `acc-30` **key: $key toggles the Accordion open state with $triggerKind triggers** (browser)
   root: Enter and Space on the native button. The family's non-native trigger does not exist here.
2. `acc-31` **opens and closes on Space keyup when rendering $triggerKind triggers** (browser)
   root: the native button.

### BaseUIChangeEventDetails

1. `acc-32` **onOpenChange cancel() prevents opening while uncontrolled** (browser)
   root.
2. `acc-33` **onValueChange cancel() prevents opening while uncontrolled** (browser)
   root.
3. `acc-34` **onValueChange cancel() prevents closing while uncontrolled** (browser)
   root.
4. `acc-35` **onOpenChange cancel() prevents onValueChange while controlled** (browser)
   root.
5. `acc-36` **onValueChange cancel() prevents opening while controlled** (browser)
   root.
6. `acc-37` **onValueChange cancel() prevents opening while multiple** (browser)
   root.
7. `acc-38` **onValueChange cancel() prevents closing while multiple** (browser)
   root.
8. `acc-39` **keeps an array item value intact while multiple** (browser)
   root.

### prop: multiple

1. `acc-40` **multiple items can be open when `multiple = true`** (browser)
   root: `multiple`.
2. `acc-41` **when false only one item can be open** (browser)
   root.

### prop: onValueChange

1. `acc-42` **default item value** (browser)
   root.
2. `acc-43` **custom item value** (browser)
   root.
3. `acc-44` **`multiple` is false** (browser)
   root.

## AccordionTrigger.test.tsx

1. `acc-46` **renders the disabled attribute when disabled** (browser)
   parts.
2. `acc-47` **adds data-disabled when only the trigger is disabled** (browser)
   parts.
3. `acc-50` **does not render the root value as data-value** (browser)
   parts.
4. `acc-51` **renders data-index on every trigger including the first** (browser)
   parts.
5. `acc-52` **keeps data-panel-open instead of data-open** (browser)
   parts.

# ng-primitives accordion tests

## accordion-component.test.ts

1. `ngacc-1` **renders with all items collapsed initially** (browser)
   primitive.
2. `ngacc-2` **expands an item on click** (browser)
   primitive.
3. `ngacc-3` **collapses the active item when another is expanded (single type)** (browser)
   primitive.
4. `ngacc-4` **collapses an item on a second click in collapsible mode** (browser)
   primitive.
5. `ngacc-5` **does not collapse an item on a second click when not collapsible** (browser)
   primitive.

## accordion-primitive.test.ts

1. `ngacc-6` **should set the orientation to vertical** (browser)
   primitive.
2. `ngacc-7` **should set the orientation to horizontal** (browser)
   primitive.
3. `ngacc-8` **should have collapsed panels by default** (browser)
   primitive.
4. `ngacc-9` **should expand the panel when a value is set** (browser)
   primitive: the value is a list.
5. `ngacc-10` **should toggle the item when a trigger is clicked** (browser)
   primitive.
6. `ngacc-11` **should not toggle the item when the item is disabled** (browser)
   primitive.
7. `ngacc-12` **should not toggle the item when the accordion is disabled** (browser)
   primitive.
8. `ngacc-13` **should collapse the panel when the trigger is clicked again** (browser)
   primitive.
9. `ngacc-14` **should not collapse the panel when the trigger is clicked again and the accordion is not collapsible** (browser)
   primitive.
10. `ngacc-15` **should expand multiple items when the type is multiple** (browser)
    primitive.
11. `ngacc-16` **should collapse multiple items when the type is multiple** (browser)
    primitive.
12. `ngacc-17` **should set a unique id for each trigger** (browser)
    primitive.
13. `ngacc-18` **should set the data-open attributes on the trigger elements** (browser)
    primitive: under Base UI's name `data-panel-open`, see difference 10.
14. `ngacc-19` **should set the data-open attributes on the item elements** (browser)
    primitive.
15. `ngacc-20` **should set the data-open attributes on the content elements** (browser)
    primitive.
16. `ngacc-21` **should set the data-disabled attribute on the trigger elements** (browser)
    primitive.
17. `ngacc-24` **should set aria-disabled on the open trigger when the accordion is not collapsible** (browser)
    primitive.
18. `ngacc-25` **should not set aria-disabled on the open trigger when %s** (browser)
    primitive: both cases of the family.
19. `ngacc-26` **should keep the open item open when its locked trigger is clicked** (browser)
    primitive.
20. `ngacc-27` **should keep the open item open when %s is pressed on its locked trigger** (browser)
    primitive: Enter and Space.
21. `ngacc-28` **should keep the locked trigger focusable** (browser)
    primitive.
22. `ngacc-33` **should set the data-disabled attribute on the item elements** (browser)
    primitive.
23. `ngacc-34` **should set a unique id for each content element** (browser)
    primitive.
24. `ngacc-35` **should set the aria-labelledby attribute on the content elements** (browser)
    primitive.
25. `ngacc-36` **should set the aria-controls attribute on the trigger elements** (browser)
    primitive: while open, see difference 9.
26. `ngacc-37` **should set the aria-expanded attribute on the trigger elements** (browser)
    primitive.

### data-enter and data-exit attributes

1. `ngacc-38` **should not set data-enter or data-exit on initial render** (browser)
   primitive.
2. `ngacc-39` **should set data-enter when item opens via user interaction** (browser)
   primitive.
3. `ngacc-40` **should set data-exit when item closes via user interaction** (browser)
   primitive: with a CSS transition, see difference 14.

### content height CSS variable

1. `ngacc-41` **should set --ngp-accordion-content-height when item is open** (browser)
   primitive: `--brn-accordion-content-height`.
2. `ngacc-42` **should not set --ngp-accordion-content-height for closed items** (browser)
   primitive.
3. `ngacc-43` **should not set --ngp-accordion-content-height when item is in a hidden container** (browser)
   primitive. The collapsible's runner does not measure a panel that is not rendered (`ng-col-4`).

### content width CSS variable

1. `ngacc-44` **should set --ngp-accordion-content-width when item is open** (browser)
   primitive: `--brn-accordion-content-width`.
2. `ngacc-45` **should not set --ngp-accordion-content-width for closed items** (browser)
   primitive.

### keyboard interaction

1. `ngacc-46` **should toggle the item when Enter is pressed on a focused trigger** (browser)
   primitive.
2. `ngacc-47` **should toggle the item when Space is pressed on a focused trigger** (browser)
   primitive.

### find-in-page (hidden until-found + beforematch)

1. `ngacc-48` **should mark a collapsed panel as hidden="until-found"** (browser)
   primitive: with `hiddenUntilFound`, see difference 11.
2. `ngacc-49` **should open the item when the browser fires beforematch on its content** (browser)
   primitive.
3. `ngacc-50` **should not open a disabled item on beforematch** (browser)
   primitive.
4. `ngacc-51` **should not open an item on beforematch when the accordion is disabled** (browser)
   primitive.

### content role

1. `ngacc-52` **should set role="region" on the content elements** (browser)
   primitive.

### controlled and uncontrolled value

1. `ngacc-53` **should round-trip a two-way [(ngpAccordionValue)] binding on click** (browser)
   primitive: `[(value)]`, a list.
2. `ngacc-54` **should open and close on click when value is uncontrolled** (browser)
   primitive.

# Angular traces

## Angular

1. `ng-acc-1` **renders lazy content the first time its item opens** (browser)
   legacy.
2. `ng-acc-2` **keeps lazy content once rendered, and creates it only once** (browser)
   legacy.
3. `ng-acc-3` **leaves keys alone in a field inside the content, and with Ctrl, Meta or Alt** (browser)
   e2e.
4. `ng-acc-4` **Tab skips what is inside a closed content** (browser)
   e2e: the closed content is `hidden`, where 1.x made it inert.
5. `ng-acc-5` **the arrow keys do not move focus between the triggers** (browser)
   e2e. See difference 1.
6. `ng-acc-6` **Home, End, PageUp and PageDown do not move focus between the triggers** (browser)
   e2e, the same test. See difference 1.
7. `ng-acc-7` **Tab and Shift+Tab stop on every trigger, in page order** (browser)
   e2e.
8. `ng-acc-8` **the helm trigger sits in a heading** (browser)
   e2e. See difference 16.
9. `ng-acc-9` **does not throw NG0600 when focus moves during change detection** (browser)
   legacy.
10. `ng-acc-10` **re-measures the content when it grows, text nodes included** (browser)
    legacy.
11. `ng-acc-11` **every story passes the axe check, closed and with its first item open** (browser)
    e2e.
12. `ng-acc-12` **the helm content slides open to its content height and closed again** (browser)
    e2e.
13. `ng-acc-13` **the accordion value binds two ways** (browser)
    e2e.
14. `ng-acc-14` **a presence removes the closed panel, and lazy content stays once rendered** (browser)
    e2e.
15. `ng-acc-15` **find-in-page opens the item that holds the match and closes the open one** (browser)
    e2e: a fragment navigation to an element in a closed `hidden="until-found"` panel.
16. `ng-acc-16` **a disabled item and a disabled trigger do nothing and are skipped by Tab** (browser)
    e2e.
17. `ng-acc-17` **the open item of an accordion that may not collapse stays open until another one opens** (browser)
    e2e.
18. `ng-acc-18` **arrowKeyNavigation is off by default: no key moves focus or is prevented** (browser)
    primitive. See difference 1.
19. `ng-acc-19` **with arrowKeyNavigation, ArrowDown and ArrowUp move focus between the triggers and wrap** (browser)
    primitive. The 1.x behaviour of `old-acc-20`.
20. `ng-acc-20` **with arrowKeyNavigation, Home moves to the first trigger and End to the last** (browser)
    primitive. The 1.x behaviour of `old-acc-21`.
21. `ng-acc-21` **with arrowKeyNavigation, PageDown and PageUp move ten triggers, stopping at the ends** (browser)
    primitive.
22. `ng-acc-22` **a horizontal accordion moves with ArrowRight and ArrowLeft, and a vertical one ignores them** (browser)
    primitive.
23. `ng-acc-23` **a horizontal accordion follows the text direction** (browser)
    primitive: the computed direction of the trigger, or `provideBrnTextDirection`.
24. `ng-acc-24` **arrow keys skip a disabled item and a disabled trigger** (browser)
    primitive.
25. `ng-acc-25` **arrow keys move focus only: every trigger stays a tab stop and nothing opens** (browser)
    primitive.
26. `ng-acc-26` **arrow keys are left alone inside a panel, with a modifier, and when already prevented** (browser)
    primitive.
27. `ng-acc-27` **arrowKeyNavigation can be turned on and off while the accordion is shown** (browser)
    primitive.
28. `ng-acc-28` **the default of a handled key is prevented, and the keys follow the order on the page** (browser)
    primitive.
29. `ng-acc-29` **the helm accordion forwards arrowKeyNavigation** (browser)
    helm.
30. `ng-acc-30` **the arrow keys story moves focus with the keys of 1.x, and Tab still stops on every header** (browser)
    e2e: the `ArrowKeyNavigation` story.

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
11. `acc-53` **labels the panel with the id of the render element** (react-only: AccordionTrigger.test.tsx, the `render` prop)
12. `acc-54` **does not reference a missing id when the render element removes it** (react-only: AccordionTrigger.test.tsx, the `render` prop)
13. `ngacc-22` **should set aria-disabled on the trigger of a disabled item** (accordion-primitive.test.ts: we follow Base UI, a disabled native button without `aria-disabled`; see `acc-46` and difference 8)
14. `ngacc-23` **should set aria-disabled on every trigger when the accordion is disabled** (accordion-primitive.test.ts: as `ngacc-22`; see `acc-28` for the disabled accordion)
15. `ngacc-29` **with NgpButton: should set aria-disabled on the open trigger when the accordion is not collapsible** (accordion-primitive.test.ts, a family run with and without `NgpButton`: ng-primitives' own button primitive on the trigger; see `ngacc-24`)
16. `ngacc-30` **with NgpButton: should set aria-disabled and data-disabled on the trigger of a disabled item** (accordion-primitive.test.ts, the `NgpButton` family: ng-primitives' own button primitive; see `ngacc-21` and `ngacc-22`)
17. `ngacc-31` **with NgpButton: should set aria-disabled and data-disabled on every trigger when the accordion is disabled** (accordion-primitive.test.ts, the `NgpButton` family: ng-primitives' own button primitive; see `ngacc-23`)
18. `ngacc-32` **with NgpButton: should clear aria-disabled and data-disabled when the accordion is enabled again** (accordion-primitive.test.ts, the `NgpButton` family: ng-primitives' own button primitive)

## 1.x

Every 1.x test of the accordion, once, under its spec file, with its title word for word. A trace is done when
a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in
`libs/cli/src/generators/healthcheck/migrations/accordion-1x.json`.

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
   legacy: the rewrite has no focus monitor and listens to no focus event; the port focuses and blurs a trigger
   during change detection.
2. `old-acc-12` **does not throw NG0600 when a trigger receives focus during change detection** (browser)

### apps/ui-e2e/src/accordion/accordion.manual.spec.ts

1. `old-acc-13` **buttons act as headers with proper ARIA attributes** (browser)
2. `old-acc-14` **header button is wrapped in semantic heading** (browser)
3. `old-acc-15` **panel uses role="region" with aria-labelledby when open** (browser)
4. `old-acc-16` **starts closed and is vertical by default** (browser)
5. `old-acc-17` **only one open at a time (click)** (browser)
6. `old-acc-18` **Space/Enter toggles like a button** (browser)
7. `old-acc-19` **allows multiple items to remain open** (browser)
8. `old-acc-20` **ArrowDown/ArrowUp move focus between headers (vertical)** (browser; breaking accordion-1x:arrow-keys)
   See difference 1. `ng-acc-5` tests that the keys now leave focus where it is; `ng-acc-19` and `ng-acc-30` test
   the 1.x behaviour with `arrowKeyNavigation`, which the migration writes.
9. `old-acc-21` **Home to first; End to last** (browser; breaking accordion-1x:arrow-keys)
   See difference 1 and `ng-acc-6`; `ng-acc-20` and `ng-acc-30` test it with `arrowKeyNavigation`.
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

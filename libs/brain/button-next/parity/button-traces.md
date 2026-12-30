# Button traces

The inventory of `button-next`, the rewrite of the button on the explicit-state architecture
(`libs/brain/button-next`, `libs/helm/button-next`). The 1.x button (`libs/brain/button`, `libs/helm/button`)
is untouched. The inventory moved here from `libs/brain/button/parity` when the rewrite started, as the
avatar's did; the 1.x tests stay listed in the last part.

Sources, each test listed once:

- Base UI `packages/react/src/button`, commit 37df60d (v1.10.0), with the shared suite `describeConformance` that `Button.test.tsx` runs. Ids `btn-<n>`. `Button.spec.tsx` holds type checks only, no tests. The behaviour lives in `internals/use-button/useButton.ts` and `utils/useFocusableWhenDisabled.ts`, which the rewrite follows. Between c89b313 and v1.10.0 those two files changed (a disabled button no longer prevents the default of key events that come from its descendants, and a `disabledKeys` option was added) while `Button.test.tsx` did not; no trace here scores that change.
- ng-primitives `packages/ng-primitives/button`, commit 9c4c57d. Ids `ngbtn-<n>`.
- Our own Angular traces. Ids `ng-btn-<n>`.
- 1.x tests of the button, commit 9004e488. Ids `old-btn-<n>`, in the last part.

## The model

`BrnButton` (`[brnButton]`, on any element) keeps what happens to the button in a model
(`src/lib/model/brn-button-model.ts`, `brn-button-update.ts`):

- State: `live` (with `pending`, the focus `blurred | focused | focus-visible`, whether an `a` host has an
  `href`, and the registered disabled sources) and `destroyed`. A registration holds the source's
  kind and the function it was registered with, only to tell registrations apart; the update and the views never call it.
- Events, each sent by the directive that observed it: `pending-changed` (the `pending` input, its only writer),
  `focused`, `blurred`, `href-changed` (read after every check of the view, so a bound `href` counts),
  `source-registered`, `source-unregistered`, `destroyed`. An event that changes nothing is `ignored`. `BrnButtonOutsideEvent` is `never`.
- The context of the views and of the click, key and pointerdown guard (`brn-button-context.ts`) is one explicit
  `availability`, `enabled`, `focusable-disabled` or `disabled`, resolved from the `disabled` and
  `focusableWhenDisabled` inputs and the active disabled sources, plus the active aria-disabled source,
  `none`, `announced` or `announced-and-styled`. The directive reads which registered sources are active in a
  `computed` and hands the views and the guard only that result.
- One command, `announce`: pending changed while the button had focus. The runner asks `BrnButtonAnnouncer` to
  announce the button by its id: the `id` input, else the id the element had when the directive was created,
  else an id from `BrnIds`, always bound through the `[id]` host binding.

`BrnButtonAnnouncer` (root) has its own model (`brn-button-announcer-model.ts`): `idle`, `registering` (with
the ids asked for while a new live region is being registered), `ready`, `destroyed`; commands `create-region`,
`append`, `remove-region`. The two delays (100 ms for a new region, 7000 ms before an announcement is removed)
are `after-delay` commands of `BrnTimeExecutor`, which starts them outside the Angular zone.

Everything else is a pure view of the model and the inputs (`brn-button-views.ts`, `brn-button-keys.ts`): the
host attributes, and what the button does with a key, a click and a pointerdown. Both models have a transition
table with the whole outcome for every pair (`brn-button-transition-table.spec.ts`,
`brn-button-announcer-transition-table.spec.ts`); they are not scored here.

Nothing was shared through `@spartan-ng/brain/core`: `composite-next` has a `focusableWhenDisabled` flag, but it
only says whether arrow keys reach a disabled item, and `toggle-next` has neither a focusable disabled state nor
press handling. The button uses `BrnIds`, `brnProgram` and `BrnTimeExecutor` from core, unchanged.

## What the rewrite is

The API follows Base UI's `Button`, with ng-primitives' `pending` and disabled sources on top:

- `disabled`, `focusableWhenDisabled`, `nativeButton`, `tabindex`, `pending`. The type is not an input: a native button without one gets `button`.
- The host is one of four kinds, read from the tag, `nativeButton` and whether an `a` has an `href`. A `button` is native: the native `disabled`
  attribute, `tabindex="0"`. An `a` with an `href` is a `link` and keeps its link semantics while
  `nativeButton` is left on. Any other host is `custom`: `role="button"`, `tabindex` (`-1` while disabled),
  `aria-disabled`, Enter on keydown and Space on keyup, both as a click carrying the modifier keys. An `a` with an
  `href` and `nativeButton` false is a `custom-link`: the same, except that Enter is left to the link
  (`ng-btn-14`). An `a` without an `href` is `custom`, as in Base UI.
- Disabled: a native button gets `disabled`; every other host gets `aria-disabled="true"`. With
  `focusableWhenDisabled` the button keeps its tab stop and gets `aria-disabled="true"` instead. Every disabled
  button has `data-disabled=""`.
- A button that is disabled, focusable when disabled or pending cancels click and auxclick in the capture phase
  (`preventDefault` and `stopImmediatePropagation`), so neither a listener on the element, nor its form, nor a link
  sees them. It cancels Enter and Space the same way, cancels the default of every other key but Tab and the
  composite navigation keys (arrows, Home, End), and the default of pointerdown.
- `pending`: `data-pending`, `aria-disabled="true"`, focusable, blocked as above; the name is announced through an
  assertive live region when pending starts or ends while the button has focus.
- `registerDisabledSource` and `registerAriaDisabledSource` let another directive on the element disable the
  button, or only announce it as disabled, as ng-primitives' internal API.
- A `role` the author writes or binds (`role="switch"`, `[role]`) is written in place of the button's own, on a
  native and on a custom host, as Base UI: `useButton.ts` merges the author's props after its own `role`
  (`mergeProps`, the last value wins). A bound `[attr.role]` is not seen: bind `[role]`.
- A part on the same element (a select trigger that is also a button) owns `role`, `tabindex` and the disabled
  state when it provides `BRN_HOST_ATTRIBUTE_OWNER` from `@spartan-ng/brain/core`. The button then writes the
  part's values, so the two host bindings never disagree, and counts the part's disabled state as a disabled
  source. Two such parts on one element throw.
- `data-focus-visible` follows the focus; it is not shown while the button is fully disabled. There is no
  `data-hover` or `data-press`, as in Base UI, 1.x and the 2.x field: CSS `:hover` and `:active` style both.

Differences, each with a test of what we do:

- Base UI hides pointerdown, mousedown and keydown from the button's own handlers while it is disabled. React can,
  because those handlers are props of the button. In the DOM a listener on the element can only be skipped by
  stopping the event, which also hides it from every ancestor (outside-press detection of an open popover,
  shortcuts on the document). So we stop only what activates the button (click, auxclick, Enter, Space) and cancel
  the default of the rest: pointerdown still reaches listeners, its default is cancelled (so no compatibility
  mousedown follows), and keys other than Enter, Space, Tab, the arrows, Home and End have their default
  cancelled (`ng-btn-11`). The Base UI tests assert click, mousedown and the Enter and Space keydown.
- Base UI cancels the default of every key but Tab on a focusable disabled button; its composite root ignores
  `defaultPrevented`. `composite-next` and `menu-next` treat a cancelled keydown as handled, so the arrows, Home
  and End are left alone: navigation in a toolbar, button group or menu passes through a focusable disabled or
  pending button (`ng-btn-16`). Base UI also leaves `tabindex` to the composite on a composite item; here both
  `brnButton` and `brnCompositeItem` bind `tabindex`, which is open.
- ng-primitives sets pending programmatically through its state; here the `pending` input is the only writer, set
  from a template or with `ComponentRef.setInput` on a component that uses the button as a host directive
  (`ngbtn-58`).
- ng-primitives' soft disabled state is `disabled="soft"`; ours is Base UI's `disabled` with
  `focusableWhenDisabled`. ng-primitives writes `data-disabled="soft"` for it; Base UI and we write
  `data-disabled=""` (`ngbtn-15`). The ng-primitives titles keep their words; the tests say "focusable when
  disabled" where they say "soft disabled".
- ng-primitives' focus-visible tests focus through the CDK `FocusMonitor`; ours focus with the keyboard.
- An `a` with an `href` and `nativeButton` left on stays a link: no `role`, no `type`, no `tabindex` until it is
  disabled (`ng-btn-9`), as in 1.x. Base UI's `nativeButton` is always true by default and logs an error for an
  `a`; an `a` that should be a button sets `[nativeButton]="false"`, as in Base UI's own link example (`btn-2`).
- An `a` without an `href` is a custom button, as in Base UI: `role="button"` and `tabindex="0"`. 1.x left it
  without a `tabindex`; the 1.x tests (`old-btn-1`, `old-btn-5`) assert the new value.
- A native button always gets `tabindex="0"` (or the `tabindex` input), as Base UI's `useButton`; 1.x wrote
  `tabindex="-1"` on a disabled button.

Each note holds the layers a trace needs. Every test here is a **browser** test, except `ng-btn-13` (**server**).

Spec files: `base ui` is `libs/brain/button-next/src/lib/brn-button-base-ui.spec.ts`, `ng-primitives` is
`brn-button-ng-primitives.spec.ts`, `sources` is `brn-button-sources.spec.ts`, `pending` is
`brn-button-pending.spec.ts`, `announcer` is `brn-button-announcer.spec.ts`, `angular` is
`brn-button-angular.spec.ts`, `hosts` is `brn-button-hosts.spec.ts`, `server` is `brn-button.server.spec.ts`, `1.x` is `brn-button-1x.spec.ts`, all
beside the directive; `helm` is `libs/helm/button-next/src/lib/hlm-button.spec.ts`; `e2e` is
`apps/ui-e2e/src/button-next/button-next.spec.ts`.

# Base UI button tests

## Button.test.tsx

### prop: nativeButton

1. `btn-2` **custom link element: Space activates the link without scrolling the page** (browser)
   base ui: the same title. e2e: "a link with nativeButton false is a button: Space follows it".
2. `btn-3` **custom element: applies button semantics and dispatches real clicks from keyboard activation** (browser)
   base ui: the same title. e2e: "a span with nativeButton false is a button: Enter and Space click it".
3. `btn-4` **custom element: keyboard activation clicks carry modifier key state** (browser)
   base ui: the same title.

### prop: disabled

1. `btn-5` **native button: uses the disabled attribute and is not focusable** (browser)
   base ui: the same title. e2e: "a disabled button cannot be focused or clicked".
2. `btn-6` **custom element: applies aria-disabled and is not focusable** (browser)
   base ui: the same title. The pointerdown difference above.

### prop: focusableWhenDisabled

1. `btn-7` **native button: prevents interactions but remains focusable** (browser)
   base ui: the same title. e2e: "a button that is focusable when disabled keeps its tab stop and ignores clicks". The pointerdown difference above.
2. `btn-8` **native button: allows hover handlers while blocking activation** (browser)
   base ui: the same title.
3. `btn-9` **keeps focus and suppresses interactions after becoming disabled** (browser)
   base ui: the same title.
4. `btn-10` **custom element: prevents interactions but remains focusable** (browser)
   base ui: the same title. The pointerdown difference above.

# ng-primitives button tests

## button-component.test.ts

The helm button is our reusable component; it applies `BrnButton` as a host directive. Every test of this file
is about `data-hover` or `data-press`, so all of them are under "Not applicable".

## button-primitive.test.ts

### NgpButton

1. `ngbtn-5` **should set the disabled attribute when disabled** (browser)
   ng-primitives: the same title.
2. `ngbtn-6` **should not set the disabled attribute when not disabled** (browser)
   ng-primitives: the same title.
3. `ngbtn-7` **should not set the disabled attribute when not a button** (browser)
   ng-primitives: the same title.
4. `ngbtn-8` **should set aria-disabled but not the native disabled attribute when soft disabled** (browser)
   ng-primitives: "... when focusable when disabled".
5. `ngbtn-9` **should not set aria-disabled when not disabled** (browser)
   ng-primitives: the same title.
6. `ngbtn-10` **should not set aria-disabled when fully disabled on a native button** (browser)
   ng-primitives: the same title.
7. `ngbtn-11` **should set aria-disabled when fully disabled on a non-native host** (browser)
   ng-primitives: the same title, on an `a`.
8. `ngbtn-12` **should set aria-disabled when soft disabled on a non-native host** (browser)
   ng-primitives: "... when focusable when disabled on a non-native host".
9. `ngbtn-13` **should keep a soft-disabled button in the tab order** (browser)
   ng-primitives: "should keep a focusable-when-disabled button in the tab order".
10. `ngbtn-14` **should set the data-disabled attribute when disabled** (browser)
    ng-primitives: the same title.
11. `ngbtn-15` **should set data-disabled="soft" when soft disabled** (browser)
    ng-primitives: "should set an empty data-disabled, as Base UI, when focusable when disabled". Difference: ng-primitives writes `soft`, Base UI and we write an empty value.
12. `ngbtn-16` **should not set the data-disabled attribute when not disabled** (browser)
    ng-primitives: the same title.
13. `ngbtn-17` **should update the data-disabled attribute when disabled changes** (browser)
    ng-primitives: the same title.
14. `ngbtn-20` **should add the data-focus attribute when focused** (browser)
    ng-primitives: "should add the data-focus-visible attribute when focused by keyboard". The upstream test checks `data-focus-visible`.
15. `ngbtn-21` **should remove the data-focus attribute when not focused** (browser)
    ng-primitives: "should remove the data-focus-visible attribute when not focused".
16. `ngbtn-25` **should not add the data-focus-visible attribute when disabled** (browser)
    ng-primitives: the same title, on a disabled link focused by script after a key press.
17. `ngbtn-29` **should still add the data-focus-visible attribute when soft disabled** (browser)
    ng-primitives: "... when focusable when disabled".

### NgpButton disabled sources

1. `ngbtn-30` **disables the button while a registered source is true** (browser)
   sources: the same title.
2. `ngbtn-31` **keeps the button disabled by its own input when every source is false** (browser)
   sources: the same title.
3. `ngbtn-32` **stays disabled while a source is true, whatever the input does** (browser)
   sources: the same title.
4. `ngbtn-33` **upgrades a soft-disabled button to fully disabled while a source is true** (browser)
   sources: "upgrades a focusable-when-disabled button ...".
5. `ngbtn-34` **stops following a source once it is unregistered** (browser)
   sources: the same title.

### NgpButton aria-disabled sources

1. `ngbtn-35` **sets aria-disabled while a registered source is true** (browser)
   sources: the same title.
2. `ngbtn-36` **leaves the button focusable and without data-disabled** (browser)
   sources: the same title.
3. `ngbtn-37` **does not set aria-disabled on a fully disabled native button** (browser)
   sources: the same title.
4. `ngbtn-38` **sets data-disabled too for a source registered as announced-and-styled** (browser)
   sources: the same title.
5. `ngbtn-39` **keeps a disabled source registered with the same signal** (browser)
   sources: the same title.
6. `ngbtn-40` **keeps an aria-disabled source when a disabled source with the same signal is unregistered** (browser)
   sources: the same title.
7. `ngbtn-41` **stops following a source once it is unregistered** (browser)
   sources: the same title.

### NgpButton pending

1. `ngbtn-42` **sets data-pending and aria-disabled without the native disabled attribute** (browser)
   pending: the same title. e2e: "a pending button ignores clicks and keeps focus".
2. `ngbtn-43` **clears data-pending and aria-disabled when pending ends** (browser)
   pending: the same title.
3. `ngbtn-44` **sets aria-disabled on a pending non-native host** (browser)
   pending: the same title.
4. `ngbtn-45` **lets a full disable take over a pending button** (browser)
   pending: the same title.
5. `ngbtn-46` **keeps focus on the button when pending starts** (browser)
   pending: the same title.
6. `ngbtn-47` **runs click handlers and submits the form when not pending** (browser)
   pending: the same title.
7. `ngbtn-48` **ignores clicks while pending** (browser)
   pending: the same title. e2e: "a pending button ignores clicks and keeps focus".
8. `ngbtn-49` **does not submit its form on Enter or Space while pending** (browser)
   pending: the same title.
9. `ngbtn-50` **does not submit its form on Enter in a field while pending** (browser)
   pending: the same title.
10. `ngbtn-51` **ignores clicks on a pending soft-disabled button** (browser)
    pending: "ignores clicks on a pending focusable-when-disabled button".
11. `ngbtn-52` **does not follow the link of a pending anchor** (browser)
    pending: the same title.
12. `ngbtn-53` **cancels a middle click on a pending anchor** (browser)
    pending: the same title.
13. `ngbtn-54` **blocks the host click listener of a component using NgpButton as a host directive** (browser)
    pending: "... using BrnButton as a host directive".
14. `ngbtn-57` **keeps focus-visible while pending** (browser)
    pending: the same title.
15. `ngbtn-58` **can be set through the state** (browser)
    pending: "can be set through the directive" (`setPending`).
16. `ngbtn-59` **announces the button name when pending starts and ends while focused** (browser)
    pending: the same title.
17. `ngbtn-60` **keeps an existing id when announcing** (browser)
    pending: the same title.
18. `ngbtn-61` **does not announce when the button does not have focus** (browser)
    pending: the same title.
19. `ngbtn-62` **does not announce the initial pending state** (browser)
    pending: the same title.
20. `ngbtn-63` **cancels the click before a listener added earlier on the same element** (browser)
    pending: the same title.

### NgpButtonAnnouncer

1. `ngbtn-64` **removes an announcement once it has been read** (browser)
   announcer: the same title.
2. `ngbtn-65` **skips the announcement when the element left the DOM before it was added** (browser)
   announcer: the same title.
3. `ngbtn-66` **keeps announcements in order while a new region is being registered** (browser)
   announcer: the same title.
4. `ngbtn-67` **labels the announcement by what names an element named by aria-labelledby** (browser)
   announcer: the same title.
5. `ngbtn-68` **labels the announcement by the element when its aria-labelledby names nothing in the page** (browser)
   announcer: the same title.
6. `ngbtn-69` **runs its timers outside the Angular zone** (browser)
   announcer: the same title.

# Our own Angular traces

## Anchor

1. `ng-btn-1` **sets tabindex="-1" on a disabled anchor** (browser)
   1.x: "should reflect disabled state: tabindex -1, class added, and prevent click"; "should not allow click when is disabled".
2. `ng-btn-2` **cancels clicks on a disabled anchor** (browser)
   1.x: "should not allow click when is disabled".
3. `ng-btn-3` **leaves an enabled anchor without tabindex and lets clicks through** (browser)
   1.x: "should render and have default tabindex=0 and not have disabled class"; "should allow click when not disabled". hosts: on an `a` with an `href`; the 1.x tests use an `a` without one, now a custom button.
4. `ng-btn-4` **removes tabindex and data-disabled when the anchor is enabled again** (browser)
   1.x: "should toggle disabled dynamically and update attributes/classes accordingly". hosts: on an `a` with an `href`, as `ng-btn-3`.

## Helm

1. `ng-btn-5` **forwards disabled from HlmButton to BrnButton** (browser)
   helm: the same title.
2. `ng-btn-6` **takes the default variant and size from provideBrnButtonConfig** (browser)
   helm: the same title. In 2.x the helm function is `provideHlmButtonConfig` (helm API takes the `Hlm` prefix).
3. `ng-btn-7` **lets the variant and size inputs override the config** (browser)
   helm: the same title.

## Angular

1. `ng-btn-8` **defaults the type of a native button to button and keeps the type of the app** (browser)
   angular: the same title. Base UI's `useButton` writes `type="button"`; 1.x wrote none (`button-1x:type-button`).
2. `ng-btn-9` **keeps the link semantics of an anchor unless nativeButton is false** (browser)
   angular: the same title.
3. `ng-btn-10` **lets Tab leave a focusable-when-disabled button** (browser)
   angular: the same title. e2e: "a button that is focusable when disabled keeps its tab stop and ignores clicks".
4. `ng-btn-11` **leaves pointerdown to the listeners of a blocked button, and only cancels its default** (browser)
   angular: the same title. The recorded difference from Base UI.
5. `ng-btn-12` **takes a tabindex from the template** (browser)
   angular: the same title.
6. `ng-btn-13` **renders the button attributes in the server markup** (server)
   server: the same title.
7. `ng-btn-14` **keeps link semantics while an anchor has an href, and makes it a button without one** (browser)
   hosts: the same title. Base UI's `useButton` reads the `href` the same way.
8. `ng-btn-15` **gives a button a generated id and keeps an id from a binding or an attribute** (browser)
   hosts: the same title.
9. `ng-btn-16` **lets arrow, Home and End navigation pass through a focusable disabled or pending button** (browser)
   hosts: the same title, in a `composite-next` toolbar.

## Not applicable

1. `btn-1` **describeConformance in Button.test.tsx** (react-only: Button.test.tsx, ref type and render prop)
2. `ngbtn-1` **adds data-hover on pointer enter and removes it on pointer leave** (not applicable: button-component.test.ts: `data-hover` comes from the ng-primitives interactions; Base UI's button has no hover attribute and neither has ours. Hover is styled with CSS `:hover`)
3. `ngbtn-2` **adds data-press on pointer down and removes it on pointer up** (not applicable: button-component.test.ts: `data-press` comes from the ng-primitives interactions; Base UI's button has no press attribute and neither has ours. Press is styled with CSS `:active`)
4. `ngbtn-3` **does not add data-hover when disabled** (not applicable: button-component.test.ts: there is no `data-hover`, see `ngbtn-1`)
5. `ngbtn-4` **does not add data-press when disabled** (not applicable: button-component.test.ts: there is no `data-press`, see `ngbtn-2`)
6. `ngbtn-18` **should add the data-hover attribute when hovered** (not applicable: button-primitive.test.ts: there is no `data-hover`, see `ngbtn-1`)
7. `ngbtn-19` **should remove the data-hover attribute when not hovered** (not applicable: button-primitive.test.ts: there is no `data-hover`, see `ngbtn-1`)
8. `ngbtn-22` **should add the data-press attribute when pressed** (not applicable: button-primitive.test.ts: there is no `data-press`, see `ngbtn-2`)
9. `ngbtn-23` **should remove the data-press attribute when not pressed** (not applicable: button-primitive.test.ts: there is no `data-press`, see `ngbtn-2`)
10. `ngbtn-24` **should not add the data-press attribute when disabled** (not applicable: button-primitive.test.ts: there is no `data-press`, see `ngbtn-2`)
11. `ngbtn-26` **should not add the data-hover attribute when disabled** (not applicable: button-primitive.test.ts: there is no `data-hover`, see `ngbtn-1`)
12. `ngbtn-27` **should not add the data-hover attribute when soft disabled** (not applicable: button-primitive.test.ts: there is no `data-hover`, see `ngbtn-1`)
13. `ngbtn-28` **should not add the data-press attribute when soft disabled** (not applicable: button-primitive.test.ts: there is no `data-press`, see `ngbtn-2`)
14. `ngbtn-55` **does not add hover or press states while pending** (not applicable: button-primitive.test.ts: there is no `data-hover` or `data-press`, see `ngbtn-1` and `ngbtn-2`)
15. `ngbtn-56` **adds the hover state back when pending ends under a resting pointer** (not applicable: button-primitive.test.ts: there is no `data-hover`, see `ngbtn-1`)

## 1.x

Every 1.x test of the button, once, under its spec file, with its title word for word. Each is ported to
`brn-button-1x.spec.ts` of the rewrite. `data-disabled` is now empty where 1.x wrote `true`
(`button-1x:data-disabled-empty`); the ported tests read the new value and assert everything else unchanged.
The helm button has no tests.

### libs/brain/button/src/lib/brn-button.spec.ts

1. `old-btn-1` **should render and have default tabindex=0 and not have disabled class** (browser)
2. `old-btn-2` **should reflect disabled state: tabindex -1, class added, and prevent click** (browser)
   The ported test reads `data-disabled=""` (`button-1x:data-disabled-empty`).
3. `old-btn-3` **should allow click when not disabled** (browser)
4. `old-btn-4` **should not allow click when is disabled** (browser)
   The ported test reads `data-disabled=""` (`button-1x:data-disabled-empty`).
5. `old-btn-5` **should toggle disabled dynamically and update attributes/classes accordingly** (browser)
   The ported test reads `data-disabled=""` (`button-1x:data-disabled-empty`).

# Handoff: libraries that use the popover engine (helper35)

Branch `claude/helper35-engine-users`, from main 6d31fa79. Scope: dialog, alert dialog, tooltip, hover
card, and the popover tests that need no engine change. Popover source is off limits here.

## Shas

- Last fully gated sha: `5c5aa7d01` (the recorded `modal` field, pull request 254), without Playwright. The last
  Playwright run was on `efb595a3d`.
- After it: the Tab unit. A Tab moves the focus on when the popover stays open, because the app cancels the close or
  keeps `open` at true. The open state records it in `tabbingOut`, so the app is asked once for each key.
- For helper30, red tests: `helper35-nested-tab-out.spec.ts.txt` (Tab out of a popover in the popup of another goes to
  the first element of the page, and the outer popover is not asked) and `helper35-menu-code-tab.spec.ts.txt` (a menu
  that code opened keeps the focus on Tab when the close is cancelled). Both faults are older than the Tab unit.
- An app that closes later: the popover makes the move of the Tab again only when the focus would be lost. Open and older
  than the unit: Shift+Tab in a controlled menu with a trapped focus loses it at such a close, and a trapped menu whose
  trigger is the last element of the page may choose an item of its own submenu.
- A Tab moves the focus on after the app was asked, also when the app put the focus elsewhere in its handler, for
  example on an invalid field. Base UI does the same for a popover and a root menu: the guard after the popup hands over
  to the one after the trigger (`FloatingFocusManager.tsx:1067-1074`), which asks and then moves in both directions
  (`useTriggerFocusGuards.ts:41-55`). A rule that spares the app's focus was built, reviewed (review 24) and withdrawn.
- New with the unit, no test yet: Tab in a trapped menu whose close is refused may go to a button in a live region (a
  toast), because live regions are not inert. A second long press on a context menu area takes the focus from an open
  submenu to the menu.
- Later: an inline navigation menu refuses every close that is not its owner's, as in Base UI. Step B needs the input
  `outsidePress` on the root of each group in brain and helm, today only the brain popover has it.
- The review texts, unedited: `.agents/handoff/helper35-reviews/`.

## Sort of the open traces (at main f6574b27, 119 open)

| Kind                                      | Alert | Dialog | Tooltip | Hover card | Popover |
| ----------------------------------------- | ----- | ------ | ------- | ---------- | ------- |
| Plain port                                | 0     | 0      | 0       | 3          | 43      |
| Needs an engine change                    | 1     | 6      | 8       | 9          | 22      |
| New difference, owner decides             | 0     | 0      | 0       | 0          | 3       |
| Candidate to leave the total, owner calls | 0     | 4      | 4       | 5          | 11      |

## Outside press and touch

By the lead's change of scope this branch owns `overlay-tree/*`, `model/brn-overlay-press*.ts` and
`model/brn-overlay-touch.ts` in popover-next. helper30 owns every `model/brn-popover-*.ts`, the runner
and the root.

- Done: the policy per pointer type, without a behaviour change. `pressPolicy` is required in a registration.
  The runner names `brnDragPressPolicy` once for every library, which is what they all did before.
- Done: a press on a scrollbar closes nothing (`brn-overlay-scrollbar.ts`). Measured in Chromium with classic
  scrollbars (`ignoreDefaultArgs: ['--hide-scrollbars']`): no click arrives, so no option restores the 1.x
  behaviour. `popover-next.scrollbar.spec.ts` in `apps/ui-e2e` records it. Firefox and WebKit are unverified
  until the work of pull request 148 lands.
- Recorded difference, a decision of the lead: ours counts only the strip that the scrollbar occupies. Base UI
  (`useDismiss.ts:440-474`) also takes these ordinary clicks for a scrollbar press: the border of a scrolling
  element, `html` in a page scrolled on both axes, the first pixel column in RTL, one side of a two-sided
  `scrollbar-gutter` and the resize handle. `brn-overlay-scrollbar.dom.spec.ts` has a test for each.
- A click is judged by where its press began: Chromium sends a click for a press on content that is released over
  a scrollbar. Not covered: a page scrollbar on the left, and a mirrored or rotated scroller in a shadow root.
- A mousedown closes nothing while a finger is down for 1000 ms or longer. After the lift it closes at any
  length, because Base UI clears its touch state on `touchend` (`useDismiss.ts:704-705`).
- Next: the policy of each component below, then gaps 4, 5 and 7, each with a design note to the lead first.

### What Base UI names, and what ours names today

Paths are in `packages/react/src` of Base UI 1.10.0 (37df60d). Every library of ours names "drag" today:
the click closes, and without a backdrop a touch drag of more than 10 px closes too.

| Component            | Mouse                                  | Touch       | Source                                           |
| -------------------- | -------------------------------------- | ----------- | ------------------------------------------------ |
| Popover              | intentional, sloppy under `trap-focus` | sloppy      | `popover/root/PopoverRoot.tsx:194-199`           |
| Dialog, no backdrop  | intentional, sloppy under `trap-focus` | sloppy      | `dialog/root/useDialogRoot.ts:37-40`             |
| Dialog with backdrop | intentional                            | intentional | `dialog/root/useDialogRoot.ts:32-34`             |
| Tooltip              | sloppy                                 | sloppy      | `tooltip/root/TooltipRoot.tsx:226`               |
| Hover card           | sloppy                                 | sloppy      | `preview-card/root/PreviewCardRoot.tsx:52`       |
| Select               | sloppy                                 | sloppy      | `select/root/SelectRoot.tsx:333`                 |
| Menus                | sloppy                                 | sloppy      | `menu/root/MenuRoot.tsx:314`                     |
| Combobox             | sloppy                                 | intentional | `combobox/root/AriaCombobox.tsx:1404-1410`       |
| Navigation menu      | intentional                            | intentional | `navigation-menu/list/NavigationMenuList.tsx:51` |

A component that names nothing gets sloppy for both (`utils/popups/interactions/useDismiss.ts:120`).

### What a touch user will see when each component names its policy

- Popover, tooltip, hover card, select and menus: a tap outside closes on its mousedown instead of its click,
  and a touch that moves more than 5 and at most 10 px closes on the lift. Today such a touch closes nothing.
- The same components with a backdrop: a drag of more than 10 px closes. Today it closes nothing.
- Dialog without a backdrop: as the popover without one. Dialog with a backdrop: no change.
- Combobox and navigation menu: a touch drag outside, a scroll for example, no longer closes. The tap still does.

### Two points that were open, now closed

- A touch drag on the backdrop of a nested overlay no longer reaches the overlay below it (`brnDraggedOutside`).
  Without a policy it closed the lower overlay and now closes nothing; under "sloppy" it closes only the nested one.
- An overlay that reopens during a touch is no longer part of it, whatever its policy is (Base UI:
  `useDismiss.ts:296-304`). This changed four cells of the press table on purpose: `overlay-registered` in the
  `touching` rows of idle, down, released and canceled, from `touch=t(a)` to `touch=t(-)`.

The `outsidePress` setting is read in the runner (`brnRegisteredPressPolicy`): the app first, then the component,
then "drag".

### Next unit, in this order

1. Done: a component that names no policy has the value `'unnamed'`, and `'by-backdrop'` always follows the
   backdrop (`brnRegisteredPressPolicy`). No behaviour change.
2. Step A, done: `behavior.use` requires `outsidePress` and may be called once per overlay, a second call throws.
   `behavior.add` is for directives that only add. The policy gets `{ modal, cover }`: the setting as configured, and whether a backdrop is there now. Every library names
   `brnDragOutsidePress`, as before. `brn-popover-library-policies.server.spec.ts` reads the libraries from disk.
   Blocked, before step B: the open state records `modal` in place of `blocksPage`, so `brnConfiguredModal` goes. Local
   branch `claude/helper35-modal-field`, not tested; helper30 reviews the diff before the gate.
   Two navigation menu tests need a quick browser, on main as well: nav-90 fails when a frame comes 20 ms late, and
   navsrc-6 failed 1 of 6 runs on main.
   Step B, next: one commit per group with the policy from the table above, ported tests and a migration row that
   names `outsidePress: 'intentional'`. Tell the owner of each library first. helper30 asks for three orders: a
   press outside a select and its popover, a press inside the popover but outside the select, and a trigger that
   opens on the press. Step C: "drag", `'unnamed'` and `'by-backdrop'` leave the types.
3. The helm popover forwards `outsidePress`.
4. A Playwright test that presses a real scrollbar beside an overlay under "sloppy".

## Triggers with a `disabled` input

A directive with a `disabled` input takes `[disabled]="x"` away from its element. Where the directive does not
apply it to the element again, a button stays enabled and nothing reports it. Files are in `libs/brain`,
`<name>-next/src/lib`. The helm trigger forwards to the brain one.

| Trigger                             | Applied to the element                               | Source                                    | Hole      |
| ----------------------------------- | ---------------------------------------------------- | ----------------------------------------- | --------- |
| Tooltip                             | no, only `data-trigger-disabled`                     | `brn-tooltip-trigger.ts:59,72`            | yes       |
| Hover card                          | no, only `data-disabled`                             | `brn-hover-card-trigger.ts:37,47`         | yes       |
| Context menu                        | no, only `data-disabled`                             | `brn-context-menu-trigger.ts:73,84`       | yes       |
| Tabs                                | `aria-disabled`, never `disabled`                    | `brn-tabs-trigger.ts:33,54`               | by design |
| Popover                             | `disabled` on a button, `aria-disabled` on every one | `brn-popover-trigger.ts:78-79,93`         | no        |
| Dialog, alert dialog, sheet, drawer | through the popover trigger                          | `brn-dialog.ts:93`                        | no        |
| Menu                                | `disabled` on a button, else `aria-disabled`         | `brn-menu-trigger.ts:58-59,75`            | no        |
| Menubar                             | `disabled` on a button, else `aria-disabled`         | `brn-menubar-trigger.ts:36-37,49`         | no        |
| Navigation menu                     | `disabled` on a button, else `aria-disabled`         | `brn-navigation-menu-trigger.ts:32-33,48` | no        |
| Select                              | `disabled`, buttons only                             | `brn-select-trigger.ts:55,67`             | no        |
| Combobox                            | `disabled`, buttons only                             | `brn-combobox-trigger.ts:41,51`           | no        |
| Autocomplete                        | `disabled`, buttons only                             | `brn-autocomplete-trigger.ts:34,42`       | no        |
| Accordion                           | `disabled`, buttons only                             | `brn-accordion-trigger.ts:33,49`          | no        |
| Collapsible                         | `disabled`, buttons only                             | `brn-collapsible-trigger.ts:14,25`        | no        |

Base UI: the tooltip trigger says that it does not disable the element (`TooltipTrigger.tsx:275-279`). The preview
card trigger has no `disabled` of its own, and the context menu trigger reads only the one of the root
(`ContextMenuTrigger.tsx:44`).

## Engine gaps

The red tests are in `.agents/handoff/helper35-engine-tests/`. Gaps 8 to 12 belong to helper30.

1. Outside-press policy per component, `touchend` and the mouse event after a tap: `tt-229` `tt-231`
   `tt-233` `tt-234`, `pc-161` `pc-163` `pc-165` `pc-166`, `dismiss-conformance-30` `-32` `-33`.
2. Passive `touchend` listener: `dlg-254`, `tt-224`, `pc-156`, `dismiss-conformance-13`.
3. Touch ownership of two instances, the `touchend` half: `pc-160`, `dismiss-conformance-17`.
4. `compositionend` right before the Escape: `dlg-247`, `tt-217`, `pc-149`, `dismiss-conformance-6`,
   `adlg-15`. The other tests of `adlg-15` are ported without its id in
   `brn-alert-dialog-dismiss-conformance.spec.ts`; add the id once `dlg-247` works.
5. An outside click stopped by another capture listener: `dlg-251`, `dismiss-conformance-10`.
6. Closed: scrollbar presses, `tt-222`, `pc-154`, `dismiss-conformance-11`.
7. Elements added while open, for the popover: `dismiss-conformance-15`.
8. Close type of the close part: `dlg-231`, `focus-conformance-23` `-24`.
9. `initialFocus` input on the popover: `focus-conformance-7` to `-11`.
10. Focus: `dlg-213` `dlg-214`, `popup-11`, `popup-13`, `root-99`, `root-109`.
11. Fixed positioner with a transition: `tt-210`, `pc-142`, `viewport-conformance-7`.
12. `root-89`: a click opened the popup, then the pointer enters another trigger. Base UI moves the popup
    at once, ours waits out the second trigger's delay (`enterAnotherTrigger`, pinned case).
13. `title-8` `title-9` `description-5` `description-6`: the last registered label wins, not the lowest.
14. `root-102`: a modal select opened by keyboard or by a click event closes the hover-opened popover
    around it, and itself. `root-102-branch-backdrop.patch.txt` counts a nested backdrop as part of the
    branch, which fixes that but is only half: with the pointer resting on the trigger the popover then
    stays open for good. `BrnHoverGlue.triggerLeft` (`brn-popover-hover.ts`) drops a leave toward a node of
    the branch without an event, and a backdrop has no listeners that take over. It needs a true event
    and table cells for it (helper30's files). The spec beside the patch has both cases.

## Owner decisions of 21 December

- `root-102` `root-103` `root-104`: ours stays open. 103 and 104 are recorded as difference tests; `root-102`
  waits for gap 14.
- `root-109`: follow Base UI. It needs the engine (gap 10, red test in `popover-focus.spec.ts.txt`).
- 25 traces left the total: skipped upstream, React portal bubbling, the `render` prop, React internals,
  and `root-93` (React-only).

## Open bug

Blocks `title-8`, `title-9`, `description-5` and `description-6`. With two titles in one popup, the one registered last labels it. A title in an `@if` registers after a
static one below it, so the upper title wins. Test: `popover-two-titles.spec.ts.txt`.

## Gotchas

- A spec in brain popover-next cannot import menu-next (import cycle): such tests live in helm.
- `root-94`: re-run on engine round 5 (`origin/claude/helper30-engine`).

## Failing mutation of each ported test

Each name is a small change of the source that turned the test red; the source was restored after it.
`title-8` `title-9` `description-5` `description-6` and `root-94` are still open in the inventory.

- `conformance-32`: press-ignored-touch
- `conformance-33`: press-ignored-touch, press-never-closes
- `conformance-35` `conformance-36`: trigger-node
- `detached-conformance-18`: move-focuses-popup
- `dismiss-conformance-34`: touch-inside
- `focus-conformance-12` `focus-conformance-15`: final-ignores-element
- `focus-conformance-13`: close-type-sticky, final-default-ignored, final-late
- `focus-conformance-16`: final-default-ignored, final-ignores-element
- `focus-conformance-18`: final-false-moves
- `focus-conformance-19`: final-ignores-element, final-late
- `focus-conformance-22`: final-mode-default
- `focus-conformance-4`: no-autofocus
- `focus-conformance-6`: tap-focuses-input
- `pc-155`: no-outside-press
- `pc-171`: container-fixed
- `popup-10`: content-id
- `popup-12`: tabs-too-far
- `pc-143` `positioner-conformance-1`: anchor-never-hidden
- `root-100`: escape-to-bottom, no-family-focus
- `root-101` `root-104`: escape-to-bottom
- `root-105`: no-family-focus
- `root-106`: popup-leave-ignored
- `root-107`: never-unregisters
- `root-108`: no-press-no-focus-out
- `root-103` `root-110`: nested-hover-outside
- `root-88`: leave-ignored, uncancelled-hover
- `root-90`: press-does-not-pin
- `root-91`: escape-to-bottom, no-family-focus, tabs-too-far
- `root-92`: stale-press-path
- `root-93`: complete-twice
- `root-94`: complete-twice, unmount-repeats
- `root-95`: unmount-while-open
- `root-96`: focus-out-after-close
- `root-97`: press-seen-always, press-session-reset
- `root-98`: press-session-reset
- `description-2` `title-4`: ids-generated
- `description-1` `title-5`: ids-custom
- `description-5` `title-8`: ids-custom, titles-drop-all, titles-first
- `description-6` `title-9`: ids-custom, titles-first
- Alert dialog tests without an id: escape-no-prevent, escape-always-prevents, escape-wrong-event,
  escape-ignored, ime-ignored (all in `_onKeyDown` of the overlay tree) and outside-always.

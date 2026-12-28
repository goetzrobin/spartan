# Handoff: engine round (helper30)

Continues `.agents/handoff/helper23-engine-round.md`: its decisions, gotchas and queue details still
apply. This file holds what changed since.

## Shas

- Branch `claude/helper30-engine`, started from `origin/claude/helper23-engine-round` (e6d3e8f7).
- Last fully gated sha: d29c6bbfe (engine round 4, PR 166). See "Gate" for the head.
- 8b62c255 merges main 59698a8d.
- 2052062d `fix(popover)`: unit 1, the cancelled focus re-check. The code is in 0ccedbdf (`chore: wip`).
- 40fef654 `feat(popover)`: unit 2, the `suspended` input. 79670d24 adds one assertion to its test.
- a9f24443 `feat(popover)`: unit 3, the event `open-input-initial`.
- 718d4a2a `refactor(drawer)`: unit 5, the unread `pending.at`.
- 54304b38 `fix(popover)`: unit 2 again, after the review: the suspension is sent at once and only its
  report waits for the render.
- f506d8cd `fix(popover)`: unit 3b, close and unmount in one batch.
- 5a6f5cbf merges main 6d31fa79.
- 61e4fc91 and a9ed8f12 `fix(popover)`: unit 2 after the second and third review: the owed-reports model
  (`model/brn-popover-owed-reports.ts`), the answered close, the open refused at creation.
- **a9ed8f12 is the round 5 head.** The lead gets its gate and its four review verdicts.
- Round 6 follows it: 09f25b7d (open again after a suspension when the controlled `open` is still true),
  9c2eec0e (`focusRecovery`), 09bbbeba (`hoverOpenFocus`), 2e6c53e0 (withdraw an owed close report).
- 7e28ded0 `feat(popover)`: the `outsidePress` setting (input, configuration, behaviour member). Nothing
  reads it yet: `brnOutsidePressPolicies` in `model/brn-popover-outside-press.ts` is for the overlay tree,
  which helper35 changes. Do not release it before that change. The helm library does not forward it yet.

## Unit 2: `suspended`

- State kind `suspended` (`lastTrigger`, `kept`, `closes`). `closing` has `end: 'closed' | 'suspended'`.
- Model in `model/brn-popover-suspended.ts`. `BrnPopover` sends the event when it observes the input. The
  close asks nobody; the command `report-after-render` tells the parent (`brn-popover-report.ts`), because
  an output during the parent's render breaks its change detection.
- The event carries the open input: a parent that closed the popover in the same render hears nothing.
- Reason `disabled`, cannot be cancelled, does not wait for a controlled parent, focus returns as for any
  close.
- Leaving opens the popover again only when its controlled `open` is still true, as Base UI's disabled
  tooltip root (09f25b7d, round 6). In round 5 leaving never reopens.
- Autocomplete adopts it with the host directive mapping `suspended: inline`.

## Unit 3: `open-input-initial`

- `BrnPopover.ngOnInit` sends it, deferred, with `open` and `entry: 'still' | 'with-parent'`. The entry is
  the behaviour's `initialEntry()`: a menu created open inside a parent that is entering enters with it.
- menu-458 (4 red cases on `claude/helper15-menu`) needs this commit.

## Unit 3b: close and unmount in one batch (ac-12, cbx-285, sel-179)

- `closeRequested.exit` is a `BrnRequestedExit`: `unmount`, `hold` or `at-once`. `program-unmount` with a
  request pending records `at-once`; the parent's `open=false` then closes and unmounts in one step.
- The next close request drops it. A late hold does not take it back.

## Unit 4: `pointerReversal`

- Behaviour member, `'ignored'` by default. The crossing stores `turnsFrom`, `hover-aim` carries the side; the rule is
  `brnPointerReversed` in core/pure.
- The points are stored only under `'closes'`, so the default does not write the state on every move.

## Focus of a popup, after the round 6 review

- The focus keeper only reports a lost focus. The model answers with `popup-now` and then with
  `next-frame-if-dropped` or `recovered`.
- `hoverFocus: 'none' | 'taken'` on the open state says whether a hover open took the focus (behaviour
  member `hoverOpenFocus: 'initial'`). It is set once, when the popover opens, and `brnHoldsFocus` reads
  it: focus-out closes such a popup, the trigger's guards and Tab work, replaced content gets the focus.
- A popover that the suspension itself closed opens again as an open by its parent
  (`model/brn-popover-resume.ts`): owned by the program, pinned, with the initial focus. A popover that
  its parent had closed (`open` false) keeps the hover that owned it, with or without a suspension in
  between, as before this branch. a8acb8188 had dropped that hover; the ninth review found it. Compared
  with a9ed8f12 over all orders of 28 events up to nine deep, the only difference left is the end of a
  suspension with `open` true, which now opens.

## Open bug

A popover that closes during its parent's render (`open` going false, or a suspension) releases its open
child popovers in the same step, and they emit `openChange` in the middle of that render. Only the
popover's own report waits. Red test, not run in a gate: `helper30-engine-tests/brn-popover-released-child.spec.ts`
(copy it to `libs/brain/popover-next/src/lib/`). Agreed fix: `parent-released` says whether outputs wait
for the render. Its own unit, after round 6.

## Gate

The helm specs need their own config: `vitest run -c libs/helm/vite.config.mts libs/helm/<name>-next`. With
the brain config they are skipped without a word.

## Queue

1. The menu side of unit 4 is helper29's: `behavior.use({ pointerReversal })` from the root trigger's
   `closeOnPointerReversal`, with a test for ngmenu-88. The vocabulary entry for `BrnSide` waits until
   the `BrnPolygonSide` of menu-next is gone from main. resizable-next declares its own `BrnPoint`
   (`model/brn-resizable-hit-regions.ts`), a duplicate the rule cannot see: it checks unions only.
2. From helper29, a design note to the lead first for each:
   a. outside press policy `intentional | sloppy` per overlay (menu-816, 818, 822, 823, 837 to 842);
   b. a required `press` on `item-press` (menu-865, 866; also sel-521, sel-581);
   c. focus recovery to a tabbable element (menu-875, 876; also sel-582, sel-583);
   d. the initial focus of a hover open;
   e. done: the popup's `initialFocus`. helper29 replaces the `null` in `brn-menu-popup.ts` with the
   menu popup's input and drops its `behavior.use` source.
3. The rest of the queue in helper23's file, from its item 4.

4. `overlay-true-events` and the indicator driver (`core/src/time/brn-indicator-presence.ts`). The lead
   approved: one `send(event: BrnIndicatorPresenceEvent)`, no named methods, `markForCheck` inside it, the
   driver sends `destroyed` itself, and the outside contract names `attached`,
   `keep-mounted-input-changed` and `display-changed`. Wait for 19a2fbff on main. The owner decided: the model declares
   which outside events are observed outside the DOM (`BrnXLifecycleEvent = Extract<BrnXOutsideEvent, ...>`),
   the rule skips the listener check for exactly those, and AGENTS.md gets one sentence. filter-next's
   `BrnFilterProgram` has the same gap (named methods only).
5. root-89 (note 12 of helper35): after a press opened the popup, entering another trigger waits out that
   trigger's delay; Base UI moves at once (`enterAnotherTrigger`, the pinned case). The red test is in
   `.agents/handoff/helper35-engine-tests/` on `claude/helper35-engine-users`.
6. Two titles (note 13 of helper35): with a conditional old title above a static new one, the popup is
   labelled by the old one (`brn-popover-registry.ts`). It blocks title-8, title-9, description-5 and
   description-6. The reproduction is in the same folder as the root-89 test. Do it with root-89.
7. The focus keeper's press path (`holding`, `waiting`, the timer) belongs in its memory model.
8. After root-102 (phase `nested`, event `hover-nested`), older gaps its reviews found, one unit:
   - with a close delay, a pointer that crosses a gap and reaches the nested overlay in time is not seen
     (tracking stops when the leave is sent), so the popover closes under it;
   - an overlay that is closing or fading out has left the tree, so a move over it counts as the page;
   - `brnWithinBranch` misses an overlay opened without a trigger in the popover, or whose trigger is gone
     (the registration's `opener()` and `origin()` know it), and everything in an inline navigation menu;
   - a pointer leave also drops a switch that focus asked for (`pendingOpen.via`).
9. 4b, the required `press` on `item-press`: combobox round 5 is on main (99c9b30c), so it can start.
10. Note 15 of helper29: the trigger cell has no event for a cancelled pointer, so a bare `click()` after a
    screen reader press without a click is swallowed. The menu's Enter case is ede05483.
11. nav-128: a pointer that stops on another navigation menu trigger while the list is locked gets no event
    when the lock lifts 40 ms later, so that trigger never opens. Base UI has no code for it either: its
    safe polygon only restores `pointer-events` and starts the close (`hoverIntent.mjs:238-239` of the
    published 1.10.0). Order: check that in a browser, write the one-move case as a red test, propose a true
    event, then ask the lead. The test nav-128 stays as it is and fails about 1 time in 60.
12. Reopening during the exit (`open` false then true, or the end of a suspension), older than this branch:
    with several triggers and no trigger id the popup jumps to the first trigger, and `by: { kind: 'prop',
keeps }` remembers a hovered trigger although the pointer left or the trigger is gone. Round 6 tried
    "stay at the trigger" three times and took it out again (reviews 5 to 10 in `helper30-engine-reviews/`).
    A design must answer these orders first, each with a table row:
    - the trigger is removed or renamed during the exit, or in the same render that opens it again;
    - `ownerRemoved: 'close'` must not close what the parent just opened;
    - one render sets `open` to true and clears the trigger id;
    - the hovered trigger is removed, renamed or disabled, or the parent names another trigger, while the
      popover is suspended or closed: the kept hover wins today. Before round 6 the popover stayed closed
      when `open` had turned true during the suspension; now it opens, at the missing or older trigger;
    - a program owner with a `fallback` or a `removed` trigger;
    - renames are reported only for an open popover (`_reportRenames` in `brn-popover-handle.ts`).
      Browser test, two cases red today: `helper30-engine-tests/brn-popover-reopen-in-place.spec.ts`.
13. sel-374 (sel-372, 373, 375, 568, 569 wait for it): a select's press must open with a pending release,
    so that dragging off the trigger and releasing closes. A press opens with `release: 'consumed'`
    (`model/brn-popover-owner.ts`), so `press-released-outside` does nothing. First a design note for the
    lead (a true event or a setting on the opening press, with table rows), then code. helper32-select has
    six ports ready as red tests.
14. sel-352, sel-353 (same gap as menu-112): `api.close()` on a controlled popover whose parent declined the
    open reports nothing, because `program-close` is dropped while closed (`model/brn-popover-closed.ts`).
    Tell the lead whether the owed close reports of round 6 cover it.
15. For the required `press` on `item-press`: `brn-select-item.ts` has three senders, `onClick`, `onKeyDown`
    and `onMouseUp`.
16. From helper33 (two red tests in its handoff on `claude/helper33-combobox`):
    - `owner-open` carries the trigger that opened (`BrnTriggerId | null`), as `program-open` does. Without
      it a combobox opened with ArrowDown takes the first registered cell. Design note to the lead first:
      table rows, who sends it, Base UI evidence.
    - `_focusBeside` in `brn-popover-focus-mover.ts` treats a missing index (-1) as the start of the page, so
      Tab lands on the first tabbable element. Red test first.
    - Optional: one exported helper for "is the focus on the popup's edge" (`brn-popover-parts.ts`).
17. sel-109, sel-110: `clicked()` in `model/brn-overlay-press.ts` takes every document click for the one that
    ends the press, so the start of the press is lost. A drag release in a select inside an open popover that
    dispatches a click on the item then also closes the parent popover. Tell a dispatched click from the
    click of the press, or keep `released` until `press-end-elapsed`. Design note first, with table rows and
    Base UI evidence. Check whether `claude/helper35-engine-users` already changes this code. Guard spec:
    `brn-select-drag-in-popover.spec.ts` on helper32's branch.
    Agreed with the lead: a click uses up the release only for the overlays it is outside of (Base UI
    `useDismiss.mjs:309-316`), written after helper35's press branch is merged. There `down` and `released`
    carry `on: 'content' | 'scrollbar'`, where the press began: keep it when `released` stays. After a press
    on a scrollbar `clicked()` gets an empty `outside`; decide what `within` does then (row
    `released/on-scrollbar` in `brn-overlay-press-table-scrollbar.test.ts`). There too the `click` event has
    `from: 'pointer' | 'nothing'` (`nothing`: `detail` 0, a click from code or assistive technology).
18. Two triggers in a controlled combobox (input inside the popup, `[open]` bound): opened at the first
    trigger, a press on the second does nothing. The engine asks its parent for `open: true` at the second
    trigger, and the parent already has `open` true. After a click on the first trigger this was always so;
    after ArrowDown it is new since `owner-open` names the trigger (before, that press closed the popup). The
    fix belongs to the engine (`pressWhileOpen` in `model/brn-popover-press.ts`), not to combobox: in Base UI
    1.10.0 a popup whose `open` is controlled and already true moves at once, as its trigger id is not
    controlled (`utils/popups/store.mjs:137-150,235-274`). Same for a hover on another trigger; read, not run.
    A unit after the hover follow-up. Test, not run in a gate:
    `helper30-engine-tests/brn-combobox-two-triggers.spec.ts` (copy it to
    `libs/brain/combobox-next/src/lib/`). It accepts either answer: the popup moves, or it closes.
19. Follow-ups of the last review (`last-fixes-review-3-e22eaafad.txt`), before item 17:
    - `brnTabbableBeside` skips a tabbable element with `display: contents` and a control inside a canvas,
      because `checkVisibility` is false for them. Ask whether it can take the focus instead, before the radio
      of a group is chosen, and count a control in a disabled fieldset as not tabbable;
    - two functions are called `brnRequestReleased` (`brn-popover-release-gesture.ts`,
      `brn-popover-close-answer.ts`): rename the newer one;
    - the transition table needs rows for a held request (closed and closing) whose label shows the release,
      and the explorer needs a held press and the release events;
    - the menu trigger sends no release while its open is only requested (`_active()` in
      `brn-menu-trigger.ts`), so a controlled hover menu keeps the old fault. That is for the menu's helper;
    - a spec in select-next for the `release` it sends (mouse, pen, touch), with the release events of sel-374.
20. brnProgram, branch `claude/helper30-program`. The rule (lead, 2026-12-22): a command that throws stops the
    commands behind it in its own list; the queued events are still stepped, also behind a queued event whose
    `update` throws; `send` throws at the end, one error as it is, several as one `AggregateError`. Lands with
    helper31's form-control `failed` unit, after field-next. The AGENTS.md paragraph goes to the owner through
    the lead, not into a commit. Reviews: `program-review-2-f21abbd8b.txt` (of the first, dropped rule) and
    `program-command-lists-b6ee4bb26.txt` (every command list under three rules). The second names the states
    that hang after a throw, on main too: O1 to O5 and O9 end with an explicit answer to a failed
    `report-change` (helper31). The two drawer keyboard files that review left out are read too (helper30):
    only DOM calls and timers, no case. Open, on main as well, not part of this unit:
    - O6 accordion, a panel whose view throws leaves it and later items hanging
      (`brn-accordion-changes.ts:62-79`, `:173`, `brn-accordion-entries.ts:218-225`);
    - O7 tabs, the change is not announced and slots hang (`brn-tabs-slots.ts:118`, `:153`,
      `brn-tabs-proposals.ts:233`);
    - O8 collapsible (`brn-collapsible-moves.ts:33`, `brn-collapsible-requests.ts:135`, `:144`), radio
      (`brn-radio-step-parts.ts:134`, `brn-radio-steps.ts:32-36`), select indicator
      (`brn-select-indicator-steps.ts:56`);
    - O10 select, a failed Enter swallows the next virtual click (`brn-select-keys.ts:111`);
    - O11 resizable `brn-resizable-moves.ts:143`, `brn-resizable-steps.ts:240`; input-otp
      `brn-input-otp-entry.ts:163`; field `brn-field-steps.ts:264-269`; form-control
      `brn-form-control-popup.ts:20-24`.
      Parked, not on any branch: `run(command, answer)`. The program hands the runner a function that steps the
      command's own result before the events queued meanwhile; once per command, only while it runs, else an
      error; `overlay-true-events` judges it like a send. Written with 9 core tests (never run) and lint tests
      (51 pass); the patch is only in the scratch folder of helper30's session. form-control-next does not
      need it. Take it up again when a second library has to report a result ahead of the queue; the owner
      decides then, because it changes the contract of `brnProgram`.
21. field-next (local branch `helper30-field`): a validator that throws is `validator-failed`, as Base UI.
22. nav-127: state the timing in the test (wait until the list has no `pointer-events: none`, then move one
    pixel). No behaviour change, decided by the owner: "keep as base ui". Check nav-128 and
    `brn-navigation-menu-size-transitions.spec.ts` for the same shape.
23. The command loop of `brn-popover-runner.ts` stops at the first throw too. Design note first: there a later
    command can depend on an earlier one (mount, then focus).
24. helper32 builds the rename of triggers whose root id changed, after this branch is on main. In the same
    unit: two or more renames in one go are taken for a reused list, and an open popover loses its trigger.
    helper33 needs the same and has three red tests: a combobox renames its input and its trigger in one pass
    (`.agents/handoff/helper33-combobox-tests/brn-combobox-changed-id.spec.ts` on `claude/helper33-combobox`).
25. From helper33:
    - an open request that a listener canceled: nothing to build. `popover.send(...)` returns the decision,
      `kind: 'refused'` for a canceled request (`model/brn-popover-decision.ts`). Combobox reads it (cbx-297);
    - open, not urgent: the engine announces no close REQUEST. Base UI clears the combobox input when a close is
      requested and not canceled, also when a controlled parent keeps the popup open (cbx-452,
      `ComboboxRoot.test.tsx`, "unfreezes filtering when a controlled open ignores the close request"). Name
      the owner's decision of 2026-12-20 on declined opens beside it. Design note to the lead first.
26. From the review of the last two pieces of pull request 205 (`pr-205-unreviewed-pieces-8953d4e70.txt`), no
    blocker:
    - 2.1, first: `hover-nested` in `leaving` is ignored for every `returnsTo`. For `following` (opened by
      hover) it should cancel `hover-close` and go to `nested`; for the pinned returns it stays unchanged.
      Order: hover card, focus leaves the trigger, then the pointer reaches an overlay open inside the card;
      the card closes under the pointer. As before root-102, against the owner's rule. Test first;
    - 1.1: a pen whose browser sends mousedown after the lift gets `release: 'pending'`. Take the release from
      the pointer the trigger cell saw, not from the input type;
    - 1.3: no select spec checks `release` (mouse, touch, key, label). Same unit as sel-374, for helper32.
27. From helper35, not urgent: the outside press policy gets `cover: 'backdrop' | 'none'` from a DOM reference
    (`BrnPageBlock.backdrop`). A pure function of the open state could give it (`mode.kind === 'pinned'` and
    `modality.blocksPage`, as `pinCommands` and `unpinCommands` in `brn-popover-steps.ts`). Check first that
    both always agree, also while a pinned popover changes its owner or its modality; if they can differ, the
    element on the page is the truth and it stays.
28. From helper35's review of step A, read, not reproduced: popup content that calls `close()` in its
    `ngOnInit` closes in the middle of the opening commands (`mount-view`, brn-popover-portal.ts:239).
    `leave-tree` then runs before `enter-tree`, and the rest of the opening (tree, backdrop, scroll lock,
    inert) is applied to a closed popover: it gets Escape first and may block the page. `BrnPopover.send` has
    no queue for events sent while commands run; `brnProgram` has one. One design note with item 23, the
    failing test first (helper35 writes it).
29. helper35 writes `modal` (the value at open) into `BrnPopoverModality` in place of `blocksPage`; I review it.
    It comes before its step B of the press policy.
30. From helper32: the note of popover trace ngp-24 gives a wrong reason. An output can still emit from
    `ngOnDestroy` (ng-primitives does), so staying silent there is our choice, not NG0953. Check it with a
    small test, then correct the note.
31. The hover card's follow-up of root-102, a unit of its own on top of pull request 205. Every leave by the
    POINTER of a hover-opened popover waits for the pointer on a nested overlay until the close delay ends
    (`leaving` with `returnsTo: 'nested'`, commands `track-nested-return` and `stop-nested-return`, derived in
    `brnReturnSettled`). Focus, a release by the parent and an abandoned trigger do not wait. Three reviews:
    `hover-nested-review-1..3`. The first two versions (5a0a7a8e2, 732e4bc9d) were wrong or too narrow.
    Merged as pull request 224. Gated at 6d8070363, report in `helper30-engine-reviews/hover-nested-report-6d8070363.md`.
    Left open, all older than the unit:
    - Done since: a gap with no close delay, a longer inner delay, the pin made by code, and the inline navigation
      menu (F6). See "The outer close starts only when the nested overlay has closed".
    - A controlled popover asked to move while it leaves keeps its close timer (F7, suspected).
    - The return in menu and navigation menu has no component test; those libraries are not ours to edit.

32. From the lead, once pull request 213 is on main: replace `BrnPopoverViewportPoint`
    (`model/brn-popover-viewport.ts`) with `BrnPxPoint` of `core/pure`, a small commit of a later unit, unless
    the two mean different coordinate spaces; then say so.

33. Command lists in which a throwing command skips something needed (rule of `brnProgram`). Read, not
    reproduced; all older than the rule and the same on main. From `joint-program-failed-review-1d18d8978.txt`
    (O1 to O10). The lead hands each to its library's helper, red test first, toast first. Nothing is fixed in
    the joint pull request.

| Library                | Where (`libs/brain`)                                                                                                                      | What is lost when what throws                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| toast                  | `toast-next/src/lib/model/brn-toast-list.ts:155-180`                                                                                      | `onClose` throws: `await-exit` and the focus, so the toast stays in its ending phase                           |
| toast                  | `toast-next/src/lib/model/brn-toast-steps.ts:84-90`                                                                                       | `onRemove` throws while paused timers resume: `start-timer` of the other toasts                                |
| questionnaire          | `questionnaire-next/src/lib/model/brn-questionnaire-draft.ts:89-111`, `-item-steps.ts:30,42`, `-settle.ts:54-61`, `-navigation.ts:35,135` | an item's form throws: `emit-status`, `report-item`, `submit-form`, and on reset the values of the later items |
| form control           | `form-control-next/src/lib/model/brn-form-control-popup.ts:16-26`                                                                         | a validator throws with `updateOn: 'blur'`: the `touched` output and the field's blur                          |
| form control           | `form-control-next/src/lib/model/brn-form-control-settlement.ts`, `brn-form-control-steps.ts` (`destroyed`)                               | a `settle` throws: the later refusals (note)                                                                   |
| calendar               | `calendar-next/src/lib/model/brn-calendar-day-steps.ts` (`day-pressed`)                                                                   | the form throws on a day of the next month: the focus, `focusedDateChange`, `monthChange`                      |
| combobox, autocomplete | `brn-combobox-selection.ts`, `brn-combobox-removal.ts`, `brn-autocomplete-steps.ts:144-152`                                               | the form throws on clear or on removing a chip: `focus-input`                                                  |
| resizable              | `resizable-next/src/lib/model/brn-resizable-moves.ts:142-143`, `-steps.ts:240`                                                            | `localStorage` is blocked or full: every `panel-resized` report of the step                                    |
| dialog                 | `dialog-next/src/lib/model/brn-dialog-stack-model.ts`, `brn-dialog.service.ts:222-227`                                                    | the last dialog's content throws in `ngOnDestroy`: `afterAllClosed`, `element.remove()` (note)                 |
| collapsible, accordion | `collapsible-next/src/lib/model/brn-collapsible-moves.ts:25-35`                                                                           | lazy content throws in its constructor: `openChange`, the measuring (note)                                     |
| command with filter    | `[propose-value, release-item, report-highlight]`                                                                                         | the form throws: the report of the highlight (note)                                                            |

    The field validator that throws and lets the browser submit the page (O4) is fixed in pull request 209.

## The outer close starts only when the nested overlay has closed (built)

The rule of Base UI 1.10.0 (`utils/popups/interactions/useHoverPopupInteraction.mjs:53-80`, `safePolygon.mjs`):

- The pointer leaves the outer popup while a nested one is open: no close starts, whatever the close delay.
- The nested one closes because the pointer left it: the outer one closes right after it, one 0 ms timer later,
  also when its own close delay is longer.
- The nested one closes for another reason, Escape for example: the outer one stays until the pointer moves on
  the page.

In the model: phase `away`. Its `until` says what ends it:

- `nested-closed` with the ids of the inner overlays that were open, and held by hover, when the pointer left. No
  timer runs, and the page is watched for the return of the pointer. The overlay tree sends the event
  `nested-closed` with the id of the overlay and `by: 'pointer' | 'other'` only to a popup that names this id.
- `pointer-moved`: the last one has closed for another reason than the pointer. The next move on the page counts as
  the leave and starts the close delay.

A popup opened by code goes through the same phase. It is pinned again, and locks the page again if it is modal, only
when the pointer has come back. `brnOuterWaits` in `model/brn-popover-away.ts` decides who is waited for:

- Only an overlay that hover opened, from a trigger inside the outer popup, and that the pointer has left: phase
  `crossing`, `nested`, `leaving` or `away`. Those close by themselves. One that is open without the pointer (the app
  opened it again with `[open]`, or the open delay ran out after the pointer had gone) gets no leave, so nobody
  waits for it. A select, or a popover opened by a press,
  a key, focus or code, is not (root-102, the owner's decision). One that has a trigger inside but was opened from
  another place on the page is not either.
- A submenu is not waited for (`child`: it has a parent popover, and so has every popover of an app that uses
  `provideBrnPopoverParent()`), so a hover menu closes as on main while its submenu is open. The owner has
  the question whether it should stay open as in Base UI. A hover menu does wait for a hover card or a popover that
  hover opened inside it, which is new, and Base UI's behaviour (`MenuRoot.mjs:158-163` registers a node).
  Both sides of this border are pinned in `brn-menu-nested-overlay.spec.ts`.
- A tooltip is not waited for (`nestedHover: 'not-waited-for'`), as in Base UI, where it registers no node of its own.
  So a card with a tooltip inside keeps its own close delay. A tooltip does wait for a popover inside its popup. Base
  UI goes further: a tooltip popup uses the node it is nested in (`useHoverPopupInteraction.mjs:28-31`), so it also
  stays while another popover of the same card is open. Ours does not.
- An inline navigation menu is not waited for: it has no popup of its own, and Base UI finds an open node only through
  a positioner (`useFloating.mjs:63-69`). An overlay opened inside it counts, for it and for the ones around it.

Still different from Base UI, and the same as on main: the pointer leaves the inner overlay without a move on the
document (straight into an iframe, or the popup scrolls away under a resting pointer). The outer popup is still in the
phase `nested` then, hears nothing of the close, and starts its own delay with the next move. Base UI closes it with
the inner one (`useHoverPopupInteraction.mjs:53-80`). Found by a simulation in review 7.

A popup hears the close one microtask later, so an app that closes the inner overlay from the `openChangeDetails`
handler of the outer one does not lose it: `send` stores its own step after that handler and would overwrite an event
that comes in between. Every other event sent from such a handler is still lost that way, on main too. A queue in
`BrnPopover.send`, like the one of `brnProgram`, is the general answer (item 37, open).

Different from main, each with Base UI's behaviour:

- The outer popup closes with the inner one also when its own close delay is longer: with 300 ms outside and 0 inside
  it is gone at once, where main kept it for 300 ms. This is the change users notice most.
- The app refuses to close the inner one: the outer one stays with it, also on every later leave.
- A press, a key, focus on another trigger or code takes the inner one over after the pointer has left both: the
  outer one stays until that one has closed. Pinned before the pointer leaves, it is not waited for (root-102).
- The inner one closes for another reason than the pointer (Escape, removed, suspended, focus left): the outer one
  has no timer. With a pointer that rests or is over an iframe it stays open.

A popup that code opened from a trigger stays pinned once the pointer has come back to the inner overlay. That is the
rule main has for a pointer that comes back to the popup itself (`owner-leave`). A tooltip opened by code still
closes when the pointer slips from an inner tooltip to the page and comes back in time, as on main.

The branch lookup now finds an inline navigation menu by its hover area (F6).

Type changes that can stop an app from compiling: `BrnPopoverBehavior` has the new member `nestedHover()` (only a
class that implements the whole interface breaks), the hover phase `away` in `BrnPopoverState`, and the event
`nested-closed` that a transition observer sees.

## Item 36: a tooltip or hover card opened by code moves the focus into its popup

`brnTooltipPopup` and `brnHoverCardPopup` register `initialFocus: null`, and `brn-popover-behavior.ts:165` turns a
missing value into `true`. A tooltip opened with `[(open)]` that holds a button focuses that button, on main too.
Base UI has no focus manager in the tooltip and the preview card (`tooltip/popup/TooltipPopup.mjs`), so nothing
moves. Seen in a browser for the tooltip (the inner trigger was `document.activeElement`), by reading for the card.

## Item 35: renames that nobody reports

`_active` of `brn-popover-handle.ts` is null unless the popover is open, so a trigger renamed while the popover
is closing, closed or suspended sends no `trigger-renamed`, although the model has cells for it
(`model/brn-popover-rename.ts`). By reading, not run: opened by a trigger, closed, the id changes, opened again by
the api: the owner falls back to the old id, and the focus return (`model/brn-popover-close-focus.ts:43`) looks
for that. Also `switchedFrom` and a pending hover of a trigger that is not the active one. Several renames sent
one by one are not safe (`a` to `b` with `b` to `a`), so it needs one event with all pairs. A unit of its own,
after helper32's rename unit (`claude/helper32-select`, d1124349, e396a73d), which I reviewed.

## Item 34: open bugs of an inline navigation menu

An inline menu shows its content in `brn-navigation-menu-viewport` without a popup. Both bugs are confirmed on
main e94356ac9. The second one is fixed now.

Red test: `.agents/handoff/helper30-inline-navigation-menu.spec.txt`. Copy it to
`libs/brain/navigation-menu-next/src/lib/<name>.spec.ts`. Its three inline cases fail, the same three in a menu
with a popup pass.

- **A click on anything inside the open content closes the menu**, a plain button too, with `outside-press`.
  Base UI 1.10.0 does not dismiss an open inline menu on a press: `useDismiss` is enabled only with a positioner
  or while closed (`navigation-menu/list/NavigationMenuList.mjs:41,47-48`). helper35 fixes it after its current
  gate.
- **The pointer on a popover opened inside the content closes both**, with `trigger-hover`. Reading:
  `brnWithinBranch` looks for an overlay whose popup is the hover area, and an inline menu registers only the
  hover area (`brn-navigation-menu-popup.ts:120`). Fixed with the nested wait: `areaOf` in
  `overlay-tree/brn-overlay-branch.ts` takes the hover area too.

## Gotchas

- The repository's Playwright wants a newer Chromium than some containers have. Point
  `PLAYWRIGHT_BROWSERS_PATH` at a folder outside the repository that links the expected build name to the
  installed one. CI is the proof for the pinned version.
- The transition table spec takes six minutes in vitest. Its assertions are pure: bundle it with esbuild
  (alias `@spartan-ng/brain/core` to `core/pure`), define `describe`, `it` and `expect` as globals, and it
  runs in under a second. Use that to iterate and the real run to gate.
- A merge commit made by `git merge` stops at the commit-message hook. Finish it with
  `git commit --no-edit`.
- "Browser connection was closed while running tests" late in a big local group (select, combobox): the page
  process runs out of open files. Each test file adds about 430 (deleted shared memory), and only a garbage
  collection frees them. Select group, same tree: limit 20,000, 100 files pass with a peak of 11,964; limit
  6,000, the page is lost at file 86, last sample 5,592 two seconds before. The refused open itself was not
  captured. Not seen in CI. Do not call such a run passed: run the group again in parts
  (`--shard=1/2`, then `--shard=2/2`), which starts a new browser for each part.

## Item 38: a hover open that nobody holds

By reading and in a simulation, on main too: Escape closes an overlay with an exit animation, the pointer crosses its
trigger during the animation and goes on, and the open delay still runs out. `brn-popover-hover.ts:41` sends
`hover-cross` because the closing popup still has a box, and `model/brn-popover-closing.ts:191` ignores it, so the
waiting open is not dropped. Base UI clears the open timer when the pointer leaves the trigger of a closed popup.

## Item 39: a submenu can be one frame behind its trigger while the menu around it still opens

`apps/ui-e2e/src/dropdown-menu-next/dropdown-menu-next.spec.ts:208` ("a submenu is beside its trigger on the right from
the first frame it shows") fails now and then by one pixel. Measured on 22 Dec with 20 runs each: main 987b72e4d
2 of 20, the `away` unit f36d1a267 1 of 20. A probe that logs the exact edges caught it once on main: 33 ms after the
key the submenu stood at 691 and the right edge of its trigger at 690.819, while the opening animation of the menu
still ran. In every other frame of 40 runs both edges were equal. The test waits until `data-starting-style` is gone,
which is the start of that animation and not its end, and it rounds both edges, so a fraction can read as one pixel.
Measured again on 23 Dec with two workers, only this test, 80 runs each, in turns: main 987b72e4d 49 failed, main
5b9714a07 52 failed; so main did not get worse, and the 2 of 20 above is no base to compare with. Always the frames
after ArrowRight, the submenu 1 to 3 pixels left of the right edge of its trigger, nearly always 1. This container has
Chrome 158.0.8127.88. CI installs 159.0.8154.6 and passes. Whether the browser or the machine decides is not known.
Two answers, not decided: the test waits for the animations of the menu, or the submenu follows a trigger that moves in
the same frame.

## Queue of design work, 22 December

1. A queue in `BrnPopover.send` (item 37). An event sent from an `openChangeDetails` handler is lost, and a popover
   that its own content closes in ngOnInit stays covered: backdrop, scroll lock and its place in the overlay tree
   remain (red tests of helper35: `claude/helper35-engine-users`, b2f9e1d1e,
   `.agents/handoff/helper35-close-on-init.spec.ts.txt`). Base UI has the tests: `menu-699`, `sel-169`, `sel-170`,
   `cbx-272`, `cbx-273` ("closes it on mount"). Readers of the result of `send`: the menu, submenu, menubar and
   context menu triggers, five places of the combobox, the drawer swipe, Escape and the close watcher. To measure
   first: which events arrive today while a command runs or an answer is awaited.
2. Two triggers on one element, each with its own generated `[id]`. Red test:
   `claude/helper29-trigger-id-red-test`, `.agents/handoff/helper29-trigger-id.spec.ts.txt`.
3. Round limit in `brnProgram` (the owner decides). Read on main: three runners send an event after an app callback
   throws, `brn-form-control-runner.ts:55`, `brn-slider-runner.ts:75` and `brn-field-control.ts:227`. Each answers one
   numbered change and cannot start it again. helper31 found no retry on `failed` on its branch. To do: measure how
   many rounds normal use needs, propose the number and the error text.
4. Renames, on top of `ownerRenamed(newId)` of helper32. Every known limit is a test there, in
   `brn-popover-owner-rename-limits.spec.ts` and `brn-popover-rename.spec.ts`.

## Design: the order of commands in `BrnPopover.send` (item 37, no code yet)

### What is wrong

`send` stores the new state, then runs the commands of the step. A command can send again: `mount-view` renders the
content, and the content may close its popover in ngOnInit. The inner `send` runs its commands in the middle of the
outer list. `leave-tree`, `unlock-scroll` and `hide-backdrop` run first, then the outer list goes on with `enter-tree`,
`lock-scroll` and `show-backdrop`. The popover is closed, but its backdrop, scroll lock and place in the tree remain.

### What Base UI does (v1.10.0, packages/react/src)

- The request is decided and stored at once: `utils/popups/store.ts:443-513`. `onOpenChange` is asked at 482, the new
  state is stored at 499. The effects of a state (scroll lock, inert, focus, listeners) run after React has rendered it.
- The opening focus is dropped if the popup has closed: `utils/popups/focus/FloatingFocusManager.tsx:754-758`.
- Tests: `popover/root/PopoverRoot.test.tsx:48,94,126`, `menu/root/MenuRoot.test.tsx:52,82`,
  `select/root/SelectRoot.test.tsx:43,80`, `combobox/root/ComboboxRoot.test.tsx:165,202` and
  `dialog/root/DialogRoot.detached-triggers.test.tsx:455` (closed by a child, the closest one).
- No upstream test changes the popup from inside `onOpenChange`.

### Proposal

1. `send` decides and stores at once and returns the same answer as today. Only the work waits: the commands,
   `openChange`, the animation watch and the bubbles of one `send` are one list. A list that arrives while another one of
   the same popover runs waits for the end of that one.
2. The queue is `brnProgram`: an event is a list of work, a command is one piece of it. So a throw follows the rule of
   `brnProgram`. The popover itself cannot be a `brnProgram`: it asks the app between the step and the new state, and its
   callers need the answer at once, where `brnProgram` says `queued`.
3. One queue per popover, not one for the page. Tried for the page: a menu that closes tells the outer level first,
   the menubar reports the next menu before the old one closed, and four tests of nested navigation menus fail.
4. `ngOnDestroy` puts its clean-up in the same queue, so that nothing runs after it.
5. `cancel-focus-frame` also stops a focus that waits for a render. Own commit: the fault is there without the queue. Red
   test: `.agents/handoff/helper30-open-close-focus.spec.ts.txt`.

### Callers that read the answer

Menu, submenu, menubar and context menu triggers, five places of the combobox, the drawer swipe, Escape and the close
watcher. No answer changes, because the decision does not wait. No state, no event, no table cell is added.

### Measured, on f270a9a54

- Events that reach a popover while it runs its own commands, in the suites of all engine users: `hover-leave` and
  `hover-aim` during `track-hover-exit`, `hover-leave` during `unmount-view`, `behavior-placement-changed` during
  `announce-positioned`, and `program-close` during `mount-view`. Only the last one changes the kind of the state.
- Prototype, one queue per popover: popover, tooltip, hover card, dialogs, menus, menubar and navigation menu pass, and 8
  of the 10 tests of helper35. The model specs were not run, the model is untouched. Select, combobox, autocomplete and
  date picker were not run.

### Left open by it

- The other 2 of the 10: the content of one popover opens a second, unrelated one in ngOnInit. Escape closes the first one
  first. As on main. Base UI has no test for it.
- An event sent from an `openChangeDetails` handler is still decided on the state before the request. Base UI does the
  same (`store.ts:482-503`); there the change that asked is stored last.
- An app that opens in `openChange(false)` and closes in `openChange(true)` ends in a stack overflow today. With the queue
  it would run for ever and hang the page. So the round limit of `brnProgram` has to come first, or with it.

## The final focus after a close on the press (built)

Tests: `brn-popover-press-focus.spec.ts` (real mouse and touch), `model/brn-popover-final-focus.spec.ts`,
`overlay-tree/brn-overlay-press-policy.dom.spec.ts`.

Cause, measured on main 23c26bca3 with zone.js: `pointerdown`, focus on the trigger, `mousedown`, focus on the body.

- `outside-press` has `moment: 'focus-to-come' | 'focus-settled'`: whether the browser's own focus move of this press is
  still to come. The tree says at which moment an overlay closes, `brnOutsidePressMoment` maps it. After `lift`
  (touchend) the browser still sends a mousedown; after a `drag` none comes.
- `focus-to-come` with the default focus: `when: 'next-frame-if-lost'`, also where the component's rule is `always`.
  With a custom `finalFocus`: `focus-final-after-press`, which always moves the focus. Both as in Base UI:
  `FloatingFocusManager.tsx:930-948`, whose cleanup runs at the unmount (`disabled={!mounted}`), at least one frame after
  the close (`internals/useAnimationsFinished.ts:173,194`).
- `BrnPopoverOwedFocus` holds the waiting returns of the page (model `brn-popover-owed-focus.ts`). So a popover that its
  owner removes at `openChangeComplete(false)`, as `BrnDialogService` does, still returns the focus.
- A newer focus command and a close of the same popover withdraw its waiting return. An opening does it with a command
  of its own, `withdraw-owed-focus`, directly before `enter-tree` (the lead's decision, 23 Dec). 61 table cells gained it:
  `helper30-withdraw-owed-focus-cells.md`. The explorer spec reports an opening that still owes a focus.
- Refuted: to focus on the observed `mousedown`. Its listeners run before the browser moves the focus.
- Changed against main without zone.js: a short click on a label leaves the focus on the field, and a press on text in a
  container with `tabindex="-1"` leaves it on the container. On main the trigger takes it.
- Not checked: iOS, Android, Safari, Firefox. After a touchend a browser may send mousedown later than one frame.

- Where the focus returns is looked up at the frame, also the trigger of the popover around it, so an opener that the
  close removes is no dead end (review 3, finding 2). A press inside the outer popup focuses that popup, as Base UI.
- A browser that refuses the frame is its own event, `frame-refused`; the focus then moves at once.

Review 4 (`press-focus-review-4-efab92dd1.md`) passes 7b16f975f and efab92dd1. Its notes are open, for the next unit
that touches the mover: every `focus` command still withdraws the waiting return, which is now redundant; the captured
`before` in `_owe` looks unused; a return to a removed trigger can end on the body when the popover opened from there.

Known limits, from the reviews in `helper30-engine-reviews/press-focus-review-*`:

- A pen that the browser treats like a finger, and a `touchend` whose mousedown comes later than one frame: the focus is
  lost, as on main with zone.js.
- A service dialog without its own `finalFocus` counts as one with a custom target, because the service passes a function.
  So a tap on a label that closes it gives the focus to the opener, not to the field.
- A popover closes on the press, the focus is in a popover inside it, and the page prevents the mousedown: the focus is
  not returned.
- An overlay that the app opens between the press and the frame remembers the body, so it has nothing of its own to return
  to when it closes.

## Item 40: a popup that the app opens on `mousedown` loses its first focus with zone.js

On main too (tested on c704980e6). The initial focus runs between the listeners of `mousedown` and the browser's own
move of the focus. Base UI waits a frame for the first focus. The owner decided that the first focus is immediate, so
this is a question for him, not a change to make.

## Item 41: Tab out of a popup inside another popup

Reported by helper35, taken by me. The focus goes to the first element of the page, and the outer popover is not asked.

## Round limit: what the loop does (measured)

`openChange(true)` closes and `openChange(false)` opens. On main 8c235d8fd: `RangeError: Maximum call stack size exceeded`
after 748 calls (zone.js) and 1,266 (zoneless), reported to Angular's error handler, and the page goes on. With the queue
prototype it runs until the test stops it at 20,000 calls. Test: `.agents/handoff/helper30-open-close-loop.spec.ts.txt`.

## An element that is inside for the outside press only (built)

`parts.registerInside(element, during)` with `during: 'press' | 'press-and-focus'`, required. Model
`model/brn-popover-insides.ts` on top of the shared registrations of `core/pure`. The overlay registration has
`pressOnly`; only the outside press reads it, the focus and the branch of nested overlays do not.

- Base UI gives `useDismiss` a callback `outsidePress(event)` (`AriaCombobox.tsx:1412-1421`). Ours is a list: a difference
  of form, not of behaviour.
- A real press on something focusable in a `press` element still closes the popup, by the focus that moves there. A
  button that prevents the mousedown, as the chip remove does, keeps it open.
- An element inside two registered ones: the wider one wins.
- Nested: a press on a chip of an inner popover keeps the outer one open too, as for every inside element. By reading,
  Base UI closes the outer one when the chips are neither in its popup nor rendered from within it (`useDismiss.ts`,
  `isEventWithinFloatingTree` looks at the floating elements only, and `outsidePressBubbles` is on by default). Not run
  there.
- For helper33: register the chips container and the clear button with `press`. `BrnComboboxClear` is a trigger cell with
  `press: 'ignored'` today, which also makes it inside for the focus; Base UI has it for the press only. The five rows of
  `libs/brain/combobox/parity/combobox-traces.md` that wait for this registration name it as the reason.
- For helper33 to measure in Base UI before anyone changes it: the input group is inside for the press only there
  (`AriaCombobox.tsx:1419`), and for press and focus here.

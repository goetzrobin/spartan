# Handoff: engine round (helper23)

## Scope

- Branch: `claude/helper23-engine-round`. Work happens here and reaches `main` through round PRs that the
  lead opens from a sha named as gated.
- Libraries this work touches: `libs/brain/popover-next` (the overlay engine: model, runner, overlay tree,
  portal), `libs/brain/core` (pure helpers, time executor), and `libs/brain/form-control-next`. It also
  touches specs and parity inventories of the engine's consumers (dialog-next, tooltip-next, drawer-next,
  menu-next, select-next, combobox-next, toast-next) when an engine change moves their tests.
- Spec: Base UI v1.10.0 (commit 37df60d) first, then ng-primitives (pin 9c4c57d), then 1.x. AGENTS.md
  holds the explicit-state rules; `.agents/skills/explicit-state-review/SKILL.md` holds the review.

## Shas

- Merged on main: engine round 1 (PR 150) and engine round 2 (PR 159, head 40b9a16b2).
- PR 161 holds 2a58ec56d: the animations-spec fix (`test(popover): end the animation spec's transitions
explicitly…`) and the owner-decision parity notes (`docs: record the owner's decisions…`).
- Last fully gated sha: **40b9a16b2**. Gate on that sha:
  - vitest of every `-next` lib plus core: 1139/1139 files, 0 failed, 0 unhandled errors.
  - lint (`nx run-many -t lint --parallel=1`); tsc lib and spec; `nx format:check --base=origin/main`;
    commitlint.
  - fence tests 538/0; ratchet tests 86/0; eslint-rules vitest 384/384; `nx test tools`; ratchet;
    parity `--all --check` and `--map --check`; `nx build brain`.
  - e2e, affected vs the base: 644 passed, both zone and zoneless.
- 2a58ec56d had targeted checks only: the 3 touched specs 44/44, commitlint, format, tsc, lint on the
  changed files, parity, fence, ratchet.
- **76506eb61** (B3 + the proposal 14 B rework, merged with main f7bdabbf), gated except e2e:
  - vitest of every `-next` lib plus core in groups of 150 spec files: 1190 files, 62,787 tests. One red:
    drw-247 (below). No unhandled errors except the browser's "ResizeObserver loop completed with
    undelivered notifications" console warning in navigation-menu-next's pointer-lock spec, which
    vitest does not count.
  - lint (`nx run-many -t lint --parallel=1`); tsc lib and spec; format:check; commitlint.
  - fence 538/0; ratchet tests 86/0; eslint-rules vitest 384/384; `nx test tools` 50 passed;
    ratchet ok; parity `--all` and `--map` 0; `nx build brain` 0.
  - e2e: not run on this sha.
- **d29c6bbfe** (engine round 4 candidate: 76506eb61 + main fb17c1b1 + the drw-247 fix), gated:
  drawer-next 61 files / 1329 tests and popover-next 131 files / 24,471 tests, all green, no errors;
  lint, tsc, format:check, commitlint, fence 538/0, ratchet tests 86/0, eslint-rules 384/384, `nx test
tools` 50 passed, ratchet ok, parity 0, `nx build brain` 0. Fresh explicit-state review: approve,
  notes only (below).
- d29c6bbfe plus main 263b506c is engine round 4, PR 166. The lead gated it: popover 24,471,
  drawer/dialog/alert-dialog/sheet 1,938, tooltip/hover-card/toast 3,213, menus 2,643, all passed;
  the lead was re-running the last group in smaller runs. **Last fully gated sha: d29c6bbfe.**
- Commits after d29c6bbfe on this branch:
  - 04f2d5918 `docs:` updates this file for the drw-247 fix.
  - 0ccedbdfd `chore: wip` cancel-focus-frame. The work is done but not fully gated; see the queue.
  - The commit after it updates this file for the handoff to a new helper.
- Not merged into this branch yet: main 182fc11c (PR 164) and 263b506c (PR 165). Merge main first.

## Done since round 2 (on the head, not merged)

- `test(popover)` animations spec without real-time waits (also in PR 161).
- `docs:` parity notes for the owner's decisions (also in PR 161):
  - dlg-282 and tt-246 covered, with the null container half recorded as a difference;
  - dlg-288, dlg-289, tt-252 and tt-253 react-only.
- B3 (dialog focus traces dlg-222/226/229/230/240 and popover focus-conformance-5/17/20/21/33/34):
  - 846963158 `feat(popover)`:
    - return focus uses `preventScroll`, and `focusVisible` after a keyboard close (the `ring` field);
    - a non-tabbable `finalFocus` target falls back to its first tabbable element, never descending
      from `document.body`;
    - initial focus moved one frame late (reverted in 8ea46857e, owner decision);
    - the keeper re-checks focus one frame later.
  - 3fa613852: the model decides frame timing (`BrnFocusWhen` gains `'next-frame'` and
    `'next-frame-if-dropped'`). The keeper sends a true `popup-focus-lost` event, which adds a table
    column for every row. `focus-final` carries `ring`. The portal predicates `brnPortalMountStarts`
    and `brnPortalMountMoves` are used by both the reducer and the directive.
  - fa7cac289: one focus-state definition (`brn-popover-active-focus.ts`); `ring` only on return
    targets (`BrnTargetFocus` is a union, built with `brnTargetFocus`).
  - 98ccc4251: Tab from the trigger targets `popup-first`, so `initialFocus: false` no longer leaves
    focus nowhere. This was a bug on main too. Two assertions changed; the commit body lists them.
  - cf21ee642: waits only where upstream waits (drw-65, ngtoast-40). It reverts the waits of
    eeaa24f11.
  - a6cd5091f: test that a focus moved inside the popup before the frame stays.
  - 1166909ce: one popup-focus type; one "inside" check. `brnActiveFocus` decides containment with
    the top-level `activeElement`, so focus in a shadow root inside the popup counts as inside.
  - e3935849b: drw-247 opened the way Base UI does (`initialFocus` false plus an input focused on
    init).
- 229440a4f / b96bc8d75 `fix(popover)`: no portal request on the server. The `getRootNode` regression
  showed only as unhandled errors in the server specs.

## Proposal 14 ("b"): done in 8ea46857e

Owner, word for word: "i think b. this is not visual to a human eye, right?". The initial focus on open
is immediate again (a recorded difference from Base UI). `BrnFocusWhen` keeps
`'next-frame-if-dropped'` only, for the keeper's re-check (dlg-240 / focus-conformance-33), which Base
UI also runs a frame later (`FloatingFocusManager.tsx:527-536`). dlg-222 and popover
focus-conformance-5 are recorded-difference tests: upstream title and scenario (frames held), asserting
focus is already inside before any frame runs, with `popupFocusConformanceTests.tsx:181-193` in the
note. This turned select ×3, ngdlg-4, dlg-174, ngmenu-233, ngtoast-40, drw-65, dlg-237 and drw-289
green without further port changes.

cancel-focus-frame is in 0ccedbdfd (`chore: wip`). The commit body lists what it does, every
changed assertion, and the checks it passed and missed.

## Red tests on the head

No known failing test. 0ccedbdfd is not fully gated: the combobox-next, autocomplete-next,
form-control-next and sheet-next group stopped after 74 of 123 files when the test browser closed (no
test failed). eslint-rules vitest, `nx test tools`, the full lint and `nx build brain` have not run on
it.

The earlier red test, drw-247: drw-247 is fixed in d29c6bbfe `fix(drawer): settle the keyboard provider's base scroll after the
content renders`: the drawer keyboard session's base is `pending` until an `afterNextRender` read sends
`base-settled`; no `scroll-window` while pending (Base UI `DrawerVirtualKeyboardProvider.tsx:255-276`).

## Open findings and notes

- Review of cancel-focus-frame: approved after one fix. A `next-frame-if-dropped` focus now starts its
  frame at once instead of after `afterNextRender`, so a close before the render can cancel it. Note
  (older than this change): `moveToControl`, `moveFinal`, and `move` with `always`/`lost` still go
  through `afterNextRender` hops that a later close cannot cancel. Reported, not fixed.
- Lead: remove `pending.at` from `BrnDrawerKeyboardBase` in the next drawer touch unless a test needs it
  (a state field nothing reads is noise).

- Review notes on d29c6bbfe (no change asked): `settle-base` has no cancel and `base-settled` carries no
  session identity (harmless today: both readings in one read phase read the same scroll; the model
  ignores the second); `pending.at` is stored but unread; the keyboard table has no 'active/base-pending'
  row without a field.

- Engine questions:
  - The keeper still focuses the popup itself before sending `popup-focus-lost`
    (`brn-popover-focus-keeper.ts`); kept by decision.
  - The tree Escape channel (`overlay-tree/brn-overlay-tree.ts` `_onKeyDown` prevents default when any
    armed overlay watches close requests) is open per the lead.
  - `BrnPopoverInsides` duplicates the core `BrnRegistrations` shape; kept by decision and listed as a
    duplicate candidate.
- `next-frame-if-dropped` checks the DOM when the frame fires; that is acceptable (focus is a DOM fact).
  Keep it the only such check.
- The handoff file itself has to be kept current with each push.

## Decisions a successor needs

- Owner, proposal 14: "i think b. this is not visual to a human eye, right?" (immediate initial focus,
  recorded difference).
- Owner: `finalFocus(reason, closeType)` keeps both arguments ("ok on both", proposals 1 and 2).
- Owner: a container bound to `null` or `undefined` means `<body>` and moves when the real container
  arrives; Base UI's "explicit null = do not mount" is a recorded difference.
- Owner: React Activity and ViewTransition traces are react-only (proposal 3, "ok").
- Owner: `closeOnPointerReversal` opt-in input (default false) on the submenu and root menu triggers.
  helper15 builds the root half in popover-next against helper23's review: side stored in
  `BrnCrossingMode`, a pure `brnAimReversed` helper, a context union `pointerReversal: 'ignored' |
'closes'`, a `hover-aim/reversed` table column.
- Lead:
  - Add a wait to a ported test only where the upstream test waits (cite file:line).
  - An assertion of our own with no upstream counterpart is never changed; it goes to the owner.
  - Changed assertions get their own listed commit.
  - Never weaken a check, never `eslint-disable`, never add to ENGINE_FILES.
- Lead: cancel-focus-frame design approved (see the proposal 14 section); sel-558 approved after B3 (table first; first
  state what 1.x did and propose a config option name); cbx-11 `allowPropagation()` approved as
  designed (isolated commit, new table column, mutation proof).

## Queue, in order

0. Merge main (182fc11c, 263b506c and anything newer).
1. Finish cancel-focus-frame (0ccedbdfd). Re-run the combobox-next, autocomplete-next,
   form-control-next and sheet-next group in smaller runs; run eslint-rules vitest, `nx test tools`, the
   full lint and `nx build brain`. Then re-commit it under a real subject, e.g. `fix(popover): cancel
the pending focus re-check when the popover leaves the tree`, with the same body. The wip commit is
   pushed, so add a commit and do not rewrite history. Report the cell count (2609) to the lead.
2. The `suspended` popover input for autocomplete-next `inline`: one isolated popover-next commit.
   helper26's design note, copied word for word (the lead decided option (a); the engine details are
   ours; send the lead a design answer first if it should be shaped differently; send helper26 the sha
   once it is on main):

   > WHY
   > Autocomplete-next has a new `inline` state kind (Base UI v1.10.0 `inline` root prop): the list is
   > rendered without the popup and is permanently expanded. When `inline` turns on while the popover is
   > open or opening, the popover must close. Today the autocomplete root sends `owner-close` from its
   > `inline` input change. `@nx/workspace-overlay-true-events` rightly rejects that, because an input
   > change is not a DOM event. The engine has to observe the condition itself.
   >
   > SKETCH (refine as you see fit)
   >
   > 1. Input. The popover root gains a boolean input the engine observes, working name `suspended`.
   >    undefined/null = not set = false. It reaches the model as an engine-observed event, like your
   >    other input events (e.g. `suspended-input {suspended}`); no outside party sends it.
   > 2. Entering suspended while open or opening: the engine closes with its own reason. Proposal: reuse
   >    a BrnDismissReason such as 'disabled' if one fits, or add a new reason. You decide. A new reason
   >    means a table column and an entry in `tools/ratchet/shared-vocabulary.json`. openChange /
   >    openChangeDetails fire as for any close: true output, nothing cancelled.
   > 3. While suspended, the engine refuses every open: trigger-press, open-input (controlled `open` =
   >    true), owner-open and api opens. Each is an explicit table outcome (state unchanged, no output).
   > 4. Leaving suspended: the engine is closed and nothing reopens by itself. A later controlled `open` =
   >    true or an open request works as usual. Whether a controlled `open` that stayed true while
   >    suspended reopens on leave is your call; my proposal is no, it takes a new open-input.
   > 5. Table: a `suspended-input` on/off column for every engine state, and a row (or sub-state) for
   >    suspended if it is a state rather than a context flag. My preference is a state field, so the
   >    refusal is a decided pair, not a guard.
   >
   > HOW AUTOCOMPLETE ADOPTS IT (after it reaches main)
   >
   > - The root binds the popover's `suspended` to its model-derived `inline` signal (binding the model
   >   to the host). The root then sends nothing to the popover.
   > - The trigger stops gating: it always sends its true `trigger-press`, the engine refuses it while
   >   suspended, and the store still gets `trigger-pressed` (which focuses the input).
   > - The model drops its `close` request on entering inline, because the engine closes itself. The
   >   model's `popup-closed` / `popup-hidden` while inline stay no-ops.
   >
   > CHECKS I DID AGAINST THE SKETCH
   >
   > - An open from outside while inline (api, controlled `open`, a race with an arrow-key open in
   >   flight) is refused by the engine. No output is cancelled, and the engine and the model cannot
   >   disagree. This settles review finding 2.
   > - The trigger no longer decides in the directive. This settles review finding 3.
   > - Base UI ac-39 (`<Autocomplete.Root ... open inline>`): our port asserts only the pointer highlight
   >   and aria-activedescendant across an outside blur. Those come from the model's `inline` state.
   >   aria-expanded comes from `inline`, not from the engine. So ac-39 stays green unchanged with the
   >   engine suspended: it does NOT need the engine to report open while inline. A consumer binding
   >   `[open]="true"` together with `inline` gets an engine that stays closed (no openChange), which
   >   matches the inline list being shown without the popup.
   > - The other inline tests (ac-41, ac-42, Escape bubbling, aria-expanded, no openChange on entering
   >   inline, the trigger test) do not depend on the engine being open.
   >
   > Please send me the commit sha when it is on main. I adopt it in one autocomplete commit (bind
   > `suspended`, remove the root send, the trigger gate and the model close request), with the red
   > ratchet going back to 0.

3. `open-input-initial` for menu-458 (helper15's isolated popover-next commit; review it against this
   branch).
4. sel-558: focus returns when the popup unmounts after the exit, as Base UI does
   (`FloatingFocusManager.tsx:790-905`; `disabled={!mounted}` in `PopoverPopup.tsx:125`,
   `DialogPopup.tsx:108`, `SelectPopup.tsx:478`). Design: the closing state carries a pending return
   focus that exit-finished, destroy and the keep-mounted hide emit. Needs 1.x behaviour and an option
   name first.
5. cbx-11: `allowPropagation()` on `BrnFormControlChangeDetails`
   (`ComboboxChipRemove.test.tsx:307-335`, `ComboboxChipRemove.tsx:97-104`).
6. The three select engine gaps from helper27 (design note first for each):
   - sel-521/581: item-press has no press field, so the close type is '' instead of 'mouse'
     (`brn-popover-model.ts`, `brn-popover-close-type.ts`).
   - sel-579/580: final focus options. Partly done by B3's ring and preventScroll; check the select
     path.
   - sel-582/583: restore focus to a tabbable element, as in Base UI `restoreFocus: 'tabbable'`
     (`SelectPopup.test.tsx:1926`; `FloatingFocusManager.tsx:536-548`).
7. One shown signal: `brn-select-trigger.ts:97-99` derives `isOpen() || endingStyle()`; propose a pure
   popover-next helper shared with combobox after checking every other copy.
8. E6: in WebKit, a popover opened by hover and then clicked closes on pointer leave. The press path
   is `brn-popover-trigger.ts` `onClick` → `_press`, then `brn-popover-press.ts` `pressOwnTrigger` /
   `pressByPatience`: impatient/held hover pins, 'patient' closes. Reproduce in Chromium with a click
   that does not focus (preventDefault on mousedown) and trace which phase applies.
9. cbx-379: should the engine stop propagation of the Escape it consumes (Base UI stops it when the
   popup is shown); relates to the tree Escape channel. Design first, per component.
10. Inside registration kinds: an owner-registered element that is inside for outside press but not
    for focus-out (`AriaCombobox.tsx:1415-1419`, `ComboboxChip.test.tsx:260`). Make the kinds
    explicit, with no boolean.
11. sel-596 (outside elements added while open), sel-598/600 (modal select and touch drag), sel-503
    (outside click and the page): designs first.
12. sel-161: item-press close has no instant (`brn-popover-press-instant.ts`).
13. B4 (dlg-213/214 tab order), then B1 (outside-press policy), the `closeDelay` brand
    (`brn-popover-handle.ts`, `() => number` to `() => BrnMs`, all callers, its own last commit),
    ngmenu-288/289, tt-210 (plus vc-7, menu-803, pc-142).
14. Low priority: the popover WebKit fade-out test that counts animation frames (rewrite for all three
    engines; one commit, before/after, mutation proof). Do not change the five dialog-next multi-touch
    tests (dlg-44 to 47).
15. Review checks for helper15's isolated popover-next commits (closeOnPointerReversal root half,
    `open-input-initial`) against this branch.

## Gotchas

- Full vitest runs of every lib (about 1100 files) lose the browser connection now and then
  ("Browser connection was closed"). Run groups of about 150 files and grep the output for
  `Test Files`, `Tests`, `Errors` and `Unhandled`, not just pass/fail: unhandled errors do not fail a
  test.
- Never run two vitest or Playwright runs at once, and do not edit files while one runs.
- e2e needs `VERIFY_BUILD=1 pnpm nx build app --skip-nx-cache` (plus `VERIFY_ZONELESS=1` for
  zoneless), then `pnpm verify --affected --base <ref> --prebuilt`. Without `VERIFY_BUILD` the test
  root never becomes ready.
- The pre-push hook's lint can run out of memory. Run `pnpm nx run-many -t lint --parallel=1` by hand
  and push with `--no-verify`.
- The transition table spec (`model/brn-popover-transition-table.spec.ts`) needs a cell for every new
  event column in every row. Generate cells by script from a neutral column, then fix what the run
  shows. Sub-tables (exit, lock, held, pending-trigger) have fixed columns.
- In vitest browser mode, `requestAnimationFrame` mocks must hand out ids that cannot collide with
  native frame ids, or a cancel of a native frame removes a held callback.
- Several ported tests passed only because initial focus was synchronous. When changing focus timing,
  compare each failing test with its upstream steps before touching it.
- The pre-commit hook can take minutes (it reinstalls and formats). Wait for it instead of starting
  another commit.
- In libs/brain: no comments, files under 300 lines (the ratchet counts them), commit scopes from
  `commitlint.config.cjs` (`field` for form-control work, no `app`).

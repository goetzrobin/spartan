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
- Current head: the commit after 76506eb61 that updates this file.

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

Still to do for the lead: cancel-focus-frame (approved, its own unit): the only frame focus left is
the keeper's `'next-frame-if-dropped'`, so the cancel comes from every close step and destroy, the
runner maps it to `cancelAll`, and the `isOpen()` check in `BrnFocusMover`'s frame handler goes; a
failing-first test "close before the frame fires does not focus", and the cell count.

## Red tests on the head

- drawer-next drw-247 (`brn-drawer-base-ui-keyboard-fallbacks.spec.ts`): with the faithful port
  (`initialFocus` false plus an input focused on init, as `DrawerVirtualKeyboardProvider.test.tsx:3908-3917`)
- drawer-next drw-247 (`brn-drawer-base-ui-keyboard-fallbacks.spec.ts`), an open drawer-next bug,
  reported to the lead. Do not change the test or the provider. With the faithful port (`initialFocus`
  false plus an input focused on init, as `DrawerVirtualKeyboardProvider.test.tsx:3908-3917`), the
  provider calls `window.scrollTo({ left: 0, top: 0 })` three times while `scrollY` is 25:
  - All three go through the model's `scroll-window` command (`model/brn-drawer-keyboard-session.ts:112`)
    and the runner (`brn-drawer-keyboard-runner.ts`, `case 'scroll-window'`).
  - The first comes from the window scroll listener (`brn-drawer-keyboard-part.ts`, `_scrolled`); the
    other two from the time executor's `finished` callback in the same file.
  - Cause: the session's base scroll is read by `read-session` (`brn-drawer-keyboard-runner.ts:42-45`)
    before the input's mount-time `focus()` scrolls the page by 25 px, so the provider "restores" to 0.
  - Upstream captures `baseScrollX/Y` in the effect that runs after the commit, when `autoFocus` has
    already scrolled, and restores only when the window moved from there
    (`DrawerVirtualKeyboardProvider.tsx:255-276`), so it never calls `scrollTo` here.

## Open findings and notes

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

1. drw-247: send the lead the two `scrollTo` call sites and upstream's provider lines.
2. cancel-focus-frame (see the proposal 14 section).
3. sel-558: focus returns when the popup unmounts after the exit, as Base UI does
   (`FloatingFocusManager.tsx:790-905`; `disabled={!mounted}` in `PopoverPopup.tsx:125`,
   `DialogPopup.tsx:108`, `SelectPopup.tsx:478`). Design: the closing state carries a pending return
   focus that exit-finished, destroy and the keep-mounted hide emit. Needs 1.x behaviour and an option
   name first.
4. cbx-11: `allowPropagation()` on `BrnFormControlChangeDetails`
   (`ComboboxChipRemove.test.tsx:307-335`, `ComboboxChipRemove.tsx:97-104`).
5. The three select engine gaps from helper27 (design note first for each):
   - sel-521/581: item-press has no press field, so the close type is '' instead of 'mouse'
     (`brn-popover-model.ts`, `brn-popover-close-type.ts`).
   - sel-579/580: final focus options. Partly done by B3's ring and preventScroll; check the select
     path.
   - sel-582/583: restore focus to a tabbable element, as in Base UI `restoreFocus: 'tabbable'`
     (`SelectPopup.test.tsx:1926`; `FloatingFocusManager.tsx:536-548`).
6. One shown signal: `brn-select-trigger.ts:97-99` derives `isOpen() || endingStyle()`; propose a pure
   popover-next helper shared with combobox after checking every other copy.
7. E6: in WebKit, a popover opened by hover and then clicked closes on pointer leave. The press path
   is `brn-popover-trigger.ts` `onClick` → `_press`, then `brn-popover-press.ts` `pressOwnTrigger` /
   `pressByPatience`: impatient/held hover pins, 'patient' closes. Reproduce in Chromium with a click
   that does not focus (preventDefault on mousedown) and trace which phase applies.
8. cbx-379: should the engine stop propagation of the Escape it consumes (Base UI stops it when the
   popup is shown); relates to the tree Escape channel. Design first, per component.
9. Inside registration kinds: an owner-registered element that is inside for outside press but not
   for focus-out (`AriaCombobox.tsx:1415-1419`, `ComboboxChip.test.tsx:260`). Make the kinds
   explicit, with no boolean.
10. sel-596 (outside elements added while open), sel-598/600 (modal select and touch drag), sel-503
    (outside click and the page): designs first.
11. sel-161: item-press close has no instant (`brn-popover-press-instant.ts`).
12. B4 (dlg-213/214 tab order), then B1 (outside-press policy), the `closeDelay` brand
    (`brn-popover-handle.ts`, `() => number` to `() => BrnMs`, all callers, its own last commit),
    ngmenu-288/289, tt-210 (plus vc-7, menu-803, pc-142).
13. Low priority: the popover WebKit fade-out test that counts animation frames (rewrite for all three
    engines; one commit, before/after, mutation proof). Do not change the five dialog-next multi-touch
    tests (dlg-44 to 47).
14. Review checks for helper15's isolated popover-next commits (closeOnPointerReversal root half,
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
- In libs/brain: no comments, files under 300 lines (the ratchet counts them), commit scopes from
  `commitlint.config.cjs` (`field` for form-control work, no `app`).

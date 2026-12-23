# Handoff: helper29, menu (branch `claude/helper29-menu`, taken over from helper15)

## State on 21 December 2026 (helper29)

- Slice 1 is ready for the lead's pull request. The lead asks the owner whether the roadmap notes may change, so the
  sentence for "Menu base" in `tools/parity/roadmap.json` is not in the branch. It is: "Submenus in a filterable
  menu only half work: from the input Enter opens one but the arrow keys do not, and one opened by hover can stay
  open when the highlight moves on. It has no pointer and touch focus handoff yet."
- Lead's decisions: `menu-306` is a recorded difference; the React-only candidates stay open until the owner
  decides. After slice 1: the text sizes of the filter input in `libs/registry`, on a branch of its own.
- Slice 2 (submenus) is on `claude/helper29-menu-slice2`.
- The merges of main up to `06d1df665` have a review of their own (`merges-06d1df665.txt`): pass. It names one untested
  case: a filterable menu opened by hover that holds a hover-opened popover.
- Branch started at helper15's `034b92c1a`; main `59698a8d` is merged in `ec75e1b3`. No menu library
  has a form-control provider, so `equalProposal` needed nothing here.
- **Last fully gated sha: `4e9ece345`** (slice 1, 23 December). Which change turns each trace red:
  `helper29-menu-slice1-evidence.md`.
- Commits after the merge:
  - `b99831c5` `feat(core)`: `brnPointerReversed` in core/pure; its types are now `BrnSide`, `BrnPoint` and `BrnCloseReaction`.
    The popover's root half of `closeOnPointerReversal` should use the same three.
  - `a896603f` `feat(dropdown-menu)`: `initialFocus` on `brnMenuPopup` and the six helm contents.
  - `424071c0` `feat(dropdown-menu)`: `closeOnPointerReversal` on `brnSubmenuTrigger`, with
    `provideBrnMenuConfig` / `provideBrnMenuConfigLayer` and the key in the three helm configs.
  - `ddbaf701` `test(dropdown-menu)`: `menu-843`, `menu-855`, `menu-882`, `menu-886`; notes of the open
    traces name the engine change each waits for.
  - The next two commits: the review fixes (`focus-popup` says when it moves focus; two table cells
    changed, `opening/first` and `opening/last` x `rendered/unreachable`), and `ngmenu-70`, `72`, `82`, `95`.
- Parity: Base UI 408 -> 412 of 793; ng-primitives 247 -> 251 of 285; total 665 -> 689 of 1,088 (Base UI 428, with `brnMenuList` for `menu-423` to `429`, and with `menu-859`, `862`, `863` on engine round 4).
- Red: the 4 `menu-458` cases only (`brn-menu-transition-cycles.spec.ts`).

### Engine changes the menu waits for (design notes for helper30, through the lead)

The upstream tests are written already. They are in `.agents/handoff/helper29-menu-engine-tests/`; drop
the `.txt` and move them to `libs/brain/menu-next/src/lib/`. The tests that pass without an engine
change are committed; these are the red ones.

1. `open-input-initial` for `menu-458`: the design is under "In progress" below.
2. **Outside press policy** (`menu-816`, `818`, `823`, `837` to `842`, and `822`). Base UI's menu passes
   `outsidePressEvent: { mouse: 'sloppy', touch: 'sloppy' }` (MenuRoot.test.tsx:220): it closes on the
   press, on a touch that moves more than 10px, on the touchend after 5px, and on the mousedown that
   follows a tap. Our tree closes on the click only, `brnDraggedOutside` leaves out every overlay with a
   backdrop (so a modal menu ignores all touch drags), and there is no rule for a press on a scrollbar.
   Shape: a behaviour `outsidePress: 'intentional' | 'sloppy'` per overlay registration, decided in
   `model/brn-overlay-press.ts`. `menu-842` passes today for the wrong reason, so it is not tagged.
3. **Close type of an item press** (`menu-865`, `866`): `item-press` carries no press type, so
   `finalFocus` gets `''`. Shape: `{ type: 'item-press'; press: BrnPressInput | null }`; the item knows
   the pointer type of its own pointerdown.
4. **Focus recovery to a tabbable element** (`menu-875`, `876`): the keeper focuses the popup itself.
   Base UI's menu sets `restoreFocus` (MenuPopup.tsx:200). Shape: a behaviour
   `focusRecovery: 'popup' | 'tabbable'`.
5. **Focus on a hover open**: `openingCommands` (`model/brn-popover-steps.ts`) sends the initial focus
   for a pinned popover only. Base UI's root menu takes focus on a hover open too (MenuPopup.tsx:81,
   FloatingFocusManager.tsx:694-716). The owner approved that default, with `[initialFocus]="false"` as
   the way back, but the menu cannot do it alone. No migration row is written until it is true.
   Shape: a behaviour `hoverOpenFocus: 'none' | 'initial'`.
6. The root half of `closeOnPointerReversal`, then `ngmenu-88`.
7. A popup's `initialFocus` belongs in `parts.registerContent`, so it goes away with the popup; today it
   is a `behavior.use()` closure that outlives it (review finding, no path reads a stale one).

### Indicators

`brnIndicatorPresence` (core) and its model (core/pure) are shared with checkbox-next. The menu's checkbox
and radio item indicators use them too: `brnMenuCheckboxItemIndicatorPresence` and the radio one
mount and unmount the indicator (`menu-130` to `132`, `488` to `490`).

### Next

- Filterable menu, slices 1 to 3 (below).

### Duplicate candidates (reported, not touched)

- `radio-group-next`: `brn-radio-indicator-presence.ts` could use the shared indicator presence model.
- `select-next`: `model/brn-select-indicator-steps.ts` is a variant of that model with extra events.
- `resizable-next`: `model/brn-resizable-hit-regions.ts:11` declares its own `BrnPoint`.

### Questions sent to the lead

- Shared vocabulary, decided: core/pure holds `BrnSide`, `BrnPoint` and `BrnCloseReaction`. helper30 adds
  their entries when it switches popover-next's own declarations. `resizable-next` also declares a
  `BrnPoint` (`model/brn-resizable-hit-regions.ts:11`); not touched, reported.
- `menu-884` and `menu-885`: out of the total as React portal bubbling, by the owner's decision (relayed by
  the lead), like `dlg-277` and `dlg-278`.

### Lint gap, for the owner

From the review of `19a2fbff`, unedited: "`overlay-true-events` only inspects methods named `send`, so it
cannot see these calls. The 0 for this model therefore does not show that the contract holds." It is
about the named driver methods of `brnIndicatorPresence`. The rule is not changed here.

### Filterable menu slice 1: one program per menu

Round 6 is pull request 193 (branch `claude/menu-round-6`). The filterable menu has one program: the
menu's. Its state holds one `focus`, a required union (`model/brn-menu-focus-state.ts`):

- `roving`: the items, the highlight and its reason, the entry and the focus request of a plain menu.
- `virtual`: the nested filter state (the only item list and the only highlight), the input, whether a render
  is awaited, and whether the focus is on its way back to the input.

The kind is fixed when the store is created, by the presence of `brnMenuFilterProvider`, as in Base UI
(`useMenuFilterRoot.ts:24`). An input that is missing does not make the menu roving; it warns (menu-178).

`model/brn-menu-virtual-focus.ts` applies the filter's own update (`nextBrnFilterState`) inside the menu's
step. Filter events arrive as `{ type: 'filter', event }`. The filter's opened, closed, hidden, destroyed
and item-removed events cannot be sent: the update derives them from the menu's own events.
`model/brn-menu-virtual-transition-table.spec.ts` has a row for every menu phase with every filter phase.

The filter's model and `BrnFilterProgram` moved to core in one behaviour-neutral commit, 32e6e725d
(on main since pull request 207).
command-next keeps its embedded program for now; whether it follows is a later question for the lead.
helper32 nests the same state in the select.

The virtual focus also holds the items the app hides (`hidden`) and the text of an IME composition
(`draft`); both came from the review of `2765d9984`
(`.agents/handoff/helper29-menu-reviews/filterable-menu-2765d9984.txt`). Left from that review:

- Finding 6, for slice 2: a plain submenu in a filterable menu half works. The input swallows ArrowRight on a
  submenu trigger, and a highlight that moves by key or pointer does not close a sibling's submenu.
- `aria-activedescendant` reads the item's DOM id, so an id that changes while the item is highlighted is stale.
- `[attr.hidden]` that is set at the start loses against the host binding. Set later, it hides the item and the
  keys step over it, but the query and the empty text still count it. `[hidden]` and `hidden` work.
- Duplicate candidate: Android detection exists in drawer-next, input-otp-next and menu-next. Ours reads the
  user agent only; drawer-next and Base UI also read the platform.
- `activate-item` of the filter is dropped, and the input reads the highlight again to press the item.
- "Open" is stored in the menu's popover and in the nested filter.

The second review read `de36abb5e` (`filterable-menu-de36abb5e.txt` beside the first), the third
`82c4033ed` (`filterable-menu-82c4033ed.txt`). Fixed after them:

- A key in the input is its own menu event, `input-key-pressed`. It names the `unreachable` items: matched, but
  not visible or natively disabled. The model steps over them, and Enter does not run one. Base UI does run a
  highlighted item that is not visible; ours blocks the key, with a test.
- While a render is pending, an item that is still `hidden` counts as reachable: the filter may just show it.
- A key the IME composes (`brnMenuComposing`) does nothing in the popup.
- The menu's own `disabled` sends `items-changed`.
- After a composition the draft is `composed` and keeps the reported text until the next key, press,
  edit, clear or close; an emptied query empties the text too. An input
  event with that text is not reported again; some browsers may send one (not checked in one that does).

The fourth review read `5c1a33135` (`filterable-menu-5c1a33135.txt`): pass with notes. Its finding 1 (text
pasted after Clear) and its test gaps are fixed after it.

The fifth review read `5c1a33135..7aec9c1e2` (`filterable-menu-7aec9c1e2.txt`): pass. Both findings are fixed
after it: a query that becomes empty empties the text of `composed`, and a composition that ends while the filter is not open
stores nothing. A value the app rewrites does not end it, because the browser may still repeat the text.

The rule for `brnProgram` that came with main (a command that throws stops the commands behind it) needed one
change: a filter event now runs `await-items` before it proposes the value. Before, an app whose error handler
throws again left the menu waiting for a render that nobody had asked for (`brn-menu-filter-errors.spec.ts`).

The sixth review read `7aec9c1e2..5524cf12a` (`filterable-menu-5524cf12a.txt`): changes needed. Its findings 1
(Clear returned the focus after the proposal, so a throwing app lost it), 2 (an empty query was reported twice)
and 4 are fixed after it. The input is now focused before the app hears of the cleared query; Base UI sets the
value first. Finding 3 is left: in an uncontrolled menu whose `valueChangeDetails` handler renders at once
(`ApplicationRef.tick()`), the old query is written back for a moment, so the caret goes to the end.

The seventh review read `5524cf12a..18300576e` (`filterable-menu-18300576e.txt`): changes needed, no blocker. All
five findings are fixed after it: a press in the input ends `composed`, a dropped assertion is back, and the
order of Clear is recorded at menu-774.

The eighth review read `6195f81a8` and the merge of the popover engine (`filterable-menu-6195f81a8.txt`): pass, two
notes. The test title it named is corrected. The other note is left: Select All and Cut from the browser's own Edit
menu, after a composition and after the app emptied and filled the query, is lost once.

Left from them:

- After a composition, a paste of the same text by mouse is lost once when the app itself set another, not empty,
  query between.
- An item whose own text starts to match is stepped over until the next render, and an item hidden with
  `[attr.hidden]` counts as reachable during a pending render.
- A keyboard request to open that a controlling app ignores stays in the popover, so a later opening by the app
  reads as `by: 'keyboard'` (`popover-next/src/lib/model/brn-popover-closed.ts:77`, `:162`). An engine change.
- `autoHighlight` that becomes true while a query is typed highlights the first match at once. Base UI does so
  only while nothing is filtered.
- A group whose items are all hidden by the app keeps its label during a query (`core/pure/src/filter-match.ts:143`).

Gap in `overlay-shared-vocabulary`: `BrnFilterModality` (`'keyboard' | 'pointer'`) is not listed in
`tools/ratchet/shared-vocabulary.json`, because it would raise three counts from 0 to 1: context-menu-next,
resizable-next and core-pure. Each of them has a larger union with both members.

The owner chose the directive name `brnMenuFilterProvider`, after Base UI's `Menu.FilterProvider`. Recorded difference, with a test: filtered-out
items stay in the DOM with `hidden`; Base UI removes them.

### After round 6

- helper30's root-102 fix: `BrnOverlayTree.within(popup, node)` also counts the backdrop of an overlay opened
  inside the popup. Test for the menu: opened by hover with the release still pending, a modal dialog open
  inside it, the press released on that dialog's backdrop. It must stay open (`press-released-inside`);
  before the fix it closes with `cancel-open`.
- helper30's `trigger-press.release: BrnGestureRelease`: check Base UI's `MenuTrigger.tsx:148-230` (it opens on
  mousedown and closes with `cancel-open` on a mouseup outside) and decide whether the menu sends `'pending'`.
- Notes of the last review: a column per `BrnMenuListEvent` type in `brn-menu-list-model.spec.ts`; tests for
  `initialFocus` null, false, element and function on a submenu, and on a popup with a `brnMenuList`.
- filter-next's `BrnFilterProgram` has the same lint gap as the indicator driver: named methods only
  (`itemRegistered`, `inputEdited`, `opened`, ...), which `overlay-true-events` does not see.

### Same as upstream, reported by the round 6 review and kept

- With a `brnMenuList`, a pointer that leaves an item focuses the popup, not the list: Base UI
  `packages/react/src/utils/popups/interactions/useListNavigation.ts:692-723` focuses the floating
  element (ours: `brn-menu-steps.ts`, `leftItem`).
- `closeOnPointerReversal` misses a reversal of 2 px or less per move: ng-primitives
  `packages/ng-primitives/internal/src/hover-bridge/hover-bridge-controller.ts:300-307` compares with the
  last point only (ours: `core/pure/src/pointer-reversal.ts`).
- Base UI defines nothing for two lists in one popup (`packages/react/src/menu/list/MenuList.tsx:21,38`:
  the last ref wins). Ours throws, by the lead's decision.
- Engine gap, passed to helper30: the trigger cell has no event for a cancelled pointer, so after a
  screen reader press without a click a bare `click()` is swallowed
  (`popover-next/src/lib/model/brn-popover-trigger-cell.ts:157-166`).

### Gotchas (helper29)

- The container's browser is build 1243 and the repo's Playwright expects 1255. Point
  `PLAYWRIGHT_BROWSERS_PATH` at a directory that links `chromium-1255`, `chromium_headless_shell-1255`
  and `ffmpeg-1013` to the installed builds.
- Lint and typecheck beside a browser run can use up the 16 GB.
- The pre-commit hook regenerates the CLI templates on a helm commit. Since main `6d31fa79` they are up to
  date, so what it stages belongs in the commit.
- `git merge` stops at the commit-msg hook in a fresh clone; `git commit --no-edit` completes it.

---

# helper15's notes

## Scope

The menu rewrite on the explicit-state architecture, scored against Base UI, ng-primitives and the 1.x
tests in `libs/brain/menu-next/parity/menu-traces.md`.

Files this branch may touch:

- `libs/brain/menu-next`, `libs/brain/menubar-next`, `libs/brain/context-menu-next` and their helm twins
  (`libs/helm/dropdown-menu-next`, `libs/helm/menubar-next`, `libs/helm/context-menu-next`).
- `libs/brain/popover-next`: only in isolated commits the lead approved; it is helper23's area, so
  helper23 reviews them.
- `libs/brain/core/pure`: only for moves the lead approved (the filter code) and shared-vocabulary lines
  in `tools/ratchet/shared-vocabulary.json`.
- `tools/migration/menu-rows.json`, `libs/cli/src/generators/healthcheck/migrations/*-menu*-1x.json`
  and `menubar-1x.json`, through `pnpm migration-docs`.
- Generated parity files (`PARITY.md`, `*/parity/baseline.json`).

Never: the 1.x libraries, `libs/cli` beyond the migration maps, `tools/**` beyond the two files above,
`.github`. Do not touch select-next, combobox-next, drawer-next, toast-next or calendar-next
behaviour.

## Shas

- Slice 0 was gated at `e8be9af7d` and merged to main as menu round 5. For slice 1 see the top.
  - The full gate ran on `af61e9195`, with only a notes commit on top. It passed:
    - vitest over the 17 brain consumers of the popover (47 chunks, 43026 tests, 0 failed);
    - the helm consumers and the server specs;
    - e2e in chromium and with `VERIFY_ZONELESS=1`;
    - the eslint-rules vitest, `nx test tools`, `nx build brain`;
    - lint, typecheck, format, ratchet, parity `--all --check` and `--map --check`, migration-docs, the
      node tests of fence/ratchet/parity/migration, commitlint.
- **Head**: the commit that updates this file (pushed). Everything after `e8be9af7d` is round 6 and has
  NOT had a full gate.
- Commits after the first handoff:
  - `e3d79e0e1`: menu-522 test press gets `buttons: 1` (accepted by the lead).
  - `8d1cdbbbb`: highlight-origin precondition waits for the submenu, not for focus in it; new test
    "leaves focus where it was when a submenu is opened by program".
  - `0f7094365`: highlight-origin "releases and closes ..." focuses `recent` before `api.open()`, as
    Base UI closes a sibling submenu only on a pointer move, a sibling submenu opening or focus leaving
    (bodies cite the lines); new test "keeps a submenu opened by program open when its trigger was never
    highlighted ...". Fail proof: reverting the submenu initialFocus default fails both new tests.
  - `ff4ef8f84`: merge of main `fb17c1b10` (git default message).
  - `d929b4fd9`: parity map and menu baseline regenerated (Base UI 408/793).
- Partial gate g22 on `d929b4fd9`: all 17 brain consumers (only the 4 menu-458 cases red), the server
  specs, lint, typecheck, format, ratchet, parity checks, migration-docs, the four node suites. Helm,
  e2e, eslint-rules, `nx test tools` and the build did NOT run (the run hit its time limit).
- Main has moved to `263b506c` (PR 164 autocomplete round 2, PR 165 select round 5 with a required
  `equalProposal` on every form-control provider, including any in menu-next). Merge it first, with the
  git default message, then regenerate parity.

## Done in round 6 (after `e8be9af7d`)

- Merges of main up to `21bfcdb8` (engine round 2). Main has moved on (`f7bdabbf` at handoff). Merge it
  with the git default message.
- **menu-519, menu-520** (screen reader press on a submenu trigger), as Base UI's useClick
  (`packages/react/src/utils/popups/interactions/useClick.ts:95-200`):
  - The popover-next trigger-cell model gains `press: 'none' | 'virtual'` and three events:
    - `virtual-press`;
    - `key-down`, which ends the press, as Base UI's onKeyDown;
    - `clicked`, sent for every click, whose result is `consumed` only for the click that trails a
      virtual press.
  - The submenu trigger opens at a virtual pointerdown, focusing itself first, and ignores the press when
    disabled.
  - Table: `libs/brain/popover-next/src/lib/model/brn-popover-trigger-cell.spec.ts`.
- **Parity decisions by the owner:**
  - menu-122 is `react-only` (MenuRoot.test.tsx:4921).
  - menu-104, 105, 106, 112, 114 and 123 are recorded differences, each with a test that sets up the
    upstream scenario and asserts what ours does.
  - ngmenu-117 is tagged on the old-menu-9 test.
  - Counts: Base UI 407/793, ng-primitives 247/285.
- **Filter code to core/pure:**
  - The filter list helpers (`brnFilterEntriesReplaced`, `brnFilterEntriesOrdered`, `brnFilterGroupsWith`)
    move to `libs/brain/core/pure/src/filter-list.ts`. The key and match specs move to core/pure.
  - `brnFilterListAfter` stays in filter-next, because it switches over the filter model's own types.
  - menu-778..781 and 784 are on the `unit` layer.
- **The submenu popup takes no initial focus** (`brn-menu-store.ts`, `initialFocus: () => (this.parent ===
null ? this.content() : false)`), as Base UI MenuPopup.tsx:81-82. A tap test proves it. helper23's
  drw-289 needs this.
- **menu-458 spec** (`brn-menu-transition-cycles.spec.ts`, 16 cases) is committed. Its 4 controlled
  cases that open from the start are red until the engine change below.

## Red tests on the head

1. `brn-menu-transition-cycles.spec.ts`: the 4 `controlled=true, defaultOpen=true` cases (menu-458;
   expected until the engine change in the queue).

The highlight-origin and menu-522 failures of the first handoff are fixed (`0f7094365`, `e3d79e0e1`).

## In progress / not built

- **menu-458 engine change** (lead's decision D): a new popover event `open-input-initial {open}`.
  - The `ngOnInit` of `libs/brain/popover-next/src/lib/brn-popover.ts` defers it in place of today's
    `open-input`.
  - Closed state × `open-input-initial {open: true}` under `controlled` opens with `entering = false`
    (`openFromClosed(..., false)`).
  - Every table with an `open-input` column gets the new column, one outcome per row.
  - The explorer invariant "a controlled popover opens only on its open input" stays true, counting the new
    event as the open input. Show the lead that diff line if its wording changes.
  - ONE commit touching only popover-next (model, tables, the ngOnInit send,
    `brn-popover-initial-entry.spec.ts`), then menu-458's spec turns green.
  - Two other designs failed:
    - `created-open` under controlled breaks the explorer invariant and conformance-7.
    - Clearing the entry on a later `parts-settled` comes too late: the view mounts and enter-started
      runs first.
  - No migration row: 1.x had no starting style. Its entry was keyframes, and they still play.
- **closeOnPointerReversal** (owner's name; one input on `brnMenuTrigger` and `brnSubmenuTrigger`, one
  config key; order: input, helm config, brain config, default false).
  - Submenu half (menu grace):
    - the corridor kinds `armed | idling | resting` in `model/brn-menu-grace.ts` get a required
      `last: BrnPoint`, set on each pointer move;
    - a context field `pointerReversal: 'ignored' | 'closes'`;
    - a move back along the trigger→submenu axis by more than 2px abandons the item at once;
    - table variants for the reversed moves;
    - a submenu test with ngmenu-88's geometry.
  - Root half: ONE popover-next commit, reviewed by helper23.
    - `side: BrnAimSide` on `hover-cross` (from `brnAimSide(triggerBox, popupBox)`), stored only in
      `BrnCrossingMode` (required, set in `crossingFrom`).
    - A pure `brnAimReversed(side, last, point): boolean` beside `brnAimSide` in
      `model/brn-popover-aim.ts`, with `BRN_AIM_REVERSAL_PX = brnPx(2)` and its own unit test.
    - The context `pointerReversal: 'ignored' | 'closes'`.
    - A table column `hover-aim/reversed` plus the context variant; only the crossing rows change.
    - The outcome is `leaveHovering`, reason `trigger-hover`.
  - The rule comes from ng-primitives `internal/src/hover-bridge/hover-bridge-controller.ts:300-307`
    (isMovingAway) and `hover-bridge.ts:11` (2px tolerance).
  - ngmenu-88 (`menu/src/menu/tests/menu-hover-bridge.test.ts:331-358`, a root menu opened on hover)
    stays open until the root half lands, then it is ported with its real geometry.
- **initialFocus input on brnMenuPopup** (owner: proposal 7, approved).
  - The engine's `BrnInitialFocus` shape. The default is Base UI's: true for a root, false for a submenu
    (the default is already in).
  - `[initialFocus]="false"` restores the 1.x behaviour for a hover-opened root.
  - Migration row: "a hover-opened menu now takes focus, as Base UI; set initialFocus to false on the popup
    to keep it where it was".
  - Port the upstream assertions, each with a fail proof.
- **Filterable menu, slices 1 to 3** (286 traces "No filterable menu"). The lead's decisions:
  - Filtered-out items get `hidden`, as command-next does; record that as a difference.
  - The focus model is derived from the filter sub-state (filter on with an attached input = virtual
    focus), not stored.
  - No relay-key: the model handles `input-key-pressed` itself. An `activate-item` command runs a real
    `.click()`.
  - Closing a submenu whose trigger is filtered out needs an engine event: design it first. If the trigger
    is removed, unregistration is the event; if hidden, the submenu trigger observes its own visibility.
  - Each slice is its own report with a review verdict. Base UI source:
    `packages/react/src/menu/filter-*`, `input`, `list`, `empty`, `clear`.

## Queue (lead's order)

1. The submenu half of closeOnPointerReversal. DONE (helper29).
2. The root half (popover-next commit) and the ngmenu-88 port.
3. menu-458 (engine event `open-input-initial`, then the spec goes green).
4. The initialFocus input (proposal 7). DONE (helper29), except focus on a hover open.
5. Filterable slice 1, then 2, then 3.

Before the queue: merge main `263b506c` and run the full gate (it takes over 2 hours; run its parts in
separate background commands, each within the 2-hour limit).

Before each push: merge main, run the full gate, and send the lead the sha with the check list and a fresh
explicit-state review verdict for `libs/brain/*-next` changes.

## Owner and lead decisions to keep

- "explicit over implicit any time": a new event kind over a flag on an existing event.
- Recorded differences count as done: a test of ours in the upstream scenario, tagged, upstream title
  kept, the difference and the upstream file:line in the note (the `button-traces.md:309` pattern). Not
  `not applicable`, which takes the trace out of the total.
- "closeOnPointerReversal" (owner's name), on both triggers, one config key, default false (Base UI).
- Upstream default plus an option for the old behaviour: proposal 7, `initialFocus`.
- ngmenu-123: focus stays in the submenu, on its popup, as Base UI (`useListNavigation.ts:692-723`).

## Gotchas

- Never run two vitest processes at once. The brain table specs are large: the popover transition table
  spec alone runs about 20000 tests.
- To regenerate a transition table:
  1. Append a temporary describe that prints the outcomes as JSON.
  2. Run vitest with `-t` on it.
  3. Rebuild the table literal in the existing row and column order, then prettier.
  4. Diff old against new cells and list every change.
- The parity tool counts a trace as out only when one `;`-separated part is exactly `not applicable` or
  contains `react-only`. A test's layer comes from its path: `model` only under `/model/`, otherwise
  `browser`; `unit` is satisfied by any tagged test.
- The pre-commit hook regenerates libs/cli templates when helm changes. Keep `libs/cli` as on main except
  the migration maps.
- commitlint: header and body lines at most 100 characters. The ratchet counts JSDoc on non-exported
  functions as comment lines. Model files stay under 300 lines; split behaviour-neutrally in a commit of
  their own.
- The node suites need CI's globs: `node --test 'tools/fence/__tests__/*.test.mjs'` (a directory
  argument fails with "Cannot find module").
- commitlint reads a body line starting `word:` as a footer token; write before/after lists as `- before,`.
- Firefox is not installed in this container; the CI jobs of the PR cover it.

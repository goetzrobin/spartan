# Handoff: claude/select-filterable

Branch from main `222dacd27` (pull request 312 merged). A filterable select: a text field in the popup that filters
the items. Upstream sources read in this session: Base UI `mui/base-ui` tag v1.10.0 = commit 37df60d, ng-primitives
commit 9c4c57d. Paths below are from the root of each repository.

## 1. Verified count

`pnpm parity select --json` on main: 687 done, 1 partial, 197 open (198 not done). Every open trace was read with its
note and, for the ng-primitives groups, with the fixture of its test.

**131 open traces need a filter field** (the earlier count of 136 is 5 too high).

| Group                                    | Source        | File the trace cites                                                                                 | Ids                          | Count |
| ---------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------- | ----- |
| Filter parts                             | Base UI       | `packages/react/src/select/filter-root/SelectFilterParts.test.tsx`                                   | sel-1, 2                     | 2     |
| Screen reader press                      | Base UI       | `packages/react/src/select/filter-root/SelectFilterRoot.screenReaderPress.test.tsx`                  | sel-3 to 5                   | 3     |
| Filter root                              | Base UI       | `packages/react/src/select/filter-root/SelectFilterRoot.test.tsx`                                    | sel-6 to 75, 552, 553        | 72    |
| Filterable popup conformance             | Base UI       | `packages/react/test/filterablePopupConformanceTests.tsx` (called by `SelectFilterRoot.test.tsx:65`) | sel-522 to 540               | 19    |
| Press inside the dropdown, with an input | ng-primitives | `packages/ng-primitives/select/src/select/tests/select-dropdown-press.test.ts`                       | ngsel-21 to 25               | 5     |
| aria-haspopup                            | ng-primitives | `packages/ng-primitives/select/src/select/tests/select-haspopup.test.ts`                             | ngsel-41 to 45               | 5     |
| Modal, Tab from the input                | ng-primitives | `packages/ng-primitives/select/src/select/tests/select-modal.test.ts`                                | ngsel-51, 52                 | 2     |
| Disabled, handed to the input            | ng-primitives | `packages/ng-primitives/select/src/select/tests/select-primitive.test.ts:747`                        | ngsel-79                     | 1     |
| NgpSelectInput                           | ng-primitives | `select-primitive.test.ts:2277` and following                                                        | ngsel-134 to 145, 148 to 157 | 22    |

1.x: none (1.x has no filter: `libs/brain/select/src/lib` has no search or input part).

Not counted, though the notes say "No filterable select":

- ngsel-98, 99, 100 (`select-primitive.test.ts:1130`, `:1165`, `:1190`): the app filters its own `@for` list
  (`FilteredSelectComponent`, `ClosedOptionsSelectComponent`); no `ngpSelectInput`. They test that the highlight is
  checked again when options leave. They need no filter field; their notes are stale.
- ngsel-146, 147 (`select-primitive.test.ts:2590`, `:2622`): fixtures without an input
  (`TestMultipleSelectListComponent`, `TestSelectListOnlyComponent`).
- sel-583 (popup focus conformance): an engine question, no filter.

**797 is not reachable without the filter.** Without it at most 687 + 67 = 754, 43 short, and only if every other
open trace closed. Of those 67, 22 are virtual scrolling (owner), 6 the standalone listbox, 16 wait on the engine or the
trigger hold. So the filter has to close at least 43 traces, about 100 with the others as they stand.

## 2. Parts and selectors

Base UI names the parts (`packages/react/src/select/index.parts.ts:21-25`): `FilterProvider`, `Input`, `Clear`,
`Empty`, and `useFilter`. The menu on main uses the same names (`libs/brain/menu-next/src/lib/brn-menu-filter-provider.ts`,
`brn-menu-input.ts`).

| Part            | Brain selector                      | Helm selector               | Element                         |
| --------------- | ----------------------------------- | --------------------------- | ------------------------------- |
| Filter provider | `[brnSelectFilterProvider]`         | `[hlmSelectFilterProvider]` | any, an ancestor of `brnSelect` |
| Input           | `input[brnSelectInput]`             | `input[hlmSelectInput]`     | `<input>`                       |
| Clear           | `button[brnSelectClear]`            | `button[hlmSelectClear]`    | `<button>`                      |
| Empty           | `[brnSelectEmpty],brn-select-empty` | `hlm-select-empty`          | any                             |

Inputs and outputs of the provider, as Base UI (`filter-provider/SelectFilterProviderOptions.ts:11-44`) and the menu:
`filter` (`(text, query) => boolean`, `null` to filter yourself), `autoHighlight` (`boolean | 'always'`), `locale`,
`value`, `defaultValue`, `valueChange`, `valueChangeDetails` (with `reason` and `cancel()`).

**Where the provider sits.** Base UI wraps the root (`<Select.FilterProvider><Select.Root>`,
`SelectFilterProvider.tsx:15-38`). The menu puts its provider on the element of `brnMenu`. The select cannot: its
`value` and `defaultValue` (form control) would bind the query's `value` too. So the provider is an ancestor, as in
Base UI. The select reads it with `skipSelf` and provides `null` for its own content, so a plain select nested in the
popup is not filtered (Base UI `SelectFilterRoot.tsx:22-23`, trace sel-15). This is the one difference from the menu.

Roles, as Base UI:

- Trigger: stays `combobox`, `aria-haspopup="dialog"`, `aria-controls` is the popup while open
  (`filter-root/useSelectFilterTriggerProps.ts:29-30`).
- Popup: `role="dialog"`, `aria-labelledby` the label (or the trigger), no `aria-multiselectable`
  (`filter-root/SelectFilterPopup.tsx:43-62`).
- List: `role="listbox"`, `aria-multiselectable`, `aria-labelledby` (`filter-root/SelectFilterList.tsx:134-137`).
- Input: `role="searchbox"`, `type="text"`, `inputmode="search"`, `autocomplete="off"`, `name="search"`, a `form` that
  names no element, `aria-controls` the list, `aria-activedescendant` the highlighted option
  (`filter-dropdown/input/FilterDropdownInput.tsx:99-112`, `:175-178`).
- Clear: hidden while the input is empty, `aria-hidden`, not focusable (`clear/SelectClear.tsx:11-14`,
  `filter-dropdown/clear/FilterDropdownClear.tsx:50`).
- Empty: `role="status"`, `aria-live="polite"`, `aria-atomic`, content only while nothing matches
  (`filter-dropdown/empty/FilterDropdownEmpty.tsx:22-45`).
- Item filtered out: Base UI renders nothing (`filter-root/SelectFilterItem.tsx:32`). Angular cannot unmount a part
  from inside, so the item gets `hidden`, as `brnComboboxItem` (`libs/brain/combobox-next/src/lib/brn-combobox-item.ts:41`)
  and `brnCommandItem` do. Group: `hidden` once all its items are (`filter-root/SelectFilterGroup.tsx:9-24`).

Where ng-primitives differs, Base UI wins and the trace stays open with a note for the owner:

- ngsel-140 to 142: ng-primitives moves the `combobox` role from the trigger to the input while open. Base UI keeps it
  on the trigger and gives the input `searchbox` (sel-8 asserts `getAllByRole('combobox')` is the trigger alone).
- ngsel-41, 43: ng-primitives sets no `aria-haspopup` and warns without one. Base UI sets `dialog`.

## 3. Who owns what

One owner: **the select model** (`libs/brain/select-next/src/lib/model`).

- The query is a field of the select state, `query: string`, on every live kind (`''` in a plain select). No optional
  field. A plain select keeps `''` for ever.
- The matching rule comes in through the context, as in the combobox (`brn-combobox-model.ts:90`): `matching:
BrnFilterMatching` (`{ kind: 'off' }` in a plain select). `filterable` (already in `BrnSelectContext`) becomes
  `filter !== null`.
- The filtered list is derived, never stored: `brnSelectMatches(state, context)` runs `brnFilterMatches` of
  `@spartan-ng/brain/core/pure` (`libs/brain/core/pure/src/filter-match.ts:61`) over the entries; `brnFilterMatched`
  (`:83`) and `brnFilterResultEmpty` (`:94`) answer "is this item shown" and "is the list empty".
- The highlight stays the select's own (`BrnListHighlight` in the open fields). Base UI does the same: the host owns
  list navigation and the filter moves the host's highlight (`filter-dropdown/root/FilterDropdownRoot.tsx:23`). The core
  filter state (`BrnFilterState`, which carries its own highlight) is NOT embedded, so there are never two highlights.
- The provider holds no state and no list of selects. A controlled query (`value` set) is derived: the store passes
  `value` into the context as `controlledQuery`, and the model reads `controlledQuery ?? state.query`. The provider runs
  `propose-query` (emits `valueChangeDetails`, which may cancel, then `valueChange`), as the menu's provider does
  (`brn-menu-filter-provider.ts:118-135`); an accepted proposal of an uncontrolled provider is written back by the
  store as `query-written`. Each select under one provider keeps its own uncontrolled query.

Events (new): `query-edited { value }` (the input observed typing), `query-written { value }` (the store: the
`defaultValue`, or an accepted proposal in an uncontrolled provider), `clear-pressed` (the clear button). Command (new):
`propose-query { value, reason }` with `reason` from `BrnFilterValueChangeReason`. Each new event gets a column in
`brn-select-transition-table.spec.ts`.

## 4. Keyboard and focus

All Base UI unless named. Our port of the key rules is `brnFilterKeyAction` (`libs/brain/core/pure/src/filter-keys.ts:81`),
already used by the menu; the select reuses it.

| Rule                                                                                                              | Source                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| The input takes focus on open, except for a touch or pen open that is not a screen reader press                   | `filter-root/SelectFilterPopup.tsx:38-41`                                                                      |
| Tab leaves the popup; Shift+Tab closes it and focuses the trigger                                                 | `filter-dropdown/utils/getFilterKeyAction.ts:53-55`, `filter-root/useSelectFilterKeyDown.ts:59-67`             |
| Enter activates the highlighted item, else does nothing (no form submit)                                          | `getFilterKeyAction.ts:57-59`, `useSelectFilterKeyDown.ts:52-58`                                               |
| Space acts on the highlighted item while the input is empty, else types                                           | `getFilterKeyAction.ts:70-72`                                                                                  |
| Characters type; no typeahead                                                                                     | `getFilterKeyAction.ts:74-76`, `useSelectFilterKeyDown.ts:36-43`                                               |
| Home and End move the caret while the input has text, else jump in the list once an item is highlighted           | `getFilterKeyAction.ts:79-81`                                                                                  |
| ArrowUp and ArrowDown move the highlight (`aria-activedescendant` on the input)                                   | `getFilterKeyAction.ts:86-89`, `useSelectFilterKeyDown.ts:44-51`                                               |
| A key with `which === 229` (IME) belongs to the input                                                             | `getFilterKeyAction.ts:50-52`                                                                                  |
| On the open trigger, ArrowUp/Down move focus to the input and move the highlight; typing moves focus to the input | `filter-root/useSelectFilterTriggerProps.ts:40-47`                                                             |
| A press on the popup background keeps focus on the input                                                          | `filter-dropdown/popup/useFilterDropdownPopup.ts:107-112`                                                      |
| Focus that lands on the popup moves on to the input                                                               | `useFilterDropdownPopup.ts:144-148`                                                                            |
| Typing on the closed trigger selects a matching item, as a plain select                                           | `useSelectFilterTriggerProps.ts:15` (comment); test `SelectFilterRoot.test.tsx` "typing on the closed trigger" |
| `autoHighlight` false lets Escape through; `'always'` keeps a pointer highlight when the pointer leaves           | `SelectFilterRoot.tsx:27-28`; what `allowEscape` does inside the root: not checked                             |
| The query goes back to `''` once the popup has finished closing (reason `popup-close`)                            | `SelectFilterProviderOptions.ts:35-37`                                                                         |

The model already has the switch for most of this: `context.filterable` turns off typeahead in the open popup
(`model/brn-select-typing.ts:30`), the alignment (`brn-select-derived.ts:213`), moving focus to an item
(`brn-select-highlight.ts:48`, `brn-select-press.ts:176`) and the press rule (`brn-select-press.ts:100`). Today
`brn-select-store.ts:163` hard-codes it to `false`.

## 5. Reused, not copied

- `brnFilterMatches`, `brnFilterMatched`, `brnFilterResultEmpty`, `brnFilterContains` (core/pure `filter-match.ts`).
- `brnFilterKeyAction` (core/pure `filter-keys.ts`), for the input keys (slice 2).
- `BrnFilterMatching`, `BrnFilterValueChangeReason`, `BrnFilterEntry` (core/pure).
- The provider's matching from `filter` and `locale` is the same few lines as `brn-menu-filter-provider.ts:51-58`.
  It moves into core as one function (`brnFilterMatchingOf(filter, locale)`) when the select needs it, and the menu
  uses it too (rule "one concept, one definition").
- Not reused: the combobox model. Its input is the trigger; in the select the input lives in the popup and the trigger
  stays a button.

## 6. 1.x users

1.x has no filter, so nothing changes for a 1.x select, and no migration row follows from this feature. The only
overlap: a 1.x app that put its own `<input>` in `hlm-select-content` keeps the 2.x behaviour of ngsel-28 (keys stay in
the field) until it adds `hlmSelectFilterProvider`. That needs no row in
`libs/cli/src/generators/healthcheck/migrations/select-1x.json`: the app changes nothing to keep its behaviour.

## 7. Slices

1. **Filter parts and filtering** (this session): provider, input, clear, empty; items and groups hidden; roles of
   trigger, popup, list and input; the input focused on open; errors for a part without a provider. Traces: sel-1, 2,
   8 to 19, ngsel-134, 135, 143 to 145.
2. Keys from the input: `brnFilterKeyAction`, highlight over the matched items only, Enter and Space, Shift+Tab, the
   trigger relay. sel-33 to 42, 552, 553, 529 to 532, 539, 540, ngsel-148 to 157, 51, 52.
3. Query lifecycle and controlled query: reset after close, `valueChangeDetails`, cancel. sel-7, 20, 21, 70 to 72,
   ngsel-139.
4. `autoHighlight`. sel-43 to 48, 525, 528.
5. Multiple, disabled, readOnly, forms. sel-25 to 32, 49, 50, 60 to 62, 73, 74, 526, 527, ngsel-79.
6. Focus and pointer: list focus, press inside the popup, drag, scroll arrows, closing animation, screen reader press.
   sel-3 to 6, 22 to 24, 51 to 59, 63 to 69, 75, 522 to 524, 533 to 538, ngsel-21 to 25, 136 to 138.
7. Owner: ngsel-140 to 142, 41, 43 (Base UI differs), ngsel-42, 44, 45 (dev warning).

## State

Slice log:

- Slice 1 done: 19 traces closed (sel-1, 2, 8 to 19, ngsel-134, 135, 143 to 145). `pnpm parity select`: 706 of 885
  (Base UI 446/558, ng-primitives 193/259). Story `Filterable` in `select-next.stories.ts`.
- Left to reach 797: 91 traces. Slices 2 to 6 hold 104 filter traces (30, 7, 8, 18, 41), so 797 needs 91 of
  them, or fewer with some of the 67 non-filter traces counted in section 1. Slice 7 (8) waits for the owner.

Explicit-state review of slice 1 (fresh agent, diff only): first verdict "changes needed".

- Fixed: the ratchet rule `overlay-true-events` (4 sends from outside the store's own handle). The provider's list of
  selects is gone, the controlled query is derived, and the parts send through their own store.
- Fixed: the filterable mode is one field, `BrnSelectStore.filterable`, read by the trigger, popup and group.
- Open for slice 3: a controlled query changed from outside does not reset the highlight yet (it needs an event
  that no directive observes today). `propose-query` emits two outputs in one step and reports no outcome event; this
  is the menu's pattern (`brn-menu-filter-provider.ts:118-135`), and the cancel flag is an `AbortController` there too.
- Open for slice 2: whether a group is hidden is derived in the group directive, not from the model's entries
  (`group: null` in `filterEntryOf`); the menu uses `brnFilterGroupHidden` from the model.

- Slice 2 done: 29 traces closed (sel-33 to 42, 526, 529 to 531, 539, 540, 553, ngsel-51, 52, 148 to 157).
  `pnpm parity select`: 735 of 885 (Base UI 463/558, ng-primitives 205/259). Keys from the input go through the core
  `brnFilterKeyAction`; the highlight moves over the shown items only, with the input between the last and the first
  (`loopFocus` and `allowEscape`); the input carries `aria-activedescendant` and Base UI's `data-highlighted` rule
  (`filter-dropdown/input/FilterDropdownInput.tsx:89`), which reads the model's `modality` and a new `inputFocused`.
  The open trigger relays arrows and typing to the input (command `focus-input`).
- Moved out of slice 2: sel-552 needs the provider's `autoHighlight: 'always'` (slice 4). sel-532 needs an engine
  change: the popover keeps a declined keyboard request (`openRequested`, `brn-popover-closed.ts:162`) and a later
  controlled open answers it with a keyboard highlight; Base UI drops the request one task later
  (`filter-dropdown/root/useKeyboardOpenReset.ts:27-35`). Reported, not worked around.
- Changed on main's test: `brn-select-typing.spec.ts` "is off in an open filterable popup" now expects `focus input`
  (the trigger relay, `select/filter-root/useSelectFilterTriggerProps.ts:118-120`); still no typeahead highlight.
- Left to reach 797: 62 traces. Slices 3 to 6 hold 74 (7, 8 + sel-552, 18 - sel-526, 41) plus sel-532 after the engine
  change; slice 7 (8) waits for the owner.
- Explicit-state review of slice 2 (fresh agent, diff only): "changes needed", no blocker. Open for slice 6: the runner
  finds the input with `querySelector('input[role="searchbox"]')` in the popup (`brn-select-store.ts`), which can
  pick an app's own searchbox; slice 6 registers the input as a focusable part of the model (Base UI's
  `focusOwnerRef`, used by `refocusOwner`) and the command carries it. Notes kept: the input-highlighted and scroll
  rules are compound checks on model fields; no table row has `inputFocused: true` and no column sends `composing`.
  Fixed: the relay reuses `brnSelectIsTypeaheadKey`.

- Slice 3 done: 7 traces closed (sel-20, 21, 54, 70, 71, 72, ngsel-139). `pnpm parity select`: 742 of 885 (Base UI
  469/558, ng-primitives 206/259). When the popup is hidden (`popup-hidden`, the end of `closing`), a filterable select
  with a non-empty query emits `propose-query { value: '', reason: 'popup-close' }`, as Base UI's
  `filter-dropdown/root/useFilterDropdownCloseQuery.ts:30-48`; an uncontrolled provider writes it back, a controlled one
  may keep its query (sel-72). The options a press lands on do not take focus (`mousedown` default prevented in a
  filterable select, Base UI `select/filter-root/SelectFilterItem.tsx:10-12,36`), so sel-54 moved here from slice 6.
  sel-20 and sel-72 passed before any slice 3 code (slice 1 covers them); sel-72 now guards the reset.
- Moved out of slice 3: sel-7 goes to slice 5 with sel-32 (the toggled-item highlight). It also needs a controlled
  query changed from outside to reset the highlight (`FilterDropdownRoot.tsx:172-180`), which needs an event that no
  directive observes today: the provider's `value` is another directive's input, and slice 1 dropped provider sends.
- Not done: a reopen that interrupts the exit does not settle the reset yet (`useFilterDropdownCloseQuery.ts:43-46`);
  that is slice 6 (sel-23, 24). The review's blocker (the reset shared a command list with
  `report-highlight`) is fixed, see the next entry.
- Left to reach 797: 55 traces.
- Outcome events (after the slice 3 review, at the owner's go-ahead): the runner reports `report-highlight` and
  `propose-query` as `highlight-reported` and `query-proposed { outcome: 'emitted' | 'failed' }`, also when the app
  code throws, and then rethrows (`brn-select-reported.ts`, the pattern of `brn-form-control-runner.ts:123-131`). The
  closed state has a required `queryReset: 'none' | 'after-highlight'`: when the popup is hidden with a highlight to
  report and a query to reset, step 1 reports the highlight only, and the model answers `highlight-reported` (either
  outcome) with the `propose-query`. The model ignores `query-proposed` in every state. Table: rows
  `closing/queried`, `closing/queried-lit`, `closed/reset-pending`; columns `popup-hidden/filterable`,
  `highlight-reported(/failed)`, `query-proposed(/failed)`. Still open: `propose-change` and the other app outputs of
  the select report no outcome; slice 1's `propose-query` note is settled by this change.
- Review of the outcome events (fresh agent, diff only): the hide step is fixed; verdict "changes needed" for an
  older shape that the new `closing/queried-lit` x `popup-opened` row shows: a reopen emits two `report-highlight`
  (un-highlight, then the new highlight) in one list, with the selection-guard timer and a focus behind them; the same
  shape is in `brn-select-highlight.ts:48,63` (`report-highlight` then `focus-popup` / `focus-item`). Not changed here:
  it touches every highlight path of the select and needs its own change (report first, answer `highlight-reported`
  with the rest). Note kept: from `closed/reset-pending`, a `popup-opened` queued by the app's own `itemHighlighted`
  handler drops the waiting reset (Base UI settles a pending reset on a reopen, `useFilterDropdownCloseQuery.ts:43-46`);
  to settle with the reopen work of slice 6.
- Highlight pattern fixed (owner's go-ahead): every step passes `brnSelectOutputsLast` (`model/brn-select-outputs.ts`)
  in `nextBrnSelectState`. It keeps only the last `report-highlight` of a step, as Base UI reports the committed
  highlight once (`select/root/SelectRoot.tsx:344-370`), and runs the commands that run app code (`report-highlight`,
  `propose-change`, `propose-query`) after the step's other commands. The runner reports all three
  (`highlight-reported`, `change-proposed`, `query-proposed`). The table spec checks every pair for at most one such
  command, placed last. 467 table entries changed: the same state and result, commands reordered; 14 reopen entries
  lost their first `lit none`. 16 older model specs had their expected command order updated the same way; no
  assertion removed. Behaviour seen by an app: a key activation now clicks the item before it proposes the value
  (Base UI commits inside the item's click, `select/item/SelectItem.tsx:129-155`); scroll and focus now come before
  `itemHighlighted`. Angular's `output().emit` already catches a listener's error and hands it to the `ErrorHandler`
  (`@angular/core/fesm2022/_resource-chunk.mjs:47-52`), so a throw reaches the runner only when that handler rethrows.
- Review of the highlight-pattern change (fresh agent, diff only): "pass". Its should-fix is done:
  `brnSelectOutputsLast` now throws when one step would end with two different app outputs (only repeated highlight
  reports are merged), with a spec in `brn-select-outputs.spec.ts`. Notes kept for parity: the app no longer sees the
  clear to none before a reopen's new highlight (Base UI reports once per commit, `SelectRoot.tsx:344-370`); on a key
  activation the app's own click listener on the item now runs before the value changes (Base UI's order between the
  app's listener and its commit: not checked).

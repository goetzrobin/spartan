# Handoff: `claude/helper39-combobox-ngp` (helper 39, ng-primitives combobox traces)

Branch from fork main `d7cda2c91`. Parity at start: 610 of 1,127 (ng-primitives 43/202). `AGENTS.md` wins over this file.

## Upstream sources read

- ng-primitives at the pin `9c4c57d`: cloned to the session scratchpad (sparse, `packages/ng-primitives/combobox`).
  The checkout in `~/Developer/spartan-popover-helm/tmp/refs/ng-primitives` is at `c6a35b3`, NOT the pin (no `combobox-list.test.ts`).
- Base UI at `37df60d`: `/private/tmp/claude-501/s/906889872880/scratchpad/upstream/base-ui` (another session's scratchpad).

## State (28 December)

New spec files in `libs/brain/combobox-next/src/lib`:

- `brn-combobox-ng-primitive-multiple.spec.ts`: ngcbx-123 to 133 (disabled, multiple, option, input, portal).
- `brn-combobox-ng-select-all.spec.ts`: ngcbx-134 to 142. 135, 136, 137, 139, 140, 141, 142 are RECORDED DIFFERENCES:
  an item with the value `all` is a plain item. Base UI `root/AriaCombobox.tsx:928-939` toggles only the pressed item's value.
  ng-primitives `combobox/combobox.ts:428-441` selects every visible option.
- `brn-combobox-ng-popup-controls.spec.ts`: ngcbx-27 to 45. The "text field" is the `brnComboboxInput` inside the popup.
  ngcbx-32 is a RECORDED DIFFERENCE: a plain field with a text role keeps its keys; only the Input handles arrows
  (Base UI `input/ComboboxInput.tsx:297`, `root/AriaCombobox.tsx:1481`). ng-primitives `utils.ts` `leavesKeyToList` hands them to the list.

Library change: `brn-combobox-popup-press.ts` (new) and `brn-combobox-popup.ts`. A mouse press in the popup now lets these
take focus: a select, a link, media with controls, editable content, a custom widget with a `tabindex` other than -1, and a
field in a shadow root. Before, only `input` and `textarea` did. Buttons, options and `tabindex="-1"` still keep focus on the input.
Seen red before the change: ngcbx-39 to 44 (run 3). Base UI's popup prevents no mousedown (`popup/ComboboxPopup.tsx`), so this moves toward Base UI.

Proof that each test can fail: three runs with disjoint mutations (28 December), each named in the trace note.
ngcbx-39 to 44 were red before the fix. ngcbx-31: only "Enter no longer picks" was shown; a mutation that only ignores a
prevented keydown was not run alone.

Parity after groups 1 and 2: 649 of 1,127 (ng-primitives 82/202). Trace file and baseline are updated.

## Not done

- Group 3 (`Edge Cases`, ngcbx-157 to 197): upstream read, no code. Likely portable: 177 to 182 (openChange), 189 to 195
  (ArrowUp, spy on `scrollIntoView`). Need a decision: 161 to 171 (combobox without an input: ng-primitives makes the root
  focusable, ours has the trigger), 172 to 176 (`activated` output), 183 to 184 (inside a dialog), 185 to 187.
  Skip: virtual lists (157 to 160, 196, 197), `container` (188).
- The explicit-state review of the diff (the lead opens the pull request).

## Questions for the lead

1. Seven select-all traces are closed as recorded differences (above). Accept, or leave them open as `missing feature`?
2. The popup press rule is a behaviour change of 2.x (not of 1.x). No migration row written. Confirm that none is needed.

## Gotchas

- Run vitest from the repo root only, with `NODE_OPTIONS=--max-old-space-size=6000`. `pnpm exec` inside `libs/brain`
  installs a second `node_modules` there (Angular 22) and every spec then fails at import. Remove `libs/brain/node_modules`,
  `libs/brain/pnpm-lock.yaml` and `node_modules/.vitest/brain` if that happens.
- The first vitest start in a new worktree needs about 5 minutes; later starts about 90 seconds.

## Select all (30 December): source findings

Main merged (`cec6bdc9`, merge commit). The baseline conflict was resolved by recounting: `pnpm parity combobox`
gives 683 of 1,127 on the merged tree (Base UI 549/843, ng-primitives 82/202, 1.x 36/61, own 16/21).

Sources read in this session: ng-primitives at `9c4c57de`, Base UI at `37df60d92`, WAI-ARIA editor's draft
(`w3c/aria` `index.html` at `7c55383`, 16 December 2026; w3.org did not resolve from the session).

(a) Default scope with a filter text: DECIDED by source, the filtered items only.

- ng-primitives `combobox/src/combobox/combobox.ts:434-441`: "Get currently visible regular options (respects
  filtering)", scope is `sortedOptions()` (line 228), the options that are rendered.
- ng-primitives `combobox/tests/combobox-primitive.test.ts:1142-1167`: after typing `Berr`, a press on Select All
  gives `['Elderberry']`.
- Base UI has no select all: no `selectAll`, `select all` or `aria-checked` in `packages/react/src/combobox`.
  `root/AriaCombobox.tsx:928-939` toggles only the pressed item's value. So Base UI does not decide; ng-primitives does.
- In our combobox "visible" means `BrnComboboxStore.visible(item)` (filtered by the combobox's own filter or rendered
  by the app), the same rule.

(b) Role and ARIA state of the row: NOT decided by source; the OWNER chose option 1 (30 December, relayed by the lead).
The lead also cited Base UI `item/ComboboxItem.tsx:156-157` and ng-primitives `combobox-option/combobox-option.ts:24,27,
112-122` on their main (the `all` option is `role="option"`, `aria-selected` only when all are selected, no mixed state).
At the pins read here the Base UI lines are 163-164.

- Base UI item: `role: 'option'`, `aria-selected` (`item/ComboboxItem.tsx:163-164`). Our item does the same.
- ARIA `option` supports `aria-checked` and `aria-selected` (`index.html` 7201, list after line 7280).
- ARIA `aria-checked`: "the mixed value is supported by certain tri-state inputs such as a checkbox or
  menuitemcheckbox" (12709); "not supported on radio, menuitemradio, switch" (12712); value table: "a mixed mode value
  for a tri-state checkbox or menuitemcheckbox" (12769). `option` is neither listed nor excluded.
- ARIA `option`: in a multi-select listbox use "Either aria-selected or aria-checked on all options" (7231), and
  "Authors SHOULD NOT specify both aria-selected and aria-checked on option elements contained by the same listbox"
  (7236).
- Option 1: `role="option"`, `aria-selected="true"` only when all in scope are selected, `false` otherwise; the mixed
  state only as `data-state="mixed"` / `data-indeterminate` for styling. Follows 7231 and 7236; a screen reader never
  hears "mixed".
- Option 2: `role="option"` with `aria-checked="true|false|mixed"` and no `aria-selected` on the row. Exposes mixed,
  but mixes aria-checked on one option with aria-selected on the others (against 7236), and mixed on `option` is not
  named by the spec.

## What was built (select all)

- Brain `brnComboboxSelectAll` (`brn-combobox-select-all.ts`): a row in the list, `role="option"`, `tabindex="-1"`,
  `aria-selected="true"` only when every item in scope is selected; `data-state="checked|mixed|unchecked"`,
  `data-selected` (checked), `data-indeterminate` (mixed), `data-highlighted`, `data-disabled`. Inputs `[of]`
  (`(value) => boolean`, typed `(value: never) => boolean` like `isItemEqualToValue`), `label`, `disabled`, `id`.
  Exported `state()` and `checked()`. `brnComboboxSelectAllIndicator`: `aria-hidden`, shown while mixed or checked
  (or `keepMounted`), with the same data attributes.
- Model: no new event, no new state kind. `BrnComboboxEntry` gets `role: { kind: 'item' } | { kind: 'select-all';
includes }`. A press is the existing `item-pressed`; `brnComboboxItemPressed` asks `brnComboboxSelectAllToggled`
  (`model/brn-combobox-select-all.ts`). Scope = rendered entries (after filter and limit) with role item, not disabled,
  `includes(value)`. The state is derived (`brnComboboxSelectAllState`), never stored. Single mode and an empty scope:
  the press changes nothing. Values outside the scope keep their place.
- The row is never passed to the filter (`brnComboboxMatched` matches item entries only). While a filter text is
  active it is shown only if some item matched; without a filter text it is always shown. It is not counted for
  `data-empty`, for the selected keys (highlight on open) or for the hidden input autofill lookup.
- `BrnComboboxItemRef` gets `role()`; `BrnComboboxItem` and `BrnAutocompleteItem` return `BRN_COMBOBOX_ITEM_ROLE`.
- Helm `hlmComboboxSelectAll` (item classes, `data-slot="combobox-select-all"`, exposes `state`) and
  `hlmComboboxSelectAllIndicator` (item indicator classes). Story `Combobox Next / Select All`; story report regenerated.
- Part lists: `BrnComboboxSelectAll` in `PLACES` of `brn-default-button-type-parts.spec.ts`; its name pattern `PRESSED`
  gained `SelectAll` (without it the spec does not see the part at all). CLI `TYPED_IN_2_ONLY` gained
  `brnComboboxSelectAll` and `hlmComboboxSelectAll`.
- Tests: `brn-combobox-select-all.spec.ts` (13, red first: 11 of 12 failed before the code), `hlm-combobox-select-all.spec.ts` (2).
  They carry no trace ids, so the parity count is unchanged. Pure model rows: `model/brn-combobox-select-all.spec.ts`
  (press on a select-all entry for single, multiple none/some/all, a disabled item chosen, `[of]`, a filter text, no
  item, only disabled items; the derived state; the shown rows and `data-empty`).
- Rule for the row (`brnComboboxSelectAllShown`, `model/brn-combobox-query.ts`): hidden only while a filter text leaves
  no item; without a filter text it is shown, also with no item (ng-primitives `combobox-primitive.test.ts:1217`).

## Explicit-state review (fresh agent, diff only, 30 December)

Verdict: changes needed, no blockers. Ratchet: no count above its baseline.

1. Should fix: no pure rows for `item-pressed` on a select-all entry. Fixed: `model/brn-combobox-select-all.spec.ts`.
2. Should fix: the row's visibility was decided in the `matched` branch only. Fixed: one rule, `brnComboboxSelectAllShown`.
3. Note: `[of]` is an app predicate called in the model, like `isItemEqualToValue`; the `(value: never)` input is cast
   to `(value: unknown) => boolean`, the same as `brnComboboxEqualityOf`. Left as is: `[of]` must be pure in the value.
4. Note: `'checked' | 'mixed' | 'unchecked'` is a second tri-state spelling beside checkbox-next's
   `BrnCheckboxDataState` (`'indeterminate'`). Not changed; for the owner: share one union in `brain/core/pure`, or keep.
5. Note: the label falls back to `textContent`, the same as `BrnComboboxItem`.

## Select-all traces ngcbx-134 to 142 (owner: test `brnComboboxSelectAll` with `[of]`, 31 December)

`brn-combobox-ng-select-all.spec.ts` now ports each test onto `brnComboboxSelectAll [of]="isOption"` with the
ng-primitives assertions. The "differs, Base UI wins" notes are gone. Two notes stay as plain text: 136 (ng-primitives
sets `[]`, ours clears the scope) and 140 (ng-primitives replaces the value, ours keeps values outside the scope).
Proof, one mutation each (31 December), failing tests in brackets: no add on a press [135 139 140]; no clear [136];
never checked [136 137]; checked as soon as one is selected [138]; single-mode guard removed [141]; an empty scope
counts as checked [142]; no `role="option"` on the row [134 142].

## Open

Combobox after the select-all work: `pnpm parity combobox` 683 of 1,127 (unchanged; the new tests carry no ids).
`pnpm check:primitive combobox-next` passed (brain 4,790 tests, helm 91, ratchet ok).

- `limit`: the row counts as one of the rendered rows, so `limit` shows one item less. Not decided.

## The 120 open ng-primitives traces against the Base UI direction (31 December)

Read at Base UI `37df60d92`. Combobox needs 332 more traces for 1,015. Open: Base UI 294, 1.x 25, own 5 = 324, so
at least 8 ng-primitives traces must close even if every other one does. A trace that conflicts still closes, with a
test of the Base UI behaviour and a recorded difference (as ngcbx-32 did).

- Conflicts with Base UI, record as a difference (29): ngcbx-6 to 10 (the dropdown becomes the listbox without a list;
  Base UI's popup is `presentation` or `dialog`, `popup/ComboboxPopup.tsx:84`, the list is always the listbox,
  `list/ComboboxList.tsx:70`); 97 (`aria-multiselectable="false"`; Base UI sets it only when multiple, `:71`); 61
  (`activeDescendantManager` API; Base UI has `onItemHighlighted`); 161 to 171 and 186, 187 (a combobox without an
  input, the root takes focus; Base UI focuses the trigger, with the input inside the popup); 172 to 176 (`activated`
  output; Base UI has none); 69 (selects the input text on programmatic focus; `input/ComboboxInput.tsx` never calls
  `select()`); 120 to 122 (`data-focus-visible` on options; no focus-visible in `packages/react/src/combobox`).
- Virtualization, the API conflicts (20): 143 to 160, 196, 197 use `allOptions` and a custom scroll function. Base UI
  has `virtualized` (`root/AriaCombobox.tsx:133`, `:1915`) and an item `index`. Build Base UI's form first (its open
  traces `prop: index`, `virtualized with/without explicit index`), then port the ng-primitives traces whose behaviour
  maps, and record the rest as differences.
- Same behaviour as an open Base UI trace, close together (42): 102, 104 to 107 (reopening during the close
  animation); 177 to 182 (`popupConformanceTests › prop: onOpenChange`); 183, 184 (`dialog pattern`); 113, 115, 118;
  56, 59, 60, 62, 63, 64, 67, 68, 70, 72; 65 (CSS variables: Base UI's names `--available-height` etc.); 188
  (Base UI `portal/ComboboxPortal.tsx:49` has `container`); 189 to 195 (ArrowUp); 1 to 5 and 46 (the list is the
  listbox already); 185 (`data-invalid`, with the Field traces).
- Angular only, no conflict (8): 198 to 204 (Signal Forms; `select-next` ports the same suite,
  `brn-select-ng-primitives-signal-forms.spec.ts`); 71 (a `readonly` input; Base UI `readOnly`,
  `input/ComboboxInput.tsx:161`).
- Presses and keys on other content in the popup (21): 11 to 26, 75 to 82. Compatible: Base UI's popup prevents no
  mousedown and Escape closes from anywhere (`useDismiss`, `root/AriaCombobox.tsx:1402`). Tab (22, 23) depends on
  `FloatingFocusManager` with `modal = !inputInsidePopup || modal` (`popup/ComboboxPopup.tsx:114-123`): not checked yet.

## Overlapping ng-primitives traces, first pass (31 December)

Parity 683 to 713. Thirty ng-primitives traces now have a test of the rewrite: 56, 59, 60, 63, 64, 67, 68, 70, 72,
102, 104, 106, 107, 113, 118, 177 to 184, 189 to 195. New spec files: `brn-combobox-ng-open-change`, `-ng-dialog`,
`-ng-arrow-up`, `-ng-composition-input`, `-ng-state-api`, `-ng-reopen`, `-ng-filter-nav`; three tests added to
`-ng-composition`.

- Fix: the trigger now points `aria-controls` at the list while open with the input outside the popup, as Base UI's
  `trigger/ComboboxTrigger.tsx:94-100` does (it was `null`). Red test: ngcbx-68.
- Recorded differences, Base UI wins, each tested the Base UI way: 59 (arrows stop on disabled items, `cbx-809`),
  60 and 104 (no imperative open; `[open]` changes emit nothing), 113 (typing drops the highlight), 118 (`loopFocus`
  escapes to the input first), 181 (no emit on destroy, as popover `ngp-24` and select `ngsel-132`).
- Not a bug, checked: after a mousedown on the trigger the popup stays mounted once closed. Base UI does the same
  (sticky `forceMounted`, `root/AriaCombobox.tsx:626-632`, `portal/ComboboxPortal.tsx:24-27`).
- Stale notes corrected: 64, 104 to 107, 189, 190, 193 described behaviour the rewrite no longer has; 113 and 118
  cited Base UI lines that moved (`:1140-1160`, `:1387`).
- Still open in these groups: 61, 62, 105 (imperative highlight and open, which Base UI does not have), 115
  (drives `activeDescendantManager`), 65, 188, 1 to 5, 46, 185.

## Base UI traces, outside press (1 January)

- Fix: the combobox passed the popover's drag policy for outside presses (`mouse: 'intentional', touch: 'drag'`).
  Base UI's combobox uses `{ mouse: 'sloppy', touch: 'intentional' }` (`root/AriaCombobox.tsx:1402-1410`). New
  policy `brnSloppyMouseOutsidePress` in `popover-next/src/lib/model/brn-overlay-press-policy.ts`, used by the
  combobox store. Red tests: cbx-879, cbx-892 (`scrolls`). Closed: 874, 879, 892.
- Base UI's autocomplete is built on the same `AriaCombobox` (`autocomplete/root/AutocompleteRoot.tsx:3`, `:107`)
  and so has the same policy. At the owner's word, `autocomplete-next` now passes `brnSloppyMouseOutsidePress` too
  (`brn-autocomplete-store.ts:141`). Red test first: `brn-autocomplete-outside-press.spec.ts` (3 tests, no trace:
  autocomplete's parity file has no dismiss-suite traces).
- cbx-869 stays open: one of its two cases needs the engine to keep a composition pending after its end (the same
  engine question as select's).
- cbx-880 to cbx-890 are still the owner's decision (`combobox-traces.md`, the note above cbx-864's section): Base UI
  runs them only when `mouse` is not `sloppy`, so never for the combobox.

## Base UI traces, useFilter (1 January)

- New public function `brnComboboxFilter(options)` (`combobox-next/src/lib/brn-combobox-text-filter.ts`), Base UI's
  `useComboboxFilter` without the hook: no `use*` names in Angular (the owner's call). Closed: cbx-654 to 656.
- Audit of `use*` names across `libs/brain/*-next`, `libs/helm/*-next` and `libs/brain/core`: no hook-style export.
  The only `use*` identifiers are Angular provider keys (`useExisting`, `useFactory`, `useValue`), the tooltip setting
  `useTextContent` (a boolean), `Intl`'s `useGrouping` and a `useListNavigation` in a reference to Base UI.
- Open, not changed: the combobox's built-in filter (`BRN_COMBOBOX_COLLATOR`, `brn-combobox-matching.ts:14`) has no
  `ignorePunctuation`, while Base UI's default filter does (`root/AriaCombobox.tsx:160` calls `useCoreFilter`, which
  is `getFilter` with `ignorePunctuation: true`). A query "dr who" matches "Dr. Who" in Base UI, not in ours.

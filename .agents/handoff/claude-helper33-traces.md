# Handoff: `claude/helper33-traces`

Continue from here. The long notes are in `helper33-combobox.md`, all reviews unedited in `helper33-combobox-reviews.md`,
parked red tests in `helper33-combobox-tests/`. `AGENTS.md` wins over all of them.

Stack: `claude/combobox-invalid` (PR 231) -> `claude/helper33-combobox` -> `claude/helper33-input-group` -> this branch.
Main `a7ea5c2da` is merged in. It cannot land before PR 231 and the input group.

## Gates

- Last FULL gate (static, all suites, build, tools, stories against main): `1ef91581c`, green.
- Main `482e2bdd0` is merged in (`bc5ca100a`). There, all 67 tests of the specs that touch `scrollIntoView` or `scrollTop` are green, so the
  scroll that waits for the render broke none of them.
- Every later commit: its own specs, the model tables, light and ratchet stages. The section "Log" names what ran.
- NOT RUN since `1ef91581c`: the whole suites of combobox and autocomplete, the drawer's combobox spec, the build and the stories.

## Done (combobox parity 523 -> 610 of 1,127)

- Dismissal suite, 16 traces, and `ignoresAdded` for combobox and autocomplete.
- List suite, 39 traces, no library change. Popup, positioner, focus and portal suites, 23 traces, with two fixes: Tab on the
  trigger goes into the open popup, and the list takes an `id` (so the row `list-id` of PR 231 is removed again here; say so in the
  pull request body). Status and tall list, 2 traces.
- Scroll reset while typing, 7 traces (`db0a8ef33`, `8d883856f`, `5a6a99574`). 120 cells of the transition table changed, each only
  by `reset scroll`. The store has 299 lines: split it before the next change.

## Review verdicts

- Dismissal, autocomplete `ignoresAdded`, list suite, the Shift+Tab fix `1ef91581c`: pass.
- `f70da6cfe`: changes needed, fixed in `1ef91581c`. `db0a8ef33`: changes needed, fixed in `8d883856f`.
- `8d883856f`: changes needed. Tests, migration text and titles are fixed in `5a6a99574`. OPEN for the lead: the reviewer wants the
  scroll that waits for the render as a field of the model. My view: not needed, because the callback asks the live model whether
  the item is still highlighted. `5a6a99574` has had no review.

## Half done or waiting

- FILTER HELPER: built on `claude/helper33-filters`, see its handoff. The design was:
  - core/pure `filter-match.ts`: `brnFilterTests(collator)` returns `{ contains, startsWith, endsWith }`, and one constant holds the
    collator defaults `usage: 'search', sensitivity: 'base', ignorePunctuation: true` (today written twice, without punctuation:
    `brn-combobox-matching.ts:14`, `brn-autocomplete.ts:65`).
  - combobox-next `brnComboboxFilters(options?)`, autocomplete-next `brnAutocompleteFilters(options?)`: plain functions, no cache. Each
    function is `(item, query, itemToString?) => boolean`, so it binds to `[filter]`. Combobox adds `selected?: () => unknown`:
    `contains` lets every item through while the query equals the label of that value (trimmed, same length). Leave it out for
    multiple mode and note that in cbx-656.
  - Red test first: "t shirt" finds "T-Shirt". List every existing assertion that changes. Put the changed default first in the body.
    Correct the row `sym-filters`. Docs: with `[locale]` and a filter of its own, the locale of the filter counts.
  - Closes cbx-654, 655, 656, and probably cbx-190. Own branch on top of this one.
- CHIPS (cbx-8, 9, 14, 15, 16, 28): a press on a chip closes the popup. helper30 adds
  `parts.registerInside(element, 'press' | 'press-and-focus')`. Then register the chips container and the clear button with `'press'`.
  Red test: `helper33-combobox-tests/brn-combobox-chip-press.spec.ts`.
- INPUT GROUP FOCUS: Base UI 1.10.0, run in Chromium, closes the popup with `focus-out` when the focus moves from the input to another
  control in the group (Tab, a press, `focus()` on an app button, `focus()` on the trigger). By reading, ours stays open. After
  helper30's commit: change the group to `'press'`, with these four scenes as red tests.
- `helper33-combobox-tests/brn-combobox-kept-open-tab.spec.ts` is taken over by helper35 (`claude/helper35-tab-out`): do not add it twice.
- cbx-869 (engine), cbx-874 (`triggerId` is null when the input opens), cbx-893 (screen reader press), cbx-507 (needs `inline`), and
  the `finalFocus` input on the root (cbx-894, 895, 897 to 901, 904 to 906), after helper30's final focus unit is on main.
- After this branch is on main, helper31 uses `brnComboboxScrollerOf` and `BrnComboboxPartsRegistry` for autocomplete.

## Open decisions (owner, through the lead)

- ANSWERED by the owner: the two folders in the parity specs are accepted (they land with PR 231).
- ANSWERED by the owner: two options that bring 1.x keys back, both off by default. Built for combobox, see the log.
- Thirteen traces that upstream never runs for a combobox; they stay plain gaps until the owner decides:
  cbx-880 to cbx-890 (popupDismissConformanceTests.tsx:602-613, the `else` of `mouse === 'sloppy'`; ComboboxRoot.test.tsx:279-283
  passes `sloppy`), cbx-861 (`skipIf(combobox)`, popupConformanceTests.tsx:541), cbx-862 (`skipIf(!modal)`, :553).
- cbx-917 and cbx-919 (portalConformanceTests.tsx:248 and :287): closed as react-only for select, open here.

## Log after the owner said to go on (23 December, from 10:45 UTC)

- Options `skipDisabledItems` and `jumpKeys` on the combobox root, in `provideBrnComboboxConfig` and `provideHlmComboboxConfig`. Shared
  `brnListPageIndex` in core/pure. New model file `brn-combobox-move.ts`; 186 new table cells (6 key columns, 31 rows). Rows
  `disabled-options-highlight` and `home-end-page-keys` name them. Ran: 3,812 brain tests (keys spec, model, config, core list), 46 helm,
  tools. Autocomplete needs the same two inputs: offered to helper31.

- Whole suites at `9dd050c51`: combobox 4,503, autocomplete with core/pure and the drawer's combobox spec 4,049, helm 64, all green.
- Review of the options: changes needed, no wrong behaviour found, tests that could not fail. Fixed: five new key columns (page up, and
  the jump keys with Shift, while composing, disabled and read-only), seven table files split, `brn-combobox-skip-disabled.spec.ts` for
  the arrows next to a disabled item, both config specs read the two options, stronger browser tests. Mutations turn each of them red.
- Decided and kept: a page key from a hovered disabled option goes to the nearest enabled option, also when that is the other way. A
  jump key while an async list loads ends the wait for the opening highlight, as an arrow key does. Paging counts the rendered options.
- `ngcbx-59` can probably be closed with `skipDisabledItems`: read the upstream test first.
- The filter helper is on `claude/helper33-filters`, on top of this branch.

## Next three steps

1. Run the full suites, build, tools and stories on this branch, beginning with every combobox spec that spies on `scrollIntoView`.
2. Land PR 231, then the input group, then merge main here and gate again.
3. Finish `claude/helper33-filters`.

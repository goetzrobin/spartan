# Command traces

Sources, each test listed once:

- Base UI, commit c89b313, has no command component. Its combobox and autocomplete are other primitives.
- ng-primitives, commit 9c4c57d, has no command component. Its `listbox` and `combobox` are other primitives with their own selection model; they are not inventoried here.
- shadcn third-party lib cmdk 1.1.1, commit dd2250e (github.com/pacocoursey/cmdk). Ids `cmdk-<n>`: its 41 Playwright tests in `test/*.test.ts`, run against the pages in `test/pages`. It is the scored reference of the Command row.
- 1.x tests of the command, commit 1018df53. Ids `old-cmd-<n>`, in the last part.

Our own traces list our own behaviour (`libs/brain/command`, `libs/helm/command`), ids `cmd-<n>`, from what the code does today. `brnCommand` holds a search signal and a CDK `ActiveDescendantKeyManager`; `brnCommandInput` is a combobox that filters the items and moves the active item; `brnCommandItem` is an option button.

## command-next: inventory and design

The rewrite is `libs/brain/command-next` and `libs/helm/command-next`, beside the untouched 1.x `libs/brain/command` and `libs/helm/command`. `specs.json` next to this file adds their spec directories and `apps/ui-e2e/src/command-next`, so a test of the rewrite that carries a `cmdk-<n>`, `cmd-<n>` or `old-cmd-<n>` tag scores here. Base UI has no command; cmdk 1.1.1 is the spec after it, then the 1.x tests.

Parts, with the cmdk and shadcn names they stand for:

- `brnCommand` (root, cmdk `Command`, `data-slot="command"`): owns both programs, the `search` input, `searchChange` and `searchChangeDetails`, `value` (the highlighted item, cmdk `value`), `valueChange` and `valueChangeDetails`, `filter`, `score`, `normalizeQuery`, `loop`, `vimBindings`, `disabled`, and the forms binding of the search (the 1.x root was a `ControlValueAccessor` of the search).
- `brnCommandInput` (cmdk `Command.Input`): a native `<input>` with `role="combobox"`, `aria-controls` the list and `aria-activedescendant` the highlighted item. DOM focus stays here; items are never focused.
- `brnCommandList` (`Command.List`, `role="listbox"`), `brnCommandEmpty` (`Command.Empty`, shown when no item matches), `brnCommandGroup` (`Command.Group`, `role="group"`, hidden when none of its items matches unless `forceMount`), `brnCommandGroupLabel` (the cmdk group heading), `brnCommandItem` (`Command.Item`, `role="option"`, `value` or its text content, `keywords`, `disabled`, `forceMount`, `selected` and `selectedDetails`), `brnCommandSeparator` (`Command.Separator`, hidden while a query filters, unless `alwaysRender`), `brnCommandLoading` (`Command.Loading`, `role="progressbar"`). The shortcut is a helm part only (shadcn `CommandShortcut`, a styled `<span>`).
- Dialog: `hlm-command-dialog` in helm composes `libs/helm/dialog-next` (shadcn `CommandDialog`); brain has no dialog part, as cmdk's `Command.Dialog` is Radix dialog plus the root.

State and engines:

- The list itself is `BrnFilterProgram` from `libs/brain/filter-next`, started open (inline): the registered items and groups, the raw search, the matching, the result and the highlight. The highlight is decided in the same `update` that takes the search (`value-changed`, cause `query`, `autoHighlight: 'always'`), so an Enter that follows the typed query in the same task acts on the item that matches it. The 1.x root moved the active item in an `effect`, after change detection, so a zoneless app selected the stale item.
- The command model (`libs/brain/command-next/src/lib/model`) holds what is the command's own: whether it is enabled, disabled by its input or by a form, or destroyed; the forms listeners; and the cmdk key map. Its events are the key presses on the input, the presses on items, the search proposals of the list (accepted at once and reported with their reason), the written search (input or form) and the disabled changes. Its commands tell the list to move or highlight, report a search change, report a selection, call the forms listeners.
- Nothing comes from `composite-next`: it moves DOM focus between items (roving tab stop), the command keeps DOM focus on its input and only points at the highlighted item.
- Item identity is its value string (cmdk's identity too); an item without a `value` takes its trimmed text content once rendered.

Owner decision, word for word: "sounds good. maybe also make it configurable like with the predicate. and yeah home/end like baseui". Applied:

- Matching is a passed-in predicate (`filter`: value, search and keywords to a boolean, the default a case-insensitive contains on the value or a keyword), a scorer (`score`: value, search and keywords to a number, cmdk's `filter` shape, which ranks the matches), or off (`filter` set to `false`, cmdk `shouldFilter={false}`).
- The search is normalized by a replaceable `normalizeQuery` (default: trim) before it is matched. filter-next hard-coded the trim; it now takes the function from its context (engine commit).
- Home and End edit the text of the input, as in Base UI's combobox input: they never move the highlight (cmdk and 1.x jumped to the first and last item; a breaking change with its migration row).

Needed from filter-next and added there as engine commits with their table rows: the replaceable `normalizeQuery`, keywords passed to a predicate, a group that stays shown (`forceMount`), and program methods for the input, the items and the groups.

Open for the owner, not decided here:

- cmdk ranks by its fuzzy `command-score` and sorts by default; 1.x keeps the order and matches a case-insensitive substring. The rewrite keeps the 1.x default and offers ranking through `score`.
- cmdk does not wrap the arrows by default (`loop` false); 1.x wraps. The rewrite wraps by default (`loop` true), as 1.x and Base UI's `loopFocus`.
- cmdk unmounts filtered items; 1.x and the rewrite keep them in the DOM and hide them (`hidden`).
- Whether a future combobox-next or autocomplete-next shares this model: both would sit on the same `BrnFilterProgram`; only the key map, the selection and the popup differ.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour and no test proves it. The missing test follows.
- **missing feature**: cmdk has an API or behaviour we do not have.
- **not applicable** and **react-only**: the test is about React, or about a part of cmdk's design that ours does not have. The reason follows.

On a third-party trace, **covered** names the test of ours that proves it, but that test does not carry the id as a tag yet: the inventory was added without touching any test. Until someone adds the tag, the tool counts the trace open and prints a drift warning for it.

Every test here runs in a browser, so the layer is always `browser`.

Spec files: `hlm-command-dialog.spec.ts` in `libs/helm/command/src/lib`, and the e2e specs in `apps/ui-e2e/src/command`. The two long e2e titles are shortened here to their first line.

# cmdk tests

The Playwright tests of cmdk 1.1.1 (`test/*.test.ts`), file by file. Each runs a page of `test/pages` in a browser, so the layer is `browser`.

## test/basic.test.ts

### basic behavior

1. `cmdk-1` **input props are forwarded** (browser; not applicable)
   brnCommandInput is a directive on the consumer's own native <input>, so attributes such as placeholder are on the element directly; there is no props-forwarding layer to test.
2. `cmdk-2` **item value is derived from textContent** (browser; missing feature)
   BrnCommandItem.value is input.required; an item value is never derived from its text content.
3. `cmdk-3` **item value prop is preferred over textContent** (browser; gap)
   Reading: BrnCommandItem binds data-value to its value input, independent of its text. No test asserts data-value.
4. `cmdk-4` **item onSelect is called on click** (browser; gap)
   Reading: BrnCommandItem.onClick emits the `selected` output (HlmCommandItem forwards it). No test checks that the output fires on click.
5. `cmdk-5` **first item is selected by default** (browser; covered)
   apps/ui-e2e/src/command/command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing Typing BIL, should show and select only billing Typing ca should show calendar and calculator and select calendar because it comes first Typing CA should show calendar and calculator and select calendar because it comes first Click on billing should select billing [cmd-1, cmd-2, cmd-3, cmd-4]". (title whitespace and line breaks collapsed) Calendar is aria-selected before any typing.
6. `cmdk-6` **first item is selected when search changes** (browser; covered)
   apps/ui-e2e/src/command/command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing Typing BIL, should show and select only billing Typing ca should show calendar and calculator and select calendar because it comes first Typing CA should show calendar and calculator and select calendar because it comes first Click on billing should select billing [cmd-1, cmd-2, cmd-3, cmd-4]". (title whitespace and line breaks collapsed) Typing bil filters calendar out and selects billing. Ours only resets to the first item when the active one is hidden or the search is cleared; cmdk always picks the first match.
7. `cmdk-7` **items filter when searching** (browser; covered)
   apps/ui-e2e/src/command/command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing Typing BIL, should show and select only billing Typing ca should show calendar and calculator and select calendar because it comes first Typing CA should show calendar and calculator and select calendar because it comes first Click on billing should select billing [cmd-1, cmd-2, cmd-3, cmd-4]". (title whitespace and line breaks collapsed) Ours keeps non-matching items in the DOM with data-hidden (helm hides them) instead of unmounting them.
8. `cmdk-8` **items filter when searching by keywords** (browser; missing feature)
   Items have no keywords input; the filter only sees the item value.
9. `cmdk-9` **empty component renders when there are no results** (browser; gap)
   Reading: *brnCommandEmpty renders its template when no item is visible (cmd-9). No test.
10. `cmdk-10` **className is applied to each part** (browser; not applicable)
    React className forwarding per part; in Angular the consumer's class attribute stays on its own host elements and helm merges classes, nothing to forward.

## test/dialog.test.ts

### dialog

11. `cmdk-11` **dialog renders in portal** (browser; covered)
    libs/helm/command/src/lib/hlm-command-dialog.spec.ts: "emits closed once the dialog has closed [cmd-16]". Asserts the dialog panel is in the CDK overlay (.cdk-overlay-pane) when open; the backdrop is not asserted.

## test/group.test.ts

### group

12. `cmdk-12` **groups are shown/hidden based on item matches** (browser; gap)
    Reading: BrnCommandGroup sets data-hidden when none of its items is visible (cmd-8). No test.
13. `cmdk-13` **group can be progressively rendered** (browser; gap)
    Reading: groups and items read via contentChildren, so a group added while searching is filtered against the current search. No test.
14. `cmdk-14` **mounted group still rendered with filter using forceMount** (browser; missing feature)
    No forceMount on BrnCommandGroup; a group is always hidden when no item matches.

## test/item.test.ts

### item

15. `cmdk-15` **mounted item matches search** (browser; gap)
    Reading: BrnCommandItem.visible is computed from the current search, so an item added later is filtered immediately. No test (cmd-15 covers a different dynamic-items case).
16. `cmdk-16` **mounted item does not match search** (browser; gap)
    Reading: a newly added non-matching item gets data-hidden from the computed visible(). No test.
17. `cmdk-17` **unmount item that is selected** (browser; missing feature)
    Reading: when the active item is destroyed, CDK ListKeyManager keeps the stale active item and brnCommand only re-picks the first item on search change, so no remaining item becomes active.
18. `cmdk-18` **unmount item that is the only result** (browser; gap)
    Reading: removing the only item leaves no brnCommandItem and *brnCommandEmpty shows. No test.
19. `cmdk-19` **mount item that is the only result** (browser; gap)
    Reading: BrnCommandEmpty clears its view once an item becomes visible via contentChildren. No test.
20. `cmdk-20` **selected does not change when mounting new items** (browser; gap)
    Reading: CDK ListKeyManager keeps the same active item and only updates its index when items are added. No test.
21. `cmdk-21` **mounted item still rendered with filter usingForceMount** (browser; missing feature)
    No forceMount on BrnCommandItem; every item is filtered.

### item advanced

22. `cmdk-22` **re-rendering re-matches implicit textContent value** (browser; missing feature)
    Item values are not derived from text content, so re-rendered text is never re-matched.

## test/keybind.test.ts

### arrow keybinds

23. `cmdk-23` **arrow up/down changes selected item** (browser; covered)
    apps/ui-e2e/src/command/command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing Typing BIL, should show and select only billing Typing ca should show calendar and calculator and select calendar because it comes first Typing CA should show calendar and calculator and select calendar because it comes first Arrow down on billing should select billing Arrow up to calculator should select calculator Arrow up should skip disabled search emoji and select calendar [cmd-1, cmd-2, cmd-3, cmd-5]". (title whitespace and line breaks collapsed)
24. `cmdk-24` **meta arrow up/down goes to first and last item** (browser; missing feature)
    Meta+ArrowUp/Down does nothing: the CDK key manager ignores modified arrows; ours offers Home/End instead (cmd-6).
25. `cmdk-25` **alt arrow up/down goes to next and prev item** (browser; missing feature)
    No Alt+Arrow jump between groups.

### vim jk keybinds

26. `cmdk-26` **ctrl j/k changes selected item** (browser; missing feature)
    No vim Ctrl+J/K bindings.
27. `cmdk-27` **meta ctrl j/k goes to first and last item** (browser; missing feature)
    No vim Meta+Ctrl+J/K first/last bindings.
28. `cmdk-28` **alt ctrl j/k goes to next and prev item** (browser; missing feature)
    No vim Alt+Ctrl+J/K/N/P group bindings.

### vim np keybinds

29. `cmdk-29` **ctrl n/p changes selected item** (browser; missing feature)
    No vim Ctrl+N/P bindings.
30. `cmdk-30` **meta ctrl n/p goes to first and last item** (browser; missing feature)
    No vim Meta+Ctrl+N/P first/last bindings.
31. `cmdk-31` **alt ctrl n/p goes to next and prev item** (browser; missing feature)
    No vim Alt+Ctrl+N/P group bindings.

### no-vim keybinds

32. `cmdk-32` **ctrl j/k does nothing** (browser; missing feature)
    No vimBindings option to turn off; ours never handles Ctrl+J/K, so the opt-out has no counterpart.
33. `cmdk-33` **ctrl n/p does nothing** (browser; missing feature)
    No vimBindings option to turn off; ours never handles Ctrl+N/P, so the opt-out has no counterpart.

## test/numeric.test.ts

### behavior for numeric values

34. `cmdk-34` **items filter correctly on numeric inputs** (browser; gap)
    Reading: the default filter is a case-insensitive includes on the value, so 112 matches foo.bar112.value. No test with numeric search.
35. `cmdk-35` **items filter correctly on non-numeric inputs** (browser; gap)
    Reading: default includes-filter matches bar inside foo.bar112.value. No test with dotted/numeric values.

## test/props.test.ts

### props

36. `cmdk-36` **results do not change when filtering is disabled** (browser; missing feature)
    No shouldFilter input; the same effect needs a custom filter returning true, and the active-item reset still runs.
37. `cmdk-37` **results match against custom filter** (browser; gap)
    Reading: the `filter` input or provideBrnCommandConfig replaces the matcher (boolean, not a score as in cmdk) (cmd-10). No test.
38. `cmdk-38` **controlled value** (browser; missing feature)
    No value input on brnCommand to set the active item; only a valueChange output.
39. `cmdk-39` **keep controlled value if empty results** (browser; missing feature)
    No controlled value; valueChange is not emitted with an empty value when no item matches.
40. `cmdk-40` **controlled search** (browser; gap)
    Reading: the `search` model can be set from outside and the effect makes the first visible item active when the active one is hidden. No test checks the active item after a programmatic search.
41. `cmdk-41` **keep focus on the provided initial value** (browser; missing feature)
    No initial/controlled value input; the first item is always active on render.

# Our own traces

## Filtering and the active item

1. `cmd-1` **the first item is active when the command renders** (browser; covered)
   command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Click on billing should select billing)". command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Arrow up should skip disabled search emoji and select calendar)".
2. `cmd-2` **typing filters the items by value, ignoring case, and hides the others** (browser; covered)
   command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Click on billing should select billing)". command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Arrow up should skip disabled search emoji and select calendar)".
3. `cmd-3` **when the active item is filtered out, or the search is cleared, the first visible item becomes active** (browser; covered)
   command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Click on billing should select billing)". command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Arrow up should skip disabled search emoji and select calendar)".
4. `cmd-4` **a press on an item makes it active** (browser; covered)
   command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Click on billing should select billing)".
5. `cmd-5` **ArrowDown and ArrowUp move the active item and skip disabled items** (browser; covered)
   command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Arrow up should skip disabled search emoji and select calendar)".
6. `cmd-6` **Home and End go to the first and last item, and the arrows wrap** (browser; gap)
   `withHomeAndEnd()` and `withWrap()` on the key manager. No test.
7. `cmd-7` **Enter emits `selected` on the active item** (browser; gap)
   No test.
8. `cmd-8` **a group hides when none of its items match, and separators hide while searching** (browser; gap)
   `data-hidden` on the group and the separator. No test.
9. `cmd-9` **the empty template shows when no item matches** (browser; gap)
   `*brnCommandEmpty`. No test.
10. `cmd-10` **a custom filter function decides which items match** (browser; gap)
    The `filter` input, or `provideBrnCommandConfig`. No test.
11. `cmd-11` **keyboard moves scroll the active item into view; hover does not** (browser; gap)
    No test.

## Accessibility

12. `cmd-12` **the input is a combobox that controls the listbox and points at the active option; the page has no violations** (browser; covered)
    command--default.spec.ts: "Input, list, and items should be accessible and have no WCAG A/AA violations.".
13. `cmd-13` **a disabled command disables the input and its items** (browser; gap)
    `disabled`, or `setDisabledState` from a form. No test.

## Forms and dynamic items

14. `cmd-14` **the search can be bound with a reactive form, ngModel or a value, and filters the items** (browser; covered)
    command--dynamic.spec.ts: "should show items based on input value without error. (reactive form)". command--dynamic.spec.ts: "should show items based on input value without error. (direct value binding)". command--dynamic.manual.spec.ts: "should show items based on input value without error. (ngModel)".
15. `cmd-15` **items added from the search keep the active item on a visible match** (browser; covered)
    command--dynamic.manual.spec.ts: "should show items based on input value without error. (ngModel)".

## Command dialog

16. `cmd-16` **the command dialog emits `closed` once the dialog has closed, after its exit animation** (browser; covered)
    hlm-command-dialog.spec.ts: "emits closed once the dialog has closed". hlm-command-dialog.spec.ts: "emits closed only after the exit animation has finished".

## 1.x

Every 1.x test of the command, once, under its spec file, with its title word for word. The command is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/helm/command/src/lib/hlm-command-dialog.spec.ts

1. `old-cmd-1` **emits closed once the dialog has closed** (browser)
2. `old-cmd-2` **emits closed only after the exit animation has finished** (browser)

### apps/ui-e2e/src/command/command--default.spec.ts

1. `old-cmd-3` **first option should be selected by default.** (browser)
   The title runs over several lines: "first option should be selected by default.", "Typing bil, should show and select only billing", "Typing BIL, should show and select only billing", "Typing ca should show calendar and calculator and select calendar because it comes first", "Typing CA should show calendar and calculator and select calendar because it comes first", "Click on billing should select billing".
2. `old-cmd-4` **first option should be selected by default.** (browser)
   The title runs over several lines: "first option should be selected by default.", "Typing bil, should show and select only billing", "Typing BIL, should show and select only billing", "Typing ca should show calendar and calculator and select calendar because it comes first", "Typing CA should show calendar and calculator and select calendar because it comes first", "Arrow down on billing should select billing", "Arrow up to calculator should select calculator", "Arrow up should skip disabled search emoji and select calendar".
3. `old-cmd-5` **Input, list, and items should be accessible and have no WCAG A/AA violations.** (browser)

### apps/ui-e2e/src/command/command--dynamic.manual.spec.ts

1. `old-cmd-6` **should show items based on input value without error.** (browser)

### apps/ui-e2e/src/command/command--dynamic.spec.ts

1. `old-cmd-7` **should show items based on input value without error.** (browser)
   In `command › dynamic with reactive form`, line 9.
2. `old-cmd-8` **should show items based on input value without error.** (browser)
   In `command › dynamic with direct value binding`, line 29.

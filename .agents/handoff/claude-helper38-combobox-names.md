# Handoff: the 1.x combobox in `Names 2.0 does not have` (helper38)

Replaced later: 1 machine path by a path relative to the repository. Nothing else was edited.

Branch `claude/helper38-combobox-names`. Report only, no fix.

- The combobox is in the check that already reports names from several maps, and not in a check of its own. So its messages
  come from the call that the fence already lists, and `DYNAMIC` gets no new entry. `migration-findings.test.mjs` renders each row.
- It reports 29 rows of `combobox-1x.json`: 13 of inputs and outputs, 9 of helm parts, 4 config keys, and the type argument of 3
  names. The map did not change.
- Lessify/localess at `3994da77`: 28 findings in 8 files, where there was none. In this repository: only 1.x code, and one spec
  of `combobox-next` that holds the 1.x template to compare the classes.

## Not reported

- `config-filter`, `input-filter`: the same name in both, only the arguments of the function changed.
- `multiple-value`: stands on the element that `helm-multiple` reports.
- `config-auto-highlight`, `config-item-equality`, and the two notices.

- `provideBrnComboboxConfig(options)` with a constant or a cast, `hostDirectives`, and the import of a class that is gone.

## For the owner of the map (helper33)

These 1.x names have no row, so nothing says what becomes of them:

- Brain parts: `BrnComboboxMultiple`, `brnComboboxAnchor`, `brnComboboxChipInput`, `brnComboboxContent`, `brnComboboxLabel`,
  `brnComboboxPlaceholder`, `brnComboboxPopoverTrigger`, `brnComboboxSeparator`, `brnComboboxStatus`, `brnComboboxValue`,
  `brnComboboxValues`, `brnComboboxValueTemplate`, and `*brnComboboxClear`, which is a button in 2.0.
- Code: the tokens and their functions, the value accessors, `comboboxContainsFilter`, `comboboxStartsWithFilter`,
  `comboboxEndsWithFilter`, `ComboboxFilter`, `ComboboxFilterOptions`, `ComboboxItemToString`, `ComboboxItemEqualToValue`,
  `ComboboxInputMode`.
- `[showRemove]` on `hlm-combobox-chip`.

The step of `chip-value` is about the helm chip: a brain chip never brought a remove button, and its part is
`brnComboboxChipRemove`. The check prints it for both.

## Independent review of 1a77c953c, unedited

Findings 1, 2 (spread and quotes), 4, 5 and 6 are fixed after it; 3 is for the owner of the map.

```text
# Review of the combobox names

**Verdict: approve.** Nothing blocks. The low findings are worth fixing here or in a follow-up. Reviewed: `1a77c953c` against its parent `1ee1a3c54`.

Paths are under the repository root. `removed-names-2.ts` is `libs/cli/src/generators/healthcheck/healthchecks/removed-names-2.ts`.

## Findings

**Low**

1. **False positive on valid 2.0 code** (`removed-names-2.ts:55`).
   - Input: `<div hlmCombobox (search)="native($event)"><input hlmComboboxInput type="search" /></div>` gives `input-search`.
   - `(search)` is also the non-standard browser event of a search input, and it bubbles. The 1.x output was `searchChange`, so `(search)` was never a 1.x form.
   - The finding would return on every run. The loop already guards `change` for this same reason. Fix: skip `search` when its kind is `output`.

2. **Config keys missed in common call shapes** (`removed-names-2.ts:171-176`). All of these give nothing:
   - `provideBrnComboboxConfig({ ...base, closeOnSelect: false })`: `callsOf` returns `null` when there is a spread.
   - `provideBrnComboboxConfig({ 'closeOnSelect': false })`: the key keeps its quotes.
   - `provideBrnComboboxConfig({ closeOnSelect: false } as X)`.
   - `const c = { closeOnSelect: false }; provideBrnComboboxConfig(c)`.
   - The spread and quoted forms are the ones worth covering. The handoff lists none of these limits.

3. **`chip-value` advice is wrong for brain.**
   - `<span brnComboboxChip [value]="v">` is told to add `<button hlmComboboxChipRemove>` because "it no longer comes with it".
   - A brain chip never brought a remove button, and the brain part is `brnComboboxChipRemove`. The text comes from the map, but this commit is what first shows it on brain code.

4. **Tests do not protect the `multiple` patterns** (`removed-names-2.ts:36-37`). These mutations keep all 41 tests green:
   - `COMBOBOX` without the multiple forms.
   - `HELM_COMBOBOX` without the multiple forms.
   - `HELM_COMBOBOX` also matching `brn`.
   - Missing cases: `<div brnComboboxMultiple [(search)]="s">`, `<hlm-combobox-multiple state="open">` (expects two rows), and a negative `<div brnPopover brnCombobox state="open">`. The last one is what keeps this check from repeating Popover 2.0.

5. **The README is now false.** `libs/cli/src/generators/healthcheck/migrations/README.md` still says of `combobox-1x.json` that "no health check reads it". The toggle, toggle group and collapsible entries were already stale in the same way.

6. **Handoff errors.**
   - It says 28 rows; there are **29**: 13 for inputs and outputs, 9 for helm parts, 4 config keys, 3 type arguments. That is 36 map rows minus the 7 not reported.
   - The list of 1.x names without a row leaves out the exported filters `comboboxContainsFilter`, `comboboxStartsWithFilter` and `comboboxEndsWithFilter`, and the types `ComboboxFilter`, `ComboboxFilterOptions`, `ComboboxItemToString`, `ComboboxItemEqualToValue` and `ComboboxInputMode`.
   - It also leaves out `[showRemove]` on `hlm-combobox-chip`.
   - It also leaves out `*brnComboboxClear`. 1.x used it as a structural directive; 2.0 has only `button[brnComboboxClear]`. From the selectors, I expect the old form to stop rendering.

**Nits**

- `state="open"` is told to become `[open]` plus `(openChange)`. Popover 2.0 turns the same literal into `defaultOpen`, which the 2.0 combobox also has. The advice works but is heavier than needed.
- `<div hlmComboboxMultiple>` is told to "rename the element", although it is an attribute.

## Answers

1. **False positives:** finding 1 is the realistic one.
   - An app component or directive on the same element with its own `value`, `state` or `search` also matches, for example `<app-tag hlmComboboxChip [value]="v">`. So do names in comments. The other maps of this check work the same way.
   - In a sweep of the repo's `.ts` and `.html` files that mention combobox (`hlm-*` files left out, as the check does), no combobox-next file had a finding. The hits were 1.x code, specs that hold 1.x snippets, and the generated migration data.

2. **False negatives:**
   - Found: `[x]`, `(x)`, `[(x)]`, `bind-`, `on-`, `*`, plain attribute, element, method shorthand, and multi-line type arguments.
   - Missed: finding 2, `bindon-search`, `ns.provideBrnComboboxConfig(...)`, `BrnComboboxConfig <T>` with a space, `hostDirectives: [{ directive: HlmCombobox, inputs: ['search'] }]`, imports of removed classes, and any tag with `/` in an attribute name (`[class.w-1/2]`). The last one is an existing limit of the scanner.
   - The "Not reported" list is right. `filter` keeps its name, so a finding would never clear. `multiple-value` always stands on an element that `helm-multiple` reports.

3. **Are the rows true?** Yes against combobox-next, except finding 3. I checked the root inputs and outputs, `alignOffset`, the `item-press` reason, `scrollBehavior` in the helm config, and the helm selectors. The messages give a usable step.

4. **Other checks on the same place:**
   - Real 1.x previews, stories and test cases: no line was reported by two checks.
   - `<div brnPopover brnCombobox ...>`: only Popover 2.0 reports `state`, `closed` and `closeOnOutsidePointerEvents`. That split is correct.
   - Double advice appeared only for `hlmPopover hlmCombobox` on one element. That is contrived, since the helm combobox already brings a popover.
   - Select: no conflict.

5. **`DYNAMIC`:** it is right to add no entry, and nothing slips past.
   - The list is keyed by file and call expression, and that call did not change.
   - `REMOVED_NAMES_ROWS` is built from the same constants that produce findings, and the finding type allows no other row. `migration-findings.test.mjs` renders all 29 combobox rows, and they pass.

6. **Tests and side effects:**
   - 5 of 8 meaningful mutations were caught; the 3 that survived are in finding 4.
   - No check was weakened.
   - Old and new code give identical results for the other maps over 6,349 tracked files (186 findings, 0 different).

## Ran

- `vitest`: `removed-names-2` (41 pass). `tooltip-2`, `popover-content-of-others`, `tabs-2` and `brn-select` (380 pass).
- `node --test` on `sources`, `migration-findings` and `migration-docs`: 582 pass.
- `node --test` on all fence and migration tests: 651 pass, 4 fail. The output I saw traces the failures to `popover-1x.test.mjs`, which needs the git-ignored `apps/app/src/public/data/ui-api/popover.json`. My worktree does not have that file. I did not run the parent commit to compare.
- My own scripts: 26 probe inputs, the repo sweep, all health checks except the version check over 1.x samples, and the old/new comparison.

## Only read

The 1.x and 2.0 combobox sources, the map, Popover 2.0, `brain-parts.ts`, and the migration docs generator.

## Not checked

- Typecheck, lint, format, build, commitlint, and `migration-docs --check`.
- The Lessify/localess count of 28 findings in 8 files.
- Any browser behaviour, including the `search` event and `*brnComboboxClear`.

My worktree and its symlink are removed. I did not touch the main checkout's files or `wt-cbx`.
```

## Confirmation by the same agent at 04a1d9ff7, unedited

The tooltip case it suggests has a test after it.

```text
# Confirmation of the combobox names

**Verdict: confirmed, approve.** `04a1d9ff7` closes findings 1, 2 (spread and quoted keys), 4 and 5. Finding 6 is closed by the handoff at the branch tip `5cb5d8055`. After `04a1d9ff7`, only the handoff file changed.

## Findings

- **1, closed.** `(search)` and `on-search` give nothing. `[search]`, `[(search)]` and `(searchChange)` are still reported. Removing the guard fails a test.
- **2, closed as scoped.** `{ ...base, closeOnSelect: false }` and `{ 'closeOnSelect': false }` are reported. Constants and casts are listed as not reported. `{ ['closeOnSelect']: false }` and a key inside an inline spread are still missed; both are rare and need no action.
- **3, open as agreed.** The handoff notes it for the owner of the map.
- **4, closed.** The three mutations that survived before now each fail a test, including the one that would repeat Popover 2.0.
- **5, closed, with one nit.** The README says the check reports the combobox's "inputs, parts and config keys, and no other row". It also reports the three type-argument rows (`sym-provide-config`, `sym-inject-config`, `sym-config-type`).
- **6, closed.** The counts (29 = 13 + 9 + 4 + 3) and the missing names are right.

## `callsOf` and Tooltip 2.0

**Yes, one result changed, and it is now more correct.** `properties` returns quoted keys without their quotes, so the change goes beyond the new `written` field.

- **Input:** an app with `provideBrnTooltipDefaultOptions({ 'showDelay': 300 })`.
- **Before:** Tooltip 2.0 did not see that delay. Its fix wrote `delay="0"` on the triggers, which overrides the app's own delay.
- **Now:** it sees the delay and writes none.
- **How I know:** I added this case temporarily to `tooltip-2-rewrite.spec.ts`. It fails with the old `callsOf` and passes with the new one.
- **Same rule for `delay`:** the key is also unquoted for `provideHlmTooltipConfig` and `provideBrnTooltipConfig`. I did not run a plain quoted `delay` through the fix.
- **Unchanged:** unquoted keys, spreads (`null`), non-literal arguments, empty objects and computed keys. Tooltip 2.0 findings over the repo's 223 files that mention tooltip are identical (72 findings).

The commit neither mentions nor tests this. I suggest adding `["provideBrnTooltipDefaultOptions({ 'showDelay': 300 })", false]` to the table at `libs/cli/src/generators/healthcheck/healthchecks/tooltip-2-rewrite.spec.ts:227`. It does not block.

`Names 2.0 does not have`, compared with the parent commit over 6,297 files under `apps` and `libs`: the only difference is its own spec, which has the new cases.

## Ran

- `vitest`: `removed-names-2` (45 pass) and `tooltip-2` (176 pass).
- Five mutations, all caught.
- `node --test` on `sources`, `migration-findings` and `migration-docs`: 582 pass.
- My own probes and the old/new comparisons.

**Only read:** the README and the handoff.

**Not checked:** typecheck, lint, format, build, commitlint, any browser behaviour, and the Lessify/localess count.

My worktree and symlink are removed. I edited nothing in the main checkout.
```

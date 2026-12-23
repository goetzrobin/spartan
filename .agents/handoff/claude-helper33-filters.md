# Handoff: `claude/helper33-filters`

Stacked on `claude/helper33-traces`. Read that branch's handoff first; the long notes are in `helper33-combobox.md`.

## What it does

- DEFAULT CHANGED, name it first in the pull request body: combobox and autocomplete now ignore punctuation when they filter, as Base UI
  does. "t shirt" finds "T-Shirt". An app turns it off with `[filter]="filters.contains"` and
  `filters = brnComboboxFilters({ ignorePunctuation: false })`. No existing assertion had to change.
- That default is NOT a change against 1.x. The 1.x combobox ignores punctuation too: `filterOptions` in
  `libs/brain/combobox/src/lib/brn-combobox.token.ts:112-116` has `ignorePunctuation: true`. Only the 2.0 preview compared it. The 1.x
  autocomplete has no filter of its own (nothing in `libs/brain/autocomplete/src` filters). So the owner's rule for a 1.x change
  (default, option, row) asks for nothing new, and all three exist anyway: the default, the option `ignorePunctuation: false` (test
  "ignores punctuation, unless the options say otherwise" in `brn-combobox-filters.spec.ts`; `provideBrnComboboxConfig({ filter })`
  sets it for an app) and the row `sym-filters`.
- `brnComboboxFilters(options?)` and `brnAutocompleteFilters(options?)` return `contains`, `startsWith` and `endsWith`. Each binds to
  `[filter]`. The options are those of `Intl.Collator` plus `locale`, and for the combobox `selected: () => value`.
- With a `[locale]` on the autocomplete and a filter of its own, the locale of the filter counts. A test shows it.
- The text is taken for the selected label only when both have the same length, as in Base UI: "TShirt" is not "T-Shirt".
- With `brnComboboxItems`, the label function that a filter receives has a second function `selected`, which labels a value.
- `BRN_FILTER_COLLATION` and `brnFilterTests` in core/pure hold the defaults and the three tests once.
- The predicate `brnAutocompleteFilters` of the autocomplete model is now `brnAutocompleteIsFiltering`, because the name was taken.
- Closes cbx-190, 654, 655 and 656: combobox parity 614 of 1,127. Row `sym-filters` names the new function.

## Gates

- FULL gate green at `f27633dd4` (main `26fbeed6c`): static checks, all combobox, autocomplete and helm suites, the drawer's combobox
  spec, build, tools, migration tests, 51 stories, 0 images changed against main. Not run: the suites of other primitives.
- After that only merges (input group and main `a1b556636`): static checks. The full gate has to run again on the last merge.

## Review

`5ac0ce477`: changes needed, no blocker (full text in `helper33-combobox-reviews.md`). Fixed in the commit after the merge:

- The rows `config-filter-options` and `input-filter-options` name `brnComboboxFilters` and no longer say that punctuation counts.
- A value outside the collection gets the same label function for the selected value, as in Base UI. The test of cbx-190 now checks the
  selected label and fails without this.
- The type of the filter shows `selected` on `itemToString`.

Kept as in Base UI: `selected` is given by the app, next to the value of the model. It has to be the value of that combobox; the row
`sym-filters` says so. Open, small: autocomplete-next does not export the types of its options again, an app imports them from
combobox-next.

## Next

1. Full gate after the last merge, then the pull request, after the input group and traces.

# Handoff: `claude/helper33-filters`

Stacked on `claude/helper33-traces`. Read that branch's handoff first; the long notes are in `helper33-combobox.md`.

## What it does

- DEFAULT CHANGED, name it first in the pull request body: combobox and autocomplete now ignore punctuation when they filter, as Base UI
  does. "t shirt" finds "T-Shirt". An app turns it off with `[filter]="filters.contains"` and
  `filters = brnComboboxFilters({ ignorePunctuation: false })`. No existing assertion had to change.
- `brnComboboxFilters(options?)` and `brnAutocompleteFilters(options?)` return `contains`, `startsWith` and `endsWith`. Each binds to
  `[filter]`. The options are those of `Intl.Collator` plus `locale`, and for the combobox `selected: () => value`.
- With a `[locale]` on the autocomplete and a filter of its own, the locale of the filter counts. A test shows it.
- The text is taken for the selected label only when both have the same length, as in Base UI: "TShirt" is not "T-Shirt".
- With `brnComboboxItems`, the label function that a filter receives has a second function `selected`, which labels a value.
- `BRN_FILTER_COLLATION` and `brnFilterTests` in core/pure hold the defaults and the three tests once.
- The predicate `brnAutocompleteFilters` of the autocomplete model is now `brnAutocompleteIsFiltering`, because the name was taken.
- Closes cbx-190, 654, 655 and 656: combobox parity 614 of 1,127. Row `sym-filters` names the new function.

## Gates

- Green: combobox and autocomplete suites, both helm suites, lint and types of brain, helm, cli and app, format, light and ratchet stages.
- NOT RUN: build, tools and cli tests, stories, the drawer's combobox spec.

## Next

1. Fresh explicit-state review of this branch's own commits.
2. Merge the traces branch again when it moves (review findings about the tests of the two key options are fixed there).

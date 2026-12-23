# Handoff: `claude/helper33-root`

Stacked on `claude/helper33-filters`. More upstream tests of `ComboboxRoot.test.tsx`: combobox parity 614 -> 630 of 1,127.

## Gates

- `claude/helper33-filters` at `f27633dd4`: full gate green (all combobox, autocomplete and helm suites, build, tools, 51 stories, 0
  images changed against main).
- This branch: only new specs so far, each proven to fail by a mutation (named in the traces).

## Red upstream tests, not on this branch as specs

The first versions of the three specs, with the red tests in them, are in `helper33-combobox-tests/*-all.spec.ts`. What they show:

- cbx-512, 515, 516, 518, 520: Base UI treats `autoHighlight` as a request that typing makes. It is dropped when the typed open is
  refused or ignored, when the popup closes and when `autoHighlight` is turned off. Ours looks only at the text, so a later open by the
  trigger highlights the first item. Needs a field in the model. NEXT.
- cbx-339: with a selected value that is not in the list, clearing the text must leave no highlight. Ours keeps the old one.
- cbx-606, 607: with the input in the popup, the trigger loses `data-focused` while the focus is in the popup, and Tab out of the popup
  marks nothing as touched. `select` gets this from the form control's popup events, see `brn-form-control-popup.ts`.
- cbx-590: a field label is not linked to the trigger when the input is in the popup.
- cbx-522: with `defaultOpen` and a selected value, Base UI has no active option at first. Measure it in a browser before changing ours.
- cbx-473: needs a flag for an item press on the input value details.
- cbx-553: the popup is in the page only after the first render. Reading: the state is open at once; the test needs that state.
- cbx-531, 535: chips, after the engine's `registerInside(element, 'press')`.

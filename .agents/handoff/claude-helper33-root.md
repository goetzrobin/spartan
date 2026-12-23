# Handoff: `claude/helper33-root`

Stacked on `claude/helper33-filters`. More upstream tests of `ComboboxRoot.test.tsx`: combobox parity 614 -> 636 of 1,127.

## Gates

- `claude/helper33-filters` at `f27633dd4`: full gate green (all combobox, autocomplete and helm suites, build, tools, 51 stories, 0
  images changed against main).
- This branch: every combobox suite (4,982 tests), the drawer's combobox spec and helm combobox green, lint, types, format, light and
  ratchet stages green. Each new test is proven to fail by a mutation, named in the traces.
- NOT RUN here: autocomplete (no change in it), build, tools and cli tests, stories.

## BEHAVIOUR CHANGED (name it in the pull request)

`autoHighlight` is now a request that typing makes, as in Base UI. The model keeps it in `typing: 'none' | 'asks-highlight'`; one
function, `brn-combobox-typing.ts`, decides it for every event. It ends when the typed open is refused, when the popup opens by a press
or an arrow key, when the popup closes, when the text is emptied and when `autoHighlight` is turned off (new event
`auto-highlight-changed`). So a text that the app sets highlights nothing. Row `auto-highlight-typing`; `autoHighlight="always"` is the
nearest to 1.x, and there is no option for exactly the old behaviour.

- An arrow key that opens a list for a typed text highlights nothing, as in Base UI (cbx-516).
- Clearing the text while the selected value is not in the list leaves no highlight (cbx-339).
- Two old assertions changed: in `brn-combobox-reopening.spec.ts` the highlight between an arrow key and the answer of the parent is now
  none with `when-filtered`; in `brn-combobox-input-value.spec.ts` the state now also says that the user typed.
- Table: a new row `closed/typed`, five new columns. In the old cells only the new state was added, or removed by the events above.

## Red upstream tests, not on this branch as specs

The first versions of the three specs, with the red tests in them, are in `helper33-combobox-tests/*-all.spec.ts`. What they show:

- cbx-606, 607: with the input in the popup, the trigger loses `data-focused` while the focus is in the popup, and Tab out of the popup
  marks nothing as touched. `select` gets this from the form control's popup events, see `brn-form-control-popup.ts`.
- cbx-590: a field label is not linked to the trigger when the input is in the popup.
- cbx-522: with `defaultOpen` and a selected value, Base UI has no active option at first. Measure it in a browser before changing ours.
- cbx-473: needs a flag for an item press on the input value details.
- cbx-553: the popup is in the page only after the first render. Reading: the state is open at once; the test needs that state.
- cbx-531, 535: chips, after the engine's `registerInside(element, 'press')`.

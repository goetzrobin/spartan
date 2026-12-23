# Handoff: `claude/helper33-root`

Stacked on `claude/helper33-filters`. More upstream tests of `ComboboxRoot.test.tsx`: combobox parity 614 -> 639 of 1,127.

## Gates

- `claude/helper33-filters` at `f27633dd4`: full gate green (all combobox, autocomplete and helm suites, build, tools, 51 stories, 0
  images changed against main).
- This branch: every combobox suite (4,996 tests), the drawer's combobox spec and helm combobox green, lint, types, format, light and
  ratchet stages green. Each new test is proven to fail by a mutation, named in the traces.
- NOT RUN here: autocomplete (no change in it), build, tools and cli tests, stories.

## BEHAVIOUR CHANGED (name it in the pull request)

`autoHighlight` is now a request that typing makes, as in Base UI. The model keeps `typing: 'none' | 'typed' | 'asks-highlight'`: the text
was typed, and typing still asks for a highlight. `brn-combobox-typing.ts` decides it for every event. The request ends when the typed
open is refused, when the popup opens by a press or an arrow key, when it closes, when the pointer takes the highlight, when the text is
emptied and when `autoHighlight` is turned off (new event `auto-highlight-changed`). A composition asks only when it ends. Row
`auto-highlight-typing`; `autoHighlight="always"` is the nearest to 1.x, and there is no option for exactly the old behaviour.

- A typed text that opens the list highlights the first item, also when the selected item is listed.
- The selected item is highlighted again when the app renders it only after the text is cleared.
- An arrow key that opens a list for a typed text highlights nothing, as in Base UI (cbx-516).
- Clearing the text while the selected value is not in the list leaves no highlight (cbx-339).
- Three old assertions changed (the third: an arrow key that reopens a typed text highlights nothing, `brn-combobox-reopening.spec.ts`): in `brn-combobox-reopening.spec.ts` the highlight between an arrow key and the answer of the parent is now
  none with `when-filtered`; in `brn-combobox-input-value.spec.ts` the state now also says that the user typed.
- Table: a new row `closed/typed`, five new columns. In the old cells only the new state was added, or removed by the events above.

- Known differences, both small: a typed text that the parent refuses leaves the request open until the next close, so a text that the
  app sets later in the same open list highlights the first item. A list that becomes empty and is filled again without typing highlights
  the first item again.
- Review of `669321b2c`: changes needed, all findings fixed except the two differences above and the note that autocomplete has a
  similar type `BrnAutocompleteTyping` (for the duplicate-hunter).

## Field with the input in the popup

- The popup is a focus region of the form control. Focus in the popup counts as focus in the control, and leaving it marks the control
  as touched, once, and validates `onBlur`. The old spec that recorded the missing report (`brn-combobox-touched-popup.spec.ts`) now
  expects it.
- The popup has `tabindex="-1"` when the input is inside, so a popup without a text field takes the focus.
- The trigger takes `aria-label` and `aria-labelledby`, and without them the label of the field names it.
- Ran: 220 brain tests about popup, focus, form, field and trigger, 46 helm. No review yet.

## Red upstream tests, not on this branch as specs

The first versions of the three specs, with the red tests in them, are in `helper33-combobox-tests/*-all.spec.ts`. What they show:

- cbx-522: with `defaultOpen` and a selected value, Base UI has no active option at first. Measure it in a browser before changing ours.
- cbx-473: needs a flag for an item press on the input value details.
- cbx-553: the popup is in the page only after the first render. Reading: the state is open at once; the test needs that state.
- cbx-531, 535: chips, after the engine's `registerInside(element, 'press')`.

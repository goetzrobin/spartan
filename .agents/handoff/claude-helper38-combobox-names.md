# Handoff: the 1.x combobox in `Names 2.0 does not have` (helper38)

Branch `claude/helper38-combobox-names`. Report only, no fix.

- The combobox is in the check that already reports names from several maps, and not in a check of its own. So its messages
  come from the call that the fence already lists, and `DYNAMIC` gets no new entry. `migration-findings.test.mjs` renders each row.
- It reports 28 rows of `combobox-1x.json`: 14 of inputs and outputs, 8 of helm parts, 4 config keys, and the type argument of 3
  names (one row stands for two inputs). The map did not change.
- Lessify/localess at `3994da77`: 28 findings in 8 files, where there was none. In this repository: only 1.x code, and one spec
  of `combobox-next` that holds the 1.x template to compare the classes.

## Not reported

- `config-filter`, `input-filter`: the same name in both, only the arguments of the function changed.
- `multiple-value`: stands on the element that `helm-multiple` reports.
- `config-auto-highlight`, `config-item-equality`, and the two notices.

## For the owner of the map (helper33)

These 1.x names have no row, so nothing says what becomes of them. From the brain package: `BrnComboboxMultiple`,
`brnComboboxAnchor`, `brnComboboxChipInput`, `brnComboboxContent`, `brnComboboxLabel`, `brnComboboxPlaceholder`,
`brnComboboxPopoverTrigger`, `brnComboboxSeparator`, `brnComboboxStatus`, `brnComboboxValue`, `brnComboboxValues`,
`brnComboboxValueTemplate`, the tokens and their functions, and the value accessors.

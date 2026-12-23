# Handoff: `claude/helper33-combobox`

The content of PR 231 (the lead's branch `claude/combobox-invalid`) with main `710d6b908` merged. `claude/helper33-input-group` and
`claude/helper33-traces` are stacked on it; the newest notes are in `claude-helper33-traces.md` on the traces branch.

## State

- Done: the invalid state on the parts, the root `id`, the Tab tests, more than 25 migration rows.
- Last FULL gate: green as part of `defb11a7d`, the input group commit on top of this branch. This branch alone (`ca11527dd`) was not run
  separately in that round. Only this file was added after it.
- Nothing is half done. Reviews: `helper33-combobox-reviews.md`.
- The row `list-id` added here is removed again by `claude/helper33-traces`, because the list takes an `id` there.

## Open decisions (owner, through the lead)

- Question 4, parity config: the counting change in `specs.json` (commit `cc21a8af1`, manifest `c46fb7ed9`). Traces old-cbx-45,
  47, 48 and 49 count only through it. If it is refused, take those two commits' effect out and lower the baseline by 4.
  PR 231 (`claude/combobox-invalid`) and every branch stacked on it wait for this answer.
- Thirteen traces that upstream never runs for a combobox; they stay plain gaps until the owner decides:
  cbx-880 to cbx-890 (popupDismissConformanceTests.tsx:602-613, the `else` of `mouse === 'sloppy'`; ComboboxRoot.test.tsx:279-283
  passes `sloppy`), cbx-861 (`skipIf(combobox)`, popupConformanceTests.tsx:541), cbx-862 (`skipIf(!modal)`, :553).
- cbx-917 and cbx-919 (portalConformanceTests.tsx:248 and :287): closed as react-only for select, open here.
- Whether `disabled-options-highlight` and `home-end-page-keys` need an option that brings 1.x back. Base UI has none
  (AriaCombobox.tsx:1439; ComboboxInput.tsx:314 and :322; the page keys are used by its slider only).

## Next three steps

1. Owner's answer to question 4.
2. Merge main once into this branch and into PR 231, full gate, land it.
3. Go on with the input group branch.

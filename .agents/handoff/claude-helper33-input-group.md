# Handoff: `claude/helper33-input-group`

The helm input group of the combobox, on top of `claude/helper33-combobox` (PR 231). `claude/helper33-traces` is stacked on this branch
and has the newest notes: read `claude-helper33-traces.md` there.

## State

- Done: `hlm-combobox-box.ts`, `hlm-combobox-input-group.ts`, `standsForInput` on the brain trigger, the stories for the input group and
  for invalid, the row `helm-input`.
- Last FULL gate: `defb11a7d`, green (all suites, 24 of 24 stories, 0 images changed, 4 new). Only this file was added after it.
- Nothing is half done. To look at: helper31 reports that the clear button in `combobox-next.stories.ts` stands bare at the border,
  where shadcn puts it into an input group addon.
- Review: in `helper33-combobox-reviews.md`.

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

1. Wait for the owner's answer to question 4, then land PR 231.
2. Merge main here once, regenerate the migration docs and the story report, full gate.
3. Check the clear button in the story, then the pull request.

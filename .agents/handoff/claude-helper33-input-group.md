# Handoff: `claude/helper33-input-group`

The helm input group of the combobox, on top of `claude/helper33-combobox` (PR 231). `claude/helper33-traces` is stacked on this branch
and has the newest notes: read `claude-helper33-traces.md` there.

## State

- Done: `hlm-combobox-box.ts`, `hlm-combobox-input-group.ts`, `standsForInput` on the brain trigger, the stories for the input group and
  for invalid, the row `helm-input`.
- Last FULL gate: `f9e49007f` with main `a1b556636` merged in, green: static checks, all combobox, autocomplete and helm suites, the
  drawer's combobox spec, build, tools, migration tests, 51 stories, 0 images changed, 4 new. Not run: suites of other primitives. Only
  this file was added after it. The newer main `a48b38e77` (accordion, collapsible, three stories) merges without a conflict.
- Nothing is half done. To look at: helper31 reports that the clear button in `combobox-next.stories.ts` stands bare at the border,
  where shadcn puts it into an input group addon.
- Review: in `helper33-combobox-reviews.md`.

## Open decisions (owner, through the lead)

- Question 4 (parity config) is answered: PR 231 is merged.
- Thirteen traces that upstream never runs for a combobox; they stay plain gaps until the owner decides:
  cbx-880 to cbx-890 (popupDismissConformanceTests.tsx:602-613, the `else` of `mouse === 'sloppy'`; ComboboxRoot.test.tsx:279-283
  passes `sloppy`), cbx-861 (`skipIf(combobox)`, popupConformanceTests.tsx:541), cbx-862 (`skipIf(!modal)`, :553).
- cbx-917 and cbx-919 (portalConformanceTests.tsx:248 and :287): closed as react-only for select, open here.
- Answered: the two options that bring 1.x keys back are on `claude/helper33-traces`.

## Next

1. The pull request. Then traces, then filters, then `claude/helper33-root`.

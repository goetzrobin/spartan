# Handoff: `claude/helper39-combobox-ngp` (helper 39, ng-primitives combobox traces)

Branch from fork main `d7cda2c91`. Parity at start: 610 of 1,127 (ng-primitives 43/202). `AGENTS.md` wins over this file.

## Upstream sources read

- ng-primitives at the pin `9c4c57d`: cloned to the session scratchpad (sparse, `packages/ng-primitives/combobox`).
  The checkout in `~/Developer/spartan-popover-helm/tmp/refs/ng-primitives` is at `c6a35b3`, NOT the pin (no `combobox-list.test.ts`).
- Base UI at `37df60d`: `/private/tmp/claude-501/s/906889872880/scratchpad/upstream/base-ui` (another session's scratchpad).

## State (28 December)

New spec files in `libs/brain/combobox-next/src/lib`:

- `brn-combobox-ng-primitive-multiple.spec.ts`: ngcbx-123 to 133 (disabled, multiple, option, input, portal).
- `brn-combobox-ng-select-all.spec.ts`: ngcbx-134 to 142. 135, 136, 137, 139, 140, 141, 142 are RECORDED DIFFERENCES:
  an item with the value `all` is a plain item. Base UI `root/AriaCombobox.tsx:928-939` toggles only the pressed item's value.
  ng-primitives `combobox/combobox.ts:428-441` selects every visible option.
- `brn-combobox-ng-popup-controls.spec.ts`: ngcbx-27 to 45. The "text field" is the `brnComboboxInput` inside the popup.
  ngcbx-32 is a RECORDED DIFFERENCE: a plain field with a text role keeps its keys; only the Input handles arrows
  (Base UI `input/ComboboxInput.tsx:297`, `root/AriaCombobox.tsx:1481`). ng-primitives `utils.ts` `leavesKeyToList` hands them to the list.

Library change: `brn-combobox-popup-press.ts` (new) and `brn-combobox-popup.ts`. A mouse press in the popup now lets these
take focus: a select, a link, media with controls, editable content, a custom widget with a `tabindex` other than -1, and a
field in a shadow root. Before, only `input` and `textarea` did. Buttons, options and `tabindex="-1"` still keep focus on the input.
Seen red before the change: ngcbx-39 to 44 (run 3). Base UI's popup prevents no mousedown (`popup/ComboboxPopup.tsx`), so this moves toward Base UI.

Proof that each test can fail: three runs with disjoint mutations (28 December), each named in the trace note.
ngcbx-39 to 44 were red before the fix. ngcbx-31: only "Enter no longer picks" was shown; a mutation that only ignores a
prevented keydown was not run alone.

Parity after groups 1 and 2: 649 of 1,127 (ng-primitives 82/202). Trace file and baseline are updated.

## Not done

- Group 3 (`Edge Cases`, ngcbx-157 to 197): upstream read, no code. Likely portable: 177 to 182 (openChange), 189 to 195
  (ArrowUp, spy on `scrollIntoView`). Need a decision: 161 to 171 (combobox without an input: ng-primitives makes the root
  focusable, ours has the trigger), 172 to 176 (`activated` output), 183 to 184 (inside a dialog), 185 to 187.
  Skip: virtual lists (157 to 160, 196, 197), `container` (188).
- The explicit-state review of the diff (the lead opens the pull request).

## Questions for the lead

1. Seven select-all traces are closed as recorded differences (above). Accept, or leave them open as `missing feature`?
2. The popup press rule is a behaviour change of 2.x (not of 1.x). No migration row written. Confirm that none is needed.

## Gotchas

- Run vitest from the repo root only, with `NODE_OPTIONS=--max-old-space-size=6000`. `pnpm exec` inside `libs/brain`
  installs a second `node_modules` there (Angular 22) and every spec then fails at import. Remove `libs/brain/node_modules`,
  `libs/brain/pnpm-lock.yaml` and `node_modules/.vitest/brain` if that happens.
- The first vitest start in a new worktree needs about 5 minutes; later starts about 90 seconds.

## Select all (30 December): source findings, stopped before code

Main merged (`cec6bdc9`, merge commit). The baseline conflict was resolved by recounting: `pnpm parity combobox`
gives 683 of 1,127 on the merged tree (Base UI 549/843, ng-primitives 82/202, 1.x 36/61, own 16/21).

Sources read in this session: ng-primitives at `9c4c57de`, Base UI at `37df60d92`, WAI-ARIA editor's draft
(`w3c/aria` `index.html` at `7c55383`, 16 December 2026; w3.org did not resolve from the session).

(a) Default scope with a filter text: DECIDED by source, the filtered items only.

- ng-primitives `combobox/src/combobox/combobox.ts:434-441`: "Get currently visible regular options (respects
  filtering)", scope is `sortedOptions()` (line 228), the options that are rendered.
- ng-primitives `combobox/tests/combobox-primitive.test.ts:1142-1167`: after typing `Berr`, a press on Select All
  gives `['Elderberry']`.
- Base UI has no select all: no `selectAll`, `select all` or `aria-checked` in `packages/react/src/combobox`.
  `root/AriaCombobox.tsx:928-939` toggles only the pressed item's value. So Base UI does not decide; ng-primitives does.
- In our combobox "visible" means `BrnComboboxStore.visible(item)` (filtered by the combobox's own filter or rendered
  by the app), the same rule.

(b) Role and ARIA state of the row: NOT decided by source. Waiting for the owner.

- Base UI item: `role: 'option'`, `aria-selected` (`item/ComboboxItem.tsx:163-164`). Our item does the same.
- ARIA `option` supports `aria-checked` and `aria-selected` (`index.html` 7201, list after line 7280).
- ARIA `aria-checked`: "the mixed value is supported by certain tri-state inputs such as a checkbox or
  menuitemcheckbox" (12709); "not supported on radio, menuitemradio, switch" (12712); value table: "a mixed mode value
  for a tri-state checkbox or menuitemcheckbox" (12769). `option` is neither listed nor excluded.
- ARIA `option`: in a multi-select listbox use "Either aria-selected or aria-checked on all options" (7231), and
  "Authors SHOULD NOT specify both aria-selected and aria-checked on option elements contained by the same listbox"
  (7236).
- Option 1: `role="option"`, `aria-selected="true"` only when all in scope are selected, `false` otherwise; the mixed
  state only as `data-state="mixed"` / `data-indeterminate` for styling. Follows 7231 and 7236; a screen reader never
  hears "mixed".
- Option 2: `role="option"` with `aria-checked="true|false|mixed"` and no `aria-selected` on the row. Exposes mixed,
  but mixes aria-checked on one option with aria-selected on the others (against 7236), and mixed on `option` is not
  named by the spec.

## Seven select-all traces (labels unchanged)

ngcbx-135 select all, 136 deselect all, 137 row selected when all are, 139 keyboard Enter, 140 filter scope,
141 single mode does nothing, 142 empty list. Each is today a recorded difference (a `value="all"` item is a plain item).
No part is built yet, so no label proposal changes yet. Proposal once `brnComboboxSelectAll` exists: 135, 136, 137, 139,
140 and 142 become covered by tests of the new part (140 by (a)); 141 stays a recorded difference unless the part also
does nothing in single mode (to decide with the part; the owner's shape says "multiple combobox").

## Open

- Answer (b), then: red test, model event, `brnComboboxSelectAll`, helm part, story, the two part lists
  (`brn-default-button-type-parts.spec.ts`, CLI `TYPED_IN_2_ONLY`), `pnpm check:primitive combobox-next`.

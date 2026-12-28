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

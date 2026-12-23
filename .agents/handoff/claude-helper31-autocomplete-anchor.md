# Handoff of helper31: autocomplete, empty value, form control (2026-12-23)

Read this first, then `helper31-autocomplete.md`, `helper31-form-control.md` and `helper31-autocomplete-reviews.md` beside it.

## Branches

| Branch                                | Sha                                      | State                                                                                    |
| ------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| `claude/helper31-empty-value`         | `bc0fb5032`                              | Done, pull request 265 (`claude/empty-value`). Last fully gated sha: the same, 29 checks |
| `claude/helper31-autocomplete-ring`   | `da6a7b190`                              | Done, pull request 259. Last fully gated sha: the same, with Playwright                  |
| `claude/helper31-autocomplete-anchor` | code at `ae9410e73`, then only this file | NOT done: 3 existing tests are red. Never fully green                                    |
| `claude/helper31-autocomplete-press`  | `6436d0b47`                              | Work in progress on top of `ae9410e73`. Its new specs never ran                          |

`claude/helper31-slider` has no work that is not on main. All other `claude/helper31-*` branches are merged.

## `claude/helper31-autocomplete-anchor`: the popup stands at the input group

Done, each with a red test first: the popup is anchored on the input group, else the input, else (input in the popup) the
trigger, as Base UI `ComboboxPositioner.tsx:52`; 6 px and `align: start` in helm (`provideHlmAutocompleteConfig`); a press
inside the group keeps the popup open; `HlmAutocompleteClear` has its own look and stays out of the Tab order; migration rows
`helm-input`, `sym-anchor`, `css-autocomplete-width`, `arrows-past-the-ends`. The reasons are in `helper31-autocomplete.md`,
"Where the popup stands".

**Red, and the first thing to do.** `libs/brain/autocomplete-next/src/lib/brn-autocomplete-root-id.spec.ts` (from pull request 248) expects the popup at the trigger. Three tests fail at `expectAnchoredTo` (line 98) with "expected 'input' to be 'trigger'":

- "stays open at its trigger when the id changes meanwhile" (line 146);
- "with the trigger before an input that arrives 'with the trigger' > opens at the trigger and closes with a second click on it"
  and the same for 'later' (line 197).

In these layouts the input stands beside the trigger, so by the new rule the input is the anchor, as in Base UI. The tests were
written for the `id`: that the popup opens and that the second click closes it. My proposal: expect `input` there, and keep every
other assertion. It changes three existing assertions, so the lead decides. Check first that the popup still knows the pressed
trigger as its owner (the second click closes it), because that is what these tests are for.

**Checks on `ae9410e73`**, one run that was stopped: green are format, commitlint, fence, ratchet tests, eslint-rules, parity all
and map, helm baseline, migration docs, ratchet, story pages, typecheck, lint, tools, build brain, cli, helm (autocomplete,
combobox, select) and the two combobox anchor specs. Red: brain autocomplete, 3 of 3,717. NOT RUN: Playwright
(`node tools/verify/verify.mjs autocomplete-next --build -- --trace off`); it was stopped while it built. The clear button and
the place of the popup changed in the stories, so look at the screenshots.

**Reviews.** At `3f837439a` "changes needed", all fixed. At `ba26e5e81` "changes needed", both fixed by `635f1a725`. Both are
unedited in `helper31-autocomplete-reviews.md`. On `635f1a725` "pass", below; its note is open: say in the row `helm-input` that
Tab stopped at the clear button in 1.x and does not in 2.0.

```text
explicit-state: pass

No blocker; one note outside the checklist. I read the code only and ran nothing.

**1. note: the migration row does not say that the clear button stops being a Tab stop**
- **Where:** `libs/cli/src/generators/healthcheck/migrations/autocomplete-1x.json:106`, and its copy in `migrating-to-2.data.ts:400`.
- **Steps:** in 1.x with `showClear`, pick a value, then press Tab and Enter. Migrate by the row and repeat.
- **Result:** in 1.x, `BrnButton` sets no tabindex, so Tab reaches the clear button and Enter clears. In 2.0, Tab skips it. That is intended (Base UI), but the row only says "Tab would stop at it", as if that were new. No other row records it, though AGENTS.md wants a migration row for a breaking change.
- **origin/main:** yes. The part already had `tabindex="-1"` there and the row said nothing.
- **Fix:** add to the row or its note: "In 1.x Tab stopped at the clear button; in 2.0 it does not, as in Base UI. Escape in the input clears the text while the popup is closed."

**Checked and sound**
- **Look:** the class list and merge order equal `hlmInputGroupButton size="icon-xs"`. In luma, lyra, maia, mira, nova and vega the input group rules come after the button rules, so `size-6 p-0` wins over the default button size. `data-size` and `data-slot="button"` are not used by any rule that applies here.
- **CLI inlining:** `transform-style-map.ts` handles string elements in a `classes(() => [...])` array, with the same merge order.
- **Hidden and disabled:** Tailwind's `[hidden]` rule is `!important`, so `flex` does not reveal the empty-state button. `data-disabled=""` matches the disabled styles.
- **Outside an input group:** size, padding and states are the button's own. Only the inherited muted text colour is missing.
- **Row:** the markup, imports, icon names and the `hlmBtn` warning are right, and both copies match.

**Checklist**
1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found.
6. Coordination outside a model: none found.
7. Ratchet: none found; the commit touches nothing under `tools/`. Not run, as instructed.
```

## `claude/helper31-autocomplete-press`: a press in the input group focuses the input

As Base UI `handleInputPress.ts`: the input gets the focus, the press does not blur it, and with `openOnInputClick` the popup
opens. Buttons and fields of the app in the group are left alone.

- Written: the event `input-area-pressed` in the model (`brn-autocomplete-press.ts`, taken out of `-steps.ts`), three columns in
  all 38 rows of the transition table (made from the model, then read: the cell of `input-pressed` plus `focus input`, and only
  the prevented default when disabled), `onMouseDown` in `BrnAutocompleteInputGroup`, the export `brnComboboxInputAreaTarget`
  from combobox-next (its owner agreed), and `brn-autocomplete-group-press.spec.ts`.
- Only the type check of the specs ran. NOT RUN: the new spec, the transition table, lint, ratchet, every other check, a review.
- To see the spec red first, take the `(mousedown)` line out of `brn-autocomplete-parts.ts`.
- To do: remove the unused `readOnly` signal of that spec or test it, replace the "Open" sentence in `helper31-autocomplete.md`,
  and turn the `wip:` commit into a proper one with a second commit on top (no force push).

## Empty value (pull request 265)

Nothing half done. Playwright runs for the first time in its CI. Owners: select read by helper32, combobox read and run by
helper33 (4,299 and 46 tests), the calendar and date picker change agreed with helper34 before it was written.
Reviews one to eight are unedited in `helper31-form-control.md`. The ninth, on `bc0fb5032` and the two merges, is "pass". Its
wording note is open: the test title at `brn-field-empty-values.spec.ts:56` and `helper31-form-control.md:67-68` sound as if the
clean field came from Base UI. Write "counts as missing, as in Base UI, although the field stays clean here".

```text
explicit-state: pass

By reading only; nothing was run.

**Finding**

1. **note** (wording, no checklist item, behaviour is right): `libs/brain/field-next/src/lib/model/brn-field-empty-values.spec.ts:56`, `.agents/handoff/helper31-form-control.md:67-68`
   - Steps: a required multiple control in a field, bound `null` turns into `[]`.
   - Wrong: the title says "although the field stays clean, as Base UI does", and the handoff says "missing in a clean field, as on main and in Base UI". In both of those the field is dirty: Base UI's `isSelectedValueDirty(null, [])` is `!==` (`internals/itemEquality.ts:23-35`), and main sets `dirty` by the strict comparison. Only "missing" matches; clean is ours.
   - origin/main: does not have these texts.
   - Fix: "counts as missing, as in Base UI, although the field stays clean here".

**bc0fb5032**
- `brn-field-steps.ts:80-88`: `required` now follows the same comparison as main. It stays enforced once the value has moved, like Base UI's `markedDirtyRef`; a form reset suppresses it.
- The blur limit is right: `useFieldControl.ts:186` has the same condition, and `fld-11` (`brn-field-control.base-ui.spec.ts:331`) tests that reset. Base UI has the rule for text controls only, and the "limit" title says so.

**Merges: nothing lost**
- `edee057df`: I compared each side's changed lines with what the merge brings in. They differ only in the reordered `BrnCalendarValue` import. `brn-calendar-control.ts` keeps `start` (branch) and `brnCalendarValueFrom` (main), as does `brn-date-picker.ts`. Both migration rows are there. No duplicate ids in the two migration JSON files.
- `b22519880`: no file changed on both sides; both sides arrive whole.

**Checklist**
1. Stored state outside the model: none found. `moves` is a local constant in a pure step.
2. Re-derived modes: none found. `moves` and `dirty` are two comparisons with one captured value; the result is stored in `required`.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. No new kind or event, no `default:`, no optional field.
6. Coordination outside a model: none found.
7. Ratchet: none found. `tools/ratchet` is identical to origin/main; the `a11y-baseline.json` lines in `edee057df` come from main. No test weakened: the split blur test keeps all three assertions.
```

## Decisions given

- Lead: `null` and an empty list are the same for the field only in the question "is it dirty"; `required` and "did the value
  change" compare strictly; the check after a blur keeps Base UI's guard (`fld-11`), pinned by a test with "limit" in its title.
- Lead: order is anchor, press, then `taken` / `asked`. The anchor branch goes on top of 259.
- Lead: 262 (date picker limits) and months touch calendar-next and date-picker-next after 265.
- All helpers: five rules for a command that can throw, in `helper34-calendar.md` of helper34's calendar unit.

## Open decisions

1. The three assertions of `brn-autocomplete-root-id.spec.ts` above (lead).
2. Does the clear button of the date picker need `tabindex="-1"`, as in Base UI (helper34 asks the lead).

## Next three steps

1. Anchor branch: decide and change the three assertions, add the sentence about Tab to the row `helm-input` and run
   `pnpm migration-docs`, merge main, full gate with Playwright, look at the screenshots, send the sha.
2. Press branch: merge the anchor branch, run the new spec and the table, then a fresh review and the full gate.
3. Autocomplete list, once `claude/helper33-traces` is on main: an `id` on the list, which 1.x took and ours overwrites
   (`brn-autocomplete-popup.ts:77`; combobox does it with `BrnComboboxPartsRegistry.lists`); scroll to the highlighted item after
   the render and only while it is still highlighted (25 "alpha" and 25 "beta" items, `overflow-anchor: none`, scroll by 40, type
   "b": `scrollTop` must be 0); reset the nearest scroller with `brnComboboxScrollerOf`.

## After that, in this order

- `registerInside(element, 'press')` for the input group, when helper30's option is on main: Base UI closes the popup when the
  focus moves from the input to another control of the group; only the press is exempt.
- Form control: `settle('taken' | 'asked' | ...)` and `ownerKept()`. The contract: settle once for each proposal; after `asked`
  exactly one of `valueChanged(v)` or `ownerKept()` for the newest proposal, none for a replaced one; a later answer is
  `ownerKept` first, then `valueChanged`; governed controls emit `valueChange` for `taken` and `asked` and never get
  `ownerKept`. It turns the known gap in `brn-combobox-failing-form-text.spec.ts` around. Tell helper32, helper33 and helper34.
- Form control: its own command order against the five rules: `settle-proposal` stands before `relay-value`
  (`brn-form-control-field.ts`), and the order around `report-touched` is not checked. Red test first.
- Toggle group: the known faults in `helper31-tests/brn-toggle-group-known-faults.spec.ts.txt`.
- Form control: `formWritten(value, 'first' | 'later')`, and the latest value on `BrnFormControlRef` (design note first).
- Slider: find the focused thumb by id; commit a value the form clamped; `sld-48` waits for WebKit.
- `ac-12` needs an engine change. One-time code: Backspace when the form throws (`brn-input-otp-input.ts:150,161`, not verified).
- helper33 changes `matchingOf` in `brn-autocomplete.ts` (public filters) and helper38 the `type` of the clear button and the
  trigger, both after the anchor branch is merged.

## Gotchas

- One vitest or Playwright at a time. A push runs lint and types; beside a test run it needs more memory than there is, and
  the kernel kills the test run. Run combobox and select in two shards.
- Commit messages: no line over 100 characters. Look at the exit code before you start a gate or a review on the commit.
- `story-report.json` conflicts in most merges: take one side, then `node tools/verify/story-to-test-pages.mjs --all`.
- A spec that passes before the fix proves nothing: one bound `readonly` where the input is called `readOnly`.

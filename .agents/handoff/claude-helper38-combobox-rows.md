# The combobox names of 1.x that the CLI reports now

Branch `claude/helper38-combobox-rows`, on `claude/helper38-type-binding` `ab86703d0`, with main `86bd11912` merged. Only `libs/cli/src/generators/healthcheck` changes.

The check "Names 2.0 does not have" read the helm names of the combobox. The rows of the brain names came later, so an app that builds its combobox from brain parts got no finding for them.

## What it reports now

| Where                                              | Names                                                                                                                                                                                                                                     | Row                                                                             |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Template                                           | `brnComboboxChipInput`, `brnComboboxContent`, `brnComboboxPopoverTrigger`, `brnComboboxLabel`, `brnComboboxSeparator`, `brnComboboxStatus`, `brnComboboxValue`, `brnComboboxPlaceholder`, `brnComboboxValueTemplate`, `brnComboboxValues` | the `brain-*` row of each                                                       |
| Template                                           | `*brnComboboxClear`, and `brnComboboxClear` on an `ng-template`. On a button it is the part of 2.0                                                                                                                                        | `brain-clear`                                                                   |
| Template                                           | `showRemove` on a helm chip                                                                                                                                                                                                               | `helm-chip-show-remove`                                                         |
| Import or export from `@spartan-ng/brain/combobox` | `BrnComboboxMultiple`, and `#ref="brnComboboxMultiple"` in a template                                                                                                                                                                     | `brain-multiple`                                                                |
| The same                                           | base class and tokens, item token, value accessors, filter functions, filter types                                                                                                                                                        | `sym-base`, `sym-item-token`, `sym-value-accessors`, `sym-filters`, `sym-types` |

It reports only, nothing is rewritten.

## Not reported, on purpose

- `root-id`: an `id` on the root is right in 1.x and in 2.0. Only a style, a script or a test that looks for the element is affected, and the template does not show that.
- `BrnComboboxFilter`, a name of the row `sym-types`: 2.0 has the same name with another signature, and the import does not show which is meant.
- The class of a part that a template shows, as `BrnComboboxContent` in `imports`. The steps for chip input, content and label name the class. The steps for popover trigger, separator, status, value, placeholder and value templates do not say to remove it from `imports`: the compiler reports it. A class that is used only in code, as in `hostDirectives` or a query, is not found either.
- `import * as x` from the entry point, a type `import('...').X`, a dynamic import, and an export inside `declare module`.
- Other rows of the map that no health check looks for: `force-invalid`, `list-id`, `css-combobox-width`, `config-filter`, `input-filter`, `multiple-value`, `spartan-invalid-trigger`. The reviewer listed them; the list may not be complete.

`BrnComboboxBase` exists in 2.0 too, as a type for the state of its model. It takes two types there and one in 1.x, so a file that writes it with two is left alone. A file that only imports it, or gives it another name, is reported.

## Tests

`removed-names-2-combobox.spec.ts`: 34 red first, and 2 more after the review. One existing case changed: a `brnComboboxPopoverTrigger` with `closeOnTriggerClick` gives two findings now, the part and the input. The old expectation is kept and the new one stands beside it.

## Review

A fresh agent reviewed `0a3d152a9`. Its text follows unedited. After it, all its points were done: the check uses `namesTakenFrom`, `BrnComboboxBase` with two types is left alone, the reference is reported, and the gaps are named above. It has not seen these changes.

---

## Summary

The check now reports the brain combobox names of 1.x in templates, and in named imports or exports from `@spartan-ng/brain/combobox`. **Verdict: approve after small changes.** No HIGH finding. There is one MEDIUM on duplicated code. The LOW ones are one false finding that the handoff already names, and gaps the handoff should name.

I found no crash, no wrong line, no wrong row and no double finding for one use. The changed test is not weakened.

## Findings

### MEDIUM · `importedNames` repeats a helper that exists · `libs/cli/src/generators/healthcheck/utils/imported-names.ts:11` · read

- **Now:** `namesTakenFrom` in `utils/module-names.ts` does the same walk: the import and export declarations, the string specifier, the named bindings, and `propertyName ?? name`. It lacks only the offset and the filter by package.
- **Should be:** add `start` to what `namesTakenFrom` returns and filter by `from` in the check. Keep the quick `text.includes(...)` test, so files that do not name the package are not parsed.

### LOW · Correct 2.0 code gets an error that cannot be cleared · `healthchecks/removed-names-2.ts`, `COMBOBOX_EXPORTS.BrnComboboxBase` · confirmed

- **Input:** `import { BrnComboboxBase } from '@spartan-ng/brain/combobox'; const s: BrnComboboxBase<string, Fruit> = m;`
- **Output:** line 1, row `sym-base`, "BrnComboboxBase becomes BrnCombobox".
- **Should be:** no finding. 2.0 exports `BrnComboboxBase<Key, Value>` from its model.
- The handoff names this limit, and few apps will import the type. The number of type arguments tells the two apart: one in 1.x, two in 2.0. The owner should accept the limit or have that checked.

### LOW · `BrnComboboxFilter` is missed, and the handoff does not say so · `healthchecks/removed-names-2.ts`, `COMBOBOX_EXPORTS` · confirmed

- **Input:** `import { BrnComboboxFilter } from '@spartan-ng/brain/combobox';`
- **Output:** nothing.
- The row `sym-types` lists this name as a 1.x one, and its signature changed (no collator, no type parameter). Not reporting it is right, because 2.0 has the same name and the import does not show which is meant.
- **Should be:** the handoff's table says "filter types" are reported, so list this one under "Not reported, on purpose".

### LOW · `#ref="brnComboboxMultiple"` is missed when the app imports the array · `healthchecks/removed-names-2.ts`, `findRemovedNames` · confirmed

- **Input:** `<div brnCombobox #r="brnComboboxMultiple"></div>`, with `BrnComboboxImports` in the component.
- **Output:** nothing for the template, and nothing for the import of `BrnComboboxImports`.
- **Should be:** a finding with `brain-multiple`, whose step already covers this reference, or a line in the handoff. With `BrnComboboxMultiple` imported by name, the import is reported.

### LOW · The reason for not reporting part classes is only partly true · `.agents/handoff/claude-helper38-combobox-rows.md`, "Not reported, on purpose" · read

- It says the finding in the template names the class where it changes. That holds for `brain-chip-input`, `brain-content` and `brain-label`.
- The steps for the popover trigger, separator, status, value, placeholder and value templates do not say to remove the class from `imports`. The compiler will report those.
- **Should be:** say that in the handoff.

### LOW · Other rows without a finding are not named · same section of the handoff · read

- The section names only `root-id`. I found no health check that uses the ids `force-invalid`, `list-id`, `css-combobox-width`, `config-filter`, `input-filter`, `multiple-value` or `spartan-invalid-trigger`.
- These are outside what the change claims, but a reader could take the list as complete.

## Checked and right

**`brnComboboxClear`, all confirmed by running**

| Input                                                                   | Result      |
| ----------------------------------------------------------------------- | ----------- |
| on a button: plain, bound, with `#c="brnComboboxClear"`, beside `*ngIf` | no finding  |
| on a button inside `<ng-template [ngIf]>`                               | no finding  |
| `<ng-template #brnComboboxClear>` (only a reference)                    | no finding  |
| `*brnComboboxClear` on a button or an `ng-container`                    | one finding |
| plain or bound on an `ng-template`                                      | one finding |

- **Names:** none of the new template names is a selector in the 2.0 brain or helm library. Of the new import names, only `BrnComboboxBase` exists in 2.0 (read).
- **Helm:** `showRemove` is an input of the 1.x chip and is absent from 2.0. It is not reported on `hlm-combobox-chips` or on another component.
- **Odd files (confirmed):**
  - Broken TypeScript, a broken decorator, a byte order mark, a default import beside named ones, and string-named imports all work.
  - An import inside a template string is ignored.
  - A comment before a name does not move the line.
  - An import shown as plain text in a `<pre>` of an html file is reported on its line. That is harmless.
  - A template tag inside a code comment is reported too. The scanner did that before this change.
- **Missed forms:** the type `import('…').X`, and an export inside `declare module`. Both are rare.
- **Steps:** I ran the check on a small 1.x app and read the messages for nine of the new names. Each had the right step.

## The changed test

It is not weakened. `[closeOnTriggerClick]` on `brnComboboxPopoverTrigger` expected one row. It now expects exactly two, in order, with `toEqual`. Both are right: the part is gone and the input is gone. The test that every row has a case still compares the full sets.

The handoff's "34 red first" is confirmed: with the old `removed-names-2.ts`, 34 of 78 tests fail.

## What I ran

- `vitest run removed-names`: 100 tests passed in 2 files.
- `removed-names-2-combobox` against the old source: 34 failed, 44 passed.
- Two throwaway probe specs, 35 inputs and one small app. Both are deleted.
- `prettier --check` on the changed files: clean.
- `tsc --noEmit` on the CLI spec config: it printed no errors, but I did not record its exit code, so the gate should confirm it.

**Not run:** lint, the ratchet, commitlint, the full CLI test suite, the build, or the check on a real 1.x app.

---

## To continue from here

- **Last gated sha:** `e148553ae`, with main `86bd11912` in it: lint, typecheck, format, commitlint, cli 2333, tools with the docs snapshot, helm baseline, ratchet, ratchet tests 88, fence 671, migration tests, migration docs, stories, parity. Only this file changed since.
- **Waits on:** `claude/helper38-type-binding`, pull request 284.
- **Checks not run:** builds, e2e, the check on a real 1.x app.
- **Next:** 1. merge main when type-binding is merged and run the gate, 2. open the pull request, 3. the unit below.

### The unit on the tooltip of an input group button

It changes the existing test case "the same on an input group button" in `tooltip-2-rewrite.spec.ts`, so that the rewrite converts these tooltips and keeps `[disabled]` on the button. This session needs the word of the owner in the session itself for that, so nothing of it is built. The lead has asked the owner, and the answer goes into the takeover file on main.

### Pull request body, ready to paste

```markdown
## PR Checklist

Please check if your PR fulfills the following requirements:

- [x] The commit message follows our
      guidelines: https://github.com/spartan-ng/spartan/blob/main/CONTRIBUTING.md#-commit-message-guidelines
- [x] Tests for the changes have been added (for bug fixes / features)
- [x] Docs have been added / updated (for bug fixes / features)
- [ ] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

## PR Type

What kind of change does this PR introduce?

- [ ] Bugfix
- [x] Feature
- [ ] Code style update (formatting, local variables)
- [ ] Refactoring (no functional changes, no api changes)
- [ ] Build related changes
- [ ] CI related changes
- [ ] Documentation content changes
- [ ] Other... Please describe:

## Which package are you modifying?

### Primitives

- [ ] accordion
- [ ] alert
- [ ] alert-dialog
- [ ] aspect-ratio
- [ ] attachment
- [ ] autocomplete
- [ ] avatar
- [ ] badge
- [ ] breadcrumb
- [ ] bubble
- [ ] button
- [ ] button-group
- [ ] calendar
- [ ] card
- [ ] carousel
- [ ] chart
- [ ] checkbox
- [ ] code-block
- [ ] collapsible
- [x] combobox
- [ ] command
- [ ] context-menu
- [ ] data-table
- [ ] date-picker
- [ ] dialog
- [ ] empty
- [ ] dropdown-menu
- [ ] field
- [ ] hover-card
- [ ] icon
- [ ] input
- [ ] input-group
- [ ] input-otp
- [ ] item
- [ ] kbd
- [ ] label
- [ ] marker
- [ ] menubar
- [ ] message
- [ ] message-scroller
- [ ] native-select
- [ ] navigation-menu
- [ ] pagination
- [ ] popover
- [ ] progress
- [ ] questionnaire
- [ ] radio-group
- [ ] resizable
- [ ] scroll-area
- [ ] select
- [ ] separator
- [ ] sheet
- [ ] sidebar
- [ ] skeleton
- [ ] slider
- [ ] sonner
- [ ] spinner
- [ ] switch
- [ ] table
- [ ] tabs
- [ ] textarea
- [ ] toggle
- [ ] toggle-group
- [ ] tooltip
- [ ] trace
- [ ] typography

### Others

- [ ] trpc
- [ ] nx
- [ ] repo
- [x] cli
- [ ] mcp

## What is the current behavior?

The health check "Names 2.0 does not have" reports the helm names of the 1.x combobox. An app that builds it from the brain parts gets no finding for the parts and names that 2.0 removed.

## What is the new behavior?

The check reports the brain parts in templates, the template form of `brnComboboxClear`, `showRemove` on a helm chip, and the names an app imports from `@spartan-ng/brain/combobox` that 2.0 does not export. It reports the file, the line and the step, and rewrites nothing.

## Does this PR introduce a breaking change?

- [ ] Yes
- [x] No

## Other information

One existing test case changed: a `brnComboboxPopoverTrigger` with `closeOnTriggerClick` expects both findings now, the part and the input.

Review: a fresh agent, approve after small changes, which are done. The text and the limits are in `.agents/handoff/claude-helper38-combobox-rows.md`. No file under `libs/brain/*-next` changes, so the explicit-state review does not apply.
```

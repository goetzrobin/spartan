# Handoff: the health check `Select 2.0` (helper38, branch `claude/helper38-select-2-check`)

Built on main, with pull requests 206 and 210.

## What it does

- `healthcheck/healthchecks/select-2.ts` reports 32 rows of the select map that 2.0 code cannot have: on the root, on a part, an
  attribute, or an import from the brain package or a helm path. It runs on brain 2.0 and skips helm copies.
- Report only, no fix. Each finding goes away when the code is changed.
- The type of a finding takes only a listed row, as in `Tooltip 2.0`.
- It reads each string of a TypeScript file, so also a template in a constant, a story or a test.
- The select is in the shared rule of pull request 210 (`OWN_PORTALS`, `isOwnRoot`): neither `Popover 2.0` nor `Brain part names
2.0` writes the popover parts on its content, inside the template too, and a select on the template itself goes to a person.
  `Popover 2.0` also leaves the inputs of a `brnPopover brnSelect` to this check.
- Of the 64 rows of the map, 32 are reported. 10 look the same in 1.x and in 2.0, among them `root-id`: an `id` on the root is right
  in both, and what finds the select by it is in other files. 19 are notices or need nothing, and 3 have a script elsewhere. The
  list of the first 9 is in the design in `claude-helper38-select-next-target.md`.

## What it finds

- In the select code of 2.0 in this repository (181 files): nothing. In the one of 1.x (130 files): 66 findings, 15 rows.
- In Lessify/localess at `3994da77`: 38 findings in 13 files outside the helm copies (`itemToString` 17, value templates
  9, placeholders 8, `showScroll` 4). In tierklinik-dobersberg/rosterd, read only: 10 findings in 6 files, all
  `itemToString`.

## The red tests before the merge of main

Four fence tests were red on this branch on purpose. All are green now, and no text had to change here:

1. `sources.test.mjs` had no entry in `DYNAMIC` for the messages of this check. The owner approved it, and the lead added it in
   `0ebabfda6`.
2. The messages of `scroll-up`, `scroll-down` and `helm-values-content` broke the grammar. helper32 corrected the three rows in pull
   request 220.

## Open

- It reads `.ts` and `.html` files, so `--brn-select-width` in a style sheet is not found.
- `Brain part names 2.0` and this check both report a `brnSelectContent` on a popover template, with the same parts. The
  second message is there on purpose: silence in one of them hid a content that the other could not read.
- Still popover advice, as on main: an `hlm-select-content` in `<ng-template brnPopoverContent>`; a `brnSelectList` there without a
  `brnSelectContent`; a content in another `ng-template` that an outlet shows. Of two contents of different libraries in one
  template the last one counts.
- Not read: `import * as`, a dynamic import, a provider with a constant or with an option in what it spreads, `[ngClass]`,
  `[class.x]`.
- On a trigger that is 2.0 already nobody reports a leftover `buttonId`, which does nothing there, so a `<label for>` with that id
  loses its button. A helm label without a group beside such a trigger is no finding either; 2.0 throws for it. With a trigger of 1.x
  the fix of `Brain Select` renames the `buttonId`, and it leaves a select with such a label to a person, with a message.
- A sentence in a string that names `<hlm-select state="open">` is a finding too, because every string is read. A template
  joined from strings outside a `@Component` is not found.
- The helm names count from a library, not from a relative path, where they are the helm copy itself.
- A `'<!--'` string before a component and a `'-->'` string after it count as one comment, also for the import.
- `[data-slot=select]` is no finding: 2.0 does not set it, but an app may.
- `Brain Select` names value templates and placeholders too, for a file it leaves to a person.

## Independent review at 61659b75c, unedited

Findings 1 to 6 and the test gaps of finding 10 are fixed after it. Finding 7 is in "Open" where it stays, 8 too, 9 is for
the owner of the select map.

```text
# Review of the Select 2.0 health check

**Verdict: request changes.** One required fix: a generated file is stale, so a CI step this commit breaks is red. That failure is not in your list or in the handoff. The detection code is sound: none of the 28 rows is wrongly reported on ordinary 2.0 select code. The MEDIUM findings are gaps to close or record.

Reviewed at 61659b75c. Paths are under `libs/cli/src/generators/healthcheck/` unless given in full.

## Findings

### BLOCKER
None.

### HIGH
**1. `pnpm migration-docs --check` fails because of this commit.**
- `select-2.ts:3` imports `select-1x.json`. The docs generator lists every check that reads a map.
- `apps/app/src/app/pages/(documentation)/documentation/(ui)/migrating-to-2.data.ts:5814` still has `healthChecks: []` for select. Regenerating changes only that line, to `['Select 2.0']`.
- Two things are red: `migration-docs --check` and "has an up to date data file" in `tools/migration/__tests__/migration-docs.test.mjs`. The CI step `parity` runs both (`.github/workflows/ci.yml:92`).
- The handoff names only the four fence tests.
- Fix: run `pnpm migration-docs` and commit the file.

### MEDIUM
**2. A brain group label is told from 2.0 code, but is sorted as "cannot be told" (`group-label`).**
- Input: `<div brnSelectGroup><div brnSelectLabel>Fruits</div></div>` inside an otherwise 2.0 brain select. None of the eight checks I ran reports it.
- It compiles, and `brnSelectLabel` now labels the trigger (`libs/brain/select-next/src/lib/brn-select-label.ts`). The group loses its name and "Fruits" registers as the label of the select.
- A `brnSelectLabel` inside a `brnSelectGroup` is never right in 2.0, and `utils/template-tree.ts` can tell nesting. Only a label with no group around it in the same template is ambiguous.

**3. The class form of `multiple-root` is reported by no check.**
- Input: `import { BrnSelectMultiple } from '@spartan-ng/brain/select'`, or `HlmSelectMultiple` from helm.
- The design leaves this row to `Names 2.0 does not have`, but that check scans tags only. `BrnSelectMultiple` is missing from `SYMBOLS` (`select-2.ts:69`).
- The compiler does catch it, as it does the other symbols that are listed.
- `HlmSelectScrollUp` has the same gap for `helm-scroll-up`.

**4. `Popover 2.0` offers a fix that contradicts this check's advice, and the step then no longer fits.**
- Input: `<div brnSelectContent *brnPopoverContent>`. `Popover 2.0` offers to accept a fix; `Select 2.0` says to do it by hand with other names.
- I ran the fix. The result is `<div brnSelectContent *brnPopoverPortal brnPopoverPopup>`.
- `Select 2.0` then still says "replace `*brnPopoverContent` with `*brnSelectPortal`", which is no longer there. It never mentions the extra `brnPopoverPopup`.
- With `align="end" offsetX="4"` on `brnPopover brnSelect`, the fix writes `alignOffset="4"` and the offset finding disappears. The select row's advice to negate the number is lost.
- The popover fix is older than this commit. The handoff's "can report the same input again" understates it. Either `Popover 2.0` leaves elements with a `brnSelect*` part alone, or this is recorded as an open bug.

**5. Templates outside a literal in `@Component` are not read (`select-2.ts:104`).**
- Inputs that give nothing: `const T = '<hlm-select state="open">'` with `template: T`, a test's `render('...')`, and a story's `template`.
- `Popover 2.0`, `Hover card 2.0` and `Names 2.0 does not have` scan the whole file, so the same constant gets `multiple-root` but not `state`. `Tooltip 2.0` has the same limit.
- `state="open"`, `(closed)` and the value templates fail silently, so this matters most there. The spec asserts this limit (`select-2.spec.ts:126`), but the handoff does not list it under "Open".

### LOW
**6. Findings that come back on correct code**
- `class="group-data-hidden:hidden"` or `not-data-hidden:flex` on `<hlm-select-value>`. The regular expression at `select-2.ts:117` has no left boundary, so it reads another element's state as the select's.
- `// import { BrnSelectValues } from '@spartan-ng/brain/select'`, the same line in a string, or `// no more BrnSelectBase` inside the braces.
- `--brn-select-width` in an HTML or TypeScript comment, or a variable of that name the app sets itself.

**7. Missed forms**
- Imports: `import * as s`, `export { … } from`, `await import(…)`.
- Provider: `provideBrnSelectConfig({ ...base, itemToString })`, a quoted key, a constant, an aliased import.
- `data-hidden`: `[ngClass]`, `[class.data-hidden:hidden]`, `*:data-hidden:` on a parent.
- `<ng-template brnPopoverContent [context] class>` and `*brnPopoverContent="…; class: 'a'"`. Only their content element is found.
- Style sheets, as the handoff says. `data-state 2.0` does read `.css` and `.scss`.
- A tag with `[class.w-1/2]="a"`, or with no space between two attributes, is skipped whole. That is the shared scanner, not this commit.

**8. `[data-slot=select]` is not reported.** The 2.0 `hlm-select` sets no such slot, so `*:data-[slot=select]:w-full` matches nothing. `Hover card 2.0` reports the equivalent. An app may set the slot itself, so leaving it out is defensible, but the reason should be recorded.

**9. Messages**
- `scroll-up` and `scroll-down` print the word "undefined" to the user: `…BrnSelectScrollUpArrow. undefined Fix:…`. This is the known map-row problem, but it should not ship like this.
- `SelectItemToString becomes BrnSelectItemEquality, BrnSelectItemToString`: the text names both, and the sample signature is the one for equality.
- `portal-context` and `placeholder` give the brain name first to helm users. The helm name follows in the step.

**10. Test gaps:** see answer 6.

## Answers

**1. False positives.** Only the cases in finding 6. I ran the finder over every `.ts` and `.html` file in the repository that mentions "select". The `select-next` libraries gave nothing. The hits were 1.x code, or files that only name the 1.x variable, such as the generated docs data and this check's own source. State-like names on other elements are ignored.

**2. False negatives.** Findings 5 and 7. Plain, `[x]`, `(x)`, `bind-`, `on-`, star forms, `import type`, generics and aliased names in an import all work.

**3. Sorting of the 63 rows.** I compared the rows with the `select-next` selectors, inputs and exports.
- **Reported (28):** right. None of these names exists in 2.0 in the reported position.
- **Handled elsewhere (6):** right for templates; wrong for the classes of `multiple-root` and the helm scroll buttons. `buttonId` left on a 2.0 `<button hlmSelectTrigger>` is reported by nobody.
- **Not tellable (10):** `group-label` is wrong (finding 2). `helm-root-element` is debatable (finding 8). `config-inject` and `unchanged-names` can be told where a type argument is written, but the compiler reports that. The rest are right.
- **Notices (19):** acceptable, and consistent with the map's own marking.

**4. Duplicates.** Yes. `Popover 2.0` repeats `state`, `offsetX`, `closed` and `closeOnOutsidePointerEvents` where an element has `brnPopover` and `brnSelect`. That is noise. The content element is harmful (finding 4). By reading, the overlap with `Brain Select` on value templates and placeholders is harmless: same advice, and this check adds the line.

**5. Messages.** Mostly actionable for both groups, with the exceptions in finding 9. The value-template, state and close-on-outside messages are good.

**6. Tests.** I tried 23 mutations: 12 killed, 11 survived. One survivor is equivalent (the null test on `value`). The others:
- No case for `hlmSelectTrigger` with `forceInvalid`, which happens halfway through a migration.
- No case for `brnSelectPortal`.
- No case for `brnPopover` with `brnSelectMultiple`.
- No `data-hidden` case for the scroll and placeholder parts, in element or attribute form (two mutants).
- No test for `import type { … }`; the spec covers only the inline `type` form.
- No test that a star attribute is not read as an input.
- No test of the Error severity or of the sort order.
- No test of the line number for a multi-line import or a multi-line class value.

No check was weakened. The commit only adds a block to `migration-findings.test.mjs`.

## What I ran
- `select-2` spec: 63 of 63 pass.
- Temporary probes: 49 inputs, all messages, eight checks on shared trees, and the fixes of `Popover 2.0` and `Brain part names 2.0`.
- 23 mutations.
- Fence tests: exactly the four known failures.
- `migration-docs --check` and its test: one failure each, caused by this commit.
- `prettier --check` on the four changed code files: clean. `tsc` on the CLI lib and spec configs: no error in the `select-2` files.

## What I only read
- The `select-next` and 1.x sources, the map, the sibling checks and the converter. The runtime effect in finding 2 is from reading the directive.

## What I did not check
- Browser behaviour, and whether `brnSelectPopup` together with `brnPopoverPopup` throws or only misbehaves.
- The full CLI suite, eslint, commitlint, the build, and the counts for the two outside repositories in the handoff.

My worktree, its symlink and my temporary files are removed. I changed nothing in the main checkout.
```

## Second look by the same agent at 8cc388e07, unedited

A, B, C, D, F and G are fixed after it, E is in "Open".

```text
# Confirmation of the Select 2.0 fixes

**Verdict: request changes.** Findings 1, 2, 3, 5 and 6 are closed. **Finding 4 is only half closed:** `Brain part names 2.0` still offers the wrong fix on the content of a select, and it runs before `Popover 2.0`. The fix for finding 3 also adds a new false report on the `index.ts` of a helm copy.

Reviewed at 8cc388e07 (code from 783e692a0). Paths are under `libs/cli/src/generators/healthcheck/`.

| Finding | Closed? | Evidence |
|---|---|---|
| 1, stale docs data | Yes | `migration-docs --check` passes, its test is 15 of 15 |
| 2, group label | Yes | Found through nested elements and `@if`; not found after the group is closed |
| 3, class imports | Yes, with a side effect | See B |
| 4, contradicting fix | **No, half** | See A and C |
| 5, templates elsewhere | Yes | Constants, `render(...)`, stories and tagged templates are read |
| 6, returning findings | Yes | Comments, `group-data-hidden:` and `not-data-hidden:` are quiet. A variable the app names itself is still reported, which is acceptable |
| 10, test gaps | All but one | See F |

## Still open or new

### MEDIUM
**A. `Brain part names 2.0` still makes the change you removed from `Popover 2.0`.**
- Input: `<div brnSelectContent *brnPopoverContent>`.
- `Popover 2.0` now leaves it alone. `healthchecks/brain-parts-2.ts` still says "accept the change".
- I ran its fix. The result is `<div brnSelectContent brnPopoverPopup *brnPopoverPortal>`, and the import becomes `BrnPopoverPopup, BrnPopoverPortal`.
- This is the outcome of the original finding: the step of `Select 2.0` names a `*brnPopoverContent` that is gone.
- The new handoff line "its fix wrote the popup of the popover on it" is therefore solved for one of two checks. The `Popover 2.0` test cannot see this, because it runs only that check.
- Fix: give `brain-parts-2.ts` the same exception, for the element and for the `BrnPopoverContent` import where only selects use it. Add a test that runs both checks.

**B. New false report: the `index.ts` of a 1.x helm select gives 7 findings.**
- Input: the CLI's own `select/files/index.ts.template` written to `libs/ui/select/src/index.ts`. It gives 7 findings that say to change generated code by hand.
- Cause: helm names now count from any path, and this file imports them from `./lib/...`. `visitMigratable` skips only files named `hlm-*` and copies recorded unchanged in `components.json`, so an index that is not recorded, or was changed, is read.
- The handoff still says the check "skips helm copies".
- Fix: ignore `Hlm*` names imported from a relative path. That also removes the false report for `import { HlmSelectValues } from './own'`. An app that imports its helm by a relative path would then be missed, but the compiler reports that.

### LOW
**C. `scrollStrategy` is missing from the inputs `Popover 2.0` leaves alone (`popover-2.ts:66`).**
- On `<div brnPopover brnSelect [scrollStrategy]="s">` both checks report it with different advice: `scrollBehavior` from one, `modal` from the other.
- The 2.0 select has no `scrollBehavior` input, so the popover advice is wrong. Adding the sixth name closes it.

**D. A template reference can now hide a real popover.**
- `has()` also matches references. `<div brnPopover #brnSelect="brnPopover" state="open" offsetX="1">` and `<div #brnSelectContent *brnPopoverContent>` are now reported by neither `Popover 2.0` nor `Select 2.0`. Before, `Popover 2.0` reported both.
- The names are unlikely. Filter out `kind === 'ref'`.

**E. Limits of reading every string**
- Prose is reported too: `it('sets <hlm-select state="open">')`, or a text that names `<hlm-select-placeholder>`. That is the price of finding 5 and worth a line under "Open".
- Strings joined outside a `@Component`, such as `'<hlm-select ' + 'state="open">'`, are not found.
- Each matching string blanks and scans a copy of the whole file. The generated docs data file took 2.4 s and the next slowest 0.3 s, so normal files are fine.

**F. One mutation of the earlier set still survives:** dropping the attribute forms (`hlmSelectPlaceholder`, `brnSelectScrollUp`) from `HIDDEN`.

**G. `brnSelectLabel` inside `<hlm-select-group>` or `[hlmSelectGroup]` is not reported.** `GROUP` matches only `brnSelectGroup`, and the helm group has that directive on its host. This mix is rare.

## Is anything of a popover or a select now reported by nobody?
- **Popover:** only the two reference cases in D. These are still reported:
  - A popover around a select, and a popover element with a select inside its content.
  - `restoreFocus`, `api-open`, the form warning, `[context]` on the template, and `data-[state=…]` classes.
- **Select:** nothing from this change. All five inputs and the content arrive in `Select 2.0`.

Reading imports from the syntax tree works for `import type`, a default beside named imports, comments between names, aliases and `export { … } from`.

## What I ran
- `select-2`, `popover-2` and both `brain-parts-2` specs: 233 of 233 pass.
- About 37 probe inputs, the fixes of `Popover 2.0` and `Brain part names 2.0` in turn, and the 1.x helm index in four workspaces.
- The finder over every tracked `.ts` and `.html` file that mentions the select. Nothing in `select-next`. The new hits are 1.x code, specs, message texts and the docs data.
- 21 mutations: 20 killed, 1 survived.
- Fence tests: exactly the four known failures, nothing weakened; the row minimum went up from 28 to 32.
- `prettier --check` on the five changed CLI files: clean. `tsc` on the lib and spec configs: no error in them.

## What I did not check
- The full CLI suite, eslint, commitlint, the build and a browser.
- The counts for the two outside repositories.
- Whether the element from A throws at runtime or only misbehaves.

My worktree, its symlink and my temporary files are removed. I changed nothing in the main checkout.
```

## Last confirmation by the same agent at db8216f56, unedited

Its three notes are open.

```text
# Last confirmation of the Select 2.0 check

**Verdict: approve.** B, C, D, F and G are closed. A is closed for the form I reported. One rarer form of A still gets contradicting advice, but no wrong template edit. It is LOW and can be recorded as open.

Reviewed at db8216f56 (code from 1070a10c6).

| Finding | Closed? | Evidence |
|---|---|---|
| A, `Brain part names 2.0` | Yes for `*brnPopoverContent`; the `ng-template` form is left (note 1) | Its fix and the one of `Popover 2.0` leave the select file unchanged, inline and with a `.html` template |
| B, index of a helm copy | Yes | Relative `Hlm*` imports are ignored; new test with the CLI's own index |
| C, `scrollStrategy` | Yes | Only `Select 2.0` reports it, with `modal` |
| D, references | Yes | `#brnSelect` and `#brnSelectContent` no longer hide a popover |
| E | Recorded as open | In the handoff |
| F, `data-hidden` attribute forms | Yes | That mutation is now killed |
| G, helm group | Yes | Works; the `hlmSelectGroup` attribute form has no test (note 3) |

## Did anything change for code that is not a 1.x brain select?
No. I ran the code from before the two popover changes (61659b75c) and the new code side by side:
- **The repository:** findings and edits of both checks on 2,792 `.ts` and `.html` files, without the health check's own folder. One file differs: `brn-dialog.service.spec.ts`, which has a 1.x brain select.
- **Same result, before and after the fix:** a real popover, dialog, combobox, autocomplete, a helm popover content, an import used only in a shared list, and the two reference cases.

| Import of `BrnPopoverContent` | Result |
|---|---|
| Used only by a select | Kept and reported for a person, no edit |
| Select and dialog in one file | The dialog is converted, the select is left |
| Select and popover, in one component or in two | The popover is converted. The import and both `imports` lists get the new popover names. The select's template keeps `*brnPopoverContent`, and `Select 2.0` still names it |
| Select and helm popover content | The import becomes `HlmPopoverImports`; the select is still named |

In the last two rows the select's template has lost its import until a person changes it. That is acceptable: brain 2.0 has no `BrnPopoverContent`, and the finding stays until it is done.

## Notes, all LOW
1. **`<ng-template brnPopoverContent><div brnSelectContent>`.** `Brain part names 2.0` still says to put `*brnPopoverPortal` and `brnPopoverPopup` on the content, and its fix renames the import to the popover parts. `Select 2.0` says `<ng-template brnSelectPortal>`. The template itself is not edited. `isSelectContent` looks only at the element that carries the directive. The "Open" entry about this form covers a missed input, not this conflict.
2. **A use in `hostDirectives` is hidden for a while.** With a select content and `hostDirectives: [BrnPopoverContent]` in one file, only the select message is shown. By reading, the other one returns once the select is changed.
3. **Two mutations survive:** dropping `hlmSelectGroup` from `GROUP`, and dropping `!isHelmUsed` in `brain-part-symbols.ts`. The second is the "select and helm popover" row above, which has no test.

## What I ran
- `select-2`, `popover-2` and both `brain-parts-2` specs: 243 of 243 pass.
- 15 probe workspaces through three checks and two fixes, on old and new code.
- 11 mutations: 9 killed, 2 survived.
- Fence tests: exactly the four known failures. `migration-docs --check`: up to date.
- `prettier --check` on the changed files: clean. `tsc` on the CLI lib and spec configs: no error in the health check folder.

No check was weakened.

## What I did not check
- The full CLI suite, eslint, commitlint, the build and a browser.
- Brain before 2.0 with a `-next` import beside a 1.x select.

My worktree, its symlink and my temporary files are removed. I changed nothing in the main checkout.
```

## Independent review of the merge with main, c84584d01, by a new agent, unedited

1, 2, 3, 4 and 7 are fixed after it; 5 and 6 are in "Open".

```text
# Review of the select merge

**Verdict: request changes.** The merge logic is right on ordinary select code, and no check was weakened. But the silence for `Select` is not always covered: I found two inputs that no check reports now, though both parents reported them. The cause is one line plus two scanners that read the same text differently.

Reviewed at c84584d01. Paths are under `libs/cli/src/generators/healthcheck/`. "All three checks" means `Brain part names 2.0`, `Popover 2.0` and `Select 2.0`.

## Findings

### MEDIUM

**1. A real popover with a commented-out select inside it is reported by nobody. This is new with the merge.**
- **Input (`a.html`):** `<div brnPopover><div *brnPopoverContent><!-- <div brnSelectContent></div> --><p>Hi</p></div></div>`
- **Result:** no finding and no edit from any of the three checks. Both parents reported it and fixed it to `brnPopoverPopup *brnPopoverPortal`.
- **Cause:** `ownPortalsIn` (`utils/brain-parts.ts:135`) gets tags from `scanTemplateTags`, which also reads HTML comments. `healthchecks/brain-parts-2.ts:203` and `Popover 2.0` then stay silent. `Select 2.0` blanks comments first (`utils/template-text.ts:3`).
- **Same root on main:** a commented-out combobox gets a wrong message there, but at least a visible one.

**2. A `<` directly before a letter in the template hides the select from `Select 2.0`, and nothing else speaks.**
- **Input A (`a.html`):** `<ng-template brnPopoverContent>@if (n<max) {<div brnSelectContent></div>}</ng-template>`. All three checks are silent. Both parents reported the template, with popover advice. This is new with the merge.
- **Input B:** `@let few = n<max;<div brnSelectContent *brnPopoverContent></div>`. Also silent, and it already was on the branch. Main reported it.
- **Cause:** `TOKEN` in `utils/template-tree.ts:17` reads `<max) {<div brnSelectContent>` as one tag, so `elementsOf` drops the div. `scanTemplateTags` still finds it, so the template counts as the select's.
- **Limits:** `n < max` with spaces works. In a TypeScript file that imports `BrnPopoverContent` by name, the import finding remains. With `BrnPopoverImports` nothing remains.
- **Effect:** the parser gap also hides every other `Select 2.0` template row on the swallowed element.

**Smallest fix for 1 and 2:**
- Ignore commented tags in `ownPortalsIn`.
- Make `elementsOf` not swallow a tag after `<letter`, for example by forbidding `<` outside quotes in `TOKEN`. I did not try that change.
- Or let `brain-parts-2.ts:203` report instead of returning nothing.
- Add both inputs as tests.

### LOW

**3. `Popover 2.0` contradicts the select on `[context]`.**
- **Input:** `<ng-template brnPopoverContent [context]="x" class="w-4"><div brnSelectContent></div></ng-template>`
- `popover-2.ts:164` does not look at `own`, so it says `brnPopoverPortalContext`. `BrnSelectPortal` exposes that input only as `brnSelectPortalContext`, so by reading the advice does not compile there.
- Both parents do the same, and main does it for the combobox. The handoff line that neither check writes the popover parts on a select's content is not fully true for this case.

**4. The class on the template is only hinted at.** For a combobox, main says where the class goes. For the select, the message only says "see the rows portal-context and portal-class". By reading, `<ng-template brnSelectPortal class>` is reported on the next run. A star form with `class:` is not.

**5. Two contents of different libraries in one template: the last one wins** (`brain-parts.ts:138`).
- **Input:** `<div *brnPopoverContent><b brnComboboxContent></b><b brnSelectContent></b></div>`
- Main named the combobox; now only the select is named. This is hardly real code.

**6. 1.x shapes that still get popover advice (same in both parents; worth a line under "Open").**
- `<ng-template brnPopoverContent><hlm-select-content/></ng-template>`: the step says to put `brnPopoverPopup` on the helm content. `Select 2.0` says nothing.
- `<div brnPopover brnSelect><div *brnPopoverContent><div brnSelectList>`, with no `brnSelectContent`: gets the popover fix automatically. `Select 2.0` reports only `brnPopover`.
- A `brnSelectContent` in a separate `<ng-template #t>` shown by an outlet: the outer template gets the popover fix.

**7. Test gaps.** Three mutations of `OWN_ROOT` survive:
- dropping `brnSelect` / `brn-select`;
- dropping the `multiple` select roots;
- making the `brn`/`hlm` prefix optional, so that a native `<select>` matches.

Only `<hlm-select>` is tested. That test (`select-2.spec.ts:286`) checks that the template is unchanged, not the message, and runs only one of the two fixes.

## Answers

1. **Is the silence always covered?** No, see 1 and 2. It is covered for:
   - content on the template, nested, and in an `ng-template`;
   - `[context]` and `class` on the template;
   - a bound `[brnPopoverContent]`, html files and constants;
   - a select inside a popover or combobox.

   A file with imports only still gets `BrnSelectContent` from `Select 2.0`. On brain 1.x, `Select 2.0` is skipped and the template is silent, as on the branch; I consider that right.
2. **Did the merge lose anything?** Only 1, 2 (input A) and 5. I compared about 50 inputs with both parents: select, combobox, autocomplete, popover, helm content and mixed files.
   - Combobox and autocomplete alone behave as on main.
   - Plain popover and helm popover are the same in all three versions.
   - The select improved: the `ng-template` and nested forms no longer get popover parts.
3. **Is `OWN_ROOT` right?** Yes. It matches `brnSelect`, `brnSelectMultiple`, `hlmSelect`, `hlm-select`, `hlmSelectMultiple` and `hlm-select-multiple`, which are all the 1.x roots, plus `brn-select` of 2.0. It does not match `<select>`, `hlm-native-select`, `brnSelectGroup` or `#brnSelect`. It also allows `hlmSelectSearch`, which does not exist, so that is harmless.
4. **Messages and tests.**
   - The names in the messages match `select-next`: `brnSelectPortal`, `brnSelectPopup`, and `BrnPopover` as a host directive of `BrnSelect`. So "brings a popover of its own" is true.
   - The tests prove the main new behaviour, with the gaps in 7.
   - No check, assertion or allowlist was weakened.

## What I ran
- The `select-2`, `popover-2`, both `brain-parts-2` and `popover-content-of-others` specs: 302 of 302 pass.
- About 50 probe inputs through the three checks and both fixes, on the merge and on both parents.
- 14 mutations: 11 killed, 3 survived.

## What I only read
- The 1.x and 2.0 select sources, the select map, the fence test change and the handoff.
- The compile result in 3 and the second-run behaviour in 4 are from reading.

## What I did not check
- The fence tests, `migration-docs --check`, the full CLI suite, lint, typecheck, format, build and a browser.
- The counts for outside repositories in the handoff.

My worktree, its symlink and my temporary files are removed. I changed nothing in the main checkout.
```

## Confirmation by the same agent at 7c0541b52, unedited

A, B and C are fixed after it. D stays: it changes only code in a comment.

```text
# Confirmation of the select merge fixes

**Verdict: approve.** Findings 1, 2, 3, 4 and 7 are closed. 5 and 6 are recorded under "Open" in the handoff. The `TOKEN` change changes no finding on the repo's real code. The new comment rule has one rare regression that writes wrong code. It is LOW, but I would take its one-token fix before this goes in.

Reviewed at 7c0541b52 (fix in eaa8e0cf9). "Old" is c84584d01, "main" is 297e649e2. Paths are under `libs/cli/src/generators/healthcheck/`.

| Finding | Closed? | Evidence |
|---|---|---|
| 1, select in a comment inside a popover | Yes | The popover gets its report and its fix again, also with a commented combobox |
| 2, `n<max` hides the select | Yes | Both inputs are now reported by `Brain part names 2.0` and `Select 2.0`, with select parts and no edit |
| 3, `[context]` advice | Yes | `Popover 2.0` no longer reports it there. The step names `brnSelectPortalContext`. That input exists in `select-next`, and its counterparts exist in `combobox-next` and `autocomplete-next` |
| 4, class of the template | Yes | Named for the `ng-template` and for the star form |
| 5 and 6 | Recorded as open | In the handoff |
| 7, test gaps | Yes | All three `OWN_ROOT` mutations are now killed |

## New, all LOW

**A. An unclosed `<!--` anywhere earlier in a TypeScript file turns the wrong fix back on.**
- **Input:** `const OPEN = '<!--';` above a component with `<div brnComboboxContent *brnPopoverContent>`. A regex `/<!--/` with a select behaves the same, and so does a `// strips <!-- markers` comment with a combobox.
- **Result:** both fixes are offered and write `brnPopoverPopup *brnPopoverPortal` on the content. Main leaves the combobox to a person, and c84584d01 left the select alone.
- **Cause:** `ownPortalsIn` in `utils/brain-parts.ts` matches comments over the whole file, and `(?:-->|$)` runs to its end. `Select 2.0` looks for comments per string, so it is not affected.
- **Fix:** drop `|$`. All 504 tests still pass without it. A `<!--` string with a `-->` string later in the file would still count as a comment.
- No file in the repo is affected.

**B. Only the content is checked for comments, not the template or root around it.**
- **Input:** `<div *brnPopoverContent><!-- <ng-template brnPopoverContent> --><b brnSelectContent></b><!-- </ng-template> --></div>`
- The commented template counts as the nearest one, so the real `div` gets the popover fix. A commented `<hlm-select>` around the content gives popover advice, without an edit.

**C. `#context` on the `ng-template` counts as a context.** `hasContext` in `healthchecks/brain-parts-2.ts` does not exclude references, as `hasClass` does. The step then has one wrong clause. No test covers it.

**D. A combobox template that is entirely in a comment** is now rewritten to popover parts inside the comment. Main reported it for a person. This follows from the comment rule and does no harm.

## The `TOKEN` change
- **Repository:** I compared the old and new `elementsOf` on 6,349 `.ts` and `.html` files (51,849 elements).
  - Two files differ: the generics in `data-table.snippets.ts`, where only the name of a false ancestor changes, and the new test input in `select-2.spec.ts`.
  - `Select 2.0` findings differ only in that spec.
- **Same result as before:** void elements, `<` and `>` in quotes, `n < max` with spaces, `{{ a<b && c>d }}`, generics and apostrophes in text.
- **Better than before:** `@if (n<max)`, `@let few = n<max;`, `{{ a<b }}` and an unclosed `<div <span>`.
- **Slightly worse:** an unquoted `<` in the tag itself, `<div ${a < b ? 1 : 2}>` in a template string. That tag is no longer an ancestor, so its closing tag can close the element around it. None is in the repo.
- **Users:** `Tabs 2.0` also uses `elementsOf`, beside `Tooltip 2.0` and `Select 2.0`. `migrate-brn-select` has its own function of that name and is not affected.

## Combobox and autocomplete against main
They are the same apart from the context step, comments and A. Over the repo, `Brain part names 2.0` and `Popover 2.0` differ from main in five files. Three hold a 1.x brain select, and two are the specs of these checks.

## What I ran
- The `select-2`, `popover-2`, both `brain-parts-2`, `popover-content-of-others`, `tooltip-2` and `tabs-2` specs: 504 of 504 pass.
- 41 probe inputs, and the repo comparison above.
- 10 mutations: 8 killed. The survivors are the `$` in A and a looser `hasContext`.

No check was weakened. The old "silent" tests are replaced by tests that require the message and an unchanged file.

## What I did not check
- `Tooltip 2.0` and `Tabs 2.0` findings over the repo directly. I compared only the element trees they read, and four generated files over 400 kB only partly.
- Fence tests, `migration-docs --check`, the full CLI suite, lint, typecheck, format, build and a browser.

My worktree, its symlink and my temporary files are removed. I changed nothing in the main checkout.
```

## Last look by the same agent at b8a8aac98, unedited

Its first leftover is in "Open". The code did not change after it.

```text
# Last look at the comment fixes

**Verdict: approve.** A, B and C are closed, each with a test that fails when its fix is taken out. The import decision did not change for real code without comments. It did change for helm content in a comment, which is harmless. Two LOW leftovers can be recorded.

Reviewed at b8a8aac98, compared with 7c0541b52 ("old").

| Finding | Closed? | Evidence |
|---|---|---|
| A, an unclosed `<!--` earlier in the file | Yes | A string, a regex and a `//` comment no longer turn the popover fix on, for the combobox and for the select |
| B, a commented template or root around the content | Yes | The real template now gets the select or combobox parts, and no edit. In a TypeScript file the import is left alone too |
| C, `#context` | Yes | The step no longer mentions a context |
| D | Open, as agreed | Unchanged |

## Did the import decision change?
- **Real code without comments: no.** The findings and edits of `Brain part names 2.0` (all eight libraries) and `Popover 2.0` are the same on 2,498 of 2,499 repo files that mention these parts. The one that differs is `select-2.spec.ts`, which holds the new test inputs. Only 62 of the files contain a comment mark at all.
- **The only popover, dialog, sheet, accordion or tabs template is in a comment: no.** The import still gets the 2.0 brain names, as before.
- **Helm content in a comment: yes.**

| Case | Old import | New import |
|---|---|---|
| Only a commented helm content | `HlmXImports` | `BrnXPopup, BrnXPortal`. With `BrnXImports`, that import stays |
| Real brain content, helm in a comment | Brain parts and `HlmXImports` | Brain parts only |
| Real helm content, brain in a comment | Brain parts and `HlmXImports` | `HlmXImports` only |

The last two are better than before: no unused import. In the first one, the text inside the comment still becomes `*hlmXPortal`, so it no longer matches the import if someone restores it. Nothing that runs is affected.

## Left over, both LOW
1. **A `'<!--'` string and a `'-->'` string around a component still count as one comment.** This is the limit I named last time, but it now also reaches the import.
   - **Input:** `const A = '<!--';`, then a component with `<hlm-dialog-content *brnDialogContent />`, then `const B = '-->';`.
   - **Result:** the template becomes `*hlmDialogPortal`, but the import becomes `BrnDialogPopup, BrnDialogPortal`. Old wrote `HlmDialogImports`, so here a correct fix became a wrong one.
   - With a combobox in the same place, the popover fix is still written, as in old.
   - No repo file is affected. Reading comments per string, as `Select 2.0` does, would close it.
2. **One mutation survives:** using the unfiltered tags for template files (`tagsIn(template.text)` in `healthchecks/brain-parts-2.ts`). The tests cover inline templates only. The code itself is right: my probe with an `.html` file behaved like the inline one.

## What I ran
- The `select-2`, `popover-2`, both `brain-parts-2` and `popover-content-of-others` specs: 313 of 313 pass.
- 23 probe inputs through both checks and both fixes, old and new, and the repo comparison above.
- 6 mutations: 5 killed, 1 survived (leftover 2).

No check was weakened.

## What I did not check
- The merge of main between the two commits, beyond seeing that these are the only changes in `libs/cli`.
- Repo files over 400 kB, fence tests, `migration-docs --check`, the full CLI suite, lint, typecheck, format, build and a browser.

My worktree, its symlink and my temporary files are removed. I changed nothing in the main checkout.
```

## For pull request 206: the confirmation of its last fixes (8be70462a), unedited

Kept here so that the head of that pull request did not change again. Its two optional notes are open.

```text
# Confirmation of the fixes after the fourth review

**Verdict: approve.** At 8be70462a, MEDIUM 1 and LOW 1 to 4 are closed. MEDIUM 2 is closed as you chose: the elements are named, not converted. I found nothing that blocks. Every changed sentence is true against select-next. For the value and placeholder parts, I ran the code each piece of advice leads to: it converts, does not give the finding again, and compiles with strict templates.

| Finding | Closed? | Changed sentence true? | Same finding again? |
|---|---|---|---|
| MEDIUM 1, `hlmSelectValuesContent` | Yes | Yes: it "has no style now", and `class="flex gap-2"` matches the map row | No |
| MEDIUM 2, the two elements | Yes, by the chosen route | Yes: 2.0 has neither element, and the advice fits plain text (note 1) | No; see below |
| LOW 1, content also shows with no value | Yes | Yes: value content always renders; the value is null in a single select and `[]` in a multiple one | No, tried for both |
| LOW 2, placeholder attribute | Yes | Yes: it now says to remove the element and put its text on the existing value | No (rare exception in note 2) |
| LOW 3, `hlmSelectValue` | Yes | Yes: it now has the simple replacement from the map row | No |
| LOW 4, wording not tested | Yes | n/a | n/a |

**MEDIUM 2:** the converter still changes the rest and keeps the two elements, and both then give NG8001 in the build. A user who accepts the fix without reading the text still gets that build error. The health check stays quiet afterwards, but the error names the element. The advice is in the block that appears once per run, in the first finding only, like the other general changes.

**LOW 4:** by reading, the new ordered list of phrases covers the four message changes that survived last time, and the new `<span hlmSelectPlaceholder/>` case covers the `/` in the lookahead. I did not re-run the mutations. The old regular expression was replaced by a stricter check, so nothing was weakened.

**LOW 5** stays, as agreed.

## Optional notes, all LOW
1. **Placeholder with markup.** "Put its text in `placeholder`" drops an icon, and our own docs example (`select--placeholder.preview.ts`) has one. The map row sends markup into the content of the value instead. The message could add "one with markup goes into the `@else` of the value".
2. **Placeholder on both the root and the value.** `<hlm-select placeholder="Pick">` with `<hlm-select-value placeholder="Pick" />` is still left to a person. A user gets there by following the advice on an early select that also has a root placeholder. "A placeholder without a value" does not describe that case. The converter rule is older than this commit, and the case is rare.

## What I ran
One vitest run, in my own worktree at 8be70462a:
- `brn-select`: 93 of 93 pass. That is 92 of the repo's own tests, including the strict compile test, plus my temporary probe with 8 templates.

Outside vitest:
- The message grammar test: 8 of 8 pass.
- `prettier --check` on the two changed files: clean.

## What I only read
- The runtime behaviour, the map rows and the test changes.

## What I did not check
- Rendering in a browser.
- The full CLI suite, lint, typecheck and build.
- The content of the docs commit 28a0c912d on top. It only adds a handoff file.

My worktree, its symlink and the probe are removed. I changed nothing in the main checkout.
```

## Review of af2a92ae4, after the merge of main, by a fresh agent, unedited

LOW 1 is fixed after it, LOW 2 and 3 are in "Open". LOW 4 is about the words of the entry that the owner approved.

```text
Verdict: approve. There are no blocking findings. LOW 1 is worth taking, because the merge made it a one-word fix.

Reviewed at af2a92ae4. Short paths are under libs/cli/src/generators/healthcheck/.

FINDINGS

HIGH / MEDIUM: none.

LOW 1 (run). A 1.x provider option beside a spread is not reported.
- Where: healthchecks/select-2.ts, the `callsOf(text, ['provideBrnSelectConfig'])` loop in `findSelectMigrations`. It reads `properties`, which is null when there is a spread.
- Input: `provideBrnSelectConfig({ ...base, itemToString: f });`
- Observed: none of the 14 checks I ran reports it.
- The merged main added `written` to utils/function-calls.ts for this case. `Names 2.0 does not have` uses it and does report `provideBrnComboboxConfig({ ...base, itemToString: f })`.
- Expected: the config-provider finding.
- I replaced `properties` with `written` in my worktree. It is then reported, `{ ...options }` alone stays quiet, and select-2.spec.ts still passes. A test for the spread form is missing.
- The handoff line "Not read: ... a provider with a spread" would then need changing.

LOW 2 (run). A leftover `buttonId` on a trigger changed by hand is reported by nobody.
- Input, with the 2.0 helm: `<button hlmSelectTrigger buttonId="f">`. No finding.
- By reading: a static attribute compiles and does nothing, so the trigger loses that id and a `<label for="f">` breaks silently.
- `<hlm-select-trigger buttonId>` is fine: `Brain Select` reports it and its fix renames the input.
- It affects only half-migrated code. Either add the input for `[hlmSelectTrigger]` or list it under "Open"; it is not there now.

LOW 3 (run). A helm label outside a group is not reported once the trigger is already 2.0.
- Input: `<hlm-select-content *hlmSelectPortal><hlm-select-label>L</hlm-select-label>...` beside `<button hlmSelectTrigger>`. No finding.
- By reading, it throws at runtime in 2.0 (`brnRequiredSelectGroup`, libs/brain/select-next/src/lib/brn-select-group.ts), with a clear message. With a 1.x trigger, the `Brain Select` fix adds the group.
- This is acceptable, but should be listed under "Open".

LOW 4 (read). The new DYNAMIC entry in tools/fence/__tests__/sources.test.mjs says the test "checks the text of every map row". For select it checks only the rows the check reports. The tooltip and removed-names entries say "every row it reports". This is wording only; the owner approved the entry, so ask before changing it.

QUESTION 1, the merge
- The merge commit has no conflict resolutions.
- `multiple-root` is split cleanly: `Names 2.0 does not have` reports the element, `Select 2.0` reports the class import.
- `itemToString` on a select, a combobox and an autocomplete in one file gives one select finding and one combobox finding. The new combobox list does not touch select code.
- Two overlaps on one piece of code remain, both recorded in the handoff:
  - `brnSelectContent` on a popover template: `Select 2.0` and `Brain part names 2.0`, naming the same parts.
  - Placeholders and value templates: also mentioned in the general text of `Brain Select`.
- `data-[state=open]:` on a popover template is reported by both `Popover 2.0` and `data-state 2.0`. This branch does not change that rule.
- I found nothing that the merge silenced. I did not run old and new code side by side; I relied on the earlier reviews for that.
- The TOKEN change also reaches the new menu code from main. The menus, tooltip and tabs specs pass.

QUESTION 2, false alarms and gaps
- I ran the finder over the repository's .ts and .html files that mention "select", except the healthcheck folder, *.data.ts and files over 400 kB. No file in select-next or that imports it gives a finding. All hits are 1.x code.
- Not reporting `root-id` is right. An id on the root is valid in both versions, and in 2.0 `<label for>` with it is the wanted form. What breaks is a selector in another file, which this check cannot tie to the select. A finding would come back on correct code on every run.
- `--brn-select-width` in a style sheet is still not found (run), as the handoff says.

QUESTION 3, messages
- I printed and read messages for most of the reported rows, including the new texts for scroll-up, scroll-down and helm-values-content. No "undefined" is left, and I found no false statement.
- I checked the less obvious ones against the 2.0 sources:
  - `provideHlmSelectConfig` accepts the popover config keys, which the scrollStrategy advice relies on.
  - `brnSelectPortalContext` exists.
  - The options of the 2.0 provider are as stated.
- Helm users often read the brain name first ("becomes placeholder on brn-select-value"), but the step then gives the helm form.
- `SelectItemToString becomes BrnSelectItemEquality, BrnSelectItemToString` is clumsy because one row serves both types. This is not new.

QUESTION 4, rules
- No check, assertion or allowlist is weakened, apart from the approved DYNAMIC entry.
- The commit messages have no AI trailers. I saw no needless code.

WHAT I RAN
- select-2 spec: 114 of 114.
- The popover, brain-parts-2, tooltip-2, tabs-2, menus-2, removed-names-2 and brn-select specs: 869 of 869.
- The fence tests `sources` and `migration-findings`: 607 of 607, so the four formerly red tests are green.
- `migration-docs --check`: up to date.
- 29 probe inputs through 14 checks, some with the 1.x helm.

NOT CHECKED: full suites, lint, typecheck, format, build, commitlint, a browser, and the outside-repository counts in the handoff.

My worktree and its symlink are removed. I changed nothing in the main checkout. Small probe files remain in [local path replaced: the reviewer's scratch folder]  (in1.json to in3.json, out1, out2, out3, out3b, scan).
```

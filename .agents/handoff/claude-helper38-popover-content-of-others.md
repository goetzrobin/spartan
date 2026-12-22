# Handoff: a 1.x brain combobox or autocomplete content on a popover template (helper38)

Branch `claude/helper38-popover-content-of-others`, from main at `75fbc4212`.

- In 1.x the brain content of a combobox and of an autocomplete stood on `*brnPopoverContent`. In 2.0 each has a portal and
  a popup of its own.
- `Popover 2.0` and `Brain part names 2.0` offered a fix that wrote the popup and the portal of the popover on it. Now
  neither changes it. `Brain part names 2.0` names the right parts, for the template and for the import, because no other
  check does. The maps of the two components did not change.
- `claude/helper38-select-2-check` does the same for `brnSelectContent`, with `isSelectContent` in the same places. Whichever
  goes in second takes the select into `ownPortalOf`; `Select 2.0` reports its template.

- The content can stand on the popover template or inside it, also in an `ng-template`. `ownPortalsIn` finds the nearest one.
  A popover around a whole combobox or autocomplete, with its root, stays a popover.
- The step says where the parts go, what to import, where a class of the template goes, and that `brnPopover` beside the root
  goes: the root of 2.0 brings its own.

## Open

- In a file with such a content and a popover, the import gets the new popover parts. The content then lacks its directive
  until a person changes it, and its finding stays until then.
- A list of parts in a file of its own, without a template, gets the popover parts, as before.
- An `hlm-select` or `brnSelect` on the element with `*brnPopoverContent` would have the same problem as a combobox root
  there. No check looks for it.
- A combobox root on `*brnDialogContent` is still rewritten, with the same problem, as before.
- The step for a root on the popover template does not say where its `let` and its `class:` go.
- The maps of the two components have no row for `brnPopover` on the root, as the select has with `brain-popover-attribute`.

## Independent review of 2615a1d17 and of `claude/helper38-select-placeholder-notes`, unedited

For this branch: 1, 2, 3, 6 and 7 are fixed after it; 4 and 5 are in "Open".

```text
# Review of two small CLI fixes

Both commits sit directly on 75fbc4212. File paths below are under `/home/user/spartan/libs/cli/src/generators/healthcheck/` unless given in full.

## Commit 1: 2615a1d17, "keep the popover parts off a 1.x combobox and autocomplete content"

**Verdict: request changes.** The fix is right when both attributes sit on one element. The nested shape still gets the wrong rewrite, and the handoff says otherwise.

### HIGH

**1. Wrong rewrite remains when the brain content is inside the popover template, not on it.**
Cause: `utils/brain-parts.ts:98-103`. `ownPortalOf` reads only the attributes of the tag that carries `brnPopoverContent`. I ran three inputs through both fixes, and the output is the same as before the commit:
- `<ng-template brnPopoverContent><div brnComboboxContent></div></ng-template>`
  - The template stays, but the import and the `imports` list are rewritten to `BrnPopoverPopup, BrnPopoverPortal`, offered as fixable.
  - The template finding tells the user to write `*brnPopoverPortal` and `brnPopoverPopup`.
  - The handoff's "Nothing is written there" is therefore false for the import.
- `<div *brnPopoverContent><div brnComboboxContent></div></div>` becomes `<div brnPopoverPopup *brnPopoverPortal><div brnComboboxContent>…`. The handoff does not mention this one.
- `<ng-container *brnPopoverContent>` around the content gets the same rewrite.

Why it matters:
- The ng-template form is the only pairing of these two parts I found in the repo outside the CLI: `/home/user/spartan/libs/brain/autocomplete/src/lib/brn-autocomplete.spec.ts:26-27`.
- The wrapper output compiles with strict templates and no diagnostic (compiled against the -next libraries).
- No check in the probe then names `brnComboboxPopup`.

This is not a regression. It is the bug the commit says it fixes. Smallest acceptable step: look for an own content inside the template element, and report instead of writing. If it is deferred, correct the handoff.

### MEDIUM

**2. The class hint is lost, and following the new message drops the class silently.**
- Where: `healthchecks/brain-parts-2.ts:197-204`. The new return comes before the `class:` branch.
- Input: `<div brnComboboxContent *brnPopoverContent="let c; class: 'a'">`.
- Before: "The portal has no class input … the class as its own class binding". Now nothing mentions it.
- The result, `*brnComboboxPortal="let c; class: 'a'"`, compiles with no diagnostic, and the portal has no class input.
- The new spec uses this exact input (`popover-content-of-others.spec.ts`, the template-file test) but does not check for the hint.

**3. The steps leave out `brnPopover` on the root.**
- 1.x wrote `<div brnPopover brnCombobox>`. In 2.0 `BrnCombobox` and `BrnAutocomplete` bring `BrnPopover` as a host directive.
- With both present, strict compilation is clean. From Angular 21.2.26's source, dev mode then throws NG0309, "matches multiple times" (read, not run).
- `select-1x.json` has a row for this (`brain-popover-attribute`). The combobox and autocomplete maps have none.
- One more sentence in the step would fix it.

### LOW

**4. Two components in one file.** A has only an own content, B has a real popover. A's `imports` still becomes `[BrnPopoverPopup, BrnPopoverPortal]`, and the import finding disappears. `needsOf` (`utils/brain-part-symbols.ts`) does not look at `own`. The handoff records this only in general terms.

**5. A shared list in another file is still rewritten.** With `p.ts` exporting `[BrnPopoverContent]` and the template in `a.ts`, `p.ts` gets the popover parts. A list in the same file is handled. This limit existed before.

**6. With `BrnPopoverImports`, only the template finding appears, and it does not say to import the new classes.** Following it literally gives warning NG8116 for the portal.

**7. Test gap.** Removing `!isHelmUsed` from the condition at `utils/brain-part-symbols.ts:301` survives all tests. No test has an own content and a helm content in one file.

### Answers to your questions

| Shape | Wrong popover rewrite gone? |
|---|---|
| Inline template, same element | yes |
| Template file | yes |
| Import | yes, when the file has only such contents |
| Shared list, same file | yes |
| `BrnPopoverImports` | yes |
| Mixed file | template yes; import still changes (partly recorded) |
| Nested content | **no** (finding 1) |

- **Other libraries:** a real popover, a helm content, `hlm-combobox-content` and `*brnDialogContent` give identical output in old and new.
- **Repo files:** old and new findings are identical on all 3,178 tracked ts/html/template/md files that mention these parts. That shows no side effect, but the repo has no same-element case to exercise the fix.
- **Truth of the messages:** the part names, selectors and portals exist in both -next libraries. The combobox form of the message compiles cleanly. `let c` still works.
- **Reported by nobody:** the class hint (2) and the inner content of the nested shape (1, already so before).

## Commit 2: acca9863e, "say where the markup and the second placeholder of a select go"

**Verdict: request changes, wording only.** It is correct for a single select and wrong for a multiple one.

### MEDIUM

**1. The condition is wrong for a multiple select.**
- Where: `healthchecks/brn-select.ts:19` and `:37`. Both new sentences say to use the `@else` of `@if (selected.value() !== null)`.
- In a multiple select `selected.value()` is always a list, `[]` when empty. See `brn-select-value-base.ts` in brain select-next, and the `values-template` row of `select-1x.json`.
- So the `@else` never renders and the placeholder silently disappears.
- `<hlm-select multiple>` with the advised content converts and compiles with no error.
- Line 37 itself says earlier that the content shows "while the value is null or an empty list", so the message disagrees with itself.
- Fix: add that a multiple select tests for an empty list.

### LOW

**2. The sentence in `SILENT_CHANGES` (line 19) uses `selected` without introducing it.** The general note never mentions `#selected="hlmSelectValue"`. When the file is fixable, the user sees only that note. Without the reference, compilation fails with TS2339, "Property 'selected' does not exist". Add the reference to the sentence.

**3. "keep one, on the value" does not fit a select with no `<hlm-select-value>`.** It should say to add one.

**4. The new sentence at line 19 is barely tested.** The spec checks only the words "One with markup goes". Inverting the condition and branch there survives.

### Does following it bring the finding back?

- **Markup in the value with the reference:** converts and compiles.
- **One placeholder, on the value:** converts and compiles.
- **`<ng-icon hlm>` kept in the markup inside the trigger:** goes to a person again, but the message already lists that case.
- **Reasons given:** the two new ones (no value, or a value that already has a placeholder) match `movePlaceholder` in `migrate-brn-select/convert-select.ts`.

## Both commits

**Checks weakened: none.** No test was removed or skipped, and there is no lint disable, allowlist or baseline change. In commit 2 one expected string was made longer.

**Ran**
- Commit 1: its new spec, both `brain-parts-2` specs and `popover-2`, 152 passed, including the strict compile tests.
- Commit 2: `brn-select-of-2`, 89 passed.
- 26 inputs through detect, fix and detect again, on old and new code, all with brain 2.0.0.
- The old/new comparison over the repo files.
- Strict compiles of the advised templates.
- 14 mutations: 10 on commit 1 (1 survived), 4 on commit 2 (1 survived).
- Prettier on the changed files: clean.

**Only read:** the -next runtime behaviour, Angular's NG0309 path, the migration maps and `migrate-dialog-portal`.

**Not checked**
- Anything in a browser, so the runtime claims (NG0309, the missing placeholder in a multiple select) come from code.
- Lint, `nx typecheck`, build, commitlint and the full test suite.
- Workspaces before 2.0 that import `-next`.
- How commit 1 merges with `claude/helper38-select-2-check`. `brnSelectContent` still gets the popover parts here, as the handoff says.

**Cleanup:** my worktrees and the `review21` folder are gone. I did not edit the main checkout or `wt-cb`.
```

## Confirmation by the same agent at 59d40a685 and 895c5927e, unedited

For this branch A, B and the two test gaps are fixed after it. For the other branch its LOW stays open.

```text
# Confirmation of two small CLI fixes

- **`claude/helper38-popover-content-of-others` (59d40a685, docs 8f3b23f1d): request changes, small.** Findings 1, 2, 3, 6 and 7 are closed, but the fix brings two new MEDIUM problems. Both are wrong advice; nothing wrong is written to a file.
- **`claude/helper38-select-placeholder-notes` (895c5927e): approve.** All four findings are closed, with one optional LOW.

## Branch 1: combobox and autocomplete content

| Finding | State |
|---|---|
| 1. Content inside the template | **Closed.** `ng-template`, wrapper element, `ng-container`, nested divs and template file: nothing is written, and the right parts are named. |
| 2. Class hint | **Closed.** Also covers a class on the `ng-template`. |
| 3. `brnPopover` on the root | **Closed.** |
| 4, 5. Two components; list in another file | Open, as recorded in the handoff. |
| 6. Import step with `BrnPopoverImports` | **Closed.** |
| 7. Test for own plus helm content | **Closed.** |

### New, MEDIUM

**A. A real popover around a whole combobox is now taken for the combobox's own template.**
- `ownPortalsIn` (`utils/brain-parts.ts`) looks only for the nearest `brnPopoverContent`. It ignores a combobox root in between.
- Inputs:
  - `<div *brnPopoverContent><div brnPopover brnCombobox><div brnComboboxContent *hlmPopoverPortal></div></div></div>`
  - `<div *brnPopoverContent><div brnCombobox><div brnComboboxContent></div></div></div>`
- On 75fbc4212 the outer popover got its correct fix. Now it gets no fix, and the step says to move its `brnPopoverContent` to the combobox parts.
- Suggested fix: skip a template when a `brnCombobox` or `brnAutocomplete` root sits between it and the content. Add both inputs as tests.
- It works when the inner combobox has its own `brnPopoverContent`, as a star or an `ng-template`.

**B. The step no longer says to remove the `ng-template`.**
- For `<ng-template brnPopoverContent><div brnComboboxContent>…`, following the step literally leaves a bare `<ng-template>` around `*brnComboboxPortal`.
- That compiles with no diagnostic for both libraries. A bare `ng-template` renders nothing, so the popup would never open (Angular semantics, not run).
- The old popover step did say "remove the ng-template". Add it for that case.

### New, LOW: two test gaps
- Removing `content.start < end` in `ownPortalsIn` survives. Test a real popover followed by a sibling content: `<div *brnPopoverContent></div><div brnComboboxContent></div>`.
- Removing the `part.library === 'popover'` guard in `templateUse` survives. Test a dialog that holds a combobox with its own popover template.

The code handles both inputs correctly today.

### Regressions looked for
- **Correct in the probe:** a real popover (star and `ng-template`), helm content, `hlm-combobox` inside a popover, dialog, dialog around a combobox, and nested popovers.
- **Repo comparison against 75fbc4212:** of 3,179 files, one differs, `libs/brain/autocomplete/src/lib/brn-autocomplete.spec.ts`. That is the intended change.

## Branch 2: select placeholder

| Finding | State |
|---|---|
| 1. Multiple select | **Closed.** Both sentences name the test for an empty list. |
| 2. `#selected` reference | **Closed.** |
| 3. No value in the select | **Closed.** "add a `<hlm-select-value>` where there is none". |
| 4. Test of the general sentence | **Closed.** The inverted branch now fails. |

**LOW, optional:** `selected.value()` is `unknown`, so the obvious test, `selected.value().length > 0`, fails with TS2571. A component method that takes `unknown` compiles. The map row says this; the message does not.

## What I ran
- **Specs:** branch 1 (`popover-content-of-others`, `brain-parts-2`, `popover-2`) 168 passed; branch 2 (`brn-select*`) 94 passed.
- **Probe:** 25 inputs through detect and fix, on 75fbc4212 and on the new code.
- **Strict compiles:** the advised templates, including the leftover `ng-template` and the multiple select.
- **Mutations:** 9 in total, 2 survived (the two gaps above).
- **Prettier:** clean on the changed files.
- **Weakened checks:** none.

**Not checked:** browser behaviour, lint, typecheck, build, commitlint, the full suite, and workspaces before 2.0.

**Note on test runs:** one spec run and part of the mutation run overlapped by accident, so two vitest processes ran at once for a while. I repeated the branch 1 specs alone afterwards; 168 is that result.

**Cleanup:** I removed only my own worktrees and folder. The `wt-cb` worktree is no longer listed; I did not touch it.
```

## Last look by the same agent at f3482c94d, unedited

Both misjudged roots and the test gap are fixed after it.

```text
# Last look at the two small CLI fixes

**Verdict for f3482c94d: approve.** B and both test gaps are closed. A is closed for the inputs I gave, but one real 1.x root is missing from the rule. It is LOW: the user gets wrong advice, and nothing wrong is written. I would add it before the merge, because it is a one-word change.

| Item | State |
|---|---|
| A. Popover around a whole combobox | **Closed** for both inputs: the outer popover gets its own fix again. One root is missed, see below. |
| B. Remove the `ng-template` | **Closed.** The step says it only for an `ng-template`. |
| Gap: end of the template | **Closed.** The mutation now fails 2 tests. |
| Gap: popover guard for a dialog | **Closed.** The mutation now fails 2 tests. |

## The root rule

**Judged right**
- **Root outside the template:** goes to a person, with a star, a wrapper or an `ng-template`.
- **No root in the file:** goes to a person.
- **Multiple combobox:** right inside its own root and as a whole one in a popover. I ran `hlm-combobox-multiple` in both places, `hlmComboboxMultiple` around the content, and `brnCombobox [multiple]` as the root. The brain multiple has the selector `[brnCombobox]`, so it is covered.
- **A combobox in another combobox's content:** each template goes to its own content, with stars, with `ng-template`s, and with a helm portal on the inner one.
- **Other parts**, such as `brnComboboxList` and `brnComboboxAnchor`, are not taken for a root.

**Misjudged, both LOW**
1. **`hlm-autocomplete-search` and `[hlmAutocompleteSearch]` are not known as roots.**
   - They are a real 1.x root: `libs/helm/autocomplete/src/lib/hlm-autocomplete-search.ts:7`.
   - Input: `<div *brnPopoverContent><hlm-autocomplete-search><i brnAutocompleteContent></i></hlm-autocomplete-search></div>`. The outer popover gets no fix and the wrong step.
   - Fix: `(?:-?(?:multiple|search))?` in `OWN_ROOT`, with a test. The brain search uses `[brnAutocomplete]` and is fine.
2. **A root on the template element itself.**
   - Input: `<div brnCombobox *brnPopoverContent><i brnComboboxContent></i></div>`. This is also a popover around a whole combobox, but `template.start < root.tag.start` excludes it.
   - `<=` would cover it. This shape is rare, so recording it is enough.

**Test gap, LOW:** removing `multiple` from `OWN_ROOT` survives. One test with `hlm-combobox-multiple` closes it, and the search root could go in the same table.

## What I ran
- **Specs:** `popover-content-of-others`, `brain-parts-2` and `popover-2`, 178 passed.
- **Probe:** 20 template shapes.
- **Mutations:** 5, of which 1 survived (the gap above).
- **Repo files:** outside the handoff note, only `brn-autocomplete.spec.ts` holds such a template, as intended.
- **Prettier:** clean on the three changed files.
- **Weakened checks:** none.

**Not checked:** browser, lint, typecheck, build, commitlint, the full suite, and the docs commit 83f2aa26a on top.

**Cleanup:** my worktree and folder are removed. `wt-c2` is untouched.
```

## Independent review of 1088dcd94 by another agent, unedited

1, 2 and 3 are fixed after it: a root on the popover template itself goes to a person, also without a brain content in it.

```text
# Review of 1088dcd94

**Verdict: request changes, for one medium finding on the `<=` half.** The `search` half is correct. `<=` classifies the template correctly, but it now triggers an automatic rewrite whose 2.0 output looks broken. I established that by reading the code, not by running it. If you accept that as a wider problem of the popover fix (see the last point of finding 1), the commit is otherwise fine to approve.

## Findings

**1. Medium: root on the template element gets a rewrite that ties the popup to the wrong popover.** `libs/cli/src/generators/healthcheck/utils/brain-parts.ts:129`, fixed in place by the test "takes a root on the popover template itself for a whole one".
- Input: `<div brnCombobox *brnPopoverContent><b brnComboboxContent></b></div>` inside a `brnPopover`.
- Output now: `<div brnCombobox brnPopoverPopup *brnPopoverPortal>…`. The parent commit left this to a person.
- In 2.0, `brnCombobox` has `BrnPopover` as a host directive (`libs/brain/combobox-next/src/lib/brn-combobox.ts:203`). `brnAutocomplete` does too (`autocomplete-next/src/lib/brn-autocomplete.ts:136`).
- `brnPopoverPopup` finds its popover with a plain `inject(BrnPopover)`, without `skipSelf` (`popover-next/src/lib/brn-popover-parent.ts:27`). Angular looks at the element itself first, so the popup should register with the combobox's own popover, not the outer one.
- In 1.x the plain brain root had no popover of its own (`inject(BrnPopover, { optional: true })`), so the old markup used the outer one.
- Suggested fix: keep the `<=` classification, but leave this shape to a person with a step such as "put brnPopoverPortal and brnPopoverPopup on an element of their own around brnCombobox". Alternatively, have the fix write that wrapper.
- Going back to `<` is not a real fix. The parent's step told the person to use `*brnComboboxPortal`, which is also wrong here.
- The same rewrite already happened before this commit when the template holds no `brn…Content` attribute, e.g. `<hlm-combobox *brnPopoverContent>` with helm content. So the problem is wider than this commit, which adds one more shape to it.

**2. Low: no test limits what the pattern matches.** `brain-parts.ts:101`. Two mutations keep all 42 tests green:
- Allowing any suffix (`.*$`), so `hlmComboboxTrigger` or `brnComboboxList` would count as a root.
- Dropping `kind !== 'ref'` in `isOwnRoot`, so `#brnCombobox` would count as a root.

The code is right in both cases. One negative case for each would hold it.

**3. Nit: two of the four new `knows the root of` cases use parts that do not exist.** They are `hlmComboboxSearch` and `hlm-autocomplete-multiple`, a result of `describe.each`. The real forms `hlm-autocomplete-search` (element) and `hlmComboboxMultiple` (attribute) have no test. My probe shows both work.

## Answers

**1. Pattern.** Right for every real 1.x root:
- Brain: `[brnCombobox]` (single and multiple) and `[brnAutocomplete]` (plain and search).
- Helm and the CLI templates: `hlmCombobox`, `hlmComboboxMultiple`, `hlmAutocomplete`, `hlmAutocompleteSearch`, each as attribute and element.
- A search of the git history of these libraries found no other root selector.
- It matches no real part that is not a root. I probed Trigger, Value, Values, Chips, Input, Label, List, Portal, Group and Status. It also accepts names that do not exist, such as `hlmComboboxSearch` and `brn-combobox`, which is harmless.

**2. `<=`.** The classification is right in every order I probed:

| Shape | Result |
|---|---|
| Root and template on one element, either attribute order, also on `ng-template` | popover fix (but see finding 1) |
| Root outside, template inside | person |
| Content on the template element, with or without the root there | person |
| Root on the outer template, second template inside | inner one to a person, outer one stays a popover |
| Root outside and a second root on the template | popover fix |
| Sibling root that does not hold the content | person |
| `#brnCombobox` reference | person |

One odd case predates `<=`: an autocomplete root around a `brnComboboxContent` counts as its root, because roots are not matched by library. I don't consider that markup realistic.

**3. Other changes, tests, checks.**
- Only the pattern, the comparison and three added test blocks changed. Compared with the parent, only the `search` and same-element shapes changed result.
- With the parent code, 4 of the 42 tests fail. The `multiple` cases pass there, so they are new coverage, not a fix. The commit title suggests otherwise.
- These mutations are caught, 2 failures each: `<=` to `<`, no `search`, no `multiple`, no hyphen, no order check.
- No check was weakened and no test was removed.

## Ran
- `popover-content-of-others`: 42 passed. All of `src/generators/healthcheck`: 39 files, 1298 tests passed.
- 7 mutations, the new spec against the parent code, and a 16-shape probe on both versions.

## Only read
- The 2.0 dependency lookup behind finding 1. I tried to prove it in the brain library's Node server project, but the popup does not render there, so I have no runtime proof. A browser test with the two elements would settle it.
- The selectors and the two calling health checks.

## Not checked
Lint, format, typecheck, build, commitlint, and any real app migration.

## Side effects to know about
- **Browser rule:** my first attempt at that proof ran `npx vitest` in `libs/brain`, which I had not noticed uses Playwright. It tried to start Chromium and failed because the browser is not installed. No browser ran, and I did not retry it.
- **Main checkout cache:** through the `node_modules` symlink, that run wrote to the Vite cache in `/home/user/spartan/node_modules/.vitest/brain`. I deleted the one temp folder it created. It also refreshed `results.json` and two `deps___vitest_vm__` folders, which I left; they are generated cache.
- **Clean-up:** the worktree, the symlink and my scratch files are removed.
- **Not mine:** at the end the main checkout showed a modified `libs/cli/src/generators/healthcheck/healthchecks/brn-select-of-2.spec.ts`. I did not touch that file, and it was not listed as modified at 11:51.
```

## Confirmation by the same agent at 87653b800, unedited

Its points are in "Open". The code did not change after it.

```text
# Confirmation of the root fix

**Verdict: confirmed, approve.** I reviewed 87653b800 at the branch tip e9724189a, which only adds a handoff note on top. Findings 1 to 3 are closed. Two low points remain; neither blocks.

**One full run was red.** 1309 of 1310 health check tests passed. The failure was `brn-select-of-2.spec.ts` > "writes templates that compile with strict templates…", a file this commit does not touch. It passed alone right after (87 of 87, that test in 20 s). It compiles with a 60 s limit and the machine was loaded (about 9), so a timeout is likely. But my output filter dropped the error message, so I can't say that for certain. Check it in your own full run.

## Findings
1. **Closed.** A root on the `*brnPopoverContent` element now goes to a person and its template is left alone. I tried:
   - `<hlm-combobox *brnPopoverContent>`, without brain content
   - `<div brnCombobox *brnPopoverContent>` with content
   - the reversed attribute order
   - `<hlm-autocomplete-search *brnPopoverContent>`

   `popover-2` stays silent there, so there is one template finding, not two.
2. **Closed.** Both mutations that survived before now fail: any suffix (6 tests), and references counted as roots (2 tests).
3. **Closed.** The real forms `hlm-autocomplete-search` and `hlmComboboxMultiple` now have cases. The invented names are still there beside them, which is harmless.

I also removed the new step, removed the `popover-2` guard, and put `<` back. Each makes tests fail (4, 4 and 2).

## Is the step true?
Yes, from reading the 2.0 code; I have not run it in a browser. With `<div brnPopoverPopup *brnPopoverPortal><hlm-combobox>…` the popup's own element has no popover, so it finds the outer one. The health check reports nothing on that result. Any `brnComboboxContent` inside the root still needs its own migration, and this step does not mention it.

## The import
`BrnPopoverContent` still becomes `BrnPopoverPopup, BrnPopoverPortal` automatically. Those are the classes the step needs. Until the person edits the template, `*brnPopoverContent` has no directive behind it. The finding stays until then, and the handoff note already describes this state for own content.

## Anything else changed?
- **Real popover around a whole combobox:** same fix as before.
- **Helm content on the template element:** still becomes `*hlmPopoverPortal`.
- **Own content, `ng-template`, dialog templates:** the new code does not reach them.
- **Repo files:** the fix changes four CLI files. A search of `apps` and `libs` outside the health check found no single-line tag with a root and a `*brnPopoverContent` or `*brnDialogContent` on it.
- **Checks:** none weakened. The test that expected the wrong rewrite was replaced by one that expects the step.

## Remaining, low
- **The step drops the template's value** (`brain-parts-2.ts`, new `report`). For `<hlm-combobox *brnPopoverContent="let x; class: 'a'">` it says to remove the directive, but not to carry over `let x` or the class. The ordinary popover step does mention the class. One added clause would fix it.
- **Dialogs have the same problem, from before this commit.** `<div brnCombobox *brnDialogContent>` is still rewritten automatically to `<div brnCombobox brnDialogPopup *brnDialogPortal>`. The 2.0 dialog popup also uses a plain `inject(BrnPopover)` (`libs/brain/dialog-next/src/lib/brn-dialog.ts:172`), so it should pick the combobox's popover. The handoff note records the select gap but not this one; I would add it there or fix it separately.
- **Nit, contrived:** with `hlmPopoverContent` and a root on one element, the import becomes `HlmPopoverImports` while the step names the brain parts.

## Not checked
Lint, format, typecheck, build, commitlint, and browser behaviour.

## Clean-up
My worktree, its symlink and my files are removed. Vitest ran only in `libs/cli`, one process at a time, with its cache inside my worktree. I did not touch `wt-c3`, and the main checkout showed no changes at the end.
```

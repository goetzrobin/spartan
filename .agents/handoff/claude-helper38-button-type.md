# type="submit" on the 1.x buttons in a form

Branch `claude/helper38-button-type`, on top of `claude/helper38-old-fixes`.

A 1.x button (`hlmBtn`, `brnButton`) set no type, so in a form the browser made it a submit button. The button of 2.0 has the type button. The check `Button type` and the generator `migrate-button-type` write `type="submit"` on the buttons that submitted, once per workspace (`button-type` in `components.json`).

| The button                                                                                                     | What happens                                                            |
| -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| no type, in a form of the same template or with a `form` attribute                                             | gets `type="submit"`; one with a `(click)` too, and the report names it |
| has a part that set the type button in 1.x (a trigger, a toggle, ...)                                          | stays                                                                   |
| has a trigger or item of the CDK or of a menu of an early release, or the previous or close button of Material | stays                                                                   |
| has a directive of the user that sets the type button                                                          | stays; one that binds a type the code does not say is reported          |
| closes its popup, or is in a template that can be shown outside of the form                                    | is reported                                                             |
| is in a constant or a story, or has a tag that cannot be read                                                  | is reported                                                             |

`TYPED_IN_1X` (65 names) and `TYPED_IN_2_ONLY` (25) are read from the sources of `libs/brain` and `libs/helm` by a test. That test has to change when the 1.x libraries are removed.

## localess

A run of the whole migration on a local copy, at `8f334fd35`: 22 buttons in 11 files got the type, 17 of them have a `(click)`, none was left, and a second run changed nothing. The build has 91 errors, as many as before this check. The commits after that change nothing for localess: the check still finds the same 22 buttons, and none to report.

## Known limits

- A button in a component used inside another template's form is not seen. The report says so.
- A directive that sets the type of its button is not known when it is of another library, or when its selector has a class or a value. The report says so.
- `hlmCarouselNext`, `hlmCarouselPrevious` and `hlmSidebarTrigger` set no type in 1.x, so in a form they submitted. The carousel buttons no longer do in 2.0, which is most likely wanted. Nothing reports it.
- A template that a constant puts together from several strings is not read as one.
- Brain with a range that cannot be read (`workspace:*`, `catalog:`): the check is skipped, as each rewrite that runs once.

## For the lead

1. **Step text of the row `type-button` in `button-1x.json`, proposed, not edited:** "Add type=\"submit\" to every brnButton or hlmBtn button in a form that has no type and submitted the form. A trigger, a toggle or another part that set type=\"button\" in 1.x needs none." With the check merged, `by` can become `script`.
2. **Triggers without `hlmBtn` changed the other way.** The reviewer rendered both versions: a plain `<button hlmDialogTrigger>` in a form is a button in 1.x and submits in 2.0. The same holds for the popover, sheet, alert dialog and drawer triggers. No check reports it, and the row `trigger-type` of `popover-1x.json` says only that the input is gone. This needs a change of its own.
3. **The test of the two lists does not run when the libraries change.** The `cli` test target has no `libs/brain` or `libs/helm` among its inputs, so `nx affected` skips it and a cached pass stays valid. Other CLI specs that read these folders have the same gap. `libs/cli/project.json` is outside of my files.

## Reviews

One agent that did not write the code reviewed it four times, last at `fe3a107cc`. Its texts follow unedited.

## Review: button type health check, `f229e67b7..8f334fd35`

**Verdict: changes requested, small ones.** The core works: the rewrite is correct, `type="submit"` always won in the 2.0 renders, and the 1.x list matches the 1.x libraries except for one spelling. Fix before merge:

- Buttons that a CDK, Material or own directive typed in 1.x are turned into submit buttons (finding 1).
- No test notices when the check is not registered, or runs in the wrong place (finding 2).

How I tested: the cli specs and my own probe specs ran against the check, its fix and the whole health check generator. The 1.x and 2.0 libraries were rendered in Chromium, with real clicks and counted submits. The preinstalled Chromium is build 1243, older than the one this Playwright version asks for.

"Confirmed" means I ran it. "Read" means I only read the code.

`button-type-2.ts` and its spec are in `libs/cli/src/generators/healthcheck/healthchecks/`.

### HIGH

**1. Buttons that did not submit in 1.x become submit buttons, when a directive outside spartan set their type** · `button-type-2.ts:12`, `:104`, `:170` · confirmed (Material: rewrite confirmed, type only from memory)

`TYPED_IN_1X` holds only spartan attributes. Any other directive counts as "sets no type".

| Button in a form                                                      | 1.x               | 2.0, untouched    | 2.0, after the fix |
| --------------------------------------------------------------------- | ----------------- | ----------------- | ------------------ |
| `<button hlmBtn [cdkMenuTriggerFor]="m">`                             | button, 0 submits | button, 0 submits | submit, 1 submit   |
| `<button hlmBtn cdkMenuItem>`                                         | button, 0         | button, 0         | submit, 1          |
| `<button hlmBtn cdkStepperPrevious>`                                  | button, 0         | button, 0         | submit, 1          |
| `<button hlmBtn appX>`, own directive with `host: { type: 'button' }` | button, 0         | button, 0         | submit, 1          |

- Seen output: `<form><button type="submit" hlmBtn [cdkMenuTriggerFor]="m">x</button>…`. The message says "It submitted the form in 1.x", which is false.
- `matStepperPrevious` and `mat-dialog-close` are rewritten too. I did not render Material; from memory both set the type button.
- Should be: add the CDK and Material names (`cdkMenuTriggerFor`, `cdkMenuItem`, `cdkMenuItemCheckbox`, `cdkMenuItemRadio`, `cdkStepperPrevious`, `matStepperPrevious`, `mat-dialog-close`, `matDialogClose`) to the names that are skipped. An own directive cannot be known from the template, so either report buttons with an unknown attribute or name this as a second known limit.
- `cdkContextMenuTriggerFor` must not be added. It sets no type, and the button does submit in 1.x (confirmed).

**2. Nothing fails when the check is not registered, or runs last** · `libs/cli/src/generators/healthcheck/generator.ts:94` · confirmed

- With `buttonType2Healthcheck` removed from the list, all 1833 tests of the health check folder pass.
- With it moved to the end of the list, the generator spec and the button-type specs pass (51 tests). The comment there says the order matters.
- Should be: one test that runs `healthcheckGenerator` with `autoFix` on a template with a plain button, a 1.x trigger and `[brnMenuTriggerFor]`, and checks the result.

### MEDIUM

**3. `[brnMenuTriggerFor]` is called a submit button, and becomes one if the menu fix is declined** · `button-type-2.ts:12` · confirmed

- Input: `<form><button hlmBtn [brnMenuTriggerFor]="m">x</button></form>`.
- Every check looks before any fix runs, so the report says "It submitted the form in 1.x". It did not: the menu fix maps this trigger to `hlmDropdownMenuTrigger`, which is typed in 1.x.
- With all fixes accepted the result is right, because the menu fix runs first and renames it.
- The button fix alone (menu fix declined, or `migrate-button-type` by hand) writes `type="submit"` on the menu trigger. `[hlmMenuTriggerFor]` behaves the same.
- Should be: add the older menu names (`brnMenuTriggerFor`, `hlmMenuItem`, `hlmMenuItemCheckbox`, `hlmMenuItemRadio`, `hlmMenuBarItem`) to the skipped names.

**4. One reported button keeps the rewrite running, also on code written for 2.0** · `button-type-2.ts:230` · confirmed

- Steps: a form has a plain button and a `hlmDialogClose` button. The fix rewrites the first and records nothing. Later someone adds `<form><button hlmBtn>Written for 2.0</button></form>`.
- The next check says that new button "submitted the form in 1.x", and the fix makes it `type="submit"`.
- By hand is no way out. `migrateButtonType(tree, true)` with one button left also records nothing.
- This contradicts `libs/cli/src/generators/healthcheck/migrations/README.md:333`, which now says `migrate-button-type` adds its entry when called by hand. `migrate-sheet-side` does record in that case (`sheet-2.ts`, `migrateSheetSide`).
- Should be: record when run by hand, as the sheet does, or correct the README. The report could also say that the rewrite stays open until these buttons have a type.

**5. Buttons that submitted are missed without a word, and the rewrite is then recorded as done** · `button-type-2.ts:169`, `:95` · confirmed

All of these stayed unchanged, had no finding, and got `appliedMigrations: ["button-type"]`:

| Input                                                                                  | Why                                                          |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `template: "<form><button hlmBtn class=\"w-full\">x</button></form>"`                  | the tag scanner cannot read escaped quotes in the button tag |
| `template: '<form><button\n\thlmBtn>x</button></form>'`, with `\n` and `\t` as escapes | same scanner                                                 |
| `const t = '<form>…'; @Component({ template: t })`                                     | only literals inside `@Component` are read                   |
| a story: `render: () => ({ template: '<form>…' })`                                     | same                                                         |
| `<button class="a"hlmBtn>`                                                             | no white space between the attributes                        |

- The report names only one known limit. After the record is written, nothing looks again.
- Should be: `stringTextsOf` in `template-text.ts` already finds templates in constants and stories, so those can at least be reported. For the rest, extend `BUTTON_TYPE_LIMIT`.

**6. The test that derives the lists does not run when the libraries change** · `button-type-2.spec.ts`, `partsOf` · confirmed

- The Nx graph has no dependency from `cli` to anything, and its test inputs are `default` and `^production`. CI runs `nx affected -t test`.
- A new 2.0 part that sets a type therefore does not start this test, and a cached pass stays valid.
- Should be: add `libs/brain` and `libs/helm` sources to the inputs of the `cli` test target. Other cli specs that read those folders have the same gap.

### LOW

**7. `hlm-command-item` is missing from `TYPED_IN_1X`, and the test cannot see it** · spec, selector pattern `\[(\w+)\]` · confirmed

- The 1.x selector is `button[hlmCommandItem],button[hlm-command-item]`. `\w` does not match a dash, so the second name is dropped silently.
- `<button hlm-command-item hlmBtn>` in a form is rewritten to submit. In 1.x it was a button with 0 submits.
- The same pattern drops `hlm-message-scroller-button` in 2.0.
- Fix: `[\w-]+` in the pattern, and both names in the lists.

**8. 1.x buttons without `hlmBtn` on them are neither rewritten nor reported** · `button-type-2.ts:105` · output confirmed, types read

- `hlmCarouselNext`, `hlmCarouselPrevious` and `hlmSidebarTrigger` apply `HlmButton` themselves and set no type in 1.x. In a form they submitted.
- The 2.0 carousel buttons get the type button. The result is probably what people want, but it is a silent change. One sentence in the report is enough.

**9. Several mutations survive the tests** · spec · confirmed

All 33 button-type tests still pass after each of these changes:

- removing `attr.form`
- counting `#ref` and `(output)` as attributes
- keeping only `If` in `SHOWN_IN_PLACE`
- ignoring `namesForm` when the reason is worked out
- dropping `TYPED_IN_2_ONLY`
- dropping `brn` from `CLOSE`
- removing the "(or `type="button"` when its (click)…)" hint, which is the subject of the second commit

**10. Two buttons on one line are reported as one** · `button-type-2.ts:250` · confirmed

- The runner drops messages with the same text. Five buttons on one line gave two messages. The fix still writes all five.

**11. `TYPE="button"` in capitals is not seen as a type** · `button-type-2.ts:106` · confirmed

- `<button hlmBtn TYPE="button">` becomes `<button type="submit" hlmBtn TYPE="button">` and submits. It did not in 1.x. Very rare; comparing in lower case fixes it.

**12. Two helpers find the quote of a string** · `button-type-2.ts:152`, `sheet-2.ts:111` · read

- `quoteAt` is the better one, because it uses the syntax tree. It could be shared. `ts.createSourceFile` also runs again for each button instead of once per file.

### Related, outside this diff

**Triggers without `hlmBtn` changed the other way** · confirmed

- `<button hlmDialogTrigger>` in a form is a button in 1.x and submits in 2.0. The same holds for the popover, sheet, alert dialog and drawer triggers (each rendered: 1.x 0 submits, 2.0 1 submit).
- No check reports this. `popover-1x.json`, row `trigger-type`, says only that the input is gone, not that the default changed.
- For a user this is worse than a button that stops submitting. It needs its own change.

### Checked and correct

- **Rewrite and syntax:** strings in all three quotes, concatenated strings, strings inside `${}`, escaped quotes in the form tag or in a `(click)`, CRLF, self-closing tags, `>` inside values, comments, two components in one file, nested forms, a form inside a portal, unclosed elements, `*ngIf` before or after `hlmBtn`, and `@if`, `@for`, `@switch`, `@defer`. No output was broken code.
- **Bound types:** `bind-type`, `bind-attr.type`, `attr.type="{{t}}"` and `type="{{t}}"` are left alone.
- **False form matches:** `@if (i<form.length && i>0)` makes the check see a form that is not there, so the button is rewritten. That only writes down what 1.x did anyway.
- **Lists:** a second derivation with the TypeScript syntax tree agrees with both lists, apart from the dashed names. `hlmQuestionnaireSubmit` is rightly absent, because it sets submit itself.
- **The test's code pattern:** it relies on a decorator that ends with `})` on its own line. A one-line decorator could be read into the next class. No current file is affected.
- **CDK:** `CdkMenuTrigger` and `CdkMenuItem` set the type button in their constructor, only on a `<button>` that has no type. `CdkContextMenuTrigger` sets none. The test's assumption is right.
- **Runs once:**
  - `startedOn: 2`, given as a number, skips the check. `startedOn: "1"` and a broken record do not.
  - `2.0.0-beta.1` counts as 2.0.
  - `workspace:*`, `catalog:`, `latest` and `>=1.0.0` skip without a record, as the shared rewrite code does for every rewrite.
  - A second full health check changed nothing. A 1.x workspace is left alone and not recorded.
- **Explicit submit wins in 2.0:** rendered type submit and one submit per click for `hlmBtn` and `brnButton` alone, and for `hlmBtn` with the tooltip, popover, dialog, dropdown menu, context menu, hover card and collapsible triggers, and with the dialog, sheet and drawer close parts. Also `hlmAlertDialogAction` on its own.
- **Not rendered:** carousel, sidebar, toast, questionnaire, autocomplete, combobox and navigation menu parts.
- **The existing specs:** all 33 button-type tests pass as committed. Removing `attr.type`, the `*` portal rule, the cut at the nearest form, the sort, or the record in `detect` makes them fail, as it should.

---

## Second review: button type health check, commit `6d4e6a0b8`

**Verdict: changes requested, smaller than before.** Every finding you answered with code is fixed, except for gaps in how the user's own directives are read. That new code has one serious bug (A): one directive in the user's project can switch the whole check off without a word. Fix A and B before merge; C is cheap.

I ran my probes, 13 mutations and a Chromium render on the new tip. All of it is confirmed by running unless marked "read". `button-type-2.ts` is in `libs/cli/src/generators/healthcheck/healthchecks/`.

### Earlier findings

| #   | Result                                            | What I saw                                                                                                                                                                                        |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Fixed for CDK, Material and simple own directives | All eight names, `host: { type: 'button' }` and hosted spartan parts are left alone. `cdkContextMenuTriggerFor` is still rewritten, which is right. Gaps: A, B, D                                 |
| 2   | Fixed                                             | With the registration removed, 1 test fails                                                                                                                                                       |
| 3   | Fixed                                             | `[brnMenuTriggerFor]`, `hlmMenuItem` and `hlmMenuBarItem` are left alone. `[hlmMenuTriggerFor]` is still rewritten; I do not know that it was ever a real name                                    |
| 4   | Fixed                                             | A run by hand records the rewrite with a button left, and the report says so. The README is now right                                                                                             |
| 5   | Fixed                                             | Escaped quotes and white space are rewritten in the right place. Constants, stories and unreadable tags are reported and unchanged. `'<form>' + '<button hlmBtn>…'` in a constant is still missed |
| 6   | Open, passed on                                   | As you said                                                                                                                                                                                       |
| 7   | Fixed                                             | Both dashed names are in the lists, and the test reads them                                                                                                                                       |
| 8   | Limit, no code                                    | As you said                                                                                                                                                                                       |
| 9   | Fixed except one                                  | The `namesForm` mutation still passes, see F                                                                                                                                                      |
| 10  | Fixed                                             | Five buttons on one line give five findings                                                                                                                                                       |
| 11  | Fixed                                             | `TYPE="button"` and `[TYPE]="x"` are left alone                                                                                                                                                   |
| 12  | Left as it is                                     |                                                                                                                                                                                                   |

**The order.** I ran the whole generator with the check first, as registered, and last, on 97 attributes, each plain and bound, bare and inside a dialog, popover and tooltip, in `.html` and `.ts`. The result differs for one: `hlmMenuBarItem` without a menu trigger.

- The menu fix removes that attribute. As registered, `<button hlmBtn hlmMenuBarItem>` then becomes `<button type="submit" hlmBtn >`; with the check first, it stays as it is.
- With `[brnMenuTriggerFor]` beside it, the menu fix writes `hlmMenubarTrigger`, which is in the list (read).
- So your claim holds for real menus. Putting the check before `helmMenuHealthcheck` would close the last case.

### New findings

**A. HIGH: a directive with a compound selector switches the check off for every button** · `button-type-2.ts`, `typedByUser`

- Input: `@Directive({ selector: 'button[hlmBtn][appX]', host: { type: 'button' } })`, and elsewhere `<form><button hlmBtn>x</button></form>`.
- Output: no finding, nothing changed, and the rewrite recorded as done. In Chromium that plain button submitted in 1.x (1 submit) and does not in 2.0 (0 submits).
- Cause: only the first attribute of each selector is read, so `hlmBtn` itself counts as typed.
- The same happens with a customised 2.0 helm button in the project, `selector: '[hlmBtn],[hlmButton]'` with `'[attr.type]': 'type()'` in `host`. The 2.0 helm button as shipped is fine.
- Should be: skip a button only when it has all attributes of the selector, and never let `hlmBtn`, `hlmButton` or `brnButton` alone count as typed.

**B. MEDIUM: an own directive with `host: { type: 'submit' }` counts as typed** · `typedByUser`, `setsType`

- Input: `@Directive({ selector: '[appX]', host: { type: 'submit' } })` and `<button hlmBtn appX>` in a form.
- Output: skipped and recorded. Rendered: 1.x submits, 2.0 without a change gives type button and 0 submits, with `type="submit"` it submits.
- Should be: count only the value `'button'` as typed. Report a bound type (`[type]`, `[attr.type]`), because its value is not known.

**C. MEDIUM: every health check now parses the workspace, also when there is nothing to do** · `scanButtonTypes`

- `typedByUser(tree)` runs before `visitRewriteFiles` decides. On the `libs` and `apps` of this repository (6507 files, 30.8 MB) a workspace with `startedOn: "2"` takes 4.9 s just to be skipped. A full look takes 10.3 s, and about half of that is `typedByUser`.
- Should be: compute it on the first file that is visited.

**D. MEDIUM: four ways to set the type are not read, so the button is rewritten**

All four are typed in 1.x (rendered, 0 submits), and all four are called "It submitted the form in 1.x":

| Directive                                                                              | After the fix                                           |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `hostDirectives: [{ directive: CdkMenuTrigger, inputs: ['cdkMenuTriggerFor: appX'] }]` | submits                                                 |
| `class X extends Base`, where `Base` has `host: { type: 'button' }`                    | submits                                                 |
| `selector: 'button:not([type])'` with `host: { type: 'button' }`                       | submits                                                 |
| `@HostBinding('attr.type') type = 'button'`                                            | still type button, so harmless, but the report is wrong |

- The first is how 1.x itself builds its menu trigger. The class is `CdkMenuTrigger`, but the list only gives `CdkMenuTriggerFor`. Adding that class name is one line.
- The other three can be read too, or named in the limit. The limit now speaks only of "a directive of another library".

**E. LOW: false reports**

- **Expected markup and code samples:** `expect(html).toBe('<form><button hlmBtn>…')` in a spec, and a code sample in a docs file, are reported as errors. They keep the rewrite open until someone runs the generator by hand. This repository itself has none. Leaving out `.spec.ts` files would avoid most of it.
- **Unreadable tags:** these are reported even when the button is outside the form (`<form></form><button class="a"hlmBtn>`), when a trigger types it (`<button class="a"hlmBtn hlmDialogTrigger>`), and when `hlmBtn` is only a class name (`<button class="hlmBtn"id="x">`). The message says "has no type in a form". Rare.

**F. LOW: tests that do not hold what they say**

- **"a button that names its form from another place"** passes by accident. Without the `namesForm` rule, `ancestors.slice(0, -1)` drops the only ancestor, so the result is the same. One more element around the `<ng-template>` makes the test work.
- **Two more mutations survive:** reading only `type` and not `[type]` or `[attr.type]` in `host`, and removing the check that an unreadable button needs a form in the text.
- **One pass instead of the loop** in `typedByUser` also survives, because `Menu` is declared before `More` in the test.

### Checked and fine

- Offsets after the unescaping: double-quoted, single-quoted and backtick strings, with escaped quotes, `\n`, `\t`, escaped apostrophes in the text, and an escaped backslash. Each edit landed in the right place, and the string stayed valid.
- A bound or static type inside an escaped string is seen.
- Comments and JSDoc give no report. A typed button in a constant gives none either.
- The class names of the 1.x spartan parts that set a type all match the attribute names in the list, so hosting any of them is recognised.
- 4000 broken button tags in one file take 4 ms.
- The 51 committed button-type tests pass.

---

## Third review: button type health check, commit `3d13872f0`

**Verdict: not ready, for one reason.** A customised 1.x helm button that binds its type now gets `type="submit"` on every untyped button in a form (finding 1). The fix is small. A to E are otherwise fixed, and I would call it ready once finding 1 is done.

I ran all of this on the new tip: 24 inputs for A, B, D and E, the generator order, timing, 10 mutations and a Chromium render. The 67 committed specs of the check and the 2 of the generator pass.

### Items A to F

| Item  | Result                       | What I saw                                                                                                                                                                                                                      |
| ----- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A     | Fixed for compound selectors | With `button[hlmBtn][appX]`, the button with `appX` is left alone and the plain one gets `type="submit"`. A static type on a bare `hlmBtn` skips every button, as you intend. Ignoring the bound type causes finding 1          |
| B     | Fixed                        | `type: 'submit'` is rewritten. A bound type is reported and nothing is recorded                                                                                                                                                 |
| C     | Fixed                        | A settled workspace takes 0.1 ms on `libs` and `apps` of this repository; before it took 4.9 s. A full look still takes 10.5 s, and it normally happens once                                                                    |
| D     | Fixed                        | `CdkMenuTrigger` as a class, `extends` (also `Base<string>`), `:not([type])` and `@HostBinding` with a literal are left alone. A `@HostBinding` getter is reported                                                              |
| E     | Fixed                        | Strings in `.spec.ts` and `.test.ts` give no report, while a `@Component` template in a spec is still rewritten. Unreadable tags outside a form, with a trigger, with `[type]`, or with `hlmBtn` only as a class give no report |
| F     | One test still not fixed     | See finding 2                                                                                                                                                                                                                   |
| Order | Fixed                        | On 88 attributes, plain and bound, running the check first gives the same result as the registered place. Running it last differs only for `hlmMenuBarItem`                                                                     |

### New findings

**1. MEDIUM, please fix before merge: a customised 1.x button that sets its own type becomes a submit button everywhere** · `button-type-2.ts`, last filter in `typesByUser`

- **Input:** the user's own `hlm-button.ts` with `selector: 'button[hlmBtn], a[hlmBtn]'`, `host: { '[type]': 'type()' }` and `type = input<'button' | 'submit'>('button')`. Elsewhere `<form><button hlmBtn>x</button></form>`.
- **Output:** "It submitted the form in 1.x", then `<button type="submit" hlmBtn>`, and the rewrite is recorded as done.
- **Rendered in Chromium:**

| Version            | Type   | Submits |
| ------------------ | ------ | ------- |
| 1.x                | button | 0       |
| 2.0, untouched     | button | 0       |
| 2.0, after the fix | submit | 1       |

- **Why it is likely:** a default type is an obvious thing to add to a helm button you own.
- **Why the filter is not needed:** its comment says it is for the 2.0 button. The shipped 2.0 helm button has no type binding of its own; it gets it from `BrnButton` in `node_modules`. In a user's project the filter therefore only meets customised copies.
- **Should be:** remove the filter, so these buttons are reported like any other bound type. If that is too many messages, read the default of the `type` input: `'button'` means skip, `'submit'` means rewrite. The spec case "the bound type of the 2.0 button" changes with it.

**2. LOW: the test "a button that names its form from another place" still passes by accident** · `button-type-2.spec.ts:41`

- With the `namesForm` rule removed, all 69 tests pass.
- The new `<p>` is inside the `<ng-template>`. `slice(0, -1)` drops the outermost ancestor, which is still the template.
- It has to be outside: `<p><ng-template #actions><button hlmBtn form="f">Save</button></ng-template></p>`. I tried that. It passes on your code and fails with the rule removed.

**3. LOW: selectors that cannot be read are ignored, and the button is rewritten**

- `button.app`, `button[appX=""]` and `button[appX]:not(.raw)`, each with `host: { type: 'button' }`, give "It submitted the form in 1.x" and `type="submit"`.
- The limit in the report speaks only of "a directive of another library". Either report these buttons, or add the user's directives with such a selector to that sentence.

**4. LOW: two mutations pass**

- **One pass instead of the loop** in `typesByUser`. The last step works out each type once more, so the test needs a chain of two directives, both declared later.
- **`typesByUser` on every call** instead of once. Nothing holds the speed fix of C.

Nothing else new came up: quoted decorator keys, multi-line selectors, `[appX]="1"` and `*appX` are all read. 3000 unreadable buttons in one file take 0.3 s.

---

## Fourth review: button type health check, commit `fe3a107cc`

**Verdict: ready.** All four findings are fixed, and I found nothing new that blocks the merge. I ran 21 versions of `hlm-button.ts` in the user's project against `<form><button hlmBtn>x</button></form>`; the committed specs of the check and the generator pass.

**1. Fixed.**

| `hlm-button.ts` in the project                                                                                 | Result                                   |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| my customised 1.x button, `input<'button' \| 'submit'>('button')`                                              | skipped                                  |
| the same with `[attr.type]`, a `transform`, or the binding inherited from a base class                         | skipped                                  |
| the default `'submit'`, as `input(...)` or `@Input()`                                                          | `type="submit"` written                  |
| `@Input() type: 'button' \| 'submit' = 'button'`                                                               | skipped                                  |
| no readable default: `input<string>()`, `input.required`, a config value, `computed`, `@Input() type?: string` | reported, nothing recorded               |
| the shipped 2.0 helm button                                                                                    | `type="submit"` written, as it should be |
| the shipped 1.x helm button                                                                                    | `type="submit"` written, as it should be |

`model('button')`, `signal('button')`, `'button' as const` and `"this.type()"` are reported too, although their default could be read. That is the safe side, so no change is needed.

**2. Fixed.** The test fails with the `namesForm` rule removed.

**3. Fixed.** The known limits now name selectors with a class or a value.

**4. Fixed.** One pass instead of the loop fails a test, and so does reading the directives on every call.

Still open from before, outside your files: the inputs of the `cli` test target in `libs/cli/project.json`. I did not review the text of the handoff commit `6c6e0fccb`; I only checked that it holds no `/tmp`, `/home` or session paths.

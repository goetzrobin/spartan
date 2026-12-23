# Seven older checks that broke correct 2.0 code

Branch `claude/helper38-old-fixes`, from main `01c7c18c5`.

A fix of an early 1.x release looked for a name that 2.0 has again, with another meaning. On correct 2.0 code it changed the file.

| Check                     | What it did to 2.0 code                                      | What decides now                                                              |
| ------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `hlm-input-id`            | `id` became `inputId` on the checkbox, switch and radio      | the version of brain, or the `-next` import of the component or its module    |
| `hlm-date-picker-min-max` | `min` and `max` became `minDate` and `maxDate`               | the same, only for `hlm-date-picker`: the other pickers are of 1.x everywhere |
| `brn-radio`               | only the closing tag was renamed                             | the `hlm` attribute on the element                                            |
| `brn-separator`           | only the closing tag was renamed, and the import was removed | the `hlmSeparator` attribute on the element                                   |
| `hlm-scroll-area`         | became `ng-scrollbar`                                        | the version of brain, or the `-next` import                                   |
| `module-imports`          | `BrnContextMenuImports` became `HlmDropdownMenuImports`      | whether the name comes from the menu entry point of 1.x                       |
| `hlm-input-otp`           | `inputMode` moved from the root to the first input           | the version of brain, or the `-next` import; parts only 1.x has are reported  |

Two behaviours changed on 1.x as well:

- A plain `<brn-radio>` or `<brn-separator>` is no longer reported. It is a valid brain element in 1.x too.
- The import of a brain radio or separator stays while anything uses it.

No existing test case was changed. `tooltip-2-rewrite.spec.ts` got one new case. The new tests are in `early-1x-fixes.spec.ts`.

## Known limits

- A module that lists its declarations in a constant, or gets the `-next` library through a shared module, is not followed. On brain 1.x its 2.0 code can still be changed.
- `<brn-radio hlm value="a"class="b">`, with no space between two attributes, is not found any more. `tabs-2.spec.ts` pins that the shared scanner does not read such a tag.
- In a workspace with both the 1.x menu and the 2.0 context menu, a name that is passed on through two files keeps its old name at the end and does not compile.
- R3 and R4 of the third review: the same directive listed twice and alone with a trailing comma, and an HTML comment that starts with a quote.
- R5 and R6 of the fourth review: a comment that holds `export * from` the 2.0 menu counts as code, and an unused import can stay.
- What the date picker fix does to an installed helm library is not tested here: the spec replaces that generator.

## Reviews

One agent that did not write the code reviewed it four times. Its texts follow unedited. After the third, R1 and R2 were fixed with a test each, and N5 got a test: the fourth review is of that commit. After the fourth, the expression of R5 was replaced by the one the agent proposes, with a test for its input A.

# Review of `01c7c18c5..HEAD` (seven early-1.x fixes of the CLI)

**Verdict: not ready.** The common cases are fixed, and the new spec does fail without the fix. Three kinds of problem are left:

- Correct 2.0 code is still damaged when a template is not named like its component, when the component is declared in an NgModule, or when a name comes through a barrel or a namespace.
- Two kinds of real 1.x code are no longer fixed or reported when the workspace is on brain 2.0.
- The new tag scanner misses 1.x tags that the old code fixed.

**Method.** I ran about 60 inputs through `runHealthcheck` and `fix`, then ran `fix` a second time, on both `01c7c18c5` and `HEAD`, and compared the output. "Confirmed" means I saw the output. Paths below are relative to `libs/cli/src/generators/`.

## HIGH

### 1. 2.0 code on brain 1.x is still damaged when the template file has another name than its component

`healthcheck/utils/rewrite-files.ts:30,37`, used by `healthcheck/utils/code-of-1x.ts:21`. Confirmed for four checks. Not a regression: the old code did the same.

`codeOf2` calls `importsRewrite`, which finds the component of `x.html` only as `x.ts`. It ignores `templateUrl`.

Input, brain `^1.11.3`: `page.component.ts` has `templateUrl: './view.html'` and imports the library from its `-next` entry point.

| `view.html` before                                                                                                | after the fix                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `<hlm-checkbox id="a" />`                                                                                         | `<hlm-checkbox inputId="a" />`                                                                                     |
| `<hlm-date-picker [min]="a" />`                                                                                   | `<hlm-date-picker [minDate]="a" />`                                                                                |
| `<hlm-scroll-area>x</hlm-scroll-area>`                                                                            | `<ng-scrollbar hlm>x</ng-scrollbar>`                                                                               |
| `<brn-input-otp length="2" inputMode="text"><input brnInputOtpInput /><input brnInputOtpInput /></brn-input-otp>` | `<brn-input-otp length="2"><input brnInputOtpInput  inputMode="text" /><input brnInputOtpInput /></brn-input-otp>` |

In the input-otp case the fix also adds `import { BrnInputOtpInput } from '@spartan-ng/brain/input-otp';` (the 1.x entry point) to the component.

- **The NgModule variant is damaged too (confirmed for ids).** The component is `standalone: false`, and the module that declares it imports `checkbox-next`. The `id` in the component's inline template becomes `inputId`.
- **Expected:** unchanged.
- **Fix:** look up the owner through `templateUrl` and `declarations`. `migrate-input-otp/generator.ts:193` (`mapTemplateOwners`) and `templateFilesOf` already hold most of this.

### 2. `[min]`/`[max]` on the range, multi and month-year pickers is no longer fixed on brain 2.0

`healthcheck/healthchecks/hlm-date-picker-min-max.ts:22`, `migrate-date-picker-min-max/generator.ts:45`. Confirmed; regression.

- **Input:** brain `^2.0.0`, `<hlm-date-range-picker [min]="a" />`
- **Old:** reported, became `[minDate]`. **New:** 0 issues, unchanged. I ran all 49 health checks on a component with this template and none reports the input.
- **Why it is wrong:** 2.0 has only `hlm-date-picker` (`libs/helm/date-picker-next`). `healthcheck/migrations/date-picker-1x.json` says of the range and month-year pickers: "Keep the 1.x component until its mode is there". In `libs/helm/date-picker` the range picker's input is still `minDate`. So `[min]` on this element is always broken 1.x code.
- **Same cause, only read:** a file that imports `date-picker-next` on brain 1.x skips its range picker as well.
- **Fix:** only `hlm-date-picker` may be skipped as 2.0 code. The other three selectors decide by the element alone.

### 3. 1.x brain input-otp on brain 2.0 is dropped without a word

`healthcheck/healthchecks/hlm-input-otp.ts:55`, `migrate-input-otp/generator.ts:130`. Confirmed; regression.

- **Input:** brain `^2.0.0`, imports `BrnInputOtp, BrnInputOtpSlot`, template `<brn-input-otp length="6" inputClass="x"><brn-input-otp-slot index="0" /></brn-input-otp>`
- **Old:** reported and rewritten. **New:** 0 issues. None of the 49 checks reports it. The same holds for `<brn-input-otp length="6" inputMode="text"></brn-input-otp>`, which has no input at all.
- **Why it is wrong:** `brn-input-otp-slot` / `BrnInputOtpSlot` and `inputClass` do not exist in `libs/brain/input-otp-next`. This code cannot be 2.0, and the user hears nothing.
- **Expected:** on 2.0, still report an element that has a `brn-input-otp-slot`, `inputClass`, `inputStyles` or `inputAutocomplete`, or no input. The old rewrite (one input over the slots) is not right for 2.0, so a non-fixable report that names the 2.0 form is enough.

### 4. The radio fix removes the import of a `<brn-radio>` it now keeps

`migrate-radio/generator.ts:43-46`. Confirmed. The import removal is old, but the commit now declares a bare `<brn-radio>` valid in 1.x and keeps the element.

- **Input A, one file, brain `^1.11.3`:** `imports: [BrnRadioComponent, HlmRadioDirective]`, template `<brn-radio hlm value="a">A</brn-radio><brn-radio value="b">B</brn-radio>`
  - **Result:** `<hlm-radio value="a">A</hlm-radio><brn-radio value="b">B</brn-radio>`, but `BrnRadioComponent` is gone from both the import statement and `imports`. The bare element is unknown to Angular.
- **Input B, another file with only a bare `<brn-radio>`,** when any file in the workspace triggers the fix:
  - **Result:** `import { BrnRadioGroupDirective } from '@spartan-ng/brain/radio-group';` with `imports: [BrnRadioComponent, BrnRadioGroupDirective]`. The name is used and no longer imported. A second run removes it from the array too.
- **Expected:** keep the import where the element stays, as the separator commit does with `usesBrainSeparator`.

## MEDIUM

### 5. The new tag scanner misses 1.x tags that were fixed before

`healthcheck/utils/helm-attribute-elements.ts:5`, through `TAG` in `healthcheck/utils/template-tags.ts:40`. Confirmed; regression in radio. All of these now give 0 issues and no change:

- `<brn-radio hlm [class.w-1/2]="x" value="c">C</brn-radio>`. A `/` in an attribute name is normal with Tailwind class bindings.
- `template: "<brn-radio hlm value=\"a\">A</brn-radio>"`, with escaped quotes in a string.
- `<brn-radio hlm value="a"class="b">C</brn-radio>`

The old version rewrote each of them. For the separator, `<brn-separator hlmSeparator [class.h-1/2]="x" />` is not reported now; I did not run the old version on it.

### 6. `BrnContextMenuImports` of 2.0 is still replaced unless the file has a named import from the exact path

`migrate-module-imports/names-in-2.ts:10`. Confirmed on brain `^2.0.0`:

- **Through the user's own barrel:** `ui.ts` has `export { BrnContextMenuImports } from '@spartan-ng/brain/context-menu'` and `a.ts` imports it from `./ui`.
  - **Result:** `ui.ts` stays, `a.ts` becomes `import { HlmDropdownMenuImports } from './ui'`, which that barrel does not export.
  - The old version renamed both files, so the names at least agreed. This is a new kind of break.
  - With `export *`, `a.ts` is changed in the same way.
- **Namespace import:** `ctx.BrnContextMenuImports` becomes `ctx.HlmDropdownMenuImports`.
- **Dynamic import:** `const { BrnContextMenuImports } = await import('@spartan-ng/brain/context-menu')` is changed too.
- **README:** a `README.md` that mentions the name is rewritten by the fix, although detect does not report it.

**Expected:** replace this name only where it is imported from the old menu entry point, not everywhere except one pattern.

### 7. The separator fix still breaks the import in common forms

`migrate-separator/generator.ts:41,44,79-81`. Confirmed. The old code did the same, but the commit rewrote this function. In all cases the template is `<brn-separator hlmSeparator />`:

| input                                                      | result                                                                                                |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `import { BrnSeparatorImports } from …`, on 1.x and on 2.0 | `import { Imports } from '@spartan-ng/brain/separator'`, with `BrnSeparatorImports` left in `imports` |
| `import { BrnSeparator as Line } from …`                   | `import { as Line } from …`, a syntax error                                                           |
| `import { BrnSeparator } from "…"` (double quotes)         | `import { } from "…"`, with `BrnSeparator` left in `imports`                                          |
| two components in one file, both with the styled separator | the import is removed; the second `imports` array still has `BrnSeparator`                            |

- **NgModule on 1.x:** module `imports: [BrnSeparator]`, and the declared component's `a.html` still has a bare `<brn-separator>`. The module becomes `imports: []`. `usesBrainSeparator` looks only at the module's own templates.
- **`BrnSeparatorImports` in a module on 1.x** also becomes `{ Imports }`, even when that module has no styled separator.
- **Cause:** the second and third `replace` have no word boundary and change only the first match.

### 8. The version is guessed from the lowest version of the range

`healthcheck/utils/code-of-1x.ts:11`, through `majorOfBrain`. Confirmed.

- **Input:** brain `"*"` or `">=1.0.0"`, `<hlm-checkbox id="a"/>`
- **Result:** `inputId="a"`, although 2.0 may be installed.
- `latest`, `catalog:` and `workspace:*` are handled as unknown. The helper is old, but five of the seven checks now depend on it. A range that allows 2.0 should count as "may be on 2.0", or the installed version should decide.

## LOW

### 9. The wrong `hlm` is removed when the class value holds it too

`healthcheck/utils/helm-attribute-elements.ts:26`. Confirmed, same as before. `<brn-radio class="a hlm b" hlm value="c">` becomes `<hlm-radio class="a b" hlm value="c">`. The offsets of the attribute are known (`start`, `end`), so cut there and not by regular expression. The replacements at lines 23-27 also change attribute values: `[disabled]="a > b"` becomes `"a> b"`.

### 10. A `<brn-radio>` in a comment inside the element leaves the closing tag wrong

Confirmed; regression, rare. `<brn-radio hlm value="c"><!-- a <brn-radio> here -->C</brn-radio>` becomes `<hlm-radio …>…</brn-radio>`. `closeTagStart` counts the tag in the comment.

### 11. The `-next` import is also read from comments

`healthcheck/utils/rewrite-files.ts:37`. Confirmed; regression, rare. A 1.x file with `// later: import {X} from '@spartan-ng/helm/checkbox-next'` is skipped.

### 12. `hlm-radio\b` also matches `hlm-radio-group` and `hlm-radio-indicator`

`migrate-input-id/legacy-ids.ts:20`. Confirmed on 1.x, same as before. `<hlm-radio-group id="g">` becomes `inputId="g"`. The file is new, so `(?![\w-])` belongs in it.

### 13. Unclear or missing messages

Read only.

- `healthcheck/healthchecks/module-imports.ts:26` calls `HlmDropdownMenuImports` a "package" and says to import _from_ it. It is a name, not an entry point. This text is old.
- `nx g migrate-date-picker-min-max` now returns without a word when it renames nothing (`migrate-date-picker-min-max/generator.ts:22`). Before, it always updated the helm library. A log line would help.

### 14. Duplicated code

Read only.

- The date picker selector list exists in both the check and the generator. The id check just got one shared source (`legacy-ids.ts`); the date picker did not.
- `templateFilesOf`, `componentOf` and `mapTemplateOwners` are three ways to link a template and a component, and they give different answers. That is the cause of finding 1.
- I found no dead code.

## Tests

- **The new spec fails without the fix.** On `01c7c18c5` (with `NAMES_IN_2` replaced by `{}`) 41 of its 51 tests fail. The 10 that pass guard behaviour that was already right.
- **No existing spec was changed.** The diff holds one new spec file and nothing else in `*.spec.ts`.
- **Not covered:**
  - a template named differently from its component, and a component declared in an NgModule
  - aliased, double-quoted and `BrnSeparatorImports` imports
  - two components in one file
  - what happens to the radio import
  - `BrnContextMenuImports` through a barrel or a namespace
  - range, multi and month-year pickers, and 1.x input-otp, on 2.0
  - `/` in attribute names, CRLF, a second run of the fix
  - ranges such as `*`

## Checked and found correct

- **2.0 names:** `id` on checkbox, switch and radio, `min`/`max` on the date picker, `hlm-scroll-area`, bare `brn-radio` and `brn-separator`, `BrnContextMenuImports`, and `inputMode` on the input-otp root all exist in the `-next` libraries. `hlm-command-input` has `inputId` in 2.0 as well, so still renaming it there is right. The spec's strict-template compile test passes.
- **1.x assumptions:** the current 1.x helm sources have `inputId` and `minDate`, and use `ng-scrollbar[hlm]`. The repository is a shallow clone back to about 1.9.0 without tags. So I could not check against original source that early 1.x had `<brn-radio hlm>`, or that `BrnContextMenuImports` came from `@spartan-ng/brain/menu`.
- **Correct 2.0 code left alone:**
  - ids with `2.0.0-beta.1` and `latest`
  - a bare `brn-radio` with its imports next to a file that is fixed
  - an NgModule that imports `BrnSeparator`
  - an aliased or multi-line, double-quoted CRLF import of `BrnContextMenuImports`
  - the same import beside `HlmButtonModule`, where only the latter is renamed
  - input-otp with an `@for` loop
- **Real 1.x code still fixed:**
  - ids, `[id]` and `bind-id`, also with CRLF
  - `min`/`max` on 1.x
  - multi-line and self-closing `brn-radio hlm` and `brn-separator hlmSeparator`
  - the scroll area with its `NgScrollbarModule` import
  - input-otp on 1.x
  - context menu imports from the menu, with duplicates removed
- **Better than before:**
  - Text and line breaks after a radio or separator tag are no longer collapsed.
  - A bare sibling keeps its closing tag.
  - `<brn-radio-group hlm>` is no longer half renamed.
  - A module that exports `BrnSeparator` keeps its import.
  - The module fix no longer adds blank lines on a second run.
- **One file with a 1.x checkbox and a `switch-next`:** each is decided on its own, correctly.
- **`HlmScrollAreaComponent` / `HlmScrollAreaModule` on 2.0:** skipped by the scroll area check, but still reported as fixable by the helm import, naming and module import checks.
- **Tools:** the related specs pass (14 files, 314 tests). `tsc` on the CLI library, ESLint on the changed files and commitlint on the seven commits are clean. I did not run a full lint, build or the ratchet. No check, rule or assertion was weakened in the diff.

## Order of work

Fix 1 to 4 before merging. 5 to 7 are in code these commits wrote or rewrote and are cheap to fix in the same pull request. 8 to 14 can follow.

---

# Second review: `bae79320a..HEAD` (`a4d7640a5`)

**Verdict: almost ready.** Of the 14 findings, 12 are fixed and 2 are partly fixed (5 and 6). The new commits add three regressions that should be fixed before merging: N1 to N3. The new regular expression behaves correctly on all real files, but it is quadratic on one hostile input.

**Method.** I ran 69 inputs (the earlier ones and new ones) through `runHealthcheck`, `fix` and a second `fix`, on `01c7c18c5`, `bae79320a` and `HEAD`. "Confirmed" means I saw the output. Paths are relative to `libs/cli/src/generators/`.

## Earlier findings

| #   | Result           | Output on `HEAD`                                                                                                                                                                                                                                                             |
| --- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Fixed**        | `view.html` with `page.component.ts`: ids, date picker, scroll area and input-otp give 0 issues and stay unchanged, and no 1.x import is added. The NgModule case stays unchanged too, also with a template that has another name.                                           |
| 2   | **Fixed**        | Brain `^2.0.0`: `<hlm-date-range-picker [min]="a" /><hlm-date-picker [min]="a"/>` becomes `<hlm-date-range-picker [minDate]="a" /><hlm-date-picker [min]="a"/>`. The same happens on 1.x beside a `date-picker-next` import.                                                 |
| 3   | **Fixed**        | Both inputs give 1 issue with `fixable=false`, and the file is unchanged. A 2.0 `@for` loop gives 0 issues. See N6 for the wording.                                                                                                                                          |
| 4   | **Fixed**        | Input A keeps `BrnRadioComponent` in the import and in `imports`. In input B, `b.ts` is unchanged.                                                                                                                                                                           |
| 5   | **Partly fixed** | Fixed: `[class.w-1/2]`, `[class.h-1/2]` and escaped quotes. Not fixed: `<brn-radio hlm value="a"class="b">` gives 0 issues. `tabs-2.spec.ts:150` does pin this for the shared scanner, so I accept it as a known limit. It is still a silent loss compared with `01c7c18c5`. |
| 6   | **Partly fixed** | All 2.0 inputs (barrel, `export *`, namespace, dynamic import, README) are unchanged. The 1.x side lost cases, see N1.                                                                                                                                                       |
| 7   | **Fixed**        | `BrnSeparatorImports` stays whole on 1.x and 2.0. The alias, double-quote and two-component cases all end in `imports: [HlmSeparator]` with no import left. The module with a bare `<brn-separator>` keeps its import.                                                       |
| 8   | **Fixed**        | `*`, `>=1.0.0` and `1.x \|\| 2.x` with nothing installed: unchanged. `0.0.1-alpha.381` and no brain at all are still treated as 1.x.                                                                                                                                         |
| 9   | **Fixed**        | `<hlm-radio class="a hlm b" value="c">`. Values such as `"a > b"` are no longer touched.                                                                                                                                                                                     |
| 10  | **Fixed**        | `<hlm-radio value="c"><!-- a <brn-radio> here -->C</hlm-radio>`                                                                                                                                                                                                              |
| 11  | **Fixed**        | A 1.x file with the comment now gets `inputId="a"`.                                                                                                                                                                                                                          |
| 12  | **Fixed**        | `<hlm-radio-group id="g">` and the indicator: 0 issues, unchanged.                                                                                                                                                                                                           |
| 13  | **Fixed**        | The generator logs a line. Leaving the shared message of `module-imports` alone is fine.                                                                                                                                                                                     |
| 14  | **Fixed**        | The picker list has one source.                                                                                                                                                                                                                                              |

## New findings

### MEDIUM

#### N1. 1.x `BrnContextMenuImports` is no longer renamed in several forms, and one leaves a broken import

`migrate-module-imports/names-in-2.ts:18-40`. Confirmed; regression against `01c7c18c5` and `bae79320a`, which both renamed every file below. Brain `^1.11.3`:

- **Import, then export.** `ui.ts` has `import { BrnContextMenuImports } from '@spartan-ng/brain/menu'; export { BrnContextMenuImports };` and `a.ts` imports it from `./ui`.
  - **Result:** `ui.ts` now exports `HlmDropdownMenuImports`, `a.ts` still imports `BrnContextMenuImports`, and the check then reports nothing.
- **Two barrels.** `index.ts` has `export { BrnContextMenuImports } from './ui'`, and `ui.ts` passes it on from the 1.x menu.
  - **Result:** `ui.ts` and the user of the name are renamed, `index.ts` is not. The chain is broken and nothing is reported.
- **No report at all (0 issues):** `export * from '@spartan-ng/brain/menu'` with an import from `./ui`, `import * as m from '@spartan-ng/brain/menu'` with `m.BrnContextMenuImports`, and `await import('@spartan-ng/brain/menu')`.

**Fix:** the 1.x menu entry point does not exist in 2.0. So it is enough to treat a workspace as 1.x for this name when a file takes anything from that entry point and no file takes the name from the context menu. At least the first two forms must be renamed together or not at all.

#### N2. Two NgModule components with the same class name are mixed up

`healthcheck/utils/code-of-1x.ts:63,83`. Confirmed; regression.

- **Input, brain `^1.11.3`:** `one/app.ts` has `AppComponent` with `<hlm-checkbox id='a' />`, and `one/m.ts` declares it with the 1.x checkbox. `two/m.ts` declares another `AppComponent` with `checkbox-next`.
- **Result:** 0 issues, and the 1.x component is not fixed. Before, it became `inputId`.
- `AppComponent` in every app is normal in a monorepo.
- **Fix:** link the module to the file its import resolves to, or, when several modules declare the same name, take the one nearest in the folder tree.

#### N3. A single entry with a trailing comma becomes a hole in `imports`

`healthcheck/utils/unused-brain-import.ts:97-101`. Confirmed.

- **Input:** `@Component({ imports: [BrnSeparator,], template: '<brn-separator hlmSeparator />' })`
- **Result:** `imports: [,]`, which is an array with an `undefined` entry. The radio fix uses the same function.
- The old code left `[BrnSeparator,]` after the first run and `[]` after the second. The new result is not repaired by a second run.
- **Fix:** when the list has one element, cut to the end of the list (`list.end`), which includes the trailing comma.

### LOW

#### N4. The new tag expression is quadratic on a run of `[`

`healthcheck/utils/template-tags.ts:40`. Confirmed. The cause is that each `[` scans ahead to the end of the run, twice.

| Input `'<a ' + '['.repeat(n)` | before | now      |
| ----------------------------- | ------ | -------- |
| n = 5,000                     | 0 ms   | 53 ms    |
| n = 20,000                    | 0 ms   | 849 ms   |
| n = 40,000                    | 0 ms   | 3,401 ms |

- With a closing `>` it takes twice as long (6,807 ms at 40,000).
- It is polynomial, not exponential, and needs `[` repeated without a space, quote or `]` right after a tag name. Real files do not have that. A bound on the length inside the brackets would remove it.
- Ten other shapes (long words, spaces, unclosed attributes, `[]` runs, nested arrays, many open tags) take 0 to 1 ms at 40,000 characters.

#### N5. Removing HTML comments is quadratic too, and also acts on TypeScript strings

`healthcheck/utils/helm-attribute-elements.ts:9`. Confirmed.

- 20,000 unclosed `<!--` take 733 ms.
- A file with `const open = '<!--';`, then a component with `<brn-radio hlm>`, then `const close = '-->';` gives 0 issues now. Before, the radio was fixed. This is very rare.

#### N6. One message reads wrongly

`healthcheck/healthchecks/hlm-input-otp.ts:24,71`. For an empty element the text is "usage has no input inside, which 2.0 does not have". The meaning is the opposite: 2.0 needs the inputs. This case needs its own sentence.

#### N7. Import removal drops the user's comments beside the entry

`healthcheck/utils/unused-brain-import.ts:100-101`. Confirmed.

- `[BrnSeparator, // eslint-disable-line` + `// keep: styles the line` + `HlmSeparator]` becomes `[HlmSeparator]`. The second comment belonged to the entry that stays. The old code kept it.
- When the removed entry is the last one, the comment of the entry before it is lost, and the comment of the removed entry moves to it.

#### N8. The import is still removed when the template is a constant from another file

`healthcheck/utils/unused-brain-import.ts:40`. Confirmed on 1.x for radio and separator; not a regression.

- `template: TPL` with `TPL = '<brn-separator />'` in `tpl.ts`: the component loses `BrnSeparator` while the element stays.
- **Fix:** keep the import when the component has a `template` that is not a literal in that file.

#### N9. An existing test lost its subject

`healthcheck/healthchecks/tooltip-2-rewrite.spec.ts:146`, "a tag inside that cannot be read", uses `<hlm-dialog [class.w-1/2]="a">`. I saw that the scanner now reads this tag. The test still passes, but it can no longer cover the guard for unreadable tags in `healthcheck/utils/tooltip-rewrite.ts:104`. I only read that guard and found no other tooltip test with an unreadable tag. Since existing tests may not change, add one with `<hlm-dialog id="a"class="b">`.

### Accepted limits

- Declarations listed in a constant, and a `-next` library that comes through a shared module, are not followed. These are the limits you named. I did not probe them.

## What I checked about the shared scanner

- **On real code:** I ran the old and new scanner over all 7,253 `.ts`, `.html`, `.template` and `.md` files of the repository. Three files differ, all with `[class.w-1/2]`. The new scanner only adds tags and loses none. Total time is 126 ms against 115 ms.
- **Newly read, correctly:** `[class.data-[state=open]:flex]`, `[class.w-[calc(1/2)]]`, `[style.--a/b.px]`.
- **Read as before:** `[(v)]`, `[@fade]`, `a[0]="b"`, `b=[c]`, an unclosed `[a="b"`. `[a=b]` is now one name and no longer a name with a value, which is not valid Angular in either reading.

## Also correct

- **Import removal keeps the import** with `viewChild(BrnSeparator)`, with `const UI = [BrnSeparator, …]`, in a user's `hlm-separator.ts`, and in a 2.0 module.
- **Import removal works** for an entry listed twice, a `type` import, an import shared with other names, a license comment above the import, a `TestBed` `imports` array, and a 1.x module whose templates have no brain separator left.
- **The second run changes nothing** in any of the 69 inputs.
- **Tests:** the health check specs and the specs of the affected generators pass (52 files, 1,819 tests). On the source of `bae79320a`, 39 of the 97 tests in the updated spec fail, so the new tests do test the change. No existing spec file was changed other than `early-1x-fixes.spec.ts`, which only got additions.
- **Tools:** `tsc` on the library and on the specs, ESLint on the changed files and commitlint on the seven commits are clean. I did not run a full lint, build or the ratchet.
- **Not covered by tests:** N1, N2, N3 and N8. The spec mocks the helm library generator, so what the date picker fix does to an installed helm date-picker library on 2.0 is not tested here. My probes had no installed library either.

## Order of work

Fix N1, N2 and N3 before merging, each with a test. N4 to N9 are small and can go in the same pull request or follow.

---

# Third review: `a4d7640a5..34414d829`

**Verdict: ready.** N1 to N9 are fixed. What is left is four rare cases (R1 to R4), none of which blocks the merge.

**Method.** I ran 39 inputs through `runHealthcheck`, `fix` and a second `fix`, on `a4d7640a5` and on `34414d829`. Paths are relative to `libs/cli/src/generators/`.

## Per finding

| #   | Result    | Output on `34414d829`                                                                                                                                                                                                                                                                                                                                     |
| --- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| N1  | **Fixed** | Import-then-export, two barrels, `export *`, namespace and dynamic import of the 1.x menu: the name is renamed in every file that has it. A 1.x barrel beside a file that uses `context-menu-next`: the barrel and its user are renamed, the 2.0 file is unchanged. All 2.0 inputs (barrel, `export *`, namespace, dynamic import, README) are unchanged. |
| N2  | **Fixed** | `one/app.ts` gets `inputId='a'`, `two/sub/app.ts` is unchanged. A component whose only declaring module is in another folder is still recognised as 2.0.                                                                                                                                                                                                  |
| N3  | **Fixed** | `[BrnSeparator,]` becomes `[]`, also over several lines, with a trailing comma in the import statement, and in the radio fix.                                                                                                                                                                                                                             |
| N4  | **Fixed** | 40,000 `[`: 71 ms, was 4,057 ms. With a closing `>`: 148 ms, was 7,630 ms.                                                                                                                                                                                                                                                                                |
| N5  | **Fixed** | The file with `'<!--'` and `'-->'` strings is migrated again. 40,000 unclosed `<!--`: 1 ms, was 2,137 ms.                                                                                                                                                                                                                                                 |
| N6  | **Fixed** | "usage has no input inside, and 2.0 needs one for each character." The `inputClass` message still says "which 2.0 does not have".                                                                                                                                                                                                                         |
| N7  | **Fixed** | `BrnSeparator, // off` + `// keep` + `HlmSeparator` keeps both comments. `HlmSeparator, // styled` keeps its own comment. The same holds in the import statement.                                                                                                                                                                                         |
| N8  | **Fixed** | `template: TPL` and `` `<p>${TPL}</p>` `` with `TPL` from another file keep the import, for separator and radio. With `TPL` in the same file the import goes.                                                                                                                                                                                             |
| N9  | **Fixed** | I removed the guard in `healthcheck/utils/tooltip-rewrite.ts` in a scratch copy, and exactly the new case failed. No existing case was changed in that spec.                                                                                                                                                                                              |

I also ran one input each for findings 1, 2, 4, 5, 7, 8 and 10 of the first review. They still give the right result.

## Left over, all LOW and confirmed

- **R1. The known limit of N1 is slightly wider than you describe.** In a workspace with both menus, a 2.0 user can also be _changed_, not only left alone.
  - **Input:** `ui.ts` has `export * from '@spartan-ng/brain/context-menu-next'`, `a.ts` imports the name from `./ui`, and an unrelated `old.ts` passes the name on from the 1.x menu.
  - **Result:** `a.ts` gets `HlmDropdownMenuImports` from `./ui`, which does not export it.
  - `a4d7640a5` did the same. In `migrate-module-imports/names-in-2.ts`, `isPassedOnFrom2` could also count `export *`.
- **R2. The shorthand `template` is not seen as a template from another file.**
  - **Input:** `import { template } from './tpl'` with `@Component({ imports: [BrnSeparator], template })`.
  - **Result:** the import still goes. `hasTemplateFromElsewhere` in `healthcheck/utils/unused-brain-import.ts` checks only `PropertyAssignment`, not `ShorthandPropertyAssignment`. Not a regression.
- **R3. The same directive listed twice, alone, with a trailing comma** still leaves a hole: `[BrnSeparator, BrnSeparator,]` becomes `[,]`.
- **R4. A comment that starts with a quote is not read as a comment.** `<brn-radio hlm><!--'x' <brn-radio> -->C</brn-radio>` becomes `<hlm-radio>…</brn-radio>`. This is new, a side effect of the N5 fix. It needs a quote directly after `<!--` and the same element name inside the comment.

From the second review, `value="a"class="b"` with no space stays a known limit.

## Tests and tools

- **All specs of the health check and the migration generators pass:** 79 files, 1,988 tests.
- **The new tests do test the fix:** with the two updated specs on the source of `a4d7640a5`, 12 of 215 tests fail. They cover N1, N2, N3, N6, N7 and N8.
- **N4 and N5 have no test.** For N5, one case with the two strings would be enough.
- **Changed assertions:** in `early-1x-fixes.spec.ts`, which this branch added, the input-otp texts follow the new message, and the 1.x menu test now compares the whole file. That is stricter than before.
- **Clean:** `tsc` on the library and the specs, ESLint and Prettier on the changed files, and commitlint on the five commits. I did not run a full lint, a build or the ratchet.

---

# Review of `008d03636`

**Verdict: ready.** R1 and R2 are fixed. The new `export *` expression matches two things it should not (R5). Both are rare and cheap to fix, and neither blocks the merge.

**Method.** I ran 20 inputs on brain `^1.11.3` through `runHealthcheck`, `fix` and a second `fix`, on `34414d829` and on `008d03636`, in detached worktrees. Paths are relative to `libs/cli/src/generators/`. All results below were confirmed by running.

## Per item

| Item                                                                                                          | `34414d829`                                                   | `008d03636`                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **R1**: `ui.ts` has `export * from` the 2.0 menu, `old.ts` passes on the 1.x name, `a.ts` imports from `./ui` | `a.ts` became `import { HlmDropdownMenuImports } from './ui'` | **Fixed:** `a.ts` unchanged, `old.ts` renamed. Also with double quotes and no semicolon, with several exports in the file, and with two exports on one line. |
| **R2**: `import { template } from './tpl'` with `@Component({ imports: [BrnSeparator, H], template })`        | the import and the list entry were removed                    | **Fixed:** unchanged, for separator and radio                                                                                                                |
| **N5**: `'<!--'` and `'-->'` in strings around the component                                                  | migrated                                                      | migrated (`<hlm-radio>A</hlm-radio>`), now with a test                                                                                                       |

## Do the three new tests fail without the source change?

- **R1 and R2: yes.** On the source of `34414d829` exactly these two fail (2 of 111).
- **N5: not on `34414d829`,** because that commit already had the fix. On the source of `a4d7640a5`, before the N5 fix, it does fail. So the test is valid.

## New findings

### LOW

#### R5. The `export *` expression also matches `export * as ns` and comments

`migrate-module-imports/names-in-2.ts:38`. Regression against `34414d829`, only in a workspace that uses both menus.

- **Input A:** `ns.ts` has `export * as menu from '@spartan-ng/brain/context-menu-next'`. `ui.ts` passes on the 1.x name and `a.ts` imports it from `./ui`.
- **Input B:** the same `ui.ts` and `a.ts`, `ns.ts` has only the comment `// export * from '@spartan-ng/brain/context-menu-next';`, and another file uses the 2.0 menu.
- **Result for both:** `ui.ts` is renamed and `a.ts` is not, so `a.ts` no longer compiles. On `34414d829` both were renamed.
- **Why it is wrong:** `export * as menu` does not pass the name on under its own name, and a comment passes on nothing.
- **The opposite miss:** `export *` with `from` on the next line is not seen, so R1 still happens there. Prettier does not write it that way.
- **Fix:** `\bexport\s*\*\s*from\s*` in place of `\bexport\s*\*[^;\n]*from\s*`. From reading, this solves input A and the line break. The comment needs the TypeScript scanner, or can stay as it is.

#### R6. An unused import can stay

`healthcheck/utils/unused-brain-import.ts:115`. Two harmless cases, where `34414d829` removed the import:

- `function f(template: string) { return { template }; }` in the same file as the component.
- `const { template } = { template: '<brn-separator hlmSeparator />' };` with the shorthand in the component.

The element is still migrated and the code still compiles. Keeping too much is the safe side, so I would leave it.

### Within the known limit

- `export *` of the 2.0 menu in any file now leaves the user of a 1.x barrel elsewhere unchanged (`two.ts`, `ui.ts`, `a.ts`). This is your "passes both on" case: it fails to compile instead of being changed.

## Checked and correct

- **Shorthand `template`:**
  - With a local `const template` the import goes as before, and it stays when that constant still has a `<brn-separator />`.
  - A shorthand in another object with a local constant, and a shorthand of another name (`templateUrl`), change nothing.
- **Menu names:** these inputs give the same result as on `34414d829`:
  - only the 1.x menu with `export *`
  - a 1.x barrel beside a 2.0 user
  - `export *` of another 2.0 entry point
  - one file with both the 1.x name and `export *` of the 2.0 menu
- **Second run:** changes nothing in any input.
- **Tests and tools:** all health check and migration specs pass (79 files, 1,991 tests). `tsc` on the library and the specs, ESLint and Prettier on the changed files, and commitlint are clean. I did not run a full lint, a build or the ratchet.

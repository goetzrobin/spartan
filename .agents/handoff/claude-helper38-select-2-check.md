# Handoff: the health check `Select 2.0` (helper38, branch `claude/helper38-select-2-check`)

Built on `claude/helper38-select-next-target` (pull request 206), so it goes in after it.

## What it does

- `healthcheck/healthchecks/select-2.ts` reports 32 rows of the select map that 2.0 code cannot have: on the root, on a part, an
  attribute, or an import from the brain package or a helm path. It runs on brain 2.0 and skips helm copies.
- Report only, no fix. Each finding goes away when the code is changed.
- The type of a finding takes only a listed row, as in `Tooltip 2.0`.
- It reads each string of a TypeScript file, so also a template in a constant, a story or a test.
- `Popover 2.0` leaves the inputs of a `brnPopover brnSelect` and the content of a select to this check: its fix wrote the
  popup of the popover on it.
- The 9 rows that look the same in 1.x and in 2.0, and the 19 notices, are no finding. The list is in the design in
  `claude-helper38-select-next-target.md`.

## What it finds

- In the select code of 2.0 in this repository (181 files): nothing. In the one of 1.x (130 files): 66 findings, 15 rows.
- In Lessify/localess at `3994da77`: 38 findings in 13 files outside the helm copies (`itemToString` 17, value templates
  9, placeholders 8, `showScroll` 4). In tierklinik-dobersberg/rosterd, read only: 10 findings in 6 files, all
  `itemToString`.

## Before it can go in

Four fence tests are red on this branch, all on purpose:

1. `sources.test.mjs`, "builds no message at runtime except the listed ones": the list `DYNAMIC` has no entry for
   `select-2.ts describeFinding(rows, file, finding)`. Only the owner can allow it, and the lead adds it.
2. `migration-findings.test.mjs`, new here, checks the message of each of the 32 rows. Three rows break the grammar, and the
   map belongs to helper32:
   - `scroll-up` and `scroll-down`: the note is only "Renamed.", so the message has no reason.
   - `helm-values-content`: the step names another row (`values-template`).

## Open

- It reads `.ts` and `.html` files, so `--brn-select-width` in a style sheet is not found.
- `<ng-template brnPopoverContent [context]>` around a 1.x brain content is found by its content only.
- `Popover 2.0` still offers its fix for a 1.x combobox or autocomplete content on `*brnPopoverContent`, which is wrong in the
  same way. Their maps belong to other helpers.
- Not read: `import * as`, a dynamic import, a provider with a spread or a constant, `[ngClass]`, `[class.x]`.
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

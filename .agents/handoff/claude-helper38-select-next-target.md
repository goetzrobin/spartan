# Handoff: the select conversion for 2.0 (helper38, branch `claude/helper38-select-next-target`)

Built on pull request 183, which is merged. The shapes are confirmed by helper32 for
`select-next` at `b8a603ed`.

## What the health check `Brain Select` does now

- On brain 1.x, or while the helm copy of the workspace is the one of 1.x: as in 183.
- When the helm copy is the one of 2.0 (it has the selector `hlm-select-trigger-icon` and not `hlm-select-trigger`): the trigger becomes
  `<button hlmSelectTrigger>` with `<hlm-select-trigger-icon />` last, for the early select and for the one of 1.11.
  `buttonId` becomes `id`. This is the row `helm-trigger-element` of the select map.
- The finding names what changes without an error: `[items]` or `itemToStringLabel`, a one-way `[value]`, the place of
  the popup, `[modal]`, and `HlmSelectTriggerIcon` for a component that imports single parts.
- `compareWith` becomes `isItemEqualToValue` with the 2.0 select only, which never calls it with null. The one of 1.x
  does, so there it stays with a person. The brain package `0.0.1-alpha.500` calls the function in both orders itself.
- With the 2.0 select no import changes, so each file changes on its own. The changes without an error are explained in
  the first finding only.
- Left to a person: `forceInvalid`, `disabled`, a `[class]` that is not plainly text (a list, an object, a name, a call, `&&`), a value template or
  `hlmSelectValue` as an attribute (they compile and the trigger stays empty), an `id` beside `buttonId`, a plain `#ref`, an `ng-icon[hlm]` in the trigger (the
  early trigger dropped its own icon for it, the one of 1.11 does not), a label outside a group, `open`, `closeDelay`.

A test compiles the converted templates with strict templates against `libs/helm/select-next`.

## Open

- Halfway, with brain 2.x and the 1.x copy, an early `<brn-select multiple>` becomes `<hlm-select multiple>`, which the
  copy does not know yet. It is right once the copy is replaced.

- The other rows of the select map (`itemToString`, `state`, `offsetX`, the value templates) are still reported by no
  health check. A template can compile or fail with them after this fix.
- For the owner of the select map: the rows `modal-default` and `scroll-strategy` say that `[modal]="false"` is enough for
  a page that stays usable. It also takes `[alignItemWithTrigger]="false"` (`brn-select-scroll-lock.spec.ts`). And no row
  says that a plain `id` on `<hlm-select>` is on the root and on the trigger, twice in the page.
- A `[class]` with `hlm(...)`, `cn(...)` or `.join(' ')` goes to a person, although it is always text.
- Until stage 5 the CLI ships the select of 1.x, so nothing of the 2.0 part runs in a workspace yet.

## Design: a health check `Select 2.0`

Not built. It would call `describeFinding`, and the fence allows that only for the files in its list `DYNAMIC`, which
waits for the owner. The rows are the 63 of the select map on helper32's branch at `b8a603ed`.

- It runs on brain 2.0, visits the user's files as `Tooltip 2.0` does, and skips helm copies.
- Report only, no fix: 8 of the reported rows are marked `script` in the map and could become a script later, but each needs its own proof.
- A finding goes away when the code is changed, so every reported row needs a sign that 2.0 never has.
- Tests: one case for each row, one that 2.0 templates give no finding, one that every row exists in the map, and the
  grammar of each message.

### Report: an input or output of the root that 2.0 does not have (8)

On `hlm-select`, `[hlmSelect]`, `brn-select` and `[brnSelect]`.

`item-to-string`, `is-single-value-present`, `offset-x`, `state`, `state-changed`, `closed`, `close-on-outside`, `scroll-strategy`

### Report: a part or attribute that 2.0 does not have (15)

The element, attribute or variable is enough to know it is 1.x. `trigger-force-invalid` counts on the trigger only, `portal-context` and `portal-class` on the portal only.

`trigger-force-invalid`, `brain-popover-attribute`, `content-element`, `portal-context`, `portal-class`, `helm-show-scroll`, `scroll-up`, `scroll-down`, `placeholder`, `value-template`, `values-template`, `helm-values-content`, `helm-value-attribute`, `attr-data-hidden`, `var-select-width`

### Report: a name that code imports (5)

`config-provider` only with one of its three 1.x keys, because 2.0 has the same function.

`base-token`, `item-token`, `types`, `value-accessors`, `config-provider`

### Leave to another check (6)

`Names 2.0 does not have` reports `multiple-root`, `data-state 2.0` the variants of `data-state`, and `Brain Select` converts the rest.

`multiple-root`, `helm-trigger-element`, `helm-trigger-button-id`, `helm-scroll-up`, `helm-scroll-down`, `attr-data-state`

### Cannot be told from 2.0 code (10)

The same text is right in both, so a finding would come back in every run. `Brain Select` names the first three while a template still has a sign of 1.x. The others stay in the migration guide.

`value`, `align`, `side-offset`, `group-label`, `config-inject`, `key-manager`, `item-members`, `unchanged-names`, `helm-root-element`, `focus-model`

### Nothing to do, or a notice (19)

As in the checks for popover and hover card, no finding.

`data-attribute-presence`, `touched-on-blur`, `helm-trigger-size`, `brain-trigger`, `trigger-aria-invalid`, `group`, `separator`, `list`, `item`, `item-id`, `value-placeholder`, `is-item-equal`, `value-change`, `disabled`, `align-item-with-trigger`, `modal-default`, `drag-to-select`, `removed-item-resets`, `keyboard`

## Independent review of 3f9d11d33, unedited

By a new agent. H1, H2, M1 to M4 and L1 to L4 and L6 are handled in `ee0b3783c`. L5 is a line in the finding.

```text
# Review of 3f9d11d33

**Verdict: request changes.** The template rewrite itself is good: ordinary early and 1.11 selects convert correctly and compile with strict templates. The problems are around it: the detection of the 2.0 copy, files that block each other, and messages that tell the user the wrong thing.

"Ran" means executed in a worktree of this commit, and of its parent where a regression is claimed. "Read" means from code only.

## Findings

### BLOCKER

None.

### HIGH

**H1. A 2.0 helm copy with double quotes is taken for the 1.x copy.** `migrate-brn-select/generator.ts:22`. Ran. Not a regression: the parent never converted triggers.
- Input: the select-next `hlm-select-trigger.ts` formatted with Prettier's default quotes, brain `^2.0.0`, and a 1.11 page.
- What happens: the check looks for the text `'hlm-select-trigger-icon'` with single quotes.
  - The 1.11 page gets no finding and no change.
  - An early `<brn-select>` is "fixed" to `<hlm-select><hlm-select-trigger>`, which does not compile against select-next. The next run reports nothing.
- This is realistic: `healthcheck/generator.ts:166` runs `formatFiles` with the workspace's own Prettier config, so the CLI can produce this copy itself.
- Should: accept either quote, or read the selector from the AST.
- The same happens when a user moved `HlmSelectTriggerIcon` to a file of its own (ran). That case is LOW.

**H2. One select that needs a person stops the fix for every module-based file, and those files get a false message.** `generator.ts:35` (`isUnreadable`), `healthchecks/brn-select.ts:28-35`. Ran. On the parent the same workspaces gave no finding, so the false message is new.
- Input: an NgModule app on brain 2.0 with the 2.0 copy. `a.ts` has a plain 1.11 select, `b.ts` has `<hlm-select-trigger forceInvalid>`.
- What happens: `a.ts` is not converted. It is told "the select package (@spartan-ng/brain/select) is deprecated … move what it uses of the brain select by hand", although it uses nothing from brain. The trigger is not mentioned.
- **Finished 2.0 code blocks it too.** `convert-select.ts:227` returns null for any `<brn-select-`, but `<brn-select-value>` inside `<hlm-select-value>` is the shape that `select-1x.json` (rows `value-template`, `values-template`) tells users to write. One such file blocked all the others.
- A standalone component that lists single parts (`HlmSelectTrigger`, `HlmSelectValue`) is blocked as well, because the `helm` pattern matches only `HlmSelect` and `HlmSelectImports`.
- Should: not count `<brn-select-value>` as unreadable when `hasHelmOf2`. Give blocked files a message about the trigger, naming the file that blocks them.

### MEDIUM

**M1. The "no script converts" message gives a fix that is already in the file.** `healthchecks/brn-select.ts:20`. Ran. New finding for these files.
- Input: a 1.11 select with `forceInvalid`, a plain `#ref`, `id` with `buttonId`, an `<ng-icon hlm>` in the trigger, or a label outside a group.
- What happens: the user is told to write `<hlm-select>` with `<hlm-select-content *hlmSelectPortal>`, which they already have. Nothing mentions the button, `forceInvalid` on the root, or the group around the label.
- Should: for `hasHelmOf2`, name the reason and the 2.0 shape.

**M2. `[class]` with an array loses classes without an error.** `convert-select.ts:96-111`. Ran in Chromium.
- Input: `<hlm-select-trigger [class]="['w-56 text-sm', on ? 'x' : '']">`.
- What happens: in 1.x `class` is a `ClassValue` input and all three classes apply. On a native button, Angular drops array entries that contain a space, so only `x` remains and the trigger falls back to `w-fit`. It compiles with strict templates.
- Should: leave an array or object `[class]` to a person, or wrap it in `hlm(...)`.

**M3. On a 1.x copy, the `compareWith` rename can crash at runtime.** `convert-select.ts:180-185`. Ran. **Regression**: the parent left this to a person.
- Input: `[compareWith]="same"` with `same = (a: any, b: any) => a.id === b.id`, and no value yet.
- What happens: 1.x calls `isItemEqualToValue(item, null)` as soon as the items render, and it throws `Cannot read properties of null (reading 'id')`. With typed parameters strict templates report it; with `any` nothing does.
- select-next never calls the function with null and works (ran).
- Should: on a 1.x copy, say in the finding that the second argument can be null, or keep leaving it to a person.

**M4. The sentence about `[modal]="false"` is incomplete.** `healthchecks/brn-select.ts:38`. Read, including `brn-select-scroll-lock.spec.ts:86`; my own run of that spec timed out.
- The message offers `[modal]="false"` for "a page that stays usable". While the popup is aligned with the trigger, a non-modal select still locks page scrolling.
- Should: say that it also needs `[alignItemWithTrigger]="false"`.

### LOW

- **L1.** `<div hlmSelectLabel>` outside a group is converted without a warning and throws when the select opens (ran). `<hlm-select-label>` inside `<div hlmSelectGroup>` is refused although it is valid (ran). `convert-select.ts:168-173` knows only the element forms.
- **L2.** A plain `disabled` on `<hlm-select-trigger>` did nothing in 1.x and now disables the button (ran).
- **L3.** `#buttonId="hlmSelectTrigger"` is renamed to `#id`, because the filter at `convert-select.ts:104` does not exclude references (ran).
- **L4.** With a 1.x and a 2.0 copy side by side, pages of the 1.x copy are converted too (ran). `<hlm-select-trigger-icon />` should then fail to compile, so it is not silent (read).
- **L5.** `<ng-content select="hlm-select-trigger">` in a wrapper stays as it is, so the converted button is no longer projected (conversion ran, effect read). CSS and test selectors on `hlm-select-trigger` stop matching too. The finding mentions neither.
- **L6.** `selectTargetOf` walks the whole workspace three times per detect and three times per fix (read).

## Answers

**1. Is the converted template right?** Yes for ordinary input. I converted about 40 templates, raw and reformatted by Prettier.
- They covered forms, `@if`/`@for`, `*ngIf` on the trigger, ng-icon children, bindings and events, self-closing triggers, comments, several selects, and a trigger in its own component. `${}` stories were converted but not compiled.
- Every converted template was stable on a second pass.
- The only compile errors came from things outside this check: `<hlm-select-multiple>`, `[showScroll]`, `[itemToString]`, `<hlm-icon>`.
- Meaning changes in M2, L1 and L2.

**2. Is the detection sound?** The idea is, the string match is not (H1).
- The path test is only a file name ending, so it fits Nx and Angular CLI layouts and secondary entry points (read).
- No copy, or a copy in an ignored folder: the trigger stays and nothing is reported.
- Halfway (brain 2.x, 1.x copy): an early `<brn-select multiple>` becomes `<hlm-select multiple>` with `<hlm-select-trigger>`. That fits neither copy: the 1.x root has no `multiple` input, and 2.0 has no such trigger element. It is not reported again until the 2.0 copy arrives; then the trigger is converted. The parent does the same.

**3. Is the finding true?** Each sentence matches the code of select-next, except the incomplete one in M4. Missing silent changes a user would hit:
- `undefined` no longer clears a bound value.
- `hlm-select` is no longer `display: block`.
- Tests and styles that select `hlm-select-trigger` stop matching.

**4. Regressions for 1.x?** Only M3. A 1.11 page on brain 1.x with a 1.x copy is untouched, as on the parent. With brain 1.x and a 2.0 copy the trigger is now converted, which is right for that copy.

**5. Do the tests prove it?** Partly. I made 18 mutations and ran the `brn-select` and `code-of-1x` specs (233 tests): 7 were caught, 11 survived. Survivors:
- `hasHelmOf2 ||=` changed to `=` (two copies)
- `changed` in `brainPartsServed` ignoring the 2.0 copy
- `isUnreadable` ignoring the 2.0 copy (the path of H2)
- `CHANGED_IN_2` reduced to the trigger only
- the label check also applied to a 1.x copy
- any `<ng-icon hlm>` in the template blocking, not only one inside the trigger
- unreadable icons ignored
- a `compareWith` reference being renamed
- `buttonId` references excluded from the rename (the fix for L3)
- `hasHelmOf2` honoured only on brain 2.x
- two edits to the finding text: `align`/`sideOffset`, and the `HlmSelectTriggerIcon` line

No test uses a double-quoted copy, a module app, or a file with `<brn-select-value>`.

## Not checked

- The full healthcheck command end to end, and how this check interacts with the `Helm copies` fix in one run.
- A real generated Nx or Angular CLI workspace; I used in-memory trees.
- The early 1.x select at runtime. Its source is not in the repository, so the comment that it called `compareWith` in both orders is unverified.
- Keyboard, focus and screen reader behaviour after conversion.
- The browser probes used an installed Chromium older than the one this Playwright version expects.
```

## Second review by the same agent of ee0b3783c, unedited

Verdict: approve. N1, N2, N3 and N6 are handled in `4ffc080ac`, which nobody has reviewed. Open: N4 and N5.

```text
# Second review by the same agent: ee0b3783c

**Verdict: approve.** H1 and H2 are closed, and I found no new BLOCKER, HIGH or MEDIUM. What remains is LOW. The one worth fixing first is N1, because its last step is only a compiler warning.

"Ran" means executed in a worktree of this commit, and of 3f9d11d33^ for the 1.x path. "Read" means from code only.

## 1. My earlier findings

| Finding | State | Evidence |
| --- | --- | --- |
| H1 double quotes, icon in its own file | Closed | Ran both. The 1.11 page is converted in both, the early select with the double-quoted copy. |
| H2 one file blocks the others, false message | Closed | Ran: NgModule with a `forceInvalid` file, NgModule with a finished `<brn-select-value>`, a component with single parts. Each file changes on its own. |
| M1 message names a fix already done | Mostly closed | Every case I listed is now named. Some other reasons are missing, see N3. |
| M2 `[class]` as a list | Partly closed | See N2. |
| M3 `compareWith` on a 1.x copy | Closed | Ran: left to a person again, as on 3f9d11d33^. |
| M4 `[modal]="false"` | Closed | Read: the message now names both inputs. |
| L1 labels by attribute | Closed | Ran: refused outside a group, accepted inside one, in both forms. |
| L2 `disabled` | Closed | Ran: plain and bound are left to a person. `[attr.disabled]` still passes, which is contrived. |
| L3 `#buttonId` | Closed | Ran. |
| L4 two copies | Closed | Ran: a 1.x copy anywhere keeps the trigger. Pages of the 2.0 copy then get no finding, which is the safe side. |
| L5 selectors on the old element | Closed by text | The message names styles, tests and `<ng-content select>`. |
| L6 repeated workspace walks | Closed | Read: one walk per detect and one per fix. |

### Is "no file waits for another" sound?

**Yes.** With the 2.0 copy the fix changes templates only. A module or component that lists `HlmSelectImports` already has every part the new template needs. The kept `BrnSelectImports` compiled beside it without an error or a warning (ran).

- **A component that lists only `BrnSelectImports`:** the template is converted and does not compile afterwards: `hlm-select`, `hlm-select-trigger-icon`, `hlm-select-content` and others are "not a known element" (ran). That is loud, so the design holds. The message does not prepare the user for it, see N1.
- **`selectFilesOf1x`:** the list is right for triggers, options and scroll buttons, inline, in `templateUrl` files and in stories (ran). An early `<brn-select>` whose trigger and options are both in other components is not listed (ran). That is the known limit, because 2.0 has a `brn-select` element too.

## 2. Did this commit break something?

**Templates and compile check.** I ran 54 templates, raw and reformatted by Prettier. All converted ones were stable on a second pass and compiled with strict templates. The only errors came from the pages with incomplete imports described above.

**1.x path.** I compared 54 templates and 5 workspaces with 3f9d11d33^, each on brain 1.x and 2.x with the 1.x copy. Everything is identical except templates that use `hlmSelectGroup` as an attribute:
- `<hlm-select-content><div hlmSelectGroup>` no longer gets a second `<hlm-select-group>` around it. This is an improvement.
- N4 below is a small regression.

## New or remaining findings, all LOW

**N1. The message about single parts names only `HlmSelectTriggerIcon`.** `healthchecks/brn-select.ts:39`. Ran.
- Input: an early component with `BrnSelectImports` and single helm parts.
- What happens: the fix also adds `<hlm-select>`, `<hlm-select-group>` and `*hlmSelectPortal`. The first two are errors when not imported. The missing portal is only warning NG8116, so a user who fixes just the errors should end up with a select that shows no popup (the last step is read).
- Should: also name `HlmSelect`, `HlmSelectGroup`, `HlmSelectItem` and `HlmSelectPortal`, or say to import `HlmSelectImports`.

**N2. Some `[class]` lists still pass.** `convert-select.ts:108`. Conversion ran; the loss of entries with a space ran in the first review.
- Input: `[class]="on ? ['w-56 text-sm'] : []"`, `[class]="list(on)"`, `[class]="cls() || []"`, `bind-class="['a b']"`.
- What happens: they are converted, and list entries that contain a space are dropped without an error.
- Should: also refuse any expression that contains `[` or `{` outside a string, and treat `bind-class` like `[class]`. A call with arguments cannot be decided from the text.

**N3. "Needs a decision" can appear without a matching reason.** `healthchecks/brn-select.ts:22`. Ran unless noted.
- Reasons it does not list: a `<brn-select-…>` element beside early parts, markup the scanner cannot read, `(openedChange)`, and another structural directive on the content (the last two read).
- A finished 2.0 select with `[open]` and `(openChange)`, or `[(open)]`, blocks a 1.11 select in the same file. The message then says that `open` needs `(openChange)`, which is already there.

**N4. An unreadable element of the same name blocks a template that uses `hlmSelectGroup`.** `convert-select.ts:67-79`. Ran. Regression on the 1.x path against 3f9d11d33^, with contrived input.
- Input: `<div title="a"class="b">` anywhere in a template that also has `<div hlmSelectGroup>`.
- What happens: the whole file goes to a person, because `having` requires every `<div>` to be readable.

**N5. A valid 2.0 `<brn-select>` is renamed when the same file has a 1.x trigger.** Ran. New against 3f9d11d33, where `brnSelectTrigger` kept the file out (read).
- Input: one file with component A (`imports: [BrnSelectImports]`, `<brn-select><button brnSelectTrigger>`) and component B with a 1.11 select.
- What happens: A becomes `<hlm-select>` without its import. This fails to compile, so it is loud.

**N6. The behaviour changes are explained only with a convertible file.** `healthchecks/brn-select.ts:31-39`. Ran.
- When every file needs a person, no message mentions labels, one-way values, `undefined` or the blocked page. Those users convert by hand and need it most.

## 3. Mutations

**Correction to my first report:** it said 7 caught and 11 survived. The right count is 6 caught and 12 survived. The list of survivors there was complete.

Of those 12:
- **11 are closed.** Nine are now caught by a test. The two about `brainPartsServed` no longer apply, because that code is not reached with a 2.0 copy; removing the early return that replaced it is caught.
- **1 still survives:** honouring the 2.0 copy only on brain 2.x. No test has brain 1.x with a 2.0 copy. The behaviour itself is right (ran).

I added nine mutations for the new code. Four were caught, among them the single explanation, the kept import and the file list for triggers. Six more survive when each is counted with its text line:
- `[class]` as an object literal
- the null check for unreadable group elements
- the file list without `hlm-option` and the scroll buttons
- three message lines: `class="block"`, `[hlmSelectTrigger]`, and clearing with null

That makes ten added mutations in total, not nine: four caught, six survived.

## 4. Are the two messages true?

**Yes, every line matches select-next** (read, except where noted). The points I checked:
- `forceInvalid` is an input of the root.
- `#reference` on the button gives the element.
- `closeDelay` does not exist.
- `open` is controlled, and `defaultOpen` exists.
- A label outside a group throws (ran in the first review).
- `undefined` leaves the select uncontrolled, and null clears it.
- `hlm-select` sets no display.
- The popup defaults differ from 1.x as stated.
- `[hlmSelectTrigger]` works in CSS and in `<ng-content select>`, because the converted button has the static attribute.

The messages are incomplete in the ways described in N1 and N3, not wrong.

## Not checked

- The whole healthcheck command, and its order with the `Helm copies` fix.
- A real generated Nx or Angular CLI workspace; I used in-memory trees.
- Browser behaviour in this round. The runtime facts come from my first review.
```

## Third review, by a fresh agent, of the changes since ee0b3783c (at 64030806c), unedited

H1, M1, M2, L1, L2, L3 and L6 are fixed after it, and the first survivor of its section 5 has a test. M3 and L4 are for
the owner of the select map, see "Open". L5 stays.

```text
# Review of the 2.0 select target since ee0b3783c

Reviewed at 64030806c: commit 4ffc080ac, its fit with the merges, and 9db83f1a8 (own section below).

## Verdict

- **4ffc080ac and the merges: request changes**, for one finding (H1). It can be fixed in the message alone. If you count H1 under the accepted "other rows are reported by no check yet", this is an approve with the MEDIUM items as follow-ups.
- **9db83f1a8: approve.**
- I found no regression against ee0b3783c.

## Findings

### BLOCKER

None.

### HIGH

**H1. The fix turns a trigger with a value template into an empty trigger, and neither message says so.** `convert-select.ts` `toButton`; `brn-select.ts:11-18`. Ran. Not a regression.

- Input: `<hlm-select [(value)]="value"><hlm-select-trigger><ng-template hlmSelectValueTemplate let-v>{{ v }}</ng-template></hlm-select-trigger></hlm-select>`
- What happens:
  - The template is converted, so it counts as fixable. The `<ng-template>` stays inside the button.
  - With strict templates it compiles with no diagnostic about the template. The star form `*hlmSelectValueTemplate` gives only warning NG8116.
  - In the browser, 1.x shows `a!` and 2.0 shows an empty trigger.
- Before the fix, `<hlm-select-trigger>` fails to compile, so the user is warned. After it, nothing warns. No other health check names `hlmSelectValueTemplate` (searched).
- `<span hlmSelectValue></span>` ends the same way: it compiles clean and the trigger is empty (ran). The map has this as `helm-value-attribute`.
- `hlmSelectValues` has the same shape (read only).
- Why the accepted gap does not fully cover it: the comment on `SILENT_CHANGES` says the first finding names what changes without an error, "for all of them".
- What should happen: leave such a file to a person, or add a sentence that follows the rows `value-template`, `values-template` and `helm-value-attribute`.

### MEDIUM

**M1. `[class]="on && 'w-56'"` is converted and then throws in dev mode.** `convert-select.ts`, `isUnsafeClass`. Ran. Not a regression.

- The 1.x trigger took a `ClassValue`, so `false` was fine there (ran).
- On the button, Angular throws `ASSERTION ERROR: Unsupported styling type: boolean (false)` while the condition is false. Strict templates do not report it.
- The assertion is behind `ngDevMode`, so production should not throw (read).
- What should happen: leave `&&` with a class string to a person, or rewrite it to `on ? 'w-56' : ''`.

**M2. Names that do not say what they hold are still converted when they are not the whole expression.** Same function. Ran. Not a regression; the old pattern missed them too.

- Converted: `cfg().trigger`, `cfg()?.trigger`, `cfg?.trigger`, `on ? a : b`, `on ? wide : ''`, `classes() ?? ''`, `classes() || 'w-56'`, `cls()!`, `(cls())`, `classes | async`.
- When the value is a list such as `['w-56 px-1', 'x']`, 1.x applies the classes. On the button both `w-56` and `px-1` are missing, with no error. I rendered this for `on ? a : b` and `cfg().list`.
- `_class().month` is a pattern this repository uses itself, while plain `cls()` and `cfg.trigger` are left to a person. The rule is inconsistent.
- What should happen: call an expression safe only when each possible result is a string literal, a concatenation with a string, or null/undefined.

**M3. The map contradicts the message about the page behind an open select, and the message is right.** `select-1x.json`, rows `modal-default` and `scroll-strategy`. Ran.

- Both rows say `[modal]="false"` is enough. The message also asks for `[alignItemWithTrigger]="false"`.
- `brn-select-scroll-lock.spec.ts` passes (10 tests), including "locks page scroll for a non-modal select while its popup is aligned".
- What should happen: correct the two rows, not the message.

### LOW

- **L1. Other silent rows are missing from the message.** `state="open"` and `closeOnOutsidePointerEvents="false"` as plain attributes compile and do nothing (ran for compilation; `state="open"` also stayed closed in the browser). The rows `focus-model`, `keyboard`, `touched-on-blur` and `removed-item-resets` are not mentioned either (read). A "see the map for the rest" would make the message honest.
- **L2. "A one-way `[value]`" is too narrow.** Row `value` also covers the literal `value="apple"`. The row also says to clear a multiple select with `[]`, where the message only says null. Read.
- **L3. "`(openedChange)` and `closeDelay`, which are gone"** gives no replacement for the first. `(openChange)` is the 2.0 output. Read.
- **L4. A plain `id` on the root ends up twice in the DOM.** `<hlm-select id="fruit">` renders `HLM-SELECT#fruit` and `BUTTON#fruit`; 1.x put it only on the root. Ran. This is select-library behaviour that predates these merges, but no row or message names it.
- **L5. Some strings are now left to a person needlessly.** `hlm('w-56', a)`, `cn('w-56', on && 'x')`, `['a', 'b'].join(' ')`, `f(a) + g(b)` and `` `w-${n}` ``. Safe, but `hlm(...)` is common and always returns a string. `hlm(...)` was converted at ee0b3783c, so this is a deliberate cost of the wider rule. Ran.
- **L6. The "needs a decision" text only says to write the trigger by hand.** An early select left to a person also has `<brn-select>` and `<hlm-option>`. Say that the next run converts the rest once the named part is fixed. Read.

## Answers

### 1. Are the sentences true, and do they agree with the map?

**`SILENT_CHANGES`:** every sentence is true for this select-next. The set is not complete (H1, L1).

| Sentence | True | Map |
|---|---|---|
| Trigger shows the value; `[items]`, `itemToStringLabel` | yes (read, partly ran) | agrees |
| One-way `[value]`, `defaultValue`, null | yes (read) | agrees, narrower (L2) |
| Covers the trigger, blocks the page; 1.x placement | yes (read) | agrees |
| Page stays usable: `modal` and `alignItemWithTrigger` | yes (ran) | **contradicted by `modal-default` and `scroll-strategy`; the map is wrong** |
| `<hlm-select>` is no block | yes (read) | agrees |
| `hlm-select-trigger` finds nothing | yes (read) | consistent with `helm-trigger-element` |
| Imports; without the portal nothing opens | yes (ran: `aria-expanded="true"`, no popup) | agrees; the row names only `HlmSelectTriggerIcon` |

**"Needs a decision":** I found no false sentence. `forceInvalid`, `buttonId`, `open` and the group rule agree with the rows `trigger-force-invalid`, `helm-trigger-button-id`, `state` and `group-label`.

### 2. Does the converted template compile and mean the same?

- **Compiles with strict templates (ran):**
  - value part with content, with `#v="hlmSelectValue"`, or with an inner `<brn-select-value>`
  - `id` and `[id]` on the root
  - `aria-*`, `title`, `tabindex` and `[attr.*]` on the trigger
  - `buttonId` renamed to `id`
  - every input the message recommends
- **Loud errors (ran):** `[itemToString]`, `<hlm-select-placeholder>` and `<hlm-select-multiple>`.
- **Different meaning, no error:** value templates and the `hlmSelectValue` attribute (H1), `&&` classes in dev mode (M1), lists behind names (M2), root `id` (L4).
- **Content in the value part:** 1.x overwrote it with the value; 2.0 shows the content instead. Unlikely in a real 1.x template. The 2.0 side ran; the 1.x side was read.
- **An empty value part with a line break** still shows the value (ran).

**The merges:** I found no conflict of meaning in the CLI code. The value rows now say to write content straight into `<hlm-select-value>`, and the conversion does not disturb that. `removed-names-2.ts` tells users to write `<hlm-select multiple>`, which matches row `multiple-root`.

### 3. `isUnsafeClass`

- Wrongly converted: M1 and M2.
- Needlessly left: L5.
- Handled correctly: plain strings, ternaries of strings, brackets inside a string, lists and objects anywhere, plain names, whole calls, `bind-class`.

### 4. Regressions

None found. I compared the converter with the one of ee0b3783c on 5,544 generated templates across three targets:

| Target | Differences |
|---|---|
| brain 1.x with a 1.x copy | 0 |
| brain 2.x with a 1.x copy | 0 |
| helm copy of 2.0 | 219 |

All 219 come from the intended class rule. In `brn-select.ts` the commit changes only the branch for the 2.0 copy (read). The existing specs for `brn-select`, `migrate-brn-select` and `tooltip-2` pass (187 tests).

### 5. Do the tests prove it?

Mostly. For 4ffc080ac, 13 of 16 mutants were killed, including the removal of each of the six lines of `SILENT_CHANGES`. The strict-compile test was skipped in the mutant runs. Survivors:

- **The changes are explained again after a file that was left to a person.** I set `isExplained` only for converted files and no test failed. A left file followed by a converted one needs a test.
- Double-quoted strings are not stripped from the class.
- A call spread over several lines (the `s` flag).

No test covers M1 or M2.

## Commit 9db83f1a8: the row of a finding in two health checks

**Verdict: approve.** Both claims hold. e3af6dd13 only drops the unused type `MapName`.

**Only a listed row, with its own map, also when pushed directly: true (ran).** I added wrong pushes inside both functions and ran `tsc`:

| Pushed directly | Result |
|---|---|
| unknown row, in either file | error |
| row of another map (`tabs` with `root-state`) | error |
| unknown map | error |
| row typed as plain `string`, in either file | error |
| finding without a map | error |
| spread of a plain `MigrationFinding` plus a map | error |
| correct row and map | accepted |

There is no cast in either file, only `as const`. One theoretical gap (LOW, contrived): pushing through an alias typed `MigrationFinding[]` still compiles, because TypeScript arrays allow it. Nothing in the code does this.

**Same findings as the parent: true for everything I tried (ran).**

- 45,940 generated inputs gave 0 differences, order included.
- They covered every part, input and binding form, names such as `constructor` and `__proto__`, and inline templates with the provider calls.
- 15,992 inputs had findings of the removed names and 3,741 had tooltip findings. Every listed row occurred at least once.
- The exported rows are the same set as before.

**The new test is real.** Looking the name up directly on the object again makes its 5 cases fail.

## Not checked

- `nx typecheck`. My direct `tsc` run needed `--ignoreDeprecations 6.0` and reports 63 lines of errors on the unmodified code; the ones I saw are in files outside this review. I used it only to see which of my added lines fail.
- Lint, format, and the full test and build runs.
- The select library itself, beyond what the messages claim.
- Production builds, for M1.
- `[items]`, `defaultValue` and the 1.x placement in the browser.
- The changed maps of other components (combobox, command, drawer, popover and others).

**Method note:** the installed Chromium is older than the one the pinned Playwright expects, so the browser probes ran on that older build through a temporary config. My worktree, its symlink and all probe files are removed. The runs wrote to the existing Vite cache under `node_modules/.vitest` of the main checkout; I left that in place.
```

## Second look by the same agent, at eb8bea5be, unedited

F1, F2, F3 and F4 are fixed after it, and the surviving sentences of the messages have a test. F5 and F6 stay open for
the check `Select 2.0`.

```text
# Second look at eb8bea5be

## Verdict

**Approve, with two MEDIUM follow-ups.** H1 is closed as reported, and so are M1, M2, L1, L2, L3 and the untested explanation case. L6 is closed except for a bound `open` (F2). One input close to H1 still gives a wrong trigger without a message (F1). With a 1.x helm copy the converter behaves as at 64030806c.

| Item | State | Evidence |
|---|---|---|
| H1 value template, `hlmSelectValue` attribute | closed | ran: star, `[bound]`, multi-line and nested forms all go to a person |
| M1 `on && 'w-56'` | closed | ran |
| M2 names, members and calls inside an expression | closed | ran: all ten of my inputs go to a person |
| L1 silent 1.x inputs | closed | ran: the four names compile with no diagnostic |
| L2 plain `value="a"`, `[]` | closed | read; agrees with row `value` |
| L3 `(openedChange)` | closed | read; agrees with the existing `hlm-select` check |
| L6 "run the healthcheck again" | closed, except for `open` (F2) | ran |
| Explained once after a file left to a person | closed | ran: the mutant that survived before is now killed |

## Findings

### BLOCKER, HIGH

None.

### MEDIUM

**F1. A placeholder as an attribute is still converted, and then never goes away.** `convert-select.ts:44`, `VALUE_ATTRIBUTE`. Conversion and compile ran; the display is read. Not a regression.

- Input: `<hlm-select-trigger><span hlmSelectPlaceholder>Pick</span><hlm-select-value /></hlm-select-trigger>`. The same holds for `brnSelectPlaceholder`.
- It is converted and compiles with strict templates without a diagnostic.
- In 1.x the directive sets `data-hidden` once there is a value, and the helm class hides it. In 2.0 nothing has the attribute, so "Pick" stays beside the chosen value.
- The element `<hlm-select-placeholder>`, which the docs use, is a loud compile error. That is why this is MEDIUM and not HIGH.
- Fix: add `hlmSelectPlaceholder` and `brnSelectPlaceholder` to `VALUE_ATTRIBUTE`, and name them in the message with `placeholder="..."` on the value.

**F2. For a select with `[open]` and `(openChange)`, "change only what is named below and run the healthcheck again" cannot work.** `brn-select.ts:36`. Ran.

- `[open]="on" (openChange)="on = $event"` and `[(open)]="on"` are always left to a person. The message says this is "right already", so there is nothing to change and the next run gives the same finding.
- Writing the trigger by hand does end it.
- Fix: say that for this case the trigger has to be written by hand, or let the converter accept `open` when `openChange` is there and the helm copy is the one of 2.0. The first is enough.

### LOW

- **F3. The advice for value templates loses the placeholder.** Content in `<hlm-select-value>` also shows while nothing is selected and replaces `placeholder` (row `value-template`). Following the message with `{{ selected.value() }}` compiles, but shows an empty trigger until the first pick. Add: "with the placeholder in an `@if` there, also for no value". Read; the compile ran. The docs example for object values uses a template and a placeholder together, so users will meet this.
- **F4. The message does not name everything the new check matches.** `brnSelectValueTemplate`, `brnSelectValues` and `hlmSelectValuesContent` leave a file to a person, but only the three `hlm` names are listed. Read.
- **F5. More plain attributes compile and do nothing:** `offsetX="4"`, `scrollStrategy="x"`, `itemToString="y"`. Ran. The text does not claim to be complete, so this is optional.
- **F6. A value template in a file without any select element gets no message**, for example one projected into a wrapper component of the app. Read. Uncommon.

## Does it break something that worked at 64030806c?

**With a 1.x helm copy: no.** I ran 77 templates through both versions for brain 1.x and for brain 2.x with a 1.x copy: 0 differences.

**Newly left to a person without need, other than L5 (ran, all LOW):**

| Input | Note |
|---|---|
| `on && 'a' \|\| 'b'` | always text; the only one I expect in real code |
| `'a' \| translate` | deliberate, has a test |
| `[class]=""` | deliberate, has a test |
| `[class]="&quot;a&quot;"` | entities are not decoded |
| `'before:content-[\'x\']'` in an HTML file | the backslash is removed as if in TypeScript |
| `[class]="${cls}"` in a TypeScript template | the content is unknown, so this is reasonable |
| the word `hlmSelectValue` in visible text or in a `title` | the check reads the whole template, not only attributes; contrived |

**Better than before:** `` `w-${n}` `` is now converted, also with escaped backticks in a TypeScript template. That was part of L5.

## Are the new sentences true?

| Sentence | True |
|---|---|
| A plain `value="a"` keeps the select at that value | yes (read) |
| Clear a multiple select with `[]` | yes (read, row `value`) |
| `state="open"`, `closeOnOutsidePointerEvents="false"`, `(stateChanged)`, `(closed)` compile and do nothing | yes (compile ran, the rest read) |
| The page "Migrating to 2.0" of the docs has all changes of the select | yes: the page exists under that name and its data holds the select rows (read; I did not compare every row) |
| Change only what is named below and run again | not for a bound `open` (F2) |
| A `[class]` that is or may be a list, an object or false, also from a name, a call or `&&` | yes (ran) |
| `(openedChange)` is `(openChange)` now | yes (read) |
| `hlmSelectValueTemplate`, `hlmSelectValues`, `hlmSelectValue` compile and show nothing | yes. The star form also gives warning NG8116 |
| Write the content into `<hlm-select-value #selected="hlmSelectValue">` and read `selected.value()` | compiles and converts (ran), but incomplete (F3) |

## Do the tests prove it?

The behaviour, yes. Of 15 mutants, 9 were killed. The strict-compile test was skipped in the mutant runs. Survivors:

- **Four removed sentences of the messages:** the rerun hint, the value-template hint, `[]` for a multiple select, and the plain `value="a"`. No test reads them.
- **`[hlmSelectValueTemplate]` in brackets:** the pattern handles it, but no test covers it.
- **Accepting `&&` as an operator:** not a gap, because the left side still has to be text.

## What I ran, and what I did not

- **Ran, in my own worktree at eb8bea5be:** `brn-select-of-2.spec.ts` (83 passed, strict compile included), the `migrate-brn-select` spec (5 passed), a comparison with the converter of 64030806c, a strict compile of six converted templates, and 15 mutants.
- **Not run:** a browser, as you asked, so what a trigger displays here is read from the source or taken from my first review. Lint, format, type check and build were not run either.
- **Not looked at:** M3, L4, and commits after eb8bea5be. The main checkout has moved on to 17e438f80.
- I removed my worktree and its symlink. I edited nothing in the main checkout. The vitest runs may have written to the shared Vite cache in its `node_modules/.vitest`.
```

## Fourth review, by a fresh agent, of eb8bea5be to 2eb91597b, unedited

MEDIUM 1 and LOW 1 to 4 are fixed after it. For MEDIUM 2 the finding names the two elements now, and the script still
converts the rest of such a template. LOW 5 stays.

```text
# Review of the select follow-up fixes, eb8bea5be to 2eb91597b

**Verdict: request changes, to message text only.** The conversion change is correct and well tested. One sentence of the finding is now false for one of the names it lists, and following it leads back to the same finding. The rest is optional.

Commits in scope: af2539ef4 (leave a placeholder by attribute to a person) and cff00edee (split the fix step).

## Findings

**BLOCKER / HIGH:** none.

**MEDIUM 1: the advice for `hlmSelectValuesContent` is wrong and loops.** `libs/cli/src/generators/healthcheck/healthchecks/brn-select.ts:36`
- af2539ef4 added this name to the list of attributes "which compile and show nothing now: write the content into `<hlm-select-value …>`".
- In 1.x this was only a layout class (`hlm-select-values-content.ts.template`: `spartan-select-values-content flex`). In 2.0 the element still shows its content and only loses the row layout.
- Input: `<hlm-select-value #selected="hlmSelectValue"><div hlmSelectValuesContent>{{ selected.value() }}</div></hlm-select-value>` inside `<hlm-select-trigger>`. That is what a user gets by moving the content as told. I ran it: the converter still returns null, so the same finding comes back, and the message never gives the remedy.
- The map row `helm-values-content` has the right step: replace it with `class="flex gap-2"` on an element of your own.
- Fix: give the name its own clause saying that.

**MEDIUM 2 (older than this range, not blocking): the element form of the placeholder is still auto-converted into a template that does not build.** `libs/cli/src/generators/migrate-brn-select/convert-select.ts:47,200`
- Input: `<hlm-select><hlm-select-trigger><hlm-select-placeholder>Pick</hlm-select-placeholder><hlm-select-value /></hlm-select-trigger></hlm-select>`.
- The converter changes the trigger and keeps `<hlm-select-placeholder>`. Compiling that element against select-next gives NG8001 "not a known element".
- By the code, the check then goes quiet, because no 1.x trigger is left, and neither message names the element.
- This is the form our own docs use (`select--placeholder.preview.ts`), so it is probably more common than the attribute this commit handles. The failure is a loud build error, not a silent one.
- `<hlm-select-values-content>` is kept in the same way.

**LOW 1: the message only half says that value content also renders while nothing is selected.** `brn-select.ts:36`
- The af2539ef4 message claims the finding says this. The text only says "show the placeholder there too while nothing is selected".
- A 1.x value template ran only with a value. A user without a placeholder who moves `{{ v.name }}` across is not warned that it now runs with null.
- The map row `value-template` says it plainly and suggests `@if (selected.value() !== null)`.

**LOW 2: the placeholder advice does not say to remove the old element or reuse the existing value.** `brn-select.ts:36`
- For `<span hlmSelectPlaceholder>Pick</span><hlm-select-value />` (the spec's own case), "write `<hlm-select-value placeholder="Pick" />`" can be read as adding a second value.
- The map row says to remove the element and "add the input there" when a value already exists. "Put its text in `placeholder` on the `<hlm-select-value>`, and remove it" would match.

**LOW 3: `hlmSelectValue` gets heavier advice than it needs.** `brn-select.ts:36`
- `<span hlmSelectValue placeholder="P"></span>` has no content to move. The map row `helm-value-attribute` just replaces it with `<hlm-select-value … />`. This grouping is older than the range.

**LOW 4: most of the new wording is not tested.** `brn-select-of-2.spec.ts:328`. See the surviving mutations under question 4.

**LOW 5: small limits of the regex.** `convert-select.ts:47`
- `<span class="a"hlmSelectPlaceholder>` (no space before it) compiles in Angular but is not seen, so the template is converted and the placeholder stays. The older names have the same gap.
- In the other direction, the word in plain text or in `title="old hlmSelectPlaceholder here"` leaves the template to a person without need. Both are rare.

## Answers

1. **Do the commits do what they say?** Yes, apart from LOW 1.
   - Both placeholder attributes are now left to a person, only when the helm copy is the 2.0 one. A mention in a comment is ignored.
   - The reason given is right: 1.x hid the element through `data-hidden`, and nothing in select-next sets that.
   - cff00edee is right: with the two sentences back on one line, the grammar test fails.
2. **Is anything broken, or left without need?** I found no regression. The templates newly left to a person are those with a placeholder attribute, which were converted into a silently wrong select before. The only needless cases are in LOW 5.
3. **Are the sentences true and usable?**
   - True: the placeholder "stays beside the value"; the listed names compile as plain attributes; the `<hlm-select-value>` replacements compile; a second run does not help where `open` is already right (`[open]` with `(openChange)` still returns null).
   - Not true: "show nothing" for `hlmSelectValuesContent` (MEDIUM 1).
   - Less complete than the map rows: LOW 1 to 3.
   - Side note: the star form, such as `*hlmSelectValueTemplate`, does give a diagnostic (NG8116), so it is not silent.
4. **Do the tests prove the changes?** The conversion yes, the message only partly. I tried 14 mutations.
   - Killed by the spec (8): no placeholder in the regex, `hlm` only, `brn` only, no `[` before the name, no `]` after it, no `sContent`, ignoring the helm version, dropping the whole placeholder clause.
   - Killed by the grammar test only (1): two sentences in the fix step.
   - Survived (5):
     - no `/` in the lookahead (`<span hlmSelectPlaceholder/>`)
     - dropping "That does not help where `open` is right already"
     - dropping "show the placeholder there too…"
     - dropping the three newly listed names
     - replacing the advised `<hlm-select-value placeholder="Pick" />` with a wrong element
5. **Was any check weakened?** No. Assertions and cases were only added. The 60 s timeout, `tools/fence`, the ratchet baseline and the lint and vitest configs I diffed are unchanged.

## What I ran
All in my own worktree at 2eb91597b:
- `npx vitest run brn-select`: 91 of 91 pass, including the strict-template compile test.
- `tools/fence/__tests__/sources.test.mjs`: 8 of 8 pass.
- The 14 mutations, run without the slow compile test.
- A temporary spec with 12 conversions and 14 strict compiles against select-next.
- `prettier --check` on the three changed files: clean.

## What I only read
- The 1.x and 2.0 runtime behaviour: what is hidden, what is projected, and when.
- The map rows, the generator and the message grammar.

## What I did not check
- Rendering in a browser or DOM.
- The full CLI suite, lint, typecheck, build and commitlint.
- The parts of the message that did not change, beyond what is noted above.
- Anything that came in through merges of main.

The worktree, its `node_modules` symlink and my temporary files are removed. I changed no files in the main checkout.
```

# Handoff: the select conversion for 2.0 (helper38, branch `claude/helper38-select-next-target`)

Built on pull request 183 (`4e89306f`), so it goes in after it. The shapes are confirmed by helper32 for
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
- Left to a person: `forceInvalid`, `disabled`, a `[class]` that is a list, an object or a name, an `id` beside `buttonId`, a plain `#ref`, an `ng-icon[hlm]` in the trigger (the
  early trigger dropped its own icon for it, the one of 1.11 does not), a label outside a group, `open`, `closeDelay`.

A test compiles the converted templates with strict templates against `libs/helm/select-next`.

## Open

- Halfway, with brain 2.x and the 1.x copy, an early `<brn-select multiple>` becomes `<hlm-select multiple>`, which the
  copy does not know yet. It is right once the copy is replaced.

- The other rows of the select map (`itemToString`, `state`, `offsetX`, the value templates) are still reported by no
  health check. A template can compile or fail with them after this fix.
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

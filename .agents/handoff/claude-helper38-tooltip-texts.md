# Handoff: more texts in the rewrite of `Tooltip 2.0` (helper38)

Branch `claude/helper38-tooltip-texts`. The fix rewrote only fixed texts. It now also takes:

| 1.x                                                                                 | 2.0 content                                                                            |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `hlmTooltip="Bold {{ key }}"`, with a letter or digit outside the expressions       | the same text                                                                          |
| `[hlmTooltip]="'Next page'"`                                                        | `Next page`                                                                            |
| `[hlmTooltip]="on ? 'On' : 'Off'"`, and a sum with a text in it                     | `{{ on ? 'On' : 'Off' }}`                                                              |
| `[hlmTooltip]="day \| date: 'medium'"`, and other pipes that give a text or nothing | `{{ day \| date: 'medium' }}`, and `[disabled]="!(day \| date: 'medium')"` on the root |

- An empty text showed no tooltip in 1.x and would open an empty one in 2.0. So the root is disabled while a pipe gives nothing.
- A value or a call stays a finding: it can hold a template.
- A template that the file puts together from strings stays, for fixed texts too: the rewrite lost the part between the strings.
- A pipe that gives only blanks opens an empty tooltip in 2.0. 1.x trimmed the text and showed none. This is rare and not handled.

## What stays, and what would change that

- A bound `[disabled]` without `hlmBtn`. The trigger of 2.0 has an input of that name and takes it from the element. Writing
  `[attr.disabled]` instead does not work: a control whose directive owns the input, like one with `ngModel`, would then be enabled
  without a message.
- Of these, `hlmInputGroupButton` could be taken like `hlmBtn`, with `[disabled]` as it is: `BrnButton` inside it gets the input
  too. In Chromium, on `button` and on `button-next`, it is disabled and enabled as without a tooltip. In localess that is 17
  tooltips. The case "the same on an input group button" in the spec says the opposite, so the lead decides.
- A `hlmDropdownMenuTrigger` on the same element. Both triggers of 2.0 bind the `id`, and the one of the tooltip wins, so the
  `aria-labelledby` of the open menu points to an id that is not there. That is a fault of the 2.0 libraries, seen in Chromium.

## Proof

- `tooltip-2-rewrite.spec.ts` compiles the result with strict templates against `tooltip-next`.
- In Chromium, with a test that is not in the repository: no tooltip while the date is null, the date once it is there, and a text
  with an expression.
- Lessify/localess at `3994da77`, dry run: 6 of 138 tooltips, 4 string literals and 2 dates.

## A correction to `claude-helper38-localess-table.md`

It says "20 a condition between texts". That is wrong. Almost all of them are `value?.toDate() | date: 'medium'`: the pattern that
counted them took `?.` and `:` for a condition. Most stand on `<td *llCellDef>`. That directive needs the cell itself, so the
root cannot go around it, and they stay findings.

## Review of f22578661 by a fresh agent, unedited

Findings 1 to 6 and 8 are handled in the commit after it, 1, 3, 4 and 5 by taking the two conversions out again. 7 is recorded above.

```text
Verdict: changes needed

`RW` = libs/cli/src/generators/healthcheck/utils/tooltip-rewrite.ts. "Reproduced" means I ran the rewrite in vitest. For behaviour I also rendered the before and after templates in Chromium; for "does not compile" I ran `parseTemplate` of @angular/compiler.

HIGH

1. RW:88, 133-137: `[disabled]` to `[attr.disabled]` silently enables controls when another directive on the element owns `disabled`. All reproduced in Chromium with `off = true`:
- `<input [(ngModel)]="v" [disabled]="off" hlmTooltip="Save">`: disabled before, enabled after. NgModel no longer gets its input, and the rendered input has no `disabled` attribute.
- `<button hlmInputGroupButton [disabled]="off" hlmTooltip="Save">`: disabled before, enabled after. BrnButton takes `disabled` there, and its host `[attr.disabled]` binding removes the attribute.
- `<button hlmDropdownMenuTrigger [disabled]="off" hlmTooltip="Save">`: disabled before, enabled after, for the same reason (host binding of BrnMenuTrigger).
- `<div appDrop [disabled]="off" hlmTooltip="Save">`, where the app directive has a `disabled` input: the input stays false after, and a meaningless `disabled="true"` lands on the div. `<a appLink [disabled]>` gets the same edit.

The rewritten templates raise no compile error, so nobody is told. The claim holds only for a plain native form control with no directive that takes `disabled`.
Should be: rewrite only on button/input/select/textarea/option/optgroup/fieldset, and only when no other attribute can be a directive (hlmInputGroupButton, hlmDropdownMenuTrigger, ngModel, formControl, formControlName, unknown names). Otherwise leave a finding.

2. Spec: the LEFT case "the same on an input group button" (`<button hlmInputGroupButton hlmTooltip="Save" [disabled]="off">`) was deleted. It was not moved to REWRITTEN, and neither the commit message nor the handoff mentions it. It guarded exactly the broken case in 1. Under "Never weaken a check" it must come back.

3. RW:136: the new attribute uses the quote of the tooltip attribute, not its own. Reproduced.
- Input: `<button hlmTooltip='Save' [disabled]="mode === 'x'">x</button>`
- Output: `[attr.disabled]='(mode === 'x') || null'`. Error: "Opening tag "button" not terminated".
- The reverse mix (`hlmTooltip="Save" [disabled]='mode === "x"'`) gives `"(mode === "x") || null"`.
- Should be: keep the quote of the `[disabled]` attribute itself, and use the tooltip's quote only when it has none.

MEDIUM

4. RW:25, 78: a menu trigger with a tooltip loses the menu's accessible name. Reproduced in Chromium with `<button hlmDropdownMenuTrigger hlmTooltipTrigger>`. Both directives bind `[id]` and the tooltip's wins: the button id is `brn-popover-trigger-a-3`, while the open menu has `aria-labelledby="brn-popover-menu-trigger-a-2"`, which resolves to nothing. Without the tooltip it resolves. The menu and the tooltip themselves do open. So the comment "It and the trigger of the tooltip work on one element" is not fully true. Leave it as a finding, or fix the ids in the 2.0 libraries first. A static `id` on the element probably avoids it, since both take that input (reasoned only).

5. RW:136: a comment in the disabled expression breaks the template. Reproduced.
- Input: `[disabled]="off // later"`, which Angular accepts.
- Output: `(off // later) || null`. Error: "Missing closing parentheses".
- `[disabled]=" "` becomes `( ) || null`, also a parse error.
- The text path rejects comments (`NOT_IN_CONTENT`); this path has no check.

6. Templates put together from strings lose the inserted part. Reproduced.
- Input: `template: '<b hlmTooltip="Hi ' + TEXT + '">x</b>'`
- Output: `>Hi             <hlm-tooltip-arrow />`. TEXT is gone.
- Cause: `value` comes from the text in which everything outside the literals is blank.
- The code on origin/main does the same for fixed texts, so that part is not new.
- New here: bound expressions and interpolations. `'<b [hlmTooltip]="d ' +⏎ ' | date">'` gets a raw line break copied into a single-quoted string, which is invalid TypeScript. By the same mechanism `[disabled]="' + X + '"` would become an empty expression (reasoned only).
- Should be: return null when the value differs from the same slice of the original file.

LOW

7. RW:120: `!(text)` does not cover a blank text. `[hlmTooltip]="name | uppercase"` with `name = ' '` opens an empty tooltip in 2.0 (reproduced). 1.x trims the text (`_tooltipText` in brn-tooltip.ts), so it counted as empty there (read from source). Rare. For null, undefined and '' the claim is right.

8. Test gaps. The only `[disabled]` case is a bare `<button>` with double quotes, checked as a string and for compilation. No behaviour test for `[disabled]` or `!(text)` is in the repository; the handoff says the Chromium test is not. That is why 1 passes all 104 tests. Add LEFT cases for ngModel, formControl, hlmInputGroupButton, a menu trigger with `[disabled]`, a div with `[disabled]`, mixed quotes and a comment.

SIMPLICITY
No needless code of note. In `disabled = others.filter((own) => …)` (RW:88), `own` shadows the outer `own` array; rename it. Dropping the menu trigger case would remove `MENU_TRIGGER` and `beside`.

WHAT HELD
- Pipes: `a ?? b | date`, `a || b | date`, `a | async | date` and `date: fmt ? 'a' : 'b'` are rewritten correctly. A pipe that can give anything stays a finding when it is last or in a branch (`on ? 'A' : 'B' | mine`, `on ? 'A' : ('B' | mine)`). Inside a sum it is safe.
- Expressions: `a > b`, `a in b`, CRLF inside an expression and `'It\'s'` in an html file. Assignments, `;`, entities, braces, `@` and `'}}'` in a string are left with a finding.
- Text: `&lt;`, `&#123;` and `//` between two interpolations are copied unchanged.
- TypeScript strings: `date: \'medium\'` in a single-quoted template, and single-quoted attributes in a double-quoted one. Templates with `${…}` in the tooltip text are left.
- `tooltipDisabled` beside a pipe is left. `hlmBtn` keeps `[disabled]`. A plain native button really is disabled at runtime.
- Idempotence: a second run found nothing on every rewritten output I tried. No finding disappeared without an edit. (`\"`-escaped attributes in a double-quoted template give no finding at all; that comes from the tag scanner, which this branch does not touch.)
- The other LEFT cases that moved ("an interpolated text", "a disabled that the trigger would take" on a bare button) moved for good reason, and "a bound text" was only renamed.
- tooltip-2-rewrite.spec.ts passes, 104 of 104.

The worktree is clean at f22578661. My probe files are deleted and nothing was committed.
```

## Confirmation of 077cb1912 by the same agent, unedited

The first two new points are handled in the commit after it.

```text
Confirmation: approve

Checked at 077cb1912. I reran the rewrite in vitest. No Chromium run this time, because both conversions are gone.

**Findings**
1. Closed. `[disabled]` with ngModel, hlmInputGroupButton, hlmDropdownMenuTrigger, `div appDrop` and `a appLink`, plus `bind-disabled`, `[(disabled)]` and `ng-icon`: each unchanged, 1 finding, 0 edits.
2. Closed. The input group button case is back in LEFT, unchanged from origin/main.
3. Closed. Both quote mixes: unchanged, 1 finding. With `hlmBtn` and mixed quotes, `[disabled]="mode === 'x' // later"` is kept as written.
4. Closed. `hlmDropdownMenuTrigger` with a tooltip: unchanged, 1 finding.
5. Closed. `off // later` and `" "`: unchanged, 1 finding.
6. Closed. All unchanged and still reported: `'Hi ' + TEXT`, `'d ' +⏎ ' | date'`, `'Save ' +⏎ '{{ d }}'`, `[disabled]="' + X + '"`, `${…}` in an attribute or behind the element, and a condition between two templates. In a file with two components, only the one with the whole template is rewritten.
7. Open as agreed, recorded in the handoff. `name | uppercase` still gives only `!(name | uppercase)`.
8. Closed. The conversion is gone, and ngModel, input group button, menu trigger and joined templates have tests. `!(text)` still has no behaviour test in the repository; the handoff says so.

**Spec against origin/main**
Two lines are missing, both with good reason:
- "a bound text" is now "a value, which can be a template", with the same input.
- "an interpolated text" (`Save {{ name }}`) is now meant to be rewritten.

The spec passes, 104 of 104.

**New points, none blocking**
- Handoff, "What stays": the sentence "If `HlmInputGroupButton` gave `disabled` on to `HlmButton` …" looks wrong. In my first Chromium run, `<button hlmInputGroupButton [disabled]="off">` rendered with `disabled="true"`, `data-disabled="true"` and `tabindex="-1"`. So BrnButton already gets the input, and the 17 localess tooltips may be rewritable like `hlmBtn`. I did not run that with the trigger and `[disabled]` kept. Please correct the sentence or test it.
- `<button disabled="{{ off }}" hlmTooltip="Save">` is still rewritten, because `isBound` counts only `[…]`. The trigger would take that input from the button too (reasoned, not rendered). The condition is the same on origin/main, and it is rare.
- `template: ('<b …>')` in parentheses now stays a finding. That is safe, only more cautious.

**Still holds**
Conditions, `Bold {{ key }}`, dates with either quote, escaped quotes in single-quoted TypeScript, CRLF and `[tooltipDisabled]` with mixed quotes are rewritten correctly. A second run finds nothing in what was rewritten. No finding disappeared without an edit.

The worktree is clean at 077cb1912, and my probe file is deleted.
```

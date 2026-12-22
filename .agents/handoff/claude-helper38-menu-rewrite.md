# Handoff: the rewrite of a 1.x dropdown menu in `Menus 2.0` (helper38)

Branch `claude/helper38-menu-rewrite`.

```html
<button hlmBtn [hlmDropdownMenuTrigger]="menu" side="right">M</button>
<ng-template #menu><hlm-dropdown-menu sideOffset="2">…</hlm-dropdown-menu></ng-template>
```

```html
<ng-container hlmDropdownMenu side="right" sideOffset="8">
	<button hlmBtn hlmDropdownMenuTrigger>M</button>
	<hlm-dropdown-menu-content *hlmDropdownMenuPortal>…</hlm-dropdown-menu-content>
</ng-container>
```

## When it runs

- One button and one `ng-template` in the same file, with only white space or a comment between them, in either order. So both
  see the same variables, and no name changes its meaning.
- Nothing else uses the template: no second trigger, no outlet, block, variable or text, and no query in the component.
- The component imports `HlmDropdownMenuImports`, the helm of the workspace has the parts of 2.0 or gets them with the fix, and
  this CLI has them too.
- The list has plain items. A submenu, a checkbox or radio item, a nested menu, `$event` of `(triggered)`, data for the
  template, an output of the trigger, a bound `sideOffset`, a tooltip on the list, a field of a form and a label without a group around it stay
  findings. So does a button with a directive other than `hlmBtn`, `hlmInputGroupButton` and `hlmTooltip`.
- `hlmTooltip="text"` on the button stays, with its own finding. 2.0 throws for it until a person changes it. A tooltip around
  the button inside the menu works, but both triggers write the `id` of the button, so the open menu loses its accessible name.

## Proof

- `menus-2-rewrite.spec.ts` compiles the result with strict templates against `dropdown-menu-next`.
- In Chromium, with a test that is not in the repository: the rewritten menu opens on a click, runs its item and closes, also
  with `*ngIf`, with the list as an attribute, and with a tooltip around the button. A disabled button stays closed.
- Lessify/localess at `3994da77`: 16 of 27 triggers, and 38 findings of the menus where there were 75. The 11 others: 4 with radio
  or checkbox items, 2 on `hlmSidebarMenuButton`, 2 templates with one name, 2 with something between button and template, and
  1 with a tooltip on the list.

## Shared code

`helmHasParts` of `Tooltip 2.0` moved to `helm-copies.ts`. It also asks whether this CLI has the parts: a CLI that still ships the
1.x library no longer counts as one that brings those of 2.0.

## For the owner of the menu rows

`part-label` in `dropdown-menu-1x.json` says `nothing`, "Same name.". That is not all: 2.0 throws for a label without a group
around it, and 1.x did not. So no check names it.

## Review of 7b2d01ea8 by a fresh agent, unedited

All eight findings are handled in the commit after it.

```text
Verdict: changes needed

I reviewed 7b2d01ea8. Paths below are under libs/cli/src/generators/healthcheck/. "Reproduced" means I ran `rewritableMenus` + `findMenuMigrations` + `applyEdits` on the input. In every case below no finding is left afterwards, so the user gets no warning.

T = `<button [hlmDropdownMenuTrigger]="menu">M</button>`, L = a list with one plain item.

HIGH

1. A label outside a group throws when the menu opens. utils/menu-rewrite.ts:129-139 (no check for it).
- Input: `<hlm-dropdown-menu><hlm-dropdown-menu-label>Acc</hlm-dropdown-menu-label>…`.
- Output: the label is kept as is, and it compiles with strict templates (reproduced).
- 2.0 throws "brnMenuGroupLabel must be placed inside an element with brnMenuGroup…" (libs/brain/menu-next/src/lib/brn-menu-group.ts, `brnRequiredGroup`; asserted in brn-menu-errors.spec.ts, menu-385). The 1.x label is a plain directive with no such rule. I did not run the menu itself.
- This is a common shape. The repo's own 1.x page has it: apps/app/…/sidebar-rtl.page.ts:198-199.
- The map row `part-label` says "nothing", so no check mentions it.
- Should be: leave it to a person when a label has no group around it inside the list.

2. `(triggered)` on the element form of an item is lost. menu-rewrite.ts:134 with menus-2.ts `DONE_BY_REWRITE`.
- Input: `<hlm-dropdown-menu-item (triggered)="go()">`.
- Output: `(triggered)` stays, because line 134 only accepts the attribute `hlmDropdownMenuItem`. The `item-triggered` finding is still filtered out as done.
- The result compiles without a diagnostic (reproduced). 2.0 has no such output, so the item does nothing.
- Should be: `(activateDetails)`. `$event` is also not checked for this form.

3. The line-break removal cuts through comments and TypeScript. `withLineBreak`, menu-rewrite.ts:165, used at 154 and 158. It reads the text where comments and code are blanked, so it takes them for white space. All reproduced:
- `T\n<!-- the menu\n of the row --> <ng-template #menu>L</ng-template><p>rest</p>` gives `…</button>\n<!-- the menu<hlm-dropdown-menu-content …`. The comment never closes and swallows the rest of the file. The compiler says: Unexpected character "EOF".
- The same happens with a multi-line comment before `</ng-template>`.
- `T\n<!-- keep me --><ng-template #menu>` deletes the comment.
- `template: '<button …>M</button>' +\n\t'<ng-template #menu>…'` gives `…</button>' +<hlm-dropdown-menu-content …`. The opening quote is gone, so the TypeScript is invalid. The same happens when the line break is before `</ng-template>`.
- Should be: look at the original text, and only remove real white space.

MEDIUM

4. A double-quoted inline template breaks. menu-rewrite.ts:145.
- Input: `template: "<button [hlmDropdownMenuTrigger]='menu'>…<hlm-dropdown-menu sideOffset='2'>…"`.
- Output: `template: "<ng-container hlmDropdownMenu sideOffset="8">…`, which is invalid TypeScript (reproduced).
- Should be: reuse the quote of the source attribute, as tooltip-rewrite.ts does.

5. Form fields are only seen inside a `<form>` tag. menu-rewrite.ts:133, `insideForm`.
- Input: `<div [formGroup]="f">` around T and a list with `<input formControlName="a">`. It is rewritten with no finding (reproduced). `<div ngForm>` with a named `ngModel` is too.
- 2.0 portals provide a null ControlContainer (map row `form-isolation`), so `formControlName` should fail when the menu opens (reasoned, not run).
- The handoff says a field of a form around the menu stays a finding.
- Simplest fix: refuse on any `FORM_FIELD` that has no form of its own in the list.

LOW

6. Template literals with `${…}` are rewritten without seeing the inserted part.
- Input: `<hlm-dropdown-menu>${ITEMS}</hlm-dropdown-menu>`, where `ITEMS` holds `hlmDropdownMenuItem (triggered)="go()"`. The menu is rewritten and `(triggered)` in the constant stays, unreported (reproduced).
- `DecoratedClass.hasOpaqueTemplate` already exists and is not consulted.

7. `usesOf` (menu-rewrite.ts:42-53) misses some uses of the reference. The template is then removed while still in use (reproduced; the resulting compile error is reasoned).
- `@if (f({a: menu})) {…}`, because the block regex stops at `{`.
- `[b]="[...menu]"`, because of the lookbehind on `.`.
- An ICU `{menu, plural, …}`.

8. `<button cdkMenuItem>` inside the list is accepted and rewritten (reproduced). That directive needs the CdkMenu that 2.0 no longer provides (reasoned). `NEEDS_PERSON` should cover `cdk*`.

TESTS

- Nothing in menus-2-rewrite.spec.ts covers findings 1-8. The strict-template compile cannot catch 1, 2 or 5: it passes on the output of 1 and 2.
- The only comment test has a one-line comment on its own line, which is why 3 passes.
- The inline-template test uses only one backtick literal.
- I found no weakened check or deleted assertion. The commit message follows the rules.

TRIED AND HELD

- CRLF.
- Two adjacent menus, and template-first twice in a row: no overlapping or misordered edits.
- `*ngIf='c > d'` and `>` inside attribute values.
- Single-quoted `side='right'`, `hlmDropdownMenu=""` on a div, and `<hlm-dropdown-menu hlmDropdownMenu>` (its output compiles).
- `[sideOffset]="0"` and `0.7`; a menu inside a dialog template; `on-triggered`.
- Left alone as they should be: `@switch (menu)`, `(click)="open(menu)"`, 2.0 checkbox names, a context-menu trigger on an item.
- Every case was idempotent on a second run.
- With the Tooltip 2.0 rewrite, both orders gave the same text for a tooltip on the button plus one inside an item. A trigger already inside a 2.0 tooltip root stays a finding.
- Removed names 2.0: I did not run it together with this fix.
- Workspace gate, by reading: requiring all `MENU_PARTS` in the helm list keeps 1.x copies out. This CLI still ships the 1.x dropdown and tooltip templates, so workspaces with unchanged copies get neither rewrite until it ships 2.0. That also narrows the existing tooltip fix, as the handoff says, and it is correct.
- menus-2-rewrite (60) and tooltip-2-rewrite (70) specs pass.

SIMPLICITY

No needless code worth a change. Dropping the line-break cosmetics (`withLineBreak`) would remove finding 3 entirely, since the generator runs `formatFiles` by default anyway.

The worktree is clean at 7b2d01ea8. My temporary spec and scratch folder are deleted.
```

## Confirmation of 86fb37030 by the same agent, unedited

The new fault is handled in `a08847611`.

```text
Confirmation: changes needed

All eight findings are closed. The fix for finding 7 brought in one new fault. I reran every input against 86fb37030.

**Findings**

1. **Closed.** A label without a group is unchanged and its finding stays. So is a label whose group is outside the menu. A label inside a group in the list, also within `@if`, converts.
2. **Closed.** `<hlm-dropdown-menu-item (triggered)="go()">` becomes `(activateDetails)="go()"`. With `$event` it is unchanged and `item-triggered` is reported.
3. **Closed.**
   - Multi-line comment before the template: `<!-- the menu\n of the row --> <hlm-dropdown-menu-content …`, so the comment stays whole.
   - Multi-line comment before `</ng-template>`: whole.
   - `<!-- keep me -->`: kept.
   - Both joined-string templates: unchanged, findings stay.
4. **Closed.** Output is `template: "<ng-container hlmDropdownMenu sideOffset='8'>…"`.
5. **Closed.** `[formGroup]` on a div and `ngForm` on a div are both unchanged, findings stay.
6. **Closed.** The template with `${ITEMS}` is unchanged, findings stay.
7. **Closed for the three inputs** (object in `@if`, spread, ICU): all unchanged. See the new fault below.
8. **Closed.** `cdkMenuItem` is unchanged. An item with `cdkCopyToClipboard` converts.

**New fault (medium, reproduced): `usesOf` in `utils/menu-rewrite.ts`**

The new ICU branch `\{([^{},]*),` matches any `{` up to the next comma, including the brace of a block without parentheses. It swallows the start of a nested expression, so a use of the template after that comma is not counted.

With PLAIN = the button and its template, these are rewritten and the `ng-template` is removed while `menu` is still read, with no finding left:
- `PLAIN@if (a) { x } @else { @if (f(1, menu)) { y } }`
- `PLAIN@if (a) { x } @else { @let q = f(1, menu); }`
- `PLAIN@for (a of b; track a) { x } @empty { @switch (f(1, menu)) { … } }`

They should stay findings. `PLAIN@if (f(1, menu)) { y }` without the `@else` does. By reading, the pattern of 7b2d01ea8 counted all three, so this is a regression. The leftover `menu` should then fail to compile or read a component member of that name (reasoned, not run).

The same branch also refuses too much. A menu inside `@else { … }` stays a finding when a comma follows, for example an item text `Save, close` or `(click)="f(1, 2)"` on the button. That is safe, but it loses valid rewrites.

Suggested fix for both (not run): match only real ICU messages, `\{([^{},]*),\s*(?:plural|select)\b`. Add one of the `@else` inputs and the `Save, close` menu as tests.

**Checked for other new faults, none found**

- CRLF, two adjacent menus, template-first twice, and a backtick template with `side` and `sideOffset` all give valid text. A white-space-only line now stays where the `ng-template` tag was. That is cosmetic, and `formatFiles` runs by default.
- Every case is idempotent, and running the tooltip rewrite before or after gives the same text.
- The changed form-field test is stricter than before, not weaker. I saw no check loosened.
- `menus-2-rewrite` (73) and `menus-2` (139) specs pass.

The worktree is clean at 86fb37030, my temporary spec and scratch folder are deleted, and nothing was pushed.
```

## Confirmation of a08847611 by the same agent, unedited

```text
Confirmation: approve

I reran the inputs against a08847611. The new fault is closed.

**Template still in use: all unchanged, `trigger-template` and `part-content` stay findings**
- `@else { @if (f(1, menu)) … }`
- `@else { @let q = f(1, menu); }`
- `@empty { @switch (f(1, menu)) … }`

**Refused too much before: both now convert, no finding left**
- The item text `Save, close` inside `@else`
- `(click)="f(1, 2)"` on the button inside `@else`

**Finding 7: still closed, all unchanged**
- `@if (f({a: menu}))`
- `[b]="[...menu]"`
- `{menu, plural, …}`

**Extra inputs that held**
- Unchanged, as they should be: `{ menu, select, …}`, a nested message, `{{ f(1, menu) }}` in `@else`, `@else if (menu)`, `@for (a of menu; …)`, `@defer (when f(1, menu))`.
- `{{ this.menu }}{{ a.menu }}` does not block the rewrite, which is correct.

**One leftover, not blocking (reproduced)**
`{f({a: menu}), select, other {c}}` is still rewritten although it reads `menu`, because the message pattern excludes braces. Passing a menu template inside an object literal as the value of a message is too contrived to hold this up.

The `menus-2-rewrite` spec passes (76). The new tests cover two of the three missed inputs and the `Save, close` case, and no test was loosened. The worktree is clean at a08847611, my temporary files are deleted, and nothing was pushed.
```

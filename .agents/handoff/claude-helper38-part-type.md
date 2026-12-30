# The type of a native button in the parts of 2.0

Branch `claude/helper38-part-type`, on top of `claude/helper38-button-type`.

A native button without a type submits the form around it. These parts of 2.0 left it without one, and set the type button now, with one function, `brnDefaultButtonType` in `libs/brain/core`, called in their constructor. A type the user writes or binds wins.

Submits for one click on a plain button in a form, rendered in Chromium before the change. Base UI is `@base-ui/react` 1.10.0, lines of the compiled package.

| Part                                                                | 2.0 before | 1.x                          | Base UI sets button                                                                            |
| ------------------------------------------------------------------- | ---------- | ---------------------------- | ---------------------------------------------------------------------------------------------- |
| trigger of dialog, alert dialog, sheet, drawer                      | 1          | 0                            | `dialog/trigger/DialogTrigger.mjs:54`, `useButton`                                             |
| trigger of popover                                                  | 1          | 0                            | `popover/trigger/PopoverTrigger.mjs:91`, `useButton`                                           |
| close of dialog, sheet, drawer                                      | 1          | 1                            | `dialog/close/DialogClose.mjs:30`, `useButton`                                                 |
| close of popover, `brnAlertDialogClose`                             | 1          | no such part                 | `popover/close/PopoverClose.mjs:29`, `useButton`                                               |
| trigger of menubar                                                  | 1          | 0                            | `menubar/MenubarTrigger.mjs:47`, `useRenderElement`                                            |
| trigger of tooltip                                                  | 1          | 1                            | `tooltip/trigger/TooltipTrigger.mjs:154`, `useRenderElement`                                   |
| item, check item and sub trigger of menu, in a form inside the menu | 1          | not run, the CDK sets button | only with `nativeButton`, `menu/item/useMenuItem.mjs:24`                                       |
| item of command                                                     | 1          | 0                            | no such part                                                                                   |
| button, first, last, next and previous of pagination                | 1          | no such part                 | no such part                                                                                   |
| option of select, combobox, autocomplete                            | 1          | set none                     | only with `nativeButton`, `select/item/SelectItem.mjs:24`, `combobox/item/ComboboxItem.mjs:28` |

`internals/use-button/useButton.mjs:183` writes the type for `useButton`. `internals/useRenderElement.mjs:143` writes it on every element Base UI renders as a button, so the tooltip trigger has it as well. The reviewer remembered this differently and asked to check it: it holds.

With `hlmBtn` on the same button none of the parts submitted, before the change either.

Not changed, on purpose: the triggers of hover card and context menu, and `brnCompositeItem`. Base UI renders a link and a div there, and 1.x submitted too.

## Why not a host binding

Tried on a test directive. A host binding that reads the static attribute loses `[type]` and `[attr.type]` of the user, also with `hlmBtn` on the button. One with a `type` input loses `[attr.type]`, which the row `trigger-type` of `popover-1x.json` tells people to write. A static `type: 'button'` in the host also writes the type on links and other elements.

## Tests

- `brn-default-button-type-parts.spec.ts` looks at the exports of every `-next` entry point of brain. A part with a pressed name or a click listener in its `host` needs a static type, a place in a form, or a reason to have none. A part with another name that adds its click listener in code is not found.
- `brn-default-button-type.spec.ts` holds the function, `hlm-button-on-a-part.spec.ts` the parts with `hlmBtn`.
- `brn-root-hydration.html` is the page the server renders, stored by a test. It got `type="button"` on its four triggers and nothing else.
- The explicit-state counts of the ratchet did not move.

## The check of the 1.x code

`Button type` handles a plain `<button hlmTooltip>` or `<button brnTooltip>` in a form as one with `hlmBtn`: it submitted in 1.x, so it gets `type="submit"`. A plain close button of dialog, sheet, drawer or overlay is reported. The trigger of a 2.0 tooltip is reported, because nothing tells whether the tooltip fix wrote it. On brain 1.x a button is looked at only with the 2.0 library of one of its own parts.

Limits, besides those in `claude-helper38-button-type.md`: `hlmCarouselNext`, `hlmCarouselPrevious`, `hlmSidebarTrigger` and `hlmNavigationMenuTrigger` with a tooltip get the type submit, and nothing is said about them without one. That handoff says the carousel buttons submitted in 1.x. A run in Chromium gave 0 submits for `hlmCarouselNext`, most likely because it was disabled with nothing to scroll to.

## Migration rows

Added: `trigger-button-type` in `tooltip-1x.json`, and `close-button-type` in `dialog-1x.json`, `sheet-1x.json` and `drawer-1x.json`. The alert dialog has none: its action and cancel set the type button in 1.x and in 2.0, and `brnAlertDialogClose` is new in 2.0.

## Open

1. **One way for all parts.** These set a static `type: 'button'` in their host and can move to the same function: in brain autocomplete (clear, trigger), calendar (day, month buttons, view parts), checkbox button, combobox (chip remove, clear, trigger), date picker (clear, trigger), message scroller button, questionnaire (next, previous, skip), radio button, select trigger, switch button, tabs paginator, toast (action, close). Their selectors ask for a `button`, so the static type is on no other element.
2. **`[attr.type]` loses** on the parts that bind the type themselves: button, menu trigger, navigation menu trigger, tabs trigger. The tabs trigger is a button also with a static `type="submit"`.

## Reviews

Two agents that did not write the code. The first did the explicit-state review. One section at its end is left out, because the reviewer itself marked it as not for publication: it was about its own test runs on this machine (a run that ended for lack of memory, a shared test cache, the clean-up of its files), not about the change. After the review its findings 1, 3 and 4 and the comment of 5 were done. It then reviewed those commits, up to `c243e9842`, as the other agent did: their last texts stand at the end. One private line to the author about its own working files is left out of the last text. Its new note is done: the wording above. The other two texts are on the check.

**Does the explicit-state rule accept the DOM write in the constructor? Yes.**

- The rule bans state that affects behaviour and lives outside a model: mutable fields, closures, module state, writable signals, effects, timers, and DOM attributes used as memory. This write is a constant default for a host attribute. It depends on the tag and on whether a `type` exists, never on a state, an event or time.
- No lint rule in `tools/ratchet/eslint.explicit-state.config.cjs` covers it (config read, ratchet not run).
- "Never read back" needs one correction. `hasAttribute('type')` in a second part on the same element, or after hydration, does see what the first write left. It is harmless: both outcomes give the same attribute, in either order. No non-spec code in the 2.0 libraries or helm reads the `type` of a button for behaviour (searched).
- A static `host: { type: 'button' }` is not an equal replacement, because these selectors also match links and divs.

```
explicit-state: pass
```

Reviewed: commit 7705fedc6 only. The findings below are outside the seven explicit-state items. None is a blocker.

## Findings

**1. should fix: no type is written when the host is created dynamically (confirmed)**

- Where: `libs/brain/core/src/helpers/brn-default-button-type.ts:13`
- Input: `createComponent()` of a component with the selector `button[...]`, with `BrnTooltipTrigger` in its `hostDirectives` or in the `directives` option, with and without a `hostElement`.
- Seen: a `BUTTON` without a `type` in all four cases, so it submits a form around it.
- Should: `type="button"`.
- Cause: `HOST_TAG_NAME` does not return `button` for the root element of `createComponent`.
- Fix tried: `element.localName !== 'button'` instead of `HOST_TAG_NAME`. The two `directives` cases then gave `button` (the output of the two `hostDirectives` cases was not captured). The helper spec and the server rendering check still passed.

**2. should fix, or an owner decision: the tooltip trigger is treated differently from the hover card for the same reason**

- Where: `libs/brain/tooltip-next/src/lib/brn-tooltip-trigger.ts:126` against `brn-default-button-type-parts.spec.ts:113`
- `BrnHoverCardTrigger` is left out because "it does nothing on a press". A tooltip trigger opens nothing on a press either.
- Input: `<form><button brnTooltipTrigger>Save</button></form>`.
- Seen: `type="button"`, so adding a tooltip to a plain submit button stops it from submitting, without an error.
- For the change: `hlmBtn` already defaults to `button`, and the author's commit message names this behaviour.
- From memory, the Tooltip.Trigger of Base UI does not use its button hook and sets no type. That would make "as every button of Base UI" in the helper comment and commit message untrue here. **Not verified**: the Base UI source is not on this machine. Check it against 1.10.0. Then keep the tooltip as a recorded difference with a migration row, or leave it out.

**3. should fix: the reason given for select, combobox and autocomplete items does not separate them from the items that were changed**

- Where: `brn-default-button-type-parts.spec.ts:107, 109, 117`
- The reason is "an option of a list, which Base UI renders as a div". From memory, Base UI also renders its menu item as a div, and `BrnMenuItem` and `BrnCommandItem` did get the default.
- Input: `<button brnSelectItem>`, `<button brnComboboxItem>` and `<button brnAutocompleteItem>` in a form, then a click.
- Seen: no type, and one submit each (confirmed). The combobox and autocomplete were inline lists inside the form. The select item had a form inside its popup.
- Should: call the helper in these three too, or state a reason that is true only for them. From memory, the select and combobox items of Base UI take `nativeButton` and then set the type; check this as well.

**4. should fix: the test over all parts can miss a new part**

- Where: `brn-default-button-type-parts.spec.ts:26`
- The net is a list of name endings.
- Input: exported `BrnTooltipPin` and `BrnTooltipExpand` with an attribute selector, a `(click)` listener and no type.
- Seen: both were missed. `BrnTooltipOpenButton`, added in the same run, was reported.
- An existing example is `BrnNavigationMenuLink`. It has a click listener and ends in `Link`, so it is in neither `PLACES` nor `OTHERS`. On a button in a form it submits (confirmed). It is meant to be a link, so this is only a missing entry.
- Fix: list every exported directive whose selector can match a button and that has no static type, and require an entry in `PLACES` or `OTHERS`, without the name filter. "A test over all entry points finds a new part without it" is too strong until then.

**5. note: a type that becomes null or undefined gives a submit button (confirmed)**

- Input: `[attr.type]` or `[type]` on a dialog trigger, bound to `submit`, then to `null` or `undefined`. Starting with `undefined` gives the same.
- Seen: the attribute is removed (or is the text `undefined`, or empty for `type="{{ x }}"`), and the button submits. The default does not come back.
- This agrees with "a type the user binds always wins" and is the same with `brnButton`. No spec covers it; one line in the helper comment would help.

**6. note: `[attr.type]` of the user loses on parts that own the type (confirmed, older than this commit)**

- Input: `[attr.type]="'submit'"` with `brnButton`, or on `brnMenuTrigger` with or without a tooltip trigger.
- Seen: `button`. A static type, `[type]` and `type="{{ x }}"` do win there.
- The helper comment is true for the helper itself, but not for an element that also has such a part.

## The seven checklist items

1. Stored state outside the model: none found. The attribute is a constant default, see the answer above.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no state kind or event type was added.
6. Coordination outside a model: none found. Two parts on one element need no order.
7. Ratchet: none found; the commit changes no baseline, rule or allowlist and adds no `eslint-disable`.

## Checked and correct

- **The user's type wins** on a dialog trigger, in the browser: static, `[type]`, `[attr.type]`, `type="{{ x }}"`, `attr.type="{{ x }}"`, and a type from another directive (static host attribute, host attribute binding, host property binding).
- **Two parts on one element:**
  - dialog with tooltip trigger: none, static, `[type]` and `[attr.type]` are right.
  - menu with tooltip trigger: none, static, `[type]` and interpolation are right.
  - `brnButton` with dialog trigger: none, static and `[type]` are right; with a tooltip trigger added, `[type]` is right.
- **Server rendering:** the attribute is in the HTML, and static, `[type]`, `[attr.type]` and interpolated types are kept. A link gets none.
- **Hydration:** the server's buttons are reused, every type is the same before and after, and there are no console errors. With `[attr.type]="null"` the attribute is set and removed again while hydrating, and ends absent as on the server.
- **Tests of the commit:** helper spec 2 of 2, parts spec 80 of 80, helm spec 1 of 1. With the call removed from the tooltip trigger, the parts spec fails for that part, so it does not pass by accident for the parts it lists. Its "submits with type submit" cases prove that each place is really inside a form.
- **The other reasons in `OTHERS`:** hover card and composite item do submit on a plain button, as the commit intends. The wrapper, cell, message and questionnaire submit entries read as true. The context menu entry was not run.
- **Existing uses:** a search of the templates in `libs/helm` and `apps/app` found no untyped button with a changed part inside a `<form>` of the same template that relied on submitting. The only hits were in the generated migration data file, where the search cannot tell separate code strings apart. Forms in a parent component are not covered. The dialog and sheet close buttons use `hlmBtn`, and the alert dialog action and cancel bind their own type, so both already defaulted to `button`.

## Not run

- The ratchet, lint, build and full suites, as instructed.
- For memory reasons most specs ran with a narrowed test `tsconfig` in the temporary worktree.

---

## Review: tooltip and close buttons in the button type check, `df32409fe`

**Verdict: changes requested, small ones.** The main path works: 1.x tooltip buttons get the type and keep it after the tooltip fix, and 1.x close buttons are only reported. Fix findings 1 and 2 first: code written for 2.0 can become a submit button, and two texts are wrong on brain 1.x.

I ran detect, fix and a second fix on about 60 inputs, the whole generator with `autoFix`, and the button-type specs with parts of the change removed. "Confirmed" means I ran it. "Read" means I only read the code. I did not click buttons in a browser. What a part does to the type is read from `libs/brain` and `libs/helm`.

`button-type-2.ts` and its spec are in `libs/cli/src/generators/healthcheck/healthchecks/`.

### MEDIUM

**1. Buttons with a part that only 2.0 has become submit buttons** · `button-type-2.ts:128`, `:80` · output confirmed, types read

`hlmTooltipTrigger` and `brnTooltipTrigger` are not in the 1.x libraries of this repository. The comment on `TYPED_IN_2_ONLY` says a button with such a part "was written for 2.0", and those buttons are skipped. These two are rewritten instead.

- Steps, on brain 2.0:
  1. A form has `<button hlmSheetClose>`. It is reported, so the rewrite stays open.
  2. Someone adds `<form><hlm-tooltip><button hlmTooltipTrigger>new</button></hlm-tooltip></form>`.
  3. The next fix writes `<button type="submit" hlmTooltipTrigger>`, and the message says "It submitted the form in 1.x".
- This commit makes that more likely, because each plain close button in a form now keeps the rewrite open.
- Other 2.0-only parts go the same way when they have a tooltip. `<button brnMenubarTrigger hlmTooltip="t">`, `<button hlmMenubarItem hlmTooltip="t">` and `<button hlmContextMenuItem hlmTooltip="t">` all became submit.
- Cause: commit `7705fedc6` sets the type of these parts with `brnDefaultButtonType()` in a constructor. The test that derives the two lists reads only `host` and `hostDirectives`, so it does not see them and still passes.
- There is a reason to keep the tooltip triggers: a template whose tooltips were rewritten before this check ran still needs the type. After the tooltip fix alone, the button has `hlmTooltipTrigger` and no type (confirmed).
- Should be:
  - Teach the derived test about `brnDefaultButtonType()`, and add the missing names to `TYPED_IN_2_ONLY`.
  - For the two tooltip triggers, report instead of rewrite, or keep the rewrite and say why in the code. The message must not claim they submitted in 1.x.

**2. On brain 1.x, two texts of the check are wrong** · `button-type-2.ts:136`, `:465`, `:471` · confirmed

Input: brain `^1.11.3`, a component that imports `dialog-next` and the 1.x `button` and `tooltip`, and the template `<form><button hlmBtn>a</button><button hlmTooltip="t">b</button><button hlmDialogClose>c</button></form>`.

- **"2.0 gives it type="button"" is said of 1.x buttons.** `a` and `b` come from the 1.x libraries and still submit. Writing `type="submit"` on them does no harm, but the message is an error about something that did not change. The longer list of primitives brings this to every file that imports one 2.0 popup.
- **A 1.x close button is reported as an error.** With `tooltip-next` and the 1.x `sheet` imported, `<button hlmSheetClose>` is reported, though that close part still sets no type.
- **"run `nx g @spartan-ng/cli:migrate-button-type` to close this check" does not work on 1.x.** After `migrateButtonType(tree, true)` nothing is recorded, and the next check reports the same button. `settleRewrite` never records before 2.0. This was so for `button-next` before, but now many more files meet it. On 2.0 the advice works.
- Should be: on 1.x, look at a button only when the `-next` entry point of its own part is imported. At least leave out the advice about the generator there.

### LOW

**3. `\w*Close` also matches names that close no popup** · `button-type-2.ts:128`, `:134` · confirmed

- `<button [hlmAutoClose]="false">`, `<button hlmTabClose>` and `<button hlmClose>` in a form are reported with "it closes its popup with hlmAutoClose" and "2.0 gives it type="button"". Both are false for a directive of the user.
- Nothing is rewritten, but the report cannot be fixed automatically and keeps the rewrite open (see finding 1). A directive of the user that sets the type itself is handled correctly.
- Should be: a list of names. The 1.x ones are `brnOverlayClose` and `brn` or `hlm` with `DialogClose`, `SheetClose` and `DrawerClose`. `hlmPopoverClose`, `brnPopoverClose` and `brnAlertDialogClose` exist only in 2.0 and belong with finding 1.

**4. A reference or an output counts as the part when the tag cannot be read** · `button-type-2.ts:333` · confirmed

- `<form><button class="a"#hlmTooltip>x</button></form>` and `<form><button class="a"(hlmDialogClose)="x()">x</button></form>` are reported as `<button hlmTooltip>` and `<button hlmDialogClose>`. In a tag that can be read, both are ignored.
- Rare, and only a report. The old names had the same gap.

**5. Carousel and sidebar buttons now differ by whether they have a tooltip** · `button-type-2.ts:374` · output confirmed, types read

- `<button hlmCarouselNext hlmTooltip="Next">` becomes `type="submit"`, and so does `<button hlmSidebarTrigger hlmTooltip="t">`. Without the tooltip nothing happens and nothing is said.
- They did submit in 1.x, so the rewrite is true. But the handoff text says that losing this for the carousel is "most likely wanted".
- `hlmNavigationMenuTrigger` belongs to the same group: no type in 1.x, a type in 2.0. Alone it is neither rewritten nor reported.
- Should be: report these, or name them in `BUTTON_TYPE_LIMIT`.

**6. The skip text says "popup", but not every popup counts** · `button-type-2.ts:143` · confirmed

- On 1.x, a file that imports only `hover-card-next`, `menu-next`, `dropdown-menu-next` or `select-next` is skipped. The text says "files that import a 2.0 button, tooltip or popup".
- Name the libraries, or say "dialog, sheet, drawer or popover".

**7. What the new tests miss** · spec · confirmed

Without the change, 5 of the 79 tests fail, so the new rewrites, reports and the 1.x tooltip case are really tested. All 79 still pass after each of these changes:

- `dialog`, `alert-dialog`, `sheet`, `drawer` and `popover` removed from `primitives`
- the preference for `hlmBtn` and `brnButton` in the name (`STYLED`) removed
- the plain tooltip and close names removed from the check for tags that cannot be read
- the close names limited to dialog and sheet

Also missing: a test of the whole generator where the tooltip fix really rewrites a button that just got its type.

### Correct

- **Interplay with the tooltip fix (confirmed, with a 2.0 tooltip helm in the workspace).**
  - The whole generator gives `<ng-container hlmTooltip side="left"><button type="submit" hlmTooltipTrigger delay="0">…`.
  - Button fix first and tooltip fix first give the same page, and a second run changes nothing. The order does not matter as long as both fixes run.
  - A template tooltip (`[hlmTooltip]="tpl"`) stays 1.x and gets the type. A button with `type="button"` keeps it, and one outside a form gets none.
- **1.x forms.** `brnTooltip`, `hlmTooltip`, `[hlmTooltip]` and `bind-hlmTooltip` are found, also with `form="f"`, in an inline template and with escaped quotes. In 1.x both tooltip selectors and all close selectors set no type (read), so the claim about them is right.
- **Close parts.** `brnOverlayClose` and the dialog, sheet and drawer close parts are only reported, also together with a tooltip or `hlmBtn`.
- **Left alone.** `(hlmTooltip)`, `#hlmDialogClose="…"`, `[attr.hlmTooltip]`, `[class.hlmTooltip]`, `data-hlmTooltip`, the names inside `class="…"`, a tooltip on a span, link or icon, a trigger with a tooltip, and a tooltip directive of the user that sets the type.
- **Stories.** A tooltip button in a story is reported and not rewritten.
- **Once.** On 2.0 a second fix changed nothing for any input. With only rewritten buttons the rewrite is recorded. With a reported button it stays open until the button has a type or a person runs the generator.
- **Brain 1.x without a `-next` import** is still skipped and unchanged.

---

## Second review: `1c674de75`

**Verdict: ready.** Findings 1 to 4 and 6 are fixed, 7 is fixed except for one test, and 5 is left as a known limit. There are two new LOW notes, and neither blocks.

I ran my earlier inputs again (detect, fix, second fix), the whole generator once, and only the button-type specs: 89 pass. A second fix changed nothing for any input.

| Finding                                     | Result                   | Output seen                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Parts that only 2.0 has                  | fixed                    | `brnMenubarTrigger`, `hlmMenubarItem` and `hlmContextMenuItem` with a tooltip stay as they are and are not reported. `hlmTooltipTrigger`, `brnTooltipTrigger` and `hlmBtn hlmTooltipTrigger` are reported with "it is the trigger of a 2.0 tooltip, and 1.x had none". The 2.0 button added while the rewrite was open stays unchanged. |
| 2. Wrong texts on brain 1.x                 | fixed                    | With `dialog-next`, only the `hlmDialogClose` button is reported, and the 1.x `hlmBtn` and `hlmTooltip` buttons beside it are left alone. With `tooltip-next` and the 1.x `sheet`, only the tooltip button is written. The advice about the generator is gone on 1.x and still there on 2.0, where it works.                            |
| 3. Names ending in `Close`                  | fixed                    | `hlmTabClose`, `hlmClose` and `[hlmAutoClose]` are not reported. All 1.x close parts I ran still are: `hlmDialogClose`, `hlmSheetClose`, `hlmDrawerClose` and `brnOverlayClose`.                                                                                                                                                        |
| 4. Reference or output in an unreadable tag | fixed                    | `class="a"#hlmTooltip` and `class="a"(hlmDialogClose)="x()"` give nothing. `class="a"hlmTooltip="t"` and `class="a"[hlmTooltip]="t"` are still reported.                                                                                                                                                                                |
| 5. Carousel and sidebar buttons             | not changed, as you said | `<button hlmCarouselNext hlmTooltip="t">` and `<button hlmSidebarTrigger hlmTooltip="t">` still become submit. Please name `hlmNavigationMenuTrigger` in the handoff limit too.                                                                                                                                                         |
| 6. Skip text                                | fixed                    | It names the libraries. A file with only `popover-next` or `alert-dialog-next` is skipped on 1.x, which is right, because 1.x has no close part of their own.                                                                                                                                                                           |
| 7. Tests                                    | fixed, one still missing | The specs now fail when I shorten `primitives` (3 tests), turn the order of names around (1), drop the drawer close parts (2), or remove the check for the own part on 1.x (4).                                                                                                                                                         |

### New, LOW

**A. The order of the two fixes now matters, and no test holds it** · `libs/cli/src/generators/healthcheck/generator.ts`, `button-type-2.ts` · confirmed

- In the whole generator the button fix runs first, and both tooltip buttons keep `type="submit"` after the tooltip fix.
- With the tooltip fix first, `<button hlmTooltip="A">` and `<button hlmBtn hlmTooltip="B">` in a form end without a type, and the button fix no longer writes it. In my first review the order made no difference.
- This also happens when a person accepts the tooltip fix and declines the button fix. The buttons are then reported and the rewrite stays open, so nothing is lost silently. That is a fair price for fixing finding 1.
- Should be: one test of the whole generator with a 2.0 tooltip helm, where the tooltip fix rewrites a button that just got its type. It is the test still missing from finding 7.

**B. "1.x had none" may be wrong for early 1.x releases** · `button-type-2.ts`, `reasonOf` · from memory, not checked

- I remember an early release with `<hlm-tooltip><button hlmTooltipTrigger>`. The history in this clone is cut off, so I could not check it. The 1.x libraries here do not have it.
- Such a button is only reported, so just the text would be wrong. "It is the trigger of a 2.0 tooltip" is enough without the second half.

---

# Last look of the first agent

```
explicit-state: pass
```

Reviewed: the commits a60d313b4, 705bd4003, c243e9842 and 3dfcddaab, in `libs/brain` only. All seven checklist items: none found. The call in the constructors of the three options adds no field, signal, effect, event or output handling. These commits change no baseline, rule or allowlist.

## Findings of the first review

1. **Dynamically created host: fixed.** I ran `BrnTooltipTrigger` on a component with a `button[...]` selector, made with `createComponent`:

   | Case                                                 | Type seen |
   | ---------------------------------------------------- | --------- |
   | `hostDirectives`, no `hostElement`                   | `button`  |
   | `hostDirectives`, `hostElement` is a button          | `button`  |
   | `directives`, no `hostElement`                       | `button`  |
   | `directives`, `hostElement` is a button              | `button`  |
   | `hostDirectives`, `hostElement` with `type="submit"` | `submit`  |
   | `directives`, `hostElement` with `type="submit"`     | `submit`  |

2. **Tooltip trigger: resolved, the code is right as it is.** My doubt from memory was wrong. In @base-ui/react 1.10.0, `renderTag` in `internals/useRenderElement.mjs` writes `type: "button"` before the props of the user, and `tooltip/trigger/TooltipTrigger.mjs:154` renders a `button` through it. The new comment, "as Base UI does for each button it renders", is true. The change is described in `libs/cli/src/generators/healthcheck/migrations/README.md`.

3. **Options of select, combobox and autocomplete: fixed.** An inline combobox and an inline autocomplete in a form, with the option on a plain button: `type="button"` and 0 submits each (before: no type, 1 submit). The select option is covered by the parts spec. The commit message is right about Base UI: `SelectItem.mjs` and `ComboboxItem.mjs` render a `div` and have `nativeButton = false` by default.

4. **Net of the parts spec: mostly fixed.** A new `BrnTooltipPin` with a `(click)` host listener is now reported, and `BrnNavigationMenuLink` has an entry. One gap is left, see the new finding.

5. **Null and undefined: fixed.** The sentence "A binding that becomes null leaves no type" agrees with what I saw for `[attr.type]`.

6. **`[attr.type]` on parts that own the type:** not changed, recorded as a follow-up as you say. It is older than this work.

## New finding

**note: a click listener that is added in code is not seen by the net (confirmed)**

- Where: `libs/brain/core/src/helpers/brn-default-button-type-parts.spec.ts`, `isPressed` and the comment above `PRESSED`
- Input: an exported `BrnTooltipExpand` whose constructor calls `addEventListener('click', ...)`, with no host listener and no type.
- Seen: not reported. In the same run `BrnTooltipPin` was.
- This way of listening is in use: `BrnMenuItem` adds its click listener in the constructor. It is found today only because its name ends in `Item`.
- The comment says a part counts "when it listens to a click itself", and the handoff says "a click listener of its own". Both read as if this case were caught.
- Should: say "a click listener in its `host`" in both places. No change of the test is needed for this commit.

## Checked and correct

- Helper spec 3 of 3 and parts spec 89 of 89.
- The stored server page of the dialog: the server spec, which compares the page with a new render, passes 2 of 2, and the hydration spec passes 5 of 5. The only difference in the page is `type="button"` on its four triggers. No other stored page in the 2.0 brain libraries contains a part that got the default.
- The new reasons in `OTHERS` read as true (labels, link, holder of the items, region of the toasts, shared base of the pagination buttons).

Not run: the ratchet, lint, build and full suites. The browser and server specs ran with a narrowed test `tsconfig`.

**Verdict: ready.** No blocker and nothing to fix first. The one new note is a change of wording.

---

## Third review: `libs/cli` at `c243e9842`

**Verdict: ready.** No new findings. The button-type specs pass (90 of 90).

- **The order test holds (confirmed).** I moved `buttonType2Healthcheck` to stand directly after `tooltip2Healthcheck` in `libs/cli/src/generators/healthcheck/generator.ts`. Only the new test fails: "is written by the whole health check before the fix of the tooltip makes the button a trigger", 1 failed and 89 passed. In the right order both buttons have `type="submit"` and `hlmTooltipTrigger`, and the rewrite is recorded. This closes note A and the open part of finding 7.
- **The comment in `generator.ts` is right (read).** It gives the real reason for the order: once a button is the trigger of a 2.0 tooltip, the check only reports it.
- **The shorter text is right (read).** "it is the trigger of a 2.0 tooltip" no longer says anything about 1.x. This closes note B.
- **The two names are right.**
  - In 2.0, `[hlmAutocompleteItem]` and `[hlmComboboxItem]` are attribute selectors, in `libs/helm/autocomplete-next` and `libs/helm/combobox-next`. They use `BrnAutocompleteItem` and `BrnComboboxItem`, which now call `brnDefaultButtonType()` (read).
  - In 1.x both exist only as elements, `hlm-autocomplete-item` and `hlm-combobox-item`. So on a button the attribute can only be 2.0 code (read).
  - Without the two names the derived test "and those only 2.0 has" fails, 1 failed and 89 passed (confirmed).
  - Leaving out `brnAutocompleteItem`, `brnComboboxItem` and `brnSelectItem` is right too. They are attributes in 1.x already and set no type there. `hlm-select-item` is only an element in both versions (read).

I did not review the other changes since my last review: the calendar and date picker rows in `libs/cli/src/generators/healthcheck/migrations/`, and everything outside `libs/cli`.

---

## To continue from here

- **Last gated sha:** `001fd9569`, with main `482e2bdd0` in it: lint, typecheck, format, commitlint, cli 2231, tools with the docs snapshot, helm baseline, ratchet, ratchet tests 88, fence 647, migration tests, migration docs, stories, parity, and the brain button type specs. Only this file changed since.
- **Waits on:** nothing any more, PR 264 is merged. Waiting on this one: type-binding, then static-type.
- **Review:** two agents, both ready. Their texts are above.
- **Checks not run:** builds and e2e.

### Next three steps

1. Open the pull request with the body below.
2. If main has moved, merge it and run the gate again.
3. Go on with `claude/helper38-type-binding`.

### Open with the owner

- **Two real-app tests** on Verdin-CMS/verdin and notbs-org/core still need the owner's yes. They would be attached read-only and tested on local copies: read their scripts first, stop if private packages are needed, push, post and commit nothing of theirs. The plan is on the branch `claude/helper38-two-apps-plan`.
- **The test case "the same on an input group button"** in `tooltip-2-rewrite.spec.ts` blocks a rewrite that would convert up to 17 more tooltips in localess. Changing it needs the owner's yes.
- **Inputs of the CLI tests** (owner question 16). The CLI specs read `libs/brain` and `libs/helm`, but `nx affected` skips them when only those folders change, and a cached pass stays valid. Proposed, not committed and not tried, in `libs/cli/project.json`:

```diff
 		"test": {
 			"executor": "@nx/vitest:test",
+			"inputs": [
+				"default",
+				"^production",
+				"{workspaceRoot}/libs/brain/**/*",
+				"{workspaceRoot}/libs/helm/**/*"
+			],
 			"outputs": ["{workspaceRoot}/coverage/{projectRoot}"],
```

### Pull request body, ready to paste

```markdown
## PR Checklist

Please check if your PR fulfills the following requirements:

- [x] The commit message follows our
      guidelines: https://github.com/spartan-ng/spartan/blob/main/CONTRIBUTING.md#-commit-message-guidelines
- [x] Tests for the changes have been added (for bug fixes / features)
- [x] Docs have been added / updated (for bug fixes / features)
- [x] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

## PR Type

What kind of change does this PR introduce?

- [x] Bugfix
- [ ] Feature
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
- [x] alert-dialog
- [ ] aspect-ratio
- [ ] attachment
- [x] autocomplete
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
- [x] command
- [x] context-menu
- [ ] data-table
- [ ] date-picker
- [x] dialog
- [ ] empty
- [x] dropdown-menu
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
- [x] menubar
- [ ] message
- [ ] message-scroller
- [ ] native-select
- [ ] navigation-menu
- [x] pagination
- [x] popover
- [ ] progress
- [ ] questionnaire
- [ ] radio-group
- [ ] resizable
- [ ] scroll-area
- [x] select
- [ ] separator
- [x] sheet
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
- [x] tooltip
- [ ] trace
- [ ] typography

### Others

- [ ] trpc
- [ ] nx
- [ ] repo
- [x] cli
- [ ] mcp

## What is the current behavior?

A native button with one of these 2.0 parts has no `type`, so a click submits the form around it: the triggers of dialog, alert dialog, sheet, drawer, popover, menubar and tooltip, the close parts, the items of menu and command, the pagination buttons and the options of select, combobox and autocomplete.

## What is the new behavior?

These parts call `brnDefaultButtonType()` from `@spartan-ng/brain/core` in their constructor. It sets `type="button"` once, only on a native button without a type, so a type the app writes or binds wins, and a link gets none. Base UI does the same.

The health check "Button type" covers tooltip and close buttons of 1.x code. The migration has the rows `trigger-button-type` (tooltip) and `close-button-type` (dialog, sheet, drawer).

## Does this PR introduce a breaking change?

- [x] Yes
- [ ] No

A plain button with a tooltip trigger, or a plain close button of dialog, sheet or drawer, submitted the form around it in 1.x and does not in 2.0. Write `type="submit"` where it should submit. The health check does it for tooltips and reports the close buttons.

## Other information

Explicit-state review: pass, two fresh agents, verdict ready. Texts and measurements are in `.agents/handoff/claude-helper38-part-type.md`. Stacked on 264.

Not changed on purpose: the triggers of hover card and context menu, and `brnCompositeItem`.
```

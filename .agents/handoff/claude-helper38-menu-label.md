# Handoff: a menu label without a group (helper38)

Branch `claude/helper38-menu-label`, on top of `claude/helper38-menu-rewrite` (pull request 227).

In 2.0 a label is the name of a group. Without a group around it the menu does not open; the console has "BrnMenu:
brnMenuGroupLabel must be placed inside an element with brnMenuGroup or brnMenuRadioGroup". 1.x had no such rule. Of 43 labels in
1.x code of our own apps and stories, 17 are outside a group. In Lessify/localess at `3994da77` all 4 are inside one.

## The row and the check

- New row `label-group` in the three menus, from `tools/migration/menu-rows.json`. It is a row of its own: with `part-label`
  changed to `agent`, the check would report each label of a dropdown menu, also those that are right. `part-label` of the dropdown
  menu is a `notice` now and names the group; `menu-rows.mjs` takes such a text as `sameNote`.
- `Menus 2.0` reports each label in a list of 1.x or a content of 2.0 with no group or radio group around it in the file. A
  component of the app around the label does not count: the label does not see a group in the template of that component (tried
  in Chromium). A component or directive that brings the group as a host directive would be a false alarm.
- It cannot see a label whose list is in another file, a list as an attribute without its trigger in the file, and a label in a
  template that is shown in the list with `ngTemplateOutlet`.

## The rewrite

A label that stands directly in the list, with an item behind it, gets a group around it and what follows, up to the next
separator, group or label, or to the end. All others stay findings: before a separator or a group, with nothing behind it, in a
block, in an element, with a condition, when that next part has a condition or is in a block, and with another kind of separator
(`hr`, `hlmSeparator`) among the items.

## The examples

The three `after` examples of the menus had a label without a group. They compiled and threw. They have the group now.
`apps/app/src/migration-examples-test/` opens each `after` example of the guide in Chromium, submenus too, and fails on an error or
when a popup does not open: 28 tests, about 13 seconds. `nx test app` runs it first. The unit tests of the app cannot do it: they
have jsdom and no Angular compiler for the libraries. Five field examples export no component, so for them it only says that they
load. The hover card is rendered, not opened.

On 4 cores `nx run app:test` takes 36 to 39 seconds with it and 18 to 19 without, cache off.

## Review of e59872981 by a fresh agent, unedited

All nine findings are handled in the commits after it, except 5c (one template that several kinds of menu open gives a finding for
each, like the other rows) and the last two points of 6, which are named above.

```text
Verdict: changes needed (no high-severity fault; findings 1-3 should be fixed before merge)

The main shape is sound: about 45 probe templates went through rewritableMenus + findMenuMigrations + applyEdits, and I parsed input and output with Angular's parseTemplate. "Reproduced" means I ran it.

MEDIUM

1. Conditional separator or group ends the label's items. Reproduced.
utils/menu-rewrite.ts:215 (`next`), which never looks at a `*` attribute on that tag.
In: `LABEL ITEM-A <hlm-dropdown-menu-separator *ngIf="on" /> ITEM-B`
Out: `<group>LABEL A</group><separator *ngIf="on" />B`
When `on` is false, B sat under the label in 1.x and is now outside its group. The same happens with `<hlm-dropdown-menu-group *ngIf>` followed by an item. The `@if (on) {<separator/>}` form is deliberately left to a person (menus-2-rewrite.spec.ts:193), so the two spellings disagree.
Should be: return -1 when `next` has a star attribute, plus a test.

2. An app component around a label silences the check on a wrong reason. Reproduced in Chromium.
menus-2.ts:381-391, spec menus-2.spec.ts:125, handoff line 14 ("which can have the group").
I rendered 2.0 `<my-group><hlm-dropdown-menu-label>` where my-group's template is `<hlm-dropdown-menu-group><ng-content/></hlm-dropdown-menu-group>`. It throws "brnMenuGroupLabel must be placed inside…" and no menu opens. Projected content does not see the group in the component's template; only hostDirectives on the component would work (reasoned).
So the natural case throws and is not reported. The silence is also wider than needed:
- 1.x `<app-shell><hlm-dropdown-menu>LABEL</hlm-dropdown-menu></app-shell>` in the template gives nothing, although the wrapper is around the list.
- `<cdk-virtual-scroll-viewport>LABEL` gives nothing.
Should be: report these labels, or at least correct the comment, test name and handoff, and count only components between the list and the label.

3. The browser test does not notice a submenu that throws. Reproduced.
apps/app/src/migration-examples-test/examples.browser.test.ts:41-45
In the context-menu example I took the group away and put a label without a group in the sub-content. All 23 tests stayed green. In a separate component, opening such a submenu with ArrowRight logs the BrnMenu error. All three menu examples have a submenu, and the handoff names only the hover card as not opened.
Should be: open the submenu too (focus + ArrowRight) and count 2 menus.

LOW

4. A group can straddle blocks. Reproduced, contrived.
menu-rewrite.ts:192: the interpolation regex ends at a `}}` inside a string.
In: `LABEL ITEM @if (a) {@if (b) { {{ '}}' }} SEPARATOR ITEM } }`
Out: `…{{ '}}' }}</hlm-dropdown-menu-group> <separator/>…} }`
Angular then says: Unexpected closing tag "hlm-dropdown-menu-group". It needs exactly two open blocks and a quoted `}}`. A regex that skips quoted strings, or returning -1 when a quoted `}}` is present, fixes it.

5. The same label reported twice. Reproduced.
a) The submenu's `<ng-template #sub>` written inside the list of the outer template gives two `label-group` findings. part-label and part-sub-content are doubled the same way, so menuTemplates had this before; the new row inherits it.
b) A 2.0 dropdown content inside a 1.x dropdown template gives two (menus-2.ts:239 and :241). Inside a 1.x context menu, or a 1.x list alone, two checks each report it.
c) One template opened by all three triggers gives one finding per menu, like the other rows.
A set of label offsets already reported would fix a and b.

6. Labels that are missed although the file shows the list. Non-reporting reproduced; that they throw is reasoned.
- `<hlm-dropdown-menu-sub-content>LABEL</…>` in a file of its own: contentsOf (menus-2.ts:373) matches only `-content`, although LISTS includes sub-content.
- `<div hlmDropdownMenu>LABEL</div>` without a trigger in the file (existing limit for attribute lists).
- A label in an `<ng-template #l>` outside the content, shown in it through ngTemplateOutlet.

7. Other separators do not end the items. Reproduced.
`LABEL A <hr> B` and `LABEL A <div hlmSeparator></div> B` put B in the label's group. Better left to a person.

8. A lost test.
"A label behind a group" was dropped from "left to a person", which is right because it is now rewritten. No rewrite case replaces it: in the new cases a group only comes after a label. The behaviour is correct today (`<i hlmDropdownMenuGroup></i>LABEL ITEM` gives a group of its own). Add it to REWRITTEN. The other moved case, "a label without a group", is justified: it is covered by the new rewrites and nine left-alone cases.

9. Vacuous test names.
Five of the 20 "renders and opens without an error" tests (field: custom-field, field-service, message-box, own-message, register-description) export no component, so they pass with zero assertions. They only prove that the module loads. For dialog, sheet and popover nothing asserts that something opened; they do open today (I counted). Filter or name the five, and assert a popup where one is expected.

WHAT HELD

- Rewrite: @if/@else if/@switch/@for/@empty, `>` and braces in attribute values, `')'` in conditions, @let, comments (also with a separator or brace in them), CRLF, void elements, ng-container, ul/li, apostrophes, adjacent labels. Unclear input (`n<max`, `'}'` in a condition, object literals in @let, unclosed li, nested or self-closing labels, a separator in an ng-container) is left alone. No rewritten output I tried still had a label without a group.
- Check: menubar, context and dropdown contents, contents inside contents, sub-content inside content, brnMenuGroup and brnMenuRadioGroup, self-closing groups, several templates in one .ts file. Labels in comments are reported, because the check reads raw text (as before). One possible false alarm, reasoned: an app attribute directive that brings the group.
- A label in an ng-template outside the group, but shown inside it, is reported; I confirmed in Chromium that it logs the error.
- Browser test: 23 of 23 pass. With the old dropdown example restored, two tests fail, as they should.
- Wiring (read, not run through nx): dependsOn, cache inputs (default, ^default, tsconfig.base) and the second tsc call look right. The CI unit job installs Chromium before `affected -t test`.
- menus-2 and menus-2-rewrite specs: 251 pass. I found no disabled lint rule, no `any` and no loosened config. I did not run lint, typecheck, commitlint or the tools/migration tests, and did not check that the JSON maps are regenerated from menu-rows.json.

The worktree is clean (`git status --short` is empty) and all probe files are deleted.
```

## Confirmation of 3676c5d52 by the same agent, unedited

A, B and C are handled in the commit after it.

```text
Confirmation: changes needed (three small faults, all low severity; two are new in 3676c5d52, one is 5b still open)

Everything below was run, unless marked otherwise.

PER FINDING
1. Closed. `*ngIf` on the next separator, group or label: left alone.
2. Closed. Labels in `my-group`, `app-shell` and the cdk viewport are reported.
3. Closed. The same broken context submenu now fails 2 tests. A menubar submenu that cannot open and a popover without its trigger fail one each.
4. Closed for both of my inputs, but see A.
5a. Closed: one finding.
5b. Partly open, see B.
5c. Unchanged, as intended.
6. Closed for sub-content alone. The other two points are named in the handoff.
7. Closed for `hr` and `hlmSeparator`. `<div role="separator">` still does not end the items; acceptable.
8. Closed, the case is in REWRITTEN.
9. Closed. Popups are asserted, and the test name and the handoff say what the five files prove.

NEW OR OPEN
A. New: an escaped quote makes the group straddle a block. menu-rewrite.ts, first replace in openBlocks.
In: `LABEL ITEM {{ '\'' }}@if (a) {it's {{ x }}<separator/>ITEM}`
Out: `…@if (a) {it's {{ x }}</hlm-dropdown-menu-group><separator/>…}`
Angular: Unexpected closing tag "hlm-dropdown-menu-group". The string pattern ends at the escaped quote, so the match runs on and swallows `@if (a) {`. By reading, the earlier regex left this input alone. Contrived, but the output does not compile.
Fix: allow escapes in the three string patterns, e.g. `'(?:\\.|[^'\\])*'`, plus this case.

B. 5b is open and one case got worse. menus-2.ts, LABEL and `inContents`.
A 2.0 dropdown content inside a 2.0 context-menu content is now reported by the dropdown and the context-menu check. Before, it was reported once, because the label had to match the menu's own name. Still doubled as before: a 2.0 dropdown in a 1.x context menu, and in a 1.x list alone. Closed: a 2.0 dropdown in a 1.x dropdown.
Fix: give a label to its nearest list or content only. Otherwise name these cases in the handoff, which now says only 5c is left of finding 5.

C. New false alarm: `<div hlmDropdownMenuGroup hlmDropdownMenuLabel>L</div>` in a 2.0 content is reported, but the menu opens in Chromium. The old code counted the group's own element; `within(GROUPS)` does not. Rare.
Fix: include the tag itself for GROUPS.

WHAT HELD
- Nothing got lost: I ran the old and new checks, all three menus plus lists alone, over 320 .ts/.html files of the repo that mention a menu. Rows other than part-label and label-group were identical, and no file had fewer label-group findings.
- The `notice` filter in findingsOf: that comparison shows no lost row. part-label of the dropdown menu is not reported, as intended.
- endOfItems: text with apostrophes, `n > max` in a condition, blocks, and a label behind a group are written correctly. `hr` behind the separator does not block the rewrite.
- A 1.x label in a 2.0 context content is now reported, which is right.
- Browser test: 28 of 28 pass unmodified. menus-2 and menus-2-rewrite: 259 pass.
- Not run: lint, typecheck, the tools/migration tests, nx.

The worktree is clean, probe files deleted, nothing committed or pushed.
```

## Confirmation of 990df1f1e by the same agent, unedited

The gap it names is closed in the commit after it.

```text
Confirmation: approve

A. Closed. The `'\''` input is left alone, and so is the same with `"\""`. Harmless escapes (`'\''`, `'\\'`) are still rewritten, and the output parses without an error.

B. Closed. A 2.0 dropdown in a 2.0 context content, in a 1.x context menu, in a 1.x list alone and in a 1.x dropdown gives one finding, from the dropdown check. A context content with two labels of its own plus a dropdown in it gives 2 + 1. One template opened by three triggers still gives one per menu, as intended.

C. Closed. An element that is group and label is not reported, and the rewrite adds no second group around it.

Comparison with 3676c5d52: 320 menu files of the repo, all three menus plus lists alone. The findings are identical in every file, label-group included (22 in both).

menus-2 and menus-2-rewrite: 263 pass.

One new gap, low, not blocking: a label in the 2.0 root of a submenu but outside its content is no longer reported:
`<hlm-dropdown-menu-content><ng-container hlmDropdownMenuSub>LABEL<button hlmDropdownMenuSubTrigger>…`
Old: one finding. New: none. `LISTS_OF_1X` also matches the attribute `hlmDropdownMenuSub`, which is a root in 2.0, so that root counts as the nearest list and the content check skips the label. It should throw in 2.0 (reasoned, not run). The markup is unusual and no file in the repo has it. Fix it or name it in the handoff.

Not run: browser test (unchanged in this commit), lint, typecheck, nx.

The worktree is clean, probe files deleted, nothing committed or pushed.
```

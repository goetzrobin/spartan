# Handoff: submenus in a filterable menu, slice 2 (branch `claude/helper29-menu-slice2`)

## Merge of main, 30 December 2026 (merge commit `14b8f327`)

- `origin/main` merged (416 commits). Two conflicts, both imports: `brn-menu-item.ts` keeps main's `brnDefaultButtonType` and drops
  `BrnUnhighlightCause` (the branch moved it to `brn-menu-item-kind.ts`); `brn-menu-trigger.ts` keeps main's `brnDefaultButtonType`
  (main removed the `type` input, so `BrnNativeButtonType` goes) and the branch's `brnModifiersOf`.
- **Measured parity: `pnpm parity menu` = 985 of 1,086 (91%), target 978, so 7 above.** Base UI 718/791 (90%), ng-primitives
  257/285 (90%), 1.x 9/9. No new feature work was needed.
- Part lists: the branch adds no new menu part (its only new `@Directive` is `brnTestSetContainer` in a spec), so `PLACES`/`OTHERS`
  and `TYPED_IN_2_ONLY` are unchanged. `brn-default-button-type-parts.spec.ts` (226 tests) and `pnpm nx test cli` (2,333) pass.
- Green: `pnpm check:primitive menu-next` (brain 161 files / 6,749 tests, helm, lint, parity `--all --check`, format, ratchet) and
  `pnpm check:primitive context-menu-next`. `story-to-test-pages.mjs --all --check` passes, the story report is current.
  The 6 lint warnings are `no-explicit-any` in `core/.../resolve-value-label.ts` and `drawer/.../brn-drawer-handle.ts`, from main.
- Not run: the full `pnpm run test`, `pnpm run build`, all other brain groups, the browser e2e tests, CI (no pull request).

### Review of the diff against main (hard rules)

1. Removed tests: none (no removed `it(`/`test(`/`describe(` line). Two changed assertions:
   `brn-menu-filter-focus.spec.ts:90` a touch opening focuses `list`, was `popup` (`menu-156`; "as in Base UI" is the claim of the
   earlier session: **not checked** here, Base UI source was not read in this session); `brn-menu-transition-table.spec.ts` the event
   count 35 -> 41, matching the six new events, each with its columns.
2. No new `eslint-disable`, `any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`, `.skip`, `.only`, retry or timeout.
3. Traces: 121 rows of `menu-traces.md` changed status, 114 `missing feature` -> `covered` and 7 `gap` -> `covered`. None moved to
   `not applicable` or `react-only`, no title changed (all 900 parsed rows compared with main). No new `breaking` note: the one
   `breaking` row is on main already. `baseline.json` 858 -> 985 equals the measured count.
4. **Comments in `libs/brain`: 41 added doc-comment lines, against the rule.** Files (lines): `brn-menu-dom.ts` (4),
   `brn-menu-filter-provider.ts` (4), `brn-menu-input.ts` (1), `brn-menu-item-dom.ts` (1), `brn-menu-popup.ts` (1),
   `brn-submenu-announced.ts` (5), `brn-submenu-trigger.ts` (1), `model/brn-menu-derived.ts` (2), `model/brn-menu-focus-state.ts` (2),
   `model/brn-menu-navigation.ts` (6), `model/brn-menu-open-submenu.ts` (4), and specs `brn-menu-portal-container-change.spec.ts` (1),
   `brn-menu-shadow-focus.spec.ts` (3), `brn-submenu-filter-kept.spec.ts` (1), `brn-submenu-filter-navigation.spec.ts` (1),
   `brn-submenu-filter-pointer.spec.ts` (1), `brn-submenu-filter-testing.test.ts` (3). **Removed** on the owner's word (commit after `1b77e31f`): 40 lines in 16 files, no code changed. The 41st match,
   `*brnMenuPortal=...` in `brn-submenu-filter-kept.spec.ts:56`, is an Angular template directive, not a comment, and stays.
   After the removal `check:primitive` of menu-next and context-menu-next and `pnpm run lint` pass again.
5. No `default:`, no `@angular/cdk`. Migrations: the branch changes only `menu-next` and `context-menu-next` (2.x); no 1.x file.
   Whether its new behaviours (focus to the list on a touch opening, `aria-selected` for VoiceOver, arrow keys kept from a toolbar)
   differ from the 1.x dropdown/context menu is **not checked**; no row was added to `dropdown-menu-1x.json`/`context-menu-1x.json`.

### Explicit-state review of `f9308da0`

`helper29-menu-reviews/explicit-state-f9308da0.txt`: **changes needed**, 3 blockers (the WebKit refocus in an
`afterNextRender` of `brn-menu-input.ts`; `_closeSubmenu` of `brn-menu-popup.ts` reads `isOpen()` back and sends the parent
`key-moved`; the focus return in a shadow root in `brn-submenu-announced.ts`, an engine change of `finalFocus`), 5 should fix,
4 notes. Ratchet ok.

### Fixes after that review (31 December 2026)

| Finding                                                 | Commit                                                                                                                                       | Proof                                                                                                        |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| B1 WebKit refocus                                       | `91030cb7`: `await-input-return` and `reannounce-input` are model commands, `input-return-rendered` the runner's event                       | removing the popup focus of `reannounce-input` turns menu-777 red                                            |
| B2 `_closeSubmenu`                                      | `b610000b`: the parent gets one true event, `submenu-key-closed`, and its model moves on                                                     | turning the virtual return off turns menu-382 red                                                            |
| B3 shadow-root focus                                    | `5a1aac8b` engine: `brnActiveFocus` asks `brnComposedContains`; `bfbebe15` drops the menu workaround; `d1d2f5e8` runs the spec in both modes | `brn-popover-shadow-focus.spec.ts` red before the engine fix; the menu shadow spec has 6 failures without it |
| S5 `input-focus-asked`                                  | `bfbebe15`: `focus-off-input` with `via`, the model decides                                                                                  | table columns per `via`                                                                                      |
| S6 `_passesFocusOn` / `_focusIsElsewhere`               | `bfbebe15`: `popupFocus: 'to-input' \| 'stay'` in the context                                                                                | forcing `stay` turns menu-762 red                                                                            |
| S7 loop                                                 | `91030cb7`: `loop: 'wrap' \| 'stop' \| 'wrap-in-filter'` in the context                                                                      | table cells unchanged                                                                                        |
| S4 fake keydown (a blocker in the review of `d1d2f5e8`) | `ca9eb70c`: `submenuKeyPressed` on the item kind, then `listKeyPressed` on the popup                                                         | `brn-submenu-filter-key-source.spec.ts` red on the old code                                                  |

Main `5ba5efae9` is merged in `90180984`.

The commit after `ca9eb70c` keeps the three menu-next files this branch grew under 300 lines (`filesOver300Lines` of the
ratchet went to 24): the context and its pure settings move to `model/brn-menu-context.ts`, the results to
`model/brn-menu-result.ts`, and the key decision of the submenu trigger to `brnSubmenuTriggerKey` with its own spec.

Review of `ca9eb70c` (`helper29-menu-reviews/explicit-state-ca9eb70c.txt`): **changes needed, no blocker**, 6 should fix
(the trigger cell's `key-down` and `via: 'trigger-key'` for a key pressed in the parent's input; `input-key-pressed` for a
key on the trigger; the shown submenu read from the child popover (S8); `_popupFocus` from `openedWith`; `marksSelected`
reading the platform again) and 4 notes. S8 is still open, owner-requested, not started.

### Should-fix round after the review of `ca9eb70c` (1 January 2027)

| Finding                                                   | Commit                                                                                                                                                     | Proof                                                                                                                 |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 1 trigger cell `key-down` from the parent's input         | `e66068f9` (owner's go): popover-next `key-down` carries `at: 'trigger' \| 'active-descendant'`, one column each in the trigger cell's table, same outcome | `brn-submenu-trigger-key-at.spec.ts` red before (`keyDown()` without `at`)                                            |
| 2 `via: 'trigger-key'` for a key from the parent's input  | `c74397ba`: `parent-input-key`, read from the key's target                                                                                                 | `brn-submenu-filter-key-source.spec.ts` red with `trigger-key` before                                                 |
| 3 `input-key-pressed` for keys on the trigger or the list | `935ca572`: `from: 'input' \| 'list' \| 'trigger'`                                                                                                         | `brn-menu-filter-key-from.spec.ts` red before; table cells equal for every source                                     |
| 4 (S8) the shown submenu read from the child popover      | `b1d9b439`: `shownSubmenus` in the virtual focus, `submenu-hidden` event, `retained` set by the model; `items-changed` sends gone                          | `brn-menu-shown-submenus.spec.ts` red before; turning the model's retained update off turns menu-264 and menu-265 red |
| 5 `_popupFocus` from `openedWith`                         | `fceb5829`: `opened` carries the press input, the virtual focus keeps it, context gives `hasList`                                                          | new table row `browsing/none/open/by-touch`; forcing `to-input` turns the touch spec red                              |
| 6 `marksSelected` reading the platform again              | `48d9ff57`: `brnMenuMarksSelected` reads `reannounce`                                                                                                      | forcing `'none'` turns menu-339 to menu-343 red                                                                       |

Table changes in `b1d9b439`: the outcome label shows `shown=` and `kept=`. Six virtual cells changed beyond those labels:
the `submenu-opened/other-item` cells of the four `closing` rows, and `filter/value-changed` plus its auto-highlight variant
in `browsing/none/open/submenu-open`. The old table never sent the `item-changed` that the directive's re-read used to send
right after `submenu-opened`, so those rows never had a kept trigger; the app did the same, one send later.

Fresh explicit-state review of `7c0fbce6` (`helper29-menu-reviews/explicit-state-7c0fbce6.txt`): changes needed, no
blocker, 4 should-fix and 4 notes, not started, for the owner to decide. Its finding 4 is finding 1 above, now done. The
others: DOM focus of the input read as a mode (no blur event in the model), `submenu-entered` sent only for plain
submenus, the order of `submenu-closed` and `submenu-key-closed` on an arrow-key close.

Finding 1 changed popover-next, so the specs of every trigger-cell user were run again at `e66068f9`, brain and helm:
autocomplete, combobox, date-picker, drawer, menu, menubar, popover, select, tooltip (`-next`), 31 shard runs, 63,238 tests,
all passed. Shards: brain popover 5, combobox 4, menu 4, select 3, autocomplete 2, drawer 2, the rest 1. `pnpm check:primitive
menu-next` passed in full (168 files in one run). `pnpm check:primitive popover-next` runs out of heap on its one run of 181
files; its files passed in the 5 shards above, and its other steps are the repo-wide ones of the menu-next run.

### Round of 2 January 2027

Fresh explicit-state review of `20989e3a` (`helper29-menu-reviews/explicit-state-20989e3a.txt`): changes needed, no blocker,
3 should-fix and 4 notes, for the owner. Its finding 1: `_openWithKeyboard` still reads the key's origin from
`cause.target`, so an activation path (virtual press, click on a child of the trigger) reports `parent-input-key`; and the new
`at` of the trigger cell and `from` of `input-key-pressed` decide nothing yet.

`0a00f067`, should-fix 1 of the review of `7c0fbce6` (the input's DOM focus read as a mode): the virtual focus has
`inputHolds`, set by `input-focused`, cleared by the input's blur and by `input-removed`; `input-return-rendered` has no
payload, and the list, the popup and the runner read the model. Table: the `input-return-rendered/input-blurred` column is
gone with the payload; every old row now gives what that column gave, and a new row `browsing/none/open/input-held` holds the
focused case. Proofs: `model/brn-menu-input-held.spec.ts`; with `input-focused` not setting the field, menu-777 fails. Neither
guard had a test: `brn-menu-filter-input-in-list.spec.ts` (an input inside the list, a key the input ignores) fails when the
list's guard is `false`. The popup's guard in `_returnsToInput` found no failing test: a key in the focused input has the
input as its target, which the next line already rejects, so the guard looks unreachable; kept as it was.

`pnpm check:primitive` passes for context-menu-next and menubar-next. For menu-next the script's one vitest run of 167 files
exhausts the heap of this machine (three runs, also with an 8 GB heap). The same files pass in four shards (8,264 tests),
and the script's other steps (types, lint, parity, format, ratchet) pass when run on their own. CI splits brain in 12 shards.

Left for the owner, from the review of `d1d2f5e8` (`helper29-menu-reviews/explicit-state-d1d2f5e8.txt`), as should fix:
S8 (the shown submenu read from the child popover), the model's own refocus read as a user's, and keys from the trigger or
the list sent as `input-key-pressed`. The notes (DOM focus reads in directives, `marksSelected` and `_keptQuiet`, the focus
reason from `api.reason()`, a child sending to its parent's model, the `popup` to `list` assertion change) stand recorded.

Folders that import `@spartan-ng/brain/popover-next`, directly or not (checked for the engine change): alert-dialog,
autocomplete, calendar, checkbox, combobox, context-menu, date-picker, dialog, drawer, dropdown-menu, field, form-control,
hover-card, input, input-otp, label, menu, menubar, navigation-menu, pagination, radio-group, select, sheet, slider, switch,
tabs, textarea, toast, toggle-group, toggle, tooltip (all `-next`). Their brain and helm specs run in vitest shards of at
most 45 files, one at a time: all 181 popover files in one run exhausted the heap of this machine.

### Open questions for the owner

1. Answered: the doc comments are removed (item 4).
2. Does any behaviour of item 5 need a 1.x migration row?
3. The count is measured, but the red-on-mutation proof is still missing for most of the 127 new traces (see "Half done").

### What is left

The proofs, the explicit-state review by a fresh agent on the diff, the full test and build, CI, then a pull request after slice 1.

State on 23 December 2026, 14:00 UTC. The branch holds slice 1 (`claude/helper29-menu` at `7edbf5848`) and main `482e2bdd0`.
**It was never fully gated.** Three reviews said changes needed; the fixes after the third have no review. The last fully gated sha below it is `4e9ece345` of slice 1.

## The commits

1. `8cf986e50`, `f011fca0f`: submenus from the input, and the sideways keys that close one.
2. `f9958ded2`: keys on the trigger go to the input; a press on the list leaves the focus in the input; the mouse takes the focus into
   a submenu and back.
3. `9359dff3f`: `aria-selected` for VoiceOver in Safari, tried in Chromium with a faked `CSS.supports` only.

4. The review of `3b3367fb6` and its fixes (the commit "keep a submenu open and its focus in place").

5. `c55ff9185`: `aria-expanded` and VoiceOver on submenu triggers; tests for the container of a portal.
6. The fixes after the second review (the commit "know when the focus is in a submenu").
7. Arrow keys of a menu inside a toolbar stay in the menu (`menu-798`).
8. The fixes after the third review (the commit "know which submenu is open").

Ran green: all specs of menu, context-menu, menubar and navigation-menu (214 files) on `68a2d06dd`; after it the specs each commit
touched. On each commit: tsc of the brain specs, eslint, prettier, `pnpm ratchet`, `pnpm parity menu --check`.

## How it works

- Events a submenu sends its parent menu: `submenu-activated` (a key or press on the trigger: the parent drops its highlight),
  `submenu-entered` (the focus went into a plain submenu), `submenu-left` (it came back to the trigger, so on to the input),
  `submenu-opened` and `submenu-closed` (from the engine, with the reason and whether the focus was in it) and
  `focused-submenu-trigger-pointed`. A menu without a filter ignores them.
- The virtual focus records `openSubmenu`. While it is set, a changed list highlights nothing by itself; a new query still does
  (`model/brn-menu-open-submenu.ts`).
- Each new highlight in a filterable menu sends `items-unhighlighted` for the other items. That closes a submenu one of them opened.
- `brn-submenu-announced.ts`: a submenu that opens or hides tells the parent `items-changed`. The filter keeps the trigger of an open
  or closing submenu shown (`retained`), even when it does not match.
- As in Base UI, a nested menu closes on the sideways key of its own orientation. When that key also moves the parent, the parent
  moves on from the trigger, without wrapping in a filterable parent.
- An `aria-haspopup` the app writes on a trigger wins.

- On the trigger of an open filterable menu, up and down act in the input, typing moves the focus there, left and right do nothing.
- A press on the popup or the list, off its controls, is prevented, so the focus does not move (`onMouseDown` in `brn-menu-popup.ts`).
- The mouse over a filterable popup brings the focus into its input, unless the focus is in it or in an overlay above it
  (`_focusIsElsewhere`). The mouse on a submenu trigger of a filterable menu takes the focus back from that submenu.

## Half done, and where

- **The proof of the new traces is not finished.** `parity/menu-traces.md` counts them already (858 -> 985 of 1,086), because the
  parity check fails when a tagged test and its note disagree. For each trace a change in the code must still be shown to turn its
  test red. Proven so far, on `3b3367fb6`: `menu-166`, `167`, `170` to `172`, `193`, `222`, `223`, `226`, `242` to `249`, `252`, `265`,
  `335`, `337`, `360`, `382` to `384`.
- Changed cells of the virtual table, each read: 137 gained `items-unhighlighted`; in 14 `key-moved` no longer wraps; 138 lost `:ring`,
  because an input that goes away or is replaced does not count as focused.
- Known differences: a submenu that closes by hover after a `closeDelay` reports the highlight reason `keyboard`, Base UI `none`.
  Focus that the mouse took into a submenu stays there while the mouse is on the parent's edge; Base UI takes it back at once.
- An app cancels a key on the trigger with `preventDefault` in a capture listener. A template listener runs after ours.
- Untested case from the review of slice 1: a filterable menu opened by hover that holds a hover-opened popover.

Traces of the slice: `menu-151`, `155`, `165` to `173`, `185`, `193`, `214`, `222`, `223`, `226` to `233`, `235`, `241` to `252`,
`255`, `258` to `265`, `276`, `284`, `293` to `295`, `335` to `337`, `359` to `384`. Beyond
it: `174` to `177`, `321` to `327`, `339`, `341` to `348`, `691` to `694`, `697`, `698`, `777`, `782`, `787`.

## Checks not run

The other brain groups and all helm specs on this branch, build, `pnpm parity`, the ratchet and tools tests, the docs snapshot, the
browser tests, the explicit-state review.

## Reviews

`helper29-menu-reviews/submenus-3b3367fb6.txt`: changes needed. Handled after it:

- 1: fixed twice, see the third review. Test: `brn-submenu-filter-auto-highlight.spec.ts`.
- 2, 3, 7: `brnMenuPopupFocused` and `brnMenuFocusedElement` in `brn-menu-dom.ts`. Test: `brn-menu-shadow-focus.spec.ts`. The popover
  engine still cannot tell that a popup in a shadow root has the focus (`brnActiveFocus`, `brn-popover-active-focus.ts:13`), so
  `brn-submenu-announced.ts` returns the focus itself there. With the engine fixed, that branch can go. The engine's
  `brnDeepActiveElement` is not exported; ours is a second copy.
- 4: events that say what was seen (`submenu-activated`, `submenu-entered`, `submenu-left`, `submenu-closed`,
  `focused-submenu-trigger-pointed`).
- 5: the focus of the popup goes on to the input.
- 8: the four tests assert more. `menu-384` then found a bug, which is fixed: the focus stayed on the trigger.

`helper29-menu-reviews/submenus-109440be3.txt`: changes needed. Handled after it:

- 1, 2, 3: replaced after the third review.
- 4: every reason that returns the focus in the light DOM returns it in a shadow root. **It is a workaround**: the fix belongs in
  `brnActiveFocus` of popover-next, which should ask the root of the popup.
- 5: the two notes name the right file. 6: how the menu was opened decides, not the list. 7: more columns and a row.

`helper29-menu-reviews/submenus-7ef7a8aca.txt`: changes needed. Handled after it:

- 2, 5, 7, 8, 9: the menu records which submenu is open, which the engine announces, and not where the focus is.
- 1: `submenu-closed` carries the reason and the focus as facts. In a plain menu a submenu that has the focus is never closed by a
  highlight, so there `none` means the app closed it, and a shadow root returns the focus.
- 3: the focus in a submenu of the submenu counts. 4: a long press counts as a finger; `brn-context-menu-filter.spec.ts`.
- 6 stays: the engine change of `brnActiveFocus`, see above.
- 10 stays: the keys of a menu in a shadow root inside a toolbar still reach the toolbar (`brnCompositeRootReads` in composite-next).
- 11: spies are restored, and the note of `menu-798` names the difference. `brnMenuApple` is one more platform check beside
  `brnIsMacPlatform` in context-menu-next: a duplicate to report with the Android one.

Left from the first: 6 (`_closeSubmenu` in `brn-menu-popup.ts` focuses the trigger and then moves the parent on; one event to the parent
would be clearer), 9 (the close key on another control of a filterable submenu has no test) and 10 (no wrapping for any `key-moved` of a
virtual menu).

Changed assertion of slice 1: a touch opening focuses the list, not the popup (`brn-menu-filter-focus.spec.ts`, `menu-156`), as in Base UI.

## Open decisions

None of its own. Those of the menu are in `claude-helper29-menu.md` on `claude/helper29-menu`.

## Next three steps

1. Finish the proofs, update the parity file and its baseline.
2. The docs snapshot, a review by a fresh agent, the full checks, then the pull request after the one of slice 1.
3. What is left of slice 3: `menu-194` (waits for press, drag, release), `761` to `764`, `147`, `215`, `523`, `524`.

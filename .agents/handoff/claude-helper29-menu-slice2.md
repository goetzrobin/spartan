# Handoff: submenus in a filterable menu, slice 2 (branch `claude/helper29-menu-slice2`)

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

# Handoff: submenus in a filterable menu, slice 2 (branch `claude/helper29-menu-slice2`)

State on 23 December 2026, 09:45 UTC. The branch starts at `61787d38c` of `claude/helper29-menu` (slice 1). It does not have
the last merge of main. **It was never gated and never reviewed.** The last fully gated sha below it is `4e9ece345`.

## The two commits

1. `8cf986e50` opens submenus from the input. 61 new tests ran green, in `brn-submenu-filter-keyboard`, `-pointer`, `-navigation`
   and `brn-menu-filter-close-key` (`.spec.ts`).
2. `f011fca0f` closes a submenu with its own sideways key and moves a horizontal menu on. **Work in progress: its tests were never
   run.** `tsc -p libs/brain/tsconfig.spec.json` and eslint on the changed files are clean.

## How it works

- Two new events go to the parent menu: `submenu-entered` (the parent drops its highlight) and `submenu-left` (its input takes the
  focus back, and highlights the trigger when the reason is `keyboard`). A menu without a filter ignores both.
- Each new highlight in a filterable menu sends `items-unhighlighted` for the other items. That closes a submenu one of them opened.
- `brn-submenu-announced.ts`: a submenu that opens or hides tells the parent `items-changed`. The filter keeps the trigger of an open
  or closing submenu shown (`retained`), even when it does not match.
- As in Base UI, a nested menu closes on the sideways key of its own orientation. When that key also moves the parent, the parent
  moves on from the trigger, without wrapping in a filterable parent.
- An `aria-haspopup` the app writes on a trigger wins.

## Half done, and where

- Never run: `brn-submenu-filter-orientation.spec.ts` (`menu-382`, `383`), `-press.spec.ts` (`155`, `227`, `228`, `359`, `363` to
  `366`), `-query.spec.ts` (`235`, `367` to `370`), `-parts.spec.ts` (`165`, `166`, `185`, `193`, `360` to `362`, `384`). The first
  builds its templates in functions, which Angular may refuse at runtime.
- The four specs of the first commit were not run again after the second.
- The older menu, context menu, menubar and navigation menu specs were never run on this branch. The new closing rule
  (`brnMenuKeyAction` in `model/brn-menu-navigation.ts`) and `finalFocus` of submenus (`brn-menu.ts`) affect menus without a filter.
- The two transition tables fit the first commit. `key-moved` in a virtual menu changed after it (no wrap when `autoHighlight` is
  false), so cells may be red. Read each one before changing it. In the first commit no old cell of the roving table changed; 137
  of the virtual one did, each only by an added `items-unhighlighted`.
- `parity/menu-traces.md` and its baseline are not updated: no trace of this slice is closed there.
- No trace has its proof yet (a code change that turns its test red).
- Still to write: `menu-782` (the locale changes) and `menu-787` (all items removed).
- Known difference: a submenu that closes by hover after a `closeDelay` reports the highlight reason `keyboard`; Base UI reports `none`.
- Untested case from the review of slice 1: a filterable menu opened by hover that holds a hover-opened popover.

Traces of the slice: `menu-151`, `155`, `165` to `173`, `185`, `193`, `214`, `222`, `223`, `226` to `233`, `235`, `241` to `252`,
`255`, `258` to `265`, `276`, `284`, `293` to `295`, `335` to `337`, `359` to `384`.

## Checks not run

The specs above, all helm specs, build, `pnpm ratchet`, `pnpm parity`, the ratchet and tools tests, the docs snapshot, the browser
tests and the explicit-state review. The push hook ran lint, typecheck and format on the affected projects.

## Reviews

None for this branch. Those of slice 1 are in `helper29-menu-reviews/`; finding 6 of `filterable-menu-2765d9984.txt` is what this
slice answers.

## Open decisions

None of its own. Those of the menu are in `claude-helper29-menu.md` on `claude/helper29-menu`.

## Next three steps

1. Merge `claude/helper29-menu`, run the eight new specs, then the whole menu family. Fix what is red.
2. Check the tables, prove each trace, update the parity file, `pnpm ratchet`, docs snapshot.
3. A review by a fresh agent, the full checks, then the pull request.

After that, slice 3: pointer and touch focus, keys on the trigger (`menu-174` to `177`, `697`, `698`), a press in the list (`691` to
`694`), `194`, `321` to `327`, `761` to `764`, and the WebKit cases (`339` to `348`, `777`).

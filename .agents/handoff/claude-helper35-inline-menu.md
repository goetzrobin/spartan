# Handoff: an open inline navigation menu, as in Base UI (helper35)

Branch `claude/helper35-inline-menu`. It stands on `claude/helper35-tab-on-press-focus`: the Tab unit
(`claude/helper35-tab-out`) merged with helper30's press-focus unit (`5c4256519`). Land those two first.

## What it does

- The behavior of a library declares `refusesClose()`, the close reasons it does not take. The model decides it as the
  last step (`model/brn-popover-refuses-close.ts`): such a close ends where a close that the app cancels ends, and the app
  is not asked. Exempt: `owner-close`, and a close that cannot be cancelled.
- The menu without a popup refuses trigger-press, trigger-hover, trigger-focus, escape-key, outside-press and focus-out.
  Not `none`: a removed trigger or removed content closes with that reason.
- An overlay that does not take Escape is skipped, and the next one below is asked. `closeOnEscape: false` still keeps the
  key.
- Tab from the last element of the outermost inline menu goes to the element after the menu and closes it.
- Tab from an open trigger reaches a button in a panel that has no link.

## Changed tests

- nav-94, nav-96: the second press keeps the content open (`NavigationMenuRoot.test.tsx:3220`, `:3290`), it asserted the
  opposite. The end of nav-90: stays open (`:3096-3101`), it asserted closed.
- nav-81: one more pointer move on the second trigger, as upstream (`:2782-2784`). Assertions unchanged. A single jump of
  the pointer onto the second trigger, with no move after it, does not open it: the list ignores the pointer until the
  move that leaves the safe area, and no layout change follows that makes the browser look again.

## Checks

- navigation-menu-next 442 of 442, overlay tree and behavior specs, transition table (29,407 tests, run in node).
- Not run: the full gate, the ratchet, parity, Playwright.

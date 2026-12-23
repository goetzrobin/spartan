# Handoff: `claude/helper33-press-policy`

Combobox and autocomplete close on an outside mouse PRESS, a touch on the tap, as Base UI (AriaCombobox.tsx:1404-1410). Branch from
main, NOT on top of the held branches. Notes: `helper33-combobox.md`; reviews: `helper33-combobox-reviews.md`.

## Gates

- Last FULL gate: `b06879f92`, green (combobox, autocomplete, helm, policies, command, build, tools, 56 stories, 0 images changed).
- `80ceaaf0e`: static gate and its new specs green, full suites NOT run. It adds tests, rows and notes, no library code.
- `2f87b94b2`: only its two new specs (8 tests) and the push hook ran.
- NOT RUN at all: `brn-drawer-base-ui-viewport-combobox.spec.ts` in drawer-next with this policy.

## State

- Done: `brnSloppyMouseOutsidePress` in popover-next, both stores name it, both roots take `outsidePress`, row `outside-press-mouse` in
  both migrations. cbx-879 and cbx-892 closed, 507 -> 509 on this branch.
- HELD, no pull request yet: in a zone.js app with the input inside the popup, a press on plain text leaves the focus on the body.
  The fix is helper30's `claude/helper30-press-focus`, final sha `5c4256519` (its full gate was still running).
- Tried in a local merge with main and the earlier sha `a365dfe32`: 88 of 88 green, with the four zone.js cases that are red here.
  NOT tried with `5c4256519`.

## Review verdict

`b06879f92`: changes needed. Finding 1 is the focus bug above; the others are done in `80ceaaf0e`. The later commits had no review.

## Open decisions

None for this branch. It does not wait for question 4 on the parity config.

## Next three steps

1. When helper30's unit is on main, merge main here. Keep the two policy rows on top of the changed policies spec (PR 252).
2. Copy the two specs `helper33-combobox-tests/brn-*-outside-press-focus.spec.ts` over the zoneless ones of the same name in `src/lib`, delete
   them from the handoff, and see the zone.js cases green.
3. Full gate with the drawer spec, a fresh explicit-state review, then the pull request. The body names the new input and
   `outsidePress="intentional"` as the way back to a close on the click.

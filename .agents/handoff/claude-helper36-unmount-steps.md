# claude/helper36-unmount-steps

Taking several panels of an accordion-next away in one check. From main `482e2bdd0`, independent of
`claude/helper36-starting-style`. State of 2026-12-23. No pull request is open.

## Done

- The fault (`review-30`, finding 1, on main too), seen in a browser: an accordion with `keepMounted` drops it, the
  content of the first item throws while it is destroyed, the second and third panel stay, and the next open puts a
  second panel beside each. Red test: `brn-accordion-failing-unmount.spec.ts` (counts 1, 2, 2 before the fix).
- `queue-unmount` -> `unmount-due` -> `unmount-panel` in the collapsible model, which the accordion runs too, like
  `queue-mount` and `mount-due`. New view state `removing` until the panel is really taken away. A panel that is wanted
  again before that stays, and nothing is created.
- Tables: 22 existing cells changed (19 collapsible, 3 accordion), all of them from `"view":"absent"` with
  `unmount-panel` to `"view":"removing"` with `queue-unmount`. New row `closed+removing` and `settled/removing`, new
  columns for `unmount-due`.
- Changed assertions, before -> after, in `brn-collapsible-transition-table.spec.ts`: "the presence template is mounted
  and unmounted once" expected `unmount-panel` at the end of the exit, now `queue-unmount` and `unmount-panel` after
  `unmount-due`. The coverage test expected three view states, now four, read from both types.

## Open, on main too

- Tabs HAS the fault (`review-37`, finding 1, seen on the model, not in a browser). The first automatic selection rests
  all presences in one step (`brn-tabs-selection.ts:65-66`, `brn-tabs-slots-rest.ts:42-52`). With tab 0 disabled and no
  default, the list is `queue-mount:p1, mark-active, reveal-tab, unmount-presence:p0, announce-change`. When the content
  of 0 throws while it is destroyed, `announce-change` is skipped and the app never hears of the selection. With two
  presences for 0, the second one stays. The fix is the same pattern. `removing` is then needed by two models, so it
  belongs in `libs/brain/core/pure/src/view-creation.ts` and `tools/ratchet/shared-vocabulary.json`; the lead was asked
  whether that may change.
- After such an error the model still holds the panel that is gone (`review-37`, note 2): Angular skips the `DestroyRef`
  callbacks when `ngOnDestroy` throws, so `panel-detached` never comes. By reading, the next panel is taken for a second
  one and does not animate. A way out: the runner reports a removal that failed as an event.
- Without a test: the order of a removal behind a command of another item (note 3), two contents that both throw (note 4).

## Checks

- Passed: typecheck of brain, lint, typecheck and format of the push hook, the two transition tables, the new spec.
- The brain suites of collapsible and accordion: all but the coverage test passed, which was then corrected.
- NOT RUN: the whole gate, the helm suites, the e2e specs.
- Fresh review: `review-37`, a pass for the code. Its one required change, the sentence about tabs, is made.

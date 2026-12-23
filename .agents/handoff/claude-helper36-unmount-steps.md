# claude/helper36-unmount-steps

Taking panels of accordion-next, collapsible-next and tabs-next away in a step of their own. From main, independent of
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

## Done, tabs

- The fault (`review-37`, finding 1, on main too), seen in a browser: tab 0 disabled, no default, the content of 0 throws
  while it is destroyed by the first automatic selection. The app never heard of the selection (`valueChange` came zero
  times) and a second presence of 0 stayed in the page. Red test: `brn-tabs-failing-unmount.spec.ts`.
- The same steps as in the collapsible. `removing` is now in one shared type, `BrnRemovableView` in
  `core/pure/src/view-creation.ts` and in `tools/ratchet/shared-vocabulary.json` (the lead said yes). The collapsible and
  the tabs model name it, the accordion gets it through the collapsible model. Lazy content is never removed, so it keeps the narrower `BrnViewCreation`.
- Table: 2 existing cells changed, the same swap. New row `resting/removing`, new columns `unmount-due`, `/lazy`,
  `/unknown`. Changed assertion, before -> after: the coverage test of the views expected absent, queued and created, now
  `removing` too; the list of event types has `unmount-due` too.

## Open, on main too

- In the first automatic selection the app now hears `valueChange` before the old panel is gone, still in the same
  `send`. On main the removal ran first. The creation already came after `valueChange`. Removals run before creations.
- After such an error the model still holds the panel that is gone (`review-37`, note 2; `review-38`, note 2): Angular skips the `DestroyRef`
  callbacks when `ngOnDestroy` throws, so `panel-detached` (tabs: `panel-removed`) never comes. By reading: in the collapsible and
  the accordion the next panel is taken for a second one and does not animate; in tabs `data-index` of later panels is
  too high and the next exit of that panel does not animate. A way out: the runner reports a removal that failed as an event.
- Not done (`review-38`, note 6): `unmount()` has no `DestroyRef` check, unlike `mount()`. By reading it does no harm; a
  panel with `animate.leave` was not looked at.

## Checks

- Passed on the last code commit: typecheck of brain, ratchet, the tables, both new specs, the brain suite of tabs.
- `review-37` is a pass for the first part, `review-38` a pass for the whole branch at `7e217c6b4`. After it came only: the
  order (removals before creations) with its test, the test of two contents that throw, a renamed function, these notes.
- Full gate at `f0f794a88`: all 17 checks, 6080 brain and 23 helm tests of tabs, accordion and collapsible, 55 e2e tests of
  the three. NOT RUN: the whole brain and helm suites and the full `pnpm run build`. The commit after it changes this
  file only.

## Next

1. Merge main, run the gate again if main touched these libraries, open the pull request with `review-37` and `review-38`.
2. A removal that fails, reported by the runner as an event, so that the model drops the panel that is gone (see Open).

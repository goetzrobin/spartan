# claude/helper36-failed-removal

What happens after the content of a panel throws while it is destroyed, in collapsible-next, accordion-next and
tabs-next. Stacked on `claude/helper36-unmount-steps` (pull request 283), main merged in. State of 2026-12-23. No pull
request is open.

## Done

- The fault, on main too, seen in a browser: Angular skips the `DestroyRef` callbacks of a view when an `ngOnDestroy` in it
  throws. So the panel never told the model that it is gone, and the model kept it. The next panel of a collapsible or an
  accordion item never animated in and was reported as a second panel. The next panel of a tab was taken away without its
  exit animation. Red tests: `brn-{collapsible,accordion,tabs}-failed-removal.spec.ts`, each with a case without an error
  that passed before.
- When a removal throws, the runner reports the panels that were created in that presence, and only those, with
  `panel-detached` (tabs: `panel-removed`). Then the error goes on to the app. Tabs finds them by the link in the model;
  a panel of the collapsible and of the accordion now has a public readonly `presence`, the one it was created in.
- Not as planned: no NEW event was needed. The event that says that a panel is gone was there and is true for these
  panels. So no table and no outside-event declaration changes. No existing assertion changed.
- Taken back: the first version (`3142c50e1`) asked which panels are not in the page (`isConnected`). In tabs that dropped
  living panels for good (`review-39`, finding 1; seen red in a browser, now a test).

## Limits

- A panel belongs to the presence around the place where its template is WRITTEN. A panel in an `<ng-template>` outside
  the presence that is shown inside it with `ngTemplateOutlet` is not reported (`review-40`, note 3).
- The public `presence` of a panel can name the presence of an outer collapsible, when the panel has none of its own. No
  fault follows, because each runner looks at its own panels only (`review-40`, note 4).
- A presence inside another presence of the same tabs that throws keeps its entry in the model (`review-40`, note 6).
- Only removals by the presence. When the app takes a panel away itself, with an `@if` around it, and its content throws,
  the model still keeps it.
- The other parts in the same view miss their destroy callbacks too: the observers of the panel stay, and an entry of
  lazy content stays. By reading, without an effect that can be seen (`review-39`, note 5).

## Checks

- Passed: typecheck of brain, eslint on the files, the new specs and all `*-failing-*` specs of the three libraries. Without
  the `throw error` in the runners the new specs fail.
- `review-39`: changes needed, on the first version. Its findings 1 to 4 are fixed.
- `review-40`: the library code is right, two tests had to change. Both did: the panels outside the presence, in both
  orders (fails when the runner reports every panel), and the errors of the two-panel test. No review has seen these tests.
- Full gate at `6029077ca`: all 17 checks, 6090 brain and 23 helm tests of tabs, accordion and collapsible, their 55 e2e
  tests. NOT RUN: the whole brain and helm suites and the full `pnpm run build`. The commit after it changes this file
  only.

## Next

When pull request 283 is in main: merge main, run the gate again, open the pull request with `review-39` and `review-40`.

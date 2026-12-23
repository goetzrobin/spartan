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
- When a removal throws, the runner looks which registered panels are no longer in the page (`isConnected`) and sends
  `panel-detached` (tabs: `panel-removed`) for them. Then the error goes on to the app.
- Not as planned: no NEW event was needed. The event that says that a panel is gone was there and is true here. So no
  table and no outside-event declaration changes. No existing assertion changed.

## Limits

- A panel with `animate.leave` can still be in the page when the error comes, and is then not reported.
- In the collapsible and the accordion only the panel in use is looked at, not a second one that was waiting.

## Checks

- Passed: typecheck of brain, eslint on the files, the three new specs, all `*-failing-*` specs of the three libraries.
- NOT RUN: the whole gate, the full suites, the e2e specs, a fresh review.

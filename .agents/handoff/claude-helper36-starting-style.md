# claude/helper36-starting-style

The starting style of a panel that is created, in tabs-next, collapsible-next and accordion-next. State of 2026-12-23.
The reasons are in `claude-helper36-sweep.md`, section "The starting style of a panel that is created".

## Who is affected

Tabs and accordion: zoneless apps only. A new panel was in the page at its end style for 2 to 11 ms before its
`data-starting-style` came. The collapsible had the same gap, but in helm it still has no enter transition (see below).

## Done

- `brn-tabs-panel.ts`, `brn-collapsible-panel.ts` and `brn-accordion-panel.ts` write `data-starting-style` in the
  constructor when the model says that the panel is starting. Tabs has one new pure function, `brnTabsPresenceEnters`.
- No change to a model state, an event, a command or a transition table. No existing assertion changed.
- New specs per library: `*-created-panel.spec.ts` and `*-panel-content.spec.ts`. They hold the red tests and the cases
  that broke two earlier versions (a render in the creation step, a static host attribute). Do not go back to those.
- Without the constructor lines the zoneless starting-style test fails in each library.
- main with pull request 261 is merged in. No pull request is open for this branch.

## Gate

- `d277e529f`: all 17 checks passed (lint, format, typecheck, ratchet, parity, parity map, migration docs, helm baseline,
  commitlint, fence, ratchet tests, eslint rules, tools, cli, build of brain, test pages).
- `d277e529f`: `tab-49` passed 60 of 60 without load and 60 of 60 with load.
- `d277e529f`: the brain suites of tabs, accordion and collapsible: 5700 passed; the helm suites of the three: 23 passed.
- NOT RUN on any commit of this branch: the e2e specs of `collapsible-next`, `accordion-next` and `tabs-next`.
  Not run either: the whole brain and helm test suites (`pnpm run test`) and the full `pnpm run build`.
- `d3a40e3d6`, the same source lines: the docs app, zone.js and zoneless. The attribute is there in the task of the click
  for tabs and accordion in both builds, and they animate in.
- The last commit after `d277e529f` changes this file only.

## Reviews, unedited in `helper36-reviews/`

- `review-33`: changes needed (render in the creation step, first version).
- `review-34`: changes needed (the same, second version).
- `review-35`: changes needed (static host attribute).
- `review-36`: pass (the constructor, `d3a40e3d6`). Nothing to fix before merge. The tests for its findings 1 and 2 were
  added after it, in `98c0d6f29`, and no review has seen them. The cases of its findings 3 and 4 have no test.

## Open: brnClasses, owner question 17

A helm collapsible that is removed while closed never runs an enter transition, with zone.js and zoneless, on main too.
`brnClasses` (`libs/brain/core/src/helpers/brn-classes.ts:122-130`) puts `transition: none !important` on a new element
until the next frame, and the collapsible measures its panel before that and finds no motion. The owner decides:

- A: change core, so that only elements that come from the server get it. Core is shared with the 1.x helm components,
  and `brn-classes.spec.ts` pins today's behaviour.
- B: the collapsible measures one frame later.

The red test is parked in `helper36-engine-tests/hlm-collapsible-enter-transition.spec.ts.txt`.

## Not started: several panels taken away in one step

On main too (`review-30`, finding 1). Turning the root `keepMounted` of an accordion off puts `unmount-panel` for several
items in one command list. If the content of one throws while it is destroyed, the later panels stay, and the next open
creates a second one beside each. Seen on the models, not in a browser. No code is written.

Plan: queue each unmount as an event of its own, the way `queue-mount` and `mount-due` work. The command is in the
collapsible model (`brn-collapsible-moves.ts`, `unwantedMount`), which the accordion runs too. Check whether tabs
(`unmount-presence`) can take two presences away in one step.

## Next three steps

1. Open the pull request for this branch, after any check that is named as not run above. Its text starts with "Who is
   affected" and carries `review-36` unedited.
2. The unmount fix on its own branch from main: a red browser test first, then the event, the table cells, a fresh
   review and the gate.
3. The owner's answer on `brnClasses`, then the parked red test and the fix that is chosen.

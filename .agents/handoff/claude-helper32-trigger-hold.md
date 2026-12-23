# Handoff: claude/helper32-trigger-hold (23 December 2026)

Library: `libs/brain/popover-next`. Paths without a folder are in its `src/lib`.

## Where things are

| Branch                                                                                | State                                                                                                           |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `claude/popover-owner-rename` = `claude/helper32-popover-owner-rename` = `ba3cea12`   | Engine part, pull request 263, open. All CI checks green. Waits for the owner to merge. Do not change its code. |
| `claude/helper32-trigger-hold` (this one, stacked on `ba3cea12` with main `a7ea5c2d`) | Next unit. NEVER fully gated.                                                                                   |
| `claude/helper32-select` at `5f359eca`                                                | Second part: select and combobox call `ownerRenamed()`. Not gated, and its popover-next code is old.            |

Last fully gated sha: **none on this branch**. The base `ba3cea12` had every check pass, but not in one go: Chromium
closed once in the select suite during the gate, reason unknown. The suite then passed 9 of 9 times alone and once in
a replay of the gate up to that point. CI on 263 was green.

## What the unit does

The owner of the triggers (a select root) renames all of them with `handle.ownerRenamed(newId)`. Nothing calls it yet.
A registered trigger says `holds`, `waits` or `lost`:

- Whoever gets an id last holds it, as before. Only the trigger of the open or closing popup keeps its id.
- Every other trigger that the owner gives a held id waits until the holder leaves.
- A trigger that kept its id has lost it when another one takes it.
- Holder removed while one waits: that one holds the id at once, and the popover hears the new event
  `trigger-replaced`. Rule "close" closes, "keep" and "follow-origin" keep the owner.
- Holder renames itself: the waiting one gets the id at the end of the update, after the report if it was the only
  change, before it if there were several.

## Done, at `dd893383` (the last commit before the registry model)

- The list, the event and three new columns in the transition table (90 rows each). The table spec passed (29,149
  tests) at `43209fc7`; its cells and the popover's model have not changed since, except two pending-trigger cells
  added right after that run.
- 415 tests of the trigger and rename specs passed.
- A real select in Chromium with a trial caller: focus went to the right trigger for a click, a click with nothing
  focused before, Enter and ArrowDown. Run at `5564c82e`, one commit earlier.
- Pull request text must name first: with `triggerRemoved="close"` the popup now closes when its trigger is removed
  while another one waits. The old handle left it open. Only the handle sends `trigger-replaced`;
  `BrnPopoverOutsideEvent` is unchanged.
- One older assertion changed, `brn-popover-owner-rename-batch.spec.ts`, "the other one is removed, open from it":
  `triggerId()` null before, `t` after.

## The three reviews, all "explicit-state: fail"

Texts in `helper32-reviews/`. Each fix had a red test first.

| Review          | Class B fault                                                                                                           | Fix        |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------- |
| 30 (`43209fc7`) | A second call in one update made a waiting trigger lose its id for good                                                 | `970ee71e` |
| 31 (`970ee71e`) | The popup lost its trigger when that took its old id back after the owner's rename. Already in 263, limit 5 of its body | `5564c82e` |
| 32 (`5564c82e`) | The popup jumped to a new trigger that took the name the owner had just given                                           | `dd893383` |

Review 30 also had a class A note (an extra signal write), fixed in `970ee71e` and `5564c82e`. `dd893383` and everything
after it has not been reviewed. All three reviewers call `hold` state outside a model.

## Decision of the lead: one registry model before the gate

Conditions:

1. Model first: `model/brn-popover-registry-model.ts`, pure, events registered / renamed / owner-renamed / removed /
   update-ended, a table with one explicit outcome per pair, `BrnRegistryOutsideEvent = never`.
2. Held in `brnProgram`. The handle loses `_batch`, `_removals` and `_renames`. Explicit-state counts go down, none up;
   ratchet before and after in the report.
3. A sequence test against the old handle's map lives in the repo and lists every difference, each named in the body
   as wanted or as a limit.
4. Changed assertions listed before -> after. Behaviour otherwise as now.
5. One fresh review, asked again plainly whether `hold` is state outside the model, answer unedited. Then the gate.
6. If the popover's own state or table has to change, report first.

## Half done: the registry model (the commits after `dd893383`)

- Written: `model/brn-popover-registry-model.ts`, `model/brn-popover-registry-list.ts` (was
  `brn-popover-registered-triggers.ts`), `model/brn-popover-rename-report.ts` (was `brn-popover-rename-batch.ts`), and
  the handle on top of them. Types are clean.
- 486 of 487 trigger and rename tests passed. The one that failed is a limit that got better: if a trigger throws in
  `ownerRenamed()`, the popover keeps all old ids (before: `y-a, x-b`; now `x-a, x-b`), and the next call makes up for
  it. That test is rewritten but has NOT been run since.
- `model/brn-popover-registry-main.test.ts` has the old handle and the new model side by side. No spec uses it yet.
- `helper32-registry-explore.spec.ts.txt` is a trial that runs 6,753 sequences of up to four changes. To run it, copy it
  into `src/lib/model` as a `.spec.ts`. Its result is `helper32-registry-explore.output.txt`: count, where the popup
  was opened, old -> new, shortest example. `*` = the popup owns that trigger. The rows are not judged yet.
  Look first at the row "main first* -> new first" (3 sequences, the popup loses its owner) and at the 11 of
  "open first: main first* -> new new*" (example `new named > owner > first old`, two triggers share the owner's
  name in between).

## Not run

- Full gate, lint and ratchet on the whole, build, all other libraries: never on this branch. The structure and
  explicit-state ratchets passed shortly before `5564c82e`, not after.
- The transition table spec after the two added cells, and with the registry model.
- The deliberate breaks on the final code. They were cut short each time the code changed; every one that finished
  was caught.
- The real select with a trial caller after `5564c82e`. The combobox: never.
- Playwright.

## Known limits

`brn-popover-owner-rename-limits.spec.ts` pins them; titles say "worse than main" or "different from main". helper30 owns
the names a closed, suspended or waiting popover keeps, and the shared id for two triggers on one element (red test on
`claude/helper29-trigger-id-red-test`). helper30 has no objection to the design of holds / waits / lost, but has not
seen the registry model.

## Next three steps

1. Finish the registry model: run the rename specs, write the table of the model and the sequence spec, and name every
   difference as wanted or as a limit.
2. Merge main, repeat the real select run and the deliberate breaks, one fresh review, then the full gate. Send the lead
   the sha, the ratchet before and after, and the texts.
3. Select and combobox on top (`claude/helper32-select`): merge main, take its popover-next, call `ownerRenamed(newId)`
   from the root with a map of exactly the old control id to the new one (`changes.id.previousValue` is undefined if
   the generated id was used, so keep the old id). The combobox maps exactly its control, trigger and input ids. One test
   per caller that every trigger reads its new id in the call. Migration row `two-triggers-id`, run
   `pnpm migration-docs`. helper38 changes the `type` host of the select trigger and item, helper31 the start value of a
   multiple select; both are fine with this branch.

## After that

- Owner's answer (b) on a text field in the select popup (ngsel-28): keys pressed in a text field inside the popup stay
  in the field, as in ng-primitives. Own unit after the registry model. Before writing it, report the design to the lead:
  which elements count as a text field, and who decides (the model must get a true event). Then the red test first, the
  difference from Base UI (`useTypeahead.ts:112`) recorded as a test with the reason, ngsel-28 closed by a real test, and
  a line in the docs.
- Release unit: the select sends `press-released-inside` and `press-released-outside` (sel-372 to 375, 568, 569, then 109
  and 110). First take `release` from whether the pointer is still down, not from its type (pen). Test a release that
  comes before a controlled parent has answered.
- sel-596: `ignoresAdded: () => true` in the select's behavior, as the menu has it, with a migration row.
- Filterable select (`brnSelectFilterProvider`, input `query`): sel-1 to 75, 552, 553.
- Owner decisions still open: sel-273, sel-274, sel-313.

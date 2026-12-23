# Handoff: claude/helper30-round-limit

Branch from main 482e2bdd0. The owner approved the limit (question 14).

## Done

`brnProgram`: after 100 rounds that follow from one event, `send` throws an `Error` with the name `BrnProgramLoopError` and drops what waits (no class: the ratchet counts classes that extend).

- A round is a generation: all events sent while the events of one round are handled form the next one. So 500 events sent
  in one step are one round, not a loop.
- The error follows the rule of `send`: alone it is thrown as it is, with errors of commands as one `AggregateError`.
- The next `send` starts with its own rounds.
- Known limit: a loop in which every event sends two or more doubles per round and still hangs before round 100, as on
  main. Not covered, because it needs a second rule (a cap on the number of events), which nobody approved.

## Not what the parked test proves

`helper30-open-close-loop.spec.ts.txt` (an app that opens on close and closes on open) stays red with this branch alone:
on main `BrnPopover.send` calls itself and does not go through the queue of a program. It turns green with the queue in
`BrnPopover.send`, the next unit, which is unblocked now. The proof here is `brn-program.spec.ts`, five new tests.

## For the lead

AGENTS.md says about `brnProgram`: "Only `dispose` drops events." That is no longer all: the round limit drops them too.
The file is not in this helper's scope. Proposed text: "Only `dispose` and the limit of 100 rounds drop events."

## DO NOT MERGE YET: a question for the owner

The review found that finite lists need rounds too (simulation of the real models, no component run):

- Checkbox group, one round per waiting toggle: 101 boxes, the handler of `valueChange` toggles the other 100. It throws
  and the group stays stuck.
- Form control, three or four rounds per waiting change: 25 to 34 proposals from one handler.

(a) 10,000 rounds instead of 100, recommended, with a measurement of how long a loop then blocks the page; or (b) keep 100
and first change how `checkbox-next` and `form-control-next` work off their lists. Asked on 23 December. After the answer:
one spec with a long waiting list for each of the two models.

## Review

`helper30-engine-reviews/round-limit-review-1-9a15a030c.md`: "changes needed", because of the question above. Notes 2, 3,
5 and 6 (error texts, a test title, the exported constant) are fixed after it; 4 is the known limit, 7 is for the lead.

## Checks

Green: `brn-program.spec.ts`, 28 tests; typecheck of brain; ratchet; eslint of the two files. The full gate was started on
9a15a030c: the static checks were green, the browser groups were killed for lack of memory. NOT RUN: every browser group,
helm, tools, cli, eslint-rules, Playwright.

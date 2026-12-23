# Handoff: claude/helper30-round-limit

The owner approved a round limit (question 14), then 10,000 rounds, and asked to make it
configurable.

## Done

`brnProgram`: after 10,000 rounds that follow from one event, `send` throws an `Error` with the name
`BrnProgramLoopError` and drops what waits. No class: the ratchet counts classes that extend another one.

- A round is a generation: all events sent while the events of one round are handled form the next one. So 500 events sent
  in one step are one round.
- The error follows the rule of `send`: alone it is thrown as it is, with errors of commands as one `AggregateError`.
- The next `send` starts with its own rounds.
- Why not 100: finite lists need rounds too. With 100, a group of 101 checkboxes whose handler toggles the other 100
  throws and stays stuck, and so do 34 proposals to a form control from one handler. Both are tests now
  (`brn-checkbox-group-many.spec.ts`, `brn-form-control-many-proposals.spec.ts`), run with real components.

## The option, for the docs

| Option       | Where                                     | Type                    | Default  | What it does                                                                                                                                                                                               |
| ------------ | ----------------------------------------- | ----------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `roundLimit` | `provideBrnProgramConfig({ roundLimit })` | whole number, 1 or more | `10000`  | How many rounds of events may follow from one event before a program stops with a `BrnProgramLoopError`. Raise it when long work that does come to an end is stopped. Another value throws a `RangeError`. |
| `eventLimit` | `provideBrnProgramConfig({ eventLimit })` | whole number, 1 or more | `100000` | How many events a program may handle for one event, that one included, over all rounds. The same error and the same check of the value.                                                                    |

- Built on `brnConfig`, like the other options: app-wide, or for a part of the page in the providers of a component.
- `brnProgram` reads it where Angular allows `inject`, which is where nearly every program is created. A program created
  outside of an injection context has the default. Known ones: `BrnDialogRef` and `BrnMenuHandle`; their programs run no
  command that sends, so they cannot loop. Found by reading, not by a run over all suites.

## The event limit

The owner said yes to a second limit on 23 December: 100,000 events for one `send`, over all rounds, the first event
included. It stops a loop in which every event sends two or more, which doubles per round and never reaches round 10,000.

Measured in node with a bare program, time until the error: one event per event 7 ms (10,000 rounds); two per event 15 ms;
three 17 ms; twenty 57 ms (100,000 events each). Before a round left the queue at once, two per event took 0.7 s and twenty
more than 25 s.

Measured in Chromium with a real popover on `claude/helper30-popover-queue` (`openChange(true)` closes, `openChange(false)`
opens): the page is blocked for 205 ms and 273 ms (one with zone.js, one without), 10,001 calls of the handler, then the
error.

20,000 random programs (nested sends, throwing updates and commands, dispose), old loop against new one: 0 differences.

## Proposed change of AGENTS.md (not edited here)

"Only `dispose` drops events." becomes: "Only `dispose` and the two limits drop events: after 10,000 rounds or 100,000 events that follow
from one event (`provideBrnProgramConfig`) `send` throws a `BrnProgramLoopError`."

## Not what the parked test proves

An app that opens on close and closes on open is not stopped by this branch: on main `BrnPopover.send` calls itself and
does not go through a program. That test is part of the queue unit, `claude/helper30-popover-queue`.

## Reviews

- `round-limit-review-1-9a15a030c.md` (limit of 100): "changes needed"; led to 10,000.
- `round-limit-review-2-8e5c46838.md` (configurable round limit, before the event limit): PASS. Notes 2 and 3 are in the
  error text now, note 6 is a test, note 1 is the proposed sentence above.
- `round-limit-review-3-5a882085e.md` (both limits): PASS. Fixed after it: finding 1 (a whole round leaves the queue at
  once), 2 (tests with dispose), 3 and most of 7 (texts). Left: 4 (many command errors hide the loop error at the end of
  the `AggregateError`), 5 and 6 (known, see above). The fixes themselves have had no review.
- Still possible: with about a thousand events per event the memory may run out before the limit (a guess of the review).

After the limit a component can stay in the middle of a change, because the event it waits for was dropped. Traced for the
form control and the checkbox group. The error says so. A real recovery needs an event "loop stopped" in each model.

- `round-limit-review-4-whole-diff-9529b2004.md` (the whole diff): PASS, nothing must change. Notes left open: 1 (a loop
  inside a loop multiplies; to close it, let a program stop when a command throws a `BrnProgramLoopError`), 2
  (`roundLimit` above 100,000 needs `eventLimit` too; one clause in the error would say it), 3 and 4 (see above), 5 (the
  error does not name the program), 8 (no docs page names the provider yet).

## Checks

FULL GATE on 9529b2004 (main f03388bb0 merged in), 23 December. All green: commitlint, parity, fence, map, ratchet and its
tests, format, typecheck, lint, build brain, story-to-test-pages, every vitest group, helm, tools, cli, eslint-rules. e2e: 186
passed, 2 failed, both known and not from this branch: `dropdown-menu-next.spec.ts:208` (fails on main as often) and
`context-menu-next.spec.ts:48` (the test measures the menu while it still slides in; fix on
`claude/helper30-context-menu-test`).

Pull request text: `claude-helper30-round-limit-pr-body.md`.

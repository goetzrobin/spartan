## PR Checklist

Please check if your PR fulfills the following requirements:

- [x] The commit message follows our
      guidelines: https://github.com/spartan-ng/spartan/blob/main/CONTRIBUTING.md#-commit-message-guidelines
- [x] Tests for the changes have been added (for bug fixes / features)
- [ ] Docs have been added / updated (for bug fixes / features)
- [x] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

## PR Type

What kind of change does this PR introduce?

<!-- Please check the one that applies to this PR using "x". -->

- [ ] Bugfix
- [x] Feature
- [ ] Code style update (formatting, local variables)
- [ ] Refactoring (no functional changes, no api changes)
- [ ] Build related changes
- [ ] CI related changes
- [ ] Documentation content changes
- [ ] Other... Please describe:

## Which package are you modifying?

### Primitives

- [ ] accordion
- [ ] alert
- [ ] alert-dialog
- [ ] aspect-ratio
- [ ] attachment
- [ ] autocomplete
- [ ] avatar
- [ ] badge
- [ ] breadcrumb
- [ ] bubble
- [ ] button
- [ ] button-group
- [ ] calendar
- [ ] card
- [ ] carousel
- [ ] chart
- [ ] checkbox
- [ ] code-block
- [ ] collapsible
- [ ] combobox
- [ ] command
- [ ] context-menu
- [ ] data-table
- [ ] date-picker
- [ ] dialog
- [ ] empty
- [ ] dropdown-menu
- [ ] field
- [ ] hover-card
- [ ] icon
- [ ] input
- [ ] input-group
- [ ] input-otp
- [ ] item
- [ ] kbd
- [ ] label
- [ ] marker
- [ ] menubar
- [ ] message
- [ ] message-scroller
- [ ] native-select
- [ ] navigation-menu
- [ ] pagination
- [ ] popover
- [ ] progress
- [ ] questionnaire
- [ ] radio-group
- [ ] resizable
- [ ] scroll-area
- [ ] select
- [ ] separator
- [ ] sheet
- [ ] sidebar
- [ ] skeleton
- [ ] slider
- [ ] sonner
- [ ] spinner
- [ ] switch
- [ ] table
- [ ] tabs
- [ ] textarea
- [ ] toggle
- [ ] toggle-group
- [ ] tooltip
- [ ] trace
- [ ] typography

### Others

- [ ] trpc
- [ ] nx
- [ ] repo
- [ ] cli
- [ ] mcp

## What is the current behavior?

A `brnProgram` whose events keep causing events never stops: the page hangs.

## What is the new behavior?

One `send` stops after 10,000 rounds of events that follow from one event, or after 100,000 handled events, whichever comes
first. It throws an `Error` with the name `BrnProgramLoopError`, which names the setting, and drops the events that still
waited. What the program belongs to may then stay in the middle of a change until it is created again; the error says so.

- A round is a generation: 500 events sent in one step are one round.
- Below the limits nothing changes: 20,000 random programs, old loop against new one, 0 differences.
- Both numbers are the owner's decision. 100 rounds was too low: a group of 101 checkboxes toggled from one handler, or 34
  proposals to a form control, need more and come to rest. Both are tests now.

| Option       | Where                                     | Type                    | Default  |
| ------------ | ----------------------------------------- | ----------------------- | -------- |
| `roundLimit` | `provideBrnProgramConfig({ roundLimit })` | whole number, 1 or more | `10000`  |
| `eventLimit` | `provideBrnProgramConfig({ eventLimit })` | whole number, 1 or more | `100000` |

Another value throws a `RangeError`. The setting works app-wide or in the providers of a component. A program created
outside of an injection context has the defaults.

Time until the error, measured with a bare program in node: one event per event 7 ms, two 15 ms, twenty 57 ms.

Not covered: the open state of a popover does not run in a program on main, so an app that opens on close and closes on open
still ends in a stack overflow. That comes with `claude/helper30-popover-queue`.

## Does this PR introduce a breaking change?

- [ ] Yes
- [x] No

## Other information

`AGENTS.md` says "Only `dispose` drops events." Proposed, not changed here: "Only `dispose` and the two limits drop events:
after 10,000 rounds or 100,000 events that follow from one event (`provideBrnProgramConfig`) `send` throws a
`BrnProgramLoopError`."

Known e2e failures in the author's container, on main too: `dropdown-menu-next.spec.ts:208`, `context-menu-next.spec.ts:48`.

Parity: no trace is touched.

**Explicit-state reviews**, unedited in `.agents/handoff/helper30-engine-reviews/round-limit-review-*`:

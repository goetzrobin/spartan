# Handoff: the health check `Select 2.0` (helper38, branch `claude/helper38-select-2-check`)

Built on `claude/helper38-select-next-target` (pull request 206), so it goes in after it.

## What it does

- `healthcheck/healthchecks/select-2.ts` reports the 28 rows of the select map that 2.0 code cannot have: 8 on the root,
  15 parts or attributes, 5 imports of the brain package. It runs on brain 2.0 and skips helm copies.
- Report only, no fix. Each finding goes away when the code is changed.
- The type of a finding takes only a listed row, as in `Tooltip 2.0`.
- The 10 rows that look the same in 1.x and in 2.0, and the 19 notices, are no finding. The list is in the design in
  `claude-helper38-select-next-target.md`.

## What it finds

- In the select code of 2.0 in this repository (181 files): nothing. In the one of 1.x (130 files): 46 findings, 12 rows.
- In Lessify/localess at `3994da77`: 38 findings in 13 files outside the helm copies (`itemToString` 17, value templates
  9, placeholders 8, `showScroll` 4). In tierklinik-dobersberg/rosterd, read only: 10 findings in 6 files, all
  `itemToString`.

## Before it can go in

Four fence tests are red on this branch, all on purpose:

1. `sources.test.mjs`, "builds no message at runtime except the listed ones": the list `DYNAMIC` has no entry for
   `select-2.ts describeFinding(rows, file, finding)`. Only the owner can allow it, and the lead adds it.
2. `migration-findings.test.mjs`, new here, checks the message of each of the 28 rows. Three rows break the grammar, and the
   map belongs to helper32:
   - `scroll-up` and `scroll-down`: the note is only "Renamed.", so the message has no reason.
   - `helm-values-content`: the step names another row (`values-template`).

## Open

- It reads `.ts` and `.html` files, so `--brn-select-width` in a style sheet is not found.
- `<ng-template brnPopoverContent [context]>` around a 1.x brain content is found by its content only.
- `Popover 2.0` can report the same input again where an element has both `brnPopover` and `brnSelect`.
- `Brain Select` names value templates and placeholders too, for a file it leaves to a person.

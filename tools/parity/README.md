# Parity scoreboard

`pnpm parity popover` reports how much of the popover's behaviour inventory has tests, per area.

The inventory is `libs/brain/popover-next/parity/popover-traces.md`: every Base UI and ng-primitives
popover test, and every Angular-specific case, with an id (`root-14`, `ngp-48`, `ng-6`) and the layers
it needs (`model`, `tree`, `browser`). A test claims a trace by putting its id in square brackets at the
end of its title:

```ts
it('closes only the top popover on Escape [ngp-49]', …);
```

A trace is **done** when every layer it needs has a tagged test, **partial** when some do. The layer of
a test comes from where its file lives: `model/` is the model, `overlay-tree/` is the tree, everything
else runs in a browser. A tag that names no trace fails the run, so tags cannot go stale.

`--check` fails when the done count differs from `parity/baseline.json`; after adding tests, run
`pnpm parity popover --update` and commit the new number. `--json` prints every trace with its result,
for agents picking the next gap.

## More than one primitive

An inventory is found by its file: `libs/brain/<dir>/parity/<name>-traces.md` makes `pnpm parity <name>`
work, with `baseline.json` next to it and the tests in `libs/brain/<dir>/src`, `libs/helm/<dir>/src` and
`apps/ui-e2e/src/<dir>`. Nothing is registered in the tool. `--all` runs every inventory, so
`pnpm parity --all --check` is what CI runs and `pnpm parity --all --update` records every baseline.

Tests that live under another name are added with `parity/specs.json`, a list of directories from the
repo root. The menu has one: its styled form and its browser tests are the dropdown menu's
(`libs/helm/dropdown-menu-next/src`, `apps/ui-e2e/src/dropdown-menu-next`).

The note in brackets after a title holds the layers and, after a semicolon, one status:

| Note                                       | Counts as                                                     |
| ------------------------------------------ | ------------------------------------------------------------- |
| no status, `covered`, `gap`                | done when every layer has a tagged test, else partial or open |
| `missing feature`                          | the same; open until we have the feature and a tagged test    |
| `shared root-70`, `shared popover:root-70` | done when that trace is done in its own component, else open  |
| `waits for the menu rewrite`               | waits; not in the total                                       |
| `react-only`, `not applicable`             | out; not in the total, counted in its own column              |
| `skipped upstream: <file>:<line>`          | skipped; not in the total, counted in its own column          |

A trace under `## Not applicable` is out as well, whatever its note says.

An out trace is not dropped: the map cell and the terminal table count it as `N react-only` or
`N not applicable` (a trace under `## Not applicable` counts as react-only when its note says so, else as
not applicable). Its note should say why, with the upstream `<file>:<line>` of the test:
`(browser; react-only: packages/react/test/portalConformanceTests.tsx:463, counts React commits)`.
A note without one is not an error yet; `pnpm parity <name> --report` (or `--all --report`) lists every
such trace, the terminal table prints their count, and `--json` has them under `out.unproven`.

## Tests upstream never runs

`skipped upstream` is for a test of an upstream library (Base UI, ng-primitives or the third-party library
shadcn builds on) that its own library never runs for the component: an `it.skip`, a `test.todo` without a
body, `describe.skip` or `skipIf` that is always true in the upstream CI, or a test of a
shared suite that the component's call does not register (an option it leaves out, or a branch of the
suite it never takes). The note names the line of that skip at the pinned commit, with its path from the
upstream repository root, and may add why after a comma:

```md
1. `menu-811` **stays open on an outside click** (browser; skipped upstream: packages/react/test/popupDismissConformanceTests.tsx:271, registered only when outsidePressEvent is false)
```

A `skipped upstream` note without a path that starts with `packages/` and names a `.ts`, `.tsx`, `.js`,
`.jsx` or `.mjs` file, then `:` and a line number, fails the run, and so does one on a 1.x trace or one of our own. Such a
trace is neither done nor in the total, but it is not dropped: the map and the terminal table show it
as `N skipped upstream` next to the library's count. A `shared` trace that points to it stays open.
A `react-only` or `not applicable` note, or the `## Not applicable` section, still wins over it.

A `shared` id without a component is looked up in the other inventories; if several have it, the popover
wins, otherwise write `shared <component>:<id>`. An id that exists nowhere fails the run. `covered`, `gap`
and `missing feature` do not change the score, the tags do; when a note and the tags disagree the tool
prints a warning (`drift` in `--json`).

## Only a test of the rewrite covers an upstream trace

A Base UI or ng-primitives trace is done only when a test of the rewrite carries its id. A test of the
rewrite is a spec file in a `-next` library (`libs/brain/<name>-next`, `libs/helm/<name>-next`,
`apps/ui-e2e/src/<name>-next`) or in `libs/brain/core`; every other spec file is a 1.x test, and its tags
score nothing for these traces, even when the inventory's test directories include it. Our own, 1.x and
third-party traces still count every tagged test.

A `shared` note on a Base UI or ng-primitives trace follows one step: the trace is done when the trace it
points to is covered by its own component's tests of the rewrite. It is not done when that trace is a
1.x trace, is closed by a `breaking` note, is itself `shared`, or is tagged only by 1.x tests. A `shared`
note on any other trace is done when the trace it points to is done, however that one is done.

## By upstream library

The score is also split by where a trace comes from, read from the id prefix. A traces file declares its
prefixes in list lines that start with the library and contain the word "ids":

```md
- Base UI `packages/react/src/preview-card`, commit c89b313. Ids `pc-<n>`.
- ng-primitives: ids `ngpc-<n>`.
```

A prefix that no line declares is ng-primitives when it starts with `ngp`, and our own otherwise. A line
that starts with `1.x` declares the prefixes of our own 1.x tests (see below).

A line that starts with `shadcn third-party lib` declares the prefixes of the third-party library shadcn
builds the component on (react-resizable-panels for the resizable). Those traces score in the map's
`shadcn third-party lib` column, after the library name from the roadmap row:

```md
- shadcn third-party lib react-resizable-panels 4.5.8, commit 119437b. Ids `rrp-<n>`.
```

## 1.x tests of a rewritten primitive

Every primitive gets rewritten. A rewrite (`popover-next` and the rest) replaces a 1.x primitive, and the
1.x tests go when the 1.x code goes. So that nothing they proved is lost by accident, the inventory lists
every 1.x test once, also before the rewrite starts (then every 1.x trace is open), under a `## 1.x` section with one `###` subsection per 1.x spec file, named by its path
from the repo root. The titles are the 1.x test titles, word for word:

```md
- 1.x tests of the popover, commit 3cdf121. Ids `old-pop-<n>`.

## 1.x

### libs/helm/popover/src/lib/hlm-popover.spec.ts

1. `old-pop-1` **should close on escape** (browser)
2. `old-pop-2` **should render the hlm-popover element** (browser; breaking popover-1x:root-element)
```

A 1.x trace is done when a test of the rewrite carries its id, or when its note says
`breaking <migration>:<row>`: an intended change from 1.x, with that row in
`libs/cli/src/generators/healthcheck/migrations/<migration>.json` saying what users do about it. An
ng-primitives trace may carry the same note, for an ng-primitives behaviour the 1.x primitive had and the
rewrite drops on purpose; the same row is required. A `breaking` note on any other trace, or one naming
no row, fails the run.

**Deleting 1.x code.** The run also fails when a 1.x spec file is gone while one of its traces is
still open. So a 1.x primitive can be deleted only once every one of its tests is covered by the
rewrite or is a written-down breaking change. A 1.x title its file no longer has prints a warning.

## The map

`pnpm parity --map` writes `PARITY.md` at the repo root: one row per primitive with its step, state and
the done/total count per upstream library. The rows come from `tools/parity/roadmap.json`
(`step`, `primitive`, `state`, optional `inventory`, `thirdParty`, `notes`, `notApplicable`); a row whose
inventory does not exist yet shows `unknown`, and a library listed in `notApplicable` (one that does not have
the primitive) shows `not applicable`. Two rows may score one inventory, each showing only its own columns: the
Toast row scores the Base UI and ng-primitives toast tests of the sonner inventory, and lists `1.x` and `own`
in `notApplicable` (`own` leaves out the own-traces note), while the Sonner row lists `Base UI` and
`ng-primitives`.

`PARITY.md` is not committed (`.gitignore` lists it): it changes with nearly every pull request, so a
committed copy made the open pull requests conflict with each other. Nothing has to be regenerated or
committed after a new test tag, baseline or traces file. `pnpm parity --map --check` renders the map,
prints it and writes no file; CI runs it and puts the table into the job summary of the `ratchet` job, so
the map of any run is readable on GitHub. It exits 1 when an inventory does not parse or score (the same
problems as `pnpm parity --all`) or when `tools/parity/roadmap.json` is missing, is not a JSON list, or has a
row without a `primitive` or a `state` text. It does not compare the numbers with anything: what stops a
count from getting worse is `pnpm parity --all --check` against each `parity/baseline.json`.

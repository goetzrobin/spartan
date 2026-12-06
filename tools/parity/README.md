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
| `react-only`, `not applicable`             | out; not in the total                                         |

A trace under `## Not applicable` is out as well, whatever its note says.

A `shared` id without a component is looked up in the other inventories; if several have it, the popover
wins, otherwise write `shared <component>:<id>`. An id that exists nowhere fails the run. `covered`, `gap`
and `missing feature` do not change the score, the tags do; when a note and the tags disagree the tool
prints a warning (`drift` in `--json`).

## By upstream library

The score is also split by where a trace comes from, read from the id prefix. A traces file declares its
prefixes in list lines that start with the library and contain the word "ids":

```md
- Base UI `packages/react/src/preview-card`, commit c89b313. Ids `pc-<n>`.
- ng-primitives: ids `ngpc-<n>`.
```

A prefix that no line declares is ng-primitives when it starts with `ngp`, and our own otherwise.

## The map

`pnpm parity --map` writes `PARITY.md` at the repo root: one row per primitive with its step, state and
the done/total count per upstream library. The rows come from `tools/parity/roadmap.json`
(`step`, `primitive`, `state`, optional `inventory`, `thirdParty`, `notes`, `notApplicable`); a row whose
inventory does not exist yet shows `unknown`, and a library listed in `notApplicable` (one that does not have
the primitive) shows `not applicable`. `pnpm parity --map --check` exits 1 when `PARITY.md` is stale, and CI runs it,
so regenerate the map in the same commit as a new test tag, baseline or traces file.

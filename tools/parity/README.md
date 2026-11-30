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

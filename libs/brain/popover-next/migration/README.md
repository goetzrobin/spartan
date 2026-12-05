# Popover: 1.x to 2.0

`popover-1x.json` lists everything a 1.x popover user can have written and what it becomes with the
new popover: each input, output, method, exported name, selector and data attribute.

Each row says how the change gets made:

- `nothing`: the code works unchanged.
- `script`: a mechanical rewrite. No codemod exists yet; these rows are the list one has to cover.
- `agent`: needs a decision or a rewrite. The row's `step` says what to do.

`to` is `null` when 2.0 has no direct counterpart. `lib` says whether a row applies to brain, helm
or both; `aliases` and `toAliases` hold the helm spelling where it differs.

The target entry points are `popover-next` for now. They change when the new popover takes over the
`popover` name.

`tools/migration/__tests__/popover-1x.test.mjs` fails when a 1.x input, output or export has no
row, or when a row points at a name 2.0 does not have. It reads the API data in
`apps/app/src/public/data/ui-api`, which is generated and not checked in, so generate it first:

    pnpm nx run tools:generate-ui-docs
    node --test 'tools/migration/__tests__/*.test.mjs'

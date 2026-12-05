# Popover: 1.x to 2.0

`popover-1x.json` lists everything a 1.x popover user can have written and what it becomes with the
new popover: each input, output, method, exported name, selector and data attribute.

Each row says how the change gets made:

- `nothing`: the code works unchanged.
- `script`: a mechanical rewrite. The `Popover 2.0` health check makes it where the code is unambiguous
  and reports it otherwise.
- `agent`: needs a decision or a rewrite. The row's `step` says what to do, and the health check prints
  it next to the file and line.

`to` is `null` when 2.0 has no direct counterpart. `lib` says whether a row applies to brain, helm
or both; `aliases` and `toAliases` hold the helm spelling where it differs.

The target entry points are `popover-next` for now. They change when the new popover takes over the
`popover` name.

`tools/migration/__tests__/popover-1x.test.mjs` fails when a 1.x input, output or export has no
row, or when a row points at a name 2.0 does not have. It reads the API data in
`apps/app/src/public/data/ui-api`, which is generated and not checked in, so generate it first:

    pnpm nx run app:generate-ui-docs
    node --test 'tools/migration/__tests__/*.test.mjs'

The health check in `../healthchecks/popover-2.ts` reads this file. Its spec fails when a `script` or
`agent` row has no detection, so a new row needs one.

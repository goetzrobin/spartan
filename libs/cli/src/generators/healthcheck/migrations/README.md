# Popover: 1.x to 2.0

`popover-1x.json` lists everything a 1.x popover user can have written and what it becomes with the
new popover: each input, output, method, exported name, selector and data attribute.

Each row says how the change gets made:

- `nothing`: the code works unchanged.
- `script`: a mechanical rewrite. The `Popover 2.0` health check makes it where the code is unambiguous
  and reports it otherwise.
- `agent`: needs a decision or a rewrite. The row's `step` says what to do, and the health check prints
  it next to the file and line.
- `notice`: the code compiles unchanged, but a behaviour changes on purpose to match Base UI. The
  `note` says what changes. A `behaviour` row describes the 1.x and 2.0 behaviour in `from` and `to`.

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

## The other overlay primitives

`tooltip-1x.json`, `dialog-1x.json`, `dropdown-menu-1x.json` and `navigation-menu-1x.json` hold only
the intended changes that a 1.x test points at (`breaking <file>:<row>` in the rewrite's parity
inventory, see `tools/parity/README.md`). They are not full maps of the 1.x API yet, and no health
check reads them.

`resizable-1x.json` is different: it lists every intended change from 1.x to resizable-next. Four
rows are pointed at by a 1.x test (`keyboard-step`, `enter-collapses-primary`,
`layout-numbers-rounded`, `numeric-size-pixels`); the others record changes that no 1.x test covers.
The health check in `../healthchecks/resizable-2.ts` (and the `migrate-resizable-sizes` generator)
reads its `numeric-size-pixels` row; no health check covers the other rows yet.

`avatar-1x.json` lists every intended change from 1.x to avatar-next. One row is pointed at by a 1.x
test (`no-source-status`); the others record changes that no 1.x test covers. No health check reads it
yet.

`progress-1x.json` is like `resizable-1x.json`: it lists every intended change from 1.x to progress-next.
Four rows are pointed at by a 1.x test (`out-of-range-clamps`, `negative-max`, `indeterminate-valuetext`,
`indeterminate-indicator-width`); the others record changes that no 1.x test covers, and what stays the
same. No health check reads it yet.
`layout-numbers-rounded`); the others record changes that no 1.x test covers. No health check reads
it yet.

`separator-1x.json` lists every intended change from 1.x to separator-next. No 1.x test points at a
row; no health check reads it yet.

`toggle-1x.json` lists every intended change from 1.x to toggle-next. One row is pointed at from the
rewrite's inventory (`generated-ids`, by the note of `old-tgl-4`, whose ported test still covers it);
no health check reads it yet.
`collapsible-1x.json` lists every intended change from 1.x to collapsible-next. One row is pointed at
by 1.x tests (`aria-controls-while-open`); the others record changes that no 1.x test covers. No
health check reads it yet.
`switch-1x.json` lists every intended change from the 1.x switch to switch-next. No 1.x test is closed
by a row alone: each 1.x test has a port in the rewrite, and where a port asserts a changed attribute
the trace names the row (`libs/brain/switch-next/parity/switch-next-traces.md`). No health check reads
it yet.
`tabs-1x.json` lists every intended change from the 1.x tabs to tabs-next. Two rows are pointed at by
1.x tests (`disabled-tab-focusable`, `activation-mode-default`); the others record changes that no 1.x
test is closed by, and where a ported 1.x test asserts a changed attribute or needs a changed template
the trace names the row (`libs/brain/tabs-next/parity/tabs-next-traces.md`).
The health check in `../healthchecks/tabs-2.ts` (and the `migrate-tabs-activation` generator) reads its
`activation-mode-default` row: the new tabs select on Enter or Space, as Base UI, where 1.x selected
the tab that received focus. It writes `activationMode="automatic"` on every `brnTabs`, `hlmTabs` and
`hlm-tabs` that says nothing about activation, in inline and external templates, so migrated tabs
behave as before. Tabs that set `activationMode`, or whose list sets `activateOnFocus`, are left
alone. Like the resizable one it runs once `@spartan-ng/brain` is 2.0 or later, and before that only
on files that import `tabs-next`. No health check covers the other rows yet.

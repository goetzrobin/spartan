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
reads its `numeric-size-pixels` row; no health check covers the other rows yet. It runs once per
workspace, see "Rewrites that run once" below.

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
`toggle-group-1x.json` lists every intended change from the 1.x toggle group to toggle-group-next. One row
is pointed at by 1.x tests (`roving-focus`, by the five keyboard walks of the 1.x e2e specs, which reached
every item with Tab); the others record changes whose 1.x tests have a port in the rewrite. No health
check reads it yet.
`collapsible-1x.json` lists every intended change from 1.x to collapsible-next. One row is pointed at
by 1.x tests (`aria-controls-while-open`); the others record changes that no 1.x test covers. No
health check reads it yet.
`switch-1x.json` lists every intended change from the 1.x switch to switch-next. No 1.x test is closed
by a row alone: each 1.x test has a port in the rewrite, and where a port asserts a changed attribute
the trace names the row (`libs/brain/switch-next/parity/switch-next-traces.md`). No health check reads
it yet.

## Anchored popups get a positioner (the `-next` overlays)

For users of the `-next` brain directives and of helm `-next` overlays.

The portal (`*brnPopoverPortal` and every family portal built on it) now wraps an anchored popup in a
positioner element it creates, as Base UI's Positioner part does:

    container (body or your portal container)
    └─ <brn-popover-positioner data-brn-popover-positioner role="presentation">   ← placed and moved
       └─ your content (brnPopoverContent, brnTooltipContent, …)   ← the popup

Anchored popups are popover, tooltip, hover card, menu, context menu, menubar and navigation menu.
Modal surfaces (dialog, alert dialog, sheet, drawer) have no positioner.

Your markup does not change. What changes:

- **Position styling belongs on the positioner.** The positioner is `position: fixed` at `left: 0;
top: 0` and is moved with `transform: translate(…)` (`left`/`top` for the navigation menu and for a
  popover with a viewport). `z-index`, `data-anchor-hidden:*` rules and transitions of the position go
  on it: a `z-index` on the popup no longer competes with the page, because the positioner is its
  stacking context. Give the class through the content's `positionerClass` input (on
  `brnPopoverContent`, `brnTooltipContent`, `brnHoverCardContent`, `brnMenuContent` and
  `brnNavigationMenuPopup`), or provide a default with `provideBrnPopoverPositionerClass(...)`
  (`BRN_POPOVER_POSITIONER_CLASS`) on the content element. Helm content parts provide `z-50` and the
  `data-anchor-hidden:*` rules, and the navigation menu popup its position transition; the helm
  popups keep `z-50` as well, as shadcn's do.
- **Attributes and CSS variables moved.** The positioner carries `data-side`, `data-align`,
  `data-anchor-hidden`, `data-open`/`data-closed`, `data-instant`, `--transform-origin`,
  `--available-width/height`, `--anchor-width/height` (the variables inherit, so
  `origin-(--transform-origin)` and `max-h-(--available-height)` on the popup keep working). It has
  `pointer-events: none` while the popup is not open, and `hidden` when a kept-mounted popup is closed.
  The popup keeps `data-open`/`data-closed`, `data-starting-style`/`data-ending-style`, `data-instant`
  and `data-side`/`data-align`. A test or script that read `style.left`, `data-anchor-hidden` or
  `--anchor-width` from the content reads them from `content.parentElement` now.
- **The positioner lays its popup out as a block.** While the popup is shown the positioner is
  `display: grid`, so an inline popup (`<span brnTooltipContent>`, or `display: inline-flex` as in
  helm's and shadcn's tooltip) is blockified and sits on no line box: the positioner is exactly the
  popup's box. Base UI's Positioner is a plain block, where a popup shorter than the inherited line
  height leaves a gap below it. A kept-mounted closed positioner drops the grid and is `hidden`.
- **Margins stay inside the popup.** As a grid item the popup starts its own formatting context, so the
  top margin of its first child does not collapse through the popup into the positioner.
- **Content must be rendered by its own portal.** A content outside its popover's portal template
  throws, as Base UI's Positioner and Popup do, for example "BrnTooltip: brnTooltipContent must be
  placed inside an element with *brnTooltipPortal."
- Outside-press and the touch scroll lock measure the positioner, as Base UI does.
- **No portal content on the server.** As with Base UI's portal, a popup is not rendered on the server
  (a `defaultOpen` popover's trigger is, with `aria-expanded="true"`); the browser shows the popup
  once the page has hydrated. This also fixes a `defaultOpen` popover breaking hydration.

A popup's shrink-to-fit width no longer depends on where it is placed, so a tooltip that switches to a
longer text near the right edge of the page reaches its final size in the first frame instead of
creeping 5px per frame.

1.x users are not affected beyond the 2.0 move itself: the 1.x overlays were positioned by the CDK
overlay pane, never by the content, so the `*-1x.json` maps need no row for this.
`accordion-1x.json` lists every intended change from the 1.x accordion to accordion-next. One row is
pointed at by 1.x tests (`arrow-keys`, by `old-acc-20` and `old-acc-21`); the others record changes that no
1.x test covers, and what stays the same. No health check reads it yet.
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
`radio-group-1x.json` lists every intended change from the 1.x radio group to radio-group-next. No 1.x
test is closed by a row alone: each 1.x test has a port in the rewrite, and where a port asserts a
changed behaviour the trace names the row
(`libs/brain/radio-group-next/parity/radio-group-next-traces.md`). No health check reads it yet.
alone. Like the resizable one it runs once per workspace, see "Rewrites that run once" below. No
alone. A component or directive that applies `BrnTabs` or `HlmTabs` through `hostDirectives`
(`healthchecks/tabs-wrappers.ts`) is a tabs root too: when the entry exposes `activationMode`, under
its own name or an alias, the wrapper's selector is rewritten wherever it is used, with the exposed
name; when it does not, the wrapper is reported with row `activation-mode-host-directive`, which
needs a manual step, and the record below is held back while such a wrapper is left. Wrappers are
found by reading the decorator's text and followed by class name, a wrapper of a wrapper included. Like the resizable one it runs once per workspace, see "Rewrites that run once" below. No
health check covers the other rows yet.

`sheet-1x.json` lists every intended change from the 1.x sheet to sheet-next. No 1.x test is closed by a
row alone: each 1.x test has a port in the rewrite, and where a port asserts a changed attribute or needs
a changed template the trace names the row (`libs/brain/sheet-next/parity/sheet-traces.md`).
The health check in `../healthchecks/sheet-2.ts` (and the `migrate-sheet-side` generator) reads three
rows. `side-on-content`: the new sheet takes `side` on its content, as shadcn's `SheetContent`, so it
moves `side` or `[side]` from `hlm-sheet`, `brn-sheet`, `brnSheet` or `hlmSheet` to the content of that
sheet when that sheet has exactly one content inside its root element and the content names no side.
`default-side`: the new sheet opens on the right where 1.x opened at the top, so it writes `side="top"`
on the content of a sheet that names no side, unless a trigger of that sheet names one (it opened there
in 1.x). A sheet it cannot read in one way only (no content or several in the template) is reported and
left alone. `trigger-side`: a `side` on a trigger is reported with its step and left for a person. Like
the tabs one it runs once per workspace, see "Rewrites that run once" below. No health check covers the
other rows yet.

## Rewrites that run once

The resizable sizes, the tabs activation mode and the sheet side are different from every other row:
what 1.x code looks like is also valid 2.0 code, with another meaning (`[defaultSize]="30"` is 30
pixels, a bare `<hlm-tabs>` is manual, a sheet that names no side opens on the right). A template cannot say which it is, so whether the rewrite still has to run
is recorded in the workspace: `components.json` lists it under `appliedMigrations`
(`"resizable-sizes"`, `"sheet-side"`, `"tabs-activation"`, `"field-forms"`).
`libs/cli/src/utils/applied-migrations.ts` reads and writes the record; `../utils/rewrite-files.ts`
applies it for these health checks.

- A workspace that starts on 2.0 gets every entry when the CLI creates its `components.json`
  (`@spartan-ng/brain` 2.0 or later is installed, or none is installed yet and the CLI is 2.0 or
  later). The health checks skip it: nothing is flagged and nothing is rewritten.
- A workspace that comes from 1.x has a `components.json` without the entry, or none. Once its
  `@spartan-ng/brain` is 2.0 or later the health check flags the 1.x code and its fix rewrites it;
  the entry is written when nothing is left to do (also when there was nothing to do), creating a
  `components.json` that holds only the record if there is none. After that the health check skips
  the workspace, so code written later is taken as written for 2.0.
- Before 2.0 only the files whose component imports the `-next` entry point are handled, file by
  file, and nothing is recorded: the rest of the workspace is still 1.x.
- `migrate-resizable-sizes`, `migrate-tabs-activation`, `migrate-sheet-side` and `migrate-field-forms`
  run when called by hand, whatever the record says, and write it too.
- The sheet check also reports what it cannot write (a side on a trigger, a sheet whose content is
  not in the template). Those count as left to do: the entry is written by the health check only
  once none is left, or by `migrate-sheet-side` run by hand, which is how a person says the rest is
  dealt with.

A workspace on 2.0 that has no `components.json` and no record counts as coming from 1.x: there is
nothing that says otherwise.

`field-1x.json`, `forms-1x.json`, `label-1x.json` and `input-1x.json` list every intended change from the
1.x field, forms, label and input libraries to `field-next`, `input-next` and the helm `label-next`.
`@spartan-ng/brain/forms` and `@spartan-ng/brain/label` have no rewrite of their own: the error state
matcher and the state trackers became the field model and its forms adapters, and the label is the field's
label part.

The health check in `../healthchecks/field-2.ts` (and the `migrate-field-forms` generator) reads their
`script` rows and reports each finding with its row, as `[field-1x:entry-points]`:

- `field-1x:entry-points`, `label-1x:entry-points`, `input-1x:entry-points`, `forms-1x:entry-point`: an
  import of `@spartan-ng/brain/field`, `/label` or `/input`, or of the helm `field`, `label` or `input`
  (under the workspace's import alias), moves to its `-next` entry point. `BrnLabel` and
  `BrnLabelImports` become `BrnFieldLabel` from `field-next`, renamed where they are used. An import moves
  whole or not at all: one that also imports a name with no counterpart (`BrnFieldControl`,
  `BrnFieldA11yService`, `BrnLabelable`, a spread `...BrnLabelImports`) is left, and each such name is
  reported with the `step` of its agent row. The forms import keeps the names it cannot move
  (`ErrorStateMatcher` and a custom matcher's `provideErrorStateMatcher`, which keep working and are only a
  warning; the state trackers and `ControlState`, reported with their step) and loses the rest.
- `forms-1x:value-accessor-types`: `ChangeFn` and `TouchFn` become `BrnFormControlChangeFn` and
  `BrnFormControlTouchFn` from `form-control-next`.
- `field-1x:show-on-dirty` and `forms-1x:show-on-dirty`: `provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher)`
  becomes `provideBrnFieldConfig({ validationMode: 'onChange' })`; the imports that are no longer used go.
  `ShowOnDirtyErrorStateMatcher` used any other way is reported.
- `field-1x:brn-field-control-described-by`: `BrnFieldControlDescribedBy` is removed from `hostDirectives`
  and `imports`, with its import. Used any other way, or in a file that keeps the 1.x field import, it is
  reported.
- `label-1x:selector`: the `brnLabel` attribute becomes `brnFieldLabel`, in inline and external templates,
  unless the component keeps the 1.x label import.
- `field-1x:error-timing`: when a file imports `@spartan-ng/brain/field`, `@spartan-ng/brain/forms` or the
  helm `field`, `provideBrnFieldConfig({ validationMode: 'onBlur' })` is added once to the providers of
  each application config (an `ApplicationConfig` object, or the providers given to `bootstrapApplication`;
  `*.server.ts` files are left), unless they provide a field config or `ShowOnDirtyErrorStateMatcher`
  already. Providers that are not an array are reported; no application config at all is a warning.

The helm libraries in the components path of `components.json` are left alone: they are generated code
of their own version. The rewrite runs once, as the resizable and tabs ones do (recorded as
`field-forms`): a field with no validation mode in the application config is valid 2.0 code with
another timing.

## The docs page

The "Migrating to 2.0" page of the docs app (`/documentation/migrating-to-2`) shows every row of every
`*-1x.json` map, one table per primitive. Its rows are not written by hand:
`tools/migration/migration-docs.mjs` reads the maps and writes
`apps/app/src/app/pages/(documentation)/documentation/(ui)/migrating-to-2.data.ts`, which the page
imports. After changing a map, run

    pnpm migration-docs

and commit the data file. `pnpm migration-docs --check` fails when the file is stale; CI runs it. The
script also fails on a row it cannot show faithfully (an unknown `by`, a field it does not know), so a
new field is added to the script and the page on purpose. A primitive says which health checks read
its map: the script finds them by their import of the map.

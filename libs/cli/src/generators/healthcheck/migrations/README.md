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

## Hover card, dropdown menu, context menu and menubar

`hover-card-1x.json`, `dropdown-menu-1x.json`, `context-menu-1x.json` and `menubar-1x.json` are full maps too.
`tools/migration/__tests__/overlays-1x.test.mjs` checks them as `popover-1x.test.mjs` checks the popover.

`../healthchecks/hover-card-2.ts` renames the delays, moves `align` and `sideOffset` from the trigger to its
hover card, and renames the config where it holds only delays. It reports the rest with its step. An input
stays on the trigger when the hover card has several triggers, has the input already, or when a bound value
can read a variable that the template declares between the two.

A 1.x menu is a trigger and a `<ng-template>` with dropdown menu parts, and all of it moves at once: see the
`template-to-parts` examples. `../healthchecks/menus-2.ts` rewrites one shape of a dropdown menu: a button that opens a
template right beside it, which nothing else uses, with plain items only (`../utils/menu-rewrite.ts`). It reports every
other one. A label without a group is reported in 1.x and in 2.0 markup, because the 2.0 menu throws for it. The check follows the template
reference of the trigger and of each submenu trigger, so it knows which of the three menus a part is in.
A `<hlm-dropdown-menu>` or `<hlm-dropdown-menu-sub>` that no trigger of its file opens is reported one time,
with the names of all three menus, because the file does not say which menu opens it. The attributes
`hlmDropdownMenu` and `hlmDropdownMenuSub` are not reported there: they are the roots of 2.0 too.

The three menus had the same parts in 1.x, so they share most rows. The text of a shared row is in
`tools/migration/menu-rows.json`, with `%Name%`, `%menu%` and `%root%` for the names of each menu.
`pnpm migration-docs` writes it into the three maps. Change a shared row there: a change in a map is
overwritten, and `pnpm migration-docs --check` fails. A row that one menu has for itself stays in its map.

## The other overlay primitives

The health check in `../healthchecks/tooltip-2.ts` reads `tooltip-1x.json`. A 1.x tooltip is an attribute
with a text or a template; `hlmTooltip` alone is the root of 2.0. It rewrites the helm tooltips that surely hold a text
(`../utils/tooltip-text.ts`) on an element that keeps working (`../utils/tooltip-rewrite.ts`), and reports the others.
`../healthchecks/removed-names-2.ts` reports names of dialog, sheet, tabs, collapsible, toggle, toggle group, combobox and
select that 2.0 does not have and no other check reports.

`tooltip-1x.json`, `dialog-1x.json` and `navigation-menu-1x.json` hold
the intended changes that a 1.x test points at (`breaking <file>:<row>` in the rewrite's parity
inventory, see `tools/parity/README.md`) and the changes of their config providers. They are not full maps of the 1.x API yet, and no health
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

`combobox-1x.json` holds the intended changes that a 1.x combobox test points at (`enter-does-not-open`,
`tab-not-prevented`, `close-on-trigger-click-removed`), every key of the 1.x config, the helm parts and inputs
that no longer compile, and every name that 1.x brain exports and 2.0 does not. It is not a full map of the 1.x
API yet. `Names 2.0 does not have` reports its inputs, parts, config keys and type arguments, and no other row.

`autocomplete-1x.json` lists the known intended changes from 1.x to autocomplete-next. No 1.x test is closed
by a row: each 1.x test has a port in the rewrite. It is not a full map of the 1.x API yet, and no health
check reads it.

`separator-1x.json` lists every intended change from 1.x to separator-next. No 1.x test points at a
row; no health check reads it yet.

`scroll-area-1x.json` lists every intended change from the 1.x helm scroll area (ngx-scrollbar) to
scroll-area-next. 1.x has no tests; the own traces `ng-sa-1` and `ng-sa-2` of the rewrite's inventory name
`scrollbars-on-hover` and `thumb-track-variables` in their notes. No health check reads it yet.

`toggle-1x.json` lists every intended change from 1.x to toggle-next. One row is pointed at from the
rewrite's inventory (`generated-ids`, by the note of `old-tgl-4`, whose ported test still covers it).
`Names 2.0 does not have` reads two rows, `state-input` and `state-change-output`.
`toggle-group-1x.json` lists every intended change from the 1.x toggle group to toggle-group-next. One row
is pointed at by 1.x tests (`roving-focus`, by the five keyboard walks of the 1.x e2e specs, which reached
every item with Tab); the others record changes whose 1.x tests have a port in the rewrite. `Names 2.0
does not have` reads two rows, `type-input` and `change-output`.
`collapsible-1x.json` lists every intended change from 1.x to collapsible-next. One row is pointed at
by 1.x tests (`aria-controls-while-open`); the others record changes that no 1.x test covers. `Names
2.0 does not have` reads one row, `open-inputs`.
`switch-1x.json` lists every intended change from the 1.x switch to switch-next. No 1.x test is closed
by a row alone: each 1.x test has a port in the rewrite, and where a port asserts a changed attribute
the trace names the row (`libs/brain/switch-next/parity/switch-next-traces.md`). No health check reads
it yet.
`slider-1x.json` lists every intended change from the 1.x slider to slider-next. Three rows close
1.x tests alone (`aria-label-thumb`, `positional-labels`, `draggable-range`); the other 1.x tests have
ports in the rewrite (`libs/brain/slider-next/parity/slider-next-traces.md`). No health check reads it yet.
`pagination-1x.json` lists every intended change from the 1.x pagination (helm only) to pagination-next.
One row is pointed at by 1.x tests (`edges-disabled`, by the four numbered pagination tests that asserted
Previous or Next was removed at an end; their ports assert it is disabled); the others record changes
whose 1.x tests have a port in the rewrite, or that no 1.x test covers. No health check reads it yet.

`button-1x.json` lists every intended change from the 1.x button to button-next. No 1.x test is closed by
a row alone: each 1.x test has a port in the rewrite, and where a port asserts a changed attribute the trace
names the row (`data-disabled-empty`, in `libs/brain/button-next/parity/button-traces.md`). No health check
reads it yet.

`carousel-1x.json` lists every intended change from the 1.x carousel (helm only, on embla-carousel-angular)
to carousel-next (helm only, on embla-carousel). No 1.x test is closed by a row alone: each 1.x test has a
port in the rewrite (`libs/brain/carousel/parity/carousel-traces.md`). No health check reads it yet.

`date-picker-1x.json` lists every input, output, part and behaviour of the 1.x single date picker that changes in
date-picker-next. The multiple, range and month-year pickers are not in it yet, and no health check reads it yet.

`calendar-1x.json` holds the behaviour changes from the 1.x calendar to calendar-next that the owner
accepted. It is not a full map of the 1.x API yet. No 1.x test is closed by a row alone: where a port
asserts a changed behaviour the trace names the row (`calendar-nav-aria-disabled`, in
`libs/brain/date-picker/parity/date-picker-traces.md`). No health check reads it yet.

`message-scroller-1x.json` lists the intended changes from the 1.x message scroller to message-scroller-next
that the owner asked rows for. No 1.x test is closed by a row alone. No health check reads it yet.

`questionnaire-1x.json` lists the intended changes from the 1.x questionnaire to questionnaire-next that
the owner asked rows for. No 1.x test is closed by a row alone: each 1.x test has a port in the rewrite
(`libs/brain/questionnaire-next/parity/questionnaire-traces.md`). No health check reads it yet.

## The brain content parts are Popup and Panel

Brain names its parts as Base UI does; helm keeps the Content names of shadcn. The health check in
`../healthchecks/brain-parts-2.ts` writes the new names in templates and TypeScript, on brain 2.0 and
before that in the files that import the `-next` entry point of the library. In 1.x the popover, dialog,
alert dialog, sheet and hover card content was a template (`*brnDialogContent`): it becomes the portal with
the popup on one element. A `<ng-template brnDialogContent>` and a `class:` in the microsyntax are
reported, because they need an element or a class of your own. It also moves the value of a tabs trigger and
content to `value`. Its rows are `content-structural` (popover, hover card), `content-part` (dialog, accordion,
collapsible, tabs), `brain-content-portal` (sheet) and `trigger-value` (tabs).
A `*brnSheetContent` that becomes a popup also gets the side the sheet had in 1.x.
A content on its helm part (`hlmPopoverContent`, and for the popover also the autocomplete, combobox and select
content) gets `*hlmXPortal`, and its component the helm import. On 2.0 the older `*brnXContent` to `*hlmXPortal`
check leaves these overlays to this one.
What has no certain rewrite is reported with its step and stays as it is: an overlay class in `hostDirectives`, a query, a type, an export or a call, a re-export, a
namespace or dynamic import, a selector in a string or a style sheet, and a helm content whose component gets its
parts from another file. `export * from` a brain library is not reported.
The older checks that move the brain dialog, alert dialog, popover and sheet triggers and the brain collapsible
to helm leave a component alone on brain 2.0 when it imports the brain library and no helm part of it.

## Anchored popups get a positioner (the `-next` overlays)

For users of the `-next` brain directives and of helm `-next` overlays.

The portal (`*brnPopoverPortal` and every family portal built on it) now wraps an anchored popup in a
positioner element it creates, as Base UI's Positioner part does:

    container (body or your portal container)
    └─ <brn-popover-positioner data-brn-popover-positioner role="presentation">   ← placed and moved
       └─ your content (brnPopoverPopup, brnTooltipPopup, …)   ← the popup

Anchored popups are popover, tooltip, hover card, menu, context menu, menubar and navigation menu.
Modal surfaces (dialog, alert dialog, sheet, drawer) have no positioner.

Your markup does not change. What changes:

- **Position styling belongs on the positioner.** The positioner is `position: fixed` at `left: 0;
top: 0` and is moved with `transform: translate(…)` (`left`/`top` for the navigation menu and for a
  popover with a viewport). `z-index`, `data-anchor-hidden:*` rules and transitions of the position go
  on it: a `z-index` on the popup no longer competes with the page, because the positioner is its
  stacking context. Give the class through the content's `positionerClass` input (on
  `brnPopoverPopup`, `brnTooltipPopup`, `brnHoverCardPopup`, `brnMenuPopup` and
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
  `display: grid`, so an inline popup (`<span brnTooltipPopup>`, or `display: inline-flex` as in
  helm's and shadcn's tooltip) is blockified and sits on no line box: the positioner is exactly the
  popup's box. Base UI's Positioner is a plain block, where a popup shorter than the inherited line
  height leaves a gap below it. A kept-mounted closed positioner drops the grid and is `hidden`.
- **Margins stay inside the popup.** As a grid item the popup starts its own formatting context, so the
  top margin of its first child does not collapse through the popup into the positioner.
- **Content must be rendered by its own portal.** A content outside its popover's portal template
  throws, as Base UI's Positioner and Popup do, for example "BrnTooltip: brnTooltipPopup must be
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
1.x test covers, and what stays the same.
The health check in `../healthchecks/accordion-2.ts` (and the `migrate-accordion-arrow-keys` generator)
reads its `arrow-keys` row: the new accordion has no arrow keys, as Base UI, where 1.x moved focus
between the triggers with the arrow keys, Home, End, PageUp and PageDown. It writes
`arrowKeyNavigation` (an input of ours, Base UI has none) on every `brnAccordion`, `hlmAccordion`,
`hlm-accordion` and `brn-accordion` that does not set or bind it, in inline and external templates, so
migrated accordions behave as before. Like the tabs one it runs once per workspace, see "Rewrites that
run once" below. The check for the brain part names reads `content-part`, see "The brain content parts are
Popup and Panel" above.
The health check in `../healthchecks/button-type-2.ts` (and the `migrate-button-type` generator) does what the
`type-button` row of `button-1x.json` asks for. A 1.x button set no type, so in a form it submitted; the button of
2.0 has the type button. It writes `type="submit"` on every `hlmBtn` and `brnButton` button without a type that is
in a form of the same template or names one with `form`, unless a part on it set the type button in 1.x. A close
button and a button in a template that can be shown outside of the form are reported. A button in a component used
inside another template's form is not seen. Like the accordion one it runs once per workspace. A plain button with a
tooltip or a close part changed the same way, and is handled as one with `hlmBtn`.
`tabs-1x.json` lists every intended change from the 1.x tabs to tabs-next. Two rows are pointed at by
1.x tests (`disabled-tab-focusable`, `activation-mode-default`); the others record changes that no 1.x
test is closed by, and where a ported 1.x test asserts a changed attribute or needs a changed template
the trace names the row (`libs/brain/tabs-next/parity/tabs-next-traces.md`).
The health check in `../healthchecks/tabs-2.ts` (and the `migrate-tabs-activation` generator) reads its
`activation-mode-default` row: the new tabs select on Enter or Space, as Base UI, where 1.x selected
the tab that received focus. The 2.0 input is
`activateOnFocus` on the list. It writes `activateOnFocus` on every list whose tabs are automatic (the 1.x
default), `[activateOnFocus]="false"` where they are manual, and removes `activationMode` from the tabs, in
inline and external templates. A list that sets `activateOnFocus` keeps it. The tabs of a list are the
nearest ones it is written in, in the same template. A bound mode, a mode without a list and a list that is not
inside its tabs in the same template are reported. Templates in stories and in test `render(...)` calls are not
read. Like the resizable one it runs once `@spartan-ng/brain` is 2.0 or later, and before that only
on files that import `tabs-next`. The check for the brain part names reads `content-part` and `trigger-value`.
`radio-group-1x.json` lists every intended change from the 1.x radio group to radio-group-next. No 1.x
test is closed by a row alone: each 1.x test has a port in the rewrite, and where a port asserts a
changed behaviour the trace names the row
(`libs/brain/radio-group-next/parity/radio-group-next-traces.md`). No health check reads it yet.
alone. Like the resizable one it runs once per workspace, see "Rewrites that run once" below. No
alone. A component or directive that applies `BrnTabs` or `HlmTabs` through `hostDirectives`
(`healthchecks/tabs-wrappers.ts`) is a tabs root too, and one that applies a tabs list is a list: its
usages get the name the entry exposes `activateOnFocus` under. An entry that exposes `activationMode`, or
a list entry that hides `activateOnFocus`, is reported with row `activation-mode-host-directive`, which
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

## data-state

Accordion, collapsible, checkbox, switch, radio group, toggle, toggle group, tabs and progress set no
`data-state` in 2.0, as Base UI. Each of their maps has a `data-state` row (`by: agent`) with the
attribute that replaces each value. The health check in `../healthchecks/data-state-2.ts` runs once
`@spartan-ng/brain` is 2.0 or later and reports, as a warning with its file and line, every Tailwind
`data-[state=...]` variant and every `[data-state...]` selector in `.ts`, `.html`, `.css` and `.scss`
files that are not helm copies. It cannot tell which component an attribute styles, so it changes
nothing.

## Rewrites that run once

The resizable sizes, the tabs activation mode, the sheet side, the accordion arrow keys and the
field error timing are different from every other row: what 1.x code looks like is also valid 2.0
code, with another meaning (`[defaultSize]="30"` is 30 pixels, a bare `<hlm-tabs>` is manual, a sheet
that names no side opens on the right, a bare `<hlm-accordion>` has no arrow keys, a field without a
validation mode in its application config shows errors at another time). A template cannot say which
it is, so the workspace records it in `components.json`. `libs/cli/src/utils/applied-migrations.ts`
reads and writes the record; `../utils/rewrite-files.ts` (`isRewriteSettled`) applies it for every
rewrite health check, and a new one gets the same behaviour by going through it.

- A workspace that starts on 2.0 gets `"startedOn": "2"` (the major version) when the CLI creates its
  `components.json`. It is one fact, not a list of rewrites, so a rewrite added in a later release
  skips the workspace too. Every 1.x-to-2.0 rewrite check skips it: nothing is flagged and nothing is
  rewritten. The other health checks run as before. When in doubt the marker is not written: a missing
  marker shows as a finding the user can decline, a wrong one leaves 1.x code unmigrated without a
  word. It is written only when all of these hold:
  - the `@spartan-ng/brain` installed at the workspace root (`node_modules/@spartan-ng/brain`) is 2.0
    or later; when none is installed, the root package.json's range is semver and 2.0 or later; when
    brain is declared in no package.json at all, the CLI is 2.0 or later. Brain declared with a range
    that is not semver (`catalog:`, `workspace:*`, `latest`, a git url, an npm alias), or only in a
    nested package.json, and not installed: no marker.
  - `components.json` holds nothing the CLI records (`appliedMigrations`, `helmFiles`): a health check
    ran on the workspace before it had settings, so it came from 1.x.
  - no helm file of the project is a 1.x helm file: one in `helm/released-helm-files.json` that this
    CLI does not generate in any style (`hasHelmOfEarlierRelease`).
- A workspace that comes from 1.x has no `startedOn` (or a `components.json` without it, or none). Once
  its `@spartan-ng/brain` is 2.0 or later the health check flags the 1.x code and its fix rewrites it;
  the rewrite is listed under `appliedMigrations` (`"accordion-arrow-keys"`, `"button-type"`, `"field-forms"`,
  `"resizable-sizes"`, `"sheet-side"`, `"tabs-activation"`) when nothing is left to do (also when there was nothing to do),
  creating a `components.json` that holds only the record if there is none. After that the health check
  skips the workspace for that rewrite, so code written later is taken as written for 2.0.
- A `components.json` that an earlier 2.0 prerelease of the CLI created holds a list under
  `appliedMigrations` instead of the marker. It is read as before: a rewrite it names is skipped, one it
  does not name runs once.
- Before 2.0 only the files whose component imports the `-next` entry point are handled, file by
  file, and nothing is recorded: the rest of the workspace is still 1.x.
- The sheet check also reports what it cannot write (a side on a trigger, a sheet whose content is
  not in the template). Those count as left to do: the entry is written by the health check only
  once none is left, or by `migrate-sheet-side` run by hand, which is how a person says the rest is
  dealt with.
- `migrate-resizable-sizes`, `migrate-tabs-activation`, `migrate-sheet-side`,
  `migrate-accordion-arrow-keys`, `migrate-button-type` and `migrate-field-forms` run when called by hand, whatever the record says, and add their
  entry to `appliedMigrations`.

A workspace on 2.0 that has no `components.json` and no record counts as coming from 1.x: there is
nothing that says otherwise.

`field-1x.json`, `forms-1x.json`, `label-1x.json`, `input-1x.json` and `textarea-1x.json` list every
intended change from the 1.x field, forms, label, input and textarea libraries to `field-next`,
`input-next`, `textarea-next` and the helm `label-next`.
`@spartan-ng/brain/forms` and `@spartan-ng/brain/label` have no rewrite of their own: the error state
matcher and the state trackers became the field model and its forms adapters, and the label is the field's
label part.

The health check in `../healthchecks/field-2.ts` (and the `migrate-field-forms` generator) reads their
`script` rows and reports each finding with its row, as `[field-1x:entry-points]`:

- `field-1x:entry-points`, `label-1x:entry-points`, `input-1x:entry-points`, `textarea-1x:entry-points`,
  `forms-1x:entry-point`: an import of `@spartan-ng/brain/field`, `/label`, `/input` or `/textarea`, or of the
  helm `field`, `label`, `input` or `textarea`
  (under the workspace's import alias), moves to its `-next` entry point. `BrnLabel` and
  `BrnLabelImports` become `BrnFieldLabel` from `field-next`, renamed where they are used. An import moves
  whole or not at all: one that also imports a name with no counterpart (`BrnFieldControl`,
  `BrnFieldA11yService`, `BrnLabelable`, a spread `...BrnLabelImports`) is left, and each such name is
  reported with the `step` of its agent row. The forms import keeps the names it cannot move
  (`ErrorStateMatcher` and a custom matcher's `provideErrorStateMatcher`, which keep working and are only a
  warning; the state trackers and `ControlState`, reported with their step) and loses the rest.
- The connected 1.x parts of a file move together or stay together: the brain and helm field,
  `BrnFieldControlDescribedBy`, the label, the input, the textarea and the `brnLabel` attribute of the
  component's template. A 1.x part does not connect to a 2.x part. An import holds the file when one of its
  names has no counterpart, when it is not a named import, or when a `hostDirectives` entry lists inputs or
  outputs of `BrnInput` or `BrnTextarea`, also through `forwardRef` (`input-1x:host-directive-inputs`,
  `textarea-1x:host-directive-inputs`). Each report names the import that holds the file and its line. Once
  that import is changed, the next run moves the whole file.
- A re-export of a connected 1.x entry point (`export { ... } from` or `export * from`) is reported with its line
  and is not rewritten. It holds its file as an import does, and keeps the rewrite from being recorded.
- The forms import never holds a file, and its other names move as before. Only
  `provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher)` stays while any file of the workspace is held, because
  the 1.x parts of that file read the matcher, also from `app.config.ts`. The report names the held files. The 2.x
  parts read the matcher too under reactive and template-driven forms, so those files keep their timing; a moved
  signal form has the 2.x timing until the call is rewritten. Once no file is held, the next run
  rewrites the call.
- Limit: the rule looks at one file. Where a 1.x field in one file wraps a 1.x control from another, one can
  move while the other stays, so move those files by hand at the same time.
- `input-1x:native-element` and `textarea-1x:native-element`: `brnInput` on an element other than an
  `input` or a `textarea`, `hlmInput` on an element other than those and a `select`, and `brnTextarea` and `hlmTextarea` on an element other than a `textarea`, are
  reported. Only template text is read: external templates, and the literals of `template` in a `@Component`
  decorator, without HTML comments.
- `BrnFieldA11yService` and `BrnLabelable` have no counterpart, and what replaces them depends on what the code
  does. `../utils/field-recipes.ts` names one row only when every use in a class is of a plain form that it knows; a
  class with a template read, a destructuring, a base class or any other use gets all rows, each with the code it is
  for. For the service the rows are `register-description`, `register-error` (a component that reads the errors of the
  field), `own-message` (an error with a condition of its own), `described-by`, `field-service` (no host element: a
  service, a function, a test) and `custom-field` and `message-box` (a class that provides the service). For the labelable names they are
  `brn-labelable` (the control) and `read-labelable-id` (a part in it). A run prints the code of a row once; later
  reports say where it is. The code is in `apps/app/src/migration-examples/field`: see [Examples](#examples).
- A helm copy in the components path is not rewritten and holds nothing. One that uses the service or the labelable
  names is reported as a warning: replace it, or follow the recipe if it was changed. A recorded copy without changes is
  not reported here, because the `Helm copies` check replaces it. The warning comes only until the field rewrite is
  recorded, because the health check does not run after that: handle it in the same run.
- `forms-1x:value-accessor-types`: `ChangeFn` and `TouchFn` become `BrnFormControlChangeFn` and
  `BrnFormControlTouchFn` from `form-control-next`.
- `field-1x:show-on-dirty` and `forms-1x:show-on-dirty`: `provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher)`
  becomes `provideBrnFieldConfig({ validationMode: 'onChange' })`; the imports that are no longer used go.
  It stays while a file of the workspace is held.
  `ShowOnDirtyErrorStateMatcher` used any other way is reported.
- `field-1x:brn-field-control-described-by`: `BrnFieldControlDescribedBy` is removed from `hostDirectives`
  and `imports`, with its import. Used any other way, or in a file that is held, it is reported.
- `label-1x:selector`: the `brnLabel` attribute becomes `brnFieldLabel`, in inline and external templates,
  unless an import holds the component.
- `field-1x:error-timing`: when a file imports `@spartan-ng/brain/field`, `@spartan-ng/brain/forms` or the
  helm `field`, `provideBrnFieldConfig({ validationMode: 'onBlur' })` is added once to the providers of
  each application config (an `ApplicationConfig` object, or the providers given to `bootstrapApplication`;
  `*.server.ts` files are left), unless they provide a field config or `ShowOnDirtyErrorStateMatcher`
  already. Providers that are not an array are reported; no application config at all is a warning.

The helm libraries in the components path of `components.json` are left alone: they are generated code
of their own version. The rewrite runs once, as the resizable and tabs ones do (recorded as
`field-forms`): a field with no validation mode in the application config is valid 2.0 code with
another timing.

## Helm copies

Brain is a package; helm is source the `ui` generator copies into the project, which the user owns.
After the upgrade to 2.0 a project can still hold 1.x copies that do not pass on what 2.0 and the
rewrites rely on (a 1.x `hlm-accordion` has no `arrowKeyNavigation`). The `Helm copies` health check
(`../healthchecks/helm-copies.ts`) compares every helm library the project has (found by its
`<importAlias>/<name>` path in the root tsconfig) with what this CLI generates, once
`@spartan-ng/brain` is 2.0 or later. It replaces a file only when it knows the file is spartan's,
unchanged; everything else is kept and reported:

| The project's file                                                                          | Finding                                                                                        | The fix                                                                                |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| what this CLI generates                                                                     | none                                                                                           | nothing                                                                                |
| `components.json` records what was generated (`helmFiles`) and the file is that             | `helm-unchanged`                                                                               | replaces it                                                                            |
| no record, and the file is a helm file of a released CLI (`helm/released-helm-files.json`)  | `helm-unchanged`                                                                               | replaces it                                                                            |
| recorded, and the file differs from the record                                              | `helm-customised`, agent step                                                                  | keeps it                                                                               |
| no record, and the file is no released helm file                                            | `helm-unknown-original`, agent                                                                 | keeps it                                                                               |
| a record of an earlier digest format                                                        | `helm-unknown-original`, agent                                                                 | keeps it                                                                               |
| generated by this CLI, not in the project, imported by a file the fix writes (transitively) | in `helm-unchanged`                                                                            | adds it                                                                                |
| generated by this CLI, not in the project, imported by no file the fix writes               | in `helm-unchanged`, or `helm-missing-file` with a step while the library's `index.ts` is kept | adds it when the `index.ts` is replaced                                                |
| an unchanged helm file this CLI no longer generates                                         | in `helm-unchanged`                                                                            | removes it when the library's `index.ts` is replaced and no file that stays imports it |
| recorded as `"custom"`                                                                      | none                                                                                           | nothing: the user owns it                                                              |
| a file of the user's own, whose name spartan never used                                     | none                                                                                           | nothing                                                                                |

"Is" means equal after `normalizeHelmSource` (`libs/cli/src/utils/helm-files.ts`, digest format
`HELM_DIGEST_FORMAT`, now 3): the TypeScript tokens are compared, so whitespace and line breaks between
tokens, semicolons, trailing commas, the parentheses around an arrow function's body and the quotes
around strings do not count, and the import alias is read as `@spartan-ng/helm`. The content of strings
and templates counts exactly, but for a component's inline template (`` template: `...` ``), whose
whitespace counts as in a comment: Angular collapses it, and `ng generate` in an Angular CLI 21 workspace
re-indents it with the workspace's Prettier right after the `ui` generator wrote it. The line breaks and
semicolons that decide how the code parses (before `(`, `[`, a template, `++` or `--`, after `return`)
count too. A comment the user added counts as a change; whitespace inside comments does not. So a copy
whose class strings, or the text or quotes of its template, a formatter rewrote is kept and reported,
never overwritten.

The agent step names the file to merge in, the template in
`node_modules/@spartan-ng/cli/src/generators/ui/libs/<name>/files/`, and what the rewrites need from it,
and tells the user to set the file to `"custom"` under `helmFiles` once merged.

Where the originals come from:

- From now on the `ui` generator records the digest of every helm file it writes under `helmFiles` in
  `components.json`, and the fix records what it writes.
- For copies made before that, `helm/released-helm-files.json` holds the digests of every helm file of
  every released 1.x CLI (1.0.0 to 1.11.3, from the npm packages, in every style, and as the template itself: `unstyled`) and of the templates
  in this repository. `pnpm helm-baseline` adds the current templates (`prepare-manual-release` runs
  it), `pnpm helm-baseline --from <unpacked @spartan-ng/cli package>` adds a published release, and
  `released-helm-files.spec.ts` fails when a current template is missing. Entries are never removed:
  CI runs `pnpm helm-baseline --check --base <base branch>`, which also fails when an entry of the base
  branch's list is gone. A new digest format rebuilds the list from the npm packages, reproducibly:
  `pnpm helm-baseline --reset --from-npm '>=1.0.0 <2.0.0' && pnpm helm-baseline`. Records in
  `helmFiles` of an earlier format are then read as unknown: those files are never overwritten.

What is still a guess:

- `startedOn`: a workspace on brain 2.0 whose `components.json` the CLI creates, that has no record
  and no helm file the CLI recognises as 1.x, is taken as started on 2.0. A 1.x workspace whose helm
  copies were all changed (or copied by hand), that never ran the health check, and whose brain was
  upgraded before the `ui` generator first created `components.json`, gets the marker by mistake. So
  does one whose brain is declared nowhere while its code uses 1.x brain (a vendored brain).
- The style a file is written in: a copy recognised from `helmFiles` is replaced in the style
  `components.json` names now; one recognised from the released list in the style it matched (the
  `components.json` style when it matched several).
- A copy that is a released helm file is taken as unchanged even if the user changed it and changed it
  back, or replaced a file with one from another release on purpose.

## Examples

A row can name an `example`. Its code is `<example>.before.ts` and `<example>.after.ts` in
`apps/app/src/migration-examples/<component>`, and the spec next to them renders both: the 1.x file on 1.x and the
2.0 file on 2.0. The overlay and tabs `brain-parts` examples do not run in jsdom: the spec of
`brain-parts-2.ts` compiles every `brain-parts` file of 2.0 with strict templates. `pnpm migration-docs` copies the text to `examples/<component>-1x.json`, which the health check
prints, and to the data of the docs page. Change the `.ts` files, never the copies.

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

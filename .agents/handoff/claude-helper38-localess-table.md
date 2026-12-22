# Handoff: what the migration leaves by hand in a real 1.x app (helper38)

Lessify/localess at `3994da77f9de686577453b55ab1369ee21ed63d8`, brain `^1.4.1`, Angular 21.2. Measured with main `939419f2d` and
pull request 211 (`c5597e08a`). Local copies only: nothing of the app is in this repository.

## The findings

277 after the fixes, 252 of them in 53 files of the app and 25 in its helm copies. The first run changed 346 files (27 of
the app itself), the second none.

| Findings | Files | Health check            | Row                                                         |
| -------- | ----- | ----------------------- | ----------------------------------------------------------- |
| 138      | 40    | Tooltip 2.0             | `text-input`                                                |
| 27       | 14    | Menus 2.0               | `trigger-template`                                          |
| 27       | 14    | Menus 2.0               | `part-content`                                              |
| 15       | 15    | Helm copies             | `helm-unknown-original`                                     |
| 8        | 8     | Helm copies             | `helm-customised`                                           |
| 7        | 7     | Names 2.0 does not have | `context-options`                                           |
| 6        | 6     | Names 2.0 does not have | `type-input`                                                |
| 6        | 1     | data-state 2.0          | in a style sheet                                            |
| 5        | 2     | Menus 2.0               | `trigger-side`                                              |
| 5        | 2     | Menus 2.0               | `form-isolation`                                            |
| 4        | 4     | Names 2.0 does not have | `value-controlled`                                          |
| 3        | 3     | Names 2.0 does not have | `root-state`                                                |
| 3        | 3     | Names 2.0 does not have | `root-closed`                                               |
| 3        | 3     | Menus 2.0               | `part-radio`                                                |
| 3        | 3     | Menus 2.0               | `part-radio-indicator`                                      |
| 2        | 1     | Popover 2.0             | `form-isolation`                                            |
| 2        | 1     | Names 2.0 does not have | `open-inputs`                                               |
| 2        | 2     | Menus 2.0               | `trigger-align`                                             |
| 2        | 2     | Helm copies             | a file the CLI no longer generates                          |
| 1 each   | 1     | Popover 2.0             | `api-close`                                                 |
| 1 each   | 1     | Hover card 2.0          | `trigger-for`, `trigger-align`                              |
| 1        | 1     | Tooltip 2.0             | `position`                                                  |
| 1        | 1     | Names 2.0 does not have | `hlm-select-multiple`                                       |
| 1 each   | 1     | Menus 2.0               | `part-checkbox`, `check-checked`, `part-checkbox-indicator` |
| 1        | 1     | Resizable sizes         | a bound `defaultSize`                                       |

The development build then has 94 errors: 44 in `libs/ui`, 50 in 31 files of the app.

## Why the two largest are not automatic

- Tooltip, 138: 46 bind a value or a call whose type the template does not show, 20 a condition between texts, 6 a string
  literal; 17 are a text with `{{ }}`; 7 stand beside another trigger; 2 are `[disabled]` without `hlmBtn`; 40 other fixed
  texts, mostly on `hlmInputGroupButton`, `hlmToggleGroupItem` and drag handles.
- Menu, 27 triggers: 17 with one trigger and one template in the same file; 4 more that only add a tooltip on the trigger;
  4 with radio or checkbox items; 2 that share one template.

## What the table does not show

- Select: 21 triggers of 1.x in 14 files get no finding, because the changed `hlm-select-trigger.ts` is kept. With the
  version of the CLI in place of the 25 kept files, `Brain Select` reports 16 files and fixes 8 of them in the next run.
- Combobox: no health check reports it. 8 files use it; 16 build errors in the copy with the new helm files.
- Our own helm, below.

## Two helm libraries of main that 2.0 breaks (a stage 3 unit, not done here)

`libs/helm/sidebar` and `libs/helm/input-group` have no `-next` version and import names that the libraries of 2.0 do not
have. Eight build errors in localess.

| Place                                                                   | Name                                     | From                        |
| ----------------------------------------------------------------------- | ---------------------------------------- | --------------------------- |
| `libs/helm/sidebar/src/lib/hlm-sidebar-trigger.ts:4`, used in 12        | `provideBrnButtonConfig`                 | `@spartan-ng/helm/button`   |
| `libs/helm/input-group/src/lib/hlm-input-group-button.ts:2`, used in 26 | `provideBrnButtonConfig`                 | `@spartan-ng/helm/button`   |
| `libs/helm/sidebar/src/lib/hlm-sidebar-menu-button.ts:3`, used in 44    | `BrnTooltipPosition`                     | `@spartan-ng/brain/tooltip` |
| `libs/helm/sidebar/src/lib/hlm-sidebar-menu-button.ts:3`, used in 39    | `provideBrnTooltipDefaultOptions`        | `@spartan-ng/brain/tooltip` |
| `libs/helm/sidebar/src/lib/hlm-sidebar-menu-button.ts:5`, used in 42    | `DEFAULT_TOOLTIP_CONTENT_CLASSES`        | `@spartan-ng/helm/tooltip`  |
| `libs/helm/sidebar/src/lib/hlm-sidebar-menu-button.ts:6`, used in 43    | `DEFAULT_TOOLTIP_SVG_CLASS`              | `@spartan-ng/helm/tooltip`  |
| `libs/helm/sidebar/src/lib/hlm-sidebar-menu-button.ts:7`, used in 44    | `tooltipPositionVariants`                | `@spartan-ng/helm/tooltip`  |
| `libs/helm/sidebar/src/lib/hlm-sidebar-menu-button.ts:82`               | `mutableTooltipDisabled` of `BrnTooltip` | `@spartan-ng/brain/tooltip` |

Line 51 of the last file also passes the 1.x input `brnTooltip: tooltip` to the directive.

## How to repeat it

1. Clone localess at the commit above into a folder outside this repository. Install with `npm i --legacy-peer-deps` and
   `npm_config_ignore_scripts=true`. Never push from it.
2. In a second clone of this repository, build brain (`nx build brain`). Then do what stage 5 does: each `-next` library
   takes the plain name, in `libs/helm`, in the imports of `libs/cli/src` and in the `exports` of the built brain package (its
   own files keep the 1.x entries under another name). Run `nx g @spartan-ng/tools:hlm-to-cli-generator` and build the CLI.
3. Publish both as `2.0.x` to a local verdaccio (the config of `apps/cli-smoke`), and install them in the copy.
4. Run `ng generate @spartan-ng/cli:healthcheck --auto-fix --json` two times, with a commit between them. The second run must
   change nothing. Count its findings by row, and run `ng build --configuration development`.

Limits: one app; findings and compile errors only, no page was opened and no test of the app was run.

## The finding of a kept helm file (this branch)

`Helm copies` compares what the other files of a library take from a kept file with what it exports, and names what is
missing. For the select it also says that the app is checked only after the merge. Open:

- A file marked `custom` in `components.json` is not reported at all, also when it makes its library incomplete.
- Names of a class that another file uses, such as a method, are not compared. The paginated tabs list is such a case.

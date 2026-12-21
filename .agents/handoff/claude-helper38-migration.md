# Handoff: the 1.x to 2.x migration on real apps (helper38, branch `claude/helper38-migration`)

## State

- The goal is NOT met: neither of the two public apps has been cloned, built or migrated. The lead approved
  attaching both read-only. `add_repo` was then refused for both by the permission check of the session
  ("Unauthorized Access"). The user has to approve it or add a permission rule. Not retried.
- Done instead, in a scratch directory: a rehearsal on a generated app. It does not replace the apps.
- One fix is on the branch: `fix(cli): keep the 1.x rename fixes off generated helm copies and 2.0 code`.

## Picks

| Repository                    | Brain   | Angular | Seen in code search                                                            |
| ----------------------------- | ------- | ------- | ------------------------------------------------------------------------------ |
| Lessify/localess              | ^1.4.1  | 21.2    | dialog, select, combobox, popover, dropdown menu, field, accordion, tabs       |
| tierklinik-dobersberg/rosterd | ^1.11.3 | 22.3    | sheet, alert dialog, select-multiple, menubar, hover card, brain used directly |

Reserve: Verdin-CMS/verdin (^1.5.0, Angular 22.2).

## The rehearsal

- App: `ng new` (Angular 21), every helm library from the published CLI 1.11.3, and the 1.x previews and
  examples of our own docs app as application code. It builds without errors on brain 1.11.3.
- "Today": brain and CLI of this branch, published to a registry on localhost as 1.11.4.
- "Rehearsed switch": brain with each plain entry point pointing at its `-next` build; helm `-next` under the
  plain names; the CLI templates regenerated from them; the `-next` import targets in the CLI made plain;
  published to the same registry as 2.0.x. This approximates stage 5, it is not stage 5.
- Limits: only compile errors were checked. No page was opened, so behaviour changes were not looked at. The
  previews are our own code, so they use more APIs than an app and none of an app's wrappers. An error in a
  helm library can cause errors in code that uses it, so the counts are not a count of separate causes.

## How the rehearsal differs from stage 5

Stage 5 gives every `-next` library the plain name and deletes the 1.x library. The rehearsal does not:

- Brain 1.x is still in the package under `<name>-1x`, and the `-next` entry points still exist beside the plain
  ones. Code that imports a `-next` name builds here and would not after stage 5.
- `forms`, `label`, `overlay` and the 1.x date picker of brain are still there. If stage 5 deletes them, more breaks.
- Brain was changed after its build, by its export map. Its source was not renamed or compiled again.
- Helm libraries without a `-next` version are the 1.x ones, not adapted.
- In the CLI only import targets were made plain. The checks still look for `-next` imports, and their texts,
  examples and specs were not changed or run.

## Results

Today, on brain 1.x: the 14 checks for 2.0 are skipped, as designed. A 1.x app cannot be migrated before the
switch.

Rehearsed switch, after three runs of the health check with `--auto-fix`: the build fails with 572 errors, 81 in
helm libraries and 491 in application code. 151 application files have errors. The last report names 49 of
them; the other 102 files (232 errors) break without a finding.

| Component                            | 1.x API that fails                                                                   | State                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| accordion                            | arrow keys, `type="multiple"`                                                        | automatic                                             |
| accordion                            | `isOpened`                                                                           | row (agent), not reported                             |
| tabs                                 | activation mode, trigger and content values                                          | automatic, needs two runs                             |
| tabs                                 | `[tab]` on the root                                                                  | row (agent), not reported                             |
| sheet                                | side on the root, default side                                                       | automatic                                             |
| sheet                                | side on a trigger                                                                    | manual step, reported                                 |
| pagination                           | `currentPage`                                                                        | automatic                                             |
| hover card                           | delays, align                                                                        | automatic                                             |
| field, input, label, textarea        | imports, error timing                                                                | automatic                                             |
| dialog, sheet                        | template reference with `close()`                                                    | automatic in part; `viewChild` use breaks, no finding |
| dialog                               | `disableClose`, `closeOnOutsidePointerEvents`, `hlmAlertDialogTriggerFor`            | breaks, no row for these names on the dialog          |
| popover                              | `hlmPopoverTriggerFor`                                                               | manual step, reported                                 |
| dropdown menu, context menu, menubar | the whole template structure                                                         | manual step, 417 findings                             |
| select                               | `hlm-select-trigger`, `-placeholder`, `-multiple`, `-values-content`, `itemToString` | breaks, no row                                        |
| combobox                             | `hlm-combobox-input`, `-chip`, `-multiple`, `-trigger`, `-value`, `itemToString`     | breaks, no row                                        |
| autocomplete                         | `hlm-autocomplete-input`, `-search`, `search`, `itemToString`                        | breaks, no migration map at all                       |
| calendar                             | `date`, `min`, multi, month-year calendar, the I18n functions                        | breaks, no row                                        |
| date picker                          | the helm library itself (51 errors)                                                  | no map, no 2.x helm                                   |
| tooltip                              | `[hlmTooltip]`                                                                       | row (agent), not reported                             |
| tooltip                              | `tooltipDisabled`, `skipDelayDuration`                                               | breaks, no row                                        |
| radio group                          | `hlm-radio-indicator`                                                                | row says `script`, no script exists                   |
| checkbox                             | `inputId`                                                                            | row says `script`, no script exists                   |
| command                              | dialog `state`, `stateChange`                                                        | row says `script`, no script exists                   |
| slider                               | `minStepsBetweenThumbs`                                                              | row says `script`, no script exists                   |
| slider                               | `draggableRange`, `showTicks`                                                        | row (agent), not reported                             |
| input otp                            | `transformPaste`                                                                     | row (agent), not reported                             |
| collapsible                          | `expanded` read from the directive                                                   | row (agent), not reported                             |

"No row" was read: the name was searched in the maps. "Breaks" was seen in the build.

## The maps

READ from the code. "Read by" names the health checks that import the map. `none` does not mean that no check
exists: `pagination-page` changes `currentPage` without reading the pagination map. A map that is read is not
fully covered either: a check can use only some of its rows.

| Map              | Rows | script | agent | notice | nothing | Read by                     |
| ---------------- | ---- | ------ | ----- | ------ | ------- | --------------------------- |
| accordion        | 20   | 3      | 6     | 9      | 2       | accordion-2, brain-parts-2  |
| avatar           | 6    | 0      | 1     | 5      | 0       | none                        |
| button           | 19   | 0      | 4     | 8      | 7       | none                        |
| calendar         | 9    | 0      | 0     | 8      | 1       | none                        |
| carousel         | 10   | 2      | 1     | 3      | 4       | none                        |
| checkbox         | 17   | 3      | 4     | 10     | 0       | none                        |
| collapsible      | 11   | 2      | 5     | 4      | 0       | brain-parts-2               |
| combobox         | 6    | 0      | 4     | 2      | 0       | none                        |
| command          | 12   | 2      | 3     | 4      | 3       | none                        |
| context-menu     | 45   | 0      | 32    | 9      | 4       | menus-2                     |
| dialog           | 16   | 3      | 8     | 4      | 1       | brain-parts-2               |
| drawer           | 6    | 1      | 4     | 1      | 0       | none                        |
| dropdown-menu    | 49   | 0      | 33    | 8      | 8       | menus-2                     |
| field            | 29   | 4      | 13    | 6      | 6       | field-2                     |
| forms            | 7    | 3      | 2     | 0      | 2       | field-2                     |
| hover-card       | 31   | 9      | 10    | 10     | 2       | brain-parts-2, hover-card-2 |
| input            | 13   | 1      | 3     | 6      | 3       | field-2                     |
| input-otp        | 9    | 1      | 5     | 3      | 0       | none                        |
| label            | 7    | 2      | 0     | 2      | 3       | field-2                     |
| menubar          | 46   | 0      | 32    | 9      | 5       | menus-2                     |
| message-scroller | 1    | 0      | 0     | 1      | 0       | none                        |
| navigation-menu  | 7    | 0      | 4     | 3      | 0       | none                        |
| pagination       | 16   | 2      | 2     | 5      | 7       | none                        |
| popover          | 47   | 13     | 23    | 4      | 7       | brain-parts-2, popover-2    |
| progress         | 12   | 0      | 2     | 7      | 3       | none                        |
| questionnaire    | 2    | 0      | 0     | 2      | 0       | none                        |
| radio-group      | 22   | 3      | 6     | 11     | 2       | none                        |
| resizable        | 16   | 3      | 3     | 10     | 0       | resizable-2                 |
| scroll-area      | 4    | 0      | 2     | 2      | 0       | none                        |
| select           | 3    | 0      | 1     | 2      | 0       | none                        |
| separator        | 6    | 1      | 1     | 4      | 0       | none                        |
| sheet            | 16   | 4      | 4     | 5      | 3       | brain-parts-2, sheet-2      |
| slider           | 11   | 3      | 5     | 2      | 1       | none                        |
| switch           | 15   | 3      | 3     | 9      | 0       | none                        |
| tabs             | 30   | 4      | 10    | 11     | 5       | brain-parts-2               |
| textarea         | 14   | 1      | 4     | 6      | 3       | field-2                     |
| toggle           | 11   | 0      | 4     | 3      | 4       | none                        |
| toggle-group     | 21   | 1      | 7     | 7      | 6       | none                        |
| tooltip          | 12   | 0      | 5     | 7      | 0       | none                        |
| all 39           | 634  | 74     | 256   | 212    | 92      | 23 maps are read by none    |

## Gaps, most important first

1. Select, combobox, autocomplete and calendar break without a finding, and their 1.x API has no rows. BUILD.
2. 22 rows in 11 maps say `script`, and no code reads those maps. One of them, `pagination-1x:current-page`, is
   done by a check that does not read its map. The docs page shows all of them as done by a script. READ; rows of four
   components were also seen failing in the build.
3. The `agent` rows of tooltip, slider, input otp and radio group are never printed: no check reads the maps.
   The user finds them only on the docs page. READ and BUILD.
4. Helm libraries without a `-next` version do not compile on 2.x brain: date-picker, sidebar, native-select,
   trace, and also attachment, code-block and input-group (`provideBrnButtonConfig` is gone from the helm
   button). alert-dialog, message-scroller and pagination fail in their `-next` source, because it imports the
   1.x helm button and select. BUILD.
5. `@floating-ui/dom` is not installed by the upgrade. It is an optional peer of brain, the 2.x popover needs it,
   and nothing in the CLI mentions it. The build cannot resolve it. BUILD.
6. A user who runs the 2.0 CLI while package.json still has brain 1.x gets brain raised to 2.0 and every 2.0
   rewrite skipped in the same run. Only a second run migrates. RUN.
7. Tabs need two runs: the first run still sees the 1.x helm copy, which the last check replaces. RUN.
8. The helm digest does not ignore the parentheses that Prettier puts around `a?.b ?? c` after `return`. A file
   the CLI wrote and formatted itself (`hlm-calendar.formats.ts`) is then reported as changed by the user. RUN.
   The cause is in `libs/cli/src/utils/helm-files.ts`, outside the files of this branch.
9. The template generator copies `hlm-carousel-testing.test.ts` and `__snapshots__` into the templates of the
   user. The test file breaks the build. BUILD. The cause is in `libs/tools`, outside the files of this branch.
10. `field-2.ts` writes `-next` import targets. After the switch they must be the plain names. READ.

## Fixed on this branch

A second run of the health check damaged a migrated app: the 1.x fixes for menu, select, toggle and collapsible
match names that 2.0 uses again, and rewrote the new helm copies. After the fix the third run changes nothing.
Three of the faults do not depend on the switch: `BrnToggleGroup` became `Group` in the helm of 1.11.3, a
collapsible file lost its line breaks (code after a `//` comment became part of the comment), and a
`[length]="maxLength"` was reported on every run. 15 tests failed before the fix and pass now.

## Next

1. With the OK: attach both apps read-only, read their package.json scripts, build, migrate, build, test.
2. Rebuild the rehearsal first if the container was replaced: the steps are under "The rehearsal".

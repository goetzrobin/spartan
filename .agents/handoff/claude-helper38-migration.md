# Handoff: the 1.x to 2.x migration on real apps (helper38, branch `claude/helper38-migration`)

Replaced later: 1 machine path by a path relative to the repository. Nothing else was edited.

## State

- Lessify/localess: done (built, migrated, built, tested). Table below.
- tierklinik-dobersberg/rosterd: stopped before install. It needs three private packages from GitHub Packages
  (`@tierklinik-dobersberg/angular`, `apis`, `tailwind`; 81 imports) and no token is available. Only read.
- Open: whether to take the reserve, Verdin-CMS/verdin, as the second built app. The user has approved only the
  two picks above.
- The rehearsal on a generated app (below) came first and has more components, but no code of a real app.

## Picks

| Repository                    | Brain   | Angular | Seen in code search                                                            |
| ----------------------------- | ------- | ------- | ------------------------------------------------------------------------------ |
| Lessify/localess              | ^1.4.1  | 21.2    | dialog, select, combobox, popover, dropdown menu, field, accordion, tabs       |
| tierklinik-dobersberg/rosterd | ^1.11.3 | 22.3    | sheet, alert dialog, select-multiple, menubar, hover card, brain used directly |

Reserve: Verdin-CMS/verdin (^1.5.0, Angular 22.2).

## Lessify/localess at 3994da77

Brain 1.4.1, CLI 1.5.0, Angular 21.2, style nova, 47 helm libraries. Baseline: the build passes, 1,595 tests pass.
All results below are from builds unless they say READ.

- Today (brain and CLI of this branch on 1.x): only the version check and the class merging check have findings.
  Nothing of 2.0 happens, as designed.
- Rehearsed switch: one run migrates, later runs change nothing. The build then fails with 360 errors (154 in helm,
  206 in the app), and the tests cannot be compiled.
- The main cause: 165 of the 306 helm files are not recognised. They are untouched, but they are the raw templates of
  the released CLI with the `spartan-*` style placeholders still in them. The released list has only styled files.
- With those files recognised (a patch in scratch, not on this branch): 26 helm findings are left instead of 175, and
  117 errors (46 in helm, 71 in 35 files of the app).

| Component                  | 1.x API used by the app                                                   | Result                                                |
| -------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------- |
| accordion                  | bare accordion, `type="multiple"`                                         | automatic                                             |
| tabs                       | trigger and content values, focus activation                              | automatic once the helm copies are recognised         |
| tabs                       | `[tab]`                                                                   | breaks, not reported (row: agent)                     |
| sheet                      | side                                                                      | automatic                                             |
| sheet                      | `[state]` (2 errors)                                                      | breaks, not reported                                  |
| resizable                  | sizes                                                                     | automatic, one manual step                            |
| field, input, label        | imports, error timing                                                     | automatic                                             |
| dropdown menu              | the template structure                                                    | manual, 75 to 80 findings                             |
| popover, hover card        | `close()`, `hlmHoverCardTriggerFor`, align                                | manual, 5 findings                                    |
| tooltip                    | `[hlmTooltip]` bound, 72 times                                            | breaks, not reported (row: agent)                     |
| tooltip                    | `hlmTooltip="text"`, 146 times                                            | compiles, and the tooltip is gone. Not reported. READ |
| dialog                     | `injectBrnDialogContext<T>({ optional: true })`, 7 times                  | breaks, not reported                                  |
| select                     | `hlm-select-placeholder`, `hlmSelectValueTemplate`, `hlm-select-multiple` | not covered, no row                                   |
| combobox                   | `hlm-combobox-multiple`, `hlmComboboxValues`, `hlmComboboxChipInput`      | not covered, no row                                   |
| carousel                   | `[options]`                                                               | row says `script`, no script exists                   |
| radio group                | `hlm-radio-indicator`                                                     | row says `script`, no script exists                   |
| command                    | `hlmCommandEmptyState`                                                    | row (agent), not reported                             |
| command, field, breadcrumb | `hlmCommandIcon`, `hlm-field-hint`, `hlmBreadcrumbButton`                 | in no 2.0 source, no row. READ                        |

Broken helm libraries stop Angular from checking the templates that use them, so the 117 errors hide more. The names
without a row come from a search of the app for `hlm` and `brn` names that no 2.0 source has.

## tierklinik-dobersberg/rosterd at 1f2cde88, READ only

Brain 1.11.3, Angular 22.3. 1.x names that no 2.0 source has: without a row `hlmAlertDialogTriggerFor` (7) and
`hlm-select-multiple` (6); with a row `hlm-radio-indicator` (5, says `script`, no script exists) and the menu
indicators, submenu and checkbox (8, agent). `[itemToString]` is used 10 times, `[hlmTooltip]` 5 times.

## Gaps the real app added

1. Fixed: the released list missed the raw templates. It now has 929 more entries (5,622 to 6,551, all `unstyled`, 552
   new digests), and no entry was removed. Measured on localess with this branch instead of the scratch patch: 25 helm
   findings and 116 errors (45 in helm, 71 in 35 files of the app). The numbers in the table above are from the patch.
2. Reported now: `hlmTooltip="text"` and the inputs beside it (221 findings in localess), `[state]` of a sheet or
   dialog, `tab` of the tabs, `injectBrnDialogContext` with options, the `TriggerFor` directives of dialog, alert
   dialog and sheet, and `hlm-select-multiple` (15 findings in localess). Only the tooltip has rows in its map.
3. Gap 8 is larger than one expression: 8 files the CLI just wrote are reported as changed by the user in the next
   run. The app's Prettier has `arrowParens: avoid` and the Tailwind plugin, which is the likely cause.

### The tooltip rewrite

Built for a fixed text on the helm tooltip. Before and after:

```html
<button hlmBtn hlmTooltip="Save" position="right" [showDelay]="200" (click)="save()">…</button>
```

```html
<ng-container hlmTooltip side="right">
	<button hlmBtn hlmTooltipTrigger [delay]="200" (click)="save()">…</button>
	<hlm-tooltip-content *hlmTooltipPortal>Save</hlm-tooltip-content>
</ng-container>
```

- `position`, `sideOffset` and `tooltipDisabled` go to the root, `showDelay` and `hideDelay` to the trigger. `show` and
  `hide` have no output of their own in 2.0, so an element with one of them stays a finding.
- A trigger without a `showDelay` gets `delay="0"`, the 1.x default since 1.5, where 2.0 waits 600ms. An app that sets
  the delay in `provideBrnTooltipDefaultOptions` or a 2.0 tooltip config gets none, because it would win over that. The distance of 4px instead of 8px
  is not kept: the map already has it as an accepted change (`default-gap`).
- localess: 80 of 146 fixed texts are rewritten in one run, 66 fixed and 72 bound ones stay findings. The second run
  changes nothing. The build has the same 116 errors as before the rewrite, so it added none that the compiler sees.
- It leaves a `[disabled]` element that has no `hlmBtn`. The 2.0 trigger has an input `disabled`, so Angular gives it
  the value and the element stays enabled. `hlmInputGroupButton` has this problem, 18 times in localess. A person who
  makes the change by hand meets it too.
- The direct children of a parent: the rewrite adds no element to the page, because the container and the portal leave
  only comments. CSS cannot notice it. A parent that selects its children for projection can, so the rewrite needs a
  native or helm parent that does not. READ, and the parents of the 80 places in localess are of that kind. No page
  was opened.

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

Rehearsed switch, after the health check has nothing left to fix: the build fails with 572 errors, 81 in
helm libraries and 491 in application code. 151 application files have errors. The last report names 49 of
them; the other 102 files (232 errors) break without a finding.

| Component                            | 1.x API that fails                                                                   | State                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| accordion                            | arrow keys, `type="multiple"`                                                        | automatic                                             |
| accordion                            | `isOpened`                                                                           | row (agent), not reported                             |
| tabs                                 | activation mode, trigger and content values                                          | automatic                                             |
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
5. to 7. Fixed on this branch: `@floating-ui/dom`, the run that raises brain, and the second run of tabs.

- Gap 8: the helm digest does not ignore the parentheses that Prettier puts around `a?.b ?? c` after `return`. A file
  the CLI wrote and formatted itself (`hlm-calendar.formats.ts`) is then reported as changed by the user. RUN.
  The cause is in `libs/cli/src/utils/helm-files.ts`, outside the files of this branch.
- Gap 9: the template generator copies `hlm-carousel-testing.test.ts` and `__snapshots__` into the templates of the
  user. The test file breaks the build. BUILD. The cause is in `libs/tools`, outside the files of this branch.
- Gap 10: `field-2.ts` writes `-next` import targets. After the switch they must be the plain names. READ.

## 1.x names that failed in the build and have no row

BUILD, from the rehearsed switch. "No row" means that no `from` or alias of the component's own map holds the name.
Files are under `apps/app/src/app/pages/(components)/components`; the file is the first one, "Times" counts all.

| Component    | 1.x name                                        | Error  | First file                                    | Times |
| ------------ | ----------------------------------------------- | ------ | --------------------------------------------- | ----- |
| alert-dialog | `[hlmAlertDialogTriggerFor]` on `button`        | NG8002 | alert-dialog--dropdown.preview.ts             | 1     |
| autocomplete | `<hlm-autocomplete-input>`                      | NG8001 | autocomplete--async.preview.ts                | 15    |
| autocomplete | `<hlm-autocomplete-search>`                     | NG8001 | autocomplete--search-autohighlight.preview.ts | 2     |
| autocomplete | `<hlm-autocomplete-status>`                     | NG8001 | autocomplete--async.preview.ts                | 1     |
| autocomplete | `[itemToString]` on `hlm-autocomplete`          | NG8002 | autocomplete--async.preview.ts                | 4     |
| autocomplete | `[placeholder]` on `hlm-autocomplete-input`     | NG8002 | autocomplete--rtl.preview.ts                  | 1     |
| autocomplete | `[search]` on `hlm-autocomplete-search`         | NG8002 | autocomplete--search-autohighlight.preview.ts | 3     |
| autocomplete | `[search]` on `hlm-autocomplete`                | NG8002 | autocomplete--async.preview.ts                | 12    |
| autocomplete | `[value]` on `hlm-autocomplete-search`          | NG8002 | autocomplete--search-autohighlight.preview.ts | 2     |
| calendar     | `<hlm-calendar-multi>`                          | NG8001 | calendar--multiple.example.ts                 | 1     |
| calendar     | `<hlm-calendar-range>`                          | NG8001 | calendar--range.example.ts                    | 1     |
| calendar     | `<hlm-month-year-calendar>`                     | NG8001 | calendar--month-and-year.example.ts           | 1     |
| calendar     | `BrnCalendarI18n`                               | TS2724 | date-picker--rtl.preview.ts                   | 1     |
| calendar     | `[date]` on `hlm-calendar-multi`                | NG8002 | calendar--multiple.example.ts                 | 1     |
| calendar     | `[date]` on `hlm-calendar`                      | NG8002 | calendar--rtl.preview.ts                      | 2     |
| calendar     | `[date]` on `hlm-month-year-calendar`           | NG8002 | calendar--month-and-year.example.ts           | 1     |
| calendar     | `[endDate]` on `hlm-calendar-range`             | NG8002 | calendar--range.example.ts                    | 1     |
| calendar     | `[minSelection]` on `hlm-calendar-multi`        | NG8002 | calendar--multiple.example.ts                 | 1     |
| calendar     | `[numberOfMonths]` on `hlm-calendar-range`      | NG8002 | calendar--range.example.ts                    | 1     |
| calendar     | `[startDate]` on `hlm-calendar-range`           | NG8002 | calendar--range.example.ts                    | 1     |
| calendar     | `injectBrnCalendarI18n`                         | TS2724 | calendar--rtl.preview.ts                      | 2     |
| calendar     | `provideBrnCalendarI18n`                        | TS2724 | calendar--rtl.preview.ts                      | 2     |
| combobox     | `<hlm-combobox-input>`                          | NG8001 | combobox--async.preview.ts                    | 15    |
| combobox     | `<hlm-combobox-multiple>`                       | NG8001 | combobox--async-multiple.preview.ts           | 6     |
| combobox     | `<hlm-combobox-placeholder>`                    | NG8001 | combobox--popup-custom.preview.ts             | 1     |
| combobox     | `<hlm-combobox-status>`                         | NG8001 | combobox--async-multiple.preview.ts           | 2     |
| combobox     | `<hlm-combobox-trigger>`                        | NG8001 | combobox--form-popover.preview.ts             | 4     |
| combobox     | `<hlm-combobox-value>`                          | NG8001 | combobox--form-popover.preview.ts             | 3     |
| combobox     | `[itemToString]` on `hlm-combobox-multiple`     | NG8002 | combobox--async-multiple.preview.ts           | 1     |
| combobox     | `[itemToString]` on `hlm-combobox`              | NG8002 | combobox--async.preview.ts                    | 2     |
| combobox     | `[search]` on `hlm-combobox-multiple`           | NG8002 | combobox--async-multiple.preview.ts           | 1     |
| combobox     | `[search]` on `hlm-combobox`                    | NG8002 | combobox--async.preview.ts                    | 2     |
| combobox     | `[value]` on `hlm-combobox-chip`                | NG8002 | combobox--async-multiple.preview.ts           | 7     |
| combobox     | `[value]` on `hlm-combobox-multiple`            | NG8002 | combobox--invalid.preview.ts                  | 5     |
| date-picker  | `MonthLabels`                                   | TS2305 | date-picker--rtl.preview.ts                   | 1     |
| dialog       | `[closeOnOutsidePointerEvents]` on `hlm-dialog` | NG8002 | dialog--dismiss-options.preview.ts            | 1     |
| dialog       | `[disableClose]` on `hlm-dialog`                | NG8002 | dialog--dismiss-options.preview.ts            | 1     |
| dialog       | `[hlmDialogTriggerFor]` on `button`             | NG8002 | dialog-context-menu.preview.ts                | 1     |
| dialog       | `[state]` on `hlm-dialog`                       | NG8002 | dialog-declarative.preview.ts                 | 1     |
| select       | `<hlm-select-multiple>`                         | NG8001 | select--multiple.preview.ts                   | 1     |
| select       | `<hlm-select-placeholder>`                      | NG8001 | select--multiple.preview.ts                   | 3     |
| select       | `<hlm-select-trigger>`                          | NG8001 | button-group--select.example.ts               | 19    |
| select       | `<hlm-select-values-content>`                   | NG8001 | select--multiple.preview.ts                   | 1     |
| select       | `[itemToString]` on `hlm-select`                | NG8002 | calendar--year-and-month-dropdowns.example.ts | 9     |
| tooltip      | `[tooltipDisabled]` on `button`                 | NG8002 | tooltip--disabled.example.ts                  | 1     |
| tooltip      | `skipDelayDuration` in an object literal        | TS2353 | tooltip--group.example.ts                     | 1     |

Calendar `[min]`, `[max]` and `[maxSelection]` on the multi and range calendars also fail. Their names are in rows
about other changes, so the component helper should check whether those rows cover the removed elements.

## Reproductions for gaps 8 and 9

Both were run as specs, failed, and were taken out again, because the causes are outside the files of this branch.

Gap 8, cause: `libs/cli/src/utils/helm-files.ts:154`. `normalizeHelmSource` drops the parentheses around the body of
an arrow function only, not around a returned expression. A fix changes the digest format, so
`HELM_DIGEST_FORMAT` and the released list have to be rebuilt. Spec for `libs/cli/src/utils`:

```ts
import { helmDigest } from './helm-files';

it('ignores the parentheses a formatter puts around a returned expression', () => {
	const digest = (body: string) => helmDigest(`function f() {\n\t${body}\n}\n`, '@spartan-ng/helm');
	expect(digest('return (\n\t\ta ?? b\n\t);')).toBe(digest('return a ?? b;'));
});
```

Gap 9, cause: `libs/tools/src/generators/hlm-to-cli-generator/lib/file-management.ts:6`. `deleteSpecFiles` deletes
`.spec.ts` only, so `.test.ts` and `__snapshots__` stay. Spec for the same folder:

```ts
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { join } from 'node:path';
import { copyFilesFromHlmLibToGenerator, recursivelyFindFiles } from './file-management';

it.each(['carousel-next', 'tooltip-next'])('copies no test file and no snapshot of %s', (name) => {
	const tree = createTreeWithEmptyWorkspace();
	copyFilesFromHlmLibToGenerator(tree, join(__dirname, '../../../../../helm', name, 'src'), 'out', {});
	expect(recursivelyFindFiles(tree, 'out').filter((file) => /\.test\.ts|__snapshots__/.test(file))).toEqual([]);
});
```

## Fixed on this branch

1. The 1.x fixes for menu, select, toggle and collapsible match names that 2.0 uses again, and a second run
   rewrote the new helm copies. Three of the faults did not depend on the switch: `BrnToggleGroup` became `Group`
   in the helm of 1.11.3, a collapsible file lost its line breaks (code after a `//` comment became part of the
   comment), and `[length]="maxLength"` was reported on every run.
2. A run that raises brain to 2.0 ends with a message that the 2.0 migration did not run, and the command to run
   again. In the JSON report it is the `reason` of the dependency check.
3. The `Floating UI` check adds `@floating-ui/dom` where a 2.x library that needs it is imported, and the `ui`
   generator adds it with those libraries. It goes by the brain of the workspace: the peer range of a
   library still names 1.11.3, and the smoke matrix of CI showed that the generator added nothing because of it. A test keeps the list equal to what the brain sources import.
4. Tabs migrate in one run. The tabs fix replaces the unchanged 1.x tabs copies itself, before it writes the lists,
   and its question says so. Declining `Helm copies` can no longer leave lists with an `activateOnFocus` that the
   old copy ignores. A changed tabs copy is kept and reported, and its lists are left.
5. An obsolete helm file goes in the same run as the obsolete file that imports it.

## Open: two messages the fence does not list

The CI job `ratchet` is red on one test, "builds no message at runtime except the listed ones" in
`tools/fence/__tests__/sources.test.mjs`. Its list `DYNAMIC` is an allowlist, so only the owner extends it.

- `healthchecks/tooltip-2.ts`, `describeFinding(rows, file, finding)`: 10 rows of `tooltip-1x.json`.
- `healthchecks/removed-names-2.ts`, `describeFinding(REMOVED_NAMES_MAPS[map], file, finding)`: 15 rows of the maps of
  dialog, sheet, tabs, collapsible, toggle and toggle group.
- Both use the builder that `hover-card-2.ts` and `menus-2.ts` use, and those are in the list.
- The reason in the list says that `migration-findings.test.mjs` checks every row. That is not true yet for these seven
  maps, so the change should add the covered rows there too. Until then `tooltip-2.spec.ts` checks the main rules.

The command below prints the 25 rows and runs `fenceProblems` of the fence on each, with and without a fix. Its result
was `25 rows, 0 messages with a problem`. Run it in the root of the repository.

```bash
node --input-type=module -e "
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const root = process.cwd();
const { fenceProblems } = await import(pathToFileURL(root + '/tools/fence/fence-message.mjs').href);
const load = createRequire(root + '/package.json')('jiti')(root);
const dir = root + '/libs/cli/src/generators/healthcheck/';
const { describeFinding, rowsById } = load(dir + 'utils/overlay-migration.ts');
const { TOOLTIP_ROWS_COVERED } = load(dir + 'healthchecks/tooltip-2.ts');
const { REMOVED_NAMES_MAPS, REMOVED_NAMES_ROWS } = load(dir + 'healthchecks/removed-names-2.ts');
const tooltip = rowsById(load(dir + 'migrations/tooltip-1x.json'));
const all = [
  ...TOOLTIP_ROWS_COVERED.map((row) => ['tooltip', row, tooltip]),
  ...REMOVED_NAMES_ROWS.map(({ map, row }) => [map, row, REMOVED_NAMES_MAPS[map]]),
];
let bad = 0;
const seen = new Set();
for (const [map, row, rows] of all) for (const edits of [undefined, []]) {
  const problems = fenceProblems(describeFinding(rows, 'a.html', { row, line: 3, found: '[found]', edits }));
  seen.add(map + ':' + row);
  if (problems.length) { bad++; console.log(map, row, problems); }
}
console.log([...seen].join(' '));
console.log(seen.size + ' rows, ' + bad + ' messages with a problem');
"
```

## Independent review of a47cd5e3, unedited

All nine findings are handled in the next `fix(cli)` commit, with tests that failed first.

```text
## Summary

**Verdict: request changes.** The branch moves helm copies from 1.x to 2.0 cleanly. In a probe with every helm library, run 1 brought all copies to the 2.0 helm, and runs 2 and 3 changed nothing. On `origin/main`, run 2 of the same probe still damaged them.

Four problems should be fixed before merge:
- 2.0 helm copies that the user owns are still rewritten into broken code.
- The run that raises brain to 2.0 now skips migrations it reports as `fixed`.
- The new toggle fix removes `BrnToggle` from files that the old one left alone.
- The toggle fix now reports findings that it never resolves.

"Ran" means a probe spec on this branch. "Also on main" means I ran the same probe with the CLI source of `origin/main`. All probes called the health checks on virtual trees. For 2.0, I took the `libs/helm/*-next` sources and gave them the plain names.

## Findings

### HIGH 1 · 2.0 helm copies the user owns are rewritten into broken code · `healthcheck/utils/rewrite-files.ts:49`, `utils/helm-files.ts:224` · ran, also on main
`usesOnlyBrain` returns false when the file contains `Hlm<Library>` anywhere, as a substring. `HlmMenubar` contains `HlmMenu`, and `HlmCollapsiblePresence` contains `HlmCollapsible`. `visitUserFiles` skips only copies that are recorded and unchanged, so changed copies and copies marked `custom` are visited.

**Scenario:** the workspace is on brain 2.0. The user merges the 2.0 template into a changed copy and marks it `"custom"`, as the `Helm copies` report tells them to. The next `healthcheck --autoFix` rewrites these files:
- `hlm-menubar.ts`, `hlm-menubar-items.ts` and `hlm-menubar-parts.ts`: the `@spartan-ng/brain/menu` import becomes `import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu'`. The `Brn…` classes the file uses are no longer imported.
- `hlm-collapsible-presence.ts`: the `BrnCollapsiblePresence` import is replaced in the same way, and the class is still used in `hostDirectives`.

Copies that are not recorded are damaged in the same way. The bug is older than the branch, but commit d3… "keep the 1.x rename fixes off generated helm copies and 2.0 code" (de3383d8) says it fixes this. The new spec covers only recorded, unchanged copies.

**Fix:** match a whole helm import (`from '<alias>/<library>'`) instead of a substring. On 2.0, also skip helm library files whatever their record says.

### HIGH 2 · The run that raises brain to 2.0 skips fixes, reports them as `fixed`, and they never come back · `healthcheck/generator.ts:64,127`, `utils/rewrite-files.ts:46` · ran, regression for select, toggle and menu
All `detect` calls run on 1.x. The first fix then raises brain to `^2.0.0`. After that `usesOnlyBrain` returns true, so the later fixes skip files that `detect` had just flagged.

**Scenario:** brain is `^1.11.3`, `latest` is 2.0.0, and the run uses `--autoFix`. The components import only the brain library, and the helm parts come from a barrel.

| File | Result on this branch | Result on main |
| --- | --- | --- |
| `BrnSelectImports` with `<brn-select>` | unchanged | migrated |
| `BrnMenuTrigger` with `[brnMenuTriggerFor]` | unchanged | import and attribute renamed, `BrnMenuTrigger` left in `imports` |
| `BrnToggle` with `<button brnToggle hlm>` | template becomes `hlmToggle`, the brain import stays | both changed |
| `BrnCollapsibleImports` with `<brn-collapsible>` | unchanged | unchanged (old bug) |

The JSON report says `fixed: true` for all four. In run 2 all four checks report `success`, so nothing tells the user.

**Fix:** decide "released" once, before the fixes, and pass it to them. Or run the version fix last. Or, when the version fix crosses 2.0, stop the other fixes and mark them as not run.

### HIGH 3 · The toggle fix now removes `BrnToggle` from files it used to leave alone · `migrate-toggle/generator.ts:81-93` · ran, regression
The old guard needed a single-quoted import of the spartan toggle library. The new guard is only `\bBrnToggle\b`. The class is cut from every `imports: [...]`, but only one exact import statement is removed.

**Scenarios:** in each one the template keeps `<button brnToggle>`, which is now a dead attribute. There is no compile error, and the button stops toggling.
- `import { BrnToggle } from "@spartan-ng/brain/toggle"` with double quotes, on 1.x: `imports: [BrnToggle, X]` becomes `imports: [X]`. Main changed nothing.
- `import { BrnToggle } from '@my/ui'` through the user's own barrel, on 2.0: same result. Main changed nothing. This is valid 2.0 code, and `usesOnlyBrain` cannot see it.

There is a related case where `detect` also asks for the fix. On 2.0, a file that imports `BrnToggle` and `HlmToggleGroupImports` loses `BrnToggle`, because `HlmToggleGroup` contains `HlmToggle`. The plain single-quoted 1.x file without `hlm` breaks in the same way, and that also happens on main.

**Fix:** require an import of `BrnToggle` from `@spartan-ng/brain/toggle` with either quote style. Remove the class only when no `brnToggle` is left in the component's template.

### HIGH 4 · Toggle findings that the fix never resolves · `healthchecks/brn-toggle.ts:24-27`, `migrate-toggle/generator.ts:85-93` · ran, regression
`detect` flags any file with the exact import line. The fix now deliberately leaves host directives and constants alone.

**Scenario:** on 1.x, `@Directive({ hostDirectives: [BrnToggle] })` or `export const PARTS = [BrnToggle]` gives a fixable Error on runs 1, 2 and 3. Each fix changes nothing and is reported as fixed. Main removed the class, which broke the code but ended the finding. The new test "should keep BrnToggle and its import where it is a host directive" checks only the generator.

The same loop exists on 2.0 for select (also on main): a file that imports `BrnSelect` from brain and `HlmSelectImports` from helm is flagged on every run and never changed.

**Fix:** let `detect` flag exactly what the fix changes, as the branch already does for input otp with `hasLegacyMaxLengthInput`.

### MEDIUM 5 · User code that combines 2.0 brain parts with helm parts is broken · `utils/rewrite-files.ts:49` · ran, also on main
The skip covers only files without helm parts. On 2.0, these files are flagged and rewritten:
- `BrnCollapsiblePanel` with `HlmCollapsibleImports`: the brain import is replaced by a second `HlmCollapsibleImports` import. `viewChild(BrnCollapsiblePanel)` no longer resolves.
- `BrnMenuItem` with `HlmMenubarImports`: the import becomes `HlmDropdownMenuImports`, and `BrnMenuItem` stays in `imports`.
- `BrnSelectImports` with `HlmSelectImports`: `BrnSelectImports` is removed, so brain parts in the template go dead.

The second run is silent, because the import that triggered the check is gone.

**Fix:** on 2.0, look for 1.x-only names (`<brn-select`, `<brn-collapsible`, `brnMenuTriggerFor`), not for the entry point.

### MEDIUM 6 · The toggle selector fix does not skip brain-only files, and it still joins lines · `migrate-toggle/generator.ts:17,48` · ran, also on main
- `detect` and `updateImports` call `usesOnlyBrain`; `replaceSelector` does not. When another file triggers the fix, a brain-only 2.0 file with `brnToggle hlm` gets `hlmToggle` while it still imports only `BrnToggle`.
- `replaceBrnToggle` still runs `replace(/\s+/g, ' ')` on everything up to the next `<`. The branch fixed this same fault in the collapsible fix.

**Scenario:** a component whose inline template ends with `<input brnToggle hlm type="button" />` becomes one line: `… }) export class A { // the state public readonly on = signal(false); }`. The rest of the class is now a comment. It needs `brnToggle` on the last tag before the code, so it is rare, but it destroys the file.

### MEDIUM 7 · The toggle-group fix was left out · `healthchecks/brn-toggle-group-2.ts` · ran, file not in the diff
`toggle-group` also keeps its name in 2.0. On 2.0, a brain-only component with `imports: [BrnToggleGroup]` and `<div brnToggleGroup>` is flagged. The fix empties `imports` and removes the import, so the attribute goes dead without an error. It needs the same skip as the other four.

### MEDIUM 8 · Recorded tabs copies the CLI cannot locate still change silently · `healthchecks/tabs-2.ts:220,274` · ran; that main does the same was only read
`owned(file)` counts a recorded, unchanged copy as a 2.0 copy. `updateHelmCopies` finds a library only through an exact `<alias>/tabs` path in the root tsconfig.

**Scenario:** components.json records the copies, and the tsconfig has a wildcard path `@spartan-ng/helm/*` or no path. The user accepts the tabs fix. The pages get `activateOnFocus`, the old list copy stays and ignores it, and `tabs-activation` is recorded as applied. `Helm copies` does not ask, and run 2 reports nothing. The CLI writes exact paths itself, so this needs a tsconfig that was edited by hand.

**Fix:** treat an owned tabs copy as 2.0 only if it is in `replaced` or its state is `current`. Otherwise report it and do not record the migration.

### LOW 9 · `detect` can record tabs as done while the 1.x copies remain · `healthchecks/tabs-2.ts:293` · ran
If every list already has `activateOnFocus` and the copies are old, `detect` finds nothing and records `tabs-activation`. If the user declines `Helm copies`, the lists' `activateOnFocus` is ignored. A `Helm copies` warning remains, but it does not mention this effect. A workspace gets here if an earlier CLI wrote the lists and `Helm copies` was declined.

**Fix:** do not settle while `replaced` is not empty.

## Answers

### (a) Skipping brain-only files on 2.0
**The idea is right, but the test for it is wrong in both directions.**

- **Who gains:** 2.0 users who build on brain without helm. Their valid code is no longer flagged or rewritten.
- **Who loses:**
  - 1.x code that imports only brain and gets helm from a barrel. On 2.0, `<brn-select>` and `[brnMenuTriggerFor]` now give no finding from their old checks. I also ran `menus-2` on the menu case, and it reports nothing. The old menu and select rewrites were incomplete, so not rewriting is defensible. Saying nothing is not: it should be a manual finding.
  - Users who are raised to 2.0 in the same run (finding 2).
- **Who is still not protected:** files that combine brain and helm parts (finding 5), the user's own menubar and collapsible copies (finding 1), and toggle-group (finding 7).

**Are detect and fix consistent?**

| Check | In a run that stays on one version | In the run that raises brain |
| --- | --- | --- |
| menu | same skip in both | no |
| select | same skip, but some flagged files are never changed (finding 4) | no |
| collapsible | same skip in both | no |
| toggle | no (findings 4 and 6) | no |

### (b) Tabs fix and `Helm copies`
I ran all four answers for each kind of copy, with a second run after each.

| Copies | Both accepted | Tabs only | `Helm copies` only | Both declined |
| --- | --- | --- | --- | --- |
| Unchanged, recorded | done in one run | done, tabs copy replaced too | copies new, lists still reported | nothing changed, still reported |
| Unchanged, not recorded, known release | same | same | same | same |
| List changed or marked `custom` | its lists are left, the copy is reported | same | same | same |
| Root changed | lists written, root reported, not recorded as done | same | lists still reported | still reported |
| Index changed | done; missing files reported | done; missing files reported | lists still reported | still reported |
| Paginated list changed | done; copy reported by `Helm copies` | same | lists still reported | still reported |
| Recorded, no exact tsconfig path | **silent change** | **silent change** | lists still reported | still reported |

- The main goal is met: with exact tsconfig paths, accepting tabs and declining `Helm copies` no longer loses select-on-focus.
- Two paths are not clean: finding 8 is silent, and finding 9 leaves only an indirect warning.
- With `Helm copies` only, or both declined, the tabs are already manual because brain is 2.0. That is reported on every run, so it is not silent.
- `activateOnFocus` on `hlm-paginated-tabs-list` looks as if helm does not pass it on, but it does. The Angular compiler accepts the binding and rejects a made-up one next to it.

### (c) Fixes that can damage user code

| Type of damage | Where |
| --- | --- |
| Wrong rewrites | findings 1, 3, 5, 6, 7 |
| Matches too much | `Hlm<Library>` as a substring (1, 3); the bare `\bBrnToggle\b` guard (3) |
| Matches too little | the single-quoted import statement (3) |
| Flagged but not changed by the fix | finding 4 |
| Reported as fixed but not done | finding 2 |
| Not stable over runs | A correct 2.0 workspace is damaged on any later run (1, 5, 7). The unmodified-copies probe was stable in runs 2 and 3 |
| Deleted files | None wrongly deleted in my probes. Obsolete files that import each other go in one run, and by reading, one that a kept library file imports stays |

I found no damage from the Floating UI check, the input otp change, the collapsible line-break and CSS variable fixes, or the upgrade message. The upgrade message is correct, but finding 2 makes it incomplete.

## Checks
- `vitest` for the health checks, the migrate generators and `base/lib`: 69 files, 1039 tests passed.
- Prettier, `tsc` on `libs/cli/tsconfig.lib.json`, ESLint on the changed CLI files, and commitlint on the branch: no findings.

## Not checked
- The real stage 5 packages, a real app, or a build after migration. "Broken" means that names or directives are visibly missing in the output.
- Any behaviour in a browser: the Playwright version the repo needs is not installed here.
- The real list of released digests and the real styles. The probes used digests of the current 1.x templates.
- `pnpm ratchet`, the full test suite, the full build and `pnpm typecheck`.
- Angular CLI mode beyond the existing spec, and buildable or npm-workspace setups.
- The claims in the handoff file, and the pull request body.

The review worktree is removed, and nothing in the main checkout was changed.
```

## Independent review of 65b09f24, unedited

H1 to H4, M1 to M5 and the low findings on toggle, toggle group, the trigger step, the dialog context and the empty
tooltip are handled in `f5687d6c`, and the unstyled copy of the current template in `7e1b72f6`.

```text
# Review: `git diff a47cd5e3..65b09f24 -- libs tools apps`

**Verdict: request changes.** Two fixes now damage brain 2.0 code that a47cd5e3 left alone (H1, H2). The toggle group fix breaks working templates on both majors (H3). A brain version that cannot be read is treated as 1.x, so valid 2.0 code gets rewritten (H4). The helm digest list and its CI check hold up.

"Ran" means I ran a probe spec at 65b09f24. "Ran on both" means I also ran it at a47cd5e3. Paths are relative to `libs/cli/src/generators/` unless they start with `libs/`.

## HIGH

### H1. The select sign matches a real 2.0 element, and the fix breaks the template · `migrate-brn-select/generator.ts:6` · ran on both; new in this range
`/<hlm-select-scroll-(?:up|down)\b/` also matches `<hlm-select-scroll-up-button>`, because `\b` matches before a `-`. That element is a 2.0 selector (`libs/helm/select-next/src/lib/hlm-select-content.ts:30,48`).

Two examples on brain `^2.0.0`:
- **`<brn-select>` around `<hlm-select-content *hlmSelectPortal><hlm-select-scroll-up-button />…`**
  - The content becomes `<hlm-select-content *hlmSelectPortal *hlmSelectPortal>`. Angular does not allow two structural directives on one element.
  - `brn-select` becomes `hlm-select`, an extra group is added, and `BrnSelectImports` is removed.
- **`<div brnSelect>` with that button**
  - `BrnSelectImports` is removed and the directives stay in the template, so the select stops working.

At a47cd5e3 the smaller probe (`<brn-select>` around the button) gave no finding and no change.

**Fix:** end both signs with `(?![\w-])`, and add a 2.0 case with the scroll buttons to `VALID` in `code-of-1x.spec.ts`.

### H2. `brnToggle hlm` becomes `hlmToggle` where the component does not import the helm toggle · `migrate-toggle/generator.ts:22, 53` · ran on both
Line 53 rewrites the template of every file. Only the class removal checks for `HlmToggle`.

Input: `imports: [BrnToggle]` with `<button brnToggle hlm>`.
Result: `imports: [BrnToggle]` with `<button hlmToggle>`.

No directive matches the button any more. A static attribute gives no compile error, so the button silently stops toggling, and runs 2 and 3 report nothing.
- **On 2.0 this is a regression.** a47cd5e3 reported and changed nothing here.
- **On 1.x** a47cd5e3 also broke this case.

**Fix:** convert a template only when its component or module names `HlmToggle` or `HlmToggleImports`. Otherwise report it as not fixable.

### H3. The toggle group fix writes broken or ignored markup · `migrate-brn-toggle-group/generator.ts` · ran on both; older code, but now routed through the new sign
- **Mismatched tags.** `</brn-toggle-group>` is replaced everywhere in the file, but an opening tag only when it has `hlm`.
  - On 1.11.3, the valid brain-only `<brn-toggle-group type="multiple">…</brn-toggle-group>` ends with `</hlm-toggle-group>`. This happens on the first run.
  - On 2.0, a file with one `hlm` group and one plain group breaks the plain one.
- **Mangled import.** `/BrnToggleGroup,?\s?/` (line 40) has no word boundary, so `imports: [BrnToggleGroupImports]` becomes `imports: [Imports]`, which is undefined.
- **An input 2.0 does not have (line 92).** `multiple="true"` becomes `type="multiple"`. The 2.0 group has `multiple` and no `type` (`libs/brain/toggle-group-next/src/lib/brn-toggle-group.ts:83`).
  - The static attribute is ignored, so the group silently becomes single-select.
  - A 1.x run writes this and then raises brain to 2.0 in the same run. In my three-run probe, runs 2 and 3 reported nothing.
- **Items lose their directive.** The brain import is removed, but `brnToggleGroupItem` stays in the template and no helm import is added.

**Fix:** pair the opening and closing tags. Match whole identifiers. Keep `multiple` when `isRewriteReleased`. Report `type` on a 2.0 toggle group; `toggle-group-1x.json` already has the row `type-input`.

### H4. An unreadable brain version counts as 1.x · `healthcheck/utils/code-of-1x.ts:22` · ran; menu and select also ran on both, with the same result at a47cd5e3
`isRewriteReleased` is false for `catalog:`, `workspace:*` and `latest`. By reading, it is also false when only an app's own package.json declares brain. The visitor then visits every file.

With `catalog:` (toggle group also with `workspace:*` and `latest`), these valid 2.0 files were changed:
- `BrnToggleGroup` was removed while `<div brnToggleGroup>` stayed.
- `<brn-collapsible-panel>` became `<hlm-collapsible-panel>`, an element that does not exist.
- `BrnMenuImports` was replaced with `HlmDropdownMenuImports`, leaving `brnMenuItem` without a directive.
- `BrnSelectImports` was removed from under `brnSelect`.

This is older behaviour, but the new helper is the place that promises to tell 1.x from 2.0. The 2.0 checks already refuse in this case (`skipReason`: "Could not read the @spartan-ng/brain version").

**Fix:** when `majorOfBrain` is null, use the installed version or `startedOn`. If those are missing too, use the 2.0 signs or skip.

## MEDIUM

### M1. The tabs step suggests the wrong input first for a static `tab="a"` · `healthcheck/healthchecks/removed-names-2.ts:49-57` · message ran; semantics read
It prints "write `value`, or `defaultValue` where the parent does not follow the tab". A static `value="a"` is controlled in 2.0, so the tabs would never change. The repo's own row `value-controlled` in `tabs-1x.json` says a static `tab="x"` becomes `defaultValue`.

**Fix:** for a plain attribute, name only `defaultValue`. The spec case `<hlm-tabs tab="a">` currently expects `value`.

### M2. `brnSelectMultiple` gets a helm answer · `removed-names-2.ts:42` · ran
`<div brnSelectMultiple>` prints "write `hlmSelect multiple`". For brain-only code the answer is `brnSelect multiple`; the 2.0 `BrnSelect` has that input. Following the printed step without a helm import gives another silently dead attribute.

### M3. Several 1.x forms that fail silently on 2.0 are not reported by any check · `removed-names-2.ts` · ran the whole generator three times
These give no compile error, and nothing reported them:
- `<hlm-drawer state="open">`. `MODAL` and `TRIGGER_FOR` leave out drawer, and the 1.x drawer extends the dialog.
- `(stateChanged)` and `(closed)` on sheet, and `(stateChanged)` on dialog. An unknown output is only a DOM listener that never fires. Popover does report `stateChanged`.
- `brnTabs="a"`. The helm `tab` is reported, but the brain form is not. The same run rewrote the triggers inside it.
- `expanded` and `(expandedChange)` on `<brn-collapsible>`, and `state` and `(stateChange)` on `hlmToggle`.
- `type="multiple"` on a 2.0 toggle group (see H3).

### M4. "Nothing tells the two apart" is not true for collapsible · `healthcheck/healthchecks/brn-collapsible.ts:9` · read, plus the M3 run
1.x has `expanded` and `expandedChange`; 2.0 has `open`, `defaultOpen` and `openChange`. With `null`, all 1.x root code is skipped silently on 2.0. Rewriting to helm is rightly off, but these names should be reported.

### M5. The first run on 1.11.x removes imports that brain-only code needs · select and collapsible generators · ran on both; same at a47cd5e3
- `<div brnSelect>` with `BrnSelectImports` on `^1.11.3` ends with `imports: []`.
- `<div brnCollapsible>…<div brnCollapsibleContent>` ends with `HlmCollapsibleImports`, but keeps `brnCollapsible` and `brnCollapsibleContent`. Only the trigger is renamed.

Both APIs are valid in 1.0.0 and 1.11.3; I checked the published packages. The select sign could be used on 1.x as well.

## LOW

- **`migrate-brn-toggle-group/generator.ts:6`** (ran): on 2.0 the sign misses `<brn-toggle-group [disabled]="a > b" hlm>` because of `[^>]*`, and `hlm/>`. There is no report. The toggle migration's `TAG` regex handles both.
- **`migrate-toggle/generator.ts:36`** (ran): `import { BrnToggle as T }` on 1.x beside the helm toggle is offered as fixable on every run. Each run only adds a space to the import.
- **`migrate-toggle/generator.ts:22`** (ran): `<button #t="brnToggle" brnToggle hlm>` becomes `<button #t="hlmToggle" brnToggle>`. The first match is replaced, not the attribute. `class="x hlm y"` loses its `hlm` class and counts as the marker.
- **`removed-names-2.ts:37`** (read): the handle step does not say to replace `hlmDialogTriggerFor` with `hlmDialogTrigger`. `[handle]` alone on a button has no directive.
- **`removed-names-2.ts:62`** (ran): `injectBrnDialogContext<Array<{ a: () => void }>>({ optional: true })` is missed because the type contains parentheses. The compiler should still report the extra argument.
- **`healthcheck/healthchecks/tooltip-2.ts:49`** (ran): `hlmTooltip=""` is reported, although it is the same as the bare 2.0 root.
- **`helm-copies.ts`, `hasHelmOfEarlierRelease`** (ran): an unstyled copy of the current template counts as "earlier release", because only `STYLES` are compared. The `ui` generator would then not write `startedOn`.

## Answers

**(a) Signs and order.**
- **Can valid 2.0 code match?** Yes for select (H1). The menu and toggle group signs matched nothing in 1,205 repo files that use `-next`. The only select hit was the helm select's own content file, which the fix skips.
- **Can 1.x code be missed silently?** Yes: collapsible always (M4), and toggle group in the forms under LOW. The menu sign also misses a component whose template is not beside it and has none of the signs, when its helm import uses double quotes.
- **Are detect and fix consistent?** They visit the same files. Detect only checks imports, so on 1.x it offers fixes that do harm (H3, M5). For toggle, detect and fix share one function; the alias case is the only one I found that stays fixable forever.
- **Is running the version fix last safe?** Yes, and it is better than before. All fixes see the version that detection saw, and the version fix re-reads package.json. One consequence is that 1.x fixes now write 1.x names just before brain becomes 2.0, so a later run must know them. It does for menus, but not for the toggle group `type`.

**(b) Toggle migration.** Better than before: templates keep their line breaks, the class stays while a template needs it, and modules and template files are read. The wrong rewrites are H2 and the LOW toggle items. H2 is the blocker.

**(c) `unstyled` entries.**
- **Can a changed copy be overwritten?** I found no way. The digest keeps class strings exact, a digest in components.json is checked first, and `custom` wins. Someone who keeps the placeholder classes on purpose, to style them, would be replaced unless the file is marked `custom`. Without a `style` in components.json, the replacement is in vega.
- **Is every earlier entry kept?** Yes. There were 5,622 file/digest/style entries and now there are 6,551; none are gone, and all 929 new ones are `unstyled` (ran). Rendering the published CLI 1.0.0 and 1.11.3 again gave no difference in the list (ran).
- **Does CI still protect the list?** Yes. `--check --base a47cd5e3` passes. With the `unstyled` entries of one file deleted, it fails for both the missing current entry and the removed ones (ran). It cannot tell whether an added digest is genuine.

**(d) Tooltip 2.0 and "Names 2.0 does not have".**
- **False positives:** none on real 2.0 code in the 1,205 files; the two tooltip hits there are 1.x tooltips. Two artificial ones are `hlmTooltip=""`, and `[state]` on a user component that also carries `hlmDialog`.
- **Missed forms:** M3.
- **Are the steps right?** All tooltip steps match the `-next` sources: `side`, `sideOffset`, `disabled` and `openChange` on the root, `delay` and `closeDelay` on the trigger, helm default 4. In the names check, `open`, the three `createBrn…Handle` functions, `<hlm-select multiple>` and `BRN_DIALOG_CONTEXT` exist as printed. The static `tab` step (M1) and the `brnSelectMultiple` step (M2) are wrong, and the trigger step is incomplete.

**(e) Fixes that can damage user code.** All damage I found happens on the first run: H1 to H4, M5, and the LOW toggle rewrites. Runs 2 and 3 changed nothing more, except the extra space in the alias case. They also do not report what run 1 broke.

## Not checked

- I did not compile any rewritten template with Angular. "Silently dead" and "does not compile" come from selectors, inputs and Angular's rules.
- I did not run a real workspace, the Angular CLI wrapper, older `@nx/devkit` versions or the interactive prompts.
- I rendered only CLI 1.0.0 and 1.11.3 against the list, not every release.
- I read the `tabs-2.ts` change and ran its specs, which pass, but did not probe it. I did not check the docs page data against the maps.
- I did not run lint, format, the ratchet or the full test suite. The 8 related spec files pass (133 tests), and a `tsc` run on the CLI library config printed no errors.
- The main checkout now has uncommitted work (`tooltip-rewrite.ts`, `tooltip-2-rewrite.spec.ts`, edits to `removed-names-2.ts`, `tooltip-2.ts` and others). It is not part of this review and may already change some findings under (d).
```

## Independent review of 2e08cee7 and f5687d6c, unedited

H1 to H4, M1 to M4 and most low findings are handled in `11f5ea0f`. The unstyled copy of the current template and the
findings with a hard to read first line are handled in `7e1b72f6`.

````text
# Second review: `2e08cee7` (tooltip rewrite) and `f5687d6c` (answer to the first review)

**Verdict: request changes.** Most earlier findings are resolved, and the exact cases from the first review now behave. Four things should be fixed first:
- H1: the new engine removes a brain class that is still used, in files without semicolons.
- H2: select and collapsible still strip imports from modules and shared arrays.
- H3: a tooltip on an SVG child breaks.
- H4: every rewritten tooltip opens later and loses its arrow, and nothing says so.

"Ran" means a probe at f5687d6c. Paths are relative to `libs/cli/src/generators/` unless they start with `libs/`.

## HIGH

### H1. In a file without semicolons, `BrnToggle` is removed while the template still uses it · `healthcheck/utils/brain-to-helm.ts:115` · ran; new in f5687d6c
`templateOf` strips imports with `/^\s*import\b[^;]*;/gm` before it looks for uses. With `semi: false`, that match runs from the first import to the first `;` anywhere, and can swallow the template.

```ts
import { BrnToggle } from '@spartan-ng/brain/toggle'
import { HlmToggle } from '@spartan-ng/helm/toggle'

@Component({
  imports: [BrnToggle, HlmToggle],
  template: '<button brnToggle></button><button hlmToggle></button>',
  styles: ':host { display: block; }',
})
```

- **On `^1.11.3`**, run 1 removes `BrnToggle` from the imports and keeps `<button brnToggle>`. The toggle is dead, with no compile error.
- **On `^2.0.0`** the same happens when the file also has one `brnToggle hlm`, and runs 2 and 3 report nothing.

The toggle group uses the same engine, so it is exposed too (read).

**Fix:** remove the import statements by their TypeScript nodes, or search only the template text (`templateTextsOf`). Add a case without semicolons.

### H2. Select and collapsible still remove imports that another file needs · `migrate-brn-select/generator.ts:9,33`, `migrate-collapsible/generator.ts:11,34` · ran on `^1.11.3`
`usesBrainSelectParts` and `usesBrainCollapsibleParts` look only at the file and its own templates. A module or a shared array has none.

- `@NgModule({ imports: [BrnSelectImports], declarations: [A] })`, with `<div brnSelect>` in A's template, becomes `imports: []`.
- `export const UI = [BrnSelectImports, CommonModule]` becomes `[CommonModule]`, while a component that imports `UI` uses `brnSelect`.
- A module with `BrnCollapsibleImports` gets `HlmCollapsibleImports`, while the template keeps `brnCollapsible` and `brnCollapsibleContent`.

All three are valid 1.11 code, offered as fixable, and broken on the first run. Runs 2 and 3 report nothing.

**Fix:** for a file that is not a component, check all templates, as `brain-to-helm.ts` does for modules, or do not offer the fix.

### H3. A tooltip on an SVG child is rewritten into one that never shows and throws · `healthcheck/utils/tooltip-rewrite.ts:21, 32` · ran, rendered in Chromium
`isNative` accepts every name without a hyphen. `<svg><circle hlmTooltip="Dot"/></svg>` puts `<hlm-tooltip-content>` inside the `<svg>`, so Angular creates it in the SVG namespace.

Result: an `SVGElement` with a 0 × 0 rectangle, plus `TypeError: className.split is not a function`. The same markup outside an SVG renders correctly.

**Fix:** return null when an ancestor is `svg` or `math`. A tooltip on the `<svg>` element itself is not affected by this.

### H4. Every rewritten tooltip changes behaviour without a word · `healthcheck/utils/tooltip-rewrite.ts` (returned edits), `healthcheck/migrations/tooltip-1x.json` · ran, rendered both versions

| `hlmTooltip="Dot"` | 1.x helm | rewritten |
| --- | --- | --- |
| Opens after (measured) | 39 ms | 644 ms |
| Arrow | yes | no |
| Default offset (read) | 8 | 4 |

- 1.x has a `showDelay` default of 0; 2.0 has a `delay` default of 600. The tooltip map has no row for this.
- The 2.0 content draws no arrow itself; the rewrite does not write `<hlm-tooltip-arrow />`.
- The offset has a notice row (`default-gap`), but the finding does not mention it.

The code comment says the edits apply "where the template and its component show that nothing else changes". That is not true today.

**Fix, for the owner to choose:** write `delay="0"` and the arrow, or take the new defaults on purpose and say so in the finding and in a map row for the delay.

## MEDIUM

### M1. Having the helm part "somewhere" is too weak a condition · `healthcheck/utils/brain-to-helm.ts:99-102`, `healthcheck/utils/tooltip-rewrite.ts:44` · ran
- **Unrelated module.** Any `@NgModule` in the workspace that names `HlmToggle` allows conversion of every component without `imports:`. If A belongs to a module that has only `BrnToggle`, its `<button brnToggle hlm>` still becomes `<button hlmToggle>` and is dead. On 2.0 the later runs report nothing.
- **Two components in one file.** The test reads the whole file. With `HlmToggle` in A and only `BrnToggle` in B, B's template is converted and B's import removed.
- **Tooltip, same cause.** B with `imports: [HlmTooltip]`, next to A with `HlmTooltipImports`, is rewritten to parts that B does not import.

**Fix:** read the `imports` array of the component that owns the template. For a module, require that it declares the component. Otherwise report the file as unclear.

### M2. A rewrite inside an `i18n` element changes the translated message · `healthcheck/utils/tooltip-rewrite.ts:32` · ran; messages compared with Angular's parser
`<p i18n>Press <button hlmTooltip="Save">S</button> now</p>` gets a new message that contains the container, the content element and the word "Save". Generated ids no longer match, and existing translations with an `@@id` lack the new placeholders.

**Fix:** return null when an ancestor has `i18n`.

### M3. New false positive in the dialog context check · `healthcheck/healthchecks/removed-names-2.ts:88` · ran; new in f5687d6c
`<[^;]*?>` can run past the call to a later `>(`. These valid 2.0 lines are reported as `injectBrnDialogContext(options)`:
- `x(injectBrnDialogContext<A>(), inject<B>(TOKEN));`
- without semicolons: `ctx = injectBrnDialogContext<A>()`, then `open = signal<boolean>(false)` on the next line

**Fix:** find the call with the TypeScript parser and check `arguments.length > 0`.

### M4. Lossy toggle group rewrites on 1.x · `migrate-brn-toggle-group/generator.ts:15-19` · ran
- `<brn-toggle-group hlm multiple>` (no value) keeps `multiple`. The 1.x group has only `type`, so it is silently single-select. `[multiple]="true"` is kept too and should not compile.
- `(change)` is kept on `<hlm-toggle-group>`. The 1.x helm group exposes only `valueChange`, so the handler never gets the group's event. The 2.0 names check does not report `change` either.

**Fix:** write `type="multiple"` for the bare attribute. Leave elements with a bound `multiple` or with `(change)` as unclear.

## LOW

- **`tooltip-rewrite.ts:65`** (ran): `#hlmTooltip="hlmTooltip"` gets past the reference check, because `own` filters by name and not by kind. The reference stays on the trigger, which no longer exports that name.
- **`tooltip-rewrite.ts:91`** (ran): `#position` on the element is moved to the container and renamed `#side`, so `go(position)` loses its reference.
- **`tooltip-rewrite.ts`** (ran): content under `ngNonBindable` is rewritten, which changes text shown as an example. An element with both `hlmTooltip="a"` and `[hlmTooltip]="b"` keeps the second binding, which 2.0 does not have.
- **`tooltip-rewrite.ts`** (ran): an inner element that the tag scanner cannot read, such as `<hlm-dialog [class.w-1/2]="a">`, is not seen, so the outer element is rewritten.
- **`brn-select.ts:26`, `brn-collapsible.ts:32`** (ran): when the fix is not offered, the message still says to accept it.
- **`migrate-toggle/generator.ts:18`** (ran): `brnToggle hlm #t="brnToggle"` on 2.0 is neither changed nor reported. `<div brnToggleGroup hlm>` on 2.0 is not either.
- **`removed-names-2.ts`** (ran): some first lines are hard to read, because the `to` field of a map row is a description. Example: "type becomes multiple = input<boolean | undefined>(undefined); not set means the value of …".

## Answers

### 1. Earlier findings

| Finding | Status | Ran |
| --- | --- | --- |
| H1 select sign | Resolved | yes |
| H2 toggle without helm | Resolved for one component per file; partly in M1 cases | yes |
| H3 toggle group | Resolved: closing tags, whole names, `multiple="true"` on both majors, `type` reported on 2.0. Rest in M4 | yes |
| H4 unreadable version | Resolved for `catalog:`, `workspace:*` and `latest` | yes |
| M1 tabs step | Resolved: names `defaultValue` for a static value | yes |
| M2 `brnSelectMultiple` | Resolved | yes |
| M3 silent 1.x forms | Resolved for all listed forms | yes |
| M4 collapsible | Resolved by the names check | yes |
| M5 brain-only on 1.11 | Partly: components yes, modules and shared arrays no (H2 above) | yes |
| Low: group sign | Resolved | yes |
| Low: alias import | Resolved: no fix offered, no added space | yes |
| Low: `#t="brnToggle"`, class `hlm` | Resolved: both left alone | yes |
| Low: handle step | Resolved | yes |
| Low: context with nested generics | Resolved, but caused M3 above | yes |
| Low: `hlmTooltip=""` | Resolved | read |
| Low: `hasHelmOfEarlierRelease` and unstyled copies | Not addressed: `helm-copies.ts` is in neither commit | read |

### 2. Tooltip rewrite
- **Can it break a template?** Yes: SVG children (H3), a component without the parts (M1), and the two reference cases (LOW).
- **Can it change behaviour silently?** Yes: H4 for every tooltip, and M2.
- **Can it change something in a second run?** No. In about 40 templates, runs 2 and 3 changed nothing. With nested tooltips, the inner one is written and the outer one stays reported.
- **Conditions that held:** siblings, `*ngFor`, `*ngIf … else`, `*ngSwitchCase`, table cells, unclosed `<li>`, entities, templates joined from strings, and children of user components, also through `@if` and `ng-template`. The `SELECTING` list covers the current helm components with a selecting `<ng-content>` that I found.

### 3. `brain-to-helm.ts`
- **Wrong or lossy on 1.x:** H1, M1, M4.
- **Wrong or lossy on 2.0:** H1 and M1.
- **Do detect and fix disagree?** No. Both use the same result, and I found no case that stays fixable. What is missing is a report after a wrong conversion on 2.0.

### 4. Removed names check
- **New false positives:** M3 is the only new one. In 1,205 repo files that use `-next`, the names check reported nothing, and the tooltip check reported one 1.x tooltip. `[state]` or `(closed)` on a user component that also carries `hlmDialog` is still reported, as before.
- **Are the new steps right?** Yes, checked against the sources (read). `openChange` and `openChangeComplete` exist and emit booleans on dialog, alert dialog, sheet and drawer. `handle`, the create functions and the trigger names are right. So are `pressed`, `defaultPressed` and `pressedChange` for toggle, `open`, `defaultOpen` and `openChange` for collapsible, and `multiple` for toggle group.

## Not checked

- I rendered only the SVG, `*ngFor` and plain tooltip cases. The other rewritten templates were read, not compiled by me; the commit's own spec that compiles templates with strict checks passes.
- The browser version the repo expects was not installed, so I used an older Chromium headless build.
- I did not run a real workspace, the Angular CLI wrapper or the interactive prompts.
- I did not probe a project whose 1.x helm tooltip copy is customised and kept. By reading, templates are rewritten there too, although that copy has no 2.0 parts.
- I did not run lint, format, the ratchet or the docs check. The CLI generator and tooltip specs I ran pass (381 tests), and `tsc` on the CLI library printed no errors.
- The branch has moved to e53a5ba2 since; I did not review that commit.
````

## Independent review of 11f5ea0f, unedited

By an agent that had seen no earlier review. All eight findings are handled in `3209d597`, with tests. The next
review covers `7e1b72f6` and `3209d597`. Open, all from the answers and rare:

- The tooltip rewrite reads only the `.ts` file beside a template. A second component on the same template may lack the
  helm parts.
- A native parent that is an app component and selects its children (`<ng-content select="h2">`) no longer gets the
  wrapped child.
- `ns.injectBrnDialogContext(...)` and an aliased import of it are not reported.

localess was migrated again with `3209d597`: the same findings, the same 116 errors and the same 80 rewritten tooltips as
before. The app's own code imports no brain toggle, select or collapsible, so it does not test the fixes for those three.

````text
# Review of 11f5ea0f: `fix(cli): read which component owns a template before changing it`

**Verdict: request changes.**

Looking up the owner of a template is right, and it fixes real wrong conversions. But the commit also treats "no use found in an `@Component` template literal" as "not used". On brain 1.x the fixes now remove imports that stories, specs and constant templates need, where the parent commit left those files alone. The tooltip gate can also be opened by a helper function's name, and the new parsing is expensive.

"Ran" means a probe spec on 11f5ea0f. Where it says "regression", I ran the same probe on the parent commit too. "Read" means from the code only. Paths are under `libs/cli/src/generators/healthcheck/` unless they start with `migrate-`.

## Findings

### 1. HIGH · A brain import still in use is removed when its template is not a literal in `@Component` · ran, regression
`utils/brain-to-helm.ts:146-157`, `utils/code-of-1x.ts:49-62`

`templateTextsOf` only sees string literals of `template` directly inside `@Component({...})`. Every other template counts as "no use".

Storybook story on brain 1.x:
```ts
moduleMetadata({ imports: [BrnToggle, HlmToggle] })
render: () => ({ template: `<button brnToggle>x</button><button hlmToggle>y</button>` })
```
- **Now:** reported as fixable. The fix deletes `BrnToggle` from `imports` and its import statement, and the template keeps `brnToggle`. An unknown attribute on a native button is no error, so the toggle dies silently.
- **Parent commit:** not fixable, file untouched.

The same regression, all ran:

| Case | Toggle | Select | Collapsible |
|---|---|---|---|
| Story with `template` in `render` | broken | `imports: []` left | see below |
| `const VIEW = '...'; @Component({ template: VIEW })` | broken | `imports: []` left | see below |
| Testing Library ``render(`<button brnToggle>`, { imports: [...] })`` | broken | not run | not run |

- **Collapsible:** the import becomes `HlmCollapsibleImports` and the trigger becomes `hlmCollapsibleTrigger`, but `<div brnCollapsible>` stays.
- **`<button brnToggle hlm>`** in a story, in `@Component(config)` or in `@Component({...} as X)`: the parent converted it correctly. Now the element is not converted but its import is still removed. The file is announced as fixable, because line 159 drops it from `unclear`.

Stories and specs with string templates are common, so real 1.x workspaces will hit this. Brain 2.x is mostly protected by the `mayBeOn2` guard on line 152.

**Fix:** remove a class only when the rest of the file, with import declarations blanked by the parser, has no use either. That keeps the "no semicolons" fix and restores the old safety.

### 2. HIGH · Cost: whole-workspace parsing per file, and on every run · ran, regression
`utils/code-of-1x.ts:51-60`, `utils/brain-to-helm.ts:108-112, 146-155`

Synthetic workspace, components of about 150 lines, `detect` only:

| Files / modules with the import | Check | Parent | Now |
|---|---|---|---|
| 1000 / 1 | collapsible | 79 ms | 1.9 s |
| 1000 / 5 | collapsible | 78 ms | 10.3 s |
| 2000 / 10 | collapsible | not run | 41 s, and 42 s more for the fix |
| 1000 / 1 | toggle | 179 ms | 4.1 s |
| 1000 / 5 | toggle | 186 ms | 12.8 s |
| 2000 files, no spartan code at all | toggle | not run | 3.4 to 3.9 s |
| 2000 files, no spartan code at all | toggle group | not run | 3.1 to 3.6 s |

- `servesBrainParts` parses every `.ts` file again for each module, shared array, barrel or spec that has the import.
- `migrateBrainToHelm` parses every component, for toggle and again for toggle group. It does so on 2.x too, and again in each fix.

**Fix:** test the regex on the raw text before parsing. With `part.test(text) &&` in `hasPart`, 10.3 s fell to 0.4 s (ran). In `migrateBrainToHelm`, return early when no file matches `part.uses`, and cache parses per file.

### 3. HIGH · `helmHasParts` accepts a helper whose name contains `HlmTooltipTrigger` · ran with simulated 2.0 templates
`healthchecks/tooltip-2.ts:106`

The check is `includes('HlmTooltipTrigger')`. The 2.0 `hlm-tooltip.token.ts` exports `provideHlmTooltipTriggerConfigLayer`, which contains that text.

1. The user has added a line to the tooltip `index.ts`; `hlm-tooltip.ts` is unchanged.
2. Run 1: the tooltip fix is correctly not offered. The user accepts "Helm copies", which replaces `hlm-tooltip.ts` and adds only `hlm-tooltip.token.ts`. The index is kept and the parts file is not added.
3. Run 2: the tooltip fix is now offered, and writes `hlmTooltipTrigger`, `*hlmTooltipPortal` and `<hlm-tooltip-content>`. `HlmTooltipImports` is still `[HlmTooltip]`, so the templates use parts that do not exist.

**Related case (ran):** a customised `hlm-tooltip.ts` with an untouched index. Run 1 adds the parts files, so run 2 rewrites templates while `HlmTooltip` itself is still the user's 1.x directive.

It needs a customised helm copy and a second run, which is exactly the case the function is meant to protect.

**Fix:** require that the index's `HlmTooltipImports` contains the trigger, portal, content and arrow, and that `hlm-tooltip.ts` is not still 1.x.

### 4. MEDIUM · Collapsible: templates are converted while their module keeps the brain import · ran, regression
`migrate-collapsible/generator.ts:38, 74-77`

Module M imports `BrnCollapsibleImports` and declares A (`<brn-collapsible>`) and B (`<div brnCollapsible>`).
- **Now:** M is kept because of B, but A still becomes `<hlm-collapsible>`. A no longer compiles.
- **Parent commit:** M was switched to helm, so A worked and B silently died.

One attribute use anywhere in the workspace blocks every module. This hits NgModule apps on 1.x that mix both forms.

**Fix:** do not convert a template whose declaring module was kept.

### 5. MEDIUM · A file with both a component and a module is judged by its own templates only · ran, regression for toggle
`utils/brain-to-helm.ts:154`, `utils/code-of-1x.ts:52`

`Shell` and `AppModule` share a file, and the module also declares `B` from another file, which uses `brnToggle`. `BrnToggle` is removed from the module and B's toggle dies silently. The parent left it alone. Select does the same (`imports: []`), but already did before.

**Fix:** treat a file with any `NgModule` or shared array as serving the workspace.

### 6. MEDIUM · Tooltip delay: `setsDefaults` looks for the wrong things · ran
`healthchecks/tooltip-2.ts:112-118`

- **Later run:** the user followed the map and now has `provideHlmTooltipConfig({ delay: 300 })`. The function only knows the 1.x name, so newly rewritten tooltips get `delay="0"`, which wins over the config.
- **Any run:** `provideBrnTooltipDefaultOptions({ position: 'right' })` sets no delay, but still suppresses `delay="0"`. Those tooltips go from 0 to 600 ms and nothing says so.

**Fix:** also look for `provideHlmTooltipConfig`, and count either provider only when it sets a delay.

### 7. MEDIUM · The rewrite drops `aria-describedby` and `[attr.id]` from the trigger · ran in Chromium, already there before this commit
`utils/tooltip-rewrite.ts:11`

The 2.0 trigger binds both attributes on its host. After the rewrite, `<input aria-describedby="hint">` and `[attr.aria-describedby]="h"` render without the attribute, so the hint is lost to screen readers. `[attr.id]="h"` is replaced by a generated id, which breaks `<label for>`. A plain `id="own"` is kept.

**Fix:** leave elements with `aria-describedby`, `attr.aria-describedby` or `attr.id` as manual findings.

### 8. LOW
- **Same class name in two features** (`brain-to-helm.ts:114-119`, ran): two `List` components, where only the other one's module imports `HlmToggle`. The wrong one is converted and its toggle dies. Modules are matched by name, not by import. The parent had this too, more broadly.
- **Module `exports`** (`brain-to-helm.ts:81-84`, ran, not new): `BrnToggle` leaves `imports` but stays in `exports`. Angular rejects exporting something the module does not import (read).
- **Collapsible without semicolons** (`migrate-collapsible/generator.ts:38`, ran, not new): reported as fixable. The template is converted, but the import is not, because the fix looks for `collapsible';`.
- **Select says "by hand" but still writes** (`migrate-brn-select/generator.ts:50`, ran, behaviour not new): if another file makes the check fixable, `<brn-select>` is converted in the file reported as manual too. The new message makes this a visible contradiction.
- **Mixed file** (`brain-to-helm.ts:159`, ran): with one convertible and one unconvertible element, only "accept the fix" is shown. The other element appears on the next run.
- **Contrived** (ran): an unquoted `hlmTooltip=Save` inside a double-quoted TypeScript template gets `delay="0"`, which ends the string early.

## Answers

**1. `component-parts.ts`** (ran unless marked)

| Form | Result |
|---|---|
| Inline literals, CRLF, `templateUrl` with or without `./` or in another folder | read correctly |
| Spread beside literal `imports` and `template` | read correctly |
| Several components on one template (toggle) | correct: all owners must have the helm part |
| Several components on one template (tooltip) | wrong: only the sibling `.ts` file is read, so the template is rewritten although another component using it lacks the parts. Rare |
| `imports` from a constant, a shared module that re-exports helm, class expressions | missed, reported as manual. The parent converted these |
| Constant template, `@Component(config)`, `{...} as X` | element missed **and** its import removed (finding 1) |
| Same class name twice | wrong rewrite (finding 8) |
| Inheritance | base classes are not looked at. Angular does not inherit `imports`, so I expect no wrong rewrite (read) |

On its own the parser mostly misses. The wrong rewrites come from callers treating a miss as "unused".

**2. `brain-to-helm.ts`**
- Wrong or silent rewrites on 1.x: findings 1, 5 and 8.
- On 2.x I found no import removed wrongly.
- Detect and fix use the same function, so they agree on which files change. The message is wrong in the finding 1 cases and in mixed files.
- I found no 1.x toggle or toggle group use that lost its report. On 2.x more is reported than before.
- The new handling of `multiple` and `(change)` is right.

**3. `servesBrainParts`**
- Correct for a component with a literal template or a `templateUrl`.
- Wrong for stories, specs, constant templates and mixed files.
- "Any template of the workspace" is safe for the module itself, but causes finding 4.
- The cost is not acceptable without the raw-text check.

**4. Tooltip rewrite**
- Yes, it can still break a template: finding 3 on a later run, and the shared template case in answer 1.
- Yes, it can still change behaviour silently: findings 6 and 7.
- `helmHasParts` is right for an untouched copy and for a customised copy on the first run. It is wrong after "Helm copies" was accepted on a partly customised library.
- Declining "Helm copies" is fine, because the tooltip fix updates its own helm files.
- `setsDefaults` is not right (finding 6).
- A second run does not rewrite converted tooltips again.
- **Low risk (read):** a native parent that is an app component with `<ng-content select="h2">` passes `keepsChildren`, so the wrapped child would no longer be projected.

**5. `removed-names-2.ts`** (ran)
- **Better:** no more false hits on a later call, a comment, or a call holding only a comment. Generics containing `;` are now found.
- **New miss:** `ns.injectBrnDialogContext({...})`, which the parent found. An aliased import is still missed. Both are contrived.
- **False positives:** the `change` row also matches a native `(change)` on an element with `brnToggleGroup` or `hlmToggleGroup`, for example a form with inputs. It also matches a plain `change="x"`. Rare, and only a report.

## Not checked
- Lint, typecheck, build, the ratchet and the full test suite. I ran only the tooltip, code-of-1x and collapsible specs of the commit; they pass.
- A real 1.x or 2.x project, the full generator with prompts, Angular CLI workspaces and Windows.
- Finding 3 ran with 2.0 templates I made from `libs/helm/tooltip-next`, because the CLI still ships the 1.x tooltip. I did not compile the broken result.
- The timings come from an in-memory tree on one machine. Trust the ratios more than the seconds.
- The other rows and wording of the migration maps, and the docs page.

The probe worktree is removed and no tracked file in the repo changed. The test runs did write Vitest cache files under the shared `node_modules/.vitest`.
````

## Independent review of 7e1b72f6, 3209d597 and cc0b610c, unedited

By a new agent. No blocker and no high finding. Of the rest, only the lost test of the multiple select is fixed. All
others were open then: M1 to M3, L1 to L5, the partly closed 4, 8a and 8e, and the untested mutations. M1 (a half-migrated
select keeps `<brn-select>` and loses its import) is a regression of `3209d597`. M1, M2 and M3 leave broken code that a
second run does not report, so they came first: M1 to M3 are fixed in `44961440` and `ea17e970`.

```text
# Review of 7e1b72f6, 3209d597 and cc0b610c

## Verdict

**Request changes.** There is no BLOCKER and no HIGH.

- The regressions the previous review rated HIGH are closed: stories, tests and constant templates, the cost, and the tooltip helm check.
- Finding 4 and two bullets of finding 8 are only partly closed.
- 3209d597 adds one MEDIUM regression: a select template is left unconverted while its import is removed.
- cc0b610c changes only message text. It is fine, apart from one small loss of test coverage.

"Base" means 11f5ea0f. I ran the same probe specs on base and on 3209d597 and compared the output. cc0b610c changes none of the results for the eight findings.

## The eight findings

| # | Status | How checked (all ran) |
|---|---|---|
| 1. Import removed while a non-literal template uses it | **Closed** for the reported forms | Story, `const` template, config constant, Testing Library, TestBed and a toggle-group story: the file is unchanged and reported "by hand". Two rare forms still fail, see L1. |
| 2. Cost | **Closed** | See the timings below. |
| 3. `helmHasParts` accepts a helper name | **Closed** | Simulated the 2.0 helm with the `tooltip-next` sources over three runs, with "Helm copies" applied between runs. With an extra line in the index, or a customised root, the templates stay unchanged in every run. Base rewrote them in run 2. |
| 4. Template converted while its module keeps the brain import | **Partly closed** | The NgModule case is closed. The same break remains through a shared array or a shared module, see M2. |
| 5. File with a component and a module | **Closed** | Toggle: unchanged and "by hand"; the committed test covers select. |
| 6. Tooltip delay | **Closed** | `provideHlmTooltipConfig({ delay })` suppresses `delay="0"`; `position` alone does not. A spread or a variable counts as setting a delay, which is the safe choice. |
| 7. `aria-describedby` and `attr.id` | **Closed** | Static, `[attr.…]`, interpolated, `bind-attr.id` and `[aria-describedby]` are all left alone. `[id]` is still rewritten, which is right: the trigger has an `id` input (read). |
| 8a. Same class name in two features | **Partly closed** | Correct in run 1 when both components have the element. Wrong in run 2, and wrong in run 1 when only one has it, see L2. |
| 8b. Module `exports` | **Closed** | `BrnToggle` leaves `imports`, `exports` and the import statement. |
| 8c. Collapsible without semicolons | **Closed** | The import is converted and run 2 is clean. Double quotes still fail, see M3. |
| 8d. Select says "by hand" but writes | **Closed** | Inline and `.html` templates stay unchanged while another file is fixed. |
| 8e. Mixed file | **Partly closed** | Two messages when the second element has `hlm`. For `<b brnToggle hlm>` beside a plain `<b brnToggle>`, only "accept the fix" is shown; the plain one appears in run 2. |
| 8f. Unquoted `hlmTooltip=Save` | **Closed** | Covered by the committed test, which fails when the check is removed. |

### Timings

`detect` only, components of about 150 lines, one run each:

| Workspace | Check | Base | 3209d597 |
|---|---|---|---|
| 1000 files / 5 modules | toggle | 5826 ms | 71 ms |
| 1000 files / 5 modules | collapsible | 6127 ms | 21 ms |
| 1000 files / 5 modules | select | 5456 ms | 25 ms |
| 2000 files, no spartan code | toggle | 1472 ms | 69 ms |
| 2000 files, no spartan code | toggle group | 1334 ms | 56 ms |
| 2000 files / 10 modules | slowest of the four checks (toggle) | not run | 90 ms |
| 1000 files / 300 modules | slowest of the four checks (toggle) | not run | 596 ms |

## New findings on 7e1b72f6 and 3209d597

### MEDIUM

**M1. The helm select's own template counts as the user's brain select** · ran · partly a regression
`utils/code-of-1x.ts:50-70`, `migrate-brn-select/generator.ts:41, 68`

`isAnywhere()` searches every user file, including the 1.x helm copies in the workspace. `hlm-select-trigger.ts` contains `brnSelectTrigger` in every CLI release I unpacked (0.0.1-alpha.500, 1.0.0, 1.3.4 and 1.11.3). So the answer is always "yes" once the helm select is installed.

- **Regression, half-migrated component.** `page.component.ts` has `imports: [BrnSelectImports, HlmSelectImports], templateUrl: './page.html'`, and `page.html` has `<brn-select>`.
  - Now: the import is removed, `page.html` keeps `<brn-select>`, and run 2 reports nothing. The app should then fail to compile on an unknown element (read, not compiled).
  - Base: converted both files.
  - It needs a template whose name differs from its component file.
- **Not new in `detect`, NgModule apps.** With the real 1.0.0, 1.3.4 and 1.11.3 helm files, a module that imports `BrnSelectImports` is never fixable. It is told to "move the brain parts of its templates by hand", although no template of the user has any. Without the helm files the same app is fixable. Base also reported it as not fixable.

**Fix:** skip the helm select files in the search, as `isHelm` does for toggle. Find the component of an `.html` file by `templateUrl`, not only by the file name.

**M2. Finding 4 remains for shared arrays and shared modules** · ran · not a regression
`utils/code-of-1x.ts:67-69`

`shared.ts` has `export const SHARED = [BrnCollapsibleImports]`. Standalone A (`<brn-collapsible>`) and B (`<div brnCollapsible>`) both have `imports: [SHARED]`.

- `shared.ts` is kept because of B, but A becomes `<hlm-collapsible>` without a helm import.
- The same happens with `imports: [SharedModule]`, and for select with a shared array.
- The cause is that any `imports:` in a component counts as "serves itself", even when the brain class comes from elsewhere.

**Fix:** a component serves itself only when its own file names the brain import.

**M3. Collapsible with a double-quoted import is half converted** · ran · not a regression
`migrate-collapsible/generator.ts:39`

`import { BrnCollapsibleImports } from "@spartan-ng/brain/collapsible";` with `<brn-collapsible>` is announced as fixable. The template becomes `<hlm-collapsible>`, the import stays brain, and run 2 reports nothing. Double quotes are Prettier's default. The guard looks for the single-quoted text, although the replacement regex after it accepts both.

### LOW

**L1. Two template forms still lose their import** · ran
- `template: V`, where `V` is imported from another file: `BrnToggle` is removed and the toggle dies silently. Collapsible does the same. Not a regression.
- `template: '<button ' + 'brnToggle>x</button>'`: now `BrnToggle` is removed, while base left the file alone. The lookbehind rejects the quote before `brnToggle`. This is a regression, but contrived.

**L2. Same class name: wrong in run 2** · ran · not a regression, base was wrong in run 1
`utils/brain-to-helm.ts:136-137`

`|| isOnly` accepts a component even when the module's relative import points to another file. `isOnly` counts only the classes that were parsed, not every class in the workspace.

- **Both `List` components have `brnToggle hlm`:** run 1 is right. After it, `b/list.ts` no longer matches, so `a/list.ts` is the "only" `List`. Run 2 offers a fix for it and writes `hlmToggle`, although `a/module.ts` has only `BrnToggle`. The toggle dies silently.
- **Only `a/list.ts` has the element:** wrong in run 1 already.

I rate it LOW because it also needs an `hlm` attribute in a module without `HlmToggle`.

**L3. Select without a semicolon never settles** · ran · not a regression
`migrate-brn-select/generator.ts:42-44` leaves `import { } from '@spartan-ng/brain/select'`, and every later run reports the file as fixable again.

**L4. Any mention of the name now keeps the import** · ran · regression, harmless direction
- A comment such as `// was <button brnToggle hlm>`, or a class field named `brnToggle`, keeps an unused `BrnToggle` import. The file stays "by hand" after the fix.
- With the 0.0.1-alpha.500 helm copies, `hlm-toggle-group.ts` and `hlm-toggle-item.ts` contain such text. The import of a module is then never cleaned up; base did clean it.

**L5. Tooltip details** · ran
- `provideBrnTooltipDefaultOptions({ 'showDelay': 300 })`, with a quoted key, is not seen as a delay. Regression, contrived.
- A comment inside the `HlmTooltipImports` array makes a valid 2.0 index count as incomplete, so the fix is not offered. Regression, safe direction.
- Inside `<hlm-tooltip-provider [delay]="300">` the fix still writes `delay="0"`. Not a regression.

## Do the new tests prove what they say?

Mostly yes. I made 32 mutations, one at a time, and ran a selection of the related specs for each: 25 were caught and 7 survived.

**Caught, among others:** searching only decorator templates, ignoring `@NgModule`, `exports`, the memo of the workspace search, the semicolon, `keepsBrain` in both selector steps, the index check and the root check of the tooltip, each attribute of finding 7, and the unstyled helm copy.

**Survived:**

| Mutation | Meaning |
|---|---|
| Remove `\|\| isOnly` for a relative import | No test needs the clause that causes L2. |
| Drop the mixed report in `brn-toggle-group-2.ts` | Only the toggle version is tested. |
| Do not search a component's template files in `brainPartsServed` | Not covered by the specs I ran for it (`code-of-1x`, `brn-collapsible`, `migrate-toggle`, `migrate-brn`). My own probe shows the code works. |
| Treat a spread argument as a plain object (`function-calls.ts`) | Not tested. |
| Remove `provideBrnTooltipConfig` from the delay providers | Not tested. |
| Remove `provideBrnTooltipDefaultOptions` from the 1.x root check | The other half of the regex covers the test. |
| Parse every class file; skip the file's own text | Both look redundant with other code: the first affects cost only, below the limit of the cost test. |

The last row holds two mutations, but one of them, "skip the file's own text", is equivalent to the original code as far as I can tell, so I do not count it as a gap.

The test "tell two components with one name apart" runs the fix once, so it passes while run 2 undoes what it proves.

## cc0b610c

**Findings, lines and flags: unchanged.** I ran all the health checks except the version check, on 1.x and on 2.0, over one page with 1.x code of tooltip, dialog, sheet, tabs, collapsible, toggle, toggle group, menus, popover, hover card, accordion and select. Both commits gave 76 results, with the same order, file, line, name, severity, fixable flag and row. Six texts differ, all from rows whose target is a description.

**Messages: correct and readable.** I rendered every map row that has a target, and read a sample from the maps you named.
- The description moved from an "In 2.0:" line into the first sentence: `type changed in 2.0: multiple = input<boolean | undefined>(undefined); not set means … As multiple in Base UI. Fix: …`. Nothing is lost.
- "change `x` by hand to match 2.0" is better than quoting a whole description as a new name.
- The cost is length: some first lines now run to several hundred characters.
- The collapsible, upgrade and multiple-select texts are the same as before.

**LOW, already there in 3209d597:** the row `type-names` renders the word `undefined` as its reason, because its note holds only "Removed." or "Renamed.". I found no check that names this row, so users should not see it.

**LOW, descriptions still shown as names:** some targets are not recognised as descriptions, for example `(stateChange) becomes pressedChange emits true or false`. Also not new.

**Do the changed tests assert less?** In one place, yes.
- The multiple-select test now checks only the `step` value from `findMultipleSelects`. Before, it checked the built message. I made the health check stop reporting multiple selects altogether, and `tooltip-2.spec.ts` and the generator specs still passed. **Fix:** run `removedNames2Healthcheck` once on `<hlm-select-multiple>` and check its issue.
- Elsewhere they assert more: a new test checks the shape of the message for every covered row, with and without a fix.

**Fence tests (ran).** On 3209d597 many map-row tests fail. On cc0b610c, 537 of 538 pass, and the one failure is the known one.

**The known failing test, "builds no message at runtime except the listed ones".** I would add the two entries, `tooltip-2.ts` and `removed-names-2.ts`.
- The test exists to make someone decide on each runtime message. These two use the same `describeFinding` that is already listed for `hover-card-2.ts` and `menus-2.ts`.
- I ran the real `fenceProblems` on all 29 rows the two checks can report, with and without a fix, and found no problem.
- One condition: the listed reason says that `migration-findings.test.mjs` checks every map row, and that is not true here. Its `MAPS` has popover, hover card and the three menus, but not tooltip, dialog, sheet, tabs, collapsible, toggle or toggle group. The new vitest test uses its own regexes, not `fenceProblems`. Add the covered rows of those seven maps to the fence test in the same change.
- It grows an allowlist, so leaving the decision to the repository owner is right under `AGENTS.md`.

## Not checked

- I did not compile migrated output with Angular or open it in a browser. "Does not compile" and "dies silently" come from reading the result.
- The full CLI suite, lint, the build and the formatting check. I ran the related specs only; they pass on 3209d597 and cc0b610c.
- The merge of main, beyond the CLI code. I saw that `calendar-1x.json` changed, but did not review it.
- Whether the docs data file matches the changed tooltip map.
- Real applications. All workspaces were synthetic, apart from the helm files taken from published CLI packages.
- Behaviour with the final 2.0 CLI templates. The tooltip templates in this repository are still 1.x, so I simulated 2.0 with the `tooltip-next` sources.

My worktrees are removed and the main checkout is unchanged.
```

## Independent review of 0f56edaf and 44961440, unedited

By a new agent. H1, M-a, M-b, M-c, M-e and the low findings about an exported array, shared templates, leftovers and the
double import are handled in `ea17e970`, which replaces the logic it read. Open: M-d (a brain range such as `catalog:` gets
no `@floating-ui/dom`). The popover row is fixed on the branch `claude/helper38-popover-state`.

````text
# Review of 0f56edaf and 44961440

**Verdict: request changes.** 0f56edaf does what it says for a semver range. 44961440 fixes the reported inputs for M1 and M3. For M2 it closes one hole and opens another (H1): an NgModule component that names a brain class in its own code is now converted while its module stays on brain. The parent commit left that component alone.

How it was checked: 41 probe workspaces, each run as detect, fix, detect, on 44961440 and on its parent (70552771); 12 dependency cases on 44961440; 20 mutations. "Ran" means the output was observed. I did not run the Angular compiler, so statements about compile errors come from reading the output.

## Claims

| Claim | Status | How checked |
|---|---|---|
| 0f56edaf: goes by the brain of the workspace | **True for a semver range.** Brain `^2.0.0` and `2.0.0-beta.1` with peer `1.11.3` add the package, `^1.11.3` does not. The code takes the higher of workspace and peer range, so a 2.0 peer range still adds it on a 1.x workspace (harmless). Not true for `catalog:` and similar ranges, see M-d. | ran |
| M1: helm select files no longer count, template file with another name or folder | **True** for standalone and NgModule apps | ran |
| M2: shared array or module changes only together with its components, or is reported | **Partly.** True for plain arrays and modules, aliased barrels of a shared array, and templates with several owners. False for H1, M-a and M-c. | ran |
| M3: double quotes | **True** for `BrnSelectImports` alone and for unaliased collapsible imports, also multi-line and CRLF. Other import forms break, see M-b. | ran |
| Select import without semicolon settles | True | existing test, mutation |
| Every use of an old class name is replaced | **True for collapsible, but too broad**, see M-e. In select only `BrnSelectImports` is handled, see M-b. | ran |
| Dialog and sheet `root-state` rows name `defaultOpen` | True. The brain dialog has that input. | read |

## Findings

### HIGH

**H1. A component is converted while its NgModule stays on brain (regression).**
`libs/cli/src/generators/healthcheck/utils/code-of-1x.ts:80`. Ran.

```ts
// m.ts
import { BrnCollapsibleImports } from '@spartan-ng/brain/collapsible';
@NgModule({ imports: [BrnCollapsibleImports], declarations: [A, B] }) export class M {}
// a.ts
import { BrnCollapsible } from '@spartan-ng/brain/collapsible';
@Component({ template: `<brn-collapsible></brn-collapsible>` })
export class A { c = viewChild(BrnCollapsible); }
// b.ts
@Component({ template: `<div brnCollapsible></div>` }) export class B {}
```

- **What happens:** `a.ts` is reported as fixable. It becomes `<hlm-collapsible>` with `viewChild(HlmCollapsibleImports)`, while `m.ts` keeps only the brain parts. The module does not know `<hlm-collapsible>`, and an array is not a valid query token. The second run lists only `m.ts` and says nothing about `a.ts`.
- **Variations:** the same happens with a `templateUrl` in another folder. With `import type`, the result is `import type { HlmCollapsibleImports } from '@spartan-ng/brain/collapsible'`, which is reported as fixable on every run. For select, the template is converted, `import { BrnSelect }` stays, and `a.ts` is offered as fixable on every run.
- **Parent:** all these NgModule files were left untouched and reported "by hand".
- **Cause:** `servesItself` is true for any component file that contains the library path. The parent required `imports:` in the component. A type or query import does not provide template parts.
- **Should:** treat a component as serving itself only when a brain name it imports is in its own `imports: [...]`. Requiring both old and new conditions fixes the NgModule case. A standalone component with `imports: [SHARED]` and a type import needs the stricter rule; it is half converted in both versions.

### MEDIUM

**M-a. A template constant in another file is split from its component.** `code-of-1x.ts:77-82`. Ran. Not a regression.
- `a.ts` has `imports: [BrnCollapsibleImports], template: VIEW`, and `view.ts` has `export const VIEW = '<div brnCollapsible></div>'`. The import is changed, the constant is not, and the second run reports nothing. The brain directive silently stops applying.
- With `<brn-select>` in the constant and an unrelated `brnSelect` elsewhere, the component loses its import, the constant stays, and the second run does not mention either file.
- **Should:** keep a component whose `template` is an identifier not declared in the file, unless no brain part is used anywhere.

**M-b. Select imports other than exactly `{ BrnSelectImports }` are damaged or never settle.** `migrate-brn-select/generator.ts:50-54`. Ran. Single quotes behaved this way before; double-quoted files are newly exposed, because the parent did not detect them.
- `import { BrnSelectImports as BS } from "…"` becomes `import { as BS } from "…"`, a syntax error.
- `import { BrnSelect } from '…'` with `imports: [BrnSelect]`: the template is converted and the import stays. The file is "fixable" on every run.
- Aliased collapsible import: the import is replaced, but `imports: [BC]` still names the removed alias. The second run finds nothing.
- **Should:** report these as "by hand", or edit the import through the AST.

**M-c. Barrels that re-export the brain names are broken.** `migrate-brn-select/generator.ts:50-54`, `migrate-collapsible/generator.ts:46-62`. Ran. Not a regression.
- `export { BrnSelectImports } from '@spartan-ng/brain/select'` becomes `export { } from '…'`. The collapsible barrel becomes `export { HlmCollapsibleImports } from '@spartan-ng/brain/collapsible'`, a name brain does not export.
- Consumers still import the old name from the alias, and their templates are converted.
- `export * from '@spartan-ng/brain/collapsible'` stays, while consumer templates are converted.
- All three barrels are reported as fixable on every run.
- **Should:** treat a re-export as not fixable, and keep its consumers with it.

**M-d. A 2.0 workspace whose brain range is not semver gets no `@floating-ui/dom`.** `base/lib/build-dependency-array.ts:38`. Ran. Not a regression.
- Input: `"@spartan-ng/brain": "catalog:"` with brain 2.0.0 in `node_modules`, and a library with peer `1.11.3`. The same happens for `workspace:*`, `latest`, `next` and an npm alias.
- No package is added, and the Floating UI health check reports nothing either. That check's own message says the build fails without the package.
- **Should:** fall back to `brainMajorOfNewWorkspace`, which reads the installed version and which `mayBeOn2` already uses.

**M-e. The global replacement rewrites class references in code.** `migrate-collapsible/generator.ts:54-60`. Ran. Partial regression.
- `t = viewChild(BrnCollapsibleTrigger); u: BrnCollapsibleContent;` becomes `t = viewChild(); u: ;`. The second is a syntax error.
- The parent left the old names without an import. That also failed to compile, but the error named the class to fix.
- **Should:** replace only inside `imports` and `exports` arrays, and report a file with other uses "by hand".

### LOW

- **An array exported from a component file.** `code-of-1x.ts:80`. Ran, not a regression. `a.ts` holds `export const SHARED = [BrnCollapsibleImports]` and a component. `b.ts` imports `SHARED` and uses `<div brnCollapsible>`. `a.ts` is converted, `b.ts` loses its directive, and the second run finds nothing.
- **Co-ownership is not transitive.** `code-of-1x.ts:77-90`. Ran, regression in form. `a.ts` has two components, on `t1.html` and `t2.html`. It is kept because of `t1.html`, but `t2.html` is converted through its other owner `c.ts`. The parent broke the same input differently.
- **Leftovers of an earlier half conversion are now "by hand".** `code-of-1x.ts:80`. Ran, regression. A component with `imports: [HlmCollapsibleImports]` and a leftover `<brn-collapsible>` was fixed by the parent. It is no longer fixed when any other file uses `brnCollapsible`.
- **A leftover `<brn-select>` without a brain import is not reported by this check.** `healthchecks/brn-select.ts:29`. Ran on 1.x, not a regression. This is why half-converted select files disappear from the second run.
- **Importing both libraries gives two identical `HlmCollapsibleImports` import lines.** `migrate-collapsible/generator.ts:49-52`. Ran, not a regression.
- **The popover `root-state` row still turns `state="open"` into `[open]="true"`.** `migrations/popover-1x.json:55`. Read. It has the problem the dialog and sheet rows were changed for.

### Cost

No concern. On 12,000 real files, detect takes about 0.6 to 0.9 s (parent 0.2 to 0.6 s). Fix takes about 1.1 to 1.6 s (parent 0.8 to 1.2 s).

### Brain 2.x

Standalone components with an `hlm-option` are converted together with their template, also under another file name. That is better than the parent when another file uses brain parts. A module or shared array on 2.x is neither changed nor reported by this check, as before.

## Do the new tests prove what they say?

Partly. I ran the `code-of-1x*`, `migrate-brn-select`, `migrate-collapsible`, `build-dependency-array` and `renamed-1x-imports` specs (141 tests, all green unmutated).

**Caught:**
- select helm files counted as a use
- the old `imports:` rule in `servesItself`
- the NgModule exception removed
- co-owners of a template ignored for the `.ts` file
- single quotes only, for select and for collapsible
- semicolon required
- only the first `BrnCollapsibleImports` replaced
- floating-ui: workspace version ignored, and peer range ignored

**Survived (all 141 tests pass):**

| Mutation | What is untested |
|---|---|
| A template file ignores its owners (`isAnywhere` for every `.html`) | The central claim that a template file belongs to the components that name it. The M1 test has no other file on brain parts, so it cannot tell. Add one: the component converts and so must its differently named template. |
| An unowned template is never kept | Templates no component names |
| `isHelm` always false for collapsible | M1 for collapsible |
| Single quotes only in the `servesItself` pattern | Double quotes when another file needs brain |
| `keepsBrain` computed again before the selector step (select and collapsible) | "One look before the first change" |
| Select import only on one line | Multi-line import |
| Only the first `BrnCollapsible`, `BrnCollapsibleTrigger` or `BrnCollapsibleContent` replaced | "Every use of an old class name"; only `BrnCollapsibleImports` is covered |

No test has an NgModule component that imports a brain class itself, which is H1.

## Not checked

- Angular compilation or a real build of the converted output.
- The complete `healthcheck` command with its prompts and formatting, and how other checks act on the same files afterwards.
- Helm copies recorded as owned in `components.json`. I only read that `visitUserFiles` skips them.
- The parent of 0f56edaf as a separate checkout. Its behaviour was reproduced by a mutation that ignores the workspace version, which fails 2 tests.
- Lint, type check and the full CLI test suite.
- The dialog and sheet rows beyond reading them and confirming the brain dialog input.
````

## Independent review of ea17e970, unedited

By a new agent. Findings 1 to 6, 8 and 9 and the first case of 7 are handled in `a9825e6f`. Open: the other cases of 7
(a doc comment, a template constant in the same file, quoted decorator keys; all reported as work by hand), 10, 11 and 12. A test that looks for `brn-select`, and a stylesheet, are still not reported.

```text
# Review of ea17e970

**Verdict: request changes.** The new decision logic is a real improvement. Aliases, barrels, type imports, queries, constants, shared arrays and shared template files are now all left whole and reported. Four problems should be fixed:
- One is new in this commit: the select fix is offered again on its own output, and accepting it breaks the template.
- Three were there before, but they contradict the claimed rule.

About 45 workspaces were run on both the commit and its parent: detect, fix, detect, fix. "Ran" means I executed it. Paths are under `libs/cli/src/generators/`.

## HIGH

### 1. The select fix never settles on `<brn-select-value>` or `<brn-select-content>`, and a second run corrupts the template
- **Where:** `healthcheck/healthchecks/brn-select.ts:29`, `migrate-brn-select/generator.ts:81-97`, and `changed: /<brn-select/g` at `generator.ts:18`.
- **Input:** a component importing `BrnSelectImports` and `HlmSelectImports`, with this template (inline or as a file):
  `<brn-select><hlm-select-trigger><brn-select-value /></hlm-select-trigger><hlm-select-content><hlm-option>a</hlm-option></hlm-select-content></brn-select>`
  Both elements are real selectors in the published 1.x-era brain package (checked in `0.0.1-alpha.500` and `.550`).
- **Run 1:** the root is converted and the brain import removed, but `<brn-select-value />` stays. That is half converted.
- **Run 2:** the file is reported as fixable again. Accepting writes `<hlm-select-content *hlmSelectPortal *hlmSelectPortal>` and nests a second `<hlm-select-group>`. Every further run adds another. Angular rejects two `*` bindings on one element (NG5002, confirmed with ngc).
- **Also affected:** a self-closing `<brn-select />` does the same.
- **Cause:** the test is the prefix `<brn-select`, but the replacement only handles the exact element with a closing tag.
- **Expected:** match `<brn-select(?![\w-])`, convert `-value` / `-content` / `-scroll-*` or treat them as `kept`, and never add `*hlmSelectPortal` where it already stands.
- **Ran. Regression in part:** the leftover element and the unsafe rewrite are older. The parent reported nothing on the second run, so it never offered the damaging fix.

### 2. `<hlm-select>` with `<hlm-option>` loses its import, keeps its 1.x options, and is then reported clean
- **Where:** `migrate-brn-select/generator.ts:81`.
- **Input:** a component importing both arrays, with `<hlm-select><hlm-select-content><hlm-option>a</hlm-option></hlm-select-content></hlm-select>`. The old brain selector was `brn-select, hlm-select`, so this was valid code.
- **What happens:** reported as fixable. The fix removes `BrnSelectImports` but skips the template, because it has no `<brn-select`. The second run finds nothing. `hlm-option` no longer exists in helm, so the build fails with NG8001 and no health check mentions it.
- **Same gap:** options in a child component (`<hlm-option>` in `app-opts`, `<brn-select>` in the parent). The child is neither changed nor reported.
- **Expected:** convert the content and options in these templates too, or report them.
- **Ran. Not a regression.**

## MEDIUM

### 3. A bare class in `hostDirectives` is replaced by an array
- **Where:** `healthcheck/utils/brain-parts-served.ts:58-63` (any array counts as replaceable), `migrate-collapsible/generator.ts:62`.
- **Input:** `@Directive({ selector: '[appC]', hostDirectives: [BrnCollapsible] })`.
- **What happens:** reported as fixable and becomes `hostDirectives: [HlmCollapsibleImports]`, which does not compile (TS2322, confirmed with ngc). The second run is clean. A `@Component` with `hostDirectives` does the same.
- **Similar:** any array that is not Angular `imports` / `exports`, for example `const LIST: Type<unknown>[] = [BrnCollapsible]`.
- **Expected:** only arrays that end up in `imports` / `exports` are plain; `hostDirectives` goes to "by hand". The object form `{ directive: BrnCollapsible }` is left correctly, by reading.
- **Ran. Not a regression.**

### 4. A template partly or wholly from another file is not noticed
- **Where:** `brain-parts-served.ts:80` (shorthand `template` or a non-literal `templateUrl` is skipped) and `:83` (only the first character is checked, so `${...}` passes).
- **Inputs,** each in a component that lists the parts itself:
  - `` template: `<form>${FIELD}</form>` `` with `FIELD` imported
  - `import template from './views/x.html'` with `@Component({ imports: [...], template })`
  - `templateUrl: url`
- **What happens with an element in the other file,** while some file needs brain: the import is converted and the other file is left "by hand". This is the import-without-template case the rule excludes.
- **What happens when the other file holds `<div brnSelect></div>`:** the component loses its brain import, the other file stays, and nothing is reported, before or after. The attribute then does nothing and the build stays green.
- **Expected:** treat a template expression with substitutions or concatenation, a shorthand property, and a non-literal `templateUrl` like the constant template that is already handled.
- **Ran. Not a regression.** The new rule claims to cover it.

### 5. Text that is not a tag is reported as fixable forever
- **Where:** `healthcheck/healthchecks/brn-collapsible.ts:31`. `BRN_COLLAPSIBLE` matches the bare word, but the fix only changes `<brn-collapsible`.
- **Inputs:** `By.css('brn-collapsible')` in a test, `styles: 'brn-collapsible { display: block }'`, or a comment `// wraps brn-collapsible`.
- **What happens:** the component is converted, the selector or style stops matching, and the file is reported as fixable on every run without ever changing.
- **Not reported at all:** `By.css('brn-select')` in a test, and element selectors in `.scss` files. A comment that quotes `'@spartan-ng/brain/select'` also never settles.
- **Expected:** report these as work by hand.
- **Ran. Not a regression.**

### 6. Detection is about 7 times slower
- **Where:** `brain-parts-served.ts:67`, `:76`, `:123`.
- **Setup:** 4,000 components of 250 lines with 4,000 templates, 1,000 of them using the parts.

| Check | Parent detect | Commit detect | Parent fix | Commit fix |
|---|---|---|---|---|
| Select, `^1.11.3` | 0.6 s | 4.6 s | 1.0 s | 4.5 s |
| Collapsible, `^1.11.3` | 0.6 s | 4.2 s | 0.8 s | 4.6 s |
| Select, `^2.0.0` | 0.7 s | 4.4 s | 1.0 s | 4.7 s |
| Collapsible, `^2.0.0` | 0.3 s | 4.3 s | 0.3 s | 3.9 s |

- **Cause:** each self-contained file is parsed three times. On 2.x the collapsible work is wasted, because `visitCodeOf1x` returns at once but `keepsBrain` was already computed (`brn-collapsible.ts:14`).
- **Expected:** parse once per file, and compute lazily.
- **Test gap:** the "large workspace" test has no self-contained component, so it cannot see this.
- **Ran. Regression**, tolerable in absolute terms.

## LOW

7. **Files needlessly left by hand when another file needs brain** (`brain-parts-served.ts:83-88`). The parent converted these correctly. They are reported, so nothing breaks. Ran, regression.
   - A self-contained component whose file also holds a second component with a plain `templateUrl` and no parts (a dialog, for example). This is the common one: line 86 rejects without looking at that template.
   - A doc comment that mentions `<brn-collapsible>`.
   - A template constant in the same file.
   - Quoted decorator keys.
8. **Two import statements from `@spartan-ng/brain/collapsible` in one file** become two identical `HlmCollapsibleImports` imports, a duplicate identifier (`migrate-collapsible/generator.ts:52-57`). Ran, not a regression.
9. **Brain `^2.x`, one file with two components and two template files, only one containing `hlm-option`.** Both imports are removed, the other template keeps `<brn-select>`, and it is not reported, because `visitCodeOf1x` never visits it. Ran, not a regression.
10. **A class field named `brnCollapsibleTrigger`** is renamed at its declaration but not at `this.brnCollapsibleTrigger`. Ran, contrived, not a regression.
11. **`.svg` templates and `.mdx` stories** are neither converted nor reported, while their imports are. Ran, not a regression.
12. **The collapsible fix always writes `@spartan-ng/helm/collapsible`**, whatever import alias the workspace uses (`migrate-collapsible/generator.ts:57`). Read, not a regression.

## Answers

**1. Can the rule be broken?** Yes.

| Failure | Findings |
|---|---|
| Import changed without its template | 1, 2, 4, 9, 11 |
| Code that no longer compiles | 1, 3, 8 |
| Reported fixable, but not (fully) fixed | 1, 5 |
| Clean second run on broken code | 2, 3, 4, 8, 9 |
| Never settles | 1, 5 |

I found no case where a file is called "by hand" and then changed. These behaved correctly:
- shared arrays, a spread array through a path alias, and NgModules
- a type-only import
- stories, and `overrideComponent` in a test
- CRLF and multi-line imports
- `catalog:` for select

**2. Regressions?**
- Finding 1: a damaging fix is now offered again.
- Finding 6: cost.
- Finding 7: over-cautious cases, of which only the two-component file looks common.
- Ordinary standalone components with their own imports still convert beside a file that needs brain, and NgModule workspaces convert when no file does.
- The current helm library sources contain no file, outside the excluded ones and two spec files, that would block a workspace.

**3. Do the tests prove the rule?** Mostly. Unmodified, all 141 tests in the filtered specs pass. I tried 19 mutations of `brain-parts-served.ts`, and 14 were caught, including every one to the spread, propagation, fixpoint, alias, root and counting steps. Five survived:

| Surviving mutation | Meaning |
|---|---|
| Drop the property name check for `imports` (line 32) | Real gap: a component's `hostDirectives` array would count as its own list |
| Drop the `templateUrl !== null` condition (line 86) | Real gap: a component with a template file and no parts is untested |
| Drop the inline `type` specifier check | Gap: `import { type BrnCollapsible }` is untested |
| Drop the default import check | Unimportant |
| Drop `classes.length === 0`, or the `hasTemplateFile` check | One survivor each, close to equivalent to the original |

(The last row is two mutations, so the table lists six survivors in total and 13 caught.) No test covers findings 1 to 5. The settle tests only use templates with a bare root element, which is why finding 1 passes.

## Not checked
- The whole `healthcheck` generator with all checks and prompts in sequence; I ran each check on its own.
- A real app built after the fix. I confirmed the compiler errors on minimal copies of the output.
- `formatFiles` after the fix, and helm copies recorded in `components.json`.
- The toggle fix, except through the existing tests.
- Whether 1.x releases after the two alpha versions kept the same select selectors.
```

## Independent review of a9825e6f, unedited

By a new agent. Findings 1 to 5 and the low ones are handled in `8639437f`, which replaces the text matching. Open: 6, on
brain 2.x only the file with an option of 1.x is found, because `<brn-select>` alone is also an element of 2.0.

localess, migrated again with `a9825e6f`: 78 files are left by hand (53 outside `libs/ui`), the same as before the strict
rule, and the second run changes nothing. Its own code uses no brain select or collapsible. The build has the same 116
errors, and 4 more because the scratch brain package is older than `hiddenInputFocusable` of main.

````text
# Review of a9825e6f

**Verdict: request changes.** Claim 1 fails on templates formatted by Prettier with its default whitespace setting. The fix writes HTML that does not compile, or a select without its portal, and the second run often reports nothing. There is no BLOCKER.

The main cause is older than this commit: tags are matched with `[^>]*` and with closing tags written as one exact string. The commit improves many cases over its parent. But it now applies those patterns to more files, and it turns one loud failure into a silent one.

"Ran" means executed through the health check and its fix on a virtual tree, on `a9825e6f` and on its parent. HTML results were parsed with Angular's `parseTemplate`. Paths are under `libs/cli/src/generators/`.

## HIGH

### 1. Closing tags that Prettier splits over two lines are not converted
`migrate-brn-select/generator.ts:65, 77, 84`. Ran, on `^1.11.3` and `^2.0.0`.

I ran Prettier with only `singleQuote` set on an ordinary select. It produced:

```html
<hlm-option [value]="country.isoCode"
  >{{ country.displayName }} ({{ country.dialCode }})</hlm-option
>
```

`<\/hlm-option>` does not match `</hlm-option\n>`. There are three outcomes:

| Split tag | Result | Second run | Regression |
|---|---|---|---|
| `</hlm-option` | `<hlm-select-item …>…</hlm-option\n>`, parse error "Unexpected closing tag" | 0 issues | Same as parent inside `<brn-select>`. **New** for option-only files, which the parent left alone |
| `</hlm-select-content` | Options converted, but no `*hlmSelectPortal` and no group. It parses without error | 0 issues | **Yes.** The parent's output failed to parse, so the user saw it |
| `</brn-select` | Import removed and options converted, but `<brn-select>` stays and its placeholder is not moved | `^1.x`: 1 issue by hand. `^2.x`: 0 issues | Same broken output in the parent |

- **Consequence of row 2:** from reading the helm select, `hlmSelectPortal` carries the `BrnPopoverContent` directive. Without it the content is most likely rendered in place all the time. I did not run this in a browser.
- **Expected:** allow `\s*` before `>` in every closing tag. If a start tag has no matching end tag, leave the whole file to a person.

## MEDIUM

### 2. A mention of `<hlm-select-content>` in a comment breaks the real one
`migrate-brn-select/generator.ts:77`. Ran, both majors. **Regression.**

Input: ``/** Shows the countries in a `<hlm-select-content>`. */`` above a component with an inline 1.x select. The HTML form `<!-- <hlm-select-content class="old"> -->` does the same.

- **What happens:** the match runs from the comment to the real closing tag. The comment gets the portal and the opening group. The real content gets only `</hlm-select-group>`, which is a parse error. The second run finds 0 issues.
- **Parent:** it changed the comment too, but converted the real content correctly.
- **Related, not a regression:** a comment that mentions `<brn-select>` leaves the real root as `<brn-select …>…</hlm-select>`.
- **Expected:** comments do not take part in the matching.

### 3. `>` inside an attribute of the content breaks the template, and can add a second portal
`migrate-brn-select/generator.ts:77-81`. Ran, both majors. Not a regression.

- `<hlm-select-content [class.big]="items.length > 5">` becomes `… [class.big]="items.length >\n<hlm-select-group> 5">`, a parse error. The second run finds 0 issues.
- With `*hlmSelectPortal` after that attribute, the check at line 79 does not see it and a second `*hlmSelectPortal` is written. Claim 1 says this never happens.
- `<ng-template hlmSelectPortal><hlm-select-content>` also gets a second portal, and that one parses without error.
- **Expected:** match attributes with quotes in mind, such as `(?:"[^"]*"|'[^']*'|[^>"'])*`, or use the Angular parser.

### 4. The placeholder is lost or wrong, without an error
`migrate-brn-select/generator.ts:67-73`. Ran. Not a regression for `<brn-select>`; the same code now also runs on `<hlm-select>`.

| Input | Result |
|---|---|
| `placeholder="Pick"` with `<hlm-select-value class="x" />` | Removed from the root, written nowhere |
| `i18n-placeholder="@@pick" placeholder="Pick"` | The value shows `@@pick` |
| `placeholder="Pick" i18n-placeholder="@@pick"` | The text moves, the translation marker stays on the root |
| `[disabled]="n > 3" placeholder="Pick"`, or single quotes | Stays on `<hlm-select>`, which has no such input |

**Expected:** move it to a value element with any attributes, or leave the file to a person.

### 5. A template in a quoted string gets a real line break
`migrate-brn-select/generator.ts:81`. Ran. Not a regression for `<brn-select>`. **New** for files that only have `<hlm-select>` or a content with options.

Input: `template: '<brn-select><hlm-select-content>…'` in single or double quotes. The replacement contains `\n`, so the TypeScript string is not closed and the file does not compile. **Expected:** no line breaks in the replacement.

### 6. On `^2.x`, only the child with the options is converted, and the parent is never reported
`migrate-brn-select/generator.ts:35-43`. Ran. **New behaviour.**

Input: component A has `<brn-select><hlm-select-content><app-opts /></hlm-select-content></brn-select>`, and `app-opts` has the `<hlm-option>` elements.

- **What happens:** only `app-opts` is reported and converted. A keeps `<brn-select>` and its brain import, and neither run mentions it. On `^1.x` both files convert correctly.
- **More generally on `^2.x`:** a file partly converted by finding 1 has lost its only 1.x marker, so it is not reported again.
- **Expected:** `<brn-select` also marks a file as 1.x, if 2.0 never had that element.

## LOW

All ran.

- **Nested selects are worse than before in one form.** `<hlm-select>…<brn-select>…</brn-select></hlm-select>` leaves the inner root as `<brn-select>`, with its import gone. The parent converted it. A `<hlm-select />` before a `<brn-select>` does the same if a later `</hlm-select>` exists. Regression (`generator.ts:65`). A select inside another select's content is broken in both versions.
- **Scroll parts are missed.** `<hlm-select-scroll-up/>` without the space, or with a closing tag, stays and is not reported on the second run (`generator.ts:85-86`). Not a regression.
- **An existing `<hlm-select-group>` is wrapped in a second one.** This nests two `role="group"` elements, and the outer one has no label. Not a regression.
- **`*ngIf` on the content** gives two structural directives on one element, a compile error. Not a regression.
- **Claim 3 has gaps through indirection** (`brain-parts-served.ts:33-35`). `const DIRS = [BrnCollapsible]` used as `hostDirectives: DIRS` is converted to `HlmCollapsibleImports`. So is `[BrnCollapsible] as Type<unknown>[]`.
- **Quoted and computed keys.** `'templateUrl': './v.html'`, where the names differ and another file needs brain, converts the import and leaves the template (`templateFilesOf` in `code-of-1x.ts`). `['template']: VIEW` is not seen as opaque (`component-parts.ts:22`).
- **`$$` in a placeholder** becomes `$`, because it is used as a replacement string.

## Answers

**(a) Can the claims be broken?**

1. **Yes**, by findings 1 to 6. These parts hold: `<brn-select-value>`, `<brn-select-content>` and `<brn-select />` are left whole. The documented form converts correctly, also with multi-line start tags and several selects in one file.
2. **Holds in every case I ran.** No file was still called fixable after the fix. The opposite problem exists: broken files that are no longer reported.
3. **Holds for the direct forms** (`hostDirectives`, also in object form, typed lists, interpolated, concatenated, shorthand, non-literal `templateUrl`, spread). It fails only for the indirect forms under LOW.
4. **Holds.** I used 3,000 components with 3,000 templates, 600 of them with a select and a collapsible. Timings are single runs on a shared machine:

| Check | Detect, now / parent | Fix, now / parent |
|---|---|---|
| Select, `^1.x` | 1.3 s / 2.2 s | 1.1 s / 2.1 s |
| Select, `^2.x` | 1.2 s / 2.1 s | 1.2 s / 2.5 s |
| Collapsible, `^1.x` | 1.6 s / 2.1 s | 1.8 s / 2.5 s |

**(b) What regressed?**
- Finding 2.
- The silent missing portal in finding 1.
- The nested form under LOW.
- Files with only options, or only `<hlm-select>`, are now changed, so they meet findings 1, 3, 4 and 5 for the first time.

No difference from the parent, right or wrong: `>` in attributes, classes and bindings on the content, multi-line start tags, existing groups, and placeholder forms on `<brn-select>`.

Better than the parent: a file that mixes new and old selects no longer gets a second portal, and the placeholder of an `<hlm-select>` is moved.

**(c) Do the tests prove it?** Partly. I ran 25 mutations against the `code-of-1x*`, `migrate-brn-select` and `migrate-collapsible` specs; 17 were caught. These 8 survived:

- `(?![\w-])` removed after `(brn|hlm)-select`
- `(?![\w-])` removed after `hlm-select-content`
- the scroll parts removed from `CHANGED`
- the removal of `<hlm-select-scroll-up />` dropped
- the early return when nothing in `CHANGED` matches dropped
- the skip of helm select files in `selectFilesOf1x` dropped
- the `as` unwrapping in `arrayAround` dropped
- the check for a template file that cannot be found (`url === undefined`) dropped

No test parses the converted template, and none has a split closing tag, a `>` in an attribute, or a comment. Running `parseTemplate` on each result would have caught most of findings 1 to 3.

## Not checked

- Rendering in a browser, or compiling converted code against the real helm library.
- Real 1.x applications. The repository history here is shallow, so I wrote the templates by hand from the 1.x forms in the specs.
- The toggle fix, beyond reading the shared code.
- The formatting step (`formatFiles`) after the generator.
- Regex time on very large or malformed single files.
- The full CI steps (lint, typecheck, build).

Both worktrees and their symlinks are removed. Nothing was changed in the main checkout.
````

## Independent review of 8639437f, unedited

By a new agent. All HIGH and MEDIUM findings are handled in `69971db9`. HIGH 4 is a line in the finding, not a conversion. Open
of the low ones: a placeholder without a value stays work by hand, `hlmSelectValue` on an `ng-template` keeps its old name,
and selectors such as `By.css('hlm-option')` are not reported.

```text
# Review of 8639437f

**Verdict: request changes.**

For a template that sits in one string or one `.html` file, the new conversion is sound and much better than the parent. The claim still breaks in three ways:
- A `<hlm-select>` left for a person is often not reported at all.
- A TypeScript template with `${}` is converted in part, silently.
- Some 1.x inputs and behaviour are carried over into code that compiles but does something else.

The first two are regressions.

Paths are relative to `libs/cli/src/generators/`. In the inputs:
- `T` = `<hlm-select-trigger><hlm-select-value /></hlm-select-trigger>`
- `O` = `<hlm-option value="1">One</hlm-option>`

## Findings

### HIGH 1. A `<hlm-select>` template left by hand is not reported (regression, ran)

`healthcheck/healthchecks/brn-select.ts:16`

`convertSelect` now returns the unchanged text when a template needs a person, so `isChanged` is false. The next condition then skips every file without a brain import and without the text `<brn-select`. That covers any `.html` file with `<hlm-select>` as its root.

**Input A.** `^1.11.3`, one NgModule with `BrnSelectImports`, and two components:
- `a.html`: `<hlm-select>T<hlm-select-content>O</hlm-select-content></hlm-select>`, which can be converted.
- `c.html`: `<hlm-select placeholder="Pick"><hlm-select-trigger>{{ l() }}</hlm-select-trigger><hlm-select-content>O</hlm-select-content></hlm-select>`.

What happens: nothing is fixable. The check names the module and `a.html`, which has no problem. It never names `c.html`, the only file that blocks the fix.

**Input B.** The same `c.html`, with a component that imports only `HlmSelectImports`, on brain `^1.11.3` or `^2.0.0`. There are no issues at all, although the file is full of `<hlm-option>`. The same happens inline with `<hlm-select-content *ngIf="ready">`. It is also the state a person reaches after following the first message and removing the brain import.

Expected: a file whose conversion is `null` is always reported, and named as the one that needs work. The parent reported all these files.

### HIGH 2. A template with `${}` is converted in part, and the next run says nothing (regression, ran)

`migrate-brn-select/convert-select.ts:118`, `:135`

Each piece of a template literal is treated as a template of its own. A piece without a 1.x-only element is skipped by `CHANGED_SELECT`, even when it holds the opening `<hlm-select placeholder>` or `<hlm-select-content>`. `elementsOf` never notices a closing tag that has no opening tag. With `<brn-select>` as root the file is left by hand, but with `<hlm-select>` it is not.

Story templates, all with `<hlm-select>` as root:

| Input | Result |
|---|---|
| `<hlm-select placeholder="Pick" ${argsToTemplate(args)}>T…O…` | `placeholder` stays on the root, where 2.0 ignores it |
| `<hlm-select placeholder="Pick"><hlm-select-trigger class="${args.width}">…` | same |
| `<hlm-select-content class="${args.c}">O</hlm-select-content>` | options renamed, but the content gets no portal and no group |
| `<hlm-select-content>${label}O</hlm-select-content>` | same |

In every case the check offers the fix, removes the brain import, and the second run has no issues. The parent converted all four correctly. A plain `placeholder` on the root and a content without a portal also pass `ngc` with `strictTemplates`, so the build does not catch them.

Expected: read the whole template expression with its holes blanked out, or return `null` when a piece has an unmatched opening or closing tag of the select.

### HIGH 3. `multiple` and `(openChange)` are carried over and stop working silently (not a regression, conversion ran, compile ran)

`migrate-brn-select/convert-select.ts:104`

1.x `brn-select, hlm-select` had the inputs `multiple`, `open`, `compareWith`, `closeDelay` and `dir` (read from the published alpha.500 package). The current `HlmSelect` has none of them. Multiple selection is a separate element, `hlm-select-multiple`.

- `<brn-select multiple [(ngModel)]="v">` becomes `<hlm-select multiple …>`. It compiles with `strictTemplates` and is a single select bound to an array.
- `(openChange)="f($event)"` also compiles and never fires. The output is now `stateChanged`. The `Helm Select` check itself rewrites `(openedChange)` to `(openChange)`.
- `[multiple]="true"` and `[(open)]` do fail the build (NG8002), but the health check says nothing on the second run.

Expected: convert to `hlm-select-multiple`, or leave a root with an input or output that 2.0 lacks to a person.

### HIGH 4. The trigger shows the value instead of the option's text (not a regression, read)

1.x `BrnSelectValue` shows the label of the selected option (`option.getLabel()`). The current one shows `stringifyAsLabel(value, itemToString)`. After the conversion, `<hlm-option value="1">One</hlm-option>` shows "1" in the trigger. An object value without a `label` or `value` field shows JSON. Nothing in the fix or its message mentions `itemToString`.

Expected: at least a line in the finding whenever a converted option's value is not its text.

### MEDIUM 1. A select without a 1.x-only element beside converted options stays 1.x (regression within one `.ts` file, ran)

`migrate-brn-select/convert-select.ts:135`, `:129`

Input: a file with two components. One has the template `O`. The other has `<hlm-select placeholder="Pick">T<hlm-select-content><app-options /></hlm-select-content></hlm-select>`.

The options are renamed and the brain import is removed. The select keeps its placeholder on the root and has no portal. The second run is silent. The parent converted both, because it tested the whole file. The same happens with `const options = '…<hlm-option>…'` in a story, and with a template built by `+` from separate strings.

With the select in its own `.html` file the result is equally broken, and there the parent did the same.

### MEDIUM 2. Any string with an opening `<brn-select` blocks shared code in the whole workspace (regression, ran)

`healthcheck/utils/brain-parts-served.ts:127`, `:146`

Input: a correct NgModule app plus `a.spec.ts` with `expect(html).toContain('<brn-select')`, or a Cypress file with a `<brn-select>${x}</brn-select>` template.

`isKept` is true for that file, so no module, story or shared array is fixed anywhere. Every file says "by hand" without naming the cause. The parent converted the app.

### MEDIUM 3. Scroll buttons are removed without `showScroll` (not a regression, ran and read)

`migrate-brn-select/convert-select.ts:106`

`<hlm-select-scroll-up />` and `<hlm-select-scroll-down />` are deleted. The current content shows them only with the `showScroll` input, so the select loses its buttons silently. Expected: add `showScroll` to the content.

### LOW

- `convert-select.ts:57`: a `placeholder` on a root with no `hlm-select-value` had no visible effect in 1.x, and the parent dropped it correctly. Now the whole file is by hand, even for `placeholder=""`. Regression, ran.
- `convert-select.ts:91`: one unreadable `<ng-template>` anywhere (`let-x="x"let-y="y"`) leaves the file by hand, even when it is unrelated to the select. Regression, ran.
- `convert-select.ts:95`: only `<ng-template hlmSelectPortal>` counts as a portal. `<ng-container *hlmSelectPortal>` around a content gets a second portal inside it. Same in the parent, ran.
- `convert-select.ts:55`: a template reference `#placeholder` on the value counts as a placeholder, so the file is by hand. Regression, contrived, ran.
- `brn-select.ts:16`: a commented-out `<brn-select>` is reported on every later run. The parent rewrote comments. Ran.
- `<hlm-select-value><ng-template hlmSelectValue let-v>` is kept as it is, although the directive is now `hlmSelectValueTemplate`. Same in the parent, conversion ran, effect read.
- Selectors such as `By.css('hlm-option')` and `hlm-option {}` in styles are neither changed nor mentioned. Same in the parent, ran.

## Answers

**(a) Can the claim be broken?** Yes, by HIGH 1 to 4 and MEDIUM 1.

It held for templates in one piece. I ran 10 templates, each raw, with CRLF, and formatted by Prettier at widths 40, 80 and 120 with `css`, `ignore` and `strict` whitespace and both bracket styles. Each ran as `.html` and as an inline backtick template, 400 cases in all. They covered:
- `@if`, `@for`, `@empty`, `@defer`, `*ngFor`, ICU and i18n placeholders
- interpolations with `<` and `>`, comments, unquoted attributes
- forms bindings, two selects, `ng-template`

Results for the new code:
- All 400 were converted and all results parse.
- The formatted variants of each template gave the same syntax tree. I read the raw results by eye.
- No 1.x element was left outside comments.
- The only finding on a second run was the commented-out `<brn-select>`.

Quoted strings, `\n`, line continuations, escaped backticks and `$&` in a placeholder also came out right.

**(b) What regressed?**
- *Converted wrongly now, correct before:* `${}` with `<hlm-select>` as root (HIGH 2), and a select without a 1.x-only element beside options in the same file (MEDIUM 1).
- *By hand now, correct before:* `<brn-select>` templates with `${}` such as `argsToTemplate(args)` or `${ONE}` in an option, templates joined with `+` across an element, a placeholder without a value, an unreadable `ng-template`, and apps with a stray `<brn-select` string.
- *No longer reported:* HIGH 1.
- *Better than before:* many Prettier-formatted closing tags, single-quoted and bound placeholders, `*ngIf` on the content, no nested groups, and no line breaks written into quoted strings.

**(c) Do the tests prove it?** Only in part. I ran 19 mutations against the four relevant spec files (178 tests). 11 were caught and 8 survived:

| Surviving mutation | What is untested |
|---|---|
| Ignore template heads, middles and tails | `${}` templates have no test (HIGH 2) |
| Drop `&& !contents.includes('<brn-select')` in `detect` | Reporting of by-hand files without a brain import (HIGH 1) |
| Any group in the file counts, not only one inside this content | Two selects, one with a group |
| Any portal in the file counts | Two selects, one with a portal |
| Skip the `null` check for `ng-template` | Unreadable `ng-template` |
| Self-closing content returns no edits instead of `null` | `<hlm-select-content />` |
| Comment without an end | The `$` branch of the comment pattern |
| Narrow the element names to the known parts | Other `hlm-select-*` parts |

The "leaves … to a person" tests check `fixable: false` and unchanged files. They do not check that the template itself is named, and their component keeps a brain import, which hides HIGH 1.

## Not checked

- Runtime behaviour in a browser. HIGH 4, the missing scroll buttons and the value template are from reading the sources.
- The full `nx g healthcheck` command with all checks in order, and `formatFiles` after the fix.
- 1.x releases other than brain and cli 0.0.1-alpha.500 for the old API.
- The collapsible and toggle fixes that share `brain-parts-served.ts`, beyond running the existing tests.
- Lint, type check and build of the commit.
- The items listed as out of scope.
```

## Second review by the same agent of 69971db9, unedited

HIGH 1, MEDIUM 1 and MEDIUM 2 are handled in `044a376a`. Open: a select without a 1.x part in its own template file, whose
options are in another component, keeps its placeholder and gets no portal, without a report; an expression that writes
`multiple` is not seen; prose that names `<hlm-select>` in a file with a 1.x select leaves the file by hand.

```text
# Second review by the same agent: 69971db9

**Verdict: request changes.**

Most of the first review is closed, and my inputs now give the right result or a named report. But the commit adds one silent loss of code: a `placeholder` whose value has a `${}` expression is rewritten with spaces. It also lets a fix break tests without reporting them, in the collapsible check as well as the select check.

Paths are relative to `libs/cli/src/generators/`. In the inputs:
- `T` = `<hlm-select-trigger><hlm-select-value /></hlm-select-trigger>`
- `C` = `<hlm-select-content><hlm-option value="1">One</hlm-option></hlm-select-content>`

## New findings

### HIGH 1. An expression in a placeholder is deleted (regression, ran)

`migrate-brn-select/convert-select.ts:64`

`stringsOf` now blanks the `${}` expressions out of a template literal. `movePlaceholder` copies the attribute from that blanked text, and the original is removed.

| Input in a story | Result on the value |
|---|---|
| `<brn-select placeholder="${args.placeholder}">` + T + C | `placeholder="                   "` |
| `<hlm-select placeholder="${args.placeholder}">` + T + C | same |
| `<brn-select class="x" placeholder="Pick a ${NAME}">` + T + C | `placeholder="Pick a        "` |
| `<brn-select [placeholder]="${JSON.stringify(p)}">` + T + C | `[placeholder]="                    "` |

The check offers the fix, the user's expression is gone, and the second run has no issues. Before this commit the `<brn-select>` forms were left by hand. The `<hlm-select>` form kept the expression, on the wrong element.

Expected: copy the attribute from the original text, and add a test with an expression in the placeholder.

### MEDIUM 1. A test that relies on a shared module or array is broken and not reported (regression, ran)

`healthcheck/utils/brain-parts-served.ts:147-148`

The comment says that no other file depends on a string in a test. That is true, but the test can depend on the other files. A test that cannot be converted no longer keeps the shared code on brain, so the parts it uses disappear. The function is shared, so the collapsible check is affected too.

- **Collapsible:** `shared.ts` is a module, or `export const SHARED = [BrnCollapsibleImports] as const`. `a.spec.ts` renders `<div brnCollapsible><button brnCollapsibleTrigger></button></div>` with it. The shared file now gets `HlmCollapsibleImports`, the spec stays, and the second run has no issues.
- **Select:** the same with `<div brnSelect></div>` in the spec. The second run has no issues.

Before, both shared files were left and reported. An unknown attribute on a `div` compiles, so only a failing assertion shows the problem.

In my toggle example (a module and a `brnToggle` in a spec) nothing changed.

Expected: ignore a test only when its strings are pieces of a template. A test with a whole brain part should still count, or at least be reported.

### MEDIUM 2. On brain 2.x the advice contradicts another check (new, ran)

`healthcheck/healthchecks/brn-select.ts:18`

The new message says to write `<hlm-select-multiple>`. On `^2.0.0` the check "Names 2.0 does not have" reports that element: "was removed in 2.0 … Fix: write `<hlm-select multiple>`". A person who follows the first message gets the second one.

In the other direction, a file on `^2.0.0` with `<hlm-select multiple>`, as that second check advises, and one 1.x select next to it is now left by hand. `multiple` is in `GONE_FROM_ROOT` for every version. Before, the 1.x select was converted.

Expected: one answer per brain version, for the message and for the list.

### LOW

- `convert-select.ts:99`: every string of a file with a 1.x part is now read. `const TITLE = 'Uses <hlm-select> here'` beside a normal component leaves the whole file by hand. Regression, ran.
- `convert-select.ts:115`: inputs that come from an expression are not seen. `<brn-select ${args.multiple ? "multiple" : ""}>` is converted to a single select. It was by hand before. By reading, `argsToTemplate(args)` with such args has the same problem. Regression, ran for the first form.
- `migrate-brn-select/generator.ts:17`: `<brn-select-value>` in an HTML comment or in JSDoc is reported on every run. It was reported before too, but the message now says that a template has such a select. Ran.
- `brain-parts-served.ts:147`: test files with other names, such as `a.e2e.ts`, still block shared code. Ran.
- `brn-select.ts:18`: the message does not cover two common causes, `*ngIf` on the content and a `placeholder` without a value. Read.

## 1. The findings of the first review

| Finding | State | Evidence |
|---|---|---|
| HIGH 1, not reported | **Closed** | All my inputs name the right file, including `c.html` in the module app and the `^2.0.0` cases |
| HIGH 2, `${}` converted in part | **Closed for the reported inputs** | All four stories are converted whole. The fix causes the new HIGH 1 |
| HIGH 3, `multiple`, `openChange` | **Closed** for written attributes | Plain and bound `multiple`, `[(open)]`, `(openChange)` and `[compareWith]` are left and named. See MEDIUM 2 for 2.x |
| HIGH 4, trigger shows the value | **Answered as announced** | The line is in every finding that offers the fix, also for a module without a template. The conversion is unchanged |
| MEDIUM 1, select without a 1.x part | **Partly closed** | Fixed within one `.ts` file, and strings joined with `+` are now left and named. Still open when that select is in its own `.html` file (`convert-select.ts:158`): no portal, `placeholder` on the root, no report |
| MEDIUM 2, stray `<brn-select` string | **Closed** for `.spec`, `.test`, `.cy` and `.e2e-spec` | The module app is converted and the spec is named. The price is the new MEDIUM 1 |
| MEDIUM 3, scroll buttons | **Closed** | The content gets `showScroll` |
| LOW, placeholder without a value | **Open** | Still by hand, also for `placeholder=""`, but now named |
| LOW, unreadable `ng-template` | **Closed** | Read only when the template has `hlmSelectPortal` |
| LOW, portal on `ng-container` | **Closed** for `ng-container` | On another element, such as a `div`, it is still not seen (read) |
| LOW, `#placeholder` | **Closed** | |
| LOW, commented-out `<brn-select>` | **Closed** | Open for `<brn-select-…>`, see above |
| LOW, `hlmSelectValue` template | **Open** | Kept as it is |
| LOW, selectors in tests and styles | **Open** | |

## 2. Did the commit break something?

- **The 400 formatted templates:** all are converted, all parse, and none has an issue on the second run. The formatted variants of each template again have the same syntax tree. Only the 40 variants of the template with scroll buttons differ from the previous commit, because of `showScroll`.
- **The 59 other inputs of the first review:** none gives a new parse error or a wrong conversion.
- **`${}` in stories:** right in the class of the content, in the trigger, on the root, between options, and in a nested `items.map(...)` literal. Wrong in a placeholder (HIGH 1). An unquoted `[disabled]=${d}` is left and named.
- **Tests as `.spec.ts`:** a piece of a template is named and blocks nothing. A test that uses a shared module or array can break (MEDIUM 1).
- **Left without need:** the prose string and the 2.x `multiple` case above.

## 3. Do the new tests prove it?

Seven of my eight surviving mutations are now caught. The one that still survives is the `$` branch for a comment without an end.

I added eight mutations for the new code. Two are caught: the count of closing tags, and `<brn-select-` in `needsPerson`. Six survive:

| Surviving mutation | What is untested |
|---|---|
| `GONE_FROM_ROOT` reduced to `multiple` and `openChange` | `open`, `openedChange`, `compareWith`, `closeDelay` |
| A reference such as `#open` counts as an input | The `kind !== 'ref'` check on the root |
| Scroll buttons of any content count | Two selects, one with scroll buttons |
| `showScroll` is added although it is there | A content that already has it |
| Only `.spec.ts` counts as a test | `.test`, `.cy`, `.e2e-spec` |
| The end of an expression is blanked one character shorter | The boundary of `${}` |

No test has an expression inside a `placeholder`, which would have caught HIGH 1. None has a test file that needs a shared module, which would have caught MEDIUM 1.

The existing tests pass: 200 in the select, collapsible and `code-of-1x` spec files.

## Not checked

- Runtime behaviour in a browser, and whether the broken specs in MEDIUM 1 really fail when run.
- The full `nx g healthcheck` command with all checks in order, and `formatFiles` after the fix.
- Lint, type check and build of the commit.
- The items that were out of scope in the first review.
```

## Third review by the same agent of 044a376a, unedited

MEDIUM 1 is handled in `22f1bb33`, with a test that failed first. The next review approves that commit. The low findings are open.
Two of them matter for the release of 2.0: `select-next` calls the input `itemToStringLabel`, and it has the trigger only
as the attribute `hlmSelectTrigger`, so on brain 2.x the message and the converted template do not fit it yet.

```text
# Third review by the same agent: 044a376a

**Verdict: request changes, for one small regression.**

HIGH 1, MEDIUM 1 and MEDIUM 2 of my second report are closed. The new handling of tests adds one fault: a test file that the check leaves to a person is still written in part by the fix. That is a one-line guard and a test. I found nothing else that blocks.

Paths are relative to `libs/cli/src/generators/`. In the inputs:
- `T` = `<hlm-select-trigger><hlm-select-value /></hlm-select-trigger>`
- `C` = `<hlm-select-content><hlm-option value="1">One</hlm-option></hlm-select-content>`

## New findings

### MEDIUM 1. A test that is left to a person is converted in part (regression, ran)

`migrate-brn-select/generator.ts:51`, with `healthcheck/utils/brain-parts-served.ts:132`

`isUnreadable` is no longer asked for test files, so `keepsBrain` is false for them. The fix then relies on `convertSelect` to leave the file alone. That works when `convertSelectTemplates` returns `null`. It does not work for `<brn-select-…>`, which only `needsPerson` knows about.

**Input:** a component that can be converted, so that the fix is offered, and `a.spec.ts` with a host component that imports `BrnSelectImports, HlmSelectImports` and has this template:

`<brn-select><hlm-select-trigger><brn-select-value hlm /></hlm-select-trigger>` + C + `</brn-select>`

**What happens:**
- The check says that no script converts `a.spec.ts`, and then the fix writes it.
- The root, the content and the options become the helm ones, and the import of `BrnSelectImports` is removed.
- `<brn-select-value hlm />` stays, now without its import. In a component that is an unknown element.
- The second run still names the file, so it is not silent.

The same happens in a `.cy.ts` with `render(...)`, and in a spec that uses a shared module or array. The same template in a `.stories.ts` is left whole. The previous commit left the test files whole too.

**Expected:** the fix skips every file for which `needsPerson` is true, for example in the filter of `migrateBrnSelectGenerator`.

### LOW

- `healthcheck/utils/brain-parts-served.ts:131`: a selector in a test, such as `By.css('[brnSelectTrigger]')` or `By.css('[brnCollapsible]')`, keeps shared code on brain again. Only the shared file is reported, and the test that causes it is not named. This is the safe side and was so before 69971db9. Ran.
- `migrate-brn-select/convert-select.ts:123`: when the brain version cannot be read (`catalog:` and not installed at the root), the code counts as 2.0. `multiple` is then kept and scroll buttons are removed without `showScroll`. If the workspace is really on 1.11, both are silent. With brain 1.11.3 installed, `catalog:` is handled correctly. Regression in this narrow case, ran.
- `healthcheck/healthchecks/brn-select.ts:37`: on `^2.0.0` the finding advises `itemToString`. If 2.0 ships today's `select-next`, that input is called `itemToStringLabel`, and `ngc` rejects `[itemToString]` (NG8002). Not new, ran against `libs/helm/select-next`.
- The same assumption applies to the converted template. `select-next` has no `<hlm-select-trigger>` element, only the attribute `hlmSelectTrigger`, so a converted 1.x template does not compile there (NG8001). The select that the CLI ships in this commit has the element but no `multiple`. So on `^2.0.0` the result with `multiple` fits neither of the two yet. Worth settling before 2.0 is released.

## 1. The findings of the second review

### HIGH 1, expression in a placeholder: closed (ran)

My four inputs keep their expression. So do these variations:

| Variation | Result |
|---|---|
| `placeholder="${args.p}" i18n-placeholder="@@${id}"` | both move, with their expressions |
| `[placeholder]="${p}"` with two values in `@if` / `@else` | on both values |
| Nested literal, ``placeholder="${f(`a ${b} c`)}"`` | unchanged text |
| Strings with `<`, `>` and quotes inside the expression | unchanged text |
| Two expressions, one with spaces inside, over several lines | unchanged text |
| A comment with an expression before the select | comment and placeholder unchanged |
| The value itself inside an expression | left to a person and named |

### MEDIUM 1, tests that use shared code: closed (ran)

| Test | Select | Collapsible | Toggle |
|---|---|---|---|
| Brain part as attribute, with a shared module or array | shared file left and reported | same | shared file and test left and reported |
| Only elements that can be converted | both converted | both converted | not applicable |
| `<brn-select multiple>` on 1.x | shared file converted, test left whole and named | not applicable | not applicable |
| `<brn-select-value />` | shared file converted, test **converted in part**, see MEDIUM 1 above | not applicable | not applicable |

### MEDIUM 2, `multiple` per version: closed (ran)

- On `^1.11.3`, `multiple`, `[multiple]="m"` and `multiple="true"` are left and named, and the message says `<hlm-select-multiple>`.
- On `^2.0.0` all three are converted and keep the attribute. The message says `<hlm-select multiple>`, which agrees with the check "Names 2.0 does not have".
- A 2.0 `<hlm-select multiple>` next to a 1.x select no longer blocks the file.

## 2. Did the commit break something?

- **The 400 formatted templates:** all are converted, all parse, none has an issue on the second run. The output is identical to that of the previous commit in every case.
- **The 59 inputs of the first review**, with the `${}` stories: same output and same reports as the previous commit.
- **The test-file cases:** a piece such as `'<brn-select'` still blocks nothing and is named, now in `.e2e.ts` as well. The fault is MEDIUM 1 above.

## 3. The surviving mutations

Of the six new survivors of my second report, five are now caught:
- a shorter list of removed inputs
- a reference counted as an input
- scroll buttons of any content
- `showScroll` added twice
- only `.spec.ts` counted as a test

One still survives: blanking an expression one character shorter. I found no input where it changes a result for the worse, so it is not important. The older survivor, the `$` branch for a comment without an end, is settled because the branch was removed.

I added five mutations for the new code:

| Mutation | Result |
|---|---|
| Copy the placeholder from the blanked text | caught |
| Drop the check for overlapping edits | caught |
| Allow `multiple` on 1.x | caught |
| Ignore whole brain parts in tests | caught |
| Skip files that need a person when writing | **survives** |

The last one is the fix for MEDIUM 1. That it passes shows that no test covers a test file with `<brn-select-…>` beside a file that can be converted.

All 214 tests in the select and `code-of-1x` spec files I ran pass with that change in place.

## Not checked

- Runtime behaviour in a browser.
- The full `nx g healthcheck` command with all checks in order, and `formatFiles` after the fix.
- Lint, type check and build of the commit.
- The other changes that reached the branch between the two commits, such as the slider.
- The points named as known and accepted.
```

## Independent review of 22f1bb33, unedited

By a new agent. Verdict: approve. LOW 1 is the test in `42fd0b73`. LOW 2 and LOW 3 are open.

```text
# Review of 22f1bb33

**Verdict: approve.** The commit fixes a real mismatch, and I found no regression in realistic code. The three LOW findings are one missing test and two limits that existed before.

## Findings

No BLOCKER, HIGH or MEDIUM.

### LOW 1: the position of the moved line is not tested
- **Where:** `libs/cli/src/generators/migrate-brn-select/convert-select.ts:170`, `healthcheck/healthchecks/code-of-1x-serves.spec.ts:915`
- **Input:** a test file whose only select element is `<brn-select-value />`, with `BrnSelectImports` in `imports`. It has no `<brn-select>` root and no `<hlm-option>`.
- **What happens:** the code is right: the file is named and left whole. But if line 170 moves below `if (!CHANGED_SELECT.test(content)) return content;`, all 154 tests in the two spec files still pass. With that order, `convertSelectTemplates` returns the content instead of null, and `convertSelect` can then strip the brain import and leave the element. The parent did exactly this to a test file.
- **What should happen:** a test should cover a file with only `<brn-select-value />`, once as `app/a.spec.ts` and once as a component.
- **Evidence:** ran (the surviving mutation, and the parent's output). The effect of the mutation on such a file is read.
- **Regression:** no, a test gap.

### LOW 2: `<brn-select-` in a comment counts as a part that no script converts
- **Where:** `convert-select.ts:170`. The line tests the raw content, while the root check three lines below ignores comments.
- **Input:** brain `^1.11.3`, `app/a.html` with `<!-- <brn-select-value /> --><p></p>`, and an `NgModule` file that lists `BrnSelectImports, HlmSelectImports`.
- **What happens:** `a.html` is reported as "a template has a 1.x select that no script converts". The module is held back too and reported as work by hand. A component that lists its own imports still converts.
- **What should happen:** a comment should be ignored, as it already is for `<!-- <brn-select> -->`. Nothing is broken silently, and deleting the comment clears it.
- **Evidence:** ran, same result on the parent.
- **Regression:** no for components, modules and `.html`. For test files the message is the same, but the fix no longer converts them (see question 2).

### LOW 3: a test that is left whole can lose the shared array it uses
- **Where:** `healthcheck/utils/brain-parts-served.ts`, the `!isTest(file)` condition in `lookAt`
- **Input:** `s.ts` exports `SEL = [BrnSelectImports, HlmSelectImports] as const`. `a.spec.ts` uses `imports: [SEL]` with `<brn-select>…<brn-select-value />…`.
- **What happens:** `s.ts` becomes `[HlmSelectImports]`, and the test keeps its brain elements without the brain import. The report names the test as work by hand, so this is not silent.
- **What should happen:** acceptable as it is, because it follows from the decision that a test does not hold back other files. The parent also left this test broken, half converted.
- **Evidence:** ran on both commits.
- **Regression:** no.

## Answers

### 1. Can the check and the fix still disagree?
Not within this check, as far as I could find.

- **By reading:** `needsPerson` is now exactly "the conversion returned null", and `convertSelect` returns the content unchanged on null. The check and the fix also share the file list, the 2.0 test and `usesBrainSelectParts`, which the fix evaluates before its first write.
- **By running:** I ran 21 workspaces, each with brain `^1.11.3`, `^2.0.0` and `catalog:`. For every file I compared "offered as a fix" with "was written".

| Commit | Mismatches |
|---|---|
| 22f1bb33 | 0 |
| parent | 8, all test files on `^1.11.3` |

The workspaces covered:
- components, modules, test files and stories
- shared arrays
- `.html` files with two owners, one of them a component or test that is left
- comments in TypeScript and in HTML
- a test title that contains the element

On `^2.0.0` and `catalog:`, only files tied to `<hlm-option>` or `<hlm-select-scroll-…>` are looked at. Few of my workspaces had those, so coverage there is thinner.

Other fixes can still write a file that this check calls work by hand. For example, the Helm Select fix renames `(openedChange)` to `(openChange)` in it. That is a separate offer. In the two cases I ran, the select fix still left the file to a person afterwards.

### 2. What does the moved condition change against the parent?
Only test files (`.spec`, `.test`, `.cy`, `.e2e`, `.e2e-spec`) change behaviour. Every other file with `<brn-select-` was already held back through `isUnreadable`. The report was the same on both commits in every workspace; only what the fix writes differs. Results on `^1.11.3`:

| Test file contains | Parent | 22f1bb33 |
|---|---|---|
| only `<brn-select-value />`, with the brain import | import removed, element kept: broken | left whole |
| only `<brn-select-value />`, no import | unchanged | unchanged |
| `<brn-select>` with `<brn-select-value />` inside | half converted: broken | left whole |
| the element in a comment, beside a select that converts | converted correctly | left whole |
| the element in a comment, only the brain import beside it | import removed, correct | left whole |
| the element in a test title, beside a select that converts | left whole | left whole |

The two comment rows are the only loss. The parent already named those files as work by hand, so the fix now does what the report says.

### 3. Does the new test prove the fix?
Yes.

| Source under the new test | Result |
|---|---|
| parent source | the new test fails, and only that one |
| line 170 deleted | the new test and two existing ones fail |
| line 170 moved below the `CHANGED_SELECT` check | all pass (LOW 1) |
| comments ignored in line 170 | all pass, so the comment behaviour is not pinned |

The missing test is the one in LOW 1. The new test also does not assert that the report names `app/a.spec.ts`. One more assertion would cover the "check and fix agree" half of the commit.

## Not checked
- The full `healthcheck` generator from start to end, and formatting (I ran the checks and fixes directly, without it).
- The whole CLI test suite, lint, type check and build. I ran only `code-of-1x-serves.spec.ts` and the `migrate-brn-select` spec.
- Compiling the converted output with Angular.
- The Angular CLI variant, Windows line endings, and helm copies recorded in `components.json`.
```

## Independent review of the branch since 22f1bb33 and of the fence patch, unedited

By a new agent.

- The first HIGH and the MEDIUM of part A, the trigger and `itemToString` on 2.0, are done on the branch
  `claude/helper38-select-next-target`, which goes in after this one. The CLI does not ship the 2.0 select before stage 5.
- The second HIGH is the fence list. The owner approved the two entries, and the lead adds them.
- The MEDIUM of part B, a row that escapes both tests, is closed in `f052943a1`: a finding takes only a listed row.
- The count of rows and the header comment are done in `6537c540b`. Open: a second call with the same text.

```text
# Review of the migration branch since 22f1bb33, and of the fence patch

Reviewed at b9e147c9a in a separate worktree, since removed. The patch file is untouched.

| Part | Verdict |
|---|---|
| A. Branch since 22f1bb33 | **Request changes.** The test commit is good. The select map that came from main shows that the select fix writes templates 2.0 cannot use, and the fence tests are red at this commit. |
| B. Fence patch | **Request changes (small).** It excuses the two intended calls and covers every row they report today. A new row can still escape every test I ran. |

## A. Branch

### Test commit 42fd0b737: no findings
- `code-of-1x-serves.spec.ts` passes, 151 tests (ran).
- I removed the early return for `<brn-select-…` in `convert-select.ts`. Both new cases failed, along with three older ones, so the new test does guard the behaviour (ran).
- The test does not assert directly that the other file changed. It does so indirectly: an unchanged file would still be reported, and the last assertion allows one name only (read).

### HIGH: on 2.0 the select fix leaves elements that 2.0 does not have, and the checks then go quiet
- **Where:** `libs/cli/src/generators/migrate-brn-select/convert-select.ts:104-138`, against the new rows `helm-trigger-element`, `helm-trigger-button-id` and `item-to-string` in `migrations/select-1x.json`.
- **Input:** brain `^2.0.0`, and `<hlm-select [itemToString]="f"><hlm-select-trigger buttonId="a"><hlm-select-value /></hlm-select-trigger><hlm-select-content><hlm-option value="a">A</hlm-option></hlm-select-content></hlm-select>`
- **What happens (ran):**
  - The issue is reported as fixable.
  - The fix converts the content and the option, but leaves `<hlm-select-trigger buttonId="a">` and `[itemToString]`.
  - Afterwards "Brain Select", "Names 2.0 does not have" and the `brain-parts-2` check report nothing. The remaining checks were not run on this output.
- **Why it is wrong (read):** `select-next` has `[hlmSelectTrigger]` and `hlm-select-trigger-icon`, but no `hlm-select-trigger` element and no `itemToString` input. By those selectors the result should not compile. I did not compile it.
- **What should happen:** on 2.0, write `<button hlmSelectTrigger>…<hlm-select-trigger-icon /></button>` as the map row says, or leave the file to a person and name it.
- **Origin:** the converter and the `select-next` trigger selector both predate 22f1bb33. The new map rows only make the contradiction explicit.

### HIGH: the fence tests fail at b9e147c9a
- **Where:** `tools/fence/__tests__/sources.test.mjs`, test "builds no message at runtime except the listed ones".
- **What happens (ran):** 537 pass, 1 fails. The calls in `removed-names-2.ts` and `tooltip-2.ts` are not listed. The `ratchet` job in `ci.yml:81` runs these tests first, so it will fail.
- **Origin:** neither the test nor the two checks changed in this range, so the failure is older than the merge (read).
- **What should happen:** green before merge. The patch in part B does that.

### MEDIUM: on 2.0 the select message names an input that 2.0 renamed
- **Where:** `libs/cli/src/generators/healthcheck/healthchecks/brn-select.ts:37`
- **Input:** the template above, with brain `^2.0.0`.
- **What happens (ran):** the message says "Set `itemToString` on the select".
- **What should happen:** on 2.0 it should say `itemToStringLabel`, as the new row `item-to-string` does. `isOn2` is already available in that function.

### LOW: "whose map has no row yet" is no longer true
- **Where:** `healthchecks/removed-names-2.ts:101`, and the test title at `tooltip-2.spec.ts:106`.
- **What happens (read):** main added the row `multiple-root`, which covers `hlm-select-multiple`, `brnSelectMultiple` and `hlmSelectMultiple`. The advice agrees with the row, but the message is still handwritten and has no row id.
- **What should happen:** report it through the row, or correct the comment and the title.

### No conflict found in the rest of what came from main
- In the paths you named, main changed only seven migration maps and their README. `tools/fence`, `tools/migration` and `apps/cli-smoke` did not change.
- The reworded `root-state` row of popover passes the fence tests.
- The migration tests pass, 91 of 91, once the generated `ui-api` data is present. CI generates it first; I copied it from the main checkout.
- `migration-docs --check` and `helm-baseline --check --base origin/main` pass.

## B. Fence patch

The patch applies cleanly. With it the fence tests pass, 573 of 573, and Prettier is clean (ran).

### Your questions
- **Does it excuse only the two intended calls?** Yes, today. Each key matches exactly one call. A call with other arguments fails the test, and so does a new badly worded literal message (ran).
- **Does it check every row the two checks can report?** Yes, today. I compared every `add(...)` with the two lists: 10 tooltip rows and 15 rows of the other check (read).
- **Is it as strict as for the other maps?** Per row, yes: the same `checkRow`. The second check is tested only "for a person", which is right because it never offers edits. In coverage, no: the older maps test every row of the map, these only the rows in a handwritten list.
- **Is the reason beside each entry true?** True today, but nothing enforces it (see MEDIUM).

### What I tried (all ran)

| Change | Result |
|---|---|
| Listed tooltip row gets the note "Renamed." | Fails, 2 tests |
| Listed toggle row gets the note "Renamed." | Fails, 1 test |
| New bad row added through `TRIGGER_ROWS` | Fails, 2 tests |
| New bad literal message | Fails |
| New `describeFinding` call with other arguments | Fails |
| **New bad row used only in an `add('bad-new', …)` in `tooltip-2.ts`** | **All 573 pass** |
| **The same in `removed-names-2.ts`** | **All 573 pass** |
| Second call with the identical argument text, but a local `describeFinding` | All 573 pass |
| Bad tooltip row that no check reports | All 573 pass; harmless until it is used |

### MEDIUM: a new row can escape both tests
- **Where:** patch lines for `migration-findings.test.mjs`, resting on `tooltip-2.ts:55` (`TOOLTIP_ROWS_COVERED`) and `removed-names-2.ts:80` (`REMOVED_NAMES_ROWS`).
- **What happens (ran):** nothing ties the lists to what `add()` reports. `text-input`, `trigger-for` and `context-options` are already literals repeated by hand. With the escaping tooltip row in place, the CLI tests for this check pass too, 134 of 134. I did not run them for the second check.
- **What should happen:**
  - **Tooltip:** test the whole map. Every row already passes `checkRow`; only the "more than 20 rows" guard of the shared loop fails (ran).
  - **Names 2.0 does not have:** let `add()` accept only listed rows, through a type taken from the list. Testing its six maps whole does not work yet, because three rows break the rules: `sym-inject-default-options` (dialog), `type-names` (tabs) and `data-state` (toggle) (ran).

### LOW: an identical second call in the same file is excused
The key is the file plus the argument text, not the place. This is how the existing list works, so the patch does not introduce it (ran).

### LOW: the new blocks pass with an empty list
The older maps have a "has rows" test; the two new blocks have none. If a list became empty, no test would fail (read). Add a minimum count.

### LOW: the header comment of the test file is out of date
It says the test "renders every row of the maps that use it". With the patch, that is not so for these seven maps (read).

### For the owner
`AGENTS.md` says not to grow an allowlist to make a check pass. This list is meant for messages checked elsewhere, so the entries fit its purpose, but adding them is the owner's decision.

## Not checked
- The full CLI suite. One run of all health check tests hit my time limit. The groups I ran separately pass: 447, 249 and 386 tests, with some overlap.
- Compiling the converted select template with Angular.
- `apps/cli-smoke`, lint of the whole repository, type check, `pnpm ratchet` and parity.
- The brain, helm and docs-app code from main, beyond its exports and the select parts named above.
- Whether every statement in the new select and combobox rows matches the 2.0 code.
```

## Independent review of f052943a1, unedited

By a new agent. Both findings are handled in `9db83f1a8`: the type is on the finding, so a direct push of an unlisted row
does not compile either, and the attribute names have a test. The removed names give the same findings as before on 40,000
generated templates.

```text
# Review of f052943a1

Also covers the test change 6537c540b.

**Verdict: request changes (small).** Today the code reports only listed rows, and I found no regression. But the claim that the types prevent an unlisted row is false: they guard only the `add` helpers. Either narrow the finding types or reword three comments.

Paths: `H` = `libs/cli/src/generators/healthcheck/healthchecks`, `F` = `tools/fence/__tests__/migration-findings.test.mjs`. Lines are as of 6537c540b.

## Findings

### Medium: a finding with an unlisted row still compiles, without a cast (ran)

- **Where:** `H/removed-names-2.ts` in `findRemovedNames` (the `findings` array and the push in the `parts` loop), and `H/tooltip-2.ts` in `findTooltipMigrations` (the `findings` array). The comments that claim otherwise are `F:9-12`, "their types let a finding take no other row", and the doc comments of `REMOVED_NAMES_ROWS` and `TOOLTIP_ROWS_COVERED`, "A finding takes no other row".
- **Cause:** both arrays keep `MigrationFinding.row: string`. In `removed-names-2.ts` the loop does not use `add`; it pushes directly, and `RemovedInputs.rows` is `Record<string, string>`.
- **Input:** I made two edits together:
  - `row: rows[name]` became `row: 'unlisted-row'` in the loop.
  - `findings.push({ row: 'side', line: 1, found: 'x' })` was added in `findTooltipMigrations`.
- **What happens:** `tsc -p libs/cli/tsconfig.lib.json --noEmit` exits 0, and the fence test file passes 528 of 528.
- **What should happen:** the type check fails, or the comments claim less.
- **Fix for the tooltip check:** declare `const findings: (MigrationFinding & { row: TooltipRow })[] = [];`. The current code compiles with it, and the direct push above then fails with TS2322 (ran).
- **Fix for the removed names:** give `PARTS` literal types, derive a union of `{ map, row }` pairs from `PARTS` and `OTHER_ROWS`, and use it for `RemovedName` (not tried). Otherwise, say that the loop is complete because it and the list both read `PARTS`, not because of a type.

### Low: behaviour did change, for the better, and no test covers it (ran)

- **Where:** `H/tooltip-2.ts`, the lookup `Object.entries(TRIGGER_ROWS).find(...)`.
- **Input:** `<b hlmTooltip="x" constructor="1"></b>`. The same happens with `toString`, `valueOf`, `hasOwnProperty`, `__proto__`, `[constructor]` and `(toString)`.
- **Parent:** two findings. The second has a function or object as its `row`, and prints "constructor changed in 2.0. The migration map has no row for it. Fix: change `constructor` by hand."
- **Now:** only `text-input`, which is correct.
- **What should happen:** "Behaviour is unchanged" should name this exception, and a spec case should hold it. A return to `TRIGGER_ROWS[name]` with a `Record<string, string>` would bring the bug back, and no current test has such an attribute name.

## Answers

**1. Can a finding still carry an unlisted row and compile?** Yes, through a direct push. By path:

| Path | Guarded by type | Only listed rows today |
| --- | --- | --- |
| Tooltip: `text-input`, trigger loop, symbol loop, all through `add` | yes | yes |
| Removed names: `trigger-for`, `value-controlled` on `brnTabs`, `context-options`, all through `add` | yes, as a map and row pair | yes |
| Removed names: loop over `parts` | no, `row` is `string` | yes, the list is built from the same `PARTS` |
| Any new `findings.push` in either function | no | not applicable |

An unlisted row passed to `add` does fail: TS2345 in the tooltip file, TS2322 in the other (ran).

The multiple-select message does not go through `describeFinding`. It is a separate template literal and not a listed row, so this fence test does not render it. `tooltip-2.spec.ts` asserts one full message of it.

**2. Did behaviour change?** Only as described in the low finding. I compared parent and new code on 60,000 generated templates, with these variations:

- all attribute forms (plain, input, output, two-way, star, ref, `bind-`, `on-`)
- repeated attributes and several parts on one element
- code snippets and inline templates
- `.html` and `.ts` file names for the tooltip check

| Check | Result |
| --- | --- |
| `findRemovedNames` | 0 differences in content, order, count or duplicates |
| `findTooltipMigrations` | 8,471 differences, all of them the parent's extra findings for prototype names; without those, the output is identical |
| Findings with an unlisted row, new code | 0 |
| Exported lists | tooltip list identical; the removed names list has no new distinct row |

**3. Are the header comment and the minimum counts true and useful?**

- **Header comment:** the part about `MAPS`, and that these two checks report only some rows of their maps, is true. The last clause, about the types, is not (medium finding).
- **Minimum counts:** true and useful. The lists have exactly 10 and 15 distinct rows, so the minimum equals the current size. Removing one row from each list fails both `has rows` tests (9 and 14 rows). With an empty tooltip list the new test fails; the version before 6537c540b passes with no rows tested.
- **Limit:** a count does not notice a finding whose row is missing from the list, so it does not replace the type.

## Checks run

- `pnpm nx run cli:typecheck`: passed, but from the nx cache. I therefore ran `tsc` directly on the lib and spec configs: both exit 0.
- `vitest tooltip-2`: 135 of 135 passed.
- `node --test 'tools/fence/__tests__/*.test.mjs'`: 575 of 575 passed.

## Not checked

- The comparison did not pass a `component`, so it did not cover findings with edits. The existing rewrite spec, which passes, covers that path on the new code only.
- The full CLI test suite, lint, format and build.
- Whether the text of the map rows is correct advice.
```

## Next

1. A decision about the second built app, see State.
2. The rewrite of bound tooltip texts, if wanted.

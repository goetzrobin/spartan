# What the CLI migration covers, row by row (helper38)

Read on main `23c26bca3`. No rule, test or template was changed. `pnpm migration-docs` reads 40 maps with 809 rows.

| Class                      | Rows |
| -------------------------- | ---- |
| 1, rewritten automatically | 66   |
| 2, reported with a message | 241  |
| 3, not seen by the CLI     | 502  |

Of the 502 rows in class 3:

- **156 ask for work** (`agent` or `script`) and nobody tells the user. These are the gap.
- 243 are a `notice`: the code compiles, the behaviour changes on purpose, and the guide says so.
- 103 are `nothing`: the code works unchanged.

Class 1 means that a rewrite exists. "Only in the plain shapes" means that the other shapes of that row are reported.

## First: seven fixes that break correct 2.0 code

These are older checks. They do not ask whether the code is already that of 2.0, and the user is offered a fix, which `--auto-fix` takes. Each was run on brain 2.0.

| Check                           | 2.0 code                                                     | After the fix                                                                      |
| ------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `hlm-input-id.ts:5`             | `<hlm-checkbox id="a" />`, also `hlm-switch` and `hlm-radio` | `<hlm-checkbox inputId="a" />`, the name of 1.x. 23 of our 2.0 pages are reported  |
| `hlm-date-picker-min-max.ts:12` | `<hlm-date-picker [min]="a">`                                | `<hlm-date-picker [minDate]="a">`, the name of 1.x                                 |
| `brn-radio.ts:24`               | `<brn-radio value="a">A</brn-radio>`                         | `<brn-radio value="a">A</hlm-radio>`, which does not compile. 1.x code too         |
| `brn-separator.ts:26`           | `<brn-separator></brn-separator>`                            | `<brn-separator></hlm-separator>`, and the import of `BrnSeparator` is removed     |
| `hlm-scroll-area.ts:21`         | `<hlm-scroll-area>`                                          | `<ng-scrollbar hlm>`, which 2.0 does not have                                      |
| `module-imports.ts:21`          | `BrnContextMenuImports` from the brain context menu          | `HlmDropdownMenuImports` from the same path, which does not export it              |
| `hlm-input-otp.ts`              | `<brn-input-otp inputMode="text">`                           | `inputMode` moves to the first slot, where it does nothing, so the setting is lost |

- The rows `helm-input-id`, `date-picker:min-max-date` and `scroll-area:ng-scrollbar-host` ask for the opposite. So a user who follows the guide is told to undo it.
- For `hlm-command-input` the rename to `inputId` is still right: 2.0 has it.
- Two smaller cases: `hlm-dialog.ts` renames `brnDialogTrigger` beside a helm dialog to `hlmDialogTrigger`, also where that is not imported. And
  `field-2.ts` writes imports of the `-next` entry points until these take the plain names (gap 10 in `claude-helper38-migration.md`).
- These should be fixed before any rewrite of those rows is written.

## Class 3 rows that a rule could rewrite safely, biggest first

"Uses" is a text search over the 1.x code of our own app and stories, `Lessify/localess` at `3994da77` and `tierklinik-dobersberg/rosterd`: a
size, not an exact count.

| Uses | Own, localess, rosterd | Rows                                                                          | Rewrite                                                  | Safe when                                                                                                                                                                                                                                 |
| ---- | ---------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 117  | 104, 13, 0             | `checkbox`, `switch`, `radio-group` `helm-input-id`                           | `inputId` to `id`                                        | the element has no `id` of its own, and the wrong fix above is gone                                                                                                                                                                       |
| 58   | 52, 1, 5               | `radio-group:helm-indicator`                                                  | remove `<hlm-radio-indicator indicator />`               | nothing else is in the `hlm-radio`. It shows no content in 2.0, so with the indicator gone a text beside it would disappear without the compile error it gives today. Such a radio needs a person (`helm-structure`). The import goes too |
| 45   | 15, 29, 1              | `button:type-button`                                                          | `type="submit"` on a `hlmBtn` without a type             | the button is inside a `<form>` of the same template and has no directive that set `type="button"` in 1.x: the triggers of dialog, alert dialog, popover, collapsible and dropdown menu, and the toggle                                   |
| 40   | 14, 26, 0              | `progress:helm-track`                                                         | wrap the indicator in `hlm-progress-track`               | the indicator is a direct child and `hlm-progress` has no class. 25 of the 26 in localess have one, so most need a person. Add `HlmProgressTrack` where the parts are imported one by one                                                 |
| 34   | 2, 18, 14              | `button` `sym-provide-config`, `sym-inject-config`, `sym-config-type`         | `BrnButtonConfig` names to `HlmButtonConfig` names       | the name is imported from the helm button, outside the helm copies. All 18 of localess are in its copies, which the new helm replaces                                                                                                     |
| 9    | 8, 1, 0                | `resizable:direction-input`                                                   | `direction` to `orientation`                             | always                                                                                                                                                                                                                                    |
| 8    | 8, 0, 0                | `autocomplete:item-to-string`                                                 | `itemToString` to `itemToStringValue`                    | always                                                                                                                                                                                                                                    |
| 7    | 7, 0, 0                | `command:dialog-open`                                                         | `state="open"` to `defaultOpen`, remove `state="closed"` | the value is written out and there is no `(stateChange)`. A bound one needs a person                                                                                                                                                      |
| 1    | 0, 1, 0                | `carousel:options-input`                                                      | `options` to `opts`                                      | always                                                                                                                                                                                                                                    |
| 1    | 0, 1, 0                | `combobox:css-combobox-width`                                                 | `--brn-combobox-width` to `--anchor-width`               | outside the helm copies. The one use is in a copy                                                                                                                                                                                         |
| 1    | 1, 0, 0                | `input-otp:completed-output`                                                  | `completed` to `valueComplete`                           | the handler takes the value                                                                                                                                                                                                               |
| 0    | none found             | `drawer:direction-to-swipe-direction`                                         | `direction` to `swipeDirection` with the new values      | the value is written out                                                                                                                                                                                                                  |
| 0    | none found             | `autocomplete` `content-part` and `label-part`, `toggle-group:item-directive` | the new name of the part                                 | brain parts, like the ones `Brain part names 2.0` renames                                                                                                                                                                                 |
| 0    | none found             | `separator:orientation-type`                                                  | `SeparatorOrientation` to `BrnSeparatorOrientation`      | imported from brain                                                                                                                                                                                                                       |

**Not safe, though the maps call them `script`:** `collapsible:state-type`, because 2.0 has another type of the same name `BrnCollapsibleState`; and
`tabs:type-names`, because `BrnTabsTabEntry` has other fields than `TabEntry` and takes a type argument.

**`button:type-button` matters most**, though it is third by count. It is silent: a button that submitted a form by default no longer does, and nothing fails to
compile. Localess has 29 `hlmBtn` without a type inside a form, in 12 files. 7 of them are triggers that never submitted, 17 have a `(click)` of their own, and 5 have
neither, so these 5 most likely submit. The 17 submitted in 1.x as well, wanted or not. The split is the count of the agent that checked this report.

Also worth a rewrite, but in class 2 today: `data-[state=open]:` and the like, 91 uses. `data-state 2.0` only reports them with one general
message. On an element of one known primitive the new name is certain.

## Class 3 rows that need a person, and should at least be reported

| Uses | Rows                                                                   | What happens without a message                                                       |
| ---- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 144  | `radio-group:helm-structure`                                           | the text inside `hlm-radio` is not shown                                             |
| 56   | `slider:value-shape`, `slider:value-controlled`                        | the value is a number for one thumb, no longer a list                                |
| 50   | `navigation-menu:trigger-icon`                                         | the trigger has no arrow. Silent                                                     |
| 48   | `date-picker:calendar-in-template` and 23 more rows of the date picker | the picker has no calendar. No check knows the 2.0 date picker                       |
| 38   | `checkbox` and `switch` `checked-controlled`                           | a `[checked]` without `(checkedChange)` can no longer be changed by the user. Silent |
| 34   | `autocomplete:helm-input`, `search-model` and 12 more rows             | no check knows the 2.0 autocomplete                                                  |
| 28   | `command:empty-part`                                                   | the empty text needs a new element                                                   |
| 20   | `toggle-group:value-is-an-array`                                       | the value is always a list                                                           |
| 15   | `input-otp:single-input` and 5 more rows                               | each slot has its own input                                                          |
| 14   | `dialog:sym-provide-default-options` and 3 more names                  | the import fails                                                                     |
| 13   | `accordion:is-opened`                                                  | the item has no such input                                                           |

Primitives where no row that asks for work is seen: autocomplete, avatar, button, calendar, carousel, command, date-picker, drawer, input-otp,
navigation-menu, scroll-area, separator, slider.

## CLI templates that still emit 1.x parts

All of them, and today that is on purpose. `libs/tools/src/generators/hlm-to-cli-generator` writes the templates from `libs/helm/<name>` and leaves out each
`-next` library. No template imports a `-next` entry point. They change when the `-next` libraries take the plain names.

**The 41 templates in `libs/cli/src/generators/ui/libs` whose primitive has a `-next` library:** accordion, alert-dialog, autocomplete, avatar, button,
calendar, carousel, checkbox, collapsible, combobox, command, context-menu, date-picker, dialog, drawer, dropdown-menu, field, hover-card,
input, input-otp, label, menubar, message-scroller, navigation-menu, pagination, popover, progress, questionnaire, radio-group, resizable,
scroll-area, select, separator, sheet, slider, switch, tabs, textarea, toggle, toggle-group, tooltip.

**9 more have no `-next` library of their own, but use a primitive that has one.** These do not change by themselves with the swap, so each needs a look:

| Template      | Uses the 1.x                             | First place                                                       |
| ------------- | ---------------------------------------- | ----------------------------------------------------------------- |
| attachment    | button                                   | `attachment/files/lib/hlm-attachment-action.ts.template:2`        |
| button-group  | separator                                | `button-group/files/lib/hlm-button-group-separator.ts.template:2` |
| code-block    | button                                   | `code-block/files/lib/hlm-code-block-copy-button.ts.template:4`   |
| input-group   | button, input, textarea                  | `input-group/files/lib/hlm-input-group-textarea.ts.template:2`    |
| item          | separator                                | `item/files/lib/hlm-item-separator.ts.template:2`                 |
| native-select | field                                    | `native-select/files/lib/hlm-native-select.ts.template:16`        |
| sidebar       | tooltip, input, separator, button, sheet | `sidebar/files/lib/hlm-sidebar.ts.template:3`                     |
| sonner        | button                                   | `sonner/files/lib/hlm-toaster.ts.template:6`                      |
| trace         | collapsible                              | `trace/files/lib/hlm-trace-collapsible-trigger.ts.template:4`     |

`sidebar` and `input-group` import names that 2.0 does not have; the exact names are in `claude-helper38-localess-table.md`. `toast-next` has no template at all.

## How this was read

- Checks that export the rows they cover were asked for that list. The 40 maps were compared with it.
- About 370 small 1.x samples, one or more for each row that no list or test sample covers, went through every check of the generator, in a workspace on brain 2.0 with
  the 2.0 helm of that primitive. Then the offered fixes were applied and the result was read.
- For the rest, 3779 texts (the samples in the specs and our own 1.x code) went through the finders, to see which rows get edits.
- Each row in class 1 or 2 was seen in one of these runs. `version`, `floating-ui`, `scaffold-integrity` and `helm-copies` were left out: they look at packages and
  copies, not at rows.
- A fresh agent checked the first version on 60 rows and all counts, and found four of the seven fixes above, four rows of the select in the wrong class, and the
  conditions that were too weak. This version has the corrections. Its text is at the end.
- Limits: a class 3 row was tried with one or two spellings, so another spelling could be seen. `notice` and `nothing` rows were not tried one by one; no list
  names them, except the general `data-state` message.
- "Rule" is the file in `libs/cli/src/generators/healthcheck/healthchecks` and the line that names the row or decides it. "Line" is the line of the row in its map.

## Rows per primitive

| Primitive        | Rows | 1   | 2   | 3, asks for work | 3, notice | 3, nothing |
| ---------------- | ---- | --- | --- | ---------------- | --------- | ---------- |
| accordion        | 20   | 3   | 1   | 5                | 9         | 2          |
| autocomplete     | 20   | 0   | 0   | 14               | 6         | 0          |
| avatar           | 6    | 0   | 0   | 1                | 5         | 0          |
| button           | 19   | 0   | 0   | 4                | 8         | 7          |
| calendar         | 13   | 0   | 0   | 3                | 9         | 1          |
| carousel         | 10   | 0   | 0   | 3                | 3         | 4          |
| checkbox         | 17   | 0   | 1   | 6                | 10        | 0          |
| collapsible      | 11   | 1   | 2   | 4                | 4         | 0          |
| combobox         | 38   | 0   | 30  | 3                | 2         | 3          |
| command          | 12   | 0   | 0   | 5                | 4         | 3          |
| context-menu     | 46   | 0   | 33  | 0                | 9         | 4          |
| date-picker      | 31   | 0   | 0   | 24               | 7         | 0          |
| dialog           | 21   | 3   | 5   | 8                | 4         | 1          |
| drawer           | 8    | 0   | 0   | 5                | 3         | 0          |
| dropdown-menu    | 50   | 8   | 26  | 0                | 9         | 7          |
| field            | 29   | 4   | 13  | 1                | 5         | 6          |
| forms            | 8    | 3   | 2   | 0                | 1         | 2          |
| hover-card       | 31   | 9   | 10  | 0                | 10        | 2          |
| input            | 13   | 1   | 2   | 1                | 6         | 3          |
| input-otp        | 9    | 0   | 0   | 6                | 3         | 0          |
| label            | 7    | 2   | 0   | 0                | 2         | 3          |
| menubar          | 47   | 0   | 33  | 0                | 9         | 5          |
| message-scroller | 2    | 0   | 0   | 0                | 2         | 0          |
| navigation-menu  | 7    | 0   | 0   | 4                | 3         | 0          |
| pagination       | 16   | 1   | 0   | 3                | 5         | 7          |
| popover          | 48   | 12  | 24  | 0                | 5         | 7          |
| progress         | 12   | 0   | 1   | 1                | 7         | 3          |
| questionnaire    | 3    | 0   | 0   | 0                | 3         | 0          |
| radio-group      | 22   | 0   | 1   | 8                | 11        | 2          |
| resizable        | 16   | 1   | 0   | 5                | 10        | 0          |
| scroll-area      | 4    | 0   | 0   | 2                | 2         | 0          |
| select           | 64   | 4   | 35  | 6                | 10        | 9          |
| separator        | 6    | 0   | 0   | 2                | 4         | 0          |
| sheet            | 20   | 4   | 6   | 2                | 5         | 3          |
| slider           | 12   | 0   | 0   | 8                | 3         | 1          |
| switch           | 15   | 0   | 1   | 5                | 9         | 0          |
| tabs             | 30   | 3   | 3   | 8                | 11        | 5          |
| textarea         | 14   | 1   | 2   | 2                | 6         | 3          |
| toggle           | 11   | 0   | 3   | 1                | 3         | 4          |
| toggle-group     | 21   | 0   | 3   | 5                | 7         | 6          |
| tooltip          | 20   | 6   | 4   | 1                | 9         | 0          |

### accordion

`migrations/accordion-1x.json`

| Row                        | Line | Kind    | Class | Rule                                                                                              |
| -------------------------- | ---- | ------- | ----- | ------------------------------------------------------------------------------------------------- |
| `arrow-keys`               | 21   | script  | 1     | `accordion-2.ts:23`                                                                               |
| `type-input`               | 31   | script  | 1     | `accordion-multiple.ts:21`                                                                        |
| `content-hidden`           | 41   | notice  | 3     | none                                                                                              |
| `content-unmounted`        | 50   | nothing | 3     | none                                                                                              |
| `content-size-while-open`  | 59   | notice  | 3     | none                                                                                              |
| `content-style-input`      | 68   | agent   | 3     | **none**                                                                                          |
| `helm-content-animation`   | 78   | notice  | 3     | none                                                                                              |
| `trigger-aria-disabled`    | 87   | notice  | 3     | none                                                                                              |
| `aria-controls-while-open` | 96   | notice  | 3     | none                                                                                              |
| `generated-ids`            | 105  | notice  | 3     | none                                                                                              |
| `trigger-heading-check`    | 114  | notice  | 3     | none                                                                                              |
| `dir-attribute`            | 123  | notice  | 3     | none                                                                                              |
| `open-item-ids`            | 132  | agent   | 3     | **none**                                                                                          |
| `is-opened`                | 142  | agent   | 3     | **none**                                                                                          |
| `item-open-close`          | 152  | agent   | 3     | **none**                                                                                          |
| `opened-change`            | 162  | agent   | 3     | **none**                                                                                          |
| `open-all-emits-once`      | 172  | notice  | 3     | none                                                                                              |
| `data-attributes`          | 181  | nothing | 3     | none                                                                                              |
| `data-state`               | 190  | agent   | 2     | `data-state-2.ts:13`, a general message; a class or a selector, not code that reads the attribute |
| `content-part`             | 200  | script  | 1     | `brain-parts-2.ts:44`                                                                             |

### autocomplete

`migrations/autocomplete-1x.json`

| Row                          | Line | Kind   | Class | Rule     |
| ---------------------------- | ---- | ------ | ----- | -------- |
| `value-is-text`              | 21   | agent  | 3     | **none** |
| `value-change-on-typing`     | 31   | agent  | 3     | **none** |
| `equal-value-announced`      | 41   | notice | 3     | none     |
| `search-model`               | 50   | agent  | 3     | **none** |
| `built-in-filter`            | 60   | notice | 3     | none     |
| `item-to-string`             | 69   | script | 3     | **none** |
| `item-equal-to-value`        | 78   | agent  | 3     | **none** |
| `search-variant`             | 88   | agent  | 3     | **none** |
| `helm-input`                 | 100  | agent  | 3     | **none** |
| `content-part`               | 110  | script | 3     | **none** |
| `label-part`                 | 119  | script | 3     | **none** |
| `status-part`                | 128  | agent  | 3     | **none** |
| `popover-state`              | 139  | agent  | 3     | **none** |
| `enter-submits`              | 149  | notice | 3     | none     |
| `home-end-page-keys`         | 158  | notice | 3     | none     |
| `disabled-options-highlight` | 167  | notice | 3     | none     |
| `highlight-on-leave`         | 176  | notice | 3     | none     |
| `sym-config-type`            | 185  | agent  | 3     | **none** |
| `sym-provide-config`         | 195  | agent  | 3     | **none** |
| `sym-inject-config`          | 205  | agent  | 3     | **none** |

### avatar

`migrations/avatar-1x.json`

| Row                           | Line | Kind   | Class | Rule     |
| ----------------------------- | ---- | ------ | ----- | -------- |
| `no-source-status`            | 21   | notice | 3     | none     |
| `source-change-resets-status` | 30   | notice | 3     | none     |
| `status-before-first-read`    | 39   | notice | 3     | none     |
| `image-state-attributes`      | 48   | notice | 3     | none     |
| `set-status`                  | 57   | agent  | 3     | **none** |
| `avatar-token`                | 67   | notice | 3     | none     |

### button

`migrations/button-1x.json`

| Row                          | Line | Kind    | Class | Rule     |
| ---------------------------- | ---- | ------- | ----- | -------- |
| `selector`                   | 21   | nothing | 3     | none     |
| `type-button`                | 30   | agent   | 3     | **none** |
| `data-disabled-empty`        | 40   | notice  | 3     | none     |
| `disabled-tabindex`          | 49   | notice  | 3     | none     |
| `anchor-aria-disabled`       | 58   | notice  | 3     | none     |
| `anchor-without-href`        | 67   | notice  | 3     | none     |
| `generated-id`               | 76   | notice  | 3     | none     |
| `focusable-when-disabled`    | 85   | nothing | 3     | none     |
| `native-button`              | 94   | nothing | 3     | none     |
| `pending`                    | 103  | nothing | 3     | none     |
| `interaction-attributes`     | 112  | nothing | 3     | none     |
| `disabled-sources`           | 121  | nothing | 3     | none     |
| `disabled-blocks-activation` | 130  | notice  | 3     | none     |
| `helm-disabled-styles`       | 139  | notice  | 3     | none     |
| `boolean-input-types`        | 148  | nothing | 3     | none     |
| `sym-config-type`            | 157  | agent   | 3     | **none** |
| `sym-provide-config`         | 167  | agent   | 3     | **none** |
| `sym-inject-config`          | 177  | agent   | 3     | **none** |
| `nested-config`              | 187  | notice  | 3     | none     |

### calendar

`migrations/calendar-1x.json`

| Row                                | Line | Kind    | Class | Rule     |
| ---------------------------------- | ---- | ------- | ----- | -------- |
| `calendar-select-clamp`            | 21   | notice  | 3     | none     |
| `calendar-range-one-day-clear`     | 30   | notice  | 3     | none     |
| `calendar-multiple-max`            | 39   | nothing | 3     | none     |
| `calendar-range-reset-on-select`   | 48   | notice  | 3     | none     |
| `calendar-nav-aria-disabled`       | 57   | notice  | 3     | none     |
| `calendar-nav-shown-months`        | 66   | notice  | 3     | none     |
| `calendar-home-end-week`           | 75   | notice  | 3     | none     |
| `calendar-tab-stop-first-day`      | 84   | notice  | 3     | none     |
| `calendar-month-pick-focus`        | 93   | notice  | 3     | none     |
| `calendar-year-dropdown-bounds`    | 102  | notice  | 3     | none     |
| `calendar-adapter-months-in-year`  | 111  | agent   | 3     | **none** |
| `calendar-adapter-iso-day`         | 121  | agent   | 3     | **none** |
| `calendar-adapter-supported-dates` | 131  | agent   | 3     | **none** |

### carousel

`migrations/carousel-1x.json`

| Row                      | Line | Kind    | Class | Rule     |
| ------------------------ | ---- | ------- | ----- | -------- |
| `options-input`          | 21   | script  | 3     | **none** |
| `embla-carousel-angular` | 31   | agent   | 3     | **none** |
| `direction-source`       | 41   | notice  | 3     | none     |
| `button-classes`         | 50   | notice  | 3     | none     |
| `button-base`            | 59   | notice  | 3     | none     |
| `set-api`                | 68   | nothing | 3     | none     |
| `plugins-input`          | 77   | nothing | 3     | none     |
| `orientation-input`      | 86   | nothing | 3     | none     |
| `state-signals`          | 95   | nothing | 3     | none     |
| `selectors`              | 104  | script  | 3     | **none** |

### checkbox

`migrations/checkbox-1x.json`

| Row                       | Line | Kind   | Class | Rule                                                                                              |
| ------------------------- | ---- | ------ | ----- | ------------------------------------------------------------------------------------------------- |
| `checked-controlled`      | 21   | agent  | 3     | **none**                                                                                          |
| `checked-null`            | 31   | notice | 3     | none                                                                                              |
| `checked-signal`          | 40   | script | 3     | **none**                                                                                          |
| `indeterminate-stays`     | 49   | agent  | 3     | **none**                                                                                          |
| `enter-key`               | 59   | notice | 3     | none                                                                                              |
| `name-on-input`           | 68   | notice | 3     | none                                                                                              |
| `data-disabled-presence`  | 77   | notice | 3     | none                                                                                              |
| `data-focus`              | 86   | script | 3     | **none**                                                                                          |
| `data-focus-visible`      | 95   | notice | 3     | none                                                                                              |
| `data-touched-dirty`      | 104  | notice | 3     | none                                                                                              |
| `touched-on-blur`         | 113  | notice | 3     | none                                                                                              |
| `aria-label-wins`         | 122  | notice | 3     | none                                                                                              |
| `value-accessor-exports`  | 131  | agent  | 3     | **none**                                                                                          |
| `helm-input-id`           | 141  | script | 3     | **none**                                                                                          |
| `helm-structure`          | 150  | notice | 3     | none                                                                                              |
| `helm-indeterminate-icon` | 159  | notice | 3     | none                                                                                              |
| `data-state`              | 168  | agent  | 2     | `data-state-2.ts:13`, a general message; a class or a selector, not code that reads the attribute |

### collapsible

`migrations/collapsible-1x.json`

| Row                        | Line | Kind   | Class | Rule                                                                                              |
| -------------------------- | ---- | ------ | ----- | ------------------------------------------------------------------------------------------------- |
| `aria-controls-while-open` | 21   | notice | 3     | none                                                                                              |
| `expanded-controlled`      | 30   | notice | 3     | none                                                                                              |
| `open-inputs`              | 40   | agent  | 2     | `removed-names-2.ts:53`                                                                           |
| `expanded-signal`          | 50   | agent  | 3     | **none**                                                                                          |
| `content-hidden`           | 60   | notice | 3     | none                                                                                              |
| `content-size-while-open`  | 69   | notice | 3     | none                                                                                              |
| `state-type`               | 78   | script | 3     | **none**                                                                                          |
| `content-id`               | 87   | agent  | 3     | **none**                                                                                          |
| `data-state`               | 97   | agent  | 2     | `data-state-2.ts:13`, a general message; a class or a selector, not code that reads the attribute |
| `root-disabled`            | 107  | agent  | 3     | **none**                                                                                          |
| `content-part`             | 117  | script | 1     | `brain-parts-2.ts:45`                                                                             |

### combobox

`migrations/combobox-1x.json`

| Row                              | Line | Kind    | Class | Rule                                         |
| -------------------------------- | ---- | ------- | ----- | -------------------------------------------- |
| `enter-does-not-open`            | 21   | notice  | 3     | none                                         |
| `tab-not-prevented`              | 30   | notice  | 3     | none                                         |
| `close-on-trigger-click-removed` | 39   | agent   | 2     | `removed-names-2.ts:76`                      |
| `sym-config-type`                | 49   | agent   | 2     | `removed-names-2.ts:111`                     |
| `sym-anchor`                     | 59   | nothing | 3     | none                                         |
| `css-combobox-width`             | 68   | script  | 3     | **none**                                     |
| `sym-provide-config`             | 77   | agent   | 2     | `removed-names-2.ts:109`                     |
| `sym-inject-config`              | 87   | agent   | 2     | `removed-names-2.ts:110`                     |
| `config-auto-highlight`          | 97   | nothing | 3     | none                                         |
| `config-item-equality`           | 106  | nothing | 3     | none                                         |
| `config-filter`                  | 115  | agent   | 3     | **none**                                     |
| `config-filter-options`          | 125  | agent   | 2     | `removed-names-2.ts:102`                     |
| `config-item-to-string`          | 135  | agent   | 2     | `removed-names-2.ts:103`                     |
| `config-close-on-select`         | 145  | agent   | 2     | `removed-names-2.ts:104`                     |
| `config-single-value-present`    | 155  | agent   | 2     | `removed-names-2.ts:105`                     |
| `helm-multiple`                  | 165  | agent   | 2     | `removed-names-2.ts:85`                      |
| `helm-input`                     | 176  | agent   | 2     | `removed-names-2.ts:87`                      |
| `helm-chip-input`                | 186  | agent   | 2     | `removed-names-2.ts:88`                      |
| `helm-trigger`                   | 196  | agent   | 2     | `removed-names-2.ts:89`                      |
| `helm-value`                     | 206  | agent   | 2     | `removed-names-2.ts:90`                      |
| `helm-placeholder`               | 217  | agent   | 2     | `removed-names-2.ts:93`                      |
| `helm-status`                    | 228  | agent   | 2     | `removed-names-2.ts:95`                      |
| `input-search`                   | 239  | agent   | 2     | `removed-names-2.ts:55`                      |
| `input-item-to-string`           | 249  | agent   | 2     | `removed-names-2.ts:57`                      |
| `chip-value`                     | 259  | agent   | 2     | `removed-names-2.ts:72`                      |
| `multiple-value`                 | 269  | agent   | 2     | `removed-names-2.ts:85`, through the element |
| `input-filter`                   | 279  | agent   | 3     | **none**                                     |
| `input-filter-options`           | 289  | agent   | 2     | `removed-names-2.ts:58`                      |
| `input-close-on-select`          | 299  | agent   | 2     | `removed-names-2.ts:59`                      |
| `input-value-present`            | 309  | agent   | 2     | `removed-names-2.ts:60`                      |
| `popover-state`                  | 319  | agent   | 2     | `removed-names-2.ts:62`                      |
| `popover-offset-x`               | 329  | agent   | 2     | `removed-names-2.ts:63`                      |
| `popover-close-on-outside`       | 339  | agent   | 2     | `removed-names-2.ts:67`                      |
| `popover-scroll-strategy`        | 349  | agent   | 2     | `removed-names-2.ts:69`                      |
| `popover-state-changed`          | 359  | agent   | 2     | `removed-names-2.ts:70`                      |
| `popover-closed`                 | 369  | agent   | 2     | `removed-names-2.ts:71`                      |
| `helm-values`                    | 379  | agent   | 2     | `removed-names-2.ts:97`                      |
| `helm-separator`                 | 390  | agent   | 2     | `removed-names-2.ts:98`                      |

### command

`migrations/command-1x.json`

| Row                    | Line | Kind    | Class | Rule     |
| ---------------------- | ---- | ------- | ----- | -------- |
| `home-end`             | 21   | notice  | 3     | none     |
| `highlight-in-update`  | 30   | notice  | 3     | none     |
| `empty-part`           | 39   | agent   | 3     | **none** |
| `hidden-attribute`     | 49   | agent   | 3     | **none** |
| `item-element`         | 59   | nothing | 3     | none     |
| `selected-details`     | 68   | nothing | 3     | none     |
| `value-change`         | 77   | notice  | 3     | none     |
| `filter`               | 86   | notice  | 3     | none     |
| `search-model`         | 95   | nothing | 3     | none     |
| `dialog-open`          | 104  | agent   | 3     | **none** |
| `dialog-closed`        | 114  | agent   | 3     | **none** |
| `dialog-content-class` | 124  | agent   | 3     | **none** |

### context-menu

`migrations/context-menu-1x.json`

| Row                       | Line | Kind    | Class | Rule             |
| ------------------------- | ---- | ------- | ----- | ---------------- |
| `trigger-template`        | 21   | agent   | 2     | `menus-2.ts:132` |
| `trigger-data`            | 32   | agent   | 2     | `menus-2.ts:133` |
| `trigger-disabled`        | 42   | nothing | 3     | none             |
| `trigger-side`            | 51   | agent   | 2     | `menus-2.ts:134` |
| `trigger-align`           | 61   | agent   | 2     | `menus-2.ts:135` |
| `root-opened`             | 71   | agent   | 2     | `menus-2.ts:136` |
| `root-closed`             | 81   | agent   | 2     | `menus-2.ts:137` |
| `part-content`            | 91   | agent   | 2     | `menus-2.ts:69`  |
| `part-sub-content`        | 103  | agent   | 2     | `menus-2.ts:70`  |
| `part-sub-trigger`        | 115  | agent   | 2     | `menus-2.ts:71`  |
| `part-item`               | 126  | agent   | 2     | `menus-2.ts:72`  |
| `part-checkbox`           | 138  | agent   | 2     | `menus-2.ts:73`  |
| `part-checkbox-indicator` | 150  | agent   | 2     | `menus-2.ts:74`  |
| `part-radio`              | 160  | agent   | 2     | `menus-2.ts:75`  |
| `part-radio-indicator`    | 171  | agent   | 2     | `menus-2.ts:76`  |
| `part-sub-indicator`      | 181  | agent   | 2     | `menus-2.ts:77`  |
| `part-group`              | 191  | agent   | 2     | `menus-2.ts:78`  |
| `part-label`              | 203  | agent   | 2     | `menus-2.ts:79`  |
| `part-separator`          | 215  | agent   | 2     | `menus-2.ts:80`  |
| `part-shortcut`           | 227  | agent   | 2     | `menus-2.ts:81`  |
| `content-side-offset`     | 239  | agent   | 2     | `menus-2.ts:102` |
| `attr-data-state`         | 249  | agent   | 2     | `menus-2.ts:138` |
| `attr-data-slot`          | 259  | agent   | 2     | `menus-2.ts:139` |
| `sym-provide-config`      | 269  | nothing | 3     | none             |
| `sym-config-type`         | 278  | agent   | 2     | `menus-2.ts:141` |
| `sym-inject-config`       | 288  | agent   | 2     | `menus-2.ts:140` |
| `sym-imports`             | 298  | nothing | 3     | none             |
| `nested-config`           | 307  | notice  | 3     | none             |
| `default-position`        | 316  | notice  | 3     | none             |
| `initial-focus`           | 325  | notice  | 3     | none             |
| `modal`                   | 334  | notice  | 3     | none             |
| `submenu-position`        | 343  | agent   | 2     | `menus-2.ts:104` |
| `item-disabled`           | 353  | notice  | 3     | none             |
| `rtl-sides`               | 362  | notice  | 3     | none             |
| `form-isolation`          | 371  | agent   | 2     | `menus-2.ts:142` |
| `escape-propagation`      | 381  | notice  | 3     | none             |
| `sub-trigger-data`        | 390  | agent   | 2     | `menus-2.ts:106` |
| `sub-opened`              | 400  | agent   | 2     | `menus-2.ts:107` |
| `sub-closed`              | 410  | agent   | 2     | `menus-2.ts:108` |
| `item-inputs`             | 420  | nothing | 3     | none             |
| `item-triggered`          | 431  | agent   | 2     | `menus-2.ts:100` |
| `check-checked`           | 442  | agent   | 2     | `menus-2.ts:111` |
| `check-keep-open`         | 453  | agent   | 2     | `menus-2.ts:100` |
| `submenu-shift-tab`       | 463  | notice  | 3     | none             |
| `submenu-trigger-click`   | 472  | notice  | 3     | none             |
| `label-group`             | 481  | agent   | 2     | `menus-2.ts:143` |

### date-picker

`migrations/date-picker-1x.json`

| Row                           | Line | Kind   | Class | Rule     |
| ----------------------------- | ---- | ------ | ----- | -------- |
| `calendar-in-template`        | 21   | agent  | 3     | **none** |
| `date-to-value`               | 31   | agent  | 3     | **none** |
| `date-change-to-value-change` | 41   | agent  | 3     | **none** |
| `min-max-date`                | 51   | agent  | 3     | **none** |
| `auto-close-on-select`        | 61   | agent  | 3     | **none** |
| `format-date`                 | 71   | agent  | 3     | **none** |
| `format-input-date`           | 81   | agent  | 3     | **none** |
| `parse-date`                  | 91   | agent  | 3     | **none** |
| `transform-date`              | 101  | agent  | 3     | **none** |
| `calendar-inputs`             | 111  | agent  | 3     | **none** |
| `trigger-component`           | 121  | agent  | 3     | **none** |
| `input-component`             | 131  | agent  | 3     | **none** |
| `show-clear`                  | 141  | agent  | 3     | **none** |
| `open-on-click`               | 151  | agent  | 3     | **none** |
| `input-value`                 | 161  | agent  | 3     | **none** |
| `force-invalid`               | 171  | agent  | 3     | **none** |
| `typed-out-of-range`          | 181  | notice | 3     | none     |
| `touched-on-blur`             | 190  | notice | 3     | none     |
| `change-only-when-changed`    | 199  | notice | 3     | none     |
| `rejected-text-is-invalid`    | 208  | notice | 3     | none     |
| `popup-offset`                | 217  | notice | 3     | none     |
| `picker-anchor`               | 226  | agent  | 3     | **none** |
| `brain-base-exports`          | 236  | agent  | 3     | **none** |
| `clear-focuses-field`         | 246  | notice | 3     | none     |
| `picker-members`              | 255  | agent  | 3     | **none** |
| `required-day`                | 265  | notice | 3     | none     |
| `open-close-methods`          | 274  | agent  | 3     | **none** |
| `multi-config`                | 284  | agent  | 3     | **none** |
| `range-config`                | 294  | agent  | 3     | **none** |
| `month-year-config`           | 304  | agent  | 3     | **none** |
| `inject-config`               | 314  | agent  | 3     | **none** |

### dialog

`migrations/dialog-1x.json`

| Row                               | Line | Kind    | Class | Rule                     |
| --------------------------------- | ---- | ------- | ----- | ------------------------ |
| `root-element`                    | 21   | nothing | 3     | none                     |
| `root-ref`                        | 30   | script  | 1     | `dialog-ref.ts:10`       |
| `role-input`                      | 41   | script  | 1     | `dialog-role.ts:9`       |
| `description-newest`              | 51   | notice  | 3     | none                     |
| `escape-claim`                    | 60   | agent   | 3     | **none**                 |
| `describedby-on-content`          | 70   | agent   | 3     | **none**                 |
| `form-isolation`                  | 80   | agent   | 3     | **none**                 |
| `service-template-form-isolation` | 90   | agent   | 3     | **none**                 |
| `nested-backdrop`                 | 100  | notice  | 3     | none                     |
| `escape-propagation`              | 109  | notice  | 3     | none                     |
| `content-part`                    | 118  | script  | 1     | `brain-parts-2.ts:40`    |
| `show-close-button-null`          | 129  | notice  | 3     | none                     |
| `sym-provide-default-options`     | 138  | agent   | 3     | **none**                 |
| `sym-default-options-type`        | 148  | agent   | 3     | **none**                 |
| `sym-default-options-value`       | 158  | agent   | 3     | **none**                 |
| `sym-inject-default-options`      | 168  | agent   | 3     | **none**                 |
| `trigger-for`                     | 178  | agent   | 2     | `removed-names-2.ts:119` |
| `root-state`                      | 188  | agent   | 2     | `removed-names-2.ts:44`  |
| `context-options`                 | 198  | agent   | 2     | `removed-names-2.ts:121` |
| `state-changed`                   | 208  | agent   | 2     | `removed-names-2.ts:45`  |
| `root-closed`                     | 218  | agent   | 2     | `removed-names-2.ts:46`  |

### drawer

`migrations/drawer-1x.json`

| Row                            | Line | Kind   | Class | Rule     |
| ------------------------------ | ---- | ------ | ----- | -------- |
| `direction-to-swipe-direction` | 21   | script | 3     | **none** |
| `direction-attribute`          | 31   | agent  | 3     | **none** |
| `handle-directive`             | 41   | agent  | 3     | **none** |
| `helm-handle-element`          | 51   | notice | 3     | none     |
| `content-host`                 | 60   | agent  | 3     | **none** |
| `overlay-part`                 | 70   | agent  | 3     | **none** |
| `initial-focus-popup`          | 80   | notice | 3     | none     |
| `drag-from-first-move`         | 89   | notice | 3     | none     |

### dropdown-menu

`migrations/dropdown-menu-1x.json`

| Row                       | Line | Kind    | Class | Rule                                                      |
| ------------------------- | ---- | ------- | ----- | --------------------------------------------------------- |
| `item-disabled`           | 21   | notice  | 3     | none                                                      |
| `form-isolation`          | 30   | agent   | 1     | `menus-2.ts:142`, only in the plain shapes; else reported |
| `escape-propagation`      | 40   | notice  | 3     | none                                                      |
| `submenu-position`        | 49   | agent   | 2     | `menus-2.ts:104`                                          |
| `sym-inject-config`       | 59   | agent   | 2     | `menus-2.ts:140`                                          |
| `sym-provide-config`      | 69   | nothing | 3     | none                                                      |
| `sym-config-type`         | 78   | agent   | 2     | `menus-2.ts:141`                                          |
| `nested-config`           | 88   | notice  | 3     | none                                                      |
| `attr-data-slot`          | 97   | agent   | 2     | `menus-2.ts:139`                                          |
| `sym-checkbox`            | 107  | agent   | 2     | `menus-2.ts:117`                                          |
| `sym-checkbox-indicator`  | 117  | agent   | 2     | `menus-2.ts:118`                                          |
| `sym-radio`               | 127  | agent   | 2     | `menus-2.ts:119`                                          |
| `sym-radio-indicator`     | 137  | agent   | 2     | `menus-2.ts:120`                                          |
| `sym-sub-indicator`       | 147  | agent   | 2     | `menus-2.ts:121`                                          |
| `sym-internal`            | 157  | agent   | 2     | `menus-2.ts:122`                                          |
| `sym-imports`             | 168  | nothing | 3     | none                                                      |
| `initial-focus`           | 177  | notice  | 3     | none                                                      |
| `trigger-template`        | 186  | agent   | 1     | `menus-2.ts:132`, only in the plain shapes; else reported |
| `trigger-data`            | 197  | agent   | 2     | `menus-2.ts:133`                                          |
| `trigger-side`            | 207  | agent   | 1     | `menus-2.ts:134`, only in the plain shapes; else reported |
| `trigger-align`           | 217  | agent   | 1     | `menus-2.ts:135`, only in the plain shapes; else reported |
| `root-opened`             | 227  | agent   | 2     | `menus-2.ts:136`                                          |
| `root-closed`             | 237  | agent   | 2     | `menus-2.ts:137`                                          |
| `part-content`            | 247  | agent   | 1     | `menus-2.ts:196`, only in the plain shapes; else reported |
| `part-sub-content`        | 259  | agent   | 2     | `menus-2.ts:70`                                           |
| `part-sub-trigger`        | 271  | agent   | 2     | `menus-2.ts:71`                                           |
| `sub-trigger-data`        | 282  | agent   | 2     | `menus-2.ts:106`                                          |
| `sub-opened`              | 292  | agent   | 2     | `menus-2.ts:107`                                          |
| `sub-closed`              | 302  | agent   | 2     | `menus-2.ts:108`                                          |
| `part-item`               | 312  | nothing | 3     | none                                                      |
| `item-inputs`             | 323  | nothing | 3     | none                                                      |
| `item-triggered`          | 334  | agent   | 1     | `menus-2.ts:198`, only in the plain shapes; else reported |
| `part-checkbox`           | 345  | agent   | 2     | `menus-2.ts:73`                                           |
| `part-checkbox-indicator` | 357  | agent   | 2     | `menus-2.ts:74`                                           |
| `part-radio`              | 367  | agent   | 2     | `menus-2.ts:75`                                           |
| `check-checked`           | 378  | agent   | 2     | `menus-2.ts:111`                                          |
| `check-keep-open`         | 389  | agent   | 2     | `menus-2.ts:100`                                          |
| `part-radio-indicator`    | 399  | agent   | 2     | `menus-2.ts:76`                                           |
| `part-sub-indicator`      | 409  | agent   | 2     | `menus-2.ts:77`                                           |
| `part-group`              | 419  | nothing | 3     | none                                                      |
| `part-label`              | 430  | notice  | 3     | none                                                      |
| `part-separator`          | 441  | nothing | 3     | none                                                      |
| `part-shortcut`           | 452  | nothing | 3     | none                                                      |
| `content-side-offset`     | 463  | agent   | 1     | `menus-2.ts:197`, only in the plain shapes; else reported |
| `attr-data-state`         | 473  | agent   | 2     | `menus-2.ts:138`                                          |
| `modal`                   | 483  | notice  | 3     | none                                                      |
| `rtl-sides`               | 492  | notice  | 3     | none                                                      |
| `submenu-shift-tab`       | 501  | notice  | 3     | none                                                      |
| `submenu-trigger-click`   | 510  | notice  | 3     | none                                                      |
| `label-group`             | 519  | agent   | 1     | `menus-2.ts:143`, only in the plain shapes; else reported |

### field

`migrations/field-1x.json`

| Row                              | Line | Kind    | Class | Rule                                                      |
| -------------------------------- | ---- | ------- | ----- | --------------------------------------------------------- |
| `error-timing`                   | 21   | script  | 1     | `field-2.ts:53`                                           |
| `show-on-dirty`                  | 30   | script  | 1     | `field-2.ts:54`                                           |
| `custom-matcher`                 | 39   | notice  | 2     | `field-2.ts:121`, through `custom-matcher-to-show-errors` |
| `custom-matcher-to-show-errors`  | 48   | agent   | 2     | `field-2.ts:121`                                          |
| `entry-points`                   | 58   | script  | 1     | `field-2.ts:52`                                           |
| `data-invalid-shown`             | 67   | notice  | 3     | none                                                      |
| `data-attribute-presence`        | 76   | notice  | 3     | none                                                      |
| `data-invalid-input`             | 85   | nothing | 3     | none                                                      |
| `error-hidden`                   | 94   | notice  | 3     | none                                                      |
| `error-own-message`              | 103  | nothing | 3     | none                                                      |
| `error-validator`                | 112  | nothing | 3     | none                                                      |
| `error-force-show`               | 121  | nothing | 3     | none                                                      |
| `control-aria-labelledby`        | 130  | notice  | 3     | none                                                      |
| `label-control-latest`           | 139  | notice  | 3     | none                                                      |
| `brn-field-control`              | 148  | agent   | 2     | `field-2.ts:191`                                          |
| `brn-field-a11y-service`         | 158  | agent   | 2     | `field-2.ts:192`                                          |
| `register-description`           | 168  | agent   | 2     | `field-2.ts:192`, through the use of the service          |
| `register-error`                 | 179  | agent   | 2     | `field-2.ts:192`, through the use of the service          |
| `own-message`                    | 190  | agent   | 2     | `field-2.ts:192`, through the use of the service          |
| `described-by`                   | 201  | agent   | 2     | `field-2.ts:192`, through the use of the service          |
| `field-service`                  | 212  | agent   | 2     | `field-2.ts:192`, through the use of the service          |
| `custom-field`                   | 223  | agent   | 2     | `field-2.ts:192`, through the use of the service          |
| `message-box`                    | 234  | agent   | 2     | `field-2.ts:192`, through the use of the service          |
| `brn-field-control-described-by` | 245  | script  | 1     | `field-2.ts:55`                                           |
| `brn-labelable`                  | 254  | agent   | 2     | `field-2.ts:193`                                          |
| `read-labelable-id`              | 265  | agent   | 2     | `field-2.ts:193`, through the use of the service          |
| `brn-field-registration`         | 275  | agent   | 3     | **none**                                                  |
| `field-disabled`                 | 285  | nothing | 3     | none                                                      |
| `field-new-inputs`               | 294  | nothing | 3     | none                                                      |

### forms

`migrations/forms-1x.json`

| Row                    | Line | Kind    | Class | Rule             |
| ---------------------- | ---- | ------- | ----- | ---------------- |
| `entry-point`          | 21   | script  | 1     | `field-2.ts:56`  |
| `error-state-matcher`  | 30   | nothing | 3     | none             |
| `show-on-dirty`        | 39   | script  | 1     | `field-2.ts:57`  |
| `custom-matcher`       | 48   | nothing | 3     | none             |
| `state-trackers`       | 57   | agent   | 2     | `field-2.ts:230` |
| `control-state`        | 67   | agent   | 2     | `field-2.ts:235` |
| `value-accessor-types` | 77   | script  | 1     | `field-2.ts:58`  |
| `change-listener`      | 86   | notice  | 3     | none             |

### hover-card

`migrations/hover-card-1x.json`

| Row                           | Line | Kind    | Class | Rule                                                          |
| ----------------------------- | ---- | ------- | ----- | ------------------------------------------------------------- |
| `root-element`                | 21   | nothing | 3     | none                                                          |
| `trigger-show-delay`          | 31   | script  | 1     | `hover-card-2.ts:34`                                          |
| `trigger-hide-delay`          | 40   | script  | 1     | `hover-card-2.ts:35`                                          |
| `trigger-animation-delay`     | 49   | script  | 1     | `hover-card-2.ts:60`                                          |
| `trigger-align`               | 58   | script  | 1     | `hover-card-2.ts:39`, only in the plain shapes; else reported |
| `trigger-side-offset`         | 68   | script  | 1     | `hover-card-2.ts:40`                                          |
| `trigger-for`                 | 78   | agent   | 2     | `hover-card-2.ts:61`                                          |
| `content-structural`          | 89   | script  | 1     | `brain-parts-2.ts:42`                                         |
| `attr-data-state`             | 100  | script  | 1     | `hover-card-2.ts:63`                                          |
| `attr-data-slot`              | 110  | agent   | 2     | `hover-card-2.ts:64`                                          |
| `sym-content`                 | 120  | script  | 1     | `brain-parts-2.ts:42`                                         |
| `sym-provide-default-options` | 129  | script  | 1     | `hover-card-2.ts:62`                                          |
| `sym-inject-default-options`  | 139  | agent   | 2     | `hover-card-2.ts:45`                                          |
| `sym-default-options-type`    | 149  | agent   | 2     | `hover-card-2.ts:46`                                          |
| `sym-default-options`         | 159  | agent   | 2     | `hover-card-2.ts:47`                                          |
| `sym-options-type`            | 169  | agent   | 2     | `hover-card-2.ts:48`                                          |
| `sym-content-service`         | 179  | agent   | 2     | `hover-card-2.ts:49`                                          |
| `members-trigger`             | 189  | agent   | 2     | `hover-card-2.ts:65`                                          |
| `members-content`             | 199  | agent   | 2     | `hover-card-2.ts:66`                                          |
| `sym-imports`                 | 209  | nothing | 3     | none                                                          |
| `default-delays`              | 219  | notice  | 3     | none                                                          |
| `default-gap`                 | 228  | notice  | 3     | none                                                          |
| `focus-visible`               | 237  | notice  | 3     | none                                                          |
| `trigger-click`               | 246  | notice  | 3     | none                                                          |
| `touch`                       | 255  | notice  | 3     | none                                                          |
| `dismiss`                     | 264  | notice  | 3     | none                                                          |
| `side-fallback`               | 273  | notice  | 3     | none                                                          |
| `rtl-sides`                   | 282  | notice  | 3     | none                                                          |
| `nested-config`               | 291  | notice  | 3     | none                                                          |
| `form-isolation`              | 300  | agent   | 2     | `hover-card-2.ts:67`                                          |
| `escape-propagation`          | 310  | notice  | 3     | none                                                          |

### input

`migrations/input-1x.json`

| Row                       | Line | Kind    | Class | Rule             |
| ------------------------- | ---- | ------- | ----- | ---------------- |
| `entry-points`            | 21   | script  | 1     | `field-2.ts:61`  |
| `host-directive-inputs`   | 30   | agent   | 2     | `field-2.ts:266` |
| `undefined-id`            | 40   | agent   | 3     | **none**         |
| `generated-id`            | 50   | notice  | 3     | none             |
| `data-invalid-shown`      | 59   | notice  | 3     | none             |
| `data-attribute-presence` | 68   | notice  | 3     | none             |
| `force-invalid`           | 77   | notice  | 3     | none             |
| `aria-labelledby`         | 86   | notice  | 3     | none             |
| `described-by`            | 95   | nothing | 3     | none             |
| `native-element`          | 104  | agent   | 2     | `field-2.ts:126` |
| `error-state-matcher`     | 114  | notice  | 3     | none             |
| `new-inputs`              | 123  | nothing | 3     | none             |
| `native-validation`       | 132  | nothing | 3     | none             |

### input-otp

`migrations/input-otp-1x.json`

| Row                    | Line | Kind   | Class | Rule     |
| ---------------------- | ---- | ------ | ----- | -------- |
| `entry-points`         | 21   | agent  | 3     | **none** |
| `single-input`         | 31   | agent  | 3     | **none** |
| `mask-native`          | 41   | agent  | 3     | **none** |
| `slot-pattern`         | 51   | agent  | 3     | **none** |
| `normalized-on-render` | 61   | notice | 3     | none     |
| `described-by-group`   | 70   | notice | 3     | none     |
| `aria-invalid-slot`    | 79   | agent  | 3     | **none** |
| `completed-output`     | 89   | script | 3     | **none** |
| `data-active`          | 98   | notice | 3     | none     |

### label

`migrations/label-1x.json`

| Row               | Line | Kind    | Class | Rule            |
| ----------------- | ---- | ------- | ----- | --------------- |
| `entry-points`    | 21   | script  | 1     | `field-2.ts:59` |
| `selector`        | 30   | script  | 1     | `field-2.ts:60` |
| `generated-id`    | 39   | notice  | 3     | none            |
| `for-input`       | 48   | nothing | 3     | none            |
| `native-label`    | 57   | nothing | 3     | none            |
| `double-click`    | 66   | notice  | 3     | none            |
| `data-attributes` | 75   | nothing | 3     | none            |

### menubar

`migrations/menubar-1x.json`

| Row                       | Line | Kind    | Class | Rule             |
| ------------------------- | ---- | ------- | ----- | ---------------- |
| `trigger-template`        | 21   | agent   | 2     | `menus-2.ts:132` |
| `trigger-data`            | 32   | agent   | 2     | `menus-2.ts:133` |
| `trigger-disabled`        | 42   | nothing | 3     | none             |
| `trigger-side`            | 51   | agent   | 2     | `menus-2.ts:134` |
| `trigger-align`           | 61   | agent   | 2     | `menus-2.ts:135` |
| `root-opened`             | 71   | agent   | 2     | `menus-2.ts:136` |
| `root-closed`             | 81   | agent   | 2     | `menus-2.ts:137` |
| `trigger-selector`        | 91   | nothing | 3     | none             |
| `part-content`            | 100  | agent   | 2     | `menus-2.ts:69`  |
| `part-sub-content`        | 112  | agent   | 2     | `menus-2.ts:70`  |
| `part-sub-trigger`        | 124  | agent   | 2     | `menus-2.ts:71`  |
| `part-item`               | 135  | agent   | 2     | `menus-2.ts:72`  |
| `part-checkbox`           | 147  | agent   | 2     | `menus-2.ts:73`  |
| `part-checkbox-indicator` | 159  | agent   | 2     | `menus-2.ts:74`  |
| `part-radio`              | 169  | agent   | 2     | `menus-2.ts:75`  |
| `part-radio-indicator`    | 180  | agent   | 2     | `menus-2.ts:76`  |
| `part-sub-indicator`      | 190  | agent   | 2     | `menus-2.ts:77`  |
| `part-group`              | 200  | agent   | 2     | `menus-2.ts:78`  |
| `part-label`              | 212  | agent   | 2     | `menus-2.ts:79`  |
| `part-separator`          | 224  | agent   | 2     | `menus-2.ts:80`  |
| `part-shortcut`           | 236  | agent   | 2     | `menus-2.ts:81`  |
| `content-side-offset`     | 248  | agent   | 2     | `menus-2.ts:102` |
| `attr-data-state`         | 258  | agent   | 2     | `menus-2.ts:138` |
| `attr-data-slot`          | 268  | agent   | 2     | `menus-2.ts:139` |
| `sym-provide-config`      | 278  | nothing | 3     | none             |
| `sym-config-type`         | 287  | agent   | 2     | `menus-2.ts:141` |
| `sym-inject-config`       | 297  | agent   | 2     | `menus-2.ts:140` |
| `sym-imports`             | 307  | nothing | 3     | none             |
| `nested-config`           | 316  | notice  | 3     | none             |
| `default-gap`             | 325  | notice  | 3     | none             |
| `initial-focus`           | 334  | notice  | 3     | none             |
| `modal`                   | 343  | notice  | 3     | none             |
| `submenu-position`        | 352  | agent   | 2     | `menus-2.ts:104` |
| `item-disabled`           | 362  | notice  | 3     | none             |
| `rtl-sides`               | 371  | notice  | 3     | none             |
| `form-isolation`          | 380  | agent   | 2     | `menus-2.ts:142` |
| `escape-propagation`      | 390  | notice  | 3     | none             |
| `sub-trigger-data`        | 399  | agent   | 2     | `menus-2.ts:106` |
| `sub-opened`              | 409  | agent   | 2     | `menus-2.ts:107` |
| `sub-closed`              | 419  | agent   | 2     | `menus-2.ts:108` |
| `item-inputs`             | 429  | nothing | 3     | none             |
| `item-triggered`          | 440  | agent   | 2     | `menus-2.ts:100` |
| `check-checked`           | 451  | agent   | 2     | `menus-2.ts:111` |
| `check-keep-open`         | 462  | agent   | 2     | `menus-2.ts:100` |
| `submenu-shift-tab`       | 472  | notice  | 3     | none             |
| `submenu-trigger-click`   | 481  | notice  | 3     | none             |
| `label-group`             | 490  | agent   | 2     | `menus-2.ts:143` |

### message-scroller

`migrations/message-scroller-1x.json`

| Row                     | Line | Kind   | Class | Rule |
| ----------------------- | ---- | ------ | ----- | ---- |
| `visibility-requesters` | 21   | notice | 3     | none |
| `released-room-drains`  | 30   | notice | 3     | none |

### navigation-menu

`migrations/navigation-menu-1x.json`

| Row                     | Line | Kind   | Class | Rule     |
| ----------------------- | ---- | ------ | ----- | -------- |
| `root-aria-label`       | 21   | agent  | 3     | **none** |
| `trigger-icon`          | 31   | agent  | 3     | **none** |
| `data-active`           | 41   | agent  | 3     | **none** |
| `arrow-down-hover-open` | 51   | notice | 3     | none     |
| `tab-out-keeps-open`    | 60   | notice | 3     | none     |
| `form-isolation`        | 69   | agent  | 3     | **none** |
| `escape-propagation`    | 79   | notice | 3     | none     |

### pagination

`migrations/pagination-1x.json`

| Row                             | Line | Kind    | Class | Rule                   |
| ------------------------------- | ---- | ------- | ----- | ---------------------- |
| `current-page`                  | 21   | script  | 1     | `pagination-page.ts:8` |
| `edges-disabled`                | 31   | notice  | 3     | none                   |
| `previous-next-follow-the-page` | 40   | agent   | 3     | **none**               |
| `pagination-holds-the-page`     | 50   | nothing | 3     | none                   |
| `form-control`                  | 59   | nothing | 3     | none                   |
| `page-button`                   | 68   | nothing | 3     | none                   |
| `first-last-controls`           | 77   | nothing | 3     | none                   |
| `numbered-disabled`             | 86   | nothing | 3     | none                   |
| `current-page-link-focusable`   | 95   | notice  | 3     | none                   |
| `keyboard`                      | 104  | notice  | 3     | none                   |
| `page-correction`               | 113  | nothing | 3     | none                   |
| `config-token`                  | 122  | script  | 3     | **none**               |
| `nested-config`                 | 132  | notice  | 3     | none                   |
| `label-inputs-unset`            | 141  | agent   | 3     | **none**               |
| `boolean-and-number-inputs`     | 151  | nothing | 3     | none                   |
| `show-edges-null`               | 160  | notice  | 3     | none                   |

### popover

`migrations/popover-1x.json`

| Row                              | Line | Kind    | Class | Rule                                                       |
| -------------------------------- | ---- | ------- | ----- | ---------------------------------------------------------- |
| `root-align`                     | 21   | nothing | 3     | none                                                       |
| `root-side-offset`               | 30   | nothing | 3     | none                                                       |
| `root-offset-x`                  | 39   | script  | 1     | `popover-2.ts:77`                                          |
| `root-state`                     | 48   | script  | 1     | `popover-2.ts:79`, only in the plain shapes; else reported |
| `root-aria-modal`                | 58   | agent   | 2     | `popover-2.ts:31`                                          |
| `root-has-backdrop`              | 68   | agent   | 2     | `popover-2.ts:32`                                          |
| `root-scroll-strategy`           | 78   | agent   | 2     | `popover-2.ts:33`                                          |
| `root-close-on-outside`          | 88   | agent   | 2     | `popover-2.ts:34`                                          |
| `root-disable-close`             | 98   | agent   | 2     | `popover-2.ts:35`                                          |
| `root-attach-to`                 | 108  | agent   | 2     | `popover-2.ts:36`                                          |
| `root-attach-positions`          | 118  | agent   | 2     | `popover-2.ts:37`                                          |
| `root-position-strategy`         | 128  | agent   | 2     | `popover-2.ts:38`                                          |
| `root-auto-focus`                | 138  | agent   | 2     | `popover-2.ts:39`                                          |
| `root-restore-focus`             | 148  | script  | 1     | `popover-2.ts:78`                                          |
| `root-role`                      | 157  | agent   | 2     | `popover-2.ts:40`                                          |
| `root-id`                        | 167  | agent   | 2     | `popover-2.ts:41`                                          |
| `root-state-changed`             | 177  | script  | 1     | `popover-2.ts:80`, only in the plain shapes; else reported |
| `root-closed`                    | 187  | agent   | 2     | `popover-2.ts:42`                                          |
| `api-open`                       | 197  | script  | 1     | `popover-2.ts:81`                                          |
| `api-close`                      | 206  | agent   | 2     | `popover-2.ts:82`                                          |
| `api-toggle`                     | 216  | agent   | 2     | `popover-2.ts:83`                                          |
| `root-element`                   | 226  | nothing | 3     | none                                                       |
| `trigger-selector`               | 235  | nothing | 3     | none                                                       |
| `trigger-for`                    | 244  | agent   | 2     | `popover-2.ts:46`                                          |
| `trigger-overlay-for`            | 255  | agent   | 2     | `popover-2.ts:48`                                          |
| `trigger-type`                   | 265  | script  | 1     | `popover-2.ts:84`                                          |
| `trigger-id`                     | 275  | nothing | 3     | none                                                       |
| `content-structural`             | 284  | script  | 1     | `brain-parts-2.ts:39`                                      |
| `content-context`                | 295  | script  | 2     | `popover-2.ts:86`                                          |
| `content-class`                  | 306  | nothing | 3     | none                                                       |
| `ctx-close`                      | 315  | agent   | 2     | `popover-2.ts:87`                                          |
| `attr-data-state`                | 325  | script  | 1     | `popover-2.ts:88`                                          |
| `sym-content`                    | 335  | script  | 1     | `brain-parts-2.ts:39`                                      |
| `sym-align-type`                 | 344  | script  | 1     | `popover-2.ts:52`                                          |
| `sym-config-type`                | 353  | script  | 1     | `popover-2.ts:90`, only in the plain shapes; else reported |
| `sym-provide-config`             | 362  | script  | 1     | `popover-2.ts:89`                                          |
| `sym-inject-config`              | 371  | agent   | 2     | `popover-2.ts:56`                                          |
| `sym-default-options`            | 381  | agent   | 2     | `popover-2.ts:57`                                          |
| `sym-inject-default-options`     | 391  | agent   | 2     | `popover-2.ts:58`                                          |
| `sym-overlay-defaults`           | 401  | agent   | 2     | `popover-2.ts:59`                                          |
| `sym-dialog-defaults`            | 411  | agent   | 2     | `popover-2.ts:60`                                          |
| `sym-imports`                    | 421  | nothing | 3     | none                                                       |
| `behaviour-outside-press-nested` | 431  | notice  | 3     | none                                                       |
| `behaviour-content-labelled`     | 440  | notice  | 3     | none                                                       |
| `form-isolation`                 | 449  | agent   | 2     | `popover-2.ts:91`                                          |
| `escape-propagation`             | 459  | notice  | 3     | none                                                       |
| `behaviour-scrollbar-press`      | 468  | notice  | 3     | none                                                       |
| `nested-config`                  | 477  | notice  | 3     | none                                                       |

### progress

`migrations/progress-1x.json`

| Row                             | Line | Kind    | Class | Rule                                                                                              |
| ------------------------------- | ---- | ------- | ----- | ------------------------------------------------------------------------------------------------- |
| `out-of-range-clamps`           | 21   | notice  | 3     | none                                                                                              |
| `negative-max`                  | 30   | notice  | 3     | none                                                                                              |
| `indeterminate-valuetext`       | 39   | notice  | 3     | none                                                                                              |
| `indeterminate-indicator-width` | 48   | notice  | 3     | none                                                                                              |
| `non-finite-value`              | 57   | notice  | 3     | none                                                                                              |
| `default-valuetext-localized`   | 66   | notice  | 3     | none                                                                                              |
| `get-value-label`               | 75   | nothing | 3     | none                                                                                              |
| `helm-track`                    | 84   | agent   | 3     | **none**                                                                                          |
| `data-attributes`               | 94   | nothing | 3     | none                                                                                              |
| `aria-labelledby`               | 103  | nothing | 3     | none                                                                                              |
| `inject-brn-progress`           | 112  | notice  | 3     | none                                                                                              |
| `data-state`                    | 121  | agent   | 2     | `data-state-2.ts:13`, a general message; a class or a selector, not code that reads the attribute |

### questionnaire

`migrations/questionnaire-1x.json`

| Row                            | Line | Kind   | Class | Rule |
| ------------------------------ | ---- | ------ | ----- | ---- |
| `status-on-registration`       | 21   | notice | 3     | none |
| `defaults-keep-live-selection` | 30   | notice | 3     | none |
| `item-name-attribute`          | 39   | notice | 3     | none |

### radio-group

`migrations/radio-group-1x.json`

| Row                      | Line | Kind    | Class | Rule                                                                                              |
| ------------------------ | ---- | ------- | ----- | ------------------------------------------------------------------------------------------------- |
| `value-controlled`       | 21   | agent   | 3     | **none**                                                                                          |
| `value-signal`           | 31   | script  | 3     | **none**                                                                                          |
| `change-output`          | 40   | agent   | 3     | **none**                                                                                          |
| `radio-is-button`        | 50   | notice  | 3     | none                                                                                              |
| `name-default`           | 59   | notice  | 3     | none                                                                                              |
| `data-checked`           | 68   | notice  | 3     | none                                                                                              |
| `data-disabled-presence` | 77   | notice  | 3     | none                                                                                              |
| `data-state-presence`    | 86   | notice  | 3     | none                                                                                              |
| `data-invalid`           | 95   | notice  | 3     | none                                                                                              |
| `data-value`             | 104  | notice  | 3     | none                                                                                              |
| `radio-id`               | 113  | nothing | 3     | none                                                                                              |
| `tab-stop-after-clear`   | 122  | notice  | 3     | none                                                                                              |
| `touched-on-leave`       | 131  | notice  | 3     | none                                                                                              |
| `direction`              | 140  | notice  | 3     | none                                                                                              |
| `brn-radio-content`      | 149  | agent   | 3     | **none**                                                                                          |
| `brain-exports`          | 159  | agent   | 3     | **none**                                                                                          |
| `label-data-disabled`    | 169  | notice  | 3     | none                                                                                              |
| `helm-input-id`          | 178  | script  | 3     | **none**                                                                                          |
| `helm-indicator`         | 187  | script  | 3     | **none**                                                                                          |
| `helm-structure`         | 196  | agent   | 3     | **none**                                                                                          |
| `helm-group-inputs`      | 206  | nothing | 3     | none                                                                                              |
| `data-state`             | 215  | agent   | 2     | `data-state-2.ts:13`, a general message; a class or a selector, not code that reads the attribute |

### resizable

`migrations/resizable-1x.json`

| Row                          | Line | Kind   | Class | Rule                                               |
| ---------------------------- | ---- | ------ | ----- | -------------------------------------------------- |
| `direction-input`            | 21   | script | 3     | **none**                                           |
| `numeric-size-pixels`        | 30   | script | 1     | `resizable-2.ts:29`, a bound size is only reported |
| `layout-changed-on-complete` | 40   | notice | 3     | none                                               |
| `keyboard-step`              | 49   | notice | 3     | none                                               |
| `enter-collapses-primary`    | 58   | notice | 3     | none                                               |
| `collapsible-default`        | 67   | notice | 3     | none                                               |
| `panel-set-size`             | 76   | agent  | 3     | **none**                                           |
| `group-internals`            | 86   | agent  | 3     | **none**                                           |
| `pointer-events`             | 96   | notice | 3     | none                                               |
| `layout-model`               | 105  | agent  | 3     | **none**                                           |
| `panel-el`                   | 115  | script | 3     | **none**                                           |
| `helm-group-slot`            | 124  | notice | 3     | none                                               |
| `brain-slot`                 | 133  | notice | 3     | none                                               |
| `readonly-layout-outputs`    | 142  | notice | 3     | none                                               |
| `generated-ids`              | 151  | notice | 3     | none                                               |
| `layout-numbers-rounded`     | 160  | notice | 3     | none                                               |

### scroll-area

`migrations/scroll-area-1x.json`

| Row                     | Line | Kind   | Class | Rule     |
| ----------------------- | ---- | ------ | ----- | -------- |
| `ng-scrollbar-host`     | 21   | agent  | 3     | **none** |
| `ngx-scrollbar-options` | 31   | agent  | 3     | **none** |
| `scrollbars-on-hover`   | 41   | notice | 3     | none     |
| `thumb-track-variables` | 50   | notice | 3     | none     |

### select

`migrations/select-1x.json`

| Row                       | Line | Kind    | Class | Rule                                                                                               |
| ------------------------- | ---- | ------- | ----- | -------------------------------------------------------------------------------------------------- |
| `data-attribute-presence` | 21   | notice  | 3     | none                                                                                               |
| `touched-on-blur`         | 30   | notice  | 3     | none                                                                                               |
| `focus-model`             | 39   | agent   | 3     | **none**                                                                                           |
| `multiple-root`           | 49   | agent   | 2     | `select-2.ts:66`                                                                                   |
| `brain-popover-attribute` | 61   | script  | 2     | `select-2.ts:40`                                                                                   |
| `helm-trigger-element`    | 71   | script  | 1     | `brn-select.ts:23`, through `Brain Select`, when the helm of the app is that of 2.0                |
| `root-id`                 | 81   | agent   | 3     | **none**                                                                                           |
| `helm-trigger-button-id`  | 91   | script  | 1     | `brn-select.ts:23`, through `Brain Select`, when the helm of the app is that of 2.0                |
| `helm-trigger-size`       | 101  | nothing | 3     | none                                                                                               |
| `brain-trigger`           | 110  | nothing | 3     | none                                                                                               |
| `trigger-force-invalid`   | 119  | agent   | 2     | `select-2.ts:41`                                                                                   |
| `trigger-aria-invalid`    | 129  | nothing | 3     | none                                                                                               |
| `content-element`         | 138  | script  | 2     | `select-2.ts:49`                                                                                   |
| `portal-context`          | 148  | script  | 2     | `select-2.ts:43`                                                                                   |
| `portal-class`            | 159  | agent   | 2     | `select-2.ts:44`                                                                                   |
| `helm-show-scroll`        | 169  | script  | 2     | `select-2.ts:42`                                                                                   |
| `scroll-up`               | 179  | script  | 2     | `select-2.ts:50`                                                                                   |
| `helm-scroll-up`          | 189  | script  | 1     | `brn-select.ts:23`, through `Brain Select`, when the helm of the app is that of 2.0                |
| `scroll-down`             | 199  | script  | 2     | `select-2.ts:51`                                                                                   |
| `helm-scroll-down`        | 209  | script  | 1     | `brn-select.ts:23`, through `Brain Select`, when the helm of the app is that of 2.0                |
| `group-label`             | 219  | agent   | 2     | `select-2.ts:101`                                                                                  |
| `group`                   | 230  | nothing | 3     | none                                                                                               |
| `separator`               | 240  | notice  | 3     | none                                                                                               |
| `list`                    | 250  | nothing | 3     | none                                                                                               |
| `item`                    | 259  | notice  | 3     | none                                                                                               |
| `item-id`                 | 269  | nothing | 3     | none                                                                                               |
| `item-members`            | 278  | agent   | 3     | **none**                                                                                           |
| `placeholder`             | 288  | agent   | 2     | `select-2.ts:52`                                                                                   |
| `value-template`          | 300  | agent   | 2     | `select-2.ts:55`                                                                                   |
| `values-template`         | 311  | agent   | 2     | `select-2.ts:57`                                                                                   |
| `helm-values-content`     | 322  | agent   | 2     | `select-2.ts:59`                                                                                   |
| `value-placeholder`       | 333  | nothing | 3     | none                                                                                               |
| `helm-value-attribute`    | 343  | script  | 2     | `select-2.ts:61`                                                                                   |
| `item-to-string`          | 353  | agent   | 2     | `select-2.ts:32`                                                                                   |
| `is-item-equal`           | 363  | nothing | 3     | none                                                                                               |
| `is-single-value-present` | 372  | agent   | 2     | `select-2.ts:33`                                                                                   |
| `value`                   | 382  | agent   | 2     | `brn-select.ts:14`, in the general text of `Brain Select`, when the helm of the app is that of 2.0 |
| `value-change`            | 392  | notice  | 3     | none                                                                                               |
| `disabled`                | 401  | nothing | 3     | none                                                                                               |
| `align`                   | 410  | agent   | 2     | `brn-select.ts:15`, in the general text of `Brain Select`, when the helm of the app is that of 2.0 |
| `side-offset`             | 420  | agent   | 2     | `brn-select.ts:15`, in the general text of `Brain Select`, when the helm of the app is that of 2.0 |
| `offset-x`                | 430  | agent   | 2     | `select-2.ts:34`                                                                                   |
| `state`                   | 440  | agent   | 2     | `select-2.ts:35`                                                                                   |
| `state-changed`           | 450  | agent   | 2     | `select-2.ts:36`                                                                                   |
| `closed`                  | 460  | agent   | 2     | `select-2.ts:37`                                                                                   |
| `close-on-outside`        | 470  | agent   | 2     | `select-2.ts:38`                                                                                   |
| `scroll-strategy`         | 480  | agent   | 2     | `select-2.ts:39`                                                                                   |
| `align-item-with-trigger` | 490  | notice  | 3     | none                                                                                               |
| `modal-default`           | 499  | notice  | 3     | none                                                                                               |
| `drag-to-select`          | 508  | notice  | 3     | none                                                                                               |
| `removed-item-resets`     | 517  | notice  | 3     | none                                                                                               |
| `keyboard`                | 526  | notice  | 3     | none                                                                                               |
| `helm-root-element`       | 535  | agent   | 2     | `brn-select.ts:16`, in the general text of `Brain Select`, when the helm of the app is that of 2.0 |
| `attr-data-state`         | 545  | script  | 2     | `data-state-2.ts:13`, a general message; a class or a selector, not code that reads the attribute  |
| `attr-data-hidden`        | 555  | agent   | 2     | `select-2.ts:102`                                                                                  |
| `var-select-width`        | 565  | script  | 2     | `select-2.ts:103`                                                                                  |
| `config-provider`         | 575  | agent   | 2     | `select-2.ts:104`                                                                                  |
| `config-inject`           | 585  | agent   | 3     | **none**                                                                                           |
| `base-token`              | 595  | agent   | 2     | `select-2.ts:80`                                                                                   |
| `item-token`              | 605  | agent   | 2     | `select-2.ts:84`                                                                                   |
| `types`                   | 615  | agent   | 2     | `select-2.ts:86`                                                                                   |
| `value-accessors`         | 625  | agent   | 2     | `select-2.ts:88`                                                                                   |
| `unchanged-names`         | 635  | agent   | 3     | **none**                                                                                           |
| `key-manager`             | 659  | agent   | 3     | **none**                                                                                           |

### separator

`migrations/separator-1x.json`

| Row                           | Line | Kind   | Class | Rule     |
| ----------------------------- | ---- | ------ | ----- | -------- |
| `decorative-default`          | 21   | notice | 3     | none     |
| `aria-orientation-horizontal` | 30   | notice | 3     | none     |
| `orientation-type`            | 39   | script | 3     | **none** |
| `config-readonly`             | 48   | notice | 3     | none     |
| `decorative-null`             | 57   | notice | 3     | none     |
| `sym-inject-config`           | 66   | agent  | 3     | **none** |

### sheet

`migrations/sheet-1x.json`

| Row                      | Line | Kind    | Class | Rule                                                                                              |
| ------------------------ | ---- | ------- | ----- | ------------------------------------------------------------------------------------------------- |
| `side-on-content`        | 21   | script  | 1     | `sheet-2.ts:33`                                                                                   |
| `default-side`           | 31   | script  | 1     | `sheet-2.ts:34`                                                                                   |
| `trigger-side`           | 41   | agent   | 2     | `sheet-2.ts:35`                                                                                   |
| `side-state`             | 51   | agent   | 3     | **none**                                                                                          |
| `physical-side`          | 61   | nothing | 3     | none                                                                                              |
| `root-element`           | 70   | nothing | 3     | none                                                                                              |
| `root-ref`               | 79   | script  | 1     | `dialog-ref.ts:10`                                                                                |
| `overlay-part`           | 90   | agent   | 3     | **none**                                                                                          |
| `brain-content-portal`   | 100  | script  | 1     | `brain-parts-2.ts:43`                                                                             |
| `trigger-any-element`    | 111  | nothing | 3     | none                                                                                              |
| `data-state`             | 120  | agent   | 2     | `data-state-2.ts:13`, a general message; a class or a selector, not code that reads the attribute |
| `slide-transition`       | 130  | notice  | 3     | none                                                                                              |
| `generated-ids`          | 139  | notice  | 3     | none                                                                                              |
| `dialog-rows`            | 148  | notice  | 3     | none                                                                                              |
| `escape-propagation`     | 157  | notice  | 3     | none                                                                                              |
| `show-close-button-null` | 166  | notice  | 3     | none                                                                                              |
| `trigger-for`            | 175  | agent   | 2     | `removed-names-2.ts:119`                                                                          |
| `root-state`             | 185  | agent   | 2     | `removed-names-2.ts:44`                                                                           |
| `state-changed`          | 195  | agent   | 2     | `removed-names-2.ts:45`                                                                           |
| `root-closed`            | 205  | agent   | 2     | `removed-names-2.ts:46`                                                                           |

### slider

`migrations/slider-1x.json`

| Row                 | Line | Kind    | Class | Rule     |
| ------------------- | ---- | ------- | ----- | -------- |
| `value-shape`       | 21   | agent   | 3     | **none** |
| `value-controlled`  | 31   | agent   | 3     | **none** |
| `parts`             | 41   | script  | 3     | **none** |
| `thumb-input`       | 51   | notice  | 3     | none     |
| `aria-label-thumb`  | 60   | script  | 3     | **none** |
| `positional-labels` | 70   | notice  | 3     | none     |
| `draggable-range`   | 79   | agent   | 3     | **none** |
| `ticks`             | 89   | agent   | 3     | **none** |
| `inverted`          | 99   | agent   | 3     | **none** |
| `thumb-collision`   | 109  | script  | 3     | **none** |
| `large-step`        | 119  | nothing | 3     | none     |
| `focus-region`      | 128  | notice  | 3     | none     |

### switch

`migrations/switch-1x.json`

| Row                      | Line | Kind   | Class | Rule                                                                                              |
| ------------------------ | ---- | ------ | ----- | ------------------------------------------------------------------------------------------------- |
| `checked-controlled`     | 21   | agent  | 3     | **none**                                                                                          |
| `checked-null`           | 31   | notice | 3     | none                                                                                              |
| `checked-signal`         | 40   | script | 3     | **none**                                                                                          |
| `button-value`           | 49   | notice | 3     | none                                                                                              |
| `name-on-input`          | 58   | notice | 3     | none                                                                                              |
| `data-disabled-presence` | 67   | notice | 3     | none                                                                                              |
| `data-focus`             | 76   | script | 3     | **none**                                                                                          |
| `data-focus-visible`     | 85   | notice | 3     | none                                                                                              |
| `data-touched-dirty`     | 94   | notice | 3     | none                                                                                              |
| `touched-on-blur`        | 103  | notice | 3     | none                                                                                              |
| `aria-label-wins`        | 112  | notice | 3     | none                                                                                              |
| `value-accessor-exports` | 121  | agent  | 3     | **none**                                                                                          |
| `helm-input-id`          | 131  | script | 3     | **none**                                                                                          |
| `helm-structure`         | 140  | notice | 3     | none                                                                                              |
| `data-state`             | 149  | agent  | 2     | `data-state-2.ts:13`, a general message; a class or a selector, not code that reads the attribute |

### tabs

`migrations/tabs-1x.json`

| Row                              | Line | Kind    | Class | Rule                                                                                              |
| -------------------------------- | ---- | ------- | ----- | ------------------------------------------------------------------------------------------------- |
| `value-controlled`               | 21   | agent   | 2     | `removed-names-2.ts:50`                                                                           |
| `trigger-value`                  | 31   | script  | 1     | `brain-parts-2.ts:51`, the message names the part, not this row                                   |
| `helm-tab-optional`              | 41   | nothing | 3     | none                                                                                              |
| `automatic-first-tab`            | 50   | notice  | 3     | none                                                                                              |
| `value-type`                     | 59   | nothing | 3     | none                                                                                              |
| `generated-ids`                  | 68   | notice  | 3     | none                                                                                              |
| `disabled-tab-focusable`         | 77   | notice  | 3     | none                                                                                              |
| `aria-disabled-absent`           | 86   | notice  | 3     | none                                                                                              |
| `aria-orientation-vertical-only` | 95   | notice  | 3     | none                                                                                              |
| `trigger-inside-list`            | 104  | agent   | 3     | **none**                                                                                          |
| `panel-tabindex-inert`           | 114  | notice  | 3     | none                                                                                              |
| `root-dir-attribute`             | 123  | notice  | 3     | none                                                                                              |
| `registry-api`                   | 132  | agent   | 3     | **none**                                                                                          |
| `set-active-tab-asks`            | 142  | notice  | 3     | none                                                                                              |
| `trigger-api`                    | 151  | agent   | 3     | **none**                                                                                          |
| `list-triggers-query`            | 161  | agent   | 3     | **none**                                                                                          |
| `paginated-list-composition`     | 171  | agent   | 3     | **none**                                                                                          |
| `paginated-list-members`         | 181  | agent   | 3     | **none**                                                                                          |
| `paginated-tablist-role`         | 191  | notice  | 3     | none                                                                                              |
| `tab-activated-on-focus`         | 200  | nothing | 3     | none                                                                                              |
| `change-details`                 | 209  | nothing | 3     | none                                                                                              |
| `new-parts`                      | 218  | nothing | 3     | none                                                                                              |
| `type-names`                     | 227  | script  | 3     | **none**                                                                                          |
| `activation-mode-type`           | 236  | agent   | 3     | **none**                                                                                          |
| `keyboard-no-click`              | 246  | notice  | 3     | none                                                                                              |
| `activation-follows-focus`       | 255  | notice  | 3     | none                                                                                              |
| `activation-mode-default`        | 264  | script  | 1     | `tabs-2.ts:54`                                                                                    |
| `activation-mode-host-directive` | 274  | agent   | 2     | `tabs-2.ts:159`                                                                                   |
| `data-state`                     | 284  | agent   | 2     | `data-state-2.ts:13`, a general message; a class or a selector, not code that reads the attribute |
| `content-part`                   | 294  | script  | 1     | `brain-parts-2.ts:46`                                                                             |

### textarea

`migrations/textarea-1x.json`

| Row                       | Line | Kind    | Class | Rule             |
| ------------------------- | ---- | ------- | ----- | ---------------- |
| `entry-points`            | 21   | script  | 1     | `field-2.ts:62`  |
| `host-directive-inputs`   | 30   | agent   | 2     | `field-2.ts:266` |
| `undefined-id`            | 40   | agent   | 3     | **none**         |
| `native-element`          | 50   | agent   | 2     | `field-2.ts:126` |
| `instance-members`        | 60   | agent   | 3     | **none**         |
| `generated-id`            | 70   | notice  | 3     | none             |
| `data-invalid-shown`      | 79   | notice  | 3     | none             |
| `data-attribute-presence` | 88   | notice  | 3     | none             |
| `force-invalid`           | 97   | notice  | 3     | none             |
| `aria-labelledby`         | 106  | notice  | 3     | none             |
| `described-by`            | 115  | nothing | 3     | none             |
| `error-state-matcher`     | 124  | notice  | 3     | none             |
| `new-inputs`              | 133  | nothing | 3     | none             |
| `native-validation`       | 142  | nothing | 3     | none             |

### toggle

`migrations/toggle-1x.json`

| Row                             | Line | Kind    | Class | Rule                                                                                              |
| ------------------------------- | ---- | ------- | ----- | ------------------------------------------------------------------------------------------------- |
| `state-input`                   | 21   | agent   | 2     | `removed-names-2.ts:78`                                                                           |
| `state-change-output`           | 31   | agent   | 2     | `removed-names-2.ts:79`                                                                           |
| `one-way-binding-is-controlled` | 41   | notice  | 3     | none                                                                                              |
| `change-can-be-cancelled`       | 50   | nothing | 3     | none                                                                                              |
| `data-pressed`                  | 59   | nothing | 3     | none                                                                                              |
| `disabled-attribute-values`     | 68   | notice  | 3     | none                                                                                              |
| `id-input`                      | 77   | agent   | 3     | **none**                                                                                          |
| `generated-ids`                 | 87   | notice  | 3     | none                                                                                              |
| `value-accessor`                | 96   | nothing | 3     | none                                                                                              |
| `boolean-input-types`           | 105  | nothing | 3     | none                                                                                              |
| `data-state`                    | 114  | agent   | 2     | `data-state-2.ts:13`, a general message; a class or a selector, not code that reads the attribute |

### toggle-group

`migrations/toggle-group-1x.json`

| Row                             | Line | Kind    | Class | Rule                                                                                              |
| ------------------------------- | ---- | ------- | ----- | ------------------------------------------------------------------------------------------------- |
| `item-directive`                | 21   | script  | 3     | **none**                                                                                          |
| `type-input`                    | 31   | agent   | 2     | `removed-names-2.ts:80`                                                                           |
| `value-is-an-array`             | 41   | agent   | 3     | **none**                                                                                          |
| `one-way-binding-is-controlled` | 51   | notice  | 3     | none                                                                                              |
| `change-output`                 | 60   | agent   | 2     | `removed-names-2.ts:81`                                                                           |
| `change-can-be-cancelled`       | 70   | nothing | 3     | none                                                                                              |
| `roving-focus`                  | 79   | notice  | 3     | none                                                                                              |
| `orientation-input`             | 88   | nothing | 3     | none                                                                                              |
| `item-state-input`              | 97   | agent   | 3     | **none**                                                                                          |
| `item-without-value`            | 107  | notice  | 3     | none                                                                                              |
| `disabled-attribute-values`     | 116  | notice  | 3     | none                                                                                              |
| `data-attributes`               | 125  | nothing | 3     | none                                                                                              |
| `item-id`                       | 134  | notice  | 3     | none                                                                                              |
| `touched-on-leaving-the-group`  | 143  | notice  | 3     | none                                                                                              |
| `group-methods`                 | 152  | agent   | 3     | **none**                                                                                          |
| `group-token`                   | 162  | agent   | 3     | **none**                                                                                          |
| `compare-with-and-config`       | 172  | nothing | 3     | none                                                                                              |
| `nullable-input`                | 181  | nothing | 3     | none                                                                                              |
| `boolean-input-types`           | 190  | nothing | 3     | none                                                                                              |
| `data-state`                    | 199  | agent   | 2     | `data-state-2.ts:13`, a general message; a class or a selector, not code that reads the attribute |
| `nullable-null`                 | 209  | notice  | 3     | none                                                                                              |

### tooltip

`migrations/tooltip-1x.json`

| Row                          | Line | Kind   | Class | Rule                                                       |
| ---------------------------- | ---- | ------ | ----- | ---------------------------------------------------------- |
| `text-input`                 | 21   | agent  | 1     | `tooltip-2.ts:53`, only in the plain shapes; else reported |
| `position`                   | 31   | agent  | 1     | `tooltip-2.ts:28`, only in the plain shapes; else reported |
| `trigger-show-delay`         | 41   | agent  | 1     | `tooltip-2.ts:29`, only in the plain shapes; else reported |
| `trigger-hide-delay`         | 51   | agent  | 1     | `tooltip-2.ts:30`, only in the plain shapes; else reported |
| `tooltip-disabled`           | 61   | agent  | 1     | `tooltip-2.ts:31`, only in the plain shapes; else reported |
| `side-offset`                | 71   | agent  | 1     | `tooltip-2.ts:32`, only in the plain shapes; else reported |
| `show-hide`                  | 81   | agent  | 2     | `tooltip-2.ts:33`                                          |
| `content-component`          | 91   | agent  | 2     | `tooltip-2.ts:37`                                          |
| `default-options`            | 101  | agent  | 2     | `tooltip-2.ts:38`                                          |
| `default-delay`              | 111  | notice | 3     | none                                                       |
| `content-arrow`              | 120  | notice | 3     | none                                                       |
| `default-gap`                | 129  | notice | 3     | none                                                       |
| `config-detached-trigger`    | 138  | notice | 3     | none                                                       |
| `config-null-delay`          | 147  | notice | 3     | none                                                       |
| `config-group`               | 156  | notice | 3     | none                                                       |
| `escape-pending-open`        | 165  | notice | 3     | none                                                       |
| `rtl-sides`                  | 174  | notice | 3     | none                                                       |
| `form-isolation`             | 183  | agent  | 3     | **none**                                                   |
| `escape-propagation`         | 193  | notice | 3     | none                                                       |
| `sym-inject-default-options` | 202  | agent  | 2     | `tooltip-2.ts:39`                                          |

## Check of the first version by a fresh agent, unedited

Line numbers are those of the first version, `8d2a2c821`.

```text
**Verdict: changes needed**

The counts and tables hold. The list of broken fixes is incomplete, five "safe when" conditions are wrong or too weak, and four rows have the wrong class.

**Wrong or misleading**

1. **Lines 19-28, "three fixes that break correct 2.0 code".** The three are confirmed. I ran the other checks on brain ^2.0.0 and found four more that are fixable and break correct 2.0 code:
   - `hlm-scroll-area.ts:21`: `<hlm-scroll-area>` becomes `<ng-scrollbar hlm>`. `hlm-scroll-area` is the 2.0 selector, and row `scroll-area:ng-scrollbar-host` asks for the opposite.
   - `brn-separator.ts:26`: `<brn-separator></brn-separator>` becomes `<brn-separator></hlm-separator>`, and the `BrnSeparator` import is removed. This is the same fault as `brn-radio`.
   - `module-imports.ts:21`: `BrnContextMenuImports`, a 2.0 export, becomes `HlmDropdownMenuImports` from `@spartan-ng/brain/context-menu`, which does not export it. It is the only name in that map that 2.0 also exports.
   - `hlm-input-otp.ts`: `inputMode` on `<brn-input-otp>` is moved to the first slot. In 2.0 it is an input of the root, so the setting is lost.

   Two smaller cases:
   - `hlm-dialog.ts` renames `brnDialogTrigger` beside a helm dialog to `hlmDialogTrigger`. That only works if the helm trigger is imported.
   - `field-2.ts` rewrites plain 2.0 imports to `-next`. `claude-helper38-migration.md:241` already lists this as gap 10, but this section should name it.

2. **Line 44, `button:type-button`, "It then does what it did in 1.x".** False for a button with a 1.x directive that already sets `type="button"`: the dialog, alert-dialog, popover and collapsible triggers, `brnToggle`, and `hlmDropdownMenuTrigger` (through the CDK). Adding `type="submit"` makes those submit. In localess this is 7 of the 29 (2 popover, 5 dropdown triggers). The rule must exclude them.

3. **Lines 57-58, "Localess has 29 of them".** The 29 in 12 files is right, but they are not 29 save buttons. 7 are the triggers above, and 17 have their own `(click)`, mostly remove or add buttons. That leaves 5 with neither.

4. **Line 43, `radio-group:helm-indicator`.** Not safe on its own:
   - The 2.0 `hlm-radio` projects no content. Today the unknown `<hlm-radio-indicator>` is a compile error that points at the place. Removing it while text stays inside makes the text disappear silently.
   - Rewrite only when nothing else is in the radio, or report `helm-structure` in the same run.
   - The `HlmRadioIndicator` import must go too, as the row says.

5. **Line 45, `progress:helm-track`.** The condition is right, but 40 is not the size of the safe rewrite. In localess 25 of the 26 have `class="h-0.5"`, so only 1 qualifies. Also add `HlmProgressTrack` where parts are imported one by one.

6. **Line 46, button config names.** All localess matches are in its helm copies under `libs/ui`, none in app code. A new copy replaces them, and renaming them before the button copy is updated breaks them. Exclude helm copies. I did not check rosterd.

7. **Line 55, type names.** "Imported from brain" is not enough:
   - `BrnCollapsibleState` also exists in 2.0, as a generic model type. An ungated rule would break correct 2.0 code.
   - `TabEntry` to `BrnTabsTabEntry` is not a rename. The new type needs a type argument and has other fields (`tab`, `value`, `disabled`, `id`, not `trigger` and `content`). It needs a person.
   - `BrnTabsDirection` moves to `@spartan-ng/brain/core`.

8. **Line 51, `combobox:css-combobox-width`.** The one localess use is in its helm copy, not app code.

9. **Line 42, `inputId` to `id`, "always".** Safe except where the element also has an `id`. In 1.x that was a separate attribute on the host, so the result has two.

10. **Line 49, `command:dialog-open`.** Add: no `(stateChange)` on the element.

11. **Select rows `value`, `align`, `side-offset`, `helm-root-element` are class 3.** With the 2.0 helm select in the app, the `Brain Select` message names all four (`defaultValue`, `align="start"`, `[sideOffset]="6"`, `class="block"`). They are class 2, with the same condition as `helm-trigger-element`. The sums become 241 in class 2, 502 in class 3, and 156 that ask for work.

**What held**

- 809 rows, 66/237/506 and 160/243/103. Every per-primitive row, id, line and kind matches the 40 maps.
- `inputId` stays right for `hlm-command-input`. `direction`, `itemToString`, `options` and `completed` match the 2.0 inputs and outputs.
- Templates: 41 plus 9, and all nine file:line references. All 18 rule references I opened point at the right thing.

**Rows run through the checks** (random picks plus extras)

- **Class 3, not seen, as stated:**
  - radio-group: `helm-input-id`, `helm-indicator`
  - checkbox: `helm-input-id`, `data-focus`, `checked-controlled`, `indeterminate-stays`
  - switch: `helm-input-id`, `checked-controlled`
  - autocomplete: `search-model`, `value-change-on-typing`, `item-to-string`, `content-part`, `label-part`
  - pagination: `label-inputs-unset`, `previous-next-follow-the-page`
  - drawer: `handle-directive`, `direction-to-swipe-direction`
  - date-picker: `month-year-config`
  - command: `dialog-open`, `dialog-closed`, `dialog-content-class`, `empty-part`
  - slider: `value-controlled`
  - separator: `orientation-type`, `sym-inject-config`
  - combobox: `css-combobox-width`
  - collapsible: `root-disabled`, `expanded-signal`, `state-type`
  - tabs: `type-names`
  - sheet: `overlay-part`
  - input: `undefined-id`
  - toggle-group: `item-directive`
  - button: `type-button` and the three config rows
  - progress: `helm-track`
  - resizable: `direction-input`, `panel-set-size`
  - carousel: `options-input`
  - input-otp: `completed-output`
  - scroll-area: `ng-scrollbar-host`
  - accordion: `is-opened`, `opened-change`, `item-open-close`
  - navigation-menu: `trigger-icon`
- **Class 2, as stated:** context-menu `submenu-position`; dropdown-menu `sym-radio`, `sym-radio-indicator`; field `brn-field-a11y-service`; toggle-group `change-output`; popover `form-isolation`; combobox `popover-offset-x`; hover-card `trigger-for`; menubar `part-radio-indicator`, `root-opened`; accordion `data-state`.
- **Class 1, as stated:** accordion `type-input`, `arrow-keys`; resizable `numeric-size-pixels`.

The repository is unchanged and my scratch files are deleted. I also cloned localess at `3994da77` there to check the counts.
```

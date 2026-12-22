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

`Helm copies` compares a kept file with the other files of its library as this CLI writes them: a name they take from it that
it does not export, and a name it takes from them that they no longer have. For the trigger of the 1.x select it also says that
the select of the app is checked only once that selector is gone. That is what `Brain Select` goes by, so the names alone are
not enough.

Open:

- A file marked `custom` in `components.json` is not reported at all, also when it breaks its library or hides the select.
- Only relative, named imports are compared: not a name another helm library takes, not a file the user added, and not a member
  of a class. The paginated tabs list of localess is such a member.

## Independent review of 85b695cfd, unedited

1 to 5 and 7 are fixed after it; 6 is in "Open".

```text
# Review of the kept helm file finding

**Verdict: request changes.** The export check works for the ordinary case. But the select sentence is false for two of the three real select files that trigger it. Before the fix, "does not compile" is false too. The reverse break, where the kept file needs a name the replaced file dropped, is silent, and it hits the button helm.

I reviewed 85b695cfd only. The main checkout's branch had moved to 89b8f49d9 by the time I finished; I did not look at that.

Unless a path is given, line numbers are in `/home/user/spartan/libs/cli/src/generators/healthcheck/healthchecks/helm-copies.ts` at 85b695cfd and may be off by a line or two.

## Findings

### High

**1. The select sentence is printed when it is false (76-79, 330).**
- It is keyed on the library name. What decides the check is `selectTargetOf`: `hlm-select-trigger-icon` is present and the plain `hlm-select-trigger` selector is not. Only the trigger file affects that.
- Probe: `lib/hlm-select-item.ts` kept without `HlmSelectItem`, trigger current. The finding says "The select in this app is checked only after that", while `brnSelectHealthcheck` already reports 1 issue in the same tree.
- Real files: I put each 1.x file of `libs/helm/select` into `libs/helm/select-next`. `hlm-select-content.ts`, `hlm-select-item.ts` and `hlm-select-trigger.ts` lack names. With content or item kept, `hasHelmOf2` is already true. The sentence holds only for the trigger.
- Fix: decide it from `selectTargetOf`, or at least from the kept file's selectors.

### Medium

**2. The select goes unchecked and nothing says so.** The sentence depends on a missing export, but the cause is the selector. In each case below, after the fix, an app with `<hlm-select-trigger>` got 0 select issues and no message:
- The trigger has the new names but keeps `selector: 'hlm-select-trigger'`. A user who merges only the exports the message lists ends up here.
- The trigger has `export * from './mine'`.
- The index and the trigger are both kept from 1.x.
- The trigger is marked `custom`. Silence about the file is by design; silence about the unchecked select is the same gap.

**3. The reverse break is not reported.** `describeIncomplete` only asks what others need from the kept file, never what the kept file needs from replaced files.
- Button: a customised 1.x `hlm-button.ts` imports `injectBrnButtonConfig` from `./hlm-button.token`. The `button-next` token file does not export it, so the library breaks once the fix replaces the token file.
- Pagination: a kept `hlm-numbered-pagination-query-params.ts` needs `createPageArray`, `keepPaginationFocus` and `outOfBoundCorrection`, which are also gone.
- A fixture probe of this shape gave no message.
- This is outside the literal wording "does not export", but it is the same user-visible failure. `needs` is already collected; what is missing is the export list of the new version of replaced files.

**4. Before the fix, the message is false (328).** "Until then the select helm does not compile" is also printed on the first run, when the old index and the changed file still compile together. It becomes true only if the fix is accepted. The spec asserts the same text before and after, so it locks this in. Suggested wording: "Once the other files are replaced, and until you merge, ...".

### Low

**5. Export parsing (`utils/module-names.ts`, `exportedNames`).**
- `export namespace X {}` is not counted, which gives a false "does not export X" (probed). By reading, `export import X = ...` and `import { default as X }` have the same problem.
- `export default class HlmSelectTrigger` is counted as a named export, so a real break is silent (probed).
- No current template uses these forms, so only user edits reach this.

**6. Other silent cases.**
- A file the user added that imports a missing name (probed).
- An obsolete file that stays because something kept imports it (read; the filter at 320 drops all obsolete files).
- A missing name used by another helm library through the alias, because only relative imports are read (read).
- `export *` in a kept file gives up entirely, although the target could be read.

**7. Test gaps.** Four of ten mutations survived:
- Removing `describeIncomplete` from the `customised` branch. Every fixture in the new spec is `unknown`, so the branch for recorded files, the normal one for current users, is untested.
- Printing the select sentence for every library. That made it "select: undefined"-style text for others, and no test has a non-select library that is incomplete.
- Dropping the `obsolete` filter.
- Making `resolveIn` ignore `exists`. The refactored helper has no test for `x/index.ts` in the specs I ran.

## Answers

1. **Is the message true and complete?** No.

| Situation | Result |
|---|---|
| Kept file used by a replaced or an added missing file | Correct, tested |
| Used by a current, another kept or a `custom` file | Handled, by reading |
| Used by an obsolete or a user-added file | Silent |
| Kept index that needs no new name | Correctly silent |
| Type-only imports | Counted, correctly |
| Aliased imports | Original name used, correctly |
| Default and namespace imports | Ignored |
| `export *` in the kept file | Silent |
| Before the fix | Wrong tense (finding 4) |

2. **Is the select sentence always true?** No. It is false when the kept file is not the trigger, and absent in several cases where it would be true (findings 1 and 2).

3. **Did the refactoring change anything? Cost?** By reading, `relativeImports` / `resolveIn` behave as before: same candidates, order and de-duplication. For all 458 helm files the new parsing takes about 70-80 ms per scan, against 1.3-1.8 s for the whole scan. The scan runs several times per healthcheck (tooltip, tabs, helm copies, fixes). That is acceptable.

4. **Can a user act on it? Do the tests prove it?** Mostly: it names the missing exports, the files that use them and the template to merge. For the select trigger, following only the listed names is not enough (finding 2). The tests prove the main path: six of ten mutations failed as they should. No check was weakened; no existing spec, lint rule or baseline is touched.

## Ran
- `npx vitest run helm-copies` (35 passed) and `module-names` (3 passed).
- Ten mutations, one at a time.
- Temporary probe specs: nine fixture cases, every 1.x file against its `-next` version, and timing.

## Only read
`brn-select.ts`, `migrate-brn-select/generator.ts`, `tooltip-2.ts`, `tabs-2.ts`, `render-helm.ts`, the healthcheck generator and runner.

## Not checked
- No TypeScript compile of a broken library. "Does not compile" is inferred from the missing names.
- The CLI's select templates are still the 1.x ones at this commit. The real-file results assume the `-next` sources become the 2.0 templates.
- No lint, format, typecheck, build or full test suite, and no run of the generator in a real workspace.

The worktree, its `node_modules` symlink and the probe specs are removed. I made no edits in the main checkout.
```

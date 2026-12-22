# Handoff: helper36, sweep of the near-done primitives

Branch `claude/helper36-sweep`, from main `fe0627fc`. Primitives: toast, drawer, scroll area, message
scroller, questionnaire, composite, command.

## State

- Last fully gated sha: none yet (the base is main `fe0627fc`).
- Red test: `helper36-engine-tests/drw-288.spec.ts.txt` (belongs to `libs/brain/drawer-next/src/lib`).
- Parked, green with its patch: `helper36-engine-tests/ngtoast-113-114.spec.ts.txt` and
  `toast-provider-untracked.patch.txt` (both for `libs/brain/toast-next/src/lib`). The spec needs
  `effect()`, which `tools/eslint/next-generation.cjs:27` forbids in the specs of a `-next` library.

## Sort of the 53 open traces

| Primitive        | (a) plain port       | (b) behaviour change                       | (c) blocked            | (d) owner                                                                                       |
| ---------------- | -------------------- | ------------------------------------------ | ---------------------- | ----------------------------------------------------------------------------------------------- |
| Toast            | `ngtoast-113`, `114` |                                            |                        | `toast-34`, `43` to `46`, `112`, `158` to `161`, `168`, `171`, `174`, `ngtoast-74`, `75`, `111` |
| Drawer           | `drw-51`, `125`      | `drw-13`, `39` to `43`, `55`, `171`, `188` | `drw-288`              |                                                                                                 |
| Scroll area      |                      |                                            | `sa-4` to `8` (PR 148) | `sa-87`, `sa-95`, `ng-sa-1`, `ng-sa-2`                                                          |
| Message scroller | `msc-88` to `93`     | `msc-34`, `35`, `74`                       |                        |                                                                                                 |
| Questionnaire    |                      | `qst-22`                                   |                        | `qst-35`                                                                                        |
| Composite        | `cmp-148`            | `cmp-149`                                  |                        |                                                                                                 |
| Command          |                      |                                            |                        | `cmd-6`                                                                                         |

## Done on this branch

- Composite `cmp-148`, `149`; drawer `drw-13`, `39` to `43`, `51`, `55`, `125`; message scroller `msc-34`, `35`,
  `74`, `88` to `93`. Every port was proven to fail (mutations in the commit bodies).
- The full `drawer-next` suite passed. The other gates have not run on these commits.

## Waiting for the lead

- `drw-171`, `drw-188`: measure a drag from its first move (question 153); changes existing assertions.
- `qst-22`: no `name` on the fieldset by default, a config option keeps it; `old-qst-27` would run with the option.
- `ngtoast-113`, `114`: `effect()` in the specs of `-next` libraries.
- `drw-288`: belongs to `dialog-next`. The owner questions of column (d).

## Queue

1. The answers above. 2. Merge main, full check list, explicit-state review, INTERIM report.

## Gotchas

- The container has Chromium build 1243, Playwright 1.65.1 expects 1255. Run vitest with
  `PLAYWRIGHT_BROWSERS_PATH` set to a directory outside the repo that links
  `chromium-1255` and `chromium_headless_shell-1255` to the installed builds.
- Garbage collection of plain objects is observable in the browser project over CDP
  (`HeapProfiler.collectGarbage`), with the Angular plugin on. `drw-51` uses it.
- shadcn's drain formula shrinks the room again on the resize it causes, so a scroll partway into the room ends at
  the live edge. Ported as it is.

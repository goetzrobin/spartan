# Handoff: spartan 2.0

State on 21 December 2026, main at `f7bdabbf`. This file is for a team that takes the 2.x work over
with access to this GitHub repository and nothing else. Read `AGENTS.md` first: its rules are enforced
by CI and by the ratchet, and this file does not repeat them.

Each active work branch carries its own file in this directory (`.agents/handoff/<branch>.md`, on that
branch) with its unfinished work, red tests, queue and gotchas.

## Goal and stages

2.0 can be released when every component runs on 2.x parts, the docs show 2.x and a 1.x app migrates
with the CLI.

1. Menu, select, combobox, autocomplete, command: finished when `pnpm parity <name>` shows no open case.
2. Drawer, date picker and calendar, slider, input OTP, scroll area, toast, label, carousel, message
   scroller, questionnaire.
3. Styling-only helm components.
4. Release: docs, a "How it works" section per component, CLI templates, migration rules, a test on at
   least two public 1.x apps (local copies only).
5. The switch: every `-next` library takes the plain name and the 1.x libraries are deleted. One pull
   request.

Sonner stays as it is.

## Where things stand

`pnpm parity --all` on main: 8,640 of 10,802 upstream tests covered (80.0%), Sonner not counted.

At 100% (22): field, resizable, checkbox, input OTP, tabs, radio group, switch, accordion, progress,
avatar, toggle group, pagination, context menu, collapsible, button, input, label, toggle, sheet,
textarea, carousel, separator.

| Primitive              | Done / total | Open | Next                                                     |
| ---------------------- | ------------ | ---- | -------------------------------------------------------- |
| Navigation menu        | 219 / 221    | 2    | unassigned                                               |
| Composite              | 202 / 204    | 2    | unassigned                                               |
| Questionnaire          | 130 / 132    | 2    | unassigned                                               |
| Command                | 62 / 63      | 1    | unassigned                                               |
| Dialog                 | 415 / 433    | 18   | PR 161, then `claude/helper23-engine-round`              |
| Drawer                 | 274 / 286    | 12   | open bug `drw-247` (below), unassigned                   |
| Tooltip                | 330 / 345    | 15   | PR 161, then `claude/helper23-engine-round`              |
| Menubar                | 42 / 44      | 2    | follows menu                                             |
| Toast                  | 330 / 348    | 18   | `claude/helper22-firefox-webkit-ci` (11 placement tests) |
| Alert dialog           | 18 / 19      | 1    | follows dialog                                           |
| Slider                 | 424 / 451    | 27   | unassigned                                               |
| Message scroller       | 122 / 131    | 9    | unassigned                                               |
| Hover card             | 186 / 203    | 17   | `claude/helper23-engine-round`                           |
| Scroll area            | 97 / 106     | 9    | 5 in PR 148; `sa-95`, `sa-87` need an owner decision     |
| Popover                | 330 / 415    | 85   | `claude/helper23-engine-round`                           |
| Autocomplete           | 100 / 145    | 45   | `claude/helper26-autocomplete`, no PR yet                |
| Date picker + calendar | 626 / 1,038  | 412  | unassigned, the largest block without an owner           |
| Menu                   | 655 / 1,089  | 434  | `claude/helper15-menu` (round 6)                         |
| Select                 | 514 / 887    | 373  | PR 162 (551), then `claude/helper27-select`              |
| Combobox               | 449 / 1,127  | 678  | `claude/helper28-combobox`                               |

Dropdown menu has no inventory of its own: it is the menu with a button trigger and is scored under
menu (`libs/brain/menu-next/parity/specs.json`).

Not started: stage 3, the docs and "How it works" sections, the CLI templates for 2.x, the migration
test on public 1.x apps, stage 5. Migration rows are written with each change
(`libs/cli/src/generators/healthcheck/migrations/*.json`, shown on the "migrating to 2" docs page).

## Open pull requests

| PR  | Branch                              | Content                                                    | State                                   |
| --- | ----------------------------------- | ---------------------------------------------------------- | --------------------------------------- |
| 161 | `claude/engine-round-3`             | popover animation spec made deterministic, parity notes    | merge when CI is green                  |
| 162 | `claude/select-round-4`             | select 514 to 551, `fallbackAxisSide`, fixed-clock stories | merge when CI is green                  |
| 148 | `claude/helper22-firefox-webkit-ci` | the 2.x suites in Firefox and WebKit, issue 140            | red in Firefox and WebKit; do not merge |
| 142 | `claude/hardening-1797616443`       | re-pin of four inventories to Base UI v1.10.0              | open since 19 Dec; check against main   |

The body of PR 148 starts with the running log of this work: every decision of the owner word for
word, by date. It is long. This file is the summary; the log is the record.

## Work branches not yet in a pull request

Each is ahead of main and has its own handoff file once its owner has pushed it.

| Branch                         | Unit                                                                    |
| ------------------------------ | ----------------------------------------------------------------------- |
| `claude/helper15-menu`         | menu round 6: recorded differences as tests, `initialFocus` on the menu |
|                                | popup, `closeOnPointerReversal`, engine event `open-input-initial`      |
| `claude/helper23-engine-round` | popover engine: focus unit, then the queue in its handoff file          |
| `claude/helper26-autocomplete` | autocomplete: final round, then `inline` and the root-rendered inputs   |
| `claude/helper27-select`       | select round 5 (554)                                                    |
| `claude/helper28-combobox`     | combobox round 5 (457) and the shared hidden input in form-control-next |

The other `claude/*` branches (about 350) are merged or abandoned history. Nothing in them is needed.

## How a unit of work goes from branch to main

1. One branch per unit. Model first, then directives, then tests (`AGENTS.md`,
   `.agents/skills/overlay-component/SKILL.md`).
2. Local checks, all of them, before a push: `pnpm run lint`, `pnpm nx format:write` and
   `pnpm nx format:check --base=origin/main`, `pnpm typecheck`, `pnpm ratchet`,
   `pnpm parity --all --check`, `pnpm parity --map --check`, `pnpm helm-baseline --check`,
   `pnpm exec commitlint --from origin/main --to HEAD`, `pnpm nx test tools`, `pnpm nx build brain`,
   and the browser tests of every library the change touches:
   `pnpm exec vitest run -c libs/brain/vite.config.mts libs/brain/<lib>/src`.
3. A fresh agent that sees only the diff runs `.agents/skills/explicit-state-review/SKILL.md`. Its
   verdict and findings go into the pull request body unedited.
4. Merge `origin/main` into the branch (no rebase, no force-push). `PARITY.md` is generated: on a
   conflict, regenerate it with `pnpm parity --all --update` and finish the merge with
   `git commit --no-edit`.
5. Draft pull request against `main` with `.github/PULL_REQUEST_TEMPLATE.md` filled in.
6. Read the CI check runs. CI is the proof, not the local run. Merge with a merge commit when every
   job is green and the tree of main plus the branch has been tested (CI ran after the last change of
   main, or a local run on the merged tree). Never squash: the parity tags and the isolated
   cross-library commits depend on the history.

Things that cost time:

- Run one vitest or Playwright at a time, and do not switch branches while it runs. The browser runs
  out of memory otherwise. On a small machine run the `-next` suites in groups of about 150 files.
- `fix` and `feat` commits must touch a published library; use `test`, `docs`, `ci` or `chore`
  otherwise. Valid scopes are in `commitlint.config.cjs`; `app`, `menu`, `toast` and `form-control`
  are not scopes.
- A change that two libraries need arrives as one isolated commit in the shared library
  (`popover-next`, `core`, `form-control-next`) plus a commit in the using library, so it can be
  reviewed and reverted alone.
- A failing browser test is a bug until its recording says otherwise:
  `node tools/verify/framesheet.mjs <video.webm or test name>`.
- The verification comment on a pull request lists changed screenshots. The explorer's event log
  prints the time of day, so those shots change on every run. Known noise, not fixed yet.
- The `release` workflow is disabled. Its `brain:test` step failed on all 32 runs and the cause is not
  found. It must be solved before stage 4.

## How parity is scored

`tools/parity/README.md` describes the tool. The agreed definition of 100%: every upstream test is
either covered by a test of ours or is a recorded, justified difference. The order of authority is
Base UI (pinned at v1.10.0, `37df60d`), then ng-primitives (`9c4c57d`), then the library shadcn builds
on, then every 1.x test.

- A recorded difference is written as a test: the upstream title, the upstream scenario, an assertion
  of what ours does, the trace id in the title, and the difference with the upstream file and line in
  the trace note. `libs/brain/button-next/parity/button-traces.md` has the pattern.
- `react-only` and `not applicable` remove a trace from the total, so each one needs the owner's
  decision and a file and line as evidence. Never use them to move a number.
- A 1.x test is done when a test of the rewrite covers it, or when it is an intended breaking change
  with a migration row.

## Decisions already made

These are settled. The log in PR 148 has the wording and the date of each.

Design:

- Base UI decides names and behaviour. shadcn is the design source and helm keeps shadcn's classes
  exactly; where shadcn gives no design, build one from its closest example.
- Where the rewrite changes 1.x behaviour: the upstream default, an input or config option that
  restores the 1.x behaviour, and a migration row that names it.
- Explicit over implicit, every time: a new mode is its own state kind, not a flag.
- Inputs carry no directive prefix. `undefined` and `null` mean not set, `false` means off.
- Config order: input, helm config, brain config, helm file default, brain default.
- No `@angular/cdk` in `-next`. No comments in `libs/brain`. Files near 300 lines.
- Error messages read `<what>. <why>. Fix: <step>` with a code span in the fix.
- 1.x code is not changed and its tests are left alone until stage 5 deletes them.

Single components:

- Focus on open stays immediate. Base UI moves it one frame later; that is a recorded difference.
- The menu popup has an `initialFocus` input; a submenu's default is `false`, as Base UI.
- `closeOnPointerReversal` exists on the submenu trigger and on the root menu trigger, one name and
  one config key, default `false` (Base UI's behaviour).
- The menu highlight follows the `@for` track key; `menu-104` to `106`, `112`, `114` and `123` are
  recorded differences. `menu-788`, `789`, `791` and `sel-609`, `610`, `611` are React-only.
- Select: the focus model change against 1.x is a migration row only (`select-1x:focus-model`).
- Autocomplete: `inline` is its own state kind; the hidden inputs are rendered by the root.
- One shared hidden input for every form control lives in form-control-next, its grown or collapsed
  shape is model state.
- Picking the value that is already selected still emits `valueChange`.
- Toast keeps its own CSS placements and one way to dismiss; the 11 ng-primitives placement tests are
  recorded differences. `--toast-duration` and `data-paused` exist.
- Ten tests that need real touch input run in Chromium only, under one named condition, with the
  reason recorded: `sld-64`, four `toast-60` tests, five dialog multi-finger tests. Toast also gets
  Base UI's simulated-touch test in all three browsers.
- Scroll area `sa-4` to `sa-8` run in WebKit only, as upstream.
- Calendar: Base UI defaults for Home/End, tab stop and year range, with config for the 1.x behaviour.

## Open questions for whoever decides

- `sel-273`, `sel-274`: which layer these select tests belong to. `sel-313`: a difference to record
  or to build.
- `sa-95`, `sa-87`: the last two scroll area tests.
- The toast placement tests for which no scenario can be set up (the list is in the handoff file of
  `claude/helper22-firefox-webkit-ci`).
- How a dialog composes around an inline autocomplete (trace ids in the autocomplete handoff file).
- `ngnav-43` in navigation menu and `menu-402`: left untouched on purpose, the owner decides.
- `ngmenu-233`: whether the port may focus the trigger later than it does now (engine handoff file).

## Open bugs

- `drw-247`: a faithful port of the upstream test shows the drawer provider calling
  `window.scrollTo` twice where the test forbids it. Unassigned.
- WebKit, cold run: a toast ignores the second press once. Frames kept in PR 148.
- Firefox: `drw-223`, `rrp-api-17` (a panel reports 99.9999984741211 instead of 100). WebKit:
  `drw-201`, `pc-4`.
- Combobox review note: a stale pick can be applied after the list changed. Recorded, not fixed.
- Open issues 9, 11, 12, 18, 19, 29 and 140 in this repository.

## Suggested order from here

1. Merge PR 161 and PR 162. Open pull requests for the five work branches as each reaches a gated
   commit, autocomplete first.
2. Keep one owner each on combobox, menu, select and the popover engine. They hold 1,570 of the 2,162
   open tests, and the engine blocks traces in the other three.
3. Put the next free hands on date picker and calendar (412), then one sweep over the eleven
   primitives between 91% and 99% (about 110 tests).
4. Finish PR 148 so Firefox and WebKit gate every pull request before stage 5.
5. Stages 3 and 4 can start beside the parity work: they touch helm, the docs app and the CLI, not
   the brain models. Find the cause of the `brain:test` failure in the release workflow first.
6. Stage 5 last, as one pull request.

# Handoff: spartan 2.0

State on 21 December 2026, main at `263b506c`. This file is for a team that takes the 2.x work over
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

`pnpm parity --all` on main: 8,712 of 10,800 upstream tests covered (80.7%), Sonner not counted.

At 100% (22): field, resizable, checkbox, input OTP, tabs, radio group, switch, accordion, progress,
avatar, toggle group, pagination, context menu, collapsible, button, input, label, toggle, sheet,
textarea, carousel, separator.

| Primitive              | Done / total | Open | Next                                                                          |
| ---------------------- | ------------ | ---- | ----------------------------------------------------------------------------- |
| Navigation menu        | 219 / 221    | 2    | unassigned                                                                    |
| Composite              | 202 / 204    | 2    | unassigned                                                                    |
| Questionnaire          | 130 / 132    | 2    | unassigned                                                                    |
| Command                | 62 / 63      | 1    | unassigned                                                                    |
| Dialog                 | 416 / 431    | 15   | `claude/helper23-engine-round`                                                |
| Drawer                 | 274 / 286    | 12   | `drw-247` fixed on `claude/engine-round-4`, rest unassigned                   |
| Tooltip                | 331 / 343    | 12   | `claude/helper23-engine-round`                                                |
| Menubar                | 42 / 44      | 2    | follows menu                                                                  |
| Toast                  | 330 / 348    | 18   | `claude/helper22-firefox-webkit-ci`, stopped (11 placement tests not started) |
| Alert dialog           | 18 / 19      | 1    | follows dialog                                                                |
| Slider                 | 424 / 451    | 27   | unassigned                                                                    |
| Message scroller       | 122 / 131    | 9    | unassigned                                                                    |
| Hover card             | 186 / 203    | 17   | `claude/helper23-engine-round`                                                |
| Scroll area            | 97 / 106     | 9    | 5 in PR 148; `sa-95`, `sa-87` need an owner decision                          |
| Popover                | 330 / 415    | 85   | `claude/helper23-engine-round`                                                |
| Autocomplete           | 127 / 150    | 23   | `claude/helper26-autocomplete` (inline mode, 92 of 112 Base UI)               |
| Date picker + calendar | 626 / 1,038  | 412  | unassigned, the largest block without an owner                                |
| Menu                   | 655 / 1,089  | 434  | `claude/helper15-menu` (round 6)                                              |
| Select                 | 557 / 884    | 327  | `claude/helper27-select` (round 6)                                            |
| Combobox               | 449 / 1,127  | 678  | `claude/helper28-combobox` (465 on the branch)                                |

Dropdown menu has no inventory of its own: it is the menu with a button trigger and is scored under
menu (`libs/brain/menu-next/parity/specs.json`).

Not started: stage 3, the docs and "How it works" sections, the CLI templates for 2.x, the migration
test on public 1.x apps, stage 5. Migration rows are written with each change
(`libs/cli/src/generators/healthcheck/migrations/*.json`, shown on the "migrating to 2" docs page).

## Open pull requests

| PR  | Branch                              | Content                                         | State                                                        |
| --- | ----------------------------------- | ----------------------------------------------- | ------------------------------------------------------------ |
| 148 | `claude/helper22-firefox-webkit-ci` | the 2.x suites in Firefox and WebKit, issue 140 | red in Firefox and WebKit; do not merge; its session stopped |
| 142 | `claude/hardening-1797616443`       | re-pin of four inventories to Base UI v1.10.0   | open since 19 Dec; check against main                        |

Merged on 21 December: 161 (engine round 3), 162 (select round 4), 164 (autocomplete round 2), 165
(select round 5).

The body of PR 148 starts with the running log of this work: every decision of the owner word for
word, by date. It is long. This file is the summary; the log is the record.

## Work branches not yet in a pull request

Each is ahead of main and has its own handoff file once its owner has pushed it.

| Branch                              | Unit                                                                                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `claude/helper15-menu`              | menu round 6: recorded differences as tests, `initialFocus` on the menu popup. Four `menu-458` cases stay red until the engine has the event `open-input-initial`. Next: `closeOnPointerReversal` |
| `claude/engine-round-4`             | `claude/helper23-engine-round` at `d29c6bbfe` plus main: the focus rework and the `drw-247` fix. Being gated; becomes a pull request when green                                                   |
| `claude/helper23-engine-round`      | popover engine. Next: cancel-focus-frame, then the `suspended` input (below), then the queue in its handoff file                                                                                  |
| `claude/helper26-autocomplete`      | autocomplete `inline` mode, built. `pnpm ratchet` is red on it until the engine has `suspended`; no pull request before that                                                                      |
| `claude/helper27-select`            | select round 6: the form control tells its component where a value came from (`source`) and when the form first wrote (`formWritten`); the select's three-kind initial value                      |
| `claude/helper28-combobox`          | combobox round 5: the shared hidden input in form-control-next, the press cause in the model. Waits for a gated commit on top of main                                                             |
| `claude/helper22-firefox-webkit-ci` | PR 148. Stopped when its usage ran out. Last fully gated commit `8100b2d31`; three later test fixes are pushed with lint, format and commitlint only                                              |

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
- The verification comment on a pull request lists changed screenshots. Some change on every run and
  are noise, not behaviour: the explorer's overview totals and its event log (it prints the time of
  day), carousel `car-7`, `car-8` and `car-14`, button `btn-2` (the last frame is taken mid-load).
  Not fixed yet.
- Two navigation menu tests (`nav-89`) print "ResizeObserver loop completed with undelivered
  notifications" in the vitest log. The tests pass and vitest counts no error; the notice is old.
- If vitest ends with "Browser connection was closed while running tests", the browser ran out of
  memory, no test failed. Run the group again in smaller parts.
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
- A form control states `equalProposal`: `'announced'` for select and combobox, `'refused'` for the
  rest. No shared constant sets it.
- The popover engine gets an input `suspended` that the engine observes itself: while on, it closes
  and refuses to open. Autocomplete binds its `inline` state to it. Not built yet.
- Select under a form: the initial value is `unknown`, `written` (a later form write replaces it) or
  `known` (frozen at the first user pick). A form write before the first pick moves it; Base UI keeps
  the mount value. Recorded as a difference test.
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
- `cbx-833`, `sel-509`: whether combobox and select get an opt-in root option that makes the hidden
  form input focusable (the shared input supports it and is tested), or both are recorded differences.
- `rrp-api-17`, `rdo-7`, `av-5`: Firefox and WebKit results in the handoff file of
  `claude/helper22-firefox-webkit-ci`.
- `ngnav-43` in navigation menu and `menu-402`: left untouched on purpose, the owner decides.
- `ngmenu-233`: whether the port may focus the trigger later than it does now (engine handoff file).

## Open bugs

- `drw-247`: fixed on `claude/engine-round-4` (the keyboard provider's base scroll is settled after
  the content renders); not on main yet.
- 1.x select, `apps/ui-e2e/src/select/select.manual.spec.ts:184` "should be scrollable": failed once
  in CI on PR 164 (zoneless) and passed on the re-run. In the recording the second mouse wheel has no
  effect for five seconds. Cause not found.
- WebKit, cold run: a toast ignores the second press once. Frames kept in PR 148.
- Firefox: `drw-223`, `rrp-api-17` (a panel reports 99.9999984741211 instead of 100). WebKit:
  `drw-201`, `pc-4`.
- Combobox review note: a stale pick can be applied after the list changed. Recorded, not fixed.
- Open issues 9, 11, 12, 18, 19, 29 and 140 in this repository.

## Suggested order from here

1. Open pull requests for the work branches as each reaches a gated commit.
2. Keep one owner each on combobox, menu, select and the popover engine. They hold most of the open tests, and the engine blocks traces in the other three.
3. Put the next free hands on date picker and calendar (412), then one sweep over the eleven
   primitives between 91% and 99% (about 110 tests).
4. Finish PR 148 so Firefox and WebKit gate every pull request before stage 5.
5. Stages 3 and 4 can start beside the parity work: they touch helm, the docs app and the CLI, not
   the brain models. Find the cause of the `brain:test` failure in the release workflow first.
6. Stage 5 last, as one pull request.

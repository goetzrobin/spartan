# Handoff: spartan 2.0

State on 22 December 2026, 08:00 UTC, main at `3272f20d`. This file is for a team that takes the 2.x work over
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

`pnpm parity --all` on main: 9,035 of 10,768 upstream tests covered (83.9%), Sonner not counted. On
21 December at 23:25 UTC (main `fe0627fc`) it was 8,769 of 10,800 (81.2%).

At 100% (28): accordion, avatar, button, carousel, checkbox, collapsible, command, composite, context
menu, drawer, field, input, input OTP, label, message scroller, pagination, progress, questionnaire,
radio group, resizable, separator, sheet, switch, tabs, textarea, toast, toggle group, toggle.

"With open work" is the count on the named pull request or branch. A count from a pull request was
measured on its merged tree; a count from a branch is the helper's report.

| Primitive              | Done / total on main | Open | With open work           | Next                                                           |
| ---------------------- | -------------------- | ---- | ------------------------ | -------------------------------------------------------------- |
| Slider                 | 449 / 451            | 2    |                          | one orientation test, one focus test; `claude/helper31-slider` |
| Navigation menu        | 219 / 221            | 2    |                          | unassigned (`ngnav-43` waits for the owner)                    |
| Dialog                 | 421 / 427            | 6    |                          | `claude/helper35-engine-users` (unit c)                        |
| Tooltip                | 331 / 339            | 8    | 332 / 339 (PR 194)       | PR 194, then `claude/helper35-engine-users`                    |
| Hover card             | 189 / 198            | 9    | 190 / 198 (PR 194)       | PR 194                                                         |
| Menubar                | 42 / 44              | 2    |                          | follows menu                                                   |
| Alert dialog           | 18 / 19              | 1    |                          | follows dialog                                                 |
| Popover                | 381 / 403            | 22   | 382 / 403 (PR 194)       | PR 194, `claude/helper30-engine`                               |
| Scroll area            | 99 / 106             | 7    |                          | 5 in PR 148 (issue 169); `sa-95`, `sa-87` need the owner       |
| Autocomplete           | 127 / 150            | 23   |                          | `claude/helper31-autocomplete` (`suspended` for 149, 150)      |
| Date picker + calendar | 778 / 1,036          | 258  | 802 (PR 189), 900 branch | PR 189, then `claude/helper37-calendars` rounds 2 and 3        |
| Select                 | 577 / 884            | 307  | 585 / 884 (PR 198)       | PR 198, then the filter parts on `claude/helper32-select`      |
| Menu                   | 655 / 1,089          | 434  | 689 / 1,086 (PR 193)     | PR 193, then the filterable menu on `claude/helper29-menu`     |
| Combobox               | 475 / 1,127          | 652  | 507 branch               | `claude/helper33-combobox`                                     |

Dropdown menu has no inventory of its own: it is the menu with a button trigger and is scored under
menu (`libs/brain/menu-next/parity/specs.json`).

Started but not finished: the CLI migration (PR 183, tested on one public 1.x app, red). Not
started: stage 3, the docs and "How it works" sections, stage 5. Migration rows are written with each
change (`libs/cli/src/generators/healthcheck/migrations/*.json`, shown on the "migrating to 2" docs
page).

`pnpm parity <name>` also prints `react-only` or `not applicable` traces that name no file and line
as evidence: tooltip 52, select 56, menu 57, dialog 41, hover card 18, drawer 15, popover 13 and
others. The check does not fail on it. Each needs its evidence or a test.

`PARITY.md` is generated and committed, so nearly every merge to main makes the other open pull
requests conflict in it. The fix each time: merge main, `git checkout --theirs PARITY.md`,
`pnpm parity --map`, commit. Its "State" column is written by hand in `tools/parity/roadmap.json` and
is out of date (it still says "not started" for select and combobox).

## Open pull requests

All are drafts. "Proof" is the browser run CI posts as a comment on the pull request.

| PR  | Branch                                | Content                                                       | State at 08:00 UTC                                                                                                          |
| --- | ------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 198 | `claude/select-round-8`               | select round 8: label clicks, field wiring, one-way `[value]` | CI running; all three reviews say "changes needed", no blocker open                                                         |
| 197 | `claude/sweep-round-2`                | drawer follows Base UI on cancel, unpressed move, resistance  | proof 58 of 58, unit job running; four recorded differences, three visible to users, wait for the owner                     |
| 196 | `claude/form-control-round-1`         | a proposal settles with one of four outcomes                  | proof 670 of 670, unit job running; the full text of the merge review is on `claude/helper31-form-control` (`f1d461f1`)     |
| 195 | `claude/navigation-menu-instant-test` | the `navsrc-8` test no longer depends on browser timing       | unit job running; test only                                                                                                 |
| 194 | `claude/press-policy-round-1`         | outside-press policy, scrollbar presses, tooltip reject-only  | CI green; waits for the helper's full run on the merge with main; last review "changes needed" (`'by-backdrop'`, next unit) |
| 193 | `claude/menu-round-6`                 | menu round 6: popup `initialFocus`, shared indicator presence | one red browser job: a drawer flick test (`drawer-next.spec.ts:151`), not a menu file; the drawer work is reading the trace |
| 189 | `claude/calendar-round-3`             | `date-picker-next` with one date, calendar round 3            | proof 2,772 of 2,772, unit job running; `monthsInYear` becomes required on a custom date adapter                            |
| 183 | `claude/cli-migration-round-1`        | the 1.x to 2.x migration on a real app                        | red: the fence test needs an owner decision on its `DYNAMIC` list; the helper's final head is `4e89306f`                    |
| 148 | `claude/helper22-firefox-webkit-ci`   | the 2.x suites in Firefox and WebKit, issue 140               | red in Firefox and WebKit; do not merge; issue 169 is the to-do                                                             |
| 142 | `claude/hardening-1797616443`         | re-pin of four inventories to Base UI v1.10.0                 | open since 19 Dec; check against main                                                                                       |

GitHub limits a new pull request body to 65,536 characters: the oldest reviews of 193 and 194 are
files in the branch (`.agents/handoff/helper29-menu-reviews/`, `.agents/handoff/helper35-reviews/`).

Merged on 21 and 22 December: 171 (CLI templates regenerated), 172, 175 (calendar rounds 1 and 2),
173, 178 (combobox rounds 5 and 6), 174 (select round 6), 176 (parity tool: "skipped upstream" for
third-party libraries; `effect()` allowed in spec files with a comment that says why), 177 (43
popover and hover card tests), 179 (Buddhist, Ethiopic and Hebrew date adapters), 180 (the tools
test counts brain and helm sources as inputs), 181 (a menu test on the test clock), 182, 186 (slider),
185 (CLI: a popover with a literal `state`), 187 (popover engine rounds 5 and 6: `suspended`,
`initialFocus`, open at creation), 188 (select round 7), 184 (combobox app-wide config, the popup's
default anchor), 190 (a test that a 1.x popover with a literal `state` can close), 191 (sweep round
1: drawer, toast, message scroller, questionnaire, composite and command at 100%).

The body of PR 148 starts with the running log of this work: every decision of the owner word for
word, by date. Its entries of 18 to 20 December are in `log-2026-12-18-to-20.md` in this directory.
This file is the summary; the log is the record.

## Work branches not yet in a pull request

Each is ahead of main and carries its own handoff file (`.agents/handoff/<name>.md` on that branch).

| Branch                               | Unit                                                                                                                                                                                                                                                |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `claude/helper29-menu`               | after PR 193: the filterable menu                                                                                                                                                                                                                   |
| `claude/helper30-engine`             | `root-102`, `owner-open` names its trigger, `trigger-press` carries how the press was released (pushed, not fully checked: its combobox test group lost the browser twice, cause open); then `field-next` (a throwing validator), then `brnProgram` |
| `claude/helper31-form-control`       | PR 196 plus the full text of its merge review                                                                                                                                                                                                       |
| `claude/helper31-autocomplete`       | autocomplete adopts `suspended` (`c6600448`); no full run and no review yet                                                                                                                                                                         |
| `claude/helper31-program-throw`      | two failing tests for `brnProgram` dropping the commands after one that throws                                                                                                                                                                      |
| `claude/helper32-select`             | after PR 198: review notes, then the filter parts (`11917fc3`, not reviewed)                                                                                                                                                                        |
| `claude/helper33-combobox`           | the next combobox batch (507 of 1,127 on the branch); a one-way `[value]` leaves the list marking a pick the value did not take; with chips the popup must anchor to the chips box                                                                  |
| `claude/helper34-calendar`           | date picker after PR 189: the six findings of the last review, a press on the chosen day closes, then `supportedDates`, `getIsoDay`, multiple, range                                                                                                |
| `claude/helper35-engine-users`       | after PR 194: `'unnamed' \| 'by-backdrop' \| policies` as the component's outside-press value (`523a5d3ff`, not checked)                                                                                                                            |
| `claude/helper36-sweep`              | after PR 197: the swipe area closes again after a cancelled swipe that opened it short of the threshold                                                                                                                                             |
| `claude/helper37-calendars`          | calendar systems: round 2 at `87e2e46d`, round 3 (Hijri) at `2d31afd5`, 900 of 1,035. Each becomes a pull request after PR 189                                                                                                                      |
| `claude/helper38-migration`          | the CLI migration behind PR 183 (head `4e89306f`); the second public app is not tested yet                                                                                                                                                          |
| `claude/helper38-select-next-target` | the CLI converts a 1.x select to the `select-next` shapes (`cd54b8fa`, reviewed "approve", not fully checked; waits for PR 198 on main)                                                                                                             |

`claude/helper22-firefox-webkit-ci` is PR 148. It stopped when its usage ran out; last fully gated
commit `8100b2d31`, three later test fixes are pushed with lint, format and commitlint only. Issue 169
is the ordered to-do for whoever takes it over.

The other `claude/*` branches (about 370) are merged or abandoned history. Nothing in them is needed.

## How a unit of work goes from branch to main

1. One branch per unit. Model first, then directives, then tests (`AGENTS.md`,
   `.agents/skills/overlay-component/SKILL.md`).
2. Local checks, all of them, before a push: `pnpm run lint`, `pnpm nx format:write` and
   `pnpm nx format:check --base=origin/main`, `pnpm typecheck`, `pnpm ratchet`,
   `pnpm parity --all --check`, `pnpm parity --map --check`, `pnpm helm-baseline --check`,
   `pnpm exec commitlint --from origin/main --to HEAD`, `pnpm nx test tools --skip-nx-cache`,
   `node --test 'tools/fence/__tests__/*.test.mjs'`, `pnpm migration-docs --check`,
   `node tools/verify/story-to-test-pages.mjs --all` (it must write 0 files), `pnpm nx build brain`,
   and the browser tests of every library the change touches:
   `pnpm exec vitest run -c libs/brain/vite.config.mts libs/brain/<lib>/src`. The brain config
   skips helm specs without a word: run those with the helm project's own test target.
3. A fresh agent that sees only the diff runs `.agents/skills/explicit-state-review/SKILL.md`. Its
   verdict and findings go into the pull request body unedited.
4. Merge `origin/main` into the branch (no rebase, no force-push). `PARITY.md` is generated: on a
   conflict, take either side, regenerate it with `pnpm parity --map`, check with
   `pnpm parity --map --check`, and finish the merge with `git commit --no-edit`.
   (`pnpm parity --all --update` does not rewrite it.)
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
- A new `-next` library moves its component from "1.x, not rebuilt yet" to "replaced 1.x" in the test
  explorer. `apps/ui-e2e/src/_pages/explorer.spec.ts` names examples of both groups and fails when
  its example moved (PR 189). Run it when a library is added.
- A spec in `popover-next` that renders a component must run in zone and zoneless mode
  (`describe.each(brnChangeDetectionModes)`); `brn-popover-modes.spec.ts` fails otherwise (PR 190).
- A change in `libs/brain/core/pure` can reorder the choices of a generated test page. The CI step
  "Test pages match the stories" fails then; regenerate with `story-to-test-pages.mjs --all` (PR 187).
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
- The `release` workflow is disabled. Its `brain:test` step runs out of memory in `verify-libs`:
  `ci.yml` and `verify.yml` set `NODE_OPTIONS: --max-old-space-size=6000`, `release.yml` does not.
  Issue 168 has the evidence; the fix is not proven yet. It must be solved before stage 4.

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
- The popover engine has an input `suspended` that the engine observes itself: while on, it closes
  and refuses to open. Autocomplete will bind its `inline` state to it (`ac-149`, `150`).
- Select under a form: the initial value is `unknown`, `written` (a later form write replaces it) or
  `known` (frozen at the first user pick). A form write before the first pick moves it; Base UI keeps
  the mount value. Recorded as a difference test.
- Picking the value that is already selected still emits `valueChange`.
- Combobox and select get an opt-in root option, off by default, that makes the hidden form input
  focusable (`cbx-833`, `sel-509`). Built in the combobox (PR 178).
- An open that the owner declines is not reported as a close: `menu-112`, `114`, `123` and `sel-352`
  are recorded differences. The engine cannot tell a declined open from a late one either.
- Select: markup for the shown value goes inside `brn-select-value` and `items` holds strings, one
  way to do it; `sel-393`, `398`, `407`, `423` are recorded differences.
- Slider: range dragging and `inverted` follow Base UI, with a migration row each. Decided, not
  built: the focused thumb is known by its id, not by its index.
- Drawer: a drag is measured from the first move after the press, as Base UI. A mouse flick that
  arrives as one move no longer closes it (migration row `drag-from-first-move`).
- Date picker: a text that is no date keeps `aria-invalid` (PR 189). Decided, not built:
  `form.reset()` clears the text and the mark; a press on the chosen day closes when `closeOnSelect`
  is on.
- Calendar systems: the Buddhist, Ethiopic and Hebrew adapters are on main (PR 179); the others are
  on `claude/helper37-calendars`. There a value that is no whole number throws in every system, and
  the Hijri table is copied unchanged from react-day-picker.
- CLI migration: a template is converted whole or reported for a hand edit, never half.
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
- `rrp-api-17`, `rdo-7`, `av-5`: Firefox and WebKit results in the handoff file of
  `claude/helper22-firefox-webkit-ci`.
- `ngnav-43` in navigation menu and `menu-402`: left untouched on purpose, the owner decides.
- `ngmenu-233`: whether the port may focus the trigger later than it does now (engine handoff file).
- PR 183: whether the two `describeFinding` call sites (`healthchecks/tooltip-2.ts`,
  `healthchecks/removed-names-2.ts`) go on the `DYNAMIC` list of `tools/fence/__tests__/sources.test.mjs`.
  It is an allowlist, so only the owner grows it.
- The trigger input `disabled` on tooltip, hover card and context menu collides with the host's own
  `disabled`. Proposed: a component-named input (`tooltipDisabled`).
- The Hijri table differs from `Intl` in 740 of 1,896 months, the Jalali adapter in 33 years from
  2124 on. Wanted as upstream, or as `Intl`.
- Date picker: shadcn's muted placeholder has a contrast of 4.34:1 on the open trigger.
- PR 183 again: a planned "Select 2.0" health check would report 28 of the 63 select migration rows
  and would be a third entry on that list.
- Drawer (PR 197): four recorded differences from Base UI, three visible to users (a reversed drag
  of a horizontal drawer with snap points still dismisses past half the popup; a drawer whose snap
  points are all invalid dismisses only toward its swipe direction; an up drawer resists overdrag as
  a down one does). Kept on the helper's recommendation until the owner confirms.
- Select: with `[modal]="false"` a click on the label of an open select closes it and opens it
  again, as Base UI does by its code. Keeping it closed needs an engine change.
- Navigation menu: a pointer that stops on the next trigger within about 40 ms stays on the old
  panel until it moves again (the list ignores pointer events during the aim wait). Base UI has the
  same lock by its code; not run there. Keep, or re-read the element under the pointer when the lock
  lifts.
- Forms: after a validator throws, Base UI still submits unless the field had a known error. Follow
  it (being built), or refuse the submit as a recorded difference.
- `menu-122`, `menu-884`, `menu-885` leave the menu total as React-only in PR 193, marked "decided by
  the owner" (rounds of 20 and 21 December in the log). Confirm before the merge.
- The 1.x select e2e test below: whether it may wait until the list has moved after each wheel.
- Engine, known and open: after a suspension a popover whose trigger was removed reopens at the old
  trigger; with several triggers a reopen jumps to the first.

## Open bugs

- 1.x select, `apps/ui-e2e/src/select/select.manual.spec.ts:184` "should be scrollable": failed once
  in CI on PR 164 (zoneless) and once on PR 189 (zone). The trace of the second: Playwright reports
  the wheel as done, the list does not scroll for five seconds, and it scrolls when a hook next runs
  code in the page; the arrow then updates correctly. So the browser applies the wheel late; the
  select is not at fault. Not reproduced locally. The test could wait for the list to move.
- `navsrc-8` and `nav-127` (navigation menu) and `drawer-next.spec.ts:151` (drawer flick) depend on
  the time between pointer steps. `navsrc-8` is fixed in PR 195; `nav-127` is assigned; the drawer
  flick is being read.
- `brnProgram` drops the commands after one that throws. A fix exists locally and waits for
  `field-next`: with it, a form whose validator throws would otherwise report a submit with fields
  that were never validated. Today the throw also skips `preventDefault`, so the browser submits.
- WebKit, cold run: a toast ignores the second press once. Frames kept in PR 148.
- Firefox: `drw-223`, `rrp-api-17` (a panel reports 99.9999984741211 instead of 100). WebKit:
  `drw-201`, `pc-4`.
- Combobox review note: a stale pick can be applied after the list changed. Recorded, not fixed.
- Open issues 9, 11, 12, 18, 19, 29, 140, 168 (release workflow) and 169 (Firefox and WebKit) in
  this repository.

## Suggested order from here

1. Merge the open pull requests as each turns green, then open pull requests for the work branches
   as each reaches a gated commit.
2. Keep one owner each on combobox, menu, select and the popover engine. They hold most of the open tests, and the engine blocks traces in the other three.
3. The sweep over the small primitives is merged (PR 191). The tests left outside the four large
   primitives are few: popover, dialog, tooltip and hover card (outside press), scroll area (waits
   for PR 148 and the owner), navigation menu, menubar, alert dialog, slider.
4. Finish PR 148 (issue 169) so Firefox and WebKit gate every pull request before stage 5, and the
   release workflow (issue 168) before stage 4. Both are written so that a second developer can take
   them without the history.
5. Stages 3 and 4 can start beside the parity work: they touch helm, the docs app and the CLI, not
   the brain models. Find the cause of the `brain:test` failure in the release workflow first.
6. Stage 5 last, as one pull request.

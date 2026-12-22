# Handoff: spartan 2.0

State on 22 December 2026, 18:00 UTC, main at `e67a57d2`. This file is for a team that takes the 2.x work over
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

`pnpm parity --all` on main: 9,135 of 10,765 upstream tests covered (84.9%), Sonner not counted. At 12:00
UTC of the same day (main `75fbc421`) it was 9,102 of 10,765 (84.6%).

At 100% (28): accordion, avatar, button, carousel, checkbox, collapsible, command, composite, context
menu, drawer, field, input, input OTP, label, message scroller, pagination, progress, questionnaire,
radio group, resizable, separator, sheet, switch, tabs, textarea, toast, toggle group, toggle.

"With open work" is the count on the named pull request or branch. A count from a pull request was
measured on its merged tree; a count from a branch is the helper's report.

| Primitive              | Done / total on main | Open | With open work                      | Next                                                                                           |
| ---------------------- | -------------------- | ---- | ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| Autocomplete           | 149 / 150            | 1    |                                     | one test left; unassigned                                                                      |
| Slider                 | 449 / 451            | 2    |                                     | one focus test (`sld-177`) on `claude/helper36-slider-focus`; one orientation test, unassigned |
| Navigation menu        | 219 / 221            | 2    |                                     | unassigned (`ngnav-43` waits for the owner)                                                    |
| Dialog                 | 421 / 427            | 6    |                                     | `claude/helper35-engine-users` (outside press, step B onward)                                  |
| Tooltip                | 332 / 339            | 7    |                                     | `claude/helper35-engine-users`                                                                 |
| Hover card             | 190 / 198            | 8    |                                     | `claude/helper35-engine-users`, `claude/helper30-engine` (the `away` unit)                     |
| Menubar                | 42 / 44              | 2    |                                     | follows menu                                                                                   |
| Alert dialog           | 18 / 19              | 1    |                                     | follows dialog                                                                                 |
| Popover                | 383 / 403            | 20   |                                     | `claude/helper30-engine` (the `away` unit)                                                     |
| Scroll area            | 99 / 106             | 7    | 101 / 106 (PR 232)                  | PR 232; the five left are WebKit-only (PR 148, issue 169)                                      |
| Date picker + calendar | 778 / 1,036          | 258  | 924 / 1,035 (PR 189), 930 branch    | PR 189, then `claude/helper34-calendar` and `claude/helper37-calendars`                        |
| Select                 | 585 / 884            | 299  |                                     | PR 220 (round 9), then `claude/helper32-select`                                                |
| Menu                   | 689 / 1,086          | 397  | 595 / 791 of Base UI's menu, branch | the filterable menu on `claude/helper29-menu` (helper's own count, not gated)                  |
| Combobox               | 507 / 1,127          | 620  | 523 / 1,127 (PR 231)                | PR 231, then `claude/helper33-input-group`                                                     |

Dropdown menu has no inventory of its own: it is the menu with a button trigger and is scored under
menu (`libs/brain/menu-next/parity/specs.json`).

The CLI migration is on main (PR 183, and PR 206, which converts a 1.x select to the final
`select-next`). It is tested on one public 1.x app; two more are named by the owner and wait for his yes in the
migration helper's own session. Not
started: stage 3, the docs and "How it works" sections, stage 5. Migration rows are written with each
change (`libs/cli/src/generators/healthcheck/migrations/*.json`, shown on the "migrating to 2" docs
page).

`pnpm parity <name>` also prints `react-only` or `not applicable` traces that name no file and line
as evidence: tooltip 52, select 56, menu 57, dialog 41, hover card 18, drawer 15, popover 13 and
others. The check does not fail on it. Each needs its evidence or a test.

`PARITY.md` is generated and not committed (`.gitignore` lists it): `pnpm parity --map` writes it
locally, and CI prints it into the job summary of the `ratchet` job. A branch from before that change
still has the file: when a merge of main conflicts in it, `git rm PARITY.md`. Its "State" column is
written by hand in `tools/parity/roadmap.json` and is out of date (it still says "not started" for
select and combobox).

## Open pull requests

All are drafts. "Proof" is the browser run CI posts as a comment on the pull request.

| PR  | Branch                              | Content                                                                                                                             | State at 18:00 UTC                                                                                                                                                                                                                                                                                                         |
| --- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 234 | `claude/drawer-type-exports`        | drawer: two type exports of `drawer-next` (the swipe areas, the swipe driver)                                                       | `c81bf9a1f`; CI running                                                                                                                                                                                                                                                                                                    |
| 233 | `claude/zoned-invalid-date`         | calendar: `BrnZonedDateAdapter` returns an invalid date for an invalid date instead of throwing                                     | `eaeee8c77`; CI running                                                                                                                                                                                                                                                                                                    |
| 232 | `claude/scroll-area-capture`        | scroll area: `sa-87` and `sa-95`; 101 of 106                                                                                        | `04837ef3b`; CI running; the five open tests are WebKit-only (issue 169)                                                                                                                                                                                                                                                   |
| 231 | `claude/combobox-invalid`           | combobox: `aria-invalid` and `data-matches-spartan-invalid` on an invalid combobox, the root `id` on the control only; 523 of 1,127 | `c46fb7ed9`; CI running; held for the owner: the commit `cc21a8af1` adds the helm and story folders to `libs/brain/combobox/parity/specs.json` (question 4 below). If refused, `cc21a8af1`, `c46fb7ed9` and the baseline number (523 to 519) go together                                                                   |
| 227 | `claude/cli-menu-rewrite`           | CLI: rewrites a 1.x dropdown menu with one trigger and one template                                                                 | `5c765ba78`; CI green                                                                                                                                                                                                                                                                                                      |
| 226 | `claude/cli-combobox-names`         | CLI: reports the 1.x combobox names 2.0 does not have                                                                               | `4be7c13b1`; CI green                                                                                                                                                                                                                                                                                                      |
| 220 | `claude/select-round-9`             | select round 9                                                                                                                      | `1a083aedb`; CI running; review 10 says "explicit-state: fail" for one line that came in with PR 205 (a pen is given `release: 'pending'` by its type). It has no effect until select sends release events and is fixed in the release unit                                                                                |
| 189 | `claude/calendar-round-3`           | date picker and calendar rounds 3 and 4 on the form control outcome                                                                 | `efa36447b`, main merged in; CI running; reviews 15 and 16 "changes needed", 17 "pass", in the body. Merges with one known fault, named in the body: a date picker whose calendar has its own `timeZone` can submit the neighbouring day. The fix (a `timeZone` input on the date picker) is on `claude/helper34-calendar` |
| 148 | `claude/helper22-firefox-webkit-ci` | the 2.x suites in Firefox and WebKit, issue 140                                                                                     | red in Firefox and WebKit; do not merge; issue 169 is the to-do                                                                                                                                                                                                                                                            |
| 142 | `claude/hardening-1797616443`       | re-pin of four inventories to Base UI v1.10.0                                                                                       | open since 19 Dec; check against main                                                                                                                                                                                                                                                                                      |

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
1: drawer, toast, message scroller, questionnaire, composite and command at 100%), 183 (the CLI
migration holds on a real app), 192 (this file), 193 (menu round 6: popup `initialFocus`, shared indicator
presence), 194 (outside-press policy, scrollbar presses, tooltip reject-only), 195 (the `navsrc-8`
test without a hover), 196 (a form control settles with an outcome and can await its owner), 197
(drawer: cancelled pointer, unpressed move, upward resistance as Base UI), 198 (select round 8), 199
(this file), 200 (the drawer flick test states the time of each event), 201 (a cancelled swipe of the
swipe area is decided like a release), 202 (the 1.x select e2e test waits for the list to move), 204
(autocomplete suspends the engine for inline lists and announces equal values), 206 (the CLI converts
a 1.x select to the final `select-next`), 212 (this file), 203 (drawer: the four recorded drag
differences follow Base UI), 205 (a hovered popover stays open over its nested overlay; the trigger is
named; the press release), 210 (CLI: the popover parts stay off a 1.x combobox and autocomplete
content), 215 (the CLI tooltip template that must fail asserts its named error), 208 (the tooltip and
hover card delays are measured in the page), 211 (CLI: the select notes say where the markup and the
second placeholder go), 216 (the collapsible transition test steps the animation's clock itself), 219
(the 1.x date picker caret test is skipped), 218 (a hover card test watches in the page that the card
stays open), 217 (combobox round 7: reopening, anchor and wrapped parts), 209 (field: a validator that
throws no longer stops the form), 222 (CLI: says when a kept helm file makes its library incomplete),
207 (the filter model and its program move to `core`), 214 (the menu pointer reversal test controls
its own clock), 221 (two navigation menu timing tests no longer depend on a fast browser), 228 (CLI:
rewrites the 1.x tooltips whose bound text is surely a text), 225 (the hover card test watches the
nested cards for the whole wait), 213 (drawer: the swipe area follows Base UI, the dismiss threshold
is frozen at the press), 224 (a hover-opened popover stays when the pointer returns to an overlay in
it), 223 (the parity map out of git, screenshots end on a page at rest), 229 (CLI: the digest of a
helm copy is taken once in a health check run), 230 (the pointer reversal specs of the styled menus
run on a clock of their own).

The body of PR 148 starts with the running log of this work: every decision of the owner word for
word, by date. Its entries of 18 to 20 December are in `log-2026-12-18-to-20.md` in this directory.
This file is the summary; the log is the record.

## Work branches not yet in a pull request

Each is ahead of main and carries its own handoff file (`.agents/handoff/<name>.md` on that branch).

| Branch                                               | Unit                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `claude/helper29-menu`                               | the filterable menu, slice 1 (`brnMenuFilterProvider`, the owner chose that name). Two findings from the migration test to verify red-first: a dropdown label without a group throws in 2.0 while the migration row `part-label` says "Same name."; a menu trigger and a tooltip trigger on one element lose `aria-labelledby`                                                                                                                                                                                                                                                                                                                                  |
| `claude/helper30-program` + `claude/helper31-failed` | the joint `brnProgram` loop rule and form control `failed` outcome. Not ready: a comparison of about 11 million generated event sequences against main found two regressions (a change accepted after a handler disabled the control; an older form-written value beats a newer `[value]`). One more round is agreed. If a regression remains, split: `claude/helper30-program` at `b6ee4bb26` alone, `failed` as a second pull request. The simulation and its README are in `.agents/handoff/helper30-form-control-simulation/` on `claude/helper30-engine`. The approved `AGENTS.md` paragraph on a throwing command goes in as the last commit of this unit |
| `claude/helper30-engine`                             | next unit "the outer hover overlay closes only when the nested one has closed": new phase `away`, event `nested-closed`, context field `nestedOpen`. It applies only when the inner overlay was opened by hover (keeps the owner's `root-102` rule). Design agreed, no code yet                                                                                                                                                                                                                                                                                                                                                                                 |
| `claude/helper32-select`                             | the trigger rename unit failed four fresh reviews. Redesigned so the owner tells the popover of a rename at once (`ownerRenamed()`); one finding left (combobox still used the old way). Then `ngsel-28` (keys in a text field inside the popup stay there, recorded difference), the release unit (pen fix), the filterable select (`brnSelectFilterProvider`)                                                                                                                                                                                                                                                                                                 |
| `claude/helper33-input-group`                        | a helm input group for combobox-next and a story of an invalid combobox, on top of PR 231                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `claude/helper34-calendar`                           | on top of PR 189 at `a57a215c5`: `timeZone` on the date picker, the focus fix after a pick of a day of another month with `closeOnSelect`, page keys at the ends of an adapter, O9. Breaking: `BrnCalendarOwner` gains three required members, `BrnDatePickerOptions` requires `timeZone`. A pull request after 189 and 233                                                                                                                                                                                                                                                                                                                                     |
| `claude/helper35-engine-users`                       | outside press, item 1 and step A; the gate is rerunning after `brnSelectedValueOf` was shared between select-next and combobox-next (the ratchet's file-length count). Then `hlmBtn` on a 2.0 trigger (see open bugs), then the inline navigation menu dismissal                                                                                                                                                                                                                                                                                                                                                                                                |
| `claude/helper36-slider-focus`                       | `sld-177`: a blur inside the slider that leaves the thumbs validates the field (`focusScope: 'registered'`, already in form-control-next); with a migration row. Design agreed, not built                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `claude/helper37-calendars`                          | further calendar systems and the year dropdown on limited calendars (the owner chose: `yearsBefore` and `yearsAfter` apply and are cut at the supported years) at `228018b71`. A pull request after 189                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `claude/helper38-select-2-check`                     | the "Select 2.0" health check at `5c10b4a3e`. Needs PR 220 on main and one commit by the lead that adds the owner-approved third `DYNAMIC` entry                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `claude/helper34-caret-test`                         | at `9a436fb3d`: a fixed version of the skipped 1.x caret test, unused. The owner decides between the skip and it (question 3 below)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

The owner named two further public 1.x apps for the migration test (a public CMS and
`notbs-org/core`). The helper that runs the migration test needs the owner's yes typed in its own
session before it reads them.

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
4. Merge `origin/main` into the branch (no rebase, no force-push). `PARITY.md` is no longer in git: if
   the merge conflicts in it (the branch changed it, main deleted it), `git rm PARITY.md`. Finish the
   merge with `git commit --no-edit`.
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
  Fixed in PR 223: the explorer screenshots are masked with a frozen clock and those tests shoot at rest.
  A proof shows unrelated changes again only when `ci-proof/baseline/main` is older than main (question 5).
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

Decided by the lead on 22 December under the owner's standing rule (take the recommended option
unless it goes against explicit over implicit, Base UI and shadcn parity, or Angular). The owner
has seen each in the log and can reverse it:

- Two triggers of one select without an id throw; a migration row says to set an id on every trigger
  but one. No option restores 1.x.
- Popover behaviours: `behavior.use(source)` with a required `outsidePress` policy per component,
  `behavior.add(source)` without; a second `use` throws; the drawer is an add-on to the dialog. The
  policy receives `{ modal, cover }`: the setting the overlay opened with, and whether a backdrop is
  there now. An `'unnamed'` policy was added and removed again once nothing could produce it.
- The form control outcome has a separate `'destroyed'`. No component reads it differently from
  `'refused'` today; it stays because it says what happened.
- A member of a group with a form control of its own stays silent when the group's form fails; the
  disagreement is pinned by a test.
- `brnProgram`: a command that throws skips the rest of its own list, the queued events are still
  stepped, an event whose `update` throws changes nothing, and the error is thrown at the end
  (several as one `AggregateError`). A wider rule (the rest of the list runs too) was approved first
  and withdrawn after two reviews found submits after a failed write.
- The explicit-state check and the `-next` lint rules cover `core/src/helpers/brn-filter-program.ts`
  (PR 207).
- The tooltip and hover card "at once" bounds stay at 300 ms and the hover card's removal at 500 ms.
- `menu-316` (a trigger with an empty id): recorded difference, ours throws.

Decided by the owner on 22 December:

- The filter providers are named `brnMenuFilterProvider` and `brnSelectFilterProvider`.
- The noise plan (`PARITY.md` out of git, the explorer screenshots masked, carousel and `btn-2` at
  rest) goes in as separate commits in one pull request (223, merged).
- The year dropdown on a calendar with limited years: `yearsBefore` and `yearsAfter` apply, cut at the
  supported years.
- Second real apps for the migration test are approved: a public CMS and `notbs-org/core`. The helper
  that runs the migration test needs the owner's yes typed in its own session before it reads them.
- A third `DYNAMIC` entry for the "Select 2.0" check is approved.
- The 1.x caret e2e test is skipped ("skip the test"), because it tests code that goes away.
- The members added to the calendar adapter are optional (question 16: A).
- An `AGENTS.md` paragraph on a command that throws inside `brnProgram` is approved (17: A).
- Scroll area reads `hasPointerCapture` at press time and sends it into the model as an event (18: B,
  "explicit explicit explicit").
- The animation test asserts that no reference to the finished animation is kept (19: B).
- Keys pressed in a text field inside the select popup stay in the field, a recorded difference from
  Base UI (20: B).

## Open questions for whoever decides

Numbered for this file. The recommended option is marked.

- 1: `AGENTS.md` line 81 says a rewrite "is scored in `PARITY.md`", which is no longer committed. A
  (recommended): change it to "is scored by `pnpm parity` (the map of all primitives is
  `pnpm parity --map`, which CI prints in the job summary; it is not committed)". B: leave it.
- 2: the CLI test `tooltip-2-rewrite.spec.ts`, case "the same on an input group button", says the
  tooltip fix must leave `<button hlmInputGroupButton hlmTooltip="Save" [disabled]="off">` alone. A
  browser check showed the rewrite is safe there. A (recommended): change the test and rewrite those
  too. B: keep it.
- 3: the 1.x caret test. A (recommended): keep the skip. B: use the fixed test on
  `claude/helper34-caret-test`.
- 4: the combobox `parity/specs.json` lists the helm and story folders as select's does (PR 231). A
  (recommended): accept. B: refuse.
- 5: CI cancels a running build of main when a newer merge arrives, so the reference screenshots
  (`ci-proof/baseline/main`) went stale for five hours on 22 December and every proof showed about 36
  unrelated changes. A (recommended): let main builds finish. B: space out merges by hand.
- 6: a hover-opened menu with an open hover-opened submenu, pointer away. A (recommended): it stays
  open as Base UI (`menu/positioner/MenuPositioner.mjs:100-103`), which changes one assertion in
  `brn-menu-nested-return.spec.ts`. B: it closes as today.
- 7: `tools/parity/roadmap.json:260` (the scroll area note) is out of date. A (recommended): correct
  the text. B: leave it.

Older, still open:

- `sel-273`, `sel-274`: which layer these select tests belong to. `sel-313`: a difference to record
  or to build.
- The toast placement tests for which no scenario can be set up (the list is in the handoff file of
  `claude/helper22-firefox-webkit-ci`).
- `rrp-api-17`, `rdo-7`, `av-5`: Firefox and WebKit results in the handoff file of
  `claude/helper22-firefox-webkit-ci`.
- `ngnav-43` in navigation menu and `menu-402`: left untouched on purpose, the owner decides.
- `ngmenu-233`: whether the port may focus the trigger later than it does now (engine handoff file).
- The trigger input `disabled` on tooltip, hover card and context menu collides with the host's own
  `disabled`. Proposed: a component-named input (`tooltipDisabled`).
- The Hijri table differs from `Intl` in 740 of 1,896 months, the Jalali adapter in 33 years from
  2124 on. Wanted as upstream, or as `Intl`.
- Date picker: shadcn's muted placeholder has a contrast of 4.34:1 on the open trigger.
- Select: with `[modal]="false"` a click on the label of an open select closes it and opens it
  again, as Base UI does by its code. Keeping it closed needs an engine change.
- Navigation menu: a pointer that stops on the next trigger within about 40 ms stays on the old
  panel until it moves again (the list ignores pointer events during the aim wait). Base UI has the
  same lock by its code; not run there. Keep, or re-read the element under the pointer when the lock
  lifts.
- Engine, known and open: after a suspension a popover whose trigger was removed reopens at the old
  trigger; with several triggers a reopen jumps to the first.

## Open bugs

- 1.x select, `apps/ui-e2e/src/select/select.manual.spec.ts:184` "should be scrollable": the browser
  applied a wheel late, twice in CI. The test waits for the list to move since PR 202.
- `navsrc-8` and `nav-127` (navigation menu) and `drawer-next.spec.ts:151` (drawer flick) depend on
  the time between pointer steps. `navsrc-8` is fixed in PR 195; `nav-127` is assigned; the drawer
  flick test states the time of each event since PR 200.
- `brnProgram` no longer drops the events that wait when a command or an `update` throws. The commands behind
  the one that throws are still skipped, so a form control can still stay in `announcing` (next point).
- Waiting states that never end after a failure, found by reading every command list. O1 to O5 and
  O9 (a failed form write never answers: a toggle or checkbox in a group bound to a form stays dead,
  a control stops reporting to its field, combobox text no longer follows the value, calendar focus
  does not move) are being fixed on `claude/helper31-failed` and `claude/helper34-calendar`. Open,
  not assigned: O6 (accordion: later items hang when a view throws while it is created), O7 (tabs:
  the change is not announced), O8 (collapsible, radio, select indicator), O10 (select swallows one
  virtual click after a failed Enter), O11 (lost `resized` outputs, raw text in an OTP slot, an old
  field message, a lost `touched`). File and line of each:
  `.agents/handoff/helper30-engine-reviews/program-command-lists-b6ee4bb26.txt` on
  `claude/helper30-engine`.
- Possible, read from the code and not reproduced: popup content that closes its popover
  synchronously in `ngOnInit` leaves the closed overlay in the tree, where it takes Escape from the
  overlay below.
- On helper machines a long vitest run sometimes loses its browser page late in the run (never in
  CI). The page process collects open files during a run; the lead is that it reaches its limit.
  Not proven yet.
- WebKit, cold run: a toast ignores the second press once. Frames kept in PR 148.
- Firefox: `drw-223`, `rrp-api-17` (a panel reports 99.9999984741211 instead of 100). WebKit:
  `drw-201`, `pc-4`.
- Combobox review note: a stale pick can be applied after the list changed. Recorded, not fixed.
- `hlmBtn` on the same element as a 2.0 trigger: both write `disabled`, `data-disabled` and
  `tabindex`. The directive listed last in the component's `imports` wins, so a disabled combobox or
  select trigger can look enabled. Seen with helm/button and helm/button-next. Not yet tested on
  popover, dialog, menu and tooltip triggers. Assigned (the owner of
  `claude/helper35-engine-users`), design first.
- `hlm-calendar` throws for an invalid Date in `value`, `month`, `defaultFocusedDate` or `min`, also
  without a time zone (`hlm-calendar.formats.ts:117`). What it shows instead needs a decision.
- A date picker whose calendar has its own `timeZone` can submit the neighbouring day (in PR 189;
  fixed on `claude/helper34-calendar`).
- An outer hover popup closes while a hover-opened nested one is open when the close delay is 0 and
  there is a gap, and a hover card closes its nested card with a longer delay. Red on main; the
  `away` unit on `claude/helper30-engine` is the fix.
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

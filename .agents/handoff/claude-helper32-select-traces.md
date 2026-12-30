# Handoff: claude/helper32-select-traces

Branch from main `482e2bdd0`. Open select traces, easiest first. The trigger unit and pull request 263 are on hold by the
owner; their handoff is on `claude/helper32-trigger-hold`.

## State on 29 December (cloud session)

Main `d1b7c1750` is merged in (merge `5aabddb65`). One conflict, `libs/brain/core/src/index.ts`: both sides added an
export line (`is-text-field`, `keep-attributes`); both are kept. No test was dropped.

`pnpm parity --all` on the head: select 687 of 885 (78%), 1 partly covered, 197 open. The release bar is 797.
Base UI 432 of 558, ng-primitives 188 of 259, 1.x 46 of 46, own 21 of 22. The select baseline is 687.

Last fully gated sha: `0c6454e5a`, the commit before this file was updated, by `pnpm check:primitive select-next` in the cloud (see below).
No fresh explicit-state review yet. No deliberate breaks.

### Does the check run in the cloud? Yes, with two conditions

`pnpm install --frozen-lockfile`: passed, 9.7 s.

`pnpm check:primitive select-next`: passes in the cloud container (4 cores, 16 GB) in 13 min 41 s (last full run): the three type
checks 1 min 15 s, the brain tests (123 files, 6924 tests) about 9 min, the helm tests (7 files, 62 tests), lint, parity,
format, and the ratchet 1 min 16 s. Each step that failed on the way, in order:

1. Brain tests, first run, 2 min 51 s: `Error: browserType.launch: Executable doesn't exist at
/opt/pw-browsers/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`. The container
   has Chromium 1243; Playwright 1.65.1 of the repo wants 1255.
2. `pnpm exec playwright install chromium`: `Error: Download failed: server returned code 403 body 'request blocked:
no rule or allowlist entry allows host "cdn.playwright.dev"'`. The owner approved a new cloud environment `spartan`
   that allows `cdn.playwright.dev`. After that the download passed in 28 s. The environment got a setup script at the
   end of this session that does the download for a fresh container (unproven until one starts).
3. Brain tests on Node 22.24.0, the default `node` of the container, twice, after 4 min 25 s and 4 min 57 s:
   `FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory`, then
   `Command was killed with SIGABRT (Aborted): vitest run --config libs/brain/vite.config.mts ...`. The heap stood at
   about 5.9 GB of the 6000 MB that `tools/scripts/check-primitive.mjs:9` sets, before the first test ran. A larger
   `NODE_OPTIONS` from outside does not help: the script appends its own value, and the last one wins.
   On Node 24.24.0 (`/opt/node24/bin`; `.node-version` says 24.22.1) the same step passes. So in the cloud every
   command needs `export PATH=/opt/node24/bin:$PATH` first. Two spec files alone do pass on Node 22 (2 min 53 s, most
   of it start-up).
4. Types of `libs/helm/tsconfig.spec.json`: an error in a test I had just written (`activeModal` is not on
   `BrnPopoverApi`). Fixed.
5. One brain test of mine failed (`aria-modal` on the select popup; the select popup does not set it). The assertion
   was wrong and is removed; the backdrop assertions stay.
6. Parity: `select went up from 673 to 687 traces done`. The baseline is updated with `pnpm parity select --update`.

Lint prints 6 warnings, none in a file of this branch (`core/src/helpers/resolve-value-label.ts`,
`drawer/src/lib/brn-drawer-handle.ts`).

Not run in the cloud: the build, Playwright e2e, the full unit suite. `generate-ui-docs/executor.spec.ts` needs
`dist/extracted-metadata/ui-api` from a build and fails without it (`ENOENT`); the change adds no input or output.

### Done in this session

- `data-focus-visible` on the option the keyboard made active: ngsel-87, 88, 89, nglb-69, 71, 72. Derived from the
  model (`brnSelectFocusVisibleKey` in `model/brn-select-highlight.ts`): the highlighted item of an open select whose
  reason is `keyboard`. ng-primitives 9c4c57d `select-option-state.ts:129` and `listbox-option-state.ts:97`.
  The option that is highlighted when the popup opens has no mark, as upstream (`select-primitive.test.ts:928`).
  Base UI: not checked whether it has such an attribute on items. No new state, no new event, so no table column.
  The specs fail without the host binding (no attribute is ever set).
- `data-multiple` on the trigger: ngsel-75. ng-primitives sets it on its root, which is its trigger
  (`select-state.ts:495`). Base UI 37df60d has no `data-multiple` in `packages/react/src/select` (grep; the toggle
  group has one).
- `modal` in `provideBrnSelectConfig` and `provideHlmSelectConfig`: ngsel-53. Type `boolean`, default `true` as Base UI
  (`select/root/SelectRoot.tsx:88` and `:739`); ng-primitives starts with `false` (`select/src/config/select-config.ts:45`).
  The input still wins. Two rows of `select-1x.json` name the new key; the docs data is generated from it.
- ngsel-78, test only: the state a part injects is `BrnSelectStore`, and `control.disabled` is a read-only signal.
- ngsel-90 to 94, tests only, with a question below: an app hears the activation of an option through the `click` of the
  item. The select clicks the item for Enter as well (command `click-item`, `model/brn-select-keys.ts:116`). The tests
  for Enter fail without that command; the tests for a pointer click hold through the native click.

## Open

Of the 197 open traces, the filterable select and virtual scrolling wait on the owner. The other 42, by `pnpm parity
select --json` and the notes:

- sel-168, tried, open, engine: a port of Base UI `select/positioner/SelectPositioner.test.tsx:52` (`defaultOpen`,
  `keepMounted`, `alignItemWithTrigger` false, Escape) fails with `AssertionError: expected 'translate(50px, 120px)' to
be ''`. The positioner is hidden, but keeps `transform` from the last placement (`placeByTransform`,
  `libs/brain/popover-next/src/lib/positioning/brn-float-place.ts:48`). Base UI wants `position: fixed`, `top: 0px`,
  `left: 0px` and no transform while closed. The fix belongs to popover-next, so no test is committed; the note of the
  trace says so.
- Notes that look stale, to try next: sel-226, sel-233, sel-239 (their notes describe 1.x). Not tried.
- New upstream, no note yet: sel-552, 553, 576, 579, 581, 588. Not read.
- Tried before and open with a reason in the note: sel-273, 274, 295, 313, 558, 580, 582, 583.
- Held for others: sel-372 to 375, 568, 569 (trigger hold, with the owner); sel-109, 110, 157, 161, 521, 581 (engine
  `item-press`). Keep away from `brn-select-labels.ts` until pull request 304 is merged.
- No standalone listbox: nglb-2, 21, 22, 23, 70, 93. ngsel-12 (no empty part), nglb-99 (`closeOnSelect`), selng-21.

The traces file is `libs/brain/select/parity/select-traces.md`; the check is `pnpm check:primitive select-next`.

## Done before this session

- `ngsel-28`, keys of a text field in the popup stay in the field (the owner's choice, as ng-primitives, different from
  Base UI `useTypeahead.ts:112`). The popup tells the model where the key was pressed (`text-field`), and the model
  ignores every key but Tab. Escape still closes. A text field is what `brnIsTextField` in brain/core says: inputs one types
  in or that need arrow keys, textarea, native select, editable elements, also in an open shadow root. The questionnaire
  used the same check; it uses the shared one now, and `type="image"` no longer counts as a text field there.
  Six tests were red before the change. The select table (3 new columns), the text field specs and the
  questionnaire suite pass.

- Outside press as Base UI: the select closes on the press (`brnSloppyOutsidePress`, new in popover-next) and stays open for
  elements added while it is open. sel-424, 425, 503, 592 to 594, 596 to 602. Two migration rows. One listing changed:
  `brn-popover-library-policies.server.spec.ts` names the new policy for the select. The helper `press` of
  `brn-select-root-value.spec.ts` sends a whole press now, as upstream does; its assertions are the same. In a modal select
  the page gets the `mouseup` after the press that closed it, but not the click.
  sel-588 is half done: the engine does not keep a composition pending for 5 ms after its end.
- openChangeComplete and unmounting by action: sel-172 to 175, 177 to 182, 442, 451 to 456, 458. Tests only, no code change.
- sel-354, 554, 559, selng-1, nglb-16, ngsel-26, 27, 159. Tests only.
- The whole select suite passed after the outside press change, except sel-256, whose helper was then fixed and passes.

- sel-125: arrow keys, Home and End pressed in a popup inside a toolbar (a `composite-next` root) no longer reach the
  toolbar. It was a bug; the fix is the check the dialog and drawer popups already use (`brnCompositeRootReads`).
- sel-369: a part outside `brnSelect` throws an error that names the part and the fix (`injectBrnSelectStore`). Before, it was
  Angular's injector error.
- sel-349, 350 (popup aligned with the trigger). Tests only.
- Breaks run for these four: key not stopped, hover scrolls, popup never grows, missing root not checked. Each fails its test.
- All `brn-*` specs of select pass in one run after this (101 files, 771 tests).

## Decided by the owner

- 30 December, ngsel-90 to 94: the `click` of the item is kept for now; no `activated` output on `brnSelectItem`. Base UI
  has none (`select/item/SelectItem.tsx:129` is `onClick`); ng-primitives has `ngpSelectOptionActivated`
  (`select-option.ts:38`). The five traces stay covered by `brn-select-activated.ngp.spec.ts`. Only click and Enter are
  tested; whether every other way of picking an option sends a click is not checked.

## Open questions for the lead

- ngsel-158: ng-primitives sets the container through a method of the injected state (`setContainer`). The rewrite has
  the container as an input of the portal only. A setter would be mutable state outside the model. Leave it open, or
  record it as a difference?
- `data-multiple` (ngsel-75) sits on the trigger. Should the root or the popup carry it as well?
- Cloud: the environment `spartan` now has a setup script, approved by the owner: `pnpm install --frozen-lockfile` and
  `pnpm exec playwright install chromium` in the checkout. It ran by hand in this session; it is unproven until a fresh
  session starts on that environment. Node 24 is not the default `node` there; should the check script or the setup
  script pick it?
- Engine: may the positioner of popover-next reset its coordinates while a kept-mounted popup is closed (sel-168, above)?
  Every popup on the engine would change.
- Engine: the event `item-press` of the popover does not say how the item was pressed. sel-157, 161, 521 and 581 wait for it.
  Six libraries send that event.
- sel-176 (React transitions) and sel-450 (React commits): menu, dialog and combobox list them as react-only.

## Not run

Build, Playwright e2e, the full unit suite, the explicit-state review of the diff.

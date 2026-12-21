# Handoff: select-next (helper27, branch `claude/helper27-select`)

This file records the state of the select work for whoever continues it. `pnpm parity select`
(and `--report`) is the authoritative list of open traces; this file explains why they are open.

## Scope

- Work in `libs/brain/select-next/**`, `libs/helm/select-next/**`, `libs/brain/select/parity/**`,
  `PARITY.md`, and the select-next e2e (`apps/ui-e2e/src/select-next`).
- Stay off:
  - `libs/brain/select-next/src/lib/brn-select-inputs.ts` and `brn-select-members.ts`. Another unit
    is building one shared hidden input and members factory in form-control-next and will wire select
    to it.
  - traces sel-508, sel-509 and sel-510, which belong to that unit.
  - `libs/brain/popover-next` (the engine): report engine gaps, do not patch them.
  - `form-control-next` behaviour, except a change the lead approved as an isolated unit.
  - the 1.x select and its tests, and `libs/cli` (only the migration json
    `libs/cli/src/generators/healthcheck/migrations/select-1x.json` was allowed, for migration rows).
- Tests-only spec files were allowed in form-control-next and field-next for sel-273/274.

## Shas

- Last fully gated sha: `ef4ef624`. Main 263b506c (select round 5, which holds `4ffc9e43`) is NOT
  merged into this branch yet; merge it first.
  - Checks at `ef4ef624`, all passing: lint, `nx format:check --base=origin/main`, typecheck,
    `nx build brain --skip-nx-cache`, ratchet, `parity --all --check`, `parity --map --check`,
    commitlint, the fence and ratchet node tests, the eslint-rules vitest (384), `nx test tools`.
  - Vitest at `ef4ef624`: select-next 4573, combobox-next 2060, autocomplete-next 1459,
    form-control-next + field-next 6623, helm select-next 36. The other governor libraries were run
    at `81052cf0`: checkbox + radio-group 1540, input-otp + slider 1785, toggle + toggle-group +
    pagination 535.
  - Explicit-state review of c2a9c10b..ef4ef624: pass, with the notes below.
- Commits after the gated sha:
  - `bad6e33f` `chore: wip` the three-kind initial rule in select-next (see Unfinished item 1).
    Not gated.
  - the commit that updates this file, and a `chore: wip` lint fix for `bad6e33f` (the spec hosts
    inline their templates instead of a `${...}` template literal, and the freeze switch moved into a
    helper); the eight initial-value tests pass after it and typecheck is clean.
- The head sha is whatever `git log -1 origin/claude/helper27-select` shows.

## What the commits up to the gated sha hold (since select round 4, PR 162 = d24739a3)

- Ported: sel-506, sel-507 (hidden input type), sel-607 (portal container change), sel-575
  (keepMounted close type), sel-566 and sel-567 (equal-value pick emits). Select parity 557 of 884.
- Recorded engine findings: sel-521, 579, 580, 581, 582, 583. sel-609/610/611 react-only (owner).
- `8a8f6366`: required `equalProposal: 'refused' | 'announced'` in `BrnFormControlOptions` and the
  model context; select and combobox `'announced'`, every other provider `'refused'`.
- `9cbc31c9`: the canceled and governed drain cases, the named column override `columnContext`, and
  the shared pagination / toggle-group constants no longer set `equalProposal` (every provider does).
- `8fd7c5ba`: select test pinning that an autofill equal to the current value emits `valueChange`.
- `81052cf0` + `318027de`: form-control-next tells the governor the source of a relayed value
  (`relay-value.source`, `valueChanged(value, source)`, `'written' | 'proposed'`) and the first value a
  form writes (state `formWrite: awaited | seen`, command `relay-form-written`, required governor
  method `formWritten(value)`; 11 governors, no-ops except select). `318027de` keeps the select store
  under 300 lines. helper28 must take both commits together.

## Unfinished, with the next concrete step

1. The three-kind initial rule (`bad6e33f`, wip). Approved design and conditions, as received:
   - "three-kind rule approved (unknown | written | known). Not (a): an ngModel select whose fallback
     is null is a bug for every template-driven user. Not (b): timing."
   - "`initial` union without optional fields, exhaustive switches; the new rows
     closed/written-initial and open/written-initial get a cell for every column; value-changed gets
     its source variants as explicit columns."
   - "Tests: the three approved ones (ngModel 'b' -> fallback 'b'; ngModel null, pick c, pick d,
     remove d -> null; no-form through capture-initial) plus reactive forms (one sync write) and the
     freeze: a form write AFTER the first user pick does not move the initial value. Mutation proof for
     the freeze and for "written replaces written"."
   - "The Base UI difference (a programmatic form write before the first pick moves the initial
     value; SelectRoot.tsx:148 initialValueRef keeps the mount value) is written as a
     recorded-difference TEST in the usual pattern (upstream scenario, asserts what ours does,
     difference + upstream file:line in the note), not only prose. No trace is reclassified for it."
   - "Does form.reset() count as a 'written' value-changed? State what happens after reset (before
     and after a pick) in a test either way; if it moves a 'known' initial, stop and ask."
   - "Own commits, select-next only."
   - The rule as built: under a form owner, `form-written` and every `value-changed` with source
     `'written'` set or replace a `written` initial; the first `'proposed'` value-changed freezes it to
     `known` (an unknown initial freezes to the value held before the pick). With no form owner,
     `created` -> command `capture-initial` (run after the first render) -> `initialised` -> `known`.
   - State of `bad6e33f`: all eight tests in `brn-select-initial-value-forms.spec.ts` pass (the three
     approved, reactive forms, the freeze, the recorded difference, reset() before a pick moves a
     written initial to null, reset() after a pick leaves the known initial alone). Mutation proofs
     run: freeze (2 fail), written replaces written (4 fail).
   - Next steps: a mutation proof for the no-form test (ignore `initialised`); run the full
     select-next suite, lint, the ratchet and the whole gate; a fresh explicit-state review; then
     split the wip commit into its own commits if the lead wants (the run-dom move is a separate
     refactor) and report.
2. Review note 1 (approved): the steps that change the value return their source
   (`brnChangeAnnounced` / `brnChangeGoverned` and the write steps); the separate switch over event
   types in `model/brn-form-control-source.ts` goes. One isolated form-control-next commit; the table
   output must not change (prove it with a cell-by-cell compare).
3. Review note 3 (approved): split `brn-select-store.ts` by responsibility (the governor members are
   a natural file) instead of squeezing; own commit, no behaviour change. Order: 1, then 2, then 3.
4. The seven components still `'refused'` without a check against Base UI (each owner checks):
   toggle-group `toggle-group/ToggleGroup.tsx`, checkbox-group `checkbox-group/CheckboxGroup.tsx`,
   slider `slider/root/SliderRoot.tsx`, autocomplete `autocomplete/root/AutocompleteRoot.tsx`,
   calendar (no Base UI component; ng-primitives date picker), pagination (no Base UI component;
   ng-primitives pagination), input-otp `otp-field/root/OTPFieldRoot.tsx`.
5. The remaining Base UI select gaps (sel-576 finalFocus to the first tabbable inside a non-focusable
   target, and the plain-work list from `pnpm parity select --report`), then the ng-primitives traces
   (`ngsel-*`, `nglb-*`).
6. Proposal 8 (low priority): make sel-153 "ignores a pinch-zoomed visual viewport outside WebKit"
   test the same thing in all three browsers, one commit with before/after.

## Red tests

None known at `ef4ef624`. At `bad6e33f` no test is known to fail, but the full select-next suite
has not run there.

## Open review notes

- From the review of c2a9c10b..ef4ef624: note 1 and note 3 are Unfinished items 2 and 3; note 2 (no
  governor uses `formWritten` / `source` yet) resolves with item 1.
- The "popup shown" helper (`brn-select-trigger.ts:97-99` derives it as `isOpen() || endingStyle()`):
  an engine item on the engine unit's list. Leave the select code as it is.

## Engine findings (traces stay open)

- sel-521, sel-581: a mouse click on an item closes with close type `''` instead of `'mouse'`.
  - The engine's `item-press` event has no press field (`libs/brain/popover-next/src/lib/model/brn-popover-model.ts:186`).
  - `brn-popover-close-type.ts:27` maps `item-press` to `null`.
- sel-579, sel-580: final focus returns through `focus()` with no options
  (`libs/brain/popover-next/src/lib/brn-popover-focus-mover.ts:183`, `:187`). So there is no
  `preventScroll: true` and no `focusVisible` after a keyboard close.
- sel-582, sel-583: when the focused element inside the popup is removed, focus falls to the body.
  - Base UI's select uses `restoreFocus: 'tabbable'` (`SelectPopup.test.tsx:1926`).
  - The engine's focus keeper (`brn-popover-focus-keeper.ts`) only recovers to the popup.
- sel-503: an outside click does not reach the page even with the select non-modal.
- sel-596: an element added to the page while open closes the popup on click.
- sel-598, sel-600: a modal select does not close on an outside touch drag.
- sel-558: focus returns at the start of the close.
- sel-161: `item-press` gives no instant (`brn-popover-press-instant.ts`), so a keyboard press on an
  item closes without the `click` instant.

## Decisions given (wording as received)

- sel-609, sel-610, sel-611: "mark them React-only, as you did for menu-788/789/791, with the
  upstream file and line recorded". Done.
- Proposal 11 (focus model): migration row only, no config option. old-sel-1, old-sel-19 and
  old-sel-24 are breaking `select-1x:focus-model`.
- Equal-value pick: Base UI wins, select and combobox emit. The design note was approved "as
  written": `equalProposal: 'refused' | 'announced'`, required, in options and context; existing
  cells unchanged.
- sel-273, sel-274: "do not move their layer; they stay open". With the owner. Their model tests
  exist:
  - `libs/brain/form-control-next/src/lib/model/brn-form-control-disabled-focus.spec.ts` carries
    `[sel-273]`.
  - `libs/brain/field-next/src/lib/model/brn-field-focus-without-blur.spec.ts` carries `fld-27`/`fld-30`.
- sel-313: with the owner as a difference. Base UI keeps the positioner mounted after the first open
  (`SelectPositioner.tsx:118`, `keepMounted: true`); our items unmount on close.

## Open select traces by blocker

- Engine: sel-161, 503, 521, 558, 579, 580, 581, 582, 583, 596, 598, 600.
- Shared hidden input (helper28): sel-508, 509, 510.
- Owner: sel-273, 274 (layer), sel-313 (mounted items).
- Plain work: the rest. `pnpm parity select --report` lists them; most are ng-primitives (`ngsel-*`,
  `nglb-*`) and the early Base UI root/trigger traces.

## Gotchas

- `libs/brain/src/test-setup.ts` sets `animation: none !important`: a spec style that needs an
  animation must use `!important`.
- Never run two vitest or Playwright runs at once. A run that ends with "Browser connection was
  closed" is incomplete: run it again per library.
- The transition tables are generated: dump `outcomeOf` for every row and column with a temporary
  spec that writes a json file through `commands.writeFile`, insert the cells, run prettier, then
  delete the dump spec. Only the new row or column may differ.
- Mutation proofs: copy the file aside and copy it back. Do not use `git checkout` while other work
  is uncommitted.
- The e2e clock in `apps/ui-e2e/src/select-next/select-next.spec.ts` is installed and paused at fixed
  dates; `afterEach` moves the mouse to 0,0 and resumes the clock before the final screenshot.
- After merging main, run `pnpm parity --all --update` and `pnpm parity --map`. Resolve a `PARITY.md`
  conflict by taking main's copy and regenerating.
- The pre-commit hook regenerates CLI templates; leave those out of commits.
- `pnpm nx test tools` holds a docs snapshot. Run `pnpm update-ui-docs-snapshot` when an input is added.
- ngModel writes twice: `setUpControl` writes the still-empty FormControl value (`null`)
  synchronously (`node_modules/@angular/forms/fesm2022/forms.mjs:1637`), and `NgModel._updateValue`
  sets the model value in a resolved promise after the first render (`forms.mjs:2446-2452`). So "the
  first form write" is not the model value; that is why the initial rule follows written values
  until the first pick.
- A test host whose value must change from the test should hold it in a signal: setting a plain field
  and calling `fixture.changeDetectorRef.markForCheck()` does not reach an OnPush host.
- A command chain ending in `| tail` hides the exit code: the ratchet once failed unnoticed that way.

# Handoff: select-next (helper32, branch `claude/helper32-select`)

Continues helper27 (`claude/helper27-select`, head 1fb2dbcb).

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

- Last fully gated sha: `4aa73f6a` (select round 6), on main 6d31fa79. Every check passed. Vitest:
  select-next 5927, form-control-next 2837, field-next 3786, combobox-next 2060, autocomplete-next 1459,
  checkbox + radio-group + switch 1739, input-otp + slider 1785, toggle + toggle-group + pagination 535,
  calendar-next 3119, the helm libraries of all of them 564. Explicit-state review: pass.
- Main 6d31fa79 is merged (55b75fb5).
- Commits of round 6, after `ef4ef624`:
  - `bad6e33f`, `1fb2dbcb` `chore: wip`: the initial value of the select under a form.
  - `4c103041`: the cells of the new columns and rows in column order, the recorded difference in the
    note of sel-296.
  - `942ffaeb`: fourth kind `captured`; `ngModel` inside a `<form>` binds after the first render.
  - `64abd455`: what Base UI does for an autofill and for the reset of a removed item.
  - `4874c0fe`: the initial value keeps its shape (single or multiple) across a mode change.
  - `924fd645`, `4aa73f6a`: `created` is sent from `BrnSelect.ngOnInit`; from the store's constructor it threw when
    `aligned()` was read before a part existed.
- Select round 7, after round 6 (pull request 174, merged), on main c573d230. Gated at `7daec1be`: every
  static check and every suite passed. The four review texts, unedited, are in `helper32-reviews/`.
  - form-control-next: the steps return the source of a value (kept, written, proposed), a settings change names its
    kind. Output identical to main in 14,144 table cells and 749,632 runs of one and two events.
  - `BrnSelectGovernor` split out of the store; `forceInvalid` on the root; content in `brn-select-value` and
    `hlm-select-value`; the highlight stays while the popup closes; an opening is reported with the reason `none`.
  - Equal-value specs in six libraries; the second-writer case pinned (owner decision: keep).
  - `select-1x.json` is a full map: every 1.x selector, input, output and export has a row.
  - A click dispatched on the item of a drag (sel-109) was built and taken out: with a real mouse it closed a popover
    around the select. `brn-select-drag-in-popover.spec.ts` guards that. It waits for the engine.
- Round 8, after round 7 (pull request 188, merged). Gated at `b8a603ed`: every static check and every
  suite passed. Reviews 5 to 7 are in `helper32-reviews/`.
  - Tests: a one-way `[value]` stays bound; sel-352 as a recorded difference (its own commit, the owner may reverse
    it); sel-353, 213, 214, 219.
  - Labels (sel-286, 288, 289): the trigger registers its own id with the field (`labelTarget: false` on the root); a
    click no press of the trigger began opens the select (`triggerPress` in the model).
  - `BrnSelectValueBase` is the value part; `BrnSelectValue` and `HlmSelectValue` both host it, so text written straight
    into the helm element is measured.
  - Open for the owner: a label click on an open non-modal select closes it and opens it again, as Base UI does.
  - Left from review 7: rename triggers from the popover's registry, not a content query (`brn-select.ts:150`; the
    combobox has the same gap, so an engine request); cancel the next-press listener once the click came; two value
    parts share one slot.
- Round 8 is on main (pull request 198). After it, not yet reviewed: `11917fc3` (selng-22, a controlled sel-353, the
  event `next-press-began`) and the form value in the one-way test. They go with the next unit.
- `claude/helper32-select-wheel-test` (`dc0ce8fa`): the 1.x wheel test waits for the list to move. For the lead.
- Round 9, on main 13e884fc: 43 ng-primitives traces that need neither the filter nor virtual scrolling
  (`*.ngp.spec.ts`), parity 629 of 885; the id of the root is on the trigger alone; five corrected migration rows and a
  new one (`root-id`). Reviews 8 to 18 are in `helper32-reviews/`. Open from
  review 9: no server-rendering test for the root id; `[attr.id]` on the root is not the `id` input. Left open on purpose: a text field in the popup loses its
  keys to the typeahead, as in Base UI (ngsel-28).
- Next, each waits for something on main:
  1. Release events of the select trigger (sel-372 to 375, 568, 569, then 109, 110).
     Built, not gated: the rename of triggers by their owner. The root calls `popover.owner().ownerRenamed()`, which
     renames all triggers and tells the popover at once, so removals and replacements in the same pass end as they do
     without a rename. Reviews 12 to 14 are about an earlier form that reported at the end of the pass. Two triggers with one id throw (row `two-triggers-id`).
     Combobox already renames its trigger this way when the input moves into the popup. Helper33 adds the changed root
     id: the call in its root and `ownerRenamed` of its input.
     Autocomplete has the same gap: its input, trigger and clear button keep the old id when the root id changes.
     Open, older than this unit, in helper30's queue: `ownerRenamed()` reports one trigger, the owner of an open or
     closing popover or the removed one it remembers. Not reported: a rename while closed or suspended, `fallback` and
     a waiting request, and a trigger that renames ITSELF while closing or while the popup is open without a trigger. It needs one event with all pairs.
     Open, older: when a list that reuses its elements scrolls back up, the open row gets a `payload-changed` with the
     payload of another row, because a trigger reports its payload before its new id (review 17, finding 1).
     Open, older: of two triggers with one id only the later one is found by it. A popup opened from the first sits at
     the second, and the first is not found again when the second changes its id or goes. Select refuses such ids.
     Intended: a trigger that takes the id of the open one before that one is removed takes the popup.
     Not documented, a guess of helper30 and me: the scroll listener of `scrollBehavior: 'close'` waits one frame so
     that scrolling caused by the opening does not close the popup. `brn-select-scroll-close.spec.ts` pins the frame.
  2. Filterable select (sel-1 to 75, 552, 553), after helper29 moves filter-next's model to core/pure (32e6e725).
     Agreed with helper29: one `focus` union, `roving` or `virtual` (nests `BrnFilterLive`), fixed by the root
     directive `brnSelectFilterProvider` (the owner's name, passed on by the lead on 22 December); filter events arrive as one wrapped event; the select
     keeps its own entries and derives the filter's item and lifecycle events. I add `item-pressed` to the filter
     model. Inputs are `query`, items are hidden and not removed (both accepted by the owner, record as differences).
  3. Then ng-primitives.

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

1. Select round 6, the initial value (done, gated). The rule: `unknown | captured | written |
known`.
   - `captured` is the value held after the first render. A first form write replaces it, any other
     written value does not.
   - `written` comes from the form and follows every later written value and a mode change.
   - The first proposed change that changes the value (a pick, an autofill, the reset of a removed
     item) makes it `known`; after that it never changes. The lead confirmed this wording.
   - Tests: `brn-select-initial-value-forms.spec.ts`, `brn-select-initial-value-late-form.spec.ts`,
     the last `describe` of `model/brn-select-reconcile.spec.ts`.
2. Review note 1 (approved): the steps that change the value return their source
   (`brnChangeAnnounced` / `brnChangeGoverned` and the write steps); the separate switch over event
   types in `model/brn-form-control-source.ts` goes. One isolated form-control-next commit; the table
   output must not change (prove it with a cell-by-cell compare).
3. Review note 3 (approved): split `brn-select-store.ts` by responsibility (the governor members are
   a natural file) instead of squeezing; own commit, no behaviour change. Order: 1, then 2, then 3.
4. The seven components set to `'refused'`: upstream is read, the pinning tests are not written. The
   lead allows ONE new spec file, tests only, in slider, input-otp, pagination, toggle-group, checkbox
   and calendar; a test of a difference says "differs from upstream" in its title. helper31 takes
   autocomplete. Upstream:
   - slider refuses (`slider/root/SliderRoot.tsx:187`); input-otp refuses
     (`otp-field/root/OTPFieldRoot.tsx:268`) but completes on a full equal paste (check ours);
     pagination refuses (ng-primitives `state/src/index.ts:451`).
   - toggle-group has no check, but a press always changes the value (`toggle/Toggle.tsx:84`).
   - checkbox-group announces an unchanged value when the parent is pressed and every child is disabled
     (`checkbox-group/useCheckboxGroupParent.ts`): a difference.
   - calendar: ng-primitives compares with `===`, so pressing the selected day emits a new date
     (`date-picker/src/date-picker/date-picker-state.ts:286`): a probable difference.
5. The remaining Base UI select gaps (sel-576 finalFocus to the first tabbable inside a non-focusable
   target, and the plain-work list from `pnpm parity select --report`), then the ng-primitives traces
   (`ngsel-*`, `nglb-*`).
6. Proposal 8 (low priority): make sel-153 "ignores a pinch-zoomed visual viewport outside WebKit"
   test the same thing in all three browsers, one commit with before/after.

## Red tests

None known.

## Open review notes

- From the review of c2a9c10b..ef4ef624: note 1 and note 3 are Unfinished items 2 and 3.
- From the reviews of round 6: `source: 'written'` also covers a `[value]` binding and `setValue()`, so
  on a select with a form and a second writer that write moves a `written` initial value too. Recorded
  in the note of sel-296. Naming the writer needs a form-control-next change.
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
- sel-109, 110: the overlay tree takes a click that a component dispatches for the click that ends the press
  (`model/brn-overlay-press.ts`, `clicked`).
- sel-374 (and 372, 373, 375, 568, 569, which cannot fail without it): the engine is ready since pull request 205. The trigger must send
  `press-released-inside` / `-outside` from a document `mouseup`; take `release` from whether the pointer is still down,
  not from its type (a pen may send `mousedown` after the lift), and give `release` its own spec.
- sel-352 (and 353), as menu-112: `program-close` on a controlled popover that is closed is dropped
  (`brn-popover-closed.ts:164`).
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
- After merging main, run `pnpm parity --all --update`. `PARITY.md` is not in git any more: `pnpm parity --map` writes
  it, CI prints it. Do not add it back when a merge reports a conflict in it.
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
- The container's Chromium (build 1243) is older than the one Playwright 1.65.1 asks for (1255). Point
  `PLAYWRIGHT_BROWSERS_PATH` at a directory of links with the expected names; do not install browsers.
- Vitest needs up to 6 GB. Lint, ratchet or a push (its hook lints) beside it gets a process killed.
- The model table can be generated in Node: bundle the fixture with esbuild and print `outcomeOf`.
- `combobox-next` imports `select-next`: do not edit the select while the combobox suite runs.
- helper30 makes `press` a required field of the engine's `item-press`; its commit touches the senders in
  brn-select-item.ts and adds an accessor to the store. Leave those lines until it is on main. Then
  `focusRecovery: 'tabbable'` closes sel-582 and sel-583, when the lead says so.
- sel-179 waits for the engine (helper30).

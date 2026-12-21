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

- Last fully gated sha: `4ffc9e43`. It contains main db29ba80 (select round 4 merged), the
  `equalProposal` unit (`8a8f6366`) and the sel-566/567 ports.
  - Checks, all passing: lint, `nx format:check --base=origin/main`, typecheck,
    `nx build brain --skip-nx-cache`, ratchet, `parity --all --check`, `parity --map --check`,
    commitlint, the fence and ratchet node tests, the eslint-rules vitest (384), `nx test tools`.
  - Vitest: select-next 4572, combobox-next 2060, autocomplete-next 1231,
    form-control-next + field-next 6510, helm select-next 36.
  - Explicit-state review of 049b096c..4ffc9e43: pass, with notes (see Open review notes).
- The head sha is whatever `git log -1 origin/claude/helper27-select` shows; commits after the gated
  sha are listed in the next report.

## Done since select round 4 (PR 162 holds d24739a3)

- Engine round 2 and 3 merges, combobox round 4 merge.
- Ported: sel-506, sel-507 (hidden input type), sel-607 (portal container change),
  sel-575 (keepMounted close type).
- Recorded engine findings: sel-521, 579, 580, 581, 582, 583.
- sel-609/610/611 react-only (owner decision).
- Form-control-next: required `equalProposal: 'refused' | 'announced'` in `BrnFormControlOptions` and
  the model context. Select and combobox set `'announced'`; every other options provider sets
  `'refused'`. New table column `change-proposed/same-announced`.
- Select parity: 555 done of 884.

## Unfinished, with the next concrete step

1. sel-566/567 are done (`4ffc9e43`, select 557 of 884).
2. Review note 2: the select's `initial` value.
   - Probe: ngModel 'b', pick 'c', remove 'c' falls back to `null` (Base UI: 'b',
     `SelectPositioner.tsx:199-222`). An ngModel-bound control is NOT dirty after the first render:
     for a form owner, dirty comes from Angular forms (`brn-form-control-signals.ts:43-44`).
   - Lead decision: option (a). The form-control-next part is done in `81052cf0`:
     - `relay-value` and `BrnFormControlGovernor.valueChanged(value, source)` carry a required
       `source: 'written' | 'proposed'` (`model/brn-form-control-source.ts`).
     - The one-time `relay-form-written` command and the required governor method
       `formWritten(value)`, with state `formWrite: awaited | seen`. All 11 governors implement it;
       only select will do something with it.
   - Next step, select-next in its own commits:
     - the store's `formWritten(value)` sends a true event `form-written`, which sets `initial` once;
     - a runner-run `capture-initial` command replaces the store constructor's `afterNextRender`;
       `initialised` sets `initial` only when no form owns the value (context reads the form
       control's owner kind and `formWrite`);
     - `value-changed` gets the required `source`;
     - table column `form-written`;
     - three tests: ngModel 'b' then removal falls back to 'b'; ngModel null, pick c, pick d,
       remove d falls back to null; the no-form case.
3. The seven components still `'refused'` without a check against Base UI. Each owner should check:
   - toggle-group: `toggle-group/ToggleGroup.tsx`
   - checkbox-group: `checkbox-group/CheckboxGroup.tsx`
   - slider: `slider/root/SliderRoot.tsx`
   - autocomplete: `autocomplete/root/AutocompleteRoot.tsx`
   - calendar: no Base UI component; check the ng-primitives date picker
   - pagination: no Base UI component; check ng-primitives pagination
   - input-otp: `otp-field/root/OTPFieldRoot.tsx`
4. The remaining Base UI select gaps, then the ng-primitives traces (`ngsel-*`, `nglb-*`).
5. Proposal 8 (low priority): make sel-153 "ignores a pinch-zoomed visual viewport outside WebKit"
   test the same thing in all three browsers, one commit with before/after.

## Red tests

None known at the last gated sha or at `8a8f6366`.

## Open review notes

- Review of the equalProposal unit (notes, not blockers):
  - the canceled and governed queue drains under 'announced' have no spec yet (add two cases to
    `brn-form-control-equal-proposal.spec.ts`);
  - with 'announced', an autofill that matches the current value now emits `valueChange` for select
    and combobox. Base UI's autofill also calls `setValue` with no equality check
    (`SelectRoot.tsx:590-593`); a pinning test is still missing;
  - `BRN_CHECKED_CONTROL` / `BRN_VALUES_CONTROL` leave `equalProposal` to the caller, while the
    pagination and toggle-group constants set it inside: pick one convention.

- Note 2 (`initialised` sent from `afterNextRender`, outside the runner): see Unfinished item 2.
- The "popup shown" helper (`brn-select-trigger.ts:97-99` derives it as `isOpen() || endingStyle()`):
  this is an engine item on the engine unit's list. Leave the select code as it is.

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
- Form-control-next / shared hidden input: sel-508, 509, 510 (another unit), and sel-566, 567 (unblocked
  by `8a8f6366`, port next).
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

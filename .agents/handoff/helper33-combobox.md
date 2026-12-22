# Handoff: combobox-next (helper33, after helper28)

Plain notes for whoever continues this work with GitHub access only. Everything is on branch
`claude/helper33-combobox`. Read `AGENTS.md` first; it wins over these notes.

## Scope

Close open combobox parity traces (`pnpm parity combobox`) in `libs/brain/combobox-next` and
`libs/helm/combobox-next`, on the explicit-state architecture. Trace file:
`libs/brain/combobox/parity/combobox-traces.md` (each closed trace names its spec, its test title and
the mutation that makes it fail). Base UI pin: v1.10.0 (`37df60d`); then ng-primitives (`9c4c57d`).

## State

- Combobox round 4 is on main (PR 160). This branch is round 5 plus what follows it: combobox 471/1127
  (Base UI 392/843), select 559/884.
- helper33 took over at `a1a2f438`. Since then, in order:
  - main merged twice. The first merge had no text conflict but did not compile: autocomplete round 2
    reads `BrnComboboxStepRequest<Key>` with one type argument. The shared type has that shape again and
    the request with the press cause is `BrnComboboxPressRequest<Key, Cause>` (`000bf7ec`).
  - `137dbfc4` fix(field): only a control's own hidden value input registers as its member. A checkbox,
    switch or calendar inside a combobox or select used to replace the root's hidden input. This is also
    review note 3 (queue item 2 of the lead's brief).
  - `54014267` and the commit after `181b15e4`, fix(combobox): one autofill order (collection, then
    items; every value before any label), also for a waiting autofill when the collection arrives late.
- Round 5 is on main (PR 173). Batch 2 is pull request 178 (`9d952310`): refused autofills, the
  `hiddenInputFocusable` option, the list presence in the model, cbx-390 and cbx-584. Combobox 474/1127.
- After it on this branch: the app-wide config (`provideBrnComboboxConfig`, `provideHlmComboboxConfig`, with
  shadcn's placement as the helm default), the 1.x config keys and helm parts in `combobox-1x.json`, and the
  notes of the batch 2 review. The last gated sha is in the last report to the lead.

## Done in round 5 (since main's round 4)

- cbx-581 bug fix: the root renders its hidden inputs through its `ViewContainerRef`, so they sit
  AFTER the root element and the form control (which collects validatables inside its host) saw only
  the visible input; a required, empty combobox read as valid. Fix: `brn-combobox-members.ts`
  provides `BRN_FORM_CONTROL_MEMBERS` (as `select-next` does).
- Field state attributes (`data-touched/dirty/valid/invalid/filled/focused`) on the trigger, and on
  the input when it sits beside the trigger (none inside the popup, Base UI ComboboxInput.tsx:102).
- Autofill: the model's context carries the values of the `items` collection; an autofilled hidden
  input whose text equals a collection item's serialised value proposes it without force-mounting
  the list (cbx-399).
- `store.sendPlain` for callers that cannot pick (chips, input area, trigger keys): returns the shared
  narrow `BrnComboboxResult`; `brnComboboxPlainResult` throws a `RangeError` on a press-highlighted
  request instead of dropping it.
- Traces closed in round 5: cbx-578, 579, 580, 581, 582, 586, 587, 589, 392, 398, 399, 400, 401,
  402 (and earlier on this branch: cbx-354, 355, 365, 366, 369, 378, 532-539 except 535, 84).

## Press cause in the model (built)

- `BrnComboboxStepRequest<Key, Cause>` adds `{ kind: 'item-press-close'; cause: Cause }`.
- `item-link-pressed` is `{ type; target: 'hash' | 'page'; key; cause }`.
- `item-pressed` of the picked key closes with the pick's cause (the key event); any other press
  closes with the observed click; a hash link press uses the pick's cause only for the picked key.
- The item directive always sends the click it observed and runs `item-press-close` as
  `popover.send({ type: 'item-press' }, request.cause)`; the input directive has the same case.
  `store.pressCause`, `brnComboboxPressCause` and `brnComboboxPickedEvent` are gone.
- Changed assertion: `brn-combobox-commit.spec.ts` expected `{ kind: 'close', reason: 'item-press' }`,
  now `{ kind: 'item-press-close', cause: 'click' }`; 21 table cells print `item-press-close key` or
  `item-press-close click`.
- The input directive cannot get `item-press-close` (only item events return it); its arm throws a
  `RangeError` rather than tell the popover about a press that did not happen.
- Not done: narrowing `BrnComboboxCloseReason` to the owner reasons breaks the autocomplete-next
  compile (it still emits `close` / `item-press`); to be sequenced with the autocomplete work.

## The shared hidden input (built)

Decided by the lead, final wording: "(i) Extend BrnFormControlInput; no second part. (ii) The 1px grow
is MODEL state, not a direct style write: registered{input, shape: 'collapsed' | 'grown'}, changed by
`invalid-reported`, bound to the host by the directive. (iii) `focusable` is an opt-in input, default
off. Also include the in-field case: inside a Field the hidden input's type is text."

Built as designed (form-control-next commits, then combobox, then select):

1. form-control-next, pure model under `src/lib/model/`:
   - `brnHiddenInputType({ inField, named, autoCompleted, required, focusable }): 'hidden' | null`,
     Base UI's `getHiddenInputType` (internals/getHiddenInputType.ts:9-17: text when in a Field,
     named, autocompleted, required or given an inputRef; `focusable` stands for inputRef).
   - Member registration model held in `brnProgram`: state `{ kind: 'none' }` |
     `{ kind: 'registered'; input: Input; shape: 'collapsed' | 'grown' }` (generic `Input`, no DOM
     types). Events: `member-registered { input }`, `member-unregistered { input }` (ignored for a
     different input), `invalid-reported { input }` (collapsed -> grown). Base UI never shrinks the
     input again (internals/handleHiddenInputInvalid.ts is a one-way style write), so there is no event
     back. Transition table: every kind x every event.
   - The form control must expose whether it is inside a field (for the in-field text case).
2. `BrnFormControlInput` (existing part, used by checkbox, switch, calendar) gains: the type binding
   from `brnHiddenInputType`, the pinned 0x0 style when unnamed (Base UI visuallyHiddenInputPinned,
   utils/src/visuallyHidden.ts:30-35), the grown 1px style bound from `shape`, an `(invalid)` handler
   that sends `invalid-reported`, the `focusable` input (default false), and optional registration with
   the members registry. Run the checkbox, switch and calendar suites before and after and report the
   counts.
3. `provideBrnFormControlMembers({ formValue, focusTarget })` in form-control-next: `memberInputs()`
   reads the registered input from the model (no ViewContainerRef walk).
4. combobox-next uses it (replace `brn-combobox-members.ts` and the hand-written input in
   `brn-combobox-inputs.ts`): ports cbx-832, cbx-833 (as a test of ours: no inputRef in Angular; cite
   Base UI AriaCombobox.tsx:1695-1701 and 1613-1621), cbx-834 (browser spec of the rendered size).
5. select-next uses it, touching only `brn-select-inputs.ts` and `brn-select-members.ts`: ports
   sel-508, sel-509, sel-510. Another helper owns the rest of select-next.
6. Done: explicit-state review on the whole set (pass with findings, no blockers; its should-fix,
   a stale awaiting autofill after a collection match, is fixed in `7d1b5136`). Extra input on the
   part: `valueElsewhere` (a multiple selection carried by other inputs drops `required`).
   Checkbox, switch and calendar do not opt in (`hiddenValue` is off), so they are unchanged:
   their suites ran 98 files / 6799 tests before and 99 / 6808 after (the new spec).
   Closed: cbx-832, cbx-834, sel-508, sel-510. Still open: cbx-833 and sel-509 need an owner
   decision on a root option that turns `focusable` on.

## Open review notes

- Note 2 (stale pick), accepted as open: the keyboard pick (`pick: clicking`) is one-shot and any
  event clears it, but a `click()` that never dispatches (a native disabled host) leaves it until the
  next event. Clearing it in the step that issues press-highlighted would lose the key event for the
  item-pressed that follows. Options, neither built: carry the cause on the DOM click (an expando,
  rejected) or a `pick-dispatched` event sent after `click()` (new table column).
- Re-entrant send result (open core question): `brnProgram` cannot return the result of a send made
  inside a running command, so the click is a `press-highlighted` request run by the directive after
  `send` returns, not a runner command.
- Notes from the hidden-input review, not acted on: the collection autofill match compares only the
  serialised value while a mounted item also matches its label (Base UI matches the serialised value
  from the collection); the member model holds one input (the last to register wins), by design;
  no event shrinks `grown` back, as Base UI never shrinks it; `BrnFormControlMembersRegistry.input()`
  reads untracked, which is right for its on-demand callers only.

## Decisions given (lead / owner)

- Keyboard pick: `pick: { kind: 'none' } | { kind: 'clicking'; key; cause }`, one-shot; Enter, list
  Enter and Space with an empty input click the highlighted item; the item reads the cause from the
  model. `click-item` command removed.
- `BrnComboboxStepRequest` / `BrnComboboxStepResult` are a temporary widening of the shared request
  type (`press-highlighted` with its key); collapse when the autocomplete-next work has landed.
- Native event in the highlight details (cbx-540, 541, 544): one shared `cause` on core/pure's highlight
  command, built in one commit across the list libraries after the autocomplete-next work has landed.
  Until then these stay open.
- No separate hidden-input part for combobox: Base UI's combobox root renders its hidden inputs.
- Chips are NOT registered as inside elements: `parts.registerInside` makes them inside for focus-out
  too, which breaks cbx-29; Base UI exempts chips from outside press only. Needs an engine
  inside-for-press-only registration (cbx-8, 14, 15, 16, 28; ports are ready in git history).
- Bare `autoHighlight` attribute means on (transform added).

## Still-open combobox traces, grouped by what blocks them

Grouped mechanically from the trace notes; the trace file is authoritative.

- Hidden input: cbx-833 (and sel-509) need a root option for `focusable` (owner decision).
- Owner / sequencing: cbx-540, 541, 544 (core cause), cbx-522 (engine must tell defaultOpen from
  owner-open), cbx-623, cbx-440, cbx-443 (inputValueChange at mount), cbx-620, cbx-483 (need a
  Combobox.Value part: design first), cbx-566..574 (need `inline`), cbx-11 (form-control
  `allowPropagation`), ngcbx-78 (recorded difference).
- cbx-435: a port passes but no mutation fails it (left open).

#### engine (11)

cbx-8, cbx-11, cbx-14, cbx-15, cbx-16, cbx-28, cbx-253, cbx-277, cbx-299, cbx-306, cbx-379

#### owner decision / design pending (1)

cbx-858

#### missing feature (Base UI API we lack) (334)

cbx-32, cbx-63, cbx-64, cbx-101, cbx-127, cbx-130, cbx-151, cbx-158, cbx-159, cbx-160, cbx-161, cbx-162, cbx-164, cbx-165, cbx-168, cbx-170, cbx-171, cbx-172, cbx-181, cbx-182, cbx-186, cbx-188, cbx-190, cbx-194, cbx-195, cbx-196, cbx-198, cbx-199, cbx-200, cbx-201, cbx-203, cbx-204, cbx-205, cbx-206, cbx-207, cbx-208, cbx-209, cbx-210, cbx-211, cbx-212, cbx-213, cbx-215, cbx-216, cbx-217, cbx-220, cbx-222, cbx-231, cbx-232, cbx-233, cbx-234, cbx-242, cbx-244, cbx-251, cbx-252, cbx-258, cbx-259, cbx-260, cbx-270, cbx-278, cbx-279, cbx-280, cbx-281, cbx-283, cbx-284, cbx-285, cbx-286, cbx-287, cbx-288, cbx-295, cbx-304, cbx-849, cbx-307, cbx-308, cbx-309, cbx-320, cbx-321, cbx-322, cbx-323, cbx-324, cbx-325, cbx-326, cbx-327, cbx-328, cbx-329, cbx-330, cbx-333, cbx-338, cbx-342, cbx-350, cbx-373, cbx-376, cbx-377, cbx-382, cbx-383, cbx-384, cbx-390, cbx-404, cbx-405, cbx-442, cbx-446, cbx-451, cbx-452, cbx-454, cbx-457, cbx-458, cbx-459, cbx-460, cbx-461, cbx-462, cbx-463, cbx-464, cbx-465, cbx-466, cbx-467, cbx-469, cbx-471, cbx-472, cbx-474, cbx-475, cbx-477, cbx-478, cbx-479, cbx-480, cbx-489, cbx-493, cbx-494, cbx-495, cbx-496, cbx-497, cbx-499, cbx-500, cbx-509, cbx-511, cbx-512, cbx-518, cbx-526, cbx-527, cbx-540, cbx-541, cbx-544, cbx-550, cbx-551, cbx-552, cbx-555, cbx-556, cbx-560, cbx-566, cbx-567, cbx-575, cbx-583, cbx-584, cbx-599, cbx-600, cbx-601, cbx-602, cbx-603, cbx-604, cbx-605, cbx-609, cbx-632, cbx-634, cbx-637, cbx-638, cbx-639, cbx-641, cbx-649, cbx-650, cbx-657, cbx-659, cbx-660, cbx-662, cbx-677, cbx-678, cbx-682, cbx-688, cbx-691, cbx-692, cbx-693, cbx-694, cbx-695, cbx-696, cbx-697, cbx-698, cbx-699, cbx-700, cbx-701, cbx-702, cbx-705, cbx-707, cbx-708, cbx-709, cbx-710, cbx-724, cbx-725, cbx-726, cbx-727, cbx-728, cbx-729, cbx-730, cbx-731, cbx-732, cbx-733, cbx-744, cbx-745, cbx-751, cbx-755, cbx-756, cbx-757, cbx-758, cbx-759, cbx-765, cbx-766, cbx-774, cbx-775, cbx-776, cbx-777, cbx-778, cbx-779, cbx-780, cbx-782, cbx-836, cbx-837, cbx-838, cbx-840, cbx-841, cbx-894, cbx-895, cbx-897, cbx-898, cbx-899, cbx-900, cbx-901, cbx-904, cbx-905, cbx-906, ngcbx-1, ngcbx-2, ngcbx-3, ngcbx-4, ngcbx-5, ngcbx-6, ngcbx-7, ngcbx-8, ngcbx-9, ngcbx-10, ngcbx-18, ngcbx-19, ngcbx-20, ngcbx-21, ngcbx-22, ngcbx-23, ngcbx-24, ngcbx-25, ngcbx-26, ngcbx-27, ngcbx-28, ngcbx-29, ngcbx-30, ngcbx-31, ngcbx-32, ngcbx-33, ngcbx-34, ngcbx-35, ngcbx-36, ngcbx-37, ngcbx-38, ngcbx-39, ngcbx-40, ngcbx-41, ngcbx-42, ngcbx-43, ngcbx-44, ngcbx-45, ngcbx-46, ngcbx-61, ngcbx-65, ngcbx-69, ngcbx-71, ngcbx-80, ngcbx-81, ngcbx-82, ngcbx-97, ngcbx-120, ngcbx-121, ngcbx-122, ngcbx-124, ngcbx-134, ngcbx-135, ngcbx-136, ngcbx-137, ngcbx-138, ngcbx-139, ngcbx-140, ngcbx-141, ngcbx-142, ngcbx-143, ngcbx-144, ngcbx-145, ngcbx-146, ngcbx-147, ngcbx-148, ngcbx-149, ngcbx-150, ngcbx-151, ngcbx-152, ngcbx-153, ngcbx-154, ngcbx-155, ngcbx-156, ngcbx-157, ngcbx-158, ngcbx-159, ngcbx-160, ngcbx-161, ngcbx-162, ngcbx-163, ngcbx-164, ngcbx-165, ngcbx-166, ngcbx-167, ngcbx-168, ngcbx-169, ngcbx-170, ngcbx-171, ngcbx-172, ngcbx-173, ngcbx-174, ngcbx-175, ngcbx-176, ngcbx-186, ngcbx-187, ngcbx-188, ngcbx-196, ngcbx-197

#### plain work (gap) (268)

cbx-9, cbx-87, cbx-140, cbx-147, cbx-187, cbx-254, cbx-268, cbx-274, cbx-296, cbx-297, cbx-298, cbx-300, cbx-301, cbx-302, cbx-303, cbx-332, cbx-335, cbx-339, cbx-364, cbx-852, cbx-435, cbx-440, cbx-443, cbx-450, cbx-453, cbx-473, cbx-476, cbx-481, cbx-483, cbx-486, cbx-487, cbx-856, cbx-857, cbx-501, cbx-502, cbx-503, cbx-504, cbx-505, cbx-506, cbx-507, cbx-508, cbx-510, cbx-513, cbx-514, cbx-515, cbx-516, cbx-517, cbx-519, cbx-520, cbx-522, cbx-531, cbx-535, cbx-553, cbx-568, cbx-569, cbx-570, cbx-571, cbx-572, cbx-573, cbx-574, cbx-590, cbx-592, cbx-593, cbx-598, cbx-606, cbx-607, cbx-616, cbx-618, cbx-620, cbx-859, cbx-623, cbx-624, cbx-625, cbx-636, cbx-654, cbx-655, cbx-656, cbx-658, cbx-690, cbx-703, cbx-704, cbx-711, cbx-712, cbx-713, cbx-714, cbx-715, cbx-716, cbx-717, cbx-718, cbx-719, cbx-720, cbx-721, cbx-722, cbx-723, cbx-734, cbx-735, cbx-736, cbx-737, cbx-738, cbx-739, cbx-740, cbx-741, cbx-742, cbx-743, cbx-746, cbx-747, cbx-750, cbx-860, cbx-861, cbx-862, cbx-769, cbx-771, cbx-772, cbx-773, cbx-781, cbx-783, cbx-784, cbx-785, cbx-786, cbx-787, cbx-788, cbx-789, cbx-790, cbx-791, cbx-792, cbx-793, cbx-794, cbx-795, cbx-796, cbx-797, cbx-798, cbx-799, cbx-801, cbx-802, cbx-803, cbx-804, cbx-805, cbx-806, cbx-807, cbx-808, cbx-809, cbx-813, cbx-816, cbx-817, cbx-818, cbx-820, cbx-821, cbx-822, cbx-823, cbx-824, cbx-825, cbx-827, cbx-829, cbx-832, cbx-833, cbx-834, cbx-835, cbx-839, cbx-863, cbx-864, cbx-865, cbx-866, cbx-867, cbx-748, cbx-868, cbx-749, cbx-869, cbx-870, cbx-871, cbx-872, cbx-873, cbx-874, cbx-875, cbx-876, cbx-877, cbx-878, cbx-879, cbx-880, cbx-881, cbx-882, cbx-883, cbx-884, cbx-885, cbx-886, cbx-887, cbx-888, cbx-889, cbx-890, cbx-891, cbx-892, cbx-893, cbx-896, cbx-902, cbx-903, cbx-907, cbx-908, cbx-909, cbx-910, cbx-911, cbx-912, cbx-913, cbx-914, cbx-915, cbx-917, cbx-919, ngcbx-11, ngcbx-12, ngcbx-13, ngcbx-14, ngcbx-15, ngcbx-16, ngcbx-17, ngcbx-56, ngcbx-59, ngcbx-60, ngcbx-62, ngcbx-63, ngcbx-64, ngcbx-67, ngcbx-68, ngcbx-70, ngcbx-72, ngcbx-75, ngcbx-78, ngcbx-104, ngcbx-105, ngcbx-106, ngcbx-107, ngcbx-113, ngcbx-115, ngcbx-118, ngcbx-123, ngcbx-125, ngcbx-126, ngcbx-127, ngcbx-128, ngcbx-129, ngcbx-130, ngcbx-131, ngcbx-132, ngcbx-133, ngcbx-177, ngcbx-178, ngcbx-179, ngcbx-180, ngcbx-181, ngcbx-182, ngcbx-183, ngcbx-184, ngcbx-189, ngcbx-190, ngcbx-191, ngcbx-192, ngcbx-193, ngcbx-194, ngcbx-195, ngcbx-198, ngcbx-199, ngcbx-200, ngcbx-201, ngcbx-202, ngcbx-203, ngcbx-204, cbng-1, cbng-2, cbng-3, cbng-16, cbng-17

## Queue, in order

1. Gate, review and report the config batch.
2. The open Base UI traces in batches by upstream file (see item 5).
3. (Held until the engine helper's `press` commit is on main.) Review note 5: `brn-combobox-item.ts` must not work out a link press from `href`; the directive sends
   the click with the facts as event data and the model's result says what kind of press it was.
4. cbx-649 and 650 test Autocomplete; file, line and assertion were sent to the lead for its helper.
5. The open Base UI traces by upstream file, then ng-primitives, then 1.x. cbx-285 stays open: its engine
   gap (close and unmount in one batch) is with the engine helper.
6. Narrow `BrnComboboxCloseReason` to the owner reasons only after autocomplete-next has adopted
   `BrnComboboxPressRequest`; the lead sequences it. Then delete the `close` / `item-press` branch in
   `brn-combobox-input.ts`.

Waiting for an engine change (popover-next): `owner-open` carries no trigger, so a popup opened with
ArrowDown has no owner trigger and the engine uses the first registered cell. With the input inside the
popup and a `brnComboboxClear` before the trigger in the template, Shift+Tab then focuses the clear button
and Tab the first tabbable element of the page. Wanted: a trigger on `owner-open`, and `_focusBeside` that
does not read a missing index as -1. The test: that template with `defaultValue`, focus the trigger, press
ArrowDown, then Tab (expect the element after the trigger) or Shift+Tab (expect the trigger). The edge check
in `BrnComboboxPopup.onKeyDown` is a copy of the one in `BrnPopoverPopup`; one exported helper would do.

An app-wide `limit` applies only to a combobox with `[items]`, as the input does. The helm config lists the
brain keys by hand (`hlm-combobox.token.ts`, as the select's); a new brain key has to be added there too.

Rows still missing in `combobox-1x.json`: the root inputs `filterOptions`, `closeOnSelect`,
`isSingleValuePresent` / `isValuePresent` and `filter`; the helm popover inputs and outputs `state`, `offsetX`,
`closeOnOutsidePointerEvents`, `scrollStrategy`, `stateChanged`, `closed`; the helm parts `hlmComboboxValues`
and `hlmComboboxSeparator`.

Review notes, decided:

- `send` returns the widest request type: do it with item 6, it removes the same runtime throw.
- `brnFormControlAutofilled` writes the kept value into the hidden input directly. It stays the single place
  for that write; do not add another one.
- `hiddenValue` on `BrnFormControlInput` is read once, when the input registers in `ngOnInit`. A bound
  `[hiddenValue]` that changes later would leave the registered role out of date while the type and the style
  follow. Both uses (combobox and select) set it as a static attribute, so it is not fixed.

## Gotchas

- `pnpm ratchet` beside `nx run-many` ran a 16 GB machine out of memory; run them one after the other.
- Commit before running mutations; restore with `git checkout -- <file>`.
- The pre-commit hook regenerates stale CLI templates under `libs/cli`; check
  `git diff origin/main...HEAD -- libs/cli` is empty before pushing (a merge once picked them up).
- PARITY.md conflicts on every main merge: take main's, then `pnpm parity --all --update` and
  `pnpm parity --map`.
- The repo's Playwright may want a newer chromium build than an environment has; point
  `PLAYWRIGHT_BROWSERS_PATH` at a directory of symlinks named for the wanted build instead of
  changing config.
- A trigger mousedown force-mounts the popup: assert visibility, not absence.
- The popup closes on an outside press that also arrives as `click`; dispatch `.click()` only where
  upstream uses `fireEvent.click`.
- Template buttons need text content (lint `elements-content`).
- Lint forbids test hosts that extend a base class; compose a small helper instead.
- A browser spec whose form submits for real navigates the iframe ("Cannot connect to the
  iframe"); a mutation that throws inside `formSubmit` does that. Pick mutations that keep the code
  running.
- `scratchpad`-style helpers for closing traces do not see `it.each` titles; write those notes by hand.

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
- Batch 2 is on main (PR 178). The config batch and the anchor fix (`20d0ec71`) are pull request 184.
- PR 184 is merged. The reviews of batch 3 are in `helper33-combobox-reviews.md`.
- Batch 3, on top of 184: 507/1127 (Base UI 428/843). Trigger attributes, controlled open, comparator, and
  reopening during the close animation. The facts it added to the model, all in `brn-combobox-model.ts`:
  - open `query: untouched | changed`: whether the text changed since this open. Set where the text changes.
  - closing `text: untouched { query } | left { query, text } | asking { left } | released { query }`: what the close
    left behind and the query that filters meanwhile. Typing asks for the open (`asking`); `open-granted` releases the
    text for the rest of that close, as Base UI's `setCloseQuery(null)` does (AriaCombobox.tsx:832), and
    `open-refused` takes it back. Every part
    that asks for an open hands the answer of its `popover.send` to `brnComboboxHearAnswer`.
    `dedb6338f` holds the first version of this although its subject says `docs`: its `fix` commit was rejected.
  - open `opening: awaiting-clear { at }`: an arrow key reopened, and the parent has not answered the clear.
  - event `input-value-seeded`: the initial text, which is not a change.
  - context `inputValue: own | given { value }`, and `collection: null` when `[items]` is not bound.
- `87250c538` merges main `e94356ac9` (engine pull request 205). Both sides are kept: every `owner-open` names its
  trigger and its answer still goes to `brnComboboxHearAnswer`; `trigger-press` carries `release: 'consumed'`.
- The three open cases under cbx-297 stay recorded differences, behind the open traces. There is no model event for a
  removed input: Base UI keeps the last `inputInsidePopup` too (ComboboxInput.tsx, `setInputElement`).
- Scroll reset: a typed edit sends the command `reset-scroll`, the runner scrolls the nearest scroller between the list and the
  popup (`brn-combobox-scroller.ts`) to the top. Closes cbx-501 to 506 and 508; cbx-507 needs `inline`. The highlighted item is
  scrolled into view after the render, and only if it is still the highlighted one: before it, its place was the one of the
  unfiltered list. The store is at 299 lines: split it before the next change.
- `brn-combobox-parts-conformance.spec.ts` closes cbx-268 and cbx-658. Waiting for an engine option that exempts an element from
  the outside press only: cbx-8, 9, 14, 15, 16, 28 (red test for cbx-9: `helper33-combobox-tests/brn-combobox-chip-press.spec.ts`).
  cbx-654 to 656 need a public filter helper (`useFilter`), which needs a design first.
- Popup, positioner, focus and portal suites of Base UI, same branch: 23 traces closed. Two of them were gaps in the code:
  Tab on the trigger jumped past the open popup (cbx-909), and the list ignored its `id` (cbx-773; the row `list-id` is gone).
  Shift+Tab on the trigger stays with the browser: the engine only asks to close there, so a refused close would trap it.
  Open in the engine: with a popup that the app keeps open, Tab on the last element of the popup and Shift+Tab on a
  popover's trigger move nothing (`requestClose` has no focus command then). Base UI 1.10.0 moves the focus in both.
  Red tests: `helper33-combobox-tests/brn-combobox-kept-open-tab.spec.ts`.
  Still open: cbx-893 (a screen reader press moves focus at once), and the traces that need `finalFocus` on the root
  (cbx-894, 895, 897 to 901, 904 to 906): add it after helper30's change to the final focus. Candidates for the owner: cbx-861, 862, 917, 919.
- List suite of Base UI (`popupListConformanceTests`), same branch: 39 traces closed (cbx-783 to cbx-829) without a change to
  the library. Shared host and helpers: `brn-combobox-list-testing.test.ts`. Each trace names the change that breaks it.
- Dismissal suite of Base UI (`popupDismissConformanceTests`), branch `claude/helper33-traces` on top of the input group:
  16 traces closed; `ignoresAdded` is on, as Base UI's combobox has it (ComboboxRoot.test.tsx:279-283). Autocomplete
  has it too, in a commit of its own after main `01c7c18c5` was merged. Still open:
  - cbx-869, first case (a composition that ends right before the Escape): needs the engine, as sel-588 does.
    Red test: `helper33-combobox-tests/brn-combobox-dismiss-composition.spec.ts`.
  - cbx-874: it closes, but `triggerId` is null, because the input opens without a trigger. With the input as the
    trigger, a click on the button beside it would ask for an open instead of a close.
    Red test: `helper33-combobox-tests/brn-combobox-dismiss-shadow.spec.ts`.
  - cbx-879 and cbx-892: the outside press policy, a unit of its own from main (`claude/helper33-press-policy`).
  - cbx-880 to cbx-890 run upstream only when `mouse` is not `sloppy` (popupDismissConformanceTests.tsx:602-613);
    the combobox passes `sloppy`. The lead decides what they become.
- After batch 3 (reported at `ab3aa2a62`): a plain root `id` goes to the control only. Row
  `root-id` in `combobox-1x.json`.
- Waits for the engine (helper32's unit): a CHANGED `[id]` of the root, the input or the trigger is not followed. `e185c7682` built it with
  `ngOnChanges` and `renamed()`; the next commit takes it out again, because input and trigger share one popover
  handle and `_reportRenames` (`brn-popover-handle.ts:145`) reads two renames in one turn as a list that reuses its
  elements: an open popup loses its trigger. The tests are in
  `.agents/handoff/helper33-combobox-tests/brn-combobox-changed-id.spec.ts` (copy to `src/lib`); three were run red.
  When helper32's `186aca2bc` is on main: root `ngOnChanges` with a later `id` calls `popover.owner().ownerRenamed()`; the
  cell of the input renames itself in `ownerRenamed` with the cause `'owner'` (nowhere else); a part's own changed `id`
  renames with `'trigger'`. On a conflict keep helper32's lines.
- The two Tab tests in `brn-combobox-popup-tab.spec.ts` hold the trigger id of the ArrowDown open.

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

## Still-open combobox traces

`pnpm parity combobox --report` lists them. Many notes in the trace file are stale ("No readOnly input", "No
controlled open state", ...); replace a note only when its trace closes. Known blockers:

- cbx-452 (the input is cleared when a controlled `open` ignores the close): the popover does not tell its
  owner that a close was refused. Engine candidate.
- cbx-285, cbx-540, 541, 544, cbx-8, 14, 15, 16, 28: engine or core changes named under "Decisions given".
- cbx-620, 483: need a Combobox.Value part. cbx-566..574: need `inline`. cbx-435: no mutation fails a port.

## Invalid state

`aria-invalid` is on the trigger and on an input beside it, as Base UI's `getValidationProps`; an input inside the popup
has none. On a part it wins over the form, and a disabled part is not announced (select-next and autocomplete-next do
announce a disabled one; Base UI does not). `data-matches-spartan-invalid`, which the theme's error border needs, is on the
control that stands for the combobox (the input, or the trigger when the input is in the popup) and on the chips box. A
trigger beside the input does not have it: with `hlmInputGroupButton` it would draw a second border inside the group.
`forceInvalid` is an input of the root, as in select-next.

`hlmComboboxInputGroup` is the box of the 1.x `hlm-combobox-input`. Each container says what it is (`hlm-combobox-box.ts`:
the box, the chips, and `none` for the popup and the root), and a part looks at the nearest one: inside a box the input,
the trigger and the clear button take the classes and slots of the 1.x parts, which the theme's focus ring looks for. A
trigger that stands for the input (the input is in the popup) is the field, not the icon: it never gives way to the clear
button, because nothing else could open the popup.
Known limits of the box, none seen in use:

- a combobox nested in the box of another one: its visible clear button hides the outer arrow;
- an input that is removed while the combobox lives: the model has `input-registered` and no event for the removal, so
  the trigger does not learn that it now stands for the input before the popup opens. Queue: that event in the model;
- the nearest box is the one of the template a part is declared in: parts projected into a box of an app's own component
  do not get its look.
  Do not put `hlmBtn` or `hlmInputGroupButton` on these buttons: the 1.x `BrnButton` binds `disabled`, `data-disabled` and
  `tabindex` too, and whichever directive is imported last wins the first render, so a disabled trigger looks enabled.
  autocomplete-next's `hlmAutocompleteInput` has another slot in its group, so its box probably shows no focus ring (read,
  not run; helper31's library).

## Before reporting a round: compare the story images

An attribute can switch on a theme rule: `data-placeholder` turned the trigger arrow grey in 12 CI images that nobody had
announced (PR 217). Build main and the branch on the same machine, run the stories on both and give the second run the
first one's images (`tools/verify/decision.mjs --save-screenshots`, then `--baseline-dir`). CI's own images do not
work as the baseline here, because the fonts are drawn differently.

## Queue, in order

1. A one-way `[value]`: the list marks the pick although the control keeps its value. Design note to helper31
   and the lead first, on helper31's `BrnFormControlOutcome`; then the row `value-controlled` in
   `combobox-1x.json` with a test. Same scenario in select: helper32.
2. helper30's two-trigger case: `.agents/handoff/helper30-engine-tests/brn-combobox-two-triggers.spec.ts`. helper30
   fixes it in `pressWhileOpen` of the engine (its queue, not soon); nothing to do in combobox before that.
3. The rest of the last review (`61f90dc56`, in the reviews file), recorded under cbx-297. All need an open that a
   listener cancels or the parent ignores, during the close animation: give `closed` the same `query` field as
   `open`; let `open-granted` release a `left` text whoever asked, the trigger click included; drop
   `released { query }`, which is always `changed`; decide the highlight rule after a canceled typed open.
4. The open Base UI traces by upstream file, then ng-primitives, then 1.x.
5. `brn-combobox-item.ts` must not work out a link press from `href` (held until the engine's `press` commit is
   on main).
6. Narrow `BrnComboboxCloseReason` after autocomplete-next has adopted `BrnComboboxPressRequest`; the lead
   sequences it. Then delete the `close` / `item-press` branch in `brn-combobox-input.ts`.

Triggers and chips register with their nearest combobox too (`brn-combobox-parts-registry.ts`) and are read in page order.

The anchor of the popup, in order (`brnComboboxAnchorOf` and `BrnCombobox.positioningAnchor`): the `[anchor]`
input, the last registered `brnComboboxAnchor` (helm's chips box is one), the pressed trigger when the input is in
the popup, the last registered input group, the input. shadcn passes a ref by hand (`useComboboxAnchor`); Angular
parts register with their root instead.

The edge check
in `BrnComboboxPopup.onKeyDown` is a copy of the one in `BrnPopoverPopup`; one exported helper would do.

Engine wish: an announcement of a close REQUEST (cbx-452); helper30 has it queued.

`limit` is an input only, not a config key: it applies only with `[items]`, as Base UI tests (cbx-564), so an
app-wide limit would be ignored silently by every other combobox. The helm config lists the
brain keys by hand (`hlm-combobox.token.ts`, as the select's); a new brain key has to be added there too.

Review notes, decided:

- `send` returns the widest request type: do it with item 6, it removes the same runtime throw.
- `brnFormControlAutofilled` writes the kept value into the hidden input directly. It stays the single place
  for that write; do not add another one.
- `hiddenValue` on `BrnFormControlInput` is read once, when the input registers in `ngOnInit`. A bound
  `[hiddenValue]` that changes later would leave the registered role out of date while the type and the style
  follow. Both uses (combobox and select) set it as a static attribute, so it is not fixed.

## Gotchas

- The migration tests need generated files: `pnpm nx run app:generate-ui-docs` first, as CI does (ci.yml, step
  `parity`). Without them four of the test files fail.
- Browser stories against a build: `VERIFY_BUILD=1 pnpm nx build app --skip-nx-cache`, then `VERIFY_TARGET=build`
  with `playwright test -c apps/ui-e2e/playwright.config.ts combobox`.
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

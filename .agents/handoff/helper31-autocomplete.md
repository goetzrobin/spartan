# Handoff: autocomplete-next (branch `claude/helper31-autocomplete`)

This branch continues `claude/helper26-autocomplete` (head `162cb204`). Its note is kept below, with the finished parts updated.

## Scope

The rewrite of the autocomplete primitive on the explicit-state architecture:

- `libs/brain/autocomplete-next` (model, directives, specs, transition table)
- `libs/helm/autocomplete-next`
- its stories, test pages and e2e spec
- the parity notes in `libs/brain/autocomplete/parity`

It also includes two small event readers in `libs/brain/core/src/helpers` that the autocomplete directives use: `brnClosestLinkHref` and `brnTypedInput`.

This branch touches no file in `combobox-next`. That library belongs to the combobox work, and the branch takes `main`'s version of it.

## Shas

- **Pushed and gated with only the known ratchet finding red:** `f81dc948`.
- **Last fully gated sha:** `4563d276`, the FINAL-2 that became PR 164, which is now merged into `main`.
- **Head:** the last commit on `claude/helper31-autocomplete`. It is merged with `main` `f6574b27` (PR 166) in `19d14e73`.
- **State of the checks at `fcebf791`:** format, commitlint, fence, ratchet node tests, eslint-rules, both parity checks, typecheck, lint, `nx build brain` and helm-baseline are green. Red:
  - `pnpm ratchet` (see "Red checks");
  - `pnpm nx test tools`: the generate-ui-docs snapshot lacked the entry `BrnAutocompleteInputs`. Fixed after it with the lead's permission.
- **Commits after `fcebf791`:** the hidden-input tests with the corrected first placement, and the manual-unmount tests. The brain autocomplete suite passed 2497 tests with the hidden-input change, before the unmount spec was added.
- **State of the checks at `ae552859`** (before notes 7, 6 and 8, helm `inline` and the hidden input):
  - green: lint, format check, typecheck, `nx build brain`, both parity checks, commitlint, the fence tests, the ratchet node tests, the eslint-rules tests and `nx test tools`;
  - the vitest set (autocomplete-next, combobox-next, form-control-next, core) passed 7002 tests;
  - e2e for autocomplete-next passed 28;
  - `pnpm ratchet` was RED (see "Red checks").
- **Later commits, in order.** Each was checked with the autocomplete-next vitest suite and eslint on its own, with no full gate run:
  - `af526671` note 7: inline rows `inline/reordering`, `inline/awaiting-submit` and `inline/completing` get a cell for every event. Escape while inline now goes through the shared step, so it ends a pending pick or submit, and it still bubbles.
  - `3c71c2b0` note 6: `brn-autocomplete-inline-delegation.spec.ts` proves that the open path never leaves `open` for a delegated inline event, so the fallback in `backInline` is unreachable. That fallback now keeps the inline state with no commands and no request.
  - `d69d94bb` note 8: the input sends `input-blurred` from `ngOnDestroy`. A test suppresses `blur` to simulate browsers that send none when a focused element is removed.
  - `261f2042` helm `inline`: `hlmAutocomplete` forwards `inline`; there is a new story `InlineList` and its generated test page, plus the a11y baseline entry `autocomplete-next--inline-list` at 0. e2e passed 29 with that page, and it has 0 a11y violations.
  - `9298d6e9`: the docs snapshot for the helm input.
  - `48aec373` hidden input, model: the events `hidden-input-autofilled` and `hidden-input-focused`, the command `forward-focus` (target type `BrnComboboxFocusTarget`, reused from combobox), table columns, and a `closed/in-popup` row. The autocomplete suite passed 2488 tests.
  - `7559e3b2` (`chore: wip`) hidden input, directives: `brn-autocomplete-inputs` is created by the root in `ngOnInit`, and the visible input keeps `name` only while it owns the value. The autocomplete suite passed 2488 tests. Its tests, traces and mutations are NOT done yet (see "Unfinished").

Parity (autocomplete): Base UI 111/112, 1.x 21/21, own traces 17/17. Open: `ac-12`, which needs an engine change (see "Unfinished").

## Done

- **Model.** The model in `src/lib/model` has:
  - tagged state kinds `closed | open | closing | destroyed`;
  - a pure `update`;
  - a transition table with an outcome for every row × column pair (`brn-autocomplete-table-*.test.ts`).
- **Highlight origin.** It lives on the item variant of a local highlight type, `BrnAutocompleteHighlight<Key> = none | item & { origin: 'auto' | 'user' }`. A cleared highlight cannot keep a stale origin.
- **Items that reorder or requery while highlighted.** These are tracked in `reindex: settled | reordering | requeried`.
  - When the reindex goes from settled to not settled, the model emits an `await-list-render` command.
  - The store answers it from `afterNextRender` with `items-ordered {order}`. The list's MutationObserver sends that same event.
  - Any order observation settles the reindex.
- **Report reason.** It is carried on the settle step as `movedBy: 'user' | 'list'`.
- **Keyboard pick.** It is held in the model as `pick: { kind: 'clicking', key, cause }`.
  - An Enter pick returns `{ kind: 'press-highlighted', key }`, and the directive clicks that item.
  - The item's click closes with `{ kind: 'close', reason: 'item-press' }`, using the keydown as cause.
- **Request shape.** It follows `main`'s combobox: `BrnComboboxStepRequest` and `BrnComboboxStepResult`.
- **`autoHighlight`.** It uses the shared `brnComboboxAutoHighlightInput` transform. A bare attribute or `"true"` means on, `"false"` means off, and `"always"` stays.
- **Mutation proof.** Each ported test was shown once to fail when its behaviour is removed. The traces file names the mutations.

## Unfinished, with the next concrete step

1. **`ac-12`** (`close()` and `unmount()` in one batch, controlled `open`, opted-out close). The engine ignores `program-unmount` in `open`, also while a close request waits for the consumer. A design note went to the lead for popover-next: record the release on the pending close request, so the close finishes at once when `open` = false arrives. `cbx-285` and `sel-179` are the same test. The port is the `ac-12` scenario of `AutocompleteRoot.test.tsx:226-249` on the host of `brn-autocomplete-unmount.spec.ts`.
2. **Done: `suspended`.** The root passes `inline` to the popover as `suspended`. The root's own close, the trigger's gate and the model's close request are gone, and `overlay-true-events` is at 0 for autocomplete-next. Entering inline closes with the reason `disabled`, before it was `none`. The engine hears `inline` before the model does, so an open that the engine takes on leaving arrives while the model is still inline: the inline state keeps it in `popup`, and leaving goes to `open`.
3. **The press cause:** see "Queue".

## Red checks

None known. The finding of `overlay-true-events` in `brn-autocomplete.ts` went away with `suspended`.

## Review of everything after `4563d276` (verdict on `963358ed`: changes needed)

- Fixed: an input that is removed now reports `input-removed`, not a blur; leaving inline clears `typing`; `disabled-changed` ends the focus; the trigger is found by its directive, not by its tag; an inline pick names its key event; the table has the row `inline/typing`.
- Waits for the engine's `suspended`: a popup opened from outside while inline (finding 2) and the gate in the trigger directive (finding 6).
- Not changed: which input owns the form value (finding 5). It is Base UI's own rule, `inline || !inputInsidePopup` (`AriaCombobox.tsx:1561`), and Base UI starts with `inputInsidePopup: true` (`AriaCombobox.tsx:417`).
- Notes left open: a runtime switch to inline with `autoHighlight: 'always'` highlights only at the next list event (finding 8); inline runs through the open path (finding 10).
- Second fresh review (verdict on `e2802cad`: changes needed). Fixed: `submitOnItemClick` with the input in the popup submitted nothing or an old value; refused autofill stayed in the hidden input and was submitted; the input's own `disabled` now reaches the model; a press on the input ends a pending pick or submit while inline, as it does while open; focus is tested in every live state.
- Its two others wait for `suspended`: the popup open while inline (blocker, reachable through a controlled `open` or `api.open()`), and the gate in the trigger directive. The inline work must not go into a pull request before that.

- Third fresh review (verdict on `f81dc948`: changes needed). Fixed: a submit that waits for the hidden input to render is the submit kind `awaiting-render`, answered by `submit-rendered`, so an edit or a clear still ends it; the focus gate is gone. Its fix removed the `focus` field; the fourth review showed that was wrong, see below.
- Waits for `suspended`: findings 1 and 4, the same two as before. Notes left: "no input registered" is spelled `in-popup` as in Base UI; the hidden input's form is derived from the host.
- Fourth fresh review (verdict on `a158158c`: changes needed). Fixed: `focus` is back as model state, because Base UI clears an inline highlight on blur, restores it on focus (`ComboboxInput.tsx:173-199`) and checks the focus when late results arrive (`AriaCombobox.tsx:1109-1117`); an equal typed value the control took settles like any typed value; an inline list delegates with one owner of the form value. Waits for `suspended`: findings 1 and 6. Not changed: finding 4, a removed input keeps its placement, as in Base UI (`ComboboxInput.tsx:117-129`).
- Fifth fresh review (verdict on `b41335b7`: changes needed). Fixed: only list and value events end the pending highlight request of an unfocused inline list; blur settles the owed index report; the input reports its effective disabled state. Finding 1 waits for `suspended`. Finding 4 is Base UI's behaviour and has a test now (`brn-autocomplete-refocus.spec.ts`).
- Sixth fresh review (verdict on `a36dd93d`: changes needed). Fixed: the inline focus is one union, `inside`, `window-away` or `outside`, the last two with the highlight to give back; Escape clears the text of an inline list and bubbles, as Base UI does while no popup is mounted (`ComboboxInput.tsx:330`). Waits for `suspended`: findings 1 and 5. Not changed: finding 3, `typing: 'queried'` already means "a typed query that keeps auto highlight armed", and ending it is the transition; finding 4, `typing: 'typed'` and `submit: awaiting-value` are the two proposals that wait for a value.
- **Unanswered edits.** While `typing` is `typed`, the parent still has to answer an edit, so the shown text says nothing about the value. `brnAutocompleteHolds` is false then, and an edit back, Escape and the clear button propose. After a parent that ignores an edit `typing` stays `typed`, so one more equal proposal can go out. Ending that needs the form control to tell its governor that a render passed without an answer. A submit armed by a pick has the same gap: it survives an ignored change and fires when the app sets that value later (also on `main`).
- **Equal values.** `announceEqualValue` (default true, as Base UI) decides whether a pick of the current value emits. `false` restores 1.x: the form's `onChange` runs, the popup closes and `submitOnItemClick` submits, but `valueChange` and `valueChangeDetails` stay silent. `provideBrnAutocompleteConfig({ announceEqualValue: false })` sets it for a part of the app or all of it. It maps to the form control's `equalProposal` (`announced` or `reported`), as a signal that is read for every change. The migration row `equal-value-announced` names both.
- Equal value: done with the lead's go-ahead. A pick always proposes, the form control announces equal proposals, and `value-taken` lets an equal pick submit. The same text typed or autofilled stays silent.
- Review of the fixes (verdict on `2e23ac2b`: changes needed). Fixed: focus that returns before a moved highlight was reported now reports it; an input that is disabled by then no longer reports an early focus.
  - Open, finding 1: `typing: 'typed'` stands for "the owner still has to answer", and closing the popup, autofill, clear and pick end it or never set it. With a controlled value, an edit back to the shown text in that time is dropped. It was dropped before this branch too. Only the form control knows whether the owner answered, so it belongs to the unit that splits `emitted` into taken and asked.
  - Open, finding 2: with a controlled value, typing a first letter and pressing Escape before one render leaves the letter in the input while the value is empty. It needs a command that writes the shown text; same unit.
  - Open, finding 3, second part: focus that returns between a new query and its render keeps the item, not the index. Not checked in Base UI.
- A canceled pick with `submitOnItemClick` does not submit (`brn-autocomplete-canceled-pick.spec.ts`). Recorded difference: Base UI requests the submit after every pick (`ComboboxItem.tsx:148-159`), also when `onValueChange` was canceled (`AriaCombobox.tsx:701`).
- Open, from helper32's review: a plain `id` on the root is in the page twice, on the root and on the input. Select
  fixed it in `6209d5e2c` (pull request 220) by giving it to the trigger alone. A small change of its own.
- The full review texts are in `helper31-autocomplete-reviews.md`.

## Open review notes

From the last fresh explicit-state review of the whole diff, verdict "changes needed":

1. **Should fix: press cause.**
   - The item directive asks the model for `pressCause(this)`, the stored Enter keydown, and sends it as `item-pressed.cause` and as the popover's `item-press` cause.
   - The reviewer wants the model to put the stored cause in the close result instead, so the directive sends the click it observed.
   - This is the owner's earlier decision ("the key press is the real cause"), and `main`'s combobox does exactly the same. Changing it means changing the shared combobox request type, which belongs to the combobox work.
2. **Note: the item click is a request, not a runner command.** It is the `press-highlighted` request, executed by the input and list directives through `brnComboboxPressHighlighted`.
3. **Note: two producers of `items-ordered`.** One is the list's MutationObserver, the other the render answer.
   - This was decided on purpose: one event, two true observers. It is safe only because every observation settles the reindex.
   - A model spec covers the case where the observer answers first (`brn-autocomplete-render-answer.spec.ts`).
4. **Note: overlapping vocabulary (decided).** The settle cause `'list'` is now `'held'` (`BRN_AUTOCOMPLETE_HELD_SETTLE`). `movedBy` and `origin` stay two concepts, because they vary independently: `origin` (who placed the highlight) is stored on the highlight, while `movedBy` (a user action or a list change) classifies one settle step. A list change moves a highlight without changing its origin. The earlier note read: `BrnAutocompleteMovedBy` (`user | list`) overlaps `BrnAutocompleteHighlightOrigin` (`auto | user`). Also, `BRN_AUTOCOMPLETE_LIST_SETTLE` has `cause: 'list'` but `movedBy: 'user'`. A rename is cheap if wanted.
5. **Earlier notes 4 and 5:**
   - Note 4 (`press-highlighted` without its key) is resolved by `main`'s request shape.
   - Note 5 is the press-cause finding above.

The private one-line `openModality` in `brn-autocomplete-store.ts` copies the private `modalityOf` in the combobox store. It is a candidate for a shared helper, which the combobox work would own.

## Decisions given, with wording

- **Render field dropped.** A `render: 'awaiting' | 'none'` field on the reindex states was dropped because its `none` value was never stored: "a representable-but-unreachable state". Instead, `await-list-render` is emitted when the reindex goes from settled to not settled. The command names no answer.
- **One event for the DOM order.** The render answer and the observer both send `items-ordered`. There is no separate `list-rendered` event.
- **The key press is the cause** of both sends for a keyboard pick.
- **`inline` is its own state kind**, not `open` with a flag. The owner's words: "explicit over implicit".
- **Hidden input.** It is rendered by the root (`brn-autocomplete-inputs`), as Base UI's root renders its hidden input. Users do not place it. It is not a new public part.
- **Dialog composition around an inline list:** not built, no difference recorded. Its trace ids go to the owner.

## Design: `inline` (approved)

- **Upstream:** Base UI v1.10.0 `AriaCombobox.tsx`. An inline list is permanently expanded (`expanded = open || inline`, around line 1351). Dismiss is off while inline (around line 1403). Blur keeps the highlight only for `autoHighlight: 'always'` (around lines 1107-1116).
- **State:** a new kind `{ kind: 'inline'; highlight; modality; pick; reindex; focus: 'inside' | 'outside' } & BrnAutocompleteBase`. There is no `opening`.
  - The context gains `inline: boolean`, from an input with a boolean transform. Not set means false.
  - The first state is chosen at construction from the input, so a component created inline never passes through `closed`.
- **Events:**
  - **New, sent by the root:** `inline-changed {inline}`.
    - closed, open and closing go to inline, keeping value, entries and highlight-or-none; pick none; reindex settled.
    - inline goes to closed.
  - **New, sent by the input:** `input-focused` and `input-blurred`.
    - Correction from the build: blur does NOT clear the highlight. `focus` only gates the deferred auto-highlight when new items arrive (Base UI `AriaCombobox.tsx` 1109-1117; ac-39 keeps the pointer highlight across a blur). `focus` lives in every live state, not only inline.
    - In every other row they are explicit no-ops.
  - **In the inline row, the list and input events behave as in `open`:** value-changed, value-refused, input-edited, composition-ended, key-pressed, item-hovered, items-left, item-pressed, item-link-pressed, list-enter-pressed, item-added, item-changed, item-removed, items-ordered, matching-changed, clear-pressed, mode-changed, read-only-changed, input-registered.
  - **Escape and `aria-haspopup`:** port what the upstream tests assert, and cite file:line.
  - **Explicit no-ops in the inline row:** popup-opened, popup-closed, popup-hidden, trigger-pressed, input-pressed.
- **Results:** the inline steps use a narrowed result type, so they can never request open, close or an item-press close.
- **Popover engine:** not touched.
  - While inline, the portal does not stamp its template and no open is ever requested.
  - If ids would need the engine, stop and ask.
- **Table cost:**
  - About 11 new rows: inline, highlighted, hovered, typing, queried, completing, picking-awaiting-submit, awaiting-submit, reordering, requeried, blurred. At roughly 79 columns, that is about 870 cells.
  - Plus 4 new columns (inline-changed on and off, input-focused, input-blurred) across all rows, about 116 cells.
  - New table files: `brn-autocomplete-table-inline.test.ts` and `brn-autocomplete-table-inline-pick.test.ts`.
- **Traces:** closes ac-39, ac-41 and ac-42. ac-75 closes with the hidden input.

## Design: `brn-autocomplete-inputs` (approved)

- **Upstream:** Base UI `AriaCombobox.tsx` around lines 1587-1712.
  - Autocomplete is selection mode `none`.
  - The root always renders one hidden input.
  - When the input sits outside the popup, or inline, the visible input carries `name` and the hidden input has none.
  - When the input sits inside the popup and the list is not inline, the hidden input carries `name` and the input value, and browser autofill on it sets the input value.
- **Shape:** a root-rendered `brn-autocomplete-inputs` element in autocomplete-next. It is not a part users place. All its values are derived, so it adds no new state:
  - `name` is `control.name()` when the input is inside the popup and not inline, otherwise null;
  - `value` is the model's input value;
  - `id` is `<controlId>-hidden-input` when it has no name.
- **Styling:** it imports `BRN_VISUALLY_HIDDEN_INPUT` from form-control-next. Write no second copy of anything the combobox work owns.
- **Events:** true events `hidden-input-autofilled {value, cause}` and `hidden-input-focused`, each with its own table column.
  - Autofill is ignored when the visible input owns the value, and when the control is read-only or disabled.
- **Traces:**
  - closes ac-74, ac-78, ac-109, ac-110 and ac-111;
  - ac-22 and ac-27 close with ac-111;
  - ac-28 gets its full port, and its recorded difference is removed;
  - ac-75 goes with `inline`.

## Queue, in order

1. Notes 7, 6 and 8: done (`af526671`, `3c71c2b0`, `d69d94bb`).
2. Helm `inline`: done (`261f2042`, `9298d6e9`).
3. Adopt the press cause once combobox round 5 is on `main` (helper28's commit `8b9d320b`). Do it as ONE isolated commit in autocomplete-next:
   - emit `item-press-close` (with its cause) instead of `close` with reason `item-press`;
   - `item-link-pressed` gets `{ target, key, cause }`;
   - the item directive always sends the click it observed;
   - `pressCause` and `brnAutocompletePressCause` go.
     This closes review finding 1 of PR 164. Then tell the lead, so helper28 can narrow `BrnComboboxCloseReason` to the owner reasons.
4. The root-rendered hidden input (`brn-autocomplete-inputs`): done. The model now starts with the input in the popup, as Base UI and the combobox do; a visible input registers itself beside the trigger.
5. Adopt the engine `suspended` input once it is on `main`, which turns the ratchet green. Only then can the inline work go into a PR.

6. After helper33's next combobox batch is on `main` (the lead says when):
   - adopt `brnFormControlAutofilled` from form-control-next, with tests that fail first;
   - port `cbx-649` and `cbx-650` (`ComboboxRoot.test.tsx:15009` and `:15029`, Base UI `37df60d`) as autocomplete-next tests. helper33 keeps the trace rows: send it the spec path and the test names. `cbx-650` needs a fix: the store calls `form?.requestSubmit()`, which throws when the form has no `requestSubmit`; Base UI checks for the function first (`AriaCombobox.tsx:981`).
7. Open question to the lead: a migration file `autocomplete-1x.json` (1.x `valueChange` is silent for an equal value).

The remaining review notes 5 (context rewrite for the focus gate) and 9 (`_expanded` in the input directive) stay recorded.

Dialog composition around an inline list has no trace ids: no Base UI v1.10.0 test asserts it.

## Gotchas

- **Mutation proofs:** run vitest once in watch mode and edit the source under it. A rerun takes about 6 seconds, a fresh start about 50. If the run is killed, check `git diff`: the last mutation can still be in the source.
- **One heavy thing at a time:** on a 16 GB machine a browser suite next to lint, typecheck or another suite is killed for lack of memory. Run the gate in series, and push (the hook runs lint and typecheck) only when nothing else runs.

- **A private copy to share later:** the private one-line `openModality` in `brn-autocomplete-store.ts` copies the combobox store's private `modalityOf`. It is a candidate for a shared helper, owned by the combobox work.

- **Out-of-memory kills:** the pre-push hook runs `pnpm typecheck`. Pushing while a long check run (lint, the vitest set, e2e) is going can run out of memory and kill a process. That once killed `helm:lint` mid-run, and once failed a push. Run the checks in series, and push only after they finish.
- **One browser run at a time:** never run two vitest or Playwright runs at once.
- **Browser binaries in the container:** the Playwright version in the repo wants a newer chromium headless shell and ffmpeg (`ffmpeg-1013`) than some containers ship. In such a container, link the installed versions under the browsers directory, outside the repo. Do not commit anything for it.
- **Parity after a merge:** run `pnpm parity --all --update` and `pnpm parity --map`, then commit `PARITY.md`. Taking either side of a `PARITY.md` conflict can bring back a stale autocomplete row, and `pnpm parity --map --check` then fails.
- **CLI templates from the commit hook:** when helm files change, the commit hook regenerates the CLI templates. Keep that regeneration out of autocomplete commits.
- **Table cell format:** cells are `state | result | commands`. The fixture prints the reindex as `reordering@N` or `requeried@N`, and an automatic highlight origin as `~auto`.

## The `id` of the root

- `id` on `brnAutocomplete` names the text input. The input alone has it in the page, so `<label for>` reaches the input;
  the root element has no `id`. Before, a plain `id` was in the page twice.
- With the input inside the popup, the trigger has it, as in Base UI (`ComboboxTrigger.tsx:90`), and the input is
  `<id>-input`. Otherwise the trigger is `<id>-trigger`.
- All of them follow an `id` that changes. An `id` of the input or the trigger itself wins.
- A query that looked for the root by that `id` now finds the input or the trigger.
- The parts keep the key they registered with in the popover; only the `id` in the page changes. So `triggerId` in
  `openChangeDetails` is that key, and can differ from the `id` in the page: after a change, and for the trigger when the
  input is inside the popup. Two ways that do not work, each with a test:
  - a rename in the popover: it took several parts of one owner for a reused list. An open popup lost its anchor, and
    typing opened it at the clear button;
  - the `id` in the page as the key of the trigger: a trigger that stands before the input registered under the key of
    the input and did nothing when pressed.
- Two parts can still share a key when an app gives one part the id that another part registered with, for example the
  root `city` and an input inside the popup with the id `city-trigger`, or two triggers without an id. The last one
  takes the key. Main has it too. A generated key would prevent it, but `triggerId` in `openChangeDetails` is that key,
  and apps read it as the id of the trigger.
- Open, on main too, found by reading: with the trigger before the input, typing opens the popup at the trigger. An
  open that names no trigger takes the first part that registered. Combobox has a registry of anchors for this.
- Known limits, found by reading. When a page input is removed, no element has the root's `id`. With a page input and a
  popup input at once, the input and the trigger both have it, as Base UI's rules give too. With the input inside the
  popup, the trigger has no `aria-labelledby`, unlike Base UI (`ComboboxTrigger.tsx:167`), and `brnFieldLabel` renders no
  `for`; main has that too.
- Select and combobox do rename. Whether an open one loses its anchor there too was not checked.
- Specs: `brn-autocomplete-root-id.spec.ts`, `hlm-autocomplete-root-id.spec.ts`.

## The look of the text input inside its group

- Inside `hlmAutocompleteInputGroup` the input has the slot `input-group-control` and the classes of `hlmInputGroupInput`,
  as in 1.x and in shadcn: its `ComboboxInput` renders `<InputGroupInput>`. The theme draws the focus ring of the box from
  that slot, and in the nova style its disabled look. Before, the box showed no focus and the input had the outline of the browser.
- `hlmInputGroupInput` itself cannot be a host directive here: it brings the 1.x `BrnInput`, a second form control.
- The nearest box decides (`hlm-autocomplete-box.ts`): the group and the popup each name themselves. So an input in a
  popup that is written inside the group of its trigger keeps its own outline.
- Keep the two theme classes in two strings, each with its own utilities: the ratchet compares every theme class with
  shadcn's list for it (`shadcnParity`).
- An input without a group keeps the slot `autocomplete-input` and the outline of the browser, because no box shows the
  focus. shadcn has no such layout.
- The red look of an invalid box comes from `data-matches-spartan-invalid`, on one element per box: the input, or the
  trigger when the input is inside the popup. A trigger beside the input has no mark, or button styles would draw a
  second red border. Combobox gets the same rule in pull request 231.
- Changed with it, as in Base UI (`ComboboxTrigger.tsx:259`, `ComboboxInput.tsx:131-133`): the trigger always has
  `aria-invalid`, `data-invalid` and the `aria-describedby` of the field. The input has them too, except inside the
  popup, where the trigger is the combobox. A disabled input or trigger is not announced as invalid, a read-only one
  is. `aria-invalid` set by the app wins on both.
- The red box follows the control, the announcement follows each part. So the box stays red when the input alone is
  disabled, and the trigger beside it is still announced. `aria-invalid="true"` of the app marks the box too, as in shadcn;
  `aria-invalid="false"` takes the announcement away and leaves the red box, as in the date picker input. Select still
  marks from the form alone.
- An `aria-describedby` of the app stays, and the
  description of the field is added to it. Before, the input lost it.
- An autocomplete inside the popup of another one belongs to itself: its root resets `BRN_AUTOCOMPLETE_IN_POPUP`.
- Known limits, found by reading:
  - an invalid input without a group has the mark, but no theme rule draws it red, as before;
  - the model keeps the place of an input that is removed, so the trigger beside a removed input has no mark;
  - a trigger with button classes inside an input group, with the input in the popup: the group and the button are both
    red, because both theme rules match the one mark;
  - an input group inside the popup: the popup clips its ring, and the border colour is what shows the focus. Inside the
    popup of a combobox the theme removes that ring, and the input has no outline;
  - an input inside the popup keeps `data-valid`, `data-touched`, `data-dirty`, `data-filled` and `data-focused`,
    which Base UI resets; and the trigger has no `aria-labelledby` and no `aria-required`, which Base UI sets;
  - an input inside the popup of an autocomplete without a trigger is not described by the field, as in Base UI.
- Looked at in a browser: border, ring, radius and height of the red box are the same as in the 1.x autocomplete.
- Tests: "autocomplete-next focus ring" and "autocomplete-next invalid" in `apps/ui-e2e`, `hlm-autocomplete.spec.ts`,
  `hlm-autocomplete-input.spec.ts`, `brn-autocomplete-invalid.spec.ts`, `hlm-autocomplete-invalid.spec.ts`.

## Where the popup stands

- The popup is anchored on the input group, without a group on the input, and on the trigger when the input is inside the
  popup, as in Base UI (`ComboboxPositioner.tsx:52`) and 1.x. Before, it was the part that opened it, so the popup stood
  at the trigger after a press on it, and ended before the clear button after typing.
- The registry is the one of combobox (`BrnComboboxAnchorRegistry`, exported for this). A group belongs to the nearest
  root, so a nested autocomplete keeps its own.
- A press on the padding or an icon of the group is a press inside, so the popup stays open, as in Base UI
  (`AriaCombobox.tsx:1419`), combobox and 1.x. The press also
  focuses the input, or keeps the focus there, and opens the popup with `openOnInputClick` (`handleInputPress.ts`): the event
  `input-area-pressed`. A button, a link or a field of the app in the group is left alone (`brnComboboxInputAreaTarget`).
- With the input inside the popup, the popup focuses it when it opens (`initialFocus`, as combobox has it; on touch the popup
  itself, so that no keyboard comes up). Before, only a press on the trigger did. A press on a disabled group changes nothing.
- After a tap on the trigger the popup itself has the focus (`trigger-pressed` carries the press input). Otherwise the popup and
  our own list hand their focus on to the input (`popup-focused`), as Base UI's `ComboboxPopup` does. Both have `tabindex="-1"`;
  without it a list that scrolls is a tab stop and Tab never leaves the popup.
- With the input inside the popup, the popup is a focus region of the form control: going from the trigger into the popup does
  not mark the field as touched, as in Base UI. With the input beside the popup it is none, so the input counts as touched when
  the focus goes from it into the popup, as in Base UI (`ComboboxInput.tsx` `onBlur`).
- Recorded difference: Base UI's input marks the field at every blur, so there also when the focus goes from an input inside the
  popup back to the trigger or to a button in the popup. Here, as on main before, that waits until the focus leaves the trigger
  and the popup. Marking it needs a way to tell the form control about a blur of one part (`form-control-next`).
- Known limit, as in Base UI: a button or a link inside our own list hands its focus back to the input, so Tab cannot pass it.
  Put it beside the list, in the popup.
- Open, for `form-control-next`: a focus region that is removed while it holds the focus gives no command in the `host` scope, so
  the field can stay focused in browsers that fire no `focusout` then. And a region inside the
  host is heard twice, so an `onBlur` validator runs twice when the portal container is inside the autocomplete.
- Open, tests: `validationMode="onBlur"` with the focus in the popup, and a read-only popup that closes.
- Recorded difference: with the input inside the popup the default of `mousedown` on the trigger is always prevented. Base UI
  does not prevent it there. The popup or the input takes the focus, and closing returns it to the trigger, as there.
- Known limit, as in Base UI and combobox: an autocomplete whose group stands in the DOM inside the group of another one. A press
  on the inner group reaches the outer one too, which takes the focus.
- The helm default is `align: 'start'` and `sideOffset: 6`, as in 1.x, combobox and shadcn. `provideHlmAutocompleteConfig`
  changes it for an app, and `[align]` and `[sideOffset]` for one autocomplete.
- A clear button belongs into `<hlm-input-group-addon align="inline-end">`, as in 1.x and in shadcn's `ComboboxInput` (read
  in its published source). The addon has the padding. The stories and the migration row `helm-input` say so now.
- `HlmAutocompleteClear` has the look of that button itself (ghost, icon-xs), as shadcn's `ComboboxClear`. Do not add
  `hlmInputGroupButton` or `hlmBtn` to it: `BrnButton` of 1.x takes away its `tabindex="-1"`, so Tab stops at it, and its
  `disabled` on the first render. `hlm-autocomplete-clear.spec.ts` fails with either.
- Known limit: `aria-invalid="true"` of the app on a trigger with button classes beside the input adds a second red border.

## The list keys of 1.x

- `skipDisabledItems`: the arrow keys skip disabled options. `jumpKeys`: Home, End, PageUp and PageDown move the highlight in
  an open list, the page keys by ten options, also in a read-only autocomplete; in a closed one Home and End move the caret.
  Off by default, as in Base UI. Both are inputs of the root and keys of `provideBrnAutocompleteConfig`; the input wins.
- Names and rules are the ones of combobox. `brnListPageIndex` in core/pure is shared.
- The first ArrowDown opens the popup and highlights nothing without `autoHighlight`, as Base UI (`ac-36`).

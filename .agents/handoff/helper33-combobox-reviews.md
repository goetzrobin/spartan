# Reviews of combobox batch 3, unedited

Machine paths in the review texts below were replaced on 23 December (repository-relative paths; "the reviewer's scratch folder"). Nothing else in them was edited.

Each is the final report of a fresh agent that saw only the diff. The heading names the commit it read. What was
done about each finding is in the commits that follow it on the branch.

## Review of `8f5e01a1`

```text
explicit-state: changes needed

Range: `git diff origin/claude/combobox-config...8f5e01a1`. All paths are under `libs/brain/combobox-next/src/lib/`. I reproduced findings 1-3 and the model half of 5 by bundling the pure model with esbuild in the scratchpad and running event sequences through it. No vitest, Playwright, nx or ratchet was started, and the repo is untouched.

## Findings

**1. blocker: `brn-combobox-store.ts:275-276` (item 3, untrue event; also items 1 and 6)**
- **What:** on every `announce-opened` with `[inputValue]` bound, the store sends `input-value-input-changed`, whether or not the input changed. The true sender is `brn-combobox.ts` `ngOnChanges`.
- **Why it breaks:** `brnComboboxOpeningAnswered` (`model/brn-combobox-opening.ts:33`, reached from `nextBrnComboboxState`) treats that event as something that cancels a pending arrow opening. It resets `opening` to `'none'` even when the value is unchanged. The table already shows this: `model/brn-combobox-table-closing-arrow.test.ts:31`, column `/same`, loses `opening=first`.
- **Failing scenario (regression):** `<div brnCombobox [inputValue]="text()">` with no selection. Focus the input and press ArrowDown (or ArrowUp, or an arrow on the trigger).
  - `key-pressed` stores `opening: 'first'`, then `owner-open` leads to `announce-opened`. The extra event wipes `opening`, then `popup-opened` arrives.
  - The popup opens with nothing highlighted.
  - Model run without the extra event: `{kind:'item', key:'Apple', reason:'keyboard'}`. With it: `{kind:'none'}`.
- **Hidden state:** "the input value the parent supplied together with this open".
- **Explicit form:** carry it on the true event, e.g. `popup-opened { modality, inputValue: { kind: 'own' } | { kind: 'given', value } }`, and let `brnComboboxPopupOpened` apply it before deciding on the leftover. Remove the store send. Do not fix this by moving `input-value-input-changed` into the "keeps opening" list; the event would still be untrue.
- **Test gap:** I found no spec that presses ArrowDown on a closed combobox with a bound `[inputValue]` and expects the first item highlighted.

**2. should fix: `model/brn-combobox-popup.ts:21-30`, with `closeQuery` set at `:125` (item 2)**
- **What:** `leftover` works out "this is the text the close left" by comparing `inputValue` with `closeQuery`. `closeQuery` is the effective filter query, which is `''` when the text equals the selected label ignoring case and surrounding spaces. Base UI freezes the raw trimmed text (`AriaCombobox.tsx:453`, `setCloseQuery(query)`).
- **Failing scenario:** input in the popup, `[(inputValue)]`, selected value `Banana`. Type `banana` (or `Banana ` with a trailing space), press Escape, and click the trigger during the close animation.
  - The controlled echo puts `inputMode` back to `seeded`, so `closeQuery` is `''`. Neither comparison matches.
  - The text stays and no `input-clear` is emitted. Base UI clears it.
  - Model run: `banana` and `Banana ` are kept, `ban` is cleared, and uncontrolled `banana` is cleared.
- **Test gap:** the cbx-296 test covers only the uncontrolled case, so it does not see this.
- **Hidden state:** "the text the input held when the close began".
- **Explicit form:** store it on `closing`, separately from the filter query, for example `text: { kind: 'leftover', closedWith: string } | { kind: 'typed' }`, and compare with that.

**3. should fix: `model/brn-combobox-popup.ts:21-30` and `:125-126` (item 2)**
- **What:** every close is marked `text: 'leftover'`. Base UI sets `closeQuery` only when the query changed during that opening (`queryChangedAfterOpen`, `AriaCombobox.tsx:838-851`), and otherwise never runs the interrupted-reopen clear.
- **Failing scenario:** `multiple`, input in the popup, `defaultInputValue="ap"` (or a constant `[inputValue]`). Open, type nothing, press Escape, click the trigger during the animation. Here the text is cleared and `input-clear` is emitted (confirmed in the model run). Base UI keeps `ap`. The commit message says the clear happens "as Base UI does".
- **Hidden state:** "whether the query changed while this popup was open".
- **Explicit form:** a third case of the same union, e.g. `{ kind: 'untouched' }`, decided from a field on `open`. If the difference is intended, record it.

**4. should fix: `model/brn-combobox-table-starts.test.ts` (unchanged) and `brn-combobox-transition-table.spec.ts` `EXTRA_ROWS` (item 5)**
- **What:** `BrnComboboxClosingText` adds a sub-state that changes the outcome of `popup-opened`, but there is no start row for it. The new clear is not in the table either, because no closing row has its input in the popup: no `popup-opened` cell in the diff changed.
- **Failing scenario:** if a later edit makes `input-value-input-changed` or `value-changed` reset `text` to `'leftover'`, or makes `leftover` always return false, every table cell still passes. Only the specs in `brn-combobox-opening.spec.ts` and the browser tests could notice.
- **Explicit form:** add rows such as `closing/in-popup` and `closing/in-popup-typed`, with every column.

**5. should fix: `brn-combobox-trigger.ts:35` (behaviour, outside the seven items)**
- **What:** `data-list-empty` uses `_store.empty()`, which counts registered item directives, not `[items]`. While the popup is unmounted there are none, so the model returns `true` (confirmed).
- **Failing scenario:** `<div brnCombobox [items]="['apple','banana']">` before the first open. The closed trigger has `data-list-empty`, so a style such as `data-list-empty:opacity-50` applies to a combobox that has items. The cbx-711 test checks only after opening.
- **Note:** the input and the input area already behaved this way; this change copies it to the trigger.
- **Explicit form:** derive it from the collection when `[items]` is given, or from the open state.

**6. note: `brn-combobox-controlled-open.spec.ts`, end of the cbx-552 test**
- `style.remove()` runs only when every assertion passes. A failure leaves the 10 s close-animation style in the document for later tests in that file. Move it to `afterEach`.

## Checklist

1. **Stored state outside the model:** no new mutable fields, timers, effects or writable signals. `popupSide` (`brn-combobox-store.ts:129`) is a pure `computed`. The store's re-send at `:275-276` is a hand-made sync of an input into the model (finding 1).
2. **Re-derived modes:** `model/brn-combobox-popup.ts:21-30` (findings 2 and 3).
3. **Untrue events:** `brn-combobox-store.ts:276` (finding 1).
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** no `default:` branch and no optional state field. Table rows are missing for `text: 'typed'` and for closing with the input in the popup (finding 4).
6. **Coordination outside a model:** nothing across instances. The order "input value first, then opened" is decided in store code at `brn-combobox-store.ts:275-277` (finding 1).
7. **Ratchet:** no file under `tools/` changed, and there is no new `eslint-disable` or allowlist entry. The parity count goes from 474 to 506, which matches the 32 traces moved to covered and the `PARITY.md` totals. Existing table cells changed only to show the new `typed-while-closing` marker; no assertion was removed.

## Not verified

- That any spec passes, or that lint, typecheck and `pnpm ratchet --only explicitState --report` (a step in the skill) are clean. None were run.
- The "Proof: failed before / fails when ..." lines in `combobox-traces.md`.
- Finding 1 in a real browser. The model result is reproduced; the event order through the store and popover comes from reading the code.
- Base UI's own `useListEmpty` and `usePopupSide`. Their source (`utils/parts`) is not in the upstream folder, so finding 5 rests on this repo's behaviour, not a confirmed upstream difference.
- Line-by-line equality of every ported test. I compared cbx-446, 450, 453, 551, 552, 555, 859, 623, 624 and 625, and the start of 451 and 454. For cbx-296, 297, 480, 481, 486, 487, 499, 500, 699-704 and 710-715, I read only the ported version.
```

## Review of `a662271e`

```text
explicit-state: changes needed

Range: `origin/claude/combobox-config...a662271e`; HEAD is a662271e and the tree is clean. Paths are under `libs/brain/combobox-next/src/lib/`. I found no blocker: 4 should fix, 3 notes.

I did not run vitest, Playwright, nx or ratchet. I bundled the pure model with esbuild into the scratchpad and ran `nextBrnComboboxState` on event sequences. "Reproduced" means that model run, not a browser.

## Findings

**1. `model/brn-combobox-popup.ts:63-88` (`popup-opened` in `closing`), with `model/brn-combobox-steps.ts` `inputApplied` - items 2 and 5 - should fix**
- **Problem:** an arrow key that reopens a closing popup loses its highlight when leftover text is cleared.
- **Hidden state:** "this open is still waiting for its leftover text to be cleared". The arrow's `opening: 'first' | 'last'` is used up against the old filtered list. The clear then settles as `'cleared'`, which no longer knows about the arrow.
- **Scenario (reproduced):**
  - Input in the popup, no value, `autoHighlight` off. Type `an`, press Escape, then press ArrowDown on the trigger during the close animation.
  - The commands are: propose `""`, report-highlight `b` index 0 `keyboard`, scroll to `b`, report-highlight none.
  - The popup ends open and unfiltered with nothing highlighted.
  - `itemHighlighted` also fires for an item of a filtered list that is being discarded.
- **Parent-owned input value:** same final result. The highlight on `b` is lost when the parent echoes `""`.
- **Multiple with a selection, or `autoHighlight: 'always'` (reproduced):** the same item is reported twice, at index 0 and then at index 1.
- **Coverage:** a662271e promises "an arrow key open keeps its highlight when the parent owns the input value". That is tested only from `closed`. No row or test covers `closing/in-popup` with `opening` set.
- **Explicit form:**
  - When the combobox owns the text, settle the open state once, with the text already `''` and the pending `opening`.
  - When the parent owns it, keep the opening in the state, for example `opening: { kind: 'awaiting-clear', at }`, and answer it when `''` arrives.
- **Upstream:** I could not confirm which item Base UI highlights here. Its `queueMicrotask` branch also sets `activeIndex` to null after a cleanup clear with no selection. If you decide to match that, record it and still remove the false reports.

**2. `model/brn-combobox-input.ts:67` with `model/brn-combobox-parent-input.ts:12-19` - item 2 - should fix**
- **Problem:** whether the text changed while open is recorded per event source, not where the text changes. Untyped edits are missed when the combobox owns the text.
- **Scenario (reproduced):**
  - Popup input, uncontrolled. While open, an edit arrives with `typed: false` (autofill, or `insertReplacementText` from a spelling correction) and sets `an`. Close, then reopen during the animation.
  - `query` stayed `untouched`, so `an` stays and still filters the list.
  - With `[inputValue]` bound, the same steps do clear it, because the parent's echo goes through `written()`.
- **Base UI:** `handleQueryChanged` (`AriaCombobox.tsx:1279-1288`) marks any query change while open, whatever its source. It would clear in both cases.
- **Coverage:** the table has no row for an untouched open popup input. `open/in-popup-changed` cannot show this.
- **Explicit form:** set `query` in one place, `brnComboboxInputValueChanged` for `open`, and drop the per-source marking. Add an `open/in-popup` row.

**3. `model/brn-combobox-closing-text.ts:15-22`, used at `:101` and in `model/brn-combobox-parent-input.ts:17` - item 2 - should fix**
- **Problem:** `brnComboboxShowsLabel` ignores where the input is. Base UI's exemption is `single && !inputInsidePopup && inputValue === selectedLabelString`. Ours also applies to a popup input, and it compares loosely.
- **Scenario (reproduced):**
  - Popup input, value `Banana`, `[inputValue]` owned by the parent. While open, the parent writes `Banana`, for example from a button that mirrors the selection. Close, then reopen during the animation.
  - No clear is proposed, so the input reopens showing `Banana`.
  - A completed close clears it, so the result depends on whether the animation finished.
- **Explicit form:** apply the label exemption only for `beside-trigger`, or record the difference from Base UI.

**4. `model/brn-combobox-derived.ts:36-38` - item 2 - should fix**
- **Problem:** `state.list === 'absent' && state.entries.length === 0` works out "the items are not known yet" from two fields, then answers from `context.collection`. That collection is empty whenever `[items]` is not bound.
- **Scenario A (unbound result reproduced):**
  - A combobox with projected `brnComboboxItem`s and no `[items]` is marked `data-list-empty` from first render, and now on the trigger too. The mark goes away once the items register.
  - This contradicts the commit text "A closed list that has items is no longer marked with data-list-empty".
  - `InputInsideHost` in `brn-combobox-trigger-attributes.spec.ts` is exactly this case, but the attribute is not asserted there. The only never-opened test binds `[items]`.
- **Scenario B (from reading):** a closed list with `[items]` and text that matches nothing, or `limit` 0, is not marked. It becomes marked once the items register.
- **Explicit form:** a named derived state such as `items: 'unknown' | 'known'`, where unknown is never reported as empty.
- **Upstream:** the source of `useListEmpty` is not in the scratch copy, so I cannot say what Base UI does without `items`.

**5. `model/brn-combobox-model.ts:252` and `:77`, `brn-combobox-store.ts:275` - item 2 - note**
- Who owns the input value is now stated twice: `event.inputValue.kind` and `context.inputValueGiven`. The model accepts the contradictory pair `own` with `inputValueGiven: true`. The last test in `model/brn-combobox-opening.spec.ts` sends that pair, which the store can never produce.
- Explicit form: one source, for example `context.inputValue: BrnComboboxGivenInput` replacing the boolean.

**6. `model/brn-combobox-closing-text.ts:36-38` - item 2 - note**
- `text: { kind: 'typed' }` means "an edit happened", not "the text differs from what the close left".
- Scenario (model step reproduced): the parent refuses the open that typing asked for. The user types `ana`, goes back to `an`, then reopens. Ours keeps `an`. Base UI compares the text with `closeQuery` and clears it.
- Keep it if intended, but record it. A comparable difference, text typed back to the selected label, is asserted in the tests but not recorded as a difference from Base UI.

**7. `model/brn-combobox-closing-text.ts:20-21` - item 2 - note**
- The label comparison duplicates the one in `brnComboboxTypedQuery` (`model/brn-combobox-query.ts`). One helper should serve both.

## Checklist

1. **Stored state outside the model:** none found. `query` and `text` live in the model; `popupSide` is a `computed`.
2. **Re-derived modes:** findings 1-7.
3. **Untrue events:** none found. `popup-opened` is sent from the popover's announcement and carries the bound input value.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** no `default:` and no optional state fields. The new `popup-opened/given` column and three new rows are filled in. Missing rows: `open/in-popup` untouched, and `closing/in-popup` with an arrow opening (findings 1 and 2).
6. **Coordination outside a model:** none found.
7. **Ratchet:** none found. The diff touches nothing under `tools/`, and adds no lint disable or allowlist entry. The parity baseline rises from 474 to 506, matching the 32 newly covered traces in `PARITY.md` (395 to 427). The edited existing assertion in `model/brn-combobox-input-value.spec.ts` got stricter.

## Checked and fine

- `defaultOpen` with an initial text is not wrongly marked as changed: the popover defers that open until after the combobox initialises.
- Commitlint passes on the range.

## Not verified

- That any spec, typecheck, lint, format or ratchet run passes.
- The "Proof: fails when ..." and "failed before ..." lines in `combobox-traces.md`. They need mutation runs or runs of older code.
- Browser behaviour of findings 1-4, including the parent echo timing.
- Full equivalence of all 32 traces. I compared only cbx-446, 450, 451, 552, 555, 623 and 711 with the upstream tests, and their main assertions match. The 451 and 623 entries were adapted; 623 records why.
```

## Review of `d2703c7cb`

```text
explicit-state: changes needed

Scope: `git diff 20d0ec71...d2703c7cb`. HEAD is d2703c7cb and the tree was clean when I started; I changed nothing in the repo. I bundled the pure model with esbuild and ran event sequences through it (`the reviewer's scratch folder (not kept)/xreview/a.ts`). "Model run" below means I saw the result there. "By reading" means I only read the code. Paths are relative to `libs/brain/combobox-next/src/lib/`.

## Findings

**1. `model/brn-combobox-list.ts:58-60` and `:80-82`, `model/brn-combobox-popup.ts:55-57`. Items 2 and 5. Should fix.**
- **Hidden state:** whether the parent has answered the requested clear. `awaiting-clear` ends only when something gets highlighted, on a `cleared` or `typed` settle, or on close. When the parent owns the text, typing arrives as `input-value-input-changed` (reason `none`), which settles as `list`. No directive sends `input-value-changed`. So neither a refused clear nor later typing ends the wait.
- **Failing scenario (model run):**
  1. The parent owns `inputValue`, the input is in the popup, nothing is selected and autoHighlight is off.
  2. Type "ap", press Escape, then ArrowDown on the trigger during the close animation. The parent ignores the `input-clear`.
  3. The popup is open with "ap" and nothing is highlighted, although an arrow key opened it.
  4. The user types "apr". The state is still `awaiting-clear=first`.
  5. The user deletes all the text. Apple is highlighted and `report-highlight {index: 0, reason: 'keyboard'}` is sent, for an arrow key pressed long before.
- The same thing happens if the parent answers with other text. The table row `open/awaiting-clear` × `input-value-input-changed` records it: "Ch" keeps `awaiting-clear=first`.
- **Explicit form:** decide the outcome for an answer that is not empty. In `awaiting-clear`, any `input-value-input-changed` with non-empty text, and any `input-edited`, should settle the wait, probably by applying `at` to the list as filtered. A parent that refuses without writing anything sends no event, so the wait must also end on the next user event. Add a refusal test beside `brn-combobox-opening.spec.ts` "keeps the arrow key highlight waiting…", which covers only acceptance.

**2. `model/brn-combobox-closing-text.ts:27-33` and `:80-86`, called from `model/brn-combobox-input.ts:124`. Items 1 and 2. Should fix.**
- **Hidden state:** whether the text is the initial text or a change made while open. The model infers it from whether `popup-opened` arrives before or after the first `input-value-input-changed`.
- **Why the order matters (by reading):** `BrnPopover` is a host directive, so its `ngOnInit` sends `created-open` synchronously (`popover-next/src/lib/brn-popover.ts:237`). `BrnCombobox.ngOnInit` sends the initial text only afterwards (`brn-combobox.ts:272-276`). With `[open]="true"` the open is deferred to a microtask, so the order is reversed.
- **Failing scenario (model run of that order):**
  1. `defaultOpen` with `defaultInputValue="ap"` and the input in the popup. The user types nothing.
  2. Press Escape, then reopen during the close animation. "ap" is cleared and `input-clear` is emitted.
- With `defaultOpen` and `[inputValue]="'ap'"`, the parent is also asked to clear.
- Base UI does not mark the query changed at mount, and excludes `initialDefaultInputValue` (`AriaCombobox.tsx`, `handleQueryChanged`), so it keeps the text. The spec "keeps an initial text the user never changed" covers only a combobox that starts closed.
- **Explicit form:** make the seed a fact of its own, for example an `input-value-seeded` event that leaves `query` untouched, or pass the initial text to `brnInitialComboboxState`. Add a `defaultOpen` test.

**3. `model/brn-combobox-popup.ts:88` with `model/brn-combobox-closing-text.ts:104-106`. Item 2. Should fix.**
- **Hidden state:** whether the current text has already been offered for clearing. A cleared reopen resets `query` to `untouched` when the combobox owns the text. When the parent owns it, `query` stays `changed`, even after the parent accepts the clear, because `brnComboboxQueryAfter` never goes back. Base UI calls `setQueryChangedAfterOpen(false)` in both cases (`handleInterruptedReopen`).
- **Scenario A (model run):**
  1. The parent refuses the clear, then the user closes and reopens again without typing.
  2. A second `input-clear` is emitted. By reading, Base UI asks only once, because the query did not change.
- **Scenario B (model run):**
  1. Banana is selected. Type "ap", press Escape, reopen, and the parent accepts the clear.
  2. Press Escape without typing. The parent writes "Banana" during the animation, then the popup reopens.
  3. `input-clear` is emitted for text the parent wrote. The closing state was `left ""` although nothing was changed since the reopen.
- **Explicit form:** set `query: 'untouched'` for `asked-to-clear` as well as `cleared`, so only a later text change marks it `changed`.

**4. `model/brn-combobox-derived.ts:37-38`. Item 2. Note.**
- **Hidden state:** "are the items known?", worked out from `kind === 'open' || list === 'rendered' || entries.length > 0`.
- **Model runs:**
  - Just opened, with a non-empty collection and no item registered yet, the list counts as empty. `kind === 'open'` skips the collection that could answer. I did not check whether this is ever painted.
  - Closed, never rendered, with text "zzz" that matches nothing, the list counts as not empty. Base UI filters `items` while closed too, so it probably reports empty.
- **Explicit form:** a named derived union such as `unknown | from-collection | registered`, with one answer for each.

**5. `model/brn-combobox-steps.ts:266`. Item 2. Note.**
- **Hidden state:** "this step already applied its own clear", recognised by `reason === 'input-clear'` and equal text. The reopen writes `inputValue: ''` itself and also emits the proposal, and this guard stops it being applied twice.
- I found no failing case: every other `input-clear` source fires only on non-empty text. A future `input-clear` with equal text would silently skip its settle.
- **Explicit form:** apply the text in one place only, or mark the command as already applied.

**6. `model/brn-combobox-opening.spec.ts`, "keeps retyped text after a refused open, where Base UI compares it…". Parity rule, outside the checklist. Note.**
- This is a deliberate difference from Base UI, but only the spec title says so. The diff adds no entry in `combobox-traces.md`, and AGENTS.md asks for differences to be recorded.

**7. `model/brn-combobox-table-columns.test.ts:229`. Item 5. Note.**
- `popup-opened/given` always gives "Cherry", so no table cell shows the `asked-to-clear` result (parent text equal to the text left). Only separate specs cover it. A `popup-opened/given-same` column would have shown finding 3.

## Checklist

1. Stored state outside the model: no new fields, containers, timers or flags. Finding 2 depends on lifecycle hook order.
2. Re-derived modes: findings 1 to 5.
3. Untrue events: none found. The diff adds no event types and no new sends.
4. Intercepted outputs: none found.
5. Undecided pairs: no `default:` and no optional state fields. The new state kinds have table rows, but findings 1 and 7 apply.
6. Coordination outside a model: none found.
7. Ratchet: none found. Nothing under `tools/` changed, there is no new `eslint-disable`, and no assertion was removed. The parity `baseline.json` "done" count went from 475 to 507, which is upward progress and not a ratchet allowance.

## Not verified

- I ran no vitest, Playwright, nx, typecheck, lint or ratchet, as instructed. I did not confirm that the specs pass, that the transition table matches the model, or that the parity counts (507, 428/843) are right.
- I did not reproduce any finding in a browser. The hook order in finding 2 is from reading.
- Base UI behaviour is from reading its source, not running it. `useListEmpty` is not in the supplied files, so the comparison in finding 4 is an inference. What Base UI highlights after a refused clear is also unchecked.
- I did not re-check the "Proof: fails when…" lines in the traces. I compared only some of the newly covered traces with their upstream tests (cbx-551, 552, 555, 623, 624, 625, 711 and 859; 446 and 454 in part) and found no weakened assertion there.
```

## Review of `96edb37d7`

```text
explicit-state: changes needed

Reviewed `git diff 20d0ec71...96edb37d7`. I bundled the pure model of both commits with esbuild and ran event sequences through each. No tests, nx or ratchet were run and nothing in the repository was changed. Paths are relative to `libs/brain/combobox-next/src/lib/`. I found no blocker.

## Findings

**1. should fix. `model/brn-combobox-popup.ts:55-58`, `model/brn-combobox-list.ts:58-60` and `:74`. Items 2 and 5.**
- **Hidden state:** whether an arrow-key opening is still waiting for the parent's clear when auto highlight also picks an item.
- **Problem:** `awaiting-clear` is settled with cause `listed`. With `autoHighlight` on, that settle highlights the first match of the old text. `openingAfter` then sees a highlight and drops the wait at once.
- **Scenario (run in the model):**
  - Setup: input in the popup, `autoHighlight` `when-filtered` or `always`, items Apple/Banana/Cherry, no selection.
  - Steps: type "an", close, press ArrowDown or ArrowUp during the close animation, popup reopens, text is cleared.
  - Combobox owns the text: ArrowDown highlights Apple, ArrowUp highlights Cherry.
  - Parent owns the text and accepts the clear: both arrows leave Banana highlighted in the full list. The state is already `settled` when the parent's `''` arrives.
  - `trigger-key-pressed` ArrowDown gives the same result.
- **Test gap:** the reopen specs for this case only use `autoHighlight: 'off'`.
- **Explicit form:** while `opening.kind === 'awaiting-clear'`, place no automatic highlight. Only the parent's answer or a user event should leave that state. Add specs with auto highlight for both arrows.

**2. should fix. `model/brn-combobox-table-starts.test.ts:110` and `:120-122`. Item 5.**
- **Hidden state:** a popup-input close whose text nobody changed (`text.kind === 'untouched'`).
- **Problem:** the new union `BrnComboboxClosingText` has three kinds, but the table has in-popup closing rows only for `left` and `typed`. `rowOf` maps an untouched in-popup close to `closing/in-popup`, which is the `left` row, although the outcomes differ.
- **Scenario (run in the model):** seed "an", open, close, `popup-opened`. The state keeps "an" and sends no command. The row that `rowOf` names expects `open ""` plus `input "" input-clear`. The table's coverage checks cannot notice the missing row. Only `brn-combobox-opening.spec.ts` covers a few of these pairs.
- **Explicit form:** add `closing/in-popup-untouched`, and let `rowOf` switch over `text.kind`.

**3. should fix. `model/brn-combobox-input.ts:67` and `:98`, with `model/brn-combobox-closing-text.ts:23-25`. Items 2 and 5.**
- **Hidden state:** whether text typed during the close was actually taken.
- **Problem:** `typed` is recorded when the edit is requested, while the open state's `query` is recorded when the text changes. `typed` is also never replaced when the parent later writes a different value.
- **Scenario A (run in the model):** the parent owns the text and `open`. Type "an", close, type "a" while closing; the parent refuses both the text and the open. Press the trigger. The input still holds the leftover "an", but no clear is asked for. Base UI's `handleInterruptedReopen` would clear it, because `inputValue.trim() === closeQuery`.
- **Scenario B (run in the model):** Banana is selected. Type "an", close, type "ana" while closing (open refused), then the parent writes "Banana". The reopen keeps "Banana". Base UI clears it through `inputValue === selectedLabelString`.
- The difference recorded under `cbx-297` covers retyped text that was accepted. It does not cover refused text or a later parent write.
- **Explicit form:** set `typed` when the typed value arrives, and move to another kind on a parent write. Otherwise record both differences in the traces and add specs.

**4. note. `model/brn-combobox-seed.ts:9`, with `model/brn-combobox-list.ts:74-88`. Item 5.**
- **Hidden state:** whether the items that the opening waits for have registered.
- **Problem:** seeding `''` into an open popup now settles with cause `cleared`, which drops `awaiting-items`. The base commit returned `unchanged` here, because the value was equal.
- **Scenario (model only):** Cherry selected, `popup-opened`, `input-value-seeded ''`, then the items register. Base highlights Cherry; head highlights nothing.
- **Reachability:** I found no component path to this order. `defaultOpen` and `[open]="true"` both reach the open state through `queueMicrotask` (`popover-next/src/lib/brn-popover.ts:236-238`, `brn-popover-runner.ts:83`), so the seed in `ngOnInit` comes first. The model spec "keeps an initial text that arrives after the popup opened" does declare the pair valid.
- **Explicit form:** a seed keeps `opening`, or returns unchanged when the text is equal.

**5. note. `model/brn-combobox-opening.ts:69`. Items 2 and 5.**
- **Hidden state:** which events count as the user moving on.
- **Problem:** every event outside the keep list ends `awaiting-clear`, except `input-value-input-changed`. That includes events that are not user actions: `item-hovered` with `moved: false`, `items-left` for touch, and `value-settled`. The commit message says the wait ends with "the parent's answer or the next user event".
- **Scenario (run in the model):** ArrowDown reopens the popup, a pointer event without movement arrives over an item, then the parent clears its text asynchronously. Nothing is highlighted. If the parent clears in the same tick, this does not happen.
- **Explicit form:** an exhaustive switch that lists the events ending the wait.

**6. note. `model/brn-combobox-derived.ts:36-39`. Item 2.**
- **Hidden state:** whether the list's items are known.
- **Problem:** the mode is worked out from `list`, `entries.length`, `context.collection` and `state.kind`. I have no failing scenario for it.
- **Explicit form:** one derived union, for example `unknown | from-collection | registered`, with a switch over it.

**7. note. `brn-combobox-input-area.ts:26`. One concept, one definition; no checklist item.**
- `popupSide` moved into the store (`brn-combobox-store.ts:129`) and the input and trigger use it. `BrnComboboxInputGroup` keeps its own identical `_popupSide`. Nothing fails today; the two copies can drift. Use `_store.popupSide()`.

**8. note. `model/brn-combobox-closing-text.ts:27-33`. Unrecorded Base UI difference.**
- **Scenario (run in the model):** the parent holds `inputValue="ap"` and refuses every edit. Open, type "x", close, reopen. Head asks for no clear. From the Base UI source, `setInputValue` sets `queryChangedAfterOpen` even when the controlled value stays the same, so the reopen asks for `input-clear`.
- Record the difference, or match it.

## Checklist

1. **Stored state outside the model:** none found. The new state is in the model's `query`, `text` and `opening` fields; the directives add only `computed` values.
2. **Re-derived modes:** findings 1, 3, 5 and 6.
3. **Untrue events:** none found. `input-value-seeded` is sent only from `brn-combobox.ts:277`, for the initial text.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** findings 1 to 5. No new `default:` branch and no new optional state field.
6. **Coordination outside a model:** none found.
7. **Ratchet:** none found. `tools/` is not in the diff, and no suppression, skipped test or `effect` was added. The items-rendering rows were split across files without losing any. The parity `done` count rose from 475 to 507, which matches the 32 traces newly marked covered in `PARITY.md`.

## Could not verify

- That any test passes, or the "Proof: fails when ..." claims in the traces. I did not run them.
- `pnpm ratchet --only explicitState --report`, lint, typecheck and format. The skill asks for the ratchet report, but you told me not to start it.
- Findings 1, 3, 5 and 8 in a browser. They come from the pure model plus reading the directives.
- Base UI results in findings 3 and 8. I read them from `AriaCombobox.tsx` and did not execute it.
- `data-list-empty` against Base UI, especially a closed list with unknown items. `useListEmpty` is not in the supplied sources.
- Whether `data-list-empty` appears briefly on the first open when `[items]` is not given. The model reports empty between `popup-opened` and the first `item-added`.

The bundles and scripts are in `the reviewer's scratch folder (not kept)/esr-96edb`; run `run.mjs` and `run2.mjs` there with node.
```

## Review of `a6a0ada64`

```text
explicit-state: changes needed

Reviewed `git diff 96edb37d7..HEAD -- libs/brain/combobox-next` (HEAD a6a0ada64). I bundled the pure model at both commits with esbuild and ran the same event sequences through each. I ran no browser, vitest, nx, lint, typecheck or ratchet. Paths are relative to `libs/brain/combobox-next/src/lib/`.

## Findings

### 1. BLOCKER (regression): typing during the close animation is wiped when the parent owns `inputValue`
- **Where:** `model/brn-combobox-closing-text.ts:88-93`, used by `reopening` in `model/brn-combobox-popup.ts`. Checklist item 2.
- **Scenario:** input inside the popup, `[inputValue]` bound, `[open]` not bound. Type "an", press Escape, then type "a" while the popup is closing.
- **Cause:**
  - `onInput` (`brn-combobox-input.ts`) sends `input-edited("ana")`, and the parent writes its signal.
  - In the same task, `_requested` sends `owner-open`. The popover reopens and announces synchronously, so `popup-opened` arrives before change detection.
  - `context.inputValue` is therefore still "an". That equals `left` and differs from the typed "ana", so the text counts as leftover.
- **Model output:**
  - Old: `popup-opened => open ... query-changed`, no command.
  - New: `popup-opened => open ... | input "" input-clear`. Multiple mode does the same.
- **Effect:** the parent's last write is "", so both the new keystroke and the query are lost.
- **Reachable:** yes, with ordinary typing, including `[(inputValue)]`. I established the synchronous path by reading `BrnPopover.send`, `brnReopen` and `brnAnnounced`, not in a browser.
- **When `[open]` is also controlled:** if both inputs arrive in one render, the text is kept ("ana" stays). It still fails if the parent normalises the text: typing "an " that the parent trims to "an" is cleared.
- **Upstream:** `AriaCombobox.tsx` `handleInterruptedReopen(isInputChange)` never clears on an `input-change` reopen. Its comment says `inputValue` "is still the pre-keystroke value and the typed filter always survives".
- **Hidden state:** "whether typing caused this reopen". It is guessed by comparing strings, which cannot tell "the parent refused" from "the parent has not rendered yet".
- **Explicit form:** carry the cause. Either put the open reason on `popup-opened`, or keep a field on `closing` such as `reopenAskedBy: 'typing' | 'other'`. Never clear when it is typing.
- **The tests lock the bug in:**
  - `model/brn-combobox-opening.spec.ts:268` ("asks to clear the left text when the parent refused what was typed while closing") is exactly this event sequence.
  - So is the row at `model/brn-combobox-table-closing-in-popup.test.ts:278`.
  - The only directive tests that type while closing use a combobox that owns its text (`brn-combobox-reopen-popup-input.spec.ts`, cbx-297 and the next one). A parent-owned version is missing.

### 2. BLOCKER for the commit: a committed test does not match the committed model
- **Where:** `model/brn-combobox-opening.spec.ts:249` at HEAD expects ArrowUp to highlight `'d'`.
- **Cause:** `d` ("Date") is disabled in the fixture and the opening highlight skips disabled items, so the model gives `'c'`. I confirmed that in the bundle with `autoHighlight: 'always'`. `when-filtered` uses the same code path.
- **State of the tree:** there is an uncommitted edit changing `'d'` to `'c'`. It was there before I started and is not mine. It needs committing.
- **Reachable:** not a user bug, but the test job should fail at HEAD.

### 3. SHOULD FIX (regression): if the parent refuses the clear, the automatic highlight never comes back
- **Where:** `model/brn-combobox-list.ts:100-101` and `endsClearWait` in `model/brn-combobox-opening.ts`. Checklist item 2.
- **Scenario:** parent-owned text, `autoHighlight` on. Type "an", press Escape, press ArrowDown on the trigger while closing, and the parent ignores `input-clear`.
- **Model output:**
  - Old: `b` stays highlighted and Enter picks it.
  - New: the highlight is removed (`report none`). List changes and pointer leave do not restore it, and Enter closes the popup without picking.
- **Late effect:** if the parent writes a new text such as "ch" much later, the old arrow opening is applied then, as a keyboard highlight.
- **Reachable:** yes. The specs already have such a parent (`refusesClears`), but not combined with `autoHighlight`.
- **Hidden state:** "whether the parent has already answered the clear". The model has no refused outcome.
- **Explicit form:** a command that awaits the render after the clear, plus a true event such as `input-clear-settled { taken }`. On refusal, apply the opening highlight to the list as it stands.

### 4. SHOULD FIX: `value-settled` no longer ends the wait, and applies the opening highlight before the clear
- **Where:** `model/brn-combobox-opening.ts:95`. `committed` settles with cause `'list'`, which `awaitedOpening` accepts.
- **Scenario (model run):** multiple, value `[Banana]`, query "an". Press Banana, close, ArrowDown, reopen, then `value-settled { taken: true }`, then the parent clears.
- **Model output:** `b` gets a keyboard highlight in the still filtered list, and the clear then removes it. The end state has no highlight.
- **Reachable:** probably not by hand. As far as I read it, the proposal settles within about one render, so close, arrow and reopen would all have to happen before that.
- **Table gap:** the `value-settled` cells in `model/brn-combobox-table-awaiting-clear.test.ts` say `same` only because that start state has no pending proposal.
- **Explicit form:** let only `input-value-input-changed` (or the event from finding 3) satisfy `awaiting-clear`, not every cause other than `'listed'`.

### 5. SHOULD FIX: the transition table cannot see the new fields
- **Where:** `model/brn-combobox-table-fixture.test.ts:140`. Checklist item 5.
- **Problem:** `typed` now has `text` and `left`, but `describeState` still prints only `typed-while-closing`. States that reopen differently look the same, and `left: null` versus a string has no separate row.
- **Failing scenario:** a change that drops `left` when typing would alter no closing cell, only the later reopen cell.
- **Fix:** print both fields and add a start for typed with `left: null`.

### 6. NOTE: a real pointer move no longer ends the wait
- **Where:** `model/brn-combobox-opening.ts:99`.
- **Scenario:** with `highlightItemOnHover` false, reopen by arrow, move the pointer over an item, then the parent clears.
- **Model output:** `modality: pointer` together with a keyboard highlight on `a`. The old model left no highlight.
- **Reachable:** only if the parent answers late, because the window is normally one render. With the default hover setting, a move over a rendered item highlights it and ends the wait.

### 7. NOTE: composing stores a text the user did not type
- **Where:** `model/brn-combobox-input.ts:98` passes `state.inputValue` as `typed.text`.
- **Effect:** the field really means "text to protect" there. I found no user-visible failure in the sequence I ran.

### 8. NOTE: the recorded difference has no reason
- **Where:** `libs/brain/combobox/parity/combobox-traces.md:1214` (cbx-446).
- **Problem:** it says Base UI asks to clear and we do not, but not why. AGENTS.md says Base UI wins and differences must be justified. From the source, the description of Base UI looks correct.

## Checklist
1. Stored state outside the model: none found. The input group now reads the store's identical `popupSide` computed.
2. Re-derived modes: findings 1 and 3 (`brn-combobox-closing-text.ts:88-93`, `brn-combobox-list.ts:100-101`).
3. Untrue events: none found. Finding 7 is a misnamed value, not an event.
4. Intercepted outputs: none found.
5. Undecided pairs: no `default:` and no optional state field. The table gaps are findings 4 and 5.
6. Coordination outside a model: none found.
7. Ratchet: no file under `tools/` changed in this range, and I saw no new `eslint-disable`. The counts were not run. Finding 1's test and table row assert the regression.

## Checked and found fine
- `brnComboboxSeeded` returning early on equal text. It skips the `seeded` input mode, but input registration sets that anyway, and I found no visible difference.
- A combobox that owns its text and is typed into while closing keeps the text.

## Not verified
- Findings 1 and 3 in a real browser. They come from model runs plus reading the directive and popover code.
- The actual test, lint, typecheck and ratchet results, including the failure in finding 2.
- What Base UI highlights after a refused clear (finding 3).
- The exact settle timing behind "probably not reachable" in finding 4.

I changed nothing in the repository. My scripts are in `the reviewer's scratch folder (not kept)/reviewer-a6a0` (`s.mjs` and `s2.mjs`, run against `old.mjs` and `new.mjs`).
```

## Review of `c912e1b64`

```text
explicit-state: changes needed

No blockers: no state outside a model, no untrue event, no intercepted output, no raised baseline. There are five should-fix findings and three notes.

I bundled the model at a6a0ada64 ("old") and at HEAD ("new") with esbuild and ran the same event sequences through both. Findings 1, 2 and 3 are those runs. The bundles and `run.ts` are in the reviewer's scratch folder (not kept)/small-review. The repository is unchanged. I did not run vitest, Playwright, nx or ratchet.

Paths below are relative to libs/brain/combobox-next/src/lib unless they start with `libs/`.

## Findings

**1. should fix (item 2, plus the "no weakened test" part of item 7): `model/brn-combobox-closing-text.ts:71-74`**
- **Hidden state:** "this reopen was asked for by typing". `typed` only says that something was typed at some point during the close. Every later reopen is now treated as the typing reopen.
- **Scenario A (simulated):** the parent owns `inputValue`, the input is in the popup, and the query is "an".
  1. Press Escape. During the exit animation, delete all the text.
  2. The parent refuses the empty text, so "an" stays. Empty text sends no open request.
  3. Click the trigger.
  - Old: `propose-input-value ""` with reason `input-clear`.
  - New: no command. The popup opens filtered to "an" with `query-changed`.
- **Scenario B (simulated):** the user types "ana", and the parent refuses both the text and the open. A trigger click then keeps "an", where the old code asked for a clear.
- **Reachable by a user:** yes.
  - A needs only a parent that refuses empty text; uncontrolled `open` is enough.
  - B also needs a parent that refuses the open.
  - Both must happen inside the exit animation.
- **Base UI differs:** `handleInterruptedReopen(isInputChange)` (AriaCombobox.tsx, about line 776) skips the clear only when this reopen's reason is `input-change`. In A and B it clears.
- **The recorded reason is not convincing:** `libs/brain/combobox/parity/combobox-traces.md:842` says the two reopens "cannot be told apart".
  - `popup-opened` really does carry no reason; `announce-opened` only has `by`.
  - The model already solves the same problem for arrow keys. `opening: 'first' | 'last'` is set when the open is requested, and `brnComboboxOpeningAnswered` drops it on any unrelated event.
- **Tests:** two model tests that asserted the clear were replaced by one asserting the opposite: "asks to clear the left text when the parent refused…" and "clears a selected label the parent wrote over the text…". The `popup-opened/given-left` table row was flipped too. AGENTS.md says Base UI wins, so this needs a fix or the owner's explicit decision.
- **Explicit form:** a one-shot closing field such as `reopen: 'none' | 'asked-by-typing'`, set with the `open input-change` request and dropped by the next unrelated event. Keep the left text in `typed`. The alternative is an engine change that puts the open reason on `announce-opened`.
- The main bug is fixed. Typing "ana" and reopening before the parent answers no longer proposes a clear (old: it did; new: it does not).

**2. should fix (item 2): `model/brn-combobox-closing-text.ts:23-25` with `model/brn-combobox-popup.ts:43`**
- **Hidden state:** "a text proposal is still unanswered by the parent".
- **Scenario (simulated):** the parent answers asynchronously, for example with a debounce.
  1. The query is "an". Press Escape and delete all the text while closing.
  2. Press ArrowDown before the parent has written "".
  3. The popup reopens, then "" arrives.
  - Old: waits, then highlights Apple.
  - New: highlights Banana from the stale list, then ends with no highlight at all.
- **Reachable by a user:** only with a parent that answers late. A parent that sets a signal synchronously should have rendered before the next key.
- **Explicit form:** the change in finding 1 also fixes this, because an arrow reopen would no longer count as a typing reopen.

**3. should fix (item 2): `model/brn-combobox-opening.ts:84-86`**
- **Hidden state:** "the pointer took over the highlight". `event.moved` stands in for it, but a move takes the highlight only when `highlightItemOnHover` is on and the item is rendered.
- **Scenario (simulated):** `[highlightItemOnHover]="false"`, a parent-owned value, and a late parent answer. ArrowDown reopens a closing popup, the mouse moves over an item, then the parent writes "".
  - Old: Apple is highlighted.
  - New: nothing is highlighted, although hovering is configured to do nothing.
- The table row `item-hovered/off` in `model/brn-combobox-table-awaiting-clear.test.ts` was changed to accept this.
- **Reachable by a user:** only with a late-answering parent.
- **Explicit form:** end the wait in `hovered()` (`model/brn-combobox-steps.ts`), where the pointer highlight is actually set.

**4. should fix (item 5, a lost case in the new model): `model/brn-combobox-group-element.ts:1-2` and `:28-36`**
- **Hidden state:** "which other input groups are still registered". The state holds only one element.
- **Scenario (from reading the code, not run in a browser):** one combobox has two input groups, A and B, for example two responsive layouts.
  - Both present: the anchor is now the last one registered, B. The old `contentChild` gave the first, A. `store.input()` still returns the first registered input, so anchor and input can belong to different groups.
  - B removed by `@if`: the state becomes `none` although A is still there, and the popup anchors to the bare input. The old code kept A.
- An ordinary swap of one group for another is safe, because unregistering compares the element.
- **Reachable by a user:** yes, but only in an app with two groups in one combobox.
- **Explicit form:** hold `elements: readonly Element[]`, add and remove by element, and derive the anchor with a stated rule. `BrnPopoverInsides.register`, used on the line above in `brn-combobox-input-area.ts:30`, already registers these elements, so check whether it can be reused.
- The spec covers every kind and event pair, but not "second group removed while the first remains".

**5. should fix (tests): the 86ffb39f6 changes lack coverage for the cases above**
- The new browser test covers only uncontrolled open with a parent that accepts at once. Nothing at directive level covers a refusing parent, a late parent, or hover during the wait.

**6. note: `model/brn-combobox-popup.ts:52`**
- With `autoHighlight` and a parent-owned value, an arrow reopen now reports two highlights. First Banana from the stale list (reason `none`, plus a scroll), then Apple (reason `keyboard`) once the parent clears. The old code reported only Apple.
- An app listening to `itemHighlighted` sees the extra one, even with a synchronous parent. This is probably the price of keeping the automatic highlight when the parent refuses. I did not verify what Base UI emits.

**7. note: `model/brn-combobox-list.ts:73-75`**
- If the parent refuses the clear, `awaiting-clear` now sits beside a visible automatic highlight. It lasts until a user action or any later parent write.
- Simulated: ArrowUp reopen, refusal, then an unrelated parent write "e". The highlight jumps from Banana to the last match. The old code jumped too, but from no highlight. No event says "the parent refused".

**8. note, not caused by these commits: `brn-combobox.ts:252`**
- `triggers` and `_chips` are still `contentChildren`. By the same reasoning as this fix, they should miss a trigger or chip inside a wrapping component and pick up those of a nested combobox. The new `WrappedField` test has such a trigger but checks only the anchor.

## Checklist

1. **Stored state outside the model:** none found. The registry state lives in `brnProgram` (`brn-combobox-group-registry.ts:12`).
2. **Re-derived modes:** findings 1, 2 and 3.
3. **Untrue events:** none found. The group sends its own registration and removal, and dependency injection resolves the nearest combobox.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** no missing pair, no `default:`, no optional field. Finding 4 is a case the state cannot represent.
6. **Coordination outside a model:** none found. `positioningAnchor()` (`brn-combobox.ts:279-284`) only orders given anchor, group, input.
7. **Ratchet:** neither commit touches `tools/ratchet`; no new disable or allowlist entry. Two assertions were reversed (finding 1).

## Not verified

- That the specs, type check, lint and ratchet pass. I ran none of them.
- Any browser behaviour, including the two-group case and the timing of synchronous parents. Reachability is judged from the directive code.
- Base UI's behaviour with several input groups. `ComboboxInputGroup.tsx` is not in the `up` folder.
- The "Proof: fails when…" line for `cbx-269`. The tag is now on two tests, in `brn-combobox-anchor.spec.ts:31` and `brn-combobox-default-anchor.spec.ts:112`. I did not check whether the parity tooling accepts that.
- That registering a group in its constructor never triggers an Angular signal-write error. `registerInside` on the line above registers at the same moment, so I expect it to be fine.
```

## Review of `092b6fdf9`

```text
explicit-state: changes needed

Reviewed `092b6fdf9`. No repo files changed; no vitest, Playwright, nx or ratchet run. I ran event sequences through the esbuild-bundled model at this commit and at its parent. The scripts are in `the reviewer's scratch folder (not kept)/rev092`. Model paths below are relative to `libs/brain/combobox-next/src/lib/model/`.

## Findings

### 1. `brn-combobox-opening.ts:122-127` (with the list at `:16-58`): the typing request is forgotten when anything unrelated happens before the popup opens. Regression. Item 2. Should fix, and I would fix it before merging.
**Hidden state:** whether the open now arriving is the one typing asked for.

`asked` is reset by every event that is not in `brnComboboxKeepsOpening`, except `input-value-input-changed`. So `value-changed`, `mode-changed`, `value-settled`, `item-hovered`, `items-left`, `trigger-approached/focus` and `hidden-input-focused` all erase it, although none of them asks for an open. `popup-opened` then sees leftover text and clears what the user just typed. The old `text: 'typed'` survived all of these.

**Scenario, run through the model** (input in popup, value null):
1. Type "Appl" and close. While the popup is closing, type "e".
2. The parent answers "Apple" by selecting the matching item, which sends `value-changed` Apple.
3. `popup-opened` arrives.

| | Result |
|---|---|
| This commit | `open ""` plus `input "" input-clear`: the typed text is wiped |
| Parent commit | `open "Apple"`, `query-changed` |

- The same loss happens when the user types a space after "an" and the parent writes the same value back. "an " normalizes to the left text "an".
- With value Banana and left text "Banan", typing "a" and then `item-hovered`, `items-left` or `trigger-approached` (focus) before the open also clears it.
- The text is lost only when it normalizes to the left text or equals the selected label. Other text ("ana" after "an") survives.

**Can a user reach it?** By reading the directives, yes:
- **Parent-owned `[open]` and `[value]`:** the parent sets both in its handlers. Host directive order is `BrnFormControl` then `BrnPopover` (`../brn-combobox.ts:195-221`), and both send from `ngOnChanges`. So `value-changed` arrives before `open-input`.
- **Popover owns `open`, reactive form:** the app calls `formControl.setValue(match)` inside `(inputValueChange)`. `writeValue` relays to the store synchronously, and the event is queued and drained inside the same `send`. That is before `BrnComboboxInput._requested` sends `owner-open` (`../brn-combobox-input.ts`, `onInput`).
- **Hover, leave and focus:** these need a parent that answers `openChange` asynchronously.

Base UI keeps the text, because it decides from the reason of the open request itself (`AriaCombobox.tsx:832-836`, `isInputChange`).

**Explicit form:** best is to put the request's reason on `popup-opened`, so nothing has to be remembered. Engine change needed: `announce-opened` carries only `by: program | press | hover`, and a controlled `openRequested` keeps the owner but not the reason. Without that, reset `asked` only on events that are themselves another open request or a close.

The new table rows (`brn-combobox-table-closing-in-popup-typed.test.ts:22-36` for the value and mode events, plus the hover, leave and focus rows) record the loss as the expected outcome. They need to change too.

### 2. `brn-combobox-closing-text.ts:70, :98`: a refused typing request still counts for a later programmatic open. Item 2. Should fix.
**Hidden state:** whether the typing request was refused.

**Scenario, run through the model:**
1. Left text is "an". The parent owns the text and `open`. The user types "ana" and the parent refuses both.
2. Nothing else is sent to the combobox.
3. During the close animation, an app button or timer sets `[open]="true"`.
4. The result is `open "an"`, `query-changed`, with no clear.

Base UI clears here, because the reason is not `input-change` and the text equals `closeQuery`.

- **Reachable:** yes, with a controlled `[open]` and a button outside the combobox. Its press sends no combobox event.
- **By reading only:** a click without mousedown or focus (`element.click()`, some assistive technology) has the same problem. `BrnComboboxTrigger.onClick` sends `trigger-press` to the popover before `trigger-pressed` to the store.
- The behaviour itself predates this commit. However, the commit message says "any other one clears what the close left", and the commit deletes the recorded difference under `cbx-297` (`libs/brain/combobox/parity/combobox-traces.md`, old line 843). Both are wrong for this path. The reason on `popup-opened` fixes it; otherwise restore a narrowed difference.
- The replacement tests always insert a `trigger-approached` event before the reopen (`brn-combobox-reopening.spec.ts:127-132, 206-222`), so they miss this case.

### 3. `brn-combobox-model.ts:149-150`: `asked` and `opening` are two fields for one fact. Item 2. Note.
**Hidden state:** what last asked for the reopen.

Each request resets the other field, so `asked: 'by-typing'` with `opening: 'first'` never occurs, but the type allows it. The two also have different reset rules (`input-value-input-changed` clears one and keeps the other). Proposed form: one union on `closing`, such as `none | typing | arrow-first | arrow-last`. No failing scenario today.

### 4. `brn-combobox-group-elements.ts:26, 34-36`: the anchor now depends on creation order, and the winner flipped. Item 6. Note.
**Hidden state:** which of several input groups is the anchor.

With two groups mounted, the last registered used to win; now the first does. The commit message only mentions removal.

**Scenario:** groups A and B are both rendered, and A is toggled off and on with `@if`. The list becomes `[B, A]`, so the anchor moves to B for good, although A is first in the DOM. The model run confirms the order.

Reachable only with two input groups in one combobox and the input outside the popup. If two groups are supported, choose by an explicit rule such as DOM order. If not, say so.

### 5. `brn-combobox-pointer.ts:24-30` and `brn-combobox-opening.ts:99`: undisclosed behaviour change. Note.
A moved hover that takes no highlight no longer ends `awaiting-clear`. It looks right, and the table and a new test cover it for `highlightItemOnHover: false`. But the commit message describes only typing and groups, and the change sits inside a function move, so it is easy to miss. No failing scenario found.

## Checklist
1. **Stored state outside the model:** none found. The group registry keeps its state in `brnProgram`.
2. **Re-derived modes:** findings 1, 2 and 3.
3. **Untrue events:** none found.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** none missing. `closing/in-popup-typed` has the same columns as before, and there is no `default:` or optional field. The outcomes recorded for the finding 1 events are the wrong decision.
6. **Coordination outside a model:** none found. The group choice is made in the model; its rule is finding 4.
7. **Ratchet:** no file under `tools/` changed, no new disables, no allowlist growth. Two old tests that asserted "never clears typed text" were replaced by tests of the new rule, not just moved.

## Not verified
- Nothing was run in a browser or through Angular. Reachability in findings 1 and 2 comes from reading the directives, the form control and the popover engine; only the model results were executed.
- I did not run the existing specs, typecheck, lint or the ratchet report, so I cannot confirm they pass.
- Base UI behaviour was read from source, not run. `ComboboxInputGroup.tsx` is not in the `up` folder, so I could not check which group upstream anchors to.
```

## Review of `2de1d7235`, as the lead passed it on

```text
Verdict "explicit-state: changes needed". I do NOT open the pull request yet: finding 5 is a behaviour change this commit introduces without a spec, and 1 shows a sequence where retyped text is lost. Fix, then send me the sha; put this review unedited into helper33-combobox-reviews.md. Findings, shortened only in wording, lines kept:
    1. brn-combobox-opening.ts:109-156, :173 (should fix): `asksAnotherWay` decides from the event type alone, before `live()`, so it is true when the step asks for nothing. The typed row loses asked-by-typing on input-pressed/no-click-open, input-pressed/disabled, trigger-pressed/read-only, input-area-pressed/disabled, trigger-key-pressed/other|disabled|trigger-disabled, chip-key-pressed ArrowLeft /past-last|remove|character|read-only (table test :89-109, 141-152). Sequence (own input, in-popup, openOnInputClick false): closing left="an"; input-edited "ana" then "an" (asked by-typing); input-pressed (no request, asked becomes none); popup-opened -> retyped "an" cleared. Explicit form: clear `asked` where the open request is produced (as brnComboboxArrowOpened does at :184-185) or from step.result.request.kind === 'open' with a reason other than input-change; keep the event-type rule only for trigger-pressed and trigger-approached by mousedown.
    2. :173 vs :184-185 (should fix): "another asker replaces typing" is written twice, by event type and by outcome; trigger-key-pressed ArrowDown clears in both, so a mutation of either survives.
    3. brn-combobox-reopening.spec.ts:245-249 (should fix): same events, context and assertion as the test at :191-195; passed before the commit; pins the recorded difference by title only.
    4. combobox-traces.md:843 with brn-combobox-store.ts:276-281 (should fix, engine report): announce-opened carries only `by`, the store drops it except for hover, popup-opened carries only modality, so asked:'by-typing' is a guess about which open the next popup-opened answers. Engine change needed: the opened announcement carries the open reason. Send helper30 this with your cbx-297 and cbx-452 asks as ONE note, copy to me.
    5. :138-140, 146, 148 (note, but I rate it must-decide): input-edited with typed:false or empty text, clear-pressed, hidden-input-autofilled, value-changed, mode-changed now KEEP a typing request though they ask for no open. Sequence: closing left="an"; input-edited "ana" typed; input-edited "an" typed:false (autofill); popup-opened -> "an" kept with query 'changed'; before the commit it was cleared (test :96-100 expects that for the open-time case). Either a spec says it is intended with the Base UI line, or it is fixed.
    6. :111-113 with brn-combobox-trigger.ts:92-95 (note): trigger-approached by mousedown forgets the request before the disabled check; no table cell covers mousedown on a disabled combobox.
    7. :184 (note): local `asked` holds a whole state; rename.
    Not checked by the reviewer: nothing was run; the browser spec for cbx-297; whether Base UI clears in case 4; the other closing rows whose `asked` behaviour the same code changes (check those yourself).
```

## Review of `2de1d7235`, `3a5bd95b0` and `c3733656e`

```text
explicit-state: changes needed

Commits reviewed: 2de1d7235, 3a5bd95b0 (anchor), c3733656e (migration). No blockers: 3 "should fix", 4 notes. I ran the pure models through esbuild. I started no browser, vitest, nx or ratchet, and the repo is unchanged. Paths are under `the repository root`; `model/` means `libs/brain/combobox-next/src/lib/model/`.

## Findings

**1. `model/brn-combobox-opening.ts:109-122, 173`: events that ask for nothing still erase the typing request. Checklist item 2. Should fix.**
- **Hidden state:** whether this event really asked for an open. `asksAnotherWay` guesses it from the event type, while the real answer is the `request` that the same step returns.
- **These erase `by-typing` although their step requests no open:**
  - `input-pressed` or `input-area-pressed` with `openOnInputClick=false`, or when disabled
  - any `trigger-key-pressed` that is not an arrow (Tab, Shift)
  - `chip-key-pressed` with ArrowLeft, ArrowRight, Backspace or a character
- **The table records it as expected:** `model/brn-combobox-table-closing-in-popup-typed.test.ts:89-91, 98-101, 104-109`. This contradicts the commit title, "only when something else asks to open".
- **Scenario (run in the model):** input in the popup, `openOnInputClick=false`, text left by the close is `an`.
  1. While it closes, the user edits and the text ends as `an` again. `asked` is `by-typing` and an open is requested.
  2. The user clicks in the input to place the caret. No request, but `asked` becomes `none`.
  3. The parent's open arrives. The model emits `input "" input-clear`, so the typed text is lost.
  - Tab on the trigger and ArrowLeft on a chip give the same result.
- **Reachable:** yes by code reading, but narrow. It needs a controlled `[open]` that the parent answers late, within the close animation, and final text equal to the left text or the selected label. An uncontrolled popover opens in the same call, so it is not affected.
- **Explicit form:** set `asked` where the open request is made, as `brnComboboxArrowOpened` already does, or derive it from `step.result.request`. A trigger press opens through the popover, so it needs its own case.

**2. `model/brn-combobox-opening.ts:184-185`, `model/brn-combobox-reopening.spec.ts:239`, `libs/brain/combobox/parity/combobox-traces.md:843`: the recorded Base UI difference looks wrong for a parent that just does not follow. Parity rule, item 2. Should fix.**
- **Hidden state:** whether the typing request was cancelled or only not followed.
- **What Base UI does (`AriaCombobox.tsx`, `handleOpenChange`):** it returns early only when `eventDetails.isCanceled`. Otherwise a typing request calls `handleInterruptedReopen(true)`, which runs `setCloseQuery(null)` even if a controlled parent leaves `open` false. After that, no later open in that close clears the text, whoever asks.
- **How ours compares** (parent also keeps the text at `an`):

| Case | Base UI | Ours |
|---|---|---|
| Not followed, app opens later | keeps | keeps (so no difference, contrary to the note) |
| Not followed, then arrow key or trigger mousedown | keeps | asks to clear (run in the model) |
| Cancelled, app opens later | clears | keeps (the note is right only here) |
| Cancelled, then arrow key or trigger mousedown | clears | clears |

- The new test "forgets that typing asked for the reopen once an arrow key asks for it" therefore fixes the opposite of Base UI in the not-followed case.
- **Reachable:** yes, with controlled `[open]` and `[inputValue]` when the parent ignores the first change and accepts the next.
- **Explicit form:** a typing request that was not cancelled ends the "left text" for the rest of that close (for example `text: { kind: 'released' }`). A cancelled one leaves it. If the combobox cannot see the cancel, that is "engine change needed: report the cancelled open request".
- Earlier review notes in `.agents/handoff/helper33-combobox-reviews.md` (lines 136, 272) assume Base UI clears here. Please check this in a real Base UI run before changing code.

**3. `libs/cli/src/generators/healthcheck/migrations/combobox-1x.json:59-66`, `apps/app/src/app/pages/(documentation)/documentation/(ui)/migrating-to-2.data.ts:1395-1403`, `model/brn-combobox-anchor-elements.ts:41-46`: the row says `by: "nothing"` ("Works unchanged"), but two things changed. Should fix.**
- **a. With two anchors the other one wins.** In 1.x each anchor calls `BrnOverlay.setOrigin`, so the last one created wins. In 2.0 `brnComboboxAnchorOf` returns the first registered (run in the model: wrapper then chips gives wrapper).
  - Scenario: `<div brnComboboxAnchor><div hlmComboboxChips>`. 1.x places the popup at the chips box, 2.0 at the wrapper.
  - Reverse: a user's `brnComboboxAnchor` inside `hlmComboboxChips` won in 1.x and is now silently ignored.
- **b. The width variable has a new name.** 1.x sets `--brn-combobox-width` on the content (`libs/brain/combobox/src/lib/brn-combobox-content.ts:11`). 2.0 sets `--anchor-width`. A 1.x brain user's `w-(--brn-combobox-width)` stops working, and `combobox-1x.json` never mentions the variable.
- **Reachable:** yes, both from plain templates.
- **Proposed fix:** make the innermost or last anchor win, or mark the row `notice`. Add a row for the CSS variable. Add a test with two anchors, because no spec has one.

**4. `libs/brain/combobox-next/src/lib/brn-combobox-trigger.ts:114-116` with `model/brn-combobox-opening.ts:111`: a trigger click without a mousedown is not seen as another way of asking. Item 2. Note.**
- `onClick` sends `trigger-press` to the popover first, so `popup-opened` arrives before `trigger-pressed`. Only `mousedown` or a keydown resets `asked` in time.
- **Scenario (run in the model):** refused typing, trigger focus, `element.click()` keeps `an`. The same with a mousedown clears it.
- **Reachable:** through scripted clicks, and possibly some assistive technology (not checked). Enter and Space are fine because their keydown resets it first. Fixing finding 2 may settle this too.

**5. `model/brn-combobox-opening.ts:173` with `model/brn-combobox-closing-text.ts` (`brnComboboxReopenedQuery`): `by-typing` now survives emptying or clearing the input, so an empty text reopens as `query: 'changed'`. Item 2. Note.**
- Base UI resets its flag when `inputValue === ''`.
- **Scenario (run in the model, Banana selected):** while closing, type `x`, then delete it. The app opens and closes the popup, the parent writes `Banana`, and it opens again. Ours clears `Banana`. Without the typed `x`, `Banana` stays.
- **Reachable:** only with a controlled open and text. Fix: an empty text always gives `untouched`.

**6. `libs/brain/combobox-next/src/lib/brn-combobox.ts:281-287` against `libs/brain/popover-next/src/lib/brn-popover.ts:169`: an anchor part is not treated like `[anchor]`. Note.**
- `insideElements` reads only the `[anchor]` input. With `[anchor]="box"`, a press on the padding of `box` counts as inside. With `brnComboboxAnchor` on the same box, it counts as an outside press and should close the popup.
- For chips this is the existing engine gap in `combobox-traces.md:71`, so this commit did not cause it. It is new for a plain `brnComboboxAnchor` box. Base UI does not exempt an anchor either, so documenting it is enough.
- **Reachable:** yes by code reading. Not run in a browser.

**7. `model/brn-combobox-anchor-elements.ts:12-14`: the event `anchor-registered` is also sent for the input group. Item 3. Note.**
- The `role` field keeps it true enough, but `element-registered` would be clearer. No failing scenario.

## Checklist

1. **Stored state outside the model:** none found. The anchor list lives in a `brnProgram`, and `positioningAnchor()` only derives from it.
2. **Re-derived modes:** findings 1, 2, 4 and 5.
3. **Untrue events:** none that change behaviour; the naming note is finding 7.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** none found. The new switches list every case without a `default:`, there are no optional state fields, and the anchor table covers both events. The typed table does record the wrong outcomes in finding 1.
6. **Coordination outside a model:** none found. Which anchor wins is a pure function; the order in `positioningAnchor()` is a plain fallback.
7. **Ratchet:** no baseline or allowlist change in the three commits, no `eslint-disable`, no assertion removed. The old group-elements spec was replaced by one that covers the same cases.

## Checked and fine

- The scenario 2de1d7235 fixes: value change, items left and trigger focus no longer erase the typing request.
- `BRN_COMBOBOX_IN_POPUP: null` on the root correctly makes a nested combobox's input count as beside its trigger, and a spec covers it.
- `[anchor]` still wins over the anchor part.
- An anchor inside the combobox's own popup is ignored, as in 1.x.
- Putting the anchor on the helm chips box matches shadcn's `useComboboxAnchor`.

## Not verified

- **Base UI behaviour:** read from source, not run. The store's `setOpen` is not in the supplied files, so finding 2 relies on the comment that `handleOpenChange` runs for every open change that is not ignored.
- **Browser behaviour:** nothing was run through the directives, including the new specs. "Reachable" is from reading them.
- **Checks:** ratchet, lint, typecheck and the snapshot were not run.
- **Nested combobox in a field:** its input now looks up `BRN_FIELD` above it, where it used to get `null`. If the outer combobox sits in a field, the inner input may pick up that field. I did not trace this further.
- **Nested chips:** the outer root's `contentChildren` for chips and triggers uses `descendants: true`, so it may also collect the inner combobox's parts. This predates these commits and is untested.
```

## Review of `60c2aef7e`

```text
explicit-state: changes needed

Commit reviewed: `60c2aef7e`. There are no blockers: 2 "should fix" and 4 notes. The main change, `asked` replaced by `text: released`, is right and matches Base UI for an open the parent does not follow.

I bundled the pure model before and after the commit with esbuild and ran event sequences through both. I also ran one small Angular/jsdom script for directive creation order. I did not run vitest, Playwright, nx or ratchet, and the repo is unchanged. Paths are under `libs/brain/combobox-next/src/lib/` unless noted.

## Findings

**1. `model/brn-combobox-closing-text.ts:23-25` with `model/brn-combobox-query.ts:63-65`: `released` does not release the frozen filter. Item 2. Should fix, or record as a difference.**
- **Hidden state:** whether the close query still applies. After the release the state says `released`, but it still holds `closeQuery: "an"` and filters with it.
- **Base UI:** it has one field for both. `handleInterruptedReopen` runs `setCloseQuery(null)`. Line 453 (`!open && closeQuery !== null ? closeQuery : inputValue`) then filters the still-closing list with the live text.
- **Scenario (run in the model):** the popup input holds "an" and the popup is closing. The user types "ch" and the parent does not follow the open.
  - Ours: `closing "ch" [b] close-query="an" released`, so Banana stays listed.
  - Base UI, by its source: Cherry.
- **Reachable:** yes by code reading, with a controlled `[open]` that ignores or delays the open during the exit animation. An uncontrolled popup reopens in the same call.
- **Not a regression:** the filter behaved the same before. But the commit says it follows Base UI's rule, and the cbx-297 note in `combobox-traces.md:843` does not mention this gap.
- **Explicit form:** end the frozen query together with the text, for example by moving `closeQuery` into the `untouched` and `left` variants. `released` would then filter with the live text. Composition needs its own check, because Base UI does not write the input value while composing.

**2. `model/brn-combobox-anchor-elements.ts:36, 44-46, 52, 59`: "last registered" is not always "the inner one". Item 2. Should fix the claim or the rule.**
- **Hidden state:** which element contains which. It is guessed from registration order.
- **Scenario:** a wrapper component has `<div brnComboboxAnchor><ng-content/></div>` in its template, and the app projects another `brnComboboxAnchor` into it. The script printed this creation order: `outer-plain -> inner-plain -> inner-projected -> outer-in-wrapper`. The outer anchor registers last and wins.
- **Second case (by reading):** with two sibling anchors, an `@if` that recreates the first one moves the popup to it, although the markup is the same.
- **Reachable:** yes, from templates. The spec at `brn-combobox-default-anchor.spec.ts:155` covers only two anchors in one template.
- **Wrong claims:** the test title at `model/brn-combobox-anchor-elements.spec.ts:46`, and "of two nested ones the inner one wins, as before" in `libs/cli/src/generators/healthcheck/migrations/combobox-1x.json:65` and in `migrating-to-2.data.ts:1411` (docs app).
- **1.x:** it also takes the last anchor created (`setOrigin` in the constructor), so "as before" holds but "inner" does not.
- **Fix:** say "the one created last", or have the directive report its parent anchor and let the model pick the innermost.

**3. `model/brn-combobox-input.ts:71, 98`: a canceled typing request now loses the clear in more cases. Item 2. Note; engine change needed.**
- **Hidden state:** whether the request was canceled.
- **Scenario (run in the model, with the later trigger press):** the parent keeps the text at "an", the user types "ana", and an `openChangeDetails` listener cancels that open. Then the user presses the trigger.
  - Before the commit: the text was cleared, as in Base UI.
  - Now: "an" stays and the list stays filtered.
  - An IME composition that is canceled and then abandoned leaves the same state.
- **Reachable:** yes by code reading, with a canceling listener and text that still equals the left text or the selected label.
- **Recorded:** `combobox-traces.md:843` covers it with "a later open", and its reference to `AriaCombobox.tsx:822-836` is right. It no longer says that the text must still be the left text. With "ana" accepted, Base UI keeps it too.
- **Explicit form:** the popover reports a canceled open request back to the combobox, and only an uncanceled one releases the text.

**4. `model/brn-combobox-anchor-elements.ts:59`: of two input groups, the last now wins instead of the first. Note.**
- The commit message does not mention this change, and no Base UI line is given for it.
- **Scenario:** nested `brnComboboxInputGroup` elements used to anchor to the outer one and now anchor to the inner one.
- **Reachable:** yes, but unusual. No directive spec has two groups.
- `ComboboxInputGroup.tsx` is not in the `up` folder, so I could not check which one upstream uses.

**5. `model/brn-combobox-table-starts.test.ts:126-127`: `rowOf` puts two different states in one row. Item 5. Note.**
- `left` plus an arrow and `released` plus an arrow are both `closing/in-popup-arrow`, but they reopen differently: the first clears the text, the second keeps it.
- The table row starts only from `left`. The reopening spec checks that there is no clear for `released` plus an arrow, but not the highlight.
- In the model that highlight is correct: the first filtered item, reason `keyboard`. A separate row would pin it.

**6. `model/brn-combobox-reopening.spec.ts:190-221`: no spec takes the new rule through the directives. Note.**
- The changed behaviour needs a controlled `[open]` that ignores the typed open and accepts a later one. It is tested only with hand-written model events.
- The hosts in `brn-combobox-reopen-popup-input.spec.ts` always follow the open.

## Checklist

1. **Stored state outside the model:** none found. The anchor list is in a `brnProgram`, and `anchor()` only derives from it.
2. **Re-derived modes:** findings 1, 2 and 3. The old event-type guess `asksAnotherWay` is gone.
3. **Untrue events:** none found. `element-registered` now fits both roles.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** finding 5. The new switches list every kind, with no `default:` and no optional state fields.
6. **Coordination outside a model:** none found. `positioningAnchor()` keeps a plain fallback order.
7. **Ratchet:** the commit touches nothing under `tools/`, and I saw no `eslint-disable` in the hunks I read. Three reopening tests were removed or turned around. Their new expectations match Base UI for an open that is not followed, so I do not count that as weakening.

## Checked and fine

- **Not followed, then arrow key, trigger mousedown, input press or autofill:** the text stays, as `setCloseQuery(null)` implies.
- **An edit that asks for no open** (emptied, or autofill): it still leaves `left`, so a reopen still clears.
- **Typed, then emptied, then reopened:** this gives `query-changed` with empty text. Base UI's flag also stays true there, and the next close freezes `""` in both. The empty-text note in the earlier review does not apply on this path.
- **Next close and full hide:** the next close freezes the text again, and a full hide resets it.
- **Input beside the trigger:** opening and filtering are unchanged. Only the open state's `query` can differ, and it is read only to build the closing text, which matters only for a popup input.
- **`[anchor]`** still wins over a registered anchor, and an anchor inside the popup is still ignored.
- **Leftovers:** no use of `asked`, `by-typing` or `anchor-registered` remains in the library or the parity files.

## Not verified

- Base UI was read, not run. That covers the filter result in finding 1 and the cancel case in finding 3.
- "Reachable" for findings 1 and 3 comes from reading the directives and the popover's controlled branch (`popover-next/src/lib/model/brn-popover-closing.ts:243-250`). I ran no browser.
- For finding 2 I ran only Angular's creation order with stand-in directives, not the real combobox or its popup position.
- I did not run the changed specs, typecheck, lint, commitlint or the ratchet report.
- I read the table test changes only in part (the diff output was cut), so I did not check every changed cell.
```

## Review of `9ae26829b`, `1e97937ee`, `1b2691607` and the merge `83b406fc2`

```text
explicit-state: changes needed

No blockers: 2 "should fix", 5 notes. The main fix in `9ae26829b` (a released closing list filters by the live text) matches Base UI for an open the parent ignores. `1e97937ee` and the merge resolution have no findings. `1b2691607` has one note.

I bundled the pure model from before and after `9ae26829b` with esbuild and ran event sequences through both. I changed nothing in the repo (`git status` is clean). Paths are under `libs/brain/combobox-next/src/lib/` unless noted.

## Findings

**1. `model/brn-combobox-query.ts:63-73`, with `model/brn-combobox-input.ts:71,98`: a canceled typing request now also changes the visible closing list. Item 2. Should fix: record it, or make an engine change.**
- **Hidden state:** whether the open that typing asked for was canceled. `released` is set when the open is requested, not when it goes through.
- **Scenario (run in the model):** popup input, "an" typed, popup closing with `[b]`. The user types "ch", and an `openChangeDetails` listener calls `cancel()`.
  - Before the commit: `[b]`. Now: `closing "ch" [c] close-query="an" released`, so the list changes during the exit animation.
  - Base UI, by its source: still `[b]`. `handleOpenChange` returns on `isCanceled` before `setCloseQuery(null)`, and line 453 keeps the frozen query.
- **New in this commit:** the old output matched Base UI in this case. The `cbx-297` note (`libs/brain/combobox/parity/combobox-traces.md:843`) records only that a later open keeps the text, not the filter change.
- **Reachable:** yes, by reading the directives: `BrnComboboxInput.onInput`, then `owner-open`, then a listener that cancels.
- **Explicit form:** engine change needed: the popover reports a canceled open request, and only an open that was not canceled releases the text. Until then, extend the `cbx-297` difference.

**2. `model/brn-combobox-query.ts:69-71`: with a parent-owned text, typing the selected label while closing shows every item. Item 2. Should fix, or record.**
- **Hidden state:** whether the user edited the text. `released` says they did, but the new branch works it out again from `inputMode`. A parent's echo resets that to a resting mode (`event.reason` is `none`).
- **Scenario (run in the model):** value Banana, controlled `[inputValue]`, "Banan" typed, popup closing with `[b]`. The user types the last "a", the parent echoes "Banana" but ignores the open.
  - Before: `[b]`. Now: `[a b c d]`. With an uncontrolled text it is still `[b]`.
  - Base UI, by its source: `[b]`. `queryChangedAfterOpen` stays true on an input-change reopen, so `shouldBypassFiltering` is false.
- **Pinned in a table row:** `brn-combobox-table-closing-in-popup-typed.test.ts:35` (`input-value-input-changed/same`) now expects `[a b c d]`.
- **Reachable:** yes by reading, with `[open]` and `[inputValue]` both controlled and the open ignored or delayed.
- **Related:** by reading, the open state uses the same `brnComboboxTypedQuery`, so it probably has this gap already. The commit extends it to `closing`.
- **Explicit form:** in `released`, filter by `normalizeQuery(inputValue)` without the label bypass, or let the state's own "edited" fact decide the bypass.

**3. `model/brn-combobox-model.ts:147`: `closeQuery` stays on a state where it means nothing. Item 2. Note.**
- A `released` state still carries `close-query="an"`, and nothing reads it any more. Two fields must be read together to know which query applies.
- **Reachable:** no user-visible failure today.
- **Explicit form:** move `closeQuery` into the `untouched` and `left` variants of `BrnComboboxClosingText`. The nested switch then needs no unused field.

**4. `model/brn-combobox-input.ts:74-77, 98`: the release changes the visible list, but the highlight is not settled in the same step. Item 2. Note.**
- Both paths use `brnComboboxStepped`, not `brnComboboxSettled`. Before this commit the release did not change the list, so this did not matter.
- **Scenario (run in the model):** "an" typed, Banana highlighted, popup closing. The parent writes "ch", then a composition starts and the open is ignored. The result is visible `[c]` with the stored highlight still on `b`. The same happens when the parent refuses a typed edit.
- A second case (multiple, input beside the trigger) leaves highlight index 0 on Banana, which is now at index 1.
- **Reachable:** yes, but only with ignored opens. The effect is small: `aria-activedescendant` is already null while closed, the highlighted item is hidden, and by reading, the next reopen or hide corrects it. `itemHighlighted` reports the loss late.
- **Explicit form:** run the released state through `brnComboboxSettled`.

**5. `model/brn-combobox-query.ts:65-68`: `untouched` keeps a frozen query, where Base UI has none. Item 2. Note; older than this commit.**
- Base UI sets `closeQuery` only when `queryChangedAfterOpen` is true. After an untouched close, its list follows the live text.
- **Scenario (run in the model):** the parent sets "an", the popup opens and closes without typing, and the parent empties the text during the close. Ours stays `[b]`; Base UI, by its source, shows all items.
- **Reachable:** yes, with a controlled `[inputValue]`.
- The commit message's "as Base UI's one close query does" is true only for text that was changed. I found no record of this difference in the `cbx-297` note, but did not search every trace.

**6. No browser test covers the new filter rule. Note.**
- `brn-combobox-reopen-parent-input.spec.ts:138-159` ignores the open and also sets `keepsText`, so the live text stays "an" and the filter result cannot differ.
- The rule is tested only with hand-written events in `model/brn-combobox-reopening.spec.ts` and in the tables.
- **Missing test:** the same host without `keepsText`: type a different query while closing and check the items.

**7. `brn-combobox-parts-registry.ts:30-34`: another copy of the page-order comparison. "One concept, one definition". Note.**
- `brnComboboxFollows` (`brn-combobox-runner.ts:107`) already states the same relation in this library. Similar comparators exist in accordion, composite, menu, menubar, tabs and pagination `-next`.
- `model/brn-combobox-part-list.ts` and `model/brn-combobox-anchor-elements.ts` are also nearly the same register/unregister model.
- **Reachable:** no behaviour problem. A shared helper in `libs/brain/core` would remove the copies.

## Checklist

1. **Stored state outside the model:** none found. The part lists live in `brnProgram`, and page order is computed at each read, not stored.
2. **Re-derived modes:** findings 1 to 5.
3. **Untrue events:** none found. `part-registered` and `part-unregistered` are sent by the part itself on creation and destroy.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** none found. The new switches list every kind with no `default:`. The part list has a table and declares its outside event as `never`.
6. **Coordination outside a model:** none found.
7. **Ratchet:** none found. The three ordinary commits touch nothing under `tools/`, and I saw no new `eslint-disable`.

## Checked and fine

- **Merge `83b406fc2`:** only the two conflicting `PARITY.md` rows were resolved by hand. Select changed only on main (394/558) and Combobox only on the branch (428/843). The resolution takes each from the right side, and the trace files changed on the same sides.
- **`1e97937ee`:** "the one created last wins" matches `lastOf` in `brn-combobox-anchor-elements.ts`. The JSON and the docs page carry the same text.
- **Moved reopen tests:** no title was lost, and three were added across the reopen specs. All 465 test references into `combobox-next` in the trace file point to an existing file and title.
- **Registering in the constructor:** a rename before `ngOnInit` is safe by reading: `BrnPopoverTriggerCell` starts unregistered and `ngOnInit` registers with the current id.
- **Nested comboboxes:** each `BrnCombobox` provides its own registry, so inner chips and triggers no longer reach the outer one.
- **Removed members:** nothing in `libs` or `apps` still uses `BrnCombobox.triggers` or `chipElements`.
- **Server rendering:** importing Angular's server shim defines `Node` and its position constants, so sorting has what it needs there.

## Not verified

- Base UI was read, not run. This covers every "Base UI" result above.
- Reachability comes from reading the directives, not from a browser. I did not trace the popover's cancel path again for finding 1.
- I ran no vitest, Playwright, typecheck, lint, commitlint, ratchet or parity tool. I have not confirmed that the new specs pass or that the `PARITY.md` counts match a fresh parity run.
- In the merge I looked only at the hand-made resolution, not at how main's popover or select changes affect the combobox.
- I did not test page order for triggers or chips in a custom portal container, or in projected content that is not attached to the page.

The scripts are in `the reviewer's scratch folder (not kept)/review4` (`run.ts` is the sequence file).
```

## Review of `dedb6338f`

```text
explicit-state: changes needed

0 blockers, 4 "should fix", 3 notes.

**Which commit I reviewed.** No commit in any ref or in the reflog has the subject "fix(combobox): take the left text back when the open that typing asked for is canceled". The described change is in HEAD, `dedb6338f` on `claude/helper33-combobox`, whose subject is "docs: update the combobox handoff notes after round 7". I reviewed that commit (42 files, +929/-699). See finding 3.

I bundled the pure model of HEAD and HEAD~1 with esbuild and ran the same event sequences through both. Paths are under `libs/brain/combobox-next/src/lib/` unless noted.

The main case works. "an" typed, popup closing, "ch" typed, open canceled: the list goes back to `[b]`, and a later reopen clears an unchanged left text. That matches the Base UI source.

## Findings

**1. `model/brn-combobox-closing-text.ts:48-50` and `:38-46`, with `brn-combobox-input.ts:191-192`: any refused open undoes a release that an earlier, uncanceled typing request made. Item 2. Should fix.**
- **Hidden state:** which request released the text, and whether that request was already answered. `released` keeps `held` for the whole close, and `open-refused` does not say which request it answers.
- **Scenario A (run in the model; popup input, "an" left, list `[b]`):**
  1. The user types "ch". The listener does not cancel, but the controlled parent does not follow. The list shows `[c]`.
  2. The user clicks the input, and a listener cancels that `input-press` open.
  3. Ours goes back to `left="an"`, list `[b]`, while the input says "ch". HEAD~1 stayed at `[c]`.
- **Scenario B (run, parent keeps the text "an"):** same steps, then the popup really opens. Ours sends `input "" input-clear` and wipes the text. HEAD~1 kept it.
- **Scenario C (run):** "ch" ignored by the parent, then "cho" typed and canceled. Ours restores `[b]`.
- **Base UI, by its source:** the first uncanceled request already ran `setCloseQuery(null)` (AriaCombobox.tsx:832-835, 791). A later canceled one returns at line 826 and restores nothing.
- **Reachable:** yes, by reading the directives. It needs a controlled `[open]` that ignores or delays the open, plus a listener that cancels a later one (for example, one that cancels every `input-press` open). Click, arrow key and typing all go through `_requested`.
- **Explicit form:** separate "asked, not answered" from "released". For example, `asking { held, query }` becomes `released { query }` on a new `open-granted` event, and returns to `held` on `open-refused`. `released` then holds no `held`, so a later refusal has nothing to restore.

**2. `model/brn-combobox-closing-text.ts:48-50`: a canceled typed open after an `untouched` close now freezes the list. This is a regression. Item 2. Should fix.**
- **Hidden state:** that the user edited the text during this close. Base UI keeps it in `queryChangedAfterOpen`, which `setInputValue` sets before the open is asked for, so canceling the open does not undo it. Restoring `untouched` throws that fact away.
- **Scenario A (run):** open, close without typing, type "ch" during the exit, listener cancels.
  - Ours: `closing "ch" [a b c d] untouched=""`. HEAD~1: `[c]`.
  - Base UI, by its source: `closeQuery` is only set when the query changed (lines 838-850). It is `null` here, so line 453 filters by the live text: `[c]`.
  - The result is the same with the input beside the trigger and Banana selected.
- **Scenario B (run):** continue with open, close, reopen during the exit. Ours keeps "ch"; HEAD~1 cleared it. By its source, Base UI clears it too.
- **Reachable:** yes, by reading, and with no controlled inputs. One listener that cancels `input-change` opens is enough (such as a minimum query length), plus typing during the exit animation.
- **Explicit form:** on refusal, take back only a `left` text. An `untouched` one that was typed into stays released with `query: 'changed'`.
- **Untested:** no spec covers "typed after an untouched close, then refused". The `open-refused` cell in `brn-combobox-table-closing-in-popup-untouched.test.ts:134` starts from `untouched` without an edit.

**3. Commit `dedb6338f`: a behaviour change is committed as `docs:`. Repo rule (commit messages), not a checklist item. Should fix.**
- It adds an event, changes the closing state type and changes the input directive, but the subject says only that handoff notes were updated.
- **Failing scenario:** a reader, or any tool that filters by commit type, skips the fix.
- **Reachable by users:** no.
- **Form:** split it into the `fix(combobox)` commit and a docs commit.

**4. `libs/brain/combobox/parity/combobox-traces.md:843` (removed line): the cbx-297 difference was deleted, but differences remain. Should fix together with 1 and 2.**
- The deletion holds only for a `left` text whose first typing request is the one canceled. Findings 1 and 2 are still differences from Base UI, and are now unrecorded.
- **Form:** fix 1 and 2, or record them.

**5. `brn-combobox-trigger.ts:116`, `brn-combobox-chips.ts:27,73`, `brn-combobox-input-area.ts:37`: only the input reports a refusal. Item 2. Note; the behaviour is older, the inconsistency is new.**
- **Hidden state:** that an arrow key's open was canceled.
- **Scenario (run):** ArrowDown on the trigger, listener cancels. The state stays `closed opening=first`. If the app then opens the popup itself, Apple is highlighted and scrolled to, as if the key had opened it.
- The same key in the input now resets `opening`, because `open-refused` arrives there. Base UI sets `openedByKey` only after the cancel check (line 830).
- **Reachable:** yes for the trigger, by reading. Chips and the input group send the same kind of request, but I did not find a visible failure there.
- **Explicit form:** one shared helper that sends `owner-open` and reports the refusal, used by all four directives.

**6. `model/brn-combobox-input.ts:71-77` with `model/brn-combobox-popup.ts:131-136`: a canceled typed open still loses the highlight. Item 2. Note; older than this commit.**
- The text is released before the answer is known, so the list is briefly filtered by the new text inside the model.
- **Scenario (run):** "an" typed, Banana highlighted by keyboard, closing, "ch" typed, canceled. The list returns to `[b]`, but the highlight is gone and `report none@-1` was already sent.
- **Reachable:** yes, as an extra `itemHighlighted` output. No wrong frame should show, because it all happens in one synchronous handler.
- An answer-first state (finding 1) could avoid it if `asking` keeps filtering by `held`.

**7. Browser coverage of the new event is narrow. Note.**
- `brn-combobox-reopen-parent-input.spec.ts:161` always sets `keepsText`, so the live text stays "an". The restored filter is not visible in that test.
- **Missing tests:** cancel with an uncontrolled text and check the items; the sequences of findings 1 and 2.

## Checklist

1. **Stored state outside the model:** none found.
2. **Re-derived modes:** findings 1, 2, 5 and 6. Moving `closeQuery` into the text variants is a good change and removes a field that meant nothing once released.
3. **Untrue events:** none found. `open-refused` is sent by the directive that asked, only when `popover.send` returned `refused`, and `BrnComboboxOutsideEvent` stays `never`. It is true but too vague (finding 1).
4. **Intercepted outputs:** none found. The directive reads the return value of `send`. The only `cancel()` is in a test host playing the app.
5. **Undecided pairs:** none found. I saw `open-refused` cells across the table files, no `default:` and no optional field. The missing cases are sequences, which a pair table cannot show.
6. **Coordination outside a model:** none found.
7. **Ratchet:** none found. The commit touches nothing under `tools/`, and I saw no new `eslint-disable`. The move of `open/multiple-picking` rows to a new file lost no row; the differences are the new text format and the new event.

## Could not verify

- Every "Base UI" result comes from reading the v1.10.0 source, not from running it. For finding 6 I did not establish what Base UI does with the highlight.
- Reachability comes from reading the directives and the popover's decision code. Nothing was run in a browser.
- I ran no vitest, Playwright, typecheck, lint, commitlint, ratchet or parity tool, so I cannot say whether the new specs pass or the counts hold.
- I read the large table diffs only in part, so I did not check every changed cell.
- `open-refused` while the combobox is `open` drops an `awaiting-items` wait (run in the model). I found no way for the directives to cause it, but did not rule out a listener that opens the popup and cancels in the same callback.

I changed nothing in the repository. The scripts are in `the reviewer's scratch folder (not kept)/review-refused` (`the reviewer's scratch folder (not kept)/review-refused/run.ts` is the sequence file).
```

## Review of `61f90dc56` and `dbdee091b`

````text
```text
explicit-state: changes needed
```

0 blockers, 3 "should fix", 3 notes. All behaviour findings are in `61f90dc56`. `dbdee091b` changes no behaviour and I found nothing wrong in it.

I read both diffs and the files they touch. I bundled the pure model at HEAD and at `dedb6338f` (the version before the fix) and ran event sequences through both. I also searched HEAD exhaustively, up to 8 steps deep, against a small oracle I wrote from the Base UI source. The oracle covers single select with uncontrolled text, for the visible list and the text only.

With the input in the popup, the only mismatches come from finding 2. With the input beside the trigger, finding 1 also shows up.

Paths are under `libs/brain/combobox-next/src/lib/`.

## Findings

**1. `model/brn-combobox-closing-text.ts:31-34`, fed by `:78-91` and `:109-115`. A canceled typed open after a popup that was itself opened by typing no longer goes back to the frozen list. Regression in `61f90dc56`. Item 2. Should fix.**
- **Hidden state:** "the user typed the text that opened this popup". The text is written while the state is still `closed`, which has no field for it. The popup then opens with `query: 'untouched'` and closes as `untouched { query: 'an' }`. `askedFrom` treats that as "nobody typed" and releases it before any answer.
- **Scenario (run; input beside the trigger, uncontrolled text):**
  1. Type "an" in the closed combobox. It opens with `[b]`.
  2. Press Escape.
  3. Type "ch" during the exit animation, and a listener cancels that open.

  | Version | List after the cancel |
  |---|---|
  | HEAD | `closing "ch" [c] released-changed` |
  | `dedb6338f` | `closing "ch" [b] untouched="an"` |
  | Base UI, by its source | `[b]` |

- **Why Base UI keeps `[b]`:** `setInputValue` sets `queryChangedAfterOpen` while the popup is closed (AriaCombobox.tsx:727). The close then stores `closeQuery = 'an'` (838-843), and the canceled open returns before releasing it (826).
- **Reachable:** yes, by reading the directives. It needs no controlled input, only a listener that cancels a typed open. Opening by typing is the ordinary flow.
- **Same hidden state, older symptom (run):** Banana selected, type "Banana" from closed, close, reopen during the exit. Ours lists `[b]`; the oracle lists everything.
- **Controlled text behaves differently (run):** the parent's echo arrives after the open, so the close is `left`, not `untouched`.
- **Explicit form:** give `closed` the same `query: untouched | changed` field, set by a typed edit and carried into `open`. The close then becomes `left` and the existing `asking` path handles it. Do not go back to restoring `untouched`; that brings back finding 2 of the last review.
- **Missing test:** `brn-combobox-open-answer.spec.ts:87-94` only covers a popup opened without typing.

**2. `model/brn-combobox-closing-text.ts:49`. A granted open that did not come from typing is ignored, so a later canceled one restores text Base UI has already released. Item 2. Should fix, or record the difference.**
- **Hidden state:** "an open was already granted during this close". All four directives now send `open-granted`, but the model drops it unless the text is `asking`. The `closing/in-popup` table cell says `same`.
- **Scenario (run; popup input, controlled `[open]`):**
  1. Open, type "an", close.
  2. Click the input. The open is not canceled, but the parent does not follow it.
     - Ours: `"an" [b] left`.
     - Base UI, by its source: `handleInterruptedReopen(false)` runs at once (832-835), so the text is `""` and every item is listed.
  3. Type "ch", and a listener cancels. Ours shows `[b]`; the oracle shows `[c]`.
- **Reachable:** yes, by reading, but only with a parent that ignores or delays the open. A parent that follows immediately gets the right result, because `popup-opened` clears the text.
- **Age:** step 2 behaved the same in `dedb6338f`. What is new is that the event now arrives and is dropped.
- **Explicit form:** let `open-granted` on `left` do what a reopen does (ask to clear, then release). It then needs to know whether typing asked; `asking` versus `left` already says that.
- **Related gap:** `brn-combobox-trigger.ts:126` (the trigger's click) does not pass its answer on, so that fix would miss trigger clicks. The handoff note "every part that asks for an open hands the answer" (`.agents/handoff/helper33-combobox.md:39-40`) is not true for it either.

**3. `model/brn-combobox-model.ts:51`. `released { query: 'untouched' }` can no longer occur. Items 2 and 5. Should fix (small).**
- `released` is built in only two places (`brn-combobox-closing-text.ts:33` and `:50`), both with `'changed'`. No table row contains `released-untouched`.
- **Dead code:** the `'untouched'` arm in `model/brn-combobox-query.ts:67-70`, and the choice in `brn-combobox-closing-text.ts:133-135`.
- **Failing scenario:** none; users cannot reach it. The type permits a state that has no table row.
- **Explicit form:** `{ kind: 'released' }`, with reopening returning `'changed'`.

**4. `model/brn-combobox-open-answer.spec.ts:96-104`. The new test fixes a highlight rule that differs from Base UI's source. Note.**
- **Scenario (run):** "an" typed, Banana hovered, close, type "ch", canceled. HEAD keeps Banana highlighted and reports nothing. `dedb6338f` dropped it and reported `none@-1`.
- **Base UI, by its source:** `maybeOpenOnInput` calls `clearHighlight` after `setOpen` without checking for a cancel, when auto-highlight is off (ComboboxInput.tsx:235-239).
- **Older, related (run, same in both versions):** type "ana" instead and let it open. Banana stays highlighted, so Enter should pick it, by reading `openKey`. Base UI's source clears that highlight too.
- **Reachable:** yes, by reading. This partly reverses finding 6 of the last review, which had not established what Base UI does. Decide which rule is wanted and record it.

**5. `brn-combobox-open-answer.ts:14-16`. `no-request` leaves the model in `asking`. Note.**
- **Hidden state:** "the question was never answered". `asking` would then wait for the next unrelated answer.
- **Reachable:** I found no way. The popover's `closed` and `closing` states always produce a request for `owner-open`. `open` does not, but the combobox has then already left `closing`. I did not fully trace a suspended popover.

**6. Browser coverage. Note.** The only new browser test covers the trigger's arrow key. Nothing in a browser covers a canceled typed open with text that really changes, which is where finding 1 shows.

## Checklist

1. **Stored state outside the model:** none found.
2. **Re-derived modes:** findings 1, 2 and 3.
3. **Untrue events:** none found. `open-granted` and `open-refused` are sent only with the matching answer from `popover.send`. After `dbdee091b`, each directive sends `owner-open` itself, to its own popover, with a literal type. `BrnComboboxOutsideEvent` stays `never`.
4. **Intercepted outputs:** none found. The code reads the return value of `send` and does not subscribe or cancel.
5. **Undecided pairs:** no missing pair found. `open-granted` has a cell in the table files, `asking` has its own row, and there is no `default:` or optional field. Finding 3 is an unreachable variant.
6. **Coordination outside a model:** none found.
7. **Ratchet:** none found. Neither commit touches `tools/`, and I saw no new `eslint-disable`.

## Fixed since the last review

- A later refusal no longer undoes an earlier granted typing request.
- Text typed after a truly untouched close stays live when its open is refused.
- A canceled arrow key on the trigger is forgotten.
- An answer that arrives while the combobox is `open` no longer changes the text or re-settles the list.

## Could not verify

- Every Base UI result comes from reading the v1.10.0 source or from my oracle, not from running Base UI. The oracle has no highlight, multiple selection, composition or controlled text.
- Reachability comes from reading the directives and the popover code. Nothing ran in a browser.
- I ran no vitest, Playwright, typecheck, lint, commitlint, ratchet or parity, so I cannot say the new specs pass.
- I read the large table diffs only in part.
- Composition (IME) had only a spot check. After an untouched close, a composition whose open is granted but not followed keeps the frozen query, whereas Base UI's source follows the live text. That is a possible small difference I did not pursue.

I changed nothing in the repository. The scripts are in `the reviewer's scratch folder (not kept)/review-asking`: `the reviewer's scratch folder (not kept)/review-asking/sim.ts` is the oracle comparison and `the reviewer's scratch folder (not kept)/review-asking/one.ts` holds the sequences for findings 1 and 2.
````

# Review of the merges 87250c538 and a91eae18e (fresh agent, unedited)

**Verdicts**

- **87250c538: approve.** I found no fault in the resolution. Two inherited follow-ups are listed below.
- **a91eae18e: approve.** Nothing it left in HEAD is wrong. HEAD is 87250c538.

## 87250c538

**Both sides are kept at all five conflicting sends.**

- The branch side is `if (request.kind !== 'open') return`, then `send`, then `brnComboboxHearAnswer`.
- The main side is the new `trigger` field, with main's values unchanged.
- The branch's other edits to these files (registries, `popupSide`, trigger attributes) are intact.

**Values sent (`libs/brain/combobox-next/src/lib`)**

| Sender                            | Value                                                 | True?                                                                                                          |
| --------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `brn-combobox-chips.ts:29`, `:77` | `trigger: null`                                       | Yes. Neither directive registers a trigger cell.                                                               |
| `brn-combobox-input-area.ts:39`   | `trigger: null`                                       | Yes, same reason.                                                                                              |
| `brn-combobox-input.ts:192`       | `trigger: null`                                       | Acceptable, by main's convention. The input does register a cell, but its press is `'ignored'`.                |
| `brn-combobox-trigger.ts:118-125` | own cell id if the input is in the popup, else `null` | Yes in the popup. Beside the input, `null` is main's convention, although the key was pressed on this trigger. |
| `brn-combobox-trigger.ts:133`     | `release: 'consumed'`                                 | Yes. It is sent from `click`, so the release is already over.                                                  |

**Engine**

- `brnProgramRequest` now passes `event.trigger` on, where it used to return `null`. The request and the program owner therefore name the trigger.
- An open popover still ignores `owner-open`.
- `pending` is only for presses sent before the release. The tooltip's `pointerdown` is one example.
- The answer kinds that `brnComboboxHearAnswer` switches on are unchanged.

**Clean merges**

- Only PARITY.md and the four conflict files changed on both sides. Every file changed on one side equals that side.
- A search of `libs` and `apps` found no `owner-open` or `trigger-press` sender without the new field.
- No combobox spec sends these events or asserts a trigger id. Helm combobox has no sender.

**PARITY.md is plausible**

- Popover comes from main: 272+52+29+30 = 383, its baseline.
- Combobox comes from the branch: 428+43+20+16 = 507, its baseline. The trace file has 487 `covered` entries, plus 20 for 1.x.
- `tools/ratchet/baseline.json` equals main's.

## Findings

No blockers.

**1. Should fix, inherited from main: a second trigger does nothing in a controlled combobox.**

- **Where:** `brn-combobox-trigger.ts:122`, with `libs/brain/popover-next/src/lib/model/brn-popover-press.ts:118-127`.
- **Scenario:** `[open]` is bound, the input is in the popup, and there are two triggers. ArrowDown on the first opens the popup, then the second is clicked.
- **Before the merge, on the branch:** the owner had no trigger, so the click asked to close.
- **Now:** the engine asks for `open: true` at the second trigger. The parent already holds `true`, so the popup neither moves nor closes.
- This matches main's behaviour, so it is not a resolution error. It is recorded in `.agents/handoff/helper30-engine.md` item 18 and `helper33-combobox.md` queue item 2. The spec written for it is still only under `.agents/handoff/helper30-engine-tests/`.

**2. Note: no combobox test protects the merged values.**

- **Where:** `brn-combobox-trigger.ts:122`.
- **Scenario:** a later edit changes this line to `null`. No combobox spec asserts `triggerId` or presses Tab, so none checks the value directly. `brn-popover-owner-open.spec.ts` uses its own test directive, not the combobox.
- The two Tab tests that `helper33-combobox.md` promises "after that branch lands" are now due.

## a91eae18e

- **PARITY.md was the only conflict, and it is resolved correctly.** It takes the branch's Combobox row (428/843) and main's Autocomplete row (111/112). Each matches the side that did the work. The baselines agree: 507 and 149 (111+21+17).
- **Two other files changed on both sides and merged cleanly:** `migrating-to-2.data.ts` and the `generate-ui-docs` snapshot. For both, the merge's diff against main equals the branch's own diff against the base, so nothing was lost.
- **Autocomplete still fits.** I found no incompatible change in the combobox exports it imports.
- **The helper was not a product of this merge.** `brnComboboxAskToOpen` came in from the branch parent. dbdee091b replaced it at all five call sites with sends from the directives, and no reference to it remains. The remaining `brnComboboxHearAnswer` sends only to the combobox's own store.

## Not checked

- I ran no tests, type check, lint, ratchet or parity script, as instructed. Compilation and behaviour are judged from reading only.
- I did not check whether each `covered` trace is backed by a real test.
- I did not review main's engine work (hover-nested, press policy, drawer) beyond what touches these events.

# Review of 39693969b and e185c7682 (fresh agent, unedited)

explicit-state: changes needed

I read the code only and ran nothing. Closed comboboxes look correct. An open popup breaks when the root id changes.

## Findings

**1. BLOCKER: changing the root `[id]` while the popup is open detaches the popup from its trigger** (item 3, untrue event)
`libs/brain/combobox-next/src/lib/brn-combobox.ts:260-263`

The new loop renames the input and the trigger in one synchronous pass. Both are registered as triggers with the same popover handle. The handle collects renames until a microtask. It sends `trigger-renamed` only when `changes === 1` (`popover-next/src/lib/brn-popover-handle.ts:145-162`). Here there are two changes, so it sends `trigger-recycled, kept: false`, although no element was reused for another row. `brnRecycleTrigger` (`model/brn-popover-rename.ts:127`) then replaces the owner with `programOwner(null, null, <old id>)`.

- **Input inside the popup, opened by its trigger, no `[anchor]` or registered anchor part** (the shape of `PopupInputHost`):
  - **The popup hides.** `positioningAnchor()` returns null and the old trigger id is no longer registered, so `brn-popover-positioning.ts:126-132` sets `data-anchor-hidden`. Helm maps that to `invisible` (`hlm-combobox-content.ts:11`). `aria-expanded` stays `true`.
  - **Tab goes to the wrong place.** The owner's trigger is now null, so `triggerElement(null)` returns the first registered trigger (`brn-popover-registry.ts:117-121`). Inputs are renamed first, so that is the popup's own input. Tab out is therefore computed from the input, not the trigger, which undoes what the test commit pins.
- **Input beside the trigger, opened by clicking the trigger:** the popup stays placed, because it anchors to the input. The next trigger click does not close it. The removed id differs from the new trigger id, so `model/brn-popover-press.ts:109-131` treats the press as a handover and requests `open: true`. The in-popup case takes the same path.
- **Same failure when the input's and the trigger's own `[id]` change in one pass** (`PartIdHost`, if open). It does not happen when only one id changes, for example when the input has its own fixed id.

Before this commit the ids went stale, but the open popup kept its owner.

_Hidden state:_ whether several renames are one combobox being renamed or a list reusing its elements. The handle guesses this from a count.
_Explicit form:_ engine change needed. The handle needs a rename that states its meaning, such as one batch of `{from, to}` pairs for the same elements, which sends a true `trigger-renamed` for the active one. Do not work around it with rename order or delays.

**2. SHOULD FIX: the open-popup test passes with finding 1 present**
`libs/brain/combobox-next/src/lib/brn-combobox-root-id.spec.ts:106-121`

"…and stays open" checks only the ids and `aria-expanded`, which reads `isOpen()`. Also assert:

- the positioner has no `data-anchor-hidden`;
- a trigger click closes the popup;
- Tab lands after the trigger.

Add the beside-trigger case, opened by its trigger. No test covers an id that is unset (`undefined`).

**3. NOTE: the last sentence of the migration step is loose for helm**
`libs/cli/src/generators/healthcheck/migrations/combobox-1x.json:84`

"An `id` on the input itself keeps working" holds for the brain inputs and `hlmComboboxChipInput`. In 1.x, `<hlm-combobox-input>` takes `inputId`; a plain `id` stays on the wrapper. The existing `<hlm-combobox-input>` row says this, so point to it or limit the sentence.

The rest of the row is accurate. No 1.x root, single or multiple, brain or helm, declares an `id` input, so the id stays on the root. The generated docs row matches the JSON.

## Cases checked by reading, no fault found

- **Lifecycle:** inputs are set before `ngOnChanges`, so `controlId()` is current when the loop runs. A rename before registration is a no-op, and `ngOnInit` then registers the current id.
- **Static id:** the null `attr.id` host binding removes the root's copy. Helm forwards `id` to `BrnCombobox`.
- **Unset id:** falls back to the generated or derived id.
- **Other id holders:** the hidden input's id is computed from `controlId()`. List and popup ids do not depend on the root id. Chips hold none.
- **Labels and fields:** the form control re-registers its id and resolves its label again after render.

## Checklist

1. Stored state outside the model: none found. The new `inputs` list uses `brnProgram`.
2. Re-derived modes: none found in the diff. The count in `brn-popover-handle.ts:150-161` is existing code this change now reaches.
3. Untrue events: finding 1.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state kind or event type.
6. Coordination outside a model: none found beyond finding 1.
7. Ratchet: none found. No file under `tools/` changed, and no disable, allowlist or weakened test was added.

## Not verified

- Finding 1 is traced through source, not reproduced in a browser.
- Tests, lint, types, `pnpm ratchet` and the migration-docs check were not run, as instructed.
- Server rendering of the removed root id, and Base UI parity against its source.

## Answer (helper33)

Finding 1 is reproduced in a browser (three red tests). The next commit takes the changed `[id]` out; the engine case is
with helper30. Finding 2: the tests are parked in `helper33-combobox-tests/`. Finding 3: fixed.

# Review of the net diff ab3aa2a62..9514bf115 (fresh agent, unedited)

explicit-state: pass

I read the code and ran nothing. The one source change, `'[attr.id]': 'null'` in `brn-combobox.ts:219`, is correct for a plain or first-bound root id. That holds in both input placements and through helm. No blockers; the findings are about migration text, handoff notes and one test.

## Findings

**1. SHOULD FIX: the `root-id` row hides that ids are fixed after the first render** (`combobox-1x.json:77`, generated docs too)

- The row says the root id "becomes the id of the control", without limits.
- The input and trigger register their id once, in `ngOnInit` (`brn-combobox-input.ts:143`, `brn-combobox-trigger.ts:83`). After that they show the registered cell id.
- **Scenario:** `<label [for]="id()">` with `[id]="id()"` on the root. When `id` changes, the label points at the new id and the control keeps the old one.
- 1.x `[inputId]` did follow changes, and the `helm-input` row (`:186`) tells readers to move it to `id`.
- Only the handoff records the limit. Add it to the migration text.

**2. SHOULD FIX: the handoff contradicts itself and the code** (`helper33-combobox.md`)

- **Lines 201-205** say `owner-open` carries no trigger and that `_focusBeside` reads a missing index as -1. Both are done: `brn-combobox-trigger.ts` passes `this._cell.id()`, and `brn-popover-tabbables.ts` uses document position.
- **Lines 181-183** still queue the two Tab tests this diff commits.
- **Line 52** limits the open problem to a changed root id, or input and trigger changing together. A changed `[id]` on the input or trigger alone is not followed either.

**3. NOTE: the `root-id` target is untrue when the control has its own id** (`combobox-1x.json:77`)

- Both parts use `this.id() ?? …controlId`.
- **Scenario:** `<hlm-combobox id="box"><hlm-combobox-input inputId="country">`, migrated as the rows say. `box` is then on no element. Say "unless the control has its own `id`".

**4. NOTE: the new config steps say less than the old ones** (`combobox-1x.json:56`, `:94`)

- Every 1.x config key does have its own row, so the removed pointer was true.
- "Check each key against the keys of the new type" does not list those keys. It also passes `filter`, whose name stays but whose arguments changed (`config-filter`, `:125`).
- Name the changed keys: `filter`, `filterOptions`, `itemToString`, `closeOnSelect`, `isSingleValuePresent`.

**5. NOTE: half of the helm test passes without the change** (`hlm-combobox-root-id.spec.ts:36`)

- `[id]="bound"` is a directive input, so it never reached the root element. Only the `plain` assertion guards the fix.
- Helm has no root-id case with the input inside the popup; brain does.

## Tests that hold

- Both brain root-id tests fail without the host binding, because the root would also own `fruit`.
- Both ArrowDown Tab tests depend on the trigger id. Without it, the engine falls back to the first registered cell, which is the clear button.

## Checklist

1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state kind or event.
6. Coordination outside a model: none found.
7. Ratchet: none found; nothing under `tools/` changed, and no disable or weakened test was added.

## Not verified

- Any test, lint, type, ratchet or migration-docs result, including the handoff's "three were run red".
- The open-popup failure after a rename, in a browser. The count logic in `_reportRenames` matches the handoff's description.
- Server rendering of the removed id, and Base UI's own source.
- Whether tooling picks up the parked spec under `.agents/`.

## Answer (helper33)

Findings 1 to 4: texts corrected. Finding 5: the helm test is split, and the second title says what it checks; no helm case
with the input inside the popup, because brain covers that rule.

# Review of the migration rows of c9387dc81 (fresh agent, unedited)

**Verdict: changes needed.** Every `from` is a real 1.x form and every `to` exists in 2.0. But five steps lose behaviour or fail to compile when followed alone, and some brain changes still have no row. This is from reading the code; I ran nothing.

Paths: `1x` = `libs/brain/combobox/src/lib`, `next` = `libs/brain/combobox-next/src/lib`.

## Findings

**1. High: no row for `data-hidden` becoming `hidden` on items and groups.**

- 1.x sets `data-hidden` (`1x/brn-combobox-item.ts`, `brn-combobox-group.ts`). 2.0 sets only `hidden` (`next/brn-combobox-item.ts`, `brn-combobox-group.ts`).
- Before: `.item{display:flex} .item[data-hidden]{display:none}`.
- After: the second rule never matches and `display:flex` beats the browser's `[hidden]` style, so filtered-out items stay visible.
- Fix: a row saying to use `.item[hidden]{display:none}`.
- `data-state` on the content has no row either (2.0: `data-open`/`data-closed`).

**2. High: `sym-base` loses the close after `select`.**

- 1.x `select()` sets the value and closes when `closeOnSelect` is on, the default (`1x/brn-combobox.ts`). In multiple mode it toggles the item, and closes only if there is a search text.
- The step says only to write to your own binding.
- Before: `combobox.select(v)`. After: `value.set(v)`, and the popup stays open.
- Fix: add `combobox.api.close()`, and mention the toggle for multiple.
- `keyManager` was also used to move the highlight (`setActiveItem`). `(itemHighlighted)` only reports it.

**3. High: `forceInvalid` and automatic `aria-invalid` have no row.**

- `forceInvalid` is an input on brain `BrnComboboxInput` and `BrnComboboxTrigger`, and on helm input, trigger and chips. No 2.0 combobox part has it, so `<input brnComboboxInput [forceInvalid]="bad()">` no longer compiles.
- 1.x also sets `aria-invalid` from the form state on both inputs and the trigger. `aria-invalid` appears nowhere in `combobox-next` (brain or helm); the parts set only `data-invalid`. An invalid control silently loses it.
- This also affects `brain-chip-input`, whose step is only a rename.

**4. Medium: the `sym-filters` step changes matching and may not compile.**

- 1.x `comboboxStartsWithFilter` and `comboboxEndsWithFilter` compare with a collator (`sensitivity: 'base'`, `ignorePunctuation: true`). The example uses `toLowerCase()`.
- Before: "e" finds "Émile". After: it does not.
- As a class field, `filter = (item, search, itemToString) => …` has implicit `any` parameters, an error under `strict`. It is typed only when written inline in `provideBrnComboboxConfig`.
- The note "as `comboboxContainsFilter` did" contradicts `input-filter-options`, which correctly says 2.0 does not ignore punctuation.
- "Remove `comboboxContainsFilter`" does not help code that calls it inside its own filter.
- Fix: a typed example using `Intl.Collator`.

**5. Medium: the `brain-popover-trigger` step loses the press on a wrapper.**

- The 1.x selector matches any element. 1.x helm puts it on the chips box.
- Before: `<div brnComboboxAnchor brnComboboxPopoverTrigger>` opens on a click anywhere in the box.
- After "Remove the attribute", a click on the empty area does nothing: the 2.0 anchor has no press handler.
- Fix: use `brnComboboxChips` or `brnComboboxInputGroup` there. Both open on press (`next/brn-combobox-chips.ts`, `brn-combobox-input-area.ts`).

**6. Medium: `sym-item-token` omits renamed members.**

- `active()` is now `selected()`, and `getLabel()` is `label()`.
- `disabled` was a boolean getter and is now a method. `items().filter((i) => !i.disabled)` returns nothing after the swap.
- `value()` now returns `unknown`.

**7. Medium: `brain-multiple` omits the template reference name.**

- 1.x exports `brnComboboxMultiple` (`1x/brn-combobox-multiple.ts:48`); 2.0 exports only `brnCombobox`.
- `#c="brnComboboxMultiple"` fails to compile. Add: change it to `#c="brnCombobox"`.

**8. Low: `chip-value` leaves an empty helm button.**

- The 1.x helm chip rendered `<ng-icon name="lucideX" />` inside the button. The 2.0 directive adds only classes.
- The step's bare `<button hlmComboboxChipRemove>` shows no icon. Mention the icon, as `helm-trigger` does for its chevron.

**9. Low: `sym-types` misses a 1.x export.**

- 1.x also exports a type named `BrnComboboxFilter`, generic and with a collator (`1x/brn-combobox-filter.ts`). 2.0 reuses the name for a different signature, with no row.

**10. Low: `id` on the list has no row.**

- 1.x brain and helm lists take an `id` input. The 2.0 list derives its id from the popup and has no such input.

**11. Low: README.**

- It describes the file as covering config keys and helm parts, without the new brain rows. It also says no health check reads it, and I found none that does.

## Checked and right

`helm-chip-show-remove`, `brain-chip-input` (rename itself; Backspace still removes the last value outside `brnComboboxChips`), `brain-content`, `brain-label`, `brain-separator`, `brain-status`, `brain-value`, `brain-placeholder`, `brain-value-templates`, `brain-clear`, `sym-value-accessors`.

## Not verified

- Compile and run-time results: I inferred them from selectors, inputs and types.
- Whether popup placement matches 1.x when `brnPopover` is removed and no `align` is set.
- `migrating-to-2.data.ts`: I did not compare it row by row with the JSON.

## Answer (helper33)

Finding 3 was a bug, not only a missing row: an invalid combobox was neither announced nor drawn as invalid. Fixed with
`brn-combobox-invalid.spec.ts` and `hlm-combobox-invalid.spec.ts`. The other findings: rows corrected or added
(`force-invalid`, `attr-data-hidden`, `attr-data-state`, `list-id`), README corrected.

# Review of 317e1e4a4..3df3079ba, the invalid state (fresh agent, unedited)

explicit-state: pass

**Overall: changes needed.** There is no hidden state. Two attribute or migration gaps, one trace that is only partly covered, and some migration steps need fixing. I read the code and ran nothing.

## Findings

**1. MEDIUM: `brnComboboxInputGroup` has no invalid mark** (`libs/brain/combobox-next/src/lib/brn-combobox-input-area.ts:13-22`)

- Base UI's `ComboboxInputGroup` spreads the field state and maps validity, so it renders `data-invalid` and `data-valid`. `BrnAutocompleteInputGroup` has both too.
- The change marks the input, the trigger and the chips box, but skips this box.
- Scenario: a brain user puts the border on the group, as the edited `brain-popover-trigger` row now suggests. `[data-invalid]` on the group never matches.
- Fix: bind the field-state attributes as autocomplete-next does. The helm input group is not affected: its theme rule looks for a marked descendant.

**2. MEDIUM: no migration row for the changed `data-invalid`** (`combobox-1x.json`)

- 1.x set `data-invalid="true"` on the input and trigger as soon as the control was invalid, even untouched. 2.0 sets `data-invalid=""`, and only once the error shows.
- Scenario: `[data-invalid="true"]` silently stops matching. `data-touched` and `data-dirty` also lost their `"true"`.
- `field-1x.json` and `checkbox-1x.json` have such rows. The handoff knows the timing difference (`old-cbx-1`, `-20` and `-46` stay open), but users are not told.

**3. MEDIUM: `[old-cbx-45]` does not assert all of the 1.x test** (`hlm-combobox-invalid.spec.ts:56`)

- The 1.x test (`combobox-form.spec.ts`) puts the combobox in an `hlmField` with `formControlName`. It expects `aria-invalid="true"` and `data-touched` on the input.
- The port has no field and never checks `data-touched`, yet the trace counts as done.
- Fix: add the field and the assertion, or reopen the trace.

**4. LOW: `attr-data-hidden` has an unreliable last sentence and an overbroad note**

- `[hidden] { display: none }` has the same specificity as `.item { display: flex }`, so source order decides. A global rule loses to a component-scoped `.item[_ngcontent-x]`, and filtered items stay visible.
- Suggest `.item[hidden] { display: none }`. The first sentence of the step, replacing an existing `[data-hidden]` rule, works.
- The row says `lib: both`, but the note is not true with Tailwind 4 preflight, which hides `[hidden]` with `!important`.

**5. LOW: steps incomplete when followed alone**

- `sym-item-token`: 1.x `item.id()` was public. In 2.0 the input is `idInput` and `_id` is protected, so `item.id()` no longer compiles. The step does not mention it.
- `sym-filters`: it gives code only for "starts with". "Ends with" and "contains, ignoring punctuation" are left to the reader.
- `sym-base`: in multiple mode, 1.x `select()` cleared the search and closed only when there was search text and `closeOnSelect` was on. The step covers only the array.

**6. LOW: helm marks draw nothing, or twice, depending on composition**

- `hlmComboboxInput` adds only `w-auto`, and `spartan-combobox-trigger` has no invalid rule. The single combobox in the story, with no input group or button class, shows no error border.
- An `hlmComboboxTrigger` with `hlmInputGroupButton` inside an `hlmInputGroup` matches both the group rule and the `spartan-button` rule, so both get a red border and ring. The 1.x inner button had no mark.
- Please check in a browser.

**Note: disabled parts differ between siblings.** The combobox drops `aria-invalid` when disabled, as Base UI does. `BrnSelectTrigger` and `BrnAutocompleteInput` do not. With `forceInvalid`, a disabled select announces the error and a disabled combobox does not. The combobox is right; record the difference.

## Checked and right

- **Input and trigger:** they match `getValidationProps`. An input in the popup gets no automatic mark, a consumer's `aria-invalid` wins, and the disabled part, root and field are all considered. Read-only does not suppress the mark, as in Base UI.
- **`forceInvalid`:** the root input goes through the form-control binding, as in select-next, and reaches a `brnField`.
- **Theme:** the chips box matches five themes through its own mark. Luma matches through the marked input inside it, as in 1.x.
- **Traces:** `old-cbx-2`, `3`, `4`, `21`–`24`, `30`, `31`, `47`, `48` and `49` assert what their 1.x tests assert.
- **Rows:** `force-invalid`, `attr-data-state`, `list-id`, `brain-multiple`, `chip-value`, `brain-popover-trigger` and `sym-types` are true. The `note`, `step` and `from` texts match `migrating-to-2.data.ts`.

## Checklist

1. Stored state outside the model: none found; only inputs and `computed`.
2. Re-derived modes: none found.
3. Untrue events: none found; `control-invalid-changed` is sent when the input changes.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state or event.
6. Coordination outside a model: none found.
7. Ratchet: `tools/ratchet` untouched. The parity baseline rose 507→520 (more is better), matching the 13 new ids, one of them disputed in finding 3.

## Not verified

- Test, type-check, lint and ratchet results.
- Rendered appearance (finding 6 comes from CSS rules).
- Whether the tests fail without the change.
- Host-binding order when `hlmInputGroupInput` and `hlmComboboxInput` share one element.

## Answer (helper33)

1: fixed, the input group has the states of the field. 2: rows `data-invalid-shown` and `data-attribute-presence`;
`old-cbx-1`, `-20` and `-46` point at the first. 3: the port has a field and checks `data-touched`. 4 and 5: texts corrected.
6: a trigger beside the input no longer has the theme mark, so it draws no second border. A single input
without an input group has no error border in the theme; the 1.x helm input always brought its own group.
The note on disabled parts is in the handoff.

# Review of the net diff at 37d1e99b3 (fresh agent, unedited)

explicit-state: pass

**Overall: changes needed, in the migration rows only.** I found no code defect. I read the code and ran nothing.

## Findings

Rows are in `libs/cli/src/generators/healthcheck/migrations/combobox-1x.json`.

**1. MEDIUM: the `helm-input` step (`:186`) loses the field box and the error border.**

- 1.x `hlm-combobox-input` hosts `HlmInputGroup`, which draws the border and the error border. The step replaces it with a bare `<input hlmComboboxInput>` plus sibling buttons. No combobox row mentions a group.
- The input's only class is `w-auto`, and `.spartan-combobox-trigger` has no invalid rule.
- Scenario: a required single combobox is migrated by this row alone. After touch, the input has `data-matches-spartan-invalid`, but nothing draws an error.
- The answer to the last review states this fact; the row does not. This row predates the branch.
- Fix: tell the reader to wrap the parts in `hlmInputGroup`.

**2. MEDIUM: `data-invalid-shown` (`:621`) is incomplete about `data-matches-spartan-invalid`.**

- It says the attribute "stays on" the input, or on the trigger when the input is in the popup.
- 1.x `BrnComboboxTrigger` always set it. A trigger beside the input now lacks it (`brn-combobox-trigger.ts:49`), and no row says so. A brain user's `[data-matches-spartan-invalid]` style on that trigger silently stops matching.
- The chips box also carries it (`brn-combobox-chips.ts:17`), but the row omits that. `force-invalid` does say the chips are marked.

**3. LOW: in a field, "once the error shows" hides a timing change.**

- In a 2.0 field, errors show only after submit by default. 1.x showed them on touch.
- The `[old-cbx-45]` port sets `validationMode="onBlur"` (`hlm-combobox-invalid.spec.ts:32`). The 1.x test used a default `hlmField`, so the port proves the 1.x timing only with that option.
- `field-1x:error-timing` documents this, and other helm ports set the mode too. The trace can stay done.
- Fix: link that row from `data-invalid-shown`, as `input-1x` links its field row.

**4. LOW: no row for disabled controls.**

- 1.x announced `aria-invalid="true"` with `forceInvalid` on a disabled combobox. 2.0 omits it (`brn-combobox-input.ts:139`, `brn-combobox-trigger.ts:81-83`) but keeps `data-invalid`.
- So "together with aria-invalid" in `data-invalid-shown` is not always true. Only the handoff records the difference.

**5. LOW: `data-attribute-presence` (`:630`) omits `data-disabled`.**

- The 1.x trigger rendered `data-disabled="true"`; 2.0 renders it empty. `[data-disabled="true"]` stops matching, and no row says so.

## Previous findings

1. Input group states: closed. They match `BrnAutocompleteInputGroup` and are tested.
2. `data-invalid` rows: added; gaps are findings 2 to 5.
3. `[old-cbx-45]`: closed. It has a field and checks `data-touched`; see finding 3.
4. `attr-data-hidden`: closed.
5. Incomplete steps: closed.
6. Double border: closed by reading the CSS. The unbordered single input remains as finding 1.

## Checked and right

- **Placements:**
  - Input beside the trigger: all three attributes.
  - Trigger beside it: `aria-invalid` and `data-invalid`.
  - Input in the popup: none by default; its trigger has all three, also before the first open.
- **Theme:** five themes match the chips box's own mark. Luma matches the marked input inside it. The input-group rule matches the input through its `data-slot`.
- **Breaking traces** `old-cbx-1`, `-20`, `-46`: justified. All three 1.x tests expect raw `data-invalid` on an unshown error. The new brain test asserts its absence on an untouched, invalid input beside the trigger.
- **Other invalid-state ids** (`2`–`4`, `21`–`24`, `30`, `31`, `47`–`49`): they assert what their 1.x tests assert.
- **Docs page:** `from`, `to`, `note` and `step` match `migrating-to-2.data.ts`.

## Checklist

1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found; `control-invalid-changed` follows the `forceInvalid` input.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state or event.
6. Coordination outside a model: none found.
7. Ratchet: `tools/ratchet` untouched. Parity `done` rose 507→523, where higher is better. `specs.json` now also counts helm and e2e tests, as select does.

## Not verified

- Tests, types, lint, ratchet and parity results, and whether the tests fail without the change.
- Rendered appearance.
- `hlmInputGroupInput` and `hlmComboboxInput` on one element. The former hosts 1.x `BrnInput`, which also binds `id`, `aria-invalid`, `data-invalid` and `data-matches-spartan-invalid`, with 1.x rules. Which binding wins needs a browser test before finding 1's fix recommends that pairing.
- Base UI's source; I relied on the repo's descriptions.

## Answer (helper33)

1: the row names `hlmInputGroup`; a helm input group for the combobox is queued. 2: row `spartan-invalid-trigger`. 3 and 4:
in `data-invalid-shown`. 5: in `data-attribute-presence`.

# Review of 242d0e3f2 and b177220a0 (fresh agent, unedited)

explicit-state: pass (no library code in either commit)

- **242d0e3f2: changes needed**, in three row texts.
- **b177220a0: pass.**

Rows are in `libs/cli/src/generators/healthcheck/migrations/combobox-1x.json`. I only read files at b177220a0; nothing was run or rendered.

## Findings

**1. MEDIUM: the `helm-input` step (`:193`) loses the popup's anchor and width.**

- 1.x `hlm-combobox-input` hosted `BrnComboboxAnchor` together with `HlmInputGroup`, so the popup took the box's width.
- `hlmInputGroup` registers no anchor, so `positioningAnchor()` falls back to the input (`brn-combobox.ts:283`).
- Scenario: following the row alone, the popup (`w-(--anchor-width)`) aligns to the input, not the bordered box around input and buttons.
- Fix: `<div hlmInputGroup brnComboboxInputGroup>`. The latter is exported by brain, registers the anchor and opens on a press in its free area.

**2. MEDIUM: the `focus-within:ring-3` example in the same step does not restore the 1.x ring.**

- It sets a width but no colour. Tailwind 4.3.5 defaults to `currentcolor`, so a valid focused field gets a solid text-coloured ring. 1.x used `border-ring` and `ring-ring/50` (`/30` in mira and luma); lyra's ring is 1px, mira's 2px.
- `hlmComboboxInput` only adds `w-auto`. It lacks the `outline-none` that 1.x got from `HlmInput`, so the browser outline can show inside the ring.
- Fix: `focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50`, plus `outline-none` on the input.

**3. LOW: `data-invalid-shown` (`:627`) is too narrow about timing.**

- It says a field shows errors after submit "unless the field has another `validationMode`". The form's mode, `showErrors` and `provideBrnFieldConfig` also change this (`brn-field-trigger.ts:10`, `brn-field-config.ts`).
- Scenario: the `field-1x:error-timing` migration provides `validationMode: 'onBlur'` app-wide. The sentence is then wrong for that app.
- Fix: name the config and link that row.

**4. LOW: the `spartan-invalid-trigger` note (`:645`) overstates the theme.**

- "The theme draws an error border on each element with it" is false for a bare `hlmComboboxInput` and for a trigger without button styles. The rules sit on classes such as `.spartan-button`, `.spartan-input-group` and `.spartan-combobox-chips`.
- Scenario: a reader expects an error border on an input without a group.
- Fix: "Button styles draw an error border on it, so…". The step itself works.

## Checked and right

- **`helm-input`:** the group draws the border, and its error rule matches the input in all six themes.
- **`data-attribute-presence`:** matches both versions, including the trigger's 1.x `data-disabled="true"`.
- **`aria-invalid` when disabled:** as the row says.
- **`spartan-invalid-trigger`:** `from` and `to` are true.
- **Docs data:** the four rows' texts equal the JSON.
- **Snapshot:** 30 added lines, none removed: six entries, each matching a real input.
  - `forceInvalid`: `BrnCombobox`, `HlmCombobox`.
  - `aria-invalid`: `BrnComboboxInput`, `BrnComboboxTrigger`, `HlmComboboxInput`, `HlmComboboxTrigger`.

## Not verified

- Rendered appearance, including findings 1 and 2.
- That the generators reproduce the docs data and snapshot, including entry order.
- "Without a field it shows on touch, as before" beyond the reactive-forms spec.
- The handoff's quoted review against its original.

## Answer (helper33)

All four texts corrected as proposed.

# Review of 713556e76, the helm input group (fresh agent, unedited)

explicit-state: pass

spartan-review: changes needed (1 HIGH, 3 MEDIUM, 1 LOW). Everything here comes from reading; nothing was run.

**1. HIGH: the documented trigger loses `tabindex="-1"` and its initial `disabled`** (`combobox-next.stories.ts:76,104`; `combobox-1x.json:193`)

- `hlmInputGroupButton` hosts `BrnButton`, which binds `[attr.tabindex]`, `[attr.disabled]` and `[attr.data-disabled]` (`brn-button.ts:11-13`). `BrnComboboxTrigger` binds the same three.
- Angular 21.2.26 matches directives in import order, and each binding writes on the first pass; null or undefined removes the attribute.
- With `[HlmComboboxImports, HlmInputGroupImports]`, as in the stories and spec, `BrnButton` writes last.
- Scenario A: the trigger beside the input becomes an extra tab stop. Brain test cbx-669 requires `-1`.
- Scenario B: on `<div hlmCombobox disabled>` the trigger renders without `disabled` or `data-disabled`. It looks enabled and takes focus, though the click is guarded. 1.x passed `[disabled]` to it.
- `hlmComboboxClear` with this button loses its initial `disabled` the same way.
- No test checks these attributes on the combined button.
- **Fix:** apply only the button classes, as `HlmComboboxChipRemove` does, and assert both attributes.

**2. MEDIUM: the e2e test "opens from the free area of the box" presses the input** (`combobox-next.spec.ts:180-190`)

- In the page's theme (nova) the box is `h-8` with no padding, and the first child is an `h-8`, `flex-1` input. Position (3,3) is therefore on the input.
- The input's own click opens the popup and takes focus, so the test passes with the box's `mousedown` handling removed.
- The ring and width assertions are real. The unit test (`hlm-combobox-input-group.spec.ts:90`) does press free area, because it adds 10px padding.
- **Fix:** press the addon's end padding, and assert that the target is not the input.

**3. MEDIUM: the `helm-input` step, followed alone, gives empty, unnamed buttons** (`combobox-1x.json:193`, `migrating-to-2.data.ts:1408`)

- 1.x supplied the chevron and X icons and the names "Toggle options" and "Clear selection". The step mentions neither icons nor `aria-label`, and no row covers `triggerAriaLabel` or `clearAriaLabel`. The omission is older, but this commit rewrites the step.
- With `showClear`, 1.x hid the chevron while the clear button was shown. The migrated markup shows both.
- The step does not say that `showTrigger` was on by default.

**4. MEDIUM: an input in chips inside the box is styled as the box's own field** (`hlm-combobox-input.ts:27`)

- `_inGroup` looks only for an ancestor group. Brain supports a group around chips (cbx-85).
- With `hlmComboboxChips` inside `hlmComboboxInputGroup`, the input gets the `input-group-control` slot and full field classes. Both boxes then draw a border and focus ring, and both show the error border when invalid.
- `HlmComboboxChips` is also an anchor, so the popup follows the chips, not the box.
- **Fix:** let the nearest box decide, or document that chips replace the group.

**5. LOW: a popup declared inside the group inherits it** (`hlm-combobox-input.ts:27`)

- Injection follows the template's declaration, so an input under `*hlmComboboxPortal` written inside the group gets the field classes without a visible box. The stories put the portal outside.

**Checked, no finding**

- Box and field classes and slots match 1.x and shadcn's structure (`w-auto` group, `input-group-control`).
- All six themes key the focus ring on `input-group-control` and the error border on `[data-slot][data-matches-spartan-invalid=true]`. Both match.
- A box inside the popup gets the `combobox-content` overrides and does not become the anchor.
- An input without a box is unchanged.
- Nothing in `libs`, `apps`, `skills` or `tools` selects on `data-slot="combobox-input"`.
- Both selectors are declared; only the attribute form is used in stories and tests.
- `role="group"` on box and addon matches 1.x.
- The other new tests can fail and match their titles.

**Checklist**

1. Stored state outside the model: none found (`_inGroup` is a readonly constant).
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found.
6. Coordination outside a model: none found.
7. Ratchet: none found. `baseline.json` is untouched; `a11y-baseline.json` gains two entries at 0.

**Not verified**

- Finding 1 in a browser: it is derived from Angular's compiler and runtime source.
- Rendered appearance in any theme, dark mode, or screen reader output.
- Test, lint, type check and ratchet results, and whether the generated files match their generators.

## Answer (helper33)

1: confirmed in a browser. The box now styles its trigger and clear button itself, so no second directive is on them; a
test holds `disabled`, `data-disabled` and `tabindex`, and fails with `hlmInputGroupButton` back. The same happens with
`hlmBtn` on any trigger, reported to the lead. 2: the browser test presses the end of the addon and checks that no input
or button is there. 3: icons, names and the defaults are in the step; the clear button takes the place of the arrow again.
4 and 5: the nearest box decides, with a test.

# Review of c46fb7ed9..a16bbaf9b, the helm input group (fresh agent, unedited)

explicit-state: pass

spartan-review: changes needed (3 MEDIUM, 3 LOW). By reading only; nothing was run.

**1. MEDIUM: a trigger that is the only opener disappears** (`hlm-combobox-trigger.ts:17-20`)

- Layout: trigger and clear button in the box, input in the popup. The spec uses it without the clear button (`hlm-combobox-input-group.spec.ts:65-72`).
- After a pick, `[hidden]` leaves the clear button, so the trigger becomes `display: none`. It cannot take focus back, and the clear button has `tabindex="-1"`. Keyboard users cannot reopen it; a mouse press on free area still can.
- A trigger showing the value also hides that value, and `size-6 p-0` squeezes it.
- **Fix:** use the icon look and the hide rule only when the input is beside the trigger. Test it.

**2. MEDIUM: the CLI style transform misses the new classes** (`hlm-combobox-input.ts:16-23`, `hlm-combobox-input-group.ts:32-38`)

- `transform-style-map.ts` rewrites `classes(() => …)` only when the body is a string or array literal, plus `cva`, `hlm` and `class="…"`.
- The input's body is a ternary, and the button classes are returned by a helper. In generated copies `spartan-input`, `spartan-input-group-input` and `spartan-input-group-button*` stay unreplaced placeholders.
- Latent today: the CLI does not install `*-next` yet (`primitive-deps.spec.ts:29`).
- **Fix:** wrap the ternary in an array; use `cva` for the button classes.

**3. MEDIUM: `helm-input` omits a data-changing difference** (`combobox-1x.json:193`)

- The docs previews `combobox--form-popover` and `combobox--invalid` use `<hlm-combobox-input showTrigger="false" showClear>` inside the popup. There, 1.x showed X only for search text and kept the value.
- After the step, X also shows for a picked value and clears it. Only `brain-clear` says so, a brain row for `*brnComboboxClear`.
- The step also ignores projected content, such as the leading addon in `combobox--icon-addon`.

**4. LOW: "nearest box" is not what is computed** (`hlm-combobox-input-group.ts:26-30`)

- Any chips ancestor returns false, even with the box inside the chips, or in a popup declared inside them.
- A combobox nested in another's box counts as in the outer box: its parts take that look, and its clear button hides the outer trigger.
- The nearest-box test checks inputs only, not trigger or clear.

**5. LOW: the arrow of an empty combobox stays muted on hover and while open** (`hlm-combobox-trigger.ts:21`)

- In all six themes `.spartan-combobox-trigger` (`data-placeholder:text-muted-foreground`) follows the ghost variant at equal specificity, so it beats `hover:text-foreground` and `aria-expanded:text-foreground`. The 1.x button lacked that class.

**6. LOW: internals are public** (`index.ts:19`)

- `export *` publishes `injectHlmComboboxInInputGroup` and `hlmComboboxInputGroupButtonClasses`; `inPopup` is a public field.

**Earlier findings**

- 1 and 2: closed.
- 3: closed for icons, names and defaults; see 3 above.
- 4 and 5: closed for the reported styling cases; see 4 above. Chips inside the box still anchor the popup.

**Checked, no finding**

- App classes win over the box's classes.
- Clear and trigger no longer share `disabled` or `tabindex` bindings with `BrnButton`, unless an app adds `hlmBtn`.
- A disabled combobox with a value shows only the clear button, as 1.x did.
- Focus-ring and error-border selectors match in all six themes.
- Browser tests can fail and match their titles.

**Checklist**

1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found.
6. Coordination outside a model: none found.
7. Ratchet: none found; two new a11y entries at 0.

**Not verified**

- Rendering in any theme, and findings 1 and 5 in a browser.
- Actual CLI output for finding 2.
- Test, lint, type and ratchet results; whether generated files match their generators.

## Answer (helper33)

1: fixed with a test; brain's trigger says whether it stands for the input (`standsForInput`). 2: `classes` takes arrays and
the button look is a `cva`. 3: in the step. 4: each container names itself and the nearest one counts, with tests for a
nested combobox and a box in chips. 5: the arrow in the box has the 1.x classes only. 6: the helpers are in a file that the
index does not export.

# Review of c46fb7ed9..d583ea47f, the helm input group (fresh agent, unedited)

explicit-state: pass

spartan-review: nothing blocks the merge (4 LOW). By reading only; nothing was run.

**1. LOW: a nested combobox's clear button still hides the outer arrow** (`hlm-combobox-trigger.ts:23`)

- `group-has-[[data-slot=combobox-clear]:not([hidden])]/input-group:hidden` matches any descendant.
- With a combobox inside another's box, picking an inner value hides the outer arrow. The outer input still opens its popup.
- This part of round 2's finding 4 is open, though the answer calls 4 fixed. The nested test (`hlm-combobox-input-group.spec.ts:95-104`) has no outer trigger, so it cannot see this.

**2. LOW: a trigger stays an icon after the input beside it is removed** (`hlm-combobox-trigger.ts:16`)

- The model has `input-registered` but no removal event, so `inputPlacement` stays `beside-trigger`.
- Example: one box holds a shared trigger and clear button, and `@if` swaps the input beside them for one in the popup. Until the popup opens and registers its input, the trigger is hidden while a value is set.
- Brain already left it at `tabindex="-1"`; hiding it is new. A press on the box's free area still opens it if `openOnInputClick` is on.
- **Fix:** an engine event for the removed input. No test covers an input added or removed later.

**3. LOW: the nearest box follows Angular's injector, not the DOM** (`hlm-combobox-box.ts:14`)

- An app component with `<div hlmComboboxInputGroup><ng-content /></div>` gives projected parts no box: the input keeps `combobox-input`, so the theme draws no focus ring.
- Conversely, `brnComboboxPopup` in a portal declared inside the box, without `hlmComboboxContent`, inherits the box's look.
- **Fix:** document it.

**4. LOW: `helm-input` does not mention registering the icons** (`combobox-1x.json:193`)

- 1.x provided both icons itself. The step's `<ng-icon>` examples need `NgIcon` and `provideIcons` in the app; without `provideIcons` they only log a warning and the buttons look empty.

**Earlier findings**

- Round 1: all closed.
- Round 2: 1, 2, 3, 5 and 6 closed (2 by reading the transform); 4 closed except finding 1 above.

**Checked, no finding**

- First render: an input in the same view registers in `ngOnInit`, before class effects and host bindings run. One inside `@if` corrects the trigger through signals.
- Before the popup first opens, the placement is already `in-popup`, so an only opener is never the icon.
- Popup, chips and root each reset the box; the tests cover inputs in chips, popup and nested combobox.
- Style transform: it reaches the spread array literals and the `cva` base and variant.
- 1.x agreement: classes and slots are compared with the rendered 1.x part. The changed hide rule is needed because the clear button now stays in the DOM.
- Migration: the claim about clearing inside the popup matches the 1.x and new code; the docs text agrees.
- Tests can fail and match their titles, apart from the gaps above.

**Checklist**

1. Stored state outside the model: none found.
2. Re-derived modes: none found (`_icon` combines a constant with one model value).
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found in the diff.
6. Coordination outside a model: none found.
7. Ratchet: none found; two new a11y entries at 0.

**Not verified**

- Findings 1 to 3 in a browser; rendering in any theme.
- Server output and hydration of the box; no server test covers it.
- Actual CLI output; test, lint, type and ratchet results.

## Answer (helper33)

1, 2 and 3 stay open and are in the handoff note. 4: the step names `NgIcon` and `provideIcons`.

## Dismissal unit, `fc7cb4c35`

explicit-state: pass

All seven checklist items are "none found". The findings below fall outside the checklist (migration text, tests, notes). Fix finding 1 before the pull request, because the row is wrong for most real apps.

## Findings

**1. should fix: the migration row promises more than the code does**
`libs/cli/src/generators/healthcheck/migrations/combobox-1x.json:649-655`, copied to `migrating-to-2.data.ts:1330-1336`.

The row says a press on "an element that was added to the page while the popup was open" leaves the popup open. Two things make that untrue.

a) Only new direct children of `<body>` count.

- `BrnOverlayTree.register` snapshots `document.body.children`. `brnOutsidePlace` (`popover-next/.../overlay-tree/brn-overlay-press.ts:62-73`) returns `'added'` only when the target's top-level ancestor is not in that snapshot.
- Anything rendered later inside `<app-root>` is `'page'`, so the press still closes the popup.
- Scenario: a combobox is open and an `@if` in the app renders a banner. Pressing the banner closes the popup, although the row says it stays open.
- The row's own example, "a toast", fails with both spartan toasters:
  - `toast-next` appends its viewport to body once, when the toaster first renders (`brn-toast-portal.ts:24-40`). Later toasts go inside that existing viewport.
  - I found no body append in the 1.x sonner toaster, so it appears to render in place inside the app.
- A CDK overlay is inconsistent by the same logic. It is ignored if its container is created while the popup is open, and closes the popup if the container already existed.
- "A press on an element that was there before still closes the popup" therefore also misleads. A new element inside an old container closes it too.

b) Focusable elements still close the popup, through focus-out.

- The combobox does not set `closeOnFocusOut`, and the default is `true` (`brn-popover-behavior.ts:90`).
- `brnFocusLeft` and `focusOutWhileOpen` (`brn-popover-release.ts:19-28`) then request a close with reason `focus-out`.
- Scenario: focus is in the combobox input and a third-party widget appends a `<button>` to body. A real click moves focus to the button, and the popup closes with `focus-out` instead of `outside-press`.
- This comes from reading the code; I did not run it.

Suggested text:

- From: "A press on an element added directly to `<body>` while the popup was open closes the popup".
- To: "…leaves the popup open, unless the press moves focus to that element".
- Replace the toast example with a third-party widget that appends its own container to `<body>`. Say that elements added inside the app still close the popup.

**2. should fix: `cbx-877` covers only the narrowest case, and nothing records the limits**
`brn-combobox-dismiss-conformance.spec.ts:219-225` (diff 520-526), `combobox-traces.md:2345`.

- The test is a faithful port: a non-focusable `div` appended to body, with the same assertion as upstream. The trace may stay `covered`.
- No test pins the two cases that decide finding 1: an element added inside an existing top-level container, and a focusable added element. The wrong row therefore passes every check.
- Add both as own tests, or state the limits in the trace note.
- `added.remove()` is not in a `finally` (upstream's is, and so is the menu's port). If the click throws, the div leaks into later tests.

**3. should fix: the handoff note contradicts the trace file about `cbx-880` to `cbx-890`**
`.agents/handoff/helper33-combobox.md:57-58` against `combobox-traces.md:2305`.

- The handoff is right. Upstream runs these only in the `else` of `mouse === 'sloppy'` (`popupDismissConformanceTests.tsx:602-613`), and the combobox passes `sloppy`.
- The trace section header still says "only the tests those options run are listed", and the eleven traces stay plain `gap` with no note.
- Scenario: the next agent reads only the trace file, ports eleven tests upstream never runs for the combobox, and fixes the `intentional` mouse policy in place. That conflicts with `cbx-879`.
- Correct the header or add a note to these traces. Do not reclassify them without the owner's decision.

**4. note: several "Fails when" notes use a mutation that does not prove the trace's own claim**
`combobox-traces.md`, Escape and outside press sections. "The Escape listener never matches the key" breaks any Escape test. The assertions themselves match upstream, so this is weak evidence, not a weak test. Better mutations:

| Trace     | Mutation that would show the claim                         |
| --------- | ---------------------------------------------------------- |
| `cbx-865` | the event is not passed on                                 |
| `cbx-866` | `preventDefault` is called although the close was canceled |
| `cbx-867` | Escape goes to every open overlay, not only the top one    |
| `cbx-872` | the press listeners run in the bubble phase                |

**5. note: autocomplete now differs from combobox**

- `brn-autocomplete-store.ts:142` sets `outsidePress` but not `ignoresAdded`. As far as I know, Base UI's Autocomplete is built on the same `AriaCombobox`; I did not check its source or tests.
- After this change, the same press on a body-level widget keeps a combobox open and closes an autocomplete. The diff does not mention it.
- Select has the same open gap, already recorded as `sel-596`. `ignoresAdded` now looks like a way to close that trace, whose note still calls it an engine question.

**6. note: unused test code**

- `cancelTouch` and the `'pen'` argument of `pressMouse` in `brn-combobox-press-testing.test.ts:26,62` have no caller in `combobox-next`. They look meant for `cbx-879` and `cbx-892`.
- The `'ignore'` answer of `DismissHost` in `brn-combobox-dismiss-conformance.spec.ts` is never set there. Only the parked composition spec uses it.

## Checklist

1. Stored state outside the model: none found. `ignoresAdded: () => true` (`brn-combobox-store.ts:148`) is a constant setting. The snapshot of body children already lives in the overlay press model.
2. Re-derived modes: none found.
3. Untrue events: none found. No new send.
4. Intercepted outputs: none found. The hosts use `openChangeDetails` and `cancel()` only as an app would, in specs.
5. Undecided pairs: none found. No new state or event. `outside-press/added/ignored` is already in the popover transition table (`brn-popover-transition-table.spec.ts:377`).
6. Coordination outside a model: none found.
7. Ratchet: none found. `tools/ratchet` is untouched, with no new disables or allowlist entries. The parity `done` count goes from 523 to 539, which matches the 16 traces marked covered.

## Compared with upstream

- I read all 16 ported tests against `popupDismissConformanceTests.tsx`. None asserts less than upstream in a way that matters.
- Harmless differences:
  - The host is controlled where upstream is mostly uncontrolled.
  - The test id sits on the popup, not the list.
  - `cbx-868` waits a few animation frames instead of 10 ms.
- `cbx-869` and `cbx-874` are honestly left as `gap`, with their specs parked in the handoff folder.
- The menu already sets `ignoresAdded`. The engine itself is unchanged, so no other component changes behaviour.

## Not checked

- I ran nothing: no tests, build, lint, typecheck, `pnpm ratchet --report` or `pnpm migration-docs --check`. The "Fails when" mutations and the claim that the parked specs are red are unverified.
- I read the changed store in the parts around the change, not every line.
- I did not confirm that Base UI also closes on focus-out for a focusable added element.
- I did not verify the handoff's reason for `cbx-874` (making the input the trigger would turn a button click into an open).
- I did not test the 1.x behaviour in the row's "from". From the code, CDK's outside pointer events do close it, except below an overlay with a backdrop.

## Autocomplete, element added while open, `7ee350c15`

explicit-state: pass

All seven checklist items are "none found". The findings below are outside the checklist. None is a blocker. Everything here comes from reading the code; I ran nothing.

## Findings

**1. should fix: "unless the press moves focus to that element" is not always true**
`libs/cli/src/generators/healthcheck/migrations/autocomplete-1x.json:219`, `migrating-to-2.data.ts:346`. The combobox row has the same text.

- The focus close needs focus to leave the input or popup. `brnFocusLeft` (`popover-next/src/lib/overlay-tree/brn-overlay-focus-out.ts:43-55`) checks `relatedTarget` against the overlay's elements.
- **Failure:** a chat widget adds its container to `<body>` while the popup is open.
  - The user clicks the widget's plain text. The input blurs, focus goes to the body, and the popup stays open.
  - The user then clicks a button in the widget. The button takes focus, but `relatedTarget` is null, so no `focus-out` is sent. The press counts as `added`, so the popup stays open, although the row says it closes.
- Base UI also listens for `focusout` on the input and popup, so the behaviour probably matches and only the text is wrong.
- **Suggested text:** "…leaves the popup open, unless the press moves focus from the autocomplete to that element". The commit message has the same imprecision.

**2. note: the way out is hard to follow for helm users**
Same rows, `note`. The row is `lib: both` and says to call `close()` on "the `api` of the autocomplete".

- `api` is public on `BrnAutocomplete` (`brn-autocomplete.ts:176`), but `HlmAutocomplete` has no such member.
- **Failure:** a helm user writes `#a="hlmAutocomplete"` and `a.api.close()`, which does not compile.
- Name the `BrnAutocomplete` instance, for example `viewChild(BrnAutocomplete)`.

**3. note: the result depends on when a container was created**
`brn-autocomplete-store.ts:143`. The engine compares against the children of `<body>` at the moment of opening.

- **Example:** `toast-next` adds its portal content to `<body>` when it first renders. If that happens while the popup is open, a press there that does not move focus leaves the popup open. If it was there before, the same press closes it.
- The row's note covers this ("a container that `<body>` already had"), and it follows Base UI's marker approach. The commit message says "Only a new child of the body counts" but not this consequence.

## What I checked and found right

- **The row's "from":** by default, 1.x autocomplete closes on any outside click. It uses the 1.x popover, where `closeOnOutsidePointerEvents` is `true`, and `brn-dialog.service.ts:107-112` dismisses on CDK `outsidePointerEvents()` with no exception for added elements. An app that set that input to `false` never had this behaviour; the row does not say so.
- **The row stands alone,** and the JSON and docs copies have the same text.
- **Base UI claim:** v1.10.0 `AutocompleteRoot` renders `AriaCombobox`. Its `useDismiss` ignores a press whose top-level ancestor holds none of the markers set at opening (`useDismiss.js:269-278`).
- **The three tests can fail.**
  - Without `ignoresAdded`, the first gets `outside-press` instead of nothing, and the second should get `outside-press` instead of `focus-out`.
  - The third fails if every added element is ignored.
  - Cleanup is in `finally`. No test covers the two-press case of finding 1.

## Checklist

1. Stored state outside the model: none found. `ignoresAdded: () => true` is a constant setting, and the spec's `changes` array only records.
2. Re-derived modes: none found.
3. Untrue events: none found. The engine still sends `outside-press` with `target: 'added'`, and the model decides (`brn-popover-transition.ts:95`).
4. Intercepted outputs: none found. The spec only listens to `openChangeDetails`.
5. Undecided pairs: none found. There is no new state or event, and the engine's transition table already has a case with `ignoresAdded: true` (`brn-popover-transition-table.spec.ts:392-395`).
6. Coordination outside a model: none found.
7. Ratchet: none found. The commit touches no baseline, allowlist, lint rule or existing test.

## Not checked

- I did not run tests, lint, types, the format check, commitlint or `pnpm ratchet --only explicitState --report`, which the skill lists. You ruled out heavy commands.
- I did not read all of `autocomplete-next` in full, as the skill asks. I read most of the changed store file, all of the new spec, and the engine code involved.
- I did not work through touch presses, shadow roots, an input inside the popup, or an autocomplete nested in another overlay. The new tests do not cover them either.
- The Base UI package has no test sources, so I could not check whether its autocomplete tests cover this case.

## List suite, `b71f3abad`

explicit-state: pass

I compared all 39 ported tests (cbx-783 to cbx-829, without the 8 not-applicable ids) with upstream line by line. None drops an upstream assertion, changes the scene in a way that matters, or is unable to fail. The findings below are all notes; none blocks.

Paths: `S` = libs/brain/combobox-next/src/lib, `T` = libs/brain/combobox/parity/combobox-traces.md

**Findings**

1. **note: options are found by position and hidden ones count.** `S/brn-combobox-list-testing.test.ts:54-69`
   - Upstream uses `getByRole(role, { name })`, which ignores hidden elements and checks the label. Ours takes every `[role="option"]` by index, although `BrnComboboxItem` keeps filtered-out items in the DOM with `hidden`.
   - Failure scenario: a regression highlights a filtered-out option. Upstream reports no highlight and fails; ours returns its index and passes. Items rendered in the wrong order also go unseen.
   - This is mostly masked today: no scene filters, and `waitForOpen` requires item 0 to be visible. So cbx-803 would still fail if opening filtered on "Item 8".
   - Fix: build `options()` on the existing `visibleOptions()` and compare the text.

2. **note: cbx-829 checks the dialog without settling.** `S/brn-combobox-list-conformance-dismiss.spec.ts:143-145`
   - After the first Escape it checks only `checkVisibility()`, as soon as the input says closed. Upstream has the same timing.
   - Failure scenario: Escape closes both overlays, but the dialog is still mounted in its closing phase at that moment. The check passes, and the later "dialog is gone" check passes too.
   - Exit takes a render plus microtasks, so the dialog is probably already gone by then. The trace's claim is plausible, but the test depends on that timing.
   - Fix: `settle` first, or assert `data-open` on the dialog.

3. **note: visibility check is slightly weaker than upstream.** `S/brn-combobox-list-testing.test.ts:99`, `S/brn-combobox-list-conformance-dismiss.spec.ts:137,145`
   - Plain `checkVisibility()` ignores `visibility: hidden` and `opacity: 0`; upstream's `toBeVisible()` does not.
   - Failure scenario: a popup left at `opacity: 0` counts as open.
   - Fix: pass `{ opacityProperty: true, visibilityProperty: true }`.

4. **note: cbx-822 cannot catch a disabled-item pick on its own.** `S/brn-combobox-list-conformance-keys.spec.ts:227`
   - ArrowDown then ArrowUp leaves the list, so Enter has nothing highlighted. Upstream has the same limit, the trace says so honestly (`T:2258`), and cbx-791 covers the single change.

5. **note: trace text.**
   - `T:2191` (cbx-793): "in Chromium neither change alone does it" is hard to follow. From the code, it means both listening on `pointerenter` and dropping the `moved` check.
   - `T:2706` (ngcbx-102) still says "no test of the rewrite yet" for closing on an outside click. cbx-826 now tests that behaviour in the rewrite.
   - The legend at `T:16` says the spec and the test title follow a covered trace. The 39 new notes give only a bare file name.

**Scene differences that do not matter**

- cbx-785, 786: a real hover scrolls items 4 and 6 into view first.
- cbx-794: hovers a chosen visible point, so it does not scroll by itself.
- cbx-808, 829: 3 items and no before/after buttons.
- cbx-826: a real press on blank body instead of a synthetic one.
- cbx-816: dispatches on the input, after asserting that it has focus.
- cbx-823, 807: focus is checked at once, which is stricter.

**Trace notes**

- Reading the code supports the named changes for hover, leave, touch, scrolling, arrow keys, opening, Enter/Space, disabled items, focus-out and outside press.
- cbx-801's note names a general change (a pointer opening highlights the first item). The test would also catch a highlight left over from before.
- cbx-792's note covers only the input half. The item half fails only if an item picks on pointer or mouse down/up; upstream is the same.
- The count is right: 12 + 9 + 7 + 5 + 6 = 39, and 539 + 39 = 578.
- The handoff note's "without a change to the library" matches the diff.

**Checklist**

1. Stored state outside the model: none found (the host arrays and signals are test fixtures).
2. Re-derived modes: none found.
3. Untrue events: none found. The synthetic pointer events in cbx-788 to 790 are DOM events, as upstream, not model events.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no state or event was added.
6. Coordination outside a model: none found.
7. Ratchet: none found. No ratchet baseline, allowlist, disable comment or weakened test is in the diff; only the parity `done` count rose.

**Not checked**

- I ran nothing: no tests, type check, lint, `pnpm ratchet` or `pnpm parity`.
- I did not apply any of the mutations the traces name. "Fails when ..." is judged from the code only, and Chromium's behaviour in cbx-793 is taken from upstream's comment and the listener code.
- I did not trace the Escape, outside-press and modal mutations (cbx-823, 826, 827, 829) through the whole overlay engine.
- I did not check flakiness or timing, or whether other specs already cover the same behaviour.

## Popup, positioner, focus and portal suites, `f70da6cfe`

explicit-state: changes needed

Reviewed f70da6cfe by reading only. The list-id half and the ported tests hold up. The problem is the Shift+Tab half of the trigger change.

## Findings

**1. should fix: Shift+Tab on the trigger becomes a keyboard trap when the close is refused**
`libs/brain/combobox-next/src/lib/brn-combobox-trigger.ts:145-149` (checklist 2/3)

- `_tab` calls `preventDefault()` before it knows what the engine will do. For `before-trigger` the engine only calls `requestClose(state, 'focus-out', 'before-trigger', ...)` (`popover-next/src/lib/model/brn-popover-guard.ts:36`). When the popover is controlled, that step has no commands (`brn-popover-close-request.ts:66`), so focus moves only once the app answers.
- **Scenario:** `<div brnCombobox [open]="true">` with the input in the popup (the `InsideHost` shape in `brn-combobox-controlled-open.spec.ts`). Focus the trigger and press Shift+Tab: nothing moves, on every press. The same happens if the app cancels the close. Before this commit the browser moved focus.
- Base UI's `ComboboxTrigger` has no Tab handling and does not use `useTriggerFocusGuards`, so Shift+Tab is native there.
- **Fix:** handle only forward Tab and leave Shift+Tab to the browser. The engine already sees that move (`overlay-tree/brn-overlay-tree.ts:131-141` emits `focus-out`) and closes. Otherwise: engine change needed, so that a refused `before-trigger` still moves focus.
- The extra test "closes and moves focus from the trigger to the element before it on Shift+Tab" probably passes without the Shift branch, for the same reason. It does not prove the branch is needed. Not run.

**2. should fix: a trigger that did not open the popup can send `before-trigger`**
Same lines (checklist 3)

- **Hidden state:** which trigger owns the open popup. The event carries no trigger id, and the engine moves focus relative to `state.owner`. `BrnPopoverTrigger` checks `_active()` and `brnPopoverTakesTab(...)` first (`brn-popover-trigger.ts:197`). The combobox trigger checks only `isOpen()`.
- **Scenario:** page order x, trigger A, y, trigger B. A opened the popup and focus is on B. Shift+Tab goes to x instead of y.
- Dropping the Shift branch (finding 1) fixes this too. Forward Tab into the popup is correct from either trigger.
- `focus-guard` itself is a legitimate event here: it is in `BrnPopoverOutsideEvent` and goes to the trigger's own popover.

**3. should fix: the commit does not mention the Shift+Tab change**

- The message describes only Tab into the popup. The commit also takes Shift+Tab over from the browser.

**4. note: Tab no longer reaches the combobox model**
`brn-combobox-trigger.ts:121-124`

- The early return also covers a closed popup and an input beside the trigger. `trigger-key-pressed` used to end `awaiting-clear` and reset `opening` (`model/brn-combobox-opening.ts:64-127`). The table row `trigger-key-pressed/other` under awaiting-clear changes state, and Tab can no longer cause that.
- I found no visible failure. To keep the old behaviour, send the model event first, then the guard.

**5. note: with several lists, `aria-controls` names the oldest one**
`brn-combobox-parts-registry.ts:30`, `brn-combobox-input.ts:147`

- `first()` is registration order, not page order. 1.x and Base UI keep the last list registered.
- **Scenario:** two lists shown together with ids `a` and `b`: the input names `a`, 1.x named `b`. Without ids, both lists still get the same generated id, as before.

**6. note: `id=""` is accepted**
`brn-combobox-popup.ts:92`

- `??` lets an empty string through, so the list has no usable id and `aria-controls` is `""`.

**7. note: the handoff text is inaccurate**
`.agents/handoff/helper33-combobox.md:51-52`

- It says cbx-894 to cbx-906 still need `finalFocus`, but this commit closes 896, 902 and 903.
- It lists cbx-861 as an owner candidate. Upstream skips that test for the combobox (`it.skipIf(combobox)`).

**8. note: the autocomplete has the same gap (older than this commit)**

- `autocomplete-next/src/lib/brn-autocomplete-popup.ts:77` still ignores a list `id`, which 1.x autocomplete took. A search for `list-id` found no migration row for it.

## List registration

- **Destroyed and created again:** it unregisters through `DestroyRef`, and `first()` falls back to the generated id. Fine.
- **Nested comboboxes:** the registry is provided per root. Fine.
- **Change detection:** the list registers after an outside input may already have rendered. The signal marks the input dirty for another pass, and existing parts use the same pattern. No problem found.
- **Server:** the only server spec renders a closed combobox. A `defaultOpen` list with an `id` on the server is untested.

## Tests against upstream

- I compared all 23 ids: cbx-750, 769-773, 781, 835, 839, 860, 863, 896, 902, 903, 907-915.
- None asserts less than its upstream test, and I found none that cannot fail. The baseline change (578 to 601) matches 23.
- The focus tests poll where upstream asserts at once after Tab. That is reasonable, because the engine moves focus after render.
- cbx-896 never checks that focus had left the trigger first. Upstream does not either.
- No trace note claims more than the code supports, but I did not reproduce any "Fails when ..." claim.

## Checklist

1. Stored state outside the model: none found. The list registry uses `brnProgram`.
2. Re-derived modes: `inputInsidePopup() && isOpen()` in `_tab` leaves out the owner (findings 1, 2).
3. Untrue events: `before-trigger` from a trigger that is not the owner (finding 2).
4. Intercepted outputs: none found.
5. Undecided pairs: none found. No new state kinds or event types.
6. Coordination outside a model: none found. `first()` picks one list by registration order (finding 5).
7. Ratchet: none found. No ratchet file, allowlist or disable comment changed; only the parity count went up.

## Not checked

- I ran nothing: no tests, type check, lint, ratchet or mutations. The scenarios come from reading the code.
- I did not check the generated docs snapshot or migration JSON against their generators, helm styling, or real screen readers.
- The checkout is one merge ahead of the commit. `combobox-next`, helm `combobox-next` and the guard file are identical in both; some other `popover-next` model files differ.

## Shift+Tab on the trigger, `1ef91581c`

explicit-state: pass

Reviewed 1ef91581c by reading only. The three corrections do what the commit message says, and I found no focus trap or lost focus caused by this diff. One older trap of the same kind remains on the way out of the popup (finding 1). It is outside the seven checklist items and not introduced here, so it does not change the verdict.

## Findings

**1. should fix (older than this commit, engine change needed): Tab at the end of the popup goes nowhere when the close is refused**
`libs/brain/combobox-next/src/lib/brn-combobox-popup.ts:65-73`, `libs/brain/popover-next/src/lib/model/brn-popover-guard.ts:62`

- The popup calls `preventDefault()` and sends `after-popup`. With `closeOnFocusOut` (default true) the engine only calls `requestClose(..., 'after-trigger')`. For a controlled popover that step has no commands (`brn-popover-close-request.ts:66`), and a canceled close has none either.
- **Scenario:** `<div brnCombobox [open]="true">` with the input in the popup. Tab on the trigger enters the popup. Tab on its last tabbable element then does nothing, on every press. The only keyboard way out is backwards: Shift+Tab to the trigger, then Shift+Tab again.
- Base UI v1.10.0 asks to close and moves focus anyway (`FloatingFocusManager.js`, the after-guard's `onFocus`, about lines 640-653).
- **Explicit form:** engine change needed: a refused or unanswered `after-popup` close still issues `focus after-trigger`. The new "app keeps the popup open" test covers only the trigger, so it does not show this.

**2. note: one behaviour change is missing from the commit message**
`libs/brain/combobox-next/src/lib/brn-combobox-trigger.ts:121-128`

- Tab and Shift+Tab send `trigger-key-pressed` to the combobox model again, before the guard. This correctly undoes a side effect of f70da6cfe: `awaiting-clear` and a pending `opening` end on Tab again (`model/brn-combobox-opening.ts`).
- The new specs in this diff do not cover it. Restoring the early return for Tab would break no test added here.

## Focus cases checked

- **Controlled popup or canceled close, Shift+Tab on the trigger:** the browser moves focus, and the engine sees a real `focus-out` through the overlay tree. No trap.
- **Same, forward Tab:** `after-trigger` issues a focus command without asking to close. No trap.
- **Several triggers:** forward Tab goes into the one popup from any trigger, and Shift+Tab is native. The wrong-owner problem of `before-trigger` is gone.
- **Nothing tabbable in the popup:** focus falls back to the popup itself (`tabindex="-1"`), and Tab or Shift+Tab from there is handled. Forward Tab from there is still subject to finding 1.
- **Popup closed or closing, or input beside the trigger:** `_tab` returns early and the browser handles Tab.

## Tests

- **Shift+Tab while the app keeps the popup open:** fails on the previous code, where focus stayed on the trigger.
- **Forward Tab row beside it:** passed before too. It is a valid regression guard, not proof of this fix.
- **Empty id:** fails if `listId` goes back to `??`.
- **Two lists:** fails with the old `first()`. "As in 1.x" is right: 1.x keeps the last list registered (`combobox/src/lib/brn-combobox.ts:199`). The fallback to the earlier list after removal is better than 1.x, which never clears its reference.
- "Last" means registration order. A list inserted before an existing one also wins; that matches 1.x but is untested.

## Checklist

1. Stored state outside the model: none found. `latest()` reads the `brnProgram` state.
2. Re-derived modes: none found. The `_tab` condition is a guard on the key, the input's place and the open state. The owner no longer matters, because only `after-trigger` is sent.
3. Untrue events: none found. `after-trigger` is sent by the trigger that saw the Tab, to its own popover.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. No new state kind or event type.
6. Coordination outside a model: none found. Which list is named follows the registry's order.
7. Ratchet: none found. The diff touches no baseline, allowlist, disable comment or CI file, and removes no assertion.

## Not checked

- I ran nothing: no tests, type check, lint, `pnpm ratchet` or mutations. "Fails on the previous code" is judged from reading.
- I did not check real browser or screen reader behaviour, shadow roots, or a portal container placed before the trigger in the page.
- I did not check Tab with Ctrl, Alt or Meta held, or a Tab the app has already prevented. `_tab` looks at neither, unchanged from the previous commit.
- I did not recheck the 23 ported traces or the rest of f70da6cfe.

## Scroll reset, `db0a8ef33`

explicit-state: changes needed

I judged this by reading only. I ran nothing: no tests, lint, ratchet or mutations.

## Findings

**1. blocker – `libs/brain/combobox-next/src/lib/brn-combobox-scroller.ts:1` – items 1 and 7**

- **What:** `const SCROLLS = new Set([...])` is a mutable module-level container. AGENTS.md forbids a module-level `Set`.
- **Failure:** `overlay-no-module-state` covers `libs/brain/*-next/src/**/*.ts`. Its own spec lists `const KEYS = new Set(["Escape"]);` as invalid (`tools/eslint-rules/rules/__tests__/overlay-no-module-state.spec.ts:26`). The `combobox-next` baseline should be 0, so `pnpm ratchet` should fail with 0 -> 1.
- **Hidden state:** none in practice, because nothing writes to it. It only has the shape of shared mutable state.
- **Explicit form:** type it `ReadonlySet<string>`, which the rule accepts, or compare `overflowY` with `'auto'` and `'scroll'` as upstream does.

**2. should fix – `brn-combobox-scroller.ts:8` – shadow roots, not a checklist item**

- **What:** the walk uses `popup.contains(element)` and `parentElement`, and neither crosses a shadow root. Upstream uses its shadow-aware `contains` and `getOverflowAncestors`.
- **Failure A:** an app component with `ViewEncapsulation.ShadowDom` inside the popup renders the list. `popup.contains(list)` is false on the first step, so the scroller is `null` and typing never resets.
- **Failure B:** the list is slotted into a shadow-DOM scroll area. `parentElement` skips the scroller in the shadow tree, so nothing resets, or an outer scroller does.
- **Fix:** use `brnComposedContains` (`libs/brain/core/src/helpers/composed-contains.ts`) and step through `assignedSlot`, parent, then host. Add a test.

**3. should fix – `model/brn-combobox-input.ts:69`, `brn-combobox-runner.ts:67-75` – order against scroll-into-view**

- **What:** `reset-scroll` runs first. The highlight's `scroll-into-view` then runs in the same send, before Angular has hidden the filtered-out options (`[attr.hidden]` is a host binding). Upstream defers the highlight index until the filtered items are derived.
- **Failure:** `autoHighlight`, 25 alpha and 25 beta items, type `b`.
  - The reset sets 0, then beta-0 is scrolled into view at its old offset (about 420px).
  - After rendering, the content is 500px high and the maximum scroll is 400.
  - By my reading, only the browser's scroll anchoring brings this back to 0.
  - With `overflow-anchor: none`, or in an engine without scroll anchoring, the list ends at the bottom with the highlighted first match out of view. That is the opposite of what the commit promises.
- **Test gap:** the suite runs only Chromium (`libs/brain/vite.config.mts:45`), so the cbx-505 tests cannot see it.
- **Status:** the early scroll is older than this commit, and the 420/400 figures are derived, not observed. To confirm, add `overflow-anchor: none` to the second cbx-505 case.
- **Explicit form:** scroll the new highlight after the list has rendered, through a command and a true "rendered" event.

**4. should fix – migration row `typing-resets-scroll` (`migrating-to-2.data.ts:1394`, `combobox-1x.json:684`)**

- **What:** "The list keeps its scroll position while the user types" is not true for all of 1.x. With `[autoHighlight]="true"`, each search change calls `setFirstItemActive()` (`libs/brain/combobox/src/lib/brn-combobox.ts:174-188`; the multiple variant has the same guard at line 182). `setActiveStyles()` then calls `scrollIntoView({ block: 'nearest' })` (`brn-combobox-item.ts:71-78`).
- **Effect:** an app using `autoHighlight` reads a wrong "from". The statement does hold for the default, `false`.
- **Fix:** add "unless `autoHighlight` is on" to `from`. The note could also say that autofill does not reset. Otherwise the row stands alone.

**5. note – `brn-combobox-scroll-reset.spec.ts`, cbx-508**

- The test never checks that typing took effect. If the input lost focus, no edit would happen and it would still pass. Upstream has the same weakness. Assert the filtered option count or the input value.

**6. note – "only the nearest scroller" is untested**

- The migration note claims it, but no test has two real scrollers inside the popup. cbx-507 is rightly left open for `inline`, but a scrollable list inside a scrollable viewport can be tested now. A version that resets every scroller up to the popup would pass all the current tests.

**7. note – `combobox-traces.md`, cbx-505**

- The note honestly says the reset alone does not break the test, so this trace gives no evidence for this feature. "Covered" is also too strong while finding 3 is open.

## Checklist

1. Stored state outside the model: `brn-combobox-scroller.ts:1` (finding 1). Reading layout on demand in the scroller lookup is not stored state.
2. Re-derived modes: none found. `typed` comes from the event.
3. Untrue events: none found. There is no new event, and `reset-scroll` is a command from `input-edited` and `composition-ended`.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. There is no new state kind or event, and the runner and fixture switches both handle the command.
6. Coordination outside a model: none found. Each combobox uses its own list and popup.
7. Ratchet: no baseline was raised by hand and no allowlist grew, but finding 1 should add an uncounted violation. The parity count goes from 603 to 610, which matches the seven traces closed.

## Checked and fine

- **Transition table:** a scripted comparison of every changed table file found only `, reset scroll` added. No state, result or other command changed.
- **When it resets:** typed edits, deletions and composition commits reset. Autofill, app-set text, read-only and mid-composition input do not. This matches upstream.
- **Controlled text the app refuses:** the list still resets. Upstream does too, unless the change is cancelled, and our output has no cancel.
- **Two lists:** the last registered list is the one reset.

## Not checked

- Whether the tests pass, or whether the mutations named in the trace notes really fail them.
- Nested popups, chips, an input inside the popup, and controlled `open`, beyond reading the model and table. The new spec has no browser test for the first three; `[open]="true"` appears only in the cbx-508 test.
- Real IME or autofill behaviour, and any engine other than Chromium.
- A list used without `brnComboboxPopup`. Upstream then stops at `role="dialog"`; ours resets nothing.

## Scroll after the render, `8d883856f`

explicit-state: changes needed

Reviewed 8d883856f by reading only (nothing was run). I found no blocker and no functional regression. The verdict is "changes needed" because the skill allows `pass` only when every checklist item is "none found", and item 1 has a finding.

## Findings

**1. should fix – `libs/brain/combobox-next/src/lib/brn-combobox-runner.ts:68-73`, `brn-combobox-store.ts:99-102` – items 1 and 2**

- **Hidden state:** "a scroll to item X is waiting for the render". It lives in a closure in Angular's after-render queue. Whether it still applies is decided in the runner (`if (target.isHighlighted(key))`), not in `update`.
- **Scenario:** ArrowDown, ArrowUp, ArrowDown in one task (A, B, A) queues three scrolls. The guard drops B, and A runs twice. That is harmless today. But no transition-table cell or model test shows that a scroll can be dropped, because the tables still say `scroll b` as if it always runs. Only one browser test covers the guard.
- **Explicit form:** a model field such as `scroll: { kind: 'none' } | { kind: 'awaiting-render' }`, one render command, and a true "rendered" event whose step emits `scroll-into-view` for the current highlight. `await-list-render` / `list-changes-rendered` already has this shape. It could not be reused as it is, because it also settles autofill.
- **Why not a blocker:** the guard reads the live model, and I found no wrong end state.

**2. should fix – `brn-combobox-scroller.ts:8-12` – slot walking has no test**

- The previous review named two shadow cases. The new test covers only a list inside a shadow root.
- **Scenario:** replace `element.assignedSlot ?? element.parentNode` with `element.parentNode`. By my reading every test still passes. A list slotted into a shadow-DOM scroll area would then never reset, or an outer scroller would.
- **Closed shadow roots:** `assignedSlot` is `null` for these, so a slotted list inside one still skips the inner scroller. Record that as a limit.

**3. should fix – migration note `typing-resets-scroll` (`migrating-to-2.data.ts:1400`, `combobox-1x.json:690`)**

- "A text that the app or an autofill sets does not scroll the list" is too strong. It does not reset the list, but it can scroll it when the highlight moves.
- **Evidence:** in `model/brn-combobox-table-open.test.ts:31`, `input-value-seeded` gives `report b@0 none, scroll b`.
- **Scenario:** with `autoHighlight`, the app sets the text, the first match becomes highlighted and is scrolled into view.
- **Fix:** say "does not reset the scroll position; a highlight that moves is still scrolled into view".

**4. note – behaviour the commit message does not mention**

- Every highlight scroll is now deferred, not only the filtered-list case. This includes arrow keys, opening with a selected item, and restoring after a clear.
- This looks right, and better for opening, because the whole list exists by then. No new test opens with a selected item far down a long list and checks `scrollTop`. The existing cbx-319 and cbx-362 tests only check that `scrollIntoView` was called.

**5. note – opening when the list height depends on `--available-height` (not caused by this commit)**

- Positioning writes that variable after an async `computePosition` (`positioning/brn-float-follow.ts:42-47`), which finishes after this scroll.
- **Scenario:** an unstyled list with `max-height: var(--available-height)` may not overflow yet when the scroll runs, so a selected item far down can end out of view. The helm styles I read (mira, maia) use a fixed `max-h` and are not affected. The old synchronous scroll ran even earlier.

**6. note – `brn-combobox-scroll-reset.spec.ts:199-203`**

- Two cbx-505 cases have the same title ("after typing b"), so a failure does not say whether it was the `overflow-anchor: none` case. That is the only case the trace note relies on.

## Checklist

1. Stored state outside the model: finding 1. The module-level `Set` is gone.
2. Re-derived modes: only the `isHighlighted` guard in finding 1.
3. Untrue events: none found. `list-changes-rendered` is still sent only after a render.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. There is no new state kind, event or command.
6. Coordination outside a model: none found.
7. Ratchet: none found in the diff. No baseline, allowlist or disable was touched, and no assertion was weakened.

## Checked by reading, no problem found

- **Destroyed combobox or injector:** Angular 21.2.26 cleans up the popup's child views before the host view, so item removals still register safely. Pending callbacks are dropped with the host view.
- **Server rendering:** `afterNextRender` does nothing there.
- **Highlight without any other render:** registering the callback schedules a render itself.
- **Order against `reset-scroll`:** the reset runs at once and the scroll after the render, so the highlighted item wins.
- **Stale items:** a removed or no longer highlighted item is skipped.
- **Keyboard feel:** highlight and scroll now land in the same render pass. Several presses before a render scroll once, to the last item.
- **Previous findings:** the `Set`, the list in a shadow root, the scroll order, the 1.x `from` text, the cbx-508 assertion and the two-scroller test are addressed in code.
- **`renameTriggers`:** passing it directly is safe, because it is an arrow function that does not use `this`.

## Not checked

- Whether tests, lint, type check or ratchet pass, or whether the mutation named for cbx-505 really fails.
- Whether the shadow-root test fails without the fix. Its list leaves scroll anchoring on, so it is worth confirming.
- Real scrolling, any engine other than Chromium, hosts with detached change detection, and scroll timing during open animations.
- Kept-mounted popups beyond reading. There is no `inline` mode yet, so nothing to check there (cbx-507 stays open).
- Changes to `db0a8ef33` beyond what this commit corrects.

---

# Review of the key options (`9dd050c51`), 23 December

explicit-state: changes needed

I found no blocker and no wrong runtime behaviour in the common paths. The problems are tests that cannot fail and undecided table cells. This is from reading only; nothing was run.

Paths: `M` = `libs/brain/combobox-next/src/lib/model`, `L` = `libs/brain/combobox-next/src/lib`.

## Findings

**1. should fix: the `key-pressed/skip-disabled` table column cannot fail (item 5)**

- Where: `M/brn-combobox-table-columns.test.ts`, column `key-pressed/skip-disabled`.
- The only disabled fixture entry is `d` (the last one), and no row starts on `c`. I compared all 31 cells with the existing `read-only-arrow` column (ArrowDown without the option), and they are identical.
- Failure: set `skipDisabled: false` again in `M/brn-combobox-move.ts:47` and every cell stays green. The table does not decide what this option does; only the browser spec does.
- Fix: send ArrowUp with the option. From no highlight it gives `c` instead of `d`. Or add a row highlighted on `c`.

**2. should fix: jump keys have undecided context pairs (item 5)**

- Where: `M/brn-combobox-table-columns.test.ts`.
- There is no column for `jumpKeys` with `readOnly`, `disabled`, a modifier or composing, and none for plain PageUp.
- The code is right today: `M/brn-combobox-input.ts:244-248` checks modifiers, composing and disabled before the jump, and the jump before read-only.
- Failure: move the jump line above the first two guards. Shift+End then moves the highlight instead of selecting text, and no table cell or new spec fails. Only the read-only case has a browser test.

**3. should fix: the "closed popup" browser test is vacuous**

- Where: `L/brn-combobox-1x-keys.spec.ts`, "leaves Home and End to the caret while the popup is closed".
- `abc` opens the popup, then Escape closes it. With no selected value, `brnComboboxPopupHidden` resets the text to `''` (`M/brn-combobox-popup.ts`, `brnComboboxResetInput`). `setSelectionRange(2, 2)` on an empty field gives 0, so `selectionStart` is 0 before Home is pressed. End is never pressed, although the title names it.
- Failure: Home could do nothing in a closed combobox and the test would pass.
- Fix: use a selected value or a controlled input text, assert the caret is at 2 first, and test End too.

**4. should fix: the helm config path is untested**

- Where: `libs/helm/combobox-next/src/lib/hlm-combobox.token.ts:23-38`.
- `partsOf` copies keys by hand. `hlm-combobox-config.spec.ts` reads only `loopFocus` and `keepHighlight` and was not extended.
- Failure: drop the two new spread lines. `provideHlmComboboxConfig({ jumpKeys: true })` then silently does nothing, although both migration rows promise it.
- `L/brn-combobox-config.spec.ts` lists every other boolean option (input, unset, nested config) and was not extended either. The new spec covers only the brain config, plus an input override for `jumpKeys`.

**5. should fix: two browser tests claim more than they check**

- "jumps to the nearest enabled item with both inputs": the last sequence is Home (1), PageDown (11), PageUp (1), and only the final `item 1` is asserted. It passes if both page keys do nothing. Disabled `item 10` is never a target.
- "moves the caret with Home and End … without jumpKeys": it never presses Home or PageUp and never checks the caret; the input is empty. The caret itself is covered in `brn-combobox-input-keys.spec.ts`.

**6. note: a page key can move the wrong way from a hovered disabled option**

- Where: `libs/brain/core/pure/src/list-highlight.ts`, `brnListPageIndex`.
- In 2.0, hover highlights disabled options even with `skipDisabledItems`; 1.x ignored that hover.
- Scenario: 25 options, 20 to 24 disabled, pointer on 22. PageDown goes up to 19.
- If every option is disabled, an arrow or jump key clears a hovered highlight, where 1.x left it alone. Decide and record both.

**7. note: a jump key drops the pending opening highlight**

- Where: `open/awaiting-items`, jump cells in `M/brn-combobox-table-awaiting.test.ts`.
- Scenario: an async list is opened with ArrowDown and End is pressed before the items arrive. The key is consumed, the wait ends, and the items arrive without a highlight.
- Arrow keys already do this, so it is consistent, but the commit does not mention it.

**8. note: paging differs from 1.x in a filtered list**

- 1.x adds 10 to the index over all options, including those the filter hides, then walks back. 2.0 counts only the rendered options (filter and `limit` applied).
- Scenario: matches at positions 0, 30 and 60. PageDown on the first stays there in 1.x and goes to the third in 2.0.
- 2.0 is better, and "move by ten options" is true for it. "As before" is slightly too strong.

**9. note: parity file**

- `ngcbx-59` "skips disabled options during keyboard navigation" is still a `gap` in `libs/brain/combobox/parity/combobox-traces.md:2616`. This option may now close it with a real test.

## Checklist

1. Stored state outside the model: none found. Both options are inputs or config read into the context.
2. Re-derived modes: none found. The `state.kind === 'open' && …` checks at `M/brn-combobox-input.ts:247-248` only narrow the type.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: findings 1 and 2. The switches are exhaustive, with no `default:` and no optional state field.
6. Coordination outside a model: none found.
7. Ratchet: none found. The diff has no baseline, allowlist or `eslint-disable` change. `pnpm ratchet` was not run.

## Checked and fine

- **Same as 1.x:** a page is 10, page keys with no highlight, `preventDefault` on an empty list, modifiers ignored, and skipping when every option on the way is disabled.
- **Text direction:** it does not affect these keys. The chip arrow path is unchanged.
- **Chips:** jump keys act only from the input, not from a focused chip.
- **Input inside the popup:** same path, with table cells.
- **Migration text:** both rows stand alone and are true, apart from finding 8. The app data and the CLI JSON match. Going past the ends still differs from 1.x and has its own row, `arrows-past-the-ends`.

## Not checked

- No test, type check, lint, ratchet, build or story was run, so findings 3 and 5 are from reading.
- Real browser or screen-reader behaviour, performance on long lists, and Base UI's source.
- The test counts claimed in the handoff file.
- Autocomplete: its two matching migration rows still offer no option. The handoff says so; the commit message does not.

---

# Review of the filter helpers (`5ac0ce477`), 23 December

explicit-state: changes needed

There are no blockers. The filter code is close to Base UI 1.10.0, and no state cell, event or engine wrapper was added. The changes needed are untrue migration text, one label path that differs from Base UI, and one test that does not check its title. All line numbers are at `5ac0ce477`. I ran no tests; the scenarios come from reading the code.

## Findings

**1. should fix: two migration rows now contradict the new default and the new row** (outside the checklist, untrue text)

- **Where:**
  - `libs/cli/src/generators/healthcheck/migrations/combobox-1x.json:141-142` (`config-filter-options`) and `:305-306` (`filterOptions` input).
  - The same two rows in `apps/app/src/app/pages/(documentation)/documentation/(ui)/migrating-to-2.data.ts:1459-1460` and `:1623-1624`.
- **Untrue text:** both rows still say "Unlike 1.x it does not ignore punctuation". Their step says to write your own `Intl.Collator` function "To ignore punctuation, or for another locale or sensitivity". The diff makes the first claim false and the second needless.
- **Scenario:** an agent migrating `[filterOptions]="{ sensitivity: 'accent' }"` follows this row and hand-writes a collator loop. The `sym-filters` row in the same file says punctuation is ignored and that `brnComboboxFilters` takes these options.
- **Fix:** name `brnComboboxFilters({ ...filterOptions })` in both rows, with `to` set as in `sym-filters`. The step "Create your own `Intl.Collator`" at json `:132` and `:296` is still valid, but should point to the helper too.

**2. should fix: the selected label is wrong for an item that is not in the collection** (differs from Base UI)

- **Where:** `libs/brain/combobox-next/src/lib/brn-combobox.ts:121` (`test(value, query, ownLabel)`).
- **Cause:** `ownLabel` has no `.selected`, so `brnComboboxFilters` falls back to `ownLabel(selected())`. That labels the raw value and never looks in the collection. Base UI passes one `filterItemToString` that always carries `.selected` (`AriaCombobox.mjs`, `filterItemToString`).
- **Scenario:**
  - The items are `brnComboboxItems(users, { getValue: id, getLabel: name })`, the filter is `brnComboboxFilters({ selected: () => 2 }).contains`, and one extra rendered item has a value that is not in `users`.
  - The user types "Bob", the selected label. Every collection item shows, but the extra item is hidden, because its selected label resolves to "2".
  - If `itemToStringLabel` expects an object, it can throw on the id.
- **Fix:** give both label functions the same `selected`, and add a test with an uncollected item.

**3. should fix: the cbx-190 test does not check the selected label**

- **Where:** `libs/brain/combobox-next/src/lib/brn-combobox-filters.spec.ts:63-71`.
- **Problem:** the title is "labels a derived selection when useFilter receives its value", but the test types `ali` and expects only Alice.
- **What passes wrongly:** a `selected` that returns `''` or `'2'` still passes. The test fails only when `.selected` is missing, because `getLabel(2)` then throws on `undefined.trim()`. No other test covers the result of `selected` in `brn-combobox.ts:112-115`, yet the trace is counted as covered.
- **Fix:** also type `bob` and expect both Alice and Bob.

**4. should fix: stale parity text**

- **Where:** `libs/brain/combobox/parity/combobox-traces.md:1344` (cbx-492).
- **Problem:** it still says "Ours writes the multilingual `contains` inline: there is no `useFilter` helper yet". This diff adds that helper.

**5. note: `selected` is a second copy of model state, held by the app** (checklist item 1)

- **Where:** `libs/brain/combobox-next/src/lib/brn-combobox-filters.ts:22` and `:49`.
- **Hidden state:** "which value the filter thinks is selected". The model already has `state.value`. Base UI has the same duplication in `useFilter({ value })`, so this is parity, not a regression.
- **Scenario:**
  - `selected` reads a signal that is not the combobox's own value, and it changes while the popup is open.
  - `BrnComboboxItem.visible` is a `computed`, so the list re-filters. `matching-changed` is sent only when the `filter` or `limit` input changes (`brn-combobox.ts:280-281`), so the highlight is not settled again and can stay on a hidden item.
  - If `selected` reads a plain field, the `computed` does not notice the change at all.
- **Trace text:** `combobox-traces.md:580` says the filter "reads the value again for every item". That holds only when the filter runs again.
- **Explicit form:** pass the model's selected value to the filter through the context. Otherwise document that `selected` must be the combobox's own value.

**6. note: the `itemToString` type hides an unsafe call**

- **Where:** `brn-combobox-filters.ts:4-9` and `:49`.
- **Problem:** `itemToString` is typed for `Item`, but it is also called with `selected()`, which is `unknown`. `stringifyAsLabel` takes `any`, so the compiler does not object.
- **Scenario:** `brnComboboxFilters({ selected: () => 2 }).contains(user, 'a', (u) => u.name.trim())` compiles and throws at run time. The same happens when an app wraps the function it was given, `(item) => itemToString(item)`, with `brnComboboxItems`. `BrnComboboxFilter` (`brn-combobox-matching.ts:7`) does not show that `.selected` exists.
- **Fix:** add the optional `selected` to the filter's parameter type, or document it.

**7. note: public names**

- `brnItemFilters` is exported from combobox-next only so that autocomplete can import it, which gives apps a second name for almost the same helper.
- `brnAutocompleteFilters` takes `BrnItemFilterOptions` and returns `BrnItemFilters`, but autocomplete-next does not re-export those types. An app that names them must import from combobox-next.

## Checklist

1. Stored state outside the model: no mutable field, container, timer or cache added. `selected` mirrors model state (finding 5).
2. Re-derived modes: none found.
3. Untrue events: none found. The diff sends no event.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. No new state kind, event type or `default:`. The optional `selected` is on a function type, not a state type.
6. Coordination outside a model: none found.
7. Ratchet: none found. `tools/` is unchanged in this commit, with no new `eslint-disable`. `parity/baseline.json` rises from 610 to 614, which is a count of done traces; one of the four, cbx-190, rests on the weak test in finding 3.

## Compared with Base UI and found equal

- The collator defaults and the override order of the options.
- `contains`, `startsWith` and `endsWith`, including empty and too-long queries.
- `null` items in the combobox `contains`.
- The trimmed, same-length comparison with the selected label, also in `brnComboboxTextEquals`.
- `.selected` for items that are in the collection.
- The autocomplete using the plain filter without a selection.
- The missing `multiple` option is recorded in cbx-656. That test matches the upstream one, except that it leaves `selected` out instead of passing `multiple`.
- The rename to `brnAutocompleteIsFiltering` has no leftover uses.

## Not checked

- I did not run tests, lint, type check, build, `pnpm ratchet` or `pnpm parity`. The handoff file in the commit says that build, tools and cli tests, stories and the drawer's combobox spec were not run either.
- I did not find the upstream `createItems.test.tsx`, so I judged cbx-190 by its title and the built Base UI code. I did read the upstream `useFilter.test.tsx`.
- I did not check collation in Firefox or WebKit, only two quick comparisons in Node.
- I did not check the helm wrappers or the docs pages, beyond a search for "punctuation" and `Intl.Collator`.
- I read the changed library files and the combobox model's query, list and store code, but not every transition table.

---

# Review of the auto-highlight request (`669321b2c`), 23 December

explicit-state: changes needed

I read commit 669321b2c only and ran nothing. The scenarios below come from tracing `update` and the Base UI source. "Model" means `libs/brain/combobox-next/src/lib/model/`. There is no stored state outside the model, no untrue event and no missing table pair. The problems are wrong decisions inside the model and claims that are too broad.

## Findings, most severe first

**1. Should fix (regression): clearing the text drops the highlight with `autoHighlight="always"`.**

- **Where:** `model/brn-combobox-highlight.ts:75` (item 5, wrongly decided pair). `if (!brnComboboxValueIsEmpty(state.value)) return BRN_LIST_NO_HIGHLIGHT;` does not look at the mode.
- **Scenario:** `multiple`, `autoHighlight="always"`, a selected value that is not in the current list (async results). Type, then clear the text. Nothing is highlighted, until any `item-added` or `matching-changed` makes the first item jump in. Before this commit the held or first item stayed highlighted.
- **Base UI:** the microtask sets `activeIndex` to null, `syncHighlight` runs again because `activeIndex` is a dependency, and its `always` branch sets it to 0 (AriaCombobox.tsx, `if (storeActiveIndex == null) { if (autoHighlightMode === 'always' …`).
- **Also:** this makes the new migration note ("With `always` the first option is active in every open list, also without a search text") and the commit message untrue.
- **Fix:** return `first` here. With an empty query it is already "none" for `when-filtered`. Add a model test for `always`.

**2. Should fix: typing while `autoHighlight` is off still records a request.**

- **Where:** `model/brn-combobox-typing.ts:35-43` (item 5). `input-edited`, `composition-ended` and `input-value-changed` set `asks-highlight` without checking `context.autoHighlight`.
- **Scenario:** `[autoHighlight]="false"`, type "an", the list opens with no highlight, then the app sets it to true. Ours highlights the first item, and Enter picks it.
- **Base UI:** `syncHighlight` discards the request at once when `!autoHighlightMode`, so nothing is highlighted. This is the mirror of cbx-520.
- **The table locks the wrong answer in:** `brn-combobox-table-open-typed.test.ts:13`. `open/typed` was typed under `off`, and `auto-highlight-changed/when-filtered` expects `b*@0`.
- **Fix:** typed text gives `none` when the mode is `off`.

**3. Should fix: the rule "an arrow key highlights nothing for a typed text" (cbx-516) fails with a controlled `inputValue`.**

- **Where:** `model/brn-combobox-popup.ts:103` (item 2, re-derived mode). `typed = inputMode === 'user-query' && text !== ''` guesses "the user typed this text" from another field.
- **Why it fails:** with `[(inputValue)]`, the parent's echo arrives as `input-value-input-changed` with reason `none`. `brnComboboxInputModeAfter` then returns `seeded`, not `user-query`.
- **Scenario:** `[(inputValue)]`, `autoHighlight`, typed opens cancelled. Type "32", press ArrowDown. `typed` is false, so the first item is highlighted. Base UI sets `queryChangedAfterOpen` whoever owns the text, so it highlights nothing.
- **Same gap in the `closing` path:** `reopening()` (popup.ts:38-56) never applies the rule. With the input beside the trigger: type, Escape, then ArrowDown during the exit animation highlights the first item. That part predates the commit, but the commit fixed only `closed`.
- **Explicit form:** keep "the current text was typed" as its own model fact, separate from "a highlight request is open" (which the arrow key has just ended), and use it in both paths.
- **Test gap:** cbx-516 is only tested with an uncontrolled input.

**4. Should fix: the request is never consumed, although the change describes it as a request "as in Base UI".**

- **Where:** `model/brn-combobox-typing.ts`, and `highlight.ts:78-83`. Base UI sets the request to null as soon as the first item is highlighted. Ours stays `asks-highlight` until close, clear and so on.
- **Scenario A:** type "a" (first item highlighted), hover the second item, move the pointer out of the list. `brnComboboxPointerLeft` settles with cause `list`, so the first item is highlighted again. In Base UI (`resetOnPointerLeave`, request already consumed) nothing is highlighted, and Enter picks nothing.
- **Scenario B:** results go to empty and are then refilled without typing. Ours highlights the first item again, Base UI does not.
- **Status:** both behaved this way before the commit, but no trace or migration row records the difference. The table's `items-left` columns run only with `autoHighlight: 'off'`, so they cannot show it.
- **Fix:** end the request when an item gets highlighted, or record the difference.

**5. Should fix: a typed text that the parent rejects leaves a request behind.**

- **Where:** `model/brn-combobox-typing.ts:35-37`, asserted in `brn-combobox-input-value.spec.ts:19-31`.
- **Scenario:** controlled `inputValue` stays `''` (the parent filters out the character) while the popup is open. Later the app sets "ban". Cause `rewritten` with `asks-highlight` highlights the first item.
- **Base UI:** drops the request when the popup opens with an empty `inputValue`.
- **Also:** this contradicts the commit's "A text that the app sets no longer highlights an item".

**6. Should fix: migration row text (`migrating-to-2.data.ts` and `combobox-1x.json`, `auto-highlight-typing`).**

- The `to` text says the first option is active when typing opened the list. That is untrue when the selected item still matches. `opened` returns the selected item first (`highlight.ts:60-62`).
- Example: input beside the trigger, value "cherry", edit the text to "c" while closed. "cherry" is highlighted, not the first match. Base UI highlights index 0 for a typed request. The behaviour predates the commit; the sentence is new.
- The sentence about `always` is untrue for the same reason (a selected item wins), and because of finding 1.
- The row does not say that an arrow key opening a list for a typed text now highlights nothing. The handoff calls that a behaviour change.

**7. Should fix: the cbx-339 test is weaker than its trace.**

- **Where:** `brn-combobox-root-scenes.spec.ts:218-235`.
- Upstream controls the input and has the app unmount and remount items around the clear. The port uses the internal filter, so items never remount.
- `not.toContain('banana')` cannot fail, because banana is not registered at that point. The "no `data-highlighted`" assertion is real.
- **The remount case is wrong in the code:** the app renders its own filtered `@for`, value "banana", type "ap", clear. `cleared` settles before banana mounts and returns none. `item-added` then stays none, so the selected item is never restored. Base UI defers with `queueMicrotask` for exactly this. Before the commit "apple" stayed highlighted, which was also wrong.

**8. Note: composition.** `typing.ts:36` counts `composing` edits as a request. Open list, app-set text "an", start an IME composition: the first item is highlighted before the composition commits. Base UI makes the request only at `compositionend`.

**9. Note: one concept, two vocabularies.** `BrnComboboxTyping` (`none | asks-highlight`) and `BrnAutocompleteTyping` (`idle | typed | queried`) describe overlapping facts. The duplicate-hunter should look at them.

**10. Note: import order.** `brn-combobox-removal.ts:16-18` has the new import after a blank line and glued to the type aliases.

## Checklist

1. Stored state outside the model: none found. `typing` is a model field, and `settingChanged` only sends.
2. Re-derived modes: `popup.ts:103` (finding 3).
3. Untrue events: none found. `auto-highlight-changed` is sent only on a real input change, and `popup-opened.by` comes from the engine's announcement.
4. Intercepted outputs: none found.
5. Undecided pairs: none missing. The new event and the `closed/typed` row are in the table, the switches have no `default:`, and there is no optional field. Wrongly decided pairs: findings 1, 2, 4 and 5.
6. Coordination outside a model: none found.
7. Ratchet: none found. The commit has no change under `tools/`, no new disable and no allowlist change. The parity `done` count went up from 630 to 636, matching the six traces it closes. `brn-combobox-reopening.spec.ts:154` changed an expected value from `b` to `null` for `when-filtered`; that follows from the new rule.

The ports of cbx-512, 515, 516, 518 and 520 follow the upstream steps and can fail.

## Not checked

- No tests, lint, types, `pnpm ratchet` or `pnpm parity` were run, and none of the scenarios was reproduced in a browser.
- The mutation "Proof" lines in the traces were not repeated.
- Table rows: I read the new event columns, the `popup-opened` and refusal cells, and parts of the typed rows, not every changed cell.
- The Base UI side is from `AriaCombobox.tsx`, `ComboboxInput.tsx` and the root tests. `useListNavigation` was not in the folder, so its pointer-leave behaviour (finding 4A) is inferred from the options passed to it.
- helm, the stories, and the autocomplete library beyond its highlight function.

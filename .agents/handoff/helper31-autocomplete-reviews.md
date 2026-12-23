# Reviews of the autocomplete branch

Paths: an absolute checkout prefix was removed from the review texts; nothing else was edited.

The explicit-state reviews of `claude/helper31-autocomplete`, word for word. Each came from a fresh agent that saw only the diff from `4563d276`.

## Review 1, on `963358ed`

explicit-state: changes needed

Reviewed 4563d276..963358ed by reading only. No tests and no `pnpm ratchet` were run. Paths are relative to `libs/brain/autocomplete-next/src/lib/` unless a full repo path is given.

**Findings**

1. `brn-autocomplete-input.ts:115-118` (item 3), **blocker**
   - `ngOnDestroy` always sends `input-blurred`, whether or not this input had focus.
   - Hidden state: "the input was removed", reported as "the input lost focus".
   - The event is false for an input that never had focus. If two inputs exist and the unfocused one is destroyed, the model goes to `focus: 'outside'` while the other still has focus, which turns inline auto highlight off (`model/brn-autocomplete-inline.ts:113-114`).
   - `brn-autocomplete-inline.spec.ts` ("even when the browser sends no blur") relies on this stand-in.
   - Explicit form: a separate `input-unregistered` event, the counterpart of `input-registered`, with its own table column. The model decides what it does to `focus` and `inputPlacement`. To cover two inputs, it should say which input it concerns.

2. `model/brn-autocomplete-inline.ts:209-214` and `:127-135` (items 1, 5), **should fix**
   - Hidden state: "the engine's popover is open while the list is inline".
   - `popup-opened`, `popup-closed` and `popup-hidden` are dropped in `inline`, and `leftInline` always goes to `closed`.
   - The popover can still be open: a controlled `[open]="true"` that does not follow the `owner-close`, `defaultOpen` with `inline`, or `api.open()`. The trigger is guarded, but these paths are not.
   - After `inline` turns off, the model says `closed` over an open popup and no new `popup-opened` arrives. Hover, item press and Enter then behave as closed.
   - Explicit form: a field on the inline state such as `popup: 'closed' | 'open' | 'closing'`, updated by the three popup events and used to choose the state on leaving. Alternatively an engine setting that refuses to open while inline ("engine change needed"). Add an "inline with open popup" row.

3. `model/brn-autocomplete-inline.ts:127-135` (items 1, 5), **should fix**
   - Hidden state: "the user typed a query in an earlier inline session".
   - `leftInline` resets `completion` but keeps `typing`. The normal way out of `open` resets `typing` to `idle` (`model/brn-autocomplete-popup.ts:71`).
   - The table records it: `inline/queried` with `inline-changed/off` gives `closed ... queried` (`model/brn-autocomplete-table-inline-pick.test.ts:172`).
   - With `autoHighlight: 'when-filtered'`, a much later open from the trigger highlights the first item as if the user had just typed.
   - Explicit form: set `typing: 'idle'` when leaving inline, and correct that table cell.

4. `model/brn-autocomplete-model.ts:106,137` with `brn-autocomplete-input.ts:142-148` (item 1), **should fix**
   - Hidden state: "does the control have focus", now held in two models. The form control has its own `focused` / `blurred`, and `data-focused` reads that one.
   - They disagree when the control is disabled while focused. The form control moves to `blurred` itself (`libs/brain/form-control-next/src/lib/model/brn-form-control-steps.ts:117`). The autocomplete's `disabledChanged()` does nothing (`brn-autocomplete-store.ts`), so if the browser sends no blur, `focus` stays `inside` and late items are still auto-highlighted.
   - Explicit form: pass focus in through the context from the form control. If input-only focus is needed, add a `disabled-changed` event that sets `focus: 'outside'`.

5. `model/brn-autocomplete-hidden-input.ts:11-13` with `model/brn-autocomplete-steps.ts:43-55` (item 2), **should fix**
   - Hidden state: "which input owns the form value", worked out as `state.kind !== 'inline' && state.inputPlacement === 'in-popup'`. Under it sits a second one, "no input has registered yet", which is spelled as the initial `inputPlacement: 'in-popup'`.
   - An inline list with no input rendered counts as "the visible input owns it", so no element carries the name and the value is not submitted. A `beside-trigger` input that is removed has the same result, because the placement is never cleared.
   - Explicit form: add a third placement, such as `'unregistered'`, as the initial value and the result of `input-unregistered`. Decide the owner in one exhaustive switch over placement.

6. `brn-autocomplete-trigger.ts:81` (item 6), **should fix**
   - Hidden state: "a trigger press does nothing to the popup while the list is inline". It is decided by an `if (!this._store.inline())` in the directive, which withholds a true `trigger-press` from the engine, while the trigger's cell still declares `press: 'toggles'`.
   - Explicit form: always send the event and set the cell to `press: () => (this._store.inline() ? 'ignored' : 'toggles')`. The engine already has `'ignored'`.

7. `brn-autocomplete-store.ts:174-176`, used by `brn-autocomplete-runner.ts:58-62` (item 1), **should fix**
   - Hidden state: "which registered element is the trigger", guessed as the first registered element that is not an `<input>`.
   - `BrnAutocompleteClear` registers a trigger cell too (`brn-autocomplete-parts.ts`). With the clear button before the trigger in the template, `forward-focus` goes to the clear button, which is `tabindex="-1"` and hidden while the value is empty.
   - Explicit form: name the trigger part explicitly, as combobox-next does with `this._options.trigger()`.

8. `model/brn-autocomplete-inline.ts:137-188` (item 5), **note**
   - Entering inline takes no context, so `autoHighlight: 'always'` highlights nothing on entry from `closed` until the next list event. `popup-opened/always` does highlight.
   - The table has only `inline-changed/on` with auto highlight off, so this outcome is undecided. Add an `inline-changed/on-always` column and settle on entry, or record why not.

9. `model/brn-autocomplete-table-fixture.test.ts` (`inlineRowOf`) (item 5), **note**
   - There is no `inline/typing` row, although `open/typing` exists. An inline state with `typing: 'typed'` would be classified as `inline/focused` or another row, so "typed, waiting for its value" while inline is not in the table.

10. `model/brn-autocomplete-inline.ts:63-105` and `brn-autocomplete.ts:164-175` (item 2), **note**
    - Inline runs as a pretend `open` state. If that path ever returned another kind, `backInline` would silently restore the old state and drop the commands. Only `brn-autocomplete-inline-delegation.spec.ts` guards this.
    - `_inlineChanged` similarly ignores requests the model never makes for this event.
    - Explicit form: a shared "list showing" step whose return type cannot be another kind, and a narrower result type for `inline-changed`.

11. `model/brn-autocomplete-derived.ts:13-18` (item 2), **note**
    - `brnAutocompletePressCause` only knows `open`, so `inline/picking` returns `null` and the click replaces the key event as `cause`. I found no visible effect, because the value was already proposed with the key event. Add the `inline` case so the pick's cause stays true.

**Checklist**

1. Stored state outside the model: no new mutable fields, module containers, timers or effects. Popover openness while inline (finding 2), leftover `typing` (3), a second copy of focus (4) and a trigger guessed from the tag name (7).
2. Re-derived modes: `model/brn-autocomplete-hidden-input.ts:12` (finding 5); smaller cases in findings 10 and 11.
3. Untrue events: `brn-autocomplete-input.ts:117`, `input-blurred` sent on destroy (finding 1). The `owner-close` in `brn-autocomplete.ts:171` goes to its own popover and is true.
4. Intercepted outputs: none found. The store uses the engine's `announced` hook, with no subscribe, cancel or re-emit.
5. Undecided pairs: every new kind (`inline`) and event type has a row or column, with no `default:` branch and no optional state field. Gaps: inline with an open popup (2), entry with auto highlight on (8), `inline/typing` (9). One cell records the wrong outcome (3).
6. Coordination outside a model: the trigger directive decides whether the popover hears a press (finding 6). Nothing new is decided across instances.
7. Ratchet: none found.
   - `baseline.json`: only `classesOnlyInShadcn` changed, down from 214 to 213.
   - `a11y-baseline.json`: three autocomplete-next pages were added at 0.
   - No allowlist, rule or `eslint-disable` change.
   - autocomplete-next has no `explicitState` entries, but `startAtZero` in `ratchet.mjs` appears to hold it at 0.
   - By reading I cannot confirm the current counts, or whether the baselines were written by `--update`.

## Review 2, on `e2802cad`

explicit-state: changes needed

Everything below comes from reading the code. No test, build or ratchet run was made. Paths are under `libs/brain/autocomplete-next/src/lib/` unless given in full.

**Findings**

1. **blocker**, items 1 and 5: `model/brn-autocomplete-inline.ts:130-138` and `:215-219`
   - **Hidden state:** whether the popover is open while the list is inline.
   - **Evidence:**
     - The inline state ignores `popup-opened`, `popup-closed` and `popup-hidden`. `leftInline` then always returns `closed`.
     - Only the engine remembers that the popup is open. It announces `announce-opened` only on a transition (`libs/brain/popover-next/src/lib/model/brn-popover-announce.ts:48-52`), so nothing corrects the model afterwards.
   - **How it is reached:**
     - `inline` with a controlled `[open]="true"`. Base UI documents this combination (`AriaCombobox.tsx:1919-1920`).
     - `api.open()` called while inline.
     - Entering inline from an open popup whose `owner-close` is refused. A controlled `open` stays open (`brn-popover-close-request.ts:56-58`).
   - **Effect:** once `inline` turns off, the popup is open and the model says `closed`. Highlighting, Enter and Escape take the closed paths, and ArrowDown requests an open that the engine ignores.
   - **Explicit form:** a field on the inline state, such as `popup: 'closed' | 'open' | 'closing'`, driven by the three popup events. `leftInline` then goes to the matching kind. Add table rows for `inline/popup-open`.

2. **blocker**, item 1: `brn-autocomplete-store.ts:89-94`, with `brn-autocomplete-inputs.ts:17,20` and `brn-autocomplete-input.ts:42`
   - **Hidden state:** which DOM input holds the form value, and whether its `[value]` binding has rendered.
   - **Evidence:**
     - This change moves `name` to the hidden input while the input sits in the popup.
     - `request-submit` still writes the picked text only to the visible input, then calls `requestSubmit()` in the same turn. The hidden input's `[value]` has not been updated yet.
   - **Effect:** with `submitOnItemClick` and the input in the popup, a form reached through `form="id"`, or through a portal container inside the form, submits the old value. If the popup is portaled out of the form, `input.form` is null and nothing is submitted.
   - **Upstream:** Base UI takes the hidden input's form first (`AriaCombobox.tsx:978-984`).
   - **Tests:** I found no test that combines `submitOnItemClick` with an input in the popup.
   - **Explicit form:** have the command name the owner, for example `{ type: 'request-submit', value, through: 'hidden-input' | 'visible-input' }`, decided by `brnAutocompleteHiddenInputOwnsValue`. The runner then writes to and submits through that input.

3. **should fix**, item 1: `brn-autocomplete-inputs.ts:20,45-49` and `model/brn-autocomplete-hidden-input.ts:21-24`
   - **Hidden state:** an autofilled value the model refused, still held in the hidden input's DOM `value`.
   - **Evidence:** when autofill is refused (read-only, or a cancelled value change), `inputValue()` does not change, so Angular never rewrites `[value]`. The hidden input carries the `name`, so the form submits text the model does not hold.
   - **Tests:** the refusal tests (`brn-autocomplete-hidden-input.spec.ts`) check only the emitted changes and the trigger text, not the hidden input or `FormData`.
   - **Explicit form:** a `restore-hidden-input` command carrying the model's value, returned on refusal and on `value-refused`.
   - `combobox-next` uses the same hidden-input component pattern on main.

4. **should fix**, item 1: `brn-autocomplete-input.ts:96` with `model/brn-autocomplete-inline.ts:212-214`
   - **Hidden state:** whether the input lost focus because its own `disabled` input was set.
   - **Evidence:** `disabled-changed` comes only from the form control (`brn-autocomplete-store.ts:240`). `<input brnAutocompleteInput [disabled]="true">` also disables the element, but the model is not told. If the browser sends no blur, which is the case `brn-autocomplete-inline-disabled.spec.ts` covers for the root, `focus` stays `'inside'` and late results are still highlighted.
   - **Explicit form:** the input directive reports its own disabling with a true event, for example `input-disabled-changed`, with a column in the table.

5. **should fix**, items 2 and 6: `brn-autocomplete-trigger.ts:81`
   - **Hidden state:** what a trigger press means while inline.
   - **Evidence:** the directive reads `_store.inline()` and decides whether to send `trigger-press` to the popover. The model's `trigger-pressed` outcome says nothing about it, so the transition table cannot show the rule.
   - **Explicit form:** `trigger-pressed` returns a request (`toggle-popup` or `none`) and the directive carries it out, as `brn-autocomplete-input.ts:154-174` already does.

6. **should fix**, item 5: `model/brn-autocomplete-inline.ts:218-220`
   - **Hidden state:** whether a pending pick or submit survives a press on the input.
   - **Evidence:**
     - `input-pressed` returns the inline state unchanged and skips `brnAutocompleteDisarmed` and `brnAutocompletePickEnded`.
     - In the open state the same press disarms the submit and ends the pick (`model/brn-autocomplete-pick.ts:63,110`).
     - The table records `same` for `inline/awaiting-submit` (`brn-autocomplete-table-inline-more.test.ts:144`) and for `inline/picking`.
   - **Effect:** an inline submit stays armed after the user has gone back to the input. A later controlled value equal to the picked label submits the form.
   - **Explicit form:** apply the two pre-steps to `input-pressed` in inline too, or delegate the event and drop its open request. Update the rows.

7. **note**, item 5: `model/brn-autocomplete-table-fixture.test.ts:115-190`
   - `focus` was added to every live state, but every closed, open and closing start state has it `'outside'`. In those rows `input-blurred`, `input-removed` and `disabled-changed/on` are only ever checked as `same`.
   - Add one focused row for each of the three kinds.

8. **note**, item 5: `model/brn-autocomplete-inline.ts:103-108`
   - If the open path ever leaves `open`, `backInline` silently returns the old state and drops the commands. `brn-autocomplete-inline-delegation.spec.ts` guards this today.
   - Narrowing the delegated path's return type to `open` would let the compiler prove it.

**Checklist**

1. **Stored state outside the model:** found, findings 1 to 4. No new mutable field, module container, timer or effect.
2. **Re-derived modes:** finding 5. The `focus === 'outside' && autoHighlight !== 'always'` gate (`model/brn-autocomplete-inline.ts:118-119`) and `brnAutocompleteHiddenInputOwnsValue` are each defined once inside the model, so they are not findings.
3. **Untrue events:** none found. `input-removed`, `disabled-changed`, `hidden-input-*` and `owner-close` (`brn-autocomplete.ts:177`) come from their observer and go to the component's own popover. `BrnAutocompleteOutsideEvent` stays `never`.
4. **Intercepted outputs:** none found in library code. The change uses `behavior.use` announcements and does not subscribe to, cancel or re-emit an engine output.
5. **Undecided pairs:** every new kind and event has rows and columns, with no `default:` and no optional state field. The gaps are the missing popup-open substate (1), the inconsistent `input-pressed` outcome (6), the missing focused rows (7) and the silent fallback (8).
6. **Coordination outside a model:** finding 5. The `forward-focus` target is decided by the model. The runner's fallback from input to trigger matches the target's name, `input-or-trigger`.
7. **Ratchet:**
   - No number went up. `classesOnlyInShadcn` went from 214 to 213, and three new autocomplete pages enter `a11y-baseline.json` at 0. I cannot tell by reading whether those were written by the tool.
   - `autocomplete-next` has no entry in `baseline.json`, before or after this change. `tools/ratchet/ratchet.mjs` imports a `startAtZero` helper for new components, but I did not read it or confirm the counts.
   - The explicit-state config and rule sources are unchanged, and there is no new `eslint-disable`.
   - In the ac-28 test, the "exactly one input is named search" assertion was replaced by checks that the visible input has the name and the hidden one does not. I do not count that as weakened.

## Review 3, on `f81dc948`

explicit-state: changes needed

Reviewed 4563d276..f81dc948 by reading only. I ran no tests, no ratchet and no browser, so the scenarios below are traced through the code, not reproduced. Paths are under `libs/brain/autocomplete-next/src/lib/` unless noted.

## Findings

**1. `model/brn-autocomplete-inline.ts:215-219` and `:130-138` (items 1, 5) - blocker**

- **Hidden state:** "whether the popup is still open while the list is inline".
- **Cause:** The `inline` state drops `popup-opened`, `popup-closed` and `popup-hidden`. `leftInline` then always returns `closed`, whatever the engine shows. The table pins this (`model/brn-autocomplete-table-inline.test.ts:76,82`).
- **How to reach it:**
  - Entering inline only requests a close. With a controlled `[open]="true"`, the engine records the request and stays open (`libs/brain/popover-next/src/lib/model/brn-popover-close-request.ts:56-57`). A cancelled close should end the same way.
  - `api.open()` while inline also opens the popup, and the model ignores it.
- **Effect:** After `inline` goes back to false, the model says `closed` over an open popup. The engine only announces changes, so nothing corrects it.
  - Pressing an item is consumed and picks nothing (`model/brn-autocomplete-steps.ts:120-122`).
  - ArrowDown arms `opening` and asks for an open that the engine treats as unchanged.
- **Explicit form:** Give `inline` a field `popup: 'closed' | 'open' | 'closing'`, set by the three popup events and by the state it was entered from. `leftInline` then goes to the matching kind. Add table rows for inline with the popup still open.
- **Test gap:** The specs only cover entering inline from an uncontrolled popup.

**2. `brn-autocomplete-store.ts:98-106`, `brn-autocomplete-runner.ts:24-37` (item 1) - blocker by the skill's definition, narrow in practice**

- **Hidden state:** "a submit is waiting for the hidden input to render".
- **Cause:** On the `hidden-input` path the model has already set `submit` to `idle`, but the submit is still pending in an `afterNextRender` closure.
- **Effect:**
  - An edit, a clear or a disable before that render can no longer disarm the submit. `brnAutocompleteDisarmed` exists for exactly that.
  - The command's `value` is dropped on this path, so the form submits whatever the hidden input holds by then.
- **Explicit form:** Add a submit kind `{ kind: 'awaiting-render'; value }`, a command `await-submit-render`, and an event `submit-rendered`. The model answers that event with `request-submit`. `await-list-render` / `items-ordered` in the same store already work this way.

**3. `model/brn-autocomplete-inline.ts:118-119` (item 2) - should fix**

- **Hidden state:** "whether auto-highlight is armed".
- **Cause:** It is worked out from `state.focus === 'outside' && context.autoHighlight !== 'always'`, then expressed by rewriting the consumer's setting to `'off'` for every delegated event.
- **Effect:** `autoHighlight` also drives other decisions, which silently change too: `allowEscape` in `moved` (`model/brn-autocomplete-input.ts:154`), `keeps` in composing (`:81`), and the `typed` branch of `settledHighlight` (`model/brn-autocomplete-list.ts:128`).
- **Explicit form:** Leave the context alone. Either disarm the queried highlight on blur as a transition, or use one named model function, `autoHighlightArmed(state, context)`, read only where the automatic highlight is chosen.

**4. `brn-autocomplete-trigger.ts:81` (items 2, 6) - should fix**

- **Hidden state:** "whether a trigger press toggles the popup".
- **Cause:** The directive decides it with `if (!this._store.inline())`. The model gets `trigger-pressed` afterwards and has no say. Every other open or close goes through the step's `request`.
- **Effect:** A popup left open while inline (finding 1) cannot be closed from its trigger.
- **Explicit form:** Send `trigger-pressed` first and let the model return a request such as `{ kind: 'toggle' }`, or none when inline. The directive only carries it out.

**5. `model/brn-autocomplete-steps.ts:57` and `:244-246` (item 2) - note**

- **Hidden state:** "whether any input is registered".
- **Cause:** `inputPlacement: 'in-popup'` means both "the input is in the popup" and "no input has registered yet". `input-removed` changes only `focus`, so a removed beside-trigger input keeps owning the form value.
- **Effect:** The hidden input then has no name, and the form submits nothing for the control.
- **Upstream:** Base UI behaves the same (`AriaCombobox.tsx:417`, `ComboboxInput.tsx`), so this is about naming the state, not a regression.
- **Explicit form:** `input: { kind: 'none' } | { kind: 'registered'; placement }`.

**6. `brn-autocomplete-input.ts:71,152` (item 1) - note**

- **Hidden state:** "the window lost focus" versus "focus left the input".
- **Cause:** `blur` also fires when the user switches tab or window, and the model then records `outside`.
- **Effect:** Inline results that arrive in the background are not auto-highlighted. Base UI checks `activeElement(document) !== input` (`AriaCombobox.tsx`, `syncHighlight`), which stays true to the input in that case.
- **Explicit form:** Carry the distinction on the event, for example `input-blurred` with `to: 'page' | 'window'`, or record the difference in the parity file.

**7. `brn-autocomplete-inputs.ts:49` (item 1) - note**

- **Hidden state:** "the hidden input shows text the control did not take".
- **Cause:** The directive repairs this by writing `field.value` after every autofill, whatever the model decided.
- **Explicit form:** A `restore-hidden-input` command, returned when autofill is ignored or `value-refused` arrives.

**8. `brn-autocomplete-store.ts:101`, `brn-autocomplete-form-beside.ts:1-5` (item 2) - note**

- **Hidden state:** "which form owns the hidden input".
- **Cause:** It is re-derived from the host's parent or a `form` id, then falls back to the visible input's form. That fallback can pick a form inside the popup that does not contain the submitted value.
- **Explicit form:** Read `.form` from the hidden input element itself, as Base UI does first in `requestSubmit`.

## Checklist

1. **Stored state outside the model:** findings 1, 2, 6 and 7. No new mutable fields, module containers, raw timers, effects, `linkedSignal` or writable signal fields found.
2. **Re-derived modes:** finding 3 (`model/brn-autocomplete-inline.ts:118-119`), plus findings 4, 5 and 8.
3. **Untrue events:** none found. New events come from the directive or governor that observed them, and popover events go only to the component's own popover. `BrnAutocompleteOutsideEvent` is still `never`.
4. **Intercepted outputs:** none found. `inlineRequest` drops the model's own requests, not engine outputs.
5. **Undecided pairs:** no missing pairs found by reading. The new `inline` kind and seven new event types have rows and columns, the coverage test checks both, and there is no `default:` or optional state field. The explicit "same" for popup events while inline is the wrong outcome (finding 1).
6. **Coordination outside a model:** finding 4 (`brn-autocomplete-trigger.ts:81`). Focus forwarding is chosen by the model through `forward-focus`; the runner only falls back to the trigger when no input exists.
7. **Ratchet:** none found, by reading only.
   - In `baseline.json` the only change is `classesOnlyInShadcn.helm`, 214 to 213.
   - `a11y-baseline.json` gains four autocomplete-next pages, all at 0.
   - The parity `done` count goes from 127 to 149, which matches the 22 traces changed to covered.
   - `eslint.explicit-state.config.cjs` and `tools/eslint-rules` are unchanged, there is no new `eslint-disable`, and the edited `ac-28` test is stricter.
   - `autocomplete-next` has no `explicitState` entry in `baseline.json`, before or after. `startAtZero` in `tools/ratchet/lib/explicit-state.mjs` looks written to hold such components at 0.
   - I could not tell from the diff whether the baselines were edited by hand. `pnpm ratchet --only explicitState --report` still needs to be run.

## Review 4, on `a158158c`

explicit-state: changes needed

I reviewed by reading only: `git diff 4563d276 a158158c` on the given paths, plus the full non-test sources of `libs/brain/autocomplete-next`. I ran no tests and no ratchet. "Confirmed by reading" means I traced the path through the code but did not reproduce it. Paths without a prefix are under `libs/brain/autocomplete-next/src/lib/`.

## Findings

**1. blocker: `model/brn-autocomplete-inline.ts:206-210`, `:124-132`, `:161-165` (items 1, 2)**

- **Hidden state:** whether the popup is open, or has been asked to open, while the list is inline.
- **What happens:**
  - The `inline` state ignores `popup-opened`, `popup-closed` and `popup-hidden`. `leftInline` then always returns `closed`, whatever the popover really is.
  - The popover can be open during inline in two ways: through `[open]`, `defaultOpen` or `api.open()`, or because the consumer cancelled or did not apply the close requested on entering.
  - After `inline` goes back to false, the model says `closed` while the popover is open. The engine announces only changes, so nothing corrects it. Arrow keys then ask an already open popover to open, and highlighting stays dead. Confirmed by reading.
  - Entering from `closed` guesses "an opening is pending" from `opening !== 'none'`. Only ArrowUp and ArrowDown set that field. An opening asked for by typing or by a click, still pending with a controlled `open`, sends no `close`. The engine's pending request survives, and the popup can open over the inline list.
- **Explicit form:** give the `inline` state a field such as `popup: 'closed' | 'opening' | 'open' | 'closing'`, updated by the three popup events. Leaving inline goes to the matching kind. `popup-opened` while inline gets its own decided outcome (request a close, or record it). Record a pending opening for every open request, not only the arrow keys.

**2. should fix: `model/brn-autocomplete-submit.ts:52-61` with `model/brn-autocomplete-input.ts:57-69` (item 5)**

- **Hidden state:** whether an edit is still waiting for its value after the control took a proposal equal to the current value.
- **What happens:**
  - `equalProposal` is now `announced`, so an equal proposal ends in `value-taken`. Before, it ended in `value-refused`, which reset `typing`.
  - The form control relays a value only when it changes, so no `value-changed` follows.
  - `brnAutocompleteValueTaken` looks only at `submit`, so `typing` stays `'typed'`.
  - Example: an IME composition that ends with the text it began with. The next programmatic or controlled value change is then treated as typed. It arms auto-highlight and resets the scroll. Confirmed by reading.
  - A displayed completion edited back to the typed query takes the same path and also keeps the old `completion`, so the model shows different text from the input. The completion part was already there before this change.
- **Table gap:** the only `value-taken` column uses `'Cherry'` (`model/brn-autocomplete-table-columns.test.ts:68`). No row there starts with that value and `typing: 'typed'`. There is also no column for the new same-text branch of `input-edited` (`model/brn-autocomplete-steps.ts:173`).
- **Explicit form:** when `value-taken` carries the current value, settle `typing` and clear `completion`. Add columns `value-taken/same`, `input-edited/same` and `composition-ended/same`.

**3. should fix: `model/brn-autocomplete-inline.ts:199-202`, `brn-autocomplete-input.ts:147-150` (items 1, 5)**

- **Hidden state:** whether the inline input has focus, and which highlight to restore when focus returns.
- **What happens:**
  - Blur is folded into `typing: 'idle'`, and no event reports focus coming back.
  - Base UI (`ComboboxInput.tsx:173-199`) clears an inline highlight on blur unless `autoHighlight` is `'always'`, and restores it on focus. Ours leaves the item highlighted and `aria-activedescendant` set after focus leaves; the `inline/highlighted` row says `'input-blurred': 'same'`.
  - Base UI also checks focus when the late results arrive (`AriaCombobox.tsx:1109-1117`). Ours stays disarmed if the user leaves and returns before they arrive.
  - I found no recorded difference for this in the autocomplete trace file.
- **Explicit form:** a field on `inline` such as `focus: { kind: 'inside' } | { kind: 'outside'; restore: ... }`, with `input-focused` and `input-blurred` events. Otherwise, record the difference.

**4. should fix: `model/brn-autocomplete-steps.ts:244-248`, `model/brn-autocomplete-model.ts:107` (items 2, 5)**

- **Hidden state:** whether any input is registered.
- **What happens:**
  - `inputPlacement` has only `in-popup` and `beside-trigger`. `input-removed` leaves it unchanged in every live state.
  - After an input beside the trigger is removed, the model still says the visible input owns the form value. The hidden input has no name and no visible input exists, so the form submits nothing for the field.
  - One route there is switching `inline` off in a template whose other branch puts the input in the popup. Until that popup mounts, the trigger has `tabindex="-1"` and no `combobox` role, so the keyboard cannot reach it. Confirmed by reading.
- **Explicit form:** an explicit "no input" placement, or a decided return to `in-popup` on removal. `input-removed` must say which input was removed, because a replacement can register before the old one is destroyed.

**5. should fix: `model/brn-autocomplete-hidden-input.ts:12-14`, `model/brn-autocomplete-inline.ts:59-69` (item 2)**

- **Hidden state:** which input owns the form value.
- **What happens:**
  - It is worked out from `kind !== 'inline' && inputPlacement === 'in-popup'`.
  - `asOpen` replaces `inline` with `open` before delegating, so the submit code gets the other answer. For an inline list with placement `in-popup`, the view says `visible-input` while `brnAutocompleteSubmitting` picks `hidden-input`. The state then becomes `awaiting-render`, and the table has no `inline/awaiting-render` row.
  - The effect today is small: the submit is delayed by one render and sent through the other path.
- **Explicit form:** store the owner as a field that inline entry, inline exit and registration set, and that `asOpen` carries. Alternatively, pass the owner into the delegated path. Add the missing row.

**6. should fix: `brn-autocomplete-input.ts:104`, `brn-autocomplete-trigger.ts:81` (item 2)**

- **Hidden state:** whether the list is on show, and whether a trigger press may toggle the popup.
- **What happens:**
  - The input directive combines `_popover.isOpen() || _store.inline()`.
  - The trigger directive decides `if (!this._store.inline())` before sending to the popover. The model's `trigger-pressed` step decides only the focus, so half of the transition sits outside the model and its table.
- **Explicit form:** a derived `listShown(state)` in the model, and a request returned by `trigger-pressed` that the trigger carries out.

**7. note: `brn-autocomplete-input.ts:111-113`, `brn-autocomplete-store.ts:252-254` (item 3)**

- `disabled-changed` means either "this input's own `disabled` changed" or "the control's `disabled` changed". `{ disabled: false }` from one can be sent while the other is still disabled. The input also sends it on the first binding, when nothing changed. No wrong result today, because `false` does nothing.
- **Explicit form:** two event types, or a `source` field, and skip the first binding.

**8. note: `model/brn-autocomplete-inline.ts:102-107` (item 5)**

- If the delegated path ever returns a state other than `open`, `backInline` silently drops both the new state and its commands. `model/brn-autocomplete-inline-delegation.spec.ts` shows this does not happen for the tabled pairs.
- **Explicit form:** a narrower return type for the delegated path, so the branch cannot exist.

**9. note: `libs/brain/autocomplete/parity/autocomplete-traces.md:160` (test evidence)**

- `ac-41` says it "fails when the input never reports its focus, so the inline state stays `outside`". The model has no `outside` state and no focus event, so the recorded failure cannot be produced. Correct the text, or make it true by fixing finding 3.

## Checklist

1. **Stored state outside the model:** no mutable fields, module containers, timers, `effect`, `linkedSignal` or writable signals found in the changed sources. Two pieces of state are dropped instead of modelled: popup openness while inline (finding 1, `model/brn-autocomplete-inline.ts:206-210`) and input focus (finding 3). The `activeElement` read at `brn-autocomplete-input.ts:156-159` only classifies a blur, which is acceptable.
2. **Re-derived modes:** found at `model/brn-autocomplete-inline.ts:164`, `model/brn-autocomplete-hidden-input.ts:13`, `brn-autocomplete-input.ts:104` and `brn-autocomplete-trigger.ts:81` (findings 1, 4, 5, 6).
3. **Untrue events:** one ambiguous event, `disabled-changed` (finding 7). No event is sent to another component's popover, and `BrnAutocompleteOutsideEvent` is still `never` (`model/brn-autocomplete-model.ts:217`).
4. **Intercepted outputs:** none found. `api` exposes the engine's own API unchanged (`brn-autocomplete.ts:151`), and the only `cancel()` calls are in the consumer host of a spec.
5. **Undecided pairs:** every event type has a column and every state kind a row, with no `default:` and no optional state fields. Missing are the equal-value and same-text columns (finding 2) and the `inline/awaiting-render` row (finding 5). The outcomes for `popup-*` while inline and for `input-removed` need a real decision (findings 1, 4).
6. **Coordination outside a model:** none found. Focus forwarding and submitting are commands chosen by the model.
7. **Ratchet (by reading only):**
   - No number went up. `classesOnlyInShadcn` went from 214 to 213, and commit 151233e5 says it matches the measured count. I cannot tell whether it was edited by hand.
   - Three `autocomplete-next` pages were added to `a11y-baseline.json` at 0.
   - No allowlist, rule or `eslint-disable` change found.
   - `autocomplete-next` has no `explicitState` entry in `baseline.json`. That was already so before this change, and `startAtZero` treats it as 0.

## Review 5, on `b41335b7`

explicit-state: changes needed

I read the full diff and the changed files. I also bundled only the pure model into my scratchpad and replayed event sequences through it. No vitest, Playwright, ratchet or build was run. Findings 1, 2 and 3 were reproduced in that replay; the popover side of finding 1 comes from reading the popover-next code.

All paths are under `libs/brain/autocomplete-next/src/lib/` unless stated.

## Findings

**1. `model/brn-autocomplete-inline.ts:211` (`popup-opened`/`popup-closed`/`popup-hidden`), with `:127` (`leftInline`) and `:166` (`inline-changed` from `closed`). Items 1 and 2. Severity: blocker**

- **Hidden state:** whether the popover is open while the list is inline.
- **What happens:** the inline state discards `popup-opened`, and leaving inline always goes to `closed`. The popover can still be open in several ways:
  - `[open]="true"` together with `inline`. The popover defers `open-input`, so the announcement can arrive after inline was entered.
  - `api.open()` while inline.
  - A controlled `open` that ignores the `owner-close` request.
- **Replay:** inline, then `popup-opened`, `inline-changed: false`, ArrowDown, ArrowDown. The model stays `closed opening=first` and requests `open` on every key. The popover answers `owner-open` with "unchanged" while it is open (`popover-next/src/lib/model/brn-popover-transition.ts`) and does not announce the opening again. The popup stays visible with no working highlight.
- **Related:** line 166 uses `opening === 'none'` to stand for "no open request is outstanding". That is false for opens requested by typing or by pressing the input.
- **Explicit form:** a field on the inline state, such as `popup: 'open' | 'closing' | 'closed'`, set by the three popup events and seeded from the state being left.
  - `leftInline` then goes to `open`, `closing` or `closed` from that field.
  - A `popup-opened` while inline either returns a `close` request or is recorded. Add table rows for both.

**2. `model/brn-autocomplete-focus.ts:104` (`brnAutocompleteInlineArmed`, applied to every delegated event at `model/brn-autocomplete-inline.ts:121`). Item 2. Severity: should fix**

- **Hidden state:** whether the typed query may still auto-highlight late results.
- **What happens:** it is worked out from `focus`, `autoHighlight` and `typing`. It is then written back as `typing: 'idle'` by whichever delegated event comes next, related or not.
- **Replay with `autoHighlight: 'when-filtered'`:**
  - Type "av", blur, focus, late item: the item is highlighted.
  - The same sequence with one `item-hovered` (even `moved: false`) or `items-left` between blur and focus: the item is not highlighted.
- **Base UI:** it drops the pending request only inside `syncHighlight` (`AriaCombobox.tsx`, about 1109-1117). From reading, a hover does not go through that.
- **Test gap:** every typing and queried inline row starts focused, so "queried and unfocused" has no table row.
- **Explicit form:** make the claim its own field, for example `autoHighlight: 'none' | 'pending'`. Only the events that can resolve it (list and value events) should decide it. Alternatively, disarm only for those events. Add an `inline/queried-unfocused` row.

**3. `model/brn-autocomplete-focus.ts:45-56` (`highlightLeft`). Item 1. Severity: should fix**

- **Hidden state:** whether the owed index report was already delivered.
- **What happens:** the step flushes the reindex report but keeps `reindex` as `reordering` or `requeried` through `...state`. The other two callers of `brnAutocompleteReindexFlushed` that end the highlight (`popup-closed`, `leftInline`) drop it.
- **Replay:** `item-added` at the front, blur, focus, `items-ordered` reports `a@1` three times: the flush, the restore, and the stale debt. The last two are identical and also scroll twice. Without the blur there is one report. It needs blur and focus before the next render, so it is narrow.
- **Test gap:** the table records the stale value as expected: `'input-blurred': '... left=0/keyboard requeried@0'` in `model/brn-autocomplete-table-inline-reindex.test.ts`.
- **Explicit form:** set `reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED` in the same step that flushes, and correct those rows.

**4. `model/brn-autocomplete-model.ts` (`inline.left`) and `model/brn-autocomplete-focus.ts:59-77`. Item 5. Severity: note**

- **Hidden state:** a remembered highlight and a current highlight existing together.
- **What happens:** hovering or pressing an arrow in `inline/left` keeps `left`. The next `input-focused` then overwrites the current highlight: `b@1/pointer` becomes `a@0`. Base UI's `lastActiveIndexRef` looks the same, so this may be intended.
- **Test gap:** no row starts from that combination, so the outcome is undecided in the table.
- **Explicit form:** add an `inline/left-hovered` row, or make the two exclusive with one union (`highlight: none | item | left`).

**5. `brn-autocomplete-input.ts:113` and `brn-autocomplete-store.ts:253`. Item 3. Severity: note**

- **Hidden state:** which of two sources is disabled, the input's own `disabled` or the control's.
- **What happens:** both send the same `disabled-changed`. The input sends only its own value, so it can say `disabled: false` while the control is still disabled. Today `false` changes nothing, so there is no visible effect.
- **Explicit form:** add `source: 'input' | 'control'` to the event, or send the effective value.

## Checklist

1. **Stored state outside the model:** no mutable fields, module containers, timers, `linkedSignal`, signal fields or effects found. `focus`, `left` and `submit` live in the model. Two facts are lost or stale: finding 1 (`model/brn-autocomplete-inline.ts:211`, `:127`) and finding 3 (`model/brn-autocomplete-focus.ts:45-56`).
2. **Re-derived modes:** finding 2 (`model/brn-autocomplete-focus.ts:104`) and the `opening === 'none'` stand-in in finding 1 (`model/brn-autocomplete-inline.ts:166`).
3. **Untrue events:** no engine-observed event is sent and none goes to another popover; `owner-close` at `brn-autocomplete.ts:177` is true. Finding 5 is a note only.
4. **Intercepted outputs:** none found. The store uses `behavior.announced`, and `cancel()` appears only in consumer-side test code.
5. **Undecided pairs:** the table covers every state kind and event type, with no `default:` and no optional state fields. Missing combinations: "queried and unfocused" (finding 2), "left plus a current highlight" (finding 4), and "popover open while inline" (finding 1).
6. **Coordination outside a model:** none found across instances. `finalFocus` and `forward-focus` are decided from model state.
7. **Ratchet (by reading only):** nothing went up.
   - `classesOnlyInShadcn` went from 214 to 213, in its own commit. The `a11y-baseline.json` change is three new autocomplete stories at 0, and parity `done` rose from 127 to 149.
   - I found no new `eslint-disable`, `@ts-*` or `any` type, and no allowlist or rule file in the diff. I could not confirm that the baselines were written by `pnpm ratchet --update`.
   - One assertion was replaced: the read-only spec's count of named inputs became four checks on the hidden input. I do not count that as weakening.

## Review 6, on `a36dd93d`

explicit-state: changes needed

I reviewed `git diff 4563d276 a36dd93d` by reading only; I ran no tests and no ratchet. Paths are relative to `libs/brain/autocomplete-next/src/lib/` unless stated.

## Findings

**1. `model/brn-autocomplete-inline.ts:211-215` and `:125-133` (items 1 and 5): blocker**

- **Hidden state:** whether the popover engine is open while the list is inline.
- `popup-opened`, `popup-closed` and `popup-hidden` are dropped in `inline`, and `leftInline` always returns `closed`. So the model can say `closed` while the engine is open.
- **How to reach it:**
  - `[inline]="inline()"` with `[open]="true"` or `defaultOpen`.
  - Entering inline from an open popup when the requested close is cancelled, or not adopted by a controlled `[open]`.
- **Result, once inline turns off:**
  - The popup is visible and the model stays `closed`. The engine announces an opening only when it opens or its owner changes (`popover-next/src/lib/model/brn-popover-announce.ts:46-52`).
  - ArrowDown requests `owner-open`, which the open engine ignores (`brn-popover-transition.ts:132-134`).
  - Item presses are consumed and nothing highlights.
- No spec combines `inline` with `open` or `defaultOpen`. I derived this from the code and did not reproduce it.
- **Explicit form:** a field on `inline`, for example `popup: 'closed' | 'open' | 'closing'`, set by the three popup events. `inline-changed: false` then goes to the matching kind. Add table rows for inline with the popup open.

**2. `model/brn-autocomplete-focus.ts:30`, `:46-51` and `:65`; `model/brn-autocomplete-model.ts:108`, `:133`, `:140` (items 2 and 5): should fix**

- **Hidden state:** "the window is away, the input still owns the focus".
- A blur to the window keeps `focus: 'inside'` but moves the highlight into `left`. The mode exists only as the pair `focus === 'inside' && left.kind === 'item'`.
- `left` and `focus` are independent fields, so nothing in the types says when `left` may be set.
- The table has no row for the pair. `inlineRowOf` (`model/brn-autocomplete-table-fixture.test.ts:263`) labels it `inline/left`, the same as a real blur, and that start row is built only with `to: 'page'` (`:190`).
- **Explicit form:** one inline field, `focus: { kind: 'inside' } | { kind: 'window-away'; left } | { kind: 'outside'; left }`, with a row for each kind.

**3. `model/brn-autocomplete-focus.ts:107` (item 2): should fix**

- **Hidden state:** whether the typed query may still auto-highlight late results.
- It is worked out from `state.focus === 'inside' || context.autoHighlight === 'always' || state.typing === 'idle'`. It is then recorded by setting `typing` to `'idle'`, although the typing did not end.
- **Explicit form:** a field such as `autoHighlight: 'armed' | 'suspended' | 'spent'`, changed by the typing, blur, focus and list events. `settledHighlight` would read that instead of an overwritten `typing`.

**4. `model/brn-autocomplete-input.ts:156` (item 2): should fix**

- **Hidden state:** whether a proposal is still waiting for its answer, and who made it.
- `value-taken` works it out from `state.typing === 'typed' || state.submit.kind === 'awaiting-value'`.
- **Explicit form:** a state field, `proposal: { kind: 'none' } | { kind: 'pending'; by: 'typing' | 'pick'; value }`, set where `propose-value` is emitted and settled by `value-changed`, `value-taken` and `value-refused`.

**5. `brn-autocomplete-trigger.ts:81` (item 6): should fix**

- **Hidden state:** whether the trigger may open the popup.
- The directive reads `_store.inline()` and decides whether to send `trigger-press`. The model gets `trigger-pressed` afterwards and has no say. Every other open and close goes through a request in the step result.
- **Explicit form:** send `trigger-pressed` first and let its result carry the request to toggle, with `none` while inline. The directive then only carries it out.

**6. `brn-autocomplete-input.ts:114` and `brn-autocomplete-store.ts:252-253` (item 3): note**

- **Hidden state:** which part was disabled, the control or the input.
- Two senders share `disabled-changed`. The input sends "own or control disabled"; the control relay sends only the control's value. Enabling the control while the input's own `disabled` is still true sends `disabled: false` for an input that is still disabled.
- It is harmless today, because `disabled: false` changes nothing (`model/brn-autocomplete-focus.ts:35-37`).
- **Explicit form:** separate events such as `input-disabled-changed` and `control-disabled-changed`, or one sender that reports the effective value.

**7. `model/brn-autocomplete-hidden-input.ts:37` and `brn-autocomplete-runner.ts:77-78` (item 1): note**

- **Hidden state:** whether an input is mounted.
- The model emits `forward-focus` to `'input-or-trigger'` and the runner picks from the DOM. The model cannot decide, because the initial `inputPlacement: 'in-popup'` (`model/brn-autocomplete-steps.ts:61`) also means "no input registered yet", and `input-removed` leaves the placement as it was.
- `combobox-next` already uses the same command.
- **Explicit form:** an input field with an `absent` kind, so the command names one target.

**8. `model/brn-autocomplete-inline.ts:60-71` and `:106-111` (item 5): note**

- **Hidden state:** "this open state is really inline".
- `asOpen` presents `inline` as `open` with a made-up `inputPlacement: 'beside-trigger'`. `backInline` silently discards the state and commands if the open path returns any other kind.
- `model/brn-autocomplete-inline-delegation.spec.ts:29` guards this with a different view: it passes `state.inputPlacement`, not the forced value.
- **Explicit form:** a shared list-interaction step typed to return only list state, called by both `open` and `inline`. The unreachable branch then disappears.

**Outside the checklist (behaviour): note**

- Escape on an inline list does nothing here (table row `key-pressed/escape`: `same`). Base UI v1.10.0 proposes an empty value when the popup is not mounted, inline included (`ComboboxInput.tsx`, the `!mounted && event.key === 'Escape'` branch).
- I found no recorded difference for this in `libs/brain/autocomplete/parity/autocomplete-traces.md`.

## Checklist

1. **Stored state outside the model:** findings 1 and 7. I found no new mutable fields, module containers, raw timers, effects or writable signals.
2. **Re-derived modes:** findings 2, 3 and 4 (`model/brn-autocomplete-focus.ts:30`, `:107`; `model/brn-autocomplete-input.ts:156`).
3. **Untrue events:** finding 6 (`brn-autocomplete-input.ts:114`, `brn-autocomplete-store.ts:253`). No event is sent to another component's popover.
4. **Intercepted outputs:** none found. The store uses the engine's `behavior.use({ announced })`, and nothing subscribes to, mutes or cancels the `openChange` outputs.
5. **Undecided pairs:** findings 1, 2 and 8. The new kind and all new event types have table entries, but inline with an open popup and inline with the window away have no row. No `default:` branch and no optional state field.
6. **Coordination outside a model:** finding 5 (`brn-autocomplete-trigger.ts:81`). Nothing is decided across overlay instances.
7. **Ratchet:** none found, by reading only.
   - In `baseline.json` one number changed, and it went down (`classesOnlyInShadcn`, helm: 214 to 213).
   - `a11y-baseline.json` gained three autocomplete-next stories, all at 0.
   - No allowlist grew, no rule changed, and I saw no `eslint-disable` in the files I read.
   - `explicitState` has no `autocomplete-next` entry, before or after this change. `ratchet.mjs` applies `startAtZero` to that section, which I take to mean a limit of 0. I did not confirm the current counts, and I cannot tell from the diff whether the baseline was edited by hand.

## Review of the whole branch, on `58b9f849`

The text below calls this commit `4e4b8825e`: the commits were recreated with a signature before the push,
with the same contents.

After it: 1 to 5 are fixed, each with a test that fails without the fix (3 is text). Of 6, the expanded state, the shared autofill helper and the `requestSubmit` check are done. 7 is older and needs a form-control change.

```text
explicit-state: changes needed

Reviewed `4e4b8825e` against `origin/claude/form-control-round-1` (`478f64a89`) and `origin/main` (`22af4ff23`). I only read code: no test, build, lint or ratchet run, and no file changed. "Traced" means I followed the code by reading. Nothing was reproduced in a browser.

I found no blocker. There are 3 "should fix" findings that this branch introduces, 1 conditional "should fix", 1 older "should fix", and notes.

Model files are in `libs/brain/autocomplete-next/src/lib/model/`, directives one level up.

## Introduced by this branch

**1. An edit that returns to the old text is dropped while a controlled parent still has to answer. Should fix (item 2). Traced.**
- **Where:** `model/brn-autocomplete-steps.ts:188-190` and `model/brn-autocomplete-input.ts:71-82`.
- **Steps:**
1. The app binds `[value]="v()"` with `v = 'a'` and sets `v` from `(valueChange)`.
2. An input event brings the text `'ab'`. The model proposes it, `typing` becomes `'typed'`, and the parent sets `v = 'ab'`, not rendered yet.
3. Before that render, a second input event brings `'a'` (delete and reinsert by an IME or autocorrect, or event coalescing or zoneless).
4. `event.value === brnAutocompleteInputValue(state)` compares with the old rendered value `'a'`, so the model sets `typing: 'idle'` and proposes nothing.
5. The render delivers `'ab'`.
- **Result:** the input jumps back to `'ab'` and the user's last edit is lost. `'a'` should be proposed. Base UI's `onChange` has no such check.
- **Compared with the bases:**
- On form-control-round-1 the edit is announced: autocomplete always proposes there, and `brnLatestValue` compares with the awaited `'ab'`. This branch undoes that.
- `origin/main` shows the same symptom for another reason: its form control refuses the edit as equal to `state.value`.
- **The table pins the wrong outcome:** `open/typing` × `input-edited/same` (`brn-autocomplete-table-open-other.test.ts:36`) and `inline/typing` × the same column (`brn-autocomplete-table-inline-typing.test.ts:33`).
- **Hidden state:** "a proposal is still unanswered".
- **Form:** take the short cut only when no edit is pending (`typing !== 'typed'`). Better is an explicit `proposal: none | { kind: 'pending'; by: 'typing' | 'pick'; value }` field, compared with its value. That field also replaces the test in `brnAutocompleteValueTaken` (`brn-autocomplete-input.ts:156`), which works out "pending" from `typing` and `submit`.
- **Same shape:** the new inline Escape (`brn-autocomplete-inline.ts:136`) is dropped when `state.value === ''` while a first letter is pending. Clear and closed Escape have the same test, already on `origin/main`.

**2. Refocus leaves the old reindex pending, so the highlight is reported twice. Should fix, small (item 2). Traced.**
- **Where:** `model/brn-autocomplete-focus.ts:96-116` (`returned`).
- **Steps:** inline, `keepHighlight`, `mode="none"`.
1. ArrowDown highlights `a` (index 0), then the input blurs. The model remembers `a`.
2. The pointer hovers `b` (index 1) and leaves; `keepHighlight` keeps `b`.
3. A button handler runs `control.setValue('x'); input.focus()`.
4. The write gives `reindex: requeried, reported: 1` and waits for the render.
5. Focus restores `a` and reports `a@0`, but keeps the reindex that belonged to `b`.
6. After the render, `items-ordered` compares `a` with reported index 1.
- **Result:** `itemHighlighted` fires a second time for `a@0`, and the item is scrolled to again. It should fire once.
- `away()` settles the reindex; `returned()` does not. The case in `brn-autocomplete-refocus.spec.ts` starts with no highlight after the blur, so it misses this.
- **Form:** set `reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED` when a highlight is restored, and add a table row for "inline, outside, hovered, requeried".

**3. The migration map says 2.0 has no config, and this branch adds one. Should fix (documentation).**
- **Where:** `libs/cli/src/generators/healthcheck/migrations/autocomplete-1x.json:185-212`.
- `sym-config-type`, `sym-provide-config` and `sym-inject-config` have `"to": null` and tell the reader to remove the provider because "2.0 has no autocomplete config".
- `brn-autocomplete-config.ts` exports exactly those three names, and row `equal-value-announced` (line 41) recommends `provideBrnAutocompleteConfig`. Someone following the file gets both instructions.
- The same text is in `apps/app/src/app/pages/(documentation)/documentation/(ui)/migrating-to-2.data.ts:411-431`.
- **Form:** keep the three names, and say that the 1.x keys move to root inputs and the 2.0 config holds only `announceEqualValue`.

**4. An input that is focused before its directive listens stays "outside". Should fix, conditional (item 1).**
- **Where:** `brn-autocomplete-input.ts:71,149`. Only the `focus` event sends `input-focused`, and the initial state is `focus: 'outside'`.
- **Steps:** a server-rendered inline list with `autoHighlight`. The user focuses the input before hydration, then types `ap` afterwards.
- **Result:** `brnAutocompleteInlineArmed` (`brn-autocomplete-focus.ts:142`) resets `typing` when the value arrives, so nothing is highlighted until the user leaves and returns. Base UI reads `activeElement` at that moment (`AriaCombobox.tsx`, `syncHighlight`), so it highlights.
- **Certainty:** the model part is traced. The hydration part is a guess, not reproduced. It needs hydration without event replay. The docs app calls `provideClientHydration()` without `withEventReplay()`, and in the installed 21.2.26 that is a separate feature.
- **Form:** report the focus once after the first render, as an `input-focused` event or as a `focus` field on `input-registered`.

**5. Escape does not clear an inline completion when the typed value is empty. Note, a Base UI difference. Traced.**
- **Where:** `model/brn-autocomplete-inline.ts:136`.
- **Steps:** inline, `mode="both"`, empty input. ArrowDown shows `Apple` as a completion with value `''`; then Escape.
- **Result:** the function returns early and `Apple` stays. Base UI calls `setInputValue('')`, which clears the inline text (`AutocompleteRoot.tsx`, `handleValueChange`). The `inline/completing` row only covers value `'a'`.
- **Form:** test the shown text (`brnAutocompleteInputValue`), and clear `completion` when the value is already empty.

**6. Smaller notes**
- `brn-autocomplete-input.ts:106` (item 2): `_expanded = isOpen() || inline()` works out a mode in a directive. Move it to `brn-autocomplete-derived.ts`. The handoff already lists it.
- `model/brn-autocomplete-focus.ts:142-152` (item 2): "may still auto-highlight" is recorded by overwriting `typing` with `'idle'`. The handoff keeps this on purpose; I still count it as a re-derived mode.
- `model/brn-autocomplete-inline.ts` (`asOpen`, `backInline`): inline is passed off as `open` with a made-up `inputPlacement`. This is sound today, because the delegation spec proves the fallback is unreachable.
- `model/brn-autocomplete-inline-switch.ts`, `case 'open'`: with `suspended`, the popover announces `popup-closed` first, so the model is `closing` or `closed` when `inline-changed` arrives. I found no real path into this branch. Rows such as `inline/awaiting-render` are built through it.
- `brn-autocomplete-inputs.ts:42-50` repeats `brnFormControlAutofilled`, which is on `origin/main` and used by select and combobox. The handoff queues it.
- `brn-autocomplete-store.ts:94-96`: `form?.requestSubmit()` throws where the method is missing; Base UI checks first. Also queued.

## Already on origin/main (checked there)

**7. A submit armed by a pick survives a parent that ignores the change. Should fix (item 2). Traced.**
- **Steps:** controlled `[value]`, `submitOnItemClick`.
1. The user picks `Cherry`; the parent keeps its value without cancelling.
2. `submit: awaiting-value 'Cherry'` stays through `closing` and `closed`.
3. Later the app sets the value to `Cherry` itself.
- **Result:** the form is submitted without a user action.
- **What this branch changes:** it extends this to inline and to the hidden input. `typing: 'typed'` can stay armed the same way.
- **Form:** the form control now knows the parent did not answer (`owner-render-passed`) but does not tell its governor. An `unanswered` outcome could end both. That is a form-control change.

## Traced and found sound
- **Suspended popover:**
- Going inline closes the popup without asking.
- A controlled `open` that stayed true reopens on leaving. That open reaches the model while it is still inline, is kept in `popup`, and leaving goes to `open`.
- Toggling back during the exit animation works for both controlled and free popups.
- **Requests while inline:** `inlineRequest` lets only `press-highlighted` through, so typing, Enter, item and hash-link presses never ask the popover to open or close.
- **Picks:**
- Click and Enter each propose once and submit once.
- The close carries the stored key event as its cause.
- `item-press-close` comes only from item events.
- **Equal picks:** on and off, controlled, free and form-bound, each submits once. A cancelled change ends the submit.
- **Hidden input:** in every live state either the hidden or the visible input owns the name. The render wait means a controlled value is in the form before it submits. A refused autofill is put back.
- **Destroy:** when a value handler destroys the component, `destroyed` is queued before the value events, so no render callback is registered on a dead injector.
- **Blur, window blur, disabled and removed input while inline:** these match `ComboboxInput.tsx` `onFocus` / `onBlur`, apart from finding 2.
- **Late items:** they highlight only while focused, or with `'always'`, as in Base UI.

## Checklist
1. **Stored state outside the model:** finding 4. No mutable field, module container, timer, effect or writable signal found.
2. **Re-derived modes:** findings 1, 2, 7 and the first two notes in 6.
3. **Untrue events:** none found. The store's `disabled-changed: false` ignores the input's own `disabled`, which is harmless because `false` changes nothing.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** none missing, by reading the coverage test. Two cells pin the wrong outcome (finding 1), and two situations have no row (findings 2 and 5). No `default:` and no optional state field.
6. **Coordination outside a model:** none found. The old trigger gate is gone.
7. **Ratchet:** none found, by reading only.
 - `a11y-baseline.json` gains one story at 0, and `baseline.json` is unchanged.
 - No new `eslint-disable`, `any` or `as unknown as` in `autocomplete-next`, and no allowlist change.
 - I did not run `pnpm ratchet`.
```

## Review of the fixes above (`58b9f849..2e23ac2b`)

The text below uses the ids from before the signature: `4e4b8825e` and `b846c82a9`.

Fixed after it: the owed report of finding 3 and finding 4. Findings 1 and 2 are open: they need the
form control to say whether the owner still has to answer.

```text
explicit-state: changes needed

I read `git diff 4e4b8825e HEAD` for the two scoped paths at `b846c82a9`, the changed non-spec files, and the form-control, popover-announce and Base UI code they depend on. I ran nothing and changed nothing. "Traced" means followed by reading; nothing was reproduced in a browser.

There is no blocker. The reported sequences are fixed and I found no new double proposal. What remains is that `typing === 'typed'` stands in for "a proposal is unanswered", and several steps clear it, or never set it, while one is still open.

Model files are in `libs/brain/autocomplete-next/src/lib/model/`, directives one level up.

## Findings

**1. `brnAutocompleteHolds` still drops a change when the open proposal is not a typed one, or when `typing` was reset. Should fix (item 2). Traced. Not a regression: these were dropped before too.**

- **Where:** `brn-autocomplete-derived.ts:24-29`.
- **Hidden state:** "a proposal is still unanswered".
- **Main case, typed text, controlled `[value]`, popup open, value `'a'`:**
  1. The user deletes everything. The model proposes `''`, sets `typing: 'typed'` and asks for `close input-clear`.
  2. `onInput` sends that close at once, so `popup-closed` sets `typing: 'idle'` (`brn-autocomplete-popup.ts:77`). The value is still `'a'`.
  3. The user types `'a'` again before the parent has answered. `Holds` is true, so nothing is proposed.
  4. The parent's `''` arrives and the input is emptied. The last edit is lost.
- **When it happens:** a delete-and-reinsert before a render, or at normal typing speed if the parent answers late (debounced or async). A controlled `open` that stays true, or `openOnInputClick`, avoids it.
- **Same defect, other ways in:**

| Way in | Where | Effect |
|---|---|---|
| Autofill (`typed: false`) | `brn-autocomplete-input.ts:66` | Sets `'idle'` while proposing. A following edit back, Escape or clear is dropped. |
| Autofill after an unanswered typed edit | same line | Also switches the protection off. |
| Hidden-input autofill | `brn-autocomplete-hidden-input.ts:42` | Never sets `typing`. |
| Clear button | `brn-autocomplete-steps.ts:147` | Sets `'idle'` together with its own `''`. An edit back to the shown text is dropped. |
| Item pick | `brn-autocomplete-pick.ts` | Never sets `typing`. From value `''`, clear before the answer is silent and the pick lands. |
| Second edit cancelled while the first is unanswered | `value-refused`, `brn-autocomplete-steps.ts:180-186` | Clears the marker of the first edit. |

- **Explicit form:** a field `proposal: none | { kind: 'pending'; value }`, separate from `typing`. Every `propose-value` sets it and only an answer ends it. `Holds` then compares with the pending value. A smaller option is to drop the shortcut and let the form control's `equalProposal` decide, since it already knows the awaited value.
- **Tests:** `brn-autocomplete-unanswered-edit.spec.ts` covers only `typed: true` and never sends `popup-closed`.

**2. Escape or clear on an unanswered first letter can leave that letter in the input. Should fix, conditional (item 1). The model part is traced; the DOM result is inferred from how Angular bindings work.**

- **Steps:** controlled, value `''`. The user types `b` and the parent sets `'b'`. Escape follows before the render, and the parent sets `''`.
- **Result:** the `[value]` host binding (`brn-autocomplete-input.ts`) last wrote `''` and sees `''` again, so it writes nothing. The input shows `b` while the value is `''`. I found no code that writes the text back.
- **Compared with before:** the clear was lost, but text and value agreed. An uncontrolled root already had this gap.
- **When it happens:** only if both events come before one render (zoneless or event coalescing).
- **Hidden state:** the text the DOM shows when it differs from the model.
- **Explicit form:** a command that writes the shown text to the input when Escape or clear answers an unanswered edit.

**3. Refocus settles the reindex too bluntly. Note (item 2). Traced.**

- **Where:** `brn-autocomplete-focus.ts:113`. The reported double report is fixed, but two narrow cases get worse if focus lands between a list change and its render:
  - **Owed report lost:** the hovered item moves from index 0 to 2 (`reordering, reported: 0`), and the remembered index is also 2. Before and after are the same item at the same index, so no command goes out, and the owed 0 to 2 report is dropped. `away()` flushes this case; `returned()` does not.
  - **Index not kept:** after a requery, `items-ordered` normally keeps the highlight by index. With the reindex settled it follows the item instead. That Base UI keeps the index here is my guess.
- **Explicit form:** keep a pending `requeried` with `reported: at.index`, and compare with the last reported index when the same item is restored.

**4. The early focus report does not check `disabled`. Note (item 3).**

- **Where:** `brn-autocomplete-input.ts`, `_focusedEarly`.
- **Traced:** `ngOnChanges` sends `disabled-changed`, which sets the focus to outside. If the element is still `activeElement` in the read phase, `input-focused` then sets it to inside, because the model does not check `disabled` for that event.
- **Guess:** that the browser still reports a just-disabled input as active at that moment, and sends no blur later.
- **Explicit form:** report only when `!untracked(this._disabled)`.

## Traced and found sound

**`brnAutocompleteHolds`**
- **Uncontrolled and form-bound:** the value is stored in the same send, so `typing` is already settled and an equal edit stays silent.
- **Controlled:** the edit back proposes once. `value-taken` then ends `typed`, so a trailing equal `input` event is silent.
- **`announceEqualValue: false`:** the form control compares with the awaited value, so the way back is announced. Once the render has passed it is silent.
- **Announced, after a parent that ignored the edit:** one extra equal proposal, as the handoff records.
- **Refusing:** a single cancelled edit returns to `idle`, and the value never changed.
- **Composing:** composing edits do not propose, `composition-ended` always does, and Escape is ignored meanwhile.

**Inline Escape**
- It proposes once and clears the completion. If the change is refused, the typed value shows again. Base UI also clears the inline text before the handler can cancel (`AutocompleteRoot.tsx`, `handleValueChange`).

**Focus report**
- **Truth:** it reads `activeElement`, including in a shadow root.
- **Twice:** a second `input-focused` while already inside changes nothing, in every state.
- **Server:** Angular returns a no-op there.
- **Input removed before the render:** the callback is tied to the directive's `DestroyRef`, and a detached input is not active.
- **Input in a popup:** same path, harmless.
- **Hydration:** it should cover the reported case. The spec imitates it by swallowing the `focus` event, so real hydration remains a guess.

**Other changes**
- **Hidden input:** `brnFormControlAutofilled` does the same steps in the same order as the old code.
- **`requestSubmit` check and `brnAutocompleteExpanded`:** behaviour is otherwise unchanged, and no user of the removed `store.inline` is left.
- **Migration rows:** they match the config's exports. A row with the same `from` and `to` is already used in the combobox and select maps.

## Checklist

1. **Stored state outside the model:** finding 2. No new mutable field, container, timer, effect or writable signal.
2. **Re-derived modes:** findings 1 and 3.
3. **Untrue events:** finding 4, conditional. Otherwise none found.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** none found. No new state kind, event type, `default:` or optional state field. The three changed table cells are right.
6. **Coordination outside a model:** none found.
7. **Ratchet:** none found. `tools/ratchet` is unchanged in this range, and I saw no new `eslint-disable`. I did not run the ratchet.
```

## The `id` of the root, first version (rename in the popover), at `6a257a713`

Findings 1 to 4 are fixed by the second version. 5 to 7 are gone with the rename or covered by tests.

```text
explicit-state: changes needed

Everything below is traced from source; nothing was run (read-only). Paths are under `libs/brain` unless noted.

**1. Blocker (item 1): changing the root id while the popup is open from the trigger detaches the popup. New on this branch.**
- Steps: `[id]="id()"` root with an input and a trigger, neither with its own id. Click the trigger, then change `id`.
- `autocomplete-next/src/lib/brn-autocomplete.ts:193` renames both cells in one tick. `popover-next/src/lib/brn-popover-handle.ts:147-161` counts two changes and sends `trigger-recycled, kept: false` instead of `trigger-renamed`.
- The owner becomes `programOwner(null, null, oldId)` (`model/brn-popover-rename.ts`, `brnRecycleTrigger`). The old id resolves to no element, so the positioner gets `data-anchor-hidden` (`brn-popover-positioning.ts:126-132`). Helm makes that `invisible` (`libs/helm/autocomplete-next/src/lib/hlm-autocomplete-content.ts:11`).
- Main keeps the old ids, so its popup stays.
- Hidden state: "one owner renamed its parts" versus "a list reused its elements", guessed from a count per microtask.

**2. Blocker (item 1): after an id change, a popup opened by typing can anchor to the clear button. New on this branch.**
- Steps: input, trigger, clear, in that order. Change the root id, then type.
- `_rename` deletes and re-adds the map entry (`brn-popover-handle.ts:125-129`). `BrnAutocompleteClear` is never renamed (`brn-autocomplete-parts.ts:65`). The order becomes clear, input, trigger.
- Typing opens with `trigger: null`, which anchors to the first map entry (`brn-popover-registry.ts:117-122`).
- With `openOnInputClick` and an empty value, that clear button is `hidden`.
- Similar case: a trigger with its own id also moves ahead of the input.

Explicit form for 1 and 2, either:
- Register each cell under a stable id and bind the host `[id]` to `_ownId`. No rename, content query or `renamed()` is then needed, and 3 and 5 go away too. Cost: `triggerId` in the open-change details would no longer be the DOM id.
- Engine change needed: renames keep map order, and a root rename is its own event.

**3. Should fix: the change does not reach helm.**
- Steps: `<div hlmAutocomplete [id]="id()">`, change `id`.
- `libs/helm/autocomplete-next/src/lib/hlm-autocomplete.ts:10-24` does not list `'id'`, so only `BrnFormControl.id` is set. `BrnAutocomplete` gets no `changes.id`, and input and trigger keep the old id.
- Main has the same symptom. `hlm-select.ts` lists `'id'` and has a spec for the change; autocomplete needs both.
- The plain-id half does work in helm.

**4. Should fix: with the input inside the popup, the root id is on no element.**
- The input gets `<id>-input`, the trigger `<id>-trigger`, and the root now has none.
- Base UI gives the root id to the trigger there (`ComboboxTrigger.tsx:90`), as `combobox-next/src/lib/brn-combobox-trigger.ts:75` does.
- Main has the wrong trigger id too, but a plain id was still on the root. The handoff line "the input alone has it" is untrue here.

**5. Note: an input or trigger inside a child component's own template is not renamed.** `contentChildren` does not see it. Main has the same symptom, and so does select.

**6. Note: test gaps.**
- By trace, all three tests fail on main.
- Removing the trigger's own `ngOnChanges` (`brn-autocomplete-trigger.ts:68`) would fail none of the new tests.
- Not covered: a change while open, a clear button, an input in the popup, helm.

**7. Note: `renamed()` is public on two exported directives.** Select and combobox do the same. It is a parent-to-child command; the stable-id form removes it.

**Checked, no problem found**
- Order: Angular sets both `id` inputs of the root before its hooks run, so `renamed()` reads the new id. A child id changing in the same pass settles in the child's own `ngOnChanges`.
- First change: skipped; `ngOnInit` registers the current id.
- Nested autocompletes: the outer query matches them, but each part recomputes its own id, so it is a no-op.
- Portalled inputs: created from the declared template, so the query finds them.
- Inputs added later register the current id; removed ones unregister.
- ARIA: list and active-descendant ids do not derive from the root id.
- Server and hydration: the constant `null` binding removes the attribute on the server too.

**Checklist**
1. Stored state outside the model: findings 1 and 2 (map order and a microtask count in existing engine code, newly reached). No new mutable fields.
2. Re-derived modes: none found in the diff.
3. Untrue events: `trigger-recycled` for a plain rename (finding 1), sent by the engine.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new kinds or events.
6. Coordination outside a model: `brn-autocomplete.ts:193` loops over its parts (findings 1 and 7).
7. Ratchet: no baseline, allowlist or disable in the diff. `pnpm ratchet` was not run.
```

## The `id` of the root, second version, at `a3969cf5f`

Findings 1 and 3 are fixed after it. Of 2, the click tests are there; typing with the trigger first is open, on main too.
4 and 5 are in the handoff as known limits.

```text
explicit-state: changes needed

Everything below is traced from the code. Nothing was run and no file was changed.

**1. Blocker: a trigger placed before a page input stops working.** Items 1 and 6. `libs/brain/autocomplete-next/src/lib/brn-autocomplete-trigger.ts:58-64`
- **Steps:** render `<div brnAutocomplete><button brnAutocompleteTrigger>…</button><input brnAutocompleteInput /> …popup…</div>`, with or without an `id`, then click the button.
- **Cause:**
  - The model starts with `inputPlacement: 'in-popup'` (`model/brn-autocomplete-steps.ts:62`).
  - The trigger's `ngOnInit` runs before the input's, so it registers the key `controlId`.
  - The input then sends `beside-trigger` and registers the same `controlId` (`brn-autocomplete-input.ts:124-125`).
  - `registerTrigger` does `Map.set`, so the input overwrites the trigger (`popover-next/src/lib/brn-popover-handle.ts:106-107`).
- **Effect:**
  - The trigger's click sends the shared key, whose press setting is now the input's `'ignored'`. `pressWhileClosed` leaves the popover closed, and only `focus-input` runs.
  - The button is also missing from `triggerElements()` and `triggerAt()`, which outside-press and hover checks read.
- **Same collision:** a page input that mounts later (`@if`), or replaces a popup input, after the trigger has registered.
- **Page ids:** these correct themselves, so an id-only test would not catch this.
- **On main:** no. There the key is always `<controlId>-trigger`. Combobox has the same initial placement, but its `rename-triggers` command moves the trigger's key before the input registers.
- **Hidden state:** "which placement the model had when the trigger initialised", frozen into the key.
- **Explicit form:** make the key independent of placement, `toBrnTriggerId(this.id() ?? `${controlId}-trigger`)`, and leave `triggerId` computed for the page only. No engine change is needed.

**2. Should fix: the tests miss finding 1.** `brn-autocomplete-root-id.spec.ts:16-50`
- Every page-input host puts the input first. The only trigger-first host has its input in the popup.
- Add trigger-first with a page input: click opens at the trigger, a second click closes, and typing anchors to the input. Add an input that mounts late.
- The static-id, changed-id, own-id and in-popup tests should fail on main. The two anchor tests ("stays open…", "opens at the input…") should pass on main, because they guard against the abandoned rename.

**3. Should fix: one handoff sentence is false for this code.** `.agents/handoff/helper31-autocomplete.md`, "The `id` of the root"
- It says `triggerId` differs from the page id "for the trigger when the input is inside the popup". At init both are `controlId`, so they match.
- They differ in the opposite case, a trigger before a page input (finding 1). The fix above makes the sentence true.
- The other claims about current behaviour match the code. I did not verify the history of the rename attempt.

**4. Note: the root id can end up on no element, or on two.** `brn-autocomplete-trigger.ts:58-61`
- **None:** remove a page input. `input-removed` leaves the placement at `beside-trigger`, so the trigger stays `<id>-trigger` and `<label for>` reaches nothing.
- **Two:** use a page input and a popup input together. When the popup one registers, the trigger takes the root id the page input still has. Base UI's id rules give the same duplicate.
- **On main:** the "none" case exists for a bound id. The "two" case is new.

**5. Note: a field label does not name the trigger.** `brn-autocomplete-trigger.ts:23-37`
- With the input in the popup, the trigger has no `aria-labelledby`. Base UI sets it (`ComboboxTrigger.tsx:167`).
- `labelTarget: false` also means `brnFieldLabel` renders no `for`. A native `<label for="rootId">` does reach the trigger.
- Main has this too.

**Checked, no problem found**
- **Key read as a DOM id, or the reverse:** none. The autocomplete popup sets no `aria-labelledby`. Anchor and focus return look elements up by key.
- **First render and server:** by trace, host ids settle after the input registers, and `[attr.id]: null` removes a static root id. No spec covers root ids on the server or at hydration.

**Checklist**
1. Stored state outside the model: finding 1 (key frozen from init order); no new mutable fields.
2. Re-derived modes: none found.
3. Untrue events: none found in the diff; under finding 1 a `trigger-press` carries a key that now belongs to the input.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state kinds or events.
6. Coordination outside a model: finding 1 (init order decides who owns the key).
7. Ratchet: none found; no changes under `tools/`, no new disables. I did not run the ratchet report.
```

## The `id` of the root, third review, at `aa3778d4e`

No source changed after it. 1 to 3 and 5 are in the handoff as known limits or open; the assertion of 4 is stricter now.

```text
explicit-state: changes needed

Everything is traced from source; nothing was run. The ordinary layouts (input first, trigger first, late input, input in popup) register distinct keys. No blocker found. `L` = `libs/brain/autocomplete-next/src/lib`.

**1. Should fix (item 1): keys can still collide while the ids in the page are unique.** `L/brn-autocomplete-trigger.ts:64`, `L/brn-autocomplete-input.ts:125`
- **Steps:** root `id="city"`, a trigger without an id, and an input in the popup with `id="city-trigger"`. The page ids are `city` and `city-trigger`, but both keys are `city-trigger`.
- **Effect:** click the trigger. The mounting input overwrites its entry (`libs/brain/popover-next/src/lib/brn-popover-handle.ts:104`), so:
  - the popup anchors to its own input;
  - a second click is `'ignored'`;
  - unmounting the input deletes the key, so later clicks do nothing.
- **Same class:** keys are frozen but ids move. Change the input's id from `a` to `b`, then mount a trigger with `id="a"`.
- **On main:** the same keys collide, but there the page ids are duplicated too. The silent form is new. Unlikely in practice.
- **Hidden state:** "which id this part had at init", sharing one namespace with user ids.
- **Explicit form:** a generated key per part (`BrnIds`), never a user id.

**2. Should fix: with the trigger before a page input, typing opens the popup at the trigger.** `L/brn-autocomplete-input.ts:179`
- **Steps:** `TriggerFirstHost`, type `a` without having opened it before.
- **Cause:** the open carries `trigger: null`, which resolves to the first registered part (`libs/brain/popover-next/src/lib/brn-popover-registry.ts:117-122`). Base UI uses the input group or input (`ComboboxPositioner.tsx`).
- **On main:** yes. Combobox passes an explicit anchor; autocomplete does not.
- **Handoff:** `helper31-autocomplete-reviews.md:784` says findings 1 to 3 are fixed. Finding 2 also asked for "typing anchors to the input" here (`:809`). That test is missing, and it would fail.

**3. Note: two triggers without their own id share one key.** `L/brn-autocomplete-trigger.ts:64`
- The second overwrites the first, so clicking the first opens at the second.
- Main has this, with a duplicate `<id>-trigger`. With the input in the popup, both triggers now carry the root id. Not in the known limits.

**4. Note: one weak assertion.** `L/brn-autocomplete-root-id.spec.ts:88`
- The tolerance is the anchor's full width. By my estimate the trigger's centre is about 100px from the input's and the input is about 150px wide. "Opens at the input…" would then also pass at the trigger. It does catch the clear button.

**5. Note: root ids have no server or hydration spec.** `L/brn-autocomplete.server.spec.ts` uses only an input id. By trace, `[attr.id]: null` removes the static id on the server and client.

**Would the tests fail without the change?**
- **Fail on main:** plain id, changed id, own input id, own trigger id, in-popup, both trigger-first id tests, helm.
- **Pass on main:** "stays open…", "opens at the input…" and both trigger-first click tests. They guard against the two rejected designs, as the handoff says.

**Handoff section:** its statements about current behaviour match the code and Base UI (`ComboboxTrigger.tsx:90`, `:167`). The known limits are accurate but omit findings 1 to 3. I did not verify the history of the rename attempt.

**No problem found:** focus return and outside press with distinct keys; id changes while open; `<label for>`; helm forwarding. No autocomplete input or API method takes a trigger key.

**Checklist**
1. Stored state outside the model: finding 1; no new mutable fields.
2. Re-derived modes: none found.
3. Untrue events: none found in the diff; under findings 1 and 3 a `trigger-press` carries another part's key.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new kinds or events.
6. Coordination outside a model: finding 2, registration order picks the anchor (already on main).
7. Ratchet: none found; `tools/` is unchanged and there are no new disables. The ratchet was not run.
```

## The focus ring and the red box, at `d06901458`

Fixed after it: findings 1, 3 (except the three `data-` attributes) and 5, and of 4 all but the group inside the popup.
2, 6 and 7 are in the handoff. The review of the fixes is the next section.

```text
explicit-state: changes needed

Everything below is traced from code; nothing was run. Reviewed through d06901458, which landed during the review and contains part 2.

**1. should fix: a nested autocomplete loses its invalid state (items 2, 6).**
- `libs/brain/autocomplete-next/src/lib/brn-autocomplete-input.ts:91,101`; missing provider at `brn-autocomplete.ts:118`.
- Steps: put autocomplete B, with its input outside any popup of its own, inside the popup of A. B is required and touched.
- B's input finds A's `BRN_AUTOCOMPLETE_IN_POPUP`, so it gets no `aria-invalid`, `data-invalid` or mark. They go to B's trigger; without a trigger, nothing is announced.
- Main has the wrong placement, but still announced the error.
- Hidden state: "which root the popup belongs to". Fix as combobox does (`provide: BRN_COMBOBOX_IN_POPUP, useValue: null` on its root), and add a test.

**2. should fix: double red border.**
- `brn-autocomplete-trigger.ts:37,66`.
- Steps: `hlmAutocompleteInputGroup` > `button[hlmAutocompleteTrigger][hlmInputGroupButton]`, input in the popup, control invalid.
- The mark matches both `.spartan-input-group:has(...)` and `.spartan-button`, so box and button both turn red, in all six styles. A trigger without button classes gives one border.
- New: main draws no red.

**3. should fix: the accessibility move is half done.**
- `brn-autocomplete-input.ts:54,66`; the trigger has no `aria-describedby`.
- With the input in the popup, the trigger announces "invalid" without the error text. The popup input has the description but no invalid state.
- Base UI's `getValidationProps` puts both on the trigger and neither on the popup input.
- The popup input also keeps `data-valid`, `data-touched` and `data-dirty`, which Base UI resets.
- Main has the misplaced description; the split is new.

**4. should fix: test gaps** in `brn-autocomplete-invalid.spec.ts`.
- `:71` "has no mark again" also passes on main: it never asserts the mark was there first.
- `:90` checks the trigger only after opening. Assert before the first open too (it should pass: the initial placement is `in-popup`).
- `aria-invalid` set by the app on the trigger is untested, in brain and helm.
- No test covers a group inside the popup.

The other new "invalid" tests and the Playwright test would fail without their change. Both `hlm-autocomplete-input.spec.ts` tests pass on main; they guard against regressions.

**5. should fix: handoff sentences** in `.agents/handoff/helper31-autocomplete.md`.
- `:209` "disabled look of the box from that slot" is true only in nova. Lyra uses `has-disabled`; luma, maia, mira and vega have no disabled box look.
- `:218` "one element per box" is true, but does not prevent finding 2.
- `:220` "Same as combobox (pull request 231)": not verifiable; no local combobox ref has the mark.

**6. note: focus.**
- A group in an autocomplete popup has its ring clipped (`overflow-hidden`, `p-0`); the border colour still shows.
- Inside a `combobox-content` popup, the theme removes the group's ring and the input now has no outline, so focus may be invisible. Main showed the browser outline.

**7. note: app-set `aria-invalid`** does not turn the box red, as in 1.x and select-next; date-picker-next's input does.

**Checked, no problem found**
- Grouped classes and slot equal 1.x.
- No test or consumer found that breaks on the slot change; `hlm-autocomplete-field.spec.ts:58` uses an ungrouped input.
- Late-mounting input, and trigger before input: placement is a signal, so marks follow. Server render: no issue seen, hydration not run.

**Checklist**
1. Stored state outside the model: none found.
2. Re-derived modes: finding 1 (input reads DI, trigger reads the model).
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state or event.
6. Coordination outside a model: finding 1.
7. Ratchet: no `tools/` change in the diff; report not run.
```

## The fixes of that review, at `5d80794f0`

Findings 1 and 2 are fixed after it, 1 for the input too. 3 and 4 are in the handoff as known limits. The last fix has had
no fresh review.

```text
explicit-state: changes needed

Commit 5d80794f0. Everything is traced from code; nothing was run.

**1. should fix: the trigger deletes the app's own `aria-describedby`** (outside the checklist).
- `libs/brain/autocomplete-next/src/lib/brn-autocomplete-trigger.ts:32`
- Steps: `<button brnAutocompleteTrigger aria-describedby="hint">`, with the input beside it, or in the popup without a field. The binding is null, so Angular removes the attribute. With a field, the field's ids replace it.
- New: main's trigger has no such binding. Main's input already has this defect.
- Fix: an `aria-describedby` input merged with `brnMergeDescribedBy`, as in `brn-select-trigger.ts:119`; expose it in `hlm-autocomplete-parts.ts`; add a test. Base UI merges too.

**2. should fix: handoff sentences.**
- `helm31-autocomplete-reviews.md:718` (`.agents/handoff/helper31-autocomplete-reviews.md`) says finding 5 is fixed. "Same as combobox (pull request 231)" is unchanged at `.agents/handoff/helper31-autocomplete.md:220`.
- It also says only the group test is missing from finding 4. App-set `aria-invalid` on the helm trigger is still untested.
- `helper31-autocomplete.md`, last known limit: Base UI also resets `data-filled` and `data-focused`.

**3. note: the trigger lacks the field label.** With the input in the popup, it has no `aria-labelledby` or `aria-required`; Base UI sets both. Main too; not in the known limits.

**4. note: popup input without a trigger** (controlled `open`): the description is now on no element. Main had it on the input. Base UI behaves the same.

**No problem found**
- Own popup input: the popup's `true` is nearer than the root's `null`, also through portals and helm host directives.
- Nested, input beside: it now takes the control id and form name (the hidden input gives up the name), clearing the text closes its popup, and focus is not sent to a trigger. All correct. Escape and Tab do not read the token.
- With a trigger and a registered input, the description is on exactly one.
- Tests: the nested and description tests fail without the change. The trigger override test and the two added assertions pass without it; they fill gaps.

**Checklist**
1. Stored state: none found.
2. Re-derived modes: none found; token and model now agree.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found.
6. Coordination: none found.
7. Ratchet: no `tools/` change; report not run.
```

## The whole ring branch after the merge, at `f2e08b3c5`

Fixed: 1 and 2, each with a red test first. 3 is about a commit message and is left.

```text
explicit-state: changes needed

There is no blocker and no stored state outside the model. I found one real accessibility error, in c232f9048, and one place where the look and the announcement disagree. I only read code and ran no tests or ratchet.

## Findings

**1. should fix: `libs/brain/autocomplete-next/src/lib/brn-autocomplete-trigger.ts:76-78` (with 69-71), checklist item 2**

A read-only trigger is never announced as invalid.
- **Hidden state:** "is this part disabled, or only read-only". The trigger's `_disabled` includes `control.readonly()`, because it also drives the native `disabled` attribute. c232f9048 reuses it to suppress `aria-invalid`.
- **Steps:**
  1. Put the trigger in the page and the input inside the popup.
  2. Set `readOnly` and bind a required, empty `FormControl`.
  3. The app calls `markAllAsTouched()`.
- **Wrong result:** the trigger has `data-invalid` and `data-matches-spartan-invalid="true"`, but no `aria-invalid`. It is the only visible control. With the input beside the trigger, the input announces and the trigger does not.
- **Upstream:** `ComboboxTrigger.tsx` passes `fieldDisabled || comboboxDisabled || disabledProp` to `getValidationProps`, without `readOnly`. So Base UI announces it.
- **origin/main:** also has no `aria-invalid` on the trigger, in any state. 7b7729c64 did announce this case, so c232f9048 regressed it within the branch.
- **Fix:** suppress only on `this.disabled() || this._store.control.disabled()`, as the input does. Keep the read-only term for the native attribute. Add a read-only case to `brn-autocomplete-invalid.spec.ts`; only disabled is tested now.

**2. should fix, or record as a decision: `brn-autocomplete-input.ts:113-114`, `brn-autocomplete-trigger.ts:75-78`**

The red box follows the form only, not what is announced. The theme reads `data-matches-spartan-invalid`, which comes from `_marked()`. shadcn's box follows `aria-invalid`.
- **(a) Announced, but not red:** the app writes `<input hlmAutocompleteInput aria-invalid="true">` in a group, with no form error. Screen readers hear invalid and the box stays neutral. `brn-autocomplete-invalid.spec.ts:161` and `:185` pin this. `date-picker-next` does the opposite (`_shownInvalid = _wrong() || ariaInvalid() === true`).
- **(b) Red, but not announced:** the control is invalid and touched, and the app sets `disabled` on the input part only. c232f9048 removes `aria-invalid`, but the box stays red.
- **origin/main:** never shows a red box. In (a) it announces the same. In (b) it still announces `aria-invalid`.
- **Fix:** derive the mark from one named "shown invalid" value: the form error on an enabled part, or `aria-invalid` true. Keep the "one element marks the box" rule. If an explicit `false` should leave the form's red box, as the spec and the date picker have it, keep that as a stated exception. `field-next` and `select-next` also mark from the form alone, so the owner may prefer one rule for all.

**3. note: c232f9048 commit message**

It says "the same as combobox". In this checkout neither `brn-combobox-trigger.ts` nor `brn-combobox-input.ts` binds `aria-invalid`, and the combobox trigger has no `aria-describedby`. Correct the claim if it is repeated in the pull request text.

## Traced and sound

- **Merge 3e119a880:** nothing is lost or doubled.
  - Against main, the two files differ only by the branch's field-state changes.
  - Against the branch, they differ only by main's id change: `_ownId` is gone, `inputId` and `triggerId` are computed directly, and the trigger keeps its separate registration key.
  - The later merge f2e08b3c5 does not touch autocomplete.
- **Root `id` with field state:** `triggerId`, `_marked` and the trigger's role all read `inputInsidePopup()`. With the input in the popup, the trigger gets the root id, description and mark, and the input gets `-input` and none of them. With the input beside the trigger, the input gets the root id and the mark.
- **Before the first open:** the model starts at `in-popup`, so a closed popup's trigger is already marked.
- **Nested autocomplete:** the `null` provider on the root makes an input inside another autocomplete's popup `beside-trigger`. It then gets its own root id and mark.
- **7b7729c64:** the app's `aria-describedby` ids come first, then the field's, without duplicates; an empty result removes the attribute. Both helm parts forward the inputs. Leaving the in-popup input without the field description matches Base UI.
- **Beside trigger:** its description and `data-invalid` match Base UI.
- **Focus ring:** `input-group-control` matches the theme's focus selector. The input's own border and ring are zeroed in all six styles. The nearest box wins, so a popup inside a group is not treated as grouped.

## Checklist

1. Stored state outside the model: none found. The new class members are readonly inputs, computeds and constants.
2. Re-derived modes: finding 1 (`brn-autocomplete-trigger.ts:69-78`); finding 2 is related.
3. Untrue events: none found; no event was added or changed.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state kind or event type.
6. Coordination outside a model: none found. Placement and box are fixed by injection.
7. Ratchet: none found. `tools/ratchet/a11y-baseline.json:42` adds the new story at 0. No number rose, and there is no new disable or allowlist entry. Not run.
```

## The whole ring branch again, at `f1499033a`

1 is fixed the other way round, with a red test first: the input keeps the mark of the invalid control when it is disabled.
Its variant, 2 and 3 are known limits in the handoff.

```text
explicit-state: changes needed

One small behaviour gap from 895201578, plus two notes. I read the code only and ran nothing.

**1. Should fix: a trigger beside a disabled input is announced as invalid, but nothing is red**
- **Where:** `libs/brain/autocomplete-next/src/lib/brn-autocomplete-trigger.ts:76-78` with `brn-autocomplete-input.ts:114,116` (item 2)
- **Steps:**
  1. Put `<input hlmAutocompleteInput [disabled]="true">` and an enabled `<button hlmAutocompleteTrigger>` in one input group. The control is required and empty, and the root is not disabled.
  2. Call `control.markAsTouched()`.
- **Wrong result:** the trigger has `aria-invalid="true"`, but neither part has `data-matches-spartan-invalid`, so the box is not red.
  - The input drops its mark because it is disabled.
  - The trigger only takes the mark over when the input is in the popup.
- **Variant:** an `@if` removes the input beside the trigger. `input-removed` leaves `inputPlacement` at `beside-trigger`, so the trigger stays announced and unmarked.
- **origin/main:** no. Its trigger has no `aria-invalid`, and nothing there is marked. Before 895201578 the disabled input kept its mark, so the first case is new in that commit; the variant is older in this branch.
- **Upstream:** Base UI announces this trigger too. shadcn's group rule matches any `[data-slot][aria-invalid=true]`, so its box would be red.
- **Hidden state:** "which part carries the one red mark". Each directive works it out alone, and the trigger cannot see that the input has given it up.
- **Fix:** derive the carrier once from the model: `input` when a usable input is beside the trigger, otherwise `trigger`. The model then has to hold the input's own disabled state and its removal. Today `disabled-changed` only moves focus and is also sent for the control, so use a separate, true event with its table column.
- **Test:** the existing test at `brn-autocomplete-invalid.spec.ts:227` disables both parts at once, so it misses this. Add input-only disabled.

**2. Note: an input without a group is announced and marked, but not red**
- **Where:** `libs/helm/autocomplete-next/src/lib/hlm-autocomplete-input.ts:41`
- **Steps:** use `<input hlmAutocompleteInput aria-invalid="true">` without an input group.
- **Wrong result:** the mark is set, but the only class is `w-auto`, and I found no theme rule that styles the mark there. A bare `hlmAutocompleteTrigger` has no classes either.
- **origin/main:** not red there either.
- **Fix:** the handoff notes the browser outline for this layout, but not the missing red. Add it to the known limits, or give the ungrouped input `spartan-input`.

**3. Note: an input group inside the popup has its focus ring clipped**
- **Where:** `libs/helm/autocomplete-next/src/lib/hlm-autocomplete-content.ts:21`
- **Steps:** put `hlmAutocompleteInputGroup` with the input inside `hlmAutocompleteContent`, then focus the input.
- **Wrong result:** the popup has `overflow-hidden` and `p-0`, so most of the ring is cut off and the border colour carries the focus.
- **origin/main:** no ring there, because the input's slot did not match the group's rule. The handoff already lists this as a known limit.
- **Fix:** in the theme, add a margin or remove the ring, as `.spartan-combobox-content` does.

**Traced and found sound**
- **App override:** `aria-invalid="true"` marks either part, also when disabled. `"false"` removes the announcement and keeps the form's red box. An empty value falls back to the form.
- **Disabled and read-only:** a disabled part is neither announced nor marked. A read-only trigger is announced, as in `ComboboxTrigger.tsx` and `getValidationProps`.
- **Input in the popup:** the trigger carries the state before the first open, because the initial placement is `in-popup`, and `input-removed` does not change it. The input takes neither the field's error nor its description, as in `ComboboxInput.tsx`.
- **Nesting:** resetting `BRN_AUTOCOMPLETE_IN_POPUP` on the root gives a nested autocomplete its own placement. The nearest helm box decides the focus look.
- **`aria-describedby`:** the app's ids stay first, the field's are added, and duplicates are removed.
- **Theme:** the renamed slot matches the group's focus rule. In all six styles `spartan-input-group-input` comes after `spartan-input`, so the inner border and ring stay off. The input classes match `hlm-input`.

I finished my findings before searching the review file. That search showed a few lines of earlier reviews and changed no finding.

**Checklist**
1. Stored state outside the model: none found. The new fields are readonly inputs, computeds or injected constants.
2. Re-derived modes: finding 1, `brn-autocomplete-trigger.ts:76-78`.
3. Untrue events: none found; the diff adds no event.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state kind or event type.
6. Coordination outside a model: finding 1; the choice of the marked part is split over two directives.
7. Ratchet: none found. `tools/ratchet/a11y-baseline.json:42` adds the new story at 0. No number went up, and no allowlist or lint disable was added.
```

## The last commit of the ring branch, at `da6a7b190`

1 is a known limit in the handoff, 2 has a test now.

```text
explicit-state: pass

The commit does what it says. I found no blocker, only two notes outside the checklist. I read the code and ran nothing.

**1. Note: `aria-invalid="true"` from the app on a trigger beside the input adds a second mark**
- **Where:** `libs/brain/autocomplete-next/src/lib/brn-autocomplete-trigger.ts:75-77`
- **Steps:** put an input and a trigger with button classes in one input group. Touch the invalid control, and set `aria-invalid="true"` on the trigger.
- **Wrong result:** input and trigger both have `data-matches-spartan-invalid`, against "one element per box". By the theme rules, the group and the button both get a red border. The known limit covers only an input in the popup.
- **origin/main:** no, its trigger has no mark. Older in this branch than this commit.
- **Fix:** record it as a known limit. Dropping the mark there would leave an app-invalid trigger beside a valid input announced but not red.

**2. Note: a read-only input has no test in the invalid spec**
- **Where:** `libs/brain/autocomplete-next/src/lib/brn-autocomplete-invalid.spec.ts:260`
- **Steps:** make `_invalid` in `brn-autocomplete-input.ts:114` also exclude read-only.
- **Wrong result:** no test in this spec would fail; only the trigger is covered. The code is correct today.
- **origin/main:** it announces a read-only input too, and does not have this spec.
- **Fix:** add `[readOnly]` to `BesideHost` and expect `INVALID` on the input.

**Traced and sound**
- **Input alone disabled:** the box stays red and the trigger is still announced.
- **Trigger disabled, input in the popup:** marked, not announced.
- **Whole control disabled:** neither, because `brnFieldInvalidShown` (`libs/brain/field-next/src/lib/model/brn-field-views.ts:167`) is false.
- **App override:** `"false"` removes only the announcement; `"true"` also announces a disabled part, as the handoff says.
- **Base UI:** `getValidationProps` also drops `aria-invalid` per disabled part and ignores read-only.

I searched the earlier reviews only after reaching these findings.

**Checklist**
1. Stored state outside the model: none found; only readonly computeds changed (input `:114-115`, trigger `:74-77`).
2. Re-derived modes: none found; the commit removes `_shownWrong` from both files.
3. Untrue events: none found; no send changed.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state kind or event type.
6. Coordination outside a model: none found; placement comes from the store.
7. Ratchet: none found. The commit touches no `tools/` file. The branch only adds a new story at 0 (`tools/ratchet/a11y-baseline.json:42`). The two changed test expectations follow the new rule.
```

## The popup on the input group, at `3f837439a`

All six are done, 1 with a red test first. Of 5, the role type is exported and the name stays, as agreed with its owner.
Of 6, `inline` has no new test: a suspended popover is not positioned.

```text
explicit-state: changes needed

I read the code and ran nothing. I found no blocker and no wrong anchor.

**1. should fix: a press on the group closes the popup** (no checklist item, behaviour)
- Where: `libs/brain/autocomplete-next/src/lib/brn-autocomplete-parts.ts:131`
- Steps: type "o" so the popup opens, then press the search icon, the addon's padding or the group's padding.
- Wrong result: this counts as an outside press and the popup closes. `insideElements` (`libs/brain/popover-next/src/lib/brn-popover.ts:174`) holds only the input, trigger and clear button.
- References: Base UI excludes `inputGroupElement` (`AriaCombobox.tsx:1419`), combobox registers its group (`brn-combobox-input-area.ts:31`), and 1.x ignores presses in its origin (`brn-overlay-ref.ts`, `_isWithinOrigin`).
- Base: has it too. It matters more now, because the group is the anchor and the migration tells apps to put addons there.
- Fix: also call `onDestroy(this._popover.parts.registerInside(this.element))`, and test a press on the padding and on an addon.

**2. should fix: 1.x anchor names have no migration row**
- Where: `libs/cli/src/generators/healthcheck/migrations/autocomplete-1x.json`
- Steps: an app has `brnAutocompleteAnchor` on its own box and `w-(--brn-autocomplete-width)` on the popup, and follows the migration.
- Wrong result: no row covers either name. The import fails, and the width variable is never set. Combobox has rows for both.
- Base: has it too.
- Fix: add `BrnAutocompleteAnchor` → `brnAutocompleteInputGroup`, and `--brn-autocomplete-width` → `--anchor-width`.

**3. note: the clear button snippet is incomplete**
- Where: `autocomplete-1x.json:106`, `migrating-to-2.data.ts:381`
- Wrong result: the snippet stops at the opening `<button …>`. Copied as written, it gives an empty button; 1.x drew `lucideX`. The text also omits that `showSearch` was on by default, so an app that never set it did show the icon.
- Base: the old text did not mention the icon or the default either.
- Fix: write the full markup with the icon, and name the default.

**4. note: the placement rule is written twice** (item 2)
- Where: `libs/brain/autocomplete-next/src/lib/brn-autocomplete.ts:207`
- Hidden state: "which part is the anchor". The directive returns early for an input in the popup, then passes a fixed `'beside-trigger'`. `brnComboboxAnchorOf` already decides by placement.
- Result: correct today. New in this diff.
- Fix: pass the real placement, as `brn-combobox.ts:276` does.

**5. note: the shared registry's name and export**
- Where: `libs/brain/combobox-next/src/index.ts:16`
- The class becomes public API, but its parameter type `BrnComboboxAnchorRole` is not exported.
- Side effect: `brnComboboxAnchor` inside an autocomplete now silently sets that autocomplete's anchor. Before, it had no registry there.
- Fix: export the role type. The owner should decide whether a neutral name in a shared place fits better, since AGENTS.md puts concepts two components need in `libs/brain/core`.

**6. note: missing tests**
- Where: `brn-autocomplete-anchor.spec.ts`
- Not covered: a group added or removed while open, several triggers with the input in the popup, an autocomplete inside another's popup, and switching `inline`.

**Traced and sound**
- **Creation order:** the initial placement is `in-popup` (`brn-autocomplete-steps.ts:62`), so a group around a trigger is not used before the popup's input registers. The placement stays after the popup unmounts.
- **Group comes or goes while open:** the registry and the trigger list are signals, so the position is recomputed. It falls back to the input; with two groups, the last registered wins.
- **Several triggers:** with the input in the popup, the opening trigger is the anchor. With it beside, switching triggers keeps the anchor and does not replay the enter animation.
- **Nesting:** each root has its own registry and resets the in-popup token. The anchor source is read with `self`.
- **Inline:** the real placement is kept through inline steps, and a suspended popover is not positioned.
- **Server:** no measuring happens there. The existing server spec opens by default, but without a group.
- **Opening trigger:** focus return, `opener` and the press toggle still use the trigger, not the anchor.
- **Helm defaults:** start and 6 px match 1.x and combobox.

**Checklist**
1. Stored state outside the model: none found; the registry is a `brnProgram`.
2. Re-derived modes: finding 4.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state or event.
6. Coordination outside a model: none found.
7. Ratchet: none found; the diff touches nothing under `tools/`. I did not run the ratchet.
```

## The popup on the input group again, at `ba26e5e81`

Both are fixed, 1 with a test that fails with the button directive.

```text
explicit-state: changes needed

No blocker. All seven checklist items are clean; the verdict rests on finding 1, a behaviour bug. I read the code and ran no repo tests. I reproduced finding 1 with a throwaway Angular 21.2 and jsdom script using minimal copies of the directives, not the real libraries. I opened the earlier reviews only after reaching both findings.

**1. should fix: `hlmInputGroupButton` strips the clear button's `tabindex="-1"`, and can strip its `disabled`** (no checklist item)
- **Where:**
  - `apps/ui-stories/stories/autocomplete-next.stories.ts:45,117`
  - `apps/app/src/test-pages/pages/test/autocomplete-next/default.page.ts:23`
  - `apps/app/src/test-pages/pages/test/autocomplete-next/autocomplete-next.cases.ts:46`
  - `libs/cli/src/generators/healthcheck/migrations/autocomplete-1x.json:106`
- **Cause:** `hlmInputGroupButton` hosts `BrnButton`. It binds `[attr.tabindex]` to `undefined` and `[attr.disabled]` to `null` (`libs/brain/button/src/lib/brn-button.ts:11-12`). That removes what `BrnAutocompleteClear` sets (`brn-autocomplete-parts.ts:43,45`).
- **Steps A:** in the Default story, type "a", then press Tab.
  - Wrong result: focus lands on the clear button instead of leaving the autocomplete. Base UI keeps it at `tabIndex: -1` (`ComboboxClear.tsx:95`).
- **Steps B:** render a root with a value that is disabled from the first render.
  - Wrong result: the clear button has no `disabled`, so it looks active and takes focus. A click still does nothing. In my script this happened with the clear directive imported before the button, as in the stories; it depends on directive order.
- **origin/main:** the autocomplete stories and row do not have it, as they used a plain button. The clash in `BrnButton` is older, and the date-picker stories use the same pairing.
- **Fix:** give `HlmAutocompleteClear` the button classes itself and drop `hlmInputGroupButton` from the stories, test pages and row. Binding `[attr.tabindex]` in the clear part is not enough, because `BrnButton` can still remove it. Add a helm test of the documented markup for `tabindex` and initial `disabled`.

**2. note: the `helm-input` row does not say where the icon comes from**
- **Where:** `autocomplete-1x.json:106` and its copy in `migrating-to-2.data.ts`
- **Steps:** an app replaces `hlm-autocomplete-input` with the snippet.
- **Wrong result:** `<ng-icon name="lucideX">` needs the `NgIcon` import and `provideIcons({ lucideX })`, which the 1.x component supplied itself. Without the provider, ng-icons only logs a warning and the button is empty.
- **origin/main:** no, its row had no icon markup.
- **Fix:** name both in the step, and `lucideSearch` for the search icon.

**Traced and sound**
- **Anchor:** same order as `ComboboxPositioner.tsx:52`, and the same rule as combobox. Autocomplete has no `anchor` input, so omitting that branch is right.
- **Before the input registers:** placement starts as `in-popup`, so a group around a trigger is never used too early. It survives the popup unmounting.
- **Group added or removed while open:** the registry is a signal, so the position is recomputed.
- **Nesting:** each root provides its own registry, and the anchor source is read with `self`.
- **Press inside the group:** `registerInside` feeds the overlay's own elements, matching `AriaCombobox.tsx:1419`. Unregistering is tied to `DestroyRef`.
- **Helm config:** input, then helm config, then popover config, then default. The layer is read with `self`, so popovers nested inside do not inherit it.
- **Arrow row:** matches `allowEscape` and `loopFocus` in `brn-autocomplete-input.ts:174-175`; 1.x used `withWrap()`.
- **Anchor and width rows:** match the 1.x sources.

**Checklist**
1. Stored state outside the model: none found; the registry is a `brnProgram`.
2. Re-derived modes: none found; placement comes from the model (`brn-autocomplete.ts:209-211`).
3. Untrue events: none found; no new popover send.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state kind or event type.
6. Coordination outside a model: none found; the last registered group wins inside the registry model.
7. Ratchet: none found; the three commits touch nothing under `tools/`. I did not run the ratchet, as instructed.
```

## A press on the input group, at `00d24997e`

1 and 2 are fixed, red tests first. 3 is a known limit, the same as in Base UI and combobox. 4: read-only, the input inside the
popup and a group inside the popup have tests now.

```text
explicit-state: changes needed

Read only. I ran no tests, so everything below is traced from code.

**1. Should fix: with the input inside the popup, a group press opens the popup but never focuses the input** (item 6)
- Where: `libs/brain/autocomplete-next/src/lib/brn-autocomplete-parts.ts:138-144`, together with `brn-autocomplete-store.ts:144` (`initialFocus: () => false`).
- Steps: `openOnInputClick`, a group around the trigger, the input in the popup. With the popup closed, press the group's padding.
- Wrong result: `focus-input` runs inside `send`, before `owner-open` mounts the popup, so `input()` is null. Nothing focuses it later. The dialog opens, focus stays where it was, and typing goes nowhere.
- Why the trigger works: it sends to the popover first and `trigger-pressed` second.
- Expected: Base UI focuses the input through its default initial focus (`ComboboxPopup.tsx`). `combobox-next` does too, and its [cbx-50] tests the same case for chips.
- Base branch: a group press did nothing there, so this is new. The `initialFocus: false` behind it is older.
- Fix: use combobox's `initialFocus` rule (`brn-combobox-store.ts:150`): the input when it is in the popup, the popup itself on touch, otherwise `false`. Add the matching browser test. The `closed/in-popup` cell can stay.

**2. Note: a press on a disabled group cancels a waiting submit** (item 5)
- Where: `model/brn-autocomplete-pick.ts:54`; cells `input-area-pressed/disabled` in `brn-autocomplete-table-submit.test.ts:63,161,257`.
- Steps: `submitOnItemClick` with a value the app accepts late. Pick an item, the app disables the autocomplete while it saves, press the padding, then the value arrives.
- Wrong result: no submit is requested, although the press should do nothing.
- These cells repeat `input-pressed/disabled`. A disabled input gets no click, but its group does get the mousedown, so here the cell is reachable. `open/pick` (`:103`) and `closed/arrow-opening` are dropped the same way.
- Base branch: no, it had no group event.
- Fix: skip the disarming steps for this event when `context.disabled`, and change the cells. Otherwise record it as intended.

**3. Note: an autocomplete nested in the DOM of another one's group**
- Steps: press the inner group's padding.
- Result: the inner input is focused, then the event bubbles. The outer group accepts the target too, takes the focus, and opens with `openOnInputClick`.
- Base UI and `combobox-next` have the same code path. The base branch does not.
- Fix, if wanted: ignore targets inside a nested group, in the shared helper, and record the difference.

**4. Note: missing tests**
- No browser test covers read-only, the trigger or clear button in the group, a group inside the popup, or input-in-popup. The table has no read-only column for this event.

**Traced and sound**
- **Read-only:** focuses and opens, as Base UI does.
- **Inline:** focuses only; the open request is dropped, and the left highlight returns through `input-focused`.
- **Open:** no second open request; modality becomes `pointer`, as for `input-pressed`.
- **Pick or submit while enabled:** ended, as for a press on the input.
- **Closing:** reopens only with `openOnInputClick`.
- **Destroyed:** nothing.
- **Table:** apart from finding 2, the cells I compared with `update` are right, not only generated.
- **Trigger, clear and app controls:** left alone, including an icon inside a button. The selector equals Base UI's.
- **Right and middle button, touch:** they act like the left button, as in Base UI's `handleInputPress` (no button check) and combobox.
- **Group inside the popup:** focuses the input there.
- **Nested autocomplete in another's popup:** each group uses its nearest store. The outer group does not contain the press.
- **Anchor with `trigger: null`:** falls back to the first trigger.

**Checklist**
1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found; `input-area-pressed` comes from the directive that observed it, and `owner-open` goes to its own popover.
4. Intercepted outputs: none found.
5. Undecided pairs: none missing, no `default:`, no optional field; finding 2 questions three decided cells.
6. Coordination outside a model: finding 1 (focus depends on the order of two sends); finding 3.
7. Ratchet: none found; the diff touches nothing under `tools/`, and no test or rule is weakened. I did not run the ratchet.
```

## An input inside the popup gets the focus, at `ecd8c608d`

Both are fixed.

```text
explicit-state: changes needed

By reading only; nothing was run.

**1. should fix (checklist 6): touch on the trigger still focuses the input.**
- Where: `libs/brain/autocomplete-next/src/lib/brn-autocomplete-trigger.ts:104-105`, `model/brn-autocomplete-steps.ts:201-204`; the new rule is `brn-autocomplete-store.ts:144`.
- Steps: input inside the popup, uncontrolled, tap the trigger. `trigger-press` mounts and renders the popup synchronously (`brn-popover-portal.ts`, `view.detectChanges()`), so the input is already registered. `trigger-pressed` then runs `focus-input`. After render, the focus mover sees focus `'inside'` and returns before asking `initialFocus`. `keepMounted` behaves the same.
- Wrong result: the input has focus and the keyboard can come up. Base UI skips this focus on touch (`ComboboxTrigger.tsx`, `onMouseDown`). The handoff line "on touch the popup itself" is untrue here.
- origin/main: same behaviour, and combobox shares the code path. The new touch rule does not fix it.
- Hidden state: which input pressed the trigger.
- Fix: put the press input on `trigger-pressed` and emit no `focus-input` for touch, with table columns for it. Add a touch spec, with and without `keepMounted`.

**2. note: tests miss the new rule.** `brn-autocomplete-group-press.spec.ts`
- "focuses and opens when … read-only" asserts only the listbox, not focus.
- The inner-group test starts with the input already focused, so it passes even if that press does nothing.
- No case for touch, `[open]`, `defaultOpen` or `keepMounted`.

**Checked, no finding**
- Mouse and keyboard: both focus paths reach the same input.
- Group press by touch: focuses the input, as Base UI does (`openMethod` is set only by the trigger).
- `[open]`/`defaultOpen`: focus the input, as Base UI does.
- Late input: focus goes to the popup and stays there, as in Base UI.
- Inline: the popover is suspended, so nothing takes focus.
- Closing: the final focus runs after `focus-input`, so the trigger gets it.
- Disabled press: closed, open and closing return the same state object. Inline returns an equal copy (`backInline`), harmless. Destroyed is unchanged.

**Checklist**
1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; 12 cells updated.
6. Coordination outside a model: finding 1.
7. Ratchet: no `tools/` change in the commit; ratchet not run, as instructed.
```

## A tap on the trigger, first version

Fixed: 1 to 4.

```text
**Verdict: `changes needed`** (one regression, finding 1; the rest is smaller). By the skill's own checklist: `explicit-state: pass`.

The core claim is right. Touch no longer sends `focus-input`, the engine picks the popup element for touch, and `tabindex="-1"` makes that `focus()` work. This matches Base UI. I read the code only and ran nothing.

## Findings

**1. Should fix before merge. A tap that opens a popup holding the input now marks the control touched and can validate it at once.**
- Where: `libs/brain/autocomplete-next/src/lib/brn-autocomplete-trigger.ts:97`. Verified by reading; the browser focusing the button on tap is the only assumption (Chrome on Android does, iOS Safari does not).
- Scenario: `<div brnField validationMode="onBlur" [validate]="...">` with a trigger outside the popup and the input inside it. The user taps the trigger for the first time.
  1. `mousedown` is no longer prevented, so the trigger gets real focus and the form control becomes `focused`.
  2. The popup opens and `popup.focus()` moves the focus into the portal, which is outside the host element.
  3. `BrnFormControlRegions._focusedOut` (`libs/brain/form-control-next/src/lib/brn-form-control-regions.ts`) sees a `relatedTarget` outside the host and sends `blurred`.
  4. `blurred()` (`libs/brain/form-control-next/src/lib/model/brn-form-control-steps.ts:133`) sets `touched: true` and reports the field blur.
- Result: `touched` is emitted, and a required field can turn red as its popup opens.
- Before the commit, `preventDefault` kept the focus off the trigger, so a first tap did not do this.
- Base UI guards this case: `ComboboxTrigger.tsx` `onBlur` returns early when the focus moves into the popup. Its test is "does not mark as touched when focus moves into the popup".
- Smallest fix: keep preventing the default when the input is in the popup: `if (this._cell.lastInput() !== 'touch' || this._store.inputInsidePopup()) event.preventDefault();`. The popup still gets the focus, and closing still returns it to the trigger explicitly.
- Add a test with real focus: call `trigger.focus()` in the spec's `pressed('touch')` when `mousedown` was not prevented, then expect no `touched`.
- Predates the commit: the same false "touched" already happens when the trigger has focus before opening (Tab then Enter, or reopening after a close). The full fix is for the control to know the popup is open, as `brn-select-store.ts` does with `control.popupChanged(...)`. The fix above does not cover that.

**2. Should fix, low. The popup can take the focus, but Base UI's matching redirect to the input is missing.**
- Where: `libs/brain/autocomplete-next/src/lib/brn-autocomplete-popup.ts:30`. The missing handler is verified; which screen readers trigger it is suspected.
- Base UI's `ComboboxPopup.tsx` `onFocus` sends the focus to the input when the popup or list receives it and the open was not by touch.
- Scenario: open with mouse or keyboard, then a screen reader or app code focuses the dialog element. The focus stays on the popup, and typing and arrow keys do nothing. Before the commit the popup could not take the focus at all.
- `brn-autocomplete-group-press.spec.ts:138-140` now asserts this difference: after a mouse open, `popup.focus()` stays on the popup.
- Smallest fix: a `popup-focused` event that carries the open input, answered with `focus-input` unless it is `touch`, plus its table columns. The group-press test then needs a touch open to put the focus on the popup. Otherwise, record it as a deliberate difference.

**3. Should fix, low. The new spec leaves out the second tap, focus return and assistive-technology clicks.**
- Where: `libs/brain/autocomplete-next/src/lib/brn-autocomplete-trigger-touch.spec.ts`.
- By reading, the second tap works: triggers count as inside the overlay, so moving the focus from popup to trigger does not cause a `focus-out` close followed by a reopen. No test holds that, and this commit is what makes the focus move there.
- Synthetic events never move the focus, so this spec cannot catch finding 1 or a close-then-reopen bug.
- Smallest fix: add three cases.
  - Tap, tap again: closed, with the focus on the trigger.
  - Tap, then Escape: the focus on the trigger.
  - A touch `pointerdown`, then a click with `detail: 0`: the input is focused.

**4. Note, suspected. The helm popup may show a browser focus outline.**
- `libs/helm/autocomplete-next/src/lib/hlm-autocomplete-content.ts` has no `outline-none`, while the popover and dialog helm content have it.
- After a plain tap the browser probably shows no ring. It may when a keyboard is in use or app code focuses the popup.
- Smallest fix: add `outline-none`.

## Checked, no problem found

- **Pen and mouse:** both still focus the input, as in Base UI, which excludes only `touch`.
- **Keyboard and assistive-technology clicks:** `detail === 0` becomes `keyboard` even after an earlier touch, so the input is focused. This predates the commit. Base UI sends no `focus-input` for a click without `mousedown`, so with the input beside the trigger ours differs there; that also predates it.
- **Input beside the trigger:** a tap leaves the focus on the trigger. It stays inside the host, so nothing is marked touched.
- **keepMounted:** no `focus-input` is sent, so the engine's initial focus reaches the popup.
- **Closing:** with the input in the popup the focus returns to the trigger; with the input beside it there is no final focus. Same as Base UI.
- **`tabindex="-1"` in both layouts:** Base UI does the same (`FOCUSABLE_POPUP_PROPS`). It adds no tab stop. A press inside the popup does not move the focus there, because its `mousedown` is prevented.
- **Arrow keys with the popup focused:** they do nothing, as in Base UI, whose key handler sits on the list.
- **Inline mode:** touch gives no focus command, as in Base UI.
- **Table cells:** I compared all 38 `trigger-pressed/touch` cells with their mouse cells by script. Each has the same state and only lacks `focus input`.

**Can the tests fail?**
- Without `tabindex`, both in-popup touch tests fail. Without the model change, the `keepMounted=true` one fails.
- The outside-touch test fails without either the model change or the `mousedown` change.
- The mouse and pen tests also pass on the old code; they are regression guards.
- The changed group-press test is stronger than before, because the focus now really leaves the input first.

## Predates the commit

- `combobox-next` has the same touch gap; trace `cbx-251` is still open.
- The autocomplete popup has no Tab handling like combobox's `onKeyDown`, so Shift+Tab from inside does not return to the trigger.

## Explicit-state checklist

1. Stored state outside the model: none found. `lastInput` is existing state of the trigger cell's model.
2. Re-derived modes: none found.
3. Untrue events: none found. `trigger-pressed` carries the observed input.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. A touch column was added to every table; there is no new event type, no `default:` and no optional field.
6. Coordination outside a model: none found.
7. Ratchet: none found. The commit touches no baseline, allowlist or lint disable.
```

## The whole press unit, at `65a66f02f`

Fixed: 1 to 5. 6 is a recorded difference.

```text
`changes needed`

explicit-state: changes needed (finding 5, `should fix`; it is the same line as finding 2)

Reviewed: `git diff origin/main...HEAD -- libs apps tools` at 65a66f02f. The diff touches nothing under `apps` or `tools`. I read code only and ran nothing.

## Findings

**1. Blocker: Tab can be trapped in the popup when the list scrolls**
- **Where:** `libs/brain/autocomplete-next/src/lib/brn-autocomplete-popup.ts:59-63`, together with the list host at `:75-84`, which has no `tabindex`.
- **Cause:** Base UI's list has `tabIndex: -1` (`ComboboxList.tsx:68`), and that is what makes its `onFocus` hand-off safe. This diff copies the hand-off but not the `tabindex`.
- **Scenario:**
  1. Use helm with the input inside the popup, opened with the mouse or keyboard, and enough items to overflow. The list has `overflow-y-auto` and a `max-h`.
  2. Items have `tabindex="-1"`, so Firefox and current Chrome make the scrolling list itself a Tab stop.
  3. Press Tab in the input. The list gets the focus, `popup-focused` fires, and the focus goes back to the input. Every further Tab does the same.
- **Before the diff:** the list took the focus and the next Tab left it. Forward Tab now has no way out; Escape and Shift+Tab still work.
- **Verified by reading:**
  - The list has no `tabindex`, and the hand-off fires for the list itself.
  - Nothing intercepts Tab here. `brnFilterKeyAction` ignores it, and `BrnAutocompletePopup` has no Tab handler, unlike `BrnComboboxPopup.onKeyDown`.
- **Not run:** the scroller becoming a Tab stop is browser behaviour I know, not something I tested.
- **Fix:** add `tabindex: '-1'` to the `BrnAutocompleteList` host. Add a browser test with an overflowing list, the input and a button after it, then Tab.

**2. Should fix: the hand-off takes the focus from any listbox in the popup, not only our own**
- **Where:** `brn-autocomplete-popup.ts:60`, `event.target.closest('[role="listbox"]')`.
- **Scenario:** the popup also holds an app's own `<ul role="listbox" tabindex="0">` (a category picker, say) or a nested inline autocomplete. Tab to it or focus it by code, and the focus jumps to our input. That listbox cannot be used by keyboard unless the popup was opened by a tap.
- **Also:** `closest` does not stop at the popup. If the portal container sits inside a listbox, every focusable element in the popup matches.
- **Base UI:** it checks `contains(store.state.listElement, target)`, so only its own list.
- **Fix:** compare with our own list element. The store already looks it up by id in `_target.list` (`brn-autocomplete-store.ts:~78`). Test that an app button and an app listbox in the popup keep the focus.
- Verified by reading.

**3. Should fix: "a tap does not mark the control as touched" is only true for the first tap**
- **Scenario:** input inside the popup. Tap the trigger, press Escape (the focus returns to the trigger), tap again without choosing anything. `(touched)` fires on the second tap.
- **Path:**
  1. The returned focus sets the form control to `focused`.
  2. The second tap focuses the popup, which is portaled outside the host.
  3. `BrnFormControlRegions._focusedOut` (`form-control-next/src/lib/brn-form-control-regions.ts`) sees a `relatedTarget` outside the host and all registered regions, and sends `blurred`.
  4. `blurred()` in `brn-form-control-steps.ts:~133` sets `touched: true`. Its `popup === 'open'` guard does not help, because only select calls `popupChanged`.
- **Same result:** Tab to the trigger, then tap it, or open it with Enter or the mouse.
- **Base UI:** the trigger's `onBlur` returns early when the focus moves into the positioner (`ComboboxTrigger.tsx`, `onBlur`).
- **Why the test passes:** `brn-autocomplete-trigger-touch.spec.ts`, "does not mark the control as touched…", starts with nothing focused. It does catch a missing `preventDefault`, but not this case.
- **Fix:** register the popup as a focus region, `control.focusRegions.register(popupElement)`, and release it on destroy. A real departure from the popup then also counts as touched. Otherwise narrow the claim. Add the second-tap and focused-trigger cases to the test.
- **Origin:** the missing region predates the diff. The claim is new. Verified by reading.

**4. Should fix: missing tests**
- "However the popup opens" is tested only for a trigger press and a group press. `defaultOpen` and an app-controlled `open` are not tested, although `initialFocus` now moves the focus there too.
- No test covers the hand-off with the input beside the trigger, or a focused list item after a tap (only the popup element is tested after a tap).
- Findings 1 and 2 have no test that would turn red.

**5. Should fix (explicit-state item 1, state read back from the DOM):** `closest('[role="listbox"]')` decides behaviour from a DOM attribute. The explicit form is the identity of our own list. Fixing finding 2 fixes this.

**6. Note: `brn-autocomplete-trigger.ts:97` differs from Base UI**
- With the input inside the popup, the mousedown default is always prevented. Base UI never prevents it there.
- The result is harmless: the popup or the input takes the focus, and closing by trigger returns it to the trigger.
- Record it as a justified difference.

## Checked and sound (by reading)

- **Focus loops:** none by code. Focusing the input does not match the hand-off condition, and focusing an already focused input fires no event. The only cycle is the user-driven one in finding 1.
- **Tap:** the popup itself gets the focus, because `popupElement` returns the content for a touch source. `trigger-pressed` and `popup-focused` send no command for touch. A screen reader click (`detail === 0`) counts as keyboard.
- **Tap on the group padding:** this focuses the input, so the phone keyboard comes up. Base UI does the same, since `handleInputPress` focuses it explicitly.
- **Group press:**
  - The target check, disabled, read-only and `openOnInputClick` match `handleInputPress.ts`.
  - With the input inside a closed popup, `focus-input` does nothing and `initialFocus` focuses it after opening.
  - On close, the focus returns to what was focused before, or to the first trigger.
- **Disabled:** a group press keeps a pending submit, pick or arrow opening. `popup-focused` on a disabled input does nothing.
- **Inline:** the group press focuses only, and the open request is dropped.
- **keepMounted:** both values are tested for the tap, mouse and pen cases.
- **Transition table:** all rows have the new columns, and the cells I compared with `update` are right. No `default:` was added.
- **Can the tests fail:** the group-press, tap, mouse/pen and hand-off tests would fail without their production lines.
- **Helm:** `outline-none` on the content is reasonable now that the popup can hold the focus.

## Explicit-state checklist

1. Stored state outside the model: finding 5; otherwise none found.
2. Re-derived modes: none found.
3. Untrue events: none found. `input-area-pressed`, `popup-focused` and `trigger-pressed` come from the directive that saw them, and `owner-open` goes to its own popover.
4. Intercepted outputs: none found.
5. Undecided pairs: none found.
6. Coordination outside a model: none found.
7. Ratchet: none found. Nothing under `tools/` changed; I did not run the ratchet.

## Predates the diff

- The list has no `tabindex`. This was harmless until the hand-off made it a trap (finding 1).
- The popup is not a focus region of the form control (finding 3).
- When the DOM of one autocomplete's group contains another's, a press on the inner group also reaches the outer one. Only the shared helper and the Base UI behaviour are old; for autocomplete this comes with the diff, and the handoff file records it as a known limit.
```

## The whole press unit again, at `343bbac62`

Fixed: 1 and 2. 3 and 5 are recorded. 4, 6 and 7 are open.

```text
`pass` (with open notes; nothing blocks the merge, but I would fix 1 to 3 here because they contradict the unit's own claims)

explicit-state checklist: pass

Reviewed `git diff origin/main...HEAD -- libs apps tools` at 343bbac62. I only read code and ran nothing. The diff touches nothing under `apps` or `tools`.

## Findings

**1. Should fix, low: swapping the input inside the popup drops the popup's focus region**
- **Where:** `libs/brain/autocomplete-next/src/lib/brn-autocomplete-input.ts:134-137`, with `libs/brain/core/pure/src/registrations.ts` (`unregistered` filters out every equal item).
- **Cause:** each input registers the same popup element. If the new input is created before the old one is destroyed, the old one's cleanup also removes the new one's entry. The popover's trigger map does guard this overlap by identity (`brn-popover-handle.ts:109-119`); the focus region does not.
- **Scenario:**
  1. The popup holds `@if (compact()) { <input A> } @if (!compact()) { <input B> }`, and `compact` turns true. The first block creates A before the second destroys B. A re-keyed `@for` does the same (Angular's `reconcile` creates before it destroys).
  2. From then on, Tab to the trigger and press Enter. `(touched)` fires and `validationMode="onBlur"` validates as the popup opens. Tab from the input to an app button in the popup does it too.
- **Not affected:** `@if / @else` removes first, then creates.
- **Smallest fix:** let `unregistered` remove one entry, not all equal ones, and add a row for an item registered twice. Its other user is `date-picker-next`.
- Verified by reading.

**2. Should fix, low: a popup whose input is not there yet is no focus region**
- **Where:** same lines. The region exists only while an input exists.
- **Scenario:** the input stands behind `@if (loaded())` or `@defer` in the popup. Tab to the trigger, press Enter. `initialFocus` finds no input, so the popup takes the focus. The control goes trigger to popup, which marks it touched and validates it.
- **Base UI:** `ComboboxTrigger.tsx` `onBlur` checks the positioner, whether or not there is an input. Its test "does not mark as touched when focus moves into the popup" (`ComboboxRoot.test.tsx:13597`) uses a popup without an input.
- **Smallest fix:** register the region in `BrnAutocompletePopup`, which owns the element and lives exactly as long. This also fixes finding 1.
- **Trade-off:** with the input beside the popup, moving from the input to an app button in the popup would then no longer count as touched. Base UI does count it. Record that, or record the late input as a limit.
- Verified by reading.

**3. Should fix or record, low: "Tab can always leave" is not true for a Tab stop inside our own list**
- **Where:** `libs/brain/autocomplete-next/src/lib/brn-autocomplete-popup.ts:108-110`. The handler takes every `focusin` in the list.
- **Scenario:**
  1. The list holds something tabbable: a "load more" button, a link inside an item, or a scrolling wrapper that the browser makes a Tab stop.
  2. Open with the mouse or keyboard and press Tab in the input. The inner element gets the focus, the list hands it back to the input, and the next Tab does the same.
  3. Forward Tab cannot pass, and the button cannot be used by keyboard. Shift+Tab and Escape still work.
- **Origin:** on main these elements could be reached. Base UI has the same trap (`ComboboxPopup.tsx`, `contains(listElement, target)`), so by the repo's rule this can stand.
- **Smallest fix:** correct the claim and record the limit. To fix it, hand on only when the target is the list or an item, and record that difference.
- Verified by reading. The scrolling wrapper becoming a Tab stop is browser behaviour I did not test.

**4. Note: a portal container inside the autocomplete reports each blur twice**
- **Where:** `libs/brain/form-control-next/src/lib/brn-form-control-regions.ts` (`_listen` and `hostFocusedOut`).
- **Scenario:** `brnAutocompletePortalContainer` points to an element inside `[brnAutocomplete]`. When the focus leaves the popup, the region listener and then the bubbled host listener each send `blurred`. The first marks touched and reports the field blur. The second still sends `report-field-blurred` (`brn-form-control-steps.ts:137-140`), so an `onBlur` validator runs twice. `(touched)` fires once.
- **Origin:** the double path is old; this diff makes autocomplete reach it.
- **Smallest fix:** in the `host` scope, ignore a region's `focusin` and `focusout` when the host contains the region. Check at event time, because the element may not be connected when it registers.
- Verified by reading.

**5. Note: differences from Base UI on touched are not recorded as differences**
- Base UI's `ComboboxInput.tsx` `onBlur` always marks touched and validates. So in Base UI, Escape from the input in the popup, or Tab to an app button in the popup, already counts. Here it counts only when the focus leaves both parts.
- I think ours is better, but the handoff lists it as behaviour and not as a "Recorded difference".

**6. Note: test gaps**
- No test covers `validationMode="onBlur"` with the input in the popup. The new tests count `(touched)` only.
- No test covers a swapped, late or removed input, or Tab out of the popup marking the control touched.
- The region tests with `keepMounted` never check that leaving marks the control touched.

**7. Note, suspected: closing a read-only popup may drop the focus**
- With the input inside the popup and `readOnly`, a press on the group opens it, as in Base UI. Our trigger is natively disabled when read-only (`brn-autocomplete-trigger.ts:72`), so on Escape it cannot take the focus back.
- The focus probably ends on `body`, and Chromium may then mark the control touched. The disabled trigger predates the diff; opening this way is new. The read-only test never closes the popup.

## Checked and sound, by reading

- **Focus loops:** none by code. Focusing the input matches neither handler: the popup checks for itself as the target, and the input is not in the list.
- **Tap:** no `focus-input` from `trigger-pressed` or `popup-focused`, and the engine picks the popup. The touch gesture is also kept when `open` is controlled, because the requested owner is settled.
- **Disabled:** a group press is handled and changes no state. `popup-focused` on a disabled input does nothing.
- **Inline:** a list outside a popup gets no element from the token, so an item keeps its focus. The open request of a group press is dropped.
- **Nested autocomplete:** each root resets the token to `null`, so an inline one inside another's popup does not register that popup or hand its focus on.
- **Closing:** Escape or a pick moves the focus from the popup to the trigger, which stays inside the control. A press outside marks it touched, and a test holds that.
- **Group press:** the target check, disabled, read-only and `openOnInputClick` match `handleInputPress.ts`.
- **Transition table:** the new columns are in all changed table files. The cells I compared with `update` are right (closed, in-popup, inline, open, submit, closing).
- **Helm:** the list and popup are host directives, so they get the new behaviour. `outline-none` fits a popup that can hold the focus.
- **Can the new tests fail:** yes. Without the list's `tabindex` the Tab test should fail in current Chromium. Without the region the touched tests fail. Without the popup check the inline test fails. Without the own-list limit the `own-list` cases fail.

## Explicit-state checklist

1. Stored state outside the model: none found. The earlier `closest('[role="listbox"]')` is gone.
2. Re-derived modes: none found.
3. Untrue events: none found. Each is sent by the directive that saw it, to its own popover.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. No `default:` and no optional state field was added; `BrnAutocompleteOutsideEvent` stays `never`.
6. Coordination outside a model: none found.
7. Ratchet: none found. No change under `tools/`; I did not run the ratchet.

## Predates the diff

- `unregistered` removes all equal items (behind finding 1), and the host scope hears a region inside the host twice (finding 4).
- The autocomplete popup has no Tab handler like combobox's `onKeyDown`. Tab past its last element follows the DOM order at the end of `body`, not the element after the trigger.
- The trigger is natively disabled when read-only.
- `combobox-next` has neither the focus hand-off nor `tabindex="-1"` on its popup and list.
```

## The popup as a focus region, at `4182d6ed7`

Pass. The notes are listed as open in `helper31-autocomplete.md`.

```text
`pass` (open notes; nothing must be fixed before merge)

explicit-state: every checklist item is "none found" for this diff.

Reviewed `git diff 343bbac62...HEAD -- libs` by reading only; I ran nothing. Statements about what a browser does when a focused element is removed are from general knowledge and marked "suspected".

## Findings

**1. Should fix or record, low (new for an input beside the popup): the control can stay "focused" and never become touched when the popup unmounts while it holds the focus**
- **Where:** `libs/brain/autocomplete-next/src/lib/brn-autocomplete-popup.ts:54`, together with `libs/brain/form-control-next/src/lib/model/brn-form-control-region-focus.ts:44-48`. In `host` scope, `region-removed` on a held region returns no command.
- **Scenario:**
  1. The input is beside the popup. The focus goes from the input to an app button or text field in the popup, then Escape is pressed.
  2. `finalFocus` is `none` for this placement (`brn-autocomplete-store.ts`, `behavior.use`), so nothing moves the focus before the popup is removed.
  3. If the browser fires no `focusout` for a removed element, no `blurred` is sent. The field keeps `data-focused`, `(touched)` does not fire, and `validationMode="onBlur"` does not validate until the next focus and blur.
- **Before the diff:** `blurred` was sent as soon as the focus went from the input into the popup.
- **Verified:** the code path. **Suspected:** Firefox and Safari fire no `focusout` on removal. Chromium does, and Angular removes the DOM before `ngOnDestroy`, so the listener still hears it there and the control is touched.
- **Smallest fix:** record it as a limit next to the recorded difference in the handoff file. The real fix belongs in `form-control-next`: `region-removed` on a held region also returns `lose-focus` in `host` scope. That clears "focused" but does not mark touched.
- The same gap predates the diff for an input inside the popup when the trigger cannot take the focus back, for example read-only, where it is natively disabled.

**2. Note: the commit claims slightly too much about a swapped input**
- **Where:** `brn-autocomplete-popup-focus.spec.ts:210-223`. The test moves the focus to the trigger before it swaps the inputs.
- **Scenario:** the user is typing in the input inside the popup and the app swaps it. The removed input fires `focusout` with `relatedTarget: null`. `brnFocusStaysInside` is then false for every region (`brn-form-control-regions.ts:139-143`), so the control is touched and an `onBlur` field validates. The popover then puts the focus back into the popup.
- **Verified:** the code path for a null `relatedTarget`. **Suspected:** the browser event (Chromium). Behaviour is unchanged by the diff.
- **Smallest fix:** limit the claim to "an input swapped while it does not hold the focus".

**3. Note: a blur is reported twice when the portal container is inside the autocomplete; the diff widens this**
- **Where:** `brn-form-control-regions.ts` (`_listen` and `hostFocusedOut`). Both the region listener and the host listener hear the event.
- **Effect:** `(touched)` fires once, but the second `blurred` still returns `report-field-blurred` (`brn-form-control-steps.ts:137-140`), so an `onBlur` validator runs twice.
- **New here:** an input beside the popup, and a popup without an input, now reach this too. The double path itself predates the diff and was already open.
- **Smallest fix:** in `host` scope, ignore a region's event when the host contains the region, checked at event time.
- Verified by reading.

**4. Note: test gaps**
- The recorded difference (input beside the popup, focus goes into the popup, not touched) has no test. `BesideHost` does not count `(touched)`.
- No test covers `validationMode="onBlur"` with the focus passing through the popup.
- No test covers the popup being unmounted while it holds the focus.

**5. Note, suspected: removing `outline-none` may show a browser outline on the popup**
- **Where:** `libs/helm/autocomplete-next/src/lib/hlm-autocomplete-content.ts:21`.
- The popup has `tabindex="-1"` and takes the focus itself after a tap, or when it has no input. If the browser matches `:focus-visible` there, it draws an outline around the popup. The keyboard case without an input is the most likely one.
- `HlmComboboxContent` has no outline class either, so this is consistent. A look in the browser is enough.

## The cases you asked about (verified by reading)

- **Destroy order:** sound. `_leaveControl()` removes the listeners first, then sends `unregistered` and `region-removed` to the regions' own programs, which are never disposed. In `host` scope neither runs a command, so nothing is emitted. When the whole root goes, the control's program is `destroyed` and ignores a late `blurred`.
- **Outside press:** the focus leaves both parts, so the control is touched once. An existing test covers it.
- **Escape and item pick, input in the popup:** the focus moves to the trigger inside the host, so the control is not touched. It is touched when the focus later leaves.
- **Escape, input beside the popup:** the focus normally stays in the input, so nothing changes. The exception is finding 1.
- **keepMounted:** one registration for the popup's whole life, so closing and reopening adds or loses nothing. If the popup is hidden while it holds the focus with the input beside it, finding 1 may apply (suspected).
- **Inline without a popup:** no region is registered, and only the host counts. Unchanged.
- **Nested autocomplete:** the popup injects the nearest store, so it registers with its own control only. The root still resets the token to `null`.
- **`validationMode="onBlur"`:** validates when the focus leaves the trigger, input and popup together, apart from findings 1 to 3.
- **Token change from element to `true`:** both readers only compare with `null`. It now matches `BRN_COMBOBOX_IN_POPUP`.
- **New tests:** both should fail on the old code. With no input there was no region, and the old input's cleanup removed the new input's region.

## Against Base UI

- `ComboboxTrigger.tsx` `onBlur` ignores a move into the positioner whether or not there is an input. The diff now matches that.
- `ComboboxInput.tsx` `onBlur` always marks touched. For an input beside the popup the old code matched this and the new code does not. It is recorded in `.agents/handoff/helper31-autocomplete.md`.

## Explicit-state checklist

1. Stored state outside the model: none found. `_leaveControl` is a readonly cleanup function.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. There is no new state or event.
6. Coordination outside a model: none found.
7. Ratchet: none found. The diff changes nothing under `tools/`; I did not run the ratchet.

## Predates the diff

- `host` scope gives no command for a held region that is removed (behind finding 1).
- Touched when the focused input itself is removed (finding 2).
- The double blur path (finding 3).
- `combobox-next` does not register its popup as a region at all.
```

## The list keys of 1.x, at `e862f1284`

Fixed: 1 to 6. Left as they are: 7 and 8, which follow 1.x and Base UI.

```text
**Verdict: changes needed**
explicit-state: pass (no hidden state, no blocker under the skill)

The behaviour is right. What needs fixing is one stale snapshot that will fail CI, three migration rows that are now false, and some tests that cannot fail for what they claim. I ran no test, build or lint; everything below is from reading unless marked "suspected".

## Findings

**1. Blocker (CI): the API snapshot was not updated.**
- Where: `libs/tools/src/executors/docs/generate-ui-docs/__snapshots__/executor.spec.ts.snap:2095` (`BrnAutocomplete`) and `:2484` (`HlmAutocomplete`).
- Both blocks go from `loopFocus` straight to `openOnInputClick`, without `skipDisabledItems` or `jumpKeys`.
- Scenario: the `test` target in `libs/tools/project.json` depends on `generate-ui-docs`. Fresh metadata will contain the two inputs, so `produces stable output` fails. The combobox commit `9dd050c51` updated this same file (+20 lines). The `dist` metadata on disk is older than this commit, so a run that reuses it would pass wrongly.
- Fix: regenerate the docs metadata, then update the snapshot. Expect two entries in each of the two blocks.

**2. Should fix: three migration rows now contradict the two edited ones.**
- Where: `libs/cli/src/generators/healthcheck/migrations/autocomplete-1x.json:201`, `:211`, `:221` (`sym-config-type`, `sym-provide-config`, `sym-inject-config`), and the same text in `migrating-to-2.data.ts:439`, `:449`, `:459`.
- They still say "the 2.0 config holds only announceEqualValue". This commit makes that false.
- Scenario: a reader is told in `home-end-page-keys` to set `jumpKeys` in `provideBrnAutocompleteConfig`, and in `sym-provide-config` that the config has no such key.
- Fix: "the 2.0 config holds announceEqualValue, skipDisabledItems and jumpKeys", in both files.

**3. Should fix: the `key-pressed/skip-disabled` column cannot detect that the option is ignored.**
- Where: `libs/brain/autocomplete-next/src/lib/model/brn-autocomplete-table-columns.test.ts:98`.
- I compared this column with plain `key-pressed` by script: all 38 cells are identical. The only disabled entry is the last one (`d`), and no start row puts ArrowDown next to it.
- Scenario: hard-code `skipDisabled: false` in `brn-autocomplete-move.ts:47` and the whole table stays green. Only the browser spec notices.
- Fix: make the column `press('ArrowUp')` with `skipDisabledItems: true`. From no highlight it must give `b@1`, where `key-pressed/up` gives `d@2`.
- `jump-end` does use skipping properly (`b@1`).
- The combobox column uses the same event. I did not compare its cells.

**4. Should fix: nothing tests `jumpKeys` with IME composition or modifier keys.**
- Where: `brn-autocomplete-input.ts:225` (`press.composing ? null : ...`) and the guard one line above.
- Scenario A: drop the composing check. Home during composition in an open list then moves the highlight, and no test fails.
- Scenario B: move the jump above the modifier guard. Shift+Home then moves the highlight instead of selecting text, and no test fails.
- The code is right in both cases today.
- Fix: two columns, `press('Home', ['Shift'])` and `press('Home', [], true)`, each with `jumpKeys: true`.

**5. Minor: three browser tests claim more than they check.** All in `brn-autocomplete-1x-keys.spec.ts`; the combobox spec has the same shape.
- `:76` "moves the caret with Home and End": it never presses Home, never reads the caret, and the input is empty. It can fail on the highlight only. Fix: type text and assert `selectionStart`, or rename it.
- `:108` "leaves Home and End to the caret while the popup is closed": it never presses End and never checks its setup. If the second Escape found the popup already closed, it would clear the text and `selectionStart` would be 0 anyway (suspected, not observed). Fix: before Home, assert the value is `abc`, the caret is at 2 and the list is closed.
- `:94` "jumps to the nearest enabled item": `item 10` is disabled but never a target, because PageDown from `item 1` aims at `item 11`. Fix: disable `item 11` and expect `item 10`. The shared function has its own tests for this in `libs/brain/core/pure/src/list-highlight.spec.ts`.

**6. Minor, owner's decision: helm differs from combobox.**
- Where: `libs/helm/autocomplete-next/src/lib/hlm-autocomplete.token.ts:5`.
- `HlmAutocompleteConfig` is only `Partial<BrnPopoverConfig>`, so `provideHlmAutocompleteConfig({ jumpKeys: true })` is a type error. `provideHlmComboboxConfig` accepts both keys.
- The gap predates the commit (`announceEqualValue` is missing there too), but it weakens "same names and rules as combobox". The migration note names only the brain function, so it is accurate.
- Fix: split the helm config as `hlm-combobox.token.ts` does, or record the difference.

**7. Note: Home and End do nothing when the open list is empty.**
- Where: `brn-autocomplete-move.ts:69-81`.
- Scenario: `jumpKeys` on, the user types text that matches nothing, the popup stays open on its empty message. Home is prevented, there is nothing to highlight, and the caret stays put.
- 1.x (the CDK key manager) and combobox-next do the same, so this is faithful. No change needed unless the owner wants the caret to move there.

**8. Note, predates the commit: Home and End during composition.**
- autocomplete-next moves the caret; combobox-next ignores the key. Base UI handles Home and End before its composition check, so autocomplete matches Base UI here.

## Edge cases read and found right

- **All options disabled:** with `skipDisabledItems`, arrows and jumps give no highlight. 1.x would leave an existing highlight in place; the difference is negligible.
- **Fewer than ten options:** page keys clamp to the ends.
- **Filtered lists:** movement uses the rendered entries only.
- **Loop on and off:** skipping respects both. With loop on and `autoHighlight` off, an arrow past the end still clears the highlight first, as the `arrows-past-the-ends` row says.
- **Opening and auto highlight:** both already start on an enabled option, with or without the new input.
- **Read-only:** jumps work, as arrows do, and complete no text.
- **Disabled, or any modifier key:** nothing happens.
- **Closed and closing popup:** Home and End go to the caret, page keys do nothing.
- **Inline lists:** they use the open path, so `jumpKeys` applies all the time.
- **Grid layouts:** not supported by autocomplete-next.
- **Compared with combobox-next:** input names, defaults, the `undefined` fallback to the config, page size and order of checks match. Finding 6 is the one difference in the options.
- **Helm root:** exposes both inputs.
- **The two edited migration rows:** correct, and identical in both files.

## Explicit-state checklist

1. Stored state outside the model: none found. Both options are read into the context for each event.
2. Re-derived modes: none found.
3. Untrue events: none found. No new event.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. No new state kind or event type, and every row has the six new columns. `jumpDistance` switches over a raw key string, not a kind or type; combobox uses a closed key union there.
6. Coordination outside a model: none found.
7. Ratchet: none found. The commit touches no baseline, allowlist or lint rule. I did not run the ratchet report.
```

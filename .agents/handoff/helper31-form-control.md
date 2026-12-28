# Handoff: form-control-next options (branch `claude/helper31-form-control`)

Two options, both off for every library today.

## `equalProposal: 'reported'`, or a signal

- `'reported'`: an equal proposal runs the form's change listener and settles as `equal`. Nothing is announced or emitted, and the control is not touched.
- The option also takes a signal. It is read with every event, and a queued proposal gets the answer at its turn.
- First user: autocomplete, for 1.x's silent equal value.

## A change the owner has not answered

The owner `input` carries `answer`: `settled`, or `awaited` with the `id` and the `value` of the emitted change. It starts when a controlled value still has the old value after a change. It ends when the owner gives a value, or with `owner-render-passed` after one render, because a parent that refuses a change sends nothing. Only the runner that executed `await-owner-render` sends that event, with the id of the change it waited for; a late one for an older change is ignored. No other owner can wait, because the other owners take the change themselves.

`'reported'` and `'refused'` compare a proposal with the awaited value. A way back is emitted, and the same change is not emitted twice.

A governed control (a checkbox in a group, a toggle in a toggle group) never waits: it compares with the value its governor gives. The control of the group keeps the answer, because only the group knows its whole value.

**Limits for controlled inputs.**

- Apply a change before the next render. A parent that applies it later, for example after a request, still gives the old value: a proposal back to that value in the meantime counts as equal and is not emitted. The test "compares with the old value when the parent applies a change after the render" shows it.
- The control does not see a parent that applies `b` and goes back to `a` by itself, all before one render. A second `b` in that time counts as repeated and is not emitted.

- A listener that runs a full application tick before it applies the change (`appRef.tick()`, then `value.set(...)`) ends the wait too early, because a render did pass. A way back before the next render is then not emitted.

**Open.** Many controls compare with, or build on, the rendered value before they propose: slider, input-otp, pagination, calendar, the groups, the clear, Escape and item press of autocomplete, and the toggle of a checkbox, switch or toggle. Two members changed before one render lose the first change (a spec of the checkbox group is named "known gap"), and a way back is not proposed there. The plan is to expose the latest value on `BrnFormControlRef`.

Autocomplete stays in `typing: 'typed'` after a typed change that the parent does not answer with a new value (it refuses, or the user typed the way back before the render). A later value of the parent then counts as typed. The plan is an event after the owner's render.

## The value a multiple control starts with

- A select, combobox, calendar and date picker for several choices starts with `[]`, as in Base UI (`SelectRoot.tsx:126`,
  `AriaCombobox.tsx:310`). Before, it started with `null` and ended with `[]` after the last choice was taken away, so a
  field without a form stayed dirty.
- `start` in the form control options says what to use instead of `empty`. The model reads it with `initialised`
  (`brnStartValue`), before the field hears of the control. `brnMultipleStart(multiple)` is the helper for a mode.
- It counts only when nobody gave a value. A `[value]` and a value that a form or `ngModel` writes stay as they are, `null`
  included. A `[defaultValue]` of `null` counts as no value, as in Base UI.
- `null` and `[]` both mean that nothing is chosen. The field knows that itself, for one question only, "is it
  dirty?": `brnFieldIsInitial` in field-next calls them equal, and nothing else (`undefined`, `''`, `0` and an
  empty object differ; see its README). "Did the value change?" stays `brnFieldValuesEqual`, where they differ, so a
  validator runs again when `null` turns into `[]`. The form control gives
  the field the value as it is, so a validator of the field gets what `value()` says, as in Base UI. An earlier version
  translated the value for the field. That gave a validator `[]` for a bound `null`, and it compared with the empty value of
  the old mode after a mode change.
- In the form control itself, `dirty`, `valueGiven` and `filled` compare through `brnEmptyAsStart`.
- A mode that changes later is an event of the model, `start-changed`: a start value that is still unused is replaced by the
  one of the new mode. The library sends it with `startChanged()`, which gives back the value for the new mode. It must
  take that and not read `value()`: a mode changed in a `valueChangeDetails` or `touched` handler lets the event wait until
  the handler is done. The unused list is one frozen array, told apart by identity, so an item whose value is an empty
  list is left alone.
- Different from Base UI, each with a test that says so in its title:
  - over a bound `null`, a choice that is made and taken away leaves the field clean. Base UI compares `[]` with `null`;
  - a single select with an item whose value is `[]`: picking it from `null` leaves the field clean.
- Limit, as on main: a list that the user picked and emptied is not an unused start. When the control turns into a single
  one after it, the value stays `[]`, and a single select shows and submits it as `[]`. New is only that the field is clean
  then, while the control is dirty.
- Limit: a mode change that turns an unused `null` into `[]`, or back, is not told to the field. If the field already shows
  a verdict for the old empty value, it stays until the next blur, submit, `validate()` or value. Telling it would make an
  untouched field validate in `onChange` mode.
- A bound value that turns from `undefined` into `null` is a change from `[]` to `null`, so a field in `onChange` mode
  validates, as in Base UI. On main nothing changed there. Has a test.
- Limit: in `onBlur` mode, a `touched` handler that sets the value back to the very one the field started with is not
  validated (`brn-field-control-steps.ts:224`, the same line as on main). It is Base UI's own rule (`useFieldControl.ts:186`,
  a reset), and its test `fld-11` needs it. Has a test with "limit" in its title. New is only the way through `undefined`, because
  the field starts with `[]` then.
- `required` counts as missing once the value moved away from the first one by the strict comparison, not by dirty. So a
  required control whose bound `null` turns into `[]` is missing in a clean field, as on main and in Base UI.
- Limit: `setValue(null)` on an untouched control counts as "nobody gave a value". When the mode changes twice after it,
  the value is `[]`.
- Different from 1.x: `value()` of an untouched multiple select or combobox was `null` there, checked by a run. The date
  picker was `null` and the calendar `undefined`, by reading.
- A date range is left alone: an empty range stays `null`.

## The outcome of a proposal

`settle` gets a `BrnFormControlOutcome`, not a boolean:

- `emitted`: the change was emitted.
- `repeated`: the owner has not answered the same change yet. Nothing was emitted.
- `equal`: the control already has the value. Nothing was emitted; with `'reported'` the form was told.
- `refused`: disabled, read-only, vetoed or canceled. A group also answers `refused` to a queued member whose value it already has, and a toggle group that may not be empty when its last item is switched off.

`valueChangeDetails` announces a change before the outcome is known, so that a listener can cancel it. A grouped member and the slider announce a change there that then turns out to be `repeated`; `valueChange` stays silent.

A governor answers its member with the same outcome. The member emits only on `emitted`, so a member and its group emit together, as in Base UI, where one click calls both handlers (`CheckboxRoot.tsx:228` and `:247`). The slider commits only on `emitted`. `brnFormControlTaken` is true for `emitted` and `repeated`, for a control that only needs to know whether the change is with the owner (autocomplete, combobox, input-otp).

## `focusScope: 'registered'`

- Only the elements given to `focusRegions.register(element)` count as the control. Focus that moves from one of them to another child of the host blurs the field. `'host'` is the default.
- Do not nest registered elements: the outer one is remembered as the holder of the focus, so unregistering it loses the focus of the inner one.
- A registration must be stable: register an element once, for as long as it is part of the control. The control remembers which registered element holds the focus, from its `focusin`. Unregistering and registering a focused element loses the focus until the next `focusin`; a test shows it.
- With nothing registered after the first render the control warns in development. It does not throw, because parts may render later.
- The host decides (helper36, pull request 240): the control listens on its host only and looks up the registered element
  that holds the target. So Angular can replay a focus that came before hydration. An element outside the host throws,
  or is never heard when it was not connected yet as it registered. An element inside a shadow root is not found either.
- First user: the slider thumbs, `sld-177`, done in the same pull request.

## The last review, unedited

Paths: an absolute checkout prefix was removed from the review texts; nothing else was edited. This holds for every
review in this file.

A fresh agent read b61c5dc2a. After it: finding 1 is fixed with a spec, 3 and 4 are written down above, as is 5, and 2 is on the list for autocomplete. 6 stays: a `switch` over a union with one member is an unnecessary condition for lint.

A second reader of that fix found no reason to hold it, and one older problem: when `settle` throws while another proposal is queued, `brnProgram` drops the rest of the commands and the queued change stays `announcing`. Main has it too.

```text
explicit-state: changes needed

There are no blockers. I found two "should fix" items and four notes introduced by the branch, plus limits that were already on origin/main. This was a reading review only: no test, build, lint or ratchet run, and no file changed. HEAD is b61c5dc2a. `HEAD..origin/main` is empty, so the comparison is against current main.

## Introduced by the branch

### 1. Should fix: a throw while a change is being emitted leaves the control waiting for good
**Where:** `libs/brain/form-control-next/src/lib/model/brn-form-control-changes.ts:201-207`, with `model/brn-form-control-owner-answer.ts:51-54` (checklist items 1 and 5)

**Hidden state:** "the owner's answer is awaited, but nobody will report the render".

**Steps**
1. The owner is `input`, value `a`, `equalProposal: 'refused'`.
2. `propose('b', …, settle)` is announced. `brnProgram.step` stores `answer: awaited b` before it runs any command.
3. The commands run in this order: `emit-change`, `emit-touched`, `settle-proposal`, `await-owner-render`.
4. One of the earlier commands throws. There are two routes:
 - A `settle` callback throws. The runner calls `command.settle(...)` unguarded, and `settle` is a parameter of the public `BrnFormControlRef.propose`.
 - A `valueChange` listener throws while the app's `ErrorHandler` rethrows. Angular 21.2.26's `OutputEmitterRef.emit` catches listener errors and passes them to `ErrorHandler.handleError`, so with the default handler this route is safe.
5. `await-owner-render` never runs, so `owner-render-passed` is never sent.

**What happens:** if the parent kept `a`, every later `propose('b')` settles as `repeated` and is not emitted, however many renders pass. It ends only when the parent gives another value, when `setValue` is called, or when another value is proposed.

**What should happen:** the next `b` is emitted after a render. On origin/main it is, because nothing was remembered.

**Proposed form:** put `...owner.commands` first in the list, before `emit-change`.
- The hook still fires after the same render.
- If the listener destroys the control, `afterNextRender` unregisters itself through its `DestroyRef`.
- Add a spec with a throwing `settle`.

**Status:** traced in our code and in Angular's source, not run.

### 2. Should fix: a way back typed in autocomplete leaves `typing: 'typed'` behind
**Where:** `libs/brain/autocomplete-next/src/lib/brn-autocomplete-store.ts:68-71`, with `model/brn-autocomplete-input.ts:65` and `:109-110` (item 1)

**Hidden state:** "this edit was answered without a value change".

**Steps**
1. The autocomplete is controlled with value `''`, and the parent applies changes.
2. The user types `a`. `typing` becomes `typed`, and `a` is emitted.
3. Before a render, the user deletes it. `brnAutocompleteInputEdited` always proposes, so `''` is proposed. The awaited value is `a`, so `''` is now emitted.
4. The parent ends on `''`. Its binding never changed, so no `value-changed` arrives. The outcome was `emitted`, so no `value-refused` arrives either. `typing` stays `typed`.
5. Later, with no edit, popup close or clear in between, the parent sets `x` itself.

**What happens:** `brnAutocompleteValueChanged` treats `x` as typed (cause `typed`, `typing: 'queried'`). With auto-highlight on, that can highlight the first match, and an open list resets its scroll.

**What should happen:** `x` is treated as `requeried`.

**Compared with main**
- On main, step 3 was refused and `value-refused` reset `typing`. But the parent kept `a` although the user had deleted it, so the branch fixes the bigger bug.
- The stale `typed` is already reachable on main with a parent that refuses the edit. The branch adds a second route.

**Proposed form:** let the typed edit end after the owner's render, as an event of the autocomplete model. This fits the planned follow-up. If it waits, list it in the handoff.

**Status:** traced through both models. The visible highlight effect is inferred, not run.

### 3. Note: the handoff note does not match the code
**Where:** `.agents/handoff/helper31-form-control.md`
- It says `'reported'` "settles as taken". It settles as `equal`, and `brnFormControlTaken('equal')` is `false` (`model/brn-form-control-outcome.ts:9-11`). This matters because autocomplete is the named first user and would send `value-refused` for a silent equal value.
- "Open" says autocomplete does not propose a way back. That holds for clear, Escape and picking an item (`state.value` checks), but not for typing (finding 2).
- "Open" leaves out other libraries that build on the rendered value:
- Standalone checkbox, switch and toggle propose `!rendered`. Two presses before a render give `emitted`, then `repeated`, and end on "on".
- Pagination skips `page === context.page`, and "next" twice gives one step (`brn-pagination-update.ts:32`, `:127`).
- Calendar selects from `context.selection` (`brn-calendar-day-steps.ts:99`).
- Radio-group does not compare first, so its way back now works.

### 4. Note: `repeated` is silent on `valueChange` but not always on the details output
**Steps:** controlled checkbox group, click `x` twice before a render.
- The second click finds the governed value still `false`, so the member announces again. `valueChangeDetails` fires twice, `valueChange` once.
- The slider does the same: `brnSliderAsked` compares with the rendered value and emits its own details before the control answers `repeated` (`brn-slider-ask.ts:24`, `brn-slider-runner.ts:63-79`).
- A standalone control stays silent on both.

On main both outputs fired twice, so the two now disagree. Either document that details may announce an attempt that turns out to be `repeated`, or solve it with the planned latest value on `BrnFormControlRef`.

### 5. Note: groups answer `refused` where the documented outcome is `equal`
**Where:** `brn-checkbox-group-steps.ts:40-42` with `brn-checkbox-group-program.ts:119-121`, and `brn-toggle-group-update.ts:24-27` with `brn-toggle-group.ts:194-196`

**Steps:** two checkboxes with the same value in an uncontrolled group. The second is toggled from a listener of the first and waits. When its turn comes the value is already there, and it is told `refused`.

No library acts differently on the two today. Proposed form: carry the outcome on the `refuse-member` and `settle-item` commands.

### 6. Note: the region-focus runner ignores the command type
**Where:** `brn-form-control-regions.ts:44-46`. `run` always sends `focus-lost`. This is correct with the single command today, but a second command would silently do the same. Use a `switch` over `command.type`.

## Already on origin/main (not caused here)
- **Lost member change:** two group members changed before one render lose the first change. The branch names this in a "known gap" spec.
- **Rendered-value comparison:** slider, input-otp, pagination, calendar and the toggling controls compare with, or build on, the rendered value.
- **Slider drag back:** dragging back to the rendered value before a render is skipped, so release still commits the last emitted value.
- **Input-otp:** it keeps its `awaiting` proposal after a parent refuses, because only `value-changed` clears it. A later parent write of the same code would report completion.
- **Queued events:** `brnProgram` drops queued events when a command throws.

## Checked and found sound (traced by reading)
- **Several proposals before a render:** `b, b` gives `emitted, repeated`. `b, a` emits both and ends the wait. `b, a, b` waits under the new id, and the late render event of the first change is ignored.
- **Refusing parent:** Angular's `afterNextRender` marks the control's view for refresh and schedules a tick, so the wait ends even when the parent changes nothing. The hooks run only after all dirty views are refreshed, so a parent that applies the change in the same tick answers first.
- **End of the wait:** the value input, a form write, `setValue`, and switching to uncontrolled or to a form all end it.
- **Forms:** `form`, `input-and-form` and `self` owners take the value themselves and never wait.
- **Cancel:** a cancel settles `refused` and keeps the awaited value of the earlier change.
- **Governed members:** a member compares with its governor's value and emits only on `emitted`, together with its group. The checkbox group keeps its parent-cycle memory on `repeated`. Base UI also calls both handlers for one click (`CheckboxRoot.tsx:228`, `:247`).
- **Destroyed in a listener:** the outcome is `emitted`, no render hook is registered, queued proposals settle `refused`, and later ones are `refused`.
- **Slider:** the pointerdown-then-touchstart pair keeps the same gesture and its applied value, so a touch still commits. Keyboard and input commits follow `emitted` only, consistent with Base UI's `applied` check.
- **Input-otp and combobox:** `repeated` counts as taken. OTP completes once. Combobox and select use `'announced'` and never get `repeated`.
- **Date-picker:** there is only a model here. It passes `settle` through and calls it nowhere.
- **Focus scope:** `'host'` behaves as on main. Moves between registered elements, removal of the focused one, and focus held by a popup are handled. No library registers a region yet.
- **No changes needed:** input, field and questionnaire have no caller of the changed `settle` API. I did not trace them further. No boolean `settle` call is left in `libs` or `apps`.

## Checklist
1. **Stored state outside the model:** no mutable fields, timers or containers. State that can go stale: findings 1 and 2.
2. **Re-derived modes:** none found.
3. **Untrue events:** none found. `owner-render-passed` is sent only by the hook that waited, and is not an outside event.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** none missing. Rows exist for awaited, awaited+announcing and awaited+queued, and the region table covers both scopes. No `default:` and no optional state field. The throw path in finding 1 is not covered.
6. **Coordination outside a model:** none found.
7. **Ratchet:** no baseline or allowlist change, and no suppression in the diff. The only tools change adds `BrnFormControlOutcome` to `shared-vocabulary.json`. The `taken: false` test cases became `refused`, with new `repeated` and `equal` cases beside them.

## Not verified
- The ratchet report itself, because commands were off limits.
- The visible effects in findings 1 and 2.
- How often two input events really land before one render in a browser.
```

## The review of the fix after it, unedited

A fresh agent read the change from b61c5dc2a to f1ebba511.

```text
explicit-state: changes needed

There is no blocker and no "should fix". The verdict follows the skill's rule that `pass` needs every item to be "none found", and I have three notes. Note 1 comes from this diff. I would not hold the branch for any of them.

I only read `git diff b61c5dc2a HEAD` at f1ebba511. I ran no test, build, lint or ratchet. "Traced" means followed through our code and the installed Angular 21.2.26 source.

## Findings

### 1. Note: the render hook can now fire before the listener has applied the change
**Where:** `libs/brain/form-control-next/src/lib/model/brn-form-control-changes.ts:201-207` (item 1)

**Hidden state:** "the render that passed came before the owner had a chance to answer".

**Steps**
1. The control has only a `value` input, value `a`, with `equalProposal: 'refused'`. `propose('b')` registers the hook, then emits.
2. The listener runs a full application tick before it applies the value, for example `appRef.tick(); value.set('b')`.
3. The hook fires inside that tick. `owner-render-passed` is queued by `brnProgram` and processed after the emit commands. The id matches, so the wait ends.
4. Before the next render, `propose('a')` compares with the old `a`, settles as `equal` and is not emitted. The parent ends on `b`. A second `propose('b')` would be emitted twice.

With the old order, the hook was registered after the listener, so the wait held until the next render.

**How it can happen**
- `appRef.tick()` in the listener: traced.
- With zone.js, a proposal made outside the zone whose listener calls `ngZone.run(...)` and applies the value only afterwards, or in a second subscriber. `checkStable` emits `onMicrotaskEmpty` synchronously. That this leads to a tick is Angular's known behaviour; I did not trace the subscriber.
- A local `cdr.detectChanges()` is safe. It only hands the hook to the manager, and only a tick runs it.
- Applying the value first and then ticking is safe, because the `value` event is queued before the render event.

I found no `ApplicationRef.tick()` in non-spec code of `libs/brain` or `libs/helm`, so this needs unusual app code. The old order had the worse failure (waiting for good after a throw), so the trade is reasonable.

**Explicit form, either one:**
- Add one line to "Limits for controlled inputs" in the handoff.
- Let the runner emit in `try` and register the render in `finally`, as `announce-change` already does. For example, `emit-change` could carry the id to wait for. That covers both the throw and the early tick.

### 2. Note, older than this diff: a throwing `settle` can still block the control when another proposal is queued
**Where:** `model/brn-form-control-changes.ts`, `announced()` (items 1 and 5)

**Hidden state:** "the next change is marked as announcing, but was never announced".

**Steps**
1. A `valueChangeDetails` listener for `b` proposes `c`, so `c` is queued.
2. `change-announced` stores `pending: announcing c` and returns `[await, emit b, settle b, announce c]`.
3. `settle b` throws, so `announce c` never runs.
4. `pending` stays `announcing`. Every later proposal is only queued, and no render ends that.

Main has the same `announced(...)` structure, so this diff did not cause it. The new spec covers a throw with nothing queued. The handoff's "finding 1 is fixed" is right for the render wait, but not for every throw while emitting.

**Explicit form:** a decision in `brnProgram` about the remaining commands after a throw (engine change), or a guarded `settle-proposal` in the runner. Status: traced, not run.

### 3. Note: the handoff's list for `refused` is slightly short
**Where:** `.agents/handoff/helper31-form-control.md`, "The outcome of a proposal"

A toggle group that may not be empty also answers `refused` when its last item is switched off (`brn-toggle-group-update.ts:29`). The note lists only disabled, read-only, vetoed, canceled and the queued group member.

## The render hook, case by case

| Case | Result | Status |
|---|---|---|
| Listener destroys the control | Safe. The hook is registered before the destroy, and its `DestroyRef` callback removes it from both the manager and the view's list. If the control is already destroyed, `afterRender` registers nothing. | traced |
| Listener applies the change | Safe. The input is refreshed before the hooks run, so the value ends the wait and the late render event is ignored. | traced |
| Listener refuses it | Safe. Registering marks the view and notifies the scheduler, so a render comes and ends the wait. | traced |
| Listener proposes again | Safe. The new change gets its own id and hook; the first hook's event is ignored by id. A way back to the rendered value ends the wait at once. | traced |
| Listener calls `setValue` | Safe. The event is queued until the commands are done, then ends the wait. The later render event is ignored. | event order traced; that `setValue` ends the wait is from the older review |
| `settle` throws, or `ErrorHandler` rethrows | Fixed. The hook is already registered, and `brnProgram` clears its queue, so the later event is accepted. | traced |
| Server rendering | Unchanged. `afterNextRender` does nothing there, so a wait never ends on the server, as before. | traced |
| Zoneless | Safe. The scheduler's tick is asynchronous, so it cannot fire inside the listener. Only an explicit `tick()` can (finding 1). | asynchronous scheduling is from knowledge, not traced |

**Side effect, a guess:** if registering the hook itself threw (the environment injector destroyed while the view lives), the change would now not be emitted at all. I found no realistic way to reach this.

## Handoff note against the code
Apart from finding 3, the changed statements match:
- **`'reported'`:** settles as `equal`.
- **"Open" list:** I confirmed the rendered-value comparisons in slider, pagination, calendar, both groups, and the clear, Escape and item press of autocomplete. I did not recheck input-otp or the standalone toggles.
- **Autocomplete:** the `typing: 'typed'` paragraph fits `brn-autocomplete-store.ts:70` and `brn-autocomplete-input.ts:109`.
- **Groups:** a queued member whose value is already there gets `refused`.
- **Details:** the slider and grouped members announce before the outcome is known.
- **Unchanged part:** no library uses `'reported'` or `focusScope: 'registered'` yet, as stated.

## Checklist
1. **Stored state outside the model:** no new fields, flags or timers. The hook's timing is finding 1; finding 2 is older.
2. **Re-derived modes:** none found.
3. **Untrue events:** none found. In finding 1 a render really did pass; it was just too early to count as the owner's answer.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** no new state or event. The table row and the model spec carry the new order. The region-focus runner now switches over `command.type` with its only case and no `default:`. The queued throw path is uncovered (finding 2).
6. **Coordination outside a model:** none found.
7. **Ratchet:** no change under `tools/`, no new suppression, no assertion weakened. The two changed expectations only reorder commands, and one spec was added. The ratchet report was not run.
```

## The review of the merge with select round 7, unedited

A fresh agent read the merge commit ece40fce2 and commit b68cc95df.

```text
explicit-state: pass

I read the merge ece40fce2 and commit b68cc95df and changed and ran nothing. Neither side of the merge lost behaviour or meaning, and no step has a wrong source. There are two notes; neither describes hidden state or a current bug.

## Findings

1. **note** - `libs/brain/form-control-next/src/lib/brn-form-control-regions.ts:44` (b68cc95df)
 - `run: () => ...` does the same thing as the old switch. `BrnRegionFocusCommand` has one member, `lose-focus` (`model/brn-form-control-region-focus.ts:12-14`), and only `region-removed` sends it. `brn-button.ts:87` and `brn-popover-report.ts:30` use the same form.
 - If a second command type is added later, it would silently run `focus-lost`. Bring the switch back at that point; nothing is needed now.

2. **note** - `libs/brain/form-control-next/src/lib/model/brn-form-control-owner-answer.ts:41-48`
 - The merge replaced the branch's four-case switch on `owner.kind` with `brnOwnerTakesChange`. It gives the same result for all four owner kinds. The predicate is still an exhaustive switch, and production code now uses it again (on the branch only a spec did).
 - The rest of the function writes `kind: 'input'` as a literal. A future second owner kind that does not take changes would therefore be turned into `input`.

## Merge: what I traced in the code

**Sources**
- **Written:** only `default-value-input-changed` when the owner is `self`, plus the `value-written` settings change (value input, form write, `setValue`).
- **Proposed:** only an announced change in `own` governance, and a governed change with outcome `emitted`.
- **Kept:** everything else, including the new `owner-render-passed`, which only touches `owner`. I found no `kept` step that changes `state.value`, so no relay is lost.
- **Governed, not emitted:** main labelled this `proposed`; the merge labels `repeated`, `equal` and `refused` as `kept`. That is more accurate and has no effect, because those steps never change the value.
- **Controlled input:** an announced change is labelled `proposed` although the value stays the same. Main does this too, and the equality check in `brn-form-control-relay.ts` stops the relay.

**Branch behaviour kept**
- All four outcomes are still there.
- `await-owner-render` still comes before the emit.
- The owed answer is still cleared by a value input, a form write or `setValue`. The last two now go through `value-written` with `owner: brnOwnerAnswered(...)`.
- Repeated and equal proposals are still compared with `brnLatestValue`.

**Main behaviour kept**
- The tagged settings change is intact, and its `settings` kind cannot carry a value.
- `initialValue` while configuring matches both parents.
- `settingsMoved` moved to `brn-form-control-settings-changed.ts` with the same logic.
- `brn-form-control-source.ts` and `-relay.ts` are identical to main.

**Select**
- `brn-select-store.ts` is identical to main. The branch's only edit there, `settle('refused')`, is now in `brn-select-governor.ts:33`.

**Files git merged without help**
- Only five files changed on both sides, and all five were resolved by hand.
- Six files differ from both parents, all in your list.
- I found no remaining `settle(true)` or `settle(false)`, no use of the removed `brnValueSourceOf`, and no conflict markers.
- Select is `equalProposal: 'announced'` and passes no settle callback, so the new outcomes do not reach it.
- Main's new toggle-group test (two presses with a render between, both announced) fits the branch's owed answer: the render hook settles it before the second press.

**Not proven**
- That main's new specs pass on the merged code; this is from reading only, so the gate has to confirm it.
- For the one-time-code (`input-otp`) paste test, I checked that `equal` maps to "not taken", as main's `false` did. I did not trace the path that sends the completion.

## Checklist

1. Stored state outside the model: none found.
2. Re-derived modes: none found. The merge removes one: the source is no longer worked out from the event type.
3. Untrue events: none found. `owner-render-passed` is sent only from the after-render callback (`brn-form-control-runner.ts`), and `focus-lost` only when the region holding focus is removed.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. `owner-render-passed` is listed in every event switch, with no `default:` and no optional state fields.
6. Coordination outside a model: none found.
7. Ratchet: none found. The merge changes nothing under `tools/ratchet` compared with the branch. Compared with main it adds only the branch's `BrnFormControlOutcome` vocabulary entry. I did not run `pnpm ratchet`, as instructed.
```

## A form that throws while it is told about a change

Branch `claude/helper31-failed`, on helper30's `brnProgram` rule (pull request 241, `a51911f03`): a command
that throws stops the rest of its own list, and the events in the queue are still stepped. This branch is the
second pull request, on top of that one.

- `report-change` is a step of its own. The pending kind `reporting` waits for `change-reported { id, write }`, which
  only the runner sends, and which it sends before it rethrows. The rules are in
  `model/brn-form-control-reporting.ts`.
- The outcome `failed`: the control keeps the new value, because the form has it too. The asker hears `failed` first,
  then the governor and the field hear the value. `valueChange` stays silent, and nothing is submitted.
- The outcome `destroyed` (decision of the lead): the form took the value and destroyed the control. What still waited
  is `refused`. Every library treats `destroyed` as it treats `refused`.
- Recorded difference: in Base UI the old value stays, because the handler runs before the state is set
  (`OTPFieldRoot.tsx:277-283`). A `valueChange` handler that throws does not stop us: Angular's `output()` hands the
  error to the `ErrorHandler`. In Base UI it does.
- A value written while `reporting` is held, without a comparison; a later one replaces it.
- A step that ends a change compares no waiting change. What waits stays in the model until it is answered: the pending
  kind `resuming { turn, held, heard, queued }`. `queue-resumed` gives the first one its turn (`answering`), and
  `waiting-change-due` answers it. If that throws, because the app cannot compare the value, the next `queue-resumed`
  still finds it there, settles it as `refused` and goes on. A change proposed meanwhile joins the end, or is refused
  at once while the control is locked. The held write is handed back first (`release-held-write`).
- Every report ends in `resuming`, also when nothing waits yet. A touched handler that ran during the change may have
  put a change in the queue already; it then meets `resuming` and is answered after what the `valueChange` handler did.
- The rule behind `answering`: only one `queue-resumed` is ever on its way. Each one that is used up sends the next, and
  it stands directly behind its `waiting-change-due`, with no app code between them. A second sender would refuse
  changes that were never tried.
- `refused` now has two more reasons: a waiting change that the app cannot compare, and a governor that throws before it
  answers.
- Disabled and read-only are applied at once, but the governor and the field hear them after the outcome:
  `reporting.told`, then `resuming.heard`, is what they have heard so far. `queue-resumed` relays the difference, once,
  as it is by then. It stands before the settle, so a settle that throws cannot swallow it. Disabled and read-only are
  told in two steps, so a governor that throws on the first still hears the second.
- The held write also stays in the state (`resuming.held`) until `held-write-released` takes it, and a later write
  replaces it, also one that equals the value of the control (`holdsWrites` in `brn-form-control-settings-changed.ts`). So the control ends at what the form wrote last, also when the form moves the focus away and writes from
  its touched handler.
- The model asks the group of a governed control only in a step that reads the governance, and the group can fail to
  give it. A report must always end, so what was told also says who governed the control when the report began (`told.role`, `own` or `governed`). With it,
  `queue-resumed` knows whether the field hears the disabling, without asking the group. Before, a toggle whose group
  value could not be compared for a moment never took a press again (`brn-toggle-group-unreadable-value.spec.ts`).
- No model proposes a failed change again by itself. It must stay so: `brnProgram` steps the events that wait also after a
  throw, so a retry on `failed` would run without end. Checked by reading every place that hears the outcome. An app
  that proposes again each time its own `settle`, form listener or output handler runs still loops.
- A pick after one whose form threw is taken in the date picker too (`brn-date-picker-failing-form.spec.ts`); on main
  the calendar in it stays waiting and every later pick is lost.
- These orders are easy to break. Before you change them, run helper30's simulation
  (`helper30-form-control-simulation/README.md` on `claude/helper30-engine`) against main. The last run: `single` and
  `pairs`, and 1.2 million random sequences. What only the new version gets wrong there is always one of the faults of
  main listed under "Open", in a sequence that main ends in another way. The two regressions it found are pinned in
  `brn-form-control-touched-while-told.spec.ts`.
- `await-field-render` stands first in its list, so nothing that throws can silence the field reports.
- Different from main for what a form listener does during the change, tested in
  `brn-form-control-listener.spec.ts`:
  - of two values the form writes, the governor hears the last;
  - a change that waits is refused when the listener, or a `valueChange` handler, disables the control;
  - a control that the listener destroys answers `destroyed`; on main the asker hears nothing;
  - `disabled()` already reads true in the `valueChange` handler of that change.
- The one-time code restores the text of the focused slot when a change was not taken (after a plain refusal that is a
  second, harmless restore), so a form that throws on every
  change no longer leaves two characters in one slot.
- A slider drag takes a `failed` value into the gesture, so the release commits the value the slider has. A key press
  that failed is not committed.
- After a failed pick, the popup of select and combobox stays open: the close comes after the change, as in Base UI
  (`AriaCombobox.tsx`, `setSelectedValue`).

Open:

- Combobox and autocomplete hear "not taken" for a failed change, although the control and the form have the value. So
  a combobox with a bound `inputValue` keeps the typed text: type "Ap", pick Apple, the validator throws, the value is
  Apple and the input still says "Ap". Pinned in `brn-combobox-failing-form-text.spec.ts`; the `taken` / `asked` split
  changes the same event and turns that test around.
- Calendar: after a failed change the focus does not move (`brn-calendar-day-steps.ts:143-147`, `:204`), because the
  move stands behind `propose-change` in one list. Moving it first would change the order of `valueChange` and
  `focusedDateChange` for apps, so it is a question for helper34 and the lead.
- Slider: a form that clamps the value (30 to 25) in its listener gets `valueCommitted` with 30. The same on main.
- A comparison that throws on the change being taken, with `equalProposal: 'announced'`: the control stays in
  `announcing`, as on main. Select and combobox compare with the library's own function, so it takes a custom control.
- Decided by the lead, reversible: when the form of a GROUP throws, the group keeps the value and the member shows it,
  while a form control of the member's own and its `checkedChange` stay silent, so that form disagrees with what is
  shown. It takes a member with its own form inside a group (`brn-checkbox-group-silent-member.spec.ts`).
- A change that was announced before the control was disabled or made read-only is still taken, for example when a
  `valueChange` handler proposes `f` and then disables. The same on main.
- A value that the form, `[value]` or the app writes after a change was announced, but before the form listener is
  called, waits in the queue and wins over the change, although the form heard the change last. The same on main.
- A governor that throws in `disabledChanged` keeps the news from the field, because both stand in one list. The same
  on main. `emit-touched` in `model/brn-form-control-popup.ts` stands behind commands that can throw, too.
- A `settle` that throws also skips `relay-value` and `emit-touched`, which stand behind it.
- Known faults of a toggle group whose `compareWith` throws for a moment, because an app wrote a value it cannot
  compare. A step that reads the governance then loses its event. The first three were run and are red on main
  `f4b0cf281` and on this branch. Their tests are parked in `helper31-tests/brn-toggle-group-known-faults.spec.ts.txt`:
  copy the file to `libs/brain/toggle-group-next/src/lib/` without `.txt`. The lead made them a unit of their own.
  1. A `pressedChangeDetails` handler that writes such a value leaves the toggle in `announcing` until it is destroyed.
  2. The group is disabled meanwhile: a toggle with a form control of its own does not hear it. A toggle without one
     loses the notice of the group too, but its field also watches the form of the group and tells it.
  3. A press that waits in the group's own queue is never answered, so its toggle stays in `governing`.
  - Found by reading only: a value written to the control itself, also a held one, is lost.
  - Fixed on this branch, red on main: a toggle that its own form disables meanwhile.
    Most of these steps need to know only whether there is a group. Plan: the governor says so in a `role` of its own that
    never reads the group's value; that could replace `told.role`. The press in the queue needs a change in the group.
- A `settle` that throws while the control is destroyed: the askers behind it hear nothing. The same on main.
- A value the app cannot compare, proposed while nothing waits: the error reaches the caller, the asker hears nothing.
  The same on main.
- The one-time code restores the focused slot, because `proposal-settled` does not name the slot that asked.
- The one-time code, not verified in a browser: a key press whose form throws is not marked as handled, so after
  Backspace the browser may delete a second character (`brn-input-otp-input.ts:150`, `:161`). The same on main.
- Radio: helper30's list says a radio group keeps showing the old value after its form throws. A radio group with a
  `FormControl` whose validator throws for the pressed value shows the new value on main too, so it did not reproduce
  (`brn-radio-group-failing-form.spec.ts`). Not closed: other routes were not tried.

Next: split `emitted` into `taken` and `asked`, and tell the governor when a render passed and the owner kept its value.

### Review of the first version

All fixed after it, except finding 3, which is open above.

```text
explicit-state: changes needed

I read `git diff origin/main...claude/helper31-failed` (base 13e884fcd). I ran nothing: no tests, lint, typecheck or ratchet.

The `reporting` pending kind, `change-reported { id, write }` and the held write are explicit and mostly right. Finding 1 is a new way for the control to die, and finding 2 is a visible regression in input-otp.

"Traced" means followed statement by statement through the model, the runner and the `brnProgram` queue. Nothing was reproduced in a browser.

## Findings

**1. The control stays in `reporting` forever when the value comparison throws** - `libs/brain/form-control-next/src/lib/model/brn-form-control-changes.ts:267-268` (`brnReportEnded`, `brn-form-control-reporting.ts:103,118-120`), with `libs/brain/core/src/helpers/brn-program.ts:56-65` - items 1 and 6 - **blocker** - traced - **regression, narrow**
- **Hidden state:** "is a `change-reported` still coming?" depends on the program queue surviving. `reporting` has only two exits: that event and `destroyed`.
- **Sequence:** radio group with `compareWith = (a, b) => a.id === b.id`.
  1. The user picks `b`. The form listener calls `form.reset()`, which writes `null`. The write is held.
  2. `change-reported` runs `context.equal(b, null)`. Radio passes `null` straight to `compareWith` (`radio-group-next/src/lib/brn-radio-group-token.ts:85-88`), so `update` throws.
  3. `stepQueued` catches the error and drops the rest of the queue. The state is still `reporting`.
- **Result:** every later pick is queued and never announced, every later form write is held, `valueChange` never emits `b`, and the asker is never settled.
- **On main:** the same throw loses only the form write. `pending` was already `none`, so the next pick works. A comparison that throws on the proposed change itself already got stuck on main, in `announcing`.
- **Explicit form:** leave `reporting` without calling user code. For example, make "report ended" (settle, emit, `pending: none`) one step and "apply the held write" the next event, so a throwing comparison loses only the held write. Add a test with a throwing `equal`.

**2. A one-time-code input stays marked focused after its form disables it** - `libs/brain/form-control-next/src/lib/model/brn-form-control-settings-changed.ts:56-60,73-75` and `input-otp-next/src/lib/model/brn-input-otp-rules.ts:47-66` - item 6 - **should fix** - model part traced - **regression**
- **Hidden state:** "the governor hears about disabling before it hears the outcome of the change that caused it". Values are held while reporting, but disabled and readonly are relayed at once.
- **Sequence:** the user types the last digit and the `valueChanges` handler calls `form.disable()` while it verifies the code, which is a common pattern.
  - **Main:** the otp program receives `proposal-settled`, `value-changed`, `disabled-changed`. It moves focus, completes, then ends `blurred`.
  - **Branch:** it receives `disabled-changed`, `proposal-settled`, `value-changed`. It goes `blurred` first. Then `brnInputOtpSettled` matches the pending value and issues `focus-slot`, and `moving()` (`brn-input-otp-steps.ts:304-311`) sets `focus: { kind: 'moving' }`.
- **Result:** the last slot already has DOM focus, so no focus event follows, and `slot-focused` is ignored while disabled anyway. `data-focused` and `data-active` stay on a disabled control. Re-enabling does not clear them, because `disabled()` (line 70) returns early when not disabled.
- **Guess:** browsers send no `blur` when a focused input becomes disabled. If one does, that would repair the state.
- **Explicit form:** hold the disabled and readonly relays in the `reporting` state and release them after the settle and the value relays, as main ordered them. Alternatively, `brnInputOtpSettled` must not focus when `context.disabled`. Add an otp test that disables in `valueChanges`; `brn-form-control-listener.spec.ts` checks only the control.

**3. Combobox and autocomplete are told a change was not taken when it was** - `form-control-next/src/lib/model/brn-form-control-outcome.ts:9-13`, `combobox-next/src/lib/brn-combobox-store.ts:77-79`, `autocomplete-next/src/lib/brn-autocomplete-store.ts:69-71` - item 3 - **blocker** by the skill's definition (untrue event), small in effect - traced - **not a regression**
- `failed` means "the control and the form both have the new value", yet it becomes `value-settled { taken: false }` and `value-refused`. The new value arrives right after.
- **Combobox, single, input outside the popup:** type "al", pick alpha, the validator throws.
  - `refused()` (`brn-combobox-selection.ts:195-204`) emits `inputValueChange` with the old label. `value-changed` then emits it again with "alpha", with reason `none` instead of `item-press`.
  - With a controlled `inputValue`, neither is proposed. The value is alpha and the text stays "al".
  - For multiple with the input in the popup, the query is not cleared.
- **Autocomplete:** `typing` drops from `typed` to `idle`, so a typed value whose form throws is handled as a value from outside, and auto-highlight does not follow it. Not submitting is right.
- **On main:** neither store heard anything, and combobox's `pending` stayed `proposed`. The branch is better, but wrong in these details.
- **Explicit form:** let the events carry the fact, for example `value-settled { outcome: 'taken' | 'failed' | 'refused' }`. `failed` commits the value and only skips submit and complete. There is an autocomplete spec for a failing form but none for combobox.

**4. Slider ignores `failed`, although its value moved** - `slider-next/src/lib/model/brn-slider-steps.ts:85-90` - item 2 - **should fix** - traced - **not a regression** (main never called `settle` here)
- **Hidden state:** "the gesture no longer matches the control's value".
- **Wrong commit:** dragging 10 to 20 succeeds, so `applied` is 20. Dragging on to 30 makes the form throw, so the value is 30 and `applied` is still 20. On release, `brnSliderEnded` (`brn-slider-pointer.ts:86-98`) emits `valueCommitted(20)`.
- **Wrong thumb:** with a swap, `gesture.thumbIndex` keeps the old index while the values are already swapped, so the next move drags the other thumb.
- The checkbox group treats the same outcome as applied (`brn-checkbox-group-steps.ts:156-161`), so the two libraries read `failed` in opposite ways.
- **Explicit form:** for `track-press` and `drag`, take the `failed` value and index into the gesture. Decide separately whether a failed change may be committed.

**5. `refused` is reported for a change the form already took** - `form-control-next/src/lib/model/brn-form-control-settlement.ts:32-36`, reached from `destroyed` - item 3 - **note** - traced - **not a regression**
- The listener receives `b` and then destroys the control. The asker hears `refused` and `valueChange` stays silent, while the form holds `b`. The test at `brn-form-control-listener.spec.ts:178` fixes this behaviour.
- On main, `emit-change` on the destroyed output throws, so `settle` was never called. The branch is better.
- **Explicit form:** in `reporting`, settle the pending proposal as taken (or a `destroyed` outcome), and only the queued ones as `refused`.

**6. `value()` inside a `valueChange` handler** - `brn-form-control-changes.ts:266-269` - **note** - traced - **behaviour change against main, recorded**
- When the listener wrote `x`, the handler receives `b` while `value()` already returns `x`. On main it returned `b`. Handlers that read `value()` see a value that no `valueChange` ever announces.
- It is in the migration row and tested. The owner should confirm it is wanted.

## What I traced and found right

- **Listener writes:** the write is held, the last one wins, `b` is relayed as `proposed` and then `x` as `written`. Writing `b` again relays once, and writing back the old value relays both.
- **Listener rebinds:** the current change finishes with the old listener and the next one goes to the new listener.
- **Listener proposes:** the proposal is queued and compared with the held value after it is applied. It is refused if the listener disabled the control.
- **Listener throws:**
  - The runner sends `change-reported { write: 'failed' }` before it rethrows. The control leaves `reporting`, waiting changes are announced, and the caller gets the error.
  - On main the queue was dropped, `settle` never ran, and a queued change left the control stuck.
- **Governed controls:** a child whose group fails gets `failed` and leaves `governing`; on main it stayed stuck. The child's own form listener and `checkedChange` stay silent although the group value changed.
- **`brnProgram`:** later commands and queued events run after a throw. One error is rethrown as it is, several as an `AggregateError`, and no error carries over to the next `send`.
- **Settle consumers:**
  - The checkbox group is right.
  - Input-otp is right on `failed`: no complete and no submit.
  - Toggle group passes the outcome through.
  - Date picker has only a model with `taken: boolean`, and nothing sends to it yet.
  - Select, calendar, pagination, switch, and radio group pass no settle callback for their own proposals.

## Checklist

1. Stored state outside the model: finding 1 (`brn-program.ts:56-65`): leaving `reporting` depends on the queue surviving. The new `errors` array is local to one `send`. No new fields, timers or containers.
2. Re-derived modes: finding 4 (`brn-slider-steps.ts:85-90`).
3. Untrue events: findings 3 and 5. `change-reported` itself is true: only the runner sends it (`brn-form-control-runner.ts:118-127`), and it is not in `BrnFormControlOutsideEvent`.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. The `reporting` rows and the `change-reported` and `change-governed/failed` columns are in the form-control table, and `failed` columns are in the checkbox group and slider tables. No `default:` and no optional state fields. The tables cannot show finding 1, because their comparison never throws.
6. Coordination outside a model: findings 1 and 2, both from the order of queued events across two programs.
7. Ratchet: none found. No baseline or allowlist changed and no suppression was added. `shared-vocabulary.json` gains `failed` and `BrnFormControlWrite`. The changed expectations follow the new step, the new `id` and the new order; I saw no deleted test. I did not run the ratchet report, as instructed.
```

### Review of the second version

Fixed after it: findings 2, 3, 4 and 6. Findings 1 and 7 are open above; finding 5 is recorded as a difference.

```text
explicit-state: changes needed

I read `git diff origin/main...claude/helper31-failed` (head 6dd0f5d64, base 13e884fcd). I changed nothing and ran no test, lint, typecheck, build or ratchet. "Traced" means I followed it statement by statement through model, runner and `brnProgram` queue. Nothing was reproduced in a browser. I opened the old review only after I had my own findings.

Paths are under `libs/brain/`. `FC` = `form-control-next/src/lib/model`.

One blocker by the skill's definition (an untrue event, not a regression). There are two narrow regressions, findings 2 and 3; finding 2 comes from the fix for the last review.

## Findings

**1. Combobox and autocomplete are told a change was not taken when it was** - `FC/brn-form-control-outcome.ts:9-13`, `combobox-next/src/lib/brn-combobox-store.ts:77-79`, `autocomplete-next/src/lib/brn-autocomplete-store.ts:69-71` - item 3 - **blocker** by definition, small in effect - traced - **not a regression** (on main a throwing form never settled at all)
- **Hidden state:** "the control has the value, but its form threw". `failed` becomes `value-settled { taken: false }` and `value-refused`.
- **Sequence:** single combobox with the input beside the trigger. Type "be", pick Beta, the validator throws. The store gets `value-settled(false)`, then `value-changed(Beta)`.
  - Uncontrolled text: `refused()` (`combobox-next/src/lib/model/brn-combobox-selection.ts:180-189`) emits `inputValueChange` with the old label, then `value-changed` emits it with "Beta". It ends right, with one false emission.
  - Controlled `[inputValue]`: both paths propose nothing (lines 176 and 187). The value is Beta and the text stays "be".
- **Explicit form:** carry the outcome on the event: `taken | failed | refused`. `failed` commits the value and skips only submit and complete.
- The handoff lists this as open. There is no combobox spec with a failing form.

**2. A change proposed after the form's own write is judged against the older value** - `FC/brn-form-control-changes.ts:263-268`, `:64-71`; `FC/brn-form-control-reporting.ts:123-125` - items 1 and 5 - **should fix** - traced - **regression, narrow**
- **Hidden state:** "did this proposal come before or after the held write?". `held` and `queued` are separate fields and their order is lost. The queue is answered against `state.value` before the held write is released.
- **Sequence (`refused`):** value `a`, propose `b`. The form listener writes `x`, then calls `control.propose('b')`.
  - Main: `x` is applied first, `b` differs from it and is announced, and the control ends on `b`.
  - Branch: `change-reported` compares the queued `b` with `state.value`, still `b`. It settles `equal` and drops it, then releases `x`. The control ends on `x`, and the asker heard `equal` for a value the control does not have.
- **Reverse:** the listener writes `x`, then proposes `x`. Main answers `equal`. The branch announces, reports and emits `x`.
- **With `'reported'`:** the dropped `b` is still told to the form, then the control takes `x`. The form has `b` and the control has `x`. No library uses `'reported'` yet.
- **Reach:** a listener that calls `BrnFormControlRef.propose` directly, mainly custom controls. Clicks inside our primitives wait in their own program until the control has finished, so I found no route from those.
- **Explicit form:** release the held write before the queue is answered. For example, keep the queued proposals waiting in a `releasing` pending state, which `held-write-released` leaves. The table has no row with both `held` and `queued`, and no spec proposes from a form listener.

**3. A throwing comparison can still leave the control waiting forever** - `core/src/helpers/brn-program.ts:55-64`, `FC/brn-form-control-changes.ts:268` with `:65`, `FC/brn-form-control-settings.ts:38` - items 1 and 6 - **should fix** - traced
- **Hidden state:** "is the event that ends this pending state still in the queue?". An `update` that throws discards every event behind it. The spec at `brn-program.spec.ts:250` fixes that behaviour.
- **(a) Regression, very narrow.** The control has a form and a `[value]` input. The form listener runs change detection synchronously, and the new `[value]` cannot be compared. `value-input-changed` throws ahead of `change-reported`, which is dropped. The control stays in `reporting`: later changes queue forever, writes are held, `valueChange` and `settle` never run. On main `pending` was already `none`.
- **(b) Not a regression.** `b` is reported while an incomparable `c` waits. `change-reported` calls `answerTo(c)`, which throws, so the control stays in `reporting`. Main got stuck in `announcing` instead, before the form was told. Here the form already has `b`, but `valueChange` and the asker never hear it.
- **(c) Not a regression.** The form writes an incomparable value while a comparable `c` waits. `held-write-released` throws, the queued `change-announced(c)` is dropped, and the control stays in `announcing`.
- The handoff says reporting ends "without comparing values" and that a throwing comparison "loses that write only". Both hold only when nothing else waits.
- **Explicit form:** in `stepQueued`, catch per event and carry on with the next one, as already done per command. That fixes (a) and (c). For (b), end the report in one step and answer the queue in the next event. Add a spec for each.

**4. A group can stay blocked when a member's own form throws** - `checkbox-next/src/lib/brn-checkbox-group-program.ts:113-116` - item 6 - **note** - traced - **not a regression**
- `command.settle(outcome)` runs before `change-settled` is sent, unguarded.
- **Sequence:** member B has its own `formControl`, and its toggle waited behind member A's. When B is settled, its program is idle, so B reports to its own form inside `settle`. If that form throws, `change-settled` is never sent and the group stays `asked`.
- **Explicit form:** send `change-settled` in a `finally`, as `announce-change` already does.

**5. `disabled()` changes before `valueChange` fires** - `FC/brn-form-control-settings-changed.ts:73-75` - **note** - traced - **behaviour change against main**
- The listener disables the control. The `valueChange` handler for that same change now reads `disabled()` as true; on main it read false. Only the relay to the governor is held back.
- The migration row says the control "finishes that change before it takes what the handler did". That is true for values, not for disabling. Correct the row or hold the setting too.

**6. A control destroyed by its form answers `refused`** - `FC/brn-form-control-settlement.ts:31-36` - item 3 - **note** - traced - **not a regression**
- The form already holds the value. The handoff leaves this open as a question to the lead.

**7. The slider commits a value it no longer has after the form clamps it** - `slider-next/src/lib/model/brn-slider-steps.ts:57-69`, `brn-slider-pointer.ts:135-150` - **note** - traced - **not a regression**
- The form listener changes 30 to 25. The outcome is `emitted` with 30, so the key path commits 30 at once and a drag commits 30 on release, while the slider shows 25.

## Earlier findings: what is really gone

| Earlier finding | Now |
|---|---|
| 1. Stuck in `reporting` when the comparison throws | The radio `form.reset()` case is **gone**, with a spec. The class is not: see finding 3. |
| 2. Input-otp marked focused after its form disables it | **Gone.** `told` delays the relay until after the outcome and the value. A spec covers it. |
| 3. Combobox and autocomplete hear "not taken" | **Still there**, finding 1. |
| 4. Slider ignores `failed` | **Gone** for track press and drag, including the swapped thumb index. |
| 5. Destroyed control answers `refused` | **Still there**, finding 6. |
| 6. `value()` in a `valueChange` handler returned the form's value | **Gone.** It returns the announced value, with a spec. |

## Sequences that came out right (all traced)

- **Listener writes:**
  - Once or twice: the last one wins, after `b` was emitted and relayed.
  - The same value: relayed once.
  - The old value: `b` is relayed, then the old value.
- **A `valueChange` handler that writes:** its write comes after the held one and wins.
- **Disable:** a waiting change is refused, then the governor hears `disabled`. Disable then enable relays nothing.
- **Rebind:** the current change ends with the old listener, the next goes to the new one, and the new form's value is kept.
- **Throw:** the asker hears `failed`, the value is relayed, a held write is still applied, waiting changes go on, and the caller gets the error.
- **Group member whose group fails:** the member leaves `governing` with `failed`; on main it stayed stuck. The group remembers the change, which fits because its value did change. The member's own `valueChange` and form stay silent.
- **Slider:** after a failed drag, the release commits the value the slider has. A failed key press or input change commits nothing. Disabling during the drag ends the gesture without a commit.

## Checklist

1. Stored state outside the model: findings 2 and 3. No new mutable fields, timers or containers; the `errors` array is local to one `send`.
2. Re-derived modes: none found.
3. Untrue events: findings 1 and 6. `change-reported` and `held-write-released` are true, sent only by the runner (`form-control-next/src/lib/brn-form-control-runner.ts:118-131`), and not outside events.
4. Intercepted outputs: none found.
5. Undecided pairs: every new state and event has its row and column, with no `default:` and no optional state field. The combination of `held` and `queued` has no row (finding 2).
6. Coordination outside a model: findings 3 and 4.
7. Ratchet: none found in the diff. No baseline or allowlist changed and no suppression was added. `shared-vocabulary.json` gains `failed` and `BrnFormControlWrite`. I did not run the ratchet report, as instructed.
```

### Review of the third version, at `40f861130`

Fixed after it: findings 1, 4, 5 and 8, and of finding 2 the field reports. The rest is open above.

```text
explicit-state: changes needed

I read `git diff origin/main...claude/helper31-failed` at 40f861130. I changed nothing and ran no test, lint, typecheck, build or ratchet. "Traced" means followed statement by statement through model, runner and the `brnProgram` queue; nothing was reproduced in a browser. I opened the handoff only after I had my findings.

Paths are under `libs/brain/`. `FC` = `form-control-next/src/lib/model`.

There is one narrow regression (finding 1). The other findings also exist on main.

## Findings

**1. After a cancel, a waiting change can be overtaken by a newer one** - `FC/brn-form-control-reporting.ts:121-128` (`brnChangeEnded`), reached from `FC/brn-form-control-changes.ts` `brnChangeCanceled`, runner case `release-proposal` - items 1 and 6 - **blocker** by the skill's definition (behaviour depends on state outside the model), narrow in reach - traced - **regression**
- **Hidden state:** "these changes still wait". Once a change ends, `pending` is `none`, and the waiting changes exist only as events at the back of the program queue. Events already in the queue go first.
- **Sequence:** `b` is announced, and its `valueChangeDetails` handler calls `propose(c)`, `cancel()`, `propose(d)`.
  - The queue is `c`, `canceled(1)`, `d`, `announced(1)`.
  - **Branch:** `canceled` sets `pending: none` and puts `c` behind `announced(1)`. `d` finds nothing pending and is announced at once. `c` then waits behind `d` and is taken last. The control ends on **c**.
  - **Main:** `canceled` announces `c` in the same step and `d` waits behind it. The control ends on **d**.
- **Reach:** a handler that proposes both before and after its own `cancel()`, through the public `propose`. I found no route from our own primitives. The `reporting` exit is safe, because `change-reported` is always the last event of its command. I saw no spec for this order.
- **Explicit form:** keep the waiting changes in the model until each is taken up. For example, a `releasing` pending kind with `held` and `queued`, left by one event at a time; a new proposal joins the end of `queued`.

**2. A `settle` that throws can silence the field for good** - `FC/brn-form-control-field.ts:27-52`, `FC/brn-form-control-reporting.ts:137-150`, `core/src/helpers/brn-program.ts:44-54` - item 1 - **should fix** - traced - **not a regression** (main also stores the flag and loses the command)
- **Hidden state:** "`fieldReport` is `awaiting-render`, but nobody will report the render".
- **Cause:** the step stores `awaiting-render` before its commands run. The list is release, `emit-change`, `settle-proposal`, `await-field-render`, `relay-value`. A throw in `settle` skips the last two. Every later change then takes the `awaiting-render` branch and never schedules a render again.
- **Result:** the field never gets another `control-value-changed`, so filled and dirty go stale until the control is destroyed.
- **Direct route:** the case in `brn-form-control-throwing-settle.spec.ts`. That spec checks the value and `valueChange`, not the field.
- **Library route:**
  1. A checkbox group in a field has no report pending. Its `valueChangeDetails` handler for member A clicks member B, then cancels A.
  2. B's toggle waits in the group, and B's own program goes idle.
  3. When B's turn comes, the group's `settle` runs B's program directly. B's own form throws, out of `settle-proposal`.
- **Also lost in that step:** `relay-value`, `relay-disabled`, `relay-readonly` and `report-field-disabled`. The next `told` is worked out from the state, so there is no difference left to send. Members and field learn of the disabling only when it changes again.
- **Explicit form:** put `await-field-render` first in the list (the branch already moved it before `relay-value` for the same reason). Put the relays before the settle or in a step of their own. Extend the spec to the field.

**3. Combobox and autocomplete are told a change was not taken when it was** - `FC/brn-form-control-outcome.ts:8-15`, `combobox-next/src/lib/brn-combobox-store.ts:78`, `combobox-next/src/lib/model/brn-combobox-selection.ts` (`refused`), `autocomplete-next/src/lib/model/brn-autocomplete-answer.ts:16-20` - item 3 - **blocker** by definition (untrue event), small in effect - traced - **not a regression** (on main the asker heard nothing and combobox stayed `proposed`)
- **Hidden state:** "the control has the value, but its form threw".
- **Combobox, single, input beside the trigger:** `value-settled { taken: false }` proposes the old label. `value-changed` then proposes the new one. With a controlled `[inputValue]` neither is proposed, so the text keeps the typed query while the value has changed.
- **Autocomplete:** `value-refused` turns `typed` into `idle`, so the user's own typing arrives as a requery from outside.
- **Explicit form:** carry `taken | failed | refused` on the event. `failed` commits the value and skips only submit and complete.

**4. A one-time-code slot shows two characters after a failed change** - `input-otp-next/src/lib/model/brn-input-otp-entry.ts` (`brnInputOtpEntered`, last lines), `brn-input-otp-steps.ts` `proposal-settled` - item 6 - **should fix** - traced - **not a regression**
- **Cause:** `restore-slot` stands behind `propose-value` in one list. A throwing form makes `propose` throw, so the restore is skipped.
- **Sequence:** the form throws on every change.
  1. Type `1`. The value is `1`, and focus stays in slot 0, because a failed change moves nothing.
  2. Type `2`. Slot 0 holds the raw text `12` (its `maxlength` is the code length) and the value becomes `12`.
  3. The slot's `[value]` binding was `1` and still is `1`, so Angular does not write it.
- **Result:** slot 0 shows `12` and slot 1 shows `2`. `brn-input-otp-failing-form.spec.ts` checks events and the form value, not the slots.
- **Explicit form:** let `proposal-settled` restore the slot when the change was not taken, instead of relying on the end of the list.

**5. A governor that throws before it answers leaves the member waiting forever** - `form-control-next/src/lib/brn-form-control-runner.ts` case `govern-change` - items 1 and 6 - **should fix** - traced in the runner and model - **not a regression**
- **Hidden state:** "is an answer still coming?". `governing` ends only by `change-governed` or `destroyed`. `report-change` and `announce-change` always send their ending event; this command does not.
- **Sequence:** a toggle group's `compareWith` throws inside `item-toggled` (`toggle-group-next/src/lib/model/brn-toggle-group-update.ts:22`). The group's `send` throws and `settle` is never called. The toggle stays `governing`, and every later proposal waits.
- **Guess:** this is rare in our groups, because the same comparison also runs while rendering and would usually throw there first. A custom governor reaches it easily.
- **Not affected:** a group whose *form* throws. It settles `failed` first, and the member leaves `governing`.
- **Explicit form:** on a throw, send `change-governed` with a non-taken outcome, then rethrow. If the governor had already answered, the model ignores the second event.

**6. A comparison that throws while a change is taken still leaves the control in `announcing`** - `FC/brn-form-control-changes.ts` `changeTaken` (`context.equal(before, state.value)`) and `FC/brn-form-control-owner-answer.ts` `brnOwnerAsked` - item 1 - **note** - traced - **not a regression**
- With `'refused'` and `'reported'` the same pair is normally compared at the proposal, so the throw comes while nothing is pending. With `'announced'` the first comparison is at `change-announced`. The `update` throws and the state stays `announcing`; later changes wait forever and nobody is settled.
- **Reach:** select and combobox use the library's own `brnSelectSameValue`, so this needs a custom control.
- **Explicit form:** leave `announcing` before calling user code, as the branch did for `reporting`.

**7. A member's own form is not told when the group's form fails** - `FC/brn-form-control-changes.ts` `brnChangeGoverned`, case `failed` - item 3 - **note** - traced - **not a regression**
- The group keeps the value, so the box shows checked. The member's own `FormControl` still says `false` and its `valueChange` stays silent. A decision for the owner, worth writing down.

**8. `change-proposed` is sent twice for one proposal** - runner case `release-proposal` - item 3 - **note** - traced
- The second one is the runner handing back a waiting change, not somebody proposing. The model of finding 1 removes it.

## Against the handoff

| Finding | In the handoff? |
|---|---|
| 1 | Not recorded. The text says the branch differs from main "only for what a form listener does"; this difference comes from a `valueChangeDetails` handler, so that is wrong. |
| 2 | Partly. "Open" says the governor misses `disabled` after a throwing settle. It does not say that the field misses it too, or that field reports stop for good. |
| 3 | Recorded as open. |
| 4 | Not recorded. |
| 5 | Not recorded. |
| 6 | Only inside the first review. The text claims a value the app cannot compare "cannot leave the control waiting"; that holds for `reporting`, not for `announcing`. |
| 7 | Mentioned in the second review as correct, not as a decision. |
| 8 | Not recorded. |

- **Fixes it claims:** I confirmed that findings 2, 3, 4 and 6 of the second review are fixed. For 3 this covers exactly the three sequences it listed.
- **Other statements I checked are true:**
  - `destroyed` is treated as `refused` in every library.
  - The held write is released before the waiting changes.
  - The governor hears `disabled` after the outcome.
  - `disabled()` already reads true in `valueChange`.
  - A failed drag commits on release and a failed key press does not.

## Sequences that came out right (traced)

- **Listener writes:** held, the last one wins, applied after `b` is emitted and relayed. A write from a `valueChange` handler comes after it and wins.
- **Listener disables:** waiting changes are refused; the governor and the field hear it after the outcome. The one-time code ends blurred.
- **Listener rebinds:** the current change ends with the old listener, and the next goes to the new one.
- **Listener proposes:** compared after its own write is applied.
- **Listener destroys:** the asker hears `destroyed`, the waiting ones `refused`, and the late `change-reported` is ignored.
- **Listener throws:** `failed`, then the value relay, then the held write, then the waiting changes, then the error to the caller. On main the asker heard nothing and the queue was dropped.
- **Cancel with one or more changes already waiting:** order kept, as long as nothing is proposed after the cancel.
- **A comparison that throws on a held write or a waiting change:** only that one is lost.
- **Member whose group's form fails:** leaves `governing`; on main it was stuck.
- **Waiting member whose own form throws:** the `finally` still tells the group.
- **Slider:** takes a `failed` drag into the gesture, including the swapped thumb.
- **Select:** passes no settle, gets the value through the relay, and its popup stays open. Main never relayed the value.
- **Autocomplete:** drops the pending submit.

## Checklist

1. Stored state outside the model: findings 1, 2, 5 and 6. No new mutable fields, timers or containers; `errors` in `brn-program.ts` is local to one `send`.
2. Re-derived modes: none found.
3. Untrue events: findings 3, 7 and 8. `change-reported` and `held-write-released` are true, sent only by the runner, and not outside events.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. The new states and events are in the tables, including held together with queued. No `default:` and no optional state field.
6. Coordination outside a model: findings 1, 4 and 5.
7. Ratchet: none found in the diff. No baseline or allowlist changed and no suppression was added. `shared-vocabulary.json` gains `failed`, `destroyed` and `BrnFormControlWrite`. The spec "drops the queue when a step throws" was replaced on purpose, because the queue now survives. I did not run the ratchet report, as instructed.
```

### Review of the fourth version, at `ae9568810`

Fixed after it: findings 1 and 2. The rest is recorded above.

```text
explicit-state: changes needed

I reviewed `git diff 40f861130 claude/helper31-failed` for form-control-next and input-otp-next at ae9568810, and read the rest where I needed it. I read only: no file changed, no test, lint, typecheck, build or ratchet run. "Traced" means followed by hand through model, runner and `brn-program.ts`; nothing was reproduced. I read the handoff's intro while still tracing and its third review only after my main trace, so I was not fully blind to it.

Paths are under `libs/brain/`. `FC` = `form-control-next/src/lib`.

**Verdict on the newest part:** the overtaking bug from the third review is fixed, and with `context` readable I found no way for `resuming` to get stuck. The one regression against main is finding 1. It changes only the order in which askers hear `refused`, never a value. It is a blocker only by the skill's wording. Findings 2 and 3 are no worse than main.

## Findings in the newest part

**1. One waiting change is outside the model while it is handed over** - `FC/model/brn-form-control-resuming.ts:30-34`, `FC/model/brn-form-control-settlement.ts:41-43`, `FC/model/brn-form-control-steps.ts:159-166` - items 1 and 6 - **blocker by definition, small in effect** - traced - **regression against main, and against 40f861130**
- **Hidden state:** "this change was taken out of `queued` but not answered yet". Between `queue-resumed` and `waiting-change-released` it exists only as an event in the `brnProgram` queue.
- **Sequence:** `c` and `d` wait behind `b`. The `valueChange` handler of `b` destroys the control (the `settle` of `b` or a governor relay can do the same).
  1. The queue is `queue-resumed`, `destroyed`.
  2. `queue-resumed` leaves `resuming [d]` and puts `released(c)`, `queue-resumed` behind `destroyed`.
  3. `destroyed` refuses `d`. Then `released(c)` reaches a destroyed control and `unready` refuses `c`.
- **Result:** the askers hear `d`, then `c`. On main `c` is already `announcing` with `d` queued, so they hear `c`, then `d`. Nobody is left without an answer.
- **Not affected:** a form listener that destroys the control. That still gives `b` destroyed, then `c`, `d` refused.
- **Explicit form:** `resuming { next: proposal | null, queued }` (a tagged union is better), and a `waiting-change-released` event without a payload. `destroyed` then refuses `next` and `queued` in order. Add a spec: two changes wait, the `valueChange` handler destroys.

**2. A waiting change that cannot be compared is dropped without an answer** - `FC/model/brn-form-control-resuming.ts:52` through `answerTo` in `FC/model/brn-form-control-changes.ts` - item 1 - **note** - traced - **not a regression** (main got stuck in `announcing`)
- **Sequence:** `b` ends while `c` waits, and `equal(b, c)` throws. `update` throws, `c` is already out of `queued`, and its `settle` is never called. The proposer has long returned; the error goes to whoever proposed `b`.
- **Reach:** the asker must pass a `settle` and use a custom `equal`. The checkbox group, toggle group, slider, input-otp, combobox and autocomplete compare with safe functions. Radio can throw, but passes no `settle`.
- **Explicit form:** with `next` from finding 1, a `queue-resumed` that still finds `next` there knows its release failed. It can settle it as `refused` and go on.

**3. `resuming` never ends if its one event is lost** - `FC/brn-form-control.ts:115-120`, `core/src/helpers/brn-program.ts` (`stepQueued`) - items 1 and 6 - **note** - traced - **not a regression** (main gets stuck in `announcing`)
- **Hidden state:** "is a `queue-resumed` still in the queue?". A proposal in `resuming` only joins `queued`; it starts nothing.
- **Cause:** `update` works out the governance before every event, also for `queue-resumed`. If that throws, the event is gone.
- **Sequence:** a toggle in a toggle group has a change waiting. Its `pressedChange` handler calls `group.setValue([bad])`, where `bad` makes the app's `compareWith` throw. `governance()` calls `group.pressed()` (`toggle-group-next/src/lib/brn-toggle-group.ts:147`) and throws. The toggle stays in `resuming` even after the group gets a good value, until it is destroyed.
- **Reach:** narrow. The same comparison also runs while rendering.
- **Explicit form:** read the governance only in the branches that need it, or let a proposal in `resuming` ask for `resume-queue` again (safe only together with `next`).

**4. The one-time code restores the focused slot, not the slot that was typed in** - `input-otp-next/src/lib/model/brn-input-otp-steps.ts:229-234` - item 2 - **note** - code traced, reach is a guess - **not a regression**
- `proposal-settled` does not say which slot asked, so the model derives it from the focus. If text arrives in a slot the model does not hold as focused and the form throws, that slot keeps the raw text. The normal typing route is right.
- **Explicit form:** carry the slot on `propose-value` and `proposal-settled`.

**5. Disabling in a `valueChange` handler now refuses the changes that wait** - `FC/model/brn-form-control-reporting.ts:111-117` - **note** - traced - **behaviour change against main**
- **Sequence:** `c` waits, and the `valueChange` handler of `b` disables the control. Main has already marked `c` as announcing and takes it, although the control is disabled. The branch refuses it, which is better.
- The handoff and the migration row describe this only for a handler of the form.

## Faults that main has too

- **A failed key press is not marked as handled** - `input-otp-next/src/lib/brn-input-otp-input.ts:150,161`. When the form throws, `send` throws, so `preventDefault` is skipped.
  - **Sequence:** value `abc`, Backspace in slot 1, the form throws. The model removes `b`; then the browser also deletes the character in the slot, which gives a second `input` and removes another one.
  - Traced up to the skipped `preventDefault`; the browser part is a guess. Not recorded.
- **A `settle` that throws also loses `relay-value` and `emit-touched`,** not only the disabled relays. `relay-value` is in the third review but not under "Open".
- **A comparison that throws at `change-announced`** leaves the control in `announcing` (`FC/model/brn-form-control-changes.ts:160,194`). Recorded as open, and true.

## The handoff against the code

| Statement | True? |
|---|---|
| Every ending step compares nothing | Yes for canceled, reported and not-taken outcomes. **No** for announced and governed when the change is taken: `changeTaken` and the relay compare. The handoff's own "Open" entry says so. |
| What waited stays in the model | Not for the change being handed over (finding 1). |
| A throwing settle or an incomparable value loses only itself | The other waiting changes are safe. A throwing settle also loses the relays behind it; an incomparable change also loses its answer (finding 2). |
| The order of proposals is kept | Yes for announcing and values. No for the refusals in finding 1. |
| A governor that throws before it answers gives `refused` | Yes. If it had already answered, the second event is ignored. |
| `await-field-render` first, so nothing that throws silences the field | Yes. |
| The one-time code restores the focused slot | Yes, with the limit in finding 4. |
| Findings 1, 4, 5, 8 and the field part of 2 of the third review are fixed | Yes. |

Findings 1 to 5 are not recorded there.

## Sequences that came out right (traced)

- **Before and after a cancel:** `propose(c)`, `cancel()`, `propose(d)` gives `b` refused, then `c`, then `d`. A proposal from the `settle` of `b` joins after `d`. The late `change-announced(b)` is ignored.
- **During a report:** proposals wait. The held write is released first, and the waiting ones are compared after it.
- **During a waiting change's own announcement:** the leftover `queue-resumed` is ignored, new proposals go behind the older ones, and a cancel starts a fresh resume. I found no route to two live `queue-resumed` events.
- **Between two waiting changes:** a proposal joins the end; a write is applied and relayed, and the next change is compared with it. A write from a `valueChange` handler still comes after the held write.
- **Disabling while changes wait:** each is refused in its turn, in order.
- **Destroying while announcing, governing or reporting:** everything is answered, in order.
- **Throws:**
  - Settle: the resume is already queued, so the others go on.
  - Governor: `refused`, then the next change.
  - Form listener: `failed`, then the held write, then the waiting changes.
  - Comparison on a held write: only the write is lost.
- **Ways out of `resuming`:**
  - Empty queue: `none`.
  - Release: `announcing`, `reporting`, or it stays in `resuming` with a resume behind it.
  - `destroyed`.
  - Every entry sends exactly one `resume-queue`, before any command that calls app code.
- **Unreachable but harmless:** `brnWaitingChangeReleased` in `none`, `announcing`, `governing` and `reporting`, and `unready` for a release while `configuring`.

## Checklist

1. Stored state outside the model: findings 1, 2 and 3. No new mutable fields, timers or containers.
2. Re-derived modes: finding 4.
3. Untrue events: none new. `queue-resumed` and `waiting-change-released` are sent only by the runner and are not outside events. The recorded combobox and autocomplete "not taken" for `failed` is still open.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. `resuming`, empty and queued, has rows, and both events have columns; no `default:`, no optional state field. No row or spec combines `resuming` with two waiting changes and `destroyed`.
6. Coordination outside a model: findings 1 and 3.
7. Ratchet: none found. The branch changes only `shared-vocabulary.json` under `tools/ratchet`; no baseline or allowlist change. The ratchet report was not run, as instructed.
```

### Review of the last change, at `4a9f63f19`

No code changed after it. Its corrections and the faults it found on main are in the text above.

```text
explicit-state: changes needed

The skill allows `pass` only when every checklist item is "none found", and I have two notes on this change. **Neither is a blocker, neither can be reached today, and I found no regression against origin/main in this diff.** I would not hold the change for them. Findings 3 to 6 are faults main has too.

I read `git diff ae9568810 claude/helper31-failed -- libs/brain`, plus the model, runner, `brn-program.ts` and main's versions. I ran and edited nothing. "Traced" means followed by hand through model, runner and program queue. I opened the handoff only after tracing `resuming`; I compared the toggle-group case (finding 6) with the code after reading about it there.

`M` = `libs/brain/form-control-next/src/lib/model`

## Your direct questions

| Question | Answer (all traced) |
|---|---|
| Answered twice? | No. `waiting-change-due` removes the first change in the same step that answers it. If that update throws, no command ran, so the later `refused` is the only answer. |
| Never answered? | Not by a throwing comparison in `resuming`. It can happen when a settle throws during destroy (3), or when the governance cannot be read (6). |
| Out of order? | Waiting changes keep their order. A change proposed while the control is locked is refused ahead of them (4). |
| Two live `queue-resumed`? | Not reachable. If it happened, waiting changes would be refused without being tried (1). |
| Stuck in `resuming`? | Only if `update` throws before it reaches the model, because the governance cannot be read (6). |

**Why only one `queue-resumed` is live.** It has three senders:
- `brnChangeEnded` (`M/brn-form-control-reporting.ts:111-116`), when a change ends.
- The two `resuming` branches (`M/brn-form-control-resuming.ts:31-44`), each of which uses one up and sends one.

`answer-waiting-change` and `resume-queue` run back to back with no app code between them. So the resume always sits directly behind its `waiting-change-due`. If the change goes to `announcing` or `reporting`, that leftover resume is ignored before the change can end.

## Findings on this change

**1. Note: "the answer threw" is inferred from event order** - `M/brn-form-control-resuming.ts:38-43` - items 1 and 6 - traced, not reachable
- **Hidden state:** `answering` plus `queue-resumed` is taken to mean "the answer failed". That holds only while exactly one resume is live, and neither the model nor the handoff states this.
- **If two were live,** with `c` and `d` waiting:
  1. The first resume gives `c` its turn.
  2. The second refuses `c` before it was tried.
  3. The `waiting-change-due` for `c` is ignored, and `d` goes the same way.
- The version at ae9568810 would have tolerated a second resume, so this one is more fragile.
- **Explicit form:** put a turn id on `answering` and on both events, and ignore any that does not match. At the least, write the rule down.

**2. Note: `answering` with nothing waiting is allowed by the type and has no table row** - `M/brn-form-control-model.ts:92-96`, `M/brn-form-control-table-fixture.test.ts:246-258` - item 5 - traced, not reachable
- The code handles it harmlessly: resume goes to `none`, due is ignored.
- **Explicit form:** `answering { first, queued }` as its own variant, or a table row.

## Faults main has too

**3. Should fix: a settle that throws during destroy leaves the later askers without an answer** - `M/brn-form-control-settlement.ts:24-43`, `M/brn-form-control-steps.ts:142-156` - item 1 - traced - not a regression
- **Sequence:** `c` and `d` wait, the `valueChange` handler of `b` destroys the control, and the settle of `c` throws. Both refusals are in one command list, so `d` is never told and `unmark-label` is skipped.
- The same happens when destroying from `announcing`, `governing` or `reporting`.
- **Explicit form:** make each settlement its own step, or guard `settle-proposal` in the runner.

**4. Note: a change proposed while locked is answered before older waiting ones** - `M/brn-form-control-changes.ts:110` - traced - not a regression
- **Sequence:** `c` waits, and the `valueChange` handler of `b` disables the control and proposes `d`. The askers hear `d` refused, then `c` refused.
- On main, `d` is also refused first, and then `c` is even emitted. No value is wrong here.

**5. Note: an incomparable change is answered only if it had to wait** - `M/brn-form-control-changes.ts:112-113` - item 1 - traced - not a regression
- **Sequence:** nothing waits, and the `valueChange` handler of `b` proposes an incomparable value. `pending` is already `none`, so the update throws and its settle is never called. The error goes to whoever proposed `b`.
- Proposed from the `valueChangeDetails` handler, the same value waits and hears `refused`.

**6. Note: an unreadable governance loses the resume, and can lose `destroyed` too** - `libs/brain/form-control-next/src/lib/brn-form-control.ts:115-120`, `:176-181` - items 1 and 6 - traced - not a regression
- `update` reads the governance before every event. If it throws on `queue-resumed`, the control stays in `resuming` and later proposals only pile up.
- If it still throws at teardown, `destroyed` is lost as well. The waiting changes are never answered, and the `control-unregistered` line after it is skipped. Main reads it the same way.

## Every pair of `resuming` (traced)

| Event | `next`, empty | `next`, one or more | `answering`, one or more |
|---|---|---|---|
| `queue-resumed` | `none` | `answering`; sends due, then resume | first refused, back to `next`; the resume is queued before the settle runs |
| `waiting-change-due` | ignored | ignored | answered: announced, reported to the form, or settled (`refused` if locked) |
| new proposal | joins the end | joins the end | joins the end; the first stays first |
| write | applied, still resuming | same | same; the due change is compared with the new value |
| disabling | setting changes | each refused in its turn | same |
| late cancel, announced, governed or reported | ignored | ignored | ignored; ids are never reused |
| destroy | nothing to answer | all refused in order | all refused in order, including the first; the later due and resume do nothing |

`answering` with an empty queue is finding 2.

**With a throw at each step:**
- **Settle of the change that ended:** the resume is already queued, so the rest go on.
- **Settle of a waiting change** (equal, repeated, locked, or refused after a throw): the resume is already queued. Only that error surfaces.
- **Comparison in `waiting-change-due`:** state is unchanged, the next resume refuses that change, and the rest go on.
- **Comparison on a write:** only that write is lost.
- **`queue-resumed`:** compares nothing.
- **Comparison after a waiting change was announced, with `'announced'`:** stuck in `announcing`, as on main and as recorded.

The input-otp change is a pure move with the same behaviour. The new checkbox spec only pins a recorded decision.

## Against the handoff

**The text on `resuming` matches the code,** including the turn, the refusal after a throw, and the held write going first. Findings 1 and 2 of the fourth review are fixed. Four corrections:
- "A change proposed meanwhile joins the end" is true only while the control is not locked (4).
- "It waits until it is destroyed" (toggle group) holds only if the governance can be read again by then (6).
- The list of reasons for `refused` under "The outcome of a proposal" lacks "could not be compared" and "the governor threw".
- The one-live-resume rule is not written down (1).

| Finding | Recorded? |
|---|---|
| 1, 2 | No. The fourth review only says it found no route to two live resumes. |
| 3 | No. "Open" covers the relays and `emit-touched` skipped by a throwing settle, not the other askers. |
| 4, 5 | No. |
| 6 | The lost resume, yes. The lost `destroyed`, no. |

**Spec gaps:** I found no spec where the settle of a waiting change throws, or where a settle throws during destroy.

## Checklist

1. Stored state outside the model: finding 1; on main too: 3, 5, 6. No new mutable fields, timers or containers.
2. Re-derived modes: none found.
3. Untrue events: none found in this change. Only the runner sends `queue-resumed` and `waiting-change-due`, and neither is an outside event.
4. Intercepted outputs: none found.
5. Undecided pairs: finding 2. Both events have columns, the reachable `resuming` states have rows, and there is no `default:` or optional state field.
6. Coordination outside a model: finding 1; on main too: 6.
7. Ratchet: none found. This diff changes nothing under `tools/`, and the branch changes only `shared-vocabulary.json` there. The changed spec expectation is stricter (`incomparable refused`). I did not run the ratchet report, as instructed.
```

### Review of the touched handler fix, at `1fb73a2af`

Findings 1 to 3 are fixed after it (`41e2ffa60`), and the rest of finding 1 in the commit that adds `told.role`.

```text
explicit-state: changes needed

There is one regression, narrow but permanent once hit. The three fixes themselves come out right in every order I followed. Everything here is traced by reading; I ran nothing and changed nothing.

`M` = `libs/brain/form-control-next/src/lib/model`

## Findings

**1. Should fix: a control with nothing waiting can now stay in `resuming` for good**
- **Where:** `M/brn-form-control-reporting.ts:155-162`, with `libs/brain/form-control-next/src/lib/brn-form-control.ts:115-120`. Items 1 and 6.
- **Setup:** a toggle with its own form control, inside a toggle group whose `compareWith` can throw, e.g. `(a, b) => a.id === b.id`.
- **Sequence:**
  1. The toggle is pressed and the group answers `emitted`. The toggle goes to `reporting` and its form listener returns.
  2. `change-reported` is stepped while the governance is still readable. The state becomes `resuming` with an empty queue, and `queue-resumed` is queued.
  3. `emit-change` runs. The app's `pressedChange` handler calls `group.setValue([null])`.
  4. `queue-resumed` is stepped. `update` reads the governance first, `compareWith` throws, and the event is dropped.
  5. The app gives the group a good value again. The toggle is still in `resuming`, and nothing will send another `queue-resumed`.
  6. Every later press joins `queued` with no commands (`M/brn-form-control-changes.ts:127-133`). The group is never asked. An asker hears nothing until the control is destroyed.
- **Main:** does not have it. The change ends in `none` in the same step, so the toggle works again once the group value is good. The parent commit also ended in `none` here, because nothing waited and nothing was untold.
- **Same cause, older than this commit:** if the form *listener* (step 1) makes the group value unreadable, `change-reported` is lost and the control stays in `reporting`. Main does not have that either.
- **Hidden state:** "is a `queue-resumed` still on its way", which lives only in the program queue.
- **Explicit form:** do not let an unreadable governance drop events that do not need it. `queue-resumed` needs it only to choose whether the field hears `own`. Either make it a context setting read on demand, or give the governance an `unreadable` kind. Add a test that repairs the group value and presses again.

**2. Should fix: the handoff is now false on this point**
- **Where:** `.agents/handoff/helper31-form-control.md`, "Open", the bullet "A toggle group whose `compareWith` throws while a toggle has a change waiting".
- Since this commit no waiting change is needed; any report is enough (finding 1). The bullet also leaves out the `reporting` variant.
- "On main it waits in `announcing`" does not cover this sequence, which main survives.

**3. Note: the second telling step has no table cell**
- **Where:** `M/brn-form-control-table-fixture.test.ts:259-264`, `M/brn-form-control-resuming.ts:20-23`. Item 5.
- `ready/resuming/untold` covers only step one: disabled is told, `heard` stays `only`. No start row has disabled told and read-only still untold, so the `relay-readonly` step is not pinned in either table.
- It is covered only by the third test in `brn-form-control-touched-while-told.spec.ts`.
- **Explicit form:** add the row `ready/resuming/untold-readonly`.

## Sequences that came out right

| Sequence | Result |
|---|---|
| Touched handler proposes `d`, `valueChange` handler disables | `d` joins `resuming`, disable applies, `d` is refused once |
| Touched handler proposes `f`, `valueChange` handler proposes `g` | `f`, then `g`; each answered once |
| Form writes `x`, then `[value]` gives `b`, equal to the current value | The held `x` is dropped; ends at `b` |
| Form writes `x`, then `[value]` becomes undefined | Owner changes, `x` stays held and is released |
| Governor throws on `disabledChanged` | The next resume is already queued; read-only is told |
| Disabled or read-only flips back between the two steps | Only the real difference is told, once |
| Governor changes disabled while it is being told | Told again with the new value; not stale |
| Settle throws at the end of a report | The resume is already queued; the control reaches `none` |
| Control destroyed while resuming | Waiting changes hear `refused` once |

- **One live resume:** still true. The new `heard` branch uses one up and sends one, and `answering` cannot start before everything is heard.
- **Table cells:** I found none that is wrong against the code. The `queue-resumed` cell of the `held` rows drops the held value, but the release always stands before the resume. It is reached only if that release throws, for example on a value the app cannot compare. Main loses such a write too.
- **New tests:** all three would fail without the fix. Without it, `d` is `emitted`, the value ends at `x`, and `readonly` is missing.

## Checklist

1. Stored state outside the model: finding 1. No new mutable fields, containers or timers.
2. Re-derived modes: none found. `holdsWrites` is a full switch over the pending kind.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: finding 3. No `default:` and no optional state field.
6. Coordination outside a model: finding 1, the group's governance read before every event.
7. Ratchet: none found. The commit changes nothing under `tools/` and adds no disable comment. The report was not run, as instructed.
```

### Review of the toggle fix, at `1167f99f0`

Findings 1 to 3 are on main too and stand under "Open", with what the tests showed. Finding 4 is corrected above. Findings 5 and 6 are notes, not acted on.

```text
explicit-state: changes needed

The two fixes work for the sequences they name. The same cause still leaves a toggle dead by two other routes and loses a disabling. Main has these three too. I traced everything by reading and ran nothing.

`M` = `libs/brain/form-control-next/src/lib/model`. Setup: a toggle in a toggle group whose `compareWith` throws on `null`. "Breaks the group" means `group.setValue([null])`.

## Findings

**1. Should fix: a `pressedChangeDetails` handler that breaks the group leaves the toggle in `announcing` for good** (items 1, 6)
- **Where:** `M/brn-form-control-changes.ts:195`.
- **Sequence:**
  1. The toggle is pressed and `announce-change` runs. The handler breaks the group.
  2. `change-announced` reads `context.governance.kind`, which throws, so the event is dropped.
  3. The app repairs the group. Every later press only joins `queued` (`:124-129`). Askers hear nothing until the control is destroyed.
- **Cause:** this step needs only the *kind*. `BrnToggle` knows the kind without comparing (`_group === null`, `brn-toggle.ts:99`, `_groupFacts`).
- **Explicit form:** give the governor and the context a `role: 'own' | 'governed'` that never reads the group's value. Keep `value` and `locked` for `locked()` and `brnLatestValue`. This also fixes finding 2 and could replace the recorded `told.role`.
- **Main:** yes.

**2. Should fix: a disabling outside a report is lost** (item 1)
- **Where:** `M/brn-form-control-relay.ts:37-55`. `roleOf` still asks the group for `none`, `announcing`, `governing` and `resuming` with `heard: everything`.
- **Sequence A:** a `pressedChange` handler breaks the group, then calls `pressed.disable()`. `queue-resumed` ends in `none`. Then `form-disabled-changed` throws in `roleOf` and its state is dropped. The form is disabled and the toggle stays enabled, also after the group is repaired.
- **Sequence B:** the group is broken, then disabled. `notify-members-disabled` (`brn-toggle-group.ts`, `_run`) throws on the first member. That member drops the event and the members behind it are never told.
- **Test gap:** the new test disables in the form listener, never in the `pressedChange` handler.
- **Main:** yes.

**3. Should fix: a press queued in the group leaves its toggle in `governing` for good** (item 6)
- **Where:** `brn-toggle-group-update.ts`, `itemToggled`; `brn-form-control-runner.ts`, `govern-change`.
- **Sequence:**
  1. Toggle A is pressed. The group's program runs `propose-value`, and the group's `valueChange` handler runs inside it.
  2. The handler breaks the group and calls `toggleB.toggle()`. The write waits in the group control's queue, so B still reads a good value and reaches `governing`.
  3. B's `item-toggled` waits in the group's program. When it is stepped, `compareWith` throws and its `settle` is dropped.
  4. The `catch` in `govern-change` sees nothing, because `propose` had already returned.
- **Explicit form:** the group must answer an `item-toggled` it cannot compare with `refused`, for example by keeping the asker in its state until answered, as `answering` does here.
- **Main:** yes. Not listed in the handoff.

**4. Should fix: the handoff is false or incomplete here**
- "A governed control asks its group only in a step that needs the group's value" is false. `change-announced`, `roleOf` and `brnValueRelayed` need only the kind.
- The "Open" bullet names only steps that announce or take up a waiting change. It omits disabling (finding 2), and value writes that change the control's own value, including `held-write-released`.
- It says such a step "fails", not that the toggle is then dead until destroyed (finding 1).

**5. Note: `change-reported` can still throw while `reporting` must end**
- **Where:** `M/brn-form-control-reporting.ts`, last line of `brnReportEnded`. `brnValueRelayed` reads `context.governance` although `told.role` is there.
- Governed toggles never reach it, because their `changes` is always false. It takes a custom governor that turns from `own` to an unreadable `governed` during the listener.
- **Explicit form:** pass the role in.

**6. Note: a focused toggle can lose its label mark**
- **Sequence:** the form listener breaks the group and disables the focused toggle. The disabling is stored, but `report-field-unfocused` reads the governance (`brn-form-control.ts`, `fieldUnfocused`) and throws. `mark-label` stands behind it and is skipped, so the label is not marked disabled.
- The spec uses `button.click()`, which does not focus.
- **Main:** loses the whole event.

## What came out right

- `told.role` is dropped once everything is heard, and `heardNext` keeps it. If the role changes during a report it is stale, but I found no harm in the shipped controls. The field registers a control once, by its first role.
- In the sequences the commits fix, each asker is told once, and `resume-queue` stands before anything that can throw.
- A waiting change that meets an unreadable group is `refused` once.
- I found no wrong table cell in the changed rows I read. `untold-readonly` matches the code. Some governed `reporting` rows start with `changes: true`, which governed controls never reach.
- Both new test pairs would fail without their fix.

## Checklist

1. Stored state outside the model: no new fields, containers or timers; findings 1 and 2.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no `default:`, no optional state field.
6. Coordination outside a model: findings 1 and 3.
7. Ratchet: none found; neither commit touches `tools/`. The report was not run, as instructed.
```

### Review of the value a multiple control starts with, first version

All fixed, 1 to 3 by the present design, except: 5 is in the migration row of select, and of 8 `ngModel` inside a `<form>` and
helm have no test.

```text
explicit-state: changes needed

All findings are traced by reading. Nothing was run, `pnpm ratchet` included.

**1. should fix (item 5): a multiple control that turns single keeps `[]` as its one value. New for an untouched control.**
- Steps: `<div brnSelect name="x" [multiple]="m()">`, no value, `m` goes true → false.
- `modeChanged` (`libs/brain/select-next/src/lib/brn-select-governor.ts:47`, `libs/brain/combobox-next/src/lib/brn-combobox-store.ts`) makes `{kind:'single', value: []}`. `serializeValue([])` is `"[]"`.
- Select: the placeholder disappears, the text is `[]`, and the hidden input submits `x=[]`. Combobox: `[]` is proposed as input text. App `itemToString*` functions receive an array.
- Main: `null`, so placeholder and `""`. Main has the bug only after a choice was made.
- Hidden state: "this list is only the start value". Explicit form: `mode-changed` reads an empty list as `null` in single mode. No test covers this.

**2. should fix (item 5): a `[value]` that goes from `undefined` to `null` marks an untouched field dirty. New.**
- Steps: `brnField` > `brnSelect multiple [value]="v()"`, `v` starts `undefined`, then `null`.
- `brnSettingsAfter` writes `null`. `equal([], null)` is false, so it is relayed (`brn-form-control-relay.ts`, `valueRelayed`). `initialValue` stays `[]`.
- Result: `data-dirty` on trigger and field, `required: 'enforced'`, and validation in `onChange` mode (`field-next/.../brn-field-steps.ts`, `valueChanged`).
- Main: `null` equals `null`, nothing happens.
- Explicit form: decide this pair in the model, for example the first given value replaces an unused start as `initialValue`.

**3. should fix (item 5): the model ignores a seen form write when the owner is `self`.**
- `brn-form-control-start.ts`, `givenBySomeone`: `self` returns false without reading `formWrite`. The new `configuring/form-written` cell therefore replaces the written empty value, against the lead's condition.
- Not reachable through Angular forms: `setUpControl` writes and registers synchronously.
- Fix: return true whenever `formWrite.kind === 'seen'`.

**4. note: `valueGiven` is now true for an untouched multiple control.** `brn-form-control-views.ts:53` compares `initialValue !== empty`. The only reader is toggle-group, which has no `start`, so nothing breaks today.

**5. note: visible text change, not in the migration.** With a placeholder and a null label in `items`, an untouched multiple select showed that label and now shows the placeholder (`brn-select-value-base.ts:28`). Base UI shows neither.

**6. note: `NO_CHOICE` (`brn-form-control-token.ts:172`) is shared and not frozen.** No library code mutates it. An app that casts and pushes would change every later start. Base UI documents its array as frozen.

**7. note: migration rows.** The 1.x half is true. But `BrnSelect` and `BrnCombobox` have no `value()`, `selected.value()` was already a list, and a bound app value stays as it was. Name the form control's `value()`. The handoff is true but omits finding 1.

**8. note: tests.** The reactive and ngModel cases are guards that also pass on main. The plain-host and `no value` cases need the change. Missing: mode change, late `null`, `ngModel` inside `<form>`, helm.

**Checked, no problem found**
- Mode at `initialised`: Angular sets all inputs before the first hook, so static, bound and helm-forwarded `multiple` are known. Server render uses the same path.
- `ngModel` in `<form>` registers a microtask later: the control shows `[]`, then `null`. The field takes dirty from the form.
- `required`, reset, `filled`, hidden inputs and FormData treat `[]` and `null` alike in multiple mode.
- The stores hold the same empty list as the control. Helm has no `null` check.

**Checklist**
1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: findings 1–3. Every table row has the new column. No optional state field, no `default:`.
6. Coordination outside a model: none found.
7. Ratchet: no baseline, allowlist or disable changed in the diff.
```

### Review of the value a multiple control starts with, second version

It led to the present design (`start-changed`). 1, 2 and 4 are fixed with tests. Of 3, the control is clean and the field is
the limit named above. The commits it read were replaced before the first push.

```text
explicit-state: changes needed

All traced by reading; nothing was run, `pnpm ratchet` included.

**1. should fix (item 5): blur, submit, validate and reset still give the field raw `null`.**
- `libs/brain/form-control-next/src/lib/brn-form-control.ts`: `fieldBlurred` and `_handle.value` read `this.value` without `brnFormControlFieldValue`.
- Reset: `brnForm` > `brnField` > `brnSelect multiple [value]="v()"`, `v` null. Reset the form: `initialValue` becomes `null` (`brn-field-form-port.ts:35`). Set `v` to `['a']`, then `null`: the field hears `[]`, so it stays dirty while the control is clean. Main: clean.
- Validator: in `onChange` mode, `['a']` → `null` calls it with `[]`; blur or submit calls it with `null`. Main: always `null`.
- Fix: normalise both reads.

**2. should fix (item 5): a select that turns single still shows `[]` without a placeholder.**
- Steps: `<brn-select-value />` without `placeholder`, untouched, `multiple` true → false.
- `libs/brain/select-next/src/lib/brn-select-value-base.ts:21,25` reads the raw control value. The text is `[]`, `itemToStringLabel` receives an array, and `value` is `[]`. With a placeholder, a null label in `items` is skipped. `HlmSelectValue` shares this.
- Main: null label or empty text.
- Fix: `brnSelectSingleValue` there. The new test sets a placeholder, so it misses this.

**3. should fix (item 5): after the mode change, clearing leaves the control and field dirty.**
- Steps: untouched multiple combobox in `brnField`, turn it single, pick `a`, empty the input.
- The value is `null`, but `initialValue` stays `[]` in both models. `start` is now `empty`, so nothing equates them. Main: clean.
- Hidden state: which mode `initialValue` was captured in. Fix: keep the start in the model, or handle the mode change there.

**4. should fix (item 2): a single select whose item value is `[]` submits nothing.**
- Steps: never multiple, `[value]="[]"` on an item, pick it.
- `brnSelectSingleValue` in `brn-select-inputs.ts:48` and `brn-select-members.ts:17` (combobox: `:48`, `:22`) gives `''`, so `required` fails. The store still holds `[]` as a value (`valueChanged` uses `brnSelectedValueOf`), so the item shows as chosen. Main submits `"[]"`.
- Hidden state: "this list is a leftover start". Finding 3's fix could carry it.

**5. note: handoff.** "What the field hears all go through `brnEmptyAsStart`" is false (1). "For the text" is false for select (2). "The mode is read once" holds only for the start value; dirty, `valueGiven` and reports follow the live mode. Both migration rows are true.

**6. note: tests.** The mode tests and the `valueGiven` test pass on main; they guard only against the earlier branch commits. Missing: reset, blur, no placeholder, clearing after the mode change.

**No problem found:** calendar, date picker and toggle group (no `start`, same path as before); dirty and touched under Angular forms; `start()` reads (computed or untracked); the frozen array; the new table cells, including the corrected `form-written` one.

**Checklist**
1. Stored state outside the model: none found.
2. Re-derived modes: finding 4.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: findings 1–3; every table row has the new column.
6. Coordination outside a model: none found.
7. Ratchet: none found; `tools/` is unchanged.
```

### Review of the value a multiple control starts with, third version

Fixed: 1 (`startChanged()` gives back the value for the new mode; a red test in select and in combobox), 3, 4 (red test), 5, 6
and 7. Of 2, the case stays as Base UI has it: it is named in the limit above and has a test.

```text
explicit-state: changes needed

All traced by reading; nothing run, `pnpm ratchet` included.

**1. should fix (items 1, 6): `startChanged()` can be queued, and `modeChanged` then reads the old list.**
- Steps: untouched `brnCombobox [multiple]="m()"`. A `(touched)` handler (or a cancelling `(valueChangeDetails)` one) sets `m` to false and calls `detectChanges()`.
- The control's program is still running that command, so `send` only queues (`libs/brain/core/src/helpers/brn-program.ts`).
- `modeChanged` (`combobox-next/src/lib/brn-combobox-store.ts:248`, `select-next/src/lib/brn-select-governor.ts:43`) reads the frozen list and stores `{single, []}`. `start-changed` then makes the control `null`, without a relay.
- Result: the control has `null`, the library model `[]`. The combobox proposes `[]` as text; the select model counts a value.
- origin/main: no, it reads `null`.
- Hidden state: "start-changed is still waiting". Fix: read through `brnEmptyAsStart` with the new start, or relay the value from the model.

**2. should fix (item 5): the field gets dirty without any choice, beyond the named limit.**
- Steps: `brnField` > select, `[value]` undefined, single. Turn it multiple, then set `[value]` to `null`.
- `brnStartChanged` (`form-control-next/src/lib/model/brn-form-control-start.ts:48`) turns `null` into `[]` without telling the field. The later `null` differs from `[]`, is relayed, and the field hears `[]` against its initial `null` (`field-next/src/lib/model/brn-field-steps.ts:81`).
- Result: field dirty, `required` enforced, validation in `onChange` mode; control clean.
- origin/main: no.
- Fix: let the field know of an unused start, or name this case in the limit.

**3. should fix (AGENTS.md, outside events): `start-changed` is missing from `BrnFormControlOutsideEvent`** (`form-control-next/src/lib/model/brn-form-control-model.ts:215`). The libraries cause it through `startChanged()`. The events behind `propose`, `setValue`, `focusLost`, `popupChanged` and `governorDisabledChanged` are all listed.

**4. note: `start` without `filled` marks an untouched control filled.** The fallback in `form-control-next/src/lib/brn-form-control.ts` (`filled()`) compares with raw `empty`. Select and combobox pass `filled`, so nothing breaks today.

**5. note: migration step.** `BRN_FORM_CONTROL` gives `value()` as `unknown`, so `(value() ?? []).length` does not compile there. Say to narrow it first. The rest of both rows is consistent with the code.

**6. note: handoff.** "On main it was clean" holds for multiple → single. For single → multiple, a choice picked and removed by the user is dirty on main too (`[]` against `null`).

**7. note: tests.**
- "keeps a choice and a bound null when the mode changes" never binds `null`.
- These also pass on main: `valueGiven`, the reactive and ngModel cases, both libraries' mode tests, the `[]` item.
- Missing: field marks after a mode change; finding 1.

**No problem found**
- Hook order: `BrnFormControl` initialises before the library's `ngOnChanges`; `start-changed` goes out only when `multiple` changes.
- `start-changed` while announcing, resuming or held; the new table cells.
- Field report extraction: same order and arguments, except the intended value.
- Frozen array: picks, removals and clears propose new arrays. Apps see it only through `value()` and field validators.
- Single mode; Base UI references.

**Checklist**
1. Stored state outside the model: finding 1.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: finding 2; every table row has the new columns.
6. Coordination outside a model: finding 1.
7. Ratchet: none found; `tools/` unchanged, no new disables.
```

### Review of the value a multiple control starts with, fourth version

Fixed: 2 (its test said dirty before, it failed first with clean) and 4. Of 1, the behaviour stays, is named above as
different from Base UI and has a test; the migration rows name it. 3 is left: main has the same visible result.

```text
explicit-state: changes needed

I traced all of this by reading and ran nothing, `pnpm ratchet` included. I read the handoff and its earlier review texts only after I had these findings. They already name the behaviour in 1 and 2 as chosen, so I say below why I still report both.

**1. should fix (item 5): a `null` that the parent gives reaches the field's validator as `[]`. New.**
- **Where:** `libs/brain/form-control-next/src/lib/brn-form-control.ts:145` (handle value), `:127` (blur), `:229` (registration), and `model/brn-form-control-field.ts:84` (report).
- **Steps:**
  1. Use `<div brnField [validate]="v => v === null ? 'Pick one' : null"><div brnSelect multiple [value]="null">`, without an Angular form.
  2. Submit the form, call `validateNow()`, or blur in `onBlur` mode.
- **Wrong result:** the validator gets `[]` and returns no error, while `control.value()` is `null`. One value reads differently in two places.
- **origin/main:** no, the validator gets `null`.
- **Base UI:** gives the raw value. `SelectRoot.tsx` registers `value`, and `useFieldControlRegistration.ts` commits `registration.value`. Only an untouched, uncontrolled control has `[]` there.
- **Why report it:** the migration rows say "A [value] and a value that a form or ngModel writes stay as they are, null included". That is untrue for the validator.
- **Hidden state:** "is this empty value the start's or the parent's". The model knows it (`givenBySomeone`), but these four reads ignore it.
- **Fix:** give the field the raw `state.value`, which `initialised` has already set to `[]` when nobody gave a value. Make "null equals `[]`" part of the comparison only: tell the field the equality, or skip the report when both sides are the same under `brnSameWithStart`. If the present behaviour stays, correct both migration rows and record the difference from Base UI.

**2. should fix (item 5): an untouched field becomes dirty when `null` is bound after a mode change. New.**
- **Where:** `model/brn-form-control-relay.ts:69`, with `model/brn-form-control-start.ts` (`brnStartChanged`). The test at `brn-form-control-start.spec.ts:244` fixes the wrong result in place.
- **Steps:**
  1. Put a select or combobox in `brnField`, `[multiple]` false, `[value]` `undefined`.
  2. Set `multiple` to true.
  3. In a later render, set `[value]` to `null`.
- **Wrong result:**
  - `start-changed` makes the value `[]` without telling the field, which captured `null`.
  - The later `null` differs from `[]` under the raw `context.equal`, so the field hears `[]` and compares it with `null`.
  - The field gets `data-dirty` and enforced `required`, and validates in `onChange` mode. `control.dirty()` is false. Nobody made a choice.
- **origin/main:** no, `null` equals `null`, so nothing is relayed.
- **Base UI:** by reading, it stays clean. The value was uncontrolled at the first render and is still `null`. The handoff's "stays as Base UI has it" does not hold for this case.
- **Fix:** in `valueRelayed`, compare with `brnSameWithStart(context, context.start)`. Then `[]` to `null` is no change, and nothing is reported. Change the test to expect a clean field.

**3. note (item 1): object identity carries "nobody has chosen yet".**
- **Where:** `brn-form-control-token.ts:173` (`NO_CHOICE`), read by `Object.is` in `model/brn-form-control-start.ts`.
- **Steps:** use an uncontrolled `brnSelect multiple name="x"`, pick `a`, take it away, then turn it single.
- **Result:** the value stays `[]`, the control is dirty, and the hidden input submits `x=[]`. An untouched control that turns single submits `x=`. Two empty lists that look the same behave differently.
- **origin/main:** same visible result, there through `null` against `[]`.
- **Fix:** a settings field such as `choice: { kind: 'start' } | { kind: 'made' }`, set by the events that write a value.

**4. note (item 5): a forgotten start is silent.** `brnFormControlValueGiven` (`model/brn-form-control-views.ts:54`) defaults `start` to `BRN_START_EMPTY`. Make the parameter required.

**Traced and found sound**
- **Hook order:** inputs are set before hooks, and `BrnFormControl` initialises before the library's `modeChanged`.
- **Mode change inside a handler:** `start-changed` waits in the queue, and `startChanged()` still returns the new mode's value. A cancelled and an accepted choice both end correctly.
- **Values kept in the control:** reactive forms and `ngModel` keep `null`, and nothing is emitted before the first choice.
- **Late `undefined` to `null` without a mode change:** field and control stay clean.
- **Multiple to single, then choose and clear:** the field is dirty and the control clean. main was clean, Base UI is dirty, and the handoff records it.
- **Combobox:** a relayed `null` is unchanged in its model, so typed text stays.
- **Extraction of `brnFormControlProgram`:** the same wiring as before.

**Checklist**
1. Stored state outside the model: finding 3.
2. Re-derived modes: none found beyond the missing distinction in finding 1.
3. Untrue events: none found; `start-changed` is in `BrnFormControlOutsideEvent`.
4. Intercepted outputs: none found.
5. Undecided pairs: findings 1, 2 and 4. The table rows I read have the new columns; no `default:` and no optional state field.
6. Coordination outside a model: none found.
7. Ratchet: none found; `tools/` is unchanged.
```

### Review of the value a multiple control starts with, fifth version, at `829b2365d`

1 is fixed at its cause, together with finding 1 of the fourth review: the form control no longer translates the value for
the field, and the field calls `null` and an empty list equal. 2 is named as a limit above.

```text
explicit-state: changes needed

I read the code only and ran no tests, so finding 1 is traced by hand, not reproduced. `FC` = `libs/brain/form-control-next/src/lib`.

## Findings

**1. should fix (item 5): after a mode change, a bound `null` that comes back leaves the field dirty.**
- Where: `FC/model/brn-form-control-field.ts:84` with `libs/brain/field-next/src/lib/model/brn-field-steps.ts:80`.
- Steps, with a select or combobox in `brnField` and no Angular form:
  1. Start with `[multiple]="false" [value]="null"`. The field registers and keeps `initialValue: null`.
  2. The app sets `multiple` to true. `start-changed` keeps the bound `null`, and the field hears nothing.
  3. The app binds `['a']`. The field is dirty, which is correct.
  4. The app binds `null` again. The control reports `brnEmptyAsStart(null)`, which is `[]`. `brnFieldValuesEqual([], null)` is false.
- Wrong result: the field keeps `data-dirty`, while `control.dirty()` is false, so field and trigger disagree.
- The reverse fails too. A multiple control with a bound `null` registers `[]`. After a change to single, `'a'` and then `null`, the field compares `null` with `[]`.
- origin/main: no. It registers and reports the raw `null` in both directions. Base UI is clean too, because its initial value and its current value are both `null`.
- The delta only fixes the case where `null` is bound directly after the mode change (`FC/brn-form-control-start.spec.ts:256`). The limit in the handoff ("as in Base UI") describes a choice made and taken away without a bound value. It does not cover this case.
- Hidden state: which mode the field's `initialValue` was captured in.
- Explicit fix: let `start-changed` tell the field. Under own governance it emits a command such as `report-field-start { from, to }`. The field handles a new event that re-expresses `initialValue` and `seen` when they equal the old start. It must not touch `dirty`, validation or errors. Add table rows, and tests for both directions with a value in between.
- That fix also makes the uncontrolled case clean, which differs from Base UI. To keep that dirty as now, send the command only when the value was given.

**2. note (items 2 and 5): `setValue(null)` does not count as given.**
- Where: `FC/model/brn-form-control-start.ts:31` (`givenBySomeone`).
- Steps: on an untouched multiple control the app calls `setValue(null)`, and `value()` is `null`. Turn `multiple` off and on, and `value()` is `[]`. A `setValue(null)` before `initialised` also becomes `[]`.
- The same happens when `[value]` goes from `null` to `undefined` before the mode changes, because the owner is `self` again.
- origin/main keeps `null`. The effect is small, because every reader I traced treats both as no choice.
- Hidden state: whether the current value is an unused start or was given. It is worked out from `formWrite` and `owner`.
- Explicit fix: a field such as `origin: 'start' | 'given'`, set by every write. Otherwise record it as a decided limit with a test.

## The delta: a write that is the same under the start value is not relayed

I found nothing that a library, form or field misses because of it.

- **Libraries without `start`:** only select and combobox set it. For all others `brnSameWithStart` is the same as `equal`, so nothing changes.
- **Select:** `brnSelectedValueOf` makes `{ multiple, [] }` from both `null` and `[]`. The value, the `written` initial value, orphan repair and the entering highlight would be the same. Only an idle typeahead reset is skipped.
- **Combobox:** with nothing pending, the event was already "unchanged". With a proposal pending, the later `proposed` relay or `value-settled` ends it. Waiting autofill applies only in single mode. `awaiting-clear` still ends with the input change or the close.
- **Mode and value in the same tick:** the control compares under the new mode before the library knows it. A skipped relay is covered by `mode-changed`, which takes the value from `startChanged()`.
- **Forms:** `relay-form-written` is separate and still sent. The skipped relay never called the form's listener or an output.
- **Field:** in one mode, `seen` was already `[]`, so the skipped report did nothing. After a mode change, the skip prevents a false dirty.
- **Held writes:** they go through the same comparison against the current value.
- **`proposed` still uses plain `equal`:** this is right, because the user's change is emitted.

## Also sound

- Register, blur, submit and reset all give the field the normalised value. A reset captures a new baseline.
- A form or `ngModel` that writes `null` before or after `initialised` keeps it.
- `initialised` runs before the select's first `modeChanged`, so that event is ignored.
- Moving the program into `FC/brn-form-control-program.ts` changes no behaviour. The type moves are type-only.

## Checklist

1. Stored state outside the model: none found. `NO_CHOICE` is a frozen constant.
2. Re-derived modes: finding 2.
3. Untrue events: none found. `start-changed` comes from the library whose mode changed and goes to its own control.
4. Intercepted outputs: none found.
5. Undecided pairs: findings 1 and 2. `start-changed` is listed in every switch and has table rows. No new `default:`, no optional field on a state type.
6. Coordination outside a model: none found.
7. Ratchet: none found. `tools/` is unchanged, with no new disable or suppression. I did not run the ratchet.
```

### Review of the value a multiple control starts with, sixth version, at `881726597`

1 is fixed with red tests first: two comparisons instead of one. 2 is named as a limit above. 3: both tests are added.

```text
explicit-state: changes needed

Everything below was traced by reading. No tests or ratchet were run.

## Findings

**1. should fix (item 5): `null` ↔ `[]` never reaches the field's validator, so an old verdict stays. Regression, narrow.**
`libs/brain/field-next/src/lib/model/brn-field-validity.ts:135`, used at `brn-field-steps.ts:75,79` and `brn-field-control-steps.ts:223`.

Hidden state: "the verdict belongs to another value than the control has". One equality now answers two questions: "is it dirty?" and "did the value change since the last look?".

- **On change:**
  1. A `brnField` has `validationMode="onChange"` and `[validate]="v => v === null ? 'Choose' : null"`. It holds a multiple select with `[value]="['a']"`.
  2. The app binds `null`. The validator gets `null` and the error shows.
  3. The app binds `[]`. The control reports `[]`, but `valueChanged` returns `stay`.
  - Wrong result: `value()` is `[]`, the error for `null` stays, and the field's `value` and `seen` stay `null`. It lasts until a submit, a `validate()` call, a validating blur or another value.
- **Debounce:** if step 3 falls inside the wait, `awaited` stays `null` and the validator gets `null` while the control has `[]`.
- **On blur:** `null` is committed at blur, and a `touched` handler then binds `[]`. `renderPassed` sees "equal" and does not validate again.

`origin/main` validates again in all three. So does Base UI: `useValueChanged` compares by identity, then calls `validation.change`. The handoff and the field README both say the validator gets the value as the control has it, so this is not one of the named limits.

Explicit fix:
- Keep `brnFieldValuesEqual` for the comparisons with `initialValue` (`brn-field-steps.ts:81`, `brn-field-control-steps.ts:224`).
- Give the `seen` and `blurredValue` comparisons a strict one (main's version).
- An untouched control whose `[value]` goes from `undefined` to `null` would then validate at once in `onChange` mode. If that is unwanted, decide it in the model: always store the new `seen`. Validate only if the field is `debouncing` or `validating`, or its validity is not `unchecked`.
- Add transition-table cells for `null` → `[]` in each live state. Today only the helper has a test.

**2. note (item 1): a list the user emptied survives the change to single. Also on main, except the last point.**
`libs/brain/form-control-next/src/lib/model/brn-form-control-start.ts:18`.

Steps: an unbound multiple select, pick `a`, unpick `a`, then set `multiple` to false.

- The value is a new `[]`, not the shared frozen list, so it stays.
- The single select then has `[]` as its value. `brnSelectStringValue` makes that `"[]"`, so it shows that text instead of the placeholder and submits it.
- `control.dirty()` is true. New: the field says clean, so the two disagree.
- The other direction (single, pick, clear, multiple) does become `[]`.

The handoff says only an unused start value is replaced, but does not name this result.

Explicit fix: carry in the model whether the value is a choice or "nothing chosen", and convert the latter on `start-changed`. Otherwise name the limit.

**3. note: test gaps.** No spec covers a calendar whose `multiple` comes from `provideBrnCalendarConfig`, or a `null` ↔ `[]` change with `onChange`, debounce or blur.

## Traced and found sound

- **Calendar, reading the mode through the injector:**
  - `start()` runs only on a sent event or a signal read, never while `BrnFormControl` is constructed, so there is no cycle.
  - `BRN_CALENDAR` sits on the same node, so a nested calendar finds its own.
  - Inputs are set before the first hook, so `initialised` sees the right mode.
- **Mode from the config:** it is a fixed value at injection, so no `start-changed` is needed. `[mode]` going to `undefined` falls back to it and does send one.
- **Calendar owned by a date picker:** the owner's mode wins. No `start-changed` is sent when the picker's mode changes. That is harmless: the calendar is always governed, so its value comes from the picker, its `dirty` is false and it is cut off from the field.
- **Date picker:** the control's own hooks run before `ngOnChanges` of the picker, so a value and a mode bound together are handled in order. Text, placeholder and submission go through `dates()`, so `null` and `[]` look the same.
- **Field:**
  - Dirty is right in both directions.
  - Reset captures the current value.
  - Submit and `validate()` read the live value.
  - Native inputs only give strings, so nothing changes for them.
  - Stacked controls fall back correctly. With Angular forms, `seen` has no visible effect.
- **Queued `start-changed`:** `startChanged()` returns the converted value, so select and combobox do not read the old one.
- **Given values:** a bound `null` and a form's `null` survive mode changes.

## Checklist

1. Stored state outside the model: no new mutable field, timer or effect. "Unused" is told by array identity (`brn-form-control-start.ts:18`), which the handoff names; its effect is finding 2.
2. Re-derived modes: none found.
3. Untrue events: none found. `start-changed` is sent by the directive that saw the mode change, and is in `BrnFormControlOutsideEvent`.
4. Intercepted outputs: none found.
5. Undecided pairs: `start-changed` has table cells; no `default:` and no optional state field. The field's `null` ↔ `[]` pairs are missing (finding 1).
6. Coordination outside a model: none found.
7. Ratchet: nothing under `tools/` changed. No new `eslint-disable` or weakened test seen in the parts I read; I did not read every spec hunk in full.
```

### Review of the value a multiple control starts with, seventh version, at `5bf984fda`

1 is fixed with red tests first, in the model and in the DOM. 2 is named as a limit above. 3 is named above and has a test.

```text
explicit-state: changes needed

I traced everything by reading. I ran no tests and no ratchet. I read the handoff section and the earlier review texts only after I had my findings. `FN` = `libs/brain/field-next/src/lib/model`, `FC` = `libs/brain/form-control-next/src/lib`.

## Findings

**1. should fix (item 5): the check after a blur uses the wrong comparison, so an old error stays.**
- **Where:** `FN/brn-field-control-steps.ts:224`. The last line of `FN/brn-field-empty-values.spec.ts:61` fixes the result in place.
- **Steps:**
  1. Put a calendar with `mode="multiple"` and `[value]="v()"`, `v` null, in a `brnField` with `validationMode="onBlur"` and `[validate]="v => v === null ? 'Choose' : null"`.
  2. The app's `(touched)` handler sets `v` to `[]`.
  3. Focus a day, then leave the calendar.
- **Wrong result:** blur validates `null` and gives "Choose". `render-passed` then brings `[]`. That differs from the blurred value, but `brnFieldIsInitial([], null)` is true, so it is skipped. The later `control-value-changed` only revalidates, and that is ignored without a native input (`FN/brn-field-commit.ts`, phase `revalidate`). The error for `null` stays while the value is `[]`.
- **Reach:** the same holds for any control whose input does not take part in native validation, such as a read-only one. A normal select recovers, because the revalidation clears the error.
- **origin/main:** no, it validates `[]` in `render-passed`.
- **Base UI:** has this check only for text controls, and strictly (`useFieldControl.ts`, `nextValue !== initialValue`).
- **Hidden state:** "the value went back to the initial one" is mixed up with "it was never away from it".
- **Fix:** use `brnFieldValuesEqual` on line 224, so `brnFieldIsInitial` serves only dirty, as the README and handoff say. Correct the spec, and add a DOM test with a calendar.

**2. should fix (item 5): a mode change turns `null` into `[]` without telling the field, so the verdict belongs to the old value.**
- **Where:** `FC/model/brn-form-control-start.ts` (`brnStartChanged` returns no commands) and `FC/model/brn-form-control-steps.ts:253` (`brnValueKept`).
- **Steps:**
  1. Put a single select without a value in a `brnField` with `onBlur` and the same validator.
  2. Focus and leave it. "Choose" shows.
  3. Set `multiple` to true.
- **Wrong result:** `control.value()` is `[]`, but the field keeps `seen: null`, `value: null` and the error for `null`. This lasts until the next blur, submit, `validate()` or value change. With a debounce, a choice that is made, cleared and followed by the mode change still validates the awaited `null`.
- **origin/main:** no, the value stays `null`, so the verdict fits.
- **Documentation:** `libs/brain/field-next/README.md` says `null` to `[]` "is a change for it, so it runs again". The handoff names no exception.
- **Fix:** when `start-changed` changes the value under own governance, report it to the field. Reusing `control-value-changed` would also validate an untouched field in `onChange` mode. A separate field event can decide that: always store `seen`, and validate only when a verdict exists or a wait or validator is running. Add table rows. Otherwise, name it as a limit.

**3. note: an untouched field now validates when `[value]` goes from `undefined` to `null`.**
- **Steps:** multiple select, `onChange` mode, value first `undefined`, then `null`.
- **Result:** `[]` to `null` is reported, so the validator runs and can show an error before any choice.
- **origin/main:** no report. Base UI validates too, by reading.
- **Fix:** keep it, but name it in the handoff and test the validator call. The present test checks only dirty.

## Traced and found sound

- **Dirty:** `FN/brn-field-steps.ts:80` is right in both directions, also after a mode change. An enforced `required` is kept.
- **Value changes:** the `seen` comparisons at lines 64, 75, 79, 152 and 158 are rightly strict.
- **Debounce:** a reported `[]` replaces the awaited `null` and restarts the timer.
- **Running validator:** a reported change raises `commits`, so a late answer for `null` is dropped.
- **Reset:** takes the live value as the new initial one.
- **Submit, `validate()` and the submit wait:** read the live value.
- **Stacked controls:** each keeps its own strict `seen`, and falling back restores it. Dirty is not recomputed there, as on main.
- **Angular forms:** the form owns dirty and validation. A written `null` stays.
- **Start value:** it is set at `initialised`, before the field registers. A bound `null` survives mode changes. A queued `start-changed` still returns the new mode's value.
- **Moving the program to `FC/brn-form-control-program.ts`:** same wiring.

## Checklist

1. Stored state outside the model: none found.
2. Re-derived modes: finding 1.
3. Untrue events: none found. `start-changed` comes from the directive that saw the mode change, and is in `BrnFormControlOutsideEvent`.
4. Intercepted outputs: none found.
5. Undecided pairs: findings 1 to 3. No new `default:` and no optional state field.
6. Coordination outside a model: none found.
7. Ratchet: no baseline, allowlist or `tools/` file changed, and no new disable. The assertion in finding 1 expects the wrong result.
```

### Review of the two last commits of the value a multiple control starts with, at `93a775b98`

1 stays, because Base UI's test `fld-11` needs that line; it is named above and has a test. 2 is fixed, red test first, as the
lead decided: `required` uses the strict comparison. Two table cells that still expected the translated value changed too.

```text
explicit-state: changes needed

Traced by reading; nothing was run. I read the older review texts only after I had my findings. The requested split holds: `brnFieldIsInitial` has one caller, `dirty`, and every other comparison is main's strict one. Two narrow consequences remain.

**1. should fix, narrow (item 5): the check after a blur skips `[]` when the field started with `[]`.**
- **Where:** `libs/brain/field-next/src/lib/model/brn-field-control-steps.ts:224`; `brn-field-empty-values.spec.ts:62` pins it.
- **Steps:**
  1. Multiple calendar in a `brnField`, `validationMode="onBlur"`, validator rejects `null`, `[value]` `undefined`. The field captures `[]`.
  2. The app binds `null`.
  3. Focus, then leave. The `(touched)` handler binds `[]`.
- **Wrong result:** the error for `null` stays while the value is `[]`. The later value change only revalidates, which is ignored without a native input. A normal select recovers.
- **origin/main:** the line and the bound `[]` → `null` → `[]` case, yes. From `undefined`, no: main captured an empty value other than `[]`.
- **Hidden state:** "the verdict belongs to the blurred value".
- **Fix:** validate whenever the value differs from the blurred one. If the guard must stay for text controls, name this limit: `libs/brain/field-next/README.md:16` says only one case is left out.

**2. note (item 5): "dirty" also decides `required`, so `null` → `[]` does change a verdict.**
- **Where:** `libs/brain/field-next/src/lib/model/brn-field-steps.ts:80,86`.
- **Steps:** untouched `required` multiple select, `onChange`, bound `null`; the app binds `[]`.
- **Result:** `required` stays suppressed, so without another error the field gets `data-valid` while empty. It lasts until submit, `validate()` or a real choice.
- **origin/main:** no, it reports the missing value. Base UI does too, by reading.
- **Fix:** it follows from the decided clean field, so keep it, but name it in the README and handoff and add a test. Otherwise compute `required` with the strict comparison.

**Sound:** debounce, running validators, reset, submit, stacked controls, Angular forms.

**Checklist**
1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: findings 1 and 2. No new state kind, event, `default:` or optional field.
6. Coordination outside a model: none found.
7. Ratchet: none found; `tools/` is unchanged against origin/main. Ratchet not run, as told.
```

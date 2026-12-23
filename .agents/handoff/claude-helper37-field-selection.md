# Handoff: the selection of the date field at the change to the edit format

Branch `claude/helper37-field-selection`. Tab into a filled 2.0 date field selects its text. The field then changes to
the edit format, and the browser dropped the selection, so typing added to the old date.

## How it works

`BrnDatePickerInput` runs `brnReplaceSelectedText` in `ngDoCheck`, in the same pass just before Angular writes `[value]`.
When the whole text is selected and the field is the active element of its root, it writes the new text and selects all
of it. It stores nothing. A write in the focus handler does not work: Angular then believes that the old text is still
there, and a field that is left or disabled before the next render keeps the wrong text.

## The same steps elsewhere

- 1.x `hlm-date-picker-input`: the same bug, 20/06/2024 and "1" give 20/06/20241.
- 1.x `hlm-date-range-input`: right by default, because both of its formats are the same.
- shadcn `date-picker-input`: one format, so nothing is rewritten at focus.
- 2.0 has no range field yet.

## Left as it is

The two low findings of the second review, both rare:

- With zone.js, a click can select the whole date if the field loses focus while the window is in the background: tab
  in, switch the window, the page disables and enables the field or moves focus, come back and click.
- The guard uses `instanceof Document` and `instanceof ShadowRoot`. In a field that was moved into the document of an
  iframe or of another window, the old bug is back.

## What the end-to-end test proves

"replaces the date when a user tabs in and types, also after the window was minimized" minimizes the window and restores
it. It does not open a second window. The first version brought a second page to the front and failed in CI: in the
headless shell that CI runs, a second page takes no focus from the first one. This was measured on a small page with
focus emulation off:

| Browser                   | Second page to the front   | Window minimized           |
| ------------------------- | -------------------------- | -------------------------- |
| headless shell (CI)       | no blur                    | blur, then focus on return |
| full Chrome, new headless | blur, then focus on return | blur, then focus on return |

The events of a minimized window come from the browser, in the same order as those of a page switch in full Chrome. The
reviews below are of the first version of the test.

## Reviews by a fresh agent, unedited

The first is of commit f763e105f, the second of 4ff4cc628.

```text
**request changes**
explicit-state: pass

The approach is sound: the plain Tab bug is fixed in both zone.js and zoneless apps. Three things should change first. One is a click regression, one is a common route where the original bug remains, and one is a set of "zone.js" tests that never run with zone.js.

## Findings

**1. Medium (fix before merge): the original bug remains after switching windows.** `libs/brain/date-picker-next/src/lib/brn-date-picker-field-text.ts:6`
- Failing case, in zone.js and zoneless: Tab into the field, so `20/06/2024` is selected. Switch to another window or tab to look something up, come back and type `1`. The result is `20/06/20241`.
- Cause: the browser fires `blur` when the window loses focus, so the text goes back to the display format. At that moment `matches(':focus')` is false, although the field is still `document.activeElement`. The selection is dropped. On return the caret is at the end and the edit text is written.
- A native input keeps its selection in this case.
- Proposed fix: ask whether the field is the active element of its root, not whether it matches `:focus`. For example, `const root = field.getRootNode(); (root instanceof Document || root instanceof ShadowRoot) && root.activeElement === field`.
- I tried this together with the fix for finding 2, in the same page. After the window switch, `1` replaced the date. A click after coming back still gave a caret. Tab out then click in also gave a caret. Shadow root behaviour was unchanged.
- Add a test. In plain Playwright it needs focus emulation switched off through CDP and a second page brought to the front. Dispatching a synthetic `blur` does not reproduce it, because `:focus` stays true.

**2. Medium (fix before merge): with zone.js, a click can leave the whole date selected. This is a regression.** `libs/brain/date-picker-next/src/lib/brn-date-picker-input.ts:127`
- Failing case: Tab in, so everything is selected. The control is disabled while the field has focus (for example a form that disables itself while it saves), then enabled again. The user clicks in the field.
- With the commit the result is `20/06/2024`, selection `[0,10]`. Without the commit it is a caret, `[9,9]`. Zoneless is fine.
- Cause: in the pass that disables the field, `field-disabled` changes the text to the display format while the field still matches `:focus`. The helper therefore keeps a full selection on a field that is about to lose focus. On the click, zone.js renders inside the focus event, before the browser places the caret. The helper then sees the stale full selection and keeps it.
- Proposed fix: do not preserve the selection when `this._disabled()` is true. I tried this: the click gives `[9,9]` again.
- Add this case as a test, with a real zone.js row (finding 3).

**3. Medium (fix before merge): the "with zone.js" test rows run zoneless.** `libs/brain/date-picker-next/src/lib/brn-date-picker-field-selection.spec.ts:37`
- `['with zone.js', []]` adds no provider. Angular 21's TestBed provides zoneless change detection by default, and neither the brain `test-setup.ts` nor Testing Library changes that.
- I confirmed it with a small page using the repo's Angular. With `[]`, code run through the injected `NgZone` is not in an Angular zone. With `provideZoneChangeDetection()` it is.
- So the same mode is tested twice, and the mode where rendering happens inside the focus event is not tested. That is the mode finding 2 needs.
- `spartan-review` section 6 asks for both modes.
- Fix: use the row the other `-next` specs use, `['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]]`. `picker`'s `Provider[]` type must then also accept `EnvironmentProviders`.
- The helm spec also runs zoneless only, but it does not claim otherwise.

**4. Low: one test does not reach the new code.** `libs/brain/date-picker-next/src/lib/brn-date-picker-field-selection.spec.ts:86`
- "puts a caret when a user selected all of it, left and clicks back in" sets `displayFormat` to `editFormat`. The text never changes, so the helper returns at `field.value === text`.
- It would catch a different design, such as "select everything on focus", but not a stale selection kept by this helper.
- Fix: use the case from finding 2, or add that case beside it.

**5. Low: a fixed 50 ms wait and a test name that will be wrong for zone.js.** `libs/brain/date-picker-next/src/lib/brn-date-picker-field-selection.spec.ts:98`
- `spartan-review` section 6 rules out `setTimeout` waits. The neighbouring date picker specs already use the same pattern.
- With a real zone.js row, the field renders inside `focus()`. "left before it was rendered with the edit text" would then only be true for zoneless.
- Fix: wait on `whenStable()`, and run or name this test for zoneless only.

## Answers

**1. Order of the write and Angular's binding.**
- The order holds. In Angular's `refreshView`, `ngDoCheck` of a directive runs before the host bindings of the same view, in the same pass. Both run or neither does.
- The text signal is read by the host binding, so a change refreshes that view. This covers OnPush parents, zone.js and zoneless. The dev-mode second check runs no hooks.
- After the helper writes, Angular writes the same string again. The browser keeps the selection when the value is equal.
- The two could only come apart if the text changed between the hook and the binding and went back to exactly the previously bound text. A later node's lifecycle hook writing the date back during rendering could do that. I found no path in the library that does, so this is theoretical and not a finding.

**2. Where it could act when it should not.**

| Case | Result |
|---|---|
| Typing | Safe. Each `input` event puts the typed text in the model, so the text and the DOM are equal. |
| IME | Safe. A composition over the selected date replaced it, and extra renders did not disturb it. |
| Read-only | The edit text is selected, as intended. |
| Disabled | Finding 2. |
| Server rendering | The correct `value` was rendered, with no error. |
| Hydration | Read only. Angular's first binding already writes the text without a check, so the helper adds no new loss. |
| Shadow root | Same results as outside it. |
| Owner changes the value | The new text is written and stays fully selected. |
| Rejected text | Read only. The text does not change on focus, so the helper does nothing. |
| Popup returns focus | Read only. The field was really blurred, so its selection is already collapsed. The user gets a caret, as before. |
| Stale selection, then click | Fine after Tab out. Wrong after a disable with zone.js (finding 2). |
| Drag selection | No regression. A slow drag in zoneless loses its selection both with and without the commit. |
| Touch | A tap gives a caret. |

An input type without selection support returns `null` for `selectionStart`, so the helper does nothing.

**3. Is a DOM write in `ngDoCheck` acceptable?**
- Yes. The code stores nothing. The selection is the browser's own state, read at the moment it is needed. It sends no event and decides nothing about the model.
- Other `-next` libraries set text or a selection from a command runner (composite, combobox, input OTP). That fits when an event asks for a selection. Here the need comes from rendering a derived text, and a command would run before the new text is rendered.
- The focus handler is too early in zoneless. After rendering is too late, because the selection is already gone.
- Just before the binding is the simplest place that works. I would keep it and only correct the guard.

**4. The tests.**
- The Tab, Shift+Tab, read-only, "left and tabbed back" and owner-change tests can fail for the real bug. Without the fix I saw a collapsed selection for Tab, read-only and the owner change.
- "left and tabbed back" also guards the focus check, through `expect(selected()).toBe('')`.
- The click and script-focus tests guard against selecting too much.
- I see no likely false failure on a slow machine. Text changes are awaited with `waitFor`, and the fixed waits only come before checks of a settled state.
- Missing: real zone.js, the window switch, and disable then click.

**5. Rules.**
- Commit message: `commitlint` passes, the scope is valid, all lines are under 100 characters, there is no AI trailer, and the text is accurate.
- The diff has no comments, casts, lint disables or baseline changes. The scope is tight and no public API changed, so no docs are needed.
- The rule not kept is testing in both modes (finding 3). The timer wait is finding 5.

Explicit-state checklist:
1. Stored state outside the model: none found. The selection at `brn-date-picker-field-text.ts:1-9` is browser state, not stored by us.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. There is no new state or event.
6. Coordination outside a model: none found.
7. Ratchet: no file under `tools/` changed. I did not run the ratchet.

## What I ran
- The real date picker source, compiled outside the repo into a standalone page and driven in Chromium:
  - 11 scenarios in zone.js and zoneless, each with and without the fix, and with the fix in a shadow root.
  - Touch, an iframe losing focus, and a real window switch.
  - The proposed guard, over the same scenarios plus Tab out then click in, in both modes.
- A server render of the same component.
- A check of which mode TestBed uses by default.
- `commitlint` on the commit.

## What I only read
- The library, model and spec files, Angular's `refreshView` and TestBed source, the brain and helm test setups, and comparable code in other `-next` libraries.

## What I could not check
- Firefox and Safari: only Chromium was available. Their order of focus event and selection may differ.
- The repo's own tests, lint, typecheck, ratchet and build, which I was told not to run.
- Hydration in a browser, and a real operating-system IME. The composition was simulated.
```

```text
**approve**
explicit-state: pass

All five earlier findings are fixed. I could not break the active-element guard or the disabled guard in ordinary use. Two low findings remain, both rare, and neither needs to block the merge.

## Status of the earlier findings

| Earlier finding | Status |
|---|---|
| 1. Window switch | Fixed. After coming back, `1` replaces the date, in zone.js and zoneless, inside and outside a shadow root. |
| 2. Disable, enable, click | Fixed. The click gives a caret in both modes. |
| 3. zone.js test rows | Fixed. `provideZoneChangeDetection()` does put TestBed in an Angular zone (I checked this in the first round). Rendering is automatic after `autoDetectChanges()`. |
| 4. Test that did not reach the helper | Fixed by the new disabled case beside it. |
| 5. Fixed waits and test name | Fixed. `whenStable()` waits for the scheduled render, and the new name is true in both modes. |

## Findings

**1. Low: with zone.js, a click can still select the whole date if the field loses focus while the window is in the background.** `libs/brain/date-picker-next/src/lib/brn-date-picker-field-text.ts:11`
- Failing case: Tab in, then switch to another window. While away, the page disables and re-enables the field, or a script moves focus to another control. Come back and click in the field. The result is `20/06/2024` with selection `[0,10]` instead of a caret.
- Zoneless gives a caret.
- Cause: the display text is kept fully selected while the window is away. If the field then stops being the active element, no text change follows, so nothing clears that selection. The click then renders inside the focus event, before the caret is placed.
- This needs three unusual steps in a row, and another click gives a caret.
- Possible fix: also return early when `field.matches(':active')`, so nothing is preserved while the field is being pressed. I tried it and it fixes both cases. The cost is that a very fast drag over the whole text in zoneless loses its selection again, as it does on main.
- I would leave the code as it is and accept this case.

**2. Low: the guard fails for a field moved into another document.** `libs/brain/date-picker-next/src/lib/brn-date-picker-field-text.ts:7`
- Failing case: an app renders in one document and moves the element into a same-origin iframe or a pop-out window. After Tab the caret is at the end, so the original bug is back there.
- Cause: `instanceof Document` and `instanceof ShadowRoot` compare with the classes of the first window. My earlier proposal had this flaw.
- Possible fix: test for the property instead, for example `'activeElement' in root && root.activeElement === field`.
- Other `-next` code uses the same `instanceof ShadowRoot` check, so this is optional.

## What I tried against the guards
Each case ran in zone.js and zoneless, inside and outside a shadow root, unless noted.

| Case | Result |
|---|---|
| Blur by Tab, then click in | The selection is dropped on blur. The click gives a caret. |
| Click on empty page or on another button | The selection is dropped. |
| Window switch, then type | The date is replaced. |
| Window switch, then click in the field | Caret. |
| Window switch, then click another button, or Tab out | The display text returns and nothing stays selected. |
| Owner changes the date while the window is away | The new date is shown. Typing replaces it and a click gives a caret. |
| Field becomes read-only while the window is away | Still fully selected on return. A click gives a caret. |
| Disabled and enabled while the window has focus | Caret on click. |
| Disabled and enabled while the window is away | zone.js: finding 1. Zoneless: caret. |
| Script moves focus while the window is away (not tried in a shadow root) | zone.js: finding 1. Zoneless: caret. |
| IME, triple click, fast drag, undo, select all and Enter | Correct, same as the first version. |
| Slow drag in zoneless | Loses its selection, the same as without the change. |
| Touch (not tried in a shadow root) | Caret. |
| Server rendering (zoneless, no shadow root) | Correct value, no error. The new guard is not reached there. |

## Tests
- The new end-to-end test follows a sequence that works. My own page used the same order (focus emulation off, Tab in, a second page to the front and back) and gave the same texts. With the old `:focus` guard, that switch ended in `20/06/20241`.
- Its intermediate checks prove that the blur really happened, so it cannot pass without the window switch. I see no timing race, because every step waits for the field's value.
- The disabled test fails without the guard in the zone.js row only, as you reported. That matches what I saw in the first round.
- I see no missing case that should block the merge.

## Rules
- `commitlint` passes for both commits, there is no AI trailer, and the messages are accurate.
- The library files have no comments, casts or lint disables, and nothing under `tools/` changed. The one comment, in the end-to-end test, explains a Playwright setting that is not obvious.

Explicit-state checklist:
1. Stored state outside the model: none found. The selection and the active element are browser state, read when needed.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found.
6. Coordination outside a model: none found.
7. Ratchet: no baseline, rule or allowlist changed. I did not run the ratchet.

## What I ran
- The new source, compiled outside the repo into a standalone page and driven in Chromium with the cases above.
- The two low findings, plus the `:active` variant for finding 1. I did not run the proposed fix for finding 2.
- A server render, and `commitlint` on both commits.

## What I only read
- The new specs, the end-to-end test and the Playwright configuration.

## What I could not check
- Firefox and Safari: only Chromium was available.
- The repo's own unit, end-to-end, lint, typecheck, ratchet and build runs, which I was told not to start.
- A real operating-system window switch, where one mouse press both activates the window and hits the field. I brought the page to the front first and then clicked.
- A real IME, and hydration in a browser.
```

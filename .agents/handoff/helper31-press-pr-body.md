## PR Checklist

Please check if your PR fulfills the following requirements:

- [x] The commit message follows our
      guidelines: https://github.com/spartan-ng/spartan/blob/main/CONTRIBUTING.md#-commit-message-guidelines
- [x] Tests for the changes have been added (for bug fixes / features)
- [x] Docs have been added / updated (for bug fixes / features)
- [x] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

## PR Type

What kind of change does this PR introduce?

<!-- Please check the one that applies to this PR using "x". -->

- [x] Bugfix
- [x] Feature
- [ ] Code style update (formatting, local variables)
- [ ] Refactoring (no functional changes, no api changes)
- [ ] Build related changes
- [ ] CI related changes
- [ ] Documentation content changes
- [ ] Other... Please describe:

## Which package are you modifying?

### Primitives

- [ ] accordion
- [ ] alert
- [ ] alert-dialog
- [ ] aspect-ratio
- [ ] attachment
- [x] autocomplete
- [ ] avatar
- [ ] badge
- [ ] breadcrumb
- [ ] bubble
- [ ] button
- [ ] button-group
- [ ] calendar
- [ ] card
- [ ] carousel
- [ ] chart
- [ ] checkbox
- [ ] code-block
- [ ] collapsible
- [ ] combobox
- [ ] command
- [ ] context-menu
- [ ] data-table
- [ ] date-picker
- [ ] dialog
- [ ] empty
- [ ] dropdown-menu
- [ ] field
- [ ] hover-card
- [ ] icon
- [ ] input
- [ ] input-group
- [ ] input-otp
- [ ] item
- [ ] kbd
- [ ] label
- [ ] marker
- [ ] menubar
- [ ] message
- [ ] message-scroller
- [ ] native-select
- [ ] navigation-menu
- [ ] pagination
- [ ] popover
- [ ] progress
- [ ] questionnaire
- [ ] radio-group
- [ ] resizable
- [ ] scroll-area
- [ ] select
- [ ] separator
- [ ] sheet
- [ ] sidebar
- [ ] skeleton
- [ ] slider
- [ ] sonner
- [ ] spinner
- [ ] switch
- [ ] table
- [ ] tabs
- [ ] textarea
- [ ] toggle
- [ ] toggle-group
- [ ] tooltip
- [ ] trace
- [ ] typography

### Others

- [ ] trpc
- [ ] nx
- [ ] repo
- [ ] cli
- [ ] mcp

## What is the current behavior?

<!-- Please describe the current behavior that you are modifying, or link to a relevant issue. -->

In `autocomplete-next`:

- A press on the padding or an icon of the input group does nothing. Base UI focuses the input (`handleInputPress.ts`).
- With the input inside the popup, only a press on the trigger focuses it. A tap does too, so the keyboard of a phone comes up.
- The popup and the list have no `tabindex`, so the popup cannot take the focus, and a list that scrolls is a tab stop.
- When the focus goes from the trigger into the popup, the field is marked as touched and an `onBlur` validator runs.

## What is the new behavior?

- A press on the input group focuses the input, keeps an open popup open, and opens it with `openOnInputClick`. Buttons, links
  and fields of the app in the group are left alone.
- With the input inside the popup, it gets the focus however the popup opens. After a tap on the trigger the popup itself gets it.
- The popup and our own list hand their focus on to the input, except after a tap. A listbox or button of the app keeps it.
- Tab leaves a list that scrolls.
- With the input inside the popup, the field is not marked as touched when the focus goes from the trigger into the popup.

New model events: `input-area-pressed` and `popup-focused`; `trigger-pressed` carries the press input. Every row of the
transition table has a cell for each. Existing cells and assertions changed: none. `combobox-next` exports
`brnComboboxInputAreaTarget`.

## Does this PR introduce a breaking change?

- [ ] Yes
- [x] No

<!-- If this PR contains a breaking change, please describe the impact and migration path for existing applications below. -->

## Other information

All checks passed at `08151310a`, with main at `0dc37cedb` in it: static checks, ratchet, lint, tools, build, cli, the brain suite
of autocomplete, helm, the anchor tests of combobox, and Playwright for `autocomplete-next`. Later commits change
`.agents/handoff` only.

Recorded difference: the default of `mousedown` on the trigger is always prevented when the input is in the popup. Base UI does
not prevent it there.

Since the reviews, difference (a) is gone: an input beside the popup counts as touched when the focus goes from it into the
popup, as in Base UI and as on main. What is left, and is the same as on main: an input inside the popup does not mark the field
when the focus goes from it to the trigger or to a button in the popup. Base UI does.

The review below was made at `343bbac62`. Its findings 1 and 2 are fixed since, each with a test that failed before. Finding 3 is
a recorded limit that Base UI has too. Findings 4, 6 and 7 are open.

### Explicit-state review, by a fresh agent, unedited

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

### Review of the last fix, by another fresh agent, unedited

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

explicit-state: changes needed

There is no blocker. The central claim holds for a mouse press in apps with and without zone.js, but not for a pen or for `touchend`. There are three behaviours this change makes worse for a user (findings 1, 2, 5). All of this comes from reading the code; I ran no browser test, so nothing below is proved by execution.

**Scope.** No library component closes on `press`, `tap` or `lift` by default. They all use `brnDragOutsidePress`, which closes on `click` or `drag`. The new path only runs where an app sets `outsidePress` to `sloppy`, per popover or through `provideBrnPopoverConfig`. A press on something the engine sees as a control still takes the old `pressed-control` path.

## Does the claim hold?

- **Mouse, with zone.js: yes.** `pointerdown` closes the popover and `mousedown` follows in the same browser task. The frame comes after both.
- **Mouse, without zone.js: yes, but main mostly had no bug there.** On main the return runs in `afterNextRender`. A zoneless app renders in a later task, so it already ran after `mousedown`. What changes for zoneless apps is mainly the side effects in findings 2, 5 and 9.
- **Tap (closes on `mousedown`): yes.**
- **`touchend` (`lift`) and pen: not guaranteed.** See finding 3.
- **Popover removed as soon as it has closed: yes.** The waiting return lives in a root service. `destroyed` from `closing` or `closed` does not withdraw it, and the target elements were captured before the removal.

## Findings

**1. Should fix. A custom final focus takes the focus one frame later without looking where it is. This includes every `BrnDialogService` dialog.**
`brn-popover-focus-mover.ts:166` and `:172`, `brn-popover-owed-focus.ts:72`, `brn-dialog.service.ts:195` and `:261`. Checklist 6 (who gets the focus back).

- **Cause:** the custom path waits with `when: 'always'`, so the frame overrides anything that got the focus in between. `BrnDialogService` passes a function as `finalFocus` when the app gives none, so its dialogs are always "custom".
- **Scenario A:** `sloppy` is configured and a non-modal service dialog is open. The user taps the label of a text field.
  - `mousedown`, `mouseup` and `click` of a tap come together. The dialog closes and the label focuses its field. Then the frame moves the focus to the dialog's opener.
  - The field should keep the focus.
- **Scenario B:** the same dialog, or a popover with a custom `finalFocus`. The user right-clicks a context menu area that is not a focusable control, on a platform that sends `contextmenu` with the button press.
  - The menu opens and takes the focus, then the frame takes it away. The menu sees a `focus-out` and may close.
- **Scenario C:** the user taps a child popover's outside. The child closes on `mousedown`, and its parent, which has the `intentional` policy, closes on the `click` of the same tap.
  - The child's custom return runs last and overrides the parent's.
- **On main:** with zone.js it does not happen, because the return runs before the later event. In B without zone.js, main registers the menu's focus after the dialog's, so the menu wins.
- **Base UI:** an explicit `finalFocus` is also unconditional there, and it runs after the popup unmounts. So for a `finalFocus` the app chose, this matches Base UI. For the service dialog the app chose nothing, and Base UI's default return leaves a focus that moved elsewhere.
- **Explicit form:** let the service's own default wait with `lost`. For an app's choice, record the difference from main, or withdraw the return when another overlay takes the focus.
- **Test gap:** "leaves the focus in another popup that the same press opened" covers only the default final focus.

**2. Should fix. The trigger element is captured at the press, so a trigger that is rendered again on close is missed.**
`brn-popover-focus-mover.ts:185-190`, `brn-popover-owed-focus.ts:75`. Checklist 1 (captured copy of registry state).

- **Scenario:** a zoneless app renders `@if (open()) { <button brnPopoverTrigger id="t">Hide</button> } @else { <button brnPopoverTrigger id="t">Show</button> }`. The user presses plain text.
  - The close replaces the button before the frame. The captured element is no longer connected. The captured fallback is usually the same old button, so the focus stays on `body`.
  - It should go to the new button with id `t`.
- **On main:**
  - Without zone.js it works, because the trigger is looked up by id after the render.
  - With zone.js the focus is lost there too, because `mousedown` takes it away again.
- **Base UI:** it resolves the reference when the popup unmounts, and once more if that element was removed with a popup's portal.
- **Explicit form:** look the trigger up when the frame ends, and use the captured elements only as the fallback for a destroyed popover.

**3. Should fix (the claim, not a regression). `touchend` and pen are not covered by "one frame".**
`model/brn-overlay-press-policy.ts:25`, `overlay-tree/brn-overlay-press.ts:153`. Checklist 3: `focus-to-come` is right, but the frame does not prove that the focus has come.

- **Finger that moves 5 to 10 px on plain text:** the popover closes on `touchend`. The compatibility `mousedown` comes in a later task, and a browser may wait for a double tap first. If a frame fits in between, the trigger gets the focus and `mousedown` takes it away again.
- **Pen on a touch device:** `pointerType: 'pen'` counts as `mouse`, so the popover closes on `pointerdown`. Where the browser handles the pen like touch, `mousedown` comes only after the pen lifts, many frames later. The focus ends on `body`.
- **On main:** the focus is lost in the same way with zone.js, so nothing gets worse.
- **Explicit form:** wait for the event itself (`mousedown`, or the end or cancel of the press) with the frame as a fallback. Otherwise narrow the claim.
- **Test gap:** the "touch that moves a little" test passes only when `mousedown` arrives before the frame. It does not fix that order.

**4. Should fix. Opening withdraws the waiting return inside the runner, not in the model.**
`brn-popover-runner.ts:177`, `brn-popover-focus-mover.ts:101`, `model/brn-popover-steps.ts:233`. Checklists 2 and 6.

- **Hidden state:** "a focus return is still owed while the popover opens again".
- `enter-tree` and every `focus` command silently also mean "drop the return". The transition table shows only `enter-tree`, so it cannot fail if this side effect is lost.
- The behaviour is right, and two browser tests cover it.
- **Explicit form:** a command from `openingCommands`, for example the existing `cancel-focus-frame` or a new `withdraw-focus`.

**5. Should fix (narrow). Focus in a nested popup counts as "elsewhere".**
`brn-popover-owed-focus.ts:72`. Checklist 6.

- **Scenario:** a `sloppy` parent has an open child popover that does not close on the press itself, so the parent releases it. The focus is in the child, which has an exit animation. The user presses an area that prevents `mousedown`, such as a map or a canvas.
  - At the frame the focus is still in the child's popup, which is outside the parent's popup. The parent does not return it. When the child is removed, the focus falls to `body`.
  - It should go to the parent's trigger.
- **On main:** it goes to the trigger, because the default rule is `always`.
- **Base UI:** it counts the popup's descendants, closed ones included, and its inside elements as inside.
- **Explicit form:** pass the whole branch (popup, inside elements, descendants), not only `content()`.

**6. Note. A refused frame leaves the return owed for ever.**
`brn-popover-owed-focus.ts:30`. Checklist 5.

- `BrnTimeExecutor` reports `refused` where `requestAnimationFrame` does not exist, for example in some DOM emulations used for tests. Only `completed` is handled.
- The focus never returns, and the root service keeps the popover's objects and elements until the app ends. On main the focus moves in that environment.
- `brn-popover-animations.ts` treats `refused` like `completed`.
- **Explicit form:** an event for both outcomes.

**7. Note. The type allows a command that does nothing.**
`brn-popover-focus-mover.ts:123-126`, `model/brn-popover-focus-model.ts:17`. Checklist 5.

- `next-frame-if-lost` can be written with any focus target, but every target except `trigger` and `before-open` is dropped without a word. No model does this today.
- **Explicit form:** allow this `when` only on return targets.

**8. Note. `drag` is called `focus-settled`, which is not always true.**
`model/brn-overlay-press-policy.ts:29`. Checklist 3.

- The popover closes after 10 px of movement. A browser may still accept a slightly longer movement as a tap and send `mousedown` later, and the returned focus is then lost. Main does the same.

**9. Note (a behaviour change to record). The default rule `always` now behaves like `lost` after such a press.**
`model/brn-popover-close-focus.ts:47`.

- **Scenario:** a `sloppy` popover sits inside a dialog whose popup has `tabindex="-1"`. The user presses plain text in the dialog. The dialog popup takes the focus and keeps it.
- **On main:** without zone.js, the trigger gets the focus. With zone.js, it already ends as it does now.
- This matches Base UI, and a test says so, but it is visible to zoneless apps.

## Looked at, no problem found

- **Nested popups that close on the same press:** the innermost returns first, then the outer one takes over.
- **Controlled popovers:** the rule waits in the close request until the owner answers.
- **Opening again before the frame:** the return is withdrawn.
- **Another popup that gets the focus, default rule:** it keeps it.
- **Modal popups:** `restore-outside` runs before the return.
- **Destroying the page:** captured elements that are gone are skipped. A custom target that survives still gets the focus, as the test wants.
- **Destroying the root injector:** the frame is cancelled.
- **Memory:** a removed popover is held for one frame. In a hidden tab it is held until the tab is shown again. Finding 6 is the exception.
- **Other libraries:** nothing outside `popover-next` creates a runner, registers in the overlay tree or sends `outside-press`. The navigation menu blocks the return for outside presses, and that still applies.

## Checklist

1. **Stored state outside the model:** the owed return itself is in a model with a program. The captured elements are finding 2.
2. **Re-derived modes:** the implicit withdrawal, finding 4.
3. **Untrue events:** none sent to another popover. The moments `lift` and `drag` are findings 3 and 8.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** the new `outside-press` moment has its table entries, and the new model has a full table. Open are findings 6 and 7.
6. **Coordination outside a model:** findings 1, 4 and 5.
7. **Ratchet:** no baseline, allowlist, `eslint-disable` or weakened test in the diff. I did not run the ratchet.

## Not checked

- I ran no tests, type check, lint, ratchet or browser. The timing of `touchend`, pen and `contextmenu` is from knowledge of the platforms, not measured here.
- I did not try Safari, Firefox or a real touch device.
- I read the changed source files. Of the transition table I read only the added entries, and not all of them.
- I did not check screen readers, text selection during a long press, or the on-screen keyboard.

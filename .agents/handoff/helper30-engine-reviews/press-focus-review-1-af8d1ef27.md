explicit-state: changes needed

**How I checked.** I read the diff, the changed non-spec files and the model behind them, and Base UI v1.10.0's `FloatingFocusManager` and `PopoverRoot`. I also ran the real model (`nextBrnPopoverState`), `BrnFocusMover` and `BrnPopoverAnimations` of both `main` and this branch under jsdom, with real Angular, with and without zone.js. "Proved" below means that simulation. It imitates what the browser does after the press (blur, or focus moving elsewhere) synchronously after `pointerdown`/`mousedown`. It is not a real browser.

**The claim, for plain page text:**

| Final focus    | `main`, zone.js      | `main`, zoneless | branch, both   |
| -------------- | -------------------- | ---------------- | -------------- |
| default        | focus ends on `body` | trigger          | trigger        |
| custom element | `body`               | custom element   | custom element |

- The fix works for this case. Zone.js apps had the bug. Zoneless apps already behaved correctly here.
- The claim does not hold when the popover's view is destroyed as soon as the close completes (finding 2).
- Reach: every component library in the repository uses the "drag" or "intentional" press policy. The new path runs only for apps that set `outsidePress` to `sloppy`, per popover or with `provideBrnPopoverConfig`.

## Findings

**1. Should fix. A custom `finalFocus` now takes the focus away from the thing the same press focused.**
`brn-popover-focus-mover.ts:155-163` and `189-199`; checklist item 6

- **Scenario:** the popover has `outsidePress="sloppy"` and `finalFocus` set to an element, or to a function. The user taps the label of an input, or a non-focusable element whose click opens another popup. On a tap, `mousedown`, `mouseup` and `click` arrive together. The input or the second popup takes the focus. One frame later the custom target is focused unconditionally.
- **Result:** the user types into the wrong place. By reading `brnFocusLeft`, a second non-modal popup would also get a focus-out and close.
- **Expected:** the focus stays where the press put it, as the default rule now does.
- **On main:** with zone.js this works (focus ends on the labelled input). On the branch it ends on the custom element, so this is a regression. Zoneless `main` already has the fault, and the branch does not fix it.
- **Also affected:** a function that returns `true` or `null` gets "always", while plain `true` gets "only if lost". Two spellings of the same wish behave differently.
- **Not affected:** a mouse click held longer than one frame, because the return then happens before the click.
- **Base UI:** it also focuses an explicit target unconditionally, but in a microtask of the close, so before the rest of the press. It never overrides what the press does later. Moving the call one frame later without a check loses that.
- **Test gap:** the label and "another popup" tests in `brn-popover-press-focus.spec.ts:148` and `:155` run only with the default final focus.
- **Hidden state:** "did this press give the focus to something else".
- **Explicit form:** carry the condition on the command, and apply the same "only if free" check to custom targets after a press.
- **Evidence:** the focus result is proved. The second popup closing is only read.

**2. Should fix. The focus is never returned when the view is destroyed as soon as the close completes.**
`brn-popover-focus-mover.ts:71-77`, with `BrnTimeExecutor` cancelling on destroy (`brn-time-executor.ts:41`); checklist item 6

- **Scenario:** a popover or dialog without an exit animation, which its owner removes on `openChangeComplete(false)`. `BrnDialogService` does exactly that (`brn-dialog.service.ts:117` and `:222`), so it applies to service dialogs in an app that provides `outsidePress: 'sloppy'`. The user presses outside. Without animations the close completes in a microtask, the view is destroyed, and the pending frame is cancelled.
- **Result:** the focus stays on `body`, and a keyboard or screen-reader user loses their place.
- **Expected:** the focus goes to the trigger, or to the element that opened the dialog.
- **On main:** zoneless returns the focus correctly, so this is a regression there. With zone.js `main` also ends on `body`, so the claimed fix does not reach this case.
- **Base UI:** it returns the focus from the unmount cleanup, so removal does not lose it.
- **Test:** `brn-popover-press-focus.spec.ts:240` asserts "moves no focus when the popover is destroyed before the frame". It fixes this behaviour in place without separating "the app tore the page down" from "the owner removed a finished popup".
- **Explicit form:** keep the close from completing while a final focus is owed, or hand the owed focus to something that outlives the view, such as the overlay tree.
- **Evidence:** proved with the engine parts, with the view's injector destroyed on `emit-change-complete`. The path through `BrnDialogService` itself is read.

**3. Should fix. The rule `when: 'always'` is silently replaced by "only if lost".**
`brn-popover-close-focus.ts:47`; checklist item 2

- **What happens:** `afterPress ? 'next-frame-if-lost' : rule.when` folds two separate facts into one value: whether to wait for the press, and whether to check the focus. The component's `always` is dropped. The custom path keeps `always` and expresses the wait with a second command type instead.
- **Scenario:** a sloppy popover inside a dialog. The user presses plain text in the dialog. The dialog popup has `tabindex="-1"`, so the browser focuses the popup. The same happens in any `tabindex="-1"` container, such as a skip-link target. The focus stays on the container and does not return to the inner trigger. With `intentional`, the same press still returns it.
- **On main:** zoneless returns to the trigger, so this changes. With zone.js it already ended on the container. By reading, Base UI also ends on the container for a mouse press, so the result may be right.
- **Request:** make it a visible decision and record it.
- **Explicit form:** two fields on both commands, for example `wait: 'none' | 'press'` and `when: 'always' | 'lost'`.
- **Evidence:** the container result is proved. The nested dialog is read.

**4. Should fix. The state explorer never sees the new path.**
`brn-popover-explorer.spec.ts:40-46`; checklist item 5

- Both `outside-press` events have `moment: 'released'`, so no explored state has a close request carrying `final-after-press`.
- The transition table does have a `pressing` column.
- Add a `pressing` event to the explorer.
- **Evidence:** read.

**5. Should fix. `drag` is reported as `released` while the finger is still down.**
`brn-overlay-press-policy.ts:28-31`; checklist item 3

- A drag closes on `touchmove`, before the finger lifts, so the event field says something untrue. The skill rates untrue events as blockers. I rate this lower because I found no wrong result for a user: a touch that becomes a drag normally gets no `mousedown`.
- **Explicit form:** name the field after what matters, for example `mouseDown: 'to-come' | 'over'`.
- **On main:** the field is new.
- **Evidence:** read.

**6. Note. Withdrawing a pending final focus is decided in the mover, not in the model.**
`brn-popover-focus-mover.ts:109`; checklist items 1 and 6

- `run()` cancels the pending frame on any later `focus` command. `openingCommands` (`brn-popover-steps.ts:219-245`) issues no `cancel-focus-frame`. A popover that opens again by hover, without taking the focus, therefore keeps the old frame, and a custom target is then focused while it is open.
- This needs a reopen within one frame, so it is unlikely.
- **Explicit form:** emit `cancel-focus-frame` when opening.
- **On main:** there is no frame to cancel; the return waits only for the next render.
- **Evidence:** read.

**7. Note. A controlled popover keeps "still pressing" after the press is over.**
`brn-popover-moves.ts:205`, stored in `closeRequested.focus`; checklist item 2

- **Scenario:** the owner shows "Discard changes?" and accepts the close seconds later. The model still uses the after-press rule. If the focus is on the "Discard" button at that moment, it is not returned. `main` returns it unconditionally. By reading, Base UI would not return it by default either.
- The new controlled test covers acceptance, but not a focus that has moved elsewhere.
- **Evidence:** read.

**8. Note. `touchend` depends on timing.**
`brn-overlay-press-policy.ts:23`

- After `lift`, the browser may send `mousedown` later than the next frame, for example with a double-tap-zoom delay. The trigger would then be focused first and blurred again, which is the original bug. One frame is not the same as "after the browser has handled the press". `main` loses the focus here too with zone.js.
- **Evidence:** read, not reproduced.

**9. Note. Public type.**
`popover-next/src/index.ts:58`

- `BrnFocusWhen` is exported and gains `next-frame-if-lost`. `BrnPopoverFinalFocus.when` now takes `BrnFinalFocusWhen`, which is not exported. App code that annotates a rule's `when` as `BrnFocusWhen` stops compiling. Export the new type.
- **Evidence:** read, not compiled.

## Checked, no problem found

- **`lost` rule:** waits a frame, then checks.
- **Pressed controls:** a pressed button or input is handled as before. The exception is the `lift` moment, which never reports a control, on `main` too.
- **Nested popups closed by one press, default final focus:** the order ends on the outer trigger.
- **Reopening that takes the focus:** cancels the frame.
- **Rules that block `outside-press`:** still move nothing.
- **Modal popups:** page inertness is lifted before the return.
- **Other users of the overlay tree:** they compile against a callback with one extra argument, and none declares a conflicting one.

## Checklist

1. Stored state outside the model: finding 6. The frame itself uses the existing time executor.
2. Re-derived modes: findings 3 and 7.
3. Untrue events: finding 5.
4. Intercepted outputs: none found.
5. Undecided pairs: the table has the new column, and there is no new `default:` or optional state field. Explorer gap: finding 4.
6. Coordination outside a model: findings 1, 2 and 6.
7. Ratchet: the diff touches no baseline, allowlist or `eslint-disable`, and I saw no weakened test. The ratchet itself was not run.

## Not checked

- I did not run the test suites, Playwright, type check, lint or ratchet, and I used no real browser or device. Real event timing on iOS, Android and with a pen is unverified, as is Safari.
- I did not go through every row of the transition table.
- Not tested: focusing an input one frame into a press while the user drags to select page text. With an input as the return target this could disturb the selection.
- I did not read the handoff folder.

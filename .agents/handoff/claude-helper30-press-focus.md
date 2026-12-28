# Handoff: claude/helper30-press-focus

Written 23 December 2026 to continue from GitHub alone. The long notes of this helper are in `helper30-engine.md`.

## Done

The focus after a press that closes a popover. Code complete, reviewed, main 4a891ff40 merged in. Last code commit:
efab92dd1. 5c4256519 and everything after it is documentation only.

Pull request text, ready to paste: `claude-helper30-press-focus-pr-body.md` (also for `gh ... --body-file`).

## Gate

FULL GATE on dabca9429 (main a79e25842 merged in), 23 December, in two parts because of a time limit on background jobs. All
green: commitlint, parity, fence, map, ratchet and its tests, format, typecheck, lint, build brain, story-to-test-pages, every
vitest group, helm, tools, cli, eslint-rules. e2e: 186 passed, 2 failed, neither caused by this branch:

- `dropdown-menu-next.spec.ts:208`, known: fails on main as often.
- `context-menu-next.spec.ts:48`, "a second right click moves the open menu": the top edge 1.53 px off, 1 is allowed. The
  test waits until the menu has its new x and then reads y, but the menu still slides down in its opening animation. Frames
  recorded on main a79e25842 and on this branch, 8 runs each: in all 16, two or three frames have the right x and a y of
  187.7 or 189.47 instead of 191; 189.47 is the 1.53 px of the failure. 80 plain runs on each passed. Fix for the test: wait
  for y too, or for the end of the animation. Not changed here.

## Reviews (unedited in `helper30-engine-reviews/`)

- 1, af8d1ef27: changes needed. 2, 2a0fd2705: changes needed, no blocker. 3, d1e5c63f4: changes needed.
- 4, efab92dd1: PASS, three optional notes, recorded in `helper30-engine.md` under "The final focus after a close".

## Update of 28 December 2026: the whole-diff review findings

`goetzrobin/claude/ci-unit-shards` is merged in (merge commit). The review in the body of pull request 286 said fail.
State of each finding:

1. Repaired. The owed-focus model has the event `focus-moved`. The focus mover sends it when a popover moved the focus
   for its opening (`popup-initial`, only after a real move). The event drops every return that waits. Tests:
   `brn-popover-press-focus.spec.ts` "leaves the focus in another popup that opened before the frame, with a custom
   `finalFocus`" (red before, zone and zoneless) and "goes to the custom `finalFocus` when the popup that opened before
   the frame takes no focus"; the table in `model/brn-popover-owed-focus.spec.ts`. Base UI 1.10.0 returns the focus in a
   microtask at the close (`packages/react/src/utils/popups/focus/FloatingFocusManager.tsx:904-950`), so a popup that
   opens later keeps the focus there too.
2. Repaired. One frame for the whole list. Each `focus-owed` starts the frame again. At the frame the model gives one
   `move-focus` for each return, in the order owed. Test: `brn-popover-owed-focus.spec.ts` "gives the focus to the return
   that was owed last, whatever the order of the frames" (red before).
3. Repaired. The state holds plain fields (`BrnOpenerReturn`); the owner looks the elements up at the frame
   (`BrnOwedFocusOwner.openers`). No behaviour change, so no red test.
4. Not changed, recorded here. After a press the rule `trigger` returns only a lost focus, also when the rule says
   `always`. Base UI 1.10.0 does the same for its default return (`FloatingFocusManager.tsx:931-948`: without an explicit
   target it returns only when the focus is on the body, on the old element or inside the popup).
5. Not changed. The transition table runs with the default context, so `focus-final` and `focus-final-after-press`
   are in no cell. They are covered in `model/brn-popover-final-focus.spec.ts`. A context axis in the table is its own unit.
6. Not changed. Known limit, in the pull request body: a `mousedown` later than one frame after `touchend`.

Review of the repair (one fresh agent, working tree diff): first said fail, because the new event was also sent when
no focus moved. Corrected: the event is `focus-moved`, has no owner, and is sent only after the popover's own `focus()`
call landed. Not reviewed again after that correction. Open notes of that review: focus that enters a popup outside an
opening (`popup-now`, recovery, the Tab guards) drops no waiting return; all `move-focus` commands of one frame are one
command list, so a throw in the first stops the rest.

## Open

- helper33 waits for this sha with its press policy branch and runs its full gate on it. helper35 merges it into its Tab
  unit (`claude/helper35-tab-out`); conflicts expected in the focus mover and two model files.
- Question 14, with the owner: a limit of 100 rounds in `brnProgram`. The queue in `BrnPopover.send` waits for it.
- Item 39, with the owner: does the e2e test wait for the menu's animation, or does the submenu follow in the same frame?

## Next steps

1. Open the pull request with the prepared text.
2. Then `claude/helper30-inside-press`, stacked on this branch; its handoff is on that branch.

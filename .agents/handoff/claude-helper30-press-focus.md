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

## Open

- helper33 waits for this sha with its press policy branch and runs its full gate on it. helper35 merges it into its Tab
  unit (`claude/helper35-tab-out`); conflicts expected in the focus mover and two model files.
- Question 14, with the owner: a limit of 100 rounds in `brnProgram`. The queue in `BrnPopover.send` waits for it.
- Item 39, with the owner: does the e2e test wait for the menu's animation, or does the submenu follow in the same frame?

## Next steps

1. Open the pull request with the prepared text.
2. Then `claude/helper30-inside-press`, stacked on this branch; its handoff is on that branch.

# Handoff: claude/helper30-press-focus

Written 23 December 2026 to continue from GitHub alone. The long notes of this helper are in `helper30-engine.md`.

## Done

The focus after a press that closes a popover. Code complete, reviewed, main 4a891ff40 merged in. Last code commit:
efab92dd1. 5c4256519 and everything after it is documentation only.

Pull request text, ready to paste: `claude-helper30-press-focus-pr-body.md` (also for `gh ... --body-file`).

## Gate

- LAST FULL GATE: a365dfe32. All green but the known e2e failure `dropdown-menu-next.spec.ts:208`.
- 5c4256519 (the final code): the gate was STOPPED half way, on the lead's word.
  - Green: commitlint, parity, fence, map, ratchet and its tests, format, typecheck, lint, build brain,
    story-to-test-pages; vitest of popover, tooltip, hover card (35,655), dialogs (2,500), menus (2,186 and 947).
  - NOT RUN on it: select, combobox, autocomplete, command, core, calendar, date picker, filter, field, toast,
    questionnaire, slider, helm, `nx test tools`, `nx test cli`, the eslint-rules tests, Playwright.
- Between a365dfe32 and 5c4256519: main 256, 258, 260 merged, and the command `withdraw-owed-focus`.

## Reviews (unedited in `helper30-engine-reviews/`)

- 1, af8d1ef27: changes needed. 2, 2a0fd2705: changes needed, no blocker. 3, d1e5c63f4: changes needed.
- 4, efab92dd1: PASS, three optional notes, recorded in `helper30-engine.md` under "The final focus after a close".

## Open

- helper33 waits for this sha with its press policy branch and runs its full gate on it. helper35 merges it into its Tab
  unit (`claude/helper35-tab-out`); conflicts expected in the focus mover and two model files.
- Question 14, with the owner: a limit of 100 rounds in `brnProgram`. The queue in `BrnPopover.send` waits for it.
- Item 39, with the owner: does the e2e test wait for the menu's animation, or does the submenu follow in the same frame?

## Next three steps

1. Run the checks listed above as not run, on the head of this branch.
2. Open the pull request with the prepared text.
3. Go on with `claude/helper30-inside-press`, stacked on 5c4256519; its handoff is on that branch.

# Handoff: claude/helper30-inside-press

Written 23 December 2026 to continue from GitHub alone. Stacked on `claude/helper30-press-focus`; that branch goes first
and has its own handoff, `claude-helper30-press-focus.md`. Long notes: `helper30-engine.md`.

## Done

`parts.registerInside(element, during: 'press' | 'press-and-focus')`: an element that is inside for the outside press
only. Design accepted by the lead. Commits 22b4910f8 (feature) and 9eae962c7 (list kept in the shared registrations model,
two more tests). The only edit outside popover-next and a dialog spec is one word in
`libs/brain/combobox-next/src/lib/brn-combobox-input-area.ts`, allowed by the lead and known to helper33.

## Checks

- NEVER FULLY GATED.
- Green on 9eae962c7: typecheck of brain, ratchet, eslint of the changed files, 59 focused tests (`brn-popover-inside`,
  `model/brn-popover-insides`, `overlay-tree/brn-overlay-press-policy.dom`).
- Green on 22b4910f8 only: the other overlay-tree specs, the outside press scene, the dialog escape tree and
  `brn-popover-press-focus` (its touch helper moved to the shared test file); typecheck of helm.
- helper33's chip test (cbx-9, `helper33-combobox-tests/brn-combobox-chip-press.spec.ts` on `claude/helper33-traces`):
  red without a registration, green with the chips container registered as `press`, together with all chip, clear and
  input group specs (61). That registration was a local try and is not in this branch.
- Mutations caught: the press ignores the new list (7 red), the new list counts for the focus too (2 red).
- NOT RUN: every full vitest group, helm, tools, cli, eslint-rules, build, lint of all projects, parity, Playwright.

## Review

Fresh agent on 22b4910f8: "explicit-state: pass", one should-fix (a copied list model) and four notes. Unedited:
`helper30-engine-reviews/inside-press-review-1-22b4910f8.md`. 9eae962c7 fixes the should-fix and tests notes 2 and 3.
NOT REVIEWED: 9eae962c7.

For the pull request body: the callback form of Base UI is a difference of form, not of behaviour; the second argument is
required, so an outside caller of `registerInside` must add it; the nested case differs from Base UI by reading, it was
not run there.

## Half done, not in any branch as code

- Tab out of a popover inside the popup of another one, and Tab in a menu that code opened whose close the app cancels.
  Mine, to start after `claude/helper35-tab-out` has landed. Red tests on that branch:
  `helper35-nested-tab-out.spec.ts.txt` and `helper35-menu-code-tab.spec.ts.txt`. Only read so far. Idea for the first:
  in Base UI the end of the outer popup is a stop in the tab order. So when nothing tabbable follows the inner trigger
  within the outer popup, the runner reports that to the model, which passes it to the outer popover as its own Tab at
  the end; today `brnTabbableBeside` goes on to the first tabbable of the page. This probably needs a new event: report
  to the lead before building.
- The queue in `BrnPopover.send`: design approved, waits for the owner's answer to question 14. The prototype is
  `helper30-queue-prototype.patch.txt` (against an older main, a try, not for merging); results in `helper30-engine.md`.

## Agreed with others

- helper32: the trigger list says `holds`, `waits` or `lost`; a new event `trigger-replaced`, so that a tooltip closes when
  its trigger is removed and another one takes the id. For the lead to approve. After it, one shared id for an element
  that is the trigger of two popovers is this helper's work (red test 54d859e74).
- helper33: registers the chips container and the clear button with `press` once this commit is there, commits cbx-9 then,
  and has measured the input group in Base UI 1.10.0 (Chromium): with the popup open and the focus in the input, moving
  the focus to another control in the group closes it with `focus-out`, by Tab, by a press, by `focus()` on an app button
  and by `focus()` on the trigger. So the group is exempt from the outside press only. Ours was not run; by the code it
  stays open. helper33's plan: change the group to `press` in its own commit, with these four scenes as red tests, after
  this branch is on main. Until then `press-and-focus` in `brn-combobox-input-area.ts` is right.
- helper35: the keyboard trap with a popup the app keeps open is fixed in its Tab unit.

## Next three steps

1. Bring `claude/helper30-press-focus` to main (its handoff lists the missing checks).
2. Merge main here, have 9eae962c7 reviewed, run the full gate, open the pull request.
3. The two Tab bugs, after helper35's unit.

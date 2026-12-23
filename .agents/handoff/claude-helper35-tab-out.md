# Handoff: the Tab unit and what follows it (helper35)

Written 23 December, for a new account that has only GitHub. The older parts of the work, the open traces and the
engine gaps are in `helper35-engine-users.md`. Review texts, unedited: `helper35-reviews/`.

## Branches

| Branch                                 | Sha            | State                                                                               |
| -------------------------------------- | -------------- | ----------------------------------------------------------------------------------- |
| `claude/helper35-tab-out`              | `6d642eee4`    | Tab unit, code complete. After it only this handoff, review 25                      |
| `claude/helper35-tab-on-press-focus`   | see GitHub     | The Tab unit merged with helper30's `5c4256519`; 439 focus tests and the table pass |
| `claude/helper35-inline-menu`          | see GitHub     | On top of that merge. Its handoff: `claude-helper35-inline-menu.md`                 |
| `helper35-button-on-trigger.patch.txt` | on `e67a57d2d` | Not a branch on GitHub. Only red tests, red on purpose                              |
| `claude/helper35-engine-users`         | `b2f9e1d1e`    | Do not land: its inline menu fix swallows Escape                                    |
| `claude/helper35-modal-field`          | `5c5aa7d01`    | Merged, pull request 254                                                            |

The patch is in this folder. The pre-push lint refused its branch, and the hook was not bypassed. To use it:
`git checkout -b <name> <base sha>`, then `git apply .agents/handoff/<file>` with the file taken from this branch, then
merge main. To fix before a push:

- `hlm-button-on-trigger-keys.spec.ts` line 28, "Parsing error": the Angular parser cannot read a template with `${...}`
  in it, and both specs import
  `@spartan-ng/helm/button-next` where a relative import is asked. The keys spec also has an `as unknown as`, which the
  rules of this repo do not allow: write out one host component per case instead.

`helper35-close-on-init.spec.ts.txt` holds red tests for a popover that its content closes while it opens.

## Gate

- Last fully gated sha: `5c5aa7d01`, without Playwright. The Tab unit has no full gate.
- Every browser group passed once, on two shas: 12 of 17 on `6d642eee4`, the other 5 (popover shards 2 and 3, field and
  core, dates, helm) on `3768d61ad`, which has main `482e2bdd0` merged. Shard 3 had one failure there: `brn-popover-tab-owed.spec.ts` did
  not run in both change detection modes. Fixed after it, the two spec files pass, the shard was not run again.
- 14 of 14 static checks passed on `6d642eee4`. On the head only lint, typecheck and format ran (the pre-push hook).
- So a full gate on one sha, after the merge of main, is still to do.
- Not run at all for this unit: Playwright (last run on `efb595a3d`), Firefox, WebKit, `pnpm run build` of every project.
- One vitest at a time, and no push beside it: the container runs out of memory.

## The Tab unit

A Tab moves the focus on also when the popover stays open, because the app cancels the close or keeps `open` at true.

- `model/brn-popover-tab-out.ts`: the state `tabbingOut`, so the app is asked once for each key. The event
  `focus-beside-finished` ends it. Reviews 20, 23 and 25 found that event true in every case.
- A controlled popover that closes later still owes the move. It is made only when the focus would be lost
  (`when: 'lost-in-family'`), and it is issued before `leave-tree`, because it reads the overlay tree.
- Ten table cells gain `focus`: the columns `focus-guard` and `popup-tab` in the five `held` rows. New column
  `focus-beside-finished`. helper30 reviewed `222194bae` and approved the cells.
- It also closes the keyboard trap that helper33 reported for a combobox kept open
  (`brn-combobox-kept-open-tab.spec.ts`).
- Mutations: no family read, 2 tests fail; focus command after `leave-tree`, 2 browser and 75 table tests fail; the
  engine of main, 26 fail.

**The merge with helper30's press-focus unit**, branch `claude/helper30-press-focus`, final sha `5c4256519`. It is
merged on `claude/helper35-tab-on-press-focus`, not here. How the conflicts were resolved:

- Conflicts in `brn-popover-focus-mover.ts`, `model/brn-popover-focus-model.ts` and `model/brn-popover-model.ts`. Both
  branches moved types out of the model, so neither copy is right as it is.
- Keep their `const when = command.when` after the two early returns, with the `active` and `nested` lines of the Tab
  unit behind it. Keep `BrnBesideIfLost.when` a literal and `brnFocusReadsTree` narrow.
- The runner lands at about 299 lines, the limit is 300.
- Their new column `outside-press/focus-to-come` needs its cells in the rows of the Tab unit.

## Review verdicts

Reviews 19 to 24 say "explicit-state: changes needed"; their findings are fixed or recorded. Review 25, of the whole
branch at `6d642eee4`, says "explicit-state: changes needed", with "No blocker, and nothing worse than origin/main
beyond what is decided or recorded". Its findings:

1. Known limit, main has it too: a late close pulls the focus out of a separate dialog or popover that a trigger inside
   the popup opened through a `handle`. The suggested fix, not to move while the overlay that holds the focus is still
   registered, was built and withdrawn: a child popover that closes with its parent is still registered at that moment,
   so the focus was lost. The rule needs to know which overlays are children. Red test:
   `helper35-owed-focus-separate-popover.patch.txt`.
2. Done: `brn-context-menu-press-again.spec.ts` asserts that the menu moved to the new point.
3. Done: `brnFocusReadsTree` asks for `when === 'lost-in-family'`.
4. Known limit: `tabbingOut` stays `'yes'` while the view of the popover is detached from change detection.
5. Done: `brn-menu-tab-refused.spec.ts` covers Tab from an open submenu without a trapped focus.

## Inline navigation menu

Built, on `claude/helper35-inline-menu`; not fully gated.

## Half done: hlmBtn on a trigger

Red tests only. Starts when helper32's engine part (`claude/helper32-popover-owner-rename`) is on main. Decided:

- Two tokens in core, `BRN_ELEMENT_TRIGGER` and `BRN_ELEMENT_BUTTON`, and a pure `brnElementMarks` with a table test. Both
  directives bind the same merged value. The trigger wins `role`, `tabindex` and `type`; for `disabled`, `aria-disabled`
  and `data-disabled` either one is enough. The button sends no click of its own for Enter or Space beside a trigger. Two
  owners throw.
- `disabled={false}` on a disabled trigger is a recorded difference, as a test with the Base UI lines.
- 10 stories and `explorer-rail.ts` move to button-next in a commit of their own, with the list of moved screenshots.
- Close, clear and remove parts, anchors, Firefox, WebKit and SSR are a later unit.

## Open decisions

- An app that cancels the close and focuses an invalid field in its handler: Tab now moves on, as in Base UI. On main the
  focus stays on the field. The owner should confirm it.
- Tab in a trapped menu whose close is refused may reach a button in a toast, because live regions are not inert.
- From before: renaming `disabled` of the triggers, the helm tooltip shortcut, and the navigation menu's
  stop-within-wait.

## Next three steps

1. Land helper30's press-focus unit and this one, in either order. When helper30's is on main, take the resolved merge from
   `claude/helper35-tab-on-press-focus`.
2. Work in the review of the inline menu, gate it fully, and land it.
3. Step B of the outside press policies, one commit per group (order and table in `helper35-engine-users.md`), each with
   the `outsidePress` input, a migration row and a test that an app-wide config reaches the root. Combobox and autocomplete
   belong to helper33 (`claude/helper33-press-policy`). Then the hlmBtn unit.

helper30 takes two parked faults after the Tab unit: `helper35-nested-tab-out.spec.ts.txt` and
`helper35-menu-code-tab.spec.ts.txt`.

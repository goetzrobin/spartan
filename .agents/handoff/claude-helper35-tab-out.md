# Handoff: the Tab unit and what follows it (helper35)

Written 23 December, for a new account that has only GitHub. The older parts of the work, the open traces and the
engine gaps are in `helper35-engine-users.md`. Review texts, unedited: `helper35-reviews/`.

## Branches

| Branch                                   | Sha         | State                                                          |
| ---------------------------------------- | ----------- | -------------------------------------------------------------- |
| `claude/helper35-tab-out`                | `6d642eee4` | Tab unit, code complete. After it only this handoff, review 25 |
| `claude/helper35-inline-navigation-menu` | `60881c60a` | Half done, 11 tests red on purpose                             |
| `claude/helper35-button-on-trigger`      | `bf7d72155` | Only red tests, red on purpose                                 |
| `claude/helper35-engine-users`           | `b2f9e1d1e` | Do not land: its inline menu fix swallows Escape               |
| `claude/helper35-modal-field`            | `5c5aa7d01` | Merged, pull request 254                                       |

## Gate

- Last fully gated sha: `5c5aa7d01`, without Playwright. The Tab unit has no full gate.
- `6d642eee4`, 14 of 14 static checks passed: format, lint, typecheck, ratchet, `parity --all --check`,
  `parity --map --check`, commitlint, `nx build brain`, story-to-test-pages (0 files written), and the tests of fence,
  ratchet, parity, eslint-rules and tools.
- `6d642eee4`, 12 of 17 browser groups passed, none failed: dialog + alert dialog + sheet, tooltip + hover card,
  drawer, context menu + menubar + navigation menu, menu, toast, select (2 shards), combobox (2 shards),
  autocomplete + command, popover shard 1 of 3.
- Not run on `6d642eee4`, because the gate was stopped to save the work: brain popover-next shards 2 and 3 of 3;
  field + collapsible + filter + `libs/brain/core`; calendar + date-picker + date-time; the helm group (popover,
  combobox, calendar, date-picker, menubar, dropdown-menu, context-menu).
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

**It waits for helper30's press-focus unit**, branch `claude/helper30-press-focus`, final sha `5c4256519`. That sha is
not merged here. What to expect from the merge:

- Conflicts in `brn-popover-focus-mover.ts`, `model/brn-popover-focus-model.ts` and `model/brn-popover-model.ts`. Both
  branches moved types out of the model, so neither copy is right as it is.
- Keep their `const when = command.when` after the two early returns, with the `active` and `nested` lines of the Tab
  unit behind it. Keep `BrnBesideIfLost.when` a literal and `brnFocusReadsTree` narrow.
- The runner lands at about 299 lines, the limit is 300.
- Their new column `outside-press/focus-to-come` needs its cells in the rows of the Tab unit.

## Review verdicts

Reviews 19 to 24 say "explicit-state: changes needed"; their findings are fixed or recorded. Review 25, of the whole
branch at `6d642eee4`, says "explicit-state: changes needed", with "No blocker, and nothing worse than origin/main
beyond what is decided or recorded". None of its five findings is worked in yet:

1. Should fix, main has it too: a late close pulls the focus out of a separate dialog or popover that a trigger inside
   the popup opened through a `handle`. Suggested: do not move when the focused element is in another overlay that is
   still registered.
2. `brn-context-menu-press-again.spec.ts` should also assert that the menu moved to the new point.
3. `brnFocusReadsTree` should test `when === 'lost-in-family'` instead of excluding `pressed-control`.
4. `tabbingOut` stays `'yes'` while the view of the popover is detached from change detection. Recorded here, no change.
5. No browser test for Tab from an open submenu in a menu without a trapped focus whose close is refused.

## Half done: inline navigation menu

Decided by the lead: fully as Base UI (option A). On the branch: the red tests, and the fix for Tab into a panel without
a link (`eb70fe9d9`). It is far behind main; merge main first. The 11 red tests wait for this design, which helper30
approved:

- The behavior declares `refusesClose(): readonly BrnPopoverChangeReason[]`, passed in the context. One model file
  applies it as the last step of `nextBrnPopoverState`, after `brnRefusalSettled`. A step becomes
  `{ ...step.refused, request: null }`; a close that cannot be cancelled stays a close; only `owner-close` is exempt.
- The inline menu lists trigger-press, the hover end reasons, trigger-focus, escape-key, outside-press and focus-out.
  Tab out of the root closes through `owner-close`. The close watcher is off while inline. It replaces the three flags
  of `brnNavigationMenuDismissal`.
- Own commit: an overlay that does not take Escape is skipped and the next one below is asked. A popover with
  `closeOnEscape` off still keeps the key, pinned by a test. `brn-overlay-tree.ts` is near 300 lines.
- Tests: a table column group, a property test that no other step carries a refused reason, no timer from a second leave
  while resting in `leaving`, the nested-return listener gone after destroy, and a refused hover end with a 0 ms delay
  while an overlay inside closes by pointer. Tell helper30 the number of cells.
- The end of nav-90 changes to "stays open" (`NavigationMenuRoot.test.tsx:3096-3101`). nav-94 and nav-96 are at `:3220`
  and `:3290`. Quote before and after for each changed assertion.
- Docs: one sentence on how an open inline menu closes, and how an app closes it on a second press (it sets the value).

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
- Whether finding 1 of review 25 is fixed in this unit or recorded as a known limit.
- Tab in a trapped menu whose close is refused may reach a button in a toast, because live regions are not inert.
- From before: renaming `disabled` of the triggers, the helm tooltip shortcut, and the navigation menu's
  stop-within-wait.

## Next three steps

1. Merge main and helper30's press-focus unit (`5c4256519` or main once it landed) into `claude/helper35-tab-out`, work in
   the findings of review 25, run the full gate and a fresh explicit-state review, and give the lead the sha.
2. The inline navigation menu unit, as above. helper30 takes the two parked faults after the Tab unit lands:
   `helper35-nested-tab-out.spec.ts.txt` and `helper35-menu-code-tab.spec.ts.txt`.
3. Step B of the outside press policies, one commit per group (order and table in `helper35-engine-users.md`), each with
   the `outsidePress` input, a migration row and a test that an app-wide config reaches the root. Combobox and autocomplete
   belong to helper33 (`claude/helper33-press-policy`). Then the hlmBtn unit.

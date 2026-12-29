# Handoff: filterable menu, slice 1 (branch `claude/helper29-menu`)

State on 23 December 2026, 09:45 UTC. The session stopped here; the work goes on from GitHub alone. The longer notes are in
`helper29-menu.md`, the submenus in `claude-helper29-menu-slice2.md` on the branch `claude/helper29-menu-slice2`.

## Update of 24 December 2026 (helper 29, local session)

- Main `b7c2c34a3` is merged in (`4d38b1f01`). One conflict, in the imports of `brn-menu-item.ts`. The story report needed no
  change.
- Green on `4d38b1f01`: tsc of the brain library, the brain specs and the helm specs; `pnpm parity --all --check` and
  `--map --check` (menu 858 of 1,086); `pnpm ratchet`; `pnpm migration-docs --check`; `format:check` against main; the brain
  specs of menu (141 files, 5,752 tests), context-menu, menubar and filter (27 files); the helm specs of dropdown-menu,
  context-menu and menubar (26 files, 154 tests).
- Not run on it: the other brain and helm groups, build, lint of the whole workspace, the ratchet and tools tests, the eslint
  rule tests, the menu browser tests in `apps/ui-e2e`. CI runs them once the pull request is open.
- A run of many brain spec files needs `NODE_OPTIONS=--max-old-space-size=6000`, as CI sets it. Without it the vitest process
  aborted with a heap error before the first test.
- Next: the lead opens the pull request with the text below (a helper may not). Then slice 2.

## Done

- The filterable menu is complete for slice 1 and its code is reviewed. No pull request is open yet.
- **Last fully gated sha: `4e9ece345`**, all green.
- After it: two merges of main (`e920fec9d`, `06d1df665`) and notes. Of our own code only one test title changed.
- `61787d38c` had a partial gate, all green: the brain specs of menu, context-menu, menubar, navigation-menu, core, popover
  and filter (432 files), all static checks, the menu browser tests (67).
- The full gate on `35e8df76a` was stopped by order. Finished and green: all 22 groups of `libs/brain` (every brain spec).

## Checks not run on `35e8df76a`

- the helm specs (`libs/helm`), stopped in the middle
- build, lint and typecheck of the whole workspace; the push hook ran lint, typecheck and format on the affected projects, green
- `format:check` against main, `pnpm ratchet`, the ratchet and tools tests, the eslint rule tests, commitlint of the whole branch
- the menu browser tests in `apps/ui-e2e`
- `pnpm parity --all --check` and `--map --check` did run on this content: green

Main has moved on since `06d1df665`. The conflict to expect is the generated `apps/ui-e2e/story-report.json`: take either
side, then run `node tools/verify/story-to-test-pages.mjs --all`.

## Reviews

Unedited in `helper29-menu-reviews/`. For slice 1, in order:

| File                            | Verdict         |
| ------------------------------- | --------------- |
| `filter-move-225b1ca02.txt`     | changes needed  |
| `filterable-menu-2765d9984.txt` | changes needed  |
| `filterable-menu-de36abb5e.txt` | changes needed  |
| `filterable-menu-82c4033ed.txt` | changes needed  |
| `filterable-menu-5c1a33135.txt` | pass with notes |
| `filterable-menu-7aec9c1e2.txt` | pass            |
| `filterable-menu-5524cf12a.txt` | changes needed  |
| `filterable-menu-18300576e.txt` | changes needed  |
| `filterable-menu-6195f81a8.txt` | pass            |
| `merges-06d1df665.txt`          | pass            |

What was fixed after each one, and what was left, is in `helper29-menu.md`. The files `1-` to `8-` belong to earlier rounds,
which are on main.

## Open decisions, for the owner

- The React-only candidates stay open until the owner decides. `menu-291` stays open.
- May the roadmap note of "Menu base" change? The sentence is at the top of `helper29-menu.md`.
- `overlay-true-events` does not see named driver methods ("Lint gap" in `helper29-menu.md`).

Decided, not to be asked again: `menu-306` and `menu-316` are recorded differences; slice 2 has its own branch; the text
sizes of the filter input in `libs/registry` are a small pull request of their own, from main, after slice 1.

## Next three steps

1. Merge main, regenerate the story report, run the checks above.
2. Open the pull request with the text below. The reviewer's verdict of the merges goes under its last heading.
3. Go on with slice 2, after merging this branch into it.

## Text for the pull request

#### PR Checklist

- [x] The commit message follows our guidelines
- [x] Tests for the changes have been added
- [x] Docs have been added / updated (one example story and test page, parity notes, docs snapshot; no docs page yet)
- [x] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

#### PR Type

- [x] Feature

#### Which package are you modifying?

- [x] dropdown-menu (`menu-next`, `dropdown-menu-next`)
- [x] context-menu (`hidden` on items and groups)
- [x] menubar (`hidden` on items and groups)

Plus one pure helper in `libs/brain/core/pure` (`brnModifiersOf`).

#### What is the current behavior?

The 2.x menu cannot be filtered. Base UI v1.10.0 has a filterable menu: an input in the popup keeps the focus and the matching items are highlighted while you type.

#### What is the new behavior?

**What users and apps see**

- A menu with `brnMenuFilterProvider` / `hlmDropdownMenuFilterProvider` can be filtered. New parts beside it: input, clear button and empty text (`brnMenuInput`, `brnMenuClear`, `brnMenuEmpty` and their `hlmDropdownMenu*` versions). The existing `brnMenuList` gets a styled `hlmDropdownMenuList`.
- The focus stays in the input. Arrow keys, Home, End and Enter work on the items from there; `aria-activedescendant` names the highlighted one.
- Inputs: `filter`, `autoHighlight`, `locale`, `value`, `defaultValue`. Outputs: `valueChange`, and `valueChangeDetails` with the reason and `cancel()`.
- The popup of a filterable menu has the role `dialog`, and its trigger says `aria-haspopup="dialog"`.
- On touch and pen the popup takes the focus at opening, not the input, so the on-screen keyboard stays closed.
- A filterable menu that opens without an input warns in dev mode and names the fix.

**Changes in menus without a filter**

- Items and groups have a `hidden` input, in dropdown menu, context menu and menubar.
- The keys now also step over items with `visibility: hidden`.
- Keys that belong to an IME composition do nothing in the popup.

**Differences from Base UI, each recorded with a test**

- Items that do not match stay in the DOM with `hidden`; Base UI removes them.
- The focus returns to the trigger when closing starts; Base UI waits for the exit animation (`menu-695`, `menu-696`).
- Enter does not run a highlighted item that is not visible.
- Clear focuses the input before the app hears of the empty query (`menu-774`).
- The content of the empty text exists from the start and is only put in the page when nothing matches; Base UI creates it then (`menu-306`).
- A trigger with an empty id is an error; Base UI leaves the popup without a label (`menu-316`).

#### Does this PR introduce a breaking change?

- [ ] Yes
- [x] No (2.x `-next` libraries only)

#### Other information

**Parity:** menu 689 -> 858 of 1,086. Base UI 428 -> 597 of 791; ng-primitives 251 of 285 and 1.x 9 of 9 are unchanged. 169 traces closed.

**Weaker evidence for 44 of the 169.** Each closed trace has a code change that turns its test red (`.agents/handoff/helper29-menu-slice1-evidence.md`). For these 44, even the narrowest change tried turned more than 15 tests red, so it proves the test can fail but says little about that one trace:

- auto highlight off (25 red): `menu-181`, `199`, `201`-`207`, `212`, `412`, `419`
- auto highlight always (45): `menu-269`, `292`, `357`, `358`, `683`, `690`
- non-matching items not hidden (31): `menu-183`, `208`, `266`, `267`, `273`, `274`, `281`, `350`-`356`
- no `aria-activedescendant` (65): `menu-153`, `224`, `270`, `271`, `422`, `689`
- items not read again (36): `menu-182`, `272`, `770`
- closing not told to the filter (18): `menu-331`, `695`
- every item matches (47): `menu-289`

**Known gaps**

1. After an IME composition, a paste of the same text by mouse, or Select All and Cut from the browser's Edit menu, is ignored once if the app itself changed the query in between.
2. In an uncontrolled menu whose `valueChangeDetails` handler calls `ApplicationRef.tick()`, the old query is written back for a moment and the caret goes to the end.
3. While a render is pending, an item hidden with `[attr.hidden]` counts as reachable, and an item whose own text starts to match is stepped over until the next render.
4. If a controlling app ignores a keyboard request to open, a later opening by the app still reads as `by: 'keyboard'`. This needs an engine change (`brn-popover-closed.ts:77`, `:162`).
5. Android detection exists three times (menu, drawer, input-otp).
6. Not tried in real Firefox, Safari or with a real IME. The IME tests dispatch the events themselves.

Submenus inside a filterable menu only half work: from the input Enter opens one but the arrow keys do not, and one opened by hover can stay open when the highlight moves on. That is the next pull request. Also still open: the trigger does not pass arrow keys or typing on to the input (`menu-697`, `698`).

**Changed assertions in existing tests.** None was removed.

- `brn-menu-grace.spec.ts` (7) and `brn-menu-pointer.spec.ts` (1): the step's result has a new `key` field, so the whole-object comparisons name it.
- `brn-menu-focus-request.spec.ts` (1): the highlight now sits under `focus` in the state.
- `brn-menu-transition-table.spec.ts`: the count of event types is 35 instead of 21. New columns were added; no old cell line was removed.
- `brn-menu-errors.spec.ts`: one title also names `menu-149`; the assertion is the same.

**Explicit-state review**

`filterable-menu-6195f81a8.txt`: "explicit-state: pass". `merges-06d1df665.txt`: "explicit-state: pass".

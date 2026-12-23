helper30-engine: REPORT, hover unit (nested overlay, follow-up of root-102)

HEAD 6d8070363 on claude/helper30-engine, pushed. My tree is clean; one later commit, a review text for the joint unit, waits for its push. On main e94356ac9 (205); merges cleanly with the newest main.
GATED: statics on 7dbebda0c, all browser groups up to the menus on 7dbebda0c, the rest on eadccdb6f. Between 7dbebda0c and the head only one spec file (1d4d2bb04) and handoff files changed; that spec was rerun, and commitlint and both parity checks again on the head.

WHAT CHANGES. After the POINTER leaves a hover-opened popover, the popover waits for the pointer on a nested overlay until the close delay ends; if it arrives, both stay open. This is a change in the popover engine's own model: one state (`leaving` with `returnsTo: 'nested'`), two commands (`track-nested-return`, `stop-nested-return`), one origin (`page`) for `hover-nested`. `fix(popover)`, no API of a component changes. The exported type BrnHoverExitCommand gains two members, so an app that switches over it exhaustively gets a type error.

BASE UI 1.10.0

- The outer popup waits for its child: utils/popups/interactions/useHoverPopupInteraction.mjs:61-80.
- Focus leaving the trigger closes whatever the pointer does: useFocus.mjs:123-160 (0 ms timer). So a focus leave does not wait.
- Release by the parent and an abandoned trigger are events of our own engine. I found no direct counterpart in Base UI; they behave as on main.

THE 30 CHANGED CELLS. One rule: `open/hovering/leaving/following` -> `open/hovering/leaving/nested`, every command kept in its order, `track-nested-return` added at the end.

- rows impatient, held, patient: `hover-leave` (3)
- rows nested/impatient, nested/held, nested/patient: `hover-leave` (3)
- rows crossing/{impatient,held,patient}/trough: `hover-leave`, `hover-aim/reversed`, `hover-aim/triangle/reversed` (9)
- rows crossing/{impatient,held,patient}/triangle: the same three, `hover-aim/triangle/slow`, `timer-elapsed/hover-intent` (15)
  The exit table has the same change in 3 full-state cells. New row `leaving/nested`: every column decided.
  OBSERVABLE WITHOUT A NESTED OVERLAY, for each of the 30: nothing. Same timer and delay, same outputs, same reason. All 30 share one step, and the new command only adds a pointer listener that sends nothing unless the pointer is on a nested overlay. Pinned by brn-tooltip-plain-leave.spec.ts and brn-hover-card-plain-leave.spec.ts (one close timer, close not before the delay, exact openChangeDetails); both pass here and on main.

EXISTING ASSERTIONS CHANGED, approved by you: the cells above and 3 in brn-popover-open-mode.spec.ts. None removed, no timeout changed.

RED FIRST (the head passes all)

- hover card, red on 84ebe8223, my branch just before the unit: pointer to the page and back within the delay; pointer across a gap between the cards
- red on main e94356ac9: the return for popover, tooltip, menu and navigation menu, one new spec file each
- the listener is started and stopped exactly with the state, for every row and column: dropping the stop fails 54 checks
  Guards, not proof of the change: a return after the delay closes both and focus leaving closes both (green on 84ebe8223 too); the zero-delay difference (green on main too); the longer inner delay (not run without the change).

EVERY HOVER USER (overlay inside possible? / new state reached? / test of the return)

- hover card: yes / yes / brn-hover-card-nested.spec.ts
- tooltip: yes / yes / brn-tooltip-nested-return.spec.ts
- popover: yes / yes / brn-popover-nested-return.spec.ts, both change detection modes
- menu: yes, submenus / yes / brn-menu-nested-return.spec.ts
- submenu: yes / no, it never sends a pointer leave of its popup / not needed
- menubar: its menus are the menu above / as the menu / no test of its own; the whole group is green
- navigation menu with a popup: yes / yes / brn-navigation-menu-nested-return.spec.ts
- inline navigation menu: yes / no, bug F6, mine in the follow-up unit

PARITY unchanged, no trace closed. Differences recorded as tests:

1. The outer close delay starts at the leave, so an inner card with a longer delay closes with the outer one (brn-hover-card-nested.spec.ts, pc-23 in the parity file).
2. With a close delay of 0, a gap to the nested overlay still closes both (brn-popover-nested-return.spec.ts).
   Both go away with the follow-up unit. A popover opened by code whose pin the pointer released does not wait either (F1); that is recorded in the handoff only, without a test.

GATE

- commitlint, format, lint, typecheck, ratchet, parity (all and map), fence tests, ratchet tests, build of brain, test pages (0 files written): pass
- popover, tooltip, hover card: 32,938 of 32,939; the one failure was my new spec missing the two modes, fixed and rerun
- dialog, alert dialog, sheet, drawer 2,257; menu, context menu, menubar, navigation menu 3,128
- select in two shards 696 + 5,940; combobox in two shards 320 + 2,743 (50 + 50 and 57 + 56 files, every spec file of both)
- autocomplete, command, date picker, filter, field, form control, toast, questionnaire 13,133; helm 1,338; tools, cli, lint rules pass
- end to end: 133 passed (hover card, tooltip, popover, navigation menu, dropdown menu, menubar, context menu), on the head merged with helper37's d2024e399, so with its stricter nested card test; that throwaway merge is not pushed

REVIEW: three fresh reviews, unedited, in .agents/handoff/helper30-engine-reviews/hover-nested-review-1..3-*.txt. The last one is on the final code (421934e45): "explicit-state: changes needed. There is no blocker. One finding falls in the scope of the change (F1)." You moved F1 to the follow-up unit. After it I added only tests and handoff files.

BRANDED UNITS: the close delay is BrnMs in the new code. `ms` of `start-timer` is still a raw number: a candidate, not touched.

FOR THE OWNER: the two differences above.

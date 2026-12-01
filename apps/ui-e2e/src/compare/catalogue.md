# Popover behaviour catalogue

Each test in `compare.spec.ts` runs against four popovers: popover-next (brn), the UI SDK Angular adapter (ui),
ng-primitives (ngp) and Base UI (base). This list says where each behaviour comes from.

Sources, at the versions read:

- **Base UI** `packages/react/src/popover`, commit 315eba7. Its tests are already translated one by one in
  `libs/brain/popover-next/parity/popover-traces.md`; the ids there (`root-1`, …) are cited here.
- **ng-primitives** `packages/ng-primitives/popover/src/popover/tests`, commit e1abd567. Files: `primitive`,
  `component`, `accessible-name`, `final-focus`, `focus-restore`, `wrapper`, `reference-hidden`, plus
  `popover-arrow/tests/popover-arrow`.
- **UI SDK** vercel-labs/ui#1357 head, `packages/core/test/{popup,popover,create-popup}.test.ts` and
  `packages/angular/test/popups.test.ts`.
- **ours**: found while comparing, or from the 1.x issues.

A test only runs against a library that has the feature (the `caps` table in the spec). A missing feature is a gap,
not a failure.

| Test | Behaviour | Sources |
| --- | --- | --- |
| T01 | Click opens, a second click closes | base root "anchor clicked twice"; ngp primitive:298, component:97 |
| T02 | aria-expanded follows the state; aria-haspopup is dialog | base trigger; ngp primitive:446, 451, 530 |
| T03 | aria-controls points at the open popup | ngp primitive:535; ui popup:285 |
| T04 | Enter opens | ngp primitive:313; ui popup:56 |
| T05 | Space opens | base trigger |
| T06 | A div trigger gets a button role, a tab stop, Enter and Space | base trigger (`nativeButton={false}`); ours (1.x issue 1781) |
| N01 | A disabled trigger doesn't open and stays collapsed | ngp primitive:551, 566, component:167; base trigger |
| N20 | A second trigger takes over the open popup and anchors it | base detached-triggers "multiple triggers within Root"; ui popover:117 |
| T07 | Nothing rendered until it opens | ngp primitive:746 |
| T08 | A dialog named by its title, described by its description | base title, description; ui popups:151 |
| N18 | The dialog has an accessible name even without a title | ngp accessible-name:50; ui popover:66 |
| T09 | Focus moves into the popup on open | ngp primitive:400 |
| N04 | An autofocus field gets focus on open | ngp primitive:414 |
| T10 | Escape closes, focus returns to the trigger | ngp primitive:325, 426, focus-restore:111 |
| T11 | An outside click closes, and the click still lands | ngp primitive:340 |
| N07 | An outside click on a button leaves focus there | ngp final-focus:119, focus-restore:223; ui popup:116 |
| N08 | An outside click on empty space returns focus to the trigger | ngp focus-restore:129; ui popup:126 |
| T12 | A click inside keeps it open | base root |
| T13 | Close closes, focus returns to the trigger | base close:52; ngp focus-restore:120; ui popups:186 |
| T14 | Tabbing out of the last element closes a non-modal popup | base root focus; ui create-popup:129 |
| T15 | Shift+Tab from the first field goes back to the trigger | base root focus |
| T16 | keepMounted keeps the closed popup in the page, hidden | base portal; ngp primitive:769 |
| N05 | keepMounted keeps what was typed across close and reopen | ngp primitive:804 |
| T17 | A controlled popup asks to open but stays closed | base root:294; ui popover:105, create-popup:449 |
| N06 | Opening another popover closes this one | ngp primitive:1426 |
| N19 | Dismissal keeps working across reopens | base root:261 |
| N14 | Only a modal popup says aria-modal | ui popup:17, create-popup:364, 384 |
| T18 | Modal keeps Tab inside | ui popup:17; base root modal |
| T19 | Modal stops an outside click from reaching the page | ui popup:30 |
| N15 | Modal hides the rest of the page from keyboard and screen readers | ui create-popup:1088; base root modal |
| T20 | Modal stops the page from scrolling | ui popup:208 |
| N16 | Opening a modal popup doesn't move the page (scrollbar gutter) | ui popup:209 |
| N21 | Opening a popover on a long page doesn't scroll it | ours (found in the UI SDK comparison) |
| T21 | trap-focus keeps Tab inside but lets the page scroll | ui popup:38 |
| T22 | Centred below the trigger, sideOffset away | base positioner; ngp primitive:1064 |
| T23 | Each side places it there and says so (data-side or data-placement) | base positioner; ngp primitive:241 |
| T24 | Align start and end line up the edges | base positioner |
| T25 | Align start follows right-to-left text | base positioner:331, 350 |
| T26 | Flips above when there's no room below | base positioner |
| T27 | Shifts to stay on screen | base positioner |
| T28 | Follows the trigger when the page scrolls | base positioner:78 |
| T29 | Sets a transform origin | base positioner:301; ngp wrapper:217 |
| T30 | Marks (or closes) the popup when the trigger scrolls out of view | ngp reference-hidden:23; base positioner |
| N11 | The arrow points at the trigger and says its side | ngp arrow:10; ui popover:14; base arrow |
| N12 | Hover opens after a rest; leaving closes | ui create-popup:456; base root "hover intent" |
| N13 | A press on a hover-opened trigger keeps it open | ui create-popup:456; base root:450 |
| T31 | Escape in a nested popup closes only that one | base root nested; ngp primitive:1581 |
| N10 | Escape from a nested popup returns focus to its trigger | base root nested |
| T32 | A click in the outer popup closes only the nested one | base root nested |
| N09 | A click outside both closes the stack, focus to the first trigger | ngp focus-restore:79 |
| T33 | Waits for the exit transition before removing the popup | base root:38 (`root-1`) |
| N02 | aria-expanded turns false as soon as closing starts | ngp primitive:468 |
| N03 | Reopening during the exit transition keeps it open | ngp primitive:492, wrapper:159 |
| T34 | The enter transition starts from a starting state | base transition-state:33 |
| N17 | A tap focuses the popup itself, not a field | ui popup:104 |

Left out, because they test an API rather than something a user sees: injected state setters, `show()` promises,
ControlContainer isolation, the payload's types, server rendering from state alone, and the controller's internals.

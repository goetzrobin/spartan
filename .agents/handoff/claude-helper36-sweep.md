# Handoff: helper36, sweep of the near-done primitives

Branch `claude/helper36-sweep`, from main `fe0627fc`. Primitives: toast, drawer, scroll area, message
scroller, questionnaire, composite, command.

## State

- Gated: the last commit of this branch, as the final report to the lead names it. Main is merged up to `75fbc421`.
- No red or parked tests.

## Sort of the 53 open traces

| Primitive        | (a) plain port       | (b) behaviour change                       | (c) blocked            | (d) owner                                                                                       |
| ---------------- | -------------------- | ------------------------------------------ | ---------------------- | ----------------------------------------------------------------------------------------------- |
| Toast            | `ngtoast-113`, `114` |                                            |                        | `toast-34`, `43` to `46`, `112`, `158` to `161`, `168`, `171`, `174`, `ngtoast-74`, `75`, `111` |
| Drawer           | `drw-51`, `125`      | `drw-13`, `39` to `43`, `55`, `171`, `188` | `drw-288`              |                                                                                                 |
| Scroll area      |                      |                                            | `sa-4` to `8` (PR 148) | `sa-87`, `sa-95`, `ng-sa-1`, `ng-sa-2`                                                          |
| Message scroller | `msc-88` to `93`     | `msc-34`, `35`, `74`                       |                        |                                                                                                 |
| Questionnaire    |                      | `qst-22`                                   |                        | `qst-35`                                                                                        |
| Composite        | `cmp-148`            | `cmp-149`                                  |                        |                                                                                                 |
| Command          |                      |                                            |                        | `cmd-6`                                                                                         |

## Done on this branch

- Every trace of toast, drawer, message scroller, questionnaire, composite and command.
- Scroll area: `ng-sa-1`, `ng-sa-2`. Open: `sa-4` to `sa-8` (PR 148), `sa-87`, `sa-95` (owner).
- Shared: `BrnDialogPopup` stops composite keys inside a toolbar (`00ea6483`); `composite-next` has the marker
  `data-composite-root`.

## Queue

Nothing of this branch is left. The scroll area traces above wait for PR 148 and the owner.

## Reviews

Full texts in `helper36-reviews/`: `branch-review-1` (at `e07e62ea`) and `branch-review-2` (at `1f921efb`) read the whole
branch; `review-1` (`c4587e3d`), `review-2` (`0549abd9`) and `review-3` (`2923daef`, a fresh agent) read the drawer drag;
`review-4` reads what came after `2923daef`, `review-5` the second round on the drag (`433d4e69f` to `cee434890`),
`review-6` its fixes (`09f93f25d`), `review-7` the
cancelled swipe of the swipe area (`1a71c52bf`) and `review-8` the four drag rules the owner decided
(`50d30048c`), and `review-9` its fixes and the shared swipe reversal (`d7c0c0661`, `cc43a6941`). `review-10` reads the first
version of round 4, which was never pushed, `review-11` its rework (`5ede1171f`), and
`review-12` the fixes and the frozen threshold (`8655d681b`, `2216bd172`). Its open finding, a press on a control, is
taken up in `01ffb0841`, which `review-13` confirms together with the move to core/pure (`391e496c3`). `review-14` is a fresh agent that saw only the diff; its findings are fixed in the commit after it. `review-15` is its
second read, which found that a tap on one area ended the wait of another; every area has its own gesture since then,
which `review-16` confirms (`03c2076c1`).

## Swipe area: what still differs from Base UI

- A drawer that something else opens and closes while a swipe runs. A test needs a browser swipe with the button held,
  `api.open()` and `api.close()` between two moves, and the expected result taken from Base UI's own component, for
  which the replay has the option `ext`.
- A parent that refuses the opening of a swipe whose only move no longer holds the button. A test needs an `openChange`
  that cancels, a `pointerdown`, one `pointermove` with `buttons: 0`, and a count of the asked openings. The replay has
  the option `refuse`.
- Three fingers. A test needs a `TouchEvent` with three touches, one of them outside the area. The replay has the option
  `three`, and its mismatches have to be sorted first.

## Slider focus region (`sld-177`): known limits

The first user of `focusScope: 'registered'`. Reviews: `review-19` (a fresh agent), `review-20` (its second
read), `review-21` (its third, a pass at `2e9e9ee82`) and `review-26` (a fresh agent, on the wording of the
warning and these notes).

- An element that is registered before it is in the page, or moved later, and ends up outside the control is never heard,
  and nothing is logged.
- Elements in the shadow root of a child count through that child. Several of them cannot be told apart, so removing one
  can end the focus of another, and removing the focused one may not end its own unless the browser sends a `focusout`.
- An element that is registered inside another registered one: unregistering the outer drops the focus that the inner
  still has, if the outer was registered when the focus came in. The slider registers no nested elements.
- A focus from before hydration reaches the field only with `withEventReplay()`. Base UI also looks at the active element
  after it mounts (`useSetFieldFocused.ts:32-43`). A thumb in a `@defer` block that hydrates later is not heard before.
- With `focusRegion: 'root'` a removed thumb lets go of the focus only through the `focusout` of the browser, as on main.

## Panels that throw while they are created (collapsible, accordion, tabs)

- A view is created in a step of its own: the model lists `queue-mount` / `queue-lazy` in front of the list, the event
  `mount-due` / `lazy-due` creates it. `view: BrnViewCreation` is `absent`, `queued` or `created`; `created` also after a
  creation that threw. The rule behind it, agreed with helper31 and helper34: if one step has several
  commands that can throw, each gets a step of its own; the list only queues them.
- A handler can destroy the view while its panel is queued, and the detach event waits behind the mount. So each
  directive asks its own `DestroyRef` first.
- Reviews: `review-28` (found that leak in the first version), `review-29`, `review-30` (a pass), `review-31` (the shared type)
  and `review-32` (a pass, on the step after it).
- Open, on main too, accordion only: turning the root `keepMounted` off can take several panels away in one step. If the
  content of one throws while it is destroyed, the later ones stay, and the next open creates a second one beside each
  (`review-30`, finding 1; seen on the models, not in a browser).

## The starting style of a panel that is created

- `tab-49` failed about one time in some hundred runs: a new panel was in the page before its `data-starting-style` was
  rendered, at opacity 1. The panel now also writes `data-starting-style` in its constructor when the model says that it is
  starting (in tabs the slot of the presence around it, because the panel registers later). The constructor runs before
  the view is in the page. The binding is unchanged. Base UI has it from the first render of an entering panel too
  (`useTransitionStatus.ts:31`).
- Who had it: zoneless apps, in tabs, accordion and collapsible, for 2 to 11 ms after the click. With zone.js, change
  detection ran in the same task already, when the change came from inside the zone.
- The constructor writes it once; only the first check that gets through can take it away. So an entering panel stays at
  its starting style while a binding of its content throws, and a tab panel that is left in the same handler keeps it
  until the next check (`review-36`, a pass). Both have a test.
- Tried and taken back: the attribute as a static host attribute. Resting panels had it as well until their first check,
  so one that is open from the start faded in when its content read styles or focused itself (`review-35`).
- Tried and taken back: rendering the new view in the step that creates it. An app's effect that opened the panel then
  depended on the state of the primitive, a new tab panel was inert at first, content could not read a sibling that
  comes later, and the accordion lost changed inputs when a binding threw (`review-33`, `review-34`). Do not go back to
  it. `*-panel-content.spec.ts` holds the cases of its first version.
- Open, on main too, accordion only: when content throws while it is created for a changed `value`, `ngOnChanges` stops
  before it sends `keepMounted` and `hiddenUntilFound` that changed in the same check, and they stay old.
- Open, for the owner: a helm collapsible that is removed while closed never runs an enter TRANSITION, with zone.js and
  without. `brnClasses` (core, `brn-classes.ts:122-130`) puts `transition: none !important` on every element it styles
  first, until the next frame. The collapsible measures its new panel before that and finds no motion. Red test:
  `helper36-engine-tests/hlm-collapsible-enter-transition.spec.ts.txt` (put it in `libs/helm/collapsible-next/src/lib`);
  it is green when that one inline style is blocked. Fix it in core (only for elements that come from the server) or in
  the collapsible (measure a frame later).
- Who else could be hit, by a search for reads of transition or animation styles, not tried:
  `collapsible-next/src/lib/brn-collapsible-dom.ts:35-39` (the accordion runs it too, but the helm accordion uses a
  keyframe animation); `popover-next/src/lib/positioning/brn-float-place.ts:30` (chooses the side it is placed from);
  `field-next/src/lib/brn-field-error.ts:203` (asks for running animations). These wait for running animations through
  the time executor, and could end an ENTER wait early: `radio-group-next/src/lib/brn-radio-program.ts`,
  `select-next/src/lib/brn-select-item-indicator-program.ts`, `popover-next/src/lib/brn-popover-animations.ts`,
  `navigation-menu-next/src/lib/brn-navigation-menu-motion.ts`, `toast-next/src/lib/brn-toast-runner.ts`.
- Not tried either: the radio and select indicators create a view and leave the rendering for later
  (`radio-group-next/src/lib/brn-radio-indicator-presence.ts:48`,
  `select-next/src/lib/brn-select-item-indicator-program.ts:67`, `core/src/time/brn-indicator-presence.ts:89`), so they
  may show the same gap before their starting style.

## Gotchas

- A drag of the drawer is measured from its first move, not from the press (`baseline: 'first-move'`). A model spec that
  starts a swipe needs one move to set the baseline and a second one to move the popup.
- The container has Chromium build 1243, Playwright 1.65.1 expects 1255. Run vitest with
  `PLAYWRIGHT_BROWSERS_PATH` set to a directory outside the repo that links
  `chromium-1255` and `chromium_headless_shell-1255` to the installed builds.
- Garbage collection of plain objects is observable in the browser project over CDP
  (`HeapProfiler.collectGarbage`), with the Angular plugin on. `drw-51` uses it.
- shadcn's drain formula shrinks the room again on the resize it causes, so a scroll partway into the room ends at
  the live edge. Ported as it is.
- `msc-74` depends on the 180 ms automatic-scroll timer, as in shadcn; its port stops `setTimeout`.
- The released-room specs and `msc-37` depend on it too and hold it with `holdTimers()`. CI failed on f4b0cf281 because
  the scroll to 165 came about 212 ms after the opening on a real clock. `settle` counts frames, and "scrolls partway
  into it" needs all four of them: if it ever fails again, count its frames first. Reviews: `review-22` to `review-25`.
- `sa-95`: plain objects are collected in the browser project (`drw-51`), so its note about a detached `<div>` never
  being collected is worth a second look.

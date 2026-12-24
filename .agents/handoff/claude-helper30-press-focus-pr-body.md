## PR Checklist

Please check if your PR fulfills the following requirements:

- [x] The commit message follows our
      guidelines: https://github.com/spartan-ng/spartan/blob/main/CONTRIBUTING.md#-commit-message-guidelines
- [x] Tests for the changes have been added (for bug fixes / features)
- [ ] Docs have been added / updated (for bug fixes / features)
- [x] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

## PR Type

What kind of change does this PR introduce?

<!-- Please check the one that applies to this PR using "x". -->

- [x] Bugfix
- [ ] Feature
- [ ] Code style update (formatting, local variables)
- [ ] Refactoring (no functional changes, no api changes)
- [ ] Build related changes
- [ ] CI related changes
- [ ] Documentation content changes
- [ ] Other... Please describe:

## Which package are you modifying?

### Primitives

- [ ] accordion
- [ ] alert
- [ ] alert-dialog
- [ ] aspect-ratio
- [ ] attachment
- [ ] autocomplete
- [ ] avatar
- [ ] badge
- [ ] breadcrumb
- [ ] bubble
- [ ] button
- [ ] button-group
- [ ] calendar
- [ ] card
- [ ] carousel
- [ ] chart
- [ ] checkbox
- [ ] code-block
- [ ] collapsible
- [ ] combobox
- [ ] command
- [ ] context-menu
- [ ] data-table
- [ ] date-picker
- [x] dialog
- [ ] empty
- [ ] dropdown-menu
- [ ] field
- [ ] hover-card
- [ ] icon
- [ ] input
- [ ] input-group
- [ ] input-otp
- [ ] item
- [ ] kbd
- [ ] label
- [ ] marker
- [ ] menubar
- [ ] message
- [ ] message-scroller
- [ ] native-select
- [ ] navigation-menu
- [ ] pagination
- [x] popover
- [ ] progress
- [ ] questionnaire
- [ ] radio-group
- [ ] resizable
- [ ] scroll-area
- [ ] select
- [ ] separator
- [ ] sheet
- [ ] sidebar
- [ ] skeleton
- [ ] slider
- [ ] sonner
- [ ] spinner
- [ ] switch
- [ ] table
- [ ] tabs
- [ ] textarea
- [ ] toggle
- [ ] toggle-group
- [ ] tooltip
- [ ] trace
- [ ] typography

### Others

- [ ] trpc
- [ ] nx
- [ ] repo
- [ ] cli
- [ ] mcp

## What is the current behavior?

A press outside closes a popover with `outsidePress="sloppy"` on `pointerdown`. With zone.js the focus then goes to the
trigger before the browser's own `mousedown`, which takes it away again: it ends on the body. Order measured on main:
`pointerdown`, focus on the trigger, `mousedown`, focus on the body.

## What is the new behavior?

Visible changes against main (only apps that set `outsidePress` to `sloppy` see them; no library component closes on the
press by default):

- With zone.js, after a press on plain text the focus is on the trigger.
- Without zone.js, both as in Base UI 1.10.0: a short click on a label leaves the focus on its field, and a press on text
  inside a `tabindex="-1"` container leaves it on the container. On main the trigger takes it.

How it works:

- The return after such a press waits for the next frame. It is held by the root service `BrnPopoverOwedFocus`, whose
  state is a model of its own, so it also happens when the popover is removed at once, as the dialog service does.
  Where the focus goes is looked up at that frame.
- The event `outside-press` has a required `moment`: `focus-to-come` or `focus-settled` (whether the browser's own focus
  move of this press is still to come).
- A custom `finalFocus` after such a press has a command of its own, `focus-final-after-press`, and always moves the
  focus, as Base UI.
- An opening withdraws a return that is still owed with the command `withdraw-owed-focus`, directly before `enter-tree`.

Table: new column `outside-press/focus-to-come` (90 outcomes). 61 existing cells gain `withdraw-owed-focus` and nothing
else, listed before and after in `.agents/handoff/helper30-withdraw-owed-focus-cells.md`. Three more expected lists gain
it the same way (the table's `REOPEN`, open-mode spec twice, root-cases spec once). No other existing assertion changed;
19 set-up places got the new required field.

Known limits:

- A pen that the browser treats like a finger, and a `touchend` whose `mousedown` comes later than one frame: the focus is
  lost, as on main.
- A service dialog without its own `finalFocus` counts as one with a custom target: a tap on a label that closes it gives
  the focus to the opener.
- Focus in a popup nested in the closing one, while the page prevents the `mousedown`: not returned.
- An overlay that the app opens between the press and the frame remembers the body.
- Not tested: Safari, Firefox, iOS, Android.

## Does this PR introduce a breaking change?

- [ ] Yes
- [x] No

The two visible changes above are in the `-next` libraries.

## Other information

**Explicit-state review.** Reviews 1 to 3 said "changes needed"; what was found is fixed or listed above. Review 4, a fresh
agent with only the diff of the last two code commits: "explicit-state: pass. Nothing in the two commits (7b16f975f,
efab92dd1) must change", with three optional notes. Unedited texts:
`.agents/handoff/helper30-engine-reviews/press-focus-review-1` to `-4`.

**Known e2e failure, not caused here.** `dropdown-menu-next.spec.ts:208` (a submenu is beside its trigger from the first
frame) fails in the author's container (Chrome 158) on main as well: 49 of 80 runs on 987b72e4d, 52 of 80 on 5b9714a07.
CI passes it.

`context-menu-next.spec.ts:48` (a second right click moves the open menu) failed once in the author's gate by 1.53 px. The
test reads the top edge while the menu still slides in; recorded frames show the same positions on main and here.

Parity: no trace is touched.

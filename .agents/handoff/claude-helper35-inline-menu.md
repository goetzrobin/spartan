# Handoff: an open inline navigation menu, as in Base UI (helper35)

Branch `claude/helper35-inline-menu`. It stands on `claude/helper35-tab-on-press-focus`: the Tab unit
(`claude/helper35-tab-out`) merged with helper30's press-focus unit (`5c4256519`). Land those two first.

## What it does

- The behavior of a library declares `refusesClose()`, the close reasons it does not take. The model decides it as the
  last step (`model/brn-popover-refuses-close.ts`): such a close ends where a close that the app cancels ends, and the app
  is not asked. Exempt: `owner-close`, and a close that cannot be cancelled.
- The menu without a popup refuses trigger-press, trigger-hover, trigger-focus, escape-key, outside-press and focus-out.
  Not `none`: a removed trigger or removed content closes with that reason.
- An overlay that does not take Escape is skipped, and the next one below is asked. `closeOnEscape: false` still keeps the
  key.
- Tab goes from the panel to the next trigger, and from there past the open panel and out of the menu, which stays open.
  Without a popup there is no guard, so the trigger puts the focus on the last element of the panel and lets the browser
  do its own Tab from there. A popover that holds the menu then sees its last element left, as before.
- Tab from the last link reaches a plain button after it (a fault of main too).
- Tab from an open trigger reaches a button in a panel that has no link.

## Changed assertions, for the pull request text

Upstream lines are in `packages/react/src/navigation-menu/root/NavigationMenuRoot.test.tsx` of Base UI 1.10.0.

| Test   | Before                                           | Now                                                    | Upstream     |
| ------ | ------------------------------------------------ | ------------------------------------------------------ | ------------ |
| nav-94 | the second press on the nested trigger closes it | the second press keeps its content open                | `:3220`      |
| nav-96 | the press on the open falsy item closes it       | the press keeps it open and reports no value           | `:3290`      |
| nav-90 | closed once the close delay is over              | still open after four times the close delay            | `:3096-3101` |
| nav-81 | one pointer jump onto the second trigger         | the same and one more move on it, assertions unchanged | `:2782-2784` |

A single jump of the pointer onto the second trigger, with no move after it, does not open it (nav-81): the list ignores
the pointer until the move that leaves the safe area, and no layout change follows that makes the browser look again.

## Known limit: Tab out does not close the menu

Decided by the lead. Base UI closes an outermost inline menu when its trigger guard hands the focus to an element
outside (`navigation-menu/trigger/NavigationMenuTrigger.tsx:404-406`, reason `focusOut`). Ours stays open. Pinned by
"differs from Base UI (NavigationMenuTrigger.tsx:404-406): Tab out of the menu keeps it open". No trace is closed for it.

### Proposal for the engine, for helper30

- Why the engine cannot say it today: `focus-out` is one reason for two facts, the focus left for any cause and a Tab went
  past the end. An inline menu refuses the first and takes the second. `owner-close` is not refused, but it reports
  another reason, so the event would not be true.
- Event: `{ type: 'tabbed-out' }`, sent by the navigation menu to its own popover, only for the outermost inline menu, when
  the focus arrived outside the menu after a Tab that began in it. The directive that sees both, the key and the focus
  that leaves, is the menu root. It moves no focus: the browser already did.
- Model: while open, a close request with the reason `focus-out` and no focus command. `brnCloseTaken` exempts this event as
  it exempts `owner-close`. In every other state it changes nothing. One new column in the transition table, and the
  property test "asks for no close with a reason that is not taken" gets this one exemption by event type.
- A popover around the menu is not asked by it. Its own guard sees the same Tab.
- Red test, in the `Root` fixture of `brn-navigation-menu-inline-interactions.spec.ts`; it replaces the pinned limit:

```ts
it('Tab out of the outermost inline menu closes it with the reason focus-out', async () => {
	await start(Root);
	get('button').focus();
	await key('{Tab}');
	expect(document.activeElement?.getAttribute('data-testid')).toBe('after');
	expect(find('content')).toBeNull();
	expect(reasons).toEqual(['focus-out']);
});
```

`reasons` collects `(openChangeDetails)` of the menu, which the fixture does not bind yet. Next to it: a `focus()` by the
app from the button to `after` keeps the menu open, and a nested inline menu stays open on the same Tab.

## Review 26

`helper35-reviews/review-26-inline-menu.txt`, of `c909a1b80`: "explicit-state: changes needed", three blockers. After it:

- 1 (Tab trap), 5, 6, 7, 8, 9: fixed, with tests except for 8's exact shape in a nested menu (the fixture's panel starts
  with a button that is not rendered). 9 also got a migration row, `inline-stays-open`.
- 2, 3, 4: the close on Tab out was withdrawn, and with it all three. The lead's conditions name "Tab leaving" as a way
  to close; Base UI has it in the trigger's guard, without an upstream test for an outermost inline menu. It needs an
  engine event with the reason `focus-out`. **For the lead to decide.**
- 10 (Escape is routed from `refusesClose` in the runner): not changed, a note.

The fixes have had no fresh review yet.

## Checks

- navigation-menu-next 448 of 448. Overlay tree, behavior and transition table specs (29,407 tests, run in node) passed
  before these fixes, which do not touch popover-next beyond one export line.
- Not run: the full gate, Playwright, a mutation of the new Tab tests.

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
- Tab goes from the open trigger into the panel, from its end to the element after the trigger, and past the open panel
  out of the menu, which stays open. Shift+Tab goes the same way back. `model/brn-navigation-menu-inline-tab.ts` holds
  whether Tab passed the panel; `BrnNavigationMenuInlineTab` on the menu root sends the events. A passed panel is `inert`
  until the focus is back on its trigger or out of the menu.
- Difference from Base UI, on purpose: Base UI makes the panel inert on every focus that leaves it
  (`NavigationMenuViewport.tsx:103-116`), which also takes the pointer from an open panel. Written in the traces.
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

## Reviews

`helper35-reviews/review-26-inline-menu.txt`, of `c909a1b80`: "explicit-state: changes needed", three blockers. 1, 5, 6, 7,
8 and 9 are fixed. 2, 3 and 4 went with the close on Tab out, which was withdrawn (see the known limit).

`helper35-reviews/review-27-inline-menu-second.txt`, of `a0e853dd3`: "explicit-state: changes needed", two blockers:

- 1 (Shift+Tab dead on a hovered trigger), 2 (Tab went round for ever past a list link or a button before the viewport),
  3, 4, 6, 7: fixed by the model above, which replaces the focus trick in the trigger. Each has a test.
- 5 (a button before the first link of a panel is skipped): fixed for the inline menu. A menu with a popup still skips it,
  as on main.
- 8 (inline worked out in three places): two are left, the root's `refusesClose` and the viewport's own.
- 9: `brnNavigationMenuRefusesClose` has a model spec, and a press on a closed trigger with a falsy value is tested again.

## Checks

- navigation-menu-next: 487 of 487, and the one test added after that run passes with its file (25 of 25).
- Mutations of the Tab handling, each fails at least one browser test: no `inert` on the viewport (5), no `panel-passed`
  (5), no `panel-reentered` (1), no `focus-left-menu` (2), no `owner-focused` (1), Shift+Tab ignored (1), an element after
  the panel counted as before it (1).
- Not run: the full gate, Playwright. No fresh review of this state yet.

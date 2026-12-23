# Handoff: claude/helper32-select-traces

Branch from main `482e2bdd0`. Open select traces, easiest first. The trigger unit and pull request 263 are on hold by the
owner; their handoff is on `claude/helper32-trigger-hold`.

Last fully gated sha: none. No fresh review yet. No deliberate breaks beyond the red runs named below.

## Done

- `ngsel-28`, keys of a text field in the popup stay in the field (the owner's choice, as ng-primitives, different from
  Base UI `useTypeahead.ts:112`). The popup tells the model where the key was pressed (`text-field`), and the model
  ignores every key but Tab. Escape still closes. A text field is what `brnIsTextField` in brain/core says: inputs one types
  in or that need arrow keys, textarea, native select, editable elements, also in an open shadow root. The questionnaire
  used the same check; it uses the shared one now, and `type="image"` no longer counts as a text field there.
  Six tests were red before the change. The select table (3 new columns), the text field specs and the
  questionnaire suite pass.

- Outside press as Base UI: the select closes on the press (`brnSloppyOutsidePress`, new in popover-next) and stays open for
  elements added while it is open. sel-424, 425, 503, 592 to 594, 596 to 602. Two migration rows. One listing changed:
  `brn-popover-library-policies.server.spec.ts` names the new policy for the select. The helper `press` of
  `brn-select-root-value.spec.ts` sends a whole press now, as upstream does; its assertions are the same. In a modal select
  the page gets the `mouseup` after the press that closed it, but not the click.
  sel-588 is half done: the engine does not keep a composition pending for 5 ms after its end.
- openChangeComplete and unmounting by action: sel-172 to 175, 177 to 182, 442, 451 to 456, 458. Tests only, no code change.
- sel-354, 554, 559, selng-1, nglb-16, ngsel-26, 27, 159. Tests only.
- The whole select suite passed after the outside press change, except sel-256, whose helper was then fixed and passes.

- sel-125: arrow keys, Home and End pressed in a popup inside a toolbar (a `composite-next` root) no longer reach the
  toolbar. It was a bug; the fix is the check the dialog and drawer popups already use (`brnCompositeRootReads`).
- sel-369: a part outside `brnSelect` throws an error that names the part and the fix (`injectBrnSelectStore`). Before, it was
  Angular's injector error.
- sel-349, 350 (popup aligned with the trigger). Tests only.
- Breaks run for these four: key not stopped, hover scrolls, popup never grows, missing root not checked. Each fails its test.
- All `brn-*` specs of select pass in one run after this (101 files, 771 tests).

## Open questions for the lead

- Engine: the event `item-press` of the popover does not say how the item was pressed. sel-157, 161, 521 and 581 wait for it.
  Six libraries send that event.
- sel-176 (React transitions) and sel-450 (React commits): menu, dialog and combobox list them as react-only.

## Not run

Full gate, Playwright, ratchet, build. The transition table did not change with sel-125 to 369 and was not run again.

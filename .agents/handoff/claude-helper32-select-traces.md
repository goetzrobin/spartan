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

## Not run

Full gate, Playwright, ratchet, build, the select suite as a whole.

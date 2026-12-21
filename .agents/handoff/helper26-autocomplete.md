# Handoff: autocomplete-next (branch `claude/helper26-autocomplete`)

## Scope

The rewrite of the autocomplete primitive on the explicit-state architecture:

- `libs/brain/autocomplete-next` (model, directives, specs, transition table)
- `libs/helm/autocomplete-next`
- its stories, test pages and e2e spec
- the parity notes in `libs/brain/autocomplete/parity`

It also includes two small event readers in `libs/brain/core/src/helpers` that the autocomplete directives use: `brnClosestLinkHref` and `brnTypedInput`.

This branch touches no file in `combobox-next`. That library belongs to the combobox work, and the branch takes `main`'s version of it.

## Shas

- **Last fully gated sha:** `4563d276`, on top of `main` `f7bdabbf`. The full check list ran on `7b393978`. The only change from `7b393978` to `4563d276` is a test template rewritten for lint, and lint, format check and commitlint were rerun on `4563d276`.
  - `pnpm run lint`, `pnpm nx format:check --base=origin/main`, `pnpm typecheck`, `pnpm nx build brain --skip-nx-cache`, `pnpm ratchet`, `pnpm parity --all --check`, `pnpm parity --map --check` and `pnpm exec commitlint --from origin/main --to HEAD`: all exit 0.
  - `node --test 'tools/fence/__tests__/*.test.mjs'`, `node --test 'tools/ratchet/__tests__/*.test.mjs'`, `pnpm exec vitest run --config tools/eslint-rules/vitest.config.mts` and `pnpm nx test tools`: all exit 0.
  - `pnpm exec vitest run -c libs/brain/vite.config.mts libs/brain/autocomplete-next libs/brain/combobox-next libs/brain/form-control-next libs/brain/core`: 6373 passed.
  - `node tools/verify/verify.mjs autocomplete-next --build`: 28 passed.
- **Head sha:** the commit that adds this file, directly on top of `4563d276`, with no code change.

Parity (autocomplete): Base UI 89/112, 1.x 21/21, own traces 17/17.

## Done

- **Model.** The model in `src/lib/model` has:
  - tagged state kinds `closed | open | closing | destroyed`;
  - a pure `update`;
  - a transition table with an outcome for every row × column pair (`brn-autocomplete-table-*.test.ts`).
- **Highlight origin.** It lives on the item variant of a local highlight type, `BrnAutocompleteHighlight<Key> = none | item & { origin: 'auto' | 'user' }`. A cleared highlight cannot keep a stale origin.
- **Items that reorder or requery while highlighted.** These are tracked in `reindex: settled | reordering | requeried`.
  - When the reindex goes from settled to not settled, the model emits an `await-list-render` command.
  - The store answers it from `afterNextRender` with `items-ordered {order}`. The list's MutationObserver sends that same event.
  - Any order observation settles the reindex.
- **Report reason.** It is carried on the settle step as `movedBy: 'user' | 'list'`.
- **Keyboard pick.** It is held in the model as `pick: { kind: 'clicking', key, cause }`.
  - An Enter pick returns `{ kind: 'press-highlighted', key }`, and the directive clicks that item.
  - The item's click closes with `{ kind: 'close', reason: 'item-press' }`, using the keydown as cause.
- **Request shape.** It follows `main`'s combobox: `BrnComboboxStepRequest` and `BrnComboboxStepResult`.
- **`autoHighlight`.** It uses the shared `brnComboboxAutoHighlightInput` transform. A bare attribute or `"true"` means on, `"false"` means off, and `"always"` stays.
- **Mutation proof.** Each ported test was shown once to fail when its behaviour is removed. The traces file names the mutations.

## Unfinished, with the next concrete step

1. **`inline`** (approved design below; traces ac-39, ac-41, ac-42, plus ac-75 together with the hidden input).
   - Next step: add the `inline` kind to `BrnAutocompleteState` in `model/brn-autocomplete-model.ts`, then add the rows and columns to the transition table before any directive change.
2. **Hidden input** (approved design below).
   - Next step: first check whether moving `name` off the visible input when it sits inside the popup changes any behaviour a 1.x user can see. If it does, write the migration row first.
3. **Dialog composition around an inline list** (Base UI `AriaCombobox.tsx` around lines 369, 1013 and 1094).
   - Do not build it and do not record a difference. Find its trace ids and give them to the owner.

## Red tests

None at the gated sha.

## Open review notes

From the last fresh explicit-state review of the whole diff, verdict "changes needed":

1. **Should fix: press cause.**
   - The item directive asks the model for `pressCause(this)`, the stored Enter keydown, and sends it as `item-pressed.cause` and as the popover's `item-press` cause.
   - The reviewer wants the model to put the stored cause in the close result instead, so the directive sends the click it observed.
   - This is the owner's earlier decision ("the key press is the real cause"), and `main`'s combobox does exactly the same. Changing it means changing the shared combobox request type, which belongs to the combobox work.
2. **Note: the item click is a request, not a runner command.** It is the `press-highlighted` request, executed by the input and list directives through `brnComboboxPressHighlighted`.
3. **Note: two producers of `items-ordered`.** One is the list's MutationObserver, the other the render answer.
   - This was decided on purpose: one event, two true observers. It is safe only because every observation settles the reindex.
   - A model spec covers the case where the observer answers first (`brn-autocomplete-render-answer.spec.ts`).
4. **Note: overlapping vocabulary.** `BrnAutocompleteMovedBy` (`user | list`) overlaps `BrnAutocompleteHighlightOrigin` (`auto | user`). Also, `BRN_AUTOCOMPLETE_LIST_SETTLE` has `cause: 'list'` but `movedBy: 'user'`. A rename is cheap if wanted.
5. **Earlier notes 4 and 5:**
   - Note 4 (`press-highlighted` without its key) is resolved by `main`'s request shape.
   - Note 5 is the press-cause finding above.

The private one-line `openModality` in `brn-autocomplete-store.ts` copies the private `modalityOf` in the combobox store. It is a candidate for a shared helper, which the combobox work would own.

## Decisions given, with wording

- **Render field dropped.** A `render: 'awaiting' | 'none'` field on the reindex states was dropped because its `none` value was never stored: "a representable-but-unreachable state". Instead, `await-list-render` is emitted when the reindex goes from settled to not settled. The command names no answer.
- **One event for the DOM order.** The render answer and the observer both send `items-ordered`. There is no separate `list-rendered` event.
- **The key press is the cause** of both sends for a keyboard pick.
- **`inline` is its own state kind**, not `open` with a flag. The owner's words: "explicit over implicit".
- **Hidden input.** It is rendered by the root (`brn-autocomplete-inputs`), as Base UI's root renders its hidden input. Users do not place it. It is not a new public part.
- **Dialog composition around an inline list:** not built, no difference recorded. Its trace ids go to the owner.

## Design: `inline` (approved)

- **Upstream:** Base UI v1.10.0 `AriaCombobox.tsx`. An inline list is permanently expanded (`expanded = open || inline`, around line 1351). Dismiss is off while inline (around line 1403). Blur keeps the highlight only for `autoHighlight: 'always'` (around lines 1107-1116).
- **State:** a new kind `{ kind: 'inline'; highlight; modality; pick; reindex; focus: 'inside' | 'outside' } & BrnAutocompleteBase`. There is no `opening`.
  - The context gains `inline: boolean`, from an input with a boolean transform. Not set means false.
  - The first state is chosen at construction from the input, so a component created inline never passes through `closed`.
- **Events:**
  - **New, sent by the root:** `inline-changed {inline}`.
    - closed, open and closing go to inline, keeping value, entries and highlight-or-none; pick none; reindex settled.
    - inline goes to closed.
  - **New, sent by the input:** `input-focused` and `input-blurred`.
    - In the inline row, blur clears the highlight unless `autoHighlight` is `always` (ac-39, ac-42), and focus sets `focus: 'inside'` (ac-41).
    - In every other row they are explicit no-ops.
  - **In the inline row, the list and input events behave as in `open`:** value-changed, value-refused, input-edited, composition-ended, key-pressed, item-hovered, items-left, item-pressed, item-link-pressed, list-enter-pressed, item-added, item-changed, item-removed, items-ordered, matching-changed, clear-pressed, mode-changed, read-only-changed, input-registered.
  - **Escape and `aria-haspopup`:** port what the upstream tests assert, and cite file:line.
  - **Explicit no-ops in the inline row:** popup-opened, popup-closed, popup-hidden, trigger-pressed, input-pressed.
- **Results:** the inline steps use a narrowed result type, so they can never request open, close or an item-press close.
- **Popover engine:** not touched.
  - While inline, the portal does not stamp its template and no open is ever requested.
  - If ids would need the engine, stop and ask.
- **Table cost:**
  - About 11 new rows: inline, highlighted, hovered, typing, queried, completing, picking-awaiting-submit, awaiting-submit, reordering, requeried, blurred. At roughly 79 columns, that is about 870 cells.
  - Plus 4 new columns (inline-changed on and off, input-focused, input-blurred) across all rows, about 116 cells.
  - New table files: `brn-autocomplete-table-inline.test.ts` and `brn-autocomplete-table-inline-pick.test.ts`.
- **Traces:** closes ac-39, ac-41 and ac-42. ac-75 closes with the hidden input.

## Design: `brn-autocomplete-inputs` (approved)

- **Upstream:** Base UI `AriaCombobox.tsx` around lines 1587-1712.
  - Autocomplete is selection mode `none`.
  - The root always renders one hidden input.
  - When the input sits outside the popup, or inline, the visible input carries `name` and the hidden input has none.
  - When the input sits inside the popup and the list is not inline, the hidden input carries `name` and the input value, and browser autofill on it sets the input value.
- **Shape:** a root-rendered `brn-autocomplete-inputs` element in autocomplete-next. It is not a part users place. All its values are derived, so it adds no new state:
  - `name` is `control.name()` when the input is inside the popup and not inline, otherwise null;
  - `value` is the model's input value;
  - `id` is `<controlId>-hidden-input` when it has no name.
- **Styling:** it imports `BRN_VISUALLY_HIDDEN_INPUT` from form-control-next. Write no second copy of anything the combobox work owns.
- **Events:** true events `hidden-input-autofilled {value, cause}` and `hidden-input-focused`, each with its own table column.
  - Autofill is ignored when the visible input owns the value, and when the control is read-only or disabled.
- **Traces:**
  - closes ac-74, ac-78, ac-109, ac-110 and ac-111;
  - ac-22 and ac-27 close with ac-111;
  - ac-28 gets its full port, and its recorded difference is removed;
  - ac-75 goes with `inline`.

## Queue, in order

1. `inline`
2. the hidden input (`brn-autocomplete-inputs`)
3. the dialog-composition trace ids, handed to the owner

## Gotchas

- **Out-of-memory kills:** the pre-push hook runs `pnpm typecheck`. Pushing while a long check run (lint, the vitest set, e2e) is going can run out of memory and kill a process. That once killed `helm:lint` mid-run, and once failed a push. Run the checks in series, and push only after they finish.
- **One browser run at a time:** never run two vitest or Playwright runs at once.
- **Browser binaries in the container:** the Playwright version in the repo wants a newer chromium headless shell and ffmpeg (`ffmpeg-1013`) than some containers ship. In such a container, link the installed versions under the browsers directory, outside the repo. Do not commit anything for it.
- **Parity after a merge:** run `pnpm parity --all --update` and `pnpm parity --map`, then commit `PARITY.md`. Taking either side of a `PARITY.md` conflict can bring back a stale autocomplete row, and `pnpm parity --map --check` then fails.
- **CLI templates from the commit hook:** when helm files change, the commit hook regenerates the CLI templates. Keep that regeneration out of autocomplete commits.
- **Table cell format:** cells are `state | result | commands`. The fixture prints the reindex as `reordering@N` or `requeried@N`, and an automatic highlight origin as `~auto`.

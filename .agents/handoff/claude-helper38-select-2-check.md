# Handoff: the health check `Select 2.0` (helper38, branch `claude/helper38-select-2-check`)

Built on `claude/helper38-select-next-target` (pull request 206), so it goes in after it.

## What it does

- `healthcheck/healthchecks/select-2.ts` reports the 28 rows of the select map that 2.0 code cannot have: 8 on the root,
  15 parts or attributes, 5 imports of the brain package. It runs on brain 2.0 and skips helm copies.
- Report only, no fix. Each finding goes away when the code is changed.
- The type of a finding takes only a listed row, as in `Tooltip 2.0`.
- The 10 rows that look the same in 1.x and in 2.0, and the 19 notices, are no finding. The list is in the design in
  `claude-helper38-select-next-target.md`.

## What it finds

- In the select code of 2.0 in this repository (181 files): nothing. In the one of 1.x (130 files): 46 findings, 12 rows.
- In Lessify/localess at `3994da77`: 38 findings in 13 files outside the helm copies (`itemToString` 17, value templates
  9, placeholders 8, `showScroll` 4). In tierklinik-dobersberg/rosterd, read only: 10 findings in 6 files, all
  `itemToString`.

## Before it can go in

Four fence tests are red on this branch, all on purpose:

1. `sources.test.mjs`, "builds no message at runtime except the listed ones": the list `DYNAMIC` has no entry for
   `select-2.ts describeFinding(rows, file, finding)`. Only the owner can allow it, and the lead adds it.
2. `migration-findings.test.mjs`, new here, checks the message of each of the 28 rows. Three rows break the grammar, and the
   map belongs to helper32:
   - `scroll-up` and `scroll-down`: the note is only "Renamed.", so the message has no reason.
   - `helm-values-content`: the step names another row (`values-template`).

## Open

- It reads `.ts` and `.html` files, so `--brn-select-width` in a style sheet is not found.
- `<ng-template brnPopoverContent [context]>` around a 1.x brain content is found by its content only.
- `Popover 2.0` can report the same input again where an element has both `brnPopover` and `brnSelect`.
- `Brain Select` names value templates and placeholders too, for a file it leaves to a person.

## For pull request 206: the confirmation of its last fixes (8be70462a), unedited

Kept here so that the head of that pull request did not change again. Its two optional notes are open.

```text
# Confirmation of the fixes after the fourth review

**Verdict: approve.** At 8be70462a, MEDIUM 1 and LOW 1 to 4 are closed. MEDIUM 2 is closed as you chose: the elements are named, not converted. I found nothing that blocks. Every changed sentence is true against select-next. For the value and placeholder parts, I ran the code each piece of advice leads to: it converts, does not give the finding again, and compiles with strict templates.

| Finding | Closed? | Changed sentence true? | Same finding again? |
|---|---|---|---|
| MEDIUM 1, `hlmSelectValuesContent` | Yes | Yes: it "has no style now", and `class="flex gap-2"` matches the map row | No |
| MEDIUM 2, the two elements | Yes, by the chosen route | Yes: 2.0 has neither element, and the advice fits plain text (note 1) | No; see below |
| LOW 1, content also shows with no value | Yes | Yes: value content always renders; the value is null in a single select and `[]` in a multiple one | No, tried for both |
| LOW 2, placeholder attribute | Yes | Yes: it now says to remove the element and put its text on the existing value | No (rare exception in note 2) |
| LOW 3, `hlmSelectValue` | Yes | Yes: it now has the simple replacement from the map row | No |
| LOW 4, wording not tested | Yes | n/a | n/a |

**MEDIUM 2:** the converter still changes the rest and keeps the two elements, and both then give NG8001 in the build. A user who accepts the fix without reading the text still gets that build error. The health check stays quiet afterwards, but the error names the element. The advice is in the block that appears once per run, in the first finding only, like the other general changes.

**LOW 4:** by reading, the new ordered list of phrases covers the four message changes that survived last time, and the new `<span hlmSelectPlaceholder/>` case covers the `/` in the lookahead. I did not re-run the mutations. The old regular expression was replaced by a stricter check, so nothing was weakened.

**LOW 5** stays, as agreed.

## Optional notes, all LOW
1. **Placeholder with markup.** "Put its text in `placeholder`" drops an icon, and our own docs example (`select--placeholder.preview.ts`) has one. The map row sends markup into the content of the value instead. The message could add "one with markup goes into the `@else` of the value".
2. **Placeholder on both the root and the value.** `<hlm-select placeholder="Pick">` with `<hlm-select-value placeholder="Pick" />` is still left to a person. A user gets there by following the advice on an early select that also has a root placeholder. "A placeholder without a value" does not describe that case. The converter rule is older than this commit, and the case is rare.

## What I ran
One vitest run, in my own worktree at 8be70462a:
- `brn-select`: 93 of 93 pass. That is 92 of the repo's own tests, including the strict compile test, plus my temporary probe with 8 templates.

Outside vitest:
- The message grammar test: 8 of 8 pass.
- `prettier --check` on the two changed files: clean.

## What I only read
- The runtime behaviour, the map rows and the test changes.

## What I did not check
- Rendering in a browser.
- The full CLI suite, lint, typecheck and build.
- The content of the docs commit 28a0c912d on top. It only adds a handoff file.

My worktree, its symlink and the probe are removed. I changed nothing in the main checkout.
```

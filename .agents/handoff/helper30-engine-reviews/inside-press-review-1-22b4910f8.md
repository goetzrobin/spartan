explicit-state: pass

Nothing must change before this goes in. I found no blocker and no behaviour bug. There is one "should fix" (a copied model, which is not one of the seven checklist items) and four notes. I read the code only. No tests, no typecheck, no ratchet run, so item 7 covers the diff and not the counts.

Paths are under `libs/brain/popover-next/src/lib/` unless they start with `libs/`.

## Findings

**1. Should fix: a third copy of the same registration list. From this commit.**

- **Where:** `model/brn-popover-insides.ts:24-53`
- **What:** `registered`, `stateOf` and `nextBrnInsides` do the same as `model/brn-popover-hover-areas.ts` and `libs/brain/core/pure/src/registrations.ts`: a none/non-empty list, append, remove by identity. All three are generic over the item. Before this commit the insides used `nextBrnHoverAreas`, so the commit adds a copy.
- **Rule:** AGENTS.md says "Pure code two models need goes there [core/pure], not into a copy per model."
- **Failure scenario:** nothing is wrong today. A later fix to one list, such as how a double registration is removed, would miss the other two.
- **Proposal:** keep `BrnInside`, `BrnInsideDuring` and `brnInsidesDuring`, and hold `BrnInside<HTMLElement>` items in one of the existing generic models. History matters here: e09c39369 moved the insides off `core/pure` registrations on purpose, because of that model's outside-event contract. Going back to `nextBrnHoverAreas<BrnInside<…>>` avoids that problem. Otherwise, share only the pure list helpers.

**2. Note: a real mouse press on a focusable child of a `'press'` element still closes the popover, and no test shows it. From this commit.**

- **Where:** `overlay-tree/brn-overlay-focus-out.ts:32`, `brn-popover-inside.spec.ts:171` and `:187`
- **Scenario:**
  - Focus is in the popup and the user clicks the "Chip" button, which does not prevent mousedown.
  - The outside press is exempt, but the browser moves focus on mousedown.
  - `brnFocusLeft` reads only `elements()`, so the popover closes with `focus-out`.
- **Why it is only a note:** this matches what the option says, and the event is true. But the real-press and real-tap tests use only the button that calls `preventDefault()`, and the focus test calls `.focus()`. A caller could read "stays open on a press" as covering any chip.
- **Proposal:** add one test with a real click on `chip` that expects `close:focus-out`.

**3. Note: overlapping registrations are not pinned by a test. From this commit.**

- **Where:** `overlay-tree/brn-overlay-press.ts:47-50`, `model/brn-popover-insides.ts:55-60`
- **Scenario:** a chips element registered as `'press'` sits inside an element registered as `'press-and-focus'`. The combobox input group at `libs/brain/combobox-next/src/lib/brn-combobox-input-area.ts:31` is such an outer element. Focus moving to a chip then counts as inside through the outer element, so the popover stays open and the inner `'press'` has no effect on focus.
- **Assessment:** "the wider one wins" is a sensible result, but it is implicit. The outer registration already behaved this way before this commit.
- **Guess:** this may matter when chips inside an input group are wired up for cbx-29.

**4. Note: the parity text is out of date. Made stale by this commit.**

- **Where:** `libs/brain/combobox/parity/combobox-traces.md:71, 83, 85, 87, 130`
- **What:** these rows still say "Blocked (engine) … Needs an inside-for-press-only registration", which now exists. They are still gaps, because no production code registers with `'press'` yet, but the blocking reason is no longer true.

**5. Note: `registerInside` now needs a second argument. From this commit.**

- **Where:** `brn-popover-registry.ts:171`
- **What:** `popover.parts.registerInside(el)` no longer compiles for outside callers. The only production caller in the repo, the combobox input group, is updated. A required argument is the right explicit form; just mention it in the PR body.

## Checked and found sound

- **Press paths:** pointerdown, mousedown/tap, click, touch drag/lift and release all go through `brnClickedOutside` or `brnReleasedWithin`. Both use the new check, and both include nested overlays.
- **Focus-out, branch and hover code:** these still read `elements()` only, so `'press'` does not leak into them.
- **Removal by registration object:** this fixes an older fault where undoing one of two registrations of the same element dropped both.
- **Initialisation:** the eager spread of `brnInsideElements(this.parts, this.anchor)` in `brn-popover.ts` is safe, because both fields are initialised earlier.

## Checklist

1. Stored state outside the model: none found. The new state lives in the `brnProgram` at `brn-popover-insides.ts`; the unregister closure holds only a constant.
2. Re-derived modes: none found. `during` is an explicit field, and `takesPressAsInside` (`brn-overlay-press.ts:47`) is a membership test over two lists.
3. Untrue events: none found. `inside-added` and `inside-removed` are sent only by `BrnPopoverInsides`, when they happen. `BrnInsidesOutsideEvent` is declared as `never`.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. All four state and event pairs have a row in `model/brn-popover-insides.spec.ts`; there is no `default:` and no optional state field.
6. Coordination outside a model: none found. The commit only widens the existing "inside the family" test in the overlay tree and adds no new decision across instances.
7. Ratchet: none found in the diff. No baseline, allowlist, lint config or `eslint-disable` change, and no weakened test. The touch helper only moved to the shared test file.

# Handoff: slider-next (branch `claude/helper31-slider`)

Started from `main` `99c9b30c`. Files: `libs/brain/slider-next`, `libs/helm/slider-next`, its parity notes, `PARITY.md` by the tool.

## The 27 traces that were open

- **Real tests (3):** `sld-87`, `sld-88`, `sld-170`.
- **Recorded differences as tests (19)**, in `brn-slider-differences.ng-primitives.spec.ts`: no `dragStart` / `dragEnd` outputs (`ngsld-81`, `82`, `86` to `90`, `92`, `164`, `166`, `167`), no focus origin (`ngsld-52`, `137`, `174`), no `focusThumb()` (`ngsld-161`, `163`), no `data-press` (`ngsld-162`), value text by position (`ng-sld-6`), no tick part (`ng-sld-11`).
- **Built as options, off by default (3):** `ng-sld-8`, `ng-sld-9` as `rangeDrag: 'none' | 'range' | 'only'`; `ng-sld-10` as `inverted`.
- **Blocked (2):** `sld-177` needs `focusScope: 'registered'` in form-control-next; `sld-48` runs in WebKit only.

## Model change

The press input owns the pointer id and the finger id. A `touchstart` that no accepted `pointerdown` came before starts a gesture without a pointer: `touch-started`, then `touch-dragged` from the third move that finds a value. Only then is `data-dragging` set. A second `touchstart` ends the running gesture, commits it and starts over. Handlers added after render re-enter the Angular zone.

A press holds a `grab`: `thumb` (with the offset of the pointer) or `range` (with the value under the pointer at the press). A range move is always computed from the press, so nothing is added up. `inverted` lives in the axis, the layout and the key direction; it is no model state.

## Known and left

A thumb that is unregistered while it is pressed leaves the gesture on its index, as in Base UI, which also keeps the pressed index. It was so before this branch.

## Last explicit-state review, unedited

A fresh agent read the whole branch twice. The second round read `245292bb`. The commits after it are the migration wording (its finding B), the move cursor and the docs snapshot.

### Round 2 (`245292bb`)

> explicit-state: changes needed
>
> **No blocker and no "should fix" is left.** The verdict stays at "changes needed" only because the skill allows `pass` when every item is "none found", and items 1 and 2 still have notes. Whether to accept those notes is the repo owner's call.
>
> I reviewed `git diff origin/main...claude/helper31-slider` by reading only. I ran no tests, build, lint or ratchet, so I have not seen the new specs pass.
>
> **The branch moved while I was reading.** You described one new commit (6a4679d23). There is now also a merge of `origin/main` on top, 245292bb7. This report is for 245292bb7 against `origin/main` 1e0699916. In the slider libraries the merge changes only `brn-slider-governor.ts`, where main adds an empty `formWritten()`. That is main's change and not part of the branch diff.
>
> ## Status of the earlier findings
>
> | #                                                      | Status                             | Evidence                                                                                                                                                                                                                                                                                                                                                |
> | ------------------------------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | 1. Disabled flag stored by value index (blocker)       | **resolved**                       | The event carries `id` (`brn-slider-thumb.ts:166`, `model/brn-slider-model.ts:155`), and the model stores the flag by id (`model/brn-slider-steps.ts:112-129`). The spec "knows which thumb was enabled while there were fewer values than thumbs" (`brn-slider-range-drag.spec.ts`) covers my failure case; by reading, it would fail on the old code. |
> | 2. Large step lost in `only` (should fix)              | **resolved**                       | Only pointer and native-input shifts are rounded now (`brnSliderInSteps` in `model/brn-slider-range.ts`, called from `brn-slider-finger.ts` and `brn-slider-thumb-values.ts`). Key shifts go through unrounded. The spec covers Page Up and Page Down with `step` 25. The migration text has a small scope error, see new finding B.                    |
> | 3. `offset: null` stands for a track press             | **open, left as a note**           | Unchanged. The trace file now describes it.                                                                                                                                                                                                                                                                                                             |
> | 4. "This move starts the drag" is a compound condition | **open, left as a note**           | `model/brn-slider-touch.ts:90-92`, unchanged. The behaviour is right and tested.                                                                                                                                                                                                                                                                        |
> | 5. Disabled has two sources                            | **open, left as a note**           | Your reason is accurate: a press read the DOM before this branch too. With finding 1 fixed, I no longer see a case where the two disagree.                                                                                                                                                                                                              |
> | 6. Trace text                                          | **resolved**                       | It now names the disabled flag, the press count and the missing offset after a track press.                                                                                                                                                                                                                                                             |
> | 7. Inverted keys, vertical with rtl                    | **resolved**                       | Case added, and the expected values match `isForward`.                                                                                                                                                                                                                                                                                                  |
> | 8, 9, 10                                               | **open, there before this branch** | Unchanged.                                                                                                                                                                                                                                                                                                                                              |
>
> ## New findings
>
> **A. note (item 2): `model/brn-slider-steps.ts:120`, with `brn-slider-thumb.ts:117`**
>
> - **Hidden state:** which thumb has the focus when there are fewer than two values.
> - The rule "every thumb has index 0 when there are fewer than two values" now exists twice, in the directive and in the model.
> - With two thumbs and one value, disabling the second thumb while the first is focused still sends `release-focus`. The outcome is older than this branch; the second copy of the rule is new.
> - I found no spec for that case.
> - **Explicit form:** store `active` as a thumb id. As a smaller step, share one helper for the index.
>
> **B. note (migration text): `libs/cli/src/generators/healthcheck/migrations/slider-1x.json:86`, same text in `migrating-to-2.data.ts:5769`**
>
> - "Page Up, Page Down and Shift with an arrow move the range by largeStep; 1.x moved it ten steps" is true only for `rangeDrag="only"` and 1.x `draggableRangeOnly`. With `rangeDrag="range"` these keys move one thumb.
> - **Fix:** start the sentence with "With `only`,".
>
> **C. note, there before this branch: `brn-slider-thumb.ts:154-161,166`**
>
> - A thumb registers with its first id. If its `id` input changes later, the model no longer finds it, so `thumb-disabled-changed` is ignored, as `thumb-resized` already was. Before the fix the index was -1 in that case, so this is no regression.
>
> ## Checklist
>
> 1. **Stored state outside the model:** nothing new. The DOM read of finding 5 remains as a note.
> 2. **Re-derived modes:** findings 3, 4 and A, all notes.
> 3. **Untrue events:** none found.
> 4. **Intercepted outputs:** none found.
> 5. **Undecided pairs:** none found. The two `thumb-disabled-changed` columns now use ids, and their expected outcomes did not need to change.
> 6. **Coordination outside a model:** none found.
> 7. **Ratchet:** none found. No file under `tools/ratchet` is in the branch diff, and I found no new `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `as unknown as` or `.skip`.
>
> ## The three extra checks
>
> 1. **Defaults change nothing: still holds.** The new commit touches only the range paths and the disabled bookkeeping. With `rangeDrag: 'none'` nothing reads the stored flag, and focus is released in the same cases as before.
> 2. **Traces and migration rows:** they match the code, except for finding B. The app data file and the JSON have the same text.
> 3. **Weakened tests or checks:** none found. The new commit only adds specs, plus the id change in two table fixtures.

### Round 1 (`e8e3e085`), whose findings round 2 refers to

> explicit-state: changes needed
>
> I reviewed `git diff origin/main...claude/helper31-slider` at e8e3e0854, by reading only. I ran no tests, build, lint or `pnpm ratchet`, so I worked out the failure cases below from the code and did not reproduce them.
>
> ## Findings introduced by this branch
>
> **1. blocker (item 3, untrue event): `libs/brain/slider-next/src/lib/brn-slider-thumb.ts:166`, with `:114-118` and `model/brn-slider-steps.ts:112-121`**
>
> - **Hidden state:** which thumb the disabled flag belongs to.
> - **Cause:** `thumb-disabled-changed` identifies the thumb by `index()`. That returns 0 for every registered thumb while there are 0 or 1 values (`:117`). The branch now stores the flag at that index (`steps.ts:115`), while `thumb-registered` stores it by id.
> - **Failure case:**
>   - Two static thumbs, the second one disabled, and a value that is still null or single (for example not loaded yet).
>   - The second thumb is enabled. The event says index 0, disabled false, so it is ignored, and `thumbs[1].disabled` stays true.
>   - Once a two-value array arrives, `brnSliderSomeDisabled` blocks the range drag, and in `only` also the keys and native input, although no thumb is disabled.
>   - The other way round, disabling the second thumb marks the first one.
> - **Reach:** narrow. It needs more thumbs than values at the moment of the toggle, and only `rangeDrag` reads the flag. I rate it blocker because the skill puts untrue events there.
> - **Explicit form:** `thumb-disabled-changed` carries `id`, as `thumb-resized` and `thumb-unregistered` do, and the model finds the index. Add a spec for this case.
> - The wrong index was already sent before this branch, but then it could only release focus. Storing it is new.
>
> **2. should fix (behaviour bug, no checklist item): `model/brn-slider-range.ts:54`, with `model/brn-slider-thumb-values.ts:60-66`**
>
> - With `rangeDrag="only"`, a key shift is rounded to whole steps: `Math.round(by / step) * step`. When `largeStep` is less than half of `step`, Page Up, Page Down and Shift+Arrow do nothing.
> - `largeStep` defaults to 10, so any `step` above 20 triggers it. At `step` 20, Page Up moves 20 and Page Down moves 0, because `Math.round(-0.5)` is `-0`.
> - 1.x always moved ten steps, and a plain slider moves by `largeStep` unrounded (`thumb-values.ts:57`). The migration rows do not mention this.
> - **Proposed form:** round only pointer and native-input shifts, and pass key shifts through unrounded. Or decide on a minimum of one step and record it. The key test (`brn-slider-range-drag.spec.ts:60-72`) only uses `step` 1.
>
> **3. note (item 2): `model/brn-slider-model.ts:44-45`, `model/brn-slider-finger.ts:142,156`, `model/brn-slider-pointer.ts:23`**
>
> - **Hidden state:** "the press was on the track, not on a thumb".
> - It is encoded as `grab: { kind: 'thumb', offset: null }`. `BRN_SLIDER_LOOSE` is a name for that hidden kind. Whether a press asks for a change is worked out from `hold === 'range' || on !== null`.
> - **Explicit form:** a third grab kind, for example `{ kind: 'track' }`, with a non-null `offset` on `thumb`.
> - The nullable offset existed before as `grabOffset`; this branch carried it into the new union.
>
> **4. note (item 2): `model/brn-slider-touch.ts:90-92`**
>
> - **Hidden state:** "this move starts the drag".
> - It is derived from `drag.kind === 'dragged' || next.kind === 'touch-started'`. The behaviour is right and `brn-slider-touch.spec.ts` covers it.
> - **Explicit form:** a switch over `input.moves` and `drag.kind` that returns the next input.
>
> **5. note (item 1): `brn-slider-dom.ts:71,89` and `model/brn-slider-model.ts:32`**
>
> - A thumb's disabled fact now has two sources. A press reads the `disabled` property of the input; the range hold reads `thumbs[].disabled` in the model. With finding 1 they can disagree.
> - **Explicit form:** `contact` reports only which thumb was hit, and the model decides from its own entries plus `context.disabled`.
> - The DOM read is older; the second copy is new.
>
> **6. note (trace text): `parity/slider-next-traces.md:29-39`**
>
> - The state description omits the thumb's disabled flag and the press counter (`presses`).
> - It does not say that the `thumb` grab has no offset for a track press.
> - "No fact is stored twice" is no longer exact because of finding 5.
>
> **7. note (test gap): `brn-slider-inverted.spec.ts:79-83`**
>
> - The inverted arrow-key test leaves out vertical with rtl. The code there looks intended: left and right follow rtl, up and down flip.
>
> ## Findings that were there before
>
> **8. note: `brn-slider-thumb.ts:182-191`, `model/brn-slider-steps.ts:123-134`**
>
> - When a native `input` event is refused or clamped back to the current value, nothing resets the input's own `value`, so a native form could submit it. `only` adds one more way to get there (a disabled thumb).
>
> **9. note: `model/brn-slider-model.ts:161`, `model/brn-slider-pointer.ts:135-150`**
>
> - `change-settled` does not say which press asked, so a late answer would be applied to whichever gesture is running. I found no path that triggers it today. The new `press` number could be added to the proposal.
>
> **10. note: `model/brn-slider-steps.ts:92-110`**
>
> - Unregistering the pressed thumb leaves the gesture on its index. The handoff note records this as Base UI behaviour.
>
> ## Checklist
>
> 1. **Stored state outside the model:** no new mutable fields, timers or module containers. The watch closures hold only an `AbortController` and the press number, and the model decides whether they are live. See finding 5 for the DOM read.
> 2. **Re-derived modes:** findings 3 and 4.
> 3. **Untrue events:** finding 1. `control-touched`, `touch-moved` and `touch-ended` are sent only by the listener that saw them.
> 4. **Intercepted outputs:** none found.
> 5. **Undecided pairs:** none found. The table is typed as a full record over rows and columns, including every grab, input and move count. There is no `default:` and no optional state field.
> 6. **Coordination outside a model:** none found.
> 7. **Ratchet:** none found. No file under `tools/ratchet` changed, and there is no new `eslint-disable`, cast or allowlist entry. The report itself was not run.
>
> ## The three extra checks
>
> 1. **Defaults change nothing: confirmed by reading.**
>    - With `rangeDrag: 'none'`, a press on the indicator is handled as a track press. `data-range-drag` is absent, so the new helm cursor class has no effect.
>    - With `inverted: false`, the edges, styles and key directions reduce to the old expressions, and `data-inverted` is absent.
>    - One bookkeeping difference: `thumb-disabled-changed` is now accepted and stored where it used to be ignored. Nothing reads it in `none`.
>    - Separate from the two options, the branch deliberately changes default behaviour for a `touchstart` without an accepted `pointerdown`, and for a consumer's `keydown` running before the slider's.
> 2. **Traces and migration rows:**
>    - The rows `draggable-range`, `ticks` and `inverted` match both the 2.x code and the 1.x source, apart from the gap in finding 2.
>    - The app data file has the same text for those rows.
>    - The upstream line references I checked are right: `SliderControl.tsx:195` and `:445`, `SliderThumb.tsx:499`, docs `slider/page.mdx:107`.
>    - The totals add up: 25 newly closed traces, 424 to 449. `sld-48` and `sld-177` stay open as gaps. The trace file needs finding 6.
> 3. **Weakened tests or checks:** none found.
>    - No test was removed or skipped. The table's coverage assertions got stricter. Its changed expectations follow the new press number, the stored disabled flag and the touch start.
>    - 19 of the 25 closed traces are recorded differences rather than ported behaviour. Each has a reason and a tagged test, which AGENTS.md allows.

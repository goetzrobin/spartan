# Handoff: the drawer writes the keyboard inset before it measures

Branch `claude/helper37-drawer-keyboard-order`, `drawer-next` only.

## The fault

`BrnDrawerVirtualKeyboardProvider` measured the scrollable body together with the keyboard and wrote
`--drawer-keyboard-inset` after it. The first alignment used the layout from before the inset:

- The inset shrinks the body: it got 300 px of extra padding for one frame, and the scroll started two frames late.
- The inset lifts the body, because the popup grows upwards: the space above the keyboard looked empty, so the alignment
  stopped. After a single resize of the keyboard the body was not scrolled to the focused field.

Base UI writes the inset first and measures after it (`DrawerVirtualKeyboardProvider.tsx:333` and `:341`, v1.10.0).

## The fix

In the model, `alignment-measured` is now two events. `viewport-measured` writes the inset and asks for the body, and
`scroller-measured` sets the padding and asks for the scroll position. The runner only measures.

Focus leaves the field this many frames after the keyboard opens, on the story `drawer-next--virtual-keyboard` and on a
Base UI page with the same classes, Chromium, six runs each, all the same. The number is where the body rests:

| Frame        | Before  | Now     | Base UI |
| ------------ | ------- | ------- | ------- |
| 0, 1         | 28      | 28      | 28      |
| 2, 3         | 28      | 138     | 138     |
| first scroll | frame 3 | frame 1 | frame 1 |

## Left open

- Settled on 23 December (old number 15), on `claude/helper37-drawer-keyboard-test`: "publishes the software keyboard
  inset on the viewport while a field is focused" (`drawer-next.spec.ts`) now waits until the field stands in the middle
  of the space above the keyboard, before the focus moves. All earlier assertions stay. 16 runs in each mode end with the
  same picture. With the scroll taken out of the build the new test fails (270 px off) and the old one passed.
  drawer-next: 29 of 29 in each mode.
- If an app animates the padding that uses the inset, the first measurement still sees the old layout. Base UI stops at
  the same point.
- The keyboard was simulated through `visualViewport.height`. Not run on a phone.

## Review by a fresh agent, unedited

Of the first commit. Findings 1 and 2 are answered: the "shrinks" row now also checks the padding and fails without the
fix, and the last test is removed because the "lifts" row says more.

Replaced: the path of the scratch folder before `kbreview`, 1 time. Nothing else was edited.

explicit-state: pass

No blocking findings. The new order matches Base UI: `setDrawerKeyboardInset`, then `findKeyboardScrollTarget`, then rect, slack and scroll. I found no event order that behaves worse than before.

**Findings**

1. **MEDIUM: one test row passes without the fix.** `brn-drawer-keyboard-order.spec.ts:63` ("shrinks the scroller").
   - Confirmed by running: a small node simulation of the old and new models with this spec's geometry. It is not the real spec.
   - Old code, shrinking body: frame 1 sets inset 300 with padding 320 and no scroll. Frame 2 calls `scrollTo(370)`. New code issues the same scroll in the same frame.
   - So this row only guards against regressions. The shrinking bug is proved by the first test alone, through its padding and `scrollHeight` checks.
   - Fix: keep the row, but do not count it as proof. Or assert in it that padding is 20px in frame 1.

2. **LOW: the last test adds no proof.** `brn-drawer-keyboard-order.spec.ts:80` ("at all").
   - It uses the same setup as the "lifts the scroller" row and makes a weaker assertion.
   - Both do fail on the old model: the simulation stops after frame 1 with no scroll and padding 320.

3. **Note: the fix does not reach a body that is lifted over a CSS transition.** Confirmed by reading.
   - If a consumer animates the padding that uses `--drawer-keyboard-inset`, the first measurement still sees the unlifted body. The band is then empty, so `brnDrawerKeyboardScrollMeasured` asks for no further frame.
   - Alignment then waits for another viewport, focus or realign event.
   - Base UI returns at the same point (`visibleBottom <= visibleTop`), so this is parity, not a regression.

4. **Note: `scroller-measured` carries a model-derived `viewport` back through the runner** (`brn-drawer-keyboard-model.ts:150`). Confirmed by reading.
   - `scroll-measured` already does this with `band`. It is not stale today, for the reason below.

**Event orders checked (by reading, except where stated)**

- **Stale value between the two measurements:** none found. `brnProgram` runs frame → page → viewport → scroller → scroll in one synchronous queue. Focus, pointer, viewport, close and timer events arrive as separate tasks, so they cannot land between the steps. A real window scroll event is also asynchronous.
- **Focus moving:** the preempted geometry is restored before any measurement, as before. A changed field resets `align`.
- **Closing:** cleanup cancels both timers, and late measurement events do nothing in `inactive` or `starting`.
- **Nested drawer:** still checked at frame start and at `page-measured`. The count cannot change within the chain.
- **Pinch zoom, or no keyboard:** `viewport-measured` clears the inset and slack and never measures the scroller, as Base UI does.
- **Window scroll restore:** the viewport is still read again after `scroll-window`, as in Base UI.
- **Android:** the simulation gives the same result as before for a shrinking body, and now scrolls for a lifted one.
- **Cost:** no extra forced layout per pass. The old code also read layout after writing the inset.

**Spec reliability (by reading; I did not run it)**

- **Slow machine:** I see no risk. A real animation frame may be pending from `focus()` before `useFakeTimers`. The resize removes that wait from `BrnTimeExecutor`, so a late callback does nothing. Tests 1 and 2 never yield to a real task after the resize.
- **Small window:** the centring check assumes the browser window is at least 500px high (`POPUP`). Below that, the band is clipped at the top and the check fails. `libs/brain/vite.config` sets no viewport, so the spec relies on the default size.

**Checklist**

1. Stored state outside the model: none found.
2. Re-derived modes: none found.
3. Untrue events: none found. Both new events are sent by the runner that took the measurement (see note 4).
4. Intercepted outputs: none found.
5. Undecided pairs: none found. Both events are in all 10 table rows and in all three state switches; no `default:` and no optional fields.
6. Coordination outside a model: none found.
7. Ratchet: none found. `pnpm ratchet --only explicitState --report` says "ok, no count is above its baseline". The range does not touch `tools/ratchet`, and I saw no disables or casts. The changed table spec renames and splits an entry; no assertion was dropped.

**spartan-review:** scope is tight, no public API change, no comments in the code. Nothing further.

The simulation is `kbreview/sim.ts`. I changed nothing in the repo.

## Review of the second commit by another fresh agent, unedited

Its low finding is taken: the rows now run all timers at the end and expect one scroll.

**Verdict: approve.** One optional low finding. I ran no tests, so everything below is by reading.

**Low: the removed test held one assertion the rows lack**

- It ran `vi.runAllTimersAsync()` and then expected exactly one `scrollTo`, so it also proved that no second scroll comes later. The "lifts the scroller" row stops after two frames.
- Nothing is lost for today's code: off Android, no frame or realign timer is pending after the scroll.
- [drw-223] and [drw-228] check "once, after all timers", but with faked geometry and no inset-driven layout.
- So "is covered by the row" in the commit message slightly overstates it.
- Cheap fix: end the `it.each` body with `await vi.runAllTimersAsync(); expect(scrollTo).toHaveBeenCalledTimes(1);`.

**Do the tests prove their titles, and fail without 822fcdf22?** Yes, for the right reason. The old code measured the scroller before the inset, saw a 300px overlap and set 320px of padding.

- **Lays out once:** should fail first at `clientHeight` (line 55; about 320, not 200), because the extra padding props the box open. The padding assertion would fail too.
- **Shrinks row:** fails at the new padding assertion (320px, not 20px). Without that line it would pass on the old code, so this commit closes a real gap.
- **Lifts row:** fails at the same assertion. The old code also never scrolled here, because the visible band was empty and no new frame was requested.

**Chance or slow machine:** no risk found. After `useFakeTimers()` the test awaits only microtasks. Vitest's default `shouldClearNativeTimers` lets the resize cancel the real frame left from focusing. The 2px tolerance exceeds the rounding error (at most 1).

**Rules:** no check was weakened to get a pass; the deleted test should pass with the fix. No comments, casts or disables were added. Mocks and timers are restored.

**Commit message:** otherwise accurate; format and line lengths look fine (commitlint not run).

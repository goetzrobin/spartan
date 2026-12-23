# Handoff: an invalid Date in the date adapter of a time zone

Replaced later: the path of the scratch folder before `review-zoned` was removed, once. Nothing else was edited.

Branch `claude/helper37-zoned-invalid-date`, one fix: `BrnZonedDateAdapter` returns NaN and invalid dates for an
invalid Date, as `BrnNativeDateAdapter`, instead of throwing a RangeError. The tests are in
`libs/brain/date-time/src/lib/zoned-date-adapter.invalid-date.spec.ts`.

## Left open

- `hlm-calendar` still throws for an invalid `value`, `month`, `defaultFocusedDate` or `min`, with and without a time
  zone (`hlm-calendar.formats.ts:117`). helper34 has it; the owner decides what an invalid value shows.
- The adapter still throws in the last days before the limits of Date, as before (finding 1 of the review).

## Review by a fresh agent, unedited

It read commit 6c9f1d4e. After it only the commit message changed, which became 7849e2ff.

```text
**approve**: nothing blocking. For an invalid Date the zoned adapter now gives the same kind of result as the native one everywhere I tried. Valid dates did not change.

## Findings

**1. Low (existed before): it still throws for valid dates in the last days before the Date limits.** `libs/brain/date-time/src/lib/zoned-date-adapter.ts:201`
- **Cause:** the guard only catches NaN. `_fromWall` (lines 224-225) calls `_offset(local ± DAY_MS)`. That number can be finite but beyond ±8.64e15, so `new Date(time)` is invalid and `formatToParts` throws.
- **Failing case:** `new BrnZonedDateAdapter('UTC').startOfDay(new Date(8.64e15))` throws `RangeError: Invalid time value`, while native gives a valid date. `endOfDay`, `set` and `add` also throw near the limits.
- **Not a regression:** old code threw in all these cases, and in more. It only matters around the years 275760 and -271821.
- **Optional fix:** `if (Number.isNaN(new Date(time).getTime())) return INVALID_WALL;`. In my copy this removed every throw in the limit cases and changed no result for ordinary valid dates. A few cases at the very edge then give an invalid Date where native gives a valid one, because the zone's wall time does not fit in a Date.

**2. Low (wording, not adapter code): the Helm calendar still throws for an invalid single value.** Commit message, and `libs/helm/calendar-next/src/lib/hlm-calendar.formats.ts:117`
- **Failing case:** single mode, value `new Date(NaN)`, no min. The shown month becomes invalid, and the caption formatter throws the same RangeError on `Date.UTC(NaN, NaN, 1)`. An invalid `min` does this too.
- **Same with the native adapter**, so the fix does what was asked.
- **What the fix does repair:** the brain model no longer throws. A multiple selection `[valid, invalid]`, or an invalid single value with a valid `min`, now gets a normal month.
- **Proposed fix:** do not write in the PR that the calendar now renders an invalid value. Handle the caption separately if that is wanted.

## Answers

1. **Same results as native?** Yes for an invalid Date: 3,192 comparisons in each of 3 machine time zones, with no throw and no wrong valid result.
   - Covered: all getters, start/end methods and comparisons (`compare` and mixed valid/invalid included), and `set` with all 128 combinations of units.
   - Also covered: NaN, ±1e9, 1e20, ±Infinity and undefined, per unit, in `set`, `create`, `add` and `subtract`.
   - `set` with all units equals `create`. Remaining throws: only finding 1.
2. **Valid dates?** No change. 504,000 random calls on old and new code in 7 zones, half of them around daylight saving changes, gave 0 differences.
3. **Fit with `origin/claude/helper37-calendars`?** Yes. The adapter file merges cleanly.
   - In the merged code, `getIsoDay(invalid)` is null, `monthsInYear` is 12 and `supportedDates` is null. The Buddhist adapter over a zoned one gives NaN, invalid Dates or null.
   - That branch's own NaN check in `getIsoDay` is still needed, because it must return null.
4. **Can each test fail? Is the message true?** Yes to both.
   - 20 of the 25 cases fail on the old code.
   - The other 5 (`getTime`, add/subtract `{ hours: 1 }`, `isEqual`, `isBefore`, `isAfter`) passed before, so they guard existing behaviour. I broke `isEqual`, `isBefore` and `isAfter` on purpose, and each matching test failed.
   - Replacing the invalid result with a real date fails 20 tests. Making only the milliseconds 0 fails 1.
   - `compare` has no invalid-date test. It is unchanged and identical to native, so I do not ask for one.
   - The message is accurate if "It" means the adapter (see finding 2).
5. **Repo rules?** Kept. commitlint and prettier pass, `calendar` is an allowed scope, and there is no AI trailer. The diff has no comments, casts or lint disables, stays in scope, and the file is 271 lines (limit 300).

## What I ran, read and could not check

- **Ran**, on copies in `review-zoned`, bundled with esbuild and `@angular/core` stubbed:
  - the comparisons above, and the new spec under a small stand-in for vitest (25/25 in UTC and New York)
  - broken variants of the adapter
  - the calendar-next model with native, old and new adapters, where I reproduced the Helm caption call separately
  - commitlint and prettier on the commit's text
- **Only read:** the Helm formats file, the calendar root, and the existing zoned spec.
- **Not checked:** real vitest, typecheck, eslint, the ratchet, the build, and a rendered Angular calendar.
- **Side effect:** `git merge-tree --write-tree` added a few unreferenced objects to the repo's `.git`. No branch, index or working file changed. During my review I briefly saw an edit to `zoned-date-adapter.ts` and an untracked `tmp-invalid.spec.ts` in the working tree. They were not mine and are gone now.
```

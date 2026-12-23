# Review of `claude/helper37-calendars`

Replaced later: the path of the scratch folder before `rev-calfinal2` was removed, once. Nothing else was edited.

By a fresh agent, unedited. It read commit 37570d77f. Both wording findings were fixed after it.

```text
**approve** / `explicit-state: pass`

Reviewed: `claude/helper37-calendars` at 37570d77f against `origin/main` f4b0cf281. The diff file is identical to `git diff origin/main <branch>`. No blocking or medium findings, two low wording ones.

## Findings

**1. Low (wording, 75%): `migrating-to-2.data.ts:850` and `calendar-1x.json:138`.**
- The text says "The year select lists yearsBefore and yearsAfter around today, as on every calendar, but no year outside them; startMonth and endMonth replace these two settings".
- "them" reads most naturally as `yearsBefore` and `yearsAfter`, and then the sentence is false. The branch's own test "lists the shown year when it lies outside the settings" has settings 2 and 3 but the list runs to 1500.
- The intended meaning is the supported years.
- Fix, in both files: "…, as on every calendar, but no year that the adapter does not support; …".

**2. Low (wording, 70%): `.agents/handoff/claude-helper37-calendars.md:20`.**
- It says "An invalid Date comes back unchanged … on the native and on a zoned adapter".
- Through the Hijri adapter over a Tokyo adapter, `startOfMonth` and `endOfMonth` return the same object. `startOfDay` and `endOfDay` return a new invalid Date.
- Nothing breaks, because every result is NaN.
- Fix: "An invalid Date gives an invalid Date, …".

## Answers

**1. Merge: right.**
- `date-adapter.ts` keeps main's optional `?` members and its text, and adds the branch's contract paragraph.
- The migration row keeps main's from, to and step, and the branch's note. All its strings are identical in the JSON and the page data.
- `PARITY.md` also conflicted. Main had taken it out of git, and it is correctly absent.
- No library code calls the optional members directly. Everything goes through `brnSupportedDates`, `brnMonthsInYear` and `brnGregorianIsoDay`.
- `brnCalendarNearestSupported` takes the already resolved `supported` value, so an adapter without the method is treated as unlimited. I ran that case.

**2. Year select: complete.**
- Without limits, old and new lists are equal in 3,456 combinations: today, shown month, `startMonth`, `endMonth` and both settings, with `supportedDates` present (null) and absent.
- With limits (`yearsBefore` 2 and `yearsAfter` 3 unless noted; today is 1446 or 1447 unless noted):

| Case | List |
|---|---|
| Hijri default settings (100 and 0) | 1346 to 1446 |
| today in 2200 / 1800 (Gregorian) | 1498 to 1500 / 1343 to 1346 |
| `startMonth` inside the range | 1421 to 1449 |
| `startMonth` below the range | 1343 to 1449 |
| `endMonth` inside the range | 1444 to 1462 |
| both set | 1421 to 1462, as before |
| both settings Infinity | cut at both ends |

- If `startMonth` lies after today plus `yearsAfter`, or `endMonth` before today minus `yearsBefore`, the list runs only between that limit and the shown year. Example: `startMonth` 1472, shown 1483 gives 1472 to 1483. Calendars without limits already do this on main, so it matches "as on every calendar".
- A shown month outside the range is moved inside by an adapter that keeps the contract. An adapter that breaks the contract (its `startOfMonth` stays outside) still gets the extra years, disabled, as on main.

**3. Texts.**
- Contract comment: true. 182 checks on the Hijri adapter found no throw, no unsupported result where a supported one is promised, days and time added after the clamp, and the day kept when only a time is set.
- Migration row: true except for finding 1.
- Trace notes: true. Upstream lines 47-60 match, the table has 158 years, the defaults are 100 and 0, and no Hijri upstream test covers the dropdown. The count of 930 is 924 plus the six traces.
- Handoff: true except for finding 2. No trace from 676 to 905 is open (906 is, but it is outside the range). Both named commits exist.

**4. Tests.**
- The two changed year tests in `brn-calendar-supported-dates.spec.ts` can fail. I replayed their assertions against five mutations: no nearest-supported year, no cut at the start, no cut at the end, null ignored before, null ignored after. Each mutation fails at least one assertion.
- By reading, rdp-833 to 836 fail when the limits are ignored.
- rdp-837 and 838 are weaker. The Hijri adapter itself moves 1900 and 2100 back into the table, so they would still pass if only calendar-next's own clamp were gone. They are faithful to upstream, and the months test in `brn-calendar-supported-dates.spec.ts` pins the limits, so this is not a finding.
- The zoned invalid-date rows would fail with an adapter that throws, as the one before pull request 233 did.
- The only assertion of main that was removed is "list every supported year in the year select". The owner's decision replaces it, and `hlm-calendar-limited-years.spec.ts` covers 158 years with settings of 500.

**5. Rules: kept.** No new effects, casts or disables. Commits have no AI trailer. Explicit-state checklist:
1. Stored state outside the model: none found. `startMonth` and `endMonth` on `BrnCalendarRef` are the existing inputs, read only.
2. Re-derived modes: none found. `null` in `BrnCalendarYearSpan` states explicitly that the app set that side.
3. Untrue events: none found.
4. Intercepted outputs: none found.
5. Undecided pairs: none found; no new state or event.
6. Coordination outside a model: none found.
7. Ratchet: none found; no file under `tools/ratchet` changed.

## What I ran, read and could not check

- **Ran:** esbuild copies of the old and new models and adapters (in `rev-calfinal2`), the mutations on that copy, commitlint on the branch (clean), and `prettier --check` on the changed files (clean).
- **Only read:** the Angular directives, the helm templates and specs, the upstream Hijri package, the traces and the handoff files. In your `gate.txt` I saw exit 0 for parity, typecheck, format, commitlint, migration docs and migration tests, among others.
- **Could not check:** the browser specs (including the rdp-833 to 838 file), and lint, ratchet and build on this commit. The lint, ratchet and build logs in the scratchpad were from before 15:00, earlier than this gate run, so wait for the gate's own results. I changed nothing in the repository.
```

# Pull request text

Title: `fix(calendar): tell the day and month of a pick also when the form throws`. Everything below the line is the body.

---

## PR Checklist

Please check if your PR fulfills the following requirements:

- [x] The commit message follows our
      guidelines: https://github.com/spartan-ng/spartan/blob/main/CONTRIBUTING.md#-commit-message-guidelines
- [x] Tests for the changes have been added (for bug fixes / features)
- [x] Docs have been added / updated (for bug fixes / features)
- [x] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

## PR Type

What kind of change does this PR introduce?

<!-- Please check the one that applies to this PR using "x". -->

- [x] Bugfix
- [ ] Feature
- [ ] Code style update (formatting, local variables)
- [ ] Refactoring (no functional changes, no api changes)
- [ ] Build related changes
- [ ] CI related changes
- [ ] Documentation content changes
- [ ] Other... Please describe:

## Which package are you modifying?

### Primitives

- [ ] accordion
- [ ] alert
- [ ] alert-dialog
- [ ] aspect-ratio
- [ ] attachment
- [ ] autocomplete
- [ ] avatar
- [ ] badge
- [ ] breadcrumb
- [ ] bubble
- [ ] button
- [ ] button-group
- [x] calendar
- [ ] card
- [ ] carousel
- [ ] chart
- [ ] checkbox
- [ ] code-block
- [ ] collapsible
- [ ] combobox
- [ ] command
- [ ] context-menu
- [ ] data-table
- [x] date-picker
- [ ] dialog
- [ ] empty
- [ ] dropdown-menu
- [ ] field
- [ ] hover-card
- [ ] icon
- [ ] input
- [ ] input-group
- [ ] input-otp
- [ ] item
- [ ] kbd
- [ ] label
- [ ] marker
- [ ] menubar
- [ ] message
- [ ] message-scroller
- [ ] native-select
- [ ] navigation-menu
- [ ] pagination
- [ ] popover
- [ ] progress
- [ ] questionnaire
- [ ] radio-group
- [ ] resizable
- [ ] scroll-area
- [ ] select
- [ ] separator
- [ ] sheet
- [ ] sidebar
- [ ] skeleton
- [ ] slider
- [ ] sonner
- [ ] spinner
- [ ] switch
- [ ] table
- [ ] tabs
- [ ] textarea
- [ ] toggle
- [ ] toggle-group
- [ ] tooltip
- [ ] trace
- [ ] typography

### Others

- [ ] trpc
- [ ] nx
- [ ] repo
- [x] cli
- [ ] mcp

## What is the current behavior?

When a form control throws while it takes a picked day, the calendar never tells `focusedDateChange` and `monthChange`, so the
parent keeps the old month.

## What is the new behavior?

The proposal is the last command of its step. The calendar answers its outcome with the event `change-settled` and tells the
day and month it is on now. A pick on its own is unchanged: value, day, month.

**Visible differences against main**, in the `valueChange` handler of a pick of 1 July:

1. It changes the time zone: main told the day and month of the old zone, then the day of the new one. Now the day and month
   of the new zone.
2. It disables 1 July: main told 1 July. Now 2 July, the day the calendar is on.
3. **Also outside a pick:** when `min`, `max`, `dateDisabled`, `dateHidden`, `startMonth`, `endMonth` or `numberOfMonths` has moved the
   calendar, the next focus on a day, press on a day or opened months or years view tells the place. main told nothing (for
   `numberOfMonths` only the day). Ten cells of the transition table changed: `view-opened/cursor-out-of-range` in `resting`,
   `active`, `arriving`, `beyond`, `moving` and the five `-asking` states.
4. It picks 20 June: main told 1 July, July, 20 June, June. Now 20 June, June.
5. It opens September: main told 1 July and July, then September. Now September only.

**Worse than main, accepted for this unit:** a handler that disables the picked day and then picks a month or a year hears
nothing after the value; one that sends a key hears the month but not the day. main told 1 July and July, which was not the
final place either. Three tests with "limit" in the title pin this.

## Does this PR introduce a breaking change?

- [ ] Yes
- [x] No

Not against a release. `brnCalendarMonthReplaced`, an internal helper, is no longer exported from `calendar-next`; nothing in the
repository used it. The migration row `calendar-pick-inside-a-pick` tells what differs from 1.x.

## Other information

**Explicit-state reviews**, unedited in `.agents/handoff/helper34-reviews/`:

| review | commit      | verdict                                                                                                         |
| ------ | ----------- | --------------------------------------------------------------------------------------------------------------- |
| 35     | `9ce0f2628` | changes needed: a stale place was told last. Fixed                                                              |
| 36     | `c278c6deb` | changes needed: a changed time zone lost the month, a closed day told nothing. Fixed                            |
| 37     | `0034ce256` | changes needed: a closed day followed by a focus or an opened view told nothing. Fixed, except the limits above |
| 38     | `2c5a00cf0` | changes needed: the calendar told a place it did not store. Fixed                                               |
| 39     | `01141920f` | explicit-state: pass, would merge. Its first finding is the accepted limit                                      |

After review 39 came only tests, the handoff and merges of main.

**Tests:** run against main `a7ea5c2da`, 19 of the 23 tests that the two new spec files had then fail; the other 4 pin unchanged
behaviour. The three limit tests came later.

**Explorer tests on a dev server:** on a slow machine 2 to 3 of them miss their 5 s limit. The preview was ready after 3.2 to 5.1 s
in 18 loads, 6 each on this branch, main and the branch below it. On the built app, as in CI, they pass. No limit was raised.

**Known limits:** with a controlled `[month]`, a day that closes is stored without a word when the focus leaves the days first. A
handler that picks another day and changes the time zone steps the queued pick with the dates of the new zone (suspected).
`report-kept` stands before the two emits; no failing case was found.

# Date picker and calendar traces

One inventory for both: the date picker (`libs/brain/date-picker`, `libs/helm/date-picker`) is a popover or an input around the calendar (`libs/brain/calendar`, `libs/helm/calendar`), and the only upstream tests are calendar tests. The calendar tests are found through `parity/specs.json`.

Sources, each test listed once:

- ng-primitives `packages/ng-primitives/date-picker`, commit 9c4c57d. Ids `ngdp-<n>`. Its date picker is a calendar grid with no popover, so every test is a calendar test.
- Base UI, commit 37df60d (v1.10.0), has no date picker and no calendar.
- Our own traces: ids `ng-dp-<n>`, in the last part. They list what our date picker and calendar do beyond the ng-primitives tests.
- shadcn third-party lib react-day-picker, main after 10.0.2, commit 968b28e (github.com/gpbl/react-day-picker). Ids `rdp-<n>`: all 913 tests of `packages/react-day-picker/src`, of `examples/*.test.tsx` and of the other calendars (`packages/buddhist`, `ethiopic`, `hebrew`, `hijri`, `persian`), in that order. Only the release tooling tests in `scripts/` are left out. It is the scored reference of the Date picker + Calendar row.
- 1.x tests of the date picker and calendar, commit 1018df53. Ids `old-dp-<n>` and `old-cal-<n>`, in the last part.

Ours has one selection model per mode: `brnCalendar` (one date, a `date` model), `brnCalendarRange` (`startDate` and `endDate` models) and `brnCalendarMulti`. There is no controlled mode, no `defaultDate` and no `preserveTime`.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the test is about an API of the other library that has no counterpart here. The reason follows.

Every test here runs in a browser (Vitest browser mode or Playwright), so the layer is always `browser`.

Spec files: brain specs are in `libs/brain/calendar/src/lib`, helm specs in `libs/helm/calendar/src/lib` and `libs/helm/date-picker/src/lib/__tests__`, e2e specs in `apps/ui-e2e/src/calendar` and `apps/ui-e2e/src/date-picker`.

"Reading" means I read our code and ran nothing.

The react-day-picker part also uses the **react-only** status (a test of React itself) and the layer `unit` for pure date maths and helpers, which any tagged test satisfies. Each of its files says whether it maps onto our date adapter (`libs/brain/date-time`, `libs/brain/date-time-luxon`) or onto our components. The date adapter specs are not in this inventory's spec folders, so a tag there would not count until `parity/specs.json` lists them. A `test.each` family is one line. On a third-party trace, **covered** names the test of ours that proves it, but that test does not carry the id as a tag yet: the inventory was added without touching any test. Until someone adds the tag, the tool counts the trace open and prints a drift warning for it.

# ng-primitives date picker tests

## date-picker-component.test.ts

### DatePicker (reusable component)

1. `ngdp-1` **should render the formatted month/year label for the focused date** (browser; covered)
   calendar.spec.ts: "should select focus the selected date". The header shows the month and year of the focused date.
2. `ngdp-2` **should render a weekday header row** (browser; covered)
   brn-calendar-grid.ng-primitives.spec.ts: "should render a weekday header row".
3. `ngdp-3` **should update the label when navigating to the next month** (browser; covered)
   calendar.spec.ts: "should navigate to the next month".
4. `ngdp-4` **should update the label when navigating to the previous month** (browser; covered)
   calendar.spec.ts: "should navigate to the previous month".
5. `ngdp-5` **should emit dateChange and mark the day selected when a day is clicked** (browser; covered)
   calendar.manual.spec.ts: "should select a date when clicked". Ours sets the `date` model.
6. `ngdp-6` **should mark days outside the focused month with data-outside-month** (browser; covered)
   brn-calendar-range-months.spec.ts: "marks days outside of the month they are rendered in". Ours marks them with `data-outside`.
7. `ngdp-7` **should mark today with data-today** (browser; covered)
   brn-calendar-grid.ng-primitives.spec.ts: "should mark today with data-today".
8. `ngdp-8` **should not emit dateChange when the picker is disabled** (browser; covered)
   brn-calendar-grid.ng-primitives.spec.ts: "should not emit dateChange when the picker is disabled".

## date-picker-next-month.test.ts

### NgpDatePickerNextMonth

1. `ngdp-9` **should create** (browser; covered)
   calendar.spec.ts: "should navigate to the next month". A smoke test; the next button works in the e2e test.
2. `ngdp-10` **should navigate to next month when clicked** (browser; covered)
   calendar.spec.ts: "should navigate to the next month". brn-calendar-nav-button.spec.ts: "focuses the same day number when that day is enabled in the target month".
3. `ngdp-11` **should advance exactly one month from the 31st of a month into a shorter month** (browser; covered)
   brn-calendar-month-buttons.ng-primitives.spec.ts: "should advance exactly one month from the 31st of a month into a shorter month".
4. `ngdp-12` **should handle navigation from December to January of next year** (browser; covered)
   brn-calendar-month-buttons.ng-primitives.spec.ts: "should handle navigation from December to January of next year".
5. `ngdp-13` **should not navigate when disabled** (browser; covered)
   brn-calendar-month-buttons.ng-primitives.spec.ts: "should not navigate when disabled".
6. `ngdp-14` **should be disabled when max date is in current month** (browser; covered)
   brn-calendar-nav-button.spec.ts: "disables next when max is the last day of the focused month". Difference (calendar-next): a blocked month button is not natively disabled; it has aria-disabled="true" and tabindex="-1" (rdp-485), and the test asserts aria-disabled.
7. `ngdp-15` **should not be disabled when max date is in next month** (browser; covered)
   brn-calendar-nav-button.spec.ts: "focuses the constrained day when max cuts the target month and that day is enabled".
8. `ngdp-16` **should set time to midnight when navigating** (browser; covered)
   brn-calendar-month-buttons.ng-primitives.spec.ts: "should set time to midnight when navigating".
9. `ngdp-17` **should have correct aria-disabled attribute when disabled** (browser; covered)
   brn-calendar-month-buttons.ng-primitives.spec.ts: "should have correct aria-disabled attribute when disabled".
10. `ngdp-18` **should have correct aria-disabled attribute when not disabled** (browser; covered)
    brn-calendar-nav-button.spec.ts: "keeps next enabled when dateDisabled rejects only the same day number in the target month".
11. `ngdp-19` **should have type="button" attribute for button elements** (browser; covered)
    brn-calendar-month-buttons.ng-primitives.spec.ts: "should have type="button" attribute for button elements".

## date-picker-previous-month.test.ts

### NgpDatePickerPreviousMonth

1. `ngdp-20` **should create** (browser; covered)
   calendar.spec.ts: "should navigate to the previous month".
2. `ngdp-21` **should navigate to previous month when clicked** (browser; covered)
   calendar.spec.ts: "should navigate to the previous month".
3. `ngdp-22` **should handle navigation from 31st of month to previous month without 31 days** (browser; covered)
   brn-calendar-month-buttons.ng-primitives.spec.ts: "should handle navigation from 31st of month to previous month without 31 days".
4. `ngdp-23` **should handle navigation from January to December of previous year** (browser; covered)
   brn-calendar-month-buttons.ng-primitives.spec.ts: "should handle navigation from January to December of previous year".
5. `ngdp-24` **should not navigate when disabled** (browser; covered)
   brn-calendar-month-buttons.ng-primitives.spec.ts: "should not navigate when disabled".
6. `ngdp-25` **should be disabled when min date is in current month** (browser; covered)
   brn-calendar-nav-button.spec.ts: "disables previous when min is the first day of the focused month". Difference (calendar-next): a blocked month button is not natively disabled; it has aria-disabled="true" and tabindex="-1" (rdp-485), and the test asserts aria-disabled.
7. `ngdp-26` **should not be disabled when min date is in previous month** (browser; covered)
   brn-calendar-month-buttons.ng-primitives.spec.ts: "should not be disabled when min date is in previous month".
8. `ngdp-27` **should set time to midnight when navigating** (browser; covered)
   brn-calendar-month-buttons.ng-primitives.spec.ts: "should set time to midnight when navigating".
9. `ngdp-28` **should have correct aria-disabled attribute when disabled** (browser; covered)
   brn-calendar-month-buttons.ng-primitives.spec.ts: "should have correct aria-disabled attribute when disabled".
10. `ngdp-29` **should have correct aria-disabled attribute when not disabled** (browser; covered)
    brn-calendar-nav-button.spec.ts: "keeps previous enabled when dateDisabled rejects only the same day number in the target month".
11. `ngdp-30` **should have type="button" attribute for button elements** (browser; covered)
    brn-calendar-month-buttons.ng-primitives.spec.ts: "should have type="button" attribute for button elements".

## date-picker-primitive.test.ts

### NgpDatePicker › roles & grid attributes

1. `ngdp-31` **should expose role="grid" on the grid** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should expose role="grid" on the grid".
2. `ngdp-32` **should label the grid with the calendar label via aria-labelledby** (browser; covered)
   brn-calendar-range-months.spec.ts: "labels each grid by the header of its month".
3. `ngdp-33` **should render each week as a row** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should render each week as a row".
4. `ngdp-34` **should expose role="gridcell" on every day cell** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should expose role="gridcell" on every day cell".
5. `ngdp-35` **should apply a roving tabindex with exactly one tabbable day** (browser; covered)
   brn-calendar-range-months.spec.ts: "only makes the focused day focusable within its own month".
6. `ngdp-36` **should mark the grid as disabled when the picker is disabled** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should mark the grid as disabled when the picker is disabled".

### NgpDatePicker › day accessible name

1. `ngdp-37` **should not label every day cell with the shared month label** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should not label every day cell with the shared month label".

### NgpDatePicker › month navigation

1. `ngdp-38` **should navigate to the next month when the next button is clicked** (browser; covered)
   calendar.spec.ts: "should navigate to the next month".
2. `ngdp-39` **should navigate to the previous month when the previous button is clicked** (browser; covered)
   calendar.spec.ts: "should navigate to the previous month".
3. `ngdp-40` **should re-render the grid rows after navigating to a shorter month** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should re-render the grid rows after navigating to a shorter month".

### NgpDatePicker › day selection

1. `ngdp-41` **should emit dateChange with the clicked date** (browser; covered)
   calendar.manual.spec.ts: "should select a date when clicked". Ours sets the `date` model.
2. `ngdp-42` **should mark the selected day with aria-selected and data-selected** (browser; covered)
   calendar.manual.spec.ts: "should select the date". `aria-selected` and `data-selected-single`.
3. `ngdp-43` **should reflect a controlled selected date** (browser; covered)
   calendar.manual.spec.ts: "should select the date". The story binds a date.
4. `ngdp-44` **should not emit dateChange when the whole picker is disabled** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should not emit dateChange when the whole picker is disabled".

### NgpDatePicker › today & selected marking

1. `ngdp-45` **should mark today with data-today** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should mark today with data-today".
2. `ngdp-46` **should mark days outside the focused month with data-outside-month** (browser; covered)
   brn-calendar-range-months.spec.ts: "marks days outside of the month they are rendered in".

### NgpDatePicker › keyboard grid navigation

1. `ngdp-47` **should move focus one day forward with ArrowRight** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on arrow right".
2. `ngdp-48` **should move focus one day backward with ArrowLeft** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on arrow left".
3. `ngdp-49` **should ignore navigation keys with a modifier held and not preventDefault** (browser; covered)
   brn-calendar-day.ng-primitives.spec.ts: "should ignore navigation keys with a modifier held and not preventDefault".
4. `ngdp-50` **should move focus one week forward with ArrowDown** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on arrow down".
5. `ngdp-51` **should move focus one week backward with ArrowUp** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on arrow up".
6. `ngdp-52` **should move focus to the first day of the month with Home** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on home and end". Difference: ng-primitives moves Home/End within the month, react-day-picker within the week; the owner chose the react-day-picker default, so the port sets homeEndScope="month".
7. `ngdp-53` **should move focus to the last day of the month with End** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on home and end". Difference: ng-primitives moves Home/End within the month, react-day-picker within the week; the owner chose the react-day-picker default, so the port sets homeEndScope="month".
8. `ngdp-54` **should move focus to the previous month with PageUp** (browser; covered)
   brn-calendar-cell-button.spec.ts: "skips a disabled same-numbered day on PageUp".
9. `ngdp-55` **should move focus to the next month with PageDown** (browser; covered)
   brn-calendar-day.ng-primitives.spec.ts: "should move focus to the next month with PageDown".
10. `ngdp-56` **should cross the month boundary when arrowing off the first day** (browser; covered)
    calendar.manual.spec.ts: "should allow keyboard navigation on arrow left". brn-calendar-cell-button.spec.ts: "moves actual keyboard focus across a month boundary".
11. `ngdp-57` **should reverse ArrowRight/ArrowLeft in an RTL calendar** (browser; covered)
    brn-calendar-cell-button.spec.ts: "uses the previous enabled date for ArrowRight in RTL".

### NgpDatePicker › min/max disabling

1. `ngdp-58` **should disable days before the min date** (browser; covered)
   brn-calendar-day.ng-primitives.spec.ts: "should disable days before the min date".
2. `ngdp-59` **should disable days after the max date** (browser; covered)
   brn-calendar-day.ng-primitives.spec.ts: "should disable days after the max date".
3. `ngdp-60` **should not select a day disabled by min** (browser; covered)
   brn-calendar-day.ng-primitives.spec.ts: "should not select a day disabled by min".
4. `ngdp-61` **should disable days rejected by the dateDisabled predicate** (browser; covered)
   brn-calendar-cell-button.spec.ts: "skips disabled weekends on ArrowRight". `dateDisabled`.
5. `ngdp-62` **should stop searching at max instead of looping forever when every remaining day is disabled** (browser; covered)
   brn-calendar-day.ng-primitives.spec.ts: "should stop searching at max instead of looping forever when every remaining day is disabled". Difference: upstream (packages/ng-primitives/date-picker/src/date-picker/tests/date-picker-primitive.test.ts:459) leaves the tab stop on the disabled day 19; ours finds no enabled day before the bound and stays on day 18, since a natively disabled day cannot hold focus (react-day-picker getNextFocus gives up the same way).
6. `ngdp-63` **should stop searching at min instead of looping forever when every remaining day is disabled** (browser; covered)
   brn-calendar-day.ng-primitives.spec.ts: "should stop searching at min instead of looping forever when every remaining day is disabled". Difference: upstream (packages/ng-primitives/date-picker/src/date-picker/tests/date-picker-primitive.test.ts:472) leaves the tab stop on the disabled day 14; ours finds no enabled day before the bound and stays on day 15, since a natively disabled day cannot hold focus (react-day-picker getNextFocus gives up the same way).

### NgpDatePicker › preserve time on select

1. `ngdp-64` **should preserve the existing time when selecting with preserveTime=true** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should preserve the existing time when selecting with preserveTime=true". Ours takes `preserveTime` as an input and the pick is a press.
2. `ngdp-65` **should not emit dateChange when select is called with emit:false** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should not emit dateChange when select is called with emit:false". Ours sets the value with `setValue`, which emits nothing.

### NgpDatePicker › controlled date

1. `ngdp-66` **should reflect a controlled date binding** (browser; covered)
   calendar.manual.spec.ts: "should select the date".
2. `ngdp-67` **should emit dateChange on click but keep the controlled selection when the parent does not write it back** (not applicable)
   No controlled mode: `date` is a model that the calendar sets on a press.

### NgpDatePicker › defaultDate (uncontrolled)

1. `ngdp-68` **should select the default date on init** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should select the default date on init".
2. `ngdp-69` **should let a click override the default date** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should let a click override the default date".
3. `ngdp-70` **should prefer a controlled date over the default date** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should prefer a controlled date over the default date".

### NgpDatePicker › defaultFocusedDate (uncontrolled)

1. `ngdp-71` **should apply the roving tabindex to the default focused date on init** (browser; covered)
   brn-calendar-root.ng-primitives.spec.ts: "should apply the roving tabindex to the default focused date on init".

## date-picker-row-render.test.ts

### NgpDatePickerRowRender

1. `ngdp-72` **should calculate the first day of the week offset** (browser; covered)
   brn-calendar-grid.ng-primitives.spec.ts: "should calculate the first day of the week offset".
2. `ngdp-73` **should calculate the days and first week** (browser; covered)
   brn-calendar-grid.ng-primitives.spec.ts: "should calculate the days and first week".
3. `ngdp-74` **should calculate the days and last week** (browser; covered)
   brn-calendar-grid.ng-primitives.spec.ts: "should calculate the days and last week".
4. `ngdp-75` **should calculate the first week with the first day of the week offset** (browser; covered)
   brn-calendar-grid.ng-primitives.spec.ts: "should calculate the first week with the first day of the week offset".
5. `ngdp-76` **should calculate the last week with the first day of the week offset** (browser; covered)
   brn-calendar-grid.ng-primitives.spec.ts: "should calculate the last week with the first day of the week offset".
6. `ngdp-77` **should re-render rows in the DOM when firstDayOfWeek changes within the same month** (browser; covered)
   brn-calendar-grid.ng-primitives.spec.ts: "should re-render rows in the DOM when firstDayOfWeek changes within the same month".

## date-range-picker.test.ts

### NgpDateRangePicker

1. `ngdp-78` **should create** (browser; covered)
   brn-calendar-range-months.spec.ts: "renders the given number of consecutive months". A smoke test; the range calendar renders in its tests.

### NgpDateRangePicker › when selecting a date

1. `ngdp-79` **should select a start date when neither a start date nor an end date is selected** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should select a start date when neither a start date nor an end date is selected".
2. `ngdp-80` **should select an end date when a start date is selected and the selected date is after the start date** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should select an end date when a start date is selected and the selected date is after the start date".
3. `ngdp-81` **should select a start date when a start date is selected and the selected date is before the start date** (not applicable)
   Ours keeps the first day as the end and makes the earlier day the start, so the range is kept.
4. `ngdp-82` **should select a single date when the selected date is the same as the start date** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should select a single date when the selected date is the same as the start date".

### NgpDateRangePicker › when preserving time

1. `ngdp-83` **should preserve time components from start date when resetting selection with preserveTime=true** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should preserve time components from start date when resetting selection with preserveTime=true".
2. `ngdp-84` **should preserve time components when swapping start/end dates with preserveTime=true** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should preserve time components when swapping start/end dates with preserveTime=true".
3. `ngdp-85` **should preserve midnight (00:00:00) time when preserveTime=true** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should preserve midnight (00:00:00) time when preserveTime=true". The press gives a midnight day, so the test also asks the model for a day picked at 12:30.
4. `ngdp-86` **should not preserve time when preserveTime=false (default)** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should not preserve time when preserveTime=false (default)".
5. `ngdp-87` **should use original date when no existing date to preserve time from** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should use original date when no existing date to preserve time from".
6. `ngdp-88` **should preserve time when setting end date with preserveTime=true** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should preserve time when setting end date with preserveTime=true".

### NgpDateRangePicker controlled/uncontrolled value › controlled startDate

1. `ngdp-89` **should reflect a controlled startDate binding** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should reflect a controlled startDate binding".
2. `ngdp-90` **should keep a controlled startDate pinned when an internal reset would change it** (not applicable)
   No controlled mode: `startDate` is a model.

### NgpDateRangePicker controlled/uncontrolled value › defaultStartDate (uncontrolled)

1. `ngdp-91` **should use the default start date on init** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should use the default start date on init".
2. `ngdp-92` **should let an internal reset change the start date (uncontrolled)** (browser; covered)
   brn-calendar-range.ng-primitives.spec.ts: "should let an internal reset change the start date (uncontrolled)".

# react-day-picker core tests

`packages/react-day-picker/src`, file by file. The component tests (`DayPicker`, `useAnimation`, `useDayPicker`) map onto our components. The unit tests of `classes`, `formatters`, `helpers`, `labels`, `selection` and `utils` are mostly pure maths and helpers: our calendar computes nearly all of it itself (grid, tab stop, navigation, selection, formatters, labels), and the date adapter only supplies the primitives (start of month, add, day of week). Each file says which.

## packages/react-day-picker/src/DayPicker.test.tsx

Maps onto components: the brain calendar directives and hlm-calendar (rendering, nav, focus, dropdowns, multiple months), with locale and time zone items that we lack.

1. `rdp-1` **should render a date picker component** (browser; covered)
   hlm-calendar.react-day-picker.spec.ts: "should render a date picker component".
2. `rdp-2` **render the navigation and month grids** (browser; covered)
   hlm-calendar.react-day-picker.spec.ts: "render the navigation and month grids".
3. `rdp-3` **apply classnames and style according to props** (browser; covered)
   hlm-calendar-formatters.react-day-picker.spec.ts: "apply classnames and style according to props". The root class is spartan-calendar; there are no week numbers.

### when a class name is explicitly undefined

4. `rdp-4` **removes the default root class** (browser; not applicable)
   No per-slot classNames map: helm templates are owned code that the consumer edits, so there is no default class to unset by prop.

### when rendering custom inline styles for component slots

5. `rdp-5` **applies the previous button style** (browser; not applicable)
   No per-slot styles map: the helm template is owned code and each element is styled in place, so there are no slot style props.
6. `rdp-6` **applies the next button style** (browser; not applicable)
   No per-slot styles map: the helm template is owned code and each element is styled in place, so there are no slot style props.
7. `rdp-7` **applies the chevron style** (browser; not applicable)
   No per-slot styles map: the helm template is owned code and each element is styled in place, so there are no slot style props.
8. `rdp-8` **applies the caption label style** (browser; not applicable)
   No per-slot styles map: the helm template is owned code and each element is styled in place, so there are no slot style props.

### when rendering custom inline styles for dropdown slots

9. `rdp-9` **applies the dropdown root style** (browser; not applicable)
   No per-slot styles map: the helm template is owned code and each element is styled in place, so there are no slot style props.
10. `rdp-10` **applies the month dropdown style with the base dropdown style** (browser; not applicable)
    No per-slot styles map: the helm template is owned code and each element is styled in place, so there are no slot style props.
11. `rdp-11` **applies the year dropdown style with the base dropdown style** (browser; not applicable)
    No per-slot styles map: the helm template is owned code and each element is styled in place, so there are no slot style props.
12. `rdp-12` **applies the dropdown caption label style** (browser; not applicable)
    No per-slot styles map: the helm template is owned code and each element is styled in place, so there are no slot style props.
13. `rdp-13` **applies the dropdown chevron style** (browser; not applicable)
    No per-slot styles map: the helm template is owned code and each element is styled in place, so there are no slot style props.
14. `rdp-14` **forward aria attributes to the root element** (browser; not applicable)
    The calendar host is the consumer's own element; aria attributes put on it stay there, there are no props to forward.

### when rendering the root language tag

15. `rdp-15` **sets the default locale code when lang is not provided** (browser; covered)
    hlm-calendar-locale.react-day-picker.spec.ts: "sets the default locale code when lang is not provided". hlm-calendar sets lang on its host: the locale setting, en-US by default.
16. `rdp-16` **uses the locale code when locale is provided** (browser; covered)
    hlm-calendar-locale.react-day-picker.spec.ts: "uses the locale code when locale is provided". hlm-calendar sets lang on its host from the locale input.
17. `rdp-17` **prefers lang over locale code when both are provided** (browser; covered)
    hlm-calendar-locale.react-day-picker.spec.ts: "prefers lang over locale code when both are provided". The lang input of hlm-calendar wins over the locale; the names still follow the locale.
18. `rdp-18` **use custom components** (browser; not applicable)
    React component override slots; the brain directives are composed in the consumer's own template instead.
19. `rdp-19` **passes Date-backed calendar data to custom components** (browser; not applicable)
    Data passed to React override components; brain directives expose the adapter value T through their inputs and context instead.
20. `rdp-20` **calls selection and day event callbacks with Date instances** (browser; covered)
    hlm-calendar-more-examples.react-day-picker.spec.ts: "calls selection and day event callbacks with Date instances". Difference: there is no onDayClick output; valueChange carries the Date and valueChangeDetails the Date and the click event of the day button.

### when navigating with month callbacks

21. `rdp-21` **calls onNextClick with the first day of the next month** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "calls onNextClick with the first day of the next month". Ours is the `nextClick` output of brnCalendarRoot, sent as the `emit-nav-click` command of the model. It is emitted after `monthChange`, as upstream. Difference: in the months and years views the buttons page years and do not emit it.
22. `rdp-22` **calls onMonthChange with the first day of the next month** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "calls onMonthChange with the first day of the next month". Ours is the `monthChange` output.

### when navigating with month callbacks › when navigating back

23. `rdp-23` **calls onPrevClick with the first day of the previous month** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "calls onPrevClick with the first day of the previous month". Ours is the `prevClick` output of brnCalendarRoot (see rdp-21).
24. `rdp-24` **calls onMonthChange with the first day of the previous month** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "calls onMonthChange with the first day of the previous month". Ours is the `monthChange` output.
25. `rdp-25` **passes Date values and DateLib options to custom formatters and labels** (browser; covered)
    hlm-calendar-formatters.react-day-picker.spec.ts: "passes Date values and DateLib options to custom formatters and labels". Ours are the `formatters` input of hlm-calendar (formatCaption, formatDay) and the functions of its `labels` input (labelGrid, labelDayButton). Each gets the date of the adapter, an options object with the locale, and the date adapter (BrnDateAdapter is our DateLib); labelDayButton also gets the marks of the day. Difference: the functions return their own text, the adapter has no format().

### when the date picker is focused

26. `rdp-26` **focus the previous button** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "focus the previous button".
27. `rdp-27` **on RTL, focus the previous button** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "on RTL, focus the previous button".

### when the grid is focused

28. `rdp-28` **should focus the today's date** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "should focus the today's date".

### when the grid is focused › when the today’s date is disabled

29. `rdp-29` **should focus the first day of the month** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "should focus the first day of the month". The tabStop default "first-day" puts the tab stop on the first enabled day of the month when today or the selected day is disabled; tabStop="next-enabled-day" keeps the 1.x rule (row `calendar-tab-stop-first-day` of `calendar-1x`).

### when a disabled day is focused

30. `rdp-30` **keyboard and mouse interactions do not select it** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "keyboard and mouse interactions do not select it". Ours disables the button itself and puts `aria-disabled` on the grid cell.

### when navigation is disabled

31. `rdp-31` **keyboard navigation stays within the visible month** (browser; covered)
    hlm-calendar-navigation-options.react-day-picker.spec.ts: "keyboard navigation stays within the visible month". With disableNavigation a key whose target is not in the shown months leaves the day focus where it is.

### when a day is mouse entered

32. `rdp-32` **should call the event handler** (browser; not applicable)
    The consumer owns the cell button in the template and binds mouseenter/mouseleave on it directly; no callback props.

### when the `month` is changed programmatically

33. `rdp-33` **should update the calendar to reflect the new month** (browser; covered)
    brn-calendar-month.react-day-picker.spec.ts: "should update the calendar to reflect the new month". The month input holds the shown month.

### when the `month` is changed programmatically › when the controlled month removes the focused day › when a day has focus

34. `rdp-34` **moves focus to the selected day in the new month** (browser; covered)
    brn-calendar-month.react-day-picker.spec.ts: "moves focus to the selected day in the new month". A change of the month input while a day has focus sends month-input, and the model focuses the tab stop of the new month.

### when the `month` is changed programmatically › when the controlled month removes the focused day › when focus is outside the day grid

35. `rdp-35` **does not move focus** (browser; covered)
    brn-calendar-month.react-day-picker.spec.ts: "does not move focus".

### when the `month` is changed programmatically › when the month prop is rerendered with non-first-of-month dates

36. `rdp-36` **normalizes the initial month to the first day** (browser; covered)
    brn-calendar-months.react-day-picker.spec.ts: "normalizes the initial month to the first day". defaultFocusedDate is our initial month.
37. `rdp-37` **normalizes the rerendered month to the first day** (browser; covered)
    brn-calendar-months.react-day-picker.spec.ts: "normalizes the rerendered month to the first day".

### when the timeZone changes after mount

38. `rdp-38` **displays the month in the initial time zone** (browser; covered)
    hlm-calendar-time-zone.react-day-picker.spec.ts: "displays the month in the initial time zone". The timeZone input of brnCalendarRoot resolves a BrnZonedDateAdapter for the calendar; a change after mount is the time-zone-input event, which keeps the instants and reads them in the new zone.

### when the timeZone changes after mount › when the instant falls in the following month in the new time zone

39. `rdp-39` **displays the month in the new time zone** (browser; covered)
    hlm-calendar-time-zone.react-day-picker.spec.ts: "displays the month in the new time zone". The timeZone input of brnCalendarRoot resolves a BrnZonedDateAdapter for the calendar; a change after mount is the time-zone-input event, which keeps the instants and reads them in the new zone.
40. `rdp-40` **extends the default locale** (browser; covered)
    brn-calendar-composed.react-day-picker.spec.ts: "extends the default locale". Difference: the brain calendar has no locale object; the caption is the text the consumer renders inside brnCalendarLabel, and it names the grid. hlm-calendar takes a locale for Intl and has no month name override.
41. `rdp-41` **places the month dropdown before the year dropdown by default** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "places the month dropdown before the year dropdown by default". Our labels are "Choose the Month" and "Choose the Year", as upstream.
42. `rdp-42` **places the year dropdown before the month dropdown for year-first locales** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "places the year dropdown before the month dropdown for year-first locales". The order follows the year and month parts of the Intl caption of the locale. Difference: no locale packs, so the names are our default labels, "Choose the Year" and "Choose the Month".

### when using dropdowns with numberOfMonths > 1 (issue #2741) › when choosing June from the second month dropdown

43. `rdp-43` **updates the first calendar to May 2024** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "updates the first calendar to May 2024".
44. `rdp-44` **updates the second calendar to June 2024** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "updates the second calendar to June 2024".

### when using dropdowns with numberOfMonths > 1 (issue #2741) › when choosing 2025 from the second year dropdown

45. `rdp-45` **updates the first calendar to January 2025** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "updates the first calendar to January 2025".
46. `rdp-46` **updates the second calendar to February 2025** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "updates the second calendar to February 2025".

### when using reversed dropdowns with numberOfMonths > 1 (issue #2741) › when choosing June from the second month dropdown

47. `rdp-47` **updates the first calendar to July 2024** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "updates the first calendar to July 2024". Ours is the `reverseMonths` input of hlm-calendar, which shows the months of brnCalendarRoot from the last to the first.
48. `rdp-48` **updates the second calendar to June 2024** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "updates the second calendar to June 2024". The select keeps the position of its month in time, not on screen.
49. `rdp-49` **should render the custom components** (browser; not applicable)
    React override components for nav and dropdowns; brain directives are applied to the consumer's own elements instead.
50. `rdp-50` **should render custom previous and next month buttons** (browser; not applicable)
    React override components; brnCalendarPreviousButton/NextButton go on any button the consumer writes.

### when navLayout is set › when navLayout is not set

51. `rdp-51` **does not render a navigation layout data attribute** (browser; covered)
    hlm-calendar-nav-layout.react-day-picker.spec.ts: "does not render a navigation layout data attribute". Ours is the `navLayout` input of hlm-calendar.
52. `rdp-52` **renders navigation before the month** (browser; covered)
    hlm-calendar.react-day-picker.spec.ts: "renders navigation before the month".

### when navLayout is set › when navLayout is set to 'around'

53. `rdp-53` **renders navigation layout as 'around'** (browser; covered)
    hlm-calendar-nav-layout.react-day-picker.spec.ts: "renders navigation layout as 'around'".
54. `rdp-54` **render the "previous" button before the month caption** (browser; covered)
    hlm-calendar-nav-layout.react-day-picker.spec.ts: "render the "previous" button before the month caption", and brn-calendar-composed.react-day-picker.spec.ts for a consumer template. In hlm-calendar the previous button sits in the first month and the next button in the last, as upstream; both reuse the nav button classes, positioned at the start and end of the caption row.
55. `rdp-55` **render the "next" button before the month caption** (browser; covered)
    hlm-calendar-nav-layout.react-day-picker.spec.ts: "render the "next" button before the month caption" (see rdp-54).

### when navLayout is set › when navLayout is set to 'after'

56. `rdp-56` **renders navigation layout as 'after'** (browser; covered)
    hlm-calendar-nav-layout.react-day-picker.spec.ts: "renders navigation layout as 'after'".
57. `rdp-57` **render the navigation after the month caption** (browser; covered)
    hlm-calendar-nav-layout.react-day-picker.spec.ts: "render the navigation after the month caption". Design, shadcn has none: the nav sits at the end of the caption row of the last month and the caption is aligned to the start.

## packages/react-day-picker/src/classes/CalendarDay.test.ts

Onto components: outside is marks().outside of brnCalendarDay / brnCalendarCell (brnCalendarDayMarks), computed with brnCalendarSameMonth from the adapter's getYear and getMonth.

58. `rdp-58` **should set 'displayMonth' to undefined when date and 'displayMonth' are in the same month** (unit; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "should set `displayMonth` to undefined when date and `displayMonth` are in the same month". Ours has no displayMonth on a day; the test reads the `outside` mark.
59. `rdp-59` **should set 'displayMonth' to the given 'displayMonth' when date and 'displayMonth' are not in the same month** (unit; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "should set `displayMonth` to the given `displayMonth` when date and `displayMonth` are not in the same month". Ours has no displayMonth on a day; the test reads the `outside` mark.

## packages/react-day-picker/src/classes/CalendarMonth.test.ts

Onto neither: trivial getters of upstream data classes; calendar-next has no month data class, root.months() is a list of adapter dates and the grid derives its weeks from one.

60. `rdp-60` **should have a date property** (unit; not applicable)
    Property getters of upstream data classes; ours passes plain BrnCalendarMonthData { month, days } and week arrays.
61. `rdp-61` **should have a weeks property** (unit; not applicable)
    Property getters of upstream data classes; ours passes plain BrnCalendarMonthData { month, days } and week arrays.

## packages/react-day-picker/src/classes/CalendarWeek.test.ts

Onto components for the week number (brnCalendarWeekNumber); the data-class getters have no counterpart.

62. `rdp-62` **should have a weekNumber** (unit; covered)
    brn-calendar-week-number.react-day-picker.spec.ts: "should have a weekNumber". A week has a number: brnCalendarWeekNumber (date-fns getWeek rules: weekStartsOn and firstWeekContainsDate) through the brnCalendarWeekNumber directive, here weeks 1 to 5 of January 2023.
63. `rdp-63` **should have an array of days** (unit; not applicable)
    Property getters of upstream data classes; ours passes plain BrnCalendarMonthData { month, days } and week arrays.

## packages/react-day-picker/src/classes/DateLib.test.ts

Onto the date adapter: DateLib is the counterpart of BrnDateAdapter (provideDateAdapter replaces it whole). Numerals are not on the adapter: hlm-calendar has a numerals input and hlmCalendarFormatNumber.

### DateLib numerals

64. `rdp-64` **formats numbers using %s digits** (unit; covered)
    hlm-calendar-week-number.react-day-picker.spec.ts: "formats numbers using %s digits". hlmCalendarFormatNumber(123, numerals) for the 18 numbering systems of upstream, geez falling back to Latin digits as upstream. A `test.each` family, one line.

### DateLib overrides

65. `rdp-65` **returns Date instances supplied by date-producing overrides** (unit; covered)
    brn-calendar-composed.react-day-picker.spec.ts: "returns Date instances supplied by date-producing overrides". Difference: no per-function overrides; provideDateAdapter swaps the whole adapter. The test provides an adapter through BrnDateAdapterToken whose now() returns a fixed Date, and the calendar uses that instance as today.

## packages/react-day-picker/src/formatters/formatCaption.test.ts

Onto components: the hlm-calendar caption is Intl.DateTimeFormat(locale, month long + year) inside brnCalendarLabel; locale is a code string, locale objects have no counterpart.

66. `rdp-66` **should return the formatted caption** (unit; covered)
    hlm-calendar-formatters.react-day-picker.spec.ts: "should return the formatted caption". The caption is the grid name and the label text, formatted with the helm locale.

### when a locale is passed in through dateLib argument

67. `rdp-67` **should format using the locale** (unit; missing feature)
    calendar-next: hlm-calendar has a locale input and config setting (default 'en-US') and formats the caption with Intl.DateTimeFormat from it. For es Intl gives "noviembre de 2022"; upstream (date-fns pattern LLLL y) asserts "noviembre 2022". The assertion is not ported; open until the owner decides between the Intl form and the upstream pattern.

### when a locale is passed in from options

68. `rdp-68` **should format using the locale** (unit; missing feature)
    calendar-next: hlm-calendar has a locale input and config setting (default 'en-US') and formats the caption with Intl.DateTimeFormat from it. For es Intl gives "noviembre de 2022"; upstream (date-fns pattern LLLL y) asserts "noviembre 2022". The assertion is not ported; open until the owner decides between the Intl form and the upstream pattern.
69. `rdp-69` **places the year before the month when required** (unit; covered)
    hlm-calendar-locale.react-day-picker.spec.ts: "places the year before the month when required". locale ja: the caption text is Intl's year-first form.

## packages/react-day-picker/src/formatters/formatDay.test.ts

Onto components: hlm-calendar renders adapter.getDate in its template, there is no day formatter.

70. `rdp-70` **should return the formatted day** (browser; covered)
    hlm-calendar-formatters.react-day-picker.spec.ts: "should return the formatted day".

## packages/react-day-picker/src/formatters/formatMonthDropdown.test.ts

Onto components: the month select options are brnCalendarMonthSelect.options(), named by hlm-calendar with Intl (month short, locale).

71. `rdp-71` **should return the formatted month dropdown label** (unit; gap)
    calendar-next: the month select of hlm-calendar shows the short month name ("Nov", Intl month: 'short'), as the shadcn calendar overrides formatMonthDropdown; upstream expects the long name ("November"). Open until the owner decides between the shadcn and the react-day-picker default.

### when a locale is passed in

72. `rdp-72` **should format using the locale** (unit; missing feature)
    calendar-next: hlm-calendar names the month select options with Intl.DateTimeFormat(locale, month short); no locale object, no formatMonthDropdown function, short names only.

## packages/react-day-picker/src/formatters/formatWeekNumber.test.ts

Onto components: hlmCalendarFormatWeekNumber, the default of the formatWeekNumber formatter of hlm-calendar.

73. `rdp-73` **should return the formatted week number** (unit; covered)
    hlm-calendar-week-number.react-day-picker.spec.ts: "should return the formatted week number". hlmCalendarFormatWeekNumber(10) is "10".
74. `rdp-74` **should return the formatted week number with leading zero** (unit; covered)
    hlm-calendar-week-number.react-day-picker.spec.ts: "should return the formatted week number with leading zero". hlmCalendarFormatWeekNumber(1) is "01".
75. `rdp-75` **should format with the provided numeral system** (unit; covered)
    hlm-calendar-week-number.react-day-picker.spec.ts: "should format with the provided numeral system". hlmCalendarFormatWeekNumber(1, { numerals: "arab" }) is "٠١".

## packages/react-day-picker/src/formatters/formatWeekdayName.test.ts

Onto components: hlm-calendar names each weekday date of brnCalendarGrid.weekdays() with Intl in the locale, per weekdayFormat.

76. `rdp-76` **should return the formatted weekday name** (unit; covered)
    hlm-calendar-formatters.react-day-picker.spec.ts: "should return the formatted weekday name". The default weekdayFormat is two-letters.

### when a locale is passed in

77. `rdp-77` **should format using the locale** (unit; covered)
    hlm-calendar-locale.react-day-picker.spec.ts: "should format using the locale". locale es: the two-letter weekday header.

## packages/react-day-picker/src/formatters/formatYearDropdown.test.ts

Onto components: the year select renders the numbers of brnCalendarYearSelect.options() (today's year minus yearsBefore to plus yearsAfter).

78. `rdp-78` **should return the formatted weekday name** (unit; covered)
    hlm-calendar-formatters.react-day-picker.spec.ts: "should return the formatted weekday name". The option text of the year select.

## packages/react-day-picker/src/helpers/broadcastCalendar.test.ts

Onto neither: no broadcast calendar in the adapter or the calendar.

### broadcastCalendar

79. `rdp-79` **getBroadcastWeeksInMonth should return correct number of weeks** (unit; missing feature)
    No broadcast calendar: weeks always start on weekStartsOn and the grid is the month padded to full weeks.
80. `rdp-80` **startOfBroadcastWeek should return correct start date** (unit; missing feature)
    No broadcast calendar: weeks always start on weekStartsOn and the grid is the month padded to full weeks.
81. `rdp-81` **endOfBroadcastWeek should return correct end date** (unit; missing feature)
    No broadcast calendar: weeks always start on weekStartsOn and the grid is the month padded to full weeks.

## packages/react-day-picker/src/helpers/calculateFocusTarget.test.ts

Onto components: the tab stop is marks().tabStop, the day equal to place().focused that brnCalendarPlace derives from the model state and context (brnCalendarSettle for the first one).

### calculateFocusTarget › when determining the focus target based on priority

82. `rdp-82` **should prioritize the day with the 'focused' modifier** (browser; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "should prioritize the day with the 'focused' modifier".
83. `rdp-83` **should fall back to the last focused day if no day has the 'focused' modifier** (browser; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "should fall back to the last focused day if no day has the 'focused' modifier". The resting state keeps the last focused day as the tab stop.
84. `rdp-84` **should prioritize the selected day if no day is focused or last focused** (browser; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "should prioritize the selected day if no day is focused or last focused".
85. `rdp-85` **should prioritize today if no day is focused, last focused, or selected** (browser; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "should prioritize today if no day is focused, last focused, or selected". With tabStop "first-day" ours tries the selected day, then defaultFocusedDate, then today, each only when enabled and in the month of the start, before the first enabled day of the month; the port also hides the selected day, as upstream does.
86. `rdp-86` **should fall back to the first focusable day if no other priority is met** (browser; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "should fall back to the first focusable day if no other priority is met". Upstream marks day 1 as an outside day, which cannot take focus; in ours 1 January is a day of the month, so the port disables days 1 to 5 to keep the same first focusable day (see rdp-29).

## packages/react-day-picker/src/helpers/createGetModifiers.test.ts

Onto components: day states are computed by brnCalendarDayMarks and bound by brnCalendarDay and brnCalendarCell (disabled, today, outside, selected, range marks, hidden, and the names of the custom modifiers).

### createGetModifiers › default props

87. `rdp-87` **return the modifiers for a given day** (browser; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "return the modifiers for a given day". No hidden and no custom modifiers.
88. `rdp-88` **return the custom modifiers for a given day** (browser; covered)
    brn-calendar-modifiers.react-day-picker.spec.ts: "return the custom modifiers for a given day". The `modifiers` input of brnCalendarRoot is a record of functions; marks().modifiers lists the names a day matches and the cell and the day button carry them in data-modifiers.
89. `rdp-89` **return the custom 'selected' modifier for a given day** (browser; covered)
    brn-calendar-modifiers.react-day-picker.spec.ts: "return the custom 'selected' modifier for a given day". A modifier named selected marks the day as selected, as upstream; the value is not changed. Only selected works that way (owner decision): a custom modifier named disabled, hidden, today or outside is listed in data-modifiers and leaves the built-in flag alone (brn-calendar-modifiers.react-day-picker.spec.ts: "lets a custom modifier set a built-in flag only for selected").
90. `rdp-90` **return the today modifier for a given day** (browser; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "return the today modifier for a given day". No hidden modifier.
91. `rdp-91` **return the hidden modifier for a given day** (browser; covered)
    brn-calendar-modifiers.react-day-picker.spec.ts: "return the hidden modifier for a given day". The `dateHidden` input (a function, as dateDisabled) and marks().hidden; a hidden day is not disabled.
92. `rdp-92` **return the modifiers for a given day before the displayed month** (browser; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "return the modifiers for a given day before the displayed month". No hidden modifier.
93. `rdp-93` **return the modifiers for a given day after the displayed month** (browser; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "return the modifiers for a given day after the displayed month". No hidden modifier; ours marks the selected day itself, so the test selects nothing.

### createGetModifiers › with startMonth and endMonth props

94. `rdp-94` **return the modifiers for a given day** (browser; covered)
    brn-calendar-marks.react-day-picker.spec.ts: "return the modifiers for a given day". min and max stand for startMonth and endMonth.
95. `rdp-95` **return the modifiers for a given day before the displayed month** (browser; covered)
    brn-calendar-modifiers.react-day-picker.spec.ts: "return the modifiers for a given day before the displayed month". startMonth and endMonth inputs (brnCalendarNavMonths): a day before the start month is hidden, not disabled.
96. `rdp-96` **return the modifiers for a given day after the displayed month** (browser; covered)
    brn-calendar-modifiers.react-day-picker.spec.ts: "return the modifiers for a given day after the displayed month". A day after the end month is hidden, not disabled. Ours marks the selected day itself, so the test selects nothing (as rdp-93).

## packages/react-day-picker/src/helpers/endOfBroadcastWeek.test.ts

Onto neither: no broadcast calendar.

### endOfBroadcastWeek

97. `rdp-97` **%s should return %s** (unit; missing feature)
    No broadcast calendar: weeks always start on weekStartsOn and the grid is the month padded to full weeks. A `test.each` family, one line.

## packages/react-day-picker/src/helpers/getDataAttributes.test.tsx

Onto neither: React prop spreading, Angular host attributes need no helper.

98. `rdp-98` **return all data- attributes from the props** (unit; not applicable)
    Spreads React data-* props onto the root; Angular host attributes need no such helper.
99. `rdp-99` **return an empty object if there are no data- attributes** (unit; not applicable)
    Spreads React data-* props onto the root; Angular host attributes need no such helper.
100.  `rdp-100` **handle props with undefined or null values** (unit; not applicable)
      Spreads React data-* props onto the root; Angular host attributes need no such helper.

## packages/react-day-picker/src/helpers/getDates.test.ts

Onto components: the padded grid is brnCalendarWeeks (brnCalendarGrid.weeks()) from adapter primitives; `fixedWeeks` pads it to six weeks; `ISOWeek` starts the weeks on Monday and the grid is cut at the week of the end month.

### when the first month and the last month are the same › when the month has 6 weeks › when not using fixed weeks

101. `rdp-101` **should return 42 dates** (unit; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return 42 dates".

### when the first month and the last month are the same › when the month has 6 weeks › when using fixed weeks

102. `rdp-102` **should return 42 dates** (unit; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return 42 dates", with the `fixedWeeks` input of brnCalendarRoot: brnCalendarWeeks pads the month to six weeks.

### when the first month and the last month are the same › when the month has 5 weeks › when not using fixed weeks

103. `rdp-103` **should return 35 dates** (unit; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return 35 dates".

### when the first month and the last month are the same › when the month has 5 weeks › when using fixed weeks

104. `rdp-104` **should return 42 dates** (unit; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return 42 dates", with the `fixedWeeks` input of brnCalendarRoot: brnCalendarWeeks pads the month to six weeks.

### when the first month and the last month are the same › when the month has 4 weeks › when not using fixed weeks

105. `rdp-105` **should return 28 dates** (unit; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return 28 dates".

### when the first month and the last month are the same › when the month has 4 weeks › when using fixed weeks

106. `rdp-106` **should return 42 dates** (unit; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return 42 dates", with the `fixedWeeks` input of brnCalendarRoot: brnCalendarWeeks pads the month to six weeks.

### when the first month and the last month are the same › when using Monday as first day of the week

107. `rdp-107` **the first day should be Monday** (unit; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "the first day should be Monday".

### when the first month and the last month are the same › when using a max date

108. `rdp-108` **the last day should be the end of that week** (unit; covered)
     brn-calendar-grid-cut.react-day-picker.spec.ts: "the last day should be the end of that week". brnCalendarWeeks cuts the grid at the week of context.navEnd; the root sets navEnd to the last day of endMonth, as upstream useCalendar does.

### when the first month and the last month are the same › when using ISO weeks

109. `rdp-109` **the first day should be Monday** (unit; covered)
     brn-calendar-grid-cut.react-day-picker.spec.ts: "the first day should be Monday". The `ISOWeek` input: brnCalendarWeekRulesOf gives a Monday start and the week of 4 January, whatever weekStartsOn says.

### when the first month and the last month are the same › when using a custom week start with a max date

110. `rdp-110` **clamps to the end of the custom week** (unit; covered)
     brn-calendar-grid-cut.react-day-picker.spec.ts: "clamps to the end of the custom week".

### when the first month and the last month are the same › when using ISO weeks with a max date

111. `rdp-111` **clamps to the end of the ISO week** (unit; covered)
     brn-calendar-grid-cut.react-day-picker.spec.ts: "clamps to the end of the ISO week".

### when the first month and the last month are different › when not using fixed weeks

112. `rdp-112` **should return an array of dates** (unit; not applicable)
     Ours builds the padded days per displayed month (BrnCalendarRange.months), not one continuous date list across months.

### when the first month and the last month are different › when using a max date

113. `rdp-113` **the last day should be the end of that week** (unit; covered)
     brn-calendar-grid-cut.react-day-picker.spec.ts: "the last day should be the end of that week". Ours builds one grid per shown month: the test checks the last day of the last grid and the number of distinct days over all grids.

### when the first month and the last month are different › when using ISO weeks

114. `rdp-114` **the first day should be Monday** (unit; covered)
     brn-calendar-grid-cut.react-day-picker.spec.ts: "the first day should be Monday".

## packages/react-day-picker/src/helpers/getDays.test.ts

Onto neither: flattening of upstream data classes.

115. `rdp-115` **should return all the days belonging to the calendar by merging the days in the weeks for each month** (unit; not applicable)
     Flattens upstream CalendarMonth/CalendarWeek objects; ours has no such flat list.

## packages/react-day-picker/src/helpers/getDefaultClassNames.test.ts

Onto neither: rdp-* class names, ours styles via data attributes.

116. `rdp-116` **should return the default classnames** (unit; not applicable)
     rdp-* CSS class names; ours styles through data-* attributes and helm classes.

## packages/react-day-picker/src/helpers/getDisplayMonths.test.ts

Onto components: root.months() (brnCalendarMonths) with numberOfMonths, in every mode; no month after endMonth is shown.

### getDisplayMonths

117. `rdp-117` **should return the months to display in the calendar** (unit; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return the months to display in the calendar".
118. `rdp-118` **should return the months to display in the calendar when the number of months is greater than 1** (unit; covered)
     libs/brain/calendar/src/lib/mode/brn-calendar-range-months.spec.ts: "renders the given number of consecutive months [ngdp-78, ng-dp-27]".
119. `rdp-119` **should return the months to display in the calendar when passing a max date** (unit; covered)
     brn-calendar-grid-cut.react-day-picker.spec.ts: "should return the months to display in the calendar when passing a max date". brnCalendarMonths shows no month after context.navEnd (endMonth).

## packages/react-day-picker/src/helpers/getFocusableDate.test.ts

Onto components: keyboard moves are brnCalendarKeyMove with brnCalendarFindEnabled, the adapter only adds/subtracts; year moves are Shift+PageUp/PageDown or Shift+ArrowUp/ArrowDown, month moves PageUp/PageDown or Shift+ArrowLeft/ArrowRight, and Home/End move within the week by default.

120. `rdp-120` **'should move ${moveDir} by ${moveBy}'** (browser; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should move %s". Day, week, month and year, before and after; the year move is Shift+PageUp and Shift+PageDown.
121. `rdp-121` **'should move ${moveDir} by ${moveBy}'** (browser; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should move %s". Home and End with homeEndScope week, the default.
122. `rdp-122` **'should move ${moveDir} by ${moveBy} when ISOWeek is true'** (browser; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should move %s when ISOWeek is true". Home and End with the week rules of ISOWeek.
123. `rdp-123` **should not move before startMonth** (unit; covered)
     libs/brain/calendar/src/lib/utils/find-enabled-date.spec.ts: "stops at a boundary when the search moves away from the allowed range [ngdp-63, ng-dp-25]". Ours stays put at min/max instead of clamping to the start/end month.
124. `rdp-124` **should not move after endMonth** (unit; covered)
     libs/brain/calendar/src/lib/utils/find-enabled-date.spec.ts: "stops at a boundary when the search moves away from the allowed range [ngdp-63, ng-dp-25]". Ours stays put at min/max instead of clamping to the start/end month.

## packages/react-day-picker/src/helpers/getFormatters.test.ts

Onto components: injectHlmCalendarSettings merges inputs over provideHlmCalendarConfig over the text defaults; these are format settings and label strings, not formatter functions.

125. `rdp-125` **returns default formatters when custom formatters are not provided** (unit; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: "returns default formatters when custom formatters are not provided". Difference: the month select shows the short name ("Nov"), as the shadcn calendar does.
126. `rdp-126` **merges custom formatters with default formatters** (unit; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: "merges custom formatters with default formatters". Ours has format settings, not formatter functions: a configured weekdayFormat applies and the caption and day keep their defaults.

## packages/react-day-picker/src/helpers/getInitialMonth.test.ts

Onto components: the pristine place of the model (selected date ?? defaultFocusedDate ?? today, settled on an enabled day inside min/max) or the month input when set; the start-of-month maths is adapter.startOfMonth.

127. `rdp-127` **return start of month** (unit; covered)
     libs/brain/date-time/src/lib/native-date-adapter.spec.ts: "startOfMonth() should return the start of the month". The displayed month is adapter.startOfMonth(focusedDate).

### when no startMonth or endMonth is given › when month is in context

128. `rdp-128` **return that month** (browser; covered)
     brn-calendar-month.react-day-picker.spec.ts: "return that month". The month input wins over defaultFocusedDate (our defaultMonth) and today.

### when no startMonth or endMonth is given › when defaultMonth is in context and no month is given

129. `rdp-129` **return that month** (browser; covered)
     libs/brain/calendar/src/lib/mode/brn-calendar-range-months.spec.ts: "renders the given number of consecutive months [ngdp-78, ng-dp-27]". defaultFocusedDate is our defaultMonth: the first displayed month is its month.

### when no startMonth or endMonth is given › when no month or defaultMonth

130. `rdp-130` **return the today month** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "return the today month".

### when startMonth is given and is after the default initial month

131. `rdp-131` **return the startMonth** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "return the startMonth".

### when endMonth is given › when endMonth is before the default initial month › when the number of month is 1

132. `rdp-132` **returns the endMonth as the initial month so the last displayed month does not exceed endMonth** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "returns the endMonth as the initial month so the last displayed month does not exceed endMonth".

### when endMonth is given › when endMonth is before the default initial month › when the number of month is 3

133. `rdp-133` **returns the initial month so that initialMonth + 2 months = endMonth (last displayed month is endMonth)** (browser; covered)
     brn-calendar-grid-cut.react-day-picker.spec.ts: "returns the initial month so that initialMonth + 2 months = endMonth (last displayed month is endMonth)". brnCalendarCappedMonth, for the month input and for the first month of a pristine calendar; max alone does not shift it.

## packages/react-day-picker/src/helpers/getLabels.test.ts

Onto components: labels are hlm-calendar strings (labels input over provideHlmCalendarConfig over defaults); locale label packs do not exist.

### getLabels

134. `rdp-134` **uses locale string labels when custom labels are not provided** (unit; missing feature)
     No bundled translated labels or locale label sets: hlm-calendar labels are strings (English defaults) replaced through provideHlmCalendarConfig or the labels input.
135. `rdp-135` **uses locale label functions when available** (unit; missing feature)
     No bundled translated labels or locale label sets: hlm-calendar labels are strings (English defaults) replaced through provideHlmCalendarConfig or the labels input.
136. `rdp-136` **custom labels override locale labels** (unit; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: "custom labels override locale labels". The labels input wins over the labels of provideHlmCalendarConfig.
137. `rdp-137` **falls back to defaults when locale does not define a label** (unit; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: "falls back to defaults when locale does not define a label". A label the configuration leaves out keeps its English default.
138. `rdp-138` **uses Italian locale label translations** (unit; missing feature)
     No bundled translated labels or locale label sets: hlm-calendar labels are strings (English defaults) replaced through provideHlmCalendarConfig or the labels input.
139. `rdp-139` **uses French locale label translations** (unit; missing feature)
     No bundled translated labels or locale label sets: hlm-calendar labels are strings (English defaults) replaced through provideHlmCalendarConfig or the labels input.

## packages/react-day-picker/src/helpers/getMonthOptions.test.ts

Onto components: brnCalendarMonthSelect.options() (brnCalendarMonthOptions); months outside min/max are flagged disabled.

### return correct dropdown options

140. `rdp-140` **when navStart and navEnd are defined** (unit; covered)
     brn-calendar-months.react-day-picker.spec.ts: "when navStart and navEnd are defined". min and max are our navStart and navEnd; the labels are the helm calendar's (rdp-125).
141. `rdp-141` **when navStart and navEnd are undefined** (unit; covered)
     brn-calendar-months.react-day-picker.spec.ts: "when navStart and navEnd are undefined".
142. `rdp-142` **when less than 12 months between start and end month** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "when less than 12 months between start and end month". The disabled flag of every month option; the labels are the helm calendar's (rdp-125).
143. `rdp-143` **return undefined when navStart is undefined** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "return undefined when navStart is undefined". The disabled flag of every month option with only max set.
144. `rdp-144` **return undefined when navEnd is undefined** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "return undefined when navEnd is undefined". The disabled flag of every month option with only min set.
145. `rdp-145` **when navStart is after displayMonth** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "when navStart is after displayMonth". The disabled flag of every month option.
146. `rdp-146` **when navEnd is before displayMonth** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "when navEnd is before displayMonth". The disabled flag of every month option.
147. `rdp-147` **when navStart and navEnd are within the same year** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "when navStart and navEnd are within the same year". The disabled flag of every month option.

## packages/react-day-picker/src/helpers/getMonths.test.ts

Onto components: brnCalendarWeeks builds the weeks of a month and root.months() the months; ISO, reverse and fixed weeks do not exist.

148. `rdp-148` **should return the correct months without ISO weeks and reverse months** (unit; covered)
     brn-calendar-months.react-day-picker.spec.ts: "should return the correct months without ISO weeks and reverse months".
149. `rdp-149` **should handle ISO weeks** (unit; covered)
     brn-calendar-nav-months.react-day-picker.spec.ts: "should handle ISO weeks".
150. `rdp-150` **should handle reverse months** (unit; covered)
     hlm-calendar.react-day-picker.spec.ts: "should handle reverse months". reverseMonths on hlm-calendar with two months: the grids are June 2023, then May 2023.
151. `rdp-151` **should handle fixed weeks** (unit; covered)
     brn-calendar-months.react-day-picker.spec.ts: "should handle fixed weeks".
152. `rdp-152` **should handle months with no dates** (unit; not applicable)
     Edge case of upstream getMonths with an empty date list; ours always derives the days from the month.

## packages/react-day-picker/src/helpers/getNavMonth.test.ts

Onto components partly: our navigation range is min/max (day-precise) and startMonth/endMonth; the year list runs from the startMonth year (or today's year minus yearsBefore) to the endMonth year (or today's year plus yearsAfter, 0 by default).

### when "startMonth" is not set

153. `rdp-153` **"startMonth" should be undefined** (unit; not applicable)
     A getNavMonth helper case; ours keeps startMonth and endMonth as given and turns them into navStart and navEnd in brnCalendarNavMonths (rdp-158, rdp-159), next to the day-precise min and max.

### when "startMonth" is set

154. `rdp-154` **"startMonth" should be the start of that month** (unit; not applicable)
     A getNavMonth helper case; ours keeps startMonth and endMonth as given and turns them into navStart and navEnd in brnCalendarNavMonths (rdp-158, rdp-159), next to the day-precise min and max.

### when "endMonth" is set

155. `rdp-155` **"endMonth" should be the end of that month** (unit; not applicable)
     A getNavMonth helper case; ours keeps startMonth and endMonth as given and turns them into navStart and navEnd in brnCalendarNavMonths (rdp-158, rdp-159), next to the day-precise min and max.

### when "captionLayout" is "%s"

156. `rdp-156` **"startMonth" should be 100 years ago** (unit; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: ""startMonth" should be 100 years ago when "captionLayout" is "%s"". The first option of the year select is today's year minus yearsBefore (100).
157. `rdp-157` **"endMonth" should be the end of this year** (unit; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "\"endMonth\" should be the end of this year". The default yearsAfter is 0, so the year select ends at this year; yearsAfter: 10 keeps the 1.x list (row `calendar-year-dropdown-bounds` of `calendar-1x`).

### when "captionLayout" is "%s" › when "startMonth" is set

158. `rdp-158` **"startMonth" should be the start of that month** (browser; covered)
     brn-calendar-nav-months.react-day-picker.spec.ts: "'startMonth' should be the start of that month". brnCalendarNavMonths.

### when "captionLayout" is "%s" › when "endMonth" is set

159. `rdp-159` **"endMonth" should be the end of that month** (browser; covered)
     brn-calendar-nav-months.react-day-picker.spec.ts: "'endMonth' should be the end of that month". brnCalendarNavMonths.

### when "captionLayout" is "dropdown-months"

160. `rdp-160` **"startMonth" should be undefined** (unit; not applicable)
     Upstream nav range for captionLayout dropdown-months; ours has no nav range separate from min/max.
161. `rdp-161` **"endMonth" should be undefined** (unit; not applicable)
     Upstream nav range for captionLayout dropdown-months; ours has no nav range separate from min/max.

## packages/react-day-picker/src/helpers/getNextFocus.test.tsx

Onto components: brnCalendarFindEnabled / brnCalendarResolve in the calendar-next model skip disabled days; hidden days do not exist.

162. `rdp-162` **should return 'undefined' if 'attempt' exceeds 365** (unit; covered)
     brn-calendar-marks.react-day-picker.spec.ts: "should return `undefined` if `attempt` exceeds 365". Ours gives up after 3660 days and stays on the focused day.
163. `rdp-163` **should return the focus date if it is not disabled or hidden** (browser; covered)
     brn-calendar-marks.react-day-picker.spec.ts: "should return the focus date if it is not disabled or hidden".
164. `rdp-164` **should return the next focus date if it is disabled** (browser; covered)
     brn-calendar-marks.react-day-picker.spec.ts: "should return the next focus date if it is disabled".
165. `rdp-165` **should return the next focus date if it is hidden** (browser; covered)
     brn-calendar-nav-months.react-day-picker.spec.ts: "should return the next focus date if it is hidden". A hidden day is skipped as a disabled one (brnCalendarFindEnabled).

## packages/react-day-picker/src/helpers/getNextMonth.test.ts

Onto components: BrnCalendarNextMonth, through the step of the model; pagedNavigation and disableNavigation are inputs of the calendar root.

### when number of months is 1 › when the navigation is disabled

166. `rdp-166` **the next month is undefined** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "the next month is undefined". disableNavigation blocks the next button.

### when number of months is 1 › when in the navigable range

167. `rdp-167` **the next month is not undefined** (browser; covered)
     apps/ui-e2e/src/calendar/calendar.spec.ts: "should navigate to the next month [ngdp-3, ngdp-9, ngdp-10, ngdp-38]".

### when number of months is 1 › when not in the navigable range

168. `rdp-168` **the next month is undefined** (browser; covered)
     libs/brain/calendar/src/lib/brn-calendar-nav-button.spec.ts: "disables next when max is the last day of the focused month [ngdp-14]".

### when displaying 3 months › when the navigation is paged

169. `rdp-169` **the next month is 3 months ahead** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "the next month is 3 months ahead". pagedNavigation moves the next and previous buttons by numberOfMonths.

### when displaying 3 months › when the navigation is paged › when the to-date is ahead less than 3 months

170. `rdp-170` **the next month is undefined** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "the next month is undefined". Next is blocked while max lies in the shown months, paged or not.

### when displaying 3 months › when the navigation is not paged

171. `rdp-171` **the next month is 1 months ahead** (browser; covered)
     libs/brain/calendar/src/lib/mode/brn-calendar-range-months.spec.ts: "navigates one month at a time with the previous and next buttons [ng-dp-27]".

### when displaying 3 months › when the navigation is not paged › when the to-date is ahead less than 3 months

172. `rdp-172` **the next month is undefined** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "the next month is undefined". Next is blocked while max lies in the shown months and previous while min lies in the first shown month.

## packages/react-day-picker/src/helpers/getPreviousMonth.test.ts

Onto components: BrnCalendarPreviousMonth, through the step of the model; pagedNavigation and disableNavigation are inputs of the calendar root.

173. `rdp-173` **should return undefined if navigation is disabled** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "should return undefined if navigation is disabled". disableNavigation blocks the previous button.
174. `rdp-174` **should return the previous month if startMonth is not provided** (browser; covered)
     apps/ui-e2e/src/calendar/calendar.spec.ts: "should navigate to the previous month [ngdp-4, ngdp-20, ngdp-21, ngdp-39]".
175. `rdp-175` **should return undefined if the previous month is before the startMonth** (browser; covered)
     libs/brain/calendar/src/lib/brn-calendar-nav-button.spec.ts: "disables previous when min is the first day of the focused month [ngdp-25]".
176. `rdp-176` **should return the correct previous month when pagedNavigation is true** (browser; covered)
     brn-calendar-months.react-day-picker.spec.ts: "should return the correct previous month when pagedNavigation is true". A page that would pass min starts at the month of min.

## packages/react-day-picker/src/helpers/getStyleForModifiers.test.ts

Onto neither: React inline-style API, ours styles via data attributes.

177. `rdp-177` **applies modifier styles to the base style** (browser; not applicable)
     React modifiersStyles inline-style API; ours styles states through data-* attributes and classes.
178. `rdp-178` **ignores modifiers that are not active** (browser; not applicable)
     React modifiersStyles inline-style API; ours styles states through data-* attributes and classes.
179. `rdp-179` **combines multiple active modifier styles** (browser; not applicable)
     React modifiersStyles inline-style API; ours styles states through data-* attributes and classes.
180. `rdp-180` **applies the most recent modifier style when there are conflicts** (browser; not applicable)
     React modifiersStyles inline-style API; ours styles states through data-* attributes and classes.

## packages/react-day-picker/src/helpers/getWeekdays.test.ts

Onto components: brnCalendarGrid.weekdays() (brnCalendarWeekdays) is the first padded week, starting on weekStartsOn; brnCalendarWeekday only marks the header cell; no ISO mode.

### when rendered without a locale

181. `rdp-181` **should return 7 days** (unit; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return 7 days".
182. `rdp-182` **should return Sunday as first day** (unit; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return Sunday as first day".

### when week start on %s

183. `rdp-183` **the first date should be weekStartsOn** (unit; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "the first date should be weekStartsOn".

### when using ISO week

184. `rdp-184` **should return Monday as first day** (unit; covered)
     brn-calendar-nav-months.react-day-picker.spec.ts: "should return Monday as first day".

## packages/react-day-picker/src/helpers/getWeeks.test.ts

Onto neither: flattening of upstream data classes.

185. `rdp-185` **should return all the days belonging to the calendar by merging the days in the weeks for each month** (unit; not applicable)
     Flattens upstream CalendarWeek objects; ours has no such list.

## packages/react-day-picker/src/helpers/getYearOptions.test.ts

Onto components: brnCalendarYearOptions (today's year minus yearsBefore to plus yearsAfter); min/max only disable years, they do not cut the list.

186. `rdp-186` **return undefined if navStart or navEnd are not set** (unit; not applicable)
     Ours always offers a year list (default years(): 100 years back, 10 ahead); it never depends on nav bounds.
187. `rdp-187` **return correct dropdown options** (unit; covered)
     brn-calendar-months.react-day-picker.spec.ts: "return correct dropdown options". Difference: without startMonth and endMonth the span is yearsBefore and yearsAfter around today, in ascending order; startMonth and endMonth bound it; min and max only disable options.
188. `rdp-188` **return reversed dropdown options when reverse is true** (unit; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "return reversed dropdown options when reverse is true". Ours is the `reverseYears` input of hlm-calendar; the span 2022 to 2024 comes from yearsBefore and yearsAfter around today.

## packages/react-day-picker/src/helpers/startOfBroadcastWeek.test.ts

Onto neither: no broadcast calendar.

### startOfBroadcastWeek

189. `rdp-189` **startOfBroadcastWeek(%s) should return %s** (unit; missing feature)
     No broadcast calendar: weeks always start on weekStartsOn and the grid is the month padded to full weeks. A `test.each` family, one line.

## packages/react-day-picker/src/helpers/useControlledValue.test.ts

Onto neither: a React controlled-state hook.

### when the value is controlled

190. `rdp-190` **should return the controlled value** (unit; react-only)
     useControlledValue React hook (controlled vs uncontrolled state).

### when the value is controlled › when setting a new value

191. `rdp-191` **should return the controlled value instead** (unit; react-only)
     useControlledValue React hook (controlled vs uncontrolled state).

### when the value is not controlled

192. `rdp-192` **should return the value** (unit; react-only)
     useControlledValue React hook (controlled vs uncontrolled state).

### when the value is not controlled › when setting a new value

193. `rdp-193` **should return the new value** (unit; react-only)
     useControlledValue React hook (controlled vs uncontrolled state).

## packages/react-day-picker/src/labels/labelDayButton.test.ts

Onto components: hlm-calendar day buttons have an aria-label with the full date from Intl (dateStyle full, locale); it has no "Today" or "selected" wording.

### when the day is selected

194. `rdp-194` **return the label** (browser; missing feature)
     calendar-next: hlm-calendar day buttons have an aria-label with the full date (Intl dateStyle full, locale setting); it does not add "selected".

### when the day is today

195. `rdp-195` **return the label** (browser; missing feature)
     calendar-next: hlm-calendar day buttons have an aria-label with the full date (Intl dateStyle full, locale setting); it does not add "Today".
196. `rdp-196` **should return the localized label** (browser; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "should return the localized label". locale es: the aria-label of the day button (Intl dateStyle full).

## packages/react-day-picker/src/labels/labelGrid.test.ts

Onto components: the grid is aria-labelledby the brnCalendarLabel of its month, whose hlm-calendar text is the Intl caption.

197. `rdp-197` **return the label** (browser; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: "return the label".
198. `rdp-198` **returns year-first labels when required** (unit; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "returns year-first labels when required". locale ja: the accessible name of the grid.

## packages/react-day-picker/src/labels/labelGridcell.test.ts

Onto neither: the gridcell has no label; hlm-calendar puts the full-date aria-label on the day button inside it.

199. `rdp-199` **return the label** (browser; missing feature)
     calendar-next: the full-date aria-label is on the hlm-calendar day button (Intl dateStyle full); the gridcell itself has no label.

## packages/react-day-picker/src/labels/labelMonthDropdown.test.ts

Onto components: the hlm-calendar month select has a default aria-label, monthSelectLabel ("Choose the Month").

200. `rdp-200` **should return the label** (browser; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: "should return the label". hlm-calendar gives the month select the default aria-label monthSelectLabel, "Choose the Month" as upstream, replaced through config or the labels input.

## packages/react-day-picker/src/labels/labelNav.test.ts

Onto components: hlm-calendar wraps the previous and next buttons in a nav landmark named by the navLabel string ("Navigation bar" by default, replaced through config or the labels input).

201. `rdp-201` **should return the label** (unit; not applicable)
     Upstream tests a label function; ours is the navLabel string, with no function to call (hlm-calendar-formatters.react-day-picker.spec.ts: "names the landmark of the previous and next buttons", "names that landmark with the label of the labels input"). The nav landmark stays: two calendars on one page need different navLabels, or axe reports landmark-unique; the consumer gives them, as documented on the labels input.

## packages/react-day-picker/src/labels/labelNext.test.ts

Onto components: brnCalendarNextMonth button, aria-label from the hlm-calendar nextMonthLabel string; no locale packs, no month argument.

202. `rdp-202` **returns the default label when no locale translation is provided** (unit; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: "returns the default label when no locale translation is provided". Difference: ours is sentence case, "Go to the next month".
203. `rdp-203` **returns the translated label from the locale when available** (unit; missing feature)
     No bundled translated labels: label strings come only from provideHlmCalendarConfig or the labels input.
204. `rdp-204` **calls the locale label function when provided** (unit; missing feature)
     calendar-next: nextMonthLabel and previousMonthLabel are fixed strings, not functions, so a label cannot name the target month.

## packages/react-day-picker/src/labels/labelPrevious.test.ts

Onto components: brnCalendarPreviousMonth button, aria-label from the hlm-calendar previousMonthLabel string.

205. `rdp-205` **should return the label** (unit; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: "should return the label". Difference: ours is sentence case, "Go to the previous month".

## packages/react-day-picker/src/labels/labelWeekNumber.test.ts

Onto components: the default week number labels of hlm-calendar (hlmCalendarLabelWeekNumber, hlmCalendarLabelWeekNumberHeader).

206. `rdp-206` **should return the label** (unit; covered)
     hlm-calendar-week-number.react-day-picker.spec.ts: "should return the label". hlmCalendarLabelWeekNumber(2) is "Week 2".

## packages/react-day-picker/src/labels/labelWeekNumberHeader.test.ts

Onto components: the default week number labels of hlm-calendar (hlmCalendarLabelWeekNumber, hlmCalendarLabelWeekNumberHeader).

207. `rdp-207` **should return the label** (unit; covered)
     hlm-calendar-week-number.react-day-picker.spec.ts: "should return the label". hlmCalendarLabelWeekNumberHeader() is "Week Number", and it names the column header of hlm-calendar showWeekNumber. Difference forced by accessibility: react-day-picker and shadcn render that column header as an empty th with only an aria-label; ours also puts the label in the header as screen-reader-only text when no formatWeekNumberHeader text is shown, so the header cell has text of its own (axe empty-table-header).

## packages/react-day-picker/src/labels/labelWeekday.test.ts

Onto components: hlm-calendar weekday th abbr, the long weekday name from Intl in the locale setting.

208. `rdp-208` **should return the formatted weekday name** (unit; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: "should return the formatted weekday name". The long name is the abbr of the column header.

### when a locale is passed in

209. `rdp-209` **should format using the locale** (unit; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "should format using the locale". locale es: the abbr of the weekday header is the long weekday name.

## packages/react-day-picker/src/labels/labelYearDropdown.test.ts

Onto components: the hlm-calendar year select has a default aria-label, yearSelectLabel ("Choose the Year").

210. `rdp-210` **should return the label** (browser; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: "should return the label". hlm-calendar gives the year select the default aria-label yearSelectLabel, "Choose the Year" as upstream, replaced through config or the labels input.

## packages/react-day-picker/src/locale.test.ts

Onto neither: we ship no locale packs.

211. `rdp-211` **exports a DayPicker locale with labels for every date-fns locale** (unit; missing feature)
     No locale packs: no exported locales with labels.

## packages/react-day-picker/src/selection/useMulti.test.tsx

Onto components: brnCalendarRoot with mode="multiple" (day-pressed through the model); value is the controlled and defaultValue the uncontrolled selection.

### useMulti

212. `rdp-212` **uses the selected value from props when onSelect is provided** (unit; react-only)
     Controlled selected + onSelect vs internal state of a React hook.
213. `rdp-213` **uses the internally selected value when onSelect is not provided** (browser; covered)
     brn-calendar-selection.react-day-picker.spec.ts: "uses the internally selected value when onSelect is not provided".

## packages/react-day-picker/src/selection/useRange.test.tsx

Onto components: brnCalendarRoot with mode="range". It behaves like upstream resetOnSelect by default, and like upstream without it when resetOnSelect is false; minSelected, maxSelected, excludeDisabled and required are inputs of the root.

### useRange

214. `rdp-214` **initialize with initiallySelected date range** (browser; covered)
     brn-calendar-selection.react-day-picker.spec.ts: "initialize with initiallySelected date range". defaultValue marks the start, the middle and the end and emits nothing.
215. `rdp-215` **update the selected range on select** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "update the selected range on select". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
216. `rdp-216` **reset range if new range exceeds max days** (browser; covered)
     brn-calendar-selection.react-day-picker.spec.ts: "reset range if new range exceeds max days". maxSelected is the longest range in days. Difference: the upstream test ends on a one-day range, because its two presses both read the empty range; here a first press sets only the start (ngdp-79), so the press that would exceed the maximum leaves an open range at the pressed day.
217. `rdp-217` **reset range if new range is less than min days** (browser; covered)
     brn-calendar-selection.react-day-picker.spec.ts: "reset range if new range is less than min days". minSelected is the shortest range in days.
218. `rdp-218` **exclude disabled dates when selecting range** (browser; covered)
     brn-calendar-selection.react-day-picker.spec.ts: "exclude disabled dates when selecting range". excludeDisabled on the root. Difference: the upstream test ends on a one-day range, because its two presses both read the empty range; here the press that would span a disabled day leaves an open range at the pressed day.

### useRange › resetOnSelect

219. `rdp-219` **sets only from when selected is undefined** (browser; covered)
     brn-calendar-selection.react-day-picker.spec.ts: "sets only from when selected is undefined".
220. `rdp-220` **reset range when full range is selected** (browser; covered)
     brn-calendar-selection.react-day-picker.spec.ts: "reset range when full range is selected".
221. `rdp-221` **clears a single-day range when required is false** (browser; covered)
     brn-calendar-selection.react-day-picker.spec.ts: "clears a single-day range when required is false".
222. `rdp-222` **resets to an open range when required is true** (browser; covered)
     brn-calendar-selection.react-day-picker.spec.ts: "resets to an open range when required is true".

### useRange

223. `rdp-223` **uses the selected value from props when onSelect is provided** (unit; react-only)
     Controlled selected + onSelect vs internal state of a React hook.
224. `rdp-224` **uses the internally selected value when onSelect is not provided** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "uses the internally selected value when onSelect is not provided". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).

## packages/react-day-picker/src/selection/useSingle.test.tsx

Onto components: brnCalendarRoot with mode="single" (day-pressed through the model); value is the controlled and defaultValue the uncontrolled selection.

### useSingle

225. `rdp-225` **uses the selected value from props when onSelect is provided** (unit; react-only)
     Controlled selected + onSelect vs internal state of a React hook.
226. `rdp-226` **uses the internally selected value when onSelect is not provided** (browser; covered)
     hlm-calendar-formatters.react-day-picker.spec.ts: "uses the internally selected value when onSelect is not provided".

## packages/react-day-picker/src/types/props.test.tsx

Onto neither: a TypeScript test of React props.

227. `rdp-227` **should type-check** (unit; not applicable)
     TypeScript type test of React DayPicker props.

## packages/react-day-picker/src/useAnimation.test.tsx

Maps onto components (hlm-calendar month change), but we have no month-change animation at all, so it is a missing feature.

### useAnimation › animate prop is falsy

228. `rdp-228` **does not render animated month containers** (browser; not applicable)
     We have no animate option, so there are no animated containers to leave out.
229. `rdp-229` **does not render animated caption containers** (browser; not applicable)
     We have no animate option, so there are no animated containers to leave out.
230. `rdp-230` **does not render animated weekday containers** (browser; not applicable)
     We have no animate option, so there are no animated containers to leave out.
231. `rdp-231` **does not render animated week containers** (browser; not applicable)
     We have no animate option, so there are no animated containers to leave out.

### useAnimation › animate prop is true › when rendering two months

232. `rdp-232` **renders two animated month containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
233. `rdp-233` **renders two animated caption containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
234. `rdp-234` **renders two animated weekday containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
235. `rdp-235` **renders two animated week containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.

### useAnimation › animate prop is true › when rendering two months › when navigating to the next month

236. `rdp-236` **keeps snapshots for four animated month containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
237. `rdp-237` **keeps snapshots for four animated caption containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
238. `rdp-238` **keeps snapshots for four animated weekday containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
239. `rdp-239` **keeps snapshots for four animated week containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.

### useAnimation › animate prop is true › when navigating while a month is exiting

240. `rdp-240` **keeps February as the exiting month** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
241. `rdp-241` **shows March as the entering month** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.

### useAnimation › animate prop is true › when navigating while a month is exiting › when navigating again

242. `rdp-242` **keeps February as the exiting month** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
243. `rdp-243` **shows April as the entering month** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.

### useAnimation › animate prop is true › when navigating after a previous animation ends

244. `rdp-244` **shows April as the exiting month** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
245. `rdp-245` **shows May as the entering month** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
246. `rdp-246` **renders two animated month containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
247. `rdp-247` **renders two animated caption containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
248. `rdp-248` **renders two animated weekday containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
249. `rdp-249` **renders two animated week containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
250. `rdp-250` **clears the previous caption enter class** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
251. `rdp-251` **clears the previous weeks enter class** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.

### useAnimation › animate prop is true › when entering month is after the exiting month

252. `rdp-252` **marks the exiting caption before exit** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
253. `rdp-253` **marks the entering caption after enter** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
254. `rdp-254` **marks the exiting weeks before exit** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
255. `rdp-255` **marks the entering weeks after enter** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.

### useAnimation › animate prop is true › when entering month is before the exiting month

256. `rdp-256` **marks the exiting caption after exit** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
257. `rdp-257` **marks the entering caption before enter** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
258. `rdp-258` **marks the exiting weeks after exit** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
259. `rdp-259` **marks the entering weeks before enter** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.

### useAnimation › animate prop is true › when a month is exiting

260. `rdp-260` **renders one animated nav container** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
261. `rdp-261` **renders two animated month containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
262. `rdp-262` **renders two animated caption containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
263. `rdp-263` **renders two animated weekday containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
264. `rdp-264` **renders two animated week containers** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
265. `rdp-265` **isolates the root container** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
266. `rdp-266` **places the nav container above the exiting month** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
267. `rdp-267` **positions the exiting month container relatively** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
268. `rdp-268` **hides overflow for the exiting month container** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
269. `rdp-269` **hides overflow for the entering month container** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
270. `rdp-270` **disables pointer events for the entering month container** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
271. `rdp-271` **positions the entering month container absolutely** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
272. `rdp-272` **hides the entering month from assistive technology** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
273. `rdp-273` **hides the exiting weekday container** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
274. `rdp-274` **marks the entering caption after enter** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
275. `rdp-275` **marks the entering weeks after enter** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.

### useAnimation › animate prop is true › when a month is exiting › when the animation ends

276. `rdp-276` **keeps one animated nav container** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
277. `rdp-277` **keeps one animated month container** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
278. `rdp-278` **keeps one animated caption container** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
279. `rdp-279` **keeps one animated weekday container** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
280. `rdp-280` **keeps one animated week container** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
281. `rdp-281` **clears root isolation** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
282. `rdp-282` **clears nav stacking** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
283. `rdp-283` **clears relative month positioning** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
284. `rdp-284` **clears month overflow clipping** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
285. `rdp-285` **clears the caption enter class** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.
286. `rdp-286` **clears the weeks enter class** (browser; missing feature)
     No month-change animation: hlm-calendar swaps the grid at once, no animate input, no entering/exiting month containers.

## packages/react-day-picker/src/useDayPicker.test.tsx

Neither: it checks that a React hook returns a mocked React context unchanged.

### useDayPicker

287. `rdp-287` **should return the context value when used within a DayPicker provider** (browser; react-only)
     useDayPicker returns a mocked React context value as is.

### useDayPicker › when returning public calendar context values

288. `rdp-288` **keeps the displayed month date as a Date** (browser; react-only)
     useDayPicker returns a mocked React context value as is.
289. `rdp-289` **keeps the displayed month date value** (browser; react-only)
     useDayPicker returns a mocked React context value as is.
290. `rdp-290` **keeps the next month as a Date** (browser; react-only)
     useDayPicker returns a mocked React context value as is.
291. `rdp-291` **keeps the next month value** (browser; react-only)
     useDayPicker returns a mocked React context value as is.
292. `rdp-292` **keeps the previous month as a Date** (browser; react-only)
     useDayPicker returns a mocked React context value as is.
293. `rdp-293` **keeps the previous month value** (browser; react-only)
     useDayPicker returns a mocked React context value as is.
294. `rdp-294` **keeps the selected value as a Date** (browser; react-only)
     useDayPicker returns a mocked React context value as is.
295. `rdp-295` **keeps the selected value** (browser; react-only)
     useDayPicker returns a mocked React context value as is.
296. `rdp-296` **calls goToMonth with the target Date** (browser; react-only)
     useDayPicker returns a mocked React context value as is.
297. `rdp-297` **calls isSelected with the selected Date** (browser; react-only)
     useDayPicker returns a mocked React context value as is.

## packages/react-day-picker/src/utils/addToRange.test.ts

Onto components: brnCalendarRangeAfterPress in the calendar-next model (a pure function behind mode range of brnCalendarRoot); the open-range cases and the restart of a complete range match ours.

### addToRange

298. `rdp-298` **add a date to an undefined range** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "add a date to an undefined range". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
299. `rdp-299` **add a date to an empty range** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "add a date to an empty range". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
300. `rdp-300` **add a date to an incomplete range with same start date and min = 0** (browser; covered)
     brn-calendar-range.react-day-picker.spec.ts: "add a date to an incomplete range with same start date and min = 0".
301. `rdp-301` **add a date to an incomplete range with same start date and min > 0** (browser; covered)
     brn-calendar-range.react-day-picker.spec.ts: "add a date to an incomplete range with same start date and min > 0". minSelected 1.
302. `rdp-302` **add a date to an incomplete range with same start date and min > 0 and required** (browser; covered)
     brn-calendar-range.react-day-picker.spec.ts: "add a date to an incomplete range with same start date and min > 0 and required". The open range stays and no change is emitted.
303. `rdp-303` **add a date to an incomplete range with earlier date** (browser; covered)
     brn-calendar-range.react-day-picker.spec.ts: "add a date to an incomplete range with earlier date".
304. `rdp-304` **add a date to an incomplete range with later date** (browser; covered)
     brn-calendar-range.react-day-picker.spec.ts: "add a date to an incomplete range with later date".
305. `rdp-305` **preserves Date endpoint instances when completing a range** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "preserves Date endpoint instances when completing a range". The model function (brnCalendarRangeAfterPress) returns both instances it was given. In the calendar the end is the start of the pressed day from the date adapter.
306. `rdp-306` **add a date to a complete range with same start and end date** (browser; covered)
     brn-calendar-range.react-day-picker.spec.ts: "add a date to a complete range with same start and end date".
307. `rdp-307` **add a date to a complete range with same start date** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "add a date to a complete range with same start date". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
308. `rdp-308` **add a date to a complete range with same end date** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "add a date to a complete range with same end date". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
309. `rdp-309` **add a date when inside the range** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "add a date when inside the range". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
310. `rdp-310` **add an earlier date to a complete range** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "add an earlier date to a complete range". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
311. `rdp-311` **add a later date to a complete range** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "add a later date to a complete range". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
312. `rdp-312` **add a date with min > 0** (browser; covered)
     brn-calendar-range.react-day-picker.spec.ts: "add a date with min > 0". minSelected 1.
313. `rdp-313` **add a date with max > 0** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "add a date with max > 0". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
314. `rdp-314` **add a date with required set to true** (browser; covered)
     brn-calendar-range-extend.react-day-picker.spec.ts: "add a date with required set to true". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
315. `rdp-315` **when exceeding max, set the start of the range** (browser; covered)
     brn-calendar-range.react-day-picker.spec.ts: "when exceeding max, set the start of the range". maxSelected 2; a press on a complete range restarts it at the pressed day with or without a maximum.
316. `rdp-316` **when below min, set the start of the range** (browser; covered)
     brn-calendar-range.react-day-picker.spec.ts: "when below min, set the start of the range". minSelected 5; a press on a complete range restarts it at the pressed day with or without a minimum.

## packages/react-day-picker/src/utils/convertMatchersToTimeZone.test.ts

Onto components: the timeZone input of brnCalendarRoot and BrnZonedDateAdapter; ours has no TZDate.

### convertMatchersToTimeZone › when argument is a date

317. `rdp-317` **returns a TZDate instance** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "returns a TZDate instance". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).
318. `rdp-318` **uses the provided time zone offset** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "uses the provided time zone offset". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).

### convertMatchersToTimeZone › when argument is a date array matcher

319. `rdp-319` **converts each date entry to a TZDate instance** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "converts each date entry to a TZDate instance". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).

### convertMatchersToTimeZone › when argument is a date range

320. `rdp-320` **converts the from date** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "converts the from date". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).
321. `rdp-321` **converts the to date** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "converts the to date". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).

### convertMatchersToTimeZone › when argument is a date interval

322. `rdp-322` **converts the before date** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "converts the before date". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).
323. `rdp-323` **converts the after date** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "converts the after date". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).

### convertMatchersToTimeZone › when argument is a before matcher

324. `rdp-324` **converts the before value** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "converts the before value". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).

### convertMatchersToTimeZone › when argument is an after matcher

325. `rdp-325` **converts the after value** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "converts the after value". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).

### convertMatchersToTimeZone › when argument is an array of matchers

326. `rdp-326` **converts each range entry** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "converts each range entry". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).
327. `rdp-327` **converts each after entry** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "converts each after entry". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).

### convertMatchersToTimeZone › when argument is undefined

328. `rdp-328` **returns undefined** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "returns undefined". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).

### convertMatchersToTimeZone › when argument is a boolean

329. `rdp-329` **returns the same boolean value** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "returns the same boolean value". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).

### convertMatchersToTimeZone › when argument is a matcher function

330. `rdp-330` **returns the same function reference** (unit; covered)
     brn-calendar-time-zone.react-day-picker.spec.ts: "returns the same function reference". Ours has no TZDate: matchers keep their native dates and brnCalendarDateMatches reads them through the BrnZonedDateAdapter of the timeZone input, so a matcher date counts on its day in the zone (Pacific/Honolulu here).

## packages/react-day-picker/src/utils/dateMatchModifiers.test.ts

Onto components partly: min, max, disabled and dateDisabled (combined in brnCalendarDayDisabled) stand for after/before/boolean/function matchers; the other matcher types do not exist.

### when the matcher is a boolean

331. `rdp-331` **should return the boolean** (browser; covered)
     brn-calendar-marks.react-day-picker.spec.ts: "should return the boolean". The disabled input disables every day.

### when matching the same day

332. `rdp-332` **should return true** (unit; covered)
     brn-calendar-matchers.react-day-picker.spec.ts: "should return true". brnCalendarDateMatches: dateDisabled, dateHidden and each modifier take the upstream matchers (a date, dates, from/to, before, after, an interval, dayOfWeek, a function, a boolean), one or a list.

### when matching an array of dates including the day

333. `rdp-333` **should return true** (unit; covered)
     brn-calendar-matchers.react-day-picker.spec.ts: "should return true". brnCalendarDateMatches: dateDisabled, dateHidden and each modifier take the upstream matchers (a date, dates, from/to, before, after, an interval, dayOfWeek, a function, a boolean), one or a list.

### when matching date range

334. `rdp-334` **should return true** (unit; covered)
     brn-calendar-matchers.react-day-picker.spec.ts: "should return true". brnCalendarDateMatches: dateDisabled, dateHidden and each modifier take the upstream matchers (a date, dates, from/to, before, after, an interval, dayOfWeek, a function, a boolean), one or a list.

### when matching the day of week

335. `rdp-335` **should return true** (unit; covered)
     brn-calendar-matchers.react-day-picker.spec.ts: "should return true". brnCalendarDateMatches: dateDisabled, dateHidden and each modifier take the upstream matchers (a date, dates, from/to, before, after, an interval, dayOfWeek, a function, a boolean), one or a list.

### when matching date interval (closed)

336. `rdp-336` **should return true for the included day** (unit; covered)
     brn-calendar-matchers.react-day-picker.spec.ts: "should return true for the included day". brnCalendarDateMatches: dateDisabled, dateHidden and each modifier take the upstream matchers (a date, dates, from/to, before, after, an interval, dayOfWeek, a function, a boolean), one or a list.

### when matching date interval (open)

337. `rdp-337` **should return false** (unit; covered)
     brn-calendar-matchers.react-day-picker.spec.ts: "should return false". brnCalendarDateMatches: dateDisabled, dateHidden and each modifier take the upstream matchers (a date, dates, from/to, before, after, an interval, dayOfWeek, a function, a boolean), one or a list.
338. `rdp-338` **should return true for the days before** (unit; covered)
     brn-calendar-matchers.react-day-picker.spec.ts: "should return true for the days before". brnCalendarDateMatches: dateDisabled, dateHidden and each modifier take the upstream matchers (a date, dates, from/to, before, after, an interval, dayOfWeek, a function, a boolean), one or a list.
339. `rdp-339` **should return true for the days after** (unit; covered)
     brn-calendar-matchers.react-day-picker.spec.ts: "should return true for the days after". brnCalendarDateMatches: dateDisabled, dateHidden and each modifier take the upstream matchers (a date, dates, from/to, before, after, an interval, dayOfWeek, a function, a boolean), one or a list.

### when matching the date after

340. `rdp-340` **should return true** (browser; covered)
     brn-calendar-marks.react-day-picker.spec.ts: "should return true". max is our "after" bound: a day after it is marked disabled.

### when matching the date before

341. `rdp-341` **should return true** (browser; covered)
     brn-calendar-marks.react-day-picker.spec.ts: "should return true". min is our "before" bound: a day before it is marked disabled.

### when the matcher is a function

342. `rdp-342` **should return the result of the function** (browser; covered)
     brn-calendar-marks.react-day-picker.spec.ts: "should return the result of the function". dateDisabled is our function matcher.

## packages/react-day-picker/src/utils/rangeContainsDayOfWeek.test.ts

Onto neither: helper of upstream excludeDisabled; calendar-next has excludeDisabled for mode range but walks the span day by day, with no dayOfWeek matcher and no containment helper.

### should return false

343. `rdp-343` **'range from ${range.from} to ${range.to} should not contain ${JSON.stringify(dayOfWeek)}'** (unit; covered)
     brn-calendar-matchers.react-day-picker.spec.ts: "range from $0.from to $0.to should not contain %j". brnCalendarRangeContainsDayOfWeek. A `test.each` family, one line.

### should return true

344. `rdp-344` **'range from ${range.from} to ${range.to} should contain ${JSON.stringify(dayOfWeek)}'** (unit; covered)
     brn-calendar-matchers.react-day-picker.spec.ts: "range from $0.from to $0.to should contain %j". brnCalendarRangeContainsDayOfWeek. A `test.each` family, one line.

## packages/react-day-picker/src/utils/rangeContainsModifiers.test.ts

Onto neither: helper of upstream excludeDisabled over the matcher union; calendar-next has excludeDisabled for mode range (span walked day by day against dateDisabled) but no matcher union and no containment helper.

### when the matcher is a boolean

345. `rdp-345` **should return the boolean** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return the boolean". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.

### when matching a single date

346. `rdp-346` **should return true when matching a date in the range** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching a date in the range". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
347. `rdp-347` **should return true when matching the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "from" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
348. `rdp-348` **should return true when matching the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "to" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
349. `rdp-349` **should return false on the edge of the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false on the edge of the "from" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
350. `rdp-350` **should return false on the edge of the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false on the edge of the "to" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.

### when matching an array of dates

351. `rdp-351` **should return true** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
352. `rdp-352` **should return false** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.

### when matching date range

353. `rdp-353` **should return true when matching the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "from" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
354. `rdp-354` **should return true when matching the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "to" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
355. `rdp-355` **should return true when date range contains matcher** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when date range contains matcher". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
356. `rdp-356` **should return true when matcher contains date range** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matcher contains date range". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
357. `rdp-357` **should return false on the edge of the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false on the edge of the "from" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
358. `rdp-358` **should return false on the edge of the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false on the edge of the "to" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
359. `rdp-359` **should return false if matcher is an incomplete date range** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false if matcher is an incomplete date range". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.

### when matching the day of week

360. `rdp-360` **should return true** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
361. `rdp-361` **should return false** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.

### when matching date interval (closed)

362. `rdp-362` **should return true when matching the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "from" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
363. `rdp-363` **should return true when matching the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "to" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
364. `rdp-364` **should return true when date range contains matcher** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when date range contains matcher". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
365. `rdp-365` **should return true when matcher contains date range** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matcher contains date range". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
366. `rdp-366` **should return false on the edge of the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false on the edge of the "from" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
367. `rdp-367` **should return false on the edge of the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false on the edge of the "to" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.

### when matching date interval (open)

368. `rdp-368` **should return true when matching the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "from" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
369. `rdp-369` **should return true when matching the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "to" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
370. `rdp-370` **should return false when date range is not part of the matcher** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false when date range is not part of the matcher". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.

### when matching the date after

371. `rdp-371` **should return true when matching the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "from" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
372. `rdp-372` **should return true when matching the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "to" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
373. `rdp-373` **should return false** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.

### when matching the date before

374. `rdp-374` **should return true when matching the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "from" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
375. `rdp-375` **should return true when matching the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "to" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
376. `rdp-376` **should return false** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.

### when the matcher is a function

377. `rdp-377` **should return true when matching the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "from" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
378. `rdp-378` **should return true when matching the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "to" date". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.
379. `rdp-379` **should return false** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false". brnCalendarRangeContainsMatchers is what excludeDisabled asks (brnCalendarRangeAfterPress) with the matchers of dateDisabled.

## packages/react-day-picker/src/utils/rangeIncludesDate.test.ts

Onto components: brnCalendarRangeMarks in the calendar-next model (selected, rangeStart, rangeEnd, rangeMiddle, read through brnCalendarDaySelection); inverted ranges are not normalised.

### when range is missing the "from" date

380. `rdp-380` **should return false** (browser; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return false".

### when range is missing the "to" date

381. `rdp-381` **should return true** (browser; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return true".

### when the range dates are the same as date

382. `rdp-382` **should return true** (browser; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return true".

### when the range dates are the same but not as date

383. `rdp-383` **should return false** (browser; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return false".

### when the range is inverted

384. `rdp-384` **should return true** (browser; covered)
     brn-calendar-dates.react-day-picker.spec.ts: "should return true". The marks do not need the start before the end.

## packages/react-day-picker/src/utils/rangeOverlaps.test.ts

Onto neither: no range-overlap utility.

385. `rdp-385` **should return true when matching the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "from" date". brnCalendarRangeOverlaps, used for a from/to matcher and a closed interval.
386. `rdp-386` **should return true when matching the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when matching the "to" date". brnCalendarRangeOverlaps, used for a from/to matcher and a closed interval.
387. `rdp-387` **should return true when left date range contains right date range** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when left date range contains right date range". brnCalendarRangeOverlaps, used for a from/to matcher and a closed interval.
388. `rdp-388` **should return true when right date range contains left date range** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when right date range contains left date range". brnCalendarRangeOverlaps, used for a from/to matcher and a closed interval.
389. `rdp-389` **should return true when a date range is inverted** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return true when a date range is inverted". brnCalendarRangeOverlaps, used for a from/to matcher and a closed interval.
390. `rdp-390` **should return false on the edge of the "from" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false on the edge of the "from" date". brnCalendarRangeOverlaps, used for a from/to matcher and a closed interval.
391. `rdp-391` **should return false on the edge of the "to" date** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false on the edge of the "to" date". brnCalendarRangeOverlaps, used for a from/to matcher and a closed interval.
392. `rdp-392` **should return false when a date range is inverted** (unit; covered)
     brn-calendar-range-matchers.react-day-picker.spec.ts: "should return false when a date range is inverted". brnCalendarRangeOverlaps, used for a from/to matcher and a closed interval.

## packages/react-day-picker/src/utils/toTimeZone.test.ts

Onto the date adapter: BrnZonedDateAdapter and the timeZone input; ours has no TZDate.

### toTimeZone › when argument is a TZDate already in the target zone

393. `rdp-393` **returns the original instance** (unit; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "returns the original instance". Ours has no TZDate: values stay native Date instants; with the timeZone input a picked day is the midnight of that day in the zone. Fails if the root hands back a copy of the value instead of the given instance.
394. `rdp-394` **preserves Date behavior** (unit; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "preserves Date behavior". Ours has no TZDate: values stay native Date instants; with the timeZone input a picked day is the midnight of that day in the zone.

### toTimeZone › when argument is a TZDate in a different zone

395. `rdp-395` **returns a new instance** (unit; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "returns a new instance". Ours has no TZDate: values stay native Date instants; with the timeZone input a picked day is the midnight of that day in the zone. Fails if a press proposes the current value instance again instead of the pressed day.
396. `rdp-396` **adopts the requested time zone** (unit; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "adopts the requested time zone". Ours has no TZDate: values stay native Date instants; with the timeZone input a picked day is the midnight of that day in the zone.
397. `rdp-397` **preserves Date behavior** (unit; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "preserves Date behavior". Ours has no TZDate: values stay native Date instants; with the timeZone input a picked day is the midnight of that day in the zone. Fails if the zoned adapter returns a non-Date object for a day.

### toTimeZone › when argument is a native Date

398. `rdp-398` **wraps the value as TZDate** (unit; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "wraps the value as TZDate". Ours has no TZDate: BrnZonedDateAdapter (provideZonedDateAdapter) reads a native Date in the zone instead of wrapping it.
399. `rdp-399` **preserves Date behavior** (unit; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "preserves Date behavior". Ours has no TZDate: BrnZonedDateAdapter (provideZonedDateAdapter) reads a native Date in the zone instead of wrapping it. Fails if the zoned adapter returns a non-Date object for a day.
400. `rdp-400` **matches the TZDate ISO output** (unit; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "matches the TZDate ISO output". Ours has no TZDate: BrnZonedDateAdapter (provideZonedDateAdapter) reads a native Date in the zone instead of wrapping it.

## packages/react-day-picker/src/utils/typeguards.test.ts

Onto neither: type guards of the matcher union, which we do not have.

401. `rdp-401` **isDateInterval return true for valid DateInterval** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).
402. `rdp-402` **isDateInterval return false for invalid DateInterval** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).
403. `rdp-403` **isDateRange return true for valid DateRange** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).
404. `rdp-404` **isDateRange return false for invalid DateRange** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).
405. `rdp-405` **isDateAfterType return true for valid DateAfter** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).
406. `rdp-406` **isDateAfterType return false for invalid DateAfter** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).
407. `rdp-407` **isDateBeforeType return true for valid DateBefore** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).
408. `rdp-408` **isDateBeforeType return false for invalid DateBefore** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).
409. `rdp-409` **isDayOfWeekType return true for valid DayOfWeek** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).
410. `rdp-410` **isDayOfWeekType return false for invalid DayOfWeek** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).
411. `rdp-411` **isDatesArray return true for valid array of dates** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).
412. `rdp-412` **isDatesArray return false for invalid array of dates** (unit; not applicable)
     Type guards of the upstream Matcher union; ours has no matcher types to guard (the missing matchers are recorded on dateMatchModifiers).

# react-day-picker examples

`examples/*.test.tsx`: each renders one example component and checks it in the DOM, so every one maps onto our components (and, for locales and calendars, onto the date adapter behind them).

## examples/AsiaSaigonTimezone.test.tsx

Maps onto the date adapter: BrnZonedDateAdapter through the timeZone input, with a historic offset.

413. `rdp-413` **the first row should display 7 days** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "the first row should display 7 days". No noonSafe option: BrnZonedDateAdapter reads every field in the zone through Intl, historic offsets included, so no noon workaround is needed; the port also checks the shown month and the first or last day of the row.

## examples/Buddhist.test.tsx

Maps onto the date adapter: a Buddhist calendar system, which we do not ship (we have Jalali).

414. `rdp-414` **should render BE year with Thai digits in caption** (browser; missing feature)
     No Buddhist calendar adapter (we have native, UTC, Jalali, Luxon).

## examples/BuddhistEn.test.tsx

Maps onto the date adapter: a Buddhist calendar system with Latin digits, which we do not ship.

415. `rdp-415` **should render December 2567 (BE) with latin digits** (browser; missing feature)
     No Buddhist calendar adapter and no numerals option.

## examples/ContainerAttributes.test.tsx

Maps onto components: the ContainerAttributes example renders DayPicker, which is our brain calendar and hlm-calendar.

416. `rdp-416` **should have the "id" attribute** (browser; not applicable)
     Attributes on the calendar host stay on the consumer's own element; there are no props to spread.
417. `rdp-417` **should have the "title" attribute** (browser; not applicable)
     Attributes on the calendar host stay on the consumer's own element; there are no props to spread.
418. `rdp-418` **should have the "lang" attribute** (browser; not applicable)
     Attributes on the calendar host stay on the consumer's own element; there are no props to spread.
419. `rdp-419` **should have the data set attribute** (browser; not applicable)
     Attributes on the calendar host stay on the consumer's own element; there are no props to spread.

## examples/Controlled.test.tsx

Maps onto components: the Controlled example renders DayPicker, which is our brain calendar and hlm-calendar.

### when the "Today" button is clicked

420. `rdp-420` **the button should be disabled** (browser; covered)
     hlm-calendar-controlled.react-day-picker.spec.ts: "the button should be disabled". month and monthChange drive the external button.
421. `rdp-421` **should display the current month** (browser; covered)
     hlm-calendar-controlled.react-day-picker.spec.ts: "should display the current month".

## examples/ControlledMonthFocus.test.tsx

Maps onto components: the ControlledMonthFocus example renders DayPicker, which is our brain calendar and hlm-calendar.

### when J changes the month while a day is focused

422. `rdp-422` **displays the new month** (browser; covered)
     hlm-calendar-controlled.react-day-picker.spec.ts: "displays the new month".
423. `rdp-423` **focuses the selected day in the new month** (browser; covered)
     hlm-calendar-controlled.react-day-picker.spec.ts: "focuses the selected day in the new month".

### when the external button changes the month

424. `rdp-424` **displays the new month** (browser; covered)
     hlm-calendar-controlled.react-day-picker.spec.ts: "displays the new month".
425. `rdp-425` **keeps focus on the external button** (browser; covered)
     hlm-calendar-controlled.react-day-picker.spec.ts: "keeps focus on the external button".

## examples/ControlledSelection.test.tsx

Maps onto components: the ControlledSelection example renders DayPicker, which is our brain calendar and hlm-calendar.

### when a range is selected

426. `rdp-426` **the first day appears selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "the first day appears selected".
427. `rdp-427` **a middle day appears selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "a middle day appears selected".
428. `rdp-428` **the day before the range end appears selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "the day before the range end appears selected".
429. `rdp-429` **the last day appears selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "the last day appears selected".
430. `rdp-430` **the following day does not appear selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "the following day does not appear selected".

### when a third date is clicked

431. `rdp-431` **logs the reset** (browser; not applicable)
     The console log comes from the example's own onSelect handler.
432. `rdp-432` **the original first day does not appear selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "the original first day does not appear selected". A press on a complete range restarts it without a handler.
433. `rdp-433` **the original middle day does not appear selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "the original middle day does not appear selected". A press on a complete range restarts it without a handler.
434. `rdp-434` **the day before the original range end does not appear selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "the day before the original range end does not appear selected". A press on a complete range restarts it without a handler.
435. `rdp-435` **the original last day does not appear selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "the original last day does not appear selected". A press on a complete range restarts it without a handler.
436. `rdp-436` **the reset day appears selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "the reset day appears selected". A press on a complete range restarts it without a handler.
437. `rdp-437` **the following day does not appear selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "the following day does not appear selected". A press on a complete range restarts it without a handler.

## examples/CustomDayButton.test.tsx

Maps onto components: the CustomDayButton example renders DayPicker, which is our brain calendar and hlm-calendar.

438. `rdp-438` **update the footer when a day is double clicked** (browser; not applicable)
     React custom DayButton with context; the consumer owns the cell button and can bind dblclick directly.
439. `rdp-439` **update the footer when a day is single clicked** (browser; not applicable)
     As rdp-438: example handlers on a custom React day button.

## examples/CustomDropdown/CustomDropdown.test.tsx

Maps onto components: the CustomDropdown example renders DayPicker, which is our brain calendar and hlm-calendar.

440. `rdp-440` **should display the month dropdown** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the month dropdown". A native select, not a custom dropdown component.
441. `rdp-441` **should display the year dropdown** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the year dropdown". A native select, not a custom dropdown component.
442. `rdp-442` **change month** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "change month". Ours names the options with the short month ("Dec"), as the shadcn calendar does.

## examples/CustomMultiple.test.tsx

Maps onto components: the CustomMultiple example renders DayPicker, which is our brain calendar and hlm-calendar.

### when a day is clicked

443. `rdp-443` **should appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "should appear as selected". Ours is the multiple mode; there is no onDayClick with custom modifiers.
444. `rdp-444` **should update the footer** (browser; not applicable)
     Footer text is the example's own state rendering.

### when a day is clicked › when a second day is clicked

445. `rdp-445` **the first day should appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "the first day should appear as selected". Ours is the multiple mode; there is no onDayClick with custom modifiers.
446. `rdp-446` **the second day should appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "the second day should appear as selected". Ours is the multiple mode; there is no onDayClick with custom modifiers.
447. `rdp-447` **should update the footer** (browser; not applicable)
     Footer text is the example's own state rendering.

## examples/CustomSingle.test.tsx

Maps onto components: the CustomSingle example renders DayPicker, which is our brain calendar and hlm-calendar.

### when a day is clicked

448. `rdp-448` **the gridcell should appear as selected** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "the gridcell should appear as selected". Ours selects in single mode; there is no onDayClick with custom modifiers.
449. `rdp-449` **should update the footer** (browser; not applicable)
     Footer text is the example's own state rendering.

### when a day is clicked › when clicking the day again

450. `rdp-450` **should not appear as selected** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should not appear as selected".
451. `rdp-451` **should update the footer** (browser; not applicable)
     Footer text is the example's own state rendering.

## examples/CustomWeek.test.tsx

Maps onto components: the CustomWeek example renders DayPicker, which is our brain calendar and hlm-calendar.

### when a day is clicked

452. `rdp-452` **the whole week should appear selected** (browser; covered)
     brn-calendar-composed-press.react-day-picker.spec.ts: "the whole week should appear selected". The consumer passes the week as the modifier "selected" and listens to the click of its own brnCalendarDay button. Difference: there is no calendar without a mode, so the example sets readOnly to keep a press from selecting the day. hlm-calendar has no hook for the click.

### when a day is clicked › when clicking the day again

453. `rdp-453` **the whole week should not be selected** (browser; covered)
     brn-calendar-composed-press.react-day-picker.spec.ts: "the whole week should not be selected". As rdp-452; the click handler reads the marks of the pressed day.

## examples/DefaultMonth.test.tsx

Maps onto components: the DefaultMonth example renders DayPicker, which is our brain calendar and hlm-calendar.

454. `rdp-454` **should display September 1979** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "should display September 1979".

## examples/Disabled.test.tsx

Maps onto components: the Disabled example renders DayPicker, which is our brain calendar and hlm-calendar.

455. `rdp-455` **should not display the previous button** (browser; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "should not display the previous button: like upstream, it shows a blocked one". Difference: the upstream assertion cannot fail and is not ported. It asks for a button named "Previous month", a name no button has there: with disableNavigation packages/react-day-picker/src/components/Nav.tsx:68 still renders "Go to the Previous Month" with aria-disabled. Ours does the same, and the test asserts the blocked button.

### when the first day is focused › when the Arrow Left is pressed

456. `rdp-456` **should still display the same month** (browser; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "should still display the same month". disableNavigation: ArrowLeft on the first day keeps the month and the focused day.

### when the last day is focused › when the Arrow Right is pressed

457. `rdp-457` **should still display the same month** (browser; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "should still display the same month". disableNavigation: ArrowRight on the last day keeps the month and the focused day. Upstream presses ArrowLeft again here; the title says ArrowRight, which is what our test presses.

## examples/DisabledSelectedDate.test.tsx

Maps onto components: the DisabledSelectedDate example renders DayPicker, which is our brain calendar and hlm-calendar.

### selected disabled days

458. `rdp-458` **renders %s with the selected modifier** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "renders %s with the selected modifier". The selected modifier is aria-selected on the cell; the whole calendar is disabled.
459. `rdp-459` **renders %s with the selected style** (browser; covered)
     brn-calendar-composed-press.react-day-picker.spec.ts: "renders March %s with the selected style". Difference: no modifiersStyles input; the consumer binds the style on its own brnCalendarCell from the marks of the cell (as rdp-562).

### unselected disabled days

460. `rdp-460` **does not render %s with the selected modifier** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "does not render %s with the selected modifier". The selected modifier is aria-selected on the cell; the whole calendar is disabled.
461. `rdp-461` **does not render %s with the selected style** (browser; covered)
     brn-calendar-composed-press.react-day-picker.spec.ts: "does not render March %s with the selected style". As rdp-459.

## examples/Dropdown.test.tsx

Maps onto components: the Dropdown example renders DayPicker, which is our brain calendar and hlm-calendar.

462. `rdp-462` **should display the month dropdown** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the month dropdown".
463. `rdp-463` **should display the year dropdown** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the year dropdown".
464. `rdp-464` **should disable the months before startMonth** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should disable the months before startMonth". min is our startMonth. Ours names the options with the short month ("Dec"), as the shadcn calendar does.
465. `rdp-465` **should disable the months after endMonth** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should disable the months after endMonth". max is our endMonth. Ours names the options with the short month ("Dec"), as the shadcn calendar does.

### when choosing a month

466. `rdp-466` **should display the month** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the month". Ours names the options with the short month ("Dec"), as the shadcn calendar does.

### when choosing a year

467. `rdp-467` **should display the year** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the year".
468. `rdp-468` **should display the first available month when selecting a month before startMonth** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the first available month when selecting a month before startMonth". A month or year pick outside min and max shows the nearest month inside them. A year option is disabled only when the whole year lies outside min and max, so the year select of brn-calendar-selects.1x.spec.ts "disables the months and years that lie wholly outside min and max" now leaves 2027 enabled.
469. `rdp-469` **should display the last available month when selecting a month after endMonth** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the last available month when selecting a month after endMonth". A month or year pick outside min and max shows the nearest month inside them.

### when choosing a disabled month

470. `rdp-470` **should display the first available month** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the first available month". The disabled option cannot be chosen, so the month stays.

## examples/DropdownMonths.test.tsx

Maps onto components: the DropdownMonths example renders DayPicker, which is our brain calendar and hlm-calendar.

471. `rdp-471` **should display the month dropdown** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the month dropdown".
472. `rdp-472` **should allow all months** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should allow all months".

## examples/DropdownMultipleMonths.test.tsx

Maps onto components: the DropdownMultipleMonths example renders DayPicker, which is our brain calendar and hlm-calendar.

### when choosing a month from the first dropdown

473. `rdp-473` **should display the month in the first dropdown** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the month in the first dropdown".

### when choosing a month from the third dropdown

474. `rdp-474` **should display the month selected the third dropdown** (browser; covered)
     hlm-calendar-dropdown.react-day-picker.spec.ts: "should display the month selected the third dropdown".

## examples/Ethiopic.test.tsx

Maps onto the date adapter: an Ethiopic calendar system, which we do not ship.

475. `rdp-475` **should render ታህሳስ ፳፻፲፯** (browser; missing feature)
     No Ethiopic calendar adapter.
476. `rdp-476` **dropdown layout renders without crashing** (browser; missing feature)
     No Ethiopic calendar adapter.

## examples/EthiopicLatin.test.tsx

Maps onto the date adapter: an Ethiopic calendar system with Latin digits, which we do not ship.

477. `rdp-477` **should render Tahsas 2017 with latin numerals** (browser; missing feature)
     No Ethiopic calendar adapter or numerals option.

## examples/FixedWeeks.test.tsx

Maps onto components: the FixedWeeks example renders DayPicker, which is our brain calendar and hlm-calendar.

478. `rdp-478` **should render 7 rows** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "should render 7 rows". Difference: no showWeekNumber column; the rows are the weekday row and six weeks.

## examples/FocusRecursive.test.tsx

Maps onto components: the FocusRecursive example renders DayPicker, which is our brain calendar and hlm-calendar.

479. `rdp-479` **the first selected day should have focus** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "the first selected day should have focus". Two Tabs reach the day, not three: the next button is disabled because every day of July is disabled. The fourth ArrowDown stays on June 22.

## examples/FocusedDisabledNav.test.tsx

Maps onto components: the FocusedDisabledNav example renders DayPicker, which is our brain calendar and hlm-calendar.

### FocusedDisabledNav › when navigation receives focus

480. `rdp-480` **focuses the previous button** (browser; covered)
     hlm-calendar-navigation-cases.react-day-picker.spec.ts: "focuses the previous button".

### FocusedDisabledNav › when tabbing through navigation

481. `rdp-481` **does not focus the aria-disabled navigation button** (browser; covered)
     hlm-calendar-navigation-cases.react-day-picker.spec.ts: "does not focus the aria-disabled navigation button". min and max are our startMonth and endMonth.
482. `rdp-482` **focuses today's date after the previous button** (browser; covered)
     hlm-calendar-navigation-cases.react-day-picker.spec.ts: "focuses today's date after the previous button".

### FocusedDisabledNav › when pressing the disabled navigation button

483. `rdp-483` **keeps focus on the disabled navigation button** (browser; covered)
     hlm-calendar-navigation-cases.react-day-picker.spec.ts: "keeps focus on the disabled navigation button". A blocked month button has aria-disabled and tabindex -1 and is not natively disabled.
484. `rdp-484` **marks the disabled navigation button as aria-disabled** (browser; covered)
     hlm-calendar-navigation-cases.react-day-picker.spec.ts: "marks the disabled navigation button as aria-disabled".
485. `rdp-485` **does not disable the navigation button element** (browser; covered)
     hlm-calendar-navigation-cases.react-day-picker.spec.ts: "does not disable the navigation button element".
486. `rdp-486` **does not focus today's date** (browser; covered)
     hlm-calendar-navigation-cases.react-day-picker.spec.ts: "does not focus today's date". A press on a blocked month button is ignored by the model and moves no focus.

## examples/Formatters.test.tsx

Maps onto components: the calendar caption; hlm-calendar has no formatter hook, its caption is Intl.DateTimeFormat of the locale input. In brain the caption is the consumer's text inside brnCalendarLabel.

487. `rdp-487` **should display the autumn emoji** (browser; covered)
     brn-calendar-composed.react-day-picker.spec.ts: "should display the autumn emoji". Difference: no formatters input; the caption is the text the consumer renders inside brnCalendarLabel. hlm-calendar has format settings only.

## examples/FromToMonth.test.tsx

Maps onto components: the FromToMonth example renders DayPicker, which is our brain calendar and hlm-calendar.

488. `rdp-488` **the previous button should be disabled** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the previous button should be disabled". min and max stand for startMonth and endMonth.
489. `rdp-489` **the next button should be enabled** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the next button should be enabled".

### when navigating to the last month

490. `rdp-490` **the previous button should not be disabled** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the previous button should not be disabled".
491. `rdp-491` **the next button should be disabled** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the next button should be disabled".

## examples/FromToYear.test.tsx

Maps onto components: the FromToYear example renders DayPicker, which is our brain calendar and hlm-calendar.

492. `rdp-492` **the previous month button should be disabled** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the previous month button should be disabled".
493. `rdp-493` **the next month button should not be disabled** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the next month button should not be disabled".

### when navigating to the last month

494. `rdp-494` **the previous month button should not be disabled** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the previous month button should not be disabled".
495. `rdp-495` **the next month button should be disabled** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the next month button should be disabled".

## examples/Hebrew.test.tsx

Maps onto the date adapter: a Hebrew calendar system, which we do not ship.

### Hebrew example

496. `rdp-496` **renders Hebrew caption with Hebrew locale defaults** (browser; missing feature)
     No Hebrew calendar adapter.
497. `rdp-497` **renders every day in Tishri 5785** (browser; missing feature)
     No Hebrew calendar adapter.

## examples/HebrewEn.test.tsx

Maps onto the date adapter: a Hebrew calendar system with an English locale, which we do not ship.

498. `rdp-498` **renders English caption when using en-US locale** (browser; missing feature)
     No Hebrew calendar adapter.

## examples/Hijri.test.tsx

Maps onto the date adapter: a Hijri calendar system, which we do not ship.

499. `rdp-499` **renders Ramadan 1446 with Arabic defaults** (browser; missing feature)
     No Hijri calendar adapter.

## examples/HijriEn.test.tsx

Maps onto the date adapter: a Hijri calendar system with an English locale, which we do not ship.

500. `rdp-500` **renders Ramadan 1446 with English locale and Latin digits** (browser; missing feature)
     No Hijri calendar adapter or numerals option.

## examples/Input.test.tsx

Maps onto components: the date picker input (HlmDatePickerInput) bound to the calendar.

501. `rdp-501` **renders a textbox** (browser; covered)
     apps/ui-e2e/src/date-picker/date-picker.spec.ts: "renders the input [ng-dp-5]".
502. `rdp-502` **updates the calendar when a date is typed in** (browser; covered)
     hlm-calendar-input.react-day-picker.spec.ts: "updates the calendar when a date is typed in". The example puts a text field of its own beside hlm-calendar and controls value and month.
503. `rdp-503` **updates the input when a day is picked from the calendar** (browser; covered)
     hlm-calendar-input.react-day-picker.spec.ts: "updates the input when a day is picked from the calendar". The example puts a text field of its own beside hlm-calendar and controls value and month. Upstream only types a date again; ours also picks a day and reads the field.
504. `rdp-504` **clears the selected days when an invalid date is entered** (browser; covered)
     hlm-calendar-input.react-day-picker.spec.ts: "clears the selected days when an invalid date is entered". The example puts a text field of its own beside hlm-calendar and controls value and month. Ours types a valid date first, so that there is a selection to clear.
505. `rdp-505` **updates the month when a date is typed in** (browser; covered)
     hlm-calendar-input.react-day-picker.spec.ts: "updates the month when a date is typed in". The example puts a text field of its own beside hlm-calendar and controls value and month.
506. `rdp-506` **reset the selected date when the field is emptied** (browser; covered)
     hlm-calendar-input.react-day-picker.spec.ts: "reset the selected date when the field is emptied". The example puts a text field of its own beside hlm-calendar and controls value and month.

## examples/InvalidMonth.test.tsx

Maps onto components: the InvalidMonth example renders DayPicker, which is our brain calendar and hlm-calendar.

507. `rdp-507` **should display calendar in a valid month when month prop is invalid** (browser; covered)
     hlm-calendar-controlled.react-day-picker.spec.ts: "should display calendar in a valid month when month prop is invalid". A month input outside min and max shows the nearest month inside them.

## examples/InvalidMonthDefaultLimit.test.tsx

Maps onto components: the InvalidMonthDefaultLimit example renders DayPicker, which is our brain calendar and hlm-calendar.

508. `rdp-508` **should display calendar in December** (browser; missing feature)
     No default navigation limit with dropdowns; the month is not clamped to the years list (now -100 to +10).

## examples/Keyboard.test.tsx

Maps onto components: keyboard navigation of the grid in BrnCalendarDay (brnCalendarKeyMove in the model).

### when text direction is %s › when clicking the previous month button

509. `rdp-509` **should display the previous month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the previous month".

### when text direction is %s › when clicking the next month button

510. `rdp-510` **should display the next month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the next month".

### when text direction is %s › when the first day is focused

511. `rdp-511` **the day button should be focused** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "the day button should be focused".

### when text direction is %s › when the first day is focused › when the Arrow Left is pressed

512. `rdp-512` **should focus the next day** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the next day".
513. `rdp-513` **should display the previous month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the previous month".
514. `rdp-514` **should focus the previous day** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the previous day".

### when text direction is %s › when the first day is focused › when the Shift + Arrow Left is pressed

515. `rdp-515` **should display the next month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the next month". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.
516. `rdp-516` **should focus the first day in the next month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the first day in the next month". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.
517. `rdp-517` **should display the previous month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the previous month". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.
518. `rdp-518` **should focus the last day in the previous month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the last day in the previous month". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.

### when text direction is %s › when the first day is focused › when the Arrow Right is pressed

519. `rdp-519` **should display the previous month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the previous month".
520. `rdp-520` **should focus the previous day** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the previous day".
521. `rdp-521` **should focus the next day** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the next day".

### when text direction is %s › when the first day is focused › when the Shift + Arrow Right is pressed

522. `rdp-522` **should display the previous month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the previous month". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.
523. `rdp-523` **should focus the last day in the previous month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the last day in the previous month". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.
524. `rdp-524` **should display the next month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the next month". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.
525. `rdp-525` **should focus the first day in the next month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the first day in the next month". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.

### when text direction is %s › when the first day is focused › when the Arrow Up is pressed

526. `rdp-526` **should display the previous month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the previous month".
527. `rdp-527` **should focus the day in the previous week** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the day in the previous week".

### when text direction is %s › when the first day is focused › when the Shift + Arrow Up is pressed

528. `rdp-528` **should display the previous year** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the previous year". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.
529. `rdp-529` **should focus the day in the previous year** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the day in the previous year". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.

### when text direction is %s › when the first day is focused › when the Arrow Down is pressed

530. `rdp-530` **should display the same month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the same month".
531. `rdp-531` **should focus the day in the next week** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the day in the next week".

### when text direction is %s › when the first day is focused › when the Shift + Arrow Down is pressed

532. `rdp-532` **should display the next year** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the next year". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.
533. `rdp-533` **should focus the day in the next year** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the day in the next year". Shift with ArrowLeft or ArrowRight moves a month in the reading direction, with ArrowUp or ArrowDown a year.

### when text direction is %s › when the first day is focused › when Page Up is pressed

534. `rdp-534` **should display the previous month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the previous month".
535. `rdp-535` **should focus the day in the previous month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the day in the previous month".

### when text direction is %s › when the first day is focused › when Page Down is pressed

536. `rdp-536` **should display the next month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the next month".
537. `rdp-537` **should focus the day in the next month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the day in the next month".

### when text direction is %s › when the first day is focused › when Shift + Page Up is pressed

538. `rdp-538` **should display the previous year** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the previous year". Shift with PageUp or PageDown moves a year.
539. `rdp-539` **should focus the day in the previous year** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the day in the previous year". Shift with PageUp or PageDown moves a year.

### when text direction is %s › when the first day is focused › when Shift + Page Down is pressed

540. `rdp-540` **should display the next year** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the next year". Shift with PageUp or PageDown moves a year.
541. `rdp-541` **should focus the day in the next yeaer** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the day in the next yeaer". Shift with PageUp or PageDown moves a year.

### when text direction is %s › when the first day is focused › when Home is pressed

542. `rdp-542` **should focus the start of the week** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the start of the week". The homeEndScope default "week" moves Home/End to the first/last enabled day of the week; homeEndScope="month" keeps the 1.x month rule (row `calendar-home-end-week` of `calendar-1x`).

### when text direction is %s › when the first day is focused › when End is pressed

543. `rdp-543` **should focus the end of the week** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the end of the week". The homeEndScope default "week" moves Home/End to the first/last enabled day of the week; homeEndScope="month" keeps the 1.x month rule (row `calendar-home-end-week` of `calendar-1x`).

### when text direction is %s › when the last day is focused › when the Arrow Right is pressed

544. `rdp-544` **should focus the previous day** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the previous day".
545. `rdp-545` **should display the next month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the next month".
546. `rdp-546` **should focus the next day** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the next day".

### when text direction is %s › when the last day is focused › when the Arrow Left is pressed

547. `rdp-547` **should display the next month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the next month".
548. `rdp-548` **should focus the next day** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the next day".
549. `rdp-549` **should display the same month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the same month".
550. `rdp-550` **should focus the previous day** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the previous day".

### when text direction is %s › when the last day is focused › when the Arrow Up is pressed

551. `rdp-551` **should display the same month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the same month".
552. `rdp-552` **should focus the day in the previous week** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the day in the previous week".

### when text direction is %s › when the last day is focused › when the Arrow Down is pressed

553. `rdp-553` **should display the next month** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should display the next month".
554. `rdp-554` **should focus the day in the next week** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the day in the next week".

### when week is set to start on a Monday › when Home is pressed

555. `rdp-555` **should focus the start of the week being Monday** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the start of the week being Monday". The homeEndScope default "week" moves Home/End to the first/last enabled day of the week; homeEndScope="month" keeps the 1.x month rule (row `calendar-home-end-week` of `calendar-1x`).

### when week is set to start on a Monday › when End is pressed

556. `rdp-556` **should focus the end of the week being Sunday** (browser; covered)
     hlm-calendar-keyboard.react-day-picker.spec.ts: "should focus the end of the week being Sunday". The homeEndScope default "week" moves Home/End to the first/last enabled day of the week; homeEndScope="month" keeps the 1.x month rule (row `calendar-home-end-week` of `calendar-1x`).

## examples/ModifiersClassnames.test.tsx

Maps onto components: the modifiers and modifiersClassNames inputs of hlm-calendar.

557. `rdp-557` **the day %s should have the 'my-booked-class' class** (browser; covered)
     hlm-calendar-modifiers.react-day-picker.spec.ts: "the day %s should have the 'my-booked-class' class". The `modifiers` and `modifiersClassNames` inputs of hlm-calendar; the class goes on the cell, as upstream. The modifier is the list of dates of the example.

## examples/ModifiersCustom.test.tsx

Maps onto components: custom day modifiers on calendar cells.

558. `rdp-558` **%s should have the booked style** (browser; covered)
     hlm-calendar-modifiers.react-day-picker.spec.ts: "%s should have the booked style". The modifier is the list of the example: three dates and a from/to range.
559. `rdp-559` **%s should have the booked style** (browser; covered)
     hlm-calendar-modifiers.react-day-picker.spec.ts: "%s should have the booked style". The negative case of rdp-558: a day that matches no modifier has no class.

## examples/ModifiersDisabled.test.tsx

Maps onto components: disabled days in the calendar via dateDisabled.

560. `rdp-560` **the day %s should be disabled** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the day %s should be disabled". One test for the four days.

## examples/ModifiersHidden.test.tsx

Maps onto components: hidden days in the calendar grid.

561. `rdp-561` **the day %s should be hidden** (browser; covered)
     hlm-calendar-modifiers.react-day-picker.spec.ts: "the day %s should be hidden". The `dateHidden` input: the cell stays, with data-hidden and the shadcn `invisible` class, and has no button.

## examples/ModifiersStyle.test.tsx

Maps onto components: per-modifier inline styles on cells.

562. `rdp-562` **The day %s should have the proper inline style** (browser; covered)
     brn-calendar-composed.react-day-picker.spec.ts: "The day %s should have the proper inline style". Difference: no modifiers or modifiersStyles input; the consumer binds a style on its own brnCalendarCell from its own predicate. hlm-calendar has no hook for it.

## examples/ModifiersToday.test.tsx

Maps onto components: the today marker on cells and a day-click event.

### when rendering a month that contains today

563. `rdp-563` **it should add the default class name for today** (browser; covered)
     hlm-calendar-navigation-cases.react-day-picker.spec.ts: "it should add the default class name for today". The today mark is data-today on the cell.
564. `rdp-564` **it should have exactly one ".day_today" class** (browser; covered)
     hlm-calendar-navigation-cases.react-day-picker.spec.ts: "it should have exactly one ".day_today" class". The today mark is data-today on the cell.

### when the today date is clicked

565. `rdp-565` **should update the footer** (browser; covered)
     brn-calendar-composed-press.react-day-picker.spec.ts: "should update the footer when the today date is clicked". The consumer reads the marks of its own brnCalendarDay button in its click handler. Difference: no dayClick output on the root, and hlm-calendar has no hook for the click.

### when another date is clicked

566. `rdp-566` **should update the footer** (browser; covered)
     brn-calendar-composed-press.react-day-picker.spec.ts: "should update the footer when another date is clicked". As rdp-565.

## examples/Multiple.test.tsx

Maps onto components: brnCalendarRoot with mode multiple.

### when a day is clicked

567. `rdp-567` **should appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "should appear as selected".

### when a day is clicked › when the same day is clicked again

568. `rdp-568` **should appear as not selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "should appear as not selected".

### when a day is clicked › when a second day is clicked

569. `rdp-569` **the first day should appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "the first day should appear as selected".
570. `rdp-570` **the second day should appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "the second day should appear as selected".

## examples/MultipleMinMax.test.tsx

Maps onto components: brnCalendarRoot with mode multiple and minSelected / maxSelected.

### when a day is clicked

571. `rdp-571` **should appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "should appear as selected". minSelected and maxSelected are our min and max. The pressed day is one of the two selected days, so the minimum keeps it.

### when a day is clicked › when a second day is clicked

572. `rdp-572` **the first day should appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "the first day should appear as selected".
573. `rdp-573` **the second day should appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "the second day should appear as selected".

### when a day is clicked › when a second day is clicked › when clicked again

574. `rdp-574` **the first day should still appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "the first day should still appear as selected".
575. `rdp-575` **the second day should still appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "the second day should still appear as selected". The upstream example starts with today and tomorrow selected and min 2, and its three presses are on those two days, so the minimum keeps both.

### when the first 5 days are clicked

576. `rdp-576` **the %s day should appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "the %s day should appear as selected". minSelected and maxSelected are our min and max.
577. `rdp-577` **the sixth day should not appear as selected** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "the sixth day should not appear as selected".

## examples/MultipleMonths.test.tsx

Maps onto components: numberOfMonths on brnCalendarRoot (every mode).

578. `rdp-578` **should render 2 grids** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "should render 2 grids".
579. `rdp-579` **the first grid should be November** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the first grid should be November".
580. `rdp-580` **the second grid should be December** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the second grid should be December".

### when the previous month button is clicked

581. `rdp-581` **the first month should be October** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the first month should be October".
582. `rdp-582` **the first month should be November** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the first month should be November".

## examples/MultipleMonthsPaged.test.tsx

Maps onto components: numberOfMonths with paged navigation.

### when rendering November 2021

583. `rdp-583` **should render 2 grids** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "should render 2 grids".
584. `rdp-584` **the first grid should be November** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the first grid should be November".
585. `rdp-585` **the second grid should be December** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "the second grid should be December".

### when rendering November 2021 › when the previous month button is clicked

586. `rdp-586` **the first month should be September** (browser; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "the first month should be September". pagedNavigation with two months: the previous button moves a page.
587. `rdp-587` **the last month should be October** (browser; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "the last month should be October". pagedNavigation with two months: the previous button moves a page.

## examples/MultipleMonthsWithEndMonth.test.tsx

Maps onto components: numberOfMonths bounded by an end month.

588. `rdp-588` **should display three months** (browser; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "should display three months". endMonth moves the shown months back so that the last one is the end month.

## examples/Numerals.test.tsx

Maps onto components: numbering system for day cells (rendering, not adapter maths).

589. `rdp-589` **should use Devanagari numerals** (browser; covered)
     hlm-calendar-week-number.react-day-picker.spec.ts: "should use Devanagari numerals". hlm-calendar numerals="deva" locale="hi" on 25 November 2025: the grid holds २५ and no 25.

## examples/OutsideDays.test.tsx

Maps onto components: outside days in the grid.

### when displaying a month with outside days

590. `rdp-590` **should display the outside day** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "should display the outside day".

## examples/Persian.test.tsx

Maps onto components and the date adapter: rendering with the Jalali calendar maps onto BrnJalaliDateAdapter plus the calendar header.

591. `rdp-591` **should render دی 1403** (browser; covered)
     brn-calendar-composed.react-day-picker.spec.ts: "should render دی 1403". With provideDateAdapter(BrnJalaliDateAdapter); the caption is the consumer's text (Intl, fa-IR-u-ca-persian). No Persian preset ships.

## examples/PersianEn.test.tsx

Maps onto components and the date adapter: Jalali month rows and English labels.

592. `rdp-592` **should render Farvardin 1404** (browser; covered)
     brn-calendar-composed.react-day-picker.spec.ts: "should render Farvardin 1404". With provideDateAdapter(BrnJalaliDateAdapter); the caption is the consumer's text (Intl, en-US-u-ca-persian).
593. `rdp-593` **should render 6 rows** (browser; covered)
     brn-calendar-composed.react-day-picker.spec.ts: "should render 6 rows". Farvardin 1404 with weekStartsOn 6 has six week rows and 31 days inside the month; the weekday row is aria-hidden in the test template as it is upstream.
594. `rdp-594` **should render English short weekday labels** (browser; covered)
     brn-calendar-composed.react-day-picker.spec.ts: "should render English short weekday labels". The weekday cells follow the Jalali adapter and weekStartsOn 6 (Sa to Fr); the names are the consumer's text.

## examples/PersianFormatted.test.tsx

Maps onto components and the date adapter: Jalali header with Persian digits.

595. `rdp-595` **should render دی 1403** (browser; covered)
     brn-calendar-composed.react-day-picker.spec.ts: "should render دی 1403". As rdp-591, with the day focus on another day of the month; today keeps its mark.

## examples/PersianNoonSafe.test.tsx

Maps onto the date adapter: time-zone/noonSafe date maths, which ours does not offer.

596. `rdp-596` **Persian noonSafe keeps full weeks in historical time zones** (browser; missing feature)
     No timeZone / noonSafe option: the calendar works in the date adapter's zone (native or UTC adapter) only.
597. `rdp-597` **Persian noonSafe renders full first week for historical Saigon month** (browser; missing feature)
     No timeZone / noonSafe option: the calendar works in the date adapter's zone (native or UTC adapter) only.
598. `rdp-598` **month dropdown does not repeat month labels when noonSafe is set** (browser; missing feature)
     No timeZone / noonSafe option: the calendar works in the date adapter's zone (native or UTC adapter) only.

## examples/Range.test.tsx

Maps onto components: brnCalendarRoot with mode range.

599. `rdp-599` **should match the snapshot** (browser; not applicable)
     Snapshot of React DayPicker markup.
600. `rdp-600` **%s should be selected** (browser; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "%s should be selected". aria-selected on the gridcell of the range start, end and middle days. A `test.each` family, one line.

### when a day in the range is clicked

601. `rdp-601` **%s should be selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "%s should be selected". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x). A `test.each` family, one line.
602. `rdp-602` **%s should not be selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "%s should not be selected". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x). A `test.each` family, one line.

### when a day in the range is clicked › when the reset button is clicked

603. `rdp-603` **no day should be selected** (browser; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "no day should be selected". A value input of null after a press in the range leaves no gridcell with aria-selected.

### when a day in the range is clicked › when the day is clicked again

604. `rdp-604` **only one day should be selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "only one day should be selected when the day is clicked again". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
605. `rdp-605` **only a day in the range should be selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "only a day in the range should be selected when the day is clicked again". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).

### when a day in the range is clicked › when the day is clicked again › when a day in the range is clicked again

606. `rdp-606` **no day should be selected** (browser; covered)
     hlm-calendar-range-examples.react-day-picker.spec.ts: "no day should be selected when it is clicked a third time". resetOnSelect false. Difference: upstream extends or shrinks a complete range by default (packages/react-day-picker/src/selection/useRange.tsx:63); here resetOnSelect is true by default, so a press on a complete range starts a new one (ngdp-83, ngdp-92, and 1.x).
607. `rdp-607` **should match the snapshot** (browser; not applicable)
     Snapshot of React DayPicker markup.

## examples/RangeMinMax.test.tsx

Maps onto components: brnCalendarRoot with mode range and minSelected / maxSelected as the range length limits.

### when a day is clicked

608. `rdp-608` **should be selected** (browser; covered)
     hlm-calendar-more-examples.react-day-picker.spec.ts: "should be selected". minSelected 1 and maxSelected 6 in range mode stand for min and max.

### when a day is clicked › when the day after min is clicked

609. `rdp-609` **a range should be selected** (browser; covered)
     hlm-calendar-more-examples.react-day-picker.spec.ts: "a range should be selected". minSelected 1 and maxSelected 6 in range mode stand for min and max; the middle days carry aria-selected.

## examples/RangeResetSelection.test.tsx

Maps onto components: brnCalendarRoot with mode range, reset-on-select behaviour.

### when selecting the same day range

610. `rdp-610` **sets the from date** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "sets the from date". The from and to dates are read from the valueChange output (start and end).
611. `rdp-611` **leaves the to date empty** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "leaves the to date empty". The from and to dates are read from the valueChange output (start and end).

### when selecting the same day range › when clicking the day again

612. `rdp-612` **keeps the from date** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "keeps the from date". The from and to dates are read from the valueChange output (start and end).
613. `rdp-613` **sets the to date** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "sets the to date". The from and to dates are read from the valueChange output (start and end).

### when starting a range from an existing range

614. `rdp-614` **keeps the first selected day as the from date** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "keeps the first selected day as the from date". The from and to dates are read from the valueChange output (start and end).
615. `rdp-615` **sets the second selected day as the to date** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "sets the second selected day as the to date". The from and to dates are read from the valueChange output (start and end).

### when starting a range from an existing range › when clicking a later day

616. `rdp-616` **starts a new range from the later day** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "starts a new range from the later day". The from and to dates are read from the valueChange output (start and end).
617. `rdp-617` **clears the to date** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "clears the to date". The from and to dates are read from the valueChange output (start and end).

### when starting a range from an existing range › when clicking a later day › when clicking the original first day

618. `rdp-618` **sets the original first day as the from date** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "sets the original first day as the from date". The from and to dates are read from the valueChange output (start and end).
619. `rdp-619` **sets the later day as the to date** (browser; covered)
     hlm-calendar-selection.react-day-picker.spec.ts: "sets the later day as the to date". The from and to dates are read from the valueChange output (start and end).

## examples/RangeShiftKey.test.tsx

Maps onto components: a custom day button vetoing clicks in range mode.

### when displaying November 2021 › when clicking on the 11th

620. `rdp-620` **the 11th day should have aria-selected true** (browser; covered)
     hlm-calendar-more-examples.react-day-picker.spec.ts: "the 11th day should have aria-selected true".

### when displaying November 2021 › when clicking on the 11th › when clicking on the 13th

621. `rdp-621` **the 11th day should still have aria-selected true** (browser; covered)
     hlm-calendar-more-examples.react-day-picker.spec.ts: "the 11th day should still have aria-selected true". Difference: no custom day button; the parent vetoes the press by calling cancel() on valueChangeDetails unless its event has shiftKey.
622. `rdp-622` **the 13th day not should not have aria-selected** (browser; covered)
     hlm-calendar-more-examples.react-day-picker.spec.ts: "the 13th day not should not have aria-selected". Difference: as rdp-621; an unselected cell carries aria-selected="false", upstream leaves the attribute out.

### when displaying November 2021 › when clicking on the 11th › when pressing the Shift key

623. `rdp-623` **the 13th day should have aria-selected true** (browser; covered)
     hlm-calendar-more-examples.react-day-picker.spec.ts: "the 13th day should have aria-selected true". Difference: as rdp-621, the veto is cancel() on valueChangeDetails.

## examples/Rtl.test.tsx

Maps onto components: RTL direction and localized nav labels.

624. `rdp-624` **should have the rtl dir attribute** (browser; not applicable)
     Ours has no dir input; direction comes from the ancestor dir / Angular Directionality, not an attribute the calendar sets.

### when clicking the next month button

625. `rdp-625` **should display the next month** (browser; covered)
     hlm-calendar-navigation-cases.react-day-picker.spec.ts: "should display the next month". The Arabic labels come from the labels input and the caption from locale ar-EG-u-nu-latn; there are no bundled locale objects.

### when clicking the previous month button

626. `rdp-626` **should display the previous month** (browser; covered)
     hlm-calendar-navigation-cases.react-day-picker.spec.ts: "should display the previous month". The Arabic labels come from the labels input and the caption from locale ar-EG-u-nu-latn; there are no bundled locale objects.

## examples/ScopedReactAlias.test.tsx

Maps onto neither: React package aliasing and export surface.

627. `rdp-627` **the React package mirrors the DayPicker public surface** (browser; not applicable)
     Package alias / public export surface of the React packages.
628. `rdp-628` **same-version scoped and legacy imports share the DayPicker implementation** (browser; not applicable)
     Scoped vs legacy React package identity.
629. `rdp-629` **calendar packages render through the React package boundary** (browser; react-only)
     React context shared across package boundaries.

## examples/Single.test.tsx

Maps onto components: brnCalendarRoot with mode single.

### when a day is clicked

630. `rdp-630` **should appear as selected** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "should appear as selected". The cell carries `data-selected`, not a class.

### when a day is clicked › when the day is clicked again

631. `rdp-631` **should not appear as selected** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "should not appear as selected". Ours keeps `aria-selected="false"` on the cell where upstream removes the attribute.

## examples/SingleControlled.test.tsx

Maps onto components: brnCalendarRoot with mode single and a two-way bound value.

### when a day is clicked

632. `rdp-632` **should appear as selected** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should appear as selected". The selected mark is data-selected on the cell, not the rdp-selected class.

### when a day is clicked › when the day is clicked again

633. `rdp-633` **should not appear as selected** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should not appear as selected".

## examples/SingleMockDate.test.tsx

Maps onto components: single selection with a mocked clock.

### when a day is clicked

634. `rdp-634` **should appear as selected** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should appear as selected". The selected mark is data-selected on the cell, not the rdp-selected class.

### when a day is clicked › when the day is clicked again

635. `rdp-635` **should not appear as selected** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should not appear as selected".

## examples/SingleRequired.test.tsx

Maps onto components: required single selection.

### when a day is clicked

636. `rdp-636` **should appear as selected** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "should appear as selected".

### when a day is clicked › when the day is clicked again

637. `rdp-637` **should appear as selected** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "should appear as selected".

## examples/Spanish.test.tsx

Maps onto components: localized header via i18n.

638. `rdp-638` **should localize the caption in Spanish** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should localize the caption in Spanish". Difference: Intl formats the caption as "noviembre de 2021" (CLDR); date-fns gives "noviembre 2021".

## examples/SpanishWeekStartsOn.test.tsx

Maps onto components: weekStartsOn and localized weekday names.

639. `rdp-639` **should have "domingo" as first day of week** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should have "domingo" as first day of week". The name is the abbr of the first column header.

## examples/Start.test.tsx

Maps onto components: nav buttons and single selection.

640. `rdp-640` **should display the next month button** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should display the next month button".
641. `rdp-641` **should display the previous month buttons** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should display the previous month buttons".

### when a day is clicked

642. `rdp-642` **should appear as selected** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should appear as selected".

## examples/StartEndMonths.test.tsx

Maps onto components: navigation bounds (ours min/max).

643. `rdp-643` **the first month should be January 2024** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "the first month should be January 2024". min and max are our startMonth and endMonth.

### when navigating to the last month

644. `rdp-644` **the last month should be December 2025** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "the last month should be December 2025". min and max are our startMonth and endMonth.

## examples/StylingCss.test.tsx

Maps onto neither: React classNames styling API; our helm template is consumer-owned.

645. `rdp-645` **the caption should use the custom class name** (browser; not applicable)
     classNames prop is React styling API; our helm template is consumer-owned and classes go on the element directly.

## examples/StylingCssModules.test.tsx

Maps onto neither: CSS modules snapshot of React markup.

646. `rdp-646` **should match the snapshot** (browser; not applicable)
     CSS modules snapshot of React markup.

## examples/StylingInline.test.tsx

Maps onto neither: React styles prop.

647. `rdp-647` **the caption should apply the custom style** (browser; not applicable)
     styles prop is React styling API; inline styles go on our consumer-owned template elements.

## examples/TestCase2047.test.tsx

Maps onto components: a selected disabled day and focus.

648. `rdp-648` **disabled date renders with selected modifier** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "disabled date renders with selected modifier".

### when the calendar is focused

649. `rdp-649` **the disabled day should not have focused modifier** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "the disabled day should not have focused modifier". The focused mark is data-focused on the cell.

## examples/TestCase2389.test.tsx

Maps onto components: range navigation then selection.

### when moving to the next month

650. `rdp-650` **should display the next month** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should display the next month".

### when moving to the next month › when clicking a day button

651. `rdp-651` **should select the day** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should select the day".
652. `rdp-652` **should still display the next month** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "should still display the next month".

## examples/TestCase2511.test.tsx

Maps onto components: locale-derived first day of week.

653. `rdp-653` **first weekday is Monday** (browser; covered)
     hlm-calendar-more-examples.react-day-picker.spec.ts: "first weekday is Monday". Difference: the first weekday is the weekStartsOn input or config, it is not derived from a locale. The weekday name is the abbr of the header cell.

## examples/TestCase2585.test.tsx

Maps onto components: fixedWeeks with twelve months.

654. `rdp-654` **should render 42\*12 days** (browser; covered)
     hlm-calendar-examples.react-day-picker.spec.ts: "should render 42*12 days". Difference: no showWeekNumber; outside days are always rendered.

## examples/TestCase2843.test.tsx

Maps onto components: aria-disabled but focusable day in range mode.

### when clicking the today button

655. `rdp-655` **the Today button has aria-disabled="true" but is not disabled** (browser; missing feature)
     Ours sets native disabled on every disabled day; no aria-disabled-but-focusable state for a focused day that becomes disabled.

## examples/TestCase2864.test.tsx

Maps onto components: a list of disabled dates (ours a dateDisabled function).

656. `rdp-656` **the holiday %s should be disabled** (browser; not applicable)
     Date[] matcher shape is RDP API; ours takes a dateDisabled function, whose effect is tested in brn-calendar-cell-button.spec.ts. A `test.each` family, one line.

## examples/Testcase1567.test.tsx

Maps onto components: tab order out of a two-month range calendar.

657. `rdp-657` **the button should have focus** (browser; covered)
     hlm-calendar-cases.react-day-picker.spec.ts: "the button should have focus".

## examples/TimeZoneNoonSafe.test.tsx

Maps onto the date adapter: BrnZonedDateAdapter through the timeZone input, for grids and week numbers.

658. `rdp-658` **the first row should display 7 days** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "the first row should display 7 days". No noonSafe option: BrnZonedDateAdapter reads every field in the zone through Intl, historic offsets included, so no noon workaround is needed; the port also checks the shown month and the first or last day of the row.
659. `rdp-659` **week numbers remain valid when using noonSafe** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "week numbers remain valid when using noonSafe". No noonSafe option: BrnZonedDateAdapter reads every field in the zone through Intl, historic offsets included, so no noon workaround is needed; the port also checks the shown month and the first or last day of the row.
660. `rdp-660` **the last row should display 7 days** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "the last row should display 7 days". No noonSafe option: BrnZonedDateAdapter reads every field in the zone through Intl, historic offsets included, so no noon workaround is needed; the port also checks the shown month and the first or last day of the row.

### TimeZoneNoonSafe navigation

661. `rdp-661` **the current month renders a full first week** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "the current month renders a full first week". No noonSafe option: BrnZonedDateAdapter reads every field in the zone through Intl, historic offsets included, so no noon workaround is needed; the port also checks the shown month and the first or last day of the row.
662. `rdp-662` **the current month renders a full last week** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "the current month renders a full last week". No noonSafe option: BrnZonedDateAdapter reads every field in the zone through Intl, historic offsets included, so no noon workaround is needed; the port also checks the shown month and the first or last day of the row.

### TimeZoneNoonSafe navigation › when navigating to the previous month

663. `rdp-663` **renders a full first week** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "renders a full first week". No noonSafe option: BrnZonedDateAdapter reads every field in the zone through Intl, historic offsets included, so no noon workaround is needed; the port also checks the shown month and the first or last day of the row.
664. `rdp-664` **renders a full last week** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "renders a full last week". No noonSafe option: BrnZonedDateAdapter reads every field in the zone through Intl, historic offsets included, so no noon workaround is needed; the port also checks the shown month and the first or last day of the row.

### TimeZoneNoonSafe navigation › when navigating to the next month

665. `rdp-665` **renders a full first week** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "renders a full first week". No noonSafe option: BrnZonedDateAdapter reads every field in the zone through Intl, historic offsets included, so no noon workaround is needed; the port also checks the shown month and the first or last day of the row.
666. `rdp-666` **renders a full last week** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "renders a full last week". No noonSafe option: BrnZonedDateAdapter reads every field in the zone through Intl, historic offsets included, so no noon workaround is needed; the port also checks the shown month and the first or last day of the row.
667. `rdp-667` **year dropdown starts at the startMonth year** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "year dropdown starts at the startMonth year". The year select starts at the startMonth year.

### when props are midnight UTC dates with noonSafe and a time zone

668. `rdp-668` **the month prop is interpreted in the target zone** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "the month prop is interpreted in the target zone". No noonSafe option; the timeZone input reads the month, value and dateDisabled instants in Europe/Berlin.
669. `rdp-669` **selected/disabled dates are interpreted in the target zone** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "selected/disabled dates are interpreted in the target zone". No noonSafe option; the timeZone input reads the month, value and dateDisabled instants in Europe/Berlin.

### when the system zone is Honolulu and the target zone is historical Auckland

670. `rdp-670` **noonSafe keeps the full month grid** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "noonSafe keeps the full month grid". No noonSafe option: BrnZonedDateAdapter reads every field in the zone through Intl, historic offsets included, so no noon workaround is needed; the port also checks the shown month and the first or last day of the row. Fails if the adapter rounds the zone offset to whole hours (Auckland was +11:30 in 1900).

## examples/Weeknumber.test.tsx

Maps onto components: hlm-calendar showWeekNumber.

### when displaying November 2021

671. `rdp-671` **should display the 45th week number** (browser; covered)
     hlm-calendar-week-number.react-day-picker.spec.ts: "should display the 45th week number". hlm-calendar showWeekNumber in November 2021: a rowheader named "Week 45", rows 45 to 49. Difference forced by accessibility: shadcn renders each week number as a plain td; ours gives it role="rowheader" (and scope="row" when it is a th), so the week number heads its row the way the column header heads the column, and a screen reader reads the week with each day of it.

## examples/WeeknumberCustom.test.tsx

Maps onto components: hlm-calendar showWeekNumber with a custom label and formatter.

672. `rdp-672` **should display the 1st week (even if December)** (browser; covered)
     hlm-calendar-week-number.react-day-picker.spec.ts: "should display the 1st week (even if December)". hlm-calendar showWeekNumber in December 2020 with labels.labelWeekNumber and formatters.formatWeekNumber: a rowheader named "W1". The custom WeekNumber component of the example has no counterpart (no component slots).

## examples/timezone/TestCase2833.test.tsx

Maps onto the date adapter: today in a target time zone, plus test-environment checks.

673. `rdp-673` **test should run in Australia/Adelaide timezone** (browser; not applicable)
     Checks the test runner time zone setup only.
674. `rdp-674` **current date should be different than the date in Pacific/Honolulu timezone** (browser; not applicable)
     Sanity check of Intl time zones in the test environment.
675. `rdp-675` **today's date should not be disabled** (browser; covered)
     hlm-calendar-time-zone.react-day-picker.spec.ts: "today's date should not be disabled". today and a { before: now } matcher are both read in the zone of the timeZone input.

# react-day-picker Buddhist calendar

`packages/buddhist`. We have no Buddhist date adapter, and our Luxon adapter does not use Luxon's output calendar.

## packages/buddhist/src/buddhist/format.test.ts

maps onto the date adapter, but BrnDateAdapter has no format/numerals API, so this is a missing feature.

### buddhist format

676. `rdp-676` **LLLL y uses BE year** (unit; missing feature)
     No Buddhist Era adapter or formatter: BrnDateAdapter has no format, and BrnLuxonDateAdapter does not expose Luxon outputCalendar.
677. `rdp-677` **yyyy token is BE year** (unit; missing feature)
     No Buddhist Era year formatting in any adapter; BrnDateAdapter has no format API and the Luxon adapter ignores outputCalendar.
678. `rdp-678` **PPP keeps text and replaces year** (unit; missing feature)
     No token-based format API (PPP) in BrnDateAdapter and no Buddhist Era year substitution.

## packages/buddhist/src/buddhist/index.test.tsx

components: renders the calendar preset, which maps onto brn/hlm calendar-next driven by a BrnDateAdapter, with names from the helm locale input (Intl.DateTimeFormat) and labels from the helm labels input / provideHlmCalendarConfig; calendar-next has no BrnCalendarI18n. Of the non-Gregorian calendars only Persian (Jalali) has an adapter today.

### Buddhist DayPicker

679. `rdp-679` **renders Thai month caption and Buddhist Era year by default** (browser; missing feature)
     No Buddhist calendar preset: no BE adapter and no Thai i18n (month names, Thai digits) shipped for brn/hlm calendar.
680. `rdp-680` **renders English month caption with Latin digits when requested** (browser; missing feature)
     No Buddhist adapter; numerals option (latn) does not exist. hlm-calendar has no caption formatter hook: its caption is Intl.DateTimeFormat of the locale input.
681. `rdp-681` **applies dateLib overrides after Buddhist defaults** (browser; missing feature)
     There are no Buddhist defaults to override; in calendar-next the override mechanisms are provideDateAdapter and the helm locale / labels (provideHlmCalendarConfig). No caption format override in hlm-calendar.
682. `rdp-682` **getDateLib formats Buddhist Era years** (unit; missing feature)
     No Buddhist adapter and BrnDateAdapter has no format(date, pattern) method.

# react-day-picker Ethiopic calendar

`packages/ethiopic`. We have no Ethiopic date adapter; its 13-month year also does not fit our fixed list of 12 month names.

## packages/ethiopic/src/ethiopic/index.test.tsx

components: renders the calendar preset, which maps onto brn/hlm calendar-next driven by a BrnDateAdapter, with names from the helm locale input (Intl.DateTimeFormat) and labels from the helm labels input / provideHlmCalendarConfig; calendar-next has no BrnCalendarI18n. Of the non-Gregorian calendars only Persian (Jalali) has an adapter today.

### Ethiopic DayPicker

683. `rdp-683` **applies dateLib overrides after Ethiopic defaults** (browser; missing feature)
     No Ethiopic adapter/preset exists, so there are no Ethiopic defaults to override.
684. `rdp-684` **renders Amharic month with Geez numerals by default** (browser; missing feature)
     No Ethiopic adapter and no Geez numerals; calendar-next fixes a year at 12 months (BRN_CALENDAR_MONTHS_PER_YEAR, used by the month options and the year step), so a 13-month year cannot be expressed.
685. `rdp-685` **renders English month with Latin digits and English weekdays when locale=enUS, numerals=latn** (browser; missing feature)
     No Ethiopic adapter and no numerals option for the calendar.
686. `rdp-686` **dropdown caption shows year without day/month parts** (browser; missing feature)
     No Ethiopic adapter; calendar-next has a dropdown caption (captionLayout dropdown, the year select shows the adapter year as a plain number, no formatYear) but only for the 12-month calendars we support.

## packages/ethiopic/src/ethiopic/lib/addMonths.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### addMonths

687. `rdp-687` **should add positive months correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
688. `rdp-688` **should add negative months correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
689. `rdp-689` **should handle day overflow in the 13th month Ethiopian calendar** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/addYears.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### addYears

690. `rdp-690` **should add positive years correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
691. `rdp-691` **should add negative years correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
692. `rdp-692` **should maintain month and day when adding years from leap year** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/differenceInCalendarMonths.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### differenceInCalendarMonths

693. `rdp-693` **should calculate difference in months within the same Ethiopian year** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
694. `rdp-694` **should calculate difference in months across Ethiopian years** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
695. `rdp-695` **should return zero for same Ethiopian date** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/eachMonthOfInterval.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### eachMonthOfInterval

696. `rdp-696` **should return an array of dates representing the start of each month in the interval** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
697. `rdp-697` **should handle intervals spanning Ethiopian new year** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
698. `rdp-698` **should handle single month intervals** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
699. `rdp-699` **should handle intervals spanning multiple years** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/eachYearOfInterval.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### eachYearOfInterval (Ethiopic)

700. `rdp-700` **returns the Ethiopic years within the interval** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
701. `rdp-701` **returns empty array when end precedes start** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/endOfMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### endOfMonth

702. `rdp-702` **should return the last day of a 30-day Ethiopian month** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
703. `rdp-703` **should handle Pagume (13th month) correctly in leap and non-leap years** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/endOfWeek.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

704. `rdp-704` **should return the correct end of the week date for a given date** (unit; missing feature)
     Upstream test is a todo with no body; we have no Ethiopic date adapter (and no endOfWeek in BrnDateAdapter) to run it against. A `test.todo` upstream: no body.

## packages/ethiopic/src/ethiopic/lib/endOfYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### endOfYear

705. `rdp-705` **should return last day of Ethiopian year for non-leap year** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
706. `rdp-706` **should return last day of Ethiopian year for leap year** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/format.test.ts

maps onto the date adapter, but BrnDateAdapter has no format/numerals API, so this is a missing feature.

### format

707. `rdp-707` **should format date** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists.
708. `rdp-708` **should format Ethiopian month names correctly** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists.
709. `rdp-709` **should format time components correctly** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists.
710. `rdp-710` **should format full date with Ethiopian day names** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists.
711. `rdp-711` **should format year tokens without month/day** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists.
712. `rdp-712` **should preserve whitespace around year tokens** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists.
713. `rdp-713` **should format in English when enUS locale is passed** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists.
714. `rdp-714` **should Latinize month with numerals=latn even with amET locale** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists.
715. `rdp-715` **should format with Geez digits when numerals=geez and enUS locale** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists.

## packages/ethiopic/src/ethiopic/lib/formatNumber.test.ts

maps onto the date adapter, but BrnDateAdapter has no format/numerals API, so this is a missing feature.

### formatNumber

716. `rdp-716` **formats %i using Ethiopian numerals** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists. A `test.each` family, one line.
717. `rdp-717` **formats %i using latin numerals** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists. A `test.each` family, one line.
718. `rdp-718` **formats %i using %s numerals** (unit; missing feature)
     No Ethiopic formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Ethiopic adapter exists. A `test.each` family, one line.

## packages/ethiopic/src/ethiopic/lib/getMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### getMonth

719. `rdp-719` **should return 0-based month number** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
720. `rdp-720` **should handle Pagume (13th month)** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/getWeek.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### getWeek

721. `rdp-721` **should return 1 for first week of year** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
722. `rdp-722` **should handle dates in last month of year to be either 52 or 1** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
723. `rdp-723` **should handle dates at week boundaries** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
724. `rdp-724` **should handle dates in middle of year** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/getYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### getYear

725. `rdp-725` **should return correct Ethiopian year** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
726. `rdp-726` **should handle Ethiopian year boundary correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/isSameMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### isSameMonth

727. `rdp-727` **should return true for dates in same Ethiopian month** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
728. `rdp-728` **should return false for dates in different Ethiopian months** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
729. `rdp-729` **should handle Ethiopian month boundaries correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/isSameYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### isSameYear

730. `rdp-730` **should return true for dates in same Ethiopian year** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
731. `rdp-731` **should return false for dates in different Ethiopian years** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
732. `rdp-732` **should handle Ethiopian year boundary correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/newDate.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### newDate

733. `rdp-733` **creates date with valid Ethiopian values** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
734. `rdp-734` **handles Pagume (13th month)** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
735. `rdp-735` **throws error for invalid month and day** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/setMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### setMonth

736. `rdp-736` **should set month to a regular month** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
737. `rdp-737` **should handle setting to Pagume (13th month)** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
738. `rdp-738` **should preserve the day when setting month** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
739. `rdp-739` **should clamp the day when switching to Pagume** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
740. `rdp-740` **should clamp to six days in leap year Pagume** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/setYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### setYear

741. `rdp-741` **sets year correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
742. `rdp-742` **maintains month and day when possible** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
743. `rdp-743` **adjusts day for leap year changes** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/startOfDay.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### startOfDay

744. `rdp-744` **should return the start of the Ethiopic day for a given date** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
745. `rdp-745` **should handle dates with time near midnight** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
746. `rdp-746` **should preserve the original date components** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/startOfMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### startOfMonth

747. `rdp-747` **returns first day of Ethiopian month** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
748. `rdp-748` **maintains year and month** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
749. `rdp-749` **handles Pagume (13th month)** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/startOfWeek.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### startOfWeek

750. `rdp-750` **should return Monday when given a Monday** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
751. `rdp-751` **should return previous Monday when given a Wednesday** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
752. `rdp-752` **should return previous Monday when given a Sunday** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
753. `rdp-753` **should handle month boundaries correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
754. `rdp-754` **should handle year boundaries correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/lib/startOfYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### startOfYear

755. `rdp-755` **returns first day of Ethiopian year** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
756. `rdp-756` **handles leap year correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/utils/isEthiopicLeapYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### isEthiopicLeapYear

757. `rdp-757` **should return true for leap years** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
758. `rdp-758` **should return false for non-leap years** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/utils/toEthiopicDate.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### toEthiopicDate

759. `rdp-759` **converts March 9, 2024 to Ethiopic date correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
760. `rdp-760` **converts January 1, 2024 to Ethiopic date correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
761. `rdp-761` **converts Ethiopian New Year (September 11, 2023) to Ethiopic date correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
762. `rdp-762` **converts Ethiopian New Year (September 10, 2024) to Ethiopic date correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
763. `rdp-763` **handles Gregorian leap year February 29, 2024 correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
764. `rdp-764` **converts September 11, 2024 (Ethiopian New Year) correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
765. `rdp-765` **handles January 1, 1900 correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
766. `rdp-766` **handles June 15, 1800 correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/ethiopic/utils/toGregorianDate.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### toGregorianDate

767. `rdp-767` **convert an Ethiopic date to the correct Gregorian date** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
768. `rdp-768` **handle leap years correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
769. `rdp-769` **handle the last day of the year correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
770. `rdp-770` **handle the first day of the year correctly** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
771. `rdp-771` **handle invalid dates gracefully** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.
772. `rdp-772` **handle edge cases for month and day values** (unit; missing feature)
     No Ethiopic date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Ethiopic date maths does not exist.

## packages/ethiopic/src/index.test.ts

neither directly: calendar-next has no locale objects. The helm locale input is a BCP 47 string for Intl.DateTimeFormat and the labels input holds the button and select labels; no preset ships for this calendar.

### @daypicker/ethiopic

773. `rdp-773` **exports the amET locale from the package entry point** (unit; missing feature)
     We ship no Amharic (am-ET) locale or i18n preset from any entry point.

## packages/ethiopic/src/locale/am-ET.test.ts

neither directly: calendar-next has no locale objects. The helm locale input is a BCP 47 string for Intl.DateTimeFormat and the labels input holds the button and select labels; no preset ships for this calendar.

### am-ET locale

774. `rdp-774` **has correct code** (unit; missing feature)
     calendar-next: no locale objects ship. The helm locale is a plain BCP 47 string (default en-US) handed to Intl.DateTimeFormat, so there is no am-ET locale object with a `code` to assert.
775. `rdp-775` **localizes month names via Intl** (unit; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "localizes month names via Intl". locale am-ET: the month name in the caption.
776. `rdp-776` **localizes weekday names via Intl** (unit; covered)
     hlm-calendar-locale.react-day-picker.spec.ts: "localizes weekday names via Intl". locale am-ET with weekdayFormat short: the first weekday header.
777. `rdp-777` **ordinalNumber falls back to numeric string** (unit; not applicable)
     ordinalNumber is part of the date-fns Locale object; our calendar i18n (BrnCalendarI18n) has no ordinal formatting hook and needs none.
778. `rdp-778` **options are set (weekStartsOn, firstWeekContainsDate)** (unit; missing feature)
     calendar-next: weekStartsOn is an input and config value of the root (default 0), not derived from the locale. No am-ET locale object carries week options, and there is no firstWeekContainsDate.
779. `rdp-779` **Ethiopic time formatting uses locale code** (unit; missing feature)
     calendar-next: no time formatting. Helm formats only month, weekday and full-date names with Intl from the locale string; there is no Ethiopic format(date, pattern) and no am-ET locale object.
780. `rdp-780` **falls back to en-US structures for distance/relative/match** (unit; not applicable)
     formatDistance/formatRelative/match are date-fns Locale structures the calendar never uses; BrnCalendarI18n has no counterpart.
781. `rdp-781` **exposes DayPicker labels** (unit; missing feature)
     calendar-next: labels are strings in HlmCalendarLabels (previous / next month, year, years; month and year select), set by the labels input or provideHlmCalendarConfig, English by default. No Amharic set ships, and there are no labelDayButton / labelWeekday functions: day and weekday names come from Intl by locale.
782. `rdp-782` **labelDayButton prefixes today label in Amharic** (unit; missing feature)
     calendar-next: the day button's aria-label is the full date from Intl.DateTimeFormat (dateStyle full) in the helm locale. There is no day label hook and no "today" prefix, in Amharic or any language.

# react-day-picker Hebrew calendar

`packages/hebrew`. We have no Hebrew date adapter; its leap years have 13 months.

## packages/hebrew/src/hebrew/index.test.tsx

components: renders the calendar preset, which maps onto brn/hlm calendar-next driven by a BrnDateAdapter, with names from the helm locale input (Intl.DateTimeFormat) and labels from the helm labels input / provideHlmCalendarConfig; calendar-next has no BrnCalendarI18n. Of the non-Gregorian calendars only Persian (Jalali) has an adapter today.

### Hebrew DayPicker

783. `rdp-783` **applies dateLib overrides after Hebrew defaults** (browser; missing feature)
     No Hebrew adapter/preset exists, so there are no Hebrew defaults to override.
784. `rdp-784` **renders Hebrew month caption by default** (browser; missing feature)
     No Hebrew date adapter. calendar-next fixes a year at 12 months (BRN_CALENDAR_MONTHS_PER_YEAR, used by the month view, month select and keys), and helm names months from the Gregorian Intl calendar, so a 13-month leap year does not fit.
785. `rdp-785` **renders English month names when locale=enUS** (browser; missing feature)
     No Hebrew date adapter (English Hebrew month names like Tevet are not available).

## packages/hebrew/src/hebrew/lib/addMonths.sequence.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew addMonths sequence

786. `rdp-786` **cycles through months** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/addMonths.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew addMonths

787. `rdp-787` **advances month and preserves day when possible** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/addYears.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew addYears

788. `rdp-788` **keeps Adar when moving from leap to common year** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/differenceInCalendarMonths.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew differenceInCalendarMonths

789. `rdp-789` **returns month distance in Hebrew calendar** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/eachMonthOfInterval.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew eachMonthOfInterval

790. `rdp-790` **lists Hebrew months in interval** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/eachYearOfInterval.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### eachYearOfInterval (Hebrew)

791. `rdp-791` **returns the Hebrew years within the interval** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
792. `rdp-792` **returns empty array when end precedes start** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/endOfMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew endOfMonth

793. `rdp-793` **returns last day in Hebrew month** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/endOfYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew endOfYear

794. `rdp-794` **returns last day of Hebrew year** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/format.test.ts

maps onto the date adapter, but BrnDateAdapter has no format/numerals API, so this is a missing feature.

### hebrew format

795. `rdp-795` **formats caption in Hebrew** (unit; missing feature)
     No Hebrew formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hebrew adapter exists.
796. `rdp-796` **formats caption in English when locale=enUS** (unit; missing feature)
     No Hebrew formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hebrew adapter exists.
797. `rdp-797` **formats PPPP with weekday** (unit; missing feature)
     No Hebrew formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hebrew adapter exists.
798. `rdp-798` **formats ISO-like string** (unit; missing feature)
     No Hebrew formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hebrew adapter exists.

## packages/hebrew/src/hebrew/lib/getMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew getMonth

799. `rdp-799` **returns Hebrew month index** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/getYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew getYear

800. `rdp-800` **returns Hebrew year number** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/isSameMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew isSameMonth

801. `rdp-801` **compares Hebrew month** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/isSameYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew isSameYear

802. `rdp-802` **compares Hebrew years** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/newDate.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew newDate

803. `rdp-803` **creates Gregorian equivalent from Hebrew date** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/setMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew setMonth

804. `rdp-804` **changes month within same Hebrew year** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/setYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew setYear

805. `rdp-805` **keeps Adar when moving from leap to common year** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/startOfMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew startOfMonth

806. `rdp-806` **resets to first day of month** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/lib/startOfYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew startOfYear

807. `rdp-807` **returns first day of Hebrew year** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/utils/calendarMath.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew calendar math

808. `rdp-808` **computes days in year** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
809. `rdp-809` **knows leap years** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
810. `rdp-810` **getMonthCode returns correct code** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
811. `rdp-811` **daysInHebrewMonth returns correct length** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
812. `rdp-812` **monthsInHebrewYear handles leap and common years** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
813. `rdp-813` **daysInHebrewMonth reflects deficient and complete years** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
814. `rdp-814` **roshHashanah difference equals length of previous year** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/utils/dateConversion.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew absolute conversions

815. `rdp-815` **converts gregorian dates to hebrew and back** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
816. `rdp-816` **round-trips a leap month date** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
817. `rdp-817` **rollover around rosh hashanah** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
818. `rdp-818` **leap year transitions across adar months** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
819. `rdp-819` **conversion boundaries for past and future** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
820. `rdp-820` **ignores time component when converting** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
821. `rdp-821` **handles very early gregorian dates** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

## packages/hebrew/src/hebrew/utils/serial.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### hebrew serial helpers

822. `rdp-822` **clamps invalid day when switching month** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
823. `rdp-823` **monthsSinceEpoch round trip** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
824. `rdp-824` **monthsSinceEpoch handles negative indices** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
825. `rdp-825` **clampHebrewDay returns original day when valid** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
826. `rdp-826` **clampHebrewDay returns month maximum** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.
827. `rdp-827` **hebrewMonthNumber converts to 1-based** (unit; missing feature)
     No Hebrew date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hebrew date maths does not exist.

# react-day-picker Hijri calendar

`packages/hijri`. We have no Hijri date adapter.

## packages/hijri/src/hijri/index.test.tsx

components: renders the calendar preset, which maps onto brn/hlm calendar-next driven by a BrnDateAdapter, with names from the helm locale input (Intl.DateTimeFormat) and labels from the helm labels input / provideHlmCalendarConfig; calendar-next has no BrnCalendarI18n. Of the non-Gregorian calendars only Persian (Jalali) has an adapter today.

### Hijri DayPicker

828. `rdp-828` **applies dateLib overrides after Hijri defaults** (browser; missing feature)
     No Hijri adapter/preset exists, so there are no Hijri defaults to override.
829. `rdp-829` **renders Hijri month caption by default** (browser; missing feature)
     No Hijri (Umm al-Qura) date adapter or Arabic i18n preset.
830. `rdp-830` **renders English month names when locale=enUS** (browser; missing feature)
     No Hijri date adapter (English Hijri month names unavailable).
831. `rdp-831` **uses the same Hijri date for the grid, its caption and its day buttons** (browser; missing feature)
     No Hijri date adapter, so grid, caption and day buttons cannot use a Hijri date.
832. `rdp-832` **renders Latin digits with Arabic locale when numerals=latn** (browser; missing feature)
     No Hijri adapter and no numerals option for the calendar.
833. `rdp-833` **clamps an out-of-range month before the minimum and disables previous navigation** (browser; missing feature)
     No Hijri adapter with a converter range, so no clamping of out-of-range months or disabling of navigation at its bounds.
834. `rdp-834` **clamps an out-of-range month after the maximum and disables next navigation** (browser; missing feature)
     No Hijri adapter with a converter range, so no clamping after the maximum or disabling of next navigation.
835. `rdp-835` **bounds navigation by default at the minimum converter month** (browser; missing feature)
     No adapter-defined minimum date; navigation is bounded only by user min/max inputs.
836. `rdp-836` **bounds navigation by default at the maximum converter month** (browser; missing feature)
     No adapter-defined maximum date; navigation is bounded only by user min/max inputs.
837. `rdp-837` **clamps startMonth below range** (browser; missing feature)
     No Hijri converter range to clamp a start month against.
838. `rdp-838` **clamps endMonth above range** (browser; missing feature)
     No Hijri converter range to clamp an end month against.

## packages/hijri/src/hijri/lib/addMonths.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### addMonths › when the source day does not exist in the next Hijri month

839. `rdp-839` **clamps day to the last day of the target month** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### addMonths › when adding months past the maximum supported range

840. `rdp-840` **returns the maximum supported date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### addMonths › when subtracting months past the minimum supported range

841. `rdp-841` **returns the minimum supported date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/addYears.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### addYears › when the source day does not exist in the target Hijri year

842. `rdp-842` **clamps day to the last day of the target month** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### addYears › when adding years past the maximum supported range

843. `rdp-843` **returns the maximum supported date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### addYears › when subtracting years past the minimum supported range

844. `rdp-844` **returns the minimum supported date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/differenceInCalendarMonths.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### differenceInCalendarMonths

845. `rdp-845` **returns month distance in Hijri calendar** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.
846. `rdp-846` **handles Hijri year boundaries** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/eachMonthOfInterval.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### eachMonthOfInterval › when interval is within the supported range

847. `rdp-847` **returns each Hijri month start in the interval** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### eachMonthOfInterval › when interval starts before converter minimum

848. `rdp-848` **clamps the first returned month to Hijri minimum** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### eachMonthOfInterval › when interval ends after converter maximum

849. `rdp-849` **clamps the last returned month to Hijri maximum month** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### eachMonthOfInterval › when interval is invalid

850. `rdp-850` **throws a RangeError** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/eachYearOfInterval.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### eachYearOfInterval › when interval is within the supported range

851. `rdp-851` **returns inclusive Hijri years** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### eachYearOfInterval › when interval starts before converter minimum

852. `rdp-852` **starts returned years from Hijri minimum year** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### eachYearOfInterval › when interval ends after converter maximum

853. `rdp-853` **ends returned years at Hijri maximum year** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### eachYearOfInterval › when interval is invalid

854. `rdp-854` **returns an empty array** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/endOfMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### endOfMonth

855. `rdp-855` **returns the last day of the Hijri month** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/endOfYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### endOfYear

856. `rdp-856` **returns the last day of the Hijri year** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/format.test.ts

maps onto the date adapter, but BrnDateAdapter has no format/numerals API, so this is a missing feature.

### hijri format

857. `rdp-857` **formats caption with Hijri month and year** (unit; missing feature)
     No Hijri (Umm al-Qura) formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hijri (Umm al-Qura) adapter exists.
858. `rdp-858` **keeps localized date order and padding at a month boundary** (unit; missing feature)
     No Hijri (Umm al-Qura) formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hijri (Umm al-Qura) adapter exists.
859. `rdp-859` **formats day token in range** (unit; missing feature)
     No Hijri (Umm al-Qura) formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hijri (Umm al-Qura) adapter exists.
860. `rdp-860` **formats narrow weekday token used for weekday headers** (unit; missing feature)
     No Hijri (Umm al-Qura) formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hijri (Umm al-Qura) adapter exists.

### hijri format › when date is outside converter range

861. `rdp-861` **falls back to Gregorian numeric tokens** (unit; missing feature)
     No Hijri (Umm al-Qura) formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hijri (Umm al-Qura) adapter exists.

### hijri format › when DateLib numerals option is set

862. `rdp-862` **replaces digits using configured numeral system** (unit; missing feature)
     No Hijri (Umm al-Qura) formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hijri (Umm al-Qura) adapter exists.

### hijri format

863. `rdp-863` **uses the converter when Intl silently falls back to Gregorian** (unit; missing feature)
     No Hijri (Umm al-Qura) formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hijri (Umm al-Qura) adapter exists.

### hijri format › when Intl.DateTimeFormat does not support "islamic-umalqura"

864. `rdp-864` **formats month and year using fallback names** (unit; missing feature)
     No Hijri (Umm al-Qura) formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hijri (Umm al-Qura) adapter exists.
865. `rdp-865` **formats weekday tokens using fallback weekday names** (unit; missing feature)
     No Hijri (Umm al-Qura) formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hijri (Umm al-Qura) adapter exists.
866. `rdp-866` **formats full date style using fallback formatting** (unit; missing feature)
     No Hijri (Umm al-Qura) formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hijri (Umm al-Qura) adapter exists.
867. `rdp-867` **formats time tokens without throwing** (unit; missing feature)
     No Hijri (Umm al-Qura) formatting: BrnDateAdapter has no format(date, pattern) API, no numerals option, and no Hijri (Umm al-Qura) adapter exists.

## packages/hijri/src/hijri/lib/getMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### getMonth

868. `rdp-868` **returns the Hijri month index** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/getYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### getYear

869. `rdp-869` **returns the Hijri year** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/isSameMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### isSameMonth

870. `rdp-870` **returns true for dates in the same Hijri month** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.
871. `rdp-871` **returns false for dates in different Hijri months** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/isSameYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### isSameYear

872. `rdp-872` **returns true for dates in the same Hijri year** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.
873. `rdp-873` **returns false for dates in different Hijri years** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/newDate.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### newDate

874. `rdp-874` **creates the Gregorian equivalent for a Hijri date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.
875. `rdp-875` **normalizes invalid Hijri month and day values** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/setMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### setMonth › when the source day does not exist in the target Hijri month

876. `rdp-876` **clamps day to the last day of the target month** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### setMonth › when setting month past the maximum supported range

877. `rdp-877` **returns the maximum supported date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### setMonth › when setting month before the minimum supported range

878. `rdp-878` **returns the minimum supported date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/setYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### setYear › when the source day does not exist in the target Hijri year

879. `rdp-879` **clamps day to the last day of the target month** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### setYear › when setting year past the maximum supported range

880. `rdp-880` **returns the maximum supported date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### setYear › when setting year before the minimum supported range

881. `rdp-881` **returns the minimum supported date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/startOfMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### startOfMonth

882. `rdp-882` **returns the first day of the Hijri month** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/lib/startOfYear.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### startOfYear

883. `rdp-883` **returns the first day of the Hijri year** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/utils/conversion.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### toHijriDate › when the Gregorian date is outside converter range

884. `rdp-884` **clamps dates before 1924-08-01 to 1343-01-01** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.
885. `rdp-885` **clamps dates after 2077-11-16 to 1500-12-30** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### toGregorianDate › when the Hijri date is outside converter range

886. `rdp-886` **clamps dates before 1343-01-01 to 1924-08-01** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.
887. `rdp-887` **clamps dates after 1500-12-30 to 2077-11-16** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### toGregorianDate › when the Hijri date has invalid month/day values

888. `rdp-888` **normalizes and returns a valid Gregorian date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/utils/daysInMonth.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### getDaysInMonth › when checking converter boundaries

889. `rdp-889` **returns a valid length for the first supported month** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.
890. `rdp-890` **returns a valid length for the last supported month** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.
891. `rdp-891` **does not throw for 1500-12** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### getDaysInMonth › when scanning supported years

892. `rdp-892` **always returns 29 or 30 days** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

## packages/hijri/src/hijri/utils/range.test.ts

maps onto the date adapter: calendar date maths that a non-Gregorian BrnDateAdapter (like BrnJalaliDateAdapter) would implement.

### clampGregorianDate › when date is before converter minimum

893. `rdp-893` **returns Gregorian minimum** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### clampGregorianDate › when date is after converter maximum

894. `rdp-894` **returns Gregorian maximum** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### clampGregorianDate › when date is already in range

895. `rdp-895` **returns the same date instance** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### wasGregorianDateClamped

896. `rdp-896` **returns true for a date below minimum** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.
897. `rdp-897` **returns false for a date in range** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### clampHijriDate › when month index overflows

898. `rdp-898` **normalizes month into next Hijri year** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### clampHijriDate › when month index underflows

899. `rdp-899` **normalizes month into previous Hijri year** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### clampHijriDate › when day is below 1

900. `rdp-900` **clamps day to 1** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### clampHijriDate › when day is above 30

901. `rdp-901` **clamps day to 30** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### clampHijriDate › when date is below Hijri minimum

902. `rdp-902` **returns Hijri minimum** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### clampHijriDate › when date is above Hijri maximum

903. `rdp-903` **returns Hijri maximum** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

### wasHijriDateClamped

904. `rdp-904` **returns true for a clamped Hijri date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.
905. `rdp-905` **returns false for an unchanged Hijri date** (unit; missing feature)
     No Hijri (Umm al-Qura) date adapter: BrnDateAdapter implementations are Gregorian (native, UTC, Luxon) and Jalali only, so this Hijri (Umm al-Qura) date maths does not exist.

# react-day-picker Persian calendar

`packages/persian`. We have a Jalali date adapter (`libs/brain/date-time`, with its own specs), but none of these upstream tests checks maths our specs prove: they check formatting, locales and rendering.

## packages/persian/src/index.test.tsx

components: renders the calendar preset, which maps onto brn/hlm calendar-next driven by a BrnDateAdapter, with names from the helm locale input (Intl.DateTimeFormat) and labels from the helm labels input / provideHlmCalendarConfig; calendar-next has no BrnCalendarI18n. Of the non-Gregorian calendars only Persian (Jalali) has an adapter today.

### Persian DayPicker

906. `rdp-906` **renders Persian month caption and RTL direction by default** (browser; missing feature)
     calendar-next: BrnJalaliDateAdapter exists and the root has a dir input, but no Persian preset or default RTL ships; hlm-calendar formats the caption with Intl.DateTimeFormat over the adapter's year and month read as a Gregorian date, so a Jalali month gets no Persian month name. The date-picker-jalali-persian test page drives the 1.x calendar (provideBrnCalendarI18n) and has no spec.
907. `rdp-907` **renders English month caption with Latin digits when requested** (browser; missing feature)
     calendar-next: no English Jalali month names (Azar) and no numerals option; hlm-calendar has no caption formatter hook (no formatHeader), its caption comes from Intl.DateTimeFormat over the adapter's year and month read as a Gregorian date, so a Jalali adapter gets Gregorian month names.
908. `rdp-908` **applies dateLib overrides after Persian defaults** (browser; gap)
     Reading: a custom formatHeader via provideBrnCalendarI18n with provideDateAdapter(BrnJalaliDateAdapter) would set the caption (calendar-i18n.ts, test page date-picker-jalali-persian). No test.
909. `rdp-909` **getDateLib formats Jalali dates with configured numerals** (unit; missing feature)
     BrnDateAdapter has no format(date, pattern) and there is no numerals option; JalaliDate.toString gives only 1403/09/11 in Latin digits, untested.
910. `rdp-910` **getDateLib applies consumer overrides after Jalali defaults** (unit; missing feature)
     No adapter format API to override; overrides are only whole-adapter replacement via provideDateAdapter.
911. `rdp-911` **noonSafe keeps full weeks in historical time zones** (browser; missing feature)
     No timeZone or noonSafe option; BrnJalaliDateAdapter works in local time with no time-zone support.

## packages/persian/src/locale-jalali.test.ts

neither directly: calendar-next has no locale objects. The helm locale input is a BCP 47 string for Intl.DateTimeFormat and the labels input holds the button and select labels; no preset ships for this calendar.

### Jalali locales

912. `rdp-912` **faIRJalali exposes DayPicker labels** (unit; missing feature)
     calendar-next: no BrnCalendarI18n; labels are the helm labels input and provideHlmCalendarConfig (previous / next month, year and years labels, month and year select labels) with English defaults, weekday and day names come from the locale input through Intl. No Persian label preset ships and there are no labelWeekday style label functions.
913. `rdp-913` **enUSJalali exposes DayPicker labels** (unit; missing feature)
     calendar-next: no BrnCalendarI18n; labels are the helm labels input and provideHlmCalendarConfig with English defaults, names come from the locale input through Intl over Gregorian dates. No English-Jalali label or month-name preset ships.

# Our own traces

## Date picker

1. `ng-dp-1` **the trigger opens the calendar and a picked day fills the trigger** (browser; covered)
   date-picker.manual.spec.ts: "opens the calendar and selects a date".
2. `ng-dp-2` **the multi date picker opens the calendar and takes a picked day** (browser; covered)
   date-picker.manual.spec.ts: "opens the calendar and selects a date".
3. `ng-dp-3` **the range date picker opens the calendar and takes two picked days** (browser; covered)
   date-picker.manual.spec.ts: "opens the calendar and selects a range".
4. `ng-dp-4` **the month-year date picker opens the month-year calendar** (browser; covered)
   date-picker.spec.ts: "opens the month-year calendar".
5. `ng-dp-5` **each input date picker renders its input** (browser; covered)
   date-picker.spec.ts: "renders the input". date-picker.spec.ts: "renders the input". date-picker.spec.ts: "renders the input". date-picker.spec.ts: "renders the input".
6. `ng-dp-6` **editing in the middle of the input keeps the caret where it is** (browser; covered)
   date-picker.manual.spec.ts: "keeps the caret position while editing in the middle". date-picker.manual.spec.ts: "keeps the caret position while editing in the middle". date-picker.manual.spec.ts: "keeps the caret position while editing in the middle". date-picker.manual.spec.ts: "keeps the caret position while editing in the middle".
7. `ng-dp-7` **a typed value is committed on blur and shown in the display format** (browser; covered)
   date-picker.manual.spec.ts: "commits a typed date on blur and shows the display format". date-picker.manual.spec.ts: "commits typed dates on blur and shows the display format". date-picker.manual.spec.ts: "commits a typed range on blur and shows the display format". date-picker.manual.spec.ts: "commits a typed month/year on blur and shows the display format".
8. `ng-dp-8` **Enter commits a typed date and keeps focus; blur then shows the display format** (browser; covered)
   date-picker.manual.spec.ts: "commits on Enter and keeps focus, then blur shows the display format".
9. `ng-dp-9` **blur after Enter keeps the value** (browser; covered)
   date-picker.manual.spec.ts: "keeps the value when blurring after Enter (regression)". date-picker.manual.spec.ts: "keeps the value when blurring after Enter (regression)". date-picker.manual.spec.ts: "keeps the value when blurring after Enter (regression)". date-picker.manual.spec.ts: "keeps the value when blurring after Enter (regression)".
10. `ng-dp-10` **the clear button clears the value** (browser; covered)
    date-picker.manual.spec.ts: "clears the value with the clear button".
11. `ng-dp-11` **invalid text stays in the input and leaves the model empty** (browser; covered)
    date-picker.manual.spec.ts: "keeps invalid text but leaves the model empty". date-picker.manual.spec.ts: "keeps invalid text but leaves the model empty". date-picker.manual.spec.ts: "keeps invalid text but leaves the model empty". date-picker.manual.spec.ts: "keeps invalid text but leaves the model empty".
12. `ng-dp-12` **the open date picker passes the accessibility checks** (browser; covered)
    date-picker.spec.ts: "passes accessibility checks".
13. `ng-dp-13` **picking a shorter month in the dropdown from a month-end date keeps that month** (browser; covered)
    date-picker.manual.spec.ts: "keeps the focused month when navigating to a shorter month via the dropdown".
14. `ng-dp-14` **picking a month whose same day is before min shows that month and focuses min** (browser; covered)
    date-picker.manual.spec.ts: "shows the picked month and focuses the min date instead of staying on the old month".
15. `ng-dp-15` **the popup aligns with the start or end of the trigger, centered by default** (browser; covered)
    hlm-date-picker-align.spec.ts: "aligns the popup with the start of the trigger". hlm-date-picker-align.spec.ts: "aligns the popup with the end of the trigger". hlm-date-picker-align.spec.ts: "centers the popup on the trigger by default".
16. `ng-dp-16` **Field description and error ids reach the date picker** (browser; covered)
    hlm-date-picker-form.spec.ts: "propagates description/error ids to the date picker".
17. `ng-dp-17` **an invalid date picker does not mark the calendar's month and year selects invalid** (browser; covered)
    hlm-date-picker-form.spec.ts: "does not mark the calendar month/year selects as invalid when the date picker is invalid".
18. `ng-dp-18` **opening and closing the trigger touches the control, so the Field shows it invalid** (browser; covered)
    hlm-date-picker-form.spec.ts: "marks the field host as invalid when the trigger is opened then closed".
19. `ng-dp-19` **ARIA attributes go to the inner input, and the descriptions are merged** (browser; covered)
    hlm-date-picker-input-a11y.spec.ts: "forwards ARIA attributes to the inner input instead of the host". hlm-date-picker-input-a11y.spec.ts: "merges the consumer description with the field description".
20. `ng-dp-20` **aria-invalid on the input follows the error state matcher, forceInvalid and a consumer override** (browser; covered)
    hlm-date-picker-input-a11y.spec.ts: "announces invalid only once the error state matcher reports it". hlm-date-picker-input-a11y.spec.ts: "lets the consumer override aria-invalid". hlm-date-picker-input-a11y.spec.ts: "keeps a consumer aria-invalid="false" over the error state matcher". hlm-date-picker-input-a11y.spec.ts: "is announced as invalid when forced invalid".

## Calendar

21. `ng-dp-21` **arrow keys skip disabled days and fall back when max blocks the move** (browser; covered)
    brn-calendar-cell-button.spec.ts: "skips disabled weekends on ArrowRight". brn-calendar-cell-button.spec.ts: "skips a disabled ArrowDown target". brn-calendar-cell-button.spec.ts: "falls back when the max date blocks forward focus".
22. `ng-dp-22` **Home and End go to the first and last enabled day of the month** (browser; covered)
    brn-calendar-cell-button.spec.ts: "finds the first enabled day on Home". brn-calendar-cell-button.spec.ts: "keeps %s inside the focused month when availability changes". brn-calendar-cell-button.spec.ts: "moves Home to the first enabled day when min falls inside the month". brn-calendar-cell-button.spec.ts: "moves End to the last enabled day when max falls inside the month".
23. `ng-dp-23` **PageUp skips a disabled day with the same number** (browser; covered)
    brn-calendar-cell-button.spec.ts: "skips a disabled same-numbered day on PageUp".
24. `ng-dp-24` **the tab stop stays on an enabled day, also when availability changes** (browser; covered)
    brn-calendar-cell-button.spec.ts: "keeps the tab stop on an enabled day when the initial day is disabled". brn-calendar-cell-button.spec.ts: "preserves keyboard focus in the navigated month when availability changes".
25. `ng-dp-25` **the search for an enabled day skips disabled days, stays inside min and max, and gives up** (browser; covered)
    find-enabled-date.spec.ts: "returns no result at the end of a bounded disabled range". find-enabled-date.spec.ts: "stops searching if every date is disabled". find-enabled-date.spec.ts: "stops at a boundary when the search moves away from the allowed range". find-enabled-date.spec.ts: "skips closed weekends in both directions". find-enabled-date.spec.ts: "searches inward to the first enabled day when a boundary is inside the month". find-enabled-date.spec.ts: "does not start keyboard focus on a disabled date". find-enabled-date.spec.ts: "moves back when min/max leave no available forward date". find-enabled-date.spec.ts: "searches past a full year of disabled dates inside the allowed range".
26. `ng-dp-26` **the month buttons go to the nearest enabled day of the next month, and are disabled when it has none** (browser; covered)
    brn-calendar-nav-button.spec.ts: "focuses the same day number when that day is enabled in the target month". brn-calendar-nav-button.spec.ts: "focuses the constrained day when max cuts the target month and that day is enabled". brn-calendar-nav-button.spec.ts: "keeps next enabled when dateDisabled rejects only the same day number in the target month". brn-calendar-nav-button.spec.ts: "keeps previous enabled when dateDisabled rejects only the same day number in the target month". brn-calendar-nav-button.spec.ts: "disables next when dateDisabled rejects every day in the target month".
27. `ng-dp-27` **a range calendar shows several months that follow the focused date** (browser; covered)
    brn-calendar-range-months.spec.ts: "renders the given number of consecutive months". brn-calendar-range-months.spec.ts: "does not shift the displayed months when focus moves within them". brn-calendar-range-months.spec.ts: "shifts the displayed months when focus leaves them". brn-calendar-range-months.spec.ts: "navigates one month at a time with the previous and next buttons". brn-calendar-range-months.spec.ts: "shows a month at a given offset".
28. `ng-dp-28` **the month and year selects keep their place with several months** (browser; covered)
    brn-calendar-range-months.spec.ts: "keeps the selected month at the position of its select". brn-calendar-range-months.spec.ts: "does not move the displayed months when the selected month is rejected". brn-calendar-range-months.spec.ts: "does not move the displayed months when the selected year is rejected". hlm-calendar-range-months.spec.ts: "does not move the focused date when the selects are synced on render".
29. `ng-dp-29` **the year select offers 100 years back and 10 ahead by default** (browser; covered)
    calendar-i18n.spec.ts: "should set years to 100 years in the past and 10 years in the future relative to the current date".
30. `ng-dp-30` **the month-year calendar buttons have English labels that i18n can replace at runtime** (browser; covered)
    brn-month-year-calendar-nav-button.spec.ts: "should use the default English labels in the year view". brn-month-year-calendar-nav-button.spec.ts: "should use the default English labels in the month view". brn-month-year-calendar-nav-button.spec.ts: "should keep the default labels when only other i18n keys are provided". brn-month-year-calendar-nav-button.spec.ts: "should use the translated labels in the year view". brn-month-year-calendar-nav-button.spec.ts: "should use the translated labels in the month view". brn-month-year-calendar-nav-button.spec.ts: "should translate a single label key and keep the defaults for the others". brn-month-year-calendar-nav-button.spec.ts: "should update the labels when the view changes". brn-month-year-calendar-nav-button.spec.ts: "should update the labels when the language changes at runtime".
31. `ng-dp-31` **in a popover opened from an input, focus stays on the input until a month or year is picked** (browser; covered)
    hlm-calendar-focus.spec.ts: "keeps focus on the input that opened the popover". hlm-calendar-focus.spec.ts: "still updates the focused date when a month or year is picked".
32. `ng-dp-32` **Enter selects the focused day** (browser; covered)
    calendar.manual.spec.ts: "should select the date when the enter key is pressed".

## 1.x

Every 1.x test of the date picker and calendar, once, under its spec file, with its title word for word. The date picker and calendar are still on their 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

<!-- prettier-ignore -->
### libs/helm/date-picker/src/lib/__tests__/hlm-date-picker-align.spec.ts

1. `old-dp-1` **aligns the popup with the start of the trigger** (browser)
2. `old-dp-2` **aligns the popup with the end of the trigger** (browser)
3. `old-dp-3` **centers the popup on the trigger by default** (browser)

<!-- prettier-ignore -->
### libs/helm/date-picker/src/lib/__tests__/hlm-date-picker-form.spec.ts

1. `old-dp-4` **propagates description/error ids to the date picker** (browser)
2. `old-dp-5` **does not mark the calendar month/year selects as invalid when the date picker is invalid** (browser)
3. `old-dp-6` **marks the field host as invalid when the trigger is opened then closed** (browser)

<!-- prettier-ignore -->
### libs/helm/date-picker/src/lib/__tests__/hlm-date-picker-input-a11y.spec.ts

1. `old-dp-7` **forwards ARIA attributes to the inner input instead of the host** (browser)
2. `old-dp-8` **announces invalid only once the error state matcher reports it** (browser)
3. `old-dp-9` **lets the consumer override aria-invalid** (browser)
4. `old-dp-10` **merges the consumer description with the field description** (browser)
5. `old-dp-11` **keeps a consumer aria-invalid="false" over the error state matcher** (browser)
6. `old-dp-12` **is announced as invalid when forced invalid** (browser)

### apps/ui-e2e/src/date-picker/date-picker.manual.spec.ts

1. `old-dp-13` **opens the calendar and selects a date** (browser)
   In `date picker › single - trigger`, line 46.
2. `old-dp-14` **keeps the focused month when navigating to a shorter month via the dropdown** (browser)
3. `old-dp-15` **shows the picked month and focuses the min date instead of staying on the old month** (browser)
4. `old-dp-16` **keeps the caret position while editing in the middle** (browser)
   In `date picker › single - input`, line 113.
5. `old-dp-17` **commits a typed date on blur and shows the display format** (browser)
6. `old-dp-18` **commits on Enter and keeps focus, then blur shows the display format** (browser)
7. `old-dp-19` **keeps the value when blurring after Enter (regression)** (browser)
   In `date picker › single - input`, line 140.
8. `old-dp-20` **clears the value with the clear button** (browser)
9. `old-dp-21` **keeps invalid text but leaves the model empty** (browser)
   In `date picker › single - input`, line 157.
10. `old-dp-22` **opens the calendar and selects a date** (browser)
    In `date picker › multi - trigger`, line 170.
11. `old-dp-23` **keeps the caret position while editing in the middle** (browser)
    In `date picker › multi - input`, line 183.
12. `old-dp-24` **commits typed dates on blur and shows the display format** (browser)
13. `old-dp-25` **keeps the value when blurring after Enter (regression)** (browser)
    In `date picker › multi - input`, line 197.
14. `old-dp-26` **keeps invalid text but leaves the model empty** (browser)
    In `date picker › multi - input`, line 205.
15. `old-dp-27` **opens the calendar and selects a range** (browser)
16. `old-dp-28` **keeps the caret position while editing in the middle** (browser)
    In `date picker › range - input`, line 234.
17. `old-dp-29` **commits a typed range on blur and shows the display format** (browser)
18. `old-dp-30` **keeps the value when blurring after Enter (regression)** (browser)
    In `date picker › range - input`, line 248.
19. `old-dp-31` **keeps invalid text but leaves the model empty** (browser)
    In `date picker › range - input`, line 256.
20. `old-dp-32` **keeps the caret position while editing in the middle** (browser)
    In `date picker › month-year - input`, line 269.
21. `old-dp-33` **commits a typed month/year on blur and shows the display format** (browser)
22. `old-dp-34` **keeps the value when blurring after Enter (regression)** (browser)
    In `date picker › month-year - input`, line 283.
23. `old-dp-35` **keeps invalid text but leaves the model empty** (browser)
    In `date picker › month-year - input`, line 291.

### apps/ui-e2e/src/date-picker/date-picker.spec.ts

1. `old-dp-36` **passes accessibility checks** (browser)
2. `old-dp-37` **renders the input** (browser)
   In `date picker › single - input`, line 29.
3. `old-dp-38` **renders the input** (browser)
   In `date picker › multi - input`, line 40.
4. `old-dp-39` **renders the input** (browser)
   In `date picker › range - input`, line 51.
5. `old-dp-40` **opens the month-year calendar** (browser)
6. `old-dp-41` **renders the input** (browser)
   In `date picker › month-year - input`, line 73.

### libs/brain/calendar/src/lib/brn-calendar-cell-button.spec.ts

1. `old-cal-1` **skips disabled weekends on ArrowRight** (browser)
2. `old-cal-2` **moves actual keyboard focus across a month boundary** (browser)
3. `old-cal-3` **preserves keyboard focus in the navigated month when availability changes** (browser)
4. `old-cal-4` **keeps the tab stop on an enabled day when the initial day is disabled** (browser)
   Difference (calendar-next): the default tab stop is the first enabled day of the month; the port sets tabStop="next-enabled-day". Row `calendar-tab-stop-first-day` of `calendar-1x`.
5. `old-cal-5` **falls back when the max date blocks forward focus** (browser)
   Difference (calendar-next): the default tab stop is the first enabled day of the month; the port sets tabStop="next-enabled-day". Row `calendar-tab-stop-first-day` of `calendar-1x`.
6. `old-cal-6` **skips a disabled ArrowDown target** (browser)
7. `old-cal-7` **finds the first enabled day on Home** (browser)
   Difference (calendar-next): Home and End move within the week by default; the port sets homeEndScope="month". Row `calendar-home-end-week` of `calendar-1x`.
8. `old-cal-8` **keeps %s inside the focused month when availability changes** (browser)
   A family (`each`): one line for every case. Difference (calendar-next): Home and End move within the week by default; the port sets homeEndScope="month". Row `calendar-home-end-week` of `calendar-1x`.
9. `old-cal-9` **moves Home to the first enabled day when min falls inside the month** (browser)
   Difference (calendar-next): Home and End move within the week by default; the port sets homeEndScope="month". Row `calendar-home-end-week` of `calendar-1x`.
10. `old-cal-10` **moves End to the last enabled day when max falls inside the month** (browser)
    Difference (calendar-next): Home and End move within the week by default; the port sets homeEndScope="month". Row `calendar-home-end-week` of `calendar-1x`.
11. `old-cal-11` **skips a disabled same-numbered day on PageUp** (browser)
12. `old-cal-12` **uses the previous enabled date for ArrowRight in RTL** (browser)

### libs/brain/calendar/src/lib/brn-calendar-nav-button.spec.ts

1. `old-cal-13` **keeps next enabled when dateDisabled rejects only the same day number in the target month** (browser)
2. `old-cal-14` **keeps previous enabled when dateDisabled rejects only the same day number in the target month** (browser)
3. `old-cal-15` **focuses the same day number when that day is enabled in the target month** (browser)
4. `old-cal-16` **disables next when max is the last day of the focused month** (browser)
   Difference (calendar-next): a blocked month button is not natively disabled; it has aria-disabled="true" and tabindex="-1" (rdp-485), and the test asserts aria-disabled. Row `calendar-nav-aria-disabled` of `calendar-1x`.
5. `old-cal-17` **disables previous when min is the first day of the focused month** (browser)
   Difference (calendar-next): a blocked month button is not natively disabled; it has aria-disabled="true" and tabindex="-1" (rdp-485), and the test asserts aria-disabled. Row `calendar-nav-aria-disabled` of `calendar-1x`.
6. `old-cal-18` **focuses the constrained day when max cuts the target month and that day is enabled** (browser)
7. `old-cal-19` **disables next when dateDisabled rejects every day in the target month** (browser)
   Difference (calendar-next): a blocked month button is not natively disabled; it has aria-disabled="true" and tabindex="-1" (rdp-485), and the test asserts aria-disabled. Row `calendar-nav-aria-disabled` of `calendar-1x`.

### libs/brain/calendar/src/lib/i18n/calendar-i18n.spec.ts

1. `old-cal-20` **should set years to 100 years in the past and 10 years in the future relative to the current date** (browser)
   Difference (calendar-next): the default year list ends at this year; the port sets yearsAfter 10 on the year select. Row `calendar-year-dropdown-bounds` of `calendar-1x`.

### libs/brain/calendar/src/lib/mode/brn-calendar-range-months.spec.ts

1. `old-cal-21` **renders the given number of consecutive months** (browser)
2. `old-cal-22` **marks days outside of the month they are rendered in** (browser)
3. `old-cal-23` **only makes the focused day focusable within its own month** (browser)
4. `old-cal-24` **labels each grid by the header of its month** (browser)
5. `old-cal-25` **does not shift the displayed months when focus moves within them** (browser)
6. `old-cal-26` **shifts the displayed months when focus leaves them** (browser)
   Difference from react-day-picker, which has no test for it: when a key leaves the shown months, upstream makes the month of the focused day the first shown month (useCalendar goToDay), with or without pagedNavigation; ours moves the shown months by as little as shows the day, so after these keys ours shows December and January where upstream would show January and February.
7. `old-cal-27` **navigates one month at a time with the previous and next buttons** (browser)
8. `old-cal-28` **shows a month at a given offset** (browser)
9. `old-cal-29` **keeps the selected month at the position of its select** (browser)
10. `old-cal-30` **does not move the displayed months when the selected month is rejected** (browser)
11. `old-cal-31` **does not move the displayed months when the selected year is rejected** (browser)

### libs/brain/calendar/src/lib/month-year-calendar/brn-month-year-calendar-nav-button.spec.ts

1. `old-cal-32` **should use the default English labels in the year view** (browser)
2. `old-cal-33` **should use the default English labels in the month view** (browser)
3. `old-cal-34` **should keep the default labels when only other i18n keys are provided** (browser)
4. `old-cal-35` **should use the translated labels in the year view** (browser)
5. `old-cal-36` **should use the translated labels in the month view** (browser)
6. `old-cal-37` **should translate a single label key and keep the defaults for the others** (browser)
7. `old-cal-38` **should update the labels when the view changes** (browser)
8. `old-cal-39` **should update the labels when the language changes at runtime** (browser)

### libs/brain/calendar/src/lib/utils/find-enabled-date.spec.ts

1. `old-cal-40` **skips closed weekends in both directions** (browser)
2. `old-cal-41` **searches inward to the first enabled day when a boundary is inside the month** (browser)
3. `old-cal-42` **stops at a boundary when the search moves away from the allowed range** (browser)
4. `old-cal-43` **does not start keyboard focus on a disabled date** (browser)
5. `old-cal-44` **moves back when min/max leave no available forward date** (browser)
6. `old-cal-45` **searches past a full year of disabled dates inside the allowed range** (browser)
7. `old-cal-46` **returns no result at the end of a bounded disabled range** (browser)
8. `old-cal-47` **stops searching if every date is disabled** (browser)

### libs/helm/calendar/src/lib/hlm-calendar-focus.spec.ts

1. `old-cal-48` **keeps focus on the input that opened the popover** (browser)
2. `old-cal-49` **still updates the focused date when a month or year is picked** (browser)

### libs/helm/calendar/src/lib/hlm-calendar-range-months.spec.ts

1. `old-cal-50` **does not move the focused date when the selects are synced on render** (browser)

### apps/ui-e2e/src/calendar/calendar.manual.spec.ts

1. `old-cal-51` **should select the date** (browser)
2. `old-cal-52` **should select a date when clicked** (browser)
3. `old-cal-53` **should select the date when the enter key is pressed** (browser)
4. `old-cal-54` **should allow keyboard navigation on arrow right** (browser)
5. `old-cal-55` **should allow keyboard navigation on arrow left** (browser)
6. `old-cal-56` **should allow keyboard navigation on arrow up** (browser)
7. `old-cal-57` **should allow keyboard navigation on arrow down** (browser)
8. `old-cal-58` **should allow keyboard navigation on home and end** (browser)
   Difference (calendar-next): Home and End move within the week by default; the port sets homeEndScope="month". Row `calendar-home-end-week` of `calendar-1x`.

### apps/ui-e2e/src/calendar/calendar.spec.ts

1. `old-cal-59` **should select focus the selected date** (browser)
2. `old-cal-60` **should navigate to the previous month** (browser)
3. `old-cal-61` **should navigate to the next month** (browser)

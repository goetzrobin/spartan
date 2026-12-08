# Date picker and calendar traces

One inventory for both: the date picker (`libs/brain/date-picker`, `libs/helm/date-picker`) is a popover or an input around the calendar (`libs/brain/calendar`, `libs/helm/calendar`), and the only upstream tests are calendar tests. The calendar tests are found through `parity/specs.json`.

Sources, each test listed once:

- ng-primitives `packages/ng-primitives/date-picker`, commit 9c4c57d. Ids `ngdp-<n>`. Its date picker is a calendar grid with no popover, so every test is a calendar test.
- Base UI, commit c89b313, has no date picker and no calendar.
- Our own traces: ids `ng-dp-<n>`, in the last part. They list what our date picker and calendar do beyond the ng-primitives tests.
- Not inventoried: `react-day-picker`, which shadcn uses. It is not checked out here.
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

# ng-primitives date picker tests

## date-picker-component.test.ts

### DatePicker (reusable component)

1. `ngdp-1` **should render the formatted month/year label for the focused date** (browser; covered)
   calendar.spec.ts: "should select focus the selected date". The header shows the month and year of the focused date.
2. `ngdp-2` **should render a weekday header row** (browser; gap)
   `*brnCalendarWeekday` renders the weekday row. No test.
3. `ngdp-3` **should update the label when navigating to the next month** (browser; covered)
   calendar.spec.ts: "should navigate to the next month".
4. `ngdp-4` **should update the label when navigating to the previous month** (browser; covered)
   calendar.spec.ts: "should navigate to the previous month".
5. `ngdp-5` **should emit dateChange and mark the day selected when a day is clicked** (browser; covered)
   calendar.manual.spec.ts: "should select a date when clicked". Ours sets the `date` model.
6. `ngdp-6` **should mark days outside the focused month with data-outside-month** (browser; covered)
   brn-calendar-range-months.spec.ts: "marks days outside of the month they are rendered in". Ours marks them with `data-outside`.
7. `ngdp-7` **should mark today with data-today** (browser; gap)
   `data-today`. No test.
8. `ngdp-8` **should not emit dateChange when the picker is disabled** (browser; gap)
   A disabled calendar disables every day. No test.

## date-picker-next-month.test.ts

### NgpDatePickerNextMonth

1. `ngdp-9` **should create** (browser; covered)
   calendar.spec.ts: "should navigate to the next month". A smoke test; the next button works in the e2e test.
2. `ngdp-10` **should navigate to next month when clicked** (browser; covered)
   calendar.spec.ts: "should navigate to the next month". brn-calendar-nav-button.spec.ts: "focuses the same day number when that day is enabled in the target month".
3. `ngdp-11` **should advance exactly one month from the 31st of a month into a shorter month** (browser; gap)
   The next button clamps the day to the length of the next month. No test.
4. `ngdp-12` **should handle navigation from December to January of next year** (browser; gap)
   No test.
5. `ngdp-13` **should not navigate when disabled** (browser; gap)
   A disabled calendar has no enabled day, so the button is disabled. No test.
6. `ngdp-14` **should be disabled when max date is in current month** (browser; covered)
   brn-calendar-nav-button.spec.ts: "disables next when max is the last day of the focused month".
7. `ngdp-15` **should not be disabled when max date is in next month** (browser; covered)
   brn-calendar-nav-button.spec.ts: "focuses the constrained day when max cuts the target month and that day is enabled".
8. `ngdp-16` **should set time to midnight when navigating** (browser; gap)
   The date adapter moves the focused date; ours does not reset the time. No test. Unsure whether ours should.
9. `ngdp-17` **should have correct aria-disabled attribute when disabled** (browser; gap)
   The disabled button has `aria-disabled`. The test checks `disabled` only.
10. `ngdp-18` **should have correct aria-disabled attribute when not disabled** (browser; covered)
    brn-calendar-nav-button.spec.ts: "keeps next enabled when dateDisabled rejects only the same day number in the target month".
11. `ngdp-19` **should have type="button" attribute for button elements** (browser; gap)
    The button has `type="button"`. No test.

## date-picker-previous-month.test.ts

### NgpDatePickerPreviousMonth

1. `ngdp-20` **should create** (browser; covered)
   calendar.spec.ts: "should navigate to the previous month".
2. `ngdp-21` **should navigate to previous month when clicked** (browser; covered)
   calendar.spec.ts: "should navigate to the previous month".
3. `ngdp-22` **should handle navigation from 31st of month to previous month without 31 days** (browser; gap)
   The previous button clamps the day to the length of the previous month. No test.
4. `ngdp-23` **should handle navigation from January to December of previous year** (browser; gap)
   No test.
5. `ngdp-24` **should not navigate when disabled** (browser; gap)
   As `ngdp-23`.
6. `ngdp-25` **should be disabled when min date is in current month** (browser; covered)
   brn-calendar-nav-button.spec.ts: "disables previous when min is the first day of the focused month".
7. `ngdp-26` **should not be disabled when min date is in previous month** (browser; gap)
   No test with a min in the previous month.
8. `ngdp-27` **should set time to midnight when navigating** (browser; gap)
   As `ngdp-16`.
9. `ngdp-28` **should have correct aria-disabled attribute when disabled** (browser; gap)
   As `ngdp-17`.
10. `ngdp-29` **should have correct aria-disabled attribute when not disabled** (browser; covered)
    brn-calendar-nav-button.spec.ts: "keeps previous enabled when dateDisabled rejects only the same day number in the target month".
11. `ngdp-30` **should have type="button" attribute for button elements** (browser; gap)
    The button has `type="button"`. No test.

## date-picker-primitive.test.ts

### NgpDatePicker › roles & grid attributes

1. `ngdp-31` **should expose role="grid" on the grid** (browser; gap)
   `brnCalendarGrid` has `role="grid"`. No test.
2. `ngdp-32` **should label the grid with the calendar label via aria-labelledby** (browser; covered)
   brn-calendar-range-months.spec.ts: "labels each grid by the header of its month".
3. `ngdp-33` **should render each week as a row** (browser; gap)
   Each day button has `role="gridcell"` in a table row. No test.
4. `ngdp-34` **should expose role="gridcell" on every day cell** (browser; gap)
   As `ngdp-33`.
5. `ngdp-35` **should apply a roving tabindex with exactly one tabbable day** (browser; covered)
   brn-calendar-range-months.spec.ts: "only makes the focused day focusable within its own month".
6. `ngdp-36` **should mark the grid as disabled when the picker is disabled** (browser; missing feature)
   The grid has no disabled attribute; only the days are disabled.

### NgpDatePicker › day accessible name

1. `ngdp-37` **should not label every day cell with the shared month label** (browser; gap)
   A day is named by its number only. No test.

### NgpDatePicker › month navigation

1. `ngdp-38` **should navigate to the next month when the next button is clicked** (browser; covered)
   calendar.spec.ts: "should navigate to the next month".
2. `ngdp-39` **should navigate to the previous month when the previous button is clicked** (browser; covered)
   calendar.spec.ts: "should navigate to the previous month".
3. `ngdp-40` **should re-render the grid rows after navigating to a shorter month** (browser; gap)
   The days follow the focused month. No test.

### NgpDatePicker › day selection

1. `ngdp-41` **should emit dateChange with the clicked date** (browser; covered)
   calendar.manual.spec.ts: "should select a date when clicked". Ours sets the `date` model.
2. `ngdp-42` **should mark the selected day with aria-selected and data-selected** (browser; covered)
   calendar.manual.spec.ts: "should select the date". `aria-selected` and `data-selected-single`.
3. `ngdp-43` **should reflect a controlled selected date** (browser; covered)
   calendar.manual.spec.ts: "should select the date". The story binds a date.
4. `ngdp-44` **should not emit dateChange when the whole picker is disabled** (browser; gap)
   No test.

### NgpDatePicker › today & selected marking

1. `ngdp-45` **should mark today with data-today** (browser; gap)
   `data-today`. No test.
2. `ngdp-46` **should mark days outside the focused month with data-outside-month** (browser; covered)
   brn-calendar-range-months.spec.ts: "marks days outside of the month they are rendered in".

### NgpDatePicker › keyboard grid navigation

1. `ngdp-47` **should move focus one day forward with ArrowRight** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on arrow right".
2. `ngdp-48` **should move focus one day backward with ArrowLeft** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on arrow left".
3. `ngdp-49` **should ignore navigation keys with a modifier held and not preventDefault** (browser; gap)
   Angular key bindings such as `keydown.arrowLeft` do not match with a modifier held. No test.
4. `ngdp-50` **should move focus one week forward with ArrowDown** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on arrow down".
5. `ngdp-51` **should move focus one week backward with ArrowUp** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on arrow up".
6. `ngdp-52` **should move focus to the first day of the month with Home** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on home and end".
7. `ngdp-53` **should move focus to the last day of the month with End** (browser; covered)
   calendar.manual.spec.ts: "should allow keyboard navigation on home and end".
8. `ngdp-54` **should move focus to the previous month with PageUp** (browser; covered)
   brn-calendar-cell-button.spec.ts: "skips a disabled same-numbered day on PageUp".
9. `ngdp-55` **should move focus to the next month with PageDown** (browser; gap)
   PageDown. No test.
10. `ngdp-56` **should cross the month boundary when arrowing off the first day** (browser; covered)
    calendar.manual.spec.ts: "should allow keyboard navigation on arrow left". brn-calendar-cell-button.spec.ts: "moves actual keyboard focus across a month boundary".
11. `ngdp-57` **should reverse ArrowRight/ArrowLeft in an RTL calendar** (browser; covered)
    brn-calendar-cell-button.spec.ts: "uses the previous enabled date for ArrowRight in RTL".

### NgpDatePicker › min/max disabling

1. `ngdp-58` **should disable days before the min date** (browser; gap)
   A day outside min and max is a disabled button. No test of the attribute.
2. `ngdp-59` **should disable days after the max date** (browser; gap)
   As `ngdp-58`.
3. `ngdp-60` **should not select a day disabled by min** (browser; gap)
   As `ngdp-58`.
4. `ngdp-61` **should disable days rejected by the dateDisabled predicate** (browser; covered)
   brn-calendar-cell-button.spec.ts: "skips disabled weekends on ArrowRight". `dateDisabled`.
5. `ngdp-62` **should stop searching at max instead of looping forever when every remaining day is disabled** (browser; covered)
   find-enabled-date.spec.ts: "returns no result at the end of a bounded disabled range". find-enabled-date.spec.ts: "stops searching if every date is disabled". Ours searches with `findEnabledDate`, which stops at the bound or gives up.
6. `ngdp-63` **should stop searching at min instead of looping forever when every remaining day is disabled** (browser; covered)
   find-enabled-date.spec.ts: "stops searching if every date is disabled". find-enabled-date.spec.ts: "stops at a boundary when the search moves away from the allowed range". As `ngdp-62`.

### NgpDatePicker › preserve time on select

1. `ngdp-64` **should preserve the existing time when selecting with preserveTime=true** (browser; missing feature)
   No `preserveTime`.
2. `ngdp-65` **should not emit dateChange when select is called with emit:false** (browser; missing feature)
   No `select()` method with an `emit` option.

### NgpDatePicker › controlled date

1. `ngdp-66` **should reflect a controlled date binding** (browser; covered)
   calendar.manual.spec.ts: "should select the date".
2. `ngdp-67` **should emit dateChange on click but keep the controlled selection when the parent does not write it back** (not applicable)
   No controlled mode: `date` is a model that the calendar sets on a press.

### NgpDatePicker › defaultDate (uncontrolled)

1. `ngdp-68` **should select the default date on init** (browser; missing feature)
   No `defaultDate`.
2. `ngdp-69` **should let a click override the default date** (browser; missing feature)
   As `ngdp-68`.
3. `ngdp-70` **should prefer a controlled date over the default date** (browser; missing feature)
   As `ngdp-68`.

### NgpDatePicker › defaultFocusedDate (uncontrolled)

1. `ngdp-71` **should apply the roving tabindex to the default focused date on init** (browser; gap)
   `defaultFocusedDate` sets the tab stop. No test of it alone.

## date-picker-row-render.test.ts

### NgpDatePickerRowRender

1. `ngdp-72` **should calculate the first day of the week offset** (browser; gap)
   The days come from `weekStartsOn` and the focused month. No test.
2. `ngdp-73` **should calculate the days and first week** (browser; gap)
   As `ngdp-72`.
3. `ngdp-74` **should calculate the days and last week** (browser; gap)
   As `ngdp-72`.
4. `ngdp-75` **should calculate the first week with the first day of the week offset** (browser; gap)
   As `ngdp-72`.
5. `ngdp-76` **should calculate the last week with the first day of the week offset** (browser; gap)
   As `ngdp-72`.
6. `ngdp-77` **should re-render rows in the DOM when firstDayOfWeek changes within the same month** (browser; gap)
   As `ngdp-72`.

## date-range-picker.test.ts

### NgpDateRangePicker

1. `ngdp-78` **should create** (browser; covered)
   brn-calendar-range-months.spec.ts: "renders the given number of consecutive months". A smoke test; the range calendar renders in its tests.

### NgpDateRangePicker › when selecting a date

1. `ngdp-79` **should select a start date when neither a start date nor an end date is selected** (browser; gap)
   The range e2e test picks two days but does not check the start and the end.
2. `ngdp-80` **should select an end date when a start date is selected and the selected date is after the start date** (browser; gap)
   As `ngdp-79`.
3. `ngdp-81` **should select a start date when a start date is selected and the selected date is before the start date** (not applicable)
   Ours keeps the first day as the end and makes the earlier day the start, so the range is kept.
4. `ngdp-82` **should select a single date when the selected date is the same as the start date** (browser; gap)
   Ours makes a one-day range. No test.

### NgpDateRangePicker › when preserving time

1. `ngdp-83` **should preserve time components from start date when resetting selection with preserveTime=true** (browser; missing feature)
   No `preserveTime`.
2. `ngdp-84` **should preserve time components when swapping start/end dates with preserveTime=true** (browser; missing feature)
   As `ngdp-83`.
3. `ngdp-85` **should preserve midnight (00:00:00) time when preserveTime=true** (browser; missing feature)
   As `ngdp-83`.
4. `ngdp-86` **should not preserve time when preserveTime=false (default)** (browser; gap)
   Ours never keeps the time. No test.
5. `ngdp-87` **should use original date when no existing date to preserve time from** (browser; missing feature)
   No `preserveTime`.
6. `ngdp-88` **should preserve time when setting end date with preserveTime=true** (browser; missing feature)
   As `ngdp-87`.

### NgpDateRangePicker controlled/uncontrolled value › controlled startDate

1. `ngdp-89` **should reflect a controlled startDate binding** (browser; gap)
   `startDate` is a model. No test.
2. `ngdp-90` **should keep a controlled startDate pinned when an internal reset would change it** (not applicable)
   No controlled mode: `startDate` is a model.

### NgpDateRangePicker controlled/uncontrolled value › defaultStartDate (uncontrolled)

1. `ngdp-91` **should use the default start date on init** (browser; missing feature)
   No `defaultStartDate`.
2. `ngdp-92` **should let an internal reset change the start date (uncontrolled)** (browser; missing feature)
   As `ngdp-91`.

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
5. `old-cal-5` **falls back when the max date blocks forward focus** (browser)
6. `old-cal-6` **skips a disabled ArrowDown target** (browser)
7. `old-cal-7` **finds the first enabled day on Home** (browser)
8. `old-cal-8` **keeps %s inside the focused month when availability changes** (browser)
   A family (`each`): one line for every case.
9. `old-cal-9` **moves Home to the first enabled day when min falls inside the month** (browser)
10. `old-cal-10` **moves End to the last enabled day when max falls inside the month** (browser)
11. `old-cal-11` **skips a disabled same-numbered day on PageUp** (browser)
12. `old-cal-12` **uses the previous enabled date for ArrowRight in RTL** (browser)

### libs/brain/calendar/src/lib/brn-calendar-nav-button.spec.ts

1. `old-cal-13` **keeps next enabled when dateDisabled rejects only the same day number in the target month** (browser)
2. `old-cal-14` **keeps previous enabled when dateDisabled rejects only the same day number in the target month** (browser)
3. `old-cal-15` **focuses the same day number when that day is enabled in the target month** (browser)
4. `old-cal-16` **disables next when max is the last day of the focused month** (browser)
5. `old-cal-17` **disables previous when min is the first day of the focused month** (browser)
6. `old-cal-18` **focuses the constrained day when max cuts the target month and that day is enabled** (browser)
7. `old-cal-19` **disables next when dateDisabled rejects every day in the target month** (browser)

### libs/brain/calendar/src/lib/i18n/calendar-i18n.spec.ts

1. `old-cal-20` **should set years to 100 years in the past and 10 years in the future relative to the current date** (browser)

### libs/brain/calendar/src/lib/mode/brn-calendar-range-months.spec.ts

1. `old-cal-21` **renders the given number of consecutive months** (browser)
2. `old-cal-22` **marks days outside of the month they are rendered in** (browser)
3. `old-cal-23` **only makes the focused day focusable within its own month** (browser)
4. `old-cal-24` **labels each grid by the header of its month** (browser)
5. `old-cal-25` **does not shift the displayed months when focus moves within them** (browser)
6. `old-cal-26` **shifts the displayed months when focus leaves them** (browser)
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

### apps/ui-e2e/src/calendar/calendar.spec.ts

1. `old-cal-59` **should select focus the selected date** (browser)
2. `old-cal-60` **should navigate to the previous month** (browser)
3. `old-cal-61` **should navigate to the next month** (browser)

import { nativeContext, nativeDates } from './brn-calendar-native.test';
import { brnCalendarNavMonths } from './model/brn-calendar-availability';
import { BRN_CALENDAR_INITIAL, type BrnCalendarContext } from './model/brn-calendar-model';
import { brnCalendarPlace } from './model/brn-calendar-place';
import { brnCalendarMonths, brnCalendarWeeks } from './model/brn-calendar-views';
import { brnCalendarWeekRulesOf } from './model/brn-calendar-week-number';

const MONDAY = 1;
const DAY_MS = 86_400_000;

const datesOf = (month: Date, overrides: Partial<BrnCalendarContext<Date>> = {}): Date[] =>
	brnCalendarWeeks(nativeContext(overrides), month).flat();

const weekStart = (date: Date, weekStartsOn: number): Date =>
	nativeDates.subtract(nativeDates.startOfDay(date), { days: (7 + date.getDay() - weekStartsOn) % 7 });

const daysBetween = (first: Date, last: Date): number => Math.round((last.getTime() - first.getTime()) / DAY_MS) + 1;

const isoWeek = brnCalendarWeekRulesOf({ ISOWeek: true, weekStartsOn: 0, firstWeekContainsDate: 1 });

describe('calendar grid dates cut at the last month (react-day-picker getDates)', () => {
	describe('when the first month and the last month are the same', () => {
		const month = new Date(2023, 4, 1);
		const maxDate = new Date(2023, 4, 15);

		it('the last day should be the end of that week [rdp-108]', () => {
			const expectedLastDay = nativeDates.add(weekStart(maxDate, MONDAY), { days: 6 });
			const dates = datesOf(month, { weekStartsOn: MONDAY, navEnd: maxDate });
			expect(dates).toHaveLength(daysBetween(weekStart(month, MONDAY), expectedLastDay));
			expect(dates[dates.length - 1]).toEqual(expectedLastDay);
			expect(expectedLastDay).toEqual(new Date(2023, 4, 21));
		});

		it('the first day should be Monday [rdp-109]', () => {
			const dates = datesOf(month, { weekStartsOn: isoWeek.weekStartsOn });
			expect(dates[0]?.getDay()).toBe(MONDAY);
			expect(dates[0]).toEqual(new Date(2023, 4, 1));
			expect(dates[dates.length - 1]).toEqual(new Date(2023, 5, 4));
		});

		it('clamps to the end of the custom week [rdp-110]', () => {
			const expectedLastDay = nativeDates.add(weekStart(maxDate, 3), { days: 6 });
			const dates = datesOf(month, { weekStartsOn: 3, navEnd: maxDate });
			expect(dates[dates.length - 1]).toEqual(expectedLastDay);
			expect(dates).toHaveLength(daysBetween(weekStart(month, 3), expectedLastDay));
		});

		it('clamps to the end of the ISO week [rdp-111]', () => {
			const expectedLastDay = nativeDates.add(weekStart(maxDate, MONDAY), { days: 6 });
			const dates = datesOf(month, { weekStartsOn: isoWeek.weekStartsOn, navEnd: maxDate });
			expect(dates[dates.length - 1]).toEqual(expectedLastDay);
			expect(dates).toHaveLength(daysBetween(weekStart(month, MONDAY), expectedLastDay));
		});

		it('still fills six weeks after the cut when the weeks are fixed', () => {
			expect(datesOf(month, { weekStartsOn: MONDAY, navEnd: maxDate, fixedWeeks: true })).toHaveLength(42);
		});
	});

	describe('when the first month and the last month are different', () => {
		const firstMonth = new Date(2023, 4, 1);

		it('the last day should be the end of that week [rdp-113]', () => {
			const maxDate = new Date(2023, 5, 15);
			const expectedLastDay = nativeDates.add(weekStart(maxDate, MONDAY), { days: 6 });
			const settings = nativeContext({ weekStartsOn: MONDAY, navEnd: maxDate, numberOfMonths: 8 });
			const dates = brnCalendarMonths(settings, firstMonth).flatMap((month) =>
				brnCalendarWeeks(settings, month).flat(),
			);
			const distinct = new Set(dates.map((date) => date.getTime()));
			expect(distinct.size).toBe(daysBetween(weekStart(firstMonth, MONDAY), expectedLastDay));
			expect(dates[dates.length - 1]).toEqual(expectedLastDay);
		});

		it('the first day should be Monday [rdp-114]', () => {
			const settings = nativeContext({ weekStartsOn: isoWeek.weekStartsOn, numberOfMonths: 2 });
			const [first] = brnCalendarMonths(settings, firstMonth);
			if (first === undefined) throw new Error('no month is shown');
			const dates = brnCalendarWeeks(settings, first).flat();
			expect(dates[0]?.getDay()).toBe(MONDAY);
			expect(dates[0]).toEqual(new Date(2023, 4, 1));
			expect(dates[dates.length - 1]).toEqual(new Date(2023, 5, 4));
		});
	});
});

describe('shown months (react-day-picker getDisplayMonths)', () => {
	it('should return the months to display in the calendar when passing a max date [rdp-119]', () => {
		const settings = nativeContext({ numberOfMonths: 3, navEnd: new Date(2020, 1, 10) });
		expect(brnCalendarMonths(settings, new Date(2020, 0))).toEqual([new Date(2020, 0), new Date(2020, 1)]);
	});
});

describe('the first shown month (react-day-picker getInitialMonth)', () => {
	const month = new Date(2010, 11, 12);
	const endMonth = new Date(2010, 9, 12);
	const expectedMonth = new Date(2010, 7, 1);
	const bounds = brnCalendarNavMonths(nativeDates, null, endMonth);

	it('returns the initial month so that initialMonth + 2 months = endMonth (last displayed month is endMonth) [rdp-133]', () => {
		const settings = nativeContext({ month, numberOfMonths: 3, ...bounds });
		expect(brnCalendarPlace(BRN_CALENDAR_INITIAL, settings).month).toEqual(expectedMonth);
		expect(brnCalendarMonths(settings, expectedMonth)[2]).toEqual(new Date(2010, 9, 1));
	});

	it('does the same from a default focused day after the last month', () => {
		const settings = nativeContext({ defaultFocused: month, numberOfMonths: 3, ...bounds });
		expect(brnCalendarPlace(BRN_CALENDAR_INITIAL, settings)).toEqual({
			focused: new Date(2010, 9, 31),
			month: expectedMonth,
		});
	});

	it('shows the first month, not an earlier one, when the first month is later than that', () => {
		const start = brnCalendarNavMonths(nativeDates, new Date(2010, 9, 1), endMonth);
		const settings = nativeContext({ month, numberOfMonths: 3, ...start });
		expect(brnCalendarPlace(BRN_CALENDAR_INITIAL, settings).month).toEqual(new Date(2010, 9, 1));
	});
});

describe('the week rules of an ISO week', () => {
	it('start on Monday and count from the week of the fourth of January, whatever else is set', () => {
		expect(brnCalendarWeekRulesOf({ ISOWeek: true, weekStartsOn: 6, firstWeekContainsDate: 1 })).toEqual({
			weekStartsOn: 1,
			firstWeekContainsDate: 4,
		});
		expect(brnCalendarWeekRulesOf({ ISOWeek: false, weekStartsOn: 6, firstWeekContainsDate: 1 })).toEqual({
			weekStartsOn: 6,
			firstWeekContainsDate: 1,
		});
	});
});

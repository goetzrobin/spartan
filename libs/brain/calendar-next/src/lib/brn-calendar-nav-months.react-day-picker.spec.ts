import { nativeContext, nativeDates } from './brn-calendar-native.test';
import { brnCalendarNavMonths } from './model/brn-calendar-availability';
import { BRN_CALENDAR_INITIAL, type BrnCalendarContext } from './model/brn-calendar-model';
import { brnCalendarPlace } from './model/brn-calendar-place';
import { nextBrnCalendarState } from './model/brn-calendar-steps';
import { brnCalendarWeekdays, brnCalendarWeeks } from './model/brn-calendar-views';
import { brnCalendarWeekRulesOf } from './model/brn-calendar-week-number';

const MONDAY = 1;
const sameDay = (a: Date, b: Date): boolean => nativeDates.isSameDay(a, b);
const isoWeek = brnCalendarWeekRulesOf({ ISOWeek: true, weekStartsOn: 3, firstWeekContainsDate: 1 });

describe('the weeks of a month (react-day-picker getMonths)', () => {
	it('should handle ISO weeks [rdp-149]', () => {
		const weeks = brnCalendarWeeks(nativeContext({ weekStartsOn: isoWeek.weekStartsOn }), new Date(2023, 5, 1));
		expect(weeks).toHaveLength(5);
		expect(weeks[0]?.[0]).toEqual(new Date(2023, 4, 29));
	});
});

describe('the first and the last month (react-day-picker getNavMonths)', () => {
	it('"startMonth" should be the start of that month [rdp-158]', () => {
		const { navStart } = brnCalendarNavMonths(nativeDates, new Date(2021, 4, 3), null);
		expect(navStart).toEqual(new Date(2021, 4, 1));
	});

	it('"endMonth" should be the end of that month [rdp-159]', () => {
		const { navEnd } = brnCalendarNavMonths(nativeDates, null, new Date(2021, 4, 3, 10, 30));
		expect(navEnd).toEqual(new Date(2021, 4, 31));
	});

	it('are not set when no month is given', () => {
		expect(brnCalendarNavMonths(nativeDates, null, null)).toEqual({ navStart: null, navEnd: null });
	});
});

describe('the next day an arrow key lands on (react-day-picker getNextFocus)', () => {
	const focusedDay = new Date(2020, 0, 1);
	const moved = (overrides: Partial<BrnCalendarContext<Date>>): Date => {
		const settings = nativeContext({ defaultFocused: focusedDay, ...overrides });
		const step = nextBrnCalendarState<Date, string>(
			BRN_CALENDAR_INITIAL,
			{
				type: 'key-pressed',
				repeat: false,
				key: 'ArrowRight',
				modifiers: [],
				direction: 'ltr',
				date: focusedDay,
				cause: 'key',
			},
			settings,
		);
		return brnCalendarPlace(step.state, settings).focused;
	};

	it('should return the next focus date if it is hidden [rdp-165]', () => {
		expect(moved({ dateHidden: (date) => sameDay(date, new Date(2020, 0, 2)) })).toEqual(new Date(2020, 0, 3));
	});
});

describe('weekdays (react-day-picker getWeekdays)', () => {
	it('should return Monday as first day [rdp-184]', () => {
		const result = brnCalendarWeekdays(nativeContext({ weekStartsOn: isoWeek.weekStartsOn }), new Date(2023, 4, 1));
		expect(result).toHaveLength(7);
		expect(result[0]?.getDay()).toBe(MONDAY);
	});
});

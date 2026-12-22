import type { BrnModifierKey } from '@spartan-ng/brain/core';
import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { BRN_CALENDAR_INITIAL, type BrnCalendarContext } from './model/brn-calendar-model';
import { brnCalendarPlace } from './model/brn-calendar-place';
import { brnCalendarDaySelection, brnCalendarSelectionOf } from './model/brn-calendar-selection';
import { nextBrnCalendarState } from './model/brn-calendar-steps';
import { brnCalendarMonths, brnCalendarWeekdays, brnCalendarWeeks } from './model/brn-calendar-views';
import { brnCalendarWeekRulesOf } from './model/brn-calendar-week-number';

const adapter = new BrnNativeDateAdapter();

function context(overrides: Partial<BrnCalendarContext<Date>> = {}): BrnCalendarContext<Date> {
	return {
		dates: adapter,
		today: new Date(2023, 0, 1),
		defaultFocused: null,
		month: null,
		min: null,
		max: null,
		navStart: null,
		navEnd: null,
		supported: null,
		dateHidden: () => false,
		showOutsideDays: true,
		modifiers: {},
		dateDisabled: () => false,
		timeZone: null,
		weekStartsOn: 0,
		homeEndScope: 'week',
		tabStop: 'first-day',
		monthPickFocus: 'stay',
		numberOfMonths: 1,
		pagedNavigation: false,
		fixedWeeks: false,
		disableNavigation: false,
		disabled: false,
		preserveTime: false,
		readOnly: false,
		selection: { mode: 'single', value: null, required: false },
		...overrides,
	};
}

const datesOf = (month: Date, overrides: Partial<BrnCalendarContext<Date>> = {}): Date[] =>
	brnCalendarWeeks(context(overrides), month).flat();

function moved(
	from: Date,
	key: string,
	modifiers: readonly BrnModifierKey[] = [],
	overrides: Partial<BrnCalendarContext<Date>> = {},
): Date {
	const settings = context(overrides);
	const step = nextBrnCalendarState<Date, string>(
		BRN_CALENDAR_INITIAL,
		{ type: 'key-pressed', repeat: false, key, modifiers, direction: 'ltr', date: from, cause: 'key' },
		settings,
	);
	return brnCalendarPlace(step.state, settings).focused;
}

describe('calendar grid dates (react-day-picker getDates)', () => {
	it('should return 42 dates [rdp-101]', () => {
		const dates = datesOf(new Date(2023, 11, 1));
		expect(dates).toHaveLength(42);
		expect(dates[0]).toEqual(new Date(2023, 10, 26));
		expect(dates.at(-1)).toEqual(new Date(2024, 0, 6));
	});

	it('should return 42 dates [rdp-102]', () => {
		const dates = datesOf(new Date(2023, 11, 1), { fixedWeeks: true });
		expect(dates).toHaveLength(42);
		expect(dates[0]).toEqual(new Date(2023, 10, 26));
		expect(dates.at(-1)).toEqual(new Date(2024, 0, 6));
	});

	it('should return 35 dates [rdp-103]', () => {
		const dates = datesOf(new Date(2023, 4, 1));
		expect(dates).toHaveLength(35);
		expect(dates[0]).toEqual(new Date(2023, 3, 30));
		expect(dates.at(-1)).toEqual(new Date(2023, 5, 3));
	});

	it('should return 42 dates [rdp-104]', () => {
		const dates = datesOf(new Date(2023, 4, 1), { fixedWeeks: true });
		expect(dates).toHaveLength(42);
		expect(dates[0]).toEqual(new Date(2023, 3, 30));
		expect(dates.at(-1)).toEqual(new Date(2023, 5, 10));
	});

	it('should return 28 dates [rdp-105]', () => {
		expect(datesOf(new Date(2026, 1))).toHaveLength(28);
	});

	it('should return 42 dates [rdp-106]', () => {
		const dates = datesOf(new Date(2026, 1), { fixedWeeks: true });
		expect(dates).toHaveLength(42);
		expect(dates[0]).toEqual(new Date(2026, 1, 1));
		expect(dates.at(-1)).toEqual(new Date(2026, 2, 14));
	});

	it('the first day should be Monday [rdp-107]', () => {
		const dates = datesOf(new Date(2023, 4, 1), { weekStartsOn: 1 });
		expect(dates[0]?.getDay()).toBe(1);
		expect(dates[0]).toEqual(new Date(2023, 4, 1));
		expect(dates.at(-1)).toEqual(new Date(2023, 5, 4));
	});
});

describe('shown months (react-day-picker getDisplayMonths)', () => {
	it('should return the months to display in the calendar [rdp-117]', () => {
		expect(brnCalendarMonths(context(), new Date(2020, 0))).toEqual([new Date(2020, 0)]);
	});

	it('should return the months to display in the calendar when the number of months is greater than 1 [rdp-118]', () => {
		expect(brnCalendarMonths(context({ numberOfMonths: 3 }), new Date(2020, 0))).toEqual([
			new Date(2020, 0),
			new Date(2020, 1),
			new Date(2020, 2),
		]);
	});
});

describe('weekdays (react-day-picker getWeekdays)', () => {
	it('should return 7 days [rdp-181]', () => {
		expect(brnCalendarWeekdays(context(), new Date(2023, 4, 1))).toHaveLength(7);
	});

	it('should return Sunday as first day [rdp-182]', () => {
		expect(brnCalendarWeekdays(context(), new Date(2023, 4, 1))[0]?.getDay()).toBe(0);
	});

	it.each([0, 1, 2, 3, 4, 5, 6])('the first date should be weekStartsOn [rdp-183] (%s)', (weekStartsOn) => {
		const weekdays = brnCalendarWeekdays(context({ weekStartsOn }), new Date(2023, 4, 1));
		expect(weekdays[0]?.getDay()).toBe(weekStartsOn);
		expect(weekdays.map((date) => date.getDay())).toEqual(
			Array.from({ length: 7 }, (_, index) => (weekStartsOn + index) % 7),
		);
	});
});

describe('keyboard moves (react-day-picker getFocusableDate)', () => {
	const focused = new Date(2023, 0, 1);
	const bounds = { min: new Date(2022, 0, 1), max: new Date(2024, 0, 1) };
	const shift: readonly BrnModifierKey[] = ['Shift'];

	it.each<[string, string, readonly BrnModifierKey[], Date]>([
		['after by day', 'ArrowRight', [], new Date(2023, 0, 2)],
		['before by day', 'ArrowLeft', [], new Date(2022, 11, 31)],
		['after by month', 'PageDown', [], new Date(2023, 1, 1)],
		['before by month', 'PageUp', [], new Date(2022, 11, 1)],
		['after by week', 'ArrowDown', [], new Date(2023, 0, 8)],
		['before by week', 'ArrowUp', [], new Date(2022, 11, 25)],
		['after by year', 'PageDown', shift, new Date(2024, 0, 1)],
		['before by year', 'PageUp', shift, new Date(2022, 0, 1)],
	])('should move %s [rdp-120]', (_, key, modifiers, expected) => {
		expect(moved(focused, key, modifiers, bounds)).toEqual(expected);
	});

	it.each([
		['after by endOfWeek', 'End', new Date(2023, 0, 7)],
		['after by startOfWeek', 'Home', new Date(2023, 0, 1)],
	])('should move %s [rdp-121]', (_, key, expected) => {
		expect(moved(focused, key, [], bounds)).toEqual(expected);
	});

	it.each([
		['after by endOfWeek', 'End', new Date(2023, 0, 1)],
		['after by startOfWeek', 'Home', new Date(2022, 11, 26)],
	])('should move %s when ISOWeek is true [rdp-122]', (_, key, expected) => {
		const { weekStartsOn } = brnCalendarWeekRulesOf({ ISOWeek: true, weekStartsOn: 0, firstWeekContainsDate: 1 });
		expect(moved(focused, key, [], { ...bounds, weekStartsOn })).toEqual(expected);
	});

	it('should not move before startMonth [rdp-123]', () => {
		expect(moved(new Date(2022, 0, 2), 'ArrowLeft', [], bounds)).toEqual(bounds.min);
		expect(moved(bounds.min, 'ArrowLeft', [], bounds)).toEqual(bounds.min);
	});

	it('should not move after endMonth [rdp-124]', () => {
		expect(moved(new Date(2023, 11, 31), 'ArrowRight', [], bounds)).toEqual(bounds.max);
		expect(moved(bounds.max, 'ArrowRight', [], bounds)).toEqual(bounds.max);
	});
});

describe('days of a range (react-day-picker rangeIncludesDate)', () => {
	const date = new Date(2026, 4, 15);
	const tomorrow = new Date(2026, 4, 16);
	const includes = (start: Date | null, end: Date | null, day: Date): boolean => {
		const selection = brnCalendarSelectionOf(
			{ mode: 'range', required: false, min: 0, max: null, excludeDisabled: false, resetOnSelect: true },
			{ start, end },
		);
		const marks = brnCalendarDaySelection(adapter, selection, day);
		return marks.selected || marks.rangeMiddle;
	};

	it('should return false [rdp-380]', () => {
		expect(includes(null, null, date)).toBe(false);
	});

	it('should return true [rdp-381]', () => {
		expect(includes(date, null, date)).toBe(true);
	});

	it('should return true [rdp-382]', () => {
		expect(includes(date, date, date)).toBe(true);
	});

	it('should return false [rdp-383]', () => {
		expect(includes(date, date, tomorrow)).toBe(false);
	});

	it('should return true [rdp-384]', () => {
		expect(includes(tomorrow, date, date)).toBe(true);
	});
});

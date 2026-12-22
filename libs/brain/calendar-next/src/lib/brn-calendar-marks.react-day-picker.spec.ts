import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { BRN_CALENDAR_INITIAL, type BrnCalendarContext, type BrnCalendarState } from './model/brn-calendar-model';
import { brnCalendarPlace } from './model/brn-calendar-place';
import { nextBrnCalendarState } from './model/brn-calendar-steps';
import { type BrnCalendarDayMarks, brnCalendarDayMarks } from './model/brn-calendar-views';

const adapter = new BrnNativeDateAdapter();
const sameDay = (a: Date, b: Date): boolean => adapter.isSameDay(a, b);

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

function marks(
	month: Date,
	date: Date,
	overrides: Partial<BrnCalendarContext<Date>> = {},
	state: BrnCalendarState<Date> = BRN_CALENDAR_INITIAL,
): BrnCalendarDayMarks {
	const settings = context(overrides);
	return brnCalendarDayMarks(state, settings, brnCalendarPlace(state, settings), month, date);
}

describe('a day and the month it is shown in (react-day-picker CalendarDay)', () => {
	it('should set `displayMonth` to undefined when date and `displayMonth` are in the same month [rdp-58]', () => {
		expect(marks(new Date(2020, 0, 15), new Date(2020, 0, 1)).outside).toEqual(false);
	});

	it('should set `displayMonth` to the given `displayMonth` when date and `displayMonth` are not in the same month [rdp-59]', () => {
		expect(marks(new Date(2020, 1, 15), new Date(2020, 0, 1)).outside).toEqual(true);
	});
});

describe('the tab stop (react-day-picker calculateFocusTarget)', () => {
	const month = new Date(2021, 0, 1);
	const dayToday = new Date(2021, 0, 2);
	const daySelected = new Date(2021, 0, 3);
	const dayFocused = new Date(2021, 0, 5);
	const day6 = new Date(2021, 0, 6);
	const selection = { mode: 'single', value: daySelected, required: false } as const;
	const target = (overrides: Partial<BrnCalendarContext<Date>>, state: BrnCalendarState<Date>): Date => {
		const settings = context({ today: dayToday, ...overrides });
		return brnCalendarPlace(state, settings).focused;
	};

	it("should prioritize the day with the 'focused' modifier [rdp-82]", () => {
		expect(target({ selection }, { kind: 'active', focused: dayFocused, month })).toEqual(dayFocused);
		expect(
			marks(month, dayFocused, { today: dayToday, selection }, { kind: 'active', focused: dayFocused, month }),
		).toMatchObject({ tabStop: true, focused: true });
	});

	it("should fall back to the last focused day if no day has the 'focused' modifier [rdp-83]", () => {
		const dayLastFocused = new Date(2021, 0, 4);
		expect(target({ selection }, { kind: 'resting', focused: dayLastFocused, month })).toEqual(dayLastFocused);
		expect(
			marks(month, dayLastFocused, { today: dayToday, selection }, { kind: 'resting', focused: dayLastFocused, month }),
		).toMatchObject({ tabStop: true, focused: false });
	});

	it('should prioritize the selected day if no day is focused or last focused [rdp-84]', () => {
		expect(target({ selection }, BRN_CALENDAR_INITIAL)).toEqual(daySelected);
	});

	it('should prioritize today if no day is focused, last focused, or selected [rdp-85]', () => {
		expect(target({}, BRN_CALENDAR_INITIAL)).toEqual(dayToday);
		const dateHidden = (date: Date): boolean => date.getTime() === daySelected.getTime();
		expect(target({ selection, dateHidden }, BRN_CALENDAR_INITIAL)).toEqual(dayToday);
	});

	it('should fall back to the first focusable day if no other priority is met [rdp-86]', () => {
		const dateDisabled = (date: Date): boolean => date.getDate() <= 5;
		expect(target({ dateDisabled }, BRN_CALENDAR_INITIAL)).toEqual(day6);
	});
});

describe('the marks of a day (react-day-picker createGetModifiers)', () => {
	const displayedMonth = new Date(2022, 10, 1);
	const date1 = new Date(2022, 9, 30);
	const date2 = new Date(2022, 10, 10);
	const date5 = new Date(2022, 10, 13);
	const date7 = new Date(2022, 11, 1);
	const props: Partial<BrnCalendarContext<Date>> = {
		dateDisabled: (date) => sameDay(date, date2),
		today: date5,
	};

	describe('default props', () => {
		it('return the modifiers for a given day [rdp-87]', () => {
			expect(marks(displayedMonth, date2, props)).toMatchObject({
				focused: false,
				disabled: true,
				outside: false,
				today: false,
			});
		});

		it('return the today modifier for a given day [rdp-90]', () => {
			expect(marks(displayedMonth, date5, props)).toMatchObject({
				today: true,
				focused: false,
				disabled: false,
				outside: false,
			});
		});

		it('return the modifiers for a given day before the displayed month [rdp-92]', () => {
			expect(marks(displayedMonth, date1, props)).toMatchObject({
				focused: false,
				disabled: false,
				outside: true,
				today: false,
				selected: false,
			});
		});

		it('return the modifiers for a given day after the displayed month [rdp-93]', () => {
			expect(marks(displayedMonth, date7, props)).toMatchObject({
				focused: false,
				disabled: false,
				outside: true,
				today: false,
				selected: false,
			});
		});
	});

	describe('with startMonth and endMonth props', () => {
		it('return the modifiers for a given day [rdp-94]', () => {
			const bounded = { ...props, min: new Date(2022, 10, 30), max: new Date(2022, 10, 1) };
			expect(marks(displayedMonth, date2, bounded)).toMatchObject({
				focused: false,
				disabled: true,
				outside: false,
				today: false,
			});
		});
	});
});

describe('the next day an arrow key lands on (react-day-picker getNextFocus)', () => {
	const focusedDay = new Date(2020, 0, 1);
	const moved = (overrides: Partial<BrnCalendarContext<Date>> = {}): Date => {
		const settings = context({ defaultFocused: focusedDay, ...overrides });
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

	it('should return `undefined` if `attempt` exceeds 365 [rdp-162]', () => {
		expect(moved({ dateDisabled: (date) => date.getTime() > focusedDay.getTime() })).toEqual(focusedDay);
	});

	it('should return the focus date if it is not disabled or hidden [rdp-163]', () => {
		expect(moved()).toEqual(new Date(2020, 0, 2));
	});

	it('should return the next focus date if it is disabled [rdp-164]', () => {
		expect(moved({ dateDisabled: (date) => sameDay(date, new Date(2020, 0, 2)) })).toEqual(new Date(2020, 0, 3));
	});
});

describe('a disabled day (react-day-picker dateMatchModifiers)', () => {
	const testDay = new Date(2023, 5, 15);
	const month = new Date(2023, 5, 1);

	describe('when the matcher is a boolean', () => {
		it('should return the boolean [rdp-331]', () => {
			expect(marks(month, testDay, { disabled: true }).disabled).toBe(true);
			expect(marks(month, testDay, { disabled: false }).disabled).toBe(false);
		});
	});

	describe('when matching the date after', () => {
		it('should return true [rdp-340]', () => {
			expect(marks(month, testDay, { max: adapter.subtract(testDay, { days: 1 }) }).disabled).toBe(true);
			expect(marks(month, testDay, { max: testDay }).disabled).toBe(false);
		});
	});

	describe('when matching the date before', () => {
		it('should return true [rdp-341]', () => {
			expect(marks(month, testDay, { min: adapter.add(testDay, { days: 1 }) }).disabled).toBe(true);
			expect(marks(month, testDay, { min: testDay }).disabled).toBe(false);
		});
	});

	describe('when the matcher is a function', () => {
		it('should return the result of the function [rdp-342]', () => {
			expect(marks(month, testDay, { dateDisabled: () => true }).disabled).toBe(true);
			expect(marks(month, testDay, { dateDisabled: () => false }).disabled).toBe(false);
		});
	});
});

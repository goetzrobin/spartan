import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { BRN_CALENDAR_INITIAL, type BrnCalendarContext, type BrnCalendarEvent } from './model/brn-calendar-model';
import { brnCalendarPlace } from './model/brn-calendar-place';
import { nextBrnCalendarState } from './model/brn-calendar-steps';
import {
	brnCalendarMonthOptions,
	brnCalendarMonths,
	brnCalendarWeeks,
	brnCalendarYearOptions,
} from './model/brn-calendar-views';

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

const addMonths = (date: Date, months: number): Date => adapter.add(date, { months });
const isSameMonth = (a: Date, b: Date): boolean => adapter.isSameMonth(a, b);
const isSameDay = (a: Date, b: Date): boolean => adapter.isSameDay(a, b);

function initialMonth(overrides: Partial<BrnCalendarContext<Date>>): Date {
	return brnCalendarPlace(BRN_CALENDAR_INITIAL, context(overrides)).month;
}

function monthAfter(
	type: Extract<BrnCalendarEvent<Date, string>['type'], 'previous-month-pressed' | 'next-month-pressed'>,
	shown: Date,
	overrides: Partial<BrnCalendarContext<Date>> = {},
): Date | undefined {
	const settings = context({ defaultFocused: shown, ...overrides });
	const step = nextBrnCalendarState<Date, string>(BRN_CALENDAR_INITIAL, { type }, settings);
	return step.result === 'accepted' ? brnCalendarPlace(step.state, settings).month : undefined;
}

describe('the first shown month (react-day-picker getInitialMonth)', () => {
	it('return start of month [rdp-127]', () => {
		const month = new Date(2010, 11, 12);
		expect(isSameDay(initialMonth({ defaultFocused: month }), adapter.startOfMonth(month))).toBe(true);
	});

	describe('when no startMonth or endMonth is given', () => {
		const defaultMonth = new Date(2011, 11, 12);
		const today = new Date(2012, 11, 12);

		it('return that month [rdp-129]', () => {
			expect(isSameMonth(initialMonth({ defaultFocused: defaultMonth, today }), defaultMonth)).toBe(true);
		});

		it('return the today month [rdp-130]', () => {
			expect(isSameMonth(initialMonth({ today }), today)).toBe(true);
		});
	});

	it('return the startMonth [rdp-131]', () => {
		const month = new Date(2010, 11, 12);
		const startMonth = addMonths(month, 1);
		const shown = initialMonth({ defaultFocused: month, numberOfMonths: 3, min: startMonth });
		expect(isSameMonth(shown, startMonth)).toBe(true);
	});

	it('returns the endMonth as the initial month so the last displayed month does not exceed endMonth [rdp-132]', () => {
		const month = new Date(2010, 11, 12);
		const endMonth = addMonths(month, -2);
		expect(isSameMonth(initialMonth({ defaultFocused: month, max: endMonth }), endMonth)).toBe(true);
	});
});

describe('the month after the next month button (react-day-picker getNextMonth)', () => {
	const startingMonth = new Date(2020, 4, 31);

	it('the next month is not undefined [rdp-167]', () => {
		const result = monthAfter('next-month-pressed', startingMonth, { max: addMonths(startingMonth, 3) });
		const expectedNextMonth = addMonths(new Date(2020, 4, 1), 1);
		expect(result && isSameMonth(result, expectedNextMonth)).toBeTruthy();
	});

	it('the next month is undefined [rdp-168]', () => {
		expect(monthAfter('next-month-pressed', startingMonth, { max: startingMonth })).toBe(undefined);
	});

	it('the next month is 1 months ahead [rdp-171]', () => {
		const result = monthAfter('next-month-pressed', startingMonth, { numberOfMonths: 3 });
		const expectedNextMonth = addMonths(new Date(2020, 4, 1), 1);
		expect(result && isSameMonth(result, expectedNextMonth)).toBeTruthy();
	});
});

describe('the month after the next month button with three months (react-day-picker getNextMonth)', () => {
	const startingMonth = new Date(2020, 4, 31);

	it('the next month is undefined [rdp-172]', () => {
		const shown = { numberOfMonths: 3, max: addMonths(startingMonth, 2) };
		expect(monthAfter('next-month-pressed', startingMonth, shown)).toBe(undefined);
	});

	it('the next month is one month ahead while max lies after the shown months', () => {
		const result = monthAfter('next-month-pressed', startingMonth, { numberOfMonths: 3, max: new Date(2020, 7, 1) });
		expect(result).toEqual(new Date(2020, 5, 1));
	});
});

describe('the month after the next month button with paged navigation (react-day-picker getNextMonth)', () => {
	const startingMonth = new Date(2020, 4, 31);
	const paged = { numberOfMonths: 3, pagedNavigation: true };

	it('the next month is 3 months ahead [rdp-169]', () => {
		const result = monthAfter('next-month-pressed', startingMonth, paged);
		const expectedNextMonth = addMonths(new Date(2020, 4, 1), 3);
		expect(result && isSameMonth(result, expectedNextMonth)).toBeTruthy();
	});

	it('the next month is undefined [rdp-170]', () => {
		const shown = { ...paged, max: addMonths(startingMonth, 1) };
		expect(monthAfter('next-month-pressed', startingMonth, shown)).toBe(undefined);
	});

	it('the next page starts at the month of max when the day focus would pass it', () => {
		const settings = context({ ...paged, max: new Date(2020, 7, 20) });
		const shown = { kind: 'resting', focused: new Date(2020, 6, 15), month: new Date(2020, 4, 1) } as const;
		const step = nextBrnCalendarState<Date, string>(shown, { type: 'next-month-pressed' }, settings);
		expect(brnCalendarPlace(step.state, settings)).toEqual({
			focused: new Date(2020, 7, 15),
			month: new Date(2020, 7, 1),
		});
	});
});

describe('the month after a month button with navigation disabled (react-day-picker disableNavigation)', () => {
	it('the next month is undefined [rdp-166]', () => {
		expect(monthAfter('next-month-pressed', new Date(2020, 4, 31), { disableNavigation: true })).toBe(undefined);
	});

	it('should return undefined if navigation is disabled [rdp-173]', () => {
		const firstDisplayedMonth = new Date(2022, 0, 1);
		expect(monthAfter('previous-month-pressed', firstDisplayedMonth, { disableNavigation: true })).toBeUndefined();
	});
});

describe('the month after the previous month button (react-day-picker getPreviousMonth)', () => {
	it('should return the correct previous month when pagedNavigation is true [rdp-176]', () => {
		const shown = { numberOfMonths: 2, pagedNavigation: true, min: new Date(2022, 0, 1) };
		expect(monthAfter('previous-month-pressed', new Date(2022, 2, 1), shown)).toEqual(new Date(2022, 0, 1));
	});

	it('the previous page starts at the month of min when a whole page would pass it', () => {
		const shown = { numberOfMonths: 2, pagedNavigation: true, min: new Date(2022, 0, 1) };
		expect(monthAfter('previous-month-pressed', new Date(2022, 1, 1), shown)).toEqual(new Date(2022, 0, 1));
	});

	it('should return the previous month if startMonth is not provided [rdp-174]', () => {
		expect(monthAfter('previous-month-pressed', new Date(2022, 1, 1))).toEqual(new Date(2022, 0, 1));
	});

	it('should return undefined if the previous month is before the startMonth [rdp-175]', () => {
		const firstDisplayedMonth = new Date(2022, 0, 1);
		expect(monthAfter('previous-month-pressed', firstDisplayedMonth, { min: new Date(2022, 0, 1) })).toBeUndefined();
	});
});

describe('the month select options (react-day-picker getMonthOptions)', () => {
	const displayMonth = new Date(2022, 0, 1);
	const everyMonth = Array.from({ length: 12 }, (_, value) => ({ value, disabled: false }));
	const options = (overrides: Partial<BrnCalendarContext<Date>>) =>
		brnCalendarMonthOptions(context(overrides), displayMonth).map(({ value, disabled }) => ({ value, disabled }));

	describe('return correct dropdown options', () => {
		it('when navStart and navEnd are defined [rdp-140]', () => {
			expect(options({ min: new Date(2022, 0, 1), max: new Date(2022, 11, 31) })).toEqual(everyMonth);
			expect(options({ min: new Date(2022, 1, 1), max: new Date(2022, 10, 30) })).toEqual(
				everyMonth.map((option) => ({ ...option, disabled: option.value === 0 || option.value === 11 })),
			);
		});

		it('when navStart and navEnd are undefined [rdp-141]', () => {
			expect(options({})).toEqual(everyMonth);
			expect(brnCalendarMonthOptions(context(), displayMonth).map((option) => option.month)).toEqual(
				everyMonth.map(({ value }) => new Date(2022, value, 1)),
			);
		});

		const flagged = (shown: Date, limits: Partial<BrnCalendarContext<Date>>): boolean[] =>
			brnCalendarMonthOptions(context(limits), shown).map((option) => option.disabled);
		const disabledExcept = (first: number, last: number): boolean[] =>
			everyMonth.map(({ value }) => value < first || value > last);

		it('when less than 12 months between start and end month [rdp-142]', () => {
			expect(flagged(new Date(2024, 9), { min: new Date(2024, 9), max: new Date(2025, 5) })).toEqual(
				disabledExcept(9, 11),
			);
		});

		it('return undefined when navStart is undefined [rdp-143]', () => {
			expect(flagged(displayMonth, { max: new Date(2022, 6, 31) })).toEqual(disabledExcept(0, 6));
		});

		it('return undefined when navEnd is undefined [rdp-144]', () => {
			expect(flagged(new Date(2022, 6, 1), { min: new Date(2022, 3, 1) })).toEqual(disabledExcept(3, 11));
		});

		it('when navStart is after displayMonth [rdp-145]', () => {
			expect(flagged(displayMonth, { min: new Date(2022, 2, 1), max: new Date(2022, 11, 31) })).toEqual(
				disabledExcept(2, 11),
			);
		});

		it('when navEnd is before displayMonth [rdp-146]', () => {
			expect(flagged(new Date(2022, 6, 1), { min: new Date(2022, 0, 1), max: new Date(2022, 5, 30) })).toEqual(
				disabledExcept(0, 5),
			);
		});

		it('when navStart and navEnd are within the same year [rdp-147]', () => {
			expect(flagged(displayMonth, { min: new Date(2022, 2, 1), max: new Date(2022, 8, 30) })).toEqual(
				disabledExcept(2, 8),
			);
		});
	});
});

describe('the weeks of a month (react-day-picker getMonths)', () => {
	it('should return the correct months without ISO weeks and reverse months [rdp-148]', () => {
		const settings = context({ defaultFocused: new Date(2023, 5, 1) });
		const months = brnCalendarMonths(settings, brnCalendarPlace(BRN_CALENDAR_INITIAL, settings).month);
		expect(months).toEqual([new Date(2023, 5, 1)]);
		expect(brnCalendarWeeks(settings, new Date(2023, 5, 1))).toHaveLength(5);
	});

	it('should handle fixed weeks [rdp-151]', () => {
		const settings = context({ defaultFocused: new Date(2023, 5, 1), fixedWeeks: true });
		const months = brnCalendarMonths(settings, brnCalendarPlace(BRN_CALENDAR_INITIAL, settings).month);
		expect(months).toHaveLength(1);
		expect(brnCalendarWeeks(settings, new Date(2023, 5, 1))).toHaveLength(6);
	});
});

describe('the year select options (react-day-picker getYearOptions)', () => {
	it('return correct dropdown options [rdp-187]', () => {
		const settings = context({ today: new Date(2024, 11, 31) });
		const result = brnCalendarYearOptions(settings, new Date(2022, 0, 1), { before: 2, after: 0 });
		expect(result.map(({ value, disabled }) => ({ value, disabled }))).toEqual([
			{ value: 2022, disabled: false },
			{ value: 2023, disabled: false },
			{ value: 2024, disabled: false },
		]);
	});
});

describe('the shown month (react-day-picker DayPicker month)', () => {
	it('normalizes the initial month to the first day [rdp-36]', () => {
		expect(initialMonth({ defaultFocused: new Date(2023, 0, 15) })).toEqual(new Date(2023, 0, 1));
	});

	it('normalizes the rerendered month to the first day [rdp-37]', () => {
		expect(initialMonth({ month: new Date(2023, 0, 15) })).toEqual(new Date(2023, 0, 1));
		expect(initialMonth({ month: new Date(2023, 1, 20) })).toEqual(new Date(2023, 1, 1));
		const shown = { kind: 'resting', focused: new Date(2023, 0, 15), month: new Date(2023, 0, 1) } as const;
		expect(brnCalendarPlace(shown, context({ month: new Date(2023, 1, 20) })).month).toEqual(new Date(2023, 1, 1));
	});
});

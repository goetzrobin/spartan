import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { BRN_CALENDAR_INITIAL, type BrnCalendarContext, type BrnCalendarEvent } from './model/brn-calendar-model';
import { nextBrnCalendarState } from './model/brn-calendar-steps';
import { brnCalendarPlace } from './model/brn-calendar-views';

const adapter = new BrnNativeDateAdapter();

function context(overrides: Partial<BrnCalendarContext<Date>> = {}): BrnCalendarContext<Date> {
	return {
		dates: adapter,
		today: new Date(2023, 0, 1),
		defaultFocused: null,
		min: null,
		max: null,
		isDateDisabled: () => false,
		weekStartsOn: 0,
		numberOfMonths: 1,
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

describe('the month after the previous month button (react-day-picker getPreviousMonth)', () => {
	it('should return the previous month if startMonth is not provided [rdp-174]', () => {
		expect(monthAfter('previous-month-pressed', new Date(2022, 1, 1))).toEqual(new Date(2022, 0, 1));
	});

	it('should return undefined if the previous month is before the startMonth [rdp-175]', () => {
		const firstDisplayedMonth = new Date(2022, 0, 1);
		expect(monthAfter('previous-month-pressed', firstDisplayedMonth, { min: new Date(2022, 0, 1) })).toBeUndefined();
	});
});

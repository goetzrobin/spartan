import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { type BrnCalendarLimits, brnCalendarFindEnabled, brnCalendarSettle } from './model/brn-calendar-availability';

const adapter = new BrnNativeDateAdapter();
const weekend = (date: Date): boolean => date.getDay() === 0 || date.getDay() === 6;

function limits(overrides: Partial<BrnCalendarLimits<Date>> = {}): BrnCalendarLimits<Date> {
	return {
		dates: adapter,
		min: null,
		max: null,
		navStart: null,
		navEnd: null,
		isDateDisabled: () => false,
		isDateHidden: () => false,
		...overrides,
	};
}

describe('enabled calendar focus (1.x findEnabledDate) on the native date adapter', () => {
	it('skips closed weekends in both directions [old-cal-40]', () => {
		const closed = limits({ isDateDisabled: weekend });
		expect(brnCalendarFindEnabled(closed, new Date(2026, 8, 19), 1)).toEqual(new Date(2026, 8, 21));
		expect(brnCalendarFindEnabled(closed, new Date(2026, 8, 20), -1)).toEqual(new Date(2026, 8, 18));
	});

	it('searches inward to the first enabled day when a boundary is inside the month [old-cal-41]', () => {
		const min = new Date(2026, 8, 10);
		const max = new Date(2026, 8, 18);
		expect(brnCalendarFindEnabled(limits({ min }), new Date(2026, 8, 1), 1)).toEqual(min);
		expect(brnCalendarFindEnabled(limits({ max }), new Date(2026, 8, 30), -1)).toEqual(max);
	});

	it('stops at a boundary when the search moves away from the allowed range [old-cal-42]', () => {
		const min = new Date(2026, 8, 10);
		const max = new Date(2026, 8, 18);
		expect(brnCalendarFindEnabled(limits({ min }), new Date(2026, 8, 1), -1)).toBeNull();
		expect(brnCalendarFindEnabled(limits({ max }), new Date(2026, 8, 30), 1)).toBeNull();
	});

	it('does not start keyboard focus on a disabled date [old-cal-43]', () => {
		expect(brnCalendarSettle(limits({ isDateDisabled: weekend }), new Date(2026, 8, 19))).toEqual(
			new Date(2026, 8, 21),
		);
	});

	it('moves back when min/max leave no available forward date [old-cal-44]', () => {
		const max = new Date(2026, 8, 19);
		const blocked = (date: Date) => weekend(date) || adapter.isAfter(date, max);
		expect(brnCalendarSettle(limits({ isDateDisabled: blocked }), max)).toEqual(new Date(2026, 8, 18));
	});

	it('searches past a full year of disabled dates inside the allowed range [old-cal-45]', () => {
		const start = new Date(2026, 8, 19);
		const firstAvailable = new Date(2028, 0, 1);
		const blocked = (date: Date) => adapter.isBefore(date, start) || adapter.isBefore(date, firstAvailable);
		expect(brnCalendarSettle(limits({ min: start, isDateDisabled: blocked }), start)).toEqual(firstAvailable);
	});

	it('returns no result at the end of a bounded disabled range [old-cal-46]', () => {
		const min = new Date(2026, 8, 19);
		const max = new Date(2026, 8, 21);
		expect(brnCalendarFindEnabled(limits({ min, max, isDateDisabled: () => true }), min, 1)).toBeNull();
	});

	it('stops searching if every date is disabled [old-cal-47]', () => {
		const start = new Date(2026, 8, 19);
		const closed = limits({ isDateDisabled: () => true });
		expect(brnCalendarFindEnabled(closed, start, 1)).toBeNull();
		expect(brnCalendarSettle(closed, start)).toEqual(start);
	});
});

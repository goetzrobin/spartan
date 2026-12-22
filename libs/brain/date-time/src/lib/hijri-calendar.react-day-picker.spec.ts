import { type BrnCalendarDay, brnDayNumberOf } from './calendar-system';
import { brnHijriCalendar } from './hijri-calendar';

const resolve = (date: BrnCalendarDay): BrnCalendarDay =>
	brnHijriCalendar.fromDayNumber(brnDayNumberOf(brnHijriCalendar, date));

describe('clampHijriDate', () => {
	it('normalizes month into next Hijri year [rdp-898]', () => {
		expect(resolve({ year: 1446, month: 12, day: 10 })).toEqual({ year: 1447, month: 0, day: 10 });
	});

	it('normalizes month into previous Hijri year [rdp-899]', () => {
		expect(resolve({ year: 1446, month: -1, day: 10 })).toEqual({ year: 1445, month: 11, day: 10 });
	});

	it('clamps day to 1 [rdp-900]', () => {
		expect(resolve({ year: 1446, month: 0, day: 0 })).toEqual({ year: 1446, month: 0, day: 1 });
	});

	it('returns Hijri minimum [rdp-902]', () => {
		expect(resolve({ year: 1342, month: 11, day: 30 })).toEqual({ year: 1343, month: 0, day: 1 });
	});

	it('returns Hijri maximum [rdp-903]', () => {
		expect(resolve({ year: 1501, month: 0, day: 1 })).toEqual({ year: 1500, month: 11, day: 30 });
	});
});

describe('getDaysInMonth', () => {
	it('returns a valid length for the first supported month [rdp-889]', () => {
		expect([29, 30]).toContain(brnHijriCalendar.daysInMonth(1343, 0));
	});

	it('returns a valid length for the last supported month [rdp-890]', () => {
		expect([29, 30]).toContain(brnHijriCalendar.daysInMonth(1500, 11));
	});

	it('does not throw for 1500-12 [rdp-891]', () => {
		expect(() => brnHijriCalendar.daysInMonth(1500, 11)).not.toThrow();
	});

	it('always returns 29 or 30 days: except in eight months of the table [rdp-892]', () => {
		const months = Array.from({ length: (1500 - 1343 + 1) * 12 }, (_, index) => {
			const { year, month } = brnHijriCalendar.shiftMonths({ year: 1343, month: 0 }, index);
			return { name: `${year}-${month + 1}`, days: brnHijriCalendar.daysInMonth(year, month) };
		});
		expect(months).toHaveLength(1896);
		expect(months.filter(({ days }) => days !== 29 && days !== 30)).toEqual([
			{ name: '1343-9', days: 28 },
			{ name: '1345-5', days: 31 },
			{ name: '1345-8', days: 28 },
			{ name: '1348-11', days: 31 },
			{ name: '1348-12', days: 28 },
			{ name: '1349-10', days: 28 },
			{ name: '1349-11', days: 31 },
			{ name: '1364-8', days: 28 },
		]);
	});
});

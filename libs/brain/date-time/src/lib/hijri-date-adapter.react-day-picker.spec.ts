import { brnHijriDateAdapter } from './hijri-date-adapter';
import { BrnNativeDateAdapter } from './native-date-adapter';

const adapter = brnHijriDateAdapter(new BrnNativeDateAdapter());
const ramadan8 = new Date(2025, 2, 8);
const min = new Date(1924, 7, 1);
const max = new Date(2077, 10, 16);

const dateOf = (year: number, month: number, day: number): Date =>
	adapter.startOfDay(adapter.create({ year, month, day }));
const hijriOf = (date: Date): readonly number[] => [
	adapter.getYear(date),
	adapter.getMonth(date),
	adapter.getDate(date),
];
const lengthOf = (year: number, month: number): number => adapter.getDate(adapter.endOfMonth(dateOf(year, month, 1)));

const firstLongMonthBeforeShort = (monthsApart: 1 | 12): Date => {
	const months = Array.from({ length: (1500 - 1343) * 12 }, (_, index) => dateOf(1343, index, 1));
	const found = months.find((month) => {
		const later = adapter.add(month, { months: monthsApart });
		return (
			lengthOf(adapter.getYear(month), adapter.getMonth(month)) === 30 &&
			lengthOf(adapter.getYear(later), adapter.getMonth(later)) === 29
		);
	});
	if (found === undefined) throw new Error('no month of 30 days before one of 29');
	return adapter.set(found, { day: 30 });
};

const monthsFrom = (start: Date, end: Date): readonly Date[] => {
	const first = adapter.startOfMonth(start);
	const months = Array.from({ length: 24 }, (_, index) => adapter.add(first, { months: index }));
	return months.filter(
		(month, index) =>
			!adapter.isAfter(month, end) && (index === 0 || !adapter.isSameMonth(month, months[index - 1] ?? month)),
	);
};

describe('addMonths', () => {
	it('clamps day to the last day of the target month [rdp-839]', () => {
		expect(adapter.getDate(adapter.add(firstLongMonthBeforeShort(1), { months: 1 }))).toBe(29);
	});

	it('returns the maximum supported date [rdp-840]', () => {
		expect(adapter.add(max, { months: 1 })).toEqual(max);
	});

	it('returns the minimum supported date [rdp-841]', () => {
		expect(adapter.subtract(min, { months: 1 })).toEqual(min);
	});
});

describe('addYears', () => {
	it('clamps day to the last day of the target month [rdp-842]', () => {
		expect(adapter.getDate(adapter.add(firstLongMonthBeforeShort(12), { years: 1 }))).toBe(29);
	});

	it('returns the maximum supported date [rdp-843]', () => {
		expect(adapter.add(max, { years: 1 })).toEqual(max);
	});

	it('returns the minimum supported date [rdp-844]', () => {
		expect(adapter.subtract(min, { years: 1 })).toEqual(min);
	});
});

describe('differenceInCalendarMonths', () => {
	it('returns month distance in Hijri calendar [rdp-845]', () => {
		const from = new Date(2025, 0, 1);
		expect(adapter.isSameMonth(adapter.add(from, { months: 2 }), ramadan8)).toBe(true);
		expect(monthsFrom(from, ramadan8)).toHaveLength(2 + 1);
	});

	it('handles Hijri year boundaries [rdp-846]', () => {
		const later = new Date(2025, 5, 26);
		expect(adapter.isSameMonth(adapter.add(ramadan8, { months: 4 }), later)).toBe(true);
		expect(monthsFrom(ramadan8, later)).toHaveLength(4 + 1);
	});
});

describe('eachMonthOfInterval', () => {
	it('returns each Hijri month start in the interval [rdp-847]', () => {
		const months = monthsFrom(dateOf(1446, 7, 1), dateOf(1446, 9, 15));
		expect(months.map(hijriOf)).toEqual([
			[1446, 7, 1],
			[1446, 8, 1],
			[1446, 9, 1],
		]);
	});

	it('clamps the first returned month to Hijri minimum [rdp-848]', () => {
		const months = monthsFrom(new Date(1900, 0, 1), dateOf(1343, 2, 1));
		expect(months.map(hijriOf)).toEqual([
			[1343, 0, 1],
			[1343, 1, 1],
			[1343, 2, 1],
		]);
	});

	it('clamps the last returned month to Hijri maximum month [rdp-849]', () => {
		const months = monthsFrom(dateOf(1500, 10, 1), new Date(2100, 0, 1));
		expect(months.map(hijriOf)).toEqual([
			[1500, 10, 1],
			[1500, 11, 1],
		]);
	});
});

describe('endOfMonth and endOfYear', () => {
	it('returns the last day of the Hijri month [rdp-855]', () => {
		expect(hijriOf(adapter.endOfMonth(ramadan8))).toEqual([1446, 8, 29]);
	});

	it('returns the last day of the Hijri year [rdp-856]', () => {
		expect(hijriOf(adapter.endOfMonth(adapter.set(ramadan8, { month: 11 })))).toEqual([1446, 11, 29]);
	});
});

describe('the fields of a date', () => {
	it('returns the Hijri month index [rdp-868]', () => {
		expect(adapter.getMonth(ramadan8)).toBe(8);
	});

	it('returns the Hijri year [rdp-869]', () => {
		expect(adapter.getYear(ramadan8)).toBe(1446);
	});

	it('returns true for dates in the same Hijri month [rdp-870]', () => {
		expect(adapter.isSameMonth(ramadan8, new Date(2025, 2, 29))).toBe(true);
	});

	it('returns false for dates in different Hijri months [rdp-871]', () => {
		expect(adapter.isSameMonth(ramadan8, new Date(2025, 2, 30))).toBe(false);
	});

	it('returns true for dates in the same Hijri year [rdp-872]', () => {
		expect(adapter.isSameYear(new Date(2025, 0, 1), ramadan8)).toBe(true);
	});

	it('returns false for dates in different Hijri years [rdp-873]', () => {
		expect(adapter.isSameYear(ramadan8, new Date(2025, 5, 26))).toBe(false);
	});
});

describe('newDate', () => {
	it('creates the Gregorian equivalent for a Hijri date [rdp-874]', () => {
		expect(dateOf(1446, 8, 8)).toEqual(ramadan8);
	});

	it('normalizes invalid Hijri month and day values [rdp-875]', () => {
		expect(hijriOf(dateOf(1446, 14, 60))).toEqual([1447, 2, 30]);
	});
});

describe('setMonth', () => {
	it('clamps day to the last day of the target month [rdp-876]', () => {
		const start = firstLongMonthBeforeShort(1);
		expect(adapter.getDate(adapter.set(start, { month: adapter.getMonth(start) + 1 }))).toBe(29);
	});

	it('returns the maximum supported date [rdp-877]', () => {
		expect(adapter.set(max, { month: 12 })).toEqual(max);
	});

	it('returns the minimum supported date [rdp-878]', () => {
		expect(adapter.set(min, { month: -1 })).toEqual(min);
	});
});

describe('setYear', () => {
	it('clamps day to the last day of the target month [rdp-879]', () => {
		const start = firstLongMonthBeforeShort(12);
		expect(adapter.getDate(adapter.set(start, { year: adapter.getYear(start) + 1 }))).toBe(29);
	});

	it('returns the maximum supported date [rdp-880]', () => {
		expect(adapter.set(max, { year: 1501 })).toEqual(max);
	});

	it('returns the minimum supported date [rdp-881]', () => {
		expect(adapter.set(min, { year: 1342 })).toEqual(min);
	});
});

describe('startOfMonth and startOfYear', () => {
	it('returns the first day of the Hijri month [rdp-882]', () => {
		expect(adapter.startOfMonth(ramadan8)).toEqual(new Date(2025, 2, 1));
	});

	it('returns the first day of the Hijri year [rdp-883]', () => {
		expect(adapter.startOfMonth(adapter.set(ramadan8, { month: 0 }))).toEqual(new Date(2024, 6, 7));
	});
});

describe('toHijriDate and toGregorianDate', () => {
	it('clamps dates before 1924-08-01 to 1343-01-01 [rdp-884]', () => {
		expect(hijriOf(new Date(1924, 6, 31))).toEqual([1343, 0, 1]);
	});

	it('clamps dates after 2077-11-16 to 1500-12-30 [rdp-885]', () => {
		expect(hijriOf(new Date(2077, 10, 17))).toEqual([1500, 11, 30]);
	});

	it('clamps dates before 1343-01-01 to 1924-08-01 [rdp-886]', () => {
		expect(dateOf(1342, 11, 30)).toEqual(new Date(1924, 7, 1));
	});

	it('clamps dates after 1500-12-30 to 2077-11-16 [rdp-887]', () => {
		expect(dateOf(1501, 0, 1)).toEqual(new Date(2077, 10, 16));
	});

	it('normalizes and returns a valid Gregorian date [rdp-888]', () => {
		const date = dateOf(1446, 14, 60);
		expect(date.getTime()).not.toBeNaN();
		expect(adapter.getYear(date)).toBe(1447);
		expect(adapter.getMonth(date)).toBe(2);
		expect(adapter.getDate(date)).toBeLessThanOrEqual(30);
	});
});

describe('clampGregorianDate', () => {
	it('returns Gregorian minimum [rdp-893]', () => {
		expect(adapter.startOfMonth(new Date(1900, 0, 1))).toEqual(min);
	});

	it('returns Gregorian maximum [rdp-894]', () => {
		expect(adapter.endOfMonth(new Date(2100, 0, 1))).toEqual(max);
	});
});

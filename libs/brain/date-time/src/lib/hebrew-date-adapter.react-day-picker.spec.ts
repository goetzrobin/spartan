import { brnHebrewCalendar, type BrnHebrewMonthName, brnHebrewMonthName } from './hebrew-calendar';
import { brnHebrewDateAdapter } from './hebrew-date-adapter';
import { BrnNativeDateAdapter } from './native-date-adapter';

const adapter = brnHebrewDateAdapter(new BrnNativeDateAdapter());
const tishrei5785 = new Date(2024, 9, 3);
const nisan5784 = new Date(2024, 3, 23);
const adar5784 = new Date(2024, 2, 12);

const nameOf = (date: Date): BrnHebrewMonthName =>
	brnHebrewMonthName({ year: adapter.getYear(date), month: adapter.getMonth(date) });

const monthsAfter = (date: Date, count: number): readonly Date[] =>
	count === 0 ? [] : [date, ...monthsAfter(adapter.add(date, { months: 1 }), count - 1)];

describe('hebrew addMonths', () => {
	it('cycles through months [rdp-786]', () => {
		expect(monthsAfter(tishrei5785, 8).map(nameOf)).toEqual([
			'tishrei',
			'cheshvan',
			'kislev',
			'tevet',
			'shevat',
			'adar',
			'nisan',
			'iyar',
		]);
	});

	it('advances month and preserves day when possible [rdp-787]', () => {
		const next = adapter.add(tishrei5785, { months: 1 });
		expect(nameOf(next)).toBe('cheshvan');
		expect(adapter.getDate(next)).toBe(1);
	});
});

describe('hebrew addYears', () => {
	it('keeps Adar when moving from leap to common year [rdp-788]', () => {
		const result = adapter.add(adar5784, { years: 1 });
		expect(adapter.getYear(result)).toBe(5785);
		expect(nameOf(result)).toBe('adar');
	});
});

describe('hebrew differenceInCalendarMonths', () => {
	it('returns month distance in Hebrew calendar [rdp-789]', () => {
		const later = adapter.add(nisan5784, { months: 2 });
		expect(adapter.getYear(later)).toBe(5784);
		expect(adapter.getMonth(later) - adapter.getMonth(nisan5784)).toBe(2);
	});
});

describe('hebrew eachMonthOfInterval', () => {
	it('lists Hebrew months in interval [rdp-790]', () => {
		const end = new Date(2024, 11, 15);
		const first = adapter.startOfMonth(new Date(2024, 8, 1));
		const months = Array.from({ length: 24 }, (_, index) => adapter.add(first, { months: index })).filter(
			(month) => !adapter.isAfter(month, end),
		);
		expect(months.map((month) => adapter.getMonth(month))).toEqual([11, 12, 0, 1, 2]);
		expect(months.map((month) => adapter.getDate(month))).toEqual([1, 1, 1, 1, 1]);
	});
});

describe('hebrew endOfMonth', () => {
	it('returns last day in Hebrew month [rdp-793]', () => {
		const end = adapter.endOfMonth(nisan5784);
		expect(adapter.getDate(end)).toBe(brnHebrewCalendar.daysInMonth(5784, adapter.getMonth(end)));
	});
});

describe('hebrew endOfYear', () => {
	it('returns last day of Hebrew year [rdp-794]', () => {
		const lastMonth = brnHebrewCalendar.monthsInYear(5784) - 1;
		const end = adapter.endOfMonth(adapter.set(nisan5784, { month: lastMonth }));
		expect(adapter.getMonth(end)).toBe(lastMonth);
		expect(adapter.getDate(end)).toBe(brnHebrewCalendar.daysInMonth(5784, lastMonth));
		expect(adapter.add(end, { days: 1 })).toEqual(tishrei5785);
	});
});

describe('hebrew fields', () => {
	it('returns Hebrew month index [rdp-799]', () => {
		expect(adapter.getMonth(tishrei5785)).toBe(0);
	});

	it('returns Hebrew year number [rdp-800]', () => {
		expect(adapter.getYear(tishrei5785)).toBe(5785);
	});

	it('compares Hebrew month [rdp-801]', () => {
		expect(adapter.isSameMonth(nisan5784, new Date(2024, 3, 10))).toBe(true);
		expect(adapter.isSameMonth(nisan5784, new Date(2024, 10, 10))).toBe(false);
	});

	it('compares Hebrew years [rdp-802]', () => {
		expect(adapter.isSameYear(nisan5784, new Date(2024, 3, 10))).toBe(true);
		expect(adapter.isSameYear(nisan5784, new Date(2024, 10, 10))).toBe(false);
	});
});

describe('hebrew newDate', () => {
	it('creates Gregorian equivalent from Hebrew date [rdp-803]', () => {
		const date = adapter.create({ year: 5785, month: 0, day: 1 });
		expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2024, 9, 3]);
	});
});

describe('hebrew setMonth', () => {
	it('changes month within same Hebrew year [rdp-804]', () => {
		const kislev = adapter.set(tishrei5785, { month: 2 });
		expect(adapter.getYear(kislev)).toBe(5785);
		expect(nameOf(kislev)).toBe('kislev');
	});
});

describe('hebrew setYear', () => {
	it('keeps Adar when moving from leap to common year [rdp-805]', () => {
		const result = adapter.set(adar5784, { year: 5785 });
		expect(adapter.getYear(result)).toBe(5785);
		expect(nameOf(result)).toBe('adar');
	});
});

describe('hebrew startOfMonth', () => {
	it('resets to first day of month [rdp-806]', () => {
		const start = adapter.startOfMonth(nisan5784);
		expect(adapter.getDate(start)).toBe(1);
		expect(adapter.getMonth(start)).toBe(adapter.getMonth(nisan5784));
	});
});

describe('hebrew startOfYear', () => {
	it('returns first day of Hebrew year [rdp-807]', () => {
		const start = adapter.startOfMonth(adapter.set(nisan5784, { month: 0 }));
		expect([adapter.getMonth(start), adapter.getDate(start)]).toEqual([0, 1]);
	});
});

describe('hebrew conversion of a date with a time', () => {
	it('ignores time component when converting [rdp-820]', () => {
		const withTime = new Date(2024, 3, 23, 15, 30, 45);
		const fields = {
			year: adapter.getYear(withTime),
			month: adapter.getMonth(withTime),
			day: adapter.getDate(withTime),
		};
		expect(adapter.startOfDay(adapter.create(fields))).toEqual(new Date(2024, 3, 23, 0, 0));
	});

	it('handles very early gregorian dates [rdp-821]', () => {
		const early = new Date(2000, 0, 1);
		early.setFullYear(10, 0, 15);
		const fields = { year: adapter.getYear(early), month: adapter.getMonth(early), day: adapter.getDate(early) };
		const back = adapter.startOfDay(adapter.create(fields));
		expect([back.getFullYear(), back.getMonth(), back.getDate()]).toEqual([10, 0, 15]);
	});
});

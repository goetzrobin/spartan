import { brnEthiopicDateAdapter } from './ethiopic-date-adapter';
import { BrnNativeDateAdapter } from './native-date-adapter';

interface Ethiopic {
	readonly year: number;
	readonly month: number;
	readonly day: number;
}

const adapter = brnEthiopicDateAdapter(new BrnNativeDateAdapter());

const dateOf = ({ year, month, day }: Ethiopic): Date =>
	adapter.startOfDay(adapter.create({ year, month: month - 1, day }));

const ethiopicOf = (date: Date): Ethiopic => ({
	year: adapter.getYear(date),
	month: adapter.getMonth(date) + 1,
	day: adapter.getDate(date),
});

const monthsFrom = (start: Date, end: Date): readonly Date[] => {
	const first = adapter.startOfMonth(start);
	const months = Array.from({ length: 24 }, (_, index) => adapter.add(first, { months: index }));
	return months.filter((month) => !adapter.isAfter(month, end));
};

describe('addMonths', () => {
	it('should add positive months correctly [rdp-687]', () => {
		const first = adapter.add(dateOf({ year: 2016, month: 4, day: 22 }), { months: 2 });
		expect(ethiopicOf(first)).toEqual({ year: 2016, month: 6, day: 22 });
		const second = adapter.add(dateOf({ year: 2016, month: 5, day: 22 }), { months: 3 });
		expect(ethiopicOf(second)).toEqual({ year: 2016, month: 8, day: 22 });
	});

	it('should add negative months correctly [rdp-688]', () => {
		const first = adapter.subtract(dateOf({ year: 2016, month: 4, day: 21 }), { months: 2 });
		expect(ethiopicOf(first)).toEqual({ year: 2016, month: 2, day: 21 });
		const second = adapter.add(dateOf({ year: 2016, month: 4, day: 21 }), { months: -3 });
		expect(ethiopicOf(second)).toEqual({ year: 2016, month: 1, day: 21 });
	});

	it('should handle day overflow in the 13th month Ethiopian calendar [rdp-689]', () => {
		const result = adapter.add(dateOf({ year: 2016, month: 12, day: 25 }), { months: 1 });
		expect(ethiopicOf(result)).toEqual({ year: 2016, month: 13, day: 5 });
	});
});

describe('addYears', () => {
	it('should add positive years correctly [rdp-690]', () => {
		const result = adapter.add(dateOf({ year: 2015, month: 4, day: 22 }), { years: 2 });
		expect(ethiopicOf(result)).toEqual({ year: 2017, month: 4, day: 22 });
	});

	it('should add negative years correctly [rdp-691]', () => {
		const result = adapter.subtract(dateOf({ year: 2016, month: 4, day: 21 }), { years: 2 });
		expect(ethiopicOf(result)).toEqual({ year: 2014, month: 4, day: 21 });
	});

	it('should maintain month and day when adding years from leap year [rdp-692]', () => {
		const result = adapter.add(dateOf({ year: 2015, month: 13, day: 6 }), { years: 1 });
		expect(ethiopicOf(result)).toEqual({ year: 2016, month: 13, day: 5 });
	});
});

describe('differenceInCalendarMonths', () => {
	it('should calculate difference in months within the same Ethiopian year [rdp-693]', () => {
		const from = dateOf({ year: 2016, month: 4, day: 1 });
		const to = dateOf({ year: 2016, month: 7, day: 1 });
		expect(monthsFrom(from, to)).toHaveLength(3 + 1);
		expect(adapter.add(from, { months: 3 })).toEqual(to);
	});

	it('should calculate difference in months across Ethiopian years [rdp-694]', () => {
		const from = dateOf({ year: 2015, month: 11, day: 1 });
		const to = dateOf({ year: 2016, month: 2, day: 1 });
		expect(monthsFrom(from, to)).toHaveLength(4 + 1);
		expect(adapter.add(from, { months: 4 })).toEqual(to);
	});

	it('should return zero for same Ethiopian date [rdp-695]', () => {
		const date = dateOf({ year: 2016, month: 4, day: 15 });
		expect(monthsFrom(date, date)).toHaveLength(0 + 1);
		expect(adapter.add(date, { months: 0 })).toEqual(date);
	});
});

describe('eachMonthOfInterval', () => {
	it('should return an array of dates representing the start of each month in the interval [rdp-696]', () => {
		const months = monthsFrom(dateOf({ year: 2016, month: 4, day: 1 }), dateOf({ year: 2016, month: 6, day: 30 }));
		expect(months).toEqual([
			dateOf({ year: 2016, month: 4, day: 1 }),
			dateOf({ year: 2016, month: 5, day: 1 }),
			dateOf({ year: 2016, month: 6, day: 1 }),
		]);
	});

	it('should handle intervals spanning Ethiopian new year [rdp-697]', () => {
		const months = monthsFrom(dateOf({ year: 2015, month: 13, day: 1 }), dateOf({ year: 2016, month: 2, day: 30 }));
		expect(months).toEqual([
			dateOf({ year: 2015, month: 13, day: 1 }),
			dateOf({ year: 2016, month: 1, day: 1 }),
			dateOf({ year: 2016, month: 2, day: 1 }),
		]);
	});

	it('should handle single month intervals [rdp-698]', () => {
		const months = monthsFrom(dateOf({ year: 2016, month: 4, day: 1 }), dateOf({ year: 2016, month: 4, day: 30 }));
		expect(months).toEqual([dateOf({ year: 2016, month: 4, day: 1 })]);
	});

	it('should handle intervals spanning multiple years [rdp-699]', () => {
		const months = monthsFrom(dateOf({ year: 2016, month: 10, day: 1 }), dateOf({ year: 2017, month: 2, day: 5 }));
		expect(months).toHaveLength(6);
		expect(months[0]).toEqual(dateOf({ year: 2016, month: 10, day: 1 }));
		expect(months[5]).toEqual(dateOf({ year: 2017, month: 2, day: 1 }));
	});
});

describe('endOfMonth', () => {
	it('should return the last day of a 30-day Ethiopian month [rdp-702]', () => {
		const result = adapter.endOfMonth(dateOf({ year: 2016, month: 4, day: 15 }));
		expect(ethiopicOf(result)).toEqual({ year: 2016, month: 4, day: 30 });
	});

	it('should handle Pagume (13th month) correctly in leap and non-leap years [rdp-703]', () => {
		const common = adapter.endOfMonth(dateOf({ year: 2016, month: 13, day: 1 }));
		expect(ethiopicOf(common)).toEqual({ year: 2016, month: 13, day: 5 });
		const leap = adapter.endOfMonth(dateOf({ year: 2015, month: 13, day: 1 }));
		expect(ethiopicOf(leap)).toEqual({ year: 2015, month: 13, day: 6 });
	});
});

describe('endOfYear', () => {
	const endOfYear = (date: Date): Date => adapter.endOfMonth(adapter.set(date, { month: 12 }));

	it('should return last day of Ethiopian year for non-leap year [rdp-705]', () => {
		const result = endOfYear(dateOf({ year: 2016, month: 1, day: 1 }));
		expect(ethiopicOf(result)).toEqual({ year: 2016, month: 13, day: 5 });
	});

	it('should return last day of Ethiopian year for leap year [rdp-706]', () => {
		const result = endOfYear(dateOf({ year: 2015, month: 1, day: 1 }));
		expect(ethiopicOf(result)).toEqual({ year: 2015, month: 13, day: 6 });
	});
});

describe('newDate', () => {
	it('creates date with valid Ethiopian values [rdp-733]', () => {
		const date = adapter.create({ year: 2016, month: 4, day: 15 });
		expect(ethiopicOf(date)).toEqual({ year: 2016, month: 5, day: 15 });
	});

	it('handles Pagume (13th month) [rdp-734]', () => {
		const common = adapter.create({ year: 2016, month: 12, day: 5 });
		expect(ethiopicOf(common)).toEqual({ year: 2016, month: 13, day: 5 });
		const leap = adapter.create({ year: 2015, month: 12, day: 6 });
		expect(ethiopicOf(leap)).toEqual({ year: 2015, month: 13, day: 6 });
	});

	it('throws error for invalid month and day [rdp-735]', () => {
		expect(() => adapter.create({ year: 2016, month: 14, day: 1 })).toThrow(/^Month 14 does not exist/);
		expect(() => adapter.create({ year: 2016, month: 13, day: 7 })).toThrow(/^Month 13 does not exist/);
		expect(() => adapter.create({ year: 2016, month: 5, day: 32 })).toThrow(/^Day 32 does not exist/);
		expect(() => adapter.create({ year: 2016, month: -1, day: -1 })).toThrow(/^Month -1 does not exist/);
		expect(() => adapter.create({ year: 2016, month: 13, day: 6 })).toThrow(/^Month 13 does not exist/);
		expect(() => adapter.create({ year: 2016, month: 12, day: 6 })).toThrow(/^Day 6 does not exist/);
	});
});

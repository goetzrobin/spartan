import { brnEthiopicDateAdapter } from './ethiopic-date-adapter';
import { BrnNativeDateAdapter } from './native-date-adapter';

const adapter = brnEthiopicDateAdapter(new BrnNativeDateAdapter());

const dateOf = (year: number, month: number, day: number): Date =>
	adapter.startOfDay(adapter.create({ year, month: month - 1, day }));

const ethiopicOf = (date: Date): readonly number[] => [
	adapter.getYear(date),
	adapter.getMonth(date) + 1,
	adapter.getDate(date),
];

const expectMidnight = (date: Date): void => {
	expect([date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds()]).toEqual([0, 0, 0, 0]);
};

describe('getMonth', () => {
	it('should return 0-based month number [rdp-719]', () => {
		expect(adapter.getMonth(new Date(2023, 8, 12))).toBe(0);
	});

	it('should handle Pagume (13th month) [rdp-720]', () => {
		expect(adapter.getMonth(new Date(2024, 8, 6))).toBe(12);
	});
});

describe('getYear', () => {
	it('should return correct Ethiopian year [rdp-725]', () => {
		expect(adapter.getYear(new Date(2023, 11, 25))).toBe(2016);
	});

	it('should handle Ethiopian year boundary correctly [rdp-726]', () => {
		expect(adapter.getYear(new Date(2023, 8, 11))).toBe(2015);
		expect(adapter.getYear(new Date(2023, 8, 12))).toBe(2016);
	});
});

describe('isSameMonth', () => {
	it('should return true for dates in same Ethiopian month [rdp-727]', () => {
		expect(adapter.isSameMonth(new Date(2023, 11, 11), new Date(2024, 0, 9))).toBe(true);
	});

	it('should return false for dates in different Ethiopian months [rdp-728]', () => {
		expect(adapter.isSameMonth(new Date(2024, 0, 9), new Date(2024, 0, 10))).toBe(false);
	});

	it('should handle Ethiopian month boundaries correctly [rdp-729]', () => {
		expect(adapter.isSameMonth(dateOf(2015, 13, 6), dateOf(2016, 13, 5))).toBe(false);
	});
});

describe('isSameYear', () => {
	it('should return true for dates in same Ethiopian year [rdp-730]', () => {
		expect(adapter.isSameYear(new Date(2023, 8, 12), new Date(2024, 8, 10))).toBe(true);
	});

	it('should return false for dates in different Ethiopian years [rdp-731]', () => {
		expect(adapter.isSameYear(dateOf(2015, 6, 15), dateOf(2016, 6, 15))).toBe(false);
	});

	it('should handle Ethiopian year boundary correctly [rdp-732]', () => {
		expect(adapter.isSameYear(new Date(2023, 8, 11), new Date(2023, 8, 12))).toBe(false);
	});
});

describe('setMonth', () => {
	it('should set month to a regular month [rdp-736]', () => {
		expect(adapter.set(dateOf(2016, 1, 1), { month: 3 })).toEqual(dateOf(2016, 4, 1));
	});

	it('should handle setting to Pagume (13th month) [rdp-737]', () => {
		expect(adapter.set(dateOf(2016, 1, 1), { month: 12 })).toEqual(dateOf(2016, 13, 1));
	});

	it('should preserve the day when setting month [rdp-738]', () => {
		expect(adapter.set(dateOf(2016, 1, 15), { month: 5 })).toEqual(dateOf(2016, 6, 15));
	});

	it('should clamp the day when switching to Pagume [rdp-739]', () => {
		expect(adapter.set(dateOf(2016, 2, 30), { month: 12 })).toEqual(dateOf(2016, 13, 5));
	});

	it('should clamp to six days in leap year Pagume [rdp-740]', () => {
		expect(adapter.set(dateOf(2015, 2, 30), { month: 12 })).toEqual(dateOf(2015, 13, 6));
	});
});

describe('setYear', () => {
	it('sets year correctly [rdp-741]', () => {
		expect(ethiopicOf(adapter.set(dateOf(2015, 4, 15), { year: 2016 }))).toEqual([2016, 4, 15]);
	});

	it('maintains month and day when possible [rdp-742]', () => {
		expect(ethiopicOf(adapter.set(dateOf(2015, 7, 21), { year: 2016 }))).toEqual([2016, 7, 21]);
	});

	it('adjusts day for leap year changes [rdp-743]', () => {
		expect(ethiopicOf(adapter.set(dateOf(2015, 13, 6), { year: 2016 }))).toEqual([2016, 13, 5]);
		expect(ethiopicOf(adapter.set(dateOf(2016, 13, 5), { year: 2015 }))).toEqual([2015, 13, 5]);
	});
});

describe('startOfDay', () => {
	it('should return the start of the Ethiopic day for a given date [rdp-744]', () => {
		const result = adapter.startOfDay(new Date(2023, 8, 12, 12, 34, 56, 789));
		expect(result).toEqual(dateOf(2016, 1, 1));
		expectMidnight(result);
	});

	it('should handle dates with time near midnight [rdp-745]', () => {
		const result = adapter.startOfDay(new Date(2023, 8, 12, 23, 59, 59, 999));
		expect(result).toEqual(dateOf(2016, 1, 1));
		expectMidnight(result);
	});

	it('should preserve the original date components [rdp-746]', () => {
		expect(adapter.startOfDay(new Date(2024, 8, 10, 15, 30, 45, 500))).toEqual(dateOf(2016, 13, 5));
	});
});

describe('startOfMonth', () => {
	it('returns first day of Ethiopian month [rdp-747]', () => {
		expect(ethiopicOf(adapter.startOfMonth(dateOf(2016, 4, 15)))).toEqual([2016, 4, 1]);
	});

	it('maintains year and month [rdp-748]', () => {
		expect(ethiopicOf(adapter.startOfMonth(dateOf(2016, 7, 30)))).toEqual([2016, 7, 1]);
	});

	it('handles Pagume (13th month) [rdp-749]', () => {
		expect(ethiopicOf(adapter.startOfMonth(dateOf(2015, 13, 6)))).toEqual([2015, 13, 1]);
	});
});

describe('startOfYear', () => {
	const startOfYear = (date: Date): Date => adapter.startOfMonth(adapter.set(date, { month: 0 }));

	it('returns first day of Ethiopian year [rdp-755]', () => {
		const result = startOfYear(dateOf(2016, 6, 15));
		expect(ethiopicOf(result)).toEqual([2016, 1, 1]);
		expect(result).toEqual(new Date(2023, 8, 12));
	});

	it('handles leap year correctly [rdp-756]', () => {
		expect(ethiopicOf(startOfYear(dateOf(2015, 7, 15)))).toEqual([2015, 1, 1]);
		expect(ethiopicOf(startOfYear(dateOf(2016, 7, 15)))).toEqual([2016, 1, 1]);
	});
});

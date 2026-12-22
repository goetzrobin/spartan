import { BrnUtcDateAdapter } from './utc-date-adapter';

describe('BrnUtcDateAdapter (UTC)', () => {
	const adapter = new BrnUtcDateAdapter();

	it('should create a date using UTC values', () => {
		const date = adapter.create({ year: 2023, month: 0, day: 1, hour: 12 });
		expect(date.getUTCFullYear()).toBe(2023);
		expect(date.getUTCMonth()).toBe(0);
		expect(date.getUTCDate()).toBe(1);
		expect(date.getUTCHours()).toBe(12);
	});

	it('should get the current time', () => {
		const now = adapter.now();
		expect(now instanceof Date).toBe(true);
	});

	it('should set parts of a date immutably (UTC)', () => {
		const date = new Date(Date.UTC(2020, 5, 15, 10, 30));
		const updated = adapter.set(date, { year: 2025 });
		expect(updated.getUTCFullYear()).toBe(2025);
		expect(updated.getUTCMonth()).toBe(5);
		expect(updated.getUTCDate()).toBe(15);
	});

	it('should add duration to a date correctly (UTC)', () => {
		const date = new Date(Date.UTC(2023, 0, 1, 0, 0));
		const added = adapter.add(date, { days: 1, hours: 2 });
		expect(added.getUTCDate()).toBe(2);
		expect(added.getUTCHours()).toBe(2);
	});

	it('should subtract duration from a date correctly (UTC)', () => {
		const date = new Date(Date.UTC(2023, 0, 2, 2, 0));
		const subtracted = adapter.subtract(date, { days: 1, hours: 2 });
		expect(subtracted.getUTCDate()).toBe(1);
		expect(subtracted.getUTCHours()).toBe(0);
	});

	it('should compare two dates correctly', () => {
		const a = new Date(Date.UTC(2023, 0, 1));
		const b = new Date(Date.UTC(2023, 0, 2));
		expect(adapter.compare(a, b)).toBeLessThan(0);
		expect(adapter.compare(b, a)).toBeGreaterThan(0);
		expect(adapter.compare(a, new Date(Date.UTC(2023, 0, 1)))).toBe(0);
	});

	it('should check equality of two dates', () => {
		const a = new Date(Date.UTC(2023, 0, 1));
		const b = new Date(Date.UTC(2023, 0, 1));
		expect(adapter.isEqual(a, b)).toBe(true);
	});

	it('should detect same day, month, year correctly', () => {
		const a = new Date(Date.UTC(2023, 0, 1));
		const b = new Date(Date.UTC(2023, 0, 1, 23));
		expect(adapter.isSameDay(a, b)).toBe(true);
		expect(adapter.isSameMonth(a, b)).toBe(true);
		expect(adapter.isSameYear(a, b)).toBe(true);
	});

	it('should get start and end of month correctly', () => {
		const date = new Date(Date.UTC(2023, 1, 15));
		const start = adapter.startOfMonth(date);
		const end = adapter.endOfMonth(date);
		expect(start.getUTCDate()).toBe(1);
		expect(end.getUTCDate()).toBe(28);
	});

	it('should get start and end of day correctly', () => {
		const date = new Date(Date.UTC(2023, 0, 1, 10, 20, 30));
		const start = adapter.startOfDay(date);
		const end = adapter.endOfDay(date);

		expect(start.getUTCHours()).toBe(0);
		expect(end.getUTCHours()).toBe(23);
		expect(end.getUTCMinutes()).toBe(59);
		expect(end.getUTCSeconds()).toBe(59);
		expect(end.getUTCMilliseconds()).toBe(999);
	});

	test('monthsInYear() should return 12', () => {
		expect(adapter.monthsInYear(new Date(Date.UTC(2024, 9, 5)))).toBe(12);
	});

	describe('in the years 0 to 99', () => {
		const date = new Date('0010-01-15T15:30:00.000Z');
		const iso = (value: Date): string => value.toISOString();

		test('create() and set() keep the year', () => {
			const values = { year: 10, month: 0, day: 15, hour: 15, minute: 30, second: 0, millisecond: 0 };
			expect(iso(adapter.create(values))).toBe('0010-01-15T15:30:00.000Z');
			expect(iso(adapter.set(new Date('2024-01-15T15:30:00.000Z'), { year: 10 }))).toBe('0010-01-15T15:30:00.000Z');
			expect(iso(adapter.set(date, { month: 1 }))).toBe('0010-02-15T15:30:00.000Z');
		});

		test('add() and subtract() move from the year and into it', () => {
			expect(iso(adapter.add(date, { months: 12 }))).toBe('0011-01-15T15:30:00.000Z');
			expect(iso(adapter.subtract(date, { days: 15 }))).toBe('0009-12-31T15:30:00.000Z');
			expect(iso(adapter.subtract(new Date('2024-01-15T15:30:00.000Z'), { years: 2014 }))).toBe(iso(date));
		});

		test('the starts and ends stay in the year', () => {
			expect(iso(adapter.startOfDay(date))).toBe('0010-01-15T00:00:00.000Z');
			expect(iso(adapter.endOfDay(date))).toBe('0010-01-15T23:59:59.999Z');
			expect(iso(adapter.startOfMonth(date))).toBe('0010-01-01T00:00:00.000Z');
			expect(iso(adapter.endOfMonth(new Date('0004-02-01T00:00:00.000Z')))).toBe('0004-02-29T23:59:59.999Z');
		});
	});

	test('supportedDates() should return null, no limit', () => {
		expect(adapter.supportedDates()).toBeNull();
	});

	test('getIsoDay() should return the UTC day, or null for an invalid date', () => {
		expect(adapter.getIsoDay(new Date('2024-12-22T23:59:00.000Z'))).toBe('2024-12-22');
		expect(adapter.getIsoDay(new Date('2024-12-22T00:01:00.000Z'))).toBe('2024-12-22');
		expect(adapter.getIsoDay(new Date(Number.NaN))).toBeNull();
	});
});

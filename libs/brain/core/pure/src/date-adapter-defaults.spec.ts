import {
	brnGregorianIsoDay,
	brnMonthsInYear,
	brnRequireIsoDay,
	brnSupportedDates,
	type BrnDateParts,
} from './date-adapter-defaults';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const partsAt = (hours: number, years = 0): BrnDateParts<Date> => {
	const wall = (date: Date): Date => new Date(date.getTime() + hours * HOUR);
	return {
		getYear: (date) => wall(date).getUTCFullYear() + years,
		getMonth: (date) => wall(date).getUTCMonth(),
		getDate: (date) => wall(date).getUTCDate(),
		getTime: (date) => date.getTime(),
		startOfDay: (date) => new Date(Math.floor(wall(date).getTime() / DAY) * DAY - hours * HOUR),
	};
};

describe('the members a date adapter can leave out', () => {
	it('are asked when it has them, on the adapter itself', () => {
		const adapter = {
			...partsAt(0),
			months: 13,
			monthsInYear() {
				return this.months;
			},
			supportedDates() {
				return { first: this.months, last: 20 };
			},
			getIsoDay() {
				return `day ${this.months}`;
			},
		};
		const date = new Date(0);
		expect(brnMonthsInYear(adapter, date)).toBe(13);
		expect(brnSupportedDates(adapter)).toEqual({ first: 13, last: 20 });
		expect(brnGregorianIsoDay(adapter, date)).toBe('day 13');
		expect(brnGregorianIsoDay({ ...adapter, getIsoDay: () => null }, date)).toBeNull();
	});

	it('are 12 months and no limit when it does not', () => {
		expect(brnMonthsInYear({}, new Date(0))).toBe(12);
		expect(brnSupportedDates({})).toBeNull();
	});
});

describe('the Gregorian day of an adapter without getIsoDay', () => {
	it('is its year, month and day, in any time zone and at any time of the day', () => {
		for (const hours of [-12, -5, 0, 5.75, 14]) {
			const midnight = Date.UTC(2024, 1, 29) - hours * HOUR;
			for (const time of [midnight, midnight + 24 * HOUR - 1]) {
				expect(brnGregorianIsoDay(partsAt(hours), new Date(time))).toBe('2024-02-29');
			}
		}
	});

	it('is right for the first years and for years before them', () => {
		expect(brnGregorianIsoDay(partsAt(0), new Date('0050-03-01T00:00:00Z'))).toBe('0050-03-01');
		expect(brnGregorianIsoDay(partsAt(0), new Date('-000044-03-15T00:00:00Z'))).toBe('-000044-03-15');
		expect(brnGregorianIsoDay(partsAt(0), new Date('-007950-03-15T00:00:00Z'))).toBe('-007950-03-15');
		expect(brnGregorianIsoDay(partsAt(0), new Date('+275000-12-31T00:00:00Z'))).toBe('+275000-12-31');
	});

	it('is null for an invalid date', () => {
		expect(brnGregorianIsoDay(partsAt(0), new Date(Number.NaN))).toBeNull();
	});

	it('is an error that names getIsoDay when the adapter does not count Gregorian days', () => {
		const buddhist = partsAt(0, 543);
		expect(() => brnGregorianIsoDay(buddhist, new Date(Date.UTC(2024, 1, 29)))).toThrow(
			/no getIsoDay.*2567-02-29.*Fix: add getIsoDay\(date\)/,
		);
	});

	it('is an error for a calendar that is one day ahead or behind in UTC, at any time of the day', () => {
		for (const off of [-1, 1]) {
			const gregorian = partsAt(0);
			const other: BrnDateParts<Date> = {
				...gregorian,
				getDate: (date) => gregorian.getDate(date) + off,
			};
			for (const hour of [0, 9, 23]) {
				expect(() => brnGregorianIsoDay(other, new Date(Date.UTC(2024, 1, 15, hour)))).toThrow(/no getIsoDay/);
			}
		}
	});

	it('is asked for once with the date of now, so that a form finds the fault before a date is chosen', () => {
		const now = () => new Date(Date.UTC(2024, 1, 29));
		expect(() => brnRequireIsoDay({ ...partsAt(0, 543), now })).toThrow(/Fix: add getIsoDay\(date\)/);
		expect(() => brnRequireIsoDay({ ...partsAt(0), now })).not.toThrow();
	});

	it('is an error when getTime does not count milliseconds since 1970', () => {
		const seconds = { ...partsAt(0), getTime: (date: Date) => date.getTime() / 1000 };
		expect(() => brnGregorianIsoDay(seconds, new Date(Date.UTC(2024, 1, 29)))).toThrow(/no getIsoDay/);
	});
});

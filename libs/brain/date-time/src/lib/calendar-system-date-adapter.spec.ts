import { TestBed } from '@angular/core/testing';
import { brnBuddhistDateAdapter, provideBuddhistDateAdapter } from './buddhist-date-adapter';
import { type BrnDateAdapter, injectDateAdapter } from './date-adapter';
import { brnEthiopicDateAdapter, provideEthiopicDateAdapter } from './ethiopic-date-adapter';
import { brnEthiopicNumerals } from './ethiopic-numerals';
import { brnHebrewDaysInYear } from './hebrew-calendar';
import { brnHebrewDateAdapter, provideHebrewDateAdapter } from './hebrew-date-adapter';
import { brnHijriCalendar } from './hijri-calendar';
import { brnHijriDateAdapter, provideHijriDateAdapter } from './hijri-date-adapter';
import { BrnNativeDateAdapter } from './native-date-adapter';
import { BrnZonedDateAdapter, injectDateAdapterInZone } from './zoned-date-adapter';

const native = new BrnNativeDateAdapter();
const buddhist = brnBuddhistDateAdapter(native);
const ethiopic = brnEthiopicDateAdapter(native);
const hebrew = brnHebrewDateAdapter(native);
const hijri = brnHijriDateAdapter(native);
const tokyo = new BrnZonedDateAdapter('Asia/Tokyo');

const fieldsOf = (adapter: BrnDateAdapter<Date>, date: Date): readonly number[] => [
	adapter.getYear(date),
	adapter.getMonth(date),
	adapter.getDate(date),
];

const partOf = (parts: readonly Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string =>
	parts.find((part) => part.type === type)?.value ?? '';

describe('calendar system date adapters', () => {
	it.each([
		['buddhist', buddhist],
		['ethiopic', ethiopic],
		['hebrew', hebrew],
	])('reads the same %s year and day as Intl on every day from 1900 to 2100', (calendar, adapter) => {
		const format = new Intl.DateTimeFormat('en-US', { calendar, year: 'numeric', month: 'long', day: 'numeric' });
		const different: string[] = [];
		for (let date = new Date(1900, 0, 1); date.getFullYear() <= 2100; date = native.add(date, { days: 1 })) {
			const parts = format.formatToParts(date);
			const shown = `${partOf(parts, 'year')}-${partOf(parts, 'day')}`;
			if (shown !== `${adapter.getYear(date)}-${adapter.getDate(date)}`) different.push(date.toDateString());
		}
		expect(different).toEqual([]);
	});

	it('gives every Hebrew year one of the six lengths the calendar allows', () => {
		const lengths = Array.from({ length: 400 }, (_, index) => brnHebrewDaysInYear(5600 + index));
		expect([...new Set(lengths)].sort()).toEqual([353, 354, 355, 383, 384, 385]);
	});

	it('keeps the time of day when it sets or adds a unit of the calendar', () => {
		const date = new Date(2024, 8, 10, 15, 30, 45, 500);
		expect(ethiopic.add(date, { days: 1 })).toEqual(new Date(2024, 8, 11, 15, 30, 45, 500));
		expect(ethiopic.set(date, { month: 0, day: 1 })).toEqual(new Date(2023, 8, 12, 15, 30, 45, 500));
		expect(ethiopic.subtract(date, { months: 1, hours: 1 })).toEqual(new Date(2024, 7, 11, 14, 30, 45, 500));
		expect(ethiopic.set(date, { hour: 9 })).toEqual(new Date(2024, 8, 10, 9, 30, 45, 500));
	});

	it('returns midnight of the last day from endOfMonth, as the native adapter does', () => {
		expect(ethiopic.endOfMonth(new Date(2024, 8, 6, 12))).toEqual(new Date(2024, 8, 10));
	});

	it('returns midnight of the last day from endOfMonth in a zone as well', () => {
		const adapter = brnEthiopicDateAdapter(new BrnZonedDateAdapter('Asia/Tokyo'));
		expect(adapter.endOfMonth(new Date('2024-09-06T03:00:00.000Z')).toISOString()).toBe('2024-09-09T15:00:00.000Z');
	});

	it.each([
		['Buddhist', buddhist],
		['Ethiopic', ethiopic],
		['Hebrew', hebrew],
		['Hijri', hijri],
		['Buddhist zoned', brnBuddhistDateAdapter(tokyo)],
		['Ethiopic zoned', brnEthiopicDateAdapter(tokyo)],
		['Hebrew zoned', brnHebrewDateAdapter(tokyo)],
		['Hijri zoned', brnHijriDateAdapter(tokyo)],
	])('passes an invalid date through the %s adapter, as the native adapter does', (_, adapter) => {
		const invalid = new Date(Number.NaN);
		expect(fieldsOf(adapter, invalid)).toEqual([Number.NaN, Number.NaN, Number.NaN]);
		for (const result of [
			adapter.startOfMonth(invalid),
			adapter.endOfMonth(invalid),
			adapter.startOfDay(invalid),
			adapter.set(invalid, { year: 5785 }),
			adapter.add(invalid, { months: 1 }),
			adapter.subtract(invalid, { years: 1, hours: 1 }),
		]) {
			expect(result.getTime()).toBeNaN();
		}
	});

	it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects %s as an Ethiopic numeral', (value) => {
		expect(() => brnEthiopicNumerals(value)).toThrow(/whole numbers only/);
	});

	it('counts Buddhist years 543 ahead and keeps the Gregorian months', () => {
		expect(fieldsOf(buddhist, new Date(2024, 11, 22))).toEqual([2567, 11, 22]);
		expect(buddhist.startOfDay(buddhist.create({ year: 2567, month: 11, day: 22 }))).toEqual(new Date(2024, 11, 22));
	});

	it('ends a Buddhist year and month step on the last day when the target month is shorter', () => {
		expect(buddhist.set(new Date(2024, 1, 29), { year: 2568 })).toEqual(new Date(2025, 1, 28));
		expect(buddhist.add(new Date(2024, 0, 31), { months: 1 })).toEqual(new Date(2024, 1, 29));
	});

	it('gives the Gregorian day also on top of an adapter of an app that has no getIsoDay', () => {
		const own: BrnDateAdapter<Date> = Object.assign(Object.create(native), { getIsoDay: undefined });
		expect(brnHijriDateAdapter(own).getIsoDay(new Date(2025, 5, 18, 23, 30))).toBe('2025-06-18');
	});

	it('counts the months of the year of the date', () => {
		expect(buddhist.monthsInYear(new Date(2024, 0, 1))).toBe(12);
		expect(ethiopic.monthsInYear(new Date(2024, 0, 1))).toBe(13);
		expect(hebrew.monthsInYear(new Date(2024, 9, 2))).toBe(13);
		expect(hebrew.monthsInYear(new Date(2024, 9, 3))).toBe(12);
		expect(ethiopic.monthsInYear(new Date(Number.NaN))).toBeNaN();
	});

	it('cuts the thirteenth month back when the new Hebrew year has only 12', () => {
		const elul = hebrew.create({ year: 5784, month: 12, day: 29 });
		expect(fieldsOf(hebrew, hebrew.set(elul, { year: 5785 }))).toEqual([5785, 11, 29]);
		expect(fieldsOf(hebrew, hebrew.add(elul, { years: 1 }))).toEqual([5785, 11, 29]);
	});

	it('keeps the last month of the year in the calendars whose years all have the same months', () => {
		const pagume = ethiopic.create({ year: 2015, month: 12, day: 6 });
		expect(fieldsOf(ethiopic, ethiopic.set(pagume, { year: 2016 }))).toEqual([2016, 12, 5]);
		const december = buddhist.create({ year: 2567, month: 11, day: 31 });
		expect(fieldsOf(buddhist, buddhist.set(december, { year: 2568 }))).toEqual([2568, 11, 31]);
	});

	it('moves from Adar I to Adar in a common year and back to Adar II', () => {
		const adarOne = hebrew.create({ year: 5784, month: 5, day: 1 });
		const adar = hebrew.set(adarOne, { year: 5785 });
		expect(fieldsOf(hebrew, adar)).toEqual([5785, 5, 1]);
		expect(fieldsOf(hebrew, hebrew.set(adar, { year: 5784 }))).toEqual([5784, 6, 1]);
	});

	it('rejects a thirteenth month in a common Hebrew year', () => {
		expect(() => hebrew.create({ year: 5785, month: 12, day: 1 })).toThrow(
			'Month 12 does not exist in the Hebrew year 5785. Months count from 0 and this year has 12. Fix: pass a `month` from 0 to 11.',
		);
	});

	it('reads the day of the zone of the civil adapter it is built on', () => {
		const adapter = brnEthiopicDateAdapter(new BrnZonedDateAdapter('Pacific/Kiritimati'));
		const newYear = new Date('2024-09-10T10:00:00.000Z');
		expect(fieldsOf(adapter, newYear)).toEqual([2017, 0, 1]);
		expect(fieldsOf(brnEthiopicDateAdapter(new BrnZonedDateAdapter('Pacific/Honolulu')), newYear)).toEqual([
			2016, 12, 5,
		]);
	});

	it.each([
		['provideBuddhistDateAdapter', provideBuddhistDateAdapter(), 2567],
		['provideEthiopicDateAdapter', provideEthiopicDateAdapter(), 2017],
		['provideHebrewDateAdapter', provideHebrewDateAdapter(), 5785],
		['provideHijriDateAdapter', provideHijriDateAdapter(), 1446],
	])('provides the adapter with %s', (_, provider, year) => {
		TestBed.configureTestingModule({ providers: provider });
		const adapter = TestBed.runInInjectionContext(() => injectDateAdapter<Date>());
		expect(adapter.getYear(new Date(2024, 11, 1))).toBe(year);
		const inZone = TestBed.runInInjectionContext(() => injectDateAdapterInZone<Date>());
		const evening = new Date('2024-12-01T20:00:00.000Z');
		expect(inZone('Asia/Tokyo').getYear(evening)).toBe(year);
		expect(inZone('Asia/Tokyo').getHours(evening)).toBe(5);
	});

	it('has no first and last supported date in the Buddhist, Ethiopic and Hebrew calendars', () => {
		expect([buddhist, ethiopic, hebrew].map((adapter) => adapter.supportedDates())).toEqual([null, null, null]);
	});

	it.each([
		['Buddhist', buddhist],
		['Ethiopic', ethiopic],
		['Hebrew', hebrew],
		['Hijri', hijri],
	])('gives the Gregorian day of a %s date, and null for an invalid one', (_, adapter) => {
		expect(adapter.getIsoDay(new Date(2024, 11, 22))).toBe('2024-12-22');
		expect(adapter.getIsoDay(new Date(Number.NaN))).toBeNull();
	});

	it('gives the Gregorian day in the zone of the civil adapter', () => {
		const evening = new Date('2024-12-21T20:00:00.000Z');
		expect(brnHebrewDateAdapter(new BrnZonedDateAdapter('Asia/Tokyo')).getIsoDay(evening)).toBe('2024-12-22');
	});

	it('gives the first and the last day of the Hijri table at the start of the day, in its zone', () => {
		expect(hijri.supportedDates()).toEqual({ first: new Date(1924, 7, 1), last: new Date(2077, 10, 16) });
		const inTokyo = brnHijriDateAdapter(new BrnZonedDateAdapter('Asia/Tokyo')).supportedDates();
		expect(inTokyo?.first.toISOString()).toBe('1924-07-31T15:00:00.000Z');
		expect(inTokyo?.last.toISOString()).toBe('2077-11-15T15:00:00.000Z');
	});

	it('counts every supported Hijri day once, one after the other', () => {
		const days = brnHijriCalendar.supportedDays;
		if (days === null) throw new Error('the Hijri calendar has a range');
		const wrong: number[] = [];
		for (let dayNumber = days.first; dayNumber < days.last; dayNumber += 1) {
			const today = brnHijriCalendar.fromDayNumber(dayNumber);
			const next = brnHijriCalendar.fromDayNumber(dayNumber + 1);
			const lastOfMonth = today.day === brnHijriCalendar.daysInMonth(today.year, today.month);
			const follows = lastOfMonth
				? next.day === 1 && next.month === (today.month + 1) % 12
				: next.day === today.day + 1 && next.month === today.month;
			if (!follows || brnHijriCalendar.toDayNumber(today) !== dayNumber) wrong.push(dayNumber);
		}
		expect(days.last - days.first + 1).toBe(55_991);
		expect(wrong).toEqual([]);
	});

	it('keeps a date after the Hijri range a real date and moves it back into the range by a month step', () => {
		const later = new Date(2100, 0, 1, 9);
		expect(hijri.add(later, { days: 0, months: -1 })).toEqual(new Date(2077, 9, 17, 9));
	});

	it('steps days and hours outside the Hijri range as real days, across both ends', () => {
		expect(hijri.add(new Date(2100, 0, 1, 9), { hours: 1 })).toEqual(new Date(2100, 0, 1, 10));
		expect(hijri.add(new Date(2100, 0, 1, 9), { days: 0 })).toEqual(new Date(2100, 0, 1, 9));
		expect(hijri.add(new Date(2077, 10, 16), { days: 2 })).toEqual(new Date(2077, 10, 18));
		expect(hijri.subtract(new Date(2077, 10, 18), { days: 1 })).toEqual(new Date(2077, 10, 17));
		expect(hijri.subtract(new Date(1924, 7, 1), { days: 5 })).toEqual(new Date(1924, 6, 27));
		expect(hijri.add(new Date(1924, 6, 27), { days: 1 })).toEqual(new Date(1924, 6, 28));
	});

	it('sets a time outside the Hijri range and keeps the day', () => {
		expect(hijri.set(new Date(2100, 0, 1, 9), { hour: 10 })).toEqual(new Date(2100, 0, 1, 10));
		expect(hijri.set(new Date(1900, 0, 1, 9), {})).toEqual(new Date(1900, 0, 1, 9));
	});

	it.each([
		['Buddhist', buddhist],
		['Ethiopic', ethiopic],
		['Hebrew', hebrew],
		['Hijri', hijri],
	])('refuses a %s year, month or day that is not a whole number and names it', (_, adapter) => {
		const date = new Date(2025, 2, 8);
		const reason = 'A calendar counts in whole years, months and days. Fix: pass a whole number as';
		expect(() => adapter.set(date, { year: Number.NaN })).toThrow(`\`year\` is NaN. ${reason} \`year\`.`);
		expect(() => adapter.set(date, { month: 1.5 })).toThrow(`\`month\` is 1.5. ${reason} \`month\`.`);
		expect(() => adapter.create({ day: 1.5 })).toThrow(`\`day\` is 1.5. ${reason} \`day\`.`);
		expect(() => adapter.add(date, { months: 1.5 })).toThrow(`\`months\` is 1.5. ${reason} \`months\`.`);
		expect(() => adapter.subtract(date, { years: 1.5 })).toThrow(`\`years\` is 1.5. ${reason} \`years\`.`);
	});
});

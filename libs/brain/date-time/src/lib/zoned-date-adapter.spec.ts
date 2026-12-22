import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { injectDateAdapter, provideDateAdapter, provideNativeDateAdapter, provideUtcDateAdapter } from './date-adapter';
import { BrnJalaliDateAdapter } from './jalali-date-adapter';
import {
	BrnZonedDateAdapter,
	injectDateAdapterInZone,
	provideDateAdapterInZone,
	provideZonedDateAdapter,
} from './zoned-date-adapter';

const iso = (date: Date): string => date.toISOString();

describe('BrnZonedDateAdapter', () => {
	describe('in America/New_York', () => {
		const adapter = new BrnZonedDateAdapter('America/New_York');

		it('reads every field in the zone, not in the zone of the machine', () => {
			const date = new Date('2024-07-01T03:30:15.250Z');
			expect(adapter.getYear(date)).toBe(2024);
			expect(adapter.getMonth(date)).toBe(5);
			expect(adapter.getDate(date)).toBe(30);
			expect(adapter.getDay(date)).toBe(0);
			expect(adapter.getHours(date)).toBe(23);
			expect(adapter.getMinutes(date)).toBe(30);
			expect(adapter.getSeconds(date)).toBe(15);
			expect(adapter.getMilliseconds(date)).toBe(250);
		});

		it('creates a date from the wall clock of the zone', () => {
			expect(
				iso(adapter.create({ year: 2024, month: 0, day: 15, hour: 9, minute: 0, second: 0, millisecond: 0 })),
			).toBe('2024-01-15T14:00:00.000Z');
			expect(
				iso(adapter.create({ year: 2024, month: 6, day: 15, hour: 9, minute: 0, second: 0, millisecond: 0 })),
			).toBe('2024-07-15T13:00:00.000Z');
		});

		it('moves a time in the skipped hour of the spring change forward by that hour', () => {
			const date = adapter.create({ year: 2024, month: 2, day: 10, hour: 2, minute: 30, second: 0, millisecond: 0 });
			expect(iso(date)).toBe('2024-03-10T07:30:00.000Z');
			expect(adapter.getHours(date)).toBe(3);
			expect(adapter.getMinutes(date)).toBe(30);
		});

		it('takes the first of the two times of the repeated hour of the autumn change', () => {
			const date = adapter.create({ year: 2024, month: 10, day: 3, hour: 1, minute: 30, second: 0, millisecond: 0 });
			expect(iso(date)).toBe('2024-11-03T05:30:00.000Z');
		});

		it('keeps the second pass of the repeated hour when no calendar field changes', () => {
			const secondPass = new Date('2024-11-03T06:30:00Z');
			expect(adapter.getHours(secondPass)).toBe(1);
			expect(iso(adapter.add(secondPass, {}))).toBe('2024-11-03T06:30:00.000Z');
			expect(iso(adapter.add(secondPass, { hours: 1 }))).toBe('2024-11-03T07:30:00.000Z');
			expect(iso(adapter.set(secondPass, { minute: 45 }))).toBe('2024-11-03T06:45:00.000Z');
			expect(iso(adapter.add(secondPass, { days: 1 }))).toBe('2024-11-04T06:30:00.000Z');
			const afterTheChange = new Date('2024-11-03T08:00:00Z');
			expect(adapter.getHours(afterTheChange)).toBe(3);
			expect(iso(adapter.set(afterTheChange, { hour: 1 }))).toBe('2024-11-03T06:00:00.000Z');
		});

		it('starts and ends the days of a change at their own midnights', () => {
			const spring = new Date('2024-03-10T18:00:00Z');
			expect(iso(adapter.startOfDay(spring))).toBe('2024-03-10T05:00:00.000Z');
			expect(iso(adapter.endOfDay(spring))).toBe('2024-03-11T03:59:59.999Z');
			const autumn = new Date('2024-11-03T18:00:00Z');
			expect(iso(adapter.startOfDay(autumn))).toBe('2024-11-03T04:00:00.000Z');
			expect(iso(adapter.endOfDay(autumn))).toBe('2024-11-04T04:59:59.999Z');
		});

		it('adds days by the calendar of the zone, keeping the time of day across a change', () => {
			const before = adapter.create({ year: 2024, month: 2, day: 9, hour: 12, minute: 0, second: 0, millisecond: 0 });
			const after = adapter.add(before, { days: 1 });
			expect(adapter.getDate(after)).toBe(10);
			expect(adapter.getHours(after)).toBe(12);
			expect(after.getTime() - before.getTime()).toBe(23 * 60 * 60 * 1000);
			expect(iso(adapter.subtract(after, { days: 1 }))).toBe(iso(before));
		});

		it('adds hours as elapsed time', () => {
			const night = adapter.create({ year: 2024, month: 2, day: 10, hour: 1, minute: 0, second: 0, millisecond: 0 });
			expect(adapter.getHours(adapter.add(night, { hours: 1 }))).toBe(3);
		});

		it('adds months and years by the calendar of the zone', () => {
			const date = adapter.create({ year: 2024, month: 0, day: 15, hour: 0, minute: 0, second: 0, millisecond: 0 });
			expect(iso(adapter.add(date, { months: 6 }))).toBe('2024-07-15T04:00:00.000Z');
			expect(iso(adapter.subtract(date, { years: 1 }))).toBe('2023-01-15T05:00:00.000Z');
		});

		it('sets fields in the zone and keeps the others', () => {
			const date = new Date('2024-07-01T03:30:00Z');
			expect(iso(adapter.set(date, { day: 1 }))).toBe('2024-06-02T03:30:00.000Z');
			expect(iso(adapter.set(date, { hour: 0, minute: 0 }))).toBe('2024-06-30T04:00:00.000Z');
		});

		it('starts and ends the month in the zone', () => {
			const date = new Date('2024-03-01T03:00:00Z');
			expect(iso(adapter.startOfMonth(date))).toBe('2024-02-01T05:00:00.000Z');
			expect(iso(adapter.endOfMonth(date))).toBe('2024-03-01T04:59:59.999Z');
		});

		it('compares days, months and years in the zone', () => {
			const late = new Date('2024-07-01T03:30:00Z');
			const evening = new Date('2024-06-30T22:00:00Z');
			const morning = new Date('2024-07-01T13:00:00Z');
			expect(adapter.isSameDay(late, evening)).toBe(true);
			expect(adapter.isSameDay(late, morning)).toBe(false);
			expect(adapter.isSameMonth(late, evening)).toBe(true);
			expect(adapter.isSameYear(late, morning)).toBe(true);
			expect(adapter.compare(late, morning)).toBe(-1);
			expect(adapter.compare(morning, late)).toBe(1);
			expect(adapter.compare(late, new Date(late.getTime()))).toBe(0);
			expect(adapter.isBefore(late, morning)).toBe(true);
			expect(adapter.isAfter(morning, late)).toBe(true);
			expect(adapter.isEqual(late, new Date(late.getTime()))).toBe(true);
			expect(adapter.getTime(late)).toBe(late.getTime());
		});
	});

	describe('in America/Sao_Paulo, where 4 November 2018 has no midnight', () => {
		const adapter = new BrnZonedDateAdapter('America/Sao_Paulo');
		const changeDay = new Date('2018-11-04T15:00:00Z');

		it('starts that day at 01:00, the first time it has', () => {
			const start = adapter.startOfDay(changeDay);
			expect(iso(start)).toBe('2018-11-04T03:00:00.000Z');
			expect(adapter.getDate(start)).toBe(4);
			expect(adapter.getHours(start)).toBe(1);
		});

		it('starts the month and moves by days through that day', () => {
			expect(adapter.getDate(adapter.add(adapter.startOfDay(changeDay), { days: 1 }))).toBe(5);
			expect(adapter.getDate(adapter.subtract(adapter.startOfDay(changeDay), { days: 1 }))).toBe(3);
			expect(adapter.getDay(changeDay)).toBe(0);
			expect(iso(adapter.startOfMonth(changeDay))).toBe('2018-11-01T03:00:00.000Z');
		});

		it('takes the first of the two times of the repeated hour when summer time ends', () => {
			const date = adapter.create({ year: 2019, month: 1, day: 16, hour: 23, minute: 30, second: 0, millisecond: 0 });
			expect(iso(date)).toBe('2019-02-17T01:30:00.000Z');
			expect(iso(adapter.endOfDay(date))).toBe('2019-02-17T02:59:59.999Z');
		});
	});

	it('rejects a zone that is not an IANA zone', () => {
		expect(() => new BrnZonedDateAdapter('Not/AZone')).toThrow(RangeError);
	});

	describe('injectDateAdapterInZone', () => {
		const inZone = (): ((timeZone: string) => unknown) =>
			TestBed.runInInjectionContext(() => injectDateAdapterInZone());

		it('gives a zoned adapter for the native or UTC date adapter', () => {
			TestBed.configureTestingModule({ providers: [provideUtcDateAdapter()] });
			expect(inZone()('Asia/Tokyo')).toBeInstanceOf(BrnZonedDateAdapter);
		});

		it('refuses a time zone for another date adapter that has no adapter in a zone', () => {
			TestBed.configureTestingModule({ providers: [provideDateAdapter(BrnJalaliDateAdapter)] });
			expect(() => inZone()('Asia/Tehran')).toThrow(/provideDateAdapterInZone/);
		});

		it('looks at the date adapter of the component that asks, not only at the root one', () => {
			@Component({
				selector: 'brn-jalali-host',
				providers: [provideDateAdapter(BrnJalaliDateAdapter)],
				changeDetection: ChangeDetectionStrategy.OnPush,
				template: '',
			})
			class JalaliHost {
				public readonly inZone = injectDateAdapterInZone();
			}
			@Component({
				selector: 'brn-native-host',
				providers: [provideNativeDateAdapter()],
				changeDetection: ChangeDetectionStrategy.OnPush,
				template: '',
			})
			class NativeHost {
				public readonly inZone = injectDateAdapterInZone();
			}
			TestBed.configureTestingModule({ providers: [provideDateAdapter(BrnJalaliDateAdapter)] });
			expect(() => TestBed.createComponent(JalaliHost).componentInstance.inZone('Asia/Tehran')).toThrow(
				/provideDateAdapterInZone/,
			);
			expect(TestBed.createComponent(NativeHost).componentInstance.inZone('Asia/Tokyo')).toBeInstanceOf(
				BrnZonedDateAdapter,
			);
		});

		it('refuses a time zone when only a component provides a date adapter that does not work on Date', () => {
			@Component({
				selector: 'brn-jalali-only',
				providers: [provideDateAdapter(BrnJalaliDateAdapter)],
				changeDetection: ChangeDetectionStrategy.OnPush,
				template: '',
			})
			class JalaliOnly {
				public readonly inZone = injectDateAdapterInZone();
			}
			expect(() => TestBed.createComponent(JalaliOnly).componentInstance.inZone('Asia/Tehran')).toThrow(
				/provideDateAdapterInZone/,
			);
		});

		it('uses the adapter in a zone that is provided', () => {
			const zoned = new BrnZonedDateAdapter('Asia/Tehran');
			TestBed.configureTestingModule({
				providers: [provideDateAdapter(BrnJalaliDateAdapter), provideDateAdapterInZone(() => zoned)],
			});
			expect(inZone()('Asia/Tehran')).toBe(zoned);
		});
	});

	it('has 12 months in a year', () => {
		expect(new BrnZonedDateAdapter('Asia/Tokyo').monthsInYear(new Date())).toBe(12);
	});

	it('is provided by provideZonedDateAdapter', () => {
		TestBed.configureTestingModule({ providers: [provideZonedDateAdapter('Asia/Tokyo')] });
		const adapter = TestBed.runInInjectionContext(() => injectDateAdapter<Date>());
		expect(adapter).toBeInstanceOf(BrnZonedDateAdapter);
		expect(adapter.getHours(new Date('2024-01-01T00:00:00Z'))).toBe(9);
	});

	it('has no first and last supported date', () => {
		expect(new BrnZonedDateAdapter('Asia/Tokyo').supportedDates()).toBeNull();
	});

	it('gives the Gregorian day in its zone, and null for an invalid date', () => {
		const evening = new Date('2024-12-21T20:00:00.000Z');
		expect(new BrnZonedDateAdapter('Asia/Tokyo').getIsoDay(evening)).toBe('2024-12-22');
		expect(new BrnZonedDateAdapter('America/New_York').getIsoDay(evening)).toBe('2024-12-21');
		expect(new BrnZonedDateAdapter('Asia/Tokyo').getIsoDay(new Date(Number.NaN))).toBeNull();
	});
});

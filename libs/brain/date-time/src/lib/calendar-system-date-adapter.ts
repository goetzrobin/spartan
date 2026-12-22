import { brnGregorianIsoDay } from '@spartan-ng/brain/core/pure';
import {
	type BrnCalendarDay,
	type BrnCalendarSystem,
	brnCheckWholeNumber,
	brnClampDay,
	brnDayNumberOf,
} from './calendar-system';
import type { BrnDateAdapter, BrnDateUnits, BrnDuration, BrnSupportedDates } from './date-adapter';
import { brnGregorianDayNumber } from './gregorian-day-number';

const INVALID_DAY: BrnCalendarDay = { year: Number.NaN, month: Number.NaN, day: Number.NaN };

function isInvalid(date: Date): boolean {
	return Number.isNaN(date.getTime());
}

function checkSteps(date: Date, years: number, months: number): void {
	if (isInvalid(date)) return;
	brnCheckWholeNumber('years', years);
	brnCheckWholeNumber('months', months);
}

export class BrnCalendarSystemDateAdapter implements BrnDateAdapter<Date> {
	private readonly _civil: BrnDateAdapter<Date>;
	private readonly _system: BrnCalendarSystem;

	constructor(civil: BrnDateAdapter<Date>, system: BrnCalendarSystem) {
		this._civil = civil;
		this._system = system;
	}

	create(values: BrnDateUnits): Date {
		return this.set(this._civil.now(), values);
	}

	now(): Date {
		return this._civil.now();
	}

	set(date: Date, { year, month, day, ...time }: BrnDateUnits): Date {
		if (isInvalid(date)) return date;
		if (year === undefined && month === undefined && day === undefined) return this._civil.set(date, time);
		if (year !== undefined) brnCheckWholeNumber('year', year);
		if (month !== undefined) brnCheckWholeNumber('month', month);
		if (day !== undefined) brnCheckWholeNumber('day', day);
		const from = this._day(date);
		const moved = year === undefined ? from : this._system.shiftYears(from, year - from.year);
		const target = { year: moved.year, month: month ?? moved.month };
		const kept = day === undefined ? brnClampDay(this._system, target, from.day) : { ...target, day };
		return this._civil.set(this._moveTo(date, kept), time);
	}

	add(date: Date, { years = 0, months = 0, days = 0, ...time }: BrnDuration): Date {
		checkSteps(date, years, months);
		return this._civil.add(this._shift(date, years, months, days), time);
	}

	subtract(date: Date, { years = 0, months = 0, days = 0, ...time }: BrnDuration): Date {
		checkSteps(date, years, months);
		return this._civil.subtract(this._shift(date, -years, -months, -days), time);
	}

	compare(a: Date, b: Date): number {
		return this._civil.compare(a, b);
	}

	isEqual(a: Date, b: Date): boolean {
		return this._civil.isEqual(a, b);
	}

	isBefore(a: Date, b: Date): boolean {
		return this._civil.isBefore(a, b);
	}

	isAfter(a: Date, b: Date): boolean {
		return this._civil.isAfter(a, b);
	}

	isSameDay(a: Date, b: Date): boolean {
		return this._civil.isSameDay(a, b);
	}

	isSameMonth(a: Date, b: Date): boolean {
		return this.isSameYear(a, b) && this.getMonth(a) === this.getMonth(b);
	}

	isSameYear(a: Date, b: Date): boolean {
		return this.getYear(a) === this.getYear(b);
	}

	getYear(date: Date): number {
		return this._day(date).year;
	}

	getMonth(date: Date): number {
		return this._day(date).month;
	}

	monthsInYear(date: Date): number {
		return isInvalid(date) ? Number.NaN : this._system.monthsInYear(this.getYear(date));
	}

	getIsoDay(date: Date): string | null {
		return brnGregorianIsoDay(this._civil, date);
	}

	supportedDates(): BrnSupportedDates<Date> | null {
		const days = this._system.supportedDays;
		if (days === null) return null;
		return { first: this._startOfDayNumber(days.first), last: this._startOfDayNumber(days.last) };
	}

	getDate(date: Date): number {
		return this._day(date).day;
	}

	getDay(date: Date): number {
		return this._civil.getDay(date);
	}

	getHours(date: Date): number {
		return this._civil.getHours(date);
	}

	getMinutes(date: Date): number {
		return this._civil.getMinutes(date);
	}

	getSeconds(date: Date): number {
		return this._civil.getSeconds(date);
	}

	getMilliseconds(date: Date): number {
		return this._civil.getMilliseconds(date);
	}

	getTime(date: Date): number {
		return this._civil.getTime(date);
	}

	startOfMonth(date: Date): Date {
		if (isInvalid(date)) return date;
		return this.startOfDay(this._moveTo(date, { ...this._day(date), day: 1 }));
	}

	endOfMonth(date: Date): Date {
		if (isInvalid(date)) return date;
		const { year, month } = this._day(date);
		return this.startOfDay(this._moveTo(date, { year, month, day: this._system.daysInMonth(year, month) }));
	}

	startOfDay(date: Date): Date {
		return this._civil.startOfDay(date);
	}

	endOfDay(date: Date): Date {
		return this._civil.endOfDay(date);
	}

	private _startOfDayNumber(dayNumber: number): Date {
		const now = this._civil.now();
		return this._civil.startOfDay(this._civil.add(now, { days: dayNumber - this._dayNumber(now) }));
	}

	private _dayNumber(date: Date): number {
		return brnGregorianDayNumber({
			year: this._civil.getYear(date),
			month: this._civil.getMonth(date),
			day: this._civil.getDate(date),
		});
	}

	private _day(date: Date): BrnCalendarDay {
		return isInvalid(date) ? INVALID_DAY : this._system.fromDayNumber(this._dayNumber(date));
	}

	private _moveTo(date: Date, target: BrnCalendarDay): Date {
		return this._civil.add(date, { days: brnDayNumberOf(this._system, target) - this._dayNumber(date) });
	}

	private _shift(date: Date, years: number, months: number, days: number): Date {
		if (isInvalid(date)) return date;
		if (years === 0 && months === 0) return this._civil.add(date, { days });
		const from = this._day(date);
		const month = this._system.shiftMonths(this._system.shiftYears(from, years), months);
		const target = brnDayNumberOf(this._system, brnClampDay(this._system, month, from.day));
		return this._civil.add(date, { days: target - this._dayNumber(date) + days });
	}
}

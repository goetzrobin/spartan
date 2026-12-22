import { brnIsoDay } from '@spartan-ng/brain/core/pure';
import type { BrnDateAdapter, BrnDateUnits, BrnDuration } from './date-adapter';

const YEARS_PER_GREGORIAN_CYCLE = 400;

function localDate(
	year: number,
	month: number,
	day: number,
	hour: number,
	minute: number,
	second: number,
	millisecond: number,
): Date {
	if (!(year >= 0 && year <= 99)) return new Date(year, month, day, hour, minute, second, millisecond);
	const later = new Date(year + YEARS_PER_GREGORIAN_CYCLE, month, day, hour, minute, second, millisecond);
	return new Date(later.setFullYear(later.getFullYear() - YEARS_PER_GREGORIAN_CYCLE));
}

export class BrnNativeDateAdapter implements BrnDateAdapter<Date> {
	/**
	 * Create a new date time object.
	 */
	create({ day, hour, minute, month, second, year, millisecond }: BrnDateUnits): Date {
		const now = new Date();

		return localDate(
			year ?? now.getFullYear(),
			month ?? now.getMonth(),
			day ?? now.getDate(),
			hour ?? now.getHours(),
			minute ?? now.getMinutes(),
			second ?? now.getSeconds(),
			millisecond ?? now.getMilliseconds(),
		);
	}

	/**
	 * Create a new date with the current date and time.
	 */
	now(): Date {
		return new Date();
	}

	/**
	 * Set the year of the date time object based on a duration.
	 */
	set(date: Date, values: BrnDateUnits): Date {
		return localDate(
			values.year ?? date.getFullYear(),
			values.month ?? date.getMonth(),
			values.day ?? date.getDate(),
			values.hour ?? date.getHours(),
			values.minute ?? date.getMinutes(),
			values.second ?? date.getSeconds(),
			values.millisecond ?? date.getMilliseconds(),
		);
	}

	/**
	 * Add a duration to the date time object.
	 */
	add(date: Date, duration: BrnDuration): Date {
		return localDate(
			date.getFullYear() + (duration.years ?? 0),
			date.getMonth() + (duration.months ?? 0),
			date.getDate() + (duration.days ?? 0),
			date.getHours() + (duration.hours ?? 0),
			date.getMinutes() + (duration.minutes ?? 0),
			date.getSeconds() + (duration.seconds ?? 0),
			date.getMilliseconds() + (duration.milliseconds ?? 0),
		);
	}

	/**
	 * Subtract a duration from the date time object
	 */
	subtract(date: Date, duration: BrnDuration): Date {
		return localDate(
			date.getFullYear() - (duration.years ?? 0),
			date.getMonth() - (duration.months ?? 0),
			date.getDate() - (duration.days ?? 0),
			date.getHours() - (duration.hours ?? 0),
			date.getMinutes() - (duration.minutes ?? 0),
			date.getSeconds() - (duration.seconds ?? 0),
			date.getMilliseconds() - (duration.milliseconds ?? 0),
		);
	}

	/**
	 * Compare two date time objects
	 */
	compare(a: Date, b: Date): number {
		const diff = a.getTime() - b.getTime();
		if (diff === 0) return 0;
		return diff > 0 ? 1 : -1;
	}

	/**
	 * Determine if two date time objects are equal.
	 */
	isEqual(a: Date, b: Date): boolean {
		return a.getTime() === b.getTime();
	}

	/**
	 * Determine if a date time object is before another.
	 */
	isBefore(a: Date, b: Date): boolean {
		return a.getTime() < b.getTime();
	}

	/**
	 * Determine if a date time object is after another.
	 */
	isAfter(a: Date, b: Date): boolean {
		return a.getTime() > b.getTime();
	}

	/**
	 * Determine if two date objects are on the same day.
	 */
	isSameDay(a: Date, b: Date): boolean {
		return this.isSameYear(a, b) && this.isSameMonth(a, b) && a.getDate() === b.getDate();
	}

	/**
	 * Determine if two date objects are on the same month.
	 */
	isSameMonth(a: Date, b: Date): boolean {
		return this.isSameYear(a, b) && a.getMonth() === b.getMonth();
	}

	/**
	 * Determine if two date objects are on the same year.
	 */
	isSameYear(a: Date, b: Date): boolean {
		return a.getFullYear() === b.getFullYear();
	}

	/**
	 * Get the year.
	 */
	getYear(date: Date): number {
		return date.getFullYear();
	}

	/**
	 * Get the month.
	 */
	getMonth(date: Date): number {
		return date.getMonth();
	}
	/**
	 * Get the number of months in the year of the date.
	 */
	monthsInYear(_date: Date): number {
		return 12;
	}

	/**
	 * Get the Gregorian day as YYYY-MM-DD.
	 */
	getIsoDay(date: Date): string | null {
		if (Number.isNaN(date.getTime())) return null;
		return brnIsoDay(date.getFullYear(), date.getMonth() + 1, date.getDate());
	}

	supportedDates(): null {
		return null;
	}

	/**
	 * Get the day.
	 */
	getDay(date: Date): number {
		return date.getDay();
	}

	/**
	 * Get the date.
	 */
	getDate(date: Date): number {
		return date.getDate();
	}

	/**
	 * Get the hours.
	 */
	getHours(date: Date): number {
		return date.getHours();
	}

	/**
	 * Get the minutes.
	 */
	getMinutes(date: Date): number {
		return date.getMinutes();
	}

	/**
	 * Get the seconds.
	 */
	getSeconds(date: Date): number {
		return date.getSeconds();
	}

	/**
	 * Get the milliseconds.
	 */
	getMilliseconds(date: Date): number {
		return date.getMilliseconds();
	}

	/**
	 * Get the first day of the month.
	 */
	startOfMonth(date: Date): Date {
		return localDate(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
	}

	/**
	 * Get the last day of the month.
	 */
	endOfMonth(date: Date): Date {
		return localDate(date.getFullYear(), date.getMonth() + 1, 0, 0, 0, 0, 0);
	}

	/**
	 * Get the start of the day.
	 */
	startOfDay(date: Date): Date {
		return localDate(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
	}

	/**
	 * Get the end of the day.
	 */
	endOfDay(date: Date): Date {
		return localDate(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
	}

	/**
	 * Get the time.
	 */
	getTime(date: Date): number {
		return date.getTime();
	}
}

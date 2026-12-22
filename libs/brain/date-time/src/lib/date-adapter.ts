import { type ClassProvider, InjectionToken, type Type, inject } from '@angular/core';
import { BrnNativeDateAdapter } from './native-date-adapter';
import { BrnUtcDateAdapter } from './utc-date-adapter';

/**
 * An abstraction that can be used to create and modify date time objects
 * immutably regardless of the underlying implementation.
 */
export interface BrnDateAdapter<T> {
	/**
	 * Create a new date time object.
	 */
	create(values: BrnDateUnits): T;

	/**
	 * Create a new date with the current date and time.
	 */
	now(): T;

	/**
	 * Set the year of the date time object based on a duration.
	 */
	set(date: T, values: BrnDateUnits): T;

	/**
	 * Add a duration to the date time object.
	 */
	add(date: T, duration: BrnDuration): T;

	/**
	 * Subtract a duration from the date time object.
	 */
	subtract(date: T, duration: BrnDuration): T;

	/**
	 * Compare two date time objects.
	 */
	compare(a: T, b: T): number;

	/**
	 * Determine if two date time objects are equal.
	 */
	isEqual(a: T, b: T): boolean;

	/**
	 * Determine if a date time object is before another.
	 */
	isBefore(a: T, b: T): boolean;

	/**
	 * Determine if a date time object is after another.
	 */
	isAfter(a: T, b: T): boolean;

	/**
	 * Determine if two date objects are on the same day.
	 */
	isSameDay(a: T, b: T): boolean;

	/**
	 * Determine if two date objects are on the same month.
	 */
	isSameMonth(a: T, b: T): boolean;

	/**
	 * Determine if two date objects are on the same year.
	 */
	isSameYear(a: T, b: T): boolean;

	/**
	 * Get the year.
	 */
	getYear(date: T): number;

	/**
	 * Get the month.
	 */
	getMonth(date: T): number;

	/**
	 * Get the number of months in the year of the date. 12 when the adapter does not say it, so an adapter for a
	 * calendar with other years, such as the Hebrew or the Ethiopic one, needs it.
	 */
	monthsInYear?(date: T): number;

	/**
	 * Get the date.
	 */
	getDate(date: T): number;

	/**
	 * Get the day of the week.
	 *
	 * Returns a value between 0 and 6 where 0 is Sunday
	 */
	getDay(date: T): number;

	/**
	 * Get the hours.
	 */
	getHours(date: T): number;

	/**
	 * Get the minutes.
	 */
	getMinutes(date: T): number;

	/**
	 * Get the seconds.
	 */
	getSeconds(date: T): number;

	/**
	 * Get the milliseconds.
	 */
	getMilliseconds(date: T): number;

	/**
	 * Get the time in milliseconds since 1 January 1970 UTC, as Date.getTime does. NaN for an invalid date.
	 */
	getTime(date: T): number;

	/**
	 * Get the first day of the month.
	 */
	startOfMonth(date: T): T;

	/**
	 * Get the last day of the month.
	 */
	endOfMonth(date: T): T;

	/**
	 * Get the start of the day.
	 */
	startOfDay(date: T): T;

	/**
	 * Get the end of the day.
	 */
	endOfDay(date: T): T;

	/**
	 * Get the Gregorian day of the date as YYYY-MM-DD, whatever calendar the adapter counts in.
	 * Null for an invalid date. An adapter whose getYear, getMonth and getDate are Gregorian can leave it out.
	 * For any other adapter without it, a calendar or date picker with form inputs throws an error, and a date
	 * picker without them when a brnForm around it reads its values. An adapter that
	 * extends one of spartan inherits it, and has to override it when it reads the day in another time zone.
	 */
	getIsoDay?(date: T): string | null;

	/**
	 * Get the first and the last day the calendar supports, both included and at the start of the day.
	 * Null when the calendar has no limit, which is also taken when the adapter does not have this method. An
	 * adapter that reads its months from a table needs it.
	 *
	 * No method throws for a date outside, or for a step or a `set` that would end outside. A step of months or years, a
	 * `set` of a year, month or day, `startOfMonth` and `endOfMonth` count from the nearest supported day and give a
	 * supported day. A `set` of only a time keeps the day. The days and the time of a step are added after that and go on
	 * past the ends.
	 */
	supportedDates?(): BrnSupportedDates<T> | null;
}

export interface BrnSupportedDates<T> {
	/**
	 * The first supported day.
	 */
	readonly first: T;

	/**
	 * The last supported day.
	 */
	readonly last: T;
}

export interface BrnDateUnits {
	/**
	 * The year.
	 */
	year?: number;

	/**
	 * The month.
	 */
	month?: number;

	/**
	 * The day.
	 */
	day?: number;

	/**
	 * The hour.
	 */
	hour?: number;

	/**
	 * The minute.
	 */
	minute?: number;

	/**
	 * The second.
	 */
	second?: number;

	/**
	 * The millisecond.
	 */
	millisecond?: number;
}

export interface BrnDuration {
	/**
	 * The years.
	 */
	years?: number;

	/**
	 * The months.
	 */
	months?: number;

	/**
	 * The days.
	 */
	days?: number;

	/**
	 * The hours.
	 */
	hours?: number;

	/**
	 * The minutes.
	 */
	minutes?: number;

	/**
	 * The seconds.
	 */
	seconds?: number;

	/**
	 * The milliseconds.
	 */
	milliseconds?: number;
}

export const BrnDateAdapterToken = new InjectionToken<BrnDateAdapter<unknown>>('BrnDateAdapterToken');

/**
 * Inject the DateAdapter instance
 */
export function injectDateAdapter<T>(): BrnDateAdapter<T> {
	return (inject(BrnDateAdapterToken, { optional: true }) as BrnDateAdapter<T>) ?? new BrnNativeDateAdapter();
}

/**
 * Provide the DateAdapter instance
 */
export function provideDateAdapter<T>(adapter: Type<BrnDateAdapter<T>>): ClassProvider {
	return { provide: BrnDateAdapterToken, useClass: adapter };
}

/**
 * Provide the native date adapter
 */
export function provideNativeDateAdapter(): ClassProvider {
	return provideDateAdapter(BrnNativeDateAdapter);
}

/**
 * Provide the UTC date adapter
 */
export function provideUtcDateAdapter(): ClassProvider {
	return provideDateAdapter(BrnUtcDateAdapter);
}

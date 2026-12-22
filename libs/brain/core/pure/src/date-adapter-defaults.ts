import { brnIsoDay } from './iso-day';

const MONTHS_PER_GREGORIAN_YEAR = 12;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const YEARS_PER_CYCLE = 400;
const DAYS_PER_CYCLE = 146_097;
const FIRST_YEAR_OF_CYCLE = 2000;
const WIDEST_ZONE = 16 * HOUR;

export interface BrnDateParts<D> {
	getYear(date: D): number;
	getMonth(date: D): number;
	getDate(date: D): number;
	getTime(date: D): number;
	startOfDay(date: D): D;
	getIsoDay?(date: D): string | null;
}

export function brnMonthsInYear<D>(dates: { monthsInYear?(date: D): number }, date: D): number {
	return dates.monthsInYear?.(date) ?? MONTHS_PER_GREGORIAN_YEAR;
}

export function brnSupportedDates<Supported>(dates: { supportedDates?(): Supported | null }): Supported | null {
	return dates.supportedDates?.() ?? null;
}

function midnightInUtc(year: number, month: number, day: number): number {
	const inCycle = ((year % YEARS_PER_CYCLE) + YEARS_PER_CYCLE) % YEARS_PER_CYCLE;
	const cycles = (year - inCycle - FIRST_YEAR_OF_CYCLE) / YEARS_PER_CYCLE;
	return Date.UTC(FIRST_YEAR_OF_CYCLE + inCycle, month, day) + cycles * DAYS_PER_CYCLE * DAY;
}

export function brnGregorianIsoDay<D>(dates: BrnDateParts<D>, date: D): string | null {
	if (dates.getIsoDay !== undefined) return dates.getIsoDay(date);
	if (Number.isNaN(dates.getTime(date))) return null;
	const [year, month, day] = [dates.getYear(date), dates.getMonth(date), dates.getDate(date)];
	const isoDay = brnIsoDay(year, month + 1, day);
	const start = dates.getTime(dates.startOfDay(date));
	if (Math.abs(start - midnightInUtc(year, month, day)) <= WIDEST_ZONE) return isoDay;
	throw new Error(
		`The date adapter, or the one for the time zone or the one it wraps, has no getIsoDay, and its year, month and day (${isoDay}) are not the Gregorian day of its getTime (${start}). ` +
			'A calendar or date picker with form inputs needs that day, also without a name, and so does a brnForm with a date picker. ' +
			'Fix: add getIsoDay(date) to the adapter and return the Gregorian day as YYYY-MM-DD. ' +
			'If the adapter is Gregorian, return milliseconds since 1970 from its getTime.',
	);
}

export function brnRequireIsoDay<D>(dates: BrnDateParts<D> & { now(): D }): void {
	brnGregorianIsoDay(dates, dates.now());
}

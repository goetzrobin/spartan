export interface BrnCalendarDuration {
	readonly days?: number;
	readonly months?: number;
	readonly years?: number;
}

export interface BrnCalendarUnits {
	readonly year?: number;
	readonly month?: number;
	readonly day?: number;
}

export interface BrnCalendarSupportedDates<D> {
	readonly first: D;
	readonly last: D;
}

export interface BrnCalendarDates<D> {
	add(date: D, duration: BrnCalendarDuration): D;
	subtract(date: D, duration: BrnCalendarDuration): D;
	set(date: D, values: BrnCalendarUnits): D;
	compare(a: D, b: D): number;
	getYear(date: D): number;
	getMonth(date: D): number;
	monthsInYear(date: D): number;
	getDate(date: D): number;
	getDay(date: D): number;
	startOfMonth(date: D): D;
	endOfMonth(date: D): D;
	startOfDay(date: D): D;
	getIsoDay(date: D): string | null;
	supportedDates(): BrnCalendarSupportedDates<D> | null;
}

export const BRN_CALENDAR_DAYS_PER_WEEK = 7;

export function brnCalendarCompareDays<D>(dates: BrnCalendarDates<D>, a: D, b: D): number {
	return dates.compare(dates.startOfDay(a), dates.startOfDay(b));
}

export function brnCalendarSameDay<D>(dates: BrnCalendarDates<D>, a: D, b: D): boolean {
	return brnCalendarCompareDays(dates, a, b) === 0;
}

export function brnCalendarSupports<D>(dates: BrnCalendarDates<D>, date: D): boolean {
	const supported = dates.supportedDates();
	return (
		supported === null ||
		(brnCalendarCompareDays(dates, date, supported.first) >= 0 &&
			brnCalendarCompareDays(dates, date, supported.last) <= 0)
	);
}

export function brnCalendarSameMonth<D>(dates: BrnCalendarDates<D>, a: D, b: D): boolean {
	return dates.getYear(a) === dates.getYear(b) && dates.getMonth(a) === dates.getMonth(b);
}

export function brnCalendarMonthStart<D>(dates: BrnCalendarDates<D>, date: D): D {
	return dates.startOfDay(dates.startOfMonth(date));
}

export function brnCalendarMonthEnd<D>(dates: BrnCalendarDates<D>, date: D): D {
	return dates.startOfDay(dates.endOfMonth(date));
}

export function brnCalendarCompareMonths<D>(dates: BrnCalendarDates<D>, a: D, b: D): number {
	return dates.compare(brnCalendarMonthStart(dates, a), brnCalendarMonthStart(dates, b));
}

export function brnCalendarShiftDays<D>(dates: BrnCalendarDates<D>, date: D, days: number): D {
	const day = dates.startOfDay(date);
	return days < 0 ? dates.subtract(day, { days: -days }) : dates.add(day, { days });
}

export function brnCalendarShiftMonthStart<D>(dates: BrnCalendarDates<D>, date: D, months: number): D {
	const start = brnCalendarMonthStart(dates, date);
	return dates.startOfDay(months < 0 ? dates.subtract(start, { months: -months }) : dates.add(start, { months }));
}

export function brnCalendarShiftYearStart<D>(dates: BrnCalendarDates<D>, date: D, years: number): D {
	const start = brnCalendarMonthStart(dates, date);
	return dates.startOfDay(years < 0 ? dates.subtract(start, { years: -years }) : dates.add(start, { years }));
}

export function brnCalendarInYear<D>(dates: BrnCalendarDates<D>, date: D, year: number): D {
	return brnCalendarShiftYearStart(dates, date, year - dates.getYear(date));
}

export function brnCalendarDayInMonth<D>(dates: BrnCalendarDates<D>, month: D, day: number): D {
	const start = brnCalendarMonthStart(dates, month);
	const last = dates.getDate(dates.endOfMonth(start));
	return dates.startOfDay(dates.set(start, { day: Math.min(Math.max(day, 1), last) }));
}

export function brnCalendarShiftMonths<D>(dates: BrnCalendarDates<D>, date: D, months: number): D {
	return brnCalendarDayInMonth(dates, brnCalendarShiftMonthStart(dates, date, months), dates.getDate(date));
}

export function brnCalendarShiftYears<D>(dates: BrnCalendarDates<D>, date: D, years: number): D {
	return brnCalendarDayInMonth(dates, brnCalendarShiftYearStart(dates, date, years), dates.getDate(date));
}

export function brnCalendarWeekStart<D>(dates: BrnCalendarDates<D>, date: D, weekStartsOn: number): D {
	const offset = (BRN_CALENDAR_DAYS_PER_WEEK + dates.getDay(date) - weekStartsOn) % BRN_CALENDAR_DAYS_PER_WEEK;
	return brnCalendarShiftDays(dates, date, -offset);
}

export function brnCalendarWeekEnd<D>(dates: BrnCalendarDates<D>, date: D, weekStartsOn: number): D {
	return brnCalendarShiftDays(dates, brnCalendarWeekStart(dates, date, weekStartsOn), BRN_CALENDAR_DAYS_PER_WEEK - 1);
}

export function brnCalendarDayKey<D>(dates: BrnCalendarDates<D>, date: D): string {
	if (!brnCalendarSupports(dates, date)) return `beyond-${brnCalendarIsoDay(dates, date)}`;
	return `${dates.getYear(date)}-${dates.getMonth(date)}-${dates.getDate(date)}`;
}

export function brnCalendarIsoDay<D>(dates: BrnCalendarDates<D>, date: D | null): string {
	return date === null ? '' : (dates.getIsoDay(date) ?? '');
}

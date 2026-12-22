export interface BrnCalendarMonth {
	readonly year: number;
	readonly month: number;
}

export interface BrnCalendarDay extends BrnCalendarMonth {
	readonly day: number;
}

export interface BrnDayNumberRange {
	readonly first: number;
	readonly last: number;
}

export type BrnMissingDay = 'throws' | 'moves-to-nearest';

export interface BrnCalendarSystem {
	readonly name: string;
	readonly supportedDays: BrnDayNumberRange | null;
	readonly missingDay: BrnMissingDay;
	fromDayNumber(dayNumber: number): BrnCalendarDay;
	toDayNumber(date: BrnCalendarDay): number;
	monthsInYear(year: number): number;
	daysInMonth(year: number, month: number): number;
	shiftMonths(from: BrnCalendarMonth, months: number): BrnCalendarMonth;
	shiftYears(from: BrnCalendarMonth, years: number): BrnCalendarMonth;
}

export function brnShiftMonthsOfFixedYear(
	monthsPerYear: number,
	{ year, month }: BrnCalendarMonth,
	months: number,
): BrnCalendarMonth {
	const target = month + months;
	const years = Math.floor(target / monthsPerYear);
	return { year: year + years, month: target - years * monthsPerYear };
}

export function brnClampDay(system: BrnCalendarSystem, { year, month }: BrnCalendarMonth, day: number): BrnCalendarDay {
	return { year, month, day: Math.min(day, system.daysInMonth(year, month)) };
}

export function brnMissingMonthError(calendar: string, year: number, month: number, months: number): RangeError {
	return new RangeError(
		`Month ${month} does not exist in the ${calendar} year ${year}. Months count from 0 and this year has ${months}. Fix: pass a \`month\` from 0 to ${months - 1}.`,
	);
}

export function brnCheckWholeNumber(name: string, value: number): void {
	if (Number.isInteger(value)) return;
	throw new RangeError(
		`\`${name}\` is ${value}. A calendar counts in whole years, months and days. Fix: pass a whole number as \`${name}\`.`,
	);
}

function existingDay(system: BrnCalendarSystem, { year, month, day }: BrnCalendarDay): BrnCalendarDay {
	const months = system.monthsInYear(year);
	if (!Number.isInteger(month) || month < 0 || month >= months) {
		throw brnMissingMonthError(system.name, year, month, months);
	}
	const days = system.daysInMonth(year, month);
	if (!Number.isInteger(day) || day < 1 || day > days) {
		throw new RangeError(
			`Day ${day} does not exist in month ${month} of the ${system.name} year ${year}. This month has ${days} days. Fix: pass a \`day\` from 1 to ${days}.`,
		);
	}
	return { year, month, day };
}

function nearestDay(system: BrnCalendarSystem, { year, month, day }: BrnCalendarDay): BrnCalendarDay {
	const found = system.shiftMonths({ year, month: 0 }, month);
	return brnClampDay(system, found, Math.max(day, 1));
}

export function brnDayNumberOf(system: BrnCalendarSystem, date: BrnCalendarDay): number {
	switch (system.missingDay) {
		case 'throws': {
			return system.toDayNumber(existingDay(system, date));
		}
		case 'moves-to-nearest': {
			return system.toDayNumber(nearestDay(system, date));
		}
	}
}

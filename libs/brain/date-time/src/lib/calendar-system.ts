export interface BrnCalendarMonth {
	readonly year: number;
	readonly month: number;
}

export interface BrnCalendarDay extends BrnCalendarMonth {
	readonly day: number;
}

export interface BrnCalendarSystem {
	readonly name: string;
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

export function brnDayNumberOf(system: BrnCalendarSystem, { year, month, day }: BrnCalendarDay): number {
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
	return system.toDayNumber({ year, month, day });
}

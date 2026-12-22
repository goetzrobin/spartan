const LAST_YEAR_OF_FOUR_DIGITS = 9999;

function digits(value: number, length: number): string {
	return String(value).padStart(length, '0');
}

export function brnIsoDay(year: number, month: number, day: number): string {
	const sign = year < 0 ? '-' : '+';
	const shown = year < 0 || year > LAST_YEAR_OF_FOUR_DIGITS ? `${sign}${digits(Math.abs(year), 6)}` : digits(year, 4);
	return `${shown}-${digits(month, 2)}-${digits(day, 2)}`;
}

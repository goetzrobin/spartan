/** The numbering systems a calendar can print its numbers in. */
export type HlmCalendarNumerals =
	| 'latn'
	| 'arab'
	| 'arabext'
	| 'deva'
	| 'geez'
	| 'beng'
	| 'guru'
	| 'gujr'
	| 'orya'
	| 'tamldec'
	| 'telu'
	| 'knda'
	| 'mlym'
	| 'thai'
	| 'mymr'
	| 'khmr'
	| 'laoo'
	| 'tibt';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const TWO_DIGITS = 2;

/** Prints the digits of a number or a text in the numbering system. Not set: unchanged. */
export function hlmCalendarFormatNumber(value: number | string, numerals: HlmCalendarNumerals | undefined): string {
	const text = String(value);
	if (numerals === undefined) return text;
	const format = new Intl.NumberFormat('en-US', { numberingSystem: numerals, useGrouping: false });
	const digits = DIGITS.map((digit) => format.format(Number(digit)));
	return text.replace(/\d/g, (digit) => digits[Number(digit)] ?? digit);
}

/** The text of a week number: two digits, in the numbering system. */
export function hlmCalendarFormatWeekNumber(
	weekNumber: number,
	options: { readonly numerals: HlmCalendarNumerals | undefined } = { numerals: undefined },
): string {
	return hlmCalendarFormatNumber(String(weekNumber).padStart(TWO_DIGITS, '0'), options.numerals);
}

/** The accessible name of the week number of a row. */
export function hlmCalendarLabelWeekNumber(weekNumber: number): string {
	return `Week ${weekNumber}`;
}

/** The accessible name of the column of the week numbers. */
export function hlmCalendarLabelWeekNumberHeader(): string {
	return 'Week Number';
}

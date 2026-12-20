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

/** The ten digits of the numbering system. Not set: none, the digits stay as they are. */
export function hlmCalendarDigits(numerals: HlmCalendarNumerals | undefined): readonly string[] {
	if (numerals === undefined) return [];
	const format = new Intl.NumberFormat('en-US', { numberingSystem: numerals, useGrouping: false });
	return DIGITS.map((digit) => format.format(Number(digit)));
}

/** Replaces the Latin digits of a number or a text with the given ten digits. */
export function hlmCalendarWithDigits(value: number | string, digits: readonly string[]): string {
	return String(value).replace(/\d/g, (digit) => digits[Number(digit)] ?? digit);
}

/** Prints the digits of a number or a text in the numbering system. Not set: unchanged. */
export function hlmCalendarFormatNumber(value: number | string, numerals: HlmCalendarNumerals | undefined): string {
	return hlmCalendarWithDigits(value, hlmCalendarDigits(numerals));
}

/** The text of a week number: two digits, in the numbering system. */
export function hlmCalendarFormatWeekNumber(
	weekNumber: number,
	options: { readonly numerals: HlmCalendarNumerals | undefined } = { numerals: undefined },
	digits: readonly string[] = hlmCalendarDigits(options.numerals),
): string {
	return hlmCalendarWithDigits(String(weekNumber).padStart(TWO_DIGITS, '0'), digits);
}

/** The accessible name of the week number of a row. */
export function hlmCalendarLabelWeekNumber(weekNumber: number): string {
	return `Week ${weekNumber}`;
}

/** The accessible name of the column of the week numbers. */
export function hlmCalendarLabelWeekNumberHeader(): string {
	return 'Week Number';
}

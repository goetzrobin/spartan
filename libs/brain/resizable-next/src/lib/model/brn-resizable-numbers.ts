export const BRN_LAYOUT_FRACTION_DIGITS = 3;
export const BRN_LAYOUT_TOTAL = 100;
export const BRN_LAYOUT_TOTAL_TOLERANCE = 0.1;
export const BRN_NO_TOLERANCE = 0;

export type BrnLayoutOrder = -1 | 0 | 1;

export function brnFormatLayoutNumber(value: number): number {
	return parseFloat(value.toFixed(BRN_LAYOUT_FRACTION_DIGITS));
}

export function brnLayoutNumbersEqual(actual: number, expected: number, tolerance = BRN_NO_TOLERANCE): boolean {
	return Math.abs(brnFormatLayoutNumber(actual) - brnFormatLayoutNumber(expected)) <= tolerance;
}

export function brnCompareLayoutNumbers(actual: number, expected: number): BrnLayoutOrder {
	if (brnLayoutNumbersEqual(actual, expected)) return 0;
	return actual > expected ? 1 : -1;
}

export function brnArraysEqual(first: readonly number[], second: readonly number[]): boolean {
	return first.length === second.length && first.every((value, index) => value === second[index]);
}

export function brnObjectsEqual(first: object, second: object): boolean {
	const firstEntries = Object.entries(first);
	if (firstEntries.length !== Object.keys(second).length) return false;
	const other = new Map(Object.entries(second));
	return firstEntries.every(([key, value]) => other.has(key) && other.get(key) === value);
}

export function brnParsePixels(value: number | string | null): number | null {
	if (value === null) return null;
	if (typeof value === 'number') return value;
	return value.endsWith('px') ? parseFloat(value) : null;
}

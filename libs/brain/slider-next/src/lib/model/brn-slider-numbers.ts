export type BrnSliderNumericValue = number | readonly number[];

const FIXED_DIGITS = 12;

export function brnSliderClamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(value, max));
}

export function brnSliderFixed(value: number): number {
	return Number(value.toFixed(FIXED_DIGITS));
}

export function brnSliderDecimalPrecision(value: number): number {
	if (value === 0 || !Number.isFinite(value)) return 0;
	if (Math.abs(value) < 1) {
		const [mantissa = '', exponent = '0'] = value.toExponential().split('e-');
		return (mantissa.split('.')[1]?.length ?? 0) + Number.parseInt(exponent, 10);
	}
	return value.toString().split('.')[1]?.length ?? 0;
}

export function brnSliderRoundToStep(value: number, step: number, min: number): number {
	const nearest = Math.round((value - min) / step) * step + min;
	return Number(nearest.toFixed(Math.max(brnSliderDecimalPrecision(step), brnSliderDecimalPrecision(min))));
}

export function brnSliderAscending(a: number, b: number): number {
	return a - b;
}

export function brnSliderValuesOf(value: BrnSliderNumericValue | null, min: number, max: number): readonly number[] {
	if (value === null) return [min];
	if (typeof value === 'number') return [brnSliderClamp(value, min, max)];
	return value.map((entry) => brnSliderClamp(entry, min, max)).sort(brnSliderAscending);
}

export function brnSliderIsArray(value: BrnSliderNumericValue | null): value is readonly number[] {
	return value !== null && typeof value !== 'number';
}

export function brnSliderPercent(value: number, min: number, max: number): number {
	return ((value - min) * 100) / (max - min);
}

export function brnSliderKeepsDistance(value: BrnSliderNumericValue, step: number, minSteps: number): boolean {
	if (typeof value === 'number') return true;
	const distance = step * minSteps;
	return value.every((entry, index) => {
		const next = value[index + 1];
		return next === undefined || Math.abs(entry - next) >= distance;
	});
}

export function brnSliderValuesEqual(a: BrnSliderNumericValue | null, b: BrnSliderNumericValue | null): boolean {
	if (a === b) return true;
	if (a === null || b === null || typeof a === 'number' || typeof b === 'number') return false;
	return a.length === b.length && a.every((entry, index) => entry === b[index]);
}

export function brnSliderInputValue(
	input: number,
	index: number,
	min: number,
	max: number,
	array: boolean,
	values: readonly number[],
): BrnSliderNumericValue {
	const clamped = brnSliderClamp(input, min, max);
	if (!array) return clamped;
	const next = values.slice();
	next[index] = brnSliderClamp(clamped, values[index - 1] ?? -Infinity, values[index + 1] ?? Infinity);
	return next.sort(brnSliderAscending);
}

export function brnSliderStepped(
	value: number,
	increment: number,
	direction: number,
	min: number,
	max: number,
): number {
	const moved = value + increment * direction;
	const digits = Math.max(
		brnSliderDecimalPrecision(value),
		brnSliderDecimalPrecision(increment),
		brnSliderDecimalPrecision(min),
	);
	return brnSliderClamp(Number(moved.toFixed(digits)), min, max);
}

export function brnSliderParseValue(raw: unknown): BrnSliderNumericValue | null {
	if (raw === null || raw === undefined) return null;
	if (Array.isArray(raw)) return raw.map(Number);
	const value = Number(raw);
	return Number.isNaN(value) ? null : value;
}

export function brnSliderThumbIndex(position: number, values: readonly number[]): number {
	return position > 0 && values.length < 2 ? 0 : position;
}

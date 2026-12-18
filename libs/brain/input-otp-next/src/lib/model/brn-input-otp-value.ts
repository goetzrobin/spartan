export type BrnInputOtpValidationType = 'numeric' | 'alpha' | 'alphanumeric' | 'none';
export type BrnInputOtpInputMode = 'none' | 'text' | 'decimal' | 'numeric' | 'tel' | 'search' | 'email' | 'url';
export type BrnInputOtpNormalize = (value: string) => string;

export interface BrnInputOtpValidation {
	readonly slotPattern: string;
	readonly characterClass: string;
	readonly rejected: RegExp;
	readonly inputMode: BrnInputOtpInputMode;
}

export interface BrnInputOtpNormalized {
	readonly value: string;
	readonly rejected: boolean;
}

const VALIDATIONS: Readonly<Record<Exclude<BrnInputOtpValidationType, 'none'>, BrnInputOtpValidation>> = {
	numeric: { slotPattern: '\\d{1}', characterClass: '\\d', rejected: /[^\d]/g, inputMode: 'numeric' },
	alpha: { slotPattern: '[a-zA-Z]{1}', characterClass: '[a-zA-Z]', rejected: /[^a-zA-Z]/g, inputMode: 'text' },
	alphanumeric: {
		slotPattern: '[a-zA-Z0-9]{1}',
		characterClass: '[a-zA-Z0-9]',
		rejected: /[^a-zA-Z0-9]/g,
		inputMode: 'text',
	},
};

const WHITESPACE = /\s/g;

export function brnInputOtpValidation(type: BrnInputOtpValidationType): BrnInputOtpValidation | null {
	switch (type) {
		case 'none': {
			return null;
		}
		case 'numeric':
		case 'alpha':
		case 'alphanumeric': {
			return VALIDATIONS[type];
		}
	}
}

export function brnInputOtpRootPattern(type: BrnInputOtpValidationType, length: number): string | null {
	const validation = brnInputOtpValidation(type);
	return validation === null ? null : `${validation.characterClass}{${length}}`;
}

export function brnInputOtpStripWhitespace(value: string | null | undefined): string {
	return (value ?? '').replace(WHITESPACE, '');
}

function filtered(value: string, validation: BrnInputOtpValidation | null): string {
	return validation === null ? value : value.replace(validation.rejected, '');
}

export function brnInputOtpNormalizeDetailed(
	value: string | null | undefined,
	length: number,
	type: BrnInputOtpValidationType,
	normalize: BrnInputOtpNormalize | null,
): BrnInputOtpNormalized {
	const stripped = brnInputOtpStripWhitespace(value);
	const validation = brnInputOtpValidation(type);
	const valid = filtered(stripped, validation);
	const custom = normalize === null ? valid : normalize(valid);
	const result = normalize === null ? valid : filtered(custom, validation);
	const characters = Array.from(result);
	const max = length < 0 ? 0 : length;
	const rejected = stripped.length > valid.length || valid.length > custom.length || custom.length > result.length;
	return { value: characters.slice(0, max).join(''), rejected: rejected || characters.length > max };
}

export function brnInputOtpNormalize(
	value: string | null | undefined,
	length: number,
	type: BrnInputOtpValidationType,
	normalize: BrnInputOtpNormalize | null,
): string {
	return brnInputOtpNormalizeDetailed(value, length, type, normalize).value;
}

export function brnInputOtpReplace(
	current: string,
	index: number,
	next: string,
	length: number,
	type: BrnInputOtpValidationType,
	normalize: BrnInputOtpNormalize | null,
): string {
	const replacement = brnInputOtpNormalize(next, length, type, normalize);
	const prefix = current.slice(0, index);
	const suffix = current.slice(index + replacement.length);
	return brnInputOtpNormalize(`${prefix}${replacement}${suffix}`, length, type, normalize);
}

export function brnInputOtpRemove(current: string, index: number): string {
	if (index < 0 || index >= current.length) return current;
	return `${current.slice(0, index)}${current.slice(index + 1)}`;
}

export function brnInputOtpCharAt(value: string, index: number): string {
	return Array.from(value)[index] ?? '';
}

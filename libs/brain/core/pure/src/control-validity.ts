export type BrnControlValidity = 'none' | 'valid' | 'invalid';

export function brnControlValidity(valid: boolean | null, invalid: boolean): BrnControlValidity {
	if (invalid) return 'invalid';
	return valid === true ? 'valid' : 'none';
}

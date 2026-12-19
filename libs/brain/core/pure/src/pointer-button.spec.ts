import { describe, expect, it } from 'vitest';
import { brnIsPrimaryButton, brnPrimaryButtonHeld } from './pointer-button';

describe('brnIsPrimaryButton', () => {
	it('accepts the main button only', () => {
		expect(brnIsPrimaryButton(0)).toBe(true);
		expect(brnIsPrimaryButton(1)).toBe(false);
		expect(brnIsPrimaryButton(2)).toBe(false);
		expect(brnIsPrimaryButton(-1)).toBe(false);
	});
});

describe('brnPrimaryButtonHeld', () => {
	it('reads the primary button from the buttons bitmask of a pointer event', () => {
		expect([0, 1, 2, 3, 4, 5, 6].map(brnPrimaryButtonHeld)).toEqual([false, true, false, true, false, true, false]);
	});
});

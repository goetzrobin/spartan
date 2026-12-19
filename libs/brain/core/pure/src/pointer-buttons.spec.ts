import { describe, expect, it } from 'vitest';
import { brnPrimaryButtonHeld } from './pointer-buttons';

describe('brnPrimaryButtonHeld', () => {
	it('reads the primary button from the buttons bitmask of a pointer event', () => {
		expect([0, 1, 2, 3, 4, 5, 6].map(brnPrimaryButtonHeld)).toEqual([false, true, false, true, false, true, false]);
	});
});

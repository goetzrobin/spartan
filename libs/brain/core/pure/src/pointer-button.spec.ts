import { brnIsPrimaryButton } from './pointer-button';

describe('brnIsPrimaryButton', () => {
	it('accepts the main button only', () => {
		expect(brnIsPrimaryButton(0)).toBe(true);
		expect(brnIsPrimaryButton(1)).toBe(false);
		expect(brnIsPrimaryButton(2)).toBe(false);
		expect(brnIsPrimaryButton(-1)).toBe(false);
	});
});

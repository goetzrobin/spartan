import { isBright } from './is-bright';

describe('isBright', () => {
	it('should return true for white hex code [old-av-28]', () => {
		expect(isBright('#ffffff')).toBe(true);
	});

	it('should return false for black hex code [old-av-29]', () => {
		expect(isBright('#000000')).toBe(false);
	});

	it('should return true for a light hex code [old-av-30]', () => {
		expect(isBright('#e394bb')).toBe(true);
	});

	it('should return false for a dark hex code [old-av-31]', () => {
		expect(isBright('#485fa7')).toBe(false);
	});

	it('should support hex color shorthand, with our without hash & ignore capitalization [old-av-32]', () => {
		expect(isBright('ffffff')).toBe(true);
		expect(isBright('#fff')).toBe(true);
		expect(isBright('fff')).toBe(true);
		expect(isBright('#FFF')).toBe(true);
	});
});

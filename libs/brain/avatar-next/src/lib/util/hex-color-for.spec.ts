import { hexColorFor } from './hex-color-for';

describe('hexColorFor', () => {
	it('should return a text color of white and a pink-ish background for John Doe [old-av-18]', () => {
		const generated = hexColorFor('John Doe');
		expect(generated).toBe('#a55c80');
	});

	it('should return a text color of white and a blue-ish background for Jane Doe [old-av-19]', () => {
		const generated = hexColorFor('Jane Doe');
		expect(generated).toBe('#485fa7');
	});

	it('should return different colors for different names [old-av-20]', () => {
		expect(hexColorFor('Monica Gutmann')).not.toBe(hexColorFor('Brad Williamson'));
	});

	it('should return the same style when given the same name [old-av-21]', () => {
		const name = 'Monica Gutmann';
		expect(hexColorFor(name)).toBe(hexColorFor(name));
	});
});

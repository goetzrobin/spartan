import {
	brnInputOtpNormalize,
	brnInputOtpRemove,
	brnInputOtpReplace,
	brnInputOtpStripWhitespace,
} from './brn-input-otp-value';

describe('input otp value, Base UI otp utils', () => {
	it('removes whitespace from pasted values [otp-148]', () => {
		expect(brnInputOtpStripWhitespace(' 12 3\t4\n5 ')).toBe('12345');
	});

	it('returns an empty string when stripping nullish values [otp-149]', () => {
		expect(brnInputOtpStripWhitespace(null)).toBe('');
		expect(brnInputOtpStripWhitespace(undefined)).toBe('');
	});

	it('normalizes, filters, and clamps numeric values [otp-150]', () => {
		expect(brnInputOtpNormalize('1a 2b34c56', 4, 'numeric', null)).toBe('1234');
	});

	it('normalizes alphabetic values [otp-151]', () => {
		expect(brnInputOtpNormalize('1a 2b3C4', 6, 'alpha', null)).toBe('abC');
	});

	it('normalizes alphanumeric values [otp-152]', () => {
		expect(brnInputOtpNormalize('A1-B2 c3!', 6, 'alphanumeric', null)).toBe('A1B2c3');
	});

	it('returns an empty string for nullish input values [otp-153]', () => {
		expect(brnInputOtpNormalize(null, 6, 'numeric', null)).toBe('');
		expect(brnInputOtpNormalize(undefined, 6, 'alpha', null)).toBe('');
	});

	it('uses custom normalization when validationType is none [otp-154]', () => {
		const normalize = (value: string) => value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
		expect(brnInputOtpNormalize('ab-12 cd', 6, 'none', normalize)).toBe('AB12CD');
	});

	it('applies custom normalization after built-in validation [otp-155]', () => {
		const normalize = vi.fn((value: string) => value.toUpperCase());
		expect(brnInputOtpNormalize('ab-12 cd!', 6, 'alphanumeric', normalize)).toBe('AB12CD');
		expect(normalize).toHaveBeenCalledTimes(1);
		expect(normalize).toHaveBeenCalledWith('ab12cd');
	});

	it('filters custom normalization output through built-in validation [otp-156]', () => {
		expect(brnInputOtpNormalize('12', 6, 'numeric', (value) => `${value}AB`)).toBe('12');
	});

	it('clamps values after custom normalization [otp-157]', () => {
		expect(brnInputOtpNormalize('123456', 4, 'numeric', (value) => `${value}789`)).toBe('1234');
	});

	it('returns an empty string for negative lengths [otp-158]', () => {
		expect(brnInputOtpNormalize('1234', -1, 'none', null)).toBe('');
	});

	it('replaces values from the middle of the OTP [otp-159]', () => {
		expect(brnInputOtpReplace('123456', 2, '99', 6, 'numeric', null)).toBe('129956');
	});

	it('replaces values from the first slot [otp-160]', () => {
		expect(brnInputOtpReplace('123456', 0, '99', 6, 'numeric', null)).toBe('993456');
	});

	it('replaces values at the last slot [otp-161]', () => {
		expect(brnInputOtpReplace('123456', 5, '9', 6, 'numeric', null)).toBe('123459');
	});

	it('applies custom normalization when replacing OTP values [otp-162]', () => {
		expect(brnInputOtpReplace('123456', 2, 'ab', 6, 'alphanumeric', (value) => value.toUpperCase())).toBe('12AB56');
	});

	it('preserves suffix characters when custom normalization removes part of a middle replacement [otp-163]', () => {
		expect(brnInputOtpReplace('1303', 1, '29', 4, 'numeric', (value) => value.replace(/[^0-3]/g, ''))).toBe('1203');
	});

	it('removes a character from the first slot [otp-164]', () => {
		expect(brnInputOtpRemove('1234', 0)).toBe('234');
	});

	it('removes a character from the last slot [otp-165]', () => {
		expect(brnInputOtpRemove('1234', 3)).toBe('123');
	});

	it('leaves the value unchanged when removing an out-of-bounds index [otp-166]', () => {
		expect(brnInputOtpRemove('1234', 10)).toBe('1234');
	});
});

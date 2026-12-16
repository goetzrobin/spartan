import { brnBooleanOrTrue, brnOptionalBoolean } from './optional-boolean';

describe('brnOptionalBoolean', () => {
	it.each([
		{ value: undefined, result: undefined },
		{ value: null, result: undefined },
		{ value: false, result: false },
		{ value: 'false', result: false },
		{ value: true, result: true },
		{ value: '', result: true },
	])('reads $value as $result', ({ value, result }) => {
		expect(brnOptionalBoolean(value)).toBe(result);
	});
});

describe('brnBooleanOrTrue', () => {
	it.each([
		{ value: undefined, result: true },
		{ value: null, result: true },
		{ value: false, result: false },
		{ value: 'false', result: false },
		{ value: true, result: true },
		{ value: '', result: true },
	])('reads $value as $result', ({ value, result }) => {
		expect(brnBooleanOrTrue(value)).toBe(result);
	});
});

import {
	type BrnCalendarLimits,
	type BrnCalendarMode,
	brnCalendarSelectionOf,
	type BrnCalendarValue,
} from '@spartan-ng/brain/calendar-next';
import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { at, editFormat, parse } from './brn-date-picker-host.test';
import {
	brnDatePickerAllowed,
	brnDatePickerCompletes,
	brnDatePickerEmptyValue,
	brnDatePickerJoined,
	brnDatePickerParsed,
	brnDatePickerSeparatorClashes,
	brnRequireDatePickerSeparator,
} from './brn-date-picker-selection';

const june = (day: number): Date => at(2024, 6, day);
const limits: BrnCalendarLimits<Date> = {
	dates: new BrnNativeDateAdapter(),
	min: june(5),
	max: june(25),
	navStart: null,
	navEnd: null,
	supported: null,
	dateDisabled: { dayOfWeek: [0] },
	dateHidden: false,
};
const selection = (mode: BrnCalendarMode, value: BrnCalendarValue<Date>, min = 0, max: number | null = null) =>
	brnCalendarSelectionOf<Date>(
		{ mode, required: false, min, max, excludeDisabled: false, resetOnSelect: false },
		value,
	);
const range = (start: Date | null, end: Date | null) => ({ start, end });
const typed = (mode: BrnCalendarMode, text: string, separator: string) =>
	brnDatePickerParsed(limits, mode, text, parse, separator);
const parsed = (value: BrnCalendarValue<Date>) => ({ kind: 'parsed', value });
const invalid = { kind: 'invalid' };

describe('the text of the value of a date picker', () => {
	it.each([
		['single', null, ''],
		['single', june(15), '15/06/2024'],
		['multiple', [], ''],
		['multiple', [june(15), june(17)], '15/06/2024; 17/06/2024'],
		['range', range(null, null), ''],
		['range', range(june(15), null), '15/06/2024'],
		['range', range(june(15), june(20)), '15/06/2024; 20/06/2024'],
	] as const)('%s: joins the dates it has', (mode, value, text) => {
		expect(brnDatePickerJoined(selection(mode, value), editFormat, '; ')).toBe(text);
	});

	it.each([
		['single', null],
		['multiple', []],
		['range', null],
	] as const)('%s: has its own empty value', (mode, empty) => {
		expect(brnDatePickerEmptyValue(mode)).toEqual(empty);
	});
});

describe('a text typed for a date picker', () => {
	it('single: is one date, and never split', () => {
		expect(typed('single', '15/06/2024', '')).toEqual(parsed(june(15)));
		expect(typed('single', '15/06/2024, 17/06/2024', '')).toEqual(invalid);
		expect(typed('single', '', '')).toEqual({ kind: 'empty' });
	});

	it('multiple: is every date between the separators, each once', () => {
		expect(typed('multiple', '15/06/2024', ', ')).toEqual(parsed([june(15)]));
		expect(typed('multiple', '17/06/2024, 15/06/2024', ', ')).toEqual(parsed([june(17), june(15)]));
		expect(typed('multiple', '15/06/2024,17/06/2024', ', ')).toEqual(parsed([june(15), june(17)]));
		expect(typed('multiple', '15/06/2024, 15/06/2024', ', ')).toEqual(parsed([june(15)]));
		expect(typed('multiple', '', ', ')).toEqual({ kind: 'empty' });
	});

	it('multiple: takes stray spaces, also when spaces are the separator', () => {
		expect(typed('multiple', ' 15/06/2024 , 17/06/2024 ', ', ')).toEqual(parsed([june(15), june(17)]));
		expect(typed('multiple', ' 15/06/2024  17/06/2024 ', ' ')).toEqual(parsed([june(15), june(17)]));
		expect(typed('multiple', '15/06/2024 nope', ' ')).toEqual(invalid);
	});

	it('single: gives the text to the parse function as it was typed', () => {
		expect(typed('single', ' 15/06/2024', '')).toEqual(invalid);
	});

	it('multiple: is refused as a whole when one part is not a date', () => {
		expect(typed('multiple', '15/06/2024, nope', ', ')).toEqual(invalid);
		expect(typed('multiple', '15/06/2024, ', ', ')).toEqual(invalid);
	});

	it('range: is the range of one day, or of two dates in either order', () => {
		expect(typed('range', '15/06/2024', ' - ')).toEqual(parsed(range(june(15), june(15))));
		expect(typed('range', '15/06/2024 - 20/06/2024', ' - ')).toEqual(parsed(range(june(15), june(20))));
		expect(typed('range', '20/06/2024 - 15/06/2024', ' - ')).toEqual(parsed(range(june(15), june(20))));
	});

	it('range: is refused with three dates or with a part that is not a date', () => {
		expect(typed('range', '15/06/2024 - 16/06/2024 - 17/06/2024', ' - ')).toEqual(invalid);
		expect(typed('range', '15/06/2024 - nope', ' - ')).toEqual(invalid);
	});

	it('splits dates that have a dash of their own at the dash with spaces', () => {
		const iso = (text: string): Date | null => {
			const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
			return match === null ? null : at(Number(match[1]), Number(match[2]), Number(match[3]));
		};
		const value = brnDatePickerParsed(limits, 'range', '2024-06-15 - 2024-06-20', iso, ' - ');
		expect(value).toEqual(parsed(range(june(15), june(20))));
	});

	it('range: puts two times of one day in order', () => {
		const at18 = new Date(2024, 5, 15, 18);
		const at9 = new Date(2024, 5, 15, 9);
		const timed = (text: string): Date => (text === 'late' ? at18 : at9);
		const value = brnDatePickerParsed({ dates: limits.dates }, 'range', 'late - early', timed, ' - ');
		expect(value).toEqual(parsed(range(at9, at18)));
	});

	it('splits at a separator that is a word only where the word stands alone', () => {
		const april = (day: number): Date => at(2025, 4, day);
		const spanish = (text: string): Date | null => {
			const match = /^(\d+) de abril$/.exec(text);
			return match === null ? null : april(Number(match[1]));
		};
		const value = brnDatePickerParsed({ dates: limits.dates }, 'range', '5 de abril a 7 de abril', spanish, ' a ');
		expect(value).toEqual(parsed(range(april(5), april(7))));
		expect(brnDatePickerSeparatorClashes('range', '5 de abril', ' a ')).toBe(false);
	});

	it('splits at a word that ends in a vowel sign only where the word stands alone', () => {
		const apples = (text: string): Date | null => {
			const match = /^(\d+) सेब$/.exec(text);
			return match === null ? null : june(Number(match[1]));
		};
		const value = brnDatePickerParsed({ dates: limits.dates }, 'range', '5 सेब से 7 सेब', apples, ' से ');
		expect(value).toEqual(parsed(range(june(5), june(7))));
	});

	it('says what an empty separator and one inside a date do', () => {
		const check = (mode: BrnCalendarMode, text: string, separator: string) => () =>
			brnRequireDatePickerSeparator(mode, text, separator);
		expect(check('multiple', '15/06/2024', '')).toThrow(/editSeparator is empty\. .*Fix: /);
		expect(check('multiple', 'Jun 15,2024', ', ')).toThrow(/writes "Jun 15,2024", and .* splits at ","/);
		expect(check('multiple', '15/06/2024', ', ')).not.toThrow();
		expect(check('single', 'Jun 15, 2024', ', ')).not.toThrow();
	});

	it('cannot be split again when a date has the separator', () => {
		expect(brnDatePickerSeparatorClashes('single', 'Jun 15, 2024', ', ')).toBe(false);
		expect(brnDatePickerSeparatorClashes('multiple', 'Jun 15, 2024', ', ')).toBe(true);
		expect(brnDatePickerSeparatorClashes('multiple', '15/06/2024', ', ')).toBe(false);
		expect(brnDatePickerSeparatorClashes('range', '2024-06-15', ' - ')).toBe(false);
		expect(brnDatePickerSeparatorClashes('range', '2024-06-15', '-')).toBe(true);
		expect(brnDatePickerSeparatorClashes('range', '15/06/2024', '')).toBe(true);
	});
});

describe('the limits of a typed value', () => {
	it.each([
		['single', june(15), 0, null, true],
		['single', june(4), 0, null, false],
		['single', june(26), 0, null, false],
		['single', june(16), 0, null, false],
		['multiple', [june(15), june(17)], 2, 2, true],
		['multiple', [june(15), june(26)], 0, null, false],
		['multiple', [june(15)], 2, null, false],
		['multiple', [june(15), june(17), june(18)], 0, 2, false],
		['range', range(june(15), june(20)), 5, 5, true],
		['range', range(june(4), june(20)), 0, null, false],
		['range', range(june(15), june(26)), 0, null, false],
		['range', range(june(15), june(20)), 6, null, false],
		['range', range(june(15), june(20)), 0, 4, false],
	] as const)('%s: takes %s with a minimum of %s and a maximum of %s: %s', (mode, value, min, max, allowed) => {
		expect(brnDatePickerAllowed(limits, selection(mode, value, min, max))).toBe(allowed);
	});

	it('range: takes a hidden day between the ends, also with excludeDisabled, and refuses it as an end', () => {
		const rules = {
			mode: 'range',
			required: false,
			min: 0,
			max: null,
			excludeDisabled: true,
			resetOnSelect: false,
		} as const;
		const hidden = { ...limits, dateDisabled: false, dateHidden: june(17) };
		const allowed = (start: Date, end: Date): boolean =>
			brnDatePickerAllowed(hidden, brnCalendarSelectionOf<Date>(rules, range(start, end)));
		expect(allowed(june(15), june(20))).toBe(true);
		expect(allowed(june(17), june(20))).toBe(false);
	});

	it.each([
		[true, june(15), june(20), false],
		[true, june(17), june(20), true],
		[false, june(15), june(20), true],
	])(
		'range: with excludeDisabled %s takes %s to %s over a disabled day: %s',
		(excludeDisabled, start, end, allowed) => {
			const rules = {
				mode: 'range',
				required: false,
				min: 0,
				max: null,
				excludeDisabled,
				resetOnSelect: false,
			} as const;
			expect(brnDatePickerAllowed(limits, brnCalendarSelectionOf<Date>(rules, range(start, end)))).toBe(allowed);
		},
	);
});

describe('a pick that completes the value', () => {
	const completes = (
		mode: BrnCalendarMode,
		before: BrnCalendarValue<Date>,
		after: BrnCalendarValue<Date>,
		max: number | null = null,
	): boolean => brnDatePickerCompletes(limits, selection(mode, before, 0, max), selection(mode, after, 0, max));

	it('single: is every pick', () => {
		expect(completes('single', null, june(15))).toBe(true);
	});

	it('multiple: is the pick of the last date it can take', () => {
		expect(completes('multiple', [], [june(15)], 2)).toBe(false);
		expect(completes('multiple', [june(15)], [june(15), june(17)], 2)).toBe(true);
		expect(completes('multiple', [june(15), june(17)], [june(15)], 2)).toBe(false);
		expect(completes('multiple', [june(15)], [june(15), june(17)])).toBe(false);
		expect(completes('multiple', [june(15)], [june(17)], 1)).toBe(true);
	});

	it('multiple: is no press that takes a date away or keeps the dates, also when the list is full', () => {
		expect(completes('multiple', [june(15), june(17), june(18)], [june(15), june(17)], 2)).toBe(false);
		expect(completes('multiple', [june(15), june(17)], [june(15), june(17)], 2)).toBe(false);
	});

	it('range: is the pick that sets the end of a range with a start', () => {
		expect(completes('range', range(null, null), range(june(15), june(15)))).toBe(false);
		expect(completes('range', range(june(15), june(15)), range(june(15), june(20)))).toBe(true);
		expect(completes('range', range(june(15), june(15)), range(june(10), june(15)))).toBe(true);
		expect(completes('range', range(june(15), null), range(june(15), june(20)))).toBe(true);
		expect(completes('range', range(june(15), june(20)), range(june(15), june(18)))).toBe(true);
		expect(completes('range', range(june(15), june(20)), range(june(10), june(20)))).toBe(false);
		expect(completes('range', range(june(15), june(20)), range(june(17), null))).toBe(false);
		expect(completes('range', range(june(15), june(15)), range(null, null))).toBe(false);
	});
});

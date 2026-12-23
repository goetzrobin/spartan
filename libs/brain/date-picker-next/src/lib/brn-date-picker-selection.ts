import {
	BRN_CALENDAR_EMPTY_RANGE,
	brnCalendarCompareDays,
	type BrnCalendarLimits,
	type BrnCalendarMode,
	brnCalendarRangeOf,
	brnCalendarSameDay,
	type BrnCalendarSelection,
	brnCalendarShiftDays,
	brnCalendarUnavailable,
	type BrnCalendarValue,
} from '@spartan-ng/brain/calendar-next';
import type { BrnDatePickerParsed } from './model/brn-date-picker-text-model';

export type BrnDatePickerMode = Exclude<BrnCalendarMode, 'range'>;

export type BrnDatePickerSeparators = Readonly<Partial<Record<Exclude<BrnCalendarMode, 'single'>, string>>>;

export const BRN_DATE_PICKER_SEPARATORS: Required<BrnDatePickerSeparators> = { multiple: ', ', range: ' - ' };

export type BrnDatePickerDateText<D> = (date: D) => string;

export type BrnDatePickerDateParse<D> = (text: string) => D | null;

export function brnDatePickerSeparatorOf(mode: BrnCalendarMode, separators: BrnDatePickerSeparators): string {
	switch (mode) {
		case 'single': {
			return '';
		}
		case 'multiple':
		case 'range': {
			return separators[mode] ?? BRN_DATE_PICKER_SEPARATORS[mode];
		}
	}
}

export function brnDatePickerEmptyValue(mode: BrnCalendarMode): BrnCalendarValue<never> {
	switch (mode) {
		case 'single': {
			return null;
		}
		case 'multiple': {
			return [];
		}
		case 'range': {
			return BRN_CALENDAR_EMPTY_RANGE;
		}
	}
}

export function brnDatePickerDates<D>(selection: BrnCalendarSelection<D>): readonly D[] {
	switch (selection.mode) {
		case 'single': {
			return selection.value === null ? [] : [selection.value];
		}
		case 'multiple': {
			return selection.value;
		}
		case 'range': {
			const { start, end } = brnCalendarRangeOf(selection.value);
			return [start, end].filter((date) => date !== null);
		}
	}
}

export function brnDatePickerJoined<D>(
	selection: BrnCalendarSelection<D>,
	format: BrnDatePickerDateText<D>,
	separator: string,
): string {
	return brnDatePickerDates(selection)
		.map((date) => format(date))
		.join(separator);
}

function splitAt(separator: string): string {
	return separator.trimEnd() === '' ? separator : separator.trimEnd();
}

export function brnDatePickerSeparatorClashes(mode: BrnCalendarMode, text: string, separator: string): boolean {
	switch (mode) {
		case 'single': {
			return false;
		}
		case 'multiple':
		case 'range': {
			return separator === '' || text.includes(splitAt(separator));
		}
	}
}

export function brnRequireDatePickerSeparator(mode: BrnCalendarMode, text: string, separator: string): void {
	if (!brnDatePickerSeparatorClashes(mode, text, separator)) return;
	if (separator === '') {
		throw new Error(
			'BrnDatePicker: editSeparator is empty. The typed text could not be split into dates. ' +
				'Fix: set `editSeparator` to a text that a date never has.',
		);
	}
	throw new Error(
		`BrnDatePicker: editFormat writes "${text}", and the edit separator splits at "${splitAt(separator)}" inside it. ` +
			'The typed text could not be split into dates again. ' +
			'Fix: set `editSeparator` to a text that a date never has, or use another `editFormat`.',
	);
}

function textsOf(mode: BrnCalendarMode, text: string, separator: string): readonly string[] {
	switch (mode) {
		case 'single': {
			return [text];
		}
		case 'multiple':
		case 'range': {
			const parts = text
				.trim()
				.split(splitAt(separator))
				.map((part) => part.trim());
			return separator.trim() === '' ? parts.filter((part) => part !== '') : parts;
		}
	}
}

function parsedDates<D>(texts: readonly string[], parse: BrnDatePickerDateParse<D>): readonly D[] | null {
	const dates = texts.map((text) => parse(text)).filter((date) => date !== null);
	return dates.length === texts.length ? dates : null;
}

function valueOf<D>(
	limits: Pick<BrnCalendarLimits<D>, 'dates'>,
	mode: BrnCalendarMode,
	typed: readonly D[],
): BrnCalendarValue<D> {
	const { dates } = limits;
	const [first, second, ...others] = typed;
	if (first === undefined) return null;
	switch (mode) {
		case 'single': {
			return first;
		}
		case 'multiple': {
			return typed.filter(
				(date, index) => typed.findIndex((other) => brnCalendarSameDay(dates, other, date)) === index,
			);
		}
		case 'range': {
			if (others.length > 0) return null;
			if (second === undefined) return { start: first, end: first };
			return brnCalendarCompareDays(dates, second, first) < 0
				? { start: second, end: first }
				: { start: first, end: second };
		}
	}
}

export function brnDatePickerParsed<D>(
	limits: Pick<BrnCalendarLimits<D>, 'dates'>,
	mode: BrnCalendarMode,
	text: string,
	parse: BrnDatePickerDateParse<D>,
	separator: string,
): BrnDatePickerParsed<BrnCalendarValue<D>> {
	if (text === '') return { kind: 'empty' };
	const typed = parsedDates(textsOf(mode, text, separator), parse);
	const value = typed === null ? null : valueOf(limits, mode, typed);
	return value === null ? { kind: 'invalid' } : { kind: 'parsed', value };
}

export function brnDatePickerAllowed<D>(limits: BrnCalendarLimits<D>, selection: BrnCalendarSelection<D>): boolean {
	const typed = brnDatePickerDates(selection);
	if (typed.some((date) => brnCalendarUnavailable(limits, date))) return false;
	switch (selection.mode) {
		case 'single': {
			return true;
		}
		case 'multiple': {
			return typed.length >= selection.min && (selection.max === null || typed.length <= selection.max);
		}
		case 'range': {
			const { start, end } = brnCalendarRangeOf(selection.value);
			if (start === null || end === null) return true;
			const { dates } = limits;
			const long = selection.max === null ? null : brnCalendarShiftDays(dates, start, selection.max);
			const short = brnCalendarShiftDays(dates, start, selection.min);
			return (
				brnCalendarCompareDays(dates, end, short) >= 0 &&
				(long === null || brnCalendarCompareDays(dates, end, long) <= 0)
			);
		}
	}
}

export function brnDatePickerCompletes<D>(
	limits: Pick<BrnCalendarLimits<D>, 'dates'>,
	before: BrnCalendarSelection<D>,
	after: BrnCalendarSelection<D>,
): boolean {
	switch (after.mode) {
		case 'single': {
			return true;
		}
		case 'multiple': {
			if (before.mode !== 'multiple' || after.max === null || after.value.length < after.max) return false;
			return after.value.some((date) => !before.value.some((other) => brnCalendarSameDay(limits.dates, other, date)));
		}
		case 'range': {
			if (after.value.kind !== 'complete' || before.mode !== 'range') return false;
			switch (before.value.kind) {
				case 'empty': {
					return false;
				}
				case 'started': {
					return true;
				}
				case 'complete': {
					const { dates } = limits;
					const { start, end } = before.value;
					return brnCalendarSameDay(dates, start, end) || !brnCalendarSameDay(dates, end, after.value.end);
				}
			}
		}
	}
}

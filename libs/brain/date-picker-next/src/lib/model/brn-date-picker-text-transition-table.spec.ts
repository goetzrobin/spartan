import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { brnDatePickerText } from './brn-date-picker-text-derived';
import type { BrnDatePickerTextEvent, BrnDatePickerTextState } from './brn-date-picker-text-model';
import { nextBrnDatePickerText } from './brn-date-picker-text-steps';
import {
	BRN_DATE_PICKER_TEXT_COLUMNS,
	BRN_DATE_PICKER_TEXT_STARTS,
	type TextColumn,
	textContext,
	textOutcomeOf,
	type TextRow,
} from './brn-date-picker-text-table.test';

const table: Record<TextRow, Record<TextColumn, string>> = {
	showing: {
		'input-focused': 'focused | accepted |',
		'input-focused/read-only': 'focused | accepted |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'showing | ignored |',
		'input-edited/read-only': 'showing | ignored |',
		'input-pressed': 'showing | ignored |',
		'input-pressed/open-on-click': 'showing | accepted | open by input-press',
		'input-pressed/open-on-click-disabled': 'showing | ignored |',
		'input-pressed/open-on-click-read-only': 'showing | ignored |',
		'arrow-down-pressed': 'showing | accepted | prevent-default, open by list-navigation',
		'arrow-down-pressed/read-only': 'showing | ignored |',
		'enter-pressed': 'showing | accepted | prevent-default, close-popover',
		'enter-pressed/over-a-value': 'showing | accepted | prevent-default, close-popover',
		'enter-pressed/empty-over-a-value': 'showing | accepted | prevent-default, close-popover',
		'enter-pressed/invalid': 'showing | accepted | prevent-default, close-popover',
		'enter-pressed/invalid-over-a-value': 'showing | accepted | prevent-default, close-popover',
		'enter-pressed/out-of-range': 'showing | accepted | prevent-default, close-popover',
		'enter-pressed/out-of-range-accepted': 'showing | accepted | prevent-default, close-popover',
		'enter-pressed/read-only': 'showing | ignored |',
		'enter-pressed/disabled': 'showing | ignored |',
		'input-blurred': 'showing | ignored |',
		'input-blurred/over-a-value': 'showing | ignored |',
		'input-blurred/empty-over-a-value': 'showing | ignored |',
		'input-blurred/invalid': 'showing | ignored |',
		'input-blurred/invalid-over-a-value': 'showing | ignored |',
		'input-blurred/out-of-range': 'showing | ignored |',
		'input-blurred/out-of-range-accepted': 'showing | ignored |',
		'input-blurred/read-only': 'showing | ignored |',
		'input-blurred/disabled': 'showing | ignored |',
		'value-changed': 'showing | ignored |',
		'value-changed/cleared': 'showing | ignored |',
		'proposal-settled/taken': 'showing | ignored |',
		'proposal-settled/refused': 'showing | ignored |',
		'proposal-settled/refused-over-nothing': 'showing | ignored |',
		'owner-rendered/kept': 'showing | ignored |',
		'owner-rendered/cleared': 'showing | ignored |',
		'clear-pressed': 'showing | accepted | propose none by clear-press, focus-input',
		'clear-pressed/over-nothing': 'showing | accepted | focus-input',
		'clear-pressed/disabled': 'showing | ignored |',
		'clear-pressed/read-only': 'showing | ignored |',
		'date-picked': 'showing | accepted | propose picked july',
		'date-picked/none': 'showing | accepted | propose picked none',
		'date-picked/disabled': 'showing | ignored | refuse-pick',
		'date-picked/read-only': 'showing | ignored | refuse-pick',
		'pick-settled/taken': 'showing | accepted |',
		'pick-settled/taken-closing': 'showing | accepted | close-after-pick',
		'pick-settled/refused': 'showing | ignored |',
	},
	focused: {
		'input-focused': 'focused | ignored |',
		'input-focused/read-only': 'focused | ignored |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'focused | ignored |',
		'input-edited/read-only': 'focused | ignored |',
		'input-pressed': 'focused | ignored |',
		'input-pressed/open-on-click': 'focused | accepted | open by input-press',
		'input-pressed/open-on-click-disabled': 'focused | ignored |',
		'input-pressed/open-on-click-read-only': 'focused | ignored |',
		'arrow-down-pressed': 'focused | accepted | prevent-default, open by list-navigation',
		'arrow-down-pressed/read-only': 'focused | ignored |',
		'enter-pressed': 'focused | accepted | prevent-default, close-popover',
		'enter-pressed/over-a-value': 'focused | accepted | prevent-default, close-popover',
		'enter-pressed/empty-over-a-value': 'focused | accepted | prevent-default, close-popover',
		'enter-pressed/invalid': 'focused | accepted | prevent-default, close-popover',
		'enter-pressed/invalid-over-a-value': 'focused | accepted | prevent-default, close-popover',
		'enter-pressed/out-of-range': 'focused | accepted | prevent-default, close-popover',
		'enter-pressed/out-of-range-accepted': 'focused | accepted | prevent-default, close-popover',
		'enter-pressed/read-only': 'focused | ignored |',
		'enter-pressed/disabled': 'focused | ignored |',
		'input-blurred': 'showing | accepted |',
		'input-blurred/over-a-value': 'showing | accepted |',
		'input-blurred/empty-over-a-value': 'showing | accepted |',
		'input-blurred/invalid': 'showing | accepted |',
		'input-blurred/invalid-over-a-value': 'showing | accepted |',
		'input-blurred/out-of-range': 'showing | accepted |',
		'input-blurred/out-of-range-accepted': 'showing | accepted |',
		'input-blurred/read-only': 'showing | accepted |',
		'input-blurred/disabled': 'showing | accepted |',
		'value-changed': 'focused | ignored |',
		'value-changed/cleared': 'focused | ignored |',
		'proposal-settled/taken': 'focused | ignored |',
		'proposal-settled/refused': 'focused | ignored |',
		'proposal-settled/refused-over-nothing': 'focused | ignored |',
		'owner-rendered/kept': 'focused | ignored |',
		'owner-rendered/cleared': 'focused | ignored |',
		'clear-pressed': 'focused | accepted | propose none by clear-press, focus-input',
		'clear-pressed/over-nothing': 'focused | accepted | focus-input',
		'clear-pressed/disabled': 'focused | ignored |',
		'clear-pressed/read-only': 'focused | ignored |',
		'date-picked': 'focused | accepted | propose picked july',
		'date-picked/none': 'focused | accepted | propose picked none',
		'date-picked/disabled': 'focused | ignored | refuse-pick',
		'date-picked/read-only': 'focused | ignored | refuse-pick',
		'pick-settled/taken': 'focused | accepted |',
		'pick-settled/taken-closing': 'focused | accepted | close-after-pick',
		'pick-settled/refused': 'focused | ignored |',
	},
	editing: {
		'input-focused': 'editing "june" | ignored |',
		'input-focused/read-only': 'editing "june" | ignored |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'editing "june" | ignored |',
		'input-edited/read-only': 'editing "june" | ignored |',
		'input-pressed': 'editing "june" | ignored |',
		'input-pressed/open-on-click': 'editing "june" | accepted | open by input-press',
		'input-pressed/open-on-click-disabled': 'editing "june" | ignored |',
		'input-pressed/open-on-click-read-only': 'editing "june" | ignored |',
		'arrow-down-pressed': 'editing "june" | accepted | prevent-default, open by list-navigation',
		'arrow-down-pressed/read-only': 'editing "june" | ignored |',
		'enter-pressed': 'focused | accepted | propose june by input-change, prevent-default, close-popover',
		'enter-pressed/over-a-value': 'focused | accepted | propose june by input-change, prevent-default, close-popover',
		'enter-pressed/empty-over-a-value':
			'focused | accepted | propose none by input-change, prevent-default, close-popover',
		'enter-pressed/invalid': 'editing "june" | accepted | prevent-default, close-popover',
		'enter-pressed/invalid-over-a-value':
			'editing "june" | accepted | propose none by input-change, prevent-default, close-popover',
		'enter-pressed/out-of-range': 'editing "june" | accepted | prevent-default, close-popover',
		'enter-pressed/out-of-range-accepted':
			'focused | accepted | propose june by input-change, prevent-default, close-popover',
		'enter-pressed/read-only': 'editing "june" | ignored |',
		'enter-pressed/disabled': 'editing "june" | ignored |',
		'input-blurred': 'showing | accepted | propose june by input-change',
		'input-blurred/over-a-value': 'showing | accepted | propose june by input-change',
		'input-blurred/empty-over-a-value': 'showing | accepted | propose none by input-change',
		'input-blurred/invalid': 'rejected "june" | accepted |',
		'input-blurred/invalid-over-a-value': 'clearing "june" | accepted | propose none by input-change',
		'input-blurred/out-of-range': 'rejected "june" | accepted |',
		'input-blurred/out-of-range-accepted': 'showing | accepted | propose june by input-change',
		'input-blurred/read-only': 'showing | accepted |',
		'input-blurred/disabled': 'showing | accepted |',
		'value-changed': 'focused | accepted |',
		'value-changed/cleared': 'editing "june" | ignored |',
		'proposal-settled/taken': 'editing "june" | ignored |',
		'proposal-settled/refused': 'editing "june" | ignored |',
		'proposal-settled/refused-over-nothing': 'editing "june" | ignored |',
		'owner-rendered/kept': 'editing "june" | ignored |',
		'owner-rendered/cleared': 'editing "june" | ignored |',
		'clear-pressed': 'focused | accepted | propose none by clear-press, focus-input',
		'clear-pressed/over-nothing': 'focused | accepted | focus-input',
		'clear-pressed/disabled': 'editing "june" | ignored |',
		'clear-pressed/read-only': 'editing "june" | ignored |',
		'date-picked': 'editing "june" | accepted | propose picked july',
		'date-picked/none': 'editing "june" | accepted | propose picked none',
		'date-picked/disabled': 'editing "june" | ignored | refuse-pick',
		'date-picked/read-only': 'editing "june" | ignored | refuse-pick',
		'pick-settled/taken': 'focused | accepted |',
		'pick-settled/taken-closing': 'focused | accepted | close-after-pick',
		'pick-settled/refused': 'editing "june" | ignored |',
	},
	clearing: {
		'input-focused': 'editing "nope" | accepted |',
		'input-focused/read-only': 'clearing "nope" | ignored |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'clearing "nope" | ignored |',
		'input-edited/read-only': 'clearing "nope" | ignored |',
		'input-pressed': 'clearing "nope" | ignored |',
		'input-pressed/open-on-click': 'clearing "nope" | accepted | open by input-press',
		'input-pressed/open-on-click-disabled': 'clearing "nope" | ignored |',
		'input-pressed/open-on-click-read-only': 'clearing "nope" | ignored |',
		'arrow-down-pressed': 'clearing "nope" | accepted | prevent-default, open by list-navigation',
		'arrow-down-pressed/read-only': 'clearing "nope" | ignored |',
		'enter-pressed': 'clearing "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/over-a-value': 'clearing "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/empty-over-a-value': 'clearing "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/invalid': 'clearing "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/invalid-over-a-value': 'clearing "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/out-of-range': 'clearing "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/out-of-range-accepted': 'clearing "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/read-only': 'clearing "nope" | ignored |',
		'enter-pressed/disabled': 'clearing "nope" | ignored |',
		'input-blurred': 'clearing "nope" | ignored |',
		'input-blurred/over-a-value': 'clearing "nope" | ignored |',
		'input-blurred/empty-over-a-value': 'clearing "nope" | ignored |',
		'input-blurred/invalid': 'clearing "nope" | ignored |',
		'input-blurred/invalid-over-a-value': 'clearing "nope" | ignored |',
		'input-blurred/out-of-range': 'clearing "nope" | ignored |',
		'input-blurred/out-of-range-accepted': 'clearing "nope" | ignored |',
		'input-blurred/read-only': 'clearing "nope" | ignored |',
		'input-blurred/disabled': 'clearing "nope" | ignored |',
		'value-changed': 'showing | accepted |',
		'value-changed/cleared': 'rejected "nope" | accepted |',
		'proposal-settled/taken': 'awaiting-owner "nope" | accepted | await-owner',
		'proposal-settled/refused': 'showing | accepted |',
		'proposal-settled/refused-over-nothing': 'rejected "nope" | accepted |',
		'owner-rendered/kept': 'clearing "nope" | ignored |',
		'owner-rendered/cleared': 'clearing "nope" | ignored |',
		'clear-pressed': 'showing | accepted | propose none by clear-press, focus-input',
		'clear-pressed/over-nothing': 'showing | accepted | focus-input',
		'clear-pressed/disabled': 'clearing "nope" | ignored |',
		'clear-pressed/read-only': 'clearing "nope" | ignored |',
		'date-picked': 'clearing "nope" | accepted | propose picked july',
		'date-picked/none': 'clearing "nope" | accepted | propose picked none',
		'date-picked/disabled': 'clearing "nope" | ignored | refuse-pick',
		'date-picked/read-only': 'clearing "nope" | ignored | refuse-pick',
		'pick-settled/taken': 'showing | accepted |',
		'pick-settled/taken-closing': 'showing | accepted | close-after-pick',
		'pick-settled/refused': 'clearing "nope" | ignored |',
	},
	'awaiting-owner': {
		'input-focused': 'editing "nope" | accepted |',
		'input-focused/read-only': 'awaiting-owner "nope" | ignored |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'awaiting-owner "nope" | ignored |',
		'input-edited/read-only': 'awaiting-owner "nope" | ignored |',
		'input-pressed': 'awaiting-owner "nope" | ignored |',
		'input-pressed/open-on-click': 'awaiting-owner "nope" | accepted | open by input-press',
		'input-pressed/open-on-click-disabled': 'awaiting-owner "nope" | ignored |',
		'input-pressed/open-on-click-read-only': 'awaiting-owner "nope" | ignored |',
		'arrow-down-pressed': 'awaiting-owner "nope" | accepted | prevent-default, open by list-navigation',
		'arrow-down-pressed/read-only': 'awaiting-owner "nope" | ignored |',
		'enter-pressed': 'awaiting-owner "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/over-a-value': 'awaiting-owner "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/empty-over-a-value': 'awaiting-owner "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/invalid': 'awaiting-owner "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/invalid-over-a-value': 'awaiting-owner "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/out-of-range': 'awaiting-owner "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/out-of-range-accepted': 'awaiting-owner "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/read-only': 'awaiting-owner "nope" | ignored |',
		'enter-pressed/disabled': 'awaiting-owner "nope" | ignored |',
		'input-blurred': 'awaiting-owner "nope" | ignored |',
		'input-blurred/over-a-value': 'awaiting-owner "nope" | ignored |',
		'input-blurred/empty-over-a-value': 'awaiting-owner "nope" | ignored |',
		'input-blurred/invalid': 'awaiting-owner "nope" | ignored |',
		'input-blurred/invalid-over-a-value': 'awaiting-owner "nope" | ignored |',
		'input-blurred/out-of-range': 'awaiting-owner "nope" | ignored |',
		'input-blurred/out-of-range-accepted': 'awaiting-owner "nope" | ignored |',
		'input-blurred/read-only': 'awaiting-owner "nope" | ignored |',
		'input-blurred/disabled': 'awaiting-owner "nope" | ignored |',
		'value-changed': 'showing | accepted |',
		'value-changed/cleared': 'rejected "nope" | accepted |',
		'proposal-settled/taken': 'awaiting-owner "nope" | ignored |',
		'proposal-settled/refused': 'awaiting-owner "nope" | ignored |',
		'proposal-settled/refused-over-nothing': 'awaiting-owner "nope" | ignored |',
		'owner-rendered/kept': 'showing | accepted |',
		'owner-rendered/cleared': 'rejected "nope" | accepted |',
		'clear-pressed': 'showing | accepted | propose none by clear-press, focus-input',
		'clear-pressed/over-nothing': 'showing | accepted | focus-input',
		'clear-pressed/disabled': 'awaiting-owner "nope" | ignored |',
		'clear-pressed/read-only': 'awaiting-owner "nope" | ignored |',
		'date-picked': 'awaiting-owner "nope" | accepted | propose picked july',
		'date-picked/none': 'awaiting-owner "nope" | accepted | propose picked none',
		'date-picked/disabled': 'awaiting-owner "nope" | ignored | refuse-pick',
		'date-picked/read-only': 'awaiting-owner "nope" | ignored | refuse-pick',
		'pick-settled/taken': 'showing | accepted |',
		'pick-settled/taken-closing': 'showing | accepted | close-after-pick',
		'pick-settled/refused': 'awaiting-owner "nope" | ignored |',
	},
	rejected: {
		'input-focused': 'editing "nope" | accepted |',
		'input-focused/read-only': 'rejected "nope" | ignored |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'rejected "nope" | ignored |',
		'input-edited/read-only': 'rejected "nope" | ignored |',
		'input-pressed': 'rejected "nope" | ignored |',
		'input-pressed/open-on-click': 'rejected "nope" | accepted | open by input-press',
		'input-pressed/open-on-click-disabled': 'rejected "nope" | ignored |',
		'input-pressed/open-on-click-read-only': 'rejected "nope" | ignored |',
		'arrow-down-pressed': 'rejected "nope" | accepted | prevent-default, open by list-navigation',
		'arrow-down-pressed/read-only': 'rejected "nope" | ignored |',
		'enter-pressed': 'rejected "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/over-a-value': 'rejected "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/empty-over-a-value': 'rejected "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/invalid': 'rejected "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/invalid-over-a-value': 'rejected "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/out-of-range': 'rejected "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/out-of-range-accepted': 'rejected "nope" | accepted | prevent-default, close-popover',
		'enter-pressed/read-only': 'rejected "nope" | ignored |',
		'enter-pressed/disabled': 'rejected "nope" | ignored |',
		'input-blurred': 'rejected "nope" | ignored |',
		'input-blurred/over-a-value': 'rejected "nope" | ignored |',
		'input-blurred/empty-over-a-value': 'rejected "nope" | ignored |',
		'input-blurred/invalid': 'rejected "nope" | ignored |',
		'input-blurred/invalid-over-a-value': 'rejected "nope" | ignored |',
		'input-blurred/out-of-range': 'rejected "nope" | ignored |',
		'input-blurred/out-of-range-accepted': 'rejected "nope" | ignored |',
		'input-blurred/read-only': 'rejected "nope" | ignored |',
		'input-blurred/disabled': 'rejected "nope" | ignored |',
		'value-changed': 'showing | accepted |',
		'value-changed/cleared': 'rejected "nope" | ignored |',
		'proposal-settled/taken': 'rejected "nope" | ignored |',
		'proposal-settled/refused': 'rejected "nope" | ignored |',
		'proposal-settled/refused-over-nothing': 'rejected "nope" | ignored |',
		'owner-rendered/kept': 'rejected "nope" | ignored |',
		'owner-rendered/cleared': 'rejected "nope" | ignored |',
		'clear-pressed': 'showing | accepted | propose none by clear-press, focus-input',
		'clear-pressed/over-nothing': 'showing | accepted | focus-input',
		'clear-pressed/disabled': 'rejected "nope" | ignored |',
		'clear-pressed/read-only': 'rejected "nope" | ignored |',
		'date-picked': 'rejected "nope" | accepted | propose picked july',
		'date-picked/none': 'rejected "nope" | accepted | propose picked none',
		'date-picked/disabled': 'rejected "nope" | ignored | refuse-pick',
		'date-picked/read-only': 'rejected "nope" | ignored | refuse-pick',
		'pick-settled/taken': 'showing | accepted |',
		'pick-settled/taken-closing': 'showing | accepted | close-after-pick',
		'pick-settled/refused': 'rejected "nope" | ignored |',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.search(new RegExp(`export type ${union}\\b`));
	if (start === -1) throw new Error(`${union} is not declared in brn-date-picker-text-model.ts`);
	const block = source.slice(start, source.indexOf('\n\n', start));
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

const typeOf = (column: string): string => column.split('/')[0] ?? column;

describe('date picker text transition table', () => {
	for (const row of Object.keys(table) as TextRow[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as TextColumn[]) {
				test(column, () => {
					expect(textOutcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	it('has a row for every state kind and a column for every event type', async () => {
		const source = await commands.readFile('date-picker-next/src/lib/model/brn-date-picker-text-model.ts');
		expect(Object.keys(table).sort()).toEqual(declared(source, 'BrnDatePickerTextState', 'kind'));
		expect(Object.entries(BRN_DATE_PICKER_TEXT_STARTS).map(([row, state]) => [row, state.kind])).toEqual(
			Object.keys(table).map((row) => [row, row]),
		);
		expect([...new Set(Object.keys(BRN_DATE_PICKER_TEXT_COLUMNS).map(typeOf))].sort()).toEqual(
			declared(source, 'BrnDatePickerTextEvent', 'type'),
		);
		for (const row of Object.keys(table) as TextRow[]) {
			expect(Object.keys(table[row])).toEqual(Object.keys(BRN_DATE_PICKER_TEXT_COLUMNS));
		}
	});
});

type Seen = readonly [event: BrnDatePickerTextEvent<string, string>, value: string | null];

function after(...seen: readonly Seen[]): string {
	const state = seen.reduce<BrnDatePickerTextState>(
		(current, [event, value]) => nextBrnDatePickerText(current, event, textContext({ value })).state,
		{ kind: 'showing' },
	);
	return brnDatePickerText(state, textContext({ value: seen.at(-1)?.[1] ?? null }));
}

const focus = { type: 'input-focused' } as const;
const type = (text: string) => ({ type: 'input-edited', text }) as const;
const enter = { type: 'enter-pressed', cause: 'enter' } as const;
const blur = { type: 'input-blurred', cause: 'blur' } as const;
const changed = { type: 'value-changed' } as const;
const refusal = { type: 'proposal-settled', taken: false } as const;
const taken = { type: 'proposal-settled', taken: true } as const;
const rendered = { type: 'owner-rendered' } as const;

describe('the text of the date picker field', () => {
	it('is the display format of the value, and the edit format while the field is focused', () => {
		expect(after([changed, 'may'])).toBe('display may');
		expect(after([focus, 'may'])).toBe('edit may');
		expect(after([focus, 'may'], [blur, 'may'])).toBe('display may');
		expect(after([focus, null])).toBe('');
	});

	it('keeps the edit format after Enter and shows the display format after the blur that follows', () => {
		expect(after([focus, null], [type('june'), null], [enter, null], [changed, 'june'])).toBe('edit june');
		expect(after([focus, null], [type('june'), null], [enter, null], [changed, 'june'], [blur, 'june'])).toBe(
			'display june',
		);
	});

	it('keeps a text that is not a date when the value is emptied for it', () => {
		expect(after([focus, 'may'], [type('nope'), 'may'], [blur, 'may'], [changed, null])).toBe('nope');
		expect(after([focus, null], [type('nope'), null], [blur, null])).toBe('nope');
	});

	it('shows the kept value when the owner refuses to empty it', () => {
		expect(after([focus, 'may'], [type('nope'), 'may'], [blur, 'may'], [refusal, 'may'])).toBe('display may');
	});

	it('shows the kept value when the owner takes note of the clear and keeps its value', () => {
		const left: readonly Seen[] = [
			[focus, 'may'],
			[type('nope'), 'may'],
			[blur, 'may'],
		];
		expect(after(...left)).toBe('nope');
		expect(after(...left, [taken, 'may'])).toBe('nope');
		expect(after(...left, [taken, 'may'], [rendered, 'may'])).toBe('display may');
	});

	it('keeps the text when the owner writes the clear back after it was settled, before or after the next render', () => {
		const left: readonly Seen[] = [
			[focus, 'may'],
			[type('nope'), 'may'],
			[blur, 'may'],
			[taken, 'may'],
		];
		expect(after(...left, [changed, null], [rendered, null])).toBe('nope');
		expect(after(...left, [rendered, null], [changed, null])).toBe('nope');
	});

	it('leaves the text to be corrected when Enter is refused', () => {
		expect(after([focus, 'may'], [type('nope'), 'may'], [enter, 'may'], [refusal, 'may'])).toBe('nope');
	});

	it('does not bring a rejected or replaced text back when the value changes back', () => {
		const rejected: readonly Seen[] = [
			[focus, null],
			[type('nope'), null],
			[blur, null],
		];
		expect(after(...rejected, [changed, 'june'], [changed, null])).toBe('');
		const editing: readonly Seen[] = [
			[focus, 'may'],
			[type('nope'), 'may'],
		];
		expect(after(...editing, [changed, 'june'], [changed, 'may'])).toBe('edit may');
	});

	it('keeps a rejected text while a read-only field is visited', () => {
		const locked = textContext({ readOnly: true });
		const rejected: BrnDatePickerTextState = { kind: 'rejected', text: 'nope' };
		const visited = nextBrnDatePickerText(rejected, focus, locked).state;
		expect(brnDatePickerText(nextBrnDatePickerText(visited, blur, locked).state, locked)).toBe('nope');
	});
});

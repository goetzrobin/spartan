import { describe, expect, it } from 'vitest';
import { brnComboboxHighlighted } from './brn-combobox-derived';
import { columns } from './brn-combobox-table-columns.test';
import { type Event, after, listed, multiple, opened, single } from './brn-combobox-table-fixture.test';

const AUTO = { autoHighlight: 'when-filtered' } as const;
const ALWAYS = { autoHighlight: 'always' } as const;
const OPENED: Event = { type: 'popup-opened', modality: 'pointer', by: 'program' };
const ARROW: Event = columns['key-pressed'].event;

function typed(value: string): Event {
	return { type: 'input-edited', value, typed: true, composing: false, cause: 'input' };
}

function echo(value: string): Event {
	return { type: 'input-value-input-changed', value };
}

function hovered(key: string): Event {
	return { type: 'item-hovered', key, pointerType: 'mouse', moved: true };
}

describe('combobox highlight that typing asks for', () => {
	it('is not asked for by a text typed while autoHighlight is off', () => {
		const state = after(opened(single(null)), [typed('an')]);
		expect(brnComboboxHighlighted(after(state, [{ type: 'auto-highlight-changed' }], AUTO))).toBeNull();
	});

	it('is not asked for by a composition that has not ended', () => {
		const composing: Event = { type: 'input-edited', value: 'a', typed: true, composing: true, cause: 'input' };
		const state = after(opened(single(null), AUTO), [echo('a'), composing], AUTO);
		expect(brnComboboxHighlighted(state)).toBeNull();
		const ended: Event = { type: 'composition-ended', value: 'a', cause: 'input' };
		expect(brnComboboxHighlighted(after(state, [ended], AUTO))).toBe('a');
	});

	it('ends when the pointer takes the highlight, so nothing is highlighted after the pointer left', () => {
		const state = after(opened(single(null), AUTO), [typed('a')], AUTO);
		expect(brnComboboxHighlighted(state)).toBe('a');
		const left: Event = { type: 'items-left', pointerType: 'mouse', to: 'outside' };
		expect(brnComboboxHighlighted(after(state, [hovered('b'), left], AUTO))).toBeNull();
		const always = after(opened(single(null), ALWAYS), [typed('a'), hovered('b'), left], ALWAYS);
		expect(brnComboboxHighlighted(always)).toBe('a');
	});

	it('wins over the selected item when the typed text opens the list', () => {
		const state = after(listed(single('Cherry')), [typed('e'), OPENED], AUTO);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});

	it.each(['own', 'given'] as const)('highlights nothing when an arrow key opens a typed %s text', (kind) => {
		const own = after(listed(single(null)), [typed('an'), { type: 'open-refused' }, ARROW, OPENED], AUTO);
		const before = { ...AUTO, inputValue: { kind: 'given', value: '' } } as const;
		const given = { ...AUTO, inputValue: { kind: 'given', value: 'an' } } as const;
		const asked = after(listed(single(null)), [typed('an'), { type: 'open-refused' }], before);
		const answered = after(asked, [echo('an'), ARROW, OPENED], given);
		expect(brnComboboxHighlighted(kind === 'own' ? own : answered)).toBeNull();
	});

	it('highlights nothing when an arrow key reopens a typed text while the popup closes', () => {
		const closing = after(opened(single(null), AUTO), [typed('an'), { type: 'popup-closed' }], AUTO);
		expect(brnComboboxHighlighted(after(closing, [ARROW, OPENED], AUTO))).toBeNull();
	});

	it('highlights the first item for always when the text is cleared and the selected item is not listed', () => {
		const state = after(opened(multiple('Missing'), ALWAYS), [typed('an'), typed('')], ALWAYS);
		expect(brnComboboxHighlighted(state)).toBe('a');
		const filtered = after(opened(multiple('Missing'), AUTO), [typed('an'), typed('')], AUTO);
		expect(brnComboboxHighlighted(filtered)).toBeNull();
	});
});

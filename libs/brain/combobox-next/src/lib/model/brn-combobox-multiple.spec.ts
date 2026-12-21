import { describe, expect, it } from 'vitest';
import { brnComboboxHighlighted } from './brn-combobox-derived';
import {
	after,
	describeCommand,
	type Event,
	IN_POPUP,
	multiple,
	opened,
	step,
} from './brn-combobox-table-fixture.test';

const typedA: Event = { type: 'input-value-changed', value: 'a', reason: 'input-change', typed: true };
const hoverC: Event = { type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true };

describe('combobox multiple selection', () => {
	it('clears the typed filter when the close starts and keeps it as the close query until the popup is hidden', () => {
		const typing = after(opened(multiple('Banana')), [typedA]);
		const closed = step(typing, { type: 'popup-closed' });
		expect(closed.commands.map(describeCommand)).toEqual(['input "" input-clear']);
		expect(closed.state.kind === 'closing' ? closed.state.closeQuery : null).toBe('a');
		const hidden = step(closed.state, { type: 'popup-hidden' });
		expect(hidden.commands.map(describeCommand)).not.toContain('input "" input-clear');
	});

	it('clears the highlight with the pointer reason when a chip of the highlighted item is removed', () => {
		const state = after(opened(multiple('Banana', 'Cherry')), [hoverC]);
		const result = step(state, {
			type: 'chip-remove-pressed',
			index: 1,
			modality: 'pointer',
			disabled: false,
			cause: 'click',
		});
		expect(brnComboboxHighlighted(result.state)).toBeNull();
		expect(result.commands.map(describeCommand)).toContain('report none@-1 pointer');
	});

	it('clears the highlight with the keyboard reason when a chip is removed from the keyboard', () => {
		const state = after(opened(multiple('Banana', 'Cherry')), [hoverC]);
		const result = step(state, {
			type: 'chip-remove-pressed',
			index: 1,
			modality: 'keyboard',
			disabled: false,
			cause: 'key',
		});
		expect(result.commands.map(describeCommand)).toContain('report none@-1 keyboard');
	});

	it('keeps a different highlighted item when another chip is removed', () => {
		const state = after(opened(multiple('Banana', 'Cherry')), [hoverC]);
		const result = step(state, {
			type: 'chip-remove-pressed',
			index: 0,
			modality: 'pointer',
			disabled: false,
			cause: 'click',
		});
		expect(brnComboboxHighlighted(result.state)).toBe('c');
	});

	it('keeps the newly picked item highlighted after the input inside the popup is cleared', () => {
		const picked = after(opened(multiple('Apple')), [
			IN_POPUP,
			{ type: 'input-value-changed', value: 'an', reason: 'input-change', typed: true },
			{ type: 'item-hovered', key: 'b', pointerType: 'mouse', moved: true },
			{ type: 'item-pressed', key: 'b', cause: 'click' },
			{ type: 'value-changed', value: multiple('Apple', 'Banana') },
			{ type: 'input-value-changed', value: '', reason: 'input-clear', typed: false },
		]);
		expect(brnComboboxHighlighted(picked)).toBe('b');
	});

	it('falls back to the selected anchor after a deselection clears the input inside the popup', () => {
		const picked = after(opened(multiple('Apple', 'Banana')), [
			IN_POPUP,
			{ type: 'input-value-changed', value: 'an', reason: 'input-change', typed: true },
			{ type: 'item-hovered', key: 'b', pointerType: 'mouse', moved: true },
			{ type: 'item-pressed', key: 'b', cause: 'click' },
			{ type: 'value-changed', value: multiple('Apple') },
			{ type: 'input-value-changed', value: '', reason: 'input-clear', typed: false },
		]);
		expect(brnComboboxHighlighted(picked)).toBe('a');
	});
});

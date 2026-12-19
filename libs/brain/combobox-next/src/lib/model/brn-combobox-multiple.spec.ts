import { describe, expect, it } from 'vitest';
import { brnComboboxHighlighted } from './brn-combobox-derived';
import { after, describeCommand, type Event, multiple, opened, step } from './brn-combobox-table-fixture.test';

const typedA: Event = { type: 'input-value-changed', value: 'a', reason: 'input-change', typed: true };
const hoverC: Event = { type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true };

describe('combobox multiple selection', () => {
	it('keeps the typed filter through the close and clears it only once the popup is hidden', () => {
		const typing = after(opened(multiple('Banana')), [typedA]);
		const closed = step(typing, { type: 'popup-closed' });
		expect(closed.commands.map(describeCommand)).toEqual([]);
		const hidden = step(closed.state, { type: 'popup-hidden' });
		expect(hidden.commands.map(describeCommand)).toContain('input "" input-clear');
	});

	it('clears the highlight with the pointer reason when a chip of the highlighted item is removed', () => {
		const state = after(opened(multiple('Banana', 'Cherry')), [hoverC]);
		const result = step(state, { type: 'chip-remove-pressed', index: 1, modality: 'pointer', cause: 'click' });
		expect(brnComboboxHighlighted(result.state)).toBeNull();
		expect(result.commands.map(describeCommand)).toContain('report none@-1 pointer');
	});

	it('clears the highlight with the keyboard reason when a chip is removed from the keyboard', () => {
		const state = after(opened(multiple('Banana', 'Cherry')), [hoverC]);
		const result = step(state, { type: 'chip-remove-pressed', index: 1, modality: 'keyboard', cause: 'key' });
		expect(result.commands.map(describeCommand)).toContain('report none@-1 keyboard');
	});

	it('keeps a different highlighted item when another chip is removed', () => {
		const state = after(opened(multiple('Banana', 'Cherry')), [hoverC]);
		const result = step(state, { type: 'chip-remove-pressed', index: 0, modality: 'pointer', cause: 'click' });
		expect(brnComboboxHighlighted(result.state)).toBe('c');
	});

	it('keeps the newly picked item highlighted after the input inside the popup is cleared', () => {
		const inside = { inputInsidePopup: true };
		const picked = after(
			opened(multiple('Apple'), inside),
			[
				{ type: 'input-value-changed', value: 'an', reason: 'input-change', typed: true },
				{ type: 'item-hovered', key: 'b', pointerType: 'mouse', moved: true },
				{ type: 'item-pressed', key: 'b', cause: 'click' },
				{ type: 'value-changed', value: multiple('Apple', 'Banana') },
				{ type: 'input-value-changed', value: '', reason: 'input-clear', typed: false },
			],
			inside,
		);
		expect(brnComboboxHighlighted(picked)).toBe('b');
	});

	it('falls back to the selected anchor after a deselection clears the input inside the popup', () => {
		const inside = { inputInsidePopup: true };
		const picked = after(
			opened(multiple('Apple', 'Banana'), inside),
			[
				{ type: 'input-value-changed', value: 'an', reason: 'input-change', typed: true },
				{ type: 'item-hovered', key: 'b', pointerType: 'mouse', moved: true },
				{ type: 'item-pressed', key: 'b', cause: 'click' },
				{ type: 'value-changed', value: multiple('Apple') },
				{ type: 'input-value-changed', value: '', reason: 'input-clear', typed: false },
			],
			inside,
		);
		expect(brnComboboxHighlighted(picked)).toBe('a');
	});
});

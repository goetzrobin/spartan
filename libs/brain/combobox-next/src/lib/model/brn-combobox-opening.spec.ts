import { describe, expect, it } from 'vitest';
import { brnComboboxHighlighted } from './brn-combobox-derived';
import { after, listed, single } from './brn-combobox-table-fixture.test';

const arrowDown = {
	type: 'key-pressed',
	press: { key: 'ArrowDown', modifiers: [], composing: false, caret: { kind: 'field', start: 0, end: 0, length: 0 } },
	cause: 'key',
} as const;

describe('combobox opening highlight', () => {
	it('highlights the first item when the popup opens right after an arrow key asked for it', () => {
		const state = after(listed(single(null)), [arrowDown, { type: 'popup-opened', modality: 'keyboard' }]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});

	it('forgets the arrow key opening once the popover refused that open and something else happened', () => {
		const state = after(listed(single(null)), [
			arrowDown,
			{ type: 'input-pressed', cause: 'click' },
			{ type: 'popup-opened', modality: 'pointer' },
		]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});

	it('does not carry a refused arrow key opening into a later open of an unchanged list', () => {
		const state = after(listed(single(null)), [
			arrowDown,
			{ type: 'item-removed', key: 'x' },
			{ type: 'popup-opened', modality: 'pointer' },
		]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});
});

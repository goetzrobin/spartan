import { describe, expect, it } from 'vitest';
import { IN_POPUP, after, describeCommand, listed, opened, single, step } from './brn-combobox-table-fixture.test';

describe('combobox input placement', () => {
	it('starts beside the trigger and fills the input with the selected label', () => {
		const state = listed(single('Banana'));
		expect(state.kind !== 'destroyed' && state.inputPlacement).toBe('beside-trigger');
		expect(state.kind !== 'destroyed' && state.inputValue).toBe('Banana');
	});

	it('clears the derived label when the input registers inside the popup', () => {
		const result = step(listed(single('Banana')), IN_POPUP);
		expect(result.commands.map(describeCommand)).toEqual(['input "" none']);
		expect(result.state.kind !== 'destroyed' && result.state.inputValue).toBe('');
	});

	it('keeps the placement inside the popup once the popup is closed and unmounted', () => {
		const picked = after(opened(single(null)), [
			IN_POPUP,
			{ type: 'item-pressed', key: 'b', cause: 'click' },
			{ type: 'value-changed', value: single('Banana') },
			{ type: 'popup-closed' },
		]);
		const hidden = step(picked, { type: 'popup-hidden' });
		expect(hidden.state.kind).toBe('closed');
		expect(hidden.state.kind !== 'destroyed' && hidden.state.inputPlacement).toBe('in-popup');
		expect(hidden.state.kind !== 'destroyed' && hidden.state.inputValue).toBe('');
		expect(hidden.commands.map(describeCommand)).toEqual([]);
		const written = step(hidden.state, { type: 'value-changed', value: single('Apple') });
		expect(written.commands.map(describeCommand)).toEqual([]);
	});
});

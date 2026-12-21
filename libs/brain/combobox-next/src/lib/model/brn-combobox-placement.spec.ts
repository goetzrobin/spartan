import { describe, expect, it } from 'vitest';
import { brnInitialComboboxState } from './brn-combobox-steps';
import {
	BESIDE,
	CONTEXT,
	IN_POPUP,
	after,
	describeCommand,
	listed,
	opened,
	single,
	step,
} from './brn-combobox-table-fixture.test';

describe('combobox input placement', () => {
	it('starts beside the trigger and fills the input with the selected label', () => {
		const state = listed(single('Banana'));
		expect(state.kind !== 'destroyed' && state.inputPlacement).toBe('beside-trigger');
		expect(state.kind !== 'destroyed' && state.inputValue).toBe('Banana');
	});

	it('clears the derived label when the input registers inside the popup', () => {
		const result = step(listed(single('Banana')), IN_POPUP);
		expect(result.commands.map(describeCommand)).toEqual(['input "" none', 'rename triggers']);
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

	it('starts inside the popup with an empty input value before any input registers', () => {
		const state = brnInitialComboboxState<string, string, string>(single('Banana'), null, CONTEXT);
		expect(state.kind !== 'destroyed' && state.inputPlacement).toBe('in-popup');
		expect(state.kind !== 'destroyed' && state.inputMode).toBe('hidden-in-popup');
		expect(state.kind !== 'destroyed' && state.inputValue).toBe('');
	});

	it('changes nothing when the popup input registers into the initial placement', () => {
		const initial = brnInitialComboboxState<string, string, string>(single('Banana'), null, CONTEXT);
		const result = step(initial, IN_POPUP);
		expect(result.commands.map(describeCommand)).toEqual([]);
		expect(result.state.kind !== 'destroyed' && result.state.inputValue).toBe('');
	});

	it('moves beside the trigger and fills in the label when an input registers there', () => {
		const initial = brnInitialComboboxState<string, string, string>(single('Banana'), null, CONTEXT);
		const result = step(initial, BESIDE);
		expect(result.commands.map(describeCommand)).toEqual(['input "Banana" none', 'rename triggers']);
		expect(result.state.kind !== 'destroyed' && result.state.inputPlacement).toBe('beside-trigger');
		expect(result.state.kind !== 'destroyed' && result.state.inputValue).toBe('Banana');
	});

	it('does not mirror a written value while no input has registered', () => {
		const initial = brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT);
		const written = step(initial, { type: 'value-changed', value: single('Apple') });
		expect(written.commands.map(describeCommand)).toEqual([]);
		expect(written.state.kind !== 'destroyed' && written.state.inputValue).toBe('');
	});

	it('mirrors a value written before the input registers once it registers beside the trigger', () => {
		const initial = brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT);
		const written = after(initial, [{ type: 'value-changed', value: single('Apple') }]);
		const result = step(written, BESIDE);
		expect(result.commands.map(describeCommand)).toEqual(['input "Apple" none', 'rename triggers']);
		expect(result.state.kind !== 'destroyed' && result.state.inputValue).toBe('Apple');
	});

	it('keeps a seeded input value when the input registers beside the trigger', () => {
		const initial = brnInitialComboboxState<string, string, string>(single(null), 'ap', CONTEXT);
		const written = after(initial, [{ type: 'value-changed', value: single('Apple') }], { inputValueSeeded: true });
		const result = step(written, BESIDE, { inputValueSeeded: true });
		expect(result.commands.map(describeCommand)).toEqual(['rename triggers']);
		expect(result.state.kind !== 'destroyed' && result.state.inputValue).toBe('ap');
	});
});

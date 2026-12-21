import { describe, expect, it } from 'vitest';
import { brnInitialComboboxState } from './brn-combobox-steps';
import { BESIDE, CONTEXT, describeCommand, single, step } from './brn-combobox-table-fixture.test';

describe('combobox hidden input focus', () => {
	it('forwards focus to the trigger while the input sits inside the popup', () => {
		const initial = brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT);
		const result = step(initial, { type: 'hidden-input-focused' });
		expect(result.commands.map(describeCommand)).toEqual(['forward focus trigger']);
	});

	it('forwards focus to the input, else the trigger, once an input registers beside the trigger', () => {
		const initial = brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT);
		const beside = step(initial, BESIDE).state;
		const result = step(beside, { type: 'hidden-input-focused' });
		expect(result.commands.map(describeCommand)).toEqual(['forward focus input-or-trigger']);
	});
});

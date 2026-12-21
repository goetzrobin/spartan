import { describe, expect, it } from 'vitest';
import { brnInitialComboboxState } from './brn-combobox-steps';
import { BESIDE, CONTEXT, describeCommand, describeState, single, step } from './brn-combobox-table-fixture.test';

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

describe('combobox hidden input autofill against the collection', () => {
	it('proposes a value whose serialised form matches the collection without forcing the list to mount', () => {
		const initial = brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT);
		const beside = step(initial, BESIDE).state;
		const result = step(
			beside,
			{ type: 'hidden-input-autofilled', value: 'ca', cause: 'input' },
			{ collection: ['US', 'CA'] },
		);
		expect(result.commands.map(describeCommand)).toEqual(['propose CA none by input']);
		expect(describeState(result.state)).not.toContain('forced');
		expect(describeState(result.state)).not.toContain('autofill=');
	});

	it('drops an earlier awaiting autofill when a later one matches the collection', () => {
		const initial = brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT);
		const beside = step(initial, BESIDE).state;
		const awaiting = step(beside, { type: 'hidden-input-autofilled', value: 'zz', cause: 'input' }).state;
		expect(describeState(awaiting)).toContain('autofill="zz"');
		const result = step(
			awaiting,
			{ type: 'hidden-input-autofilled', value: 'ca', cause: 'input' },
			{ collection: ['CA'] },
		);
		expect(describeState(result.state)).not.toContain('autofill=');
	});

	it('falls back to a collection label when no serialised value matches, after every value is tried', () => {
		const initial = brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT);
		const beside = step(initial, BESIDE).state;
		const labels: Readonly<Record<string, string>> = { '1': '2', '2': 'Bob' };
		const context = { collection: ['1', '2'], itemToStringLabel: (value: string) => labels[value] ?? value };
		const byLabel = step(beside, { type: 'hidden-input-autofilled', value: 'bob', cause: 'input' }, context);
		expect(byLabel.commands.map(describeCommand)).toEqual(['propose 2 none by input']);
		const byValue = step(beside, { type: 'hidden-input-autofilled', value: '2', cause: 'input' }, context);
		expect(byValue.commands.map(describeCommand)).toEqual(['propose 2 none by input']);
	});
});

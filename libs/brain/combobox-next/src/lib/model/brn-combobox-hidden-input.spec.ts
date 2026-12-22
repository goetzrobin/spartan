import { describe, expect, it } from 'vitest';
import { brnInitialComboboxState } from './brn-combobox-steps';
import {
	BESIDE,
	CONTEXT,
	added,
	describeCommand,
	describeState,
	entry,
	single,
	step,
} from './brn-combobox-table-fixture.test';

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

	it('resolves an autofill to the same item whether or not the list is mounted', () => {
		const initial = brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT);
		const labels: Readonly<Record<string, string>> = { a: 'b', b: 'Bob' };
		const context = { collection: ['a', 'b'], itemToStringLabel: (value: string) => labels[value] ?? value };
		const autofill = { type: 'hidden-input-autofilled', value: 'b', cause: 'input' } as const;
		const mounted = [
			{ ...entry('a', 'b'), value: 'a' },
			{ ...entry('b', 'Bob'), value: 'b' },
		].reduce((state, item) => step(state, added(item), context).state, initial);
		expect(step(initial, autofill, context).commands.map(describeCommand)).toEqual(['propose b none by input']);
		expect(step(mounted, autofill, context).commands.map(describeCommand)).toContain('propose b none by input');
		const uncollected = { ...context, collection: [] };
		expect(step(mounted, autofill, uncollected).commands.map(describeCommand)).toContain('propose b none by input');
	});

	it('settles a waiting autofill from a collection that arrives before the items', () => {
		const initial = brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT);
		const labels: Readonly<Record<string, string>> = { a: 'b', b: 'Bob' };
		const itemToStringLabel = (value: string): string => labels[value] ?? value;
		const autofill = { type: 'hidden-input-autofilled', value: 'b', cause: 'input' } as const;
		const waiting = step(initial, autofill, { collection: [], itemToStringLabel }).state;
		const first = added({ ...entry('a', 'b'), value: 'a' });
		const result = step(waiting, first, { collection: ['a', 'b'], itemToStringLabel });
		expect(result.commands.map(describeCommand)).toContain('propose b none by none');
	});

	it('settles a waiting autofill when the collection changes, without any item', () => {
		const initial = brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT);
		const waiting = step(initial, { type: 'hidden-input-autofilled', value: 'ca', cause: 'input' }).state;
		const result = step(waiting, { type: 'collection-changed', entries: [] }, { collection: ['US', 'CA'] });
		expect(result.commands.map(describeCommand)).toContain('propose CA none by none');
	});
});

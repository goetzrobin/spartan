import { describe, expect, it } from 'vitest';
import {
	type Event,
	IN_POPUP,
	after,
	describeCommand,
	entry,
	listed,
	opened,
	single,
	step,
} from './brn-combobox-table-fixture.test';

const RELABELLED: Event = { type: 'labels-changed', entries: [{ ...entry('b', 'Banana'), label: 'Blueberry' }] };
const BLUEBERRY = { itemToStringLabel: (value: string) => (value === 'Banana' ? 'Blueberry' : value) };

describe('combobox labels changed', () => {
	it('relabels the registered entries it names and keeps the others', () => {
		const result = step(listed(single(null)), RELABELLED, BLUEBERRY);
		const labels = result.state.kind === 'destroyed' ? [] : result.state.entries.map((item) => item.label);
		expect(labels).toEqual(['Apple', 'Blueberry', 'Cherry', 'Date']);
	});

	it('mirrors the new label of the selected value in an input beside the trigger', () => {
		const result = step(listed(single('Banana')), RELABELLED, BLUEBERRY);
		expect(result.commands.map(describeCommand)).toEqual(['input "Blueberry" none']);
	});

	it('keeps a seeded input value', () => {
		const context = { ...BLUEBERRY, inputValueSeeded: true };
		const result = step(listed(single('Banana'), context), RELABELLED, context);
		expect(result.commands.map(describeCommand)).toEqual([]);
	});

	it('leaves an input inside the popup empty', () => {
		const inside = after(opened(single('Banana')), [IN_POPUP]);
		const result = step(inside, RELABELLED, BLUEBERRY);
		expect(result.commands.map(describeCommand)).toEqual([]);
		expect(result.state.kind !== 'destroyed' && result.state.inputValue).toBe('');
	});
});

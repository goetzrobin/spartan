import { describe, expect, it } from 'vitest';
import type { Event } from './brn-autocomplete-table-fixture.test';
import { BOTH, after, press, starts, step } from './brn-autocomplete-table-fixture.test';

function edited(value: string): Event {
	return { type: 'input-edited', value, typed: true, composing: false, cause: 'input' };
}

function proposals(result: ReturnType<typeof step>): readonly unknown[] {
	return result.commands.filter(({ type }) => type === 'propose-value');
}

describe('autocomplete with an edit its parent has not answered', () => {
	it.each(['open', 'inline', 'closed'] as const)('proposes the way back to the shown text (%s)', (row) => {
		const typed = after(starts[row], [edited('ab')]);
		const back = step(typed, edited('a'));
		expect(proposals(back)).toEqual([{ type: 'propose-value', value: 'a', reason: 'input-change', cause: 'input' }]);
	});

	it.each(['open', 'inline', 'closed'] as const)('stays silent for the shown text otherwise (%s)', (row) => {
		expect(proposals(step(starts[row], edited('a')))).toEqual([]);
	});

	it.each([
		{ name: 'Escape while closed', row: 'closed', event: press('Escape'), reason: 'escape-key' },
		{ name: 'Escape while inline', row: 'inline', event: press('Escape'), reason: 'escape-key' },
		{
			name: 'the clear button',
			row: 'closed',
			event: { type: 'clear-pressed', cause: 'click' },
			reason: 'clear-press',
		},
	] as const)('takes a first letter back with $name', ({ row, event, reason }) => {
		const empty = after(starts[row], [{ type: 'value-changed', value: '' }]);
		expect(proposals(step(empty, event))).toEqual([]);
		const typed = after(empty, [edited('b')]);
		expect(proposals(step(typed, event))).toEqual([expect.objectContaining({ value: '', reason })]);
	});

	it('clears the completion of an empty inline input with Escape', () => {
		const completing = after(
			starts['inline/focused'],
			[{ type: 'value-changed', value: '' }, press('ArrowDown')],
			BOTH,
		);
		expect(completing.kind === 'inline' && completing.completion).toBe('Apple');
		const cleared = step(completing, press('Escape'), BOTH);
		expect(cleared.state.kind === 'inline' && cleared.state.completion).toBe('');
		expect(proposals(cleared)).toEqual([expect.objectContaining({ value: '', reason: 'escape-key' })]);
	});
});

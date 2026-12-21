import { describe, expect, it } from 'vitest';
import { type Event, type Row, starts, step } from './brn-autocomplete-table-fixture.test';

const rows: readonly Row[] = ['closed', 'open', 'closing', 'inline'];
const ends: readonly Event[] = [
	{ type: 'input-blurred' },
	{ type: 'input-removed' },
	{ type: 'disabled-changed', disabled: true },
];

describe('autocomplete input focus', () => {
	it.each(rows.flatMap((row) => ends.map((event) => ({ row, event, type: event.type }))))(
		'ends the focus of a focused input in $row on $type',
		({ row, event }) => {
			const focused = step(starts[row], { type: 'input-focused' }).state;
			expect(focused.kind !== 'destroyed' && focused.focus).toBe('inside');

			const ended = step(focused, event).state;
			expect(ended).toEqual({ ...focused, focus: 'outside' });
		},
	);

	it.each(rows)('keeps the focus of a focused input in %s when the control is enabled', (row) => {
		const focused = step(starts[row], { type: 'input-focused' }).state;
		expect(step(focused, { type: 'disabled-changed', disabled: false }).state).toBe(focused);
	});
});

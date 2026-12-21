import { describe, expect, it } from 'vitest';
import { type Context, starts, step } from './brn-autocomplete-table-fixture.test';

const WHEN_FILTERED: Partial<Context> = { autoHighlight: 'when-filtered' };

describe('autocomplete render answer', () => {
	it('ends a requery wait on the first order observation, whichever directive sends it', () => {
		const requeried = step(starts['open/highlighted'], { type: 'value-changed', value: '' }, WHEN_FILTERED);
		expect(requeried.commands).toEqual([{ type: 'await-list-render' }]);
		expect(requeried.state.kind === 'open' && requeried.state.reindex.kind).toBe('requeried');

		const observed = step(requeried.state, { type: 'items-ordered', order: ['d', 'b', 'a', 'c'] }, WHEN_FILTERED);
		expect(observed.state.kind === 'open' && observed.state.reindex.kind).toBe('settled');
		expect(observed.commands.filter((command) => command.type === 'report-highlight')).toEqual([
			{ type: 'report-highlight', key: 'd', index: 0, reason: 'keyboard' },
		]);

		const answered = step(observed.state, { type: 'items-ordered', order: ['d', 'b', 'a', 'c'] }, WHEN_FILTERED);
		expect(answered.state).toBe(observed.state);
		expect(answered.commands).toEqual([]);
	});
});

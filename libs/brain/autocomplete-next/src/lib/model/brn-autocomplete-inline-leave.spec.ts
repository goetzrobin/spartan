import { describe, expect, it } from 'vitest';
import { BOTH, after, starts, step } from './brn-autocomplete-table-fixture.test';

describe('autocomplete leaving inline', () => {
	it('clears an inline completion when the list stops being inline, as every other way into closed does', () => {
		const inline = after(starts['open/completing'], [{ type: 'inline-changed', inline: true }], BOTH);
		expect(inline.kind === 'inline' && inline.completion).toBe('Apple');

		const left = step(inline, { type: 'inline-changed', inline: false }, BOTH);
		expect(left.state.kind).toBe('closed');
		expect(left.state.kind === 'closed' && left.state.completion).toBe('');
	});
});

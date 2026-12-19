import { describe, expect, it } from 'vitest';
import { after, describeCommand, opened, single, step } from './brn-combobox-table-fixture.test';

describe('combobox commit of a pending proposal', () => {
	it('closes once the form control takes a pick it stored as a normalised value', () => {
		const proposing = after(opened(single(null)), [
			{ type: 'item-pressed', key: 'c', cause: 'click' },
			{ type: 'value-changed', value: single('cherry') },
		]);
		const result = step(proposing, { type: 'value-settled', taken: true });
		expect(result.commands.map(describeCommand)).toContain('close item-press');
	});

	it('still treats a different value that arrives while a pick is pending as an outside write', () => {
		const proposing = after(opened(single(null)), [{ type: 'item-pressed', key: 'c', cause: 'click' }]);
		const result = step(proposing, { type: 'value-changed', value: single('Apple') });
		expect(result.commands.map(describeCommand)).toEqual(['input "Apple" none']);
	});

	it('drops the pending pick when the form control refuses it after an outside write', () => {
		const state = after(opened(single(null)), [
			{ type: 'item-pressed', key: 'c', cause: 'click' },
			{ type: 'value-changed', value: single('Apple') },
			{ type: 'value-settled', taken: false },
		]);
		expect(state.kind !== 'destroyed' && state.pending.kind).toBe('none');
	});
});

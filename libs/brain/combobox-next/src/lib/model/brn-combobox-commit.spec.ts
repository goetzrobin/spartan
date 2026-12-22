import { describe, expect, it } from 'vitest';
import { after, describeCommand, listed, opened, single, step } from './brn-combobox-table-fixture.test';

describe('combobox commit of a pending proposal', () => {
	it('requests the close of a single pick when the item is pressed', () => {
		const result = step(opened(single(null)), { type: 'item-pressed', key: 'c', cause: 'click' });
		expect(result.result.request).toEqual({ kind: 'item-press-close', cause: 'click' });
	});

	it('commits a pick the form control stored as a normalised value once it settles as taken', () => {
		const proposing = after(opened(single(null)), [
			{ type: 'item-pressed', key: 'c', cause: 'click' },
			{ type: 'value-changed', value: single('cherry') },
		]);
		const result = step(proposing, { type: 'value-settled', taken: true });
		expect(result.state.kind !== 'destroyed' && result.state.pending.kind).toBe('none');
		expect(result.commands.map(describeCommand)).toContain('input "cherry" item-press');
	});

	it('still treats a different value that arrives while a pick is pending as an outside write', () => {
		const proposing = after(opened(single(null)), [{ type: 'item-pressed', key: 'c', cause: 'click' }]);
		const result = step(proposing, { type: 'value-changed', value: single('Apple') });
		expect(result.commands.map(describeCommand)).toEqual([]);
		const refused = step(result.state, { type: 'value-settled', taken: false });
		expect(refused.commands.map(describeCommand)).toEqual(['input "Apple" none']);
	});

	it('keeps the proposed and the written value apart while the proposal is pending', () => {
		const proposing = after(opened(single(null)), [{ type: 'item-pressed', key: 'c', cause: 'click' }]);
		const result = step(proposing, { type: 'value-changed', value: single('Apple') });
		expect(result.state.kind !== 'destroyed' && result.state.pending).toEqual({
			kind: 'answered',
			proposed: single('Cherry'),
			written: single('Apple'),
			proposal: { reason: 'item-press', outcome: 'close' },
		});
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

describe('combobox commit when the form control settles before it relays the value', () => {
	it('commits the cleared value instead of filling the input with the old label again', () => {
		const result = step(
			after(listed(single('Banana')), [
				{ type: 'clear-pressed', cause: 'click' },
				{ type: 'input-value-changed', value: '', reason: 'clear-press', typed: false },
			]),
			{ type: 'value-settled', taken: true },
		);
		expect(result.commands.map(describeCommand)).toEqual([]);
		expect(result.state.kind !== 'destroyed' && result.state.value).toEqual(single(null));
	});
});

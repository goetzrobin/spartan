import { describe, expect, it } from 'vitest';
import { describeResult, listed, opened, single, step } from './brn-combobox-table-fixture.test';

describe('combobox item press', () => {
	it('consumes the press of a disabled item while open or closed, without a change', () => {
		for (const start of [opened(single(null)), listed(single(null))]) {
			const result = step(start, { type: 'item-pressed', key: 'd', cause: 'click' });
			expect(result.state).toBe(start);
			expect(result.commands).toEqual([]);
			expect(describeResult(result.result)).toBe('consumed');
		}
	});

	it('consumes the press of any item while the combobox is disabled', () => {
		const result = step(opened(single(null)), { type: 'item-pressed', key: 'c', cause: 'click' }, { disabled: true });
		expect(result.commands).toEqual([]);
		expect(describeResult(result.result)).toBe('consumed');
	});

	it('lets the press of an enabled item pass', () => {
		const result = step(opened(single(null)), { type: 'item-pressed', key: 'c', cause: 'click' });
		expect(describeResult(result.result)).toBe('-');
	});
});

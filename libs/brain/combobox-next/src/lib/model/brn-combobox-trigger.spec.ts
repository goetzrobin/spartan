import { describe, expect, it } from 'vitest';
import { describeCommand, listed, opened, single, step } from './brn-combobox-table-fixture.test';

describe('combobox trigger press', () => {
	it('focuses the input when the trigger is pressed while closed or open', () => {
		for (const start of [listed(single(null)), opened(single(null))]) {
			const result = step(start, { type: 'trigger-pressed', cause: 'click' });
			expect(result.state).toBe(start);
			expect(result.commands.map(describeCommand)).toEqual(['focus input']);
		}
	});

	it('does not focus the input when the combobox is disabled or read-only', () => {
		for (const context of [{ disabled: true }, { readOnly: true }]) {
			const result = step(listed(single(null)), { type: 'trigger-pressed', cause: 'click' }, context);
			expect(result.commands).toEqual([]);
		}
	});
});

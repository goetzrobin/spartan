import { describe, expect, it } from 'vitest';
import { describeState, listed, opened, single, step } from './brn-combobox-table-fixture.test';

const typed = { type: 'input-edited', value: 'an', typed: true, composing: false, cause: 'input' } as const;

describe('combobox input value ownership', () => {
	it('applies the typed text and the typed query in the step that proposes it when inputValue is not given', () => {
		const result = step(opened(single(null)), typed);
		expect(result.commands).toContainEqual({
			type: 'propose-input-value',
			value: 'an',
			reason: 'input-change',
			typed: true,
			cause: 'input',
		});
		expect(describeState(result.state)).toMatch(/^open "an" value=null \[b\] user-query pointer/);
	});

	it('only proposes the typed text when inputValue is given', () => {
		const start = opened(single(null), { inputValue: { kind: 'given', value: '' } });
		const result = step(start, typed, { inputValue: { kind: 'given', value: '' } });
		expect(result.commands).toContainEqual({
			type: 'propose-input-value',
			value: 'an',
			reason: 'input-change',
			typed: true,
			cause: 'input',
		});
		expect(describeState(result.state)).toBe(describeState(start));
	});

	it('applies the selected label in the step that commits a value when inputValue is not given', () => {
		const result = step(listed(single(null)), { type: 'value-changed', value: single('Cherry') });
		expect(describeState(result.state)).toBe('closed "Cherry" value=Cherry [a b c d]');
	});
});

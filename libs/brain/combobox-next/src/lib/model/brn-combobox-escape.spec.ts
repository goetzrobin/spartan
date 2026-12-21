import { describe, expect, it } from 'vitest';
import { after, describeCommand, listed, multiple, single, step } from './brn-combobox-table-fixture.test';

const escape = {
	type: 'key-pressed',
	press: { key: 'Escape', modifiers: [], composing: false, caret: { kind: 'field', start: 0, end: 0, length: 0 } },
	direction: 'ltr',
	chips: { kind: 'outside' },
	cause: 'key',
} as const;

describe('combobox Escape while closed', () => {
	it('clears a closed single value and its input and stops the key from closing a parent', () => {
		const result = step(listed(single('Banana')), escape);
		expect(result.commands.map(describeCommand)).toEqual(['input "" escape-key', 'propose null escape-key by key']);
		expect(result.result.stopPropagation).toBe(true);
	});

	it('proposes nothing and lets the key through when the single value and the input are already empty', () => {
		const start = listed(single(null));
		const result = step(start, escape);
		expect(result.state).toBe(start);
		expect(result.commands).toEqual([]);
		expect(result.result.stopPropagation).toBe(false);
	});

	it('proposes nothing and lets the key through when the multiple value and the input are already empty', () => {
		const start = listed(multiple());
		const result = step(start, escape);
		expect(result.state).toBe(start);
		expect(result.commands).toEqual([]);
		expect(result.result.stopPropagation).toBe(false);
	});

	it('clears only the typed text when the value is already empty, leaving no value proposal pending', () => {
		const start = after(listed(single(null)), [
			{ type: 'input-value-changed', value: 'ch', reason: 'input-change', typed: true },
		]);
		const result = step(start, escape);
		expect(result.commands.map(describeCommand)).toEqual(['input "" escape-key']);
		expect(result.state.kind !== 'destroyed' && result.state.pending.kind).toBe('none');
		expect(result.result.stopPropagation).toBe(false);
	});
});

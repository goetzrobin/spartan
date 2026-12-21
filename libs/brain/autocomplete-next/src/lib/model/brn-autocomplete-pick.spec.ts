import { describe, expect, it } from 'vitest';
import { brnAutocompletePressCause } from './brn-autocomplete-derived';
import { starts, step } from './brn-autocomplete-table-fixture.test';

describe('autocomplete keyboard pick', () => {
	it('holds the key event of an Enter pick until the item answers its click', () => {
		const entered = step(starts['open/highlighted'], {
			type: 'key-pressed',
			press: { key: 'Enter', modifiers: [], composing: false, caret: { kind: 'field', start: 0, end: 0, length: 0 } },
			cause: 'enter-key',
		});
		expect(entered.state.kind === 'open' && entered.state.pick).toEqual({
			kind: 'clicking',
			key: 'a',
			cause: 'enter-key',
		});
		expect(entered.result.request).toEqual({ kind: 'press-highlighted', key: 'a' });

		const answered = step(entered.state, { type: 'item-pressed', key: 'a', cause: 'click' });
		expect(answered.state.kind === 'open' && answered.state.pick).toEqual({ kind: 'none' });
		expect(answered.result.request).toEqual({ kind: 'close', reason: 'item-press' });
	});

	it('holds the key event of an Enter in the list', () => {
		const entered = step(starts['open/highlighted'], { type: 'list-enter-pressed', cause: 'list-key' });
		expect(entered.state.kind === 'open' && entered.state.pick).toEqual({
			kind: 'clicking',
			key: 'a',
			cause: 'list-key',
		});
	});

	it.each(['open/picking', 'inline/picking'] as const)('names the key event as the cause of the pick in %s', (row) => {
		expect(brnAutocompletePressCause(starts[row], 'a')).toBe('key');
		expect(brnAutocompletePressCause(starts[row], 'b')).toBeNull();
	});
});

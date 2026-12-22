import { describe, expect, it } from 'vitest';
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
		expect(answered.result.request).toEqual({ kind: 'item-press-close', cause: 'enter-key' });
	});

	it('holds the key event of an Enter in the list', () => {
		const entered = step(starts['open/highlighted'], { type: 'list-enter-pressed', cause: 'list-key' });
		expect(entered.state.kind === 'open' && entered.state.pick).toEqual({
			kind: 'clicking',
			key: 'a',
			cause: 'list-key',
		});
	});

	it.each([
		['item-pressed', { type: 'item-pressed' }],
		['item-link-pressed', { type: 'item-link-pressed', target: 'hash' }],
	] as const)('names the key event as the cause of the pick on %s, and the click of another item', (_name, pressed) => {
		const own = step(starts['open/picking'], { ...pressed, key: 'a', cause: 'click' });
		expect(own.result.request).toEqual({ kind: 'item-press-close', cause: 'key' });
		expect(own.state.kind === 'open' && own.state.pick).toEqual({ kind: 'none' });
		const other = step(starts['open/picking'], { ...pressed, key: 'b', cause: 'click' });
		expect(other.result.request).toEqual({ kind: 'item-press-close', cause: 'click' });
	});

	it('ends the pick without a close when the item is a link to another page', () => {
		const left = step(starts['open/picking'], {
			type: 'item-link-pressed',
			target: 'page',
			key: 'a',
			cause: 'click',
		});
		expect(left.state.kind === 'open' && left.state.pick).toEqual({ kind: 'none' });
		expect(left.result.request).toEqual({ kind: 'none' });
	});

	it.each(['open/picking', 'inline/picking'] as const)(
		'proposes nothing again when the item answers its pick in %s',
		(row) => {
			const answered = step(starts[row], { type: 'item-pressed', key: 'a', cause: 'click' });
			expect(answered.commands).toEqual([]);
		},
	);
});

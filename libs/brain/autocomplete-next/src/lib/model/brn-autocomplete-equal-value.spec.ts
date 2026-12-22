import { describe, expect, it } from 'vitest';
import { type Context, after, entry, listed, OPENED, step } from './brn-autocomplete-table-fixture.test';

const SUBMITS: Partial<Context> = { submitOnItemClick: true };
const equal = after(listed('Apple'), [OPENED]);

describe('autocomplete value equal to the current one', () => {
	it('proposes a picked value that is already the value', () => {
		const picked = step(equal, { type: 'item-pressed', key: 'a', cause: 'click' });
		expect(picked.commands).toEqual([{ type: 'propose-value', value: 'Apple', reason: 'item-press', cause: 'click' }]);
		expect(picked.result.request).toEqual({ kind: 'item-press-close', cause: 'click' });
	});

	it('submits an equal pick once it is taken, and only once', () => {
		const picked = step(equal, { type: 'item-pressed', key: 'a', cause: 'click' }, SUBMITS);
		const taken = step(picked.state, { type: 'value-taken', value: 'Apple' }, SUBMITS);
		expect(taken.commands).toEqual([{ type: 'request-submit', value: 'Apple', through: 'visible-input' }]);
		expect(step(taken.state, { type: 'value-taken', value: 'Apple' }, SUBMITS).commands).toEqual([]);
	});

	it('does not submit a pick the control took before its value arrived', () => {
		const picked = step(equal, { type: 'item-pressed', key: 'c', cause: 'click' }, SUBMITS);
		const other = after(picked.state, [{ type: 'item-added', entry: entry('e', 'Elder'), follows: () => true }]);
		expect(step(other, { type: 'value-taken', value: 'Cherry' }, SUBMITS).commands).toEqual([]);
	});

	it('proposes nothing for an edit or an autofill that leaves the text as it is', () => {
		const edited = step(equal, { type: 'input-edited', value: 'Apple', typed: true, composing: false, cause: 'input' });
		expect(edited.commands).toEqual([]);

		const inPopup = after(equal, [{ type: 'input-registered', placement: 'in-popup' }]);
		const filled = step(inPopup, { type: 'hidden-input-autofilled', value: 'Apple', cause: 'autofill' });
		expect(filled.commands).toEqual([]);
	});

	it('treats an equal typed value the control took like any typed value', () => {
		const ended = step(equal, { type: 'composition-ended', value: 'Apple', cause: 'composition' });
		const taken = step(ended.state, { type: 'value-taken', value: 'Apple' }).state;
		expect(ended.state.kind === 'open' && ended.state.typing).toBe('typed');
		expect(taken.kind === 'open' && taken.typing).toBe('queried');
	});

	it('proposes the text of a composition that ends as it began, as Base UI does', () => {
		const ended = step(equal, { type: 'composition-ended', value: 'Apple', cause: 'composition' });
		expect(ended.commands).toEqual([
			{ type: 'propose-value', value: 'Apple', reason: 'input-change', cause: 'composition' },
		]);
	});
});

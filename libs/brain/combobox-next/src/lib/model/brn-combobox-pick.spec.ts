import { describe, expect, it } from 'vitest';
import { brnComboboxPlainResult } from './brn-combobox-step';
import {
	type Event,
	type State,
	after,
	listed,
	multiple,
	opened,
	single,
	step,
} from './brn-combobox-table-fixture.test';

function key(name: string, cause = 'key'): Event {
	return {
		type: 'key-pressed',
		press: { key: name, modifiers: [], composing: false, caret: { kind: 'field', start: 0, end: 0, length: 0 } },
		direction: 'ltr',
		chips: { kind: 'outside' },
		cause,
	};
}

const open = opened(single('Banana'));
const picking = after(open, [key('Enter', 'enter-key')]);

function pickOf(state: State): unknown {
	return state.kind === 'open' ? state.pick : null;
}

describe('combobox keyboard pick', () => {
	it('holds the Enter key in the model and asks for the highlighted item to be pressed, without a command', () => {
		const result = step(open, key('Enter', 'enter-key'));
		expect(pickOf(result.state)).toEqual({ kind: 'clicking', key: 'b', cause: 'enter-key' });
		expect(result.commands).toEqual([]);
		expect(result.result).toEqual({
			preventDefault: true,
			stopPropagation: true,
			request: { kind: 'press-highlighted', key: 'b' },
		});
	});

	it('holds Space with an empty input as a pick of the highlighted item', () => {
		const start = opened(multiple('Banana', 'Cherry'));
		const result = step(start, key(' ', 'space-key'));
		expect(pickOf(result.state)).toEqual({ kind: 'clicking', key: 'b', cause: 'space-key' });
		expect(result.commands).toEqual([]);
		expect(result.result.request).toEqual({ kind: 'press-highlighted', key: 'b' });
	});

	it('holds Enter in the list as a pick with the list key event as its cause', () => {
		const result = step(open, { type: 'list-enter-pressed', cause: 'list-enter' });
		expect(pickOf(result.state)).toEqual({ kind: 'clicking', key: 'b', cause: 'list-enter' });
		expect(result.commands).toEqual([]);
		expect(result.result.request).toEqual({ kind: 'press-highlighted', key: 'b' });
	});

	it('answers the press of the picked item with the key event as the cause, and ends the pick', () => {
		const result = step(picking, { type: 'item-pressed', key: 'b', cause: 'click' });
		expect(pickOf(result.state)).toEqual({ kind: 'none' });
		expect(result.commands).toEqual([
			{ type: 'propose-value', value: single('Banana'), reason: 'item-press', cause: 'enter-key' },
		]);
		expect(result.result.request).toEqual({ kind: 'item-press-close', cause: 'enter-key' });
	});

	it('answers the press of another item with its own cause, and ends the pick', () => {
		const result = step(picking, { type: 'item-pressed', key: 'c', cause: 'click' });
		expect(pickOf(result.state)).toEqual({ kind: 'none' });
		expect(result.commands).toEqual([
			{ type: 'propose-value', value: single('Cherry'), reason: 'item-press', cause: 'click' },
		]);
		expect(result.result.request).toEqual({ kind: 'item-press-close', cause: 'click' });
	});

	it('closes a hash link press of the picked item with the key event, and any other with its own', () => {
		const picked = step(picking, { type: 'item-link-pressed', target: 'hash', key: 'b', cause: 'click' });
		expect(picked.result.request).toEqual({ kind: 'item-press-close', cause: 'enter-key' });
		const other = step(picking, { type: 'item-link-pressed', target: 'hash', key: 'c', cause: 'click' });
		expect(other.result.request).toEqual({ kind: 'item-press-close', cause: 'click' });
		const page = step(picking, { type: 'item-link-pressed', target: 'page', key: 'b', cause: 'click' });
		expect(page.result.request).toEqual({ kind: 'none' });
	});

	it('ends the pick on an edit, a key, a clear, a press, a hover, a link press, a close and its removal', () => {
		const ending: readonly Event[] = [
			{ type: 'input-edited', value: 'b', typed: true, composing: false, cause: 'input' },
			key('ArrowDown'),
			{ type: 'clear-pressed', cause: 'click' },
			{ type: 'input-pressed', cause: 'click' },
			{ type: 'trigger-pressed', cause: 'click' },
			{ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true },
			{ type: 'popup-hidden' },
			{ type: 'item-link-pressed', target: 'page', key: 'b', cause: 'click' },
			{ type: 'item-removed', key: 'b' },
		];
		for (const event of ending) expect(pickOf(step(picking, event).state)).toEqual({ kind: 'none' });
		expect(step(picking, { type: 'popup-closed' }).state.kind).toBe('closing');
	});

	it('ends the pick on any other event, a list change or a settled value included', () => {
		const others: readonly Event[] = [
			{ type: 'item-removed', key: 'c' },
			{ type: 'matching-changed' },
			{ type: 'value-settled', taken: true },
			{ type: 'items-left', pointerType: 'mouse', to: 'outside' },
			{ type: 'trigger-key-pressed', key: 'ArrowDown', triggerDisabled: false, cause: 'key' },
		];
		for (const event of others) expect(pickOf(step(picking, event).state)).toEqual({ kind: 'none' });
	});

	it('narrows the result of an event that cannot pick, and refuses a pick there', () => {
		const opened = step(listed(single(null)), key('ArrowDown'));
		expect(brnComboboxPlainResult(opened.result)).toEqual(opened.result);
		expect(() => brnComboboxPlainResult(step(open, key('Enter')).result)).toThrow(RangeError);
	});
});

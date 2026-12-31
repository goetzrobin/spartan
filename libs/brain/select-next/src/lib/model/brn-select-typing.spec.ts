import { BRN_TYPEAHEAD_IDLE } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import {
	after,
	changed,
	CONTEXT,
	type Context,
	describeCommands,
	entry,
	type Event,
	listed,
	multiple,
	opened,
	removed,
	single,
	type State,
	step,
} from './brn-select-table-fixture.test';

const hovered = (key: string): Event => ({ type: 'item-hovered', key, pointerType: 'mouse', moved: true });

const typed = (key: string, at: number): Event => ({
	type: 'key-pressed',
	press: { on: { kind: 'trigger' }, key, modifiers: [], composing: false, at },
	cause: 'keydown',
});

function commandsOf(state: State, event: Event, context: Partial<Context> = {}): string {
	return describeCommands(step(state, event, context).commands);
}

describe('select/root/SelectRoot.tsx useTypeahead onMatch', () => {
	it('moves the highlight of an open popup and never proposes a value', () => {
		expect(commandsOf(opened(single('banana')), typed('c', 0))).toBe('lit c@2 keyboard, reveal c, focus c');
	});

	it('commits the match as the value on a closed trigger, with the none reason', () => {
		expect(commandsOf(listed(single(null)), typed('c', 0))).toBe('propose cherry none by=keydown');
	});

	it('skips disabled items, so the next enabled match is taken', () => {
		const entries = [entry('a', 'Apple'), entry('x', 'Cranberry', true), entry('c', 'Cherry')];
		expect(commandsOf(listed(single(null), entries), typed('c', 0))).toBe('propose cherry none by=keydown');
	});

	it('commits nothing when the only match is disabled', () => {
		expect(commandsOf(listed(single(null)), typed('d', 0))).toBe('-');
	});

	it('matches by the item label, not by its value', () => {
		const entries = [{ ...entry('a', 'Apple'), value: 'zebra' }];
		expect(commandsOf(listed(single(null), entries), typed('a', 0))).toBe('propose zebra none by=keydown');
		expect(commandsOf(listed(single(null), entries), typed('z', 0))).toBe('-');
	});
});

describe('select/root/SelectRoot.tsx useTypeahead enabled', () => {
	it('is off while the root is disabled, open or closed', () => {
		expect(commandsOf(listed(single(null)), typed('c', 0), { disabled: true })).toBe('-');
		expect(commandsOf(opened(single(null)), typed('c', 0), { disabled: true })).toBe('-');
	});

	it('stays on for an open read-only popup, where it only moves the highlight', () => {
		expect(commandsOf(opened(single(null)), typed('c', 0), { readOnly: true })).toBe(
			'lit c@2 keyboard, reveal c, focus c',
		);
	});

	it('is off on a closed read-only trigger, where it would commit a value', () => {
		expect(commandsOf(listed(single(null)), typed('c', 0), { readOnly: true })).toBe('-');
	});

	it('is off on the closed trigger of a multiple select', () => {
		expect(commandsOf(listed(multiple()), typed('c', 0))).toBe('-');
	});

	it('is off in an open filterable popup, where the input owns typing', () => {
		expect(commandsOf(opened(single(null)), typed('c', 0), { filterable: true })).toBe('focus input');
	});
});

describe('utils/popups/interactions/useTypeahead.ts', () => {
	it('a new session starts after the selected item, before the highlighted one', () => {
		const entries = [entry('a', 'Bean'), entry('b', 'Banana'), entry('c', 'Berry')];
		const state = after(listed(single('banana'), entries), [{ type: 'popup-opened' }]);
		expect(commandsOf(after(state, [hovered('a')]), typed('b', 0))).toBe('lit c@2 keyboard, reveal c, focus c');
	});

	it('a new session starts after the highlighted item when nothing is selected', () => {
		const entries = [entry('a', 'Bean'), entry('b', 'Banana'), entry('c', 'Berry')];
		const state = after(listed(single(null), entries), [{ type: 'popup-opened' }]);
		expect(commandsOf(after(state, [hovered('a')]), typed('b', 0))).toBe('lit b@1 keyboard, reveal b, focus b');
	});

	it('stops a character key of an open popup and lets it through on a closed trigger', () => {
		expect(step(opened(single(null)), typed('q', 0)).result.handled).toBe(true);
		expect(step(listed(single(null)), typed('q', 0)).result.handled).toBe(false);
	});

	it('Space continues a session in progress and is stopped, open or closed', () => {
		const entries = [entry('a', 'In Bearbeitung'), entry('b', 'In Pruefung')];
		const typing = after(listed(single(null), entries), [typed('i', 0), typed('n', 100)]);
		const spaced = step(typing, typed(' ', 200));
		expect(spaced.result.handled).toBe(true);
		expect(commandsOf(spaced.state, typed('p', 300))).toBe('propose in pruefung none by=keydown');
	});

	it('Space without a session is not typeahead and is not stopped', () => {
		const result = step(opened(single(null)), typed(' ', 0));
		expect(result.result.handled).toBe(false);
		expect(result.commands).toEqual([]);
	});

	it('a session ends 750 ms after its last key', () => {
		const typing = after(listed(single(null)), [typed('c', 0)]);
		expect(step(typing, typed(' ', CONTEXT.typeaheadResetMs)).result.handled).toBe(true);
		expect(step(typing, typed(' ', CONTEXT.typeaheadResetMs + 1)).result.handled).toBe(false);
	});

	it('onBlur: a session ends when focus leaves the trigger and the popup', () => {
		const typing = after(listed(single(null)), [typed('c', 0), { type: 'focus-left' }]);
		expect(step(typing, typed(' ', 100)).result.handled).toBe(false);
	});

	it('resets when the popup opens', () => {
		const typing = after(listed(single(null)), [typed('c', 0), { type: 'popup-opened' }]);
		expect(typing).toMatchObject({ typeahead: BRN_TYPEAHEAD_IDLE });
	});

	it('keeps the closed session while a value is selected, so a second letter narrows the match', () => {
		const entries = [entry('a', 'Cherry'), entry('b', 'Clementine')];
		const first = step(listed(single(null), entries), typed('c', 0));
		const committed = after(first.state, [{ type: 'value-changed', value: single('cherry'), source: 'written' }]);
		expect(commandsOf(committed, typed('l', 100))).toBe('propose clementine none by=keydown');
	});

	it('starts from the first match after the value of a closed select is reset', () => {
		const entries = [entry('a', 'Cherry'), entry('b', 'Clementine')];
		const committed = after(listed(single(null), entries), [
			typed('c', 0),
			{ type: 'value-changed', value: single('cherry'), source: 'written' },
			typed('c', 100),
			{ type: 'value-changed', value: single('clementine'), source: 'written' },
			{ type: 'value-changed', value: single(null), source: 'written' },
		]);
		expect(committed).toMatchObject({ typeahead: BRN_TYPEAHEAD_IDLE });
		expect(commandsOf(committed, typed('c', 200))).toBe('propose cherry none by=keydown');
	});
});

describe('utils/popups/interactions/useTypeahead.ts reset by event', () => {
	const session = (state: State): string => (state.kind === 'destroyed' ? '' : state.typeahead.text);

	it('popup-closed keeps the session while an item is selected', () => {
		const state = after(opened(single('banana')), [typed('c', 0), { type: 'popup-closed' }]);
		expect(session(state)).toBe('c');
	});

	it('popup-closed ends the session when nothing is selected', () => {
		const state = after(opened(single(null)), [typed('c', 0), { type: 'popup-closed' }]);
		expect(session(state)).toBe('');
	});

	it('value-changed on a closed select ends the session only when the new value selects nothing', () => {
		const typing = after(listed(single('banana')), [typed('c', 0)]);
		expect(session(after(typing, [{ type: 'value-changed', value: single('cherry'), source: 'written' }]))).toBe('c');
		expect(session(after(typing, [{ type: 'value-changed', value: single(null), source: 'written' }]))).toBe('');
	});

	it('value-changed on an open popup never ends the session', () => {
		const typing = after(opened(single('banana')), [typed('c', 0)]);
		expect(session(after(typing, [{ type: 'value-changed', value: single(null), source: 'written' }]))).toBe('c');
	});

	it('a change of the items never ends the session, whatever the selection is', () => {
		const typing = after(listed(single(null)), [typed('c', 0)]);
		expect(session(after(typing, [removed('a'), removed('b'), removed('d'), changed(entry('c', 'Cherry'))]))).toBe('c');
	});
});

describe('select/item/SelectItem.tsx onKeyDown and internals/use-button/useButton.ts', () => {
	const onItem = (key: string, at: number): Event => ({
		type: 'key-pressed',
		press: { on: { kind: 'item', key: 'a' }, key, modifiers: [], composing: false, at },
		cause: 'keydown',
	});

	it('Space during a typeahead session continues the search and does not click the item', () => {
		const typing = after(opened(single('banana')), [typed('a', 0)]);
		const result = step(typing, onItem(' ', 100));
		expect(result.result).toEqual({ handled: true, stops: true, request: 'none', decision: 'accepted' });
		expect(describeCommands(result.commands)).toBe('-');
	});

	it('Space activates the item once the session is over', () => {
		const typing = after(opened(single('banana')), [typed('a', 0)]);
		const result = step(typing, onItem(' ', CONTEXT.typeaheadResetMs + 1));
		expect(result.result.request).toBe('close');
		expect(describeCommands(result.commands)).toBe('propose apple item-press by=keydown, click a');
	});

	it('Enter activates the item during a typeahead session', () => {
		const typing = after(opened(single('banana')), [typed('a', 0)]);
		const result = step(typing, onItem('Enter', 100));
		expect(result.result.request).toBe('close');
		expect(describeCommands(result.commands)).toBe('propose apple item-press by=keydown, click a');
	});
});

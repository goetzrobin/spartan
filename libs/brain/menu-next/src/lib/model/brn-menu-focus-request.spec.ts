import { describe, expect, it } from 'vitest';
import { brnMenuHighlightReasonOf, type BrnMenuLoop, type BrnMenuStep } from './brn-menu-model';
import { after, context, ENTRIES, INSIDE, type TestEvent, type TestState } from './brn-menu-table-fixture.test';
import { nextBrnMenuState } from './brn-menu-update';

const browsing: TestEvent[] = [
	...['a', 'b', 'c'].map((item): TestEvent => ({ type: 'item-registered', item })),
	{ type: 'opening', highlight: 'none' },
	{ type: 'rendered', open: true, focus: 'outside', entries: ENTRIES },
	{ type: 'item-focused', item: 'c' },
];
const send = (state: TestState, event: TestEvent, loop: BrnMenuLoop = 'wrap'): BrnMenuStep<string, string> =>
	nextBrnMenuState(state, event, { ...context, loop });
const keyNext: TestEvent = { type: 'key-moved', move: 'next', entries: ENTRIES };
const pointTo = (item: string): TestEvent => ({ type: 'pointer-moved', point: INSIDE, item, focusable: true });
const focusingOf = (state: TestState) =>
	state.kind === 'destroyed' || state.focus.kind === 'virtual' ? null : state.focus.focusing;

const keyed = () => send(after(...browsing), keyNext).state;
const pointed = () => send(after(...browsing), pointTo('b')).state;

describe('the focus a menu asks for, and why the highlight moved', () => {
	it('records a key move as a keyboard request, and its focus as a keyboard highlight', () => {
		const state = keyed();
		expect(focusingOf(state)).toEqual({ item: 'a', reason: 'keyboard' });
		const focused = send(state, { type: 'item-focused', item: 'a' }).state;
		expect(brnMenuHighlightReasonOf(focused)).toBe('keyboard');
	});

	it('records a pointer move as a pointer request, and its focus as a pointer highlight', () => {
		const state = pointed();
		expect(focusingOf(state)).toEqual({ item: 'b', reason: 'pointer' });
		expect(brnMenuHighlightReasonOf(send(state, { type: 'item-focused', item: 'b' }).state)).toBe('pointer');
	});

	it('gives no reason to a focus that answers no request', () => {
		const state = send(keyed(), { type: 'item-focused', item: 'b' }).state;
		expect(brnMenuHighlightReasonOf(state)).toBe('none');
	});

	it('keeps the reason while the highlight stays where it is', () => {
		const state = send(keyed(), { type: 'item-focused', item: 'a' }).state;
		expect(brnMenuHighlightReasonOf(send(state, { type: 'item-registered', item: 'd' }).state)).toBe('keyboard');
	});

	it('ends the request when any item reports a focus', () => {
		expect(focusingOf(send(keyed(), { type: 'item-focused', item: 'b' }).state)).toBeNull();
	});

	it('ends the request when the item it names blurs', () => {
		expect(focusingOf(send(pointed(), { type: 'item-blurred', item: 'b' }).state)).toBeNull();
		expect(focusingOf(send(pointed(), { type: 'item-blurred', item: 'a' }).state)).toEqual({
			item: 'b',
			reason: 'pointer',
		});
	});

	it('ends the request when the item it names goes away', () => {
		expect(focusingOf(send(pointed(), { type: 'item-unregistered', item: 'b' }).state)).toBeNull();
	});

	it('replaces the request with the next one a step asks for', () => {
		expect(focusingOf(send(pointed(), keyNext).state)).toEqual({ item: 'a', reason: 'keyboard' });
	});

	it('ends a pointer request when the pointer leaves its item, and leaves a keyboard request', () => {
		const left = (item: string): TestEvent => ({ type: 'pointer-left-item', item, toItem: true, submenuOpen: false });
		expect(focusingOf(send(pointed(), left('b')).state)).toBeNull();
		expect(focusingOf(send(keyed(), left('a')).state)).toEqual({ item: 'a', reason: 'keyboard' });
	});

	it('ends a pointer request when the pointer leaves the popup, and leaves a keyboard request', () => {
		expect(focusingOf(send(pointed(), { type: 'popup-pointer-left' }).state)).toBeNull();
		expect(focusingOf(send(keyed(), { type: 'popup-pointer-left' }).state)).toEqual({
			item: 'a',
			reason: 'keyboard',
		});
	});

	it('ends a popup request when the highlighted item goes away before its blur', () => {
		const left = send(after(...browsing), { type: 'pointer-left-item', item: 'c', toItem: false, submenuOpen: false });
		expect(focusingOf(send(left.state, { type: 'item-unregistered', item: 'c' }).state)).toBeNull();
		expect(focusingOf(send(left.state, { type: 'item-unregistered', item: 'a' }).state)).toEqual({
			item: null,
			reason: 'pointer',
		});
	});

	it('keeps no request in a closed menu', () => {
		const closed = after(...browsing, { type: 'closed' });
		expect(focusingOf(send(closed, keyNext).state)).toBeNull();
	});

	it('ends the request when the menu closes', () => {
		expect(focusingOf(send(keyed(), { type: 'closed' }).state)).toBeNull();
	});

	it('asks for nothing when the target already has the highlight', () => {
		const atLast = send(after(...browsing), keyNext, 'stop');
		expect(atLast.commands).toEqual([{ type: 'focus-item', item: 'c', scroll: 'reveal' }]);
		expect(focusingOf(atLast.state)).toBeNull();
		const onHighlighted = send(after(...browsing), pointTo('c'));
		expect(onHighlighted.result.pointer).toBe('free');
		expect(focusingOf(onHighlighted.state)).toBeNull();
	});

	it('records a popup request when the pointer leaves the highlighted item, and its blur as a pointer change', () => {
		const left = send(after(...browsing), { type: 'pointer-left-item', item: 'c', toItem: false, submenuOpen: false });
		expect(left.commands).toContainEqual({ type: 'focus-popup' });
		expect(focusingOf(left.state)).toEqual({ item: null, reason: 'pointer' });
		const blurred = send(left.state, { type: 'item-blurred', item: 'c' }).state;
		expect(blurred).toMatchObject({ focus: { highlighted: null, highlightReason: 'pointer', focusing: null } });
	});
});

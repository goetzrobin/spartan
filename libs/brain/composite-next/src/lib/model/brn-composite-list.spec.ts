import { describe, expect, it } from 'vitest';
import { brnCompositeItems } from './brn-composite-derived';
import {
	brnCompositeBlocked,
	type BrnCompositeListStep,
	brnCompositeNextIndex,
	brnCompositeSlots,
	type BrnCompositeView,
} from './brn-composite-list';
import { brnInitialCompositeState } from './brn-composite-model';
import { nextBrnCompositeState } from './brn-composite-steps';
import { CONTEXT, entry, INPUTS, type Item, items, show, state, steps } from './brn-composite-table-fixture.test';

function view(names: string, disabledIndices: readonly number[] | null = null): BrnCompositeView<Item> {
	return { slots: brnCompositeSlots(items(names)), disabledIndices };
}

const LOOPING: Omit<BrnCompositeListStep, 'decrement'> = { loopFocus: true, allowEscape: false };

describe('getNextListIndex', () => {
	it('steps to the adjacent index [cmp-5]', () => {
		expect(brnCompositeNextIndex(view('abc'), 0, { ...LOOPING, decrement: false })).toEqual({
			index: 1,
			wrapped: false,
		});
		expect(brnCompositeNextIndex(view('abc'), 1, { ...LOOPING, decrement: true })).toEqual({
			index: 0,
			wrapped: false,
		});
	});

	it('wraps at either end when looping [cmp-6]', () => {
		expect(brnCompositeNextIndex(view('abc'), 2, { ...LOOPING, decrement: false })).toEqual({
			index: 0,
			wrapped: true,
		});
		expect(brnCompositeNextIndex(view('abc'), 0, { ...LOOPING, decrement: true })).toEqual({ index: 2, wrapped: true });
	});

	it('stays at either end without looping [cmp-7]', () => {
		const options = { loopFocus: false, allowEscape: false };
		expect(brnCompositeNextIndex(view('abc'), 2, { ...options, decrement: false }).index).toBe(2);
		expect(brnCompositeNextIndex(view('abc'), 0, { ...options, decrement: true }).index).toBe(0);
	});

	it('leaves the list at either end when escaping is allowed [cmp-8]', () => {
		const options = { loopFocus: true, allowEscape: true };
		expect(brnCompositeNextIndex(view('abc'), 2, { ...options, decrement: false }).index).toBe(-1);
		expect(brnCompositeNextIndex(view('abc'), 0, { ...options, decrement: true }).index).toBe(-1);
	});

	it('enters the list at the far end from outside it [cmp-9]', () => {
		const options = { loopFocus: true, allowEscape: true };
		expect(brnCompositeNextIndex(view('abc'), -1, { ...options, decrement: false }).index).toBe(0);
		expect(brnCompositeNextIndex(view('abc'), -1, { ...options, decrement: true }).index).toBe(2);
	});

	it('skips disabled indices [cmp-10]', () => {
		expect(brnCompositeNextIndex(view('abcd', [1, 2]), 0, { ...LOOPING, decrement: false }).index).toBe(3);
	});
});

describe('which items cannot take the highlight', () => {
	it('always treats natively disabled elements as disabled, unlike aria-disabled ones [cmp-4]', () => {
		const entries = [entry('native', {}, { nativeDisabled: true }), entry('aria', { disabled: true })];
		const byItems: BrnCompositeView<Item> = { slots: brnCompositeSlots(entries), disabledIndices: null };
		expect(brnCompositeBlocked(byItems, 0)).toBe(true);
		expect(brnCompositeBlocked(byItems, 1)).toBe(true);
		const byIndices: BrnCompositeView<Item> = { ...byItems, disabledIndices: [] };
		expect(brnCompositeBlocked(byIndices, 0)).toBe(true);
		expect(brnCompositeBlocked(byIndices, 1)).toBe(false);
	});

	it('lets an item that is focusable when disabled take the highlight [ng-cmp-1]', () => {
		const entries = [entry('a', { disabled: true, focusableWhenDisabled: true }), entry('b', { disabled: true })];
		const slots = brnCompositeSlots(entries);
		expect(brnCompositeBlocked({ slots, disabledIndices: null }, 0)).toBe(false);
		expect(brnCompositeBlocked({ slots, disabledIndices: null }, 1)).toBe(true);
	});
});

describe('index-addressed slots', () => {
	it('registers explicitly indexed items in their index-addressed slots [cmp-59]', () => {
		const shown = state('defaulted', 0, [entry('c', { index: 2 }), entry('a', { index: 0 })]);
		expect(brnCompositeItems(shown)).toEqual(['a', null, 'c']);
	});

	it('reserves explicit slots when assigning automatic indexes [cmp-60]', () => {
		const shown = state('defaulted', 0, [entry('x'), entry('one', { index: 1 }), entry('y'), entry('z')]);
		expect(brnCompositeItems(shown)).toEqual(['x', 'one', 'y', 'z']);
	});

	it('does not register negative explicit indexes [cmp-64]', () => {
		const shown = state('defaulted', 0, [entry('gone', { index: -1 }), entry('a')]);
		expect(brnCompositeItems(shown)).toEqual(['a']);
	});

	it('re-registers an item when its explicit index changes or is removed [cmp-69]', () => {
		const start = state('defaulted', 0, [entry('a'), entry('b', { index: 3 })]);
		const moved = steps(start, [{ type: 'item-input-changed', item: 'b', inputs: { index: 2 } }]);
		expect(brnCompositeItems(moved)).toEqual(['a', null, 'b']);
		const automatic = steps(moved, [{ type: 'item-input-changed', item: 'b', inputs: { index: null } }]);
		expect(brnCompositeItems(automatic)).toEqual(['a', 'b']);
	});

	it('resolves an automatic index when the equivalent explicit index is removed [cmp-70]', () => {
		const start = state('defaulted', 0, [entry('a'), entry('b', { index: 1 })]);
		const automatic = steps(start, [{ type: 'item-input-changed', item: 'b', inputs: { index: null } }]);
		expect(brnCompositeItems(automatic)).toEqual(['a', 'b']);
		expect(show(automatic)).toBe('defaulted@0 [a b]');
	});

	it('publishes an empty list once and settles it on later flushes [cmp-93]', () => {
		const empty = brnInitialCompositeState<Item>();
		const observed = nextBrnCompositeState(empty, { type: 'items-observed', observed: [], rootVisible: true }, CONTEXT);
		expect(observed.state).toBe(empty);
		expect(observed.commands).toEqual([]);
		const filled = steps(empty, [{ type: 'item-added', item: 'a', inputs: INPUTS }]);
		const emptied = steps(filled, [{ type: 'item-removed', item: 'a' }]);
		expect(brnCompositeItems(emptied)).toEqual([]);
		expect(nextBrnCompositeState(emptied, { type: 'item-removed', item: 'a' }, CONTEXT).state).toBe(emptied);
	});

	it('lets an owner drive the list and items register without a provider [cmp-92]', () => {
		const driven = steps(brnInitialCompositeState<Item>(), [
			{ type: 'item-added', item: 'b', inputs: INPUTS },
			{ type: 'item-added', item: 'a', inputs: INPUTS },
			{
				type: 'items-observed',
				observed: ['a', 'b'].map((item) => ({ item, measure: entry(item).measure })),
				rootVisible: true,
			},
		]);
		expect(brnCompositeItems(driven)).toEqual(['a', 'b']);
	});
});

describe('focus leaving', () => {
	it('moves the tab stop off an item that was disabled while it had focus, once focus leaves [ng-cmp-33]', () => {
		const start = state('focused', 1, [entry('a'), entry('b'), entry('c')]);
		const disabled = steps(start, [{ type: 'item-input-changed', item: 'b', inputs: { disabled: true } }]);
		expect(show(disabled)).toBe('focused@1 [a b(d) c]');
		expect(show(steps(disabled, [{ type: 'focus-left' }]))).toBe('pointed@0 [a b(d) c]');
		expect(show(steps(start, [{ type: 'focus-left' }]))).toBe('pointed@1 [a b c]');
	});
});

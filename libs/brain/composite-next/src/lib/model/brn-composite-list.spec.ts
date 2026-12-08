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
import { CONTEXT, entry, INPUTS, type Item, items, run, show, state, steps } from './brn-composite-table-fixture.test';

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
		const emptied = steps(filled, [{ type: 'item-removed', item: 'a', rootConnected: true }]);
		expect(brnCompositeItems(emptied)).toEqual([]);
		expect(
			nextBrnCompositeState(emptied, { type: 'item-removed', item: 'a', rootConnected: true }, CONTEXT).state,
		).toBe(emptied);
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

describe('asking where a loop goes', () => {
	const press = {
		type: 'key-pressed',
		key: 'ArrowDown',
		modifiers: [],
		caret: { kind: 'none' },
		direction: 'ltr',
		cancelled: false,
	} as const;

	it('asks for the loop target and moves to the answer [ng-cmp-34]', () => {
		const start = state('pointed', 2, items('abc'));
		expect(run(start, press, { asksLoopTarget: true })).toBe(
			'pointed@2 [a b c] asking 2>0 | prevent+stop | ask ArrowDown 2>0',
		);
		const asking = steps(start, [press], { asksLoopTarget: true });
		expect(run(asking, { type: 'loop-target-resolved', index: 1 }, { asksLoopTarget: true })).toBe(
			'pointed@1 [a b c] | prevent+stop | report 1, scroll b, focus b',
		);
		expect(run(asking, { type: 'loop-target-resolved', index: 2 }, { asksLoopTarget: true })).toBe(
			'pointed@2 [a b c] | - | -',
		);
		expect(run(start, { type: 'loop-target-resolved', index: 1 }, { asksLoopTarget: true })).toBe('same | - | -');
	});

	it('does not ask without a loop target, or when the key does not loop [ng-cmp-35]', () => {
		const start = state('pointed', 2, items('abc'));
		expect(run(start, press)).toBe('pointed@0 [a b c] | prevent+stop | report 0, scroll a, focus a');
		expect(run(state('pointed', 1, items('abc')), press, { asksLoopTarget: true })).toBe(
			'pointed@2 [a b c] | prevent+stop | report 2, scroll c, focus c',
		);
	});
});

describe('the first look at the page', () => {
	const look = {
		type: 'items-observed',
		observed: ['a', 'b', 'c'].map((item) => ({ item, measure: entry(item).measure })),
		rootVisible: true,
	} as const;

	it('scrolls to the active item once, when the items are first seen in the page [ng-cmp-36]', () => {
		const start = state('defaulted', 2, [entry('a'), entry('b'), entry('c', { active: true })], { observed: false });
		expect(run(start, look)).toBe('defaulted@2 [a b c(*)] | - | scroll c');
		expect(run(steps(start, [look]), look)).toBe('same | - | -');
		expect(run(state('defaulted', 0, items('abc'), { observed: false }), look)).toBe('defaulted@0 [a b c] | - | -');
	});
});

describe('teardown', () => {
	it('reports nothing when an item leaves a root that is no longer in the page [ng-cmp-37]', () => {
		const start = state('focused', 2, items('abc'));
		expect(run(start, { type: 'item-removed', item: 'c', rootConnected: false })).toBe('pointed@0 [a b] | - | -');
		expect(run(start, { type: 'item-removed', item: 'c', rootConnected: true })).toBe('pointed@0 [a b] | - | report 0');
	});
});

describe('a default tab stop', () => {
	it('does not stay on an empty slot when the list shrinks [ng-cmp-41]', () => {
		const cleared = steps(state('defaulted', 0, items('abc')), [
			{ type: 'item-input-changed', item: 'c', inputs: { active: true } },
			{ type: 'item-input-changed', item: 'c', inputs: { active: false } },
		]);
		expect(show(cleared)).toBe('defaulted@2 [a b c]');
		expect(run(cleared, { type: 'item-removed', item: 'a', rootConnected: true })).toBe(
			'defaulted@1 [b c] | - | report 1',
		);
		const waiting = state('defaulted', 2, items('ab'));
		expect(run(waiting, { type: 'item-added', item: 'c', inputs: INPUTS })).toBe('defaulted@2 [a b c] | - | -');
		expect(run(waiting, { type: 'item-removed', item: 'b', rootConnected: true })).toBe(
			'defaulted@0 [a] | - | report 0',
		);
	});
});

describe('slots without an item', () => {
	const sparse = [entry('one', { index: 1 }), entry('three', { index: 3 })];
	const right = {
		type: 'key-pressed',
		key: 'ArrowRight',
		modifiers: [],
		caret: { kind: 'none' },
		direction: 'ltr',
		cancelled: false,
	} as const;

	it('never holds the tab stop and is never where a key lands [ng-cmp-42]', () => {
		const start = steps(brnInitialCompositeState<Item>(), [
			{ type: 'item-added', item: 'one', inputs: { ...INPUTS, index: 1 } },
			{ type: 'item-added', item: 'three', inputs: { ...INPUTS, index: 3 } },
		]);
		expect(show(start)).toBe('defaulted@1 [_ one(#1) _ three(#3)]');
		const focused = state('focused', 1, sparse);
		expect(run(focused, right)).toBe(
			'pointed@3 [_ one(#1) _ three(#3)] | prevent+stop | report 3, scroll three, focus three',
		);
		expect(run(state('focused', 3, sparse), right)).toBe(
			'pointed@1 [_ one(#1) _ three(#3)] | prevent+stop | report 1, scroll one, focus one',
		);
	});

	it('keeps waiting for an index past the last item, and ignores a negative one [ng-cmp-43]', () => {
		const waiting = state('defaulted', 2, items('ab'));
		expect(run(waiting, { type: 'tab-stop-sync-requested' })).toBe('same | - | -');
		expect(run(state('pointed', 1, items('abc')), { type: 'highlight-requested', index: -1 })).toBe('same | - | -');
	});
});

describe('one rule for what can take the highlight', () => {
	it('keeps following an item whose explicit index is swapped with another [ng-cmp-44]', () => {
		const start = state('focused', 0, [entry('a', { index: 0 }), entry('b', { index: 1 })]);
		const swapped = steps(start, [
			{ type: 'item-input-changed', item: 'a', inputs: { index: 1 } },
			{ type: 'item-input-changed', item: 'b', inputs: { index: 0 } },
		]);
		expect(show(swapped)).toBe('focused@1 [b(#0) a(#1)]');
	});

	it('applies the same rule to a press and to hover as to the keys [ng-cmp-45]', () => {
		const off = state('pointed', 0, items('abc'), { disabledIndices: [1] });
		expect(run(off, { type: 'item-pressed', item: 'b' })).toBe('same | - | -');
		expect(run(off, { type: 'item-hovered', item: 'b' }, { highlightItemOnHover: true })).toBe('same | - | -');
		const reachable = state('pointed', 0, [entry('a'), entry('b', { disabled: true, focusableWhenDisabled: true })]);
		expect(run(reachable, { type: 'item-pressed', item: 'b' })).toBe('pointed@1 [a b(d+)] | - | report 1');
		expect(run(reachable, { type: 'item-hovered', item: 'b' }, { highlightItemOnHover: true })).toBe(
			'same | - | focus b',
		);
	});
});

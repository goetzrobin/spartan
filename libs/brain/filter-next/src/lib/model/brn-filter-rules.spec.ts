import type { BrnOpenHighlight } from '@spartan-ng/brain/core';
import { describe, expect, it } from 'vitest';
import {
	brnFilterClearShown,
	brnFilterEmpty,
	brnFilterGroupHidden,
	brnFilterHighlighted,
	brnFilterInputHighlighted,
	brnFilterInputValue,
	brnFilterItemMatched,
	brnFilterItemVisible,
	brnFilterQuery,
	brnFilterVisibleKeys,
} from './brn-filter-derived';
import {
	type BrnFilterCommand,
	type BrnFilterContext,
	type BrnFilterEntry,
	type BrnFilterMatching,
	brnInitialFilterState,
	brnInlineFilterState,
} from './brn-filter-model';
import { nextBrnFilterState } from './brn-filter-steps';
import {
	CONTEXT,
	type Event,
	type Key,
	MATCHING,
	type State,
	after,
	entry,
	press,
} from './brn-filter-table-fixture.test';

const FRUIT = [entry('a', 'Apple'), entry('b', 'Banana'), entry('c', 'Cherry')];

function registered(entries: readonly BrnFilterEntry<Key>[]): Event[] {
	return entries.map((item) => ({ type: 'item-registered', entry: item }));
}

function opened(anchor: BrnOpenHighlight = 'none', modality: 'keyboard' | 'pointer' = 'pointer'): Event {
	return { type: 'popup-opened', modality, anchor: { kind: anchor } };
}

function typed(value: string): Event[] {
	return [
		{ type: 'change-accepted', value, reason: value === '' ? 'input-clear' : 'input-change' },
		{ type: 'value-changed', value },
	];
}

function commandsOf(state: State, event: Event, context: BrnFilterContext = CONTEXT): readonly BrnFilterCommand<Key>[] {
	return nextBrnFilterState(state, event, context).commands;
}

function start(value = '', ...events: Event[]): State {
	return after(brnInitialFilterState<Key>(value, MATCHING), events);
}

describe('opening with a query', () => {
	it('filters the items as they register after the popup opened', () => {
		const state = start('an', opened(), ...registered(FRUIT));
		expect(brnFilterVisibleKeys(state, null)).toEqual(['b']);
		expect(brnFilterEmpty(state)).toBe(false);
	});

	it('is empty until an item has registered', () => {
		const state = start('an', opened());
		expect(brnFilterEmpty(state)).toBe(true);
	});

	it('trims the query, and a query of spaces filters nothing', () => {
		expect(brnFilterQuery(start('  an ', opened(), ...registered(FRUIT)), CONTEXT.normalizeQuery)).toBe('an');
		expect(brnFilterVisibleKeys(start('   ', opened(), ...registered(FRUIT)), null)).toEqual(['a', 'b', 'c']);
	});

	it('highlights the first visible item of a keyboard open once it has registered', () => {
		const state = start('an', opened('first', 'keyboard'), ...registered(FRUIT));
		expect(brnFilterHighlighted(state)).toBe('b');
	});

	it('highlights the last item of a keyboard open that asks for the end', () => {
		expect(brnFilterHighlighted(start('', opened('last', 'keyboard'), ...registered(FRUIT)))).toBe('c');
	});

	it('highlights the item a consumer names, such as the selected one, when it registers', () => {
		const state = start('', { type: 'popup-opened', modality: 'keyboard', anchor: { kind: 'item', key: 'b' } });
		expect(brnFilterHighlighted(after(state, registered(FRUIT)))).toBe('b');
	});

	it('stops following the opening highlight once the user moves it', () => {
		const state = start('', opened('first', 'keyboard'), ...registered(FRUIT.slice(1)), {
			type: 'key-pressed',
			press: press('ArrowDown'),
		});
		expect(brnFilterHighlighted(state)).toBe('c');
		const later = after(state, [{ type: 'item-registered', entry: entry('d', 'Date') }]);
		expect(brnFilterHighlighted(later)).toBe('c');
	});
});

describe('opening over items that are already registered', () => {
	const kept = start('an', ...registered(FRUIT));

	it('highlights the first match of the query with autoHighlight', () => {
		const auto: BrnFilterContext = { ...CONTEXT, autoHighlight: true };
		const step = nextBrnFilterState(kept, opened(), auto);
		expect(brnFilterHighlighted(step.state)).toBe('b');
		expect(step.commands).toEqual([{ type: 'report-highlight', key: 'b', index: 0, reason: 'none' }]);
	});

	it('highlights nothing without a query unless autoHighlight is always', () => {
		const plain = start('', ...registered(FRUIT));
		expect(brnFilterHighlighted(after(plain, [opened()], { ...CONTEXT, autoHighlight: true }))).toBeNull();
		expect(brnFilterHighlighted(after(plain, [opened()], { ...CONTEXT, autoHighlight: 'always' }))).toBe('a');
	});

	it('highlights nothing without autoHighlight', () => {
		expect(brnFilterHighlighted(after(kept, [opened()]))).toBeNull();
	});
});

describe('a list without a popup', () => {
	it('starts open, filters as items register and never closes on its own', () => {
		const inline = after(brnInlineFilterState<Key>('an', MATCHING), registered(FRUIT), {
			...CONTEXT,
			autoHighlight: 'always',
		});
		expect(inline.kind).toBe('open');
		expect(brnFilterVisibleKeys(inline, null)).toEqual(['b']);
		expect(brnFilterHighlighted(inline)).toBe('b');
	});
});

describe('a change of the filter function', () => {
	const open = start('an', opened(), ...registered(FRUIT));

	it('filters again with the new function', () => {
		const off = after(open, [{ type: 'matching-input-changed', matching: { kind: 'off' } }]);
		expect(brnFilterVisibleKeys(off, null)).toEqual(['a', 'b', 'c']);
		const starts: BrnFilterMatching = { kind: 'test', test: (text) => text.startsWith('C') };
		expect(brnFilterVisibleKeys(after(off, [{ type: 'matching-input-changed', matching: starts }]), null)).toEqual([
			'c',
		]);
	});
});

describe('autoHighlight', () => {
	const auto: BrnFilterContext = { ...CONTEXT, autoHighlight: true };
	const always: BrnFilterContext = { ...CONTEXT, autoHighlight: 'always' };

	it('highlights the first match while the query is not empty, and nothing for an empty query', () => {
		const open = after(brnInitialFilterState<Key>('', MATCHING), [opened(), ...registered(FRUIT)], auto);
		expect(brnFilterHighlighted(open)).toBeNull();
		const filtered = after(open, typed('an'), auto);
		expect(brnFilterHighlighted(filtered)).toBe('b');
		expect(brnFilterHighlighted(after(filtered, typed(''), auto))).toBeNull();
	});

	it('returns to the first match when the query changes, also when the matches stay the same', () => {
		const open = after(brnInitialFilterState<Key>('', MATCHING), [opened(), ...registered(FRUIT), ...typed('a')], auto);
		const moved = after(open, [{ type: 'key-pressed', press: press('ArrowDown') }], auto);
		expect(brnFilterHighlighted(moved)).toBe('b');
		expect(brnFilterHighlighted(after(moved, typed('A'), auto))).toBe('a');
		expect(brnFilterHighlighted(after(moved, typed('an'), auto))).toBe('b');
	});

	it('keeps the highlight when an edit leaves the trimmed query as it was', () => {
		const open = after(brnInitialFilterState<Key>('', MATCHING), [opened(), ...registered(FRUIT), ...typed('a')], auto);
		const moved = after(open, [{ type: 'key-pressed', press: press('ArrowDown') }], auto);
		expect(brnFilterHighlighted(after(moved, typed('a '), auto))).toBe('b');
	});

	it('always highlights the first item, also without a query', () => {
		const open = after(brnInitialFilterState<Key>('', MATCHING), [opened(), ...registered(FRUIT)], always);
		expect(brnFilterHighlighted(open)).toBe('a');
		expect(brnFilterHighlighted(after(open, typed('ch'), always))).toBe('c');
		expect(brnFilterHighlighted(after(open, [...typed('ch'), ...typed('')], always))).toBe('a');
	});

	it('seeds the first item when the consumer filters the items itself', () => {
		const external = always;
		const open = after(brnInitialFilterState<Key>('x', { kind: 'off' }), [opened(), ...registered(FRUIT)], external);
		expect(brnFilterHighlighted(open)).toBe('a');
		const replaced = after(
			open,
			[{ type: 'items-input-changed', entries: [entry('z', 'Zucchini')], groups: [] }],
			external,
		);
		expect(brnFilterHighlighted(replaced)).toBe('z');
	});

	it('wraps at the ends of the list instead of returning to the input', () => {
		const open = after(brnInitialFilterState<Key>('', MATCHING), [opened(), ...registered(FRUIT)], always);
		expect(brnFilterHighlighted(after(open, [{ type: 'key-pressed', press: press('ArrowUp') }], always))).toBe('c');
	});

	it('picks the first enabled item when disabled items are skipped', () => {
		const skipping: BrnFilterContext = { ...always, skipDisabled: true };
		const list = [entry('a', 'Apple', { disabled: true }), entry('b', 'Banana')];
		expect(
			brnFilterHighlighted(after(brnInitialFilterState<Key>('', MATCHING), [opened(), ...registered(list)], skipping)),
		).toBe('b');
	});
});

describe('a highlight is positional without autoHighlight', () => {
	const open = start('', opened(), ...registered(FRUIT), { type: 'highlight-requested', key: 'b', reason: 'keyboard' });

	it('stays when an item is appended after it', () => {
		const next = after(open, [{ type: 'item-registered', entry: entry('d', 'Date') }]);
		expect(brnFilterHighlighted(next)).toBe('b');
	});

	it('is cleared when another item takes its position', () => {
		expect(brnFilterHighlighted(after(open, [{ type: 'item-removed', key: 'a' }]))).toBeNull();
		expect(brnFilterHighlighted(after(open, [{ type: 'items-ordered', keys: ['b', 'a', 'c'] }]))).toBeNull();
	});

	it('is cleared by an accepted change of the query, also when a controlled value ignores the change', () => {
		const step = nextBrnFilterState(open, { type: 'change-accepted', value: 'x', reason: 'input-change' }, CONTEXT);
		expect(brnFilterHighlighted(step.state)).toBeNull();
		expect(brnFilterInputValue(step.state)).toBe('');
		expect(step.commands).toEqual([{ type: 'report-highlight', key: null, index: -1, reason: 'none' }]);
	});

	it('survives the text of another item changing', () => {
		const next = after(open, [{ type: 'item-changed', entry: entry('c', 'Cranberry') }]);
		expect(brnFilterHighlighted(next)).toBe('b');
	});
});

describe('keyboard navigation from the input', () => {
	const open = start('', opened(), ...registered(FRUIT));

	it('enters the list at the first item with ArrowDown and at the last with ArrowUp', () => {
		expect(brnFilterHighlighted(after(open, [{ type: 'key-pressed', press: press('ArrowDown') }]))).toBe('a');
		expect(brnFilterHighlighted(after(open, [{ type: 'key-pressed', press: press('ArrowUp') }]))).toBe('c');
	});

	it('returns to the input from either end', () => {
		const first = after(open, [{ type: 'key-pressed', press: press('ArrowDown') }]);
		const step = nextBrnFilterState(first, { type: 'key-pressed', press: press('ArrowUp') }, CONTEXT);
		expect(brnFilterHighlighted(step.state)).toBeNull();
		expect(
			brnFilterInputHighlighted(after(step.state, [{ type: 'input-focused', from: 'elsewhere', refocus: false }])),
		).toBe(true);
	});

	it('stops at the ends when the list does not loop', () => {
		const clamped: BrnFilterContext = { ...CONTEXT, loopFocus: false };
		const last = after(open, [{ type: 'move-requested', move: 'last' }], clamped);
		expect(brnFilterHighlighted(after(last, [{ type: 'key-pressed', press: press('ArrowDown') }], clamped))).toBe('c');
	});

	it('reaches a disabled item, and skips it when the consumer asks for that', () => {
		const list = [entry('a', 'Apple'), entry('b', 'Banana', { disabled: true }), entry('c', 'Cherry')];
		const first = start('', opened(), ...registered(list), { type: 'move-requested', move: 'first' });
		const down: Event = { type: 'key-pressed', press: press('ArrowDown') };
		expect(brnFilterHighlighted(after(first, [down]))).toBe('b');
		expect(brnFilterHighlighted(after(first, [down], { ...CONTEXT, skipDisabled: true }))).toBe('c');
	});

	it('jumps to the ends with Home and End only on a highlight in an empty input', () => {
		const first = after(open, [{ type: 'key-pressed', press: press('ArrowDown') }]);
		const end = nextBrnFilterState(first, { type: 'key-pressed', press: press('End') }, CONTEXT);
		expect(brnFilterHighlighted(end.state)).toBe('c');
		expect(end.result).toEqual({ action: 'navigate', preventDefault: true, stopPropagation: false });
		expect(nextBrnFilterState(open, { type: 'key-pressed', press: press('End') }, CONTEXT).result.action).toBe('edit');
	});

	it('enters a horizontal list from the input with a vertical arrow', () => {
		const horizontal: BrnFilterContext = { ...CONTEXT, orientation: 'horizontal' };
		const step = nextBrnFilterState(open, { type: 'key-pressed', press: press('ArrowUp') }, horizontal);
		expect(brnFilterHighlighted(step.state)).toBe('c');
		expect(step.result).toEqual({ action: 'enter-list', preventDefault: true, stopPropagation: true });
		const empty = nextBrnFilterState(
			start('', opened()),
			{ type: 'key-pressed', press: press('ArrowDown') },
			horizontal,
		);
		expect(empty.result).toEqual({ action: 'enter-list', preventDefault: false, stopPropagation: true });
	});

	it('moves against the reading direction in a right-to-left horizontal list', () => {
		const rtl: BrnFilterContext = { ...CONTEXT, orientation: 'horizontal', direction: 'rtl' };
		const first = after(open, [{ type: 'move-requested', move: 'first' }], rtl);
		expect(brnFilterHighlighted(after(first, [{ type: 'key-pressed', press: press('ArrowLeft') }], rtl))).toBe('b');
	});

	it('leaves a submenu key to the host when the highlighted item opens a submenu', () => {
		const list = [entry('s', 'Share', { opensSubmenu: true })];
		const on = start('', opened('first', 'keyboard'), ...registered(list));
		const step = nextBrnFilterState(on, { type: 'key-pressed', press: press('ArrowRight') }, CONTEXT);
		expect(step.result).toEqual({ action: 'submenu', preventDefault: true, stopPropagation: true });
		expect(step.commands).toEqual([]);
	});

	it('shows the focus ring on the input only while no item is highlighted from the keyboard', () => {
		const focused = after(open, [{ type: 'input-focused', from: 'elsewhere', refocus: false }]);
		expect(brnFilterInputHighlighted(focused)).toBe(true);
		const down = after(focused, [{ type: 'key-pressed', press: press('ArrowDown') }]);
		expect(brnFilterInputHighlighted(down)).toBe(false);
		expect(brnFilterInputHighlighted(after(down, [{ type: 'list-pointed' }]))).toBe(true);
		expect(brnFilterInputHighlighted(after(down, [{ type: 'input-blurred' }]))).toBe(false);
	});
});

describe('closing with a query', () => {
	const open = start('', opened(), ...registered(FRUIT), ...typed('an'));
	const closing = after(open, [{ type: 'popup-closed' }]);

	it('holds the query and the filtered items while the popup animates out', () => {
		expect(closing.kind).toBe('closing');
		expect(brnFilterInputValue(closing)).toBe('an');
		expect(brnFilterVisibleKeys(closing, null)).toEqual(['b']);
		expect(brnFilterClearShown(closing)).toBe(true);
	});

	it('ignores an edit made while the popup closes', () => {
		expect(commandsOf(closing, { type: 'input-edited', value: 'x', composing: false })).toEqual([]);
		expect(commandsOf(closing, { type: 'key-pressed', press: press('ArrowDown') })).toEqual([]);
	});

	it('asks to reset the value once the popup is gone, and keeps filtering until the value changes', () => {
		const step = nextBrnFilterState(closing, { type: 'popup-hidden' }, CONTEXT);
		expect(step.commands).toEqual([{ type: 'propose-value', value: '', reason: 'popup-close' }]);
		expect(brnFilterVisibleKeys(step.state, null)).toEqual(['b']);
		const reset = after(step.state, [{ type: 'value-changed', value: '' }]);
		expect(brnFilterVisibleKeys(reset, null)).toEqual(['a', 'b', 'c']);
		expect(brnFilterClearShown(reset)).toBe(false);
	});

	it('asks for the reset when a reopen interrupts the exit', () => {
		const step = nextBrnFilterState(closing, opened(), CONTEXT);
		expect(step.state.kind).toBe('open');
		expect(step.commands).toEqual([{ type: 'propose-value', value: '', reason: 'popup-close' }]);
	});

	it('keeps the opening highlight of a keyboard reopen when the reset is accepted', () => {
		const reopened = after(
			closing,
			[opened('first', 'keyboard'), ...typed('')].map((event) =>
				event.type === 'change-accepted' ? { ...event, reason: 'popup-close' as const } : event,
			),
		);
		expect(brnFilterHighlighted(reopened)).toBe('a');
	});

	it('closes at once without a query', () => {
		const empty = after(start('', opened(), ...registered(FRUIT)), [{ type: 'popup-closed' }]);
		expect(empty.kind).toBe('closed');
	});

	it('still filters by a controlled value that the reset did not change', () => {
		const kept = after(closing, [{ type: 'popup-hidden' }, opened()]);
		expect(brnFilterVisibleKeys(kept, null)).toEqual(['b']);
	});
});

describe('IME composition', () => {
	const open = start('', opened('first', 'keyboard'), ...registered(FRUIT));

	it('proposes nothing for an edit that belongs to a composition, and the composed text when it ends', () => {
		expect(commandsOf(open, { type: 'input-edited', value: 'あ', composing: true })).toEqual([]);
		expect(commandsOf(open, { type: 'composition-ended', value: '亜' })).toEqual([
			{ type: 'propose-value', value: '亜', reason: 'input-change' },
		]);
	});

	it('proposes an edit that belongs to no composition', () => {
		expect(commandsOf(open, { type: 'input-edited', value: 'a', composing: false })).toEqual([
			{ type: 'propose-value', value: 'a', reason: 'input-change' },
		]);
	});

	it('leaves the Enter that commits a composition to the input, with an item highlighted', () => {
		const step = nextBrnFilterState(open, { type: 'key-pressed', press: press('Enter', { composing: true }) }, CONTEXT);
		expect(brnFilterHighlighted(open)).toBe('a');
		expect(step.commands).toEqual([]);
		expect(step.result).toEqual({ action: 'ignore', preventDefault: false, stopPropagation: false });
	});
});

describe('retained items and groups', () => {
	const list = [
		entry('a', 'Apple', { group: 'fruit' }),
		entry('s', 'Share', { group: 'actions', retained: true, opensSubmenu: true }),
	];
	const open = start(
		'',
		{ type: 'group-registered', group: { key: 'fruit', parent: null, retained: false } },
		{ type: 'group-registered', group: { key: 'actions', parent: null, retained: false } },
		opened(),
		...registered(list),
	);

	it('asks to release an item whose submenu is open when the query stops matching it', () => {
		expect(commandsOf(open, { type: 'value-changed', value: 'app' })).toEqual([{ type: 'release-item', key: 's' }]);
		const filtered = after(open, typed('app'));
		expect(commandsOf(filtered, { type: 'value-changed', value: 'appl' })).toEqual([]);
	});

	it('keeps the retained item and its group visible although it does not match', () => {
		const filtered = after(open, typed('app'));
		expect(brnFilterItemMatched(filtered, 's')).toBe(false);
		expect(brnFilterItemVisible(filtered, 's', null)).toBe(true);
		expect(brnFilterGroupHidden(filtered, 'actions')).toBe(false);
		const released = after(filtered, [{ type: 'item-changed', entry: { ...list[1]!, retained: false } }]);
		expect(brnFilterItemVisible(released, 's', null)).toBe(false);
		expect(brnFilterGroupHidden(released, 'actions')).toBe(true);
		expect(brnFilterGroupHidden(released, 'fruit')).toBe(false);
	});
});

describe('scored filtering', () => {
	const scoring: BrnFilterContext = { ...CONTEXT, autoHighlight: 'always', skipDisabled: true };
	const byLength: BrnFilterMatching = {
		kind: 'score',
		score: (text, query) => (text.toLowerCase().includes(query) ? 1 / text.length : 0),
	};

	it('lists the best match first and highlights it', () => {
		const list = [entry('long', 'Banana split'), entry('short', 'Banana'), entry('none', 'Cherry')];
		const open = after(brnInitialFilterState<Key>('', byLength), [opened(), ...registered(list)], scoring);
		expect(brnFilterHighlighted(open)).toBe('long');
		const filtered = after(open, typed('ban'), scoring);
		expect(brnFilterVisibleKeys(filtered, null)).toEqual(['short', 'long']);
		expect(brnFilterHighlighted(filtered)).toBe('short');
		expect(brnFilterEmpty(after(filtered, typed('zzz'), scoring))).toBe(true);
	});
});

describe('the order the items report', () => {
	const open = start('', opened(), ...registered(FRUIT));

	it('lists every item once when the reported order repeats a key', () => {
		const state = after(open, [{ type: 'items-ordered', keys: ['a', 'a', 'c'] }]);
		expect(brnFilterVisibleKeys(state, null)).toEqual(['a', 'c', 'b']);
	});

	it('keeps an item the reported order does not name, after the named ones, and ignores an unknown key', () => {
		const state = after(open, [{ type: 'items-ordered', keys: ['z', 'c'] }]);
		expect(brnFilterVisibleKeys(state, null)).toEqual(['c', 'a', 'b']);
	});
});

describe('items given as data', () => {
	it('filters a replaced list and applies the limit to what is shown', () => {
		const open = start('a', opened(), { type: 'items-input-changed', entries: FRUIT, groups: [] });
		expect(brnFilterVisibleKeys(open, null)).toEqual(['a', 'b']);
		expect(brnFilterVisibleKeys(open, 1)).toEqual(['a']);
		const limited: BrnFilterContext = { ...CONTEXT, limit: 1 };
		const moved = after(open, [{ type: 'move-requested', move: 'last' }], limited);
		expect(brnFilterHighlighted(moved)).toBe('a');
	});
});

describe('the query normalizer of the context', () => {
	it('matches the query the replaceable normalizer returns, not the raw value', () => {
		const raw: BrnFilterContext = { ...CONTEXT, normalizeQuery: (value) => value };
		expect(brnFilterVisibleKeys(after(start('', opened(), ...registered(FRUIT)), typed(' an'), raw), null)).toEqual([]);
		const lower: BrnFilterContext = { ...CONTEXT, normalizeQuery: (value) => value.trim().slice(0, 1) };
		expect(brnFilterVisibleKeys(after(start('', opened(), ...registered(FRUIT)), typed('bx'), lower), null)).toEqual([
			'b',
		]);
	});

	it('takes a change that only the normalizer erases as a list change, not a new query', () => {
		const auto: BrnFilterContext = { ...CONTEXT, autoHighlight: true };
		const open = after(start('', opened(), ...registered(FRUIT)), typed('a'), auto);
		const moved = after(open, [{ type: 'move-requested', move: 'last' }], auto);
		expect(brnFilterHighlighted(after(moved, typed('a '), auto))).toBe(brnFilterHighlighted(moved));
	});
});

describe('a predicate with keywords', () => {
	it('passes the keywords of each item to the predicate', () => {
		const byKeyword: BrnFilterMatching = {
			kind: 'test',
			test: (text, query, keywords) => keywords.includes(query) || text.toLowerCase().includes(query),
		};
		const list = [entry('a', 'Apple', { keywords: ['fruit'] }), entry('c', 'Carrot')];
		const open = after(brnInitialFilterState<Key>('', byKeyword), [opened(), ...registered(list), ...typed('fruit')]);
		expect(brnFilterVisibleKeys(open, null)).toEqual(['a']);
	});
});

describe('a retained group', () => {
	it('stays shown while none of its items match, and hides once released', () => {
		const list = [entry('a', 'Apple', { group: 'fruit' }), entry('z', 'Zebra', { group: 'animals' })];
		const group = (key: string, retained: boolean): Event => ({
			type: 'group-registered',
			group: { key, parent: null, retained },
		});
		const open = start('', group('fruit', true), group('animals', false), opened(), ...registered(list));
		const filtered = after(open, typed('zeb'));
		expect(brnFilterItemVisible(filtered, 'a', null)).toBe(false);
		expect(brnFilterGroupHidden(filtered, 'fruit')).toBe(false);
		expect(brnFilterGroupHidden(after(filtered, [group('fruit', false)]), 'fruit')).toBe(true);
	});
});

describe('a highlight that follows its key', () => {
	const following: BrnFilterContext = { ...CONTEXT, autoHighlight: 'always', highlightFollows: 'key' };
	const open = after(
		start('', opened(), ...registered(FRUIT)),
		[{ type: 'highlight-requested', key: 'b', reason: 'pointer' }],
		following,
	);

	it('stays on its item when items are inserted or reordered before it', () => {
		const inserted = after(
			open,
			[...registered([entry('d', 'Date')]), { type: 'items-ordered', keys: ['a', 'd', 'b', 'c'] }],
			following,
		);
		expect(brnFilterHighlighted(inserted)).toBe('b');
		expect(brnFilterHighlighted(after(open, [{ type: 'items-ordered', keys: ['b', 'a', 'c'] }], following))).toBe('b');
	});

	it('moves to the first item only once its own item is gone', () => {
		expect(brnFilterHighlighted(after(open, [{ type: 'item-removed', key: 'b' }], following))).toBe('a');
	});
});

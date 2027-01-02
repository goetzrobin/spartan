import type { BrnFilterEntry, BrnFilterKeyPress } from '@spartan-ng/brain/core/pure';
import { brnMenuVirtualFocus } from './brn-menu-focus-state';
import { brnInitialMenuState } from './brn-menu-model';
import {
	afterFrom,
	BESIDE_ROW,
	ENTRIES,
	EXIT,
	INSIDE,
	type Item,
	columns as menuColumns,
	ROWS,
	type Sent,
	sent,
	SUBMENU_BOX,
	type TestEvent,
	type TestState,
	TRIGGER_BOX,
} from './brn-menu-table-fixture.test';

export const entryOf = (key: Item, text: string): BrnFilterEntry<Item> => ({
	key,
	text,
	keywords: [],
	group: null,
	disabled: key === 'b',
	retained: false,
	opensSubmenu: key === 'c',
});

export const filtered = (event: Extract<TestEvent, { type: 'filter' }>['event']): TestEvent => ({
	type: 'filter',
	event,
});

const pressOf = (key: string): BrnFilterKeyPress => ({
	key,
	modifiers: [],
	composing: false,
	caret: { kind: 'field', start: 0, end: 0, length: 0 },
});

const contains = (text: string, query: string): boolean => text.toLowerCase().includes(query.toLowerCase());

export function virtually(...events: TestEvent[]): TestState {
	const focus = brnMenuVirtualFocus<Item, string>({ kind: 'test', test: contains });
	return afterFrom(brnInitialMenuState(focus), ...events);
}

const registered: TestEvent[] = [
	{ type: 'input-rendered', input: 'box' },
	filtered({ type: 'item-registered', entry: entryOf('a', 'Apple') }),
	filtered({ type: 'item-registered', entry: entryOf('b', 'Banana') }),
	filtered({ type: 'item-registered', entry: entryOf('c', 'Cherry') }),
	{ type: 'items-settled' },
];
const opened: TestEvent[] = [
	{ type: 'opened', input: 'keyboard' },
	filtered({ type: 'highlight-requested', key: 'c', reason: 'keyboard' }),
];
const closing: TestEvent[] = [
	{ type: 'opened', input: 'keyboard' },
	filtered({ type: 'value-changed', value: 'an' }),
	{ type: 'items-settled' },
	filtered({ type: 'highlight-requested', key: 'b', reason: 'keyboard' }),
	{ type: 'closed' },
];
const rendered: TestEvent = { type: 'rendered', open: true, focus: 'inside', entries: ENTRIES };
const openingFirst: TestEvent = { type: 'opening', highlight: 'first' };
const openingNone: TestEvent = { type: 'opening', highlight: 'none' };
const browsing: TestEvent[] = [openingNone, rendered];
const idling: TestEvent = {
	type: 'trigger-pointer-left',
	item: 'c',
	toSubmenu: false,
	exit: EXIT,
	from: TRIGGER_BOX,
	to: SUBMENU_BOX,
	pointerReversal: 'ignored',
};
const armed: TestEvent = { type: 'popup-pointer-moved', point: BESIDE_ROW, rows: ROWS };
const resting: TestEvent = { type: 'pointer-moved', point: INSIDE, item: 'a', focusable: false };

export const starts = {
	'idle/closed': virtually(...registered),
	'idle/open': virtually(...registered, ...opened),
	'idle/closing': virtually(...registered, ...closing),
	'opening/first/closed': virtually(...registered, openingFirst),
	'opening/first/open': virtually(...registered, ...opened, openingFirst),
	'opening/first/closing': virtually(...registered, ...closing, openingFirst),
	'opening/last/open': virtually(...registered, ...opened, { type: 'opening', highlight: 'last' }),
	'opening/none/closed': virtually(...registered, openingNone),
	'opening/none/open': virtually(...registered, ...opened, openingNone),
	'opening/none/closing': virtually(...registered, ...closing, openingNone),
	'browsing/none/closed': virtually(...registered, ...browsing),
	'browsing/none/open': virtually(...registered, ...opened, ...browsing),
	'browsing/none/closing': virtually(...registered, ...closing, ...browsing),
	'browsing/idling/open': virtually(...registered, ...opened, ...browsing, idling),
	'browsing/armed/open': virtually(...registered, ...opened, ...browsing, idling, armed),
	'browsing/resting/open': virtually(...registered, ...opened, ...browsing, idling, resting),
	'browsing/none/open/no-input': virtually(...registered, ...opened, ...browsing, {
		type: 'input-removed',
		input: 'box',
	}),
	'browsing/none/open/pending': virtually(...registered, ...opened, ...browsing, { type: 'items-changed' }),
	'browsing/none/open/returning': virtually(...registered, ...opened, ...browsing, {
		type: 'focus-off-input',
		via: 'list-key',
	}),
	'browsing/none/open/submenu-open': virtually(
		...registered,
		...opened,
		...browsing,
		{ type: 'submenu-activated', item: 'c', reason: 'keyboard' },
		{ type: 'submenu-opened', item: 'c' },
	),
	'browsing/none/open/unhighlighted': virtually(...registered, { type: 'opened', input: null }, ...browsing),
	'browsing/none/open/by-touch': virtually(
		...registered,
		{ type: 'opened', input: 'touch' },
		filtered({ type: 'highlight-requested', key: 'c', reason: 'keyboard' }),
		...browsing,
	),
	'browsing/none/open/composing': virtually(
		...registered,
		...opened,
		...browsing,
		filtered({ type: 'input-edited', value: 'にほ', composing: true }),
	),
	'browsing/none/open/composed': virtually(
		...registered,
		...opened,
		...browsing,
		filtered({ type: 'composition-ended', value: 'pp' }),
		{ type: 'items-settled' },
	),
	'browsing/none/open/composed/emptied': virtually(
		...registered,
		...opened,
		...browsing,
		filtered({ type: 'composition-ended', value: 'pp' }),
		{ type: 'items-settled' },
		filtered({ type: 'value-changed', value: '' }),
		{ type: 'items-settled' },
	),
	'browsing/none/open/input-held': virtually(...registered, ...opened, ...browsing, {
		type: 'input-focused',
		from: 'elsewhere',
	}),
	'browsing/none/open/hidden-item': virtually(...registered, ...opened, ...browsing, {
		type: 'item-hidden',
		item: 'c',
	}),
	destroyed: virtually(...registered, { type: 'destroyed' }),
} as const satisfies Record<string, TestState>;

export type VirtualRow = keyof typeof starts;

export const columns = {
	...menuColumns,
	'rendered/auto-highlight': sent(rendered, { autoHighlight: 'always' }),
	'items-settled/auto-highlight': sent({ type: 'items-settled' }, { autoHighlight: 'always' }),
	'filter/item-changed/auto-highlight': sent(filtered({ type: 'item-changed', entry: entryOf('c', 'Cherries') }), {
		autoHighlight: 'always',
	}),
	'filter/value-changed/auto-highlight': sent(filtered({ type: 'value-changed', value: 'pp' }), {
		autoHighlight: 'always',
	}),
	'filter/input-edited/auto-highlight': sent(filtered({ type: 'input-edited', value: 'pp', composing: false }), {
		autoHighlight: 'always',
	}),
	'item-unregistered/auto-highlight': sent({ type: 'item-unregistered', item: 'b' }, { autoHighlight: 'always' }),
	'opened/pointer': sent({ type: 'opened', input: 'mouse' }),
	'opened/program': sent({ type: 'opened', input: null }),
	'opened/touch': sent({ type: 'opened', input: 'touch' }),
	'opened/auto-highlight': sent({ type: 'opened', input: 'keyboard' }, { autoHighlight: 'always' }),
	'filter/item-registered': sent(filtered({ type: 'item-registered', entry: entryOf('d', 'Date') })),
	'filter/item-changed': sent(filtered({ type: 'item-changed', entry: entryOf('a', 'Avocado') })),
	'filter/items-ordered': sent(filtered({ type: 'items-ordered', keys: ['c', 'b', 'a'] })),
	'filter/items-input-changed': sent(
		filtered({ type: 'items-input-changed', entries: [entryOf('a', 'Apple')], groups: [] }),
	),
	'filter/group-registered': sent(
		filtered({ type: 'group-registered', group: { key: 'g', parent: null, retained: false } }),
	),
	'filter/group-removed': sent(filtered({ type: 'group-removed', key: 'g' })),
	'filter/matching-input-changed': sent(filtered({ type: 'matching-input-changed', matching: { kind: 'off' } })),
	'filter/value-changed': sent(filtered({ type: 'value-changed', value: 'pp' })),
	'filter/value-changed/empty': sent(filtered({ type: 'value-changed', value: '' })),
	'filter/change-accepted': sent(filtered({ type: 'change-accepted', value: 'pp', reason: 'input-change' })),
	'filter/input-edited': sent(filtered({ type: 'input-edited', value: 'pp', composing: false })),
	'filter/input-edited/composing': sent(filtered({ type: 'input-edited', value: 'pp', composing: true })),
	'filter/composition-ended': sent(filtered({ type: 'composition-ended', value: 'pp' })),
	'input-key-pressed/up': sent({
		type: 'input-key-pressed',
		from: 'input',
		press: pressOf('ArrowUp'),
		unreachable: [],
	}),
	'input-key-pressed/up-reannounced': sent(
		{ type: 'input-key-pressed', from: 'input', press: pressOf('ArrowUp'), unreachable: [] },
		{ reannounce: 'through-popup' },
	),
	'input-key-pressed/down-reannounced': sent(
		{ type: 'input-key-pressed', from: 'input', press: pressOf('ArrowDown'), unreachable: [] },
		{ reannounce: 'through-popup' },
	),
	'input-key-pressed/enter': sent({
		type: 'input-key-pressed',
		from: 'input',
		press: pressOf('Enter'),
		unreachable: [],
	}),
	'input-key-pressed/text': sent({ type: 'input-key-pressed', from: 'input', press: pressOf('x'), unreachable: [] }),
	'input-key-pressed/composing': sent({
		type: 'input-key-pressed',
		from: 'input',
		press: { ...pressOf('ArrowUp'), composing: true },
		unreachable: [],
	}),
	'input-key-pressed/unreachable': sent({
		type: 'input-key-pressed',
		from: 'input',
		press: pressOf('ArrowUp'),
		unreachable: ['b'],
	}),
	'input-key-pressed/none-reachable': sent({
		type: 'input-key-pressed',
		from: 'input',
		press: pressOf('ArrowUp'),
		unreachable: ['a', 'b', 'c', 'd'],
	}),
	'filter/input-edited/unchanged': sent(filtered({ type: 'input-edited', value: '', composing: false })),
	'input-focused/elsewhere': sent({ type: 'input-focused', from: 'elsewhere' }),
	'item-hidden/highlighted-by-key': sent({ type: 'item-hidden', item: 'b' }),
	'filter/item-registered/hidden': sent(filtered({ type: 'item-registered', entry: entryOf('c', 'Cherry') })),
	'filter/input-blurred': sent(filtered({ type: 'input-blurred' })),
	'filter/input-pressed': sent(filtered({ type: 'input-pressed' })),
	'filter/input-hovered': sent(filtered({ type: 'input-hovered' })),
	'filter/list-pointed': sent(filtered({ type: 'list-pointed' })),
	'filter/item-hovered': sent(filtered({ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: true })),
	'filter/item-hovered/no-hover-highlight': sent(
		filtered({ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: true }),
		{ highlightItemOnHover: false },
	),
	'filter/items-left': sent(filtered({ type: 'items-left', pointerType: 'mouse', to: 'outside' })),
	'filter/clear-pressed': sent(filtered({ type: 'clear-pressed' })),
	'filter/highlight-requested': sent(filtered({ type: 'highlight-requested', key: 'a', reason: 'pointer' })),
	'filter/move-requested': sent(filtered({ type: 'move-requested', move: 'previous' })),
} as const satisfies Record<string, Sent>;

export type VirtualColumn = keyof typeof columns;

export const storedLoop = (column: Sent): Sent => {
	const highlights = column.context.autoHighlight !== undefined && column.context.autoHighlight !== false;
	return { ...column, context: { loop: highlights ? 'wrap' : 'wrap-in-filter', ...column.context } };
};

import { brnMs, brnPx } from '@spartan-ng/brain/core';
import {
	type BrnMenuContext,
	type BrnMenuEntry,
	type BrnMenuEvent,
	type BrnMenuState,
	brnInitialMenuState,
} from './brn-menu-model';
import { nextBrnMenuState } from './brn-menu-update';

export type Item = string;
export type TestState = BrnMenuState<Item, string>;
export type TestEvent = BrnMenuEvent<Item, string>;

export const context: BrnMenuContext = {
	autoHighlight: false,
	highlightItemOnHover: true,
	orientation: 'vertical',
	loop: 'wrap',
	reannounce: 'none',
	hasList: false,
	skipDisabled: false,
	disabled: false,
	graceRestMs: brnMs(100),
	graceIdleMs: brnMs(150),
	graceRowReach: brnPx(8),
};

export const ENTRIES: readonly BrnMenuEntry<Item>[] = [
	{ item: 'a', focusability: 'enabled', label: 'Apple' },
	{ item: 'b', focusability: 'aria-disabled', label: 'Banana' },
	{ item: 'c', focusability: 'enabled', label: 'Cherry' },
];

export const UNREACHABLE: readonly BrnMenuEntry<Item>[] = ENTRIES.map((entry) => ({
	...entry,
	focusability: 'native-disabled',
}));

export const TRIGGER_BOX = { left: 0, top: 40, right: 100, bottom: 60 };
export const SUBMENU_BOX = { left: 100, top: 0, right: 200, bottom: 200 };
export const EXIT = { x: 100, y: 50 };
export const INSIDE = { x: 150, y: 50 };
/** Inside too, beside INSIDE: a move from a pointer held at INSIDE that is not stationary. */
export const INSIDE_NEXT = { x: 151, y: 50 };
export const OUTSIDE = { x: 50, y: 10 };
export const BESIDE_ROW = { x: 104, y: 50 };
/** Inside the polygon and clear of every row, behind EXIT and INSIDE on the way to the submenu. */
export const REVERSED = { x: 97, y: 75 };
export const ROWS = [TRIGGER_BOX];

export function after(...sent: TestEvent[]): TestState {
	return afterFrom(brnInitialMenuState<Item, string>(), ...sent);
}

export function afterFrom(start: TestState, ...sent: TestEvent[]): TestState {
	let state = start;
	for (const event of sent) state = nextBrnMenuState(state, event, context).state;
	return state;
}

const registered: TestEvent[] = ['a', 'b', 'c'].map((item) => ({ type: 'item-registered', item }));
const rendered: TestEvent = { type: 'rendered', open: true, focus: 'outside', entries: ENTRIES };
const browsing: TestEvent[] = [
	...registered,
	{ type: 'opening', highlight: 'first' },
	rendered,
	{ type: 'item-focused', item: 'c' },
];
const leftTrigger: TestEvent = {
	type: 'trigger-pointer-left',
	item: 'c',
	toSubmenu: false,
	exit: EXIT,
	from: TRIGGER_BOX,
	to: SUBMENU_BOX,
	pointerReversal: 'ignored',
};
const leftReversible: TestEvent = { ...leftTrigger, pointerReversal: 'closes' };
const idling: TestEvent[] = [...browsing, leftTrigger];
const idlingReversible: TestEvent[] = [...browsing, leftReversible];
const armed: TestEvent[] = [...idling, { type: 'popup-pointer-moved', point: BESIDE_ROW, rows: ROWS }];
const resting: TestEvent[] = [...idling, { type: 'pointer-moved', point: INSIDE, item: 'a', focusable: false }];
const deferred: TestEvent[] = [...browsing, { type: 'pointer-entered', point: INSIDE, item: 'b', hover: 'delayed' }];
const idlingDeferred: TestEvent[] = [...deferred, leftTrigger];
const restingOnB: TestEvent[] = [{ type: 'pointer-entered', point: INSIDE, item: 'b', hover: 'immediate' }];
const LEFT_B = { item: 'b', toItem: false, submenuOpen: false } as const;

export const starts = {
	idle: after(...registered),
	'opening/first': after(...registered, { type: 'opening', highlight: 'first' }),
	'opening/last': after(...registered, { type: 'opening', highlight: 'last' }),
	'opening/none': after(...registered, { type: 'popup-mounted', direction: null }),
	'opening/none/highlighted': after(
		...registered,
		{ type: 'item-focused', item: 'c' },
		{ type: 'popup-mounted', direction: null },
	),
	'browsing/none/entered': after(...registered, { type: 'opening', highlight: 'first' }, rendered),
	'browsing/none': after(...browsing),
	'browsing/none/deferred': after(...deferred),
	'browsing/none/moved': after(...browsing, { type: 'popup-pointer-moved', point: INSIDE, rows: ROWS }),
	'browsing/none/over': after(...browsing, { type: 'pointer-moved', point: INSIDE, item: 'a', focusable: false }),
	'browsing/none/focusing': after(...browsing, { type: 'pointer-moved', point: INSIDE, item: 'b', focusable: true }),
	'browsing/none/focusing-keyboard': after(...browsing, { type: 'key-moved', move: 'next', entries: ENTRIES }),
	'browsing/none/focusing-popup': after(...browsing, {
		type: 'pointer-left-item',
		item: 'c',
		toItem: false,
		submenuOpen: false,
	}),
	'browsing/idling': after(...idling),
	'browsing/armed': after(...armed),
	'browsing/resting': after(...resting),
	'browsing/idling/deferred': after(...idlingDeferred),
	'browsing/armed/deferred': after(...idlingDeferred, ...restingOnB, { type: 'pointer-left-item', ...LEFT_B }),
	'browsing/resting/deferred': after(...idlingDeferred, ...restingOnB),
	'browsing/idling/reversible': after(...idlingReversible),
	'browsing/armed/reversible': after(...idlingReversible, {
		type: 'popup-pointer-moved',
		point: BESIDE_ROW,
		rows: ROWS,
	}),
	'browsing/resting/reversible': after(...idlingReversible, {
		type: 'pointer-moved',
		point: INSIDE,
		item: 'a',
		focusable: false,
	}),
	destroyed: after(...registered, { type: 'destroyed' }),
} as const satisfies Record<string, TestState>;

export type Row = keyof typeof starts;

export interface Sent {
	readonly event: TestEvent;
	readonly context: Partial<BrnMenuContext>;
}

export const sent = (event: TestEvent, override: Partial<BrnMenuContext> = {}): Sent => ({ event, context: override });

export const columns = {
	'item-registered': sent({ type: 'item-registered', item: 'd' }),
	'item-unregistered': sent({ type: 'item-unregistered', item: 'c' }),
	'item-unregistered/other': sent({ type: 'item-unregistered', item: 'b' }),
	'item-unregistered/rested': sent({ type: 'item-unregistered', item: 'a' }),
	opening: sent({ type: 'opening', highlight: 'first' }),
	'opening/none': sent({ type: 'opening', highlight: 'none' }),
	'popup-mounted': sent({ type: 'popup-mounted', direction: 'rtl' }),
	'popup-mounted/no-direction': sent({ type: 'popup-mounted', direction: null }),
	rendered: sent(rendered),
	'rendered/closed': sent({ type: 'rendered', open: false, focus: 'outside', entries: ENTRIES }),
	'rendered/focus-inside': sent({ type: 'rendered', open: true, focus: 'inside', entries: ENTRIES }),
	'rendered/closed-focus-inside': sent({ type: 'rendered', open: false, focus: 'inside', entries: ENTRIES }),
	'rendered/unreachable': sent({ type: 'rendered', open: true, focus: 'outside', entries: UNREACHABLE }),
	'rendered/unreachable-focus-inside': sent({
		type: 'rendered',
		open: true,
		focus: 'inside',
		entries: UNREACHABLE,
	}),
	'key-moved': sent({ type: 'key-moved', move: 'next', entries: ENTRIES }),
	'key-moved/skip-disabled': sent({ type: 'key-moved', move: 'previous', entries: ENTRIES }, { skipDisabled: true }),
	'key-moved/disabled': sent({ type: 'key-moved', move: 'next', entries: ENTRIES }, { disabled: true }),
	typed: sent({ type: 'typed', key: 'b', at: 1000, entries: ENTRIES }),
	'typed/no-match': sent({ type: 'typed', key: 'z', at: 1000, entries: ENTRIES }),
	'typed/disabled': sent({ type: 'typed', key: 'b', at: 1000, entries: ENTRIES }, { disabled: true }),
	'item-focused': sent({ type: 'item-focused', item: 'b' }),
	'item-focused/rested': sent({ type: 'item-focused', item: 'a' }),
	'item-focused/highlighted': sent({ type: 'item-focused', item: 'c' }),
	'item-blurred': sent({ type: 'item-blurred', item: 'c' }),
	'item-blurred/rested': sent({ type: 'item-blurred', item: 'a' }),
	'item-blurred/requested': sent({ type: 'item-blurred', item: 'b' }),
	'pointer-left-item': sent({ type: 'pointer-left-item', item: 'c', toItem: false, submenuOpen: false }),
	'pointer-left-item/to-item': sent({ type: 'pointer-left-item', item: 'c', toItem: true, submenuOpen: false }),
	'pointer-left-item/submenu-open': sent({ type: 'pointer-left-item', item: 'c', toItem: false, submenuOpen: true }),
	'pointer-left-item/rested': sent({ type: 'pointer-left-item', item: 'a', toItem: false, submenuOpen: false }),
	'pointer-left-item/requested': sent({ type: 'pointer-left-item', item: 'b', toItem: false, submenuOpen: false }),
	'trigger-pointer-left': sent({
		type: 'trigger-pointer-left',
		item: 'c',
		toSubmenu: false,
		exit: EXIT,
		from: TRIGGER_BOX,
		to: SUBMENU_BOX,
		pointerReversal: 'ignored',
	}),
	'trigger-pointer-left/to-submenu': sent({
		type: 'trigger-pointer-left',
		item: 'c',
		toSubmenu: true,
		exit: EXIT,
		from: TRIGGER_BOX,
		to: SUBMENU_BOX,
		pointerReversal: 'ignored',
	}),
	'trigger-pointer-left/no-popup': sent({
		type: 'trigger-pointer-left',
		item: 'c',
		toSubmenu: false,
		exit: EXIT,
		from: TRIGGER_BOX,
		to: null,
		pointerReversal: 'ignored',
	}),
	'trigger-pointer-left/reversal-closes': sent({
		type: 'trigger-pointer-left',
		item: 'c',
		toSubmenu: false,
		exit: EXIT,
		from: TRIGGER_BOX,
		to: SUBMENU_BOX,
		pointerReversal: 'closes',
	}),
	'pointer-entered': sent({ type: 'pointer-entered', point: INSIDE, item: 'b', hover: 'immediate' }),
	'pointer-entered/outside': sent({ type: 'pointer-entered', point: OUTSIDE, item: 'b', hover: 'immediate' }),
	'pointer-entered/waits': sent({ type: 'pointer-entered', point: INSIDE, item: 'b', hover: 'delayed' }),
	'pointer-entered/reversed': sent({ type: 'pointer-entered', point: REVERSED, item: 'b', hover: 'immediate' }),
	'pointer-entered/reversed-to-trigger': sent({
		type: 'pointer-entered',
		point: REVERSED,
		item: 'c',
		hover: 'immediate',
	}),
	'pointer-moved': sent({ type: 'pointer-moved', point: INSIDE_NEXT, item: 'b', focusable: false }),
	'pointer-moved/outside': sent({ type: 'pointer-moved', point: OUTSIDE, item: 'b', focusable: false }),
	'pointer-moved/focusable': sent({ type: 'pointer-moved', point: INSIDE_NEXT, item: 'b', focusable: true }),
	'pointer-moved/stationary': sent({ type: 'pointer-moved', point: INSIDE, item: 'b', focusable: true }),
	'pointer-moved/reversed': sent({ type: 'pointer-moved', point: REVERSED, item: 'b', focusable: true }),
	'popup-pointer-moved': sent({ type: 'popup-pointer-moved', point: INSIDE, rows: ROWS }),
	'popup-pointer-moved/beside-row': sent({ type: 'popup-pointer-moved', point: BESIDE_ROW, rows: ROWS }),
	'popup-pointer-moved/outside': sent({ type: 'popup-pointer-moved', point: OUTSIDE, rows: ROWS }),
	'popup-pointer-moved/reversed': sent({ type: 'popup-pointer-moved', point: REVERSED, rows: ROWS }),
	'popup-pointer-left': sent({ type: 'popup-pointer-left' }),
	'submenu-pointer-entered': sent({ type: 'submenu-pointer-entered', item: 'c' }),
	'submenu-pointer-entered/other-item': sent({ type: 'submenu-pointer-entered', item: 'b' }),
	'submenu-pointer-entered/no-item': sent({ type: 'submenu-pointer-entered', item: null }),
	'submenu-activated': sent({ type: 'submenu-activated', item: 'c', reason: 'none' }),
	'submenu-activated/by-key': sent({ type: 'submenu-activated', item: 'c', reason: 'keyboard' }),
	'submenu-entered': sent({ type: 'submenu-entered', item: 'c' }),
	'submenu-opened': sent({ type: 'submenu-opened', item: 'c' }),
	'submenu-opened/other-item': sent({ type: 'submenu-opened', item: 'a' }),
	'submenu-hidden': sent({ type: 'submenu-hidden', item: 'c' }),
	'submenu-hidden/other-item': sent({ type: 'submenu-hidden', item: 'a' }),
	'submenu-left': sent({ type: 'submenu-left', item: 'c', reason: 'none' }),
	'submenu-left/by-key': sent({ type: 'submenu-left', item: 'c', reason: 'keyboard' }),
	'submenu-closed': sent({ type: 'submenu-closed', item: 'c', by: 'none', focus: 'inside' }),
	'submenu-closed/other-item': sent({ type: 'submenu-closed', item: 'b', by: 'none', focus: 'outside' }),
	'submenu-closed/without-focus': sent({ type: 'submenu-closed', item: 'c', by: 'none', focus: 'outside' }),
	'submenu-closed/by-key': sent({ type: 'submenu-closed', item: 'c', by: 'escape-key', focus: 'inside' }),
	'focused-submenu-trigger-pointed': sent({ type: 'focused-submenu-trigger-pointed', item: 'c' }),
	'submenu-key-closed': sent({
		type: 'submenu-key-closed',
		item: 'c',
		key: 'ArrowDown',
		focus: 'inside',
		entries: ENTRIES,
	}),
	'submenu-key-closed/outside': sent({
		type: 'submenu-key-closed',
		item: 'c',
		key: 'ArrowDown',
		focus: 'outside',
		entries: ENTRIES,
	}),
	'submenu-key-closed/across': sent({
		type: 'submenu-key-closed',
		item: 'c',
		key: 'ArrowLeft',
		focus: 'inside',
		entries: ENTRIES,
	}),
	'popup-unmounted': sent({ type: 'popup-unmounted' }),
	'rest-elapsed': sent({ type: 'rest-elapsed', item: 'a' }),
	'rest-elapsed/other-item': sent({ type: 'rest-elapsed', item: 'b' }),
	'idle-elapsed': sent({ type: 'idle-elapsed' }),
	opened: sent({ type: 'opened', input: 'keyboard' }),
	closed: sent({ type: 'closed' }),
	hidden: sent({ type: 'hidden' }),
	filter: sent({ type: 'filter', event: { type: 'move-requested', move: 'next' } }),
	'input-rendered': sent({ type: 'input-rendered', input: 'new' }),
	'input-removed': sent({ type: 'input-removed', input: 'box' }),
	'input-removed/other': sent({ type: 'input-removed', input: 'old' }),
	'focus-off-input': sent({ type: 'focus-off-input', via: 'list-key' }),
	'focus-off-input/popup-focused': sent({ type: 'focus-off-input', via: 'popup-focused' }),
	'focus-off-input/popup-focused-with-list': sent({ type: 'focus-off-input', via: 'popup-focused' }, { hasList: true }),
	'focus-off-input/pointer-moved': sent({ type: 'focus-off-input', via: 'pointer-moved' }),
	'focus-off-input/pointer-moved-disabled': sent({ type: 'focus-off-input', via: 'pointer-moved' }, { disabled: true }),
	'focus-off-input/parent-input-key': sent({ type: 'focus-off-input', via: 'parent-input-key' }),
	'input-key-pressed': sent({
		type: 'input-key-pressed',
		from: 'input',
		press: { key: 'ArrowDown', modifiers: [], composing: false, caret: { kind: 'none' } },
		unreachable: [],
	}),
	'input-key-pressed/from-list': sent({
		type: 'input-key-pressed',
		from: 'list',
		press: { key: 'ArrowDown', modifiers: [], composing: false, caret: { kind: 'none' } },
		unreachable: [],
	}),
	'input-key-pressed/from-trigger': sent({
		type: 'input-key-pressed',
		from: 'trigger',
		press: { key: 'ArrowDown', modifiers: [], composing: false, caret: { kind: 'none' } },
		unreachable: [],
	}),
	'input-focus-returned': sent({ type: 'input-focus-returned' }),
	'input-return-rendered': sent({ type: 'input-return-rendered', inputFocused: true }),
	'input-return-rendered/input-blurred': sent({ type: 'input-return-rendered', inputFocused: false }),
	'input-focused': sent({ type: 'input-focused', from: 'item' }),
	'item-hidden': sent({ type: 'item-hidden', item: 'c' }),
	'auto-highlight-changed': sent({ type: 'auto-highlight-changed' }, { autoHighlight: 'always' }),
	'items-changed': sent({ type: 'items-changed' }),
	'content-mutated': sent({ type: 'content-mutated' }),
	'items-settled': sent({ type: 'items-settled' }),
	destroyed: sent({ type: 'destroyed' }),
} as const satisfies Record<string, Sent>;

export type Column = keyof typeof columns;

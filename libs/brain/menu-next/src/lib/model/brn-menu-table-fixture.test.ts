import { brnMs, brnPx } from '@spartan-ng/brain/core';
import {
	type BrnMenuCommand,
	type BrnMenuContext,
	type BrnMenuEntry,
	type BrnMenuEvent,
	type BrnMenuPointerMotion,
	type BrnMenuState,
	type BrnMenuStep,
	brnInitialMenuState,
} from './brn-menu-model';
import { nextBrnMenuState } from './brn-menu-update';

export type Item = string;
export type TestState = BrnMenuState<Item>;
export type TestEvent = BrnMenuEvent<Item>;

export const context: BrnMenuContext = {
	loopFocus: true,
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
export const ROWS = [TRIGGER_BOX];

export function after(...sent: TestEvent[]): TestState {
	let state = brnInitialMenuState<Item>();
	for (const event of sent) state = nextBrnMenuState(state, event, context).state;
	return state;
}

const registered: TestEvent[] = ['a', 'b', 'c'].map((item) => ({ type: 'item-registered', item }));
const rendered: TestEvent = { type: 'rendered', open: true, entries: ENTRIES };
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
};
const idling: TestEvent[] = [...browsing, leftTrigger];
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
	destroyed: after(...registered, { type: 'destroyed' }),
} as const satisfies Record<string, TestState>;

export type Row = keyof typeof starts;

interface Sent {
	readonly event: TestEvent;
	readonly context: Partial<BrnMenuContext>;
}

const sent = (event: TestEvent, override: Partial<BrnMenuContext> = {}): Sent => ({ event, context: override });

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
	'rendered/closed': sent({ type: 'rendered', open: false, entries: ENTRIES }),
	'rendered/unreachable': sent({ type: 'rendered', open: true, entries: UNREACHABLE }),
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
	}),
	'trigger-pointer-left/to-submenu': sent({
		type: 'trigger-pointer-left',
		item: 'c',
		toSubmenu: true,
		exit: EXIT,
		from: TRIGGER_BOX,
		to: SUBMENU_BOX,
	}),
	'trigger-pointer-left/no-popup': sent({
		type: 'trigger-pointer-left',
		item: 'c',
		toSubmenu: false,
		exit: EXIT,
		from: TRIGGER_BOX,
		to: null,
	}),
	'pointer-entered': sent({ type: 'pointer-entered', point: INSIDE, item: 'b', hover: 'immediate' }),
	'pointer-entered/outside': sent({ type: 'pointer-entered', point: OUTSIDE, item: 'b', hover: 'immediate' }),
	'pointer-entered/waits': sent({ type: 'pointer-entered', point: INSIDE, item: 'b', hover: 'delayed' }),
	'pointer-moved': sent({ type: 'pointer-moved', point: INSIDE_NEXT, item: 'b', focusable: false }),
	'pointer-moved/outside': sent({ type: 'pointer-moved', point: OUTSIDE, item: 'b', focusable: false }),
	'pointer-moved/focusable': sent({ type: 'pointer-moved', point: INSIDE_NEXT, item: 'b', focusable: true }),
	'pointer-moved/stationary': sent({ type: 'pointer-moved', point: INSIDE, item: 'b', focusable: true }),
	'popup-pointer-moved': sent({ type: 'popup-pointer-moved', point: INSIDE, rows: ROWS }),
	'popup-pointer-moved/beside-row': sent({ type: 'popup-pointer-moved', point: BESIDE_ROW, rows: ROWS }),
	'popup-pointer-moved/outside': sent({ type: 'popup-pointer-moved', point: OUTSIDE, rows: ROWS }),
	'popup-pointer-left': sent({ type: 'popup-pointer-left' }),
	'submenu-pointer-entered': sent({ type: 'submenu-pointer-entered', item: 'c' }),
	'submenu-pointer-entered/other-item': sent({ type: 'submenu-pointer-entered', item: 'b' }),
	'submenu-pointer-entered/no-item': sent({ type: 'submenu-pointer-entered', item: null }),
	'popup-unmounted': sent({ type: 'popup-unmounted' }),
	'rest-elapsed': sent({ type: 'rest-elapsed', item: 'a' }),
	'rest-elapsed/other-item': sent({ type: 'rest-elapsed', item: 'b' }),
	'idle-elapsed': sent({ type: 'idle-elapsed' }),
	closed: sent({ type: 'closed' }),
	destroyed: sent({ type: 'destroyed' }),
} as const satisfies Record<string, Sent>;

export type Column = keyof typeof columns;

export function rowOf(state: TestState): string {
	switch (state.kind) {
		case 'idle':
		case 'destroyed': {
			return state.kind;
		}
		case 'opening': {
			const highlighted = state.pending === 'none' && state.highlighted !== null ? '/highlighted' : '';
			return `opening/${state.pending}${highlighted}`;
		}
		case 'browsing': {
			return `browsing/${state.grace.kind}`;
		}
	}
}

function label(command: BrnMenuCommand<Item>): string {
	switch (command.type) {
		case 'focus-item': {
			return `focus-item(${command.item},${command.scroll})`;
		}
		case 'start-timer': {
			return `start-timer(${command.timer},${command.item ?? '-'},${command.ms})`;
		}
		case 'cancel-timer': {
			return `cancel-timer(${command.timer})`;
		}
		case 'item-rested': {
			return `item-rested(${command.item})`;
		}
		case 'item-abandoned': {
			return `item-abandoned(${command.item})`;
		}
		case 'items-unhighlighted': {
			return command.cause === 'moved-away'
				? `items-unhighlighted(${command.items.join('')})`
				: `items-unhighlighted(${command.items.join('')},${command.cause})`;
		}
		case 'focus-popup':
		case 'await-render': {
			return command.type;
		}
	}
}

function motionOf(motion: BrnMenuPointerMotion<Item>): string {
	switch (motion.kind) {
		case 'unmoved': {
			return motion.kind;
		}
		case 'moved': {
			return motion.over === null ? 'moved' : `moved(${motion.over})`;
		}
		case 'entry-deferred': {
			return `deferred(${motion.item})`;
		}
	}
}

function describeState(state: TestState): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const focusing = state.focusing === null ? '' : ` fx=${state.focusing.item ?? 'popup'}:${state.focusing.reason}`;
	const reason = state.highlightReason === 'none' ? '' : ` hr=${state.highlightReason}`;
	const pointer = state.pointer === null ? '' : ` at=${state.pointer.x},${state.pointer.y}`;
	const described = `${rowOf(state)} items=${state.items.join('')} hl=${state.highlighted ?? '-'}${reason} dir=${state.direction}${focusing}${pointer}`;
	return state.kind === 'browsing' ? `${described} ptr=${motionOf(state.motion)}` : described;
}

export function outcomeOf(step: BrnMenuStep<Item>): string {
	const parts = [describeState(step.state), step.commands.map(label).join(', ')];
	return step.result.pointer === 'free' ? parts.join(' | ') : [...parts, step.result.pointer].join(' | ');
}

export function outcome(row: Row, column: Column): string {
	const { event, context: override } = columns[column];
	return outcomeOf(nextBrnMenuState(starts[row], event, { ...context, ...override }));
}

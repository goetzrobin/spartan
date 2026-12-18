import { type BrnPx, brnMs, brnPx } from '@spartan-ng/brain/core';
import { BRN_TYPEAHEAD_IDLE, brnIsTyping, brnTypeahead } from '../../../../menu-next/src/lib/model/brn-menu-typeahead';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectEvent,
	type BrnSelectScrollMeasure,
	type BrnSelectState,
	type BrnSelectStep,
	type BrnSelectValue,
	brnInitialSelectState,
} from './brn-select-model';
import { nextBrnSelectState } from './brn-select-steps';

export type Key = string;
export type Value = string;
export type State = BrnSelectState<Key, Value>;
export type Event = BrnSelectEvent<Key, Value>;
export type Context = BrnSelectContext<Value>;
export type Row = State['kind'] | 'open/ready' | 'open/scrolling' | 'open/multiple';

export const BASE_UI_TYPEAHEAD_RESET_MS = 750;

export const CONTEXT: Context = {
	disabled: false,
	readOnly: false,
	filterable: false,
	highlightItemOnHover: true,
	alignItemWithTrigger: true,
	isItemEqualToValue: (item, value) => Object.is(item, value),
	itemToStringValue: (value) => value,
	itemToStringLabel: (value) => value,
	typeahead: {
		step: (previous, key, at, labels, active) =>
			brnTypeahead(previous ?? BRN_TYPEAHEAD_IDLE, key, at, labels, active, BASE_UI_TYPEAHEAD_RESET_MS),
		typing: (session, at) => brnIsTyping(session, at, BASE_UI_TYPEAHEAD_RESET_MS),
	},
	selectionGuardMs: brnMs(400),
	scrollTickMs: brnMs(40),
	dragThresholdPx: brnPx(8),
	scrollEdgeTolerancePx: brnPx(1),
};

export function px(value: number): BrnPx {
	return brnPx(value);
}

export function entry(key: Key, label: string | null, disabled = false): BrnSelectEntry<Key, Value> {
	return { key, value: (label ?? key).toLowerCase(), label, disabled };
}

export function single(value: Value | null): BrnSelectValue<Value> {
	return { kind: 'single', value };
}

export function multiple(...values: Value[]): BrnSelectValue<Value> {
	return { kind: 'multiple', values };
}

export const ENTRIES = [entry('a', 'Apple'), entry('b', 'Banana'), entry('c', 'Cherry'), entry('d', 'Date', true)];

export function measure(scrollTop: number, rest: Partial<BrnSelectScrollMeasure> = {}): BrnSelectScrollMeasure {
	return {
		scrollTop: px(scrollTop),
		maxScrollTop: px(60),
		clientHeight: px(60),
		arrowHeight: px(10),
		items: [0, 30, 60, 90].map((top) => ({ top: px(top), height: px(30) })),
		...rest,
	};
}

export function step(state: State, event: Event, context: Partial<Context> = {}): BrnSelectStep<Key, Value> {
	return nextBrnSelectState(state, event, { ...CONTEXT, ...context });
}

export function after(state: State, events: readonly Event[], context: Partial<Context> = {}): State {
	return events.reduce((current, event) => step(current, event, context).state, state);
}

export function listed(value: BrnSelectValue<Value>, entries = ENTRIES): State {
	return after(brnInitialSelectState<Key, Value>(value), [{ type: 'items-changed', entries }]);
}

export function opened(value: BrnSelectValue<Value>, context: Partial<Context> = {}): State {
	return after(listed(value), [{ type: 'popup-opened', method: 'mouse', pressed: true }], context);
}

const open = opened(single('banana'));
const ready = after(open, [{ type: 'selection-guard-elapsed' }, { type: 'press-released', over: 'trigger' }]);

export const starts: Record<Row, State> = {
	closed: listed(single('banana')),
	open,
	'open/ready': ready,
	'open/scrolling': after(ready, [{ type: 'arrow-hovered', direction: 'down', moved: true }]),
	'open/multiple': after(opened(multiple('banana')), [{ type: 'selection-guard-elapsed' }]),
	closing: after(open, [{ type: 'popup-closed', cause: 'other' }]),
	destroyed: { kind: 'destroyed' },
};

interface Sent {
	readonly event: Event;
	readonly context: Partial<Context>;
}

function sent(event: Event, context: Partial<Context> = {}): Sent {
	return { event, context };
}

export const columns = {
	'items-changed': sent({ type: 'items-changed', entries: [...ENTRIES, entry('e', 'Elderberry')] }),
	'items-changed/orphaned': sent({ type: 'items-changed', entries: [entry('a', 'Apple'), entry('c', 'Cherry')] }),
	'value-changed': sent({ type: 'value-changed', value: single('cherry') }),
	'value-changed/cleared': sent({ type: 'value-changed', value: single(null) }),
	'inputs-changed': sent({ type: 'inputs-changed' }),
	'popup-opened': sent({ type: 'popup-opened', method: 'mouse', pressed: true }),
	'popup-opened/touch': sent({ type: 'popup-opened', method: 'touch', pressed: false }),
	'popup-opened/keyboard': sent({ type: 'popup-opened', method: 'keyboard', pressed: false }),
	'popup-closed': sent({ type: 'popup-closed', cause: 'other' }),
	'popup-closed/focus-out': sent({ type: 'popup-closed', cause: 'focus-out' }),
	'popup-hidden': sent({ type: 'popup-hidden' }),
	'selection-guard-elapsed': sent({ type: 'selection-guard-elapsed' }),
	'press-released': sent({ type: 'press-released', over: 'elsewhere' }),
	'press-released/popup': sent({ type: 'press-released', over: 'popup' }),
	'trigger-focused': sent({ type: 'trigger-focused' }),
	'focus-left': sent({ type: 'focus-left' }),
	typed: sent({ type: 'typed', key: 'c', at: 1000, highlighted: null }),
	'typed/space': sent({ type: 'typed', key: ' ', at: 1000, highlighted: null }),
	'typed/read-only': sent({ type: 'typed', key: 'c', at: 1000, highlighted: null }, { readOnly: true }),
	'typed/disabled': sent({ type: 'typed', key: 'c', at: 1000, highlighted: null }, { disabled: true }),
	'item-pointer-down': sent({ type: 'item-pointer-down', key: 'a' }),
	'item-dragged': sent({ type: 'item-dragged', dy: px(8) }),
	'item-released': sent({ type: 'item-released', key: 'a', pointerType: 'mouse' }),
	'item-released/selected': sent({ type: 'item-released', key: 'b', pointerType: 'mouse' }),
	'item-released/touch': sent({ type: 'item-released', key: 'a', pointerType: 'touch' }),
	'item-clicked': sent({ type: 'item-clicked', key: 'a', click: { kind: 'pointer', pointerType: 'mouse' } }),
	'item-clicked/touch': sent({ type: 'item-clicked', key: 'a', click: { kind: 'pointer', pointerType: 'touch' } }),
	'item-clicked/disabled-item': sent({
		type: 'item-clicked',
		key: 'd',
		click: { kind: 'pointer', pointerType: 'touch' },
	}),
	'item-clicked/key': sent({ type: 'item-clicked', key: 'a', click: { kind: 'key', key: 'Enter', at: 1000 } }),
	'item-clicked/read-only': sent(
		{ type: 'item-clicked', key: 'a', click: { kind: 'key', key: 'Enter', at: 1000 } },
		{ readOnly: true },
	),
	'list-scrolled': sent({ type: 'list-scrolled', metrics: { scrollTop: px(20), maxScrollTop: px(60) } }),
	'arrow-hovered': sent({ type: 'arrow-hovered', direction: 'down', moved: true }),
	'arrow-hovered/still': sent({ type: 'arrow-hovered', direction: 'down', moved: false }),
	'arrow-left': sent({ type: 'arrow-left' }),
	'scroll-tick-elapsed': sent({ type: 'scroll-tick-elapsed', measure: measure(20) }),
	'scroll-tick-elapsed/edge': sent({ type: 'scroll-tick-elapsed', measure: measure(59.5) }),
	'popup-aligned': sent({ type: 'popup-aligned', highlighted: false }),
	'alignment-refused': sent({ type: 'alignment-refused' }),
	'window-resized': sent({ type: 'window-resized' }),
	autofilled: sent({ type: 'autofilled', text: 'CHERRY' }),
	'hidden-input-focused': sent({ type: 'hidden-input-focused' }),
	destroyed: sent({ type: 'destroyed' }),
} satisfies Record<string, Sent>;

export type ColumnName = keyof typeof columns;

function valueOf(value: BrnSelectValue<Value>): string {
	switch (value.kind) {
		case 'single': {
			return value.value ?? 'null';
		}
		case 'multiple': {
			return `[${value.values.join(' ')}]`;
		}
	}
}

function flags(pairs: readonly (readonly [boolean, string])[]): string {
	return pairs.flatMap(([on, name]) => (on ? [name] : [])).join(' ');
}

export function describeState(state: State): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const base = [
		state.kind,
		`v=${valueOf(state.value)}`,
		`anchor=${state.anchor ?? '-'}`,
		`[${state.entries.map((item) => item.key).join(' ')}]`,
		flags([
			[state.itemsWanted, 'wanted'],
			[state.typeahead !== null && state.typeahead.text !== '', `typing="${state.typeahead?.text ?? ''}"`],
		]),
	];
	if (state.kind === 'closed') return base.filter((part) => part !== '').join(' ');
	const popup = [
		state.method ?? 'unknown',
		flags([
			[state.arrows.up, 'up'],
			[state.arrows.down, 'down'],
		]),
	];
	if (state.kind === 'closing') return [...base, ...popup].filter((part) => part !== '').join(' ');
	const live = [
		state.press,
		`align=${state.alignment}`,
		flags([
			[state.guard.selected, 'selected-ok'],
			[state.guard.unselected, 'unselected-ok'],
			[state.pressed !== null, `pressed=${state.pressed ?? ''}`],
			[state.dragPx !== 0, `drag=${state.dragPx}`],
			[state.autoScroll !== null, `scrolling=${state.autoScroll ?? ''}`],
		]),
	];
	return [...base, ...popup, ...live].filter((part) => part !== '').join(' ');
}

export function describeCommand(command: BrnSelectCommand<Key, Value>): string {
	switch (command.type) {
		case 'propose-change': {
			const toggled = command.toggled === null ? '' : ` toggled=${command.toggled}`;
			return `propose ${valueOf(command.value)} ${command.cause}${toggled}`;
		}
		case 'request-close': {
			return `close ${command.reason}`;
		}
		case 'start-timer': {
			return `start ${command.timer} ${command.ms}`;
		}
		case 'cancel-timer': {
			return `cancel ${command.timer}`;
		}
		case 'highlight-item': {
			return `highlight ${command.key ?? 'none'} ${command.reason}`;
		}
		case 'focus-item': {
			return `focus ${command.key}`;
		}
		case 'focus-trigger': {
			return 'focus trigger';
		}
		case 'scroll-list': {
			return `scroll ${command.top}`;
		}
		case 'mark-touched': {
			return 'touched';
		}
	}
}

export function describeCommands(commands: readonly BrnSelectCommand<Key, Value>[]): string {
	return commands.length === 0 ? '-' : commands.map(describeCommand).join(', ');
}

export function rowOf(state: State): Row {
	if (state.kind !== 'open') return state.kind;
	if (state.value.kind === 'multiple') return 'open/multiple';
	if (state.autoScroll !== null) return 'open/scrolling';
	return state.guard.selected ? 'open/ready' : 'open';
}

export function outcomeOf(row: Row, column: ColumnName): string {
	const start = starts[row];
	const { event, context } = columns[column];
	const result = step(start, event, context);
	const state = describeState(result.state);
	const shown = state === describeState(start) ? 'same' : state;
	return `${shown} | ${result.result.handled ? 'handled' : '-'} | ${describeCommands(result.commands)}`;
}

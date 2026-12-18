import { type BrnPx, brnMs, brnPx } from '@spartan-ng/brain/core';
import { BRN_SELECT_TYPEAHEAD } from '../brn-select-typeahead';
import { brnSelectAlignsItemWithTrigger, brnSelectAnchor } from './brn-select-derived';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectEvent,
	type BrnSelectScrollMeasure,
	type BrnSelectState,
	type BrnSelectStep,
	type BrnSelectedValue,
	brnInitialSelectState,
} from './brn-select-model';
import { nextBrnSelectState } from './brn-select-steps';

export type Key = string;
export type Value = string;
export type State = BrnSelectState<Key, Value>;
export type Event = BrnSelectEvent<Key, Value>;
export type Context = BrnSelectContext<Value>;
export type Row = State['kind'] | 'open/ready' | 'open/scrolling' | 'open/multiple';

export const CONTEXT: Context = {
	disabled: false,
	readOnly: false,
	filterable: false,
	highlightItemOnHover: true,
	alignItemWithTrigger: true,
	openInput: 'mouse',
	isItemEqualToValue: (item, value) => Object.is(item, value),
	itemToStringValue: (value) => value,
	itemToStringLabel: (value) => value,
	typeahead: BRN_SELECT_TYPEAHEAD,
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

export function single(value: Value | null): BrnSelectedValue<Value> {
	return { kind: 'single', value };
}

export function multiple(...values: Value[]): BrnSelectedValue<Value> {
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

export function listed(value: BrnSelectedValue<Value>, entries = ENTRIES): State {
	return after(brnInitialSelectState<Key, Value>(value, BRN_SELECT_TYPEAHEAD.idle), [
		{ type: 'items-changed', entries },
	]);
}

export function opened(value: BrnSelectedValue<Value>, context: Partial<Context> = {}): State {
	return after(listed(value), [{ type: 'popup-opened' }], context);
}

const open = opened(single('banana'));
const ready = after(open, [{ type: 'selection-guard-elapsed' }]);

export const starts: Record<Row, State> = {
	closed: listed(single('banana')),
	open,
	'open/ready': ready,
	'open/scrolling': after(ready, [{ type: 'arrow-hovered', direction: 'down', moved: true }]),
	'open/multiple': opened(multiple('banana')),
	closing: after(open, [{ type: 'popup-closed' }]),
	destroyed: { kind: 'destroyed' },
};

interface Sent<Sending extends Event = Event> {
	readonly event: Sending;
	readonly context: Partial<Context>;
}

function sent<Sending extends Event>(event: Sending, context: Partial<Context> = {}): Sent<Sending> {
	return { event, context };
}

export const columns = {
	'items-changed': sent({ type: 'items-changed', entries: [...ENTRIES, entry('e', 'Elderberry')] }),
	'items-changed/orphaned': sent({ type: 'items-changed', entries: [entry('a', 'Apple'), entry('c', 'Cherry')] }),
	'value-changed': sent({ type: 'value-changed', value: single('cherry') }),
	'value-changed/cleared': sent({ type: 'value-changed', value: single(null) }),
	'value-changed/multiple': sent({ type: 'value-changed', value: multiple('cherry') }),
	'popup-opened': sent({ type: 'popup-opened' }),
	'popup-opened/touch': sent({ type: 'popup-opened' }, { openInput: 'touch' }),
	'popup-closed': sent({ type: 'popup-closed' }),
	'popup-hidden': sent({ type: 'popup-hidden' }),
	'selection-guard-elapsed': sent({ type: 'selection-guard-elapsed' }),
	'trigger-focused': sent({ type: 'trigger-focused' }),
	'focus-left': sent({ type: 'focus-left' }),
	opening: sent({ type: 'opening', highlight: 'last' }),
	'opening/none': sent({ type: 'opening', highlight: 'none' }),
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
	'scroll-tick-elapsed/no-scroller': sent({ type: 'scroll-tick-elapsed', measure: null }),
	'popup-aligned': sent({ type: 'popup-aligned', highlighted: false }),
	'alignment-refused': sent({ type: 'alignment-refused' }),
	autofilled: sent({ type: 'autofilled', text: 'CHERRY' }),
	'hidden-input-focused': sent({ type: 'hidden-input-focused' }),
	destroyed: sent({ type: 'destroyed' }),
} satisfies Record<string, Sent>;

export type ColumnName = keyof typeof columns;
export type SentType = (typeof columns)[ColumnName]['event']['type'];

export const columnsByType = {
	'items-changed': ['items-changed', 'items-changed/orphaned'],
	'value-changed': ['value-changed', 'value-changed/cleared', 'value-changed/multiple'],
	'popup-opened': ['popup-opened', 'popup-opened/touch'],
	'popup-closed': ['popup-closed'],
	'popup-hidden': ['popup-hidden'],
	'selection-guard-elapsed': ['selection-guard-elapsed'],
	'trigger-focused': ['trigger-focused'],
	'focus-left': ['focus-left'],
	opening: ['opening', 'opening/none'],
	typed: ['typed', 'typed/space', 'typed/read-only', 'typed/disabled'],
	'item-pointer-down': ['item-pointer-down'],
	'item-dragged': ['item-dragged'],
	'item-released': ['item-released', 'item-released/selected', 'item-released/touch'],
	'item-clicked': [
		'item-clicked',
		'item-clicked/touch',
		'item-clicked/disabled-item',
		'item-clicked/key',
		'item-clicked/read-only',
	],
	'list-scrolled': ['list-scrolled'],
	'arrow-hovered': ['arrow-hovered', 'arrow-hovered/still'],
	'arrow-left': ['arrow-left'],
	'scroll-tick-elapsed': ['scroll-tick-elapsed', 'scroll-tick-elapsed/edge', 'scroll-tick-elapsed/no-scroller'],
	'popup-aligned': ['popup-aligned'],
	'alignment-refused': ['alignment-refused'],
	autofilled: ['autofilled'],
	'hidden-input-focused': ['hidden-input-focused'],
	destroyed: ['destroyed'],
} satisfies { readonly [Type in Event['type']]: readonly ColumnName[] };

export const sentTypeIsEventType: [Event['type']] extends [SentType] ? true : never = true;
export const stateKinds = ['closed', 'open', 'closing', 'destroyed'] as const satisfies readonly State['kind'][];
export const everyKindIsListed: [State['kind']] extends [(typeof stateKinds)[number]] ? true : never = true;

function valueOf(value: BrnSelectedValue<Value>): string {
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

export function describeState(state: State, context: Context = CONTEXT): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const base = [
		state.kind,
		`v=${valueOf(state.value)}`,
		`anchor=${brnSelectAnchor(state, context) ?? '-'}`,
		`[${state.entries.map((item) => item.key).join(' ')}]`,
		flags([
			[state.itemsWanted, 'wanted'],
			[state.opening !== 'none', `opening=${state.opening}`],
			[state.typeahead.text !== '', `typing="${state.typeahead.text}"`],
		]),
	];
	if (state.kind === 'closed') return base.filter((part) => part !== '').join(' ');
	const arrows = flags([
		[state.arrows.up, 'up'],
		[state.arrows.down, 'down'],
	]);
	if (state.kind === 'closing') return [...base, arrows].filter((part) => part !== '').join(' ');
	const live = flags([
		[brnSelectAlignsItemWithTrigger(state, context), 'aligned'],
		[state.alignmentRefused, 'refused'],
		[state.guard.selected, 'selected-ok'],
		[state.guard.unselected, 'unselected-ok'],
		[state.pressed !== null, `pressed=${state.pressed ?? ''}`],
		[state.dragPx !== 0, `drag=${state.dragPx}`],
		[state.autoScroll !== null, `scrolling=${state.autoScroll ?? ''}`],
	]);
	return [...base, arrows, live].filter((part) => part !== '').join(' ');
}

export function describeCommand(command: BrnSelectCommand<Key, Value>): string {
	switch (command.type) {
		case 'propose-change': {
			const toggled = command.toggled === null ? '' : ` toggled=${command.toggled}`;
			return `propose ${valueOf(command.value)} ${command.cause}${toggled}`;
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

export function describeResult(result: BrnSelectStep<Key, Value>['result']): string {
	if (result.decision === 'ignored') return 'ignored';
	if (result.closes) return 'handled closes';
	return result.handled ? 'handled' : '-';
}

export function outcomeOf(row: Row, column: ColumnName): string {
	const start = starts[row];
	const { event, context } = columns[column];
	const sentContext = { ...CONTEXT, ...context };
	const result = step(start, event, context);
	const state = describeState(result.state, sentContext);
	const shown = state === describeState(start, sentContext) ? 'same' : state;
	return `${shown} | ${describeResult(result.result)} | ${describeCommands(result.commands)}`;
}

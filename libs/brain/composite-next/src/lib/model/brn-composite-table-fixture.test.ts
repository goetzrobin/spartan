import { brnCompositeSlots } from './brn-composite-list';
import {
	BRN_COMPOSITE_UNMEASURED,
	type BrnCompositeCommand,
	type BrnCompositeContext,
	type BrnCompositeEntry,
	type BrnCompositeEvent,
	type BrnCompositeItemInputs,
	type BrnCompositeMeasure,
	type BrnCompositeState,
} from './brn-composite-model';
import { nextBrnCompositeState } from './brn-composite-steps';

export type Item = string;
export type Field = 'field';
export type State = BrnCompositeState<Item>;
export type Event = BrnCompositeEvent<Item, Field>;
type KeyEvent = Extract<Event, { type: 'key-pressed' }>;

export const INPUTS: BrnCompositeItemInputs = {
	index: null,
	disabled: false,
	focusableWhenDisabled: false,
	active: false,
};

export const CONTEXT: BrnCompositeContext = {
	orientation: 'both',
	loopFocus: true,
	enableHomeAndEndKeys: false,
	stopEventPropagation: true,
	modifierKeys: [],
	highlightItemOnHover: false,
	disabled: false,
	grid: null,
	asksLoopTarget: false,
};

export function entry(
	item: Item,
	inputs: Partial<BrnCompositeItemInputs> = {},
	measure: Partial<BrnCompositeMeasure> = {},
): BrnCompositeEntry<Item> {
	return { item, inputs: { ...INPUTS, ...inputs }, measure: { ...BRN_COMPOSITE_UNMEASURED, ...measure } };
}

export function state(
	kind: State['kind'],
	index: number,
	entries: readonly BrnCompositeEntry<Item>[],
	rest: Partial<Pick<State, 'disabledIndices' | 'rootVisible' | 'observed' | 'pendingLoop'>> = {},
): State {
	return {
		kind,
		index,
		entries,
		disabledIndices: null,
		rootVisible: true,
		observed: entries.length > 0,
		pendingLoop: null,
		...rest,
	};
}

export function items(names: string, inputs: Partial<BrnCompositeItemInputs> = {}): BrnCompositeEntry<Item>[] {
	return [...names].map((name) => entry(name, inputs));
}

function flags(known: BrnCompositeEntry<Item>): string {
	const marks = [
		known.inputs.disabled ? (known.inputs.focusableWhenDisabled ? 'd+' : 'd') : '',
		known.inputs.active ? '*' : '',
		known.measure.visible ? '' : 'h',
		known.inputs.index === null ? '' : `#${known.inputs.index}`,
	].join('');
	return marks === '' ? known.item : `${known.item}(${marks})`;
}

export function show(shown: State): string {
	const slots = brnCompositeSlots(shown.entries).map((slot) => (slot === null ? '_' : flags(slot)));
	const detached = shown.entries.filter((known) => !known.measure.connected).map((known) => `~${known.item}`);
	const extras = [
		shown.disabledIndices === null ? '' : ` off=${JSON.stringify(shown.disabledIndices)}`,
		shown.rootVisible ? '' : ' root-hidden',
		shown.pendingLoop === null
			? ''
			: ` asking ${shown.pendingLoop.asked.previousIndex}>${shown.pendingLoop.asked.nextIndex}`,
	].join('');
	return `${shown.kind}@${shown.index} [${[...slots, ...detached].join(' ')}]${extras}`;
}

function showCommand(command: BrnCompositeCommand<Item, Field>): string {
	switch (command.type) {
		case 'focus-item': {
			return `focus ${command.item}`;
		}
		case 'scroll-into-view': {
			return `scroll ${command.item}`;
		}
		case 'select-field-text': {
			return `select ${command.field}`;
		}
		case 'report-highlight': {
			return `report ${command.index}`;
		}
		case 'ask-loop-target': {
			return `ask ${command.loop.key} ${command.loop.previousIndex}>${command.loop.nextIndex}`;
		}
	}
}

export function run(start: State, event: Event, context: Partial<BrnCompositeContext> = {}): string {
	const step = nextBrnCompositeState(start, event, { ...CONTEXT, ...context });
	const result = [step.result.preventDefault ? 'prevent' : '', step.result.stopPropagation ? 'stop' : ''].filter(
		(part) => part !== '',
	);
	const same = step.state === start ? 'same' : show(step.state);
	return `${same} | ${result.join('+') || '-'} | ${step.commands.map(showCommand).join(', ') || '-'}`;
}

export function steps(start: State, events: readonly Event[], context: Partial<BrnCompositeContext> = {}): State {
	return events.reduce(
		(current, event) => nextBrnCompositeState(current, event, { ...CONTEXT, ...context }).state,
		start,
	);
}

export const starts = {
	empty: state('defaulted', 0, []),
	defaulted: state('defaulted', 0, items('abc')),
	pointed: state('pointed', 1, items('abc')),
	focused: state('focused', 1, items('abc')),
	'defaulted/active': state('defaulted', 2, [entry('a'), entry('b'), entry('c', { active: true })]),
	'defaulted/waiting': state('defaulted', 2, items('ab')),
	asking: state('pointed', 2, items('abc'), {
		pendingLoop: {
			press: { key: 'ArrowDown', modifiers: [], caret: { kind: 'none' }, direction: 'ltr', cancelled: false },
			asked: { key: 'ArrowDown', previousIndex: 2, nextIndex: 0 },
			answers: [],
		},
	}),
	destroyed: state('destroyed', 1, []),
} as const satisfies Record<string, State>;

export type Row = keyof typeof starts;

export function rowOf(shown: State): string {
	if (shown.kind === 'destroyed') return 'destroyed';
	if (shown.pendingLoop !== null) return 'asking';
	if (shown.entries.length === 0) return 'empty';
	if (shown.kind !== 'defaulted' || shown.index === 0) return shown.kind;
	return shown.entries.some((known) => known.inputs.active) ? 'defaulted/active' : 'defaulted/waiting';
}

interface Sent {
	readonly event: Event;
	readonly context: Partial<BrnCompositeContext>;
}

function sent(event: Event, context: Partial<BrnCompositeContext> = {}): Sent {
	return { event, context };
}

function seen(order: string, measures: Record<string, Partial<BrnCompositeMeasure>> = {}, rootVisible = true): Event {
	return {
		type: 'items-observed',
		observed: [...order].map((item) => ({ item, measure: { ...BRN_COMPOSITE_UNMEASURED, ...measures[item] } })),
		rootVisible,
	};
}

function key(name: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End'): KeyEvent {
	return { type: 'key-pressed', key: name, modifiers: [], caret: { kind: 'none' }, direction: 'ltr', cancelled: false };
}

export const columns = {
	'item-added': sent({ type: 'item-added', item: 'd', inputs: INPUTS }),
	'item-added/active': sent({ type: 'item-added', item: 'd', inputs: { ...INPUTS, active: true } }),
	'item-added/explicit-first': sent({ type: 'item-added', item: 'd', inputs: { ...INPUTS, index: 0 } }),
	'item-added/known': sent({ type: 'item-added', item: 'a', inputs: INPUTS }),
	'item-removed': sent({ type: 'item-removed', item: 'c', rootConnected: true }),
	'item-removed/first': sent({ type: 'item-removed', item: 'a', rootConnected: true }),
	'item-removed/second': sent({ type: 'item-removed', item: 'b', rootConnected: true }),
	'item-removed/root-gone': sent({ type: 'item-removed', item: 'c', rootConnected: false }),
	'item-removed/unknown': sent({ type: 'item-removed', item: 'z', rootConnected: true }),
	'item-input-changed/disabled-first': sent({ type: 'item-input-changed', item: 'a', inputs: { disabled: true } }),
	'item-input-changed/disabled-second': sent({ type: 'item-input-changed', item: 'b', inputs: { disabled: true } }),
	'item-input-changed/active-third': sent({ type: 'item-input-changed', item: 'c', inputs: { active: true } }),
	'item-input-changed/index': sent({ type: 'item-input-changed', item: 'c', inputs: { index: 0 } }),
	'item-input-changed/same': sent({ type: 'item-input-changed', item: 'a', inputs: { disabled: false } }),
	'item-input-changed/unknown': sent({ type: 'item-input-changed', item: 'z', inputs: { disabled: true } }),
	'items-observed': sent(seen('abc')),
	'items-observed/reordered': sent(seen('cab')),
	'items-observed/first-hidden': sent(seen('abc', { a: { visible: false } })),
	'items-observed/second-detached': sent(seen('acb', { b: { connected: false, visible: false } })),
	'items-observed/root-hidden': sent(
		seen('abc', { a: { visible: false }, b: { visible: false }, c: { visible: false } }, false),
	),
	'disabled-indices-input-changed': sent({ type: 'disabled-indices-input-changed', indices: [0, 1] }),
	'disabled-indices-input-changed/other': sent({ type: 'disabled-indices-input-changed', indices: [2] }),
	'disabled-indices-input-changed/all': sent({ type: 'disabled-indices-input-changed', indices: [0, 1, 2] }),
	'highlight-input-changed': sent({ type: 'highlight-input-changed', index: 2 }),
	'highlight-input-changed/same': sent({ type: 'highlight-input-changed', index: 1 }),
	'highlight-input-changed/empty-slot': sent({ type: 'highlight-input-changed', index: 7 }),
	'highlight-requested': sent({ type: 'highlight-requested', index: 2 }),
	'highlight-requested/empty-slot': sent({ type: 'highlight-requested', index: 7 }),
	'tab-stop-sync-requested': sent({ type: 'tab-stop-sync-requested' }),
	'key-pressed': sent(key('ArrowDown')),
	'key-pressed/backward': sent(key('ArrowUp')),
	'key-pressed/other-axis': sent(key('ArrowRight'), { orientation: 'vertical' }),
	'key-pressed/rtl': sent({ ...key('ArrowLeft'), direction: 'rtl' }, { orientation: 'horizontal' }),
	'key-pressed/no-loop': sent(key('ArrowUp'), { loopFocus: false }),
	'key-pressed/home-off': sent(key('Home')),
	'key-pressed/end': sent(key('End'), { enableHomeAndEndKeys: true }),
	'key-pressed/modifier': sent({
		type: 'key-pressed',
		key: 'ArrowDown',
		modifiers: ['Control'],
		caret: { kind: 'none' },
		direction: 'ltr',
		cancelled: false,
	}),
	'key-pressed/allowed-modifier': sent(
		{
			type: 'key-pressed',
			key: 'ArrowDown',
			modifiers: ['Alt'],
			caret: { kind: 'none' },
			direction: 'ltr',
			cancelled: false,
		},
		{ modifierKeys: ['Alt'] },
	),
	'key-pressed/in-field': sent({
		type: 'key-pressed',
		key: 'ArrowDown',
		modifiers: [],
		caret: { kind: 'field', start: 1, end: 1, length: 4 },
		direction: 'ltr',
		cancelled: false,
	}),
	'key-pressed/no-stop': sent(key('ArrowDown'), { stopEventPropagation: false }),
	'key-pressed/disabled': sent(key('ArrowDown'), { disabled: true }),
	'key-pressed/cancelled': sent({
		type: 'key-pressed',
		key: 'ArrowDown',
		modifiers: [],
		caret: { kind: 'none' },
		direction: 'ltr',
		cancelled: true,
	}),
	'key-pressed/asks': sent(key('ArrowUp'), { asksLoopTarget: true }),
	'key-pressed/grid': sent(key('ArrowRight'), { grid: { cols: 2, dense: false, itemSizes: null } }),
	'loop-target-resolved': sent({ type: 'loop-target-resolved', index: 1 }, { asksLoopTarget: true }),
	'loop-target-resolved/stay': sent({ type: 'loop-target-resolved', index: 2 }, { asksLoopTarget: true }),
	'item-focused': sent({ type: 'item-focused', item: 'c' }),
	'item-focused/second': sent({ type: 'item-focused', item: 'b' }),
	'item-focused/unknown': sent({ type: 'item-focused', item: 'z' }),
	'item-focused/disabled': sent({ type: 'item-focused', item: 'c' }, { disabled: true }),
	'field-focused': sent({ type: 'field-focused', field: 'field' }),
	'focus-left': sent({ type: 'focus-left' }),
	'item-pressed': sent({ type: 'item-pressed', item: 'c' }),
	'item-pressed/second': sent({ type: 'item-pressed', item: 'b' }),
	'item-pressed/disabled': sent({ type: 'item-pressed', item: 'c' }, { disabled: true }),
	'item-hovered': sent({ type: 'item-hovered', item: 'c' }, { highlightItemOnHover: true }),
	'item-hovered/second': sent({ type: 'item-hovered', item: 'b' }, { highlightItemOnHover: true }),
	'item-hovered/off': sent({ type: 'item-hovered', item: 'c' }),
	destroyed: sent({ type: 'destroyed' }),
} as const satisfies Record<string, Sent>;

export type ColumnName = keyof typeof columns;

export function outcomeOf(row: Row, column: ColumnName): string {
	const { event, context } = columns[column];
	return run(starts[row], event, context);
}

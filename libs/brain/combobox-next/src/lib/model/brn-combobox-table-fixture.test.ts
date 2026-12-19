import type { BrnModifierKey } from '@spartan-ng/brain/core';
import type { BrnFilterResult } from '@spartan-ng/brain/filter-next';
import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';
import { brnComboboxHighlightOf } from './brn-combobox-list';
import type {
	BrnComboboxCommand,
	BrnComboboxContext,
	BrnComboboxEntry,
	BrnComboboxEvent,
	BrnComboboxState,
	BrnComboboxStep,
} from './brn-combobox-model';
import { brnComboboxVisibleEntries } from './brn-combobox-query';
import { brnInitialComboboxState, nextBrnComboboxState } from './brn-combobox-steps';

export type Key = string;
export type Value = string;
export type Cause = string;
export type State = BrnComboboxState<Key, Value>;
export type Event = BrnComboboxEvent<Key, Value, Cause>;
export type Step = BrnComboboxStep<Key, Value, Cause>;
export type Command = BrnComboboxCommand<Key, Value, Cause>;
export type Context = BrnComboboxContext<Key, Value>;
export type Entry = BrnComboboxEntry<Key, Value>;
export type Row =
	| State['kind']
	| 'open/typed'
	| 'closed/proposing'
	| 'closed/arrow-opening'
	| 'closed/multiple'
	| 'open/multiple'
	| 'open/multiple-picking'
	| 'closing/proposing';

function contains(entries: readonly Entry[], query: string): BrnFilterResult<Key> {
	const lower = query.toLocaleLowerCase();
	const keys = entries.filter((entry) => entry.label.toLocaleLowerCase().includes(lower)).map((entry) => entry.key);
	return { kind: 'matched', keys, sorted: false };
}

export const CONTEXT: Context = {
	disabled: false,
	readOnly: false,
	autoHighlight: 'off',
	highlightItemOnHover: true,
	keepHighlight: false,
	loopFocus: true,
	openOnInputClick: true,
	inputInsidePopup: false,
	inputValueGiven: false,
	limit: null,
	normalizeQuery: (text) => text.trim(),
	textEquals: (a, b) => a.toLowerCase() === b.toLowerCase(),
	match: contains,
	isItemEqualToValue: (item, value) => Object.is(item, value),
	itemToStringLabel: (value) => value,
};

export function entry(key: Key, label: string, disabled = false, group: string | null = null): Entry {
	return { key, value: label, label, disabled, group };
}

export function single(value: Value | null): BrnSelectedValue<Value> {
	return { kind: 'single', value };
}

export function multiple(...values: Value[]): BrnSelectedValue<Value> {
	return { kind: 'multiple', values };
}

export const ENTRIES: readonly Entry[] = [
	entry('a', 'Apple'),
	entry('b', 'Banana'),
	entry('c', 'Cherry'),
	entry('d', 'Date', true),
];

export function step(state: State, event: Event, context: Partial<Context> = {}): Step {
	return nextBrnComboboxState(state, event, { ...CONTEXT, ...context });
}

export function after(state: State, events: readonly Event[], context: Partial<Context> = {}): State {
	return events.reduce((current, event) => step(current, event, context).state, state);
}

export function added(item: Entry, order: readonly Key[] = []): Event {
	const position = order.indexOf(item.key);
	return { type: 'item-added', entry: item, follows: (other) => position === -1 || order.indexOf(other) < position };
}

export function listed(value: BrnSelectedValue<Value>, context: Partial<Context> = {}, entries = ENTRIES): State {
	const initial = brnInitialComboboxState<Key, Value>(value, null, { ...CONTEXT, ...context });
	return after(
		initial,
		entries.map((item) => added(item)),
		context,
	);
}

export function opened(value: BrnSelectedValue<Value>, context: Partial<Context> = {}): State {
	return after(listed(value, context), [{ type: 'popup-opened', modality: 'pointer' }], context);
}

const open = opened(single('Banana'));
const openMultiple = opened(multiple('Banana', 'Cherry'));

export const starts: Record<Row, State> = {
	closed: listed(single('Banana')),
	'closed/proposing': after(listed(single('Banana')), [{ type: 'clear-pressed', cause: 'click' }]),
	open,
	'open/typed': after(open, [{ type: 'input-value-changed', value: 'an', reason: 'input-change' }]),
	'open/multiple': openMultiple,
	'open/multiple-picking': after(openMultiple, [
		{ type: 'input-value-changed', value: 'a', reason: 'input-change' },
		{ type: 'item-pressed', key: 'a', cause: 'click' },
	]),
	'closed/arrow-opening': after(listed(single(null)), [
		{
			type: 'key-pressed',
			press: {
				key: 'ArrowDown',
				modifiers: [],
				composing: false,
				caret: { kind: 'field', start: 0, end: 0, length: 0 },
			},
			cause: 'key',
		},
	]),
	'closed/multiple': listed(multiple('Banana', 'Cherry')),
	closing: after(open, [{ type: 'popup-closed' }]),
	'closing/proposing': after(open, [{ type: 'item-pressed', key: 'c', cause: 'click' }, { type: 'popup-closed' }]),
	destroyed: { kind: 'destroyed' },
};

interface Sent<Sending extends Event> {
	readonly event: Sending;
	readonly context: Partial<Context>;
}

function sent<Sending extends Event>(event: Sending, context: Partial<Context> = {}): Sent<Sending> {
	return { event, context };
}

function pressed(key: string, modifiers: readonly BrnModifierKey[] = [], composing = false): Event {
	return {
		type: 'key-pressed',
		press: { key, modifiers, composing, caret: { kind: 'field', start: 0, end: 0, length: 0 } },
		cause: 'key',
	};
}

export const columns = {
	'item-added': sent(added(entry('e', 'Elderberry'))),
	'item-added/first': sent(added(entry('e', 'Elderberry'), ['e', 'a', 'b', 'c', 'd'])),
	'item-changed': sent({ type: 'item-changed', entry: entry('a', 'Avocado'), follows: () => false }),
	'item-changed/unknown': sent({ type: 'item-changed', entry: entry('x', 'Xigua'), follows: () => true }),
	'item-removed': sent({ type: 'item-removed', key: 'b' }),
	'item-removed/unknown': sent({ type: 'item-removed', key: 'x' }),
	'matching-changed': sent({ type: 'matching-changed' }),
	'value-changed': sent({ type: 'value-changed', value: single('Cherry') }),
	'value-changed/given': sent({ type: 'value-changed', value: single('Cherry') }, { inputValueGiven: true }),
	'value-changed/other-mode': sent({ type: 'value-changed', value: multiple('Cherry') }),
	'value-changed/answer-to-clear': sent({ type: 'value-changed', value: single(null) }),
	'value-changed/answer-to-pick': sent({ type: 'value-changed', value: multiple('Banana', 'Cherry', 'Apple') }),
	'value-changed/multiple': sent({ type: 'value-changed', value: multiple('Apple', 'Banana', 'Cherry') }),
	'mode-changed': sent({ type: 'mode-changed', value: multiple('Banana') }),
	'mode-changed/single': sent({ type: 'mode-changed', value: single('Cherry') }),
	'value-settled': sent({ type: 'value-settled', taken: true }),
	'value-settled/refused': sent({ type: 'value-settled', taken: false }),
	'input-value-changed': sent({ type: 'input-value-changed', value: 'ch', reason: 'input-change' }),
	'input-value-changed/auto': sent(
		{ type: 'input-value-changed', value: 'ch', reason: 'input-change' },
		{ autoHighlight: 'when-filtered' },
	),
	'input-value-changed/cleared': sent({ type: 'input-value-changed', value: '', reason: 'input-clear' }),
	'input-value-input-changed': sent({ type: 'input-value-input-changed', value: 'Ch' }),
	'input-value-input-changed/same': sent({ type: 'input-value-input-changed', value: 'Banana' }),
	'input-edited': sent({ type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' }),
	'input-edited/autofill': sent({ type: 'input-edited', value: 'ch', typed: false, composing: false, cause: 'input' }),
	'input-edited/empty': sent({ type: 'input-edited', value: '', typed: true, composing: false, cause: 'input' }),
	'input-edited/empty-no-click-open': sent(
		{ type: 'input-edited', value: '', typed: true, composing: false, cause: 'input' },
		{ openOnInputClick: false },
	),
	'input-edited/composing': sent({ type: 'input-edited', value: 'ch', typed: true, composing: true, cause: 'input' }),
	'input-edited/read-only': sent(
		{ type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' },
		{ readOnly: true },
	),
	'composition-ended': sent({ type: 'composition-ended', value: 'ch', cause: 'compositionend' }),
	'key-pressed': sent(pressed('ArrowDown')),
	'key-pressed/up': sent(pressed('ArrowUp')),
	'key-pressed/enter': sent(pressed('Enter')),
	'key-pressed/space': sent(pressed(' ')),
	'key-pressed/escape': sent(pressed('Escape')),
	'key-pressed/backspace': sent(pressed('Backspace')),
	'key-pressed/home': sent(pressed('Home')),
	'key-pressed/end': sent(pressed('End')),
	'key-pressed/character': sent(pressed('x')),
	'key-pressed/shift-arrow': sent(pressed('ArrowDown', ['Shift'])),
	'key-pressed/composing': sent(pressed('ArrowDown', [], true)),
	'key-pressed/read-only-enter': sent(pressed('Enter'), { readOnly: true }),
	'input-pressed': sent({ type: 'input-pressed', cause: 'click' }),
	'input-pressed/no-click-open': sent({ type: 'input-pressed', cause: 'click' }, { openOnInputClick: false }),
	'input-pressed/disabled': sent({ type: 'input-pressed', cause: 'click' }, { disabled: true }),
	'item-hovered': sent({ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true }),
	'item-hovered/still': sent({ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: false }),
	'item-hovered/off': sent(
		{ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true },
		{ highlightItemOnHover: false },
	),
	'items-left': sent({ type: 'items-left', pointerType: 'mouse', to: 'outside' }),
	'items-left/touch': sent({ type: 'items-left', pointerType: 'touch', to: 'outside' }),
	'item-pressed': sent({ type: 'item-pressed', key: 'c', cause: 'click' }),
	'item-pressed/disabled-item': sent({ type: 'item-pressed', key: 'd', cause: 'click' }),
	'item-pressed/read-only': sent({ type: 'item-pressed', key: 'c', cause: 'click' }, { readOnly: true }),
	'clear-pressed': sent({ type: 'clear-pressed', cause: 'click' }),
	'clear-pressed/disabled': sent({ type: 'clear-pressed', cause: 'click' }, { disabled: true }),
	'chip-remove-pressed': sent({ type: 'chip-remove-pressed', index: 0, cause: 'click' }),
	'chip-remove-pressed/missing': sent({ type: 'chip-remove-pressed', index: 5, cause: 'click' }),
	'chip-remove-pressed/read-only': sent({ type: 'chip-remove-pressed', index: 0, cause: 'click' }, { readOnly: true }),
	'popup-opened': sent({ type: 'popup-opened', modality: 'pointer' }),
	'popup-opened/keyboard': sent({ type: 'popup-opened', modality: 'keyboard' }),
	'popup-closed': sent({ type: 'popup-closed' }),
	'popup-hidden': sent({ type: 'popup-hidden' }),
	destroyed: sent({ type: 'destroyed' }),
} satisfies Record<string, Sent<Event>>;

export type ColumnName = keyof typeof columns;

export const stateKinds = ['closed', 'open', 'closing', 'destroyed'] as const satisfies readonly State['kind'][];
export const everyKindIsListed: [State['kind']] extends [(typeof stateKinds)[number]] ? true : never = true;

function valueOf(value: BrnSelectedValue<Value>): string {
	return value.kind === 'single' ? String(value.value) : `[${value.values.join(' ')}]`;
}

export function describeState(state: State): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const highlight = brnComboboxHighlightOf(state);
	const visible = brnComboboxVisibleEntries(state, CONTEXT)
		.map((item, index) =>
			highlight.kind === 'item' && highlight.key === item.key ? `${item.key}*@${index}/${highlight.reason}` : item.key,
		)
		.join(' ');
	const parts = [state.kind, `"${state.inputValue}"`, `value=${valueOf(state.value)}`, `[${visible}]`];
	if (state.pending.kind === 'proposed') parts.push(`pending=${state.pending.reason}`);
	if (state.query === 'typed') parts.push('query-changed');
	switch (state.kind) {
		case 'closed': {
			if (state.opening !== 'none') parts.push(`opening=${state.opening}`);
			break;
		}
		case 'open': {
			parts.push(state.modality);
			break;
		}
		case 'closing': {
			parts.push(`close-query="${state.closeQuery}"`);
			break;
		}
	}
	return parts.join(' ');
}

export function describeCommand(command: Command): string {
	switch (command.type) {
		case 'propose-value': {
			return `propose ${valueOf(command.value)} ${command.reason}`;
		}
		case 'propose-input-value': {
			return `input "${command.value}" ${command.reason}`;
		}
		case 'request-open': {
			return `open ${command.reason}`;
		}
		case 'request-close': {
			return `close ${command.reason}`;
		}
		case 'report-highlight': {
			return `report ${command.key ?? 'none'}@${command.index} ${command.reason}`;
		}
		case 'scroll-into-view': {
			return `scroll ${command.key}`;
		}
		case 'click-item': {
			return `click ${command.key}`;
		}
		case 'move-caret': {
			return `caret ${command.to}`;
		}
		case 'focus-input': {
			return 'focus input';
		}
	}
}

function describeResult(result: Step['result']): string {
	if (result.preventDefault && result.stopPropagation) return 'consumed';
	if (result.preventDefault) return 'handled';
	return result.stopPropagation ? 'stopped' : '-';
}

export function rowOf(state: State): Row {
	if (state.kind === 'open' && state.value.kind === 'multiple') {
		return state.pending.kind === 'proposed' ? 'open/multiple-picking' : 'open/multiple';
	}
	if (state.kind === 'open' && state.query === 'typed') return 'open/typed';
	if (state.kind === 'closed' && state.value.kind === 'multiple') return 'closed/multiple';
	if (state.kind === 'closed' && state.pending.kind === 'proposed') return 'closed/proposing';
	if (state.kind === 'closed' && state.opening !== 'none') return 'closed/arrow-opening';
	if (state.kind === 'closing' && state.pending.kind === 'proposed') return 'closing/proposing';
	return state.kind;
}

export function outcomeOf(row: Row, column: ColumnName): string {
	const start = starts[row];
	const { event, context } = columns[column];
	const result = step(start, event, context);
	const state = result.state === start ? 'same' : describeState(result.state);
	const commands = result.commands.length === 0 ? '-' : result.commands.map(describeCommand).join(', ');
	return `${state} | ${describeResult(result.result)} | ${commands}`;
}

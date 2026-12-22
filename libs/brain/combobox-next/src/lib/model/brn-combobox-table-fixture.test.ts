import type { BrnFilterResult } from '@spartan-ng/brain/filter-next';
import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';
import { brnComboboxHighlightOf } from './brn-combobox-list';
import type {
	BrnComboboxCommand,
	BrnComboboxContext,
	BrnComboboxEntry,
	BrnComboboxEvent,
	BrnComboboxProposal,
	BrnComboboxState,
	BrnComboboxStep,
} from './brn-combobox-model';
import { brnComboboxVisibleEntries } from './brn-combobox-query';
import { brnInitialComboboxState, nextBrnComboboxState } from './brn-combobox-steps';

export type Key = string;
export type Value = string;
export type Cause = string;
export type State = BrnComboboxState<Key, Value, Cause>;
export type Event = BrnComboboxEvent<Key, Value, Cause>;
export type Step = BrnComboboxStep<Key, Value, Cause>;
export type Command = BrnComboboxCommand<Key, Value, Cause>;
export type Context = BrnComboboxContext<Key, Value>;
export type Entry = BrnComboboxEntry<Key, Value>;
export type Row =
	| State['kind']
	| 'open/typed'
	| 'open/picking'
	| 'open/awaiting-items'
	| 'closed/proposing'
	| 'closed/arrow-opening'
	| 'closed/in-popup'
	| 'closed/multiple'
	| 'open/multiple'
	| 'open/multiple-picking'
	| 'closing/proposing'
	| 'closing/arrow-opening'
	| 'closed/list-rendered'
	| 'open/list-rendered'
	| 'closing/list-rendered'
	| 'closed/awaiting-autofill';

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
	inputValueGiven: false,
	inputValueSeeded: false,
	limit: null,
	normalizeQuery: (text) => text.trim(),
	textEquals: (a, b) => a.toLowerCase() === b.toLowerCase(),
	match: contains,
	isItemEqualToValue: (item, value) => Object.is(item, value),
	itemToStringLabel: (value) => value,
	itemToStringValue: (value) => value,
	collection: [],
};

export const IN_POPUP: Event = { type: 'input-registered', placement: 'in-popup' };
export const BESIDE: Event = { type: 'input-registered', placement: 'beside-trigger' };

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
	const initial = brnInitialComboboxState<Key, Value, Cause>(value, null, { ...CONTEXT, ...context });
	return after(initial, [BESIDE, ...entries.map((item) => added(item))], context);
}

export function opened(value: BrnSelectedValue<Value>, context: Partial<Context> = {}): State {
	return after(listed(value, context), [{ type: 'popup-opened', modality: 'pointer' }], context);
}

const ARROW_DOWN: Event = {
	type: 'key-pressed',
	press: { key: 'ArrowDown', modifiers: [], composing: false, caret: { kind: 'field', start: 0, end: 0, length: 0 } },
	direction: 'ltr',
	chips: { kind: 'outside' },
	cause: 'key',
};

const LIST_RENDERED: Event = { type: 'list-rendered' };
const ENTER: Event = { ...ARROW_DOWN, press: { ...ARROW_DOWN.press, key: 'Enter' } };

const open = opened(single('Banana'));
const openMultiple = opened(multiple('Banana', 'Cherry'));

export const starts: Record<Row, State> = {
	closed: listed(single('Banana')),
	'closed/proposing': after(listed(single('Banana')), [{ type: 'clear-pressed', cause: 'click' }]),
	open,
	'open/awaiting-items': after(brnInitialComboboxState<Key, Value, Cause>(single('Banana'), null, CONTEXT), [
		BESIDE,
		{ type: 'popup-opened', modality: 'pointer' },
	]),
	'open/picking': after(open, [ENTER]),
	'open/typed': after(open, [{ type: 'input-value-changed', value: 'an', reason: 'input-change', typed: true }]),
	'open/multiple': openMultiple,
	'open/multiple-picking': after(openMultiple, [
		{ type: 'input-value-changed', value: 'a', reason: 'input-change', typed: true },
		{ type: 'item-pressed', key: 'a', cause: 'click' },
	]),
	'closed/arrow-opening': after(listed(single(null)), [ARROW_DOWN]),
	'closed/multiple': listed(multiple('Banana', 'Cherry')),
	'closed/in-popup': after(
		brnInitialComboboxState<Key, Value, Cause>(single('Banana'), null, CONTEXT),
		ENTRIES.map((item) => added(item)),
	),
	closing: after(open, [{ type: 'popup-closed' }]),
	'closing/proposing': after(open, [{ type: 'item-pressed', key: 'c', cause: 'click' }, { type: 'popup-closed' }]),
	'closing/arrow-opening': after(open, [{ type: 'popup-closed' }, ARROW_DOWN]),
	'closed/list-rendered': after(listed(single('Banana')), [LIST_RENDERED]),
	'open/list-rendered': after(open, [LIST_RENDERED]),
	'closing/list-rendered': after(open, [LIST_RENDERED, { type: 'popup-closed' }]),
	'closed/awaiting-autofill': after(listed(single('Banana')), [
		LIST_RENDERED,
		{ type: 'hidden-input-autofilled', value: 'elderberry', cause: 'input' },
	]),
	destroyed: { kind: 'destroyed' },
};

export const stateKinds = ['closed', 'open', 'closing', 'destroyed'] as const satisfies readonly State['kind'][];
export const everyKindIsListed: [State['kind']] extends [(typeof stateKinds)[number]] ? true : never = true;

function valueOf(value: BrnSelectedValue<Value>): string {
	return value.kind === 'single' ? String(value.value) : `[${value.values.join(' ')}]`;
}

function proposalOf(proposal: BrnComboboxProposal): string {
	return proposal.reason === 'item-press' ? `item-press(${proposal.outcome})` : proposal.reason;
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
	if (state.pending.kind === 'proposed') parts.push(`pending=${proposalOf(state.pending.proposal)}`);
	if (state.pending.kind === 'answered') parts.push(`pending=${proposalOf(state.pending.proposal)}/answered`);
	if (state.inputMode !== 'mirrors-label') parts.push(state.inputMode);
	if (state.inputPlacement === 'in-popup') parts.push('in-popup');
	if (state.mount === 'forced') parts.push('forced');
	if (state.list !== 'absent') parts.push(`list-${state.list}`);
	if (state.autofill.kind === 'awaiting') parts.push(`autofill="${state.autofill.value}"`);
	switch (state.kind) {
		case 'closed': {
			if (state.opening !== 'none') parts.push(`opening=${state.opening}`);
			break;
		}
		case 'open': {
			parts.push(state.modality);
			if (state.pick.kind === 'clicking') parts.push(`clicking=${state.pick.key}/${state.pick.cause}`);
			if (state.opening.kind === 'awaiting-items') parts.push(`awaiting-items=${state.opening.at}`);
			break;
		}
		case 'closing': {
			parts.push(`close-query="${state.closeQuery}"`);
			if (state.opening !== 'none') parts.push(`opening=${state.opening}`);
			break;
		}
	}
	return parts.join(' ');
}

export function describeCommand(command: Command): string {
	switch (command.type) {
		case 'propose-value': {
			return `propose ${valueOf(command.value)} ${command.reason} by ${command.cause ?? 'none'}`;
		}
		case 'propose-input-value': {
			return `input "${command.value}" ${command.reason}`;
		}
		case 'report-highlight': {
			return `report ${command.key ?? 'none'}@${command.index} ${command.reason}`;
		}
		case 'scroll-into-view': {
			return `scroll ${command.key}`;
		}
		case 'move-caret': {
			return `caret ${command.to}`;
		}
		case 'focus-input': {
			return 'focus input';
		}
		case 'focus-chip': {
			return `focus chip ${command.index}`;
		}
		case 'rename-triggers': {
			return 'rename triggers';
		}
		case 'keep-mounted': {
			return `keep mounted ${command.keep}`;
		}
		case 'await-items-render': {
			return 'await items render';
		}
		case 'forward-focus': {
			return `forward focus ${command.to}`;
		}
	}
}

export function describeRequest(result: Step['result']): readonly string[] {
	switch (result.request.kind) {
		case 'none': {
			return [];
		}
		case 'open': {
			return [`open ${result.request.reason}`];
		}
		case 'close': {
			return [`close ${result.request.reason}`];
		}
		case 'press-highlighted': {
			return ['press highlighted'];
		}
		case 'item-press-close': {
			return [`item-press-close ${result.request.cause}`];
		}
	}
}

export function describeResult(result: Step['result']): string {
	if (result.preventDefault && result.stopPropagation) return 'consumed';
	if (result.preventDefault) return 'handled';
	return result.stopPropagation ? 'stopped' : '-';
}

export function rowOf(state: State): Row {
	if (state.kind === 'closed' && state.autofill.kind === 'awaiting') return 'closed/awaiting-autofill';
	if (state.kind !== 'destroyed' && state.list === 'rendered') return `${state.kind}/list-rendered`;
	if (state.kind === 'open' && state.pick.kind === 'clicking') return 'open/picking';
	if (state.kind === 'open' && state.value.kind === 'multiple') {
		return state.pending.kind === 'proposed' ? 'open/multiple-picking' : 'open/multiple';
	}
	if (state.kind === 'open' && state.inputMode === 'user-query') return 'open/typed';
	if (state.kind === 'open' && state.opening.kind === 'awaiting-items') return 'open/awaiting-items';
	if (state.kind === 'closed' && state.value.kind === 'multiple') return 'closed/multiple';
	if (state.kind === 'closed' && state.inputPlacement === 'in-popup') return 'closed/in-popup';
	if (state.kind === 'closed' && state.pending.kind === 'proposed') return 'closed/proposing';
	if (state.kind === 'closed' && state.opening !== 'none') return 'closed/arrow-opening';
	if (state.kind === 'closing' && state.opening !== 'none') return 'closing/arrow-opening';
	if (state.kind === 'closing' && state.pending.kind === 'proposed') return 'closing/proposing';
	return state.kind;
}
